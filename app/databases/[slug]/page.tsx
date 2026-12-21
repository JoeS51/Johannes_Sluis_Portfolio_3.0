import type { Metadata } from "next";
import { BackArrow } from "../../experiments/back-arrow";
import { notFound } from "next/navigation";
import { databases } from "../databases";
import { DSQLDiagram } from "../dsql";
import { HorizonDBDiagram } from "../horizondb";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return databases.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const database = databases.find((entry) => entry.slug === slug);
  if (!database) notFound();
  const description = `Data-flow diagrams for ${database.name}.`;
  return {
    title: database.name,
    description,
    alternates: { canonical: `/databases/${slug}` },
    openGraph: { title: database.name, description, url: `/databases/${slug}` },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const database = databases.find((entry) => entry.slug === slug);
  if (!database) notFound();

  return (
    <div className="ink-sheet">
      <BackArrow href="/databases" />
      {database.slug === "azure-horizondb" && <HorizonDBDiagram />}
      {database.slug === "aws-dsql" && <DSQLDiagram />}
      {database.slug === "aws-aurora" && <p className="ink-post-description">Data-flow diagrams coming soon.</p>}
    </div>
  );
}
