"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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

// Keep the last pick across client-side visits to the experiments list.
let lastPick: string | undefined;
const rollDuration = 850;
type Experiment = { title: string; href: string };

export function ExperimentList({ experiments }: { experiments: Experiment[] }) {
  const router = useRouter();
  const [pick, setPick] = useState<{ index: number; transform: string; landed: boolean } | null>(null);

  useEffect(() => {
    if (!pick) return;
    if (!pick.landed) {
      const timer = window.setTimeout(() => setPick({ ...pick, landed: true }), rollDuration);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => {
      lastPick = experiments[pick.index].href;
      router.push(lastPick);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [pick, experiments, router]);

  function roll() {
    const choices = experiments.map((_, i) => i)
      .filter(i => experiments.length === 1 || experiments[i].href !== lastPick);
    const index = choices[Math.floor(Math.random() * choices.length)];
    const { x, y } = faces[index % faces.length];
    setPick({
      index,
      transform: `rotateX(${spin() - x}deg) rotateY(${spin() - y}deg)`,
      landed: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
  }

  return (
    <div className="ink-sheet">
      <header className={styles.header}>
        <h1>Experiments</h1>
        <button className={styles.random} type="button" onClick={roll} disabled={!!pick}>
          <Die transform={pick?.transform} />
          Random
        </button>
      </header>
      <ol className={styles.index}>
        {experiments.map(({ title, href }, index) => (
          <li key={href}>
            <Link className={styles.entry} href={href}
              data-picked={pick?.landed && pick.index === index || undefined}
              onNavigate={() => {
                setPick(null);
                lastPick = href;
              }}>
              <span className={styles.number} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span>{title}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Die({ transform }: { transform?: string }) {
  return (
      <span className={styles.die} aria-hidden="true">
        <span className={styles.idle}>
          <span className={styles.cube} style={{ transform, transitionDuration: `${rollDuration}ms` }}>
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
  );
}
