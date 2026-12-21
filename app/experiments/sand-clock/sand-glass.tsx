"use client";

import { useEffect, useRef } from "react";
import type { Run } from "./sand-clock";
import { createSand, halfWidth, pitch } from "./sand";
import styles from "./sand-clock.module.css";

export function SandGlass({ run, onTick }: { run: Run | null; onTick: (seconds: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const glass = new Path2D();
    for (let y = -120; y <= 120; y += 0.25) glass.lineTo(82 + halfWidth(Math.abs(y)), y);
    for (let y = 120; y >= -120; y -= 0.25) glass.lineTo(82 - halfWidth(Math.abs(y)), y);
    glass.closePath();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const seconds = run ? run.duration / 1000 : 90 * 60;
    // Cache resting grains at full resolution. Only moving grains need repainting.
    const layer = document.createElement("canvas");
    layer.width = ctx.canvas.width;
    layer.height = ctx.canvas.height;
    const rest = layer.getContext("2d");
    if (!rest) return;
    const scale = ctx.canvas.width / 240;
    rest.setTransform(scale, 0, 0, scale, 38 * scale, 150 * scale);
    // Keep the entire outline outside the collision surface, including at
    // the rounded corners. Leave room for grain edges beyond their cells.
    const outline = document.createElement("canvas");
    outline.width = layer.width;
    outline.height = layer.height;
    const border = outline.getContext("2d");
    if (!border) return;
    border.setTransform(rest.getTransform());
    border.lineJoin = "round";
    border.lineWidth = 3.2;
    border.stroke(glass);
    border.globalCompositeOperation = "destination-out";
    border.fill(glass);
    border.lineWidth = 1.2;
    border.stroke(glass);
    const sand = createSand(seconds, (x, y, radius) => {
      rest.globalAlpha = 0.72 + Math.random() * 0.28;
      rest.beginPath();
      rest.arc(x, y, radius, 0, Math.PI * 2);
      rest.fill();
    }, (x, y) => {
      rest.clearRect(x - pitch / 2, -120, pitch, 120 + y + pitch / 2);
    });
    let frame = 0;
    let timer = 0;
    let lastTick = seconds;

    ctx.setTransform(scale, 0, 0, scale, 38 * scale, 150 * scale);

    function draw() {
      if (!ctx) return;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      const elapsed = run ? Math.max(0, (Date.now() - run.startedAt) / 1000) : 0;
      if (run) sand.advance(elapsed, motion.matches);
      ctx.clearRect(-38, -150, 240, 300);
      ctx.drawImage(outline, -38, -150, 240, 300);
      ctx.drawImage(layer, -38, -150, 240, 300);
      for (const g of sand.moving) {
        ctx.beginPath();
        ctx.arc(g.x, g.y, sand.radius * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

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

  return <canvas ref={canvas} className={styles.glass} width={960} height={1200} role="img" aria-label="Hourglass" />;
}
