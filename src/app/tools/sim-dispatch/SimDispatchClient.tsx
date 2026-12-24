"use client";

import dynamic from "next/dynamic";
import { tools } from "@/data/items";
import { useLanguage } from "@/components/LanguageProvider";
import { pickLocalized } from "@/lib/i18n";

const SimDispatchApp = dynamic(() => import("./SimDispatchApp"), {
  ssr: false,
  loading: () => <LoadingState />,
});

function LoadingState() {
  const { locale } = useLanguage();
  const label =
    locale === "tr"
      ? "SimDispatch yükleniyor..."
      : locale === "de"
        ? "SimDispatch wird geladen..."
        : "Loading SimDispatch...";
  return (
    <div className="flex min-h-[360px] items-center justify-center rounded-lg border border-line bg-bg text-sm text-muted">
      {label}
    </div>
  );
}

export default function SimDispatchClient() {
  const { locale } = useLanguage();
  const toolMeta = tools.find((item) => item.slug === "sim-dispatch");

  const title =
    (toolMeta && pickLocalized(toolMeta.title, locale)) || "SimDispatch";

  const description =
    (toolMeta && pickLocalized(toolMeta.description, locale)) ||
    (locale === "tr"
      ? "Canlı METAR/TAF, OFP uçuş planı, rota haritası, yakıt ve ATC brifingi."
      : locale === "de"
        ? "Flugsimulator-OFP-Planer mit Live-METAR/TAF, Routenkarte, Treibstoff und ATC-Skripten."
        : "Flight simulator OFP planner with live METAR/TAF, route map, fuel & weight, and ATC scripts.");

  return (
    <div>
      <header className="mb-6">
        <h1>{title}</h1>
        <p className="mt-2 text-sm text-muted">{description}</p>
      </header>

      <div className="lg:-mx-12">
        <SimDispatchApp />
      </div>
    </div>
  );
}
