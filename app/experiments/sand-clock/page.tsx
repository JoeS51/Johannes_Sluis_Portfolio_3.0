import type { Metadata } from "next";
import { BackArrow } from "../back-arrow";
import { SandClock } from "./sand-clock";

const description = "A minimal sand clock. Choose a duration, then watch the sand fall. No countdown.";

export const metadata: Metadata = {
  title: "Sand clock",
  description,
  alternates: { canonical: "/experiments/sand-clock" },
  openGraph: { title: "Sand clock", description, url: "/experiments/sand-clock" },
};

export default function Page() {
  return (
    <div className="ink-sheet">
      <BackArrow />
      <SandClock />
    </div>
  );
}
