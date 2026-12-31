"use client";

import dynamic from "next/dynamic";
import { tools } from "@/data/items";
import { useLanguage } from "@/components/LanguageProvider";
import { pickLocalized } from "@/lib/i18n";

const MacroTrackerApp = dynamic(() => import("./MacroTrackerApp"), {
  ssr: false,
  loading: () => <LoadingState />,
});

function LoadingState() {
  const { locale } = useLanguage();
  const label =
    locale === "tr"
      ? "Macro Tracker yükleniyor..."
      : locale === "de"
        ? "Macro Tracker wird geladen..."
        : "Loading Macro Tracker...";
  return (
    <div className="flex min-h-[320px] items-center justify-center rounded-lg border border-line bg-bg text-sm text-muted">
      {label}
    </div>
  );
}

export default function MacroTrackerClient() {
  const { locale } = useLanguage();
  const toolMeta = tools.find((item) => item.slug === "macro-tracker");

  const title =
    (toolMeta && pickLocalized(toolMeta.title, locale)) || "Macro Tracker";

  const description =
    (toolMeta && pickLocalized(toolMeta.description, locale)) ||
    (locale === "tr"
      ? "Günlük kalori, protein, karbonhidrat, yağ, su ve kilo takibi ile makro hesaplayıcı."
      : locale === "de"
        ? "Tägliches Kalorien-, Makro-, Wasser- und Gewichtstracking mit Makro-Rechner."
        : "Daily calorie, protein, carbs, fat, water, and weight tracking with a macro calculator.");

  return (
    <div>
      <header className="mb-6">
        <h1>{title}</h1>
        <p className="mt-2 text-sm text-muted">{description}</p>
      </header>

      <div className="lg:-mx-12">
        <MacroTrackerApp />
      </div>
    </div>
  );
}
