"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, Car, Pause, Phone, Play, X } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { JourneyHeader, QuickContact } from "@/components/journey/journey-controls";
import "@/components/journey/journey.css";
import { services, type Service } from "./services-data";
import styles from "./services.module.css";

const mobileQuery = "(max-width: 1023px)";
const initialIndex = 1;
const photoDelay = 5000;
const copies = [...services, ...services];
const wrap = (index: number, size: number = services.length) => ((index % size) + size) % size;
const relativeSlot = (index: number, position: number) => wrap(index - position + copies.length / 2, copies.length) - copies.length / 2;

const TRANSITION_BANDS = [
  { holdEnd: 0.12, moveEnd: 0.38 },
  { holdEnd: 0.62, moveEnd: 0.88 },
] as const;

// Scroll positions where each card is centered.
const SLOT_PROGRESS = [0, 0.5, 0.94] as const;

function smoothstep(t: number) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function progressToOffset(progress: number): number {
  const p = Math.max(0, Math.min(1, progress));
  for (let i = 0; i < TRANSITION_BANDS.length; i++) {
    const { holdEnd, moveEnd } = TRANSITION_BANDS[i];
    if (p <= holdEnd) return i;
    if (p < moveEnd) return i + smoothstep((p - holdEnd) / (moveEnd - holdEnd));
  }
  return services.length - 1;
}

// Corner coordinates in the supplied 1672 × 941 composition, from left to right.
const corners = [
  [224, 363, 250, 393, 392, 648, 370, 616],
  [261, 340, 324, 389, 451, 675, 390, 623],
  [347, 347, 619, 278, 714, 766, 451, 692],
  [680, 228, 1091, 290, 956, 792, 561, 731],
  [1034, 333, 1336, 315, 1241, 664, 973, 772],
  [1349, 373, 1387, 339, 1299, 594, 1266, 633],
  [1389, 367, 1413, 337, 1331, 567, 1308, 609],
];

function projectCard(slot: number) {
  const position = Math.max(0, Math.min(6, slot + 3));
  const start = Math.min(5, Math.floor(position));
  const fraction = position - start;
  const [x0, y0, x1, y1, x2, y2, x3, y3] = corners[start].map(
    (value, index) => value + (corners[start + 1][index] - value) * fraction,
  );
  const width = 460;
  const height = 565;
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const dx = x0 - x1 + x2 - x3;
  const dy = y0 - y1 + y2 - y3;
  const determinant = dx1 * dy2 - dx2 * dy1;
  const g = (dx * dy2 - dx2 * dy) / determinant;
  const h = (dx1 * dy - dx * dy1) / determinant;
  return `matrix3d(${(x1 - x0 + g * x1) / width},${(y1 - y0 + g * y1) / width},0,${g / width},${(x3 - x0 + h * x3) / height},${(y3 - y0 + h * y3) / height},0,${h / height},0,0,1,0,${x0},${y0},0,1)`;
}

function ServiceCard({ service, index, position, step, onSelect, mobile }: {
  mobile: boolean;
  service: Service;
  index: number;
  position: MotionValue<number>;
  step: number;
  onSelect: () => void;
}) {
  const slot = useTransform(position, (value) => relativeSlot(index, value));
  // Composite the entire poster on mobile. Changing masks and the typography
  // inside it on every frame forces the browser to repaint all the layers.
  const detailSlot = useTransform(slot, (value) => mobile ? 0 : value);
  const detailDistance = useTransform(detailSlot, Math.abs);
  const transform = useTransform(slot, projectCard);
  const zIndex = useTransform(slot, (value) => 100 - Math.round(Math.abs(value) * (mobile ? 1 : 10)));
  const distance = useTransform(slot, Math.abs);
  const opacity = useTransform(distance, [1.15, 2, 2.7], [1, .9, 0]);
  const visibility = useTransform(distance, (value) => value < 2.7 ? "visible" : "hidden");
  // Compensate for foreshortening so type stays clear as each poster turns.
  const copyTransform = useTransform(detailSlot, [-1, 0, 1], [
    "translate(8px, 24px) skewY(-1deg) scale(.85, .77)",
    "translate(2px, -1px) skewY(-2deg) scale(1.014, 1)",
    "translate(20px, 32px) skewY(3deg) scale(.91, .94)",
  ]);
  // Keep horizons near level while the printed frames slope up at the edges.
  const photoTransform = useTransform(detailSlot, [-1, 0, 1], [
    "translate(-43px, -5px) skew(-16deg, -4deg) scale(.96, 1.11)",
    "translate(-6px, 8px) skew(7deg, -8deg) scale(1.1, 1.17)",
    "translate(13px, 24px) skew(10deg, 4deg) scale(1.3, 1.24)",
  ]);
  const edgeFade = useTransform(detailDistance, [1.12, 1.88], [1, .5]);
  const edgeZoom = useTransform(detailDistance, [1.25, 2], [1, 1.35]);
  const curve = useTransform(detailSlot, [-1, 0, 1], [
    "0 0 45% 55% / 0 0 5% 6%",
    "0 0 2% 2% / 0 0 2% 2%",
    "0 0 55% 45% / 0 0 7% 4%",
  ]);
  const offset = relativeSlot(index, step);
  const active = offset === 0;
  const adjacent = Math.abs(offset) === 1;

  return (
    <motion.article
      className={styles.card}
      aria-hidden={!active && !adjacent}
      data-active={active}
      data-start={relativeSlot(index, initialIndex)}
      data-kind={service.kind}
      style={{ transform, zIndex, visibility, opacity }}
    >
      <motion.div className={styles.print} style={{ borderRadius: curve }}>
        <motion.div className={styles.photo} style={{ borderRadius: curve, scaleY: edgeZoom }}>
          <motion.img src={service.photos[0].src} alt="" draggable={false} style={{ transform: photoTransform }} />
        </motion.div>
        <motion.div className={styles.copy} style={{ transform: copyTransform, opacity: edgeFade }}>
          <ServiceEmblem service={service} />
          <h2>{service.lines.map((line) => <span key={line}>{line}</span>)}</h2>
          <p>{service.summary.map((line) => <span key={line}>{line}</span>)}</p>
        </motion.div>
      </motion.div>
      <button
        type="button"
        className={styles.cardHit}
        aria-label={active ? `View ${service.title} details` : `Select ${service.title}`}
        tabIndex={adjacent ? 0 : -1}
        onClick={onSelect}
      />
    </motion.article>
  );
}

function ServiceEmblem({ service }: { service: Service }) {
  return (
    <div className={styles.emblem} aria-hidden="true">
      <svg viewBox="0 0 80 42"><path pathLength="1" d={service.icon} /></svg>
    </div>
  );
}

function PhoneLinks() {
  const { catalog: { settings } } = useSiteState();
  if (!settings.phoneE164) return null;
  return (
    <div className={styles.phones}>
      <a href={`tel:${settings.phoneE164}`}><Phone size={15} aria-hidden="true" /> {settings.phoneDisplay}</a>
    </div>
  );
}

export function ServicesGallery() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const query = matchMedia(mobileQuery);
    const update = () => setMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const [step, setStep] = useState(initialIndex);
  const selected = wrap(step);
  const service = services[selected];
  const reduced = useReducedMotion();
  const sceneryX = useSpring(0, { stiffness: 60, damping: 18 });
  const sceneryY = useSpring(0, { stiffness: 60, damping: 18 });
  const position = useSpring(initialIndex, { stiffness: 165, damping: 23, mass: 0.9 });
  const exploreOpacity = useTransform(position, (value) => {
    const progress = Math.abs(value - Math.round(value));
    return mobile ? 1 : Math.max(0, 1 - progress * 3);
  });
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const stepRef = useRef(initialIndex);
  const snapY = useRef<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState<number | null>(null);
  const [photosPaused, setPhotosPaused] = useState(false);
  const photoCount = service.photos.length;
  const photosPlaying = !reduced && !photosPaused && photoCount > 1;
  const swipeStart = useRef<number | null>(null);
  const explore = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; position: number; captured: boolean } | null>(null);
  const suppressClick = useRef(false);
  const { enquiryOpen, whatsappModal, assistantOpen } = useSiteState();

  useEffect(() => {
    // Older browsers need a numeric fallback for division of CSS lengths.
    if (CSS.supports("transform", "scale(calc(1px / 1px))")) return;
    const updateScale = () => {
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      const landscape = matchMedia("(max-width: 960px) and (orientation: landscape) and (max-height: 575px)").matches;
      const reserve = Math.max(0, Math.min(48, 95 - height * 0.1));
      const scale = landscape
        ? Math.min((height - 70) / 590, width * .45 / 530)
        : width <= 1023
          ? Math.min(.9, width / 660, height / 1060)
          : Math.min(width / 1672, (Math.max(640, height) - reserve) / 941);
      stage.current?.style.setProperty("--scale", String(scale));
    };

    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  useEffect(() => {
    if (photo === null || !photosPlaying || !dialog.current?.open) return;
    const timer = window.setTimeout(() => {
      if (dialog.current?.open) {
        setPhoto((current) => current === photo ? wrap(current + 1, photoCount) : current);
      }
    }, photoDelay);
    return () => window.clearTimeout(timer);
  }, [photo, photoCount, photosPlaying]);

  const scrollToSlot = useCallback((slotIndex: number) => {
    const clampedSlot = wrap(slotIndex);
    const trackEl = track.current;
    const stageEl = stage.current;
    if (!trackEl || !stageEl) {
      const next = initialIndex + clampedSlot;
      stepRef.current = next;
      setStep(next);
      if (reduced) position.jump(next);
      else position.set(next);
      return;
    }
    const maxScroll = Math.max(0, trackEl.offsetHeight - stageEl.offsetHeight);
    const trackTop = trackEl.getBoundingClientRect().top + window.scrollY;
    if (matchMedia(mobileQuery).matches) {
      // Let the spring finish the swipe without scrolling back through earlier cards.
      const next = initialIndex + clampedSlot;
      const current = position.get();
      const cycles = Math.round((next - current) / services.length);
      if (cycles) position.jump(current + cycles * services.length);
      stepRef.current = next;
      setStep(next);
      if (reduced) position.jump(next);
      else position.set(next);
      snapY.current = trackTop + clampedSlot / (services.length - 1) * maxScroll;
      window.scrollTo({ top: snapY.current, behavior: "instant" });
      return;
    }
    const targetY = trackTop + SLOT_PROGRESS[clampedSlot] * maxScroll;
    window.scrollTo({ top: targetY, behavior: reduced ? "instant" : "smooth" });
  }, [position, reduced]);

  const move = useCallback((direction: number) => {
    const currentSlot = wrap(stepRef.current - initialIndex);
    scrollToSlot(currentSlot + direction);
  }, [scrollToSlot]);

  useEffect(() => {
    const trackEl = track.current;
    const stageEl = stage.current;
    if (!trackEl || !stageEl) return;
    let raf = 0;
    let trackTop = 0;
    let maxScroll = 0;
    const mobile = matchMedia(mobileQuery);
    const atSnap = () => mobile.matches && snapY.current !== null && Math.abs(window.scrollY - snapY.current) <= 1;
    const syncFromScroll = () => {
      raf = 0;
      if (drag.current?.captured || maxScroll <= 0) return;
      if (atSnap()) return;
      snapY.current = null;
      const progress = Math.max(0, Math.min(1, (window.scrollY - trackTop) / maxScroll));
      const targetPos = initialIndex + (mobile.matches ? progress * (services.length - 1) : progressToOffset(progress));
      if (position.get() !== targetPos) position.jump(targetPos);
      const rounded = Math.round(targetPos);
      if (rounded !== stepRef.current) {
        stepRef.current = rounded;
        setStep(rounded);
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(syncFromScroll);
    };
    const measure = () => {
      trackTop = trackEl.getBoundingClientRect().top + window.scrollY;
      maxScroll = Math.max(0, trackEl.offsetHeight - stageEl.offsetHeight);
      schedule();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(trackEl);
    observer.observe(stageEl);
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
    };
  }, [position]);

  useEffect(() => {
    if (enquiryOpen || whatsappModal.open || assistantOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (dialog.current?.open || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const target = event.target;
      if (target !== document.body && target instanceof Node && !stage.current?.contains(target)) return;
      if (stage.current && stage.current.getBoundingClientRect().bottom < 100) return;
      event.preventDefault();
      move(event.key === "ArrowRight" ? 1 : -1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [move, enquiryOpen, whatsappModal.open, assistantOpen]);

  function trackPointer(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    suppressClick.current = false;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, position: position.get(), captured: false };
  }

  function dragPointer(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    if (!start.captured) {
      const dy = Math.abs(event.clientY - start.y);
      if (dy > 8 && dy > Math.abs(dx)) {
        drag.current = null;
        return;
      }
      if (Math.abs(dx) < 8) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      start.captured = true;
      suppressClick.current = true;
    }
    if (!reduced) position.jump(start.position - Math.max(-0.65, Math.min(0.65, dx / 170)));
  }

  function finishPointer(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    drag.current = null;
    if (!start.captured) return;
    const dx = event.clientX - start.x;
    if (!cancelled && Math.abs(dx) >= 42) move(dx < 0 ? 1 : -1);
    else if (!reduced) position.set(stepRef.current);
  }

  function showDetails() {
    explore.current?.focus({ preventScroll: true });
    setPhoto(0);
    setPhotosPaused(false);
    dialog.current?.showModal();
    if (dialog.current) dialog.current.scrollTop = 0;
  }

  function changePhoto(direction: number) {
    setPhoto((current) => current === null ? null : wrap(current + direction, photoCount));
  }

  return (
    <div className={`gj-theme ${styles.page}`}>
      <div ref={track} className={styles.scrollTrack}>
        <div
          className={styles.stage}
          ref={stage}
          onPointerMove={(event) => {
            if (reduced || event.pointerType !== "mouse" || event.buttons) return;
            sceneryX.set((0.5 - event.clientX / window.innerWidth) * 24);
            sceneryY.set((0.5 - event.clientY / window.innerHeight) * 14);
          }}
          onPointerLeave={() => {
            sceneryX.set(0);
            sceneryY.set(0);
          }}
        >
        <motion.div aria-hidden="true" className={styles.scenery} style={{ x: sceneryX, y: sceneryY }}>
          <img alt="" src="/journey/services/foliage-top-left.webp" className={styles.palmLeft} />
          <img alt="" src="/journey/services/foliage-top-right.webp" className={styles.palmRight} />
          <img alt="" src="/journey/services/foliage-bottom-left.webp" className={styles.foliage} />
        </motion.div>
        <JourneyHeader />
        <div className={styles.canvas}>
          <div className={styles.backdrop} aria-hidden="true">
            <svg viewBox="0 0 1672 941">
              <defs>
                <linearGradient id="services-panel-gold" x2="100%" y2="100%">
                  <stop stopColor="#c58d45" stopOpacity=".25" />
                  <stop offset=".55" stopColor="#f8e3b1" stopOpacity=".52" />
                  <stop offset="1" stopColor="#c7914e" stopOpacity=".32" />
                </linearGradient>
              </defs>
              <path d="M255 268Q226 239 385 180Q397 175 401 186L488 421 332 490Z" />
              <path d="M456 135Q454 128 462 125L612 93Q621 91 622 101L655 397 524 456Z" />
              <path d="M1116 114Q1118 104 1128 106L1265 139Q1274 141 1271 150L1163 451 1050 390Z" />
              <path d="M1309 199Q1314 189 1323 195Q1416 244 1395 272L1301 489 1222 425Z" />
            </svg>
          </div>
          <section
            aria-label="Services"
            aria-roledescription="carousel"
            className={styles.gallery}
          >
            <p className={styles.eyebrow}>Our Services</p>
            <h1><span>What We</span> <span className={styles.script}>Offer</span></h1>
            <svg className={styles.ornament} width="1672" height="260" aria-hidden="true" fill="none" stroke="#b08435">
              <path className={styles.trail} pathLength="1" d="M697 182H821M850 182H937C984 182 1038 164 1062 127" />
              <path className={styles.star} d="M836 173Q838 180 845 182Q838 184 836 191Q834 184 827 182Q834 180 836 173Z" strokeWidth="2" />
              <path className={styles.plane} d="M1075 110Q1073 108 1071 112L1067 117 1057 118 1055 121 1065 121 1061 127 1057 127 1056 129 1061 130 1064 133 1066 132 1065 128 1069 122 1075 129 1077 127 1072 118 1076 113Z" fill="#0d3226" stroke="none" />
            </svg>
            <p className={styles.categories}><span>Travel</span> · <span>Transport</span> · <span>Events</span></p>
            <div
              className={styles.cards}
              onPointerDown={trackPointer}
              onPointerMove={dragPointer}
              onPointerUp={(event) => finishPointer(event)}
              onPointerCancel={(event) => finishPointer(event, true)}
              onLostPointerCapture={(event) => {
                if (event.target === event.currentTarget) finishPointer(event, true);
              }}
              onPointerLeave={(event) => {
                if (!drag.current?.captured) finishPointer(event, true);
              }}
              onClickCapture={(event) => {
                if (event.detail && suppressClick.current) {
                  event.preventDefault();
                  event.stopPropagation();
                }
              }}
            >
              {copies.map((item, index) => (
                <ServiceCard
                  key={index}
                  service={item}
                  index={index}
                  mobile={mobile}
                  position={position}
                  step={step}
                  onSelect={() => {
                    const offset = relativeSlot(index, step);
                    if (!offset) return showDetails();
                    move(offset);
                    explore.current?.focus({ preventScroll: true });
                  }}
                />
              ))}
              <motion.button
                ref={explore}
                type="button"
                className={styles.explore}
                style={{ opacity: exploreOpacity }}
                onClick={showDetails}
                aria-haspopup="dialog"
                aria-label={`Explore ${service.title}`}
              >
                <span key={service.kind}>Explore</span> <ArrowRight size={23} strokeWidth={1.45} aria-hidden="true" />
              </motion.button>
            </div>
            <p className={styles.counter} aria-hidden="true"><span key={service.kind}>{String(selected + 1).padStart(2, "0")}</span> / {String(services.length).padStart(2, "0")} <span>Our Services</span></p>
            <button type="button" className={`${styles.round} ${styles.previous}`} onClick={() => move(-1)} aria-label="Previous service">
              <ArrowLeft size={19} strokeWidth={1.5} aria-hidden="true" />
            </button>
            <div className={styles.dots}>
              {services.map((item, index) => (
                <button key={item.kind} type="button" aria-label={`Show ${item.title}`} aria-current={index === selected ? "true" : undefined}
                  onClick={() => scrollToSlot(wrap(index - initialIndex))} />
              ))}
            </div>
            <button type="button" className={`${styles.round} ${styles.next}`} onClick={() => move(1)} aria-label="Next service">
              <ArrowRight size={19} strokeWidth={1.5} aria-hidden="true" />
            </button>
            <span className="sr-only" role="status">{service.title}, {selected + 1} of {services.length}</span>
          </section>
        </div>
        </div>
      </div>
      <QuickContact />

      <dialog
        className={styles.dialog}
        ref={dialog}
        aria-labelledby="service-detail-title"
        aria-describedby="service-detail-description"
        onClose={() => {
          swipeStart.current = null;
          setPhoto(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onKeyDown={(event) => {
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          changePhoto(event.key === "ArrowRight" ? 1 : -1);
        }}
      >
        <div className={styles.detail} data-kind={service.kind}>
          <button type="button" className={styles.close} aria-label="Back to services" onClick={() => dialog.current?.close()}>
            <X size={21} aria-hidden="true" />
          </button>
          <div
            className={styles.album}
            role="group"
            aria-label={`${service.title} photos`}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("button")) return;
              swipeStart.current = event.clientX;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerUp={(event) => {
              if (!event.isPrimary || swipeStart.current === null) return;
              const dx = event.clientX - swipeStart.current;
              swipeStart.current = null;
              if (Math.abs(dx) > 40) changePhoto(dx < 0 ? 1 : -1);
            }}
            onPointerCancel={() => { swipeStart.current = null; }}
          >
            {photo !== null && (
              <>
                {service.photos.map((item, index) => (
                  <Image
                    key={item.src}
                    src={item.src}
                    alt={item.alt}
                    draggable={false}
                    fill
                    sizes="(max-width: 760px) 96vw, 440px"
                    unoptimized={item.src.endsWith(".webp")}
                    className={styles.detailPhoto}
                    aria-hidden={index !== photo}
                  />
                ))}
                <div className={styles.photoBar}>
                  <span aria-live={photosPlaying ? "off" : "polite"} aria-atomic="true" key={service.kind}>
                    <span className="sr-only">Photo {photo + 1} of {photoCount}. </span>
                    <span className={styles.caption} key={photo}>{service.photos[photo].caption}</span>
                  </span>
                  {!reduced && photoCount > 1 && (
                    <button
                      type="button"
                      aria-label={photosPlaying ? "Pause photo rotation" : "Resume photo rotation"}
                      onClick={() => setPhotosPaused((paused) => !paused)}
                    >
                      {photosPlaying ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                    </button>
                  )}
                  <button type="button" aria-label="Previous photo" onClick={() => changePhoto(-1)}><ArrowLeft size={20} aria-hidden="true" /></button>
                  <button type="button" aria-label="Next photo" onClick={() => changePhoto(1)}><ArrowRight size={20} aria-hidden="true" /></button>
                  <div className={styles.progress} aria-hidden="true">
                    {service.photos.map((item, index) => <span key={item.src} data-current={photo === index} />)}
                  </div>
                </div>
              </>
            )}
          </div>
          <div className={styles.detailCopy}>
            <div className={styles.detailLabel}><ServiceEmblem service={service} />{service.category}</div>
            <h2 id="service-detail-title">{service.lines[0]} <span className={styles.script}>{service.lines[1]}</span></h2>
            <p id="service-detail-description">{service.description}</p>
            <ul>
              {service.offerings.map(({ label, icon: Icon }) => (
                <li key={label}><Icon size={19} strokeWidth={1.6} aria-hidden="true" />{label}</li>
              ))}
            </ul>
            <div className={styles.detailActions}>
              <Link href="/contact#enquiry" className={styles.primary} onClick={() => dialog.current?.close()}>
                Enquire now <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              {service.kind === "VEHICLE" && (
                <Link className={styles.catalogue} href="/fleet" onClick={() => dialog.current?.close()}>
                  <span className={styles.catalogueIcon}><Car size={17} aria-hidden="true" /></span>
                  View the fleet <ArrowRight className={styles.catalogueArrow} size={16} aria-hidden="true" />
                </Link>
              )}
            </div>
            <PhoneLinks />
          </div>
        </div>
      </dialog>
    </div>
  );
}
