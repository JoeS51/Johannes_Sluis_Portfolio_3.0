import type { Metadata } from "next";
import { BackArrow } from "../back-arrow";

const title = "My watches";
const watches = ["Green King Seiko"];

export const metadata: Metadata = {
  title,
  alternates: { canonical: "/experiments/my-watches" },
};

export default function Page() {
  return (
    <div className="ink-sheet">
      <BackArrow />
      <ul style={{ width: "fit-content", marginInline: "auto", paddingLeft: 0, listStyle: "none" }}>
        {watches.map(name => <li key={name} style={{ paddingBlock: "4px" }}>{name}</li>)}
      </ul>
    </div>
  );
}
