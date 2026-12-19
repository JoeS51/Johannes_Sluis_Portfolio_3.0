import type { Metadata } from "next";
import { BackArrow } from "../back-arrow";

const title = "My top 5 databases";
const databases = ["Postgres", "SQLite", "SQL Server", "TigerBeetle", "OrioleDB"];

export const metadata: Metadata = {
  title,
  alternates: { canonical: "/experiments/my-top-5-databases" },
};

export default function Page() {
  return (
    <div className="ink-sheet">
      <BackArrow />
      <ol style={{ width: "fit-content", marginInline: "auto" }}>
        {databases.map(name => <li key={name} style={{ paddingBlock: "4px" }}>{name}</li>)}
      </ol>
    </div>
  );
}
