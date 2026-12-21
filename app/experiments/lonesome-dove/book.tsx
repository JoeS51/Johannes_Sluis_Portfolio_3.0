"use client";

import { useEffect, useRef } from "react";
import styles from "./book.module.css";

export function Book() {
  const book = useRef<HTMLDivElement>(null);
  const pose = useRef({ yaw: 26, pitch: -9 });
  const drag = useRef<{ id: number; x: number; y: number; time: number; speed: number } | null>(null);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function rotate(dx: number, dy: number) {
    const p = pose.current;
    p.yaw += dx;
    p.pitch = Math.max(-80, Math.min(80, p.pitch - dy));
    if (book.current) book.current.style.transform = `rotateX(${p.pitch}deg) rotateY(${p.yaw}deg)`;
  }

  function coast(speed: number) {
    let last = performance.now();
    function step(now: number) {
      const dt = Math.min(48, Math.max(0, now - last));
      last = now;
      rotate(speed * dt, 0);
      speed *= Math.exp(-dt / 220);
      if (Math.abs(speed) > 0.008) frame.current = requestAnimationFrame(step);
    }
    frame.current = requestAnimationFrame(step);
  }

  return (
      <div
        className={styles.scene}
        tabIndex={0}
        role="group"
        aria-label="3D book: Lonesome Dove by Larry McMurtry. Drag to spin or use the arrow keys."
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          cancelAnimationFrame(frame.current);
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp, speed: 0 };
        }}
        onPointerMove={event => {
          const d = drag.current;
          if (!d || d.id !== event.pointerId) return;
          const dx = (event.clientX - d.x) * 0.75;
          const dy = (event.clientY - d.y) * 0.45;
          rotate(dx, dy);
          const speed = dx / Math.max(8, event.timeStamp - d.time);
          drag.current = { id: d.id, x: event.clientX, y: event.clientY, time: event.timeStamp, speed: 0.5 * (speed + d.speed) };
        }}
        onPointerUp={event => {
          const d = drag.current;
          if (!d || d.id !== event.pointerId) return;
          drag.current = null;
          if (event.timeStamp - d.time < 70 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            coast(Math.max(-1.8, Math.min(1.8, d.speed)));
          }
        }}
        onLostPointerCapture={() => { drag.current = null; }}
        onKeyDown={event => {
          if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(event.key)) return;
          event.preventDefault();
          cancelAnimationFrame(frame.current);
          if (event.key === "Home") pose.current = { yaw: 26, pitch: -9 };
          rotate(event.key === "ArrowLeft" ? -15 : event.key === "ArrowRight" ? 15 : 0,
            event.key === "ArrowUp" ? -10 : event.key === "ArrowDown" ? 10 : 0);
        }}
      >
        <div className={styles.book} ref={book} aria-hidden="true">
          <div className={styles.front} />
          <div className={styles.back} />
          <div className={styles.spine}>
            <span>Lonesome Dove</span><span>McMurtry</span><span>★</span>
          </div>
          <div className={styles.pages} />
          <div className={styles.top} />
          <div className={styles.bottom} />
        </div>
      </div>
  );
}
