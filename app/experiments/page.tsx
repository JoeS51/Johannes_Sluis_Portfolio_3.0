import type { Metadata } from "next";
import { ExperimentList } from "./experiment-list";

const description = "A playground for side experiments by Joe Sluis.";

export const metadata: Metadata = {
  title: "Experiments",
  description,
  alternates: { canonical: "/experiments" },
  openGraph: { title: "Experiments", description, url: "/experiments" },
};

const experiments = [
  { title: "Database diagrams", href: "/databases" },
  { title: "Sand clock", href: "/experiments/sand-clock" },
  { title: "My top 5 databases", href: "/experiments/my-top-5-databases" },
  { title: "My favorite book of all time", href: "/experiments/lonesome-dove" },
  { title: "Inside a Grand Seiko", href: "/experiments/grand-seiko" },
  { title: "My watches", href: "/experiments/my-watches" },
  { title: "My favorite national parks", href: "/experiments/my-favorite-national-parks" },
];

export default function Page() {
  return <ExperimentList experiments={experiments} />;
}
