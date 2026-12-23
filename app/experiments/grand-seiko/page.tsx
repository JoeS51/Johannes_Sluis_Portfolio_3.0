import type { Metadata } from "next";
import { BackArrow } from "../back-arrow";
import { CalendarWatch } from "./watch";

export const metadata: Metadata = {
  title: "Inside a Grand Seiko",
  description: "An animated cutaway of the Grand Seiko SBGH201 and its 9S85 date quickset.",
  alternates: { canonical: "/experiments/grand-seiko" },
};

export default function Page() {
  return (
    <div className="ink-sheet">
      <BackArrow />
      <CalendarWatch />
    </div>
  );
}
