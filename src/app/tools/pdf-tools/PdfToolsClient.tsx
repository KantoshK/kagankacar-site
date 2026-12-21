"use client";

import dynamic from "next/dynamic";

const PdfToolsApp = dynamic(() => import("./PdfToolsApp"), {
  ssr: false,
  loading: () => (
    <div className="rounded-2xl border border-line p-10 text-center text-sm text-muted">
      PDF araçları yükleniyor...
    </div>
  ),
});

export default function PdfToolsClient() {
  return <PdfToolsApp />;
}
