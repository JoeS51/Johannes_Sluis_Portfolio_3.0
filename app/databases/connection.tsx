import { m } from "framer-motion";
import styles from "./diagram.module.css";

export function Connection({ active, reverse = false, label }: { active: boolean; reverse?: boolean; label: string }) {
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
