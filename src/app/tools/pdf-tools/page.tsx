import PdfToolsClient from "./PdfToolsClient";
import { tools } from "@/data/items";

const toolMeta = tools.find((item) => item.slug === "pdf-tools");

export const metadata = {
  title: toolMeta?.title.en || "PDF Tools",
  description:
    toolMeta?.description.en ||
    "Merge, split, compress, rotate PDFs, and convert images to PDF.",
  alternates: { canonical: "/tools/pdf-tools" },
};

export default function Page() {
  return <PdfToolsClient />;
}
