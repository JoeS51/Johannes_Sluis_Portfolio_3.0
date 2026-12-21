"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import styles from "./experiments.module.css";

// Face orientation and pip positions on a 3×3 grid. Opposite faces sum to seven.
const faces = [
  { x: 90, y: 0, pips: [4] },
  { x: 0, y: 180, pips: [0, 8] },
  { x: 0, y: 90, pips: [0, 4, 8] },
  { x: 0, y: -90, pips: [0, 2, 6, 8] },
  { x: 0, y: 0, pips: [0, 2, 4, 6, 8] },
  { x: -90, y: 0, pips: [0, 2, 3, 5, 6, 8] },
];

// Cutting 6px off each edge of the 22px cube leaves eight triangular facets.
const corners = [45, 135, 225, 315].flatMap(y =>
  [-1, 1].map(side => ({
    transform: `rotateY(${y}deg) rotateX(${side * 35.264}deg) translateZ(${27 / Math.sqrt(3)}px)`,
    points: side > 0 ? "6.76,8.55 15.24,8.55 11,15.9" : "6.76,13.45 15.24,13.45 11,6.1",
  }))
);

function spin() {
  return (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.5 ? 360 : 720);
}

export function RandomExperiment({ links }: { links: string[] }) {
  const router = useRouter();
  const die = useRef<HTMLSpanElement>(null);

  function roll() {
    const cube = die.current;
    if (!cube || cube.getAnimations().some(animation => animation.playState === "running")) return;
    const href = links[Math.floor(Math.random() * links.length)];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.push(href);
      return;
    }

    const { x, y } = faces[Math.floor(Math.random() * faces.length)];
    const transform = `rotateX(${spin() - x}deg) rotateY(${spin() - y}deg)`;
    const animation = cube.animate([
      { transform: "rotateX(0deg) rotateY(0deg)", easing: "cubic-bezier(.22,.65,.28,1)" },
      { transform, offset: 0.85 },
      { transform },
    ], { duration: 950, fill: "forwards" });
    animation.onfinish = () => {
      if (die.current === cube) router.push(href);
    };
  }

  return (
    <button className={styles.random} type="button" onClick={roll}>
      <span className={styles.die} aria-hidden="true">
        <span className={styles.idle}>
          <span className={styles.cube} ref={die}>
            {faces.map(({ x, y, pips }) => (
              <svg key={pips.length} viewBox="0 0 22 22" className={styles.face}
                style={{ transform: `rotateX(${x}deg) rotateY(${y}deg) translateZ(11px)` }}>
                <path d="M6 0H16L22 6V16L16 22H6L0 16V6Z" />
                {pips.map(p => (
                  <path key={p} transform={`translate(${5.5 + (p % 3) * 5.5} ${5.5 + Math.floor(p / 3) * 5.5})`}
                    fill="#111" d="M-2 0-1-1.8H1L2 0 1 1.8H-1Z" />
                ))}
              </svg>
            ))}
            {corners.map(({ transform, points }) => (
              <svg key={transform} viewBox="0 0 22 22" className={styles.face} style={{ transform }}>
                <polygon points={points} />
              </svg>
            ))}
          </span>
        </span>
      </span>
      Random
    </button>
  );
}
