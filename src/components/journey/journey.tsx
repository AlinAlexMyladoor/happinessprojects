"use client";

import Link from "next/link";

import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { useSiteState } from "@/components/providers/site-state";
import { JourneyHeader, QuickContact } from "./journey-controls";
import { ServicePanel, type PanelRequest } from "./service-panel";
import { ToursHero } from "./tours-hero";
import { VehiclesHero } from "./vehicles-hero";
import { EventsHero } from "./events-hero";
import { GoldPillButton } from "./gold-pill-button";
import { chapters, loopStart, clamp, copy, ease, segment, fallbacks, type Chapter } from "./timeline";
import type { Rig } from "./flight";
import dynamic from "next/dynamic";
import "./journey.css";
import "./journey-mobile.css";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/manrope/wght.css";

const mobileQuery = "(max-width: 1023px)";
const serviceHeroes = [
  { id: "tours", Hero: ToursHero },
  { id: "vehicles", Hero: VehiclesHero },
  { id: "events", Hero: EventsHero },
] as const;
const World = dynamic(() => import("./world"), { ssr: false });
class StageBoundary extends Component<{ children: ReactNode; failed: () => void }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch() {
    this.props.failed();
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}

const aliases: Record<string, Chapter> = {
  home: "opening",
  discover: "tours",
  travel: "vehicles",
  celebrate: "events",
  kerala: "tours",
  create: "closing",
  remember: "closing",
};

export function Journey({ estimator }: { estimator: ReactNode }) {
  const { catalog, assistantOpen, enquiryOpen } = useSiteState();
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const sync = useRef<() => void>(() => {});
  const opener = useRef<HTMLElement | null>(null);
  const locked = useRef(false);
  const looping = useRef(false);
  const loopVeil = useRef<HTMLDivElement>(null);
  const loopAnimation = useRef<Animation | null>(null);
  const progress = useRef(0);
  const active = useRef(0);
  const [chapter, setChapter] = useState(0);
  const [paused, setPaused] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [reduced, setReduced] = useState(false);
  // Select the loading preview and respect reduced motion before starting WebGL.
  const [mobile, setMobile] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const query = matchMedia(mobileQuery);
    const update = () => setMobile(query.matches);
    setReduced(matchMedia("(prefers-reduced-motion: reduce)").matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const [failed, setFailed] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const showWorld = mobile !== null && !failed && !(mobile && reduced);
  const preview = mobile && !ready && showWorld;
  useEffect(() => {
    if (!showWorld) setReady(false);
  }, [showWorld]);
  const success = useCallback(() => setReady(true), []);
  const failure = useCallback(() => setFailed(true), []);

  const wrapToOpening = useCallback((still: boolean) => {
    if (looping.current || locked.current) return;
    const reset = () => {
      window.scrollTo({ top: 0, behavior: "instant" });
      progress.current = 0;
      sync.current();
    };
    const veil = loopVeil.current;
    if (still || !veil) {
      reset();
      return;
    }

    looping.current = true;
    const opacity = Number(getComputedStyle(veil).opacity);
    loopAnimation.current?.cancel();
    const cover = veil.animate([{ opacity }, { opacity: 1 }], {
      duration: Math.max(80, 320 * (1 - opacity)),
      easing: "ease-out",
      fill: "forwards",
    });
    loopAnimation.current = cover;
    void cover.finished.then(() => {
      if (!locked.current) reset();
      looping.current = false;
      const reveal = veil.animate(
        [{ opacity: 1 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }],
        { duration: 700, easing: "ease-in-out" },
      );
      loopAnimation.current = reveal;
      cover.cancel();
      void reveal.finished.then(() => {
        loopAnimation.current = null;
      }, () => {});
    }, () => {});
  }, []);

  useEffect(() => () => {
    loopAnimation.current?.cancel();
    loopAnimation.current = null;
    looping.current = false;
  }, []);

  useEffect(() => {
    if (matchMedia(mobileQuery).matches || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIntroDone(true);
      return;
    }
    const timer = window.setTimeout(() => setIntroDone(true), 4350);
    return () => window.clearTimeout(timer);
  }, []);
  const [panel, setPanel] = useState<PanelRequest | null>(null);
  const overlayOpen = !!panel || assistantOpen || enquiryOpen;
  const ribbonFrame = useRef<Rig>({ progress: 0, paused: false, x: 0, y: 0, turn: 0 });
  const drag = useRef<{ id: number; x: number; y: number; turn: number; rotating: boolean } | null>(null);
  const go = useCallback(
    (id: Chapter, behavior?: ScrollBehavior) => {
      const node = track.current;
      if (!node || locked.current) return;
      setAutoPlay(false);
      const stop = chapters.find((item) => item.id === id)?.stop ?? 0;
      const top = window.scrollY + node.getBoundingClientRect().top;
      window.scrollTo({
        top: top + (node.offsetHeight - (stage.current?.offsetHeight ?? window.innerHeight)) * stop,
        behavior:
          behavior ?? (matchMedia("(prefers-reduced-motion: reduce)").matches || paused ? "instant" : "smooth"),
      });
    },
    [paused],
  );

  const open = useCallback((request: PanelRequest, trigger?: HTMLElement) => {
    setAutoPlay(false);
    window.scrollTo({ top: window.scrollY, behavior: "instant" });
    opener.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    locked.current = true;
    ribbonFrame.current.paused = true;
    ribbonFrame.current.invalidate?.();
    setPanel(request);
  }, []);

  const close = useCallback(() => {
    locked.current = false;
    setPanel(null);
    requestAnimationFrame(() => {
      if (opener.current?.isConnected && opener.current.getClientRects().length)
        opener.current.focus({ preventScroll: true });
      else stage.current?.querySelector<HTMLElement>(".gj-brand")?.focus({ preventScroll: true });
      sync.current();
    });
  }, []);

  useEffect(() => {
    if (panel?.type === "estimator" && enquiryOpen) close();
  }, [close, enquiryOpen, panel]);

  useEffect(() => {
    if (overlayOpen) {
      setAutoPlay(false);
      return;
    }
    if (!autoPlay || paused || reduced) return;
    const node = track.current;
    const host = stage.current;
    if (!node || !host) return;
    const maxScroll = Math.max(1, node.offsetHeight - host.offsetHeight);
    const loopScroll = maxScroll * loopStart;

    let raf = 0;
    let last = performance.now();
    const speed = loopScroll / 34000; // ~34s full cinematic loop with extended Events stage zoom

    const step = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const next = window.scrollY + dt * speed;
      if (!loopAnimation.current) {
        window.scrollTo({ top: next, behavior: "instant" });
      }
      raf = requestAnimationFrame(step);
    };
    const cancel = () => setAutoPlay(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " && e.target instanceof Element && e.target.closest(".gj-motion")) return;
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) cancel();
    };
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchmove", cancel, { passive: true });
    window.addEventListener("keydown", onKey);
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchmove", cancel);
      window.removeEventListener("keydown", onKey);
    };
  }, [autoPlay, paused, reduced, overlayOpen]);

  useEffect(() => {
    const host = stage.current;
    const rail = track.current;
    if (!host || !rail) return;
    let raf = 0;
    let trackTop = 0;
    let travel = 1;
    let pointerWidth = 1;
    let pointerHeight = 1;
    let pointerDirty = false;
    let paintedProgress = -1;
    let paintedStill = false;
    let paintedLocked = false;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const nativeScenes = CSS.supports("animation-timeline: scroll(root)") && CSS.supports("animation-range: 0% 100%");
    const slides = nativeScenes ? null : host.querySelectorAll<HTMLElement>(".gj-mobile-scene");
    const minimal = () => motion.matches || paused;

    function paint() {
      raf = 0;
      if (!host) return;
      const pointerChanged = pointerDirty;
      if (pointerChanged) {
        pointerDirty = false;
        host.style.setProperty("--gj-px", ribbonFrame.current.x.toFixed(4));
        host.style.setProperty("--gj-py", ribbonFrame.current.y.toFixed(4));
      }
      const still = minimal();
      if (!locked.current) {
        const next = clamp((window.scrollY - trackTop) / travel);
        if (next >= loopStart) {
          wrapToOpening(still);
        } else {
          // Reverse scrolling during the fade keeps the current journey position.
          if (looping.current) {
            loopAnimation.current?.cancel();
            loopAnimation.current = null;
            looping.current = false;
          }
          progress.current = next;
        }
      }
      const p = progress.current;
      if (p === paintedProgress && still === paintedStill && locked.current === paintedLocked) {
        if (pointerChanged) ribbonFrame.current.invalidate?.();
        return;
      }
      paintedProgress = p;
      paintedStill = still;
      paintedLocked = locked.current;
      const idx = segment(p);
      if (idx !== active.current) {
        active.current = idx;
        setChapter(idx);
      }
      // Crossfade the rendered views over the same camera intervals as the text.
      slides?.forEach((slide, index) => {
        const start = [0, .09, .33, .59, .79][index];
        const end = [.22, .46, .74, .91, 1][index];
        const opacity = index === 0 ? 1 : ease(start, start + .12, p);
        slide.style.opacity = String(opacity);
        slide.style.transform = `scale(${1 + .12 * clamp((p - start) / (end - start))})`;
      });
      const light = 1 - ease(0.145, 0.215, p);
      const decor = 1 - ease(0.005, 0.065, p);
      host.style.setProperty("--gj-light", still ? (idx === 0 ? "1" : "0") : String(light));
      host.style.setProperty("--gj-decor", still ? (idx === 0 ? "1" : "0") : String(decor));
      host.dataset.light = String(still ? idx === 0 : p < 0.173);
      host.style.setProperty("--gj-progress", String(p));
      const start = [0, 0.165, 0.427, 0.695, 0.985][idx];
      const reveal = idx === 0 ? 1 : ease(start, start + (idx === 4 ? 0.035 : 0.06), p);
      // Dissolve Tours cleanly as the bus appears (~0.372), Vehicles as the event area appears (~0.642),
      // and Events cleanly right as the camera approaches and passes under the tent (~0.790..0.840).
      const conceal =
        idx === 0
          ? 1 - ease(0.015, 0.135, p)
          : idx === 1
            ? 1 - ease(0.315, 0.372, p)
            : idx === 2
              ? 1 - ease(0.585, 0.642, p)
              : idx === 3
                ? 1 - ease(0.79, 0.84, p)
                : 1;
      const veil = still ? 0 : ease(0.955, loopStart, p);
      const copyVal = still ? 1 : reveal * conceal;
      host.style.setProperty("--gj-veil", String(veil));
      host.style.setProperty("--gj-copy", String(copyVal));
      host.dataset.copyVisible = String(copyVal > 0.001);
      host.style.setProperty("--gj-lift", still ? "0px" : `${(1 - reveal) * 22 - (1 - conceal) * 18}px`);
      host.style.setProperty("--gj-clip", still ? "0%" : `${(1 - reveal) * 27 + (1 - conceal) * 29}%`);

      const rig = ribbonFrame.current;
      if (mobile && !still && !overlayOpen && p !== rig.progress) rig.scrollingUntil = performance.now() + 96;
      rig.progress = still ? chapters[idx].stop : p;
      rig.paused = !!mobile || still || overlayOpen || locked.current;
      rig.invalidate?.();
    }

    function invalidate() {
      if (!raf) raf = requestAnimationFrame(paint);
    }
    const onMotion = () => {
      setReduced(motion.matches);
      invalidate();
    };
    const pointer = (event: PointerEvent) => {
      if (minimal() || locked.current || event.pointerType !== "mouse") return;
      ribbonFrame.current.x = event.clientX / pointerWidth - 0.5;
      ribbonFrame.current.y = event.clientY / pointerHeight - 0.5;
      pointerDirty = true;
      invalidate();
    };
    const resetPointer = () => {
      ribbonFrame.current.x = 0;
      ribbonFrame.current.y = 0;
      pointerDirty = true;
      invalidate();
    };

    const measure = () => {
      trackTop = rail.getBoundingClientRect().top + window.scrollY;
      travel = Math.max(1, rail.offsetHeight - host.offsetHeight);
      pointerWidth = Math.max(1, host.clientWidth);
      pointerHeight = Math.max(1, host.clientHeight);
      invalidate();
    };
    sync.current = invalidate;
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    observer.observe(host);
    window.addEventListener("scroll", invalidate, { passive: true });
    window.addEventListener("resize", measure);
    motion.addEventListener("change", onMotion);
    host.addEventListener("pointermove", pointer);
    host.addEventListener("pointerleave", resetPointer);
    const visibility = () => {
      host.dataset.hidden = String(document.hidden);
    };
    document.addEventListener("visibilitychange", visibility);
    resetPointer();
    visibility();
    onMotion();
    measure();
    host.dataset.ready = "true";
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", invalidate);
      window.removeEventListener("resize", measure);
      motion.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", visibility);
      host.removeEventListener("pointermove", pointer);
      host.removeEventListener("pointerleave", resetPointer);
    };
  }, [mobile, preview, paused, overlayOpen, wrapToOpening]);

  const initialGo = useRef(go);
  useEffect(() => {
    const followHash = () => {
      const hash = location.hash.slice(1);
      if (hash === "estimator" || hash === "plan") {
        open({ type: "estimator" });
        return;
      }
      const id = chapters.find((item) => item.id === hash)?.id ?? aliases[hash];
      if (id) initialGo.current(id, "instant");
    };
    followHash();
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, [open]);

  const scene = copy[chapter];
  // Build the mobile titles once so crossing a chapter boundary doesn't create
  // new SVG elements or lay out each letter during a swipe.
  const titles = useMemo(() => serviceHeroes.map(({ id, Hero }) => ({
    id,
    content: <Hero paused={!!mobile || paused || reduced} onAction={event => open({ type: id }, event.currentTarget)} />,
  })), [mobile, paused, reduced, open]);
  const serviceRail = [
    { num: "01", id: "tours" as Chapter, label: "TOURS", aria: "Tours", start: 0, span: 0.43 },
    { num: "02", id: "vehicles" as Chapter, label: "VEHICLES", aria: "Vehicles", start: 0.43, span: 0.27 },
    { num: "03", id: "events" as Chapter, label: "EVENTS", aria: "Events", start: 0.7, span: 0.292 },
  ];

  function rotate(node: HTMLElement, angle: number) {
    const r = ribbonFrame.current;
    r.turn = Math.max(-0.698, Math.min(0.698, angle));
    node.setAttribute("aria-valuenow", String(Math.round((r.turn * 180) / Math.PI)));
    r.invalidate?.();
  }
  const fallback = fallbacks[scene.id];
  return (
    <div className="gj" ref={track}>
      <div
        className="gj-stage"
        ref={stage}
        data-light="true"
        data-paused={paused || reduced || overlayOpen}
        data-entered={!mobile && (ready || failed) && introDone}
        data-chapter={scene.id}
        data-renderer={failed || (mobile && reduced) ? "fallback" : ready ? "webgl" : "loading"}
      >
        {preview && chapters.map(({ id }, index) => (
          <picture key={id} className="gj-mobile-scene" aria-hidden="true">
            <source media="(orientation: portrait)" srcSet={`/journey/mobile/${id}-portrait.webp`} />
            <img alt="" decoding="async" fetchPriority={index ? "low" : "high"}
              src={`/journey/mobile/${id}-wide.webp`}
              onError={({ currentTarget: image }) => {
                image.parentElement?.querySelector("source")?.remove();
                if (!image.src.endsWith(fallbacks[id])) image.src = fallbacks[id];
              }}
            />
          </picture>
        ))}
        {!preview && (!ready || !showWorld) && (
          <picture key={"fallback-" + scene.id} className="gj-fallback" aria-hidden="true">
            {mobile === null && (
              <>
                <source media="(max-width: 1023px) and (orientation: portrait)" srcSet="/journey/mobile/opening-portrait.webp" />
                <source media="(max-width: 1023px)" srcSet="/journey/mobile/opening-wide.webp" />
              </>
            )}
            {(failed || mobile) && (
              <source media="(max-aspect-ratio:3/4)" srcSet={"/journey/" + scene.id + "-portrait.webp"} />
            )}
            <img
              alt=""
              src={failed || mobile ? "/journey/" + scene.id + ".webp" : "/story/studio.webp"}
              fetchPriority="high"
              onError={(event) => {
                const node = event.currentTarget;
                node.parentElement?.querySelector("source")?.removeAttribute("srcset");
                if (!node.src.endsWith(fallback)) node.src = fallback;
              }}
            />
          </picture>
        )}
        {showWorld && (
          <div className="gj-world" aria-hidden="true">
            <StageBoundary failed={failure}>
              <World rig={ribbonFrame} loaded={success} failed={failure} still={paused || reduced || overlayOpen} />
            </StageBoundary>
          </div>
        )}
        {scene.id === "vehicles" && !failed && (!mobile || !reduced) && (
          <div
            className="gj-orbit"
            role="slider"
            tabIndex={0}
            aria-label="Rotate vehicle"
            aria-valuemin={-40}
            aria-valuemax={40}
            aria-valuenow={Math.round((ribbonFrame.current.turn * 180) / Math.PI)}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              const rotating = e.pointerType !== "touch";
              drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, turn: ribbonFrame.current.turn, rotating };
              if (rotating) e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const start = drag.current;
              if (!start || start.id !== e.pointerId) return;
              const dx = e.clientX - start.x;
              if (!start.rotating) {
                const dy = Math.abs(e.clientY - start.y);
                if (dy >= 8 && dy >= Math.abs(dx)) {
                  drag.current = null;
                  return;
                }
                if (Math.abs(dx) < 8) return;
                start.rotating = true;
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
              }
              rotate(e.currentTarget, start.turn + dx * 0.008);
            }}
            onLostPointerCapture={(e) => {
              if (drag.current?.id === e.pointerId) drag.current = null;
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                rotate(e.currentTarget, ribbonFrame.current.turn + (e.key === "ArrowLeft" ? -0.12 : 0.12));
              }
            }}
          />
        )}
        <div className="gj-atmosphere" aria-hidden="true" />
        <div className="gj-grade" aria-hidden="true" />
        <div ref={loopVeil} className="gj-loop-veil" aria-hidden="true" />
        {/* Opening-only exact extracted corner foliage & etched heritage skyline */}
        <div className="gj-opening-decor" aria-hidden="true">
          <img src="/journey/ui/leaf-tl.webp" alt="" className="gj-leaf-tl" />
          <img src="/journey/ui/leaf-tr.webp" alt="" className="gj-leaf-tr" />
          <img src="/journey/ui/heritage-skyline.webp" alt="" className="gj-skyline" />
          <img src="/journey/ui/leaf-bl.webp" alt="" className="gj-leaf-bl" />
        </div>
        <JourneyHeader
          onHome={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            go("opening");
          }}
        />

        {titles.map(({ id, content }) => (mobile || scene.id === id) && (
          <section key={id} className="gj-copy" inert={scene.id !== id} aria-labelledby={`gj-heading-${id}`}>
            {content}
          </section>
        ))}
        {(scene.id === "opening" || scene.id === "closing") && (
          <section className={scene.id === "opening" ? "gj-copy gj-copy-opening" : "gj-copy"} aria-labelledby="gj-heading" key={scene.id}>
            {scene.label && <p className="gj-kicker">{scene.label}</p>}
            <h1 id="gj-heading">
              {scene.lines.map((line, i) => (
                <span key={line} className={scene.id === "opening" ? `gj-line-${i}` : `gj-sline-${i}`}>
                  {line}
                </span>
              ))}
            </h1>
            {scene.id === "opening" && (
              <svg className="gj-gold-swoosh" viewBox="0 0 260 28" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="gj-swoosh-grad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#c78312" />
                    <stop offset="50%" stopColor="#eab035" />
                    <stop offset="100%" stopColor="#cf8b18" />
                  </linearGradient>
                </defs>
                <path d="M4 22 C74 10, 168 4, 254 5 C170 9, 76 16, 4 22 Z" fill="url(#gj-swoosh-grad)" />
              </svg>
            )}
            {scene.description && (
              <p className="gj-description">
                {scene.description.split("\n").map((part, idx, arr) => (
                  <span key={part}>
                    {part}
                    {idx < arr.length - 1 && <br />}
                  </span>
                ))}
              </p>
            )}
            {scene.id === "opening" ? (
              <div className="gj-actions">
                <Link className="gj-book-btn" href="/booking">
                  <span className="gj-book-label">{scene.action}</span>
                  <span className="gj-book-arrow" aria-hidden="true">
                    <svg width="22" height="14" viewBox="0 0 24 14" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 7h21M16 1l6 6-6 6" />
                    </svg>
                  </span>
                </Link>
              </div>
            ) : (
              <div className="gj-actions">
                <button className="gj-button" type="button" onClick={event => open({ type: "contact" }, event.currentTarget)}>
                  {scene.action} <ArrowRight aria-hidden="true" />
                </button>
              </div>
            )}
            {scene.id === "closing" && (
              <div className="gj-contact-inline">
                <a href={`tel:${catalog.settings.phoneE164}`}>{catalog.settings.phoneDisplay}</a>
                <a href="/journey/kerala/credits.txt" target="_blank" rel="noreferrer">3D credits</a>
                {Object.entries(catalog.settings.social)
                  .filter(([, url]) => Boolean(url))
                  .map(([name, url]) => (
                    <a key={name} href={url}>
                      {name}
                    </a>
                  ))}
              </div>
            )}
          </section>
        )}

        <QuickContact />

        <div className="gj-bottom">
          <div className="gj-bottom-pill">
            <button
              className="gj-motion"
              type="button"
              aria-label={
                reduced
                  ? "Reduced motion enabled by system preference"
                  : autoPlay
                    ? "Pause auto-scroll"
                    : "Play journey"
              }
              title={reduced ? "Reduced motion enabled" : autoPlay ? "Pause auto-scroll" : "Play journey"}
              aria-pressed={autoPlay}
              aria-disabled={reduced || undefined}
              onClick={() => {
                if (reduced) return;
                setPaused(false);
                setAutoPlay((value) => !value);
              }}
            >
              {autoPlay && !reduced ? (
                <svg width="18" height="20" viewBox="0 0 20 22" fill="currentColor" aria-hidden="true">
                  <rect x="3" y="2" width="5" height="18" rx="1" />
                  <rect x="12" y="2" width="5" height="18" rx="1" />
                </svg>
              ) : (
                <svg width="18" height="20" viewBox="0 0 20 22" fill="currentColor" aria-hidden="true">
                  <path d="M5 2l12 9-12 9z" />
                </svg>
              )}
            </button>
            <nav className="gj-rail" aria-label="Journey chapters">
              {serviceRail.map((item) => (
                <div key={item.id} className="gj-rail-seg">
                  <button
                    type="button"
                    aria-label={item.aria}
                    aria-current={scene.id === item.id ? "step" : undefined}
                    onClick={() => go(item.id)}
                  >
                    <span className="gj-rail-num" aria-hidden="true">{item.num}</span>
                    <span className="gj-rail-label">{item.label}</span>
                  </button>
                  <span className="gj-rail-track" aria-hidden="true">
                    <b
                      style={{
                        width: `calc(clamp(0, (var(--gj-progress, 0) - ${item.start}) / ${item.span}, 1) * 100%)`,
                      }}
                    />
                  </span>
                  <span className="gj-rail-sep" aria-hidden="true" />
                </div>
              ))}
            </nav>
          </div>
        </div>
        {!mobile && <div className="gj-preloader" data-done={(ready || failed) && introDone} aria-hidden="true">
          <div className="gj-preloader-inner">
            <div className="gj-preloader-halo" />
            <div className="gj-preloader-orbit" />
            <div className="gj-preloader-logo">
              <img src="/brand/logo-lockup-nobird.png" alt="" width={800} height={413} />
              <img src="/brand/logo-bird-layer.png" alt="" width={800} height={413} className="gj-preloader-bird-perch" />
              <span className="gj-preloader-sparkle" aria-hidden="true" />
              <svg className="gj-preloader-bird-flyer" viewBox="0 0 93 98" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="gj-bird-body-grad" x1="8" y1="96" x2="78" y2="28" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#0e6487" />
                    <stop offset="32%" stopColor="#0d8290" />
                    <stop offset="68%" stopColor="#1ca08c" />
                    <stop offset="100%" stopColor="#58ba8d" />
                  </linearGradient>
                  <linearGradient id="gj-bird-wing-front-grad" x1="2" y1="12" x2="46" y2="54" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#0c858b" />
                    <stop offset="50%" stopColor="#11988e" />
                    <stop offset="100%" stopColor="#26aa89" />
                  </linearGradient>
                  <linearGradient id="gj-bird-wing-back-grad" x1="33" y1="1" x2="48" y2="38" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#7ec997" />
                    <stop offset="50%" stopColor="#3ca882" />
                    <stop offset="100%" stopColor="#1a928a" />
                  </linearGradient>
                  <linearGradient id="gj-bird-feather-edge" x1="0" y1="12" x2="36" y2="44" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#075469" />
                    <stop offset="100%" stopColor="#108882" />
                  </linearGradient>
                  <linearGradient id="gj-bird-throat-sheen" x1="56" y1="30" x2="66" y2="54" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#9ce0ad" stopOpacity="0.72" />
                    <stop offset="55%" stopColor="#2fb58e" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#0c6f82" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <g className="gj-bird-rig">
                  <g className="gj-wing gj-wing-back">
                    <path
                      d="M47 36 C45 24, 39.5 10.5, 33 1 C27.5 8.5, 25 17, 26.5 25.5 C33.5 27.5, 41 30.5, 47 36 Z"
                      fill="url(#gj-bird-wing-back-grad)"
                    />
                    <g className="gj-wing-back-tips gj-bird-flight-detail">
                      <path
                        d="M33 1 C30.5 7, 29 14, 29.5 21 C31.5 18, 33.5 10, 33 1 Z"
                        fill="#b8e8bf"
                        opacity="0.38"
                      />
                      <path
                        d="M28.5 11.5 C26.5 15.5, 26 20, 27 25 M32.5 8 C31.5 13, 31.5 19, 32.5 24 M36.5 10 C36.5 15, 37 21, 38.5 26"
                        stroke="#197870"
                        strokeWidth="0.9"
                        strokeLinecap="round"
                        opacity="0.42"
                      />
                    </g>
                  </g>
                  <g className="gj-tail-fan gj-bird-flight-detail">
                    <path
                      d="M27 66 C17 73, 9 82, 2.5 92.5 C10 86, 17 79, 25 74 Z"
                      fill="#0b627f"
                      opacity="0.78"
                    />
                  </g>
                  <g className="gj-bird-feet gj-bird-flight-detail" stroke="#0d4a58" strokeWidth="1.5" strokeLinecap="round">
                    <path d="M47 64 L45 70 M45 70 L42 71 M45 70 L46 72" />
                    <path d="M51 62 L50 68 M50 68 L47 69 M50 68 L51 70" />
                  </g>
                  <path
                    className="gj-bird-body"
                    d="M7 97 C10.5 81, 16.5 68.5, 27.5 58 C34 52, 41 44, 47 36 C50 32, 54 30, 58 28 C62 26, 66 27, 70 30 C76 31, 83 30.5, 91 31.3 C84 32.8, 77 33.4, 71 35 C67 37, 65 41, 63 47 C61 55, 57 62, 49 67 C41 72, 31 73, 22 79 C15 84, 10 90, 7 97 Z"
                    fill="url(#gj-bird-body-grad)"
                  />
                  <path
                    className="gj-bird-flight-detail"
                    d="M66 31 C68 35, 65 44, 60 52 C56 58, 51 62, 46 65 C51 60, 56 53, 59 44 C61 38, 62 33, 66 31 Z"
                    fill="url(#gj-bird-throat-sheen)"
                  />
                  <path
                    className="gj-bird-flight-detail"
                    d="M71 31.5 C78 30.9, 85 30.8, 91.5 31.3 C85 32.3, 78 32.8, 71.5 33.4 Z"
                    fill="#144955"
                    opacity="0.72"
                  />
                  <g className="gj-bird-flight-detail">
                    <circle cx="64.2" cy="31.2" r="1.7" fill="#0d2a33" />
                    <circle cx="64.8" cy="30.6" r="0.6" fill="#f7fffb" />
                  </g>
                  <g className="gj-wing gj-wing-front">
                    <path
                      d="M46 39 C40 31, 30 25.5, 19 21.5 C10.5 18.5, 4.5 14.5, 1 11 C1.8 23.5, 4.8 35.5, 11.5 44.5 C18 52.5, 25.5 55.8, 31 56 C37 51, 42 45, 46 39 Z"
                      fill="url(#gj-bird-wing-front-grad)"
                    />
                    <g className="gj-wing-front-tips gj-bird-flight-detail">
                      <path
                        d="M1 11 C8.5 18.5, 19 24.5, 34 30.5 C23.5 26.5, 12 22.5, 2.5 16.5 Z"
                        fill="url(#gj-bird-feather-edge)"
                        opacity="0.52"
                      />
                      <path
                        d="M4.5 24.5 C12 31.5, 21 36, 33 40 M6.5 33.5 C13.5 39, 21.5 43.5, 30.5 46.5 M10.5 42 C16.5 46.5, 23 50, 29.5 52.5"
                        stroke="#0a5a68"
                        strokeWidth="0.95"
                        strokeLinecap="round"
                        opacity="0.44"
                      />
                      <path
                        d="M1.2 11.2 C2.8 17.5, 6 22.5, 11 26.5 C6.5 21, 4.2 16, 3.2 11.8 Z"
                        fill="#78d4aa"
                        opacity="0.34"
                      />
                    </g>
                  </g>
                </g>
              </svg>
            </div>
            <div className="gj-preloader-bar">
              <span />
            </div>
          </div>
        </div>}
      </div>
      {panel && <ServicePanel request={panel} onClose={close} estimator={estimator} />}
    </div>
  );
}
