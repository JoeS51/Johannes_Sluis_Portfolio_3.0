import type { Metadata } from "next";
import Link from "next/link";
import { RandomExperiment } from "./random-experiment";
import styles from "./experiments.module.css";

const description = "A playground for side experiments by Joe Sluis.";

export const metadata: Metadata = {
  title: "Experiments",
  description,
  alternates: { canonical: "/experiments" },
  openGraph: { title: "Experiments", description, url: "/experiments" },
};

const experiments = [
  { title: "Databases", href: "/databases" },
  { title: "Sand clock", href: "/experiments/sand-clock" },
  { title: "My top 5 databases", href: "/experiments/my-top-5-databases" },
];

export default function Page() {
  return (
    <div className="ink-sheet">
      <header className={styles.header}>
        <h1>Experiments</h1>
        <RandomExperiment links={experiments.map(item => item.href)} />
      </header>
      <ol className={styles.index}>
        {experiments.map(({ title, href }, index) => (
          <li key={href}>
            <Link className={styles.entry} href={href}>
              <span className={styles.number} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span>{title}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
