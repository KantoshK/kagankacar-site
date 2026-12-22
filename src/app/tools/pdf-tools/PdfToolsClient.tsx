"use client";

import dynamic from "next/dynamic";
import { useLanguage } from "@/components/LanguageProvider";
import { tools } from "@/data/items";
import { pickLocalized } from "@/lib/i18n";

function LoadingFallback() {
  const { t } = useLanguage();
  return (
    <div className="rounded-2xl border border-line p-10 text-center text-sm text-muted">
      {t.tools.loadingPdfTools}
    </div>
  );
}

const PdfToolsApp = dynamic(() => import("./PdfToolsApp"), {
  ssr: false,
  loading: () => <LoadingFallback />,
});

export default function PdfToolsClient() {
  const { locale } = useLanguage();
  const toolMeta = tools.find((item) => item.slug === "pdf-tools");

  const title = toolMeta ? pickLocalized(toolMeta.title, locale) : "PDF Tools";
  const description = toolMeta
    ? pickLocalized(toolMeta.description, locale)
    : "Merge, split, compress, rotate PDFs, and convert images to PDF locally in your browser.";

  return (
    <>
      <div className="flex flex-col gap-3">
        <h1>{title}</h1>
        <p className="text-sm text-muted">{description}</p>
      </div>
      <div className="mt-8 lg:-mx-20 xl:-mx-32">
        <PdfToolsApp />
      </div>
    </>
  );
}
