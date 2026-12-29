import type { Locale } from "@/lib/i18n";

export interface AiracCycleOption {
  code: string;
  label: Record<Locale, string>;
  simHint?: string;
}

export interface AiracMetadata {
  code: string;
  year: number;
  cycleNum: number;
  effectiveStart: string;
  effectiveEnd: string;
  era: "legacy" | "transition" | "current";
  isLegacy: boolean;
  isCurrent: boolean;
}

export const DEFAULT_AIRAC_CYCLE = "2613";

export const AIRAC_PRESET_OPTIONS: AiracCycleOption[] = [
  {
    code: "2613",
    label: {
      en: "2613 (Current)",
      tr: "2613 (Güncel)",
      de: "2613 (Aktuell)",
    },
  },
  {
    code: "2612",
    label: { en: "2612", tr: "2612", de: "2612" },
  },
  {
    code: "2601",
    label: { en: "2601", tr: "2601", de: "2601" },
  },
  {
    code: "2513",
    label: { en: "2513", tr: "2513", de: "2513" },
  },
  {
    code: "2413",
    label: { en: "2413", tr: "2413", de: "2413" },
  },
  {
    code: "2313",
    label: { en: "2313", tr: "2313", de: "2313" },
  },
  {
    code: "2213",
    label: { en: "2213", tr: "2213", de: "2213" },
  },
  {
    code: "2113",
    label: {
      en: "2113 (X-Plane 12 Base)",
      tr: "2113 (X-Plane 12 Varsayılan)",
      de: "2113 (X-Plane 12 Standard)",
    },
    simHint: "X-Plane 12",
  },
  {
    code: "2013",
    label: { en: "2013", tr: "2013", de: "2013" },
  },
  {
    code: "1913",
    label: { en: "1913", tr: "1913", de: "1913" },
  },
  {
    code: "1802",
    label: {
      en: "1802 (X-Plane 11 Default)",
      tr: "1802 (X-Plane 11 Varsayılan)",
      de: "1802 (X-Plane 11 Standard)",
    },
    simHint: "X-Plane 11",
  },
];

export const AIRAC_REGEX = /^\d{4}$/;

export function isValidAiracCycle(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!AIRAC_REGEX.test(trimmed)) return false;
  const yy = Number(trimmed.slice(0, 2));
  const cc = Number(trimmed.slice(2, 4));
  return yy >= 10 && yy <= 35 && cc >= 1 && cc <= 13;
}

export function normalizeAiracCycle(raw: unknown): string {
  if (isValidAiracCycle(raw)) return raw.trim();
  return DEFAULT_AIRAC_CYCLE;
}

// Known real-world ICAO AIRAC 1802 effective date: 01 Feb 2018 UTC (28-day cadence)
const ANCHOR_DATE_MS = Date.UTC(2018, 1, 1);
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const CYCLE_DAYS = 28;

function formatShortUtcDate(ms: number): string {
  const d = new Date(ms);
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mon = months[d.getUTCMonth()];
  const yyyy = d.getUTCFullYear();
  return `${dd} ${mon} ${yyyy}`;
}

/**
 * Computes realistic 28-day ICAO AIRAC effective window for any YYCC cycle
 * by stepping 28-day intervals from the known 1802 anchor (01 FEB 2018).
 */
export function getAiracMetadata(rawCode: unknown): AiracMetadata {
  const code = normalizeAiracCycle(rawCode);
  const yy = Number(code.slice(0, 2));
  const year = 2000 + yy;
  const cycleNum = Number(code.slice(2, 4));

  // Find the first cycle start date in `year` aligned to the 28-day ICAO cadence
  const jan1Ms = Date.UTC(year, 0, 1);
  const diffDays = Math.floor((jan1Ms - ANCHOR_DATE_MS) / MS_PER_DAY);
  const mod = ((diffDays % CYCLE_DAYS) + CYCLE_DAYS) % CYCLE_DAYS;
  const firstCycleOffsetDays = mod === 0 ? 0 : CYCLE_DAYS - mod;
  const startMs = jan1Ms + (firstCycleOffsetDays + (cycleNum - 1) * CYCLE_DAYS) * MS_PER_DAY;
  const endMs = startMs + (CYCLE_DAYS - 1) * MS_PER_DAY;

  const era: AiracMetadata["era"] =
    year <= 2020 ? "legacy" : year <= 2023 ? "transition" : "current";

  return {
    code,
    year,
    cycleNum,
    effectiveStart: formatShortUtcDate(startMs),
    effectiveEnd: formatShortUtcDate(endMs),
    era,
    isLegacy: era === "legacy",
    isCurrent: code === DEFAULT_AIRAC_CYCLE,
  };
}
