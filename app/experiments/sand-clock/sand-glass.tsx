"use client";

import { useEffect, useRef } from "react";
import type { Run } from "./sand-clock";
import { createSand } from "./sand";
import styles from "./sand-clock.module.css";

export function SandGlass({ run, onTick }: { run: Run | null; onTick: (seconds: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const glass = new Path2D("M0 -120 H164 L84 0 L164 120 H0 L80 0 Z");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const seconds = run ? run.duration / 1000 : 90 * 60;
    // Cache resting grains at full resolution. Only moving grains need repainting.
    const layer = document.createElement("canvas");
    layer.width = ctx.canvas.width;
    layer.height = ctx.canvas.height;
    const rest = layer.getContext("2d");
    if (!rest) return;
    rest.setTransform(3, 0, 0, 3, 38 * 3, 150 * 3);
    const sand = createSand(seconds, (x, y, radius) => {
      rest.beginPath();
      rest.arc(x, y, radius, 0, Math.PI * 2);
      rest.fill();
    }, (x, y) => {
      rest.clearRect(x - 1 / 3, -120, 2 / 3, 120 + y + 1 / 3);
    });
    let frame = 0;
    let timer = 0;
    let lastTick = seconds;

    ctx.setTransform(3, 0, 0, 3, 38 * 3, 150 * 3);
    ctx.lineJoin = "round";
    ctx.lineWidth = 1.2;

    function draw() {
      if (!ctx) return;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      const elapsed = run ? Math.max(0, (Date.now() - run.startedAt) / 1000) : 0;
      if (run) sand.advance(elapsed, motion.matches);
      ctx.clearRect(-38, -150, 240, 300);
      ctx.save();
      ctx.clip(glass);
      ctx.drawImage(layer, -38, -150, 240, 300);
      if (elapsed >= seconds) ctx.clearRect(0, -120, 164, 120);
      for (const g of sand.moving) {
        ctx.beginPath();
        ctx.arc(g.x, g.y, sand.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.stroke(glass);

      if (!run) return;
      const remaining = Math.max(0, seconds - Math.floor(elapsed));
      if (remaining !== lastTick) {
        lastTick = remaining;
        onTick(remaining);
      }
      if (!remaining) return;
      if (motion.matches) timer = window.setTimeout(draw, 1000 - (elapsed * 1000) % 1000);
      else frame = requestAnimationFrame(draw);
    }
    draw();
    if (!run) return;
    const deadline = window.setTimeout(draw, run.startedAt + run.duration - Date.now());
    document.addEventListener("visibilitychange", draw);
    return () => {
      document.removeEventListener("visibilitychange", draw);
      window.clearTimeout(deadline);
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [run, onTick]);

  return <canvas ref={canvas} className={styles.glass} width={720} height={900} role="img" aria-label="Hourglass" />;
}
