import type { Metadata } from "next";
import { BackArrow } from "../back-arrow";
import { Book } from "./book";

export const metadata: Metadata = {
  title: "My favorite book of all time — Lonesome Dove",
  alternates: { canonical: "/experiments/lonesome-dove" },
};

export default function Page() {
  return (
    <div className="ink-sheet">
      <BackArrow />
      <Book />
    </div>
  );
}
