import type { Metadata } from "next";
import { BackArrow } from "../back-arrow";

const title = "My favorite national parks";
const parks = [
  "Saguaro National Park",
  "Glacier National Park",
  "North Cascades National Park",
  "Olympic National Park",
  "Acadia National Park",
];

export const metadata: Metadata = {
  title,
  alternates: { canonical: "/experiments/my-favorite-national-parks" },
};

export default function Page() {
  return (
    <div className="ink-sheet">
      <BackArrow />
      <ol style={{ width: "fit-content", marginInline: "auto" }}>
        {parks.map(name => <li key={name} style={{ paddingBlock: "4px" }}>{name}</li>)}
      </ol>
    </div>
  );
}
