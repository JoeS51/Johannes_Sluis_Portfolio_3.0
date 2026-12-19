"use client";

import { useState } from "react";
import { SandGlass } from "./sand-glass";
import styles from "./sand-clock.module.css";

export type Run = { startedAt: number; duration: number };

export function SandClock() {
  const [run, setRun] = useState<Run | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [showTime, setShowTime] = useState(true);
  const finished = run && remaining === 0;
  const countdown = [Math.floor(remaining / 60), remaining % 60]
    .map(value => String(value).padStart(2, "0")).join(":");

  return (
    <section className={styles.clock} aria-label="Sand clock">
      <SandGlass run={run} onTick={setRemaining} />
      <div className={styles.status}>
        <div className={styles.readout}>
          <span role="status">{finished && !showTime ? "Finished." : ""}</span>
          {run && showTime && <span role="timer">{countdown}</span>}
        </div>
        <button
          type="button"
          className={styles.toggle}
          role="switch"
          aria-label="Show time remaining"
          aria-checked={showTime}
          onClick={() => setShowTime(value => !value)}
        />
      </div>
      {run ? (
        <button type="button" onClick={() => setRun(null)}>{finished ? "Again" : "Reset"}</button>
      ) : (
        <div className={styles.options} role="group" aria-label="Start a sand clock">
          {[25, 50, 90].map(minutes => (
            <button
              key={minutes}
              type="button"
              onClick={() => {
                setRemaining(minutes * 60);
                setRun({ startedAt: Date.now(), duration: minutes * 60_000 });
              }}
            >
              {minutes} min
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
