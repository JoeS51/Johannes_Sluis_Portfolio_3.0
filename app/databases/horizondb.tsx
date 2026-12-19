"use client";

import { useEffect, useRef, useState } from "react";
import { m, useInView, useReducedMotion } from "framer-motion";
import { MotionProvider } from "../blog/diagrams/motion-provider";
import styles from "./horizondb.module.css";

const steps = [
  { duration: 1400, text: "The client sends an INSERT through the read-write endpoint." },
  { duration: 1400, text: "The writer generates WAL. It sends log records, not data pages, to storage." },
  { duration: 1600, text: "The WAL service makes the transaction’s log durable across availability zones." },
  { duration: 1600, text: "The commit is acknowledged through the writer to the client. Page updates are not on this critical path." },
  { duration: 1800, text: "In the background, WAL fans out to page servers, reader nodes, and the Blob archive." },
  { duration: 2200, text: "Page servers rebuild shared data pages; readers update their cached data. Updated pages are also persisted to Blob storage." },
];

function Connection({ active, reverse = false, label }: { active: boolean; reverse?: boolean; label: string }) {
  return (
    <div className={styles.connection} data-reverse={reverse} aria-hidden="true">
      <span>{label}</span>
      {active && (
        <m.i
          key={String(reverse)}
          initial={{ top: reverse ? "100%" : "0%", opacity: 0 }}
          animate={{ top: reverse ? "0%" : "100%", opacity: [0, 1, 1, 0] }}
          transition={{ duration: 1.2, ease: "linear", times: [0, .15, .85, 1] }}
        />
      )}
    </div>
  );
}

function Diagram() {
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref, { amount: .25 });
  const reducedMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const running = visible && !reducedMotion && !paused;
  const current = reducedMotion ? steps.length - 1 : step;

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setStep((value) => (value + 1) % steps.length), steps[step].duration);
    return () => window.clearTimeout(timer);
  }, [running, step]);

  return (
    <figure ref={ref} className={styles.figure} aria-label="Azure HorizonDB write path: client to writer to durable WAL storage, followed by asynchronous delivery to shared page storage, readers, and the WAL archive.">
      <div className={styles.toolbar}>
        <span>Azure HorizonDB · write path</span>
        {!reducedMotion && <button type="button" onClick={() => setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>}
      </div>
      <div className={styles.trunk}>
        <div className={styles.node} data-active={current === 0 || current === 3}>
          <span className={styles.eyebrow}>Application</span>
          <strong>Client</strong>
          <code>{current === 3 ? "COMMIT OK" : "INSERT"}</code>
        </div>
        <Connection active={running && (current === 0 || current === 3)} reverse={current === 3} label={current === 3 ? "COMMIT OK ↑" : "SQL ↓"} />
        <div className={styles.node} data-active={current === 1}>
          <span className={styles.eyebrow}>Compute</span>
          <strong>Writer node</strong>
          <span>PostgreSQL → WAL</span>
        </div>
        <Connection active={running && (current === 1 || current === 3)} reverse={current === 3} label={current === 3 ? "durable ACK ↑" : "WAL ↓"} />
        <div className={styles.node} data-active={current === 2 || current === 4}>
          <span className={styles.eyebrow}>Shared storage</span>
          <strong>WAL service</strong>
          <code>{current >= 2 ? "INSERT · COMMIT" : "append-only log"}</code>
          <span className={styles.eyebrow}>Zone-resilient durability</span>
        </div>
      </div>
      <div className={styles.branch} aria-hidden="true">
        <span>Background WAL delivery</span>
        <svg viewBox="0 0 480 70">
          <path className={styles.wire} d="M240 0V30H80V68m160-38v38m0-38h160v38M76 63l4 5 4-5m152 0 4 5 4-5m152 0 4 5 4-5" />
          {[80, 240, 400].map((x) => (
            <m.rect
              key={`${x}-${current}-${running}`}
              className={styles.packet}
              width="7" height="7"
              initial={{ x: 236.5, y: -3.5, opacity: 0 }}
              animate={running && current === 4 ? {
                x: [236.5, 236.5, x - 3.5, x - 3.5],
                y: [-3.5, 26.5, 26.5, 63.5],
                opacity: [0, 1, 1, 0],
              } : { opacity: 0 }}
              transition={{ duration: 1.6, times: [0, .25, .7, 1], ease: "linear" }}
            />
          ))}
        </svg>
      </div>
      <div className={styles.destinations}>
        <div className={styles.node} data-active={current === 5}>
          <span className={styles.eyebrow}>Filtered WAL</span>
          <strong>Page servers</strong>
          <span>Apply WAL to shared data pages</span>
        </div>
        <div className={styles.node} data-active={current === 5}>
          <span className={styles.eyebrow}>Compute</span>
          <strong>Reader nodes</strong>
          <span>Apply changes to cached data</span>
        </div>
        <div className={styles.node} data-active={current === 5}>
          <span className={styles.eyebrow}>Azure Blob</span>
          <strong>WAL archive</strong>
          <span>Point-in-time recovery</span>
        </div>
      </div>
      <figcaption className={styles.caption}>
        <span className={styles.eyebrow}>Step {current + 1} / {steps.length}</span>
        <p>{steps[current].text}</p>
      </figcaption>
      <div className={styles.progress} aria-hidden="true">
        {steps.map((_, index) => <span key={index} data-active={index <= current} />)}
      </div>
    </figure>
  );
}

export function HorizonDBDiagram() {
  return (
    <MotionProvider>
      <Diagram />
      <p className={styles.note}>Simplified write path, not a timing model: background work can overlap the commit acknowledgement. On a cache miss, both writer and reader nodes fetch pages from the same shared page servers.</p>
      <p className={styles.source}>Based on <a href="https://learn.microsoft.com/en-us/azure/horizondb/overview/overview#how-a-write-flows-through-azure-horizondb" target="_blank" rel="noopener noreferrer">Microsoft’s public architecture documentation ↗</a>.</p>
    </MotionProvider>
  );
}
