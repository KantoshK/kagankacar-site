import { NextRequest, NextResponse } from "next/server";
import { checkApiRateLimit, getClientIpKey } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

interface NormalizedOffFood {
  id: string;
  name: string;
  brand?: string;
  category: "prepared";
  servingUnit: string;
  baseGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  source: "openfoodfacts";
}

const OFF_HOSTS = {
  tr: "https://tr.openfoodfacts.org/cgi/search.pl",
  de: "https://de.openfoodfacts.org/cgi/search.pl",
  world: "https://world.openfoodfacts.org/cgi/search.pl",
} as const;

const OFF_USER_AGENT = "KaganKacarMacroTracker/1.0 (https://kagankacar.vercel.app)";
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;

const searchCache = new Map<string, { expiresAt: number; items: NormalizedOffFood[] }>();

function safeNum(val: unknown): number {
  const n = typeof val === "number" ? val : Number(val);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

async function queryOffHost(
  hostUrl: (typeof OFF_HOSTS)[keyof typeof OFF_HOSTS],
  query: string,
  lang: "en" | "tr" | "de"
): Promise<NormalizedOffFood[]> {
  const params = new URLSearchParams({
    search_terms: query,
    search_simple: "1",
    action: "process",
    json: "1",
    page_size: "6",
    fields: "code,product_name,product_name_en,product_name_tr,product_name_de,brands,nutriments",
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);

  try {
    const response = await fetch(`${hostUrl}?${params.toString()}`, {
      method: "GET",
      headers: {
        "User-Agent": OFF_USER_AGENT,
        Accept: "application/json",
      },
      signal: controller.signal,
      next: { revalidate: 600 },
    });

    if (!response.ok) return [];
    const data = (await response.json()) as { products?: Array<Record<string, unknown>> };
    if (!Array.isArray(data.products)) return [];

    const results: NormalizedOffFood[] = [];

    for (const p of data.products) {
      const preferredName =
        lang === "tr"
          ? p.product_name_tr || p.product_name || p.product_name_de || p.product_name_en
          : lang === "de"
            ? p.product_name_de || p.product_name || p.product_name_en || p.product_name_tr
            : p.product_name_en || p.product_name || p.product_name_de || p.product_name_tr;

      const rawName = cleanText(preferredName, 100);
      if (!rawName || rawName.length < 2) continue;

      const nutriments =
        p.nutriments && typeof p.nutriments === "object"
          ? (p.nutriments as Record<string, unknown>)
          : {};

      let kcal = safeNum(nutriments["energy-kcal_100g"] ?? nutriments["energy-kcal"]);
      if (kcal === 0) {
        const kj = safeNum(nutriments["energy-kj_100g"] ?? nutriments["energy_100g"]);
        if (kj > 0) kcal = kj / 4.184;
      }

      const protein = Math.min(100, safeNum(nutriments["proteins_100g"] ?? nutriments["proteins"]));
      const carbs = Math.min(
        100,
        safeNum(nutriments["carbohydrates_100g"] ?? nutriments["carbohydrates"])
      );
      const fat = Math.min(100, safeNum(nutriments["fat_100g"] ?? nutriments["fat"]));
      const fiber = Math.min(100, safeNum(nutriments["fiber_100g"] ?? nutriments["fiber"]));

      if (kcal <= 0 || kcal > 950) continue;

      const rawBrand = typeof p.brands === "string" ? p.brands.split(",")[0] : "";
      const brand = cleanText(rawBrand, 48) || undefined;
      const code = cleanText(String(p.code || `${rawName.toLowerCase()}-${Math.round(kcal)}`), 40);

      results.push({
        id: `off-${code}`,
        name: rawName,
        brand,
        category: "prepared",
        servingUnit: "100g",
        baseGrams: 100,
        calories: Math.round(kcal),
        protein: Number(protein.toFixed(1)),
        carbs: Number(carbs.toFixed(1)),
        fat: Number(fat.toFixed(1)),
        fiber: Number(fiber.toFixed(1)),
        source: "openfoodfacts",
      });
    }

    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

function mergeUniqueFoods(lists: NormalizedOffFood[][], limit = 6): NormalizedOffFood[] {
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const merged: NormalizedOffFood[] = [];

  for (const list of lists) {
    for (const item of list) {
      const key = `${item.name.toLowerCase()}|${(item.brand || "").toLowerCase()}|${item.calories}`;
      if (seenIds.has(item.id) || seenKeys.has(key)) continue;
      seenIds.add(item.id);
      seenKeys.add(key);
      merged.push(item);
      if (merged.length >= limit) return merged;
    }
  }

  return merged;
}

export async function GET(req: NextRequest) {
  const ipKey = getClientIpKey(req);
  const rate = checkApiRateLimit("macro-foods-search", ipKey, 30, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { items: [], error: "Too many search requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec ?? 20) } }
    );
  }

  const rawQuery = req.nextUrl.searchParams.get("q") || "";
  const rawLang = req.nextUrl.searchParams.get("lang");
  const lang: "en" | "tr" | "de" =
    rawLang === "tr" || rawLang === "de" ? rawLang : "en";

  const query = cleanText(rawQuery, 80);
  if (query.length < 2) {
    return NextResponse.json(
      { items: [], error: "Search query must be between 2 and 80 characters." },
      { status: 400 }
    );
  }

  const cacheKey = `${lang}:${query.toLowerCase()}`;
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(
      { items: cached.items, cached: true },
      { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300" } }
    );
  }

  try {
    const primaryHosts: Array<(typeof OFF_HOSTS)[keyof typeof OFF_HOSTS]> =
      lang === "tr"
        ? [OFF_HOSTS.tr, OFF_HOSTS.de]
        : lang === "de"
          ? [OFF_HOSTS.de, OFF_HOSTS.tr]
          : [OFF_HOSTS.world, OFF_HOSTS.de];

    const [firstSettled, secondSettled] = await Promise.allSettled([
      queryOffHost(primaryHosts[0], query, lang),
      queryOffHost(primaryHosts[1], query, lang),
    ]);

    const firstItems = firstSettled.status === "fulfilled" ? firstSettled.value : [];
    const secondItems = secondSettled.status === "fulfilled" ? secondSettled.value : [];
    let merged = mergeUniqueFoods([firstItems, secondItems], 6);

    if (merged.length < 4) {
      const fallbackHost = lang === "en" ? OFF_HOSTS.tr : OFF_HOSTS.world;
      const fallbackItems = await queryOffHost(fallbackHost, query, lang);
      merged = mergeUniqueFoods([merged, fallbackItems], 6);
    }

    if (searchCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = searchCache.keys().next().value;
      if (oldestKey) searchCache.delete(oldestKey);
    }
    searchCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, items: merged });

    return NextResponse.json(
      { items: merged },
      { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300" } }
    );
  } catch {
    return NextResponse.json(
      { items: [], error: "Food database is currently unavailable." },
      { status: 502 }
    );
  }
}
