"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { MotionProvider } from "../blog/diagrams/motion-provider";
import { Connection } from "./connection";
import styles from "./diagram.module.css";

const steps = [
  "The client starts a transaction and updates a row. Aurora DSQL chooses a start time for the transaction’s snapshot.",
  "The query processor reads the row as of that start time and buffers the change locally. On COMMIT, it submits the proposed writes for validation.",
  "The adjudicator checks whether another transaction committed a change to the same key since this transaction began. Here, there’s no conflict.",
  "The journal orders and replicates the transaction across Availability Zones. Once the write is durable, the transaction is committed.",
  "The client receives confirmation while storage replicas apply the committed changes. The client doesn’t have to wait for every replica to finish.",
];

function WritePath() {
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref, { amount: 0.25 });
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [step, setStep] = useState(0);
  const running = visible && !paused && !reducedMotion;
  const committed = step === 4;

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setStep((step + 1) % steps.length), 4500);
    return () => window.clearTimeout(timer);
  }, [running, step]);

  return (
    <figure ref={ref} className={styles.figure} aria-label="Amazon Aurora DSQL write path">
      <div className={styles.toolbar}>
        <span>Amazon Aurora DSQL · write path</span>
        {!reducedMotion && (
          <button type="button" onClick={() => setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>
        )}
        <button type="button" onClick={() => {
          setPaused(true);
          setStep((step + 1) % steps.length);
        }}>{committed ? "Restart" : "Next"}</button>
      </div>
      <div className={`${styles.trunk} ${styles.compact}`}>
        <div className={styles.node} data-active={step === 0 || committed}>
          <strong>Client</strong>
          <code>{committed ? "COMMIT OK" : "BEGIN → UPDATE → COMMIT"}</code>
        </div>
        <Connection active={running && (step === 0 || committed)} reverse={committed} label={committed ? "COMMIT OK ↑" : "SQL ↓"} />
        <div className={styles.node} data-active={step === 1}>
          <strong>Query processor</strong>
          <span>Snapshot read · local writes</span>
        </div>
        <Connection active={running && step === 1} label="Write set ↓" />
        <div className={styles.node} data-active={step === 2}>
          <strong>Adjudicator</strong>
          <span>Check for write conflicts</span>
        </div>
        <Connection active={running && step === 2} label="Validated writes ↓" />
        <div className={styles.node} data-active={step === 3}>
          <strong>Journal</strong>
          <span>Order and replicate transactions</span>
        </div>
        <Connection active={running && committed} label="Committed rows ↓" />
        <div className={styles.node} data-active={committed}>
          <strong>Storage replicas</strong>
          <span>Apply new row versions</span>
        </div>
      </div>
      <figcaption className={styles.caption}>
        <span className={styles.eyebrow}>Step {step + 1} / {steps.length}</span>
        <p>{steps[step]}</p>
      </figcaption>
      <div className={styles.progress} aria-hidden="true">
        {steps.map((text, index) => <span key={text} data-active={index <= step} />)}
      </div>
    </figure>
  );
}

export function DSQLDiagram() {
  return (
    <MotionProvider>
      <WritePath />
      <p className={styles.note}>Single-Region example. If the adjudicator finds a write conflict, the transaction aborts before it reaches the journal. The application can retry the transaction with a fresh snapshot.</p>
      <p className={styles.source}>Source: <a href="https://brooker.co.za/blog/2024/12/05/inside-dsql-writes.html" target="_blank" rel="noopener noreferrer">Marc Brooker, Transactions and Durability ↗</a></p>
    </MotionProvider>
  );
}
