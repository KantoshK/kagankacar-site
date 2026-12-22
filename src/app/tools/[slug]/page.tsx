import { notFound } from "next/navigation";
import { tools } from "@/data/items";
import EmbeddedToolView from "./EmbeddedToolView";

export function generateStaticParams() {
  return tools
    .filter((t) => t.kind === "embed" && Boolean(t.url))
    .map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = tools.find((t) => t.slug === slug && t.kind === "embed");
  if (!tool) return {};
  return {
    title: tool.title.en,
    description: tool.description.en,
    alternates: { canonical: `/tools/${tool.slug}` },
  };
}

export default async function DynamicToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = tools.find((t) => t.slug === slug && t.kind === "embed" && Boolean(t.url));
  if (!tool) notFound();
  return <EmbeddedToolView tool={tool} />;
}
