import type { Metadata } from "next";
import { CopyEmail } from "./copy-email";
import { InkHeader, InkSpecs, type Spec } from "./ink-specs";
import { links, siteDescription, siteName, siteUrl } from "./site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const specs: Spec[] = [
  { label: "Role", ja: "職業", value: "Software engineer at Microsoft" },
  { label: "Team", ja: "所属", value: "Azure HorizonDB engine" },
  { label: "Email", ja: "連絡", value: <CopyEmail email={links.email} /> },
  { label: "GitHub", ja: "愛用", value: <a href={links.github} target="_blank" rel="noopener noreferrer">JoeS51</a> },
  { label: "LinkedIn", ja: "苦手", value: <a href={links.linkedin} target="_blank" rel="noopener noreferrer">joesluis</a> },
];

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: siteName,
  url: siteUrl,
  jobTitle: "Software Engineer",
  description: siteDescription,
  sameAs: [links.github, links.linkedin],
};

export default function Home() {
  return (
    <div className="ink-sheet ink-sheet-home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      <InkHeader ja="ソフトウェアエンジニア" big={<>JOE<br />SLUIS</>} reading="ジョー・スルース" />
      <InkSpecs specs={specs} />
    </div>
  );
}
