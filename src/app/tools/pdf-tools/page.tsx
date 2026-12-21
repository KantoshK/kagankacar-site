import Link from "next/link";
import PdfToolsClient from "./PdfToolsClient";

export const metadata = {
  title: "PDF Tools",
  description:
    "Merge, split, compress, rotate PDFs, and convert images to PDF locally in your browser.",
  alternates: { canonical: "/tools/pdf-tools" },
};

export default function Page() {
  return (
    <>
      <div className="flex flex-col gap-3">
        <Link
          href="/tools"
          className="inline-flex w-fit items-center gap-1.5 text-sm text-muted transition-colors hover:text-fg"
        >
          <span aria-hidden>←</span>
          <span>Tools</span>
        </Link>
        <h1>PDF Tools</h1>
        <p className="text-sm text-muted">
          Merge, split, compress, rotate PDFs, and convert images to PDF directly in your browser.
        </p>
      </div>
      <div className="mt-8 lg:-mx-20 xl:-mx-32">
        <PdfToolsClient />
      </div>
    </>
  );
}
