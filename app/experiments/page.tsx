import type { Metadata } from "next";
import Link from "next/link";

const description = "A playground for side experiments by Joe Sluis.";

export const metadata: Metadata = {
  title: "Experiments",
  description,
  alternates: { canonical: "/experiments" },
  openGraph: { title: "Experiments", description, url: "/experiments" },
};

export default function Page() {
  return (
    <div className="ink-sheet">
      <ol className="ink-posts">
        <li>
          <span className="ink-post-number">01</span>
          <div>
            <Link className="ink-post-title" href="/databases">Databases</Link>
          </div>
        </li>
        <li>
          <span className="ink-post-number">02</span>
          <div>
            <Link className="ink-post-title" href="/experiments/sand-clock">Sand clock</Link>
          </div>
        </li>
        <li>
          <span className="ink-post-number">03</span>
          <div>
            <Link className="ink-post-title" href="/experiments/my-top-5-databases">My top 5 databases</Link>
          </div>
        </li>
      </ol>
    </div>
  );
}
