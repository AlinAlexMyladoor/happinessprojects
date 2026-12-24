"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import styles from "./fleet-hero.module.css";

/** Position and size in the 1672px-wide v4 artboard, shifted cleanly below the homepage header. */
const at = (x: number, y: number, size: number, width: number) =>
  ({ "--x": x, "--y": y, "--s": size, "--w": width }) as CSSProperties;

export function FleetHero() {
  const stage = useRef<HTMLDivElement>(null);

  // On desktop artboard widths, scale each text line to its designed artboard width.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let active = true;
    const mq = window.matchMedia("(min-width: 1024px)");
    const lines = [...el.querySelectorAll<HTMLElement>(`.${styles.t}`)];
    let raf = 0;

    const fit = () => {
      raf = 0;
      if (!active) return;
      const desktop = mq.matches;
      const unit = el.clientWidth / 1672;
      // offsetWidth already ignores transforms, so measure every line before writing styles.
      const widths = desktop ? lines.map((line) => line.offsetWidth) : [];
      lines.forEach((line, index) => {
        const width = widths[index];
        const target = Number(line.style.getPropertyValue("--w"));
        const transform = width && target > 0 ? `scaleX(${(target * unit) / width})` : "none";
        if (line.style.transform !== transform) line.style.transform = transform;
      });
    };

    const schedule = () => {
      if (active && !raf) raf = requestAnimationFrame(fit);
    };
    fit();
    document.fonts.ready.then(schedule);
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    mq.addEventListener("change", schedule);
    return () => {
      active = false;
      ro.disconnect();
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <div ref={stage} className={styles.wrap}>
      <div className={styles.stage}>
        <div className={styles.heroBody}>
          <i className={styles.line} style={at(163, 152, 0, 51)} aria-hidden="true" />
          <i className={`${styles.line} ${styles.fade}`} style={at(325, 152, 0, 45)} aria-hidden="true" />
          <span className={`${styles.t} ${styles.eyebrow}`} style={at(227, 144, 13, 88)}>
            OUR FLEET
          </span>
          <h1 className={styles.heading}>
            <span className={`${styles.t} ${styles.h}`} style={at(160, 175, 98, 352)}>
              Journeys,
            </span>{" "}
            <span className={`${styles.t} ${styles.h}`} style={at(163, 257, 98, 196)}>
              Made
            </span>{" "}
            <span className={`${styles.t} ${styles.h}`} style={at(375, 257, 98, 350)}>
              <em>Exceptional.</em>
            </span>
          </h1>
          <p className={styles.leadGroup}>
            <span className={`${styles.t} ${styles.lead}`} style={at(163, 364, 17, 336)}>
              A premium fleet of chauffeur-driven vehicles for
            </span>{" "}
            <span className={`${styles.t} ${styles.lead}`} style={at(163, 390, 17, 526)}>
              every occasion — be it a family trip, a corporate tour or a special celebration.
            </span>
          </p>
          <a className={styles.explore} href="#fleet">
            <span className={`${styles.t} ${styles.exploreLabel}`} style={at(0, 8, 16, 119)}>
              Explore Our Fleet
            </span>
            <span className={styles.circle} aria-hidden="true">
              →
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}
