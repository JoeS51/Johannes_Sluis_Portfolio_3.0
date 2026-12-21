import type { Metadata } from "next";
import Link from "next/link";
import { BackArrow } from "../experiments/back-arrow";
import { databases } from "./databases";

const description = "A playground for database architecture and data-flow diagrams.";

export const metadata: Metadata = {
  title: "Database diagrams",
  description,
  alternates: { canonical: "/databases" },
  openGraph: { title: "Database diagrams", description, url: "/databases" },
};

export default function Page() {
  return (
    <div className="ink-sheet">
      <BackArrow />
      <ol className="ink-posts">
        {databases.map((database, index) => (
          <li key={database.slug}>
            <span className="ink-post-number">{String(index + 1).padStart(2, "0")}</span>
            <Link className="ink-post-title" href={`/databases/${database.slug}`}>{database.name}</Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
