"use client";

import dynamic from "next/dynamic";
import { useLanguage } from "@/components/LanguageProvider";
import { tools } from "@/data/items";
import { pickLocalized } from "@/lib/i18n";

function LoadingFallback() {
  const { locale } = useLanguage();
  const label =
    locale === "tr"
      ? "Mutfak takip aracı yükleniyor..."
      : locale === "de"
      ? "Küchen-Tracker wird geladen..."
      : "Loading kitchen tracker...";

  return (
    <div className="rounded-2xl border border-line p-10 text-center text-sm text-muted">
      {label}
    </div>
  );
}

const KitchenTrackerApp = dynamic(() => import("./KitchenTrackerApp"), {
  ssr: false,
  loading: () => <LoadingFallback />,
});

export default function KitchenTrackerClient() {
  const { locale } = useLanguage();
  const toolMeta = tools.find((item) => item.slug === "kitchen-tracker");

  const title = toolMeta ? pickLocalized(toolMeta.title, locale) : "Kitchen Tracker";
  const description = toolMeta
    ? pickLocalized(toolMeta.description, locale)
    : "Track pantry inventory, expiry dates, opened items, and shopping lists locally in your browser.";

  return (
    <>
      <div className="flex flex-col gap-3">
        <h1>{title}</h1>
        <p className="text-sm text-muted">{description}</p>
      </div>
      <div className="mt-8 lg:-mx-20 xl:-mx-32">
        <KitchenTrackerApp />
      </div>
    </>
  );
}
