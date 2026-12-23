"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, Mouse, Phone, X } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { JourneyHeader, QuickContact } from "@/components/journey/journey-controls";
import { ServicePanel, type PanelRequest } from "@/components/journey/service-panel";
import { AssistantWidget } from "@/components/layout/assistant-widget";
import { services, servicePhones, type Service } from "./services-data";
import styles from "./services.module.css";

const enquiryPanels = {
  TOUR: "tours",
  VEHICLE: "vehicles",
  EVENT: "events",
  PLAN: "contact",
} as const;

const initialIndex = 1;
const copies = [...services, ...services];
const wrap = (index: number, size: number = services.length) => ((index % size) + size) % size;
const relativeSlot = (index: number, position: number) => wrap(index - position + copies.length / 2, copies.length) - copies.length / 2;

const TRANSITION_BANDS = [
  { holdEnd: 0.08, moveEnd: 0.28 },
  { holdEnd: 0.4, moveEnd: 0.6 },
  { holdEnd: 0.72, moveEnd: 0.9 },
] as const;

// Scroll progress midpoints for each card's dwell plateau (0..3).
const SLOT_PROGRESS = [0, 0.34, 0.66, 0.96] as const;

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
  [166, 362, 195, 387, 335, 706, 317, 684],
  [190, 372, 264, 436, 397, 754, 337, 701],
  [288, 387, 594, 309, 698, 834, 414, 777],
  [664, 250, 1127, 324, 975, 886, 528, 816],
  [1105, 366, 1401, 350, 1299, 750, 989, 871],
  [1423, 402, 1466, 369, 1342, 672, 1300, 712],
  [1454, 389, 1484, 363, 1364, 647, 1332, 680],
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

function ServiceCard({ service, index, position, step, onSelect }: {
  service: Service;
  index: number;
  position: MotionValue<number>;
  step: number;
  onSelect: () => void;
}) {
  const slot = useTransform(position, (value) => relativeSlot(index, value));
  const transform = useTransform(slot, projectCard);
  const zIndex = useTransform(slot, (value) => 100 - Math.round(Math.abs(value) * 10));
  const distance = useTransform(slot, Math.abs);
  const opacity = useTransform(distance, [2, 2.7], [1, 0]);
  const visibility = useTransform(distance, (value) => value < 2.7 ? "visible" : "hidden");
  // Compensate for foreshortening so type stays clear as each poster turns.
  const copyTransform = useTransform(slot, [-1, 0, 1], [
    "translate(8px, 24px) skewY(-1deg) scale(.85, .77)",
    "translate(2px, -1px) skewY(-2deg) scale(1.014, 1)",
    "translate(10px, 41px) skewY(3deg) scale(.91, .94)",
  ]);
  // Keep horizons near level while the printed frames slope up at the edges.
  const photoTransform = useTransform(slot, [-1, 0, 1], [
    "translate(-43px, -5px) skew(-16deg, -4deg) scale(.96, 1.11)",
    "translate(-6px, 8px) skew(7deg, -8deg) scale(1.1, 1.17)",
    "translate(13px, 24px) skew(10deg, 4deg) scale(1.3, 1.24)",
  ]);
  const edgeFade = useTransform(distance, [1.12, 1.88], [1, .5]);
  const edgeZoom = useTransform(distance, [1.25, 2], [1, 1.35]);
  const curve = useTransform(slot, [-1, 0, 1], [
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
  return (
    <div className={styles.phones}>
      {servicePhones.map((phone) => (
        <a key={phone.href} href={phone.href}><Phone size={15} aria-hidden="true" /> {phone.display}</a>
      ))}
    </div>
  );
}

export function ServicesGallery() {
  const [step, setStep] = useState(initialIndex);
  const [panel, setPanel] = useState<PanelRequest | null>(null);
  const selected = wrap(step);
  const service = services[selected];
  const reduced = useReducedMotion();
  const sceneryX = useSpring(0, { stiffness: 60, damping: 18 });
  const sceneryY = useSpring(0, { stiffness: 60, damping: 18 });
  const position = useSpring(initialIndex, { stiffness: 165, damping: 23, mass: 0.9 });
  const exploreOpacity = useTransform(position, (value) => {
    const progress = Math.abs(value - Math.round(value));
    return Math.max(0, 1 - progress * 3);
  });
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const stepRef = useRef(initialIndex);
  const opener = useRef<HTMLButtonElement | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState<number | null>(null);
  const swipeStart = useRef<number | null>(null);
  const explore = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; position: number; captured: boolean } | null>(null);
  const suppressClick = useRef(false);
  const { openEnquiry, enquiryOpen, searchOpen, wishlistOpen, whatsappModal, assistantOpen } = useSiteState();

  useEffect(() => {
    // Older browsers need a numeric fallback for division of CSS lengths.
    if (CSS.supports("transform", "scale(calc(1px / 1px))")) return;
    const updateScale = () => {
      const width = document.documentElement.clientWidth;
      const reserve = Math.max(0, Math.min(48, 105 - window.innerHeight * 0.1));
      const height = Math.max(640, window.innerHeight) - reserve;
      const scale = width <= 1023 ? Math.min(width / 660, 0.9) : Math.min(width / 1672, height / 941);
      stage.current?.style.setProperty("--scale", String(scale));
    };

    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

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
    const targetY = trackTop + SLOT_PROGRESS[clampedSlot] * maxScroll;
    window.scrollTo({ top: targetY, behavior: reduced ? "instant" : "smooth" });
  }, [position, reduced]);

  const move = useCallback((direction: number) => {
    const currentSlot = wrap(stepRef.current - initialIndex);
    scrollToSlot(currentSlot + direction);
  }, [scrollToSlot]);

  useEffect(() => {
    let raf = 0;
    const syncFromScroll = () => {
      raf = 0;
      if (drag.current?.captured) return;
      const trackEl = track.current;
      const stageEl = stage.current;
      if (!trackEl || !stageEl) return;
      const maxScroll = Math.max(0, trackEl.offsetHeight - stageEl.offsetHeight);
      if (maxScroll <= 0) return;
      const progress = Math.max(0, Math.min(1, -trackEl.getBoundingClientRect().top / maxScroll));
      const targetPos = initialIndex + progressToOffset(progress);
      position.jump(targetPos);
      const rounded = Math.round(targetPos);
      if (rounded !== stepRef.current) {
        stepRef.current = rounded;
        setStep(rounded);
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(syncFromScroll);
    };
    syncFromScroll();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [position]);

  useEffect(() => {
    if (panel || assistantOpen || enquiryOpen || searchOpen || wishlistOpen || whatsappModal.open) return;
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
  }, [move, panel, assistantOpen, enquiryOpen, searchOpen, wishlistOpen, whatsappModal.open]);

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

  function openPanel(request: PanelRequest, trigger: HTMLButtonElement) {
    opener.current = trigger;
    setPanel(request);
  }

  function closePanel() {
    setPanel(null);
    requestAnimationFrame(() => opener.current?.focus({ preventScroll: true }));
  }

  function showDetails() {
    explore.current?.focus({ preventScroll: true });
    setPhoto(0);
    dialog.current?.showModal();
    if (dialog.current) dialog.current.scrollTop = 0;
  }

  function changePhoto(direction: number) {
    setPhoto((current) => current === null ? null : wrap(current + direction, service.photos.length));
  }

  function enquire(item: Service) {
    if (item.kind === "PLAN") {
      dialog.current?.close();
      document.getElementById("service-contact")?.scrollIntoView();
      document.getElementById("service-contact-title")?.focus({ preventScroll: true });
      return;
    }
    dialog.current?.close();
    openEnquiry({ kind: item.kind, prefillMessage: `I’d like to enquire about ${item.title.toLowerCase()}.` });
  }

  return (
    <div className={`gj-theme ${styles.page}`}>
      <div ref={track} className={styles.scrollTrack}>
        <div
          className={`${styles.stage} grain`}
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
          <div className={styles.skyline} />
          <img alt="" src="/journey/ui/leaf-tl.webp" className={styles.palmLeft} />
          <img alt="" src="/journey/ui/leaf-tr.webp" className={styles.palmRight} />
          <img alt="" src="/journey/ui/leaf-bl.webp" className={styles.foliage} />
        </motion.div>
        <JourneyHeader
          active={panel?.type === "contact" ? "contact" : "services"}
          onContact={(event) => openPanel({ type: "contact" }, event.currentTarget)}
          onEnquire={(event) => openPanel({ type: enquiryPanels[service.kind] }, event.currentTarget)}
        />
        <div className={styles.canvas}>
          <div className={styles.backdrop} aria-hidden="true">
            <svg viewBox="0 0 1672 941">
              <path d="M183 290Q170 250 343 196L433 462 276 523Z" />
              <path d="M408 136Q510 108 597 96L631 457 487 493Z" />
              <path d="M1159 113Q1247 124 1332 152L1233 415 1073 400Z" />
              <path d="M1376 208Q1467 248 1470 289L1373 500 1287 422Z" />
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
              <path className={styles.trail} pathLength="1" d="M681 197H822M854 197H935C985 197 1052 185 1096 135" />
              <path className={styles.star} transform="translate(0 4)" d="M838 183Q840 191 848 193Q840 195 838 203Q836 195 828 193Q836 195 838 183Z" strokeWidth="2" />
              <path className={styles.plane} d="M1108 116Q1106 114 1104 118L1100 123 1089 125 1087 128 1098 127 1094 135 1090 135 1089 137 1094 138 1097 141 1098 140 1096 136 1102 128 1108 137 1110 135 1105 125 1108 119Z" fill="#0d3226" stroke="none" />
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
            <a className={styles.scroll} href="#service-contact" aria-label="Scroll to contact">
              <span>Scroll</span><span><Mouse size={34} strokeWidth={1.35} aria-hidden="true" /><ChevronDown size={14} aria-hidden="true" /></span>
            </a>
            <span className="sr-only" role="status">{service.title}, {selected + 1} of {services.length}</span>
          </section>
        </div>
        </div>
      </div>

      <QuickContact />
      <AssistantWidget hideTrigger />
      {panel && <ServicePanel request={panel} onClose={closePanel} estimator={null} />}

      <section className={styles.contact} id="service-contact" aria-labelledby="service-contact-title">
        <h2 id="service-contact-title" tabIndex={-1}>Plan <span className={styles.script}>With Us</span></h2>
        <div>
          <div className={styles.detailActions}>
            {services.filter((item) => item.kind !== "PLAN").map((item) => (
              <button key={item.kind} type="button" className={styles.primary} onClick={() => enquire(item)}>
                {item.title} <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            ))}
          </div>
          <PhoneLinks />
        </div>
      </section>

      <dialog
        className={styles.dialog}
        ref={dialog}
        aria-labelledby="service-detail-title"
        aria-describedby="service-detail-description"
        onClose={() => setPhoto(null)}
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
                  <span aria-live="polite" aria-atomic="true" key={service.kind}>
                    <span className="sr-only">Photo {photo + 1} of {service.photos.length}. </span>
                    <span className={styles.caption} key={photo}>{service.photos[photo].caption}</span>
                  </span>
                  <button type="button" aria-label="Previous photo" onClick={() => changePhoto(-1)}><ArrowLeft size={20} /></button>
                  <button type="button" aria-label="Next photo" onClick={() => changePhoto(1)}><ArrowRight size={20} /></button>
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
              <button type="button" className={styles.primary} onClick={() => enquire(service)}>
                {service.kind === "PLAN" ? "Choose a service" : "Enquire now"} <ArrowUpRight size={16} aria-hidden="true" />
              </button>
              <Link className={styles.catalogue} href={service.href} onClick={() => dialog.current?.close()}>{service.catalogueLabel} <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
            <PhoneLinks />
          </div>
        </div>
      </dialog>
    </div>
  );
}
