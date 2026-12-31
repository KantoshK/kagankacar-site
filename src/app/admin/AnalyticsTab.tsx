"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import type { Locale } from "@/lib/i18n";

type RangeKey = "today" | "7d" | "30d";

interface DimensionRow {
  key: string;
  visitors: number;
  pageviews: number;
}

interface DayRow {
  date: string;
  visitors: number;
  pageviews: number;
}

interface AnalyticsPayload {
  configured: boolean;
  missingToken?: boolean;
  missingProjectId?: boolean;
  error?: string;
  range?: RangeKey;
  since?: string;
  until?: string;
  fetchedAt?: string;
  totals?: {
    visitors: number;
    pageviews: number;
  };
  days?: DayRow[];
  countries?: DimensionRow[];
  devices?: DimensionRow[];
  browsers?: DimensionRow[];
  pages?: DimensionRow[];
  referrers?: DimensionRow[];
}

const COPY: Record<
  Locale,
  {
    rangeToday: string;
    range7d: string;
    range30d: string;
    refresh: string;
    loading: string;
    visitors: string;
    pageviews: string;
    countries: string;
    devices: string;
    topPages: string;
    browsers: string;
    referrers: string;
    dailyBreakdown: string;
    homePageLabel: string;
    noData: string;
    visitorUnit: string;
    viewUnit: string;
    notConfiguredTitle: string;
    notConfiguredDesc: string;
    privacyNote: string;
    deviceLabels: Record<string, string>;
    dateLocale: string;
  }
> = {
  en: {
    rangeToday: "Today",
    range7d: "Last 7 Days",
    range30d: "Last 30 Days",
    refresh: "Refresh",
    loading: "Loading stats...",
    visitors: "Visitors",
    pageviews: "Page Views",
    countries: "Countries",
    devices: "Devices",
    topPages: "Pages & Tools",
    browsers: "Browsers",
    referrers: "Referrers",
    dailyBreakdown: "Daily Summary",
    homePageLabel: "Home (/)",
    noData: "No visits recorded in this period.",
    visitorUnit: "visitors",
    viewUnit: "views",
    notConfiguredTitle: "Vercel Analytics API is not connected yet",
    notConfiguredDesc:
      "Add VERCEL_API_TOKEN and VERCEL_PROJECT_ID (and VERCEL_TEAM_ID if under a team) in your Vercel project Environment Variables, then redeploy.",
    privacyNote:
      "Vercel Web Analytics is cookie-free and privacy-first, so personal demographics like age and gender are not collected.",
    deviceLabels: {
      desktop: "Desktop",
      mobile: "Mobile",
      tablet: "Tablet",
      other: "Other",
    },
    dateLocale: "en-GB",
  },
  tr: {
    rangeToday: "Bugün",
    range7d: "Son 7 Gün",
    range30d: "Son 30 Gün",
    refresh: "Yenile",
    loading: "İstatistikler yükleniyor...",
    visitors: "Ziyaretçi",
    pageviews: "Görüntülenme",
    countries: "Ülkeler",
    devices: "Cihazlar",
    topPages: "Sayfalar & Araçlar",
    browsers: "Tarayıcılar",
    referrers: "Nereden Geldiler",
    dailyBreakdown: "Günlük Döküm",
    homePageLabel: "Ana Sayfa (/)",
    noData: "Bu zaman aralığında henüz ziyaret kaydı yok.",
    visitorUnit: "kişi",
    viewUnit: "görüntülenme",
    notConfiguredTitle: "Vercel Analytics API henüz bağlı değil",
    notConfiguredDesc:
      "Vercel projenin Environment Variables bölümüne VERCEL_API_TOKEN ve VERCEL_PROJECT_ID (takım altındaysa VERCEL_TEAM_ID) ekleyip Redeploy yaptıktan sonra günlük istatistikler burada görünür.",
    privacyNote:
      "Vercel Web Analytics çerezsiz ve gizlilik odaklı çalıştığı için yaş ve cinsiyet verisi toplamaz; yalnızca anonim ülke, cihaz, tarayıcı ve sayfa özetlerini gösterir.",
    deviceLabels: {
      desktop: "Masaüstü",
      mobile: "Mobil",
      tablet: "Tablet",
      other: "Diğer",
    },
    dateLocale: "tr-TR",
  },
  de: {
    rangeToday: "Heute",
    range7d: "Letzte 7 Tage",
    range30d: "Letzte 30 Tage",
    refresh: "Aktualisieren",
    loading: "Statistiken werden geladen...",
    visitors: "Besucher",
    pageviews: "Seitenaufrufe",
    countries: "Länder",
    devices: "Geräte",
    topPages: "Seiten & Werkzeuge",
    browsers: "Browser",
    referrers: "Quellen",
    dailyBreakdown: "Tagesübersicht",
    homePageLabel: "Startseite (/)",
    noData: "In diesem Zeitraum gibt es noch keine Besuche.",
    visitorUnit: "Besucher",
    viewUnit: "Aufrufe",
    notConfiguredTitle: "Vercel Analytics API noch nicht verbunden",
    notConfiguredDesc:
      "Füge VERCEL_API_TOKEN und VERCEL_PROJECT_ID (bei Teams auch VERCEL_TEAM_ID) in den Vercel Environment Variables hinzu und starte ein Redeploy.",
    privacyNote:
      "Vercel Web Analytics arbeitet ohne Cookies und datenschutzfreundlich; Alter und Geschlecht werden nicht erfasst.",
    deviceLabels: {
      desktop: "Desktop",
      mobile: "Mobil",
      tablet: "Tablet",
      other: "Andere",
    },
    dateLocale: "de-DE",
  },
};

function formatCountry(code: string, locale: Locale): string {
  const upper = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return code;
  try {
    const dn = new Intl.DisplayNames([locale], { type: "region" });
    return dn.of(upper) || upper;
  } catch {
    return upper;
  }
}

function formatDayLabel(ymd: string, dateLocale: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) return ymd;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat(dateLocale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(dt);
}

function SimpleListCard({
  title,
  rows,
  emptyLabel,
  unitLabel,
  formatKey,
}: {
  title: string;
  rows: DimensionRow[];
  emptyLabel: string;
  unitLabel: string;
  formatKey?: (key: string) => string;
}) {
  return (
    <section className="rounded-xl border border-line bg-bg p-4 sm:p-5">
      <h3 className="text-sm font-medium text-fg">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-xs text-muted">{emptyLabel}</p>
      ) : (
        <ul className="mt-3 divide-y divide-line text-sm">
          {rows.map((row) => (
            <li
              key={row.key}
              className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
            >
              <span className="min-w-0 truncate text-fg">
                {formatKey ? formatKey(row.key) : row.key}
              </span>
              <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
                <strong className="font-semibold text-fg">{row.visitors}</strong> {unitLabel}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function AnalyticsTab() {
  const { locale } = useLanguage();
  const copy = COPY[locale] ?? COPY.en;

  const [range, setRange] = useState<RangeKey>("today");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (selectedRange: RangeKey) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/analytics?range=${selectedRange}`, {
        cache: "no-store",
      });
      const json = (await res.json().catch(() => null)) as AnalyticsPayload | null;
      if (!res.ok) {
        setError(json?.error || "Failed to load analytics.");
        setData(json);
        return;
      }
      setData(json);
    } catch {
      setError("Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats(range);
  }, [range, fetchStats]);

  const ranges: { key: RangeKey; label: string }[] = [
    { key: "today", label: copy.rangeToday },
    { key: "7d", label: copy.range7d },
    { key: "30d", label: copy.range30d },
  ];

  return (
    <div className="space-y-5">
      {/* Range switcher & refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1.5">
          {ranges.map((r) => {
            const active = range === r.key;
            return (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                className={`h-8 cursor-pointer rounded-md border px-3 text-xs font-medium transition-colors ${
                  active
                    ? "border-fg bg-fg text-bg"
                    : "border-line bg-bg text-muted hover:border-muted hover:text-fg"
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => fetchStats(range)}
          disabled={loading}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-bg px-3 text-xs text-muted transition-colors hover:border-muted hover:text-fg disabled:opacity-50"
        >
          <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden />
          <span>{copy.refresh}</span>
        </button>
      </div>

      {/* Loading */}
      {loading && !data && (
        <p className="text-sm text-muted">{copy.loading}</p>
      )}

      {/* Not configured state */}
      {!loading && data && !data.configured && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm">
          <h3 className="font-medium text-fg">{copy.notConfiguredTitle}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            {copy.notConfiguredDesc}
          </p>
        </div>
      )}

      {/* API error */}
      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-500">
          {error}
        </div>
      )}

      {/* Stats content */}
      {data?.configured && !error && data.totals && (
        <div className="space-y-4">
          {/* Plain 2-number top summary */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-line bg-bg p-4 sm:p-5">
              <div className="text-xs text-muted">{copy.visitors}</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-fg sm:text-3xl">
                {data.totals.visitors}
              </div>
              {data.since && data.until && (
                <div className="mt-1 font-mono text-[11px] text-muted">
                  {data.since === data.until ? data.since : `${data.since} – ${data.until}`}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-line bg-bg p-4 sm:p-5">
              <div className="text-xs text-muted">{copy.pageviews}</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-fg sm:text-3xl">
                {data.totals.pageviews}
              </div>
              <div className="mt-1 text-[11px] text-muted">
                {ranges.find((r) => r.key === range)?.label}
              </div>
            </div>
          </div>

          {/* Simple text breakdown cards (no complicated charts) */}
          <div className="grid gap-4 sm:grid-cols-2">
            <SimpleListCard
              title={copy.countries}
              rows={data.countries || []}
              emptyLabel={copy.noData}
              unitLabel={copy.visitorUnit}
              formatKey={(code) => formatCountry(code, locale)}
            />

            <SimpleListCard
              title={copy.devices}
              rows={data.devices || []}
              emptyLabel={copy.noData}
              unitLabel={copy.visitorUnit}
              formatKey={(k) => copy.deviceLabels[k.toLowerCase()] || k}
            />

            <SimpleListCard
              title={copy.topPages}
              rows={data.pages || []}
              emptyLabel={copy.noData}
              unitLabel={copy.visitorUnit}
              formatKey={(p) => (p === "/" ? copy.homePageLabel : p)}
            />

            <SimpleListCard
              title={copy.browsers}
              rows={data.browsers || []}
              emptyLabel={copy.noData}
              unitLabel={copy.visitorUnit}
            />
          </div>

          {/* Referrers (only if any) */}
          {(data.referrers?.length ?? 0) > 0 && (
            <SimpleListCard
              title={copy.referrers}
              rows={data.referrers || []}
              emptyLabel={copy.noData}
              unitLabel={copy.visitorUnit}
            />
          )}

          {/* Simple daily list for 7d / 30d */}
          {range !== "today" && (data.days?.length ?? 0) > 0 && (
            <section className="rounded-xl border border-line bg-bg p-4 sm:p-5">
              <h3 className="text-sm font-medium text-fg">{copy.dailyBreakdown}</h3>
              <ul className="mt-3 divide-y divide-line text-sm">
                {(data.days || []).map((day) => (
                  <li
                    key={day.date}
                    className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                  >
                    <span className="font-mono text-xs text-fg">
                      {formatDayLabel(day.date, copy.dateLocale)}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-muted">
                      <strong className="font-semibold text-fg">{day.visitors}</strong>{" "}
                      {copy.visitorUnit} · {day.pageviews} {copy.viewUnit}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="text-xs leading-relaxed text-muted">{copy.privacyNote}</p>
        </div>
      )}
    </div>
  );
}
