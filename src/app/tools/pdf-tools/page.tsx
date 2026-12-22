import PdfToolsClient from "./PdfToolsClient";

export const metadata = {
  title: "PDF Tools",
  description:
    "Merge, split, compress, rotate PDFs, and convert images to PDF locally in your browser.",
  alternates: { canonical: "/tools/pdf-tools" },
};

export default function Page() {
  return <PdfToolsClient />;
}
