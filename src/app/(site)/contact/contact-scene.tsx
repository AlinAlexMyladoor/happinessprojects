"use client";

import type { PointerEvent, ReactNode } from "react";
import styles from "./contact.module.css";

export function ContactScene({ children }: { children: ReactNode }) {
  function move(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const scene = event.currentTarget;
    const bounds = scene.getBoundingClientRect();
    scene.style.setProperty("--scene-x", `${(event.clientX - bounds.left - bounds.width / 2) / bounds.width * 24}px`);
    scene.style.setProperty("--scene-y", `${(event.clientY - bounds.top - bounds.height / 2) / bounds.height * 16}px`);
  }
  return (
    <div className={`gj-theme ${styles.page}`} onPointerMove={move} onPointerLeave={(event) => {
      event.currentTarget.style.removeProperty("--scene-x");
      event.currentTarget.style.removeProperty("--scene-y");
    }}>
      <div className={styles.scenery} aria-hidden="true">
        <span className={styles.landscape} />
        <span className={styles.boatTrack}><span className={styles.houseboat} /></span>
        <span className={styles.leavesLeft} />
        <span className={styles.leavesRight} />
      </div>
      {children}
    </div>
  );
}
