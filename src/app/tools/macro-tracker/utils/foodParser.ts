import type { Locale } from "@/lib/i18n";
import type { FoodItem, FoodUnit } from "../types";

export interface ParsedFoodInput {
  rawInput: string;
  cleanQuery: string;
  quantity: number | null;
  unit: FoodUnit | null;
  explicitGrams: number | null;
}

export interface ScoredFoodMatch {
  item: FoodItem;
  score: number; // 0 to 1
  inferredGrams: number;
  unitLabel: string;
}

const DEFAULT_UNIT_WEIGHTS: Record<FoodUnit, number> = {
  g: 1,
  kg: 1000,
  ml: 1,
  l: 1000,
  adet: 100,
  dilim: 35,
  porsiyon: 150,
  kase: 220,
  bardak: 200,
  yemek_kasigi: 15,
  tatli_kasigi: 8,
  cay_kasigi: 4,
  avuc: 25,
  olcek: 30,
  paket: 100,
};

const UNIT_PATTERNS: { pattern: RegExp; unit: FoodUnit }[] = [
  {
    pattern: /^(?:yemek\s*kasigi|y\.?\s*kasigi|yk|essloffel|esslöffel|el|tbsp|tablespoon|tablespoons)$/i,
    unit: "yemek_kasigi",
  },
  {
    pattern: /^(?:tatli\s*kasigi|t\.?\s*kasigi|tk|dessertspoon)$/i,
    unit: "tatli_kasigi",
  },
  {
    pattern: /^(?:cay\s*kasigi|c\.?\s*kasigi|ck|teeloffel|teelöffel|tl|tsp|teaspoon|teaspoons)$/i,
    unit: "cay_kasigi",
  },
  {
    pattern: /^(?:su\s*bardagi|bardak|fincan|kupa|glas|tasse|becher|cup|cups|glass|mug)$/i,
    unit: "bardak",
  },
  { pattern: /^(?:kg|kilogram|kilo|kilograms)$/i, unit: "kg" },
  { pattern: /^(?:g|gr|gram|grams|gramm)$/i, unit: "g" },
  { pattern: /^(?:ml|mililitre|milliliter|milliliters)$/i, unit: "ml" },
  { pattern: /^(?:l|lt|litre|liter|liters)$/i, unit: "l" },
  { pattern: /^(?:adet|tane|stuck|stück|stk|pc|pcs|piece|pieces)$/i, unit: "adet" },
  { pattern: /^(?:dilim|scheibe|scheiben|slice|slices)$/i, unit: "dilim" },
  { pattern: /^(?:porsiyon|tabak|portion|portionen|serving|servings|plate)$/i, unit: "porsiyon" },
  { pattern: /^(?:kase|tas|schale|schussel|schüssel|bowl|bowls)$/i, unit: "kase" },
  { pattern: /^(?:avuc|handvoll|handful|handfuls)$/i, unit: "avuc" },
  { pattern: /^(?:olcek|scoop|scoops|messloffel|messlöffel)$/i, unit: "olcek" },
  { pattern: /^(?:paket|kutu|konserve|packung|dose|pack|packs|packet|can|box)$/i, unit: "paket" },
];

const UNIT_LABELS: Record<Locale, Record<FoodUnit, string>> = {
  en: {
    g: "g",
    kg: "kg",
    ml: "ml",
    l: "l",
    adet: "pcs",
    dilim: "slice",
    porsiyon: "serving",
    kase: "bowl",
    bardak: "cup",
    yemek_kasigi: "tbsp",
    tatli_kasigi: "dsp",
    cay_kasigi: "tsp",
    avuc: "handful",
    olcek: "scoop",
    paket: "pack",
  },
  tr: {
    g: "g",
    kg: "kg",
    ml: "ml",
    l: "l",
    adet: "adet",
    dilim: "dilim",
    porsiyon: "porsiyon",
    kase: "kase",
    bardak: "bardak",
    yemek_kasigi: "yemek kaşığı",
    tatli_kasigi: "tatlı kaşığı",
    cay_kasigi: "çay kaşığı",
    avuc: "avuç",
    olcek: "ölçek",
    paket: "paket",
  },
  de: {
    g: "g",
    kg: "kg",
    ml: "ml",
    l: "l",
    adet: "Stk.",
    dilim: "Scheibe",
    porsiyon: "Portion",
    kase: "Schale",
    bardak: "Glas",
    yemek_kasigi: "EL",
    tatli_kasigi: "DL",
    cay_kasigi: "TL",
    avuc: "Handvoll",
    olcek: "Messlöffel",
    paket: "Packung",
  },
};

export function normalizeFoodQuery(text: string): string {
  return text
    .toLocaleLowerCase("tr-TR")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/ä/g, "a")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9.,/\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchUnit(rawUnit: string): FoodUnit | null {
  const norm = normalizeFoodQuery(rawUnit);
  for (const entry of UNIT_PATTERNS) {
    if (entry.pattern.test(norm)) {
      return entry.unit;
    }
  }
  return null;
}

function parseNumberToken(token: string): number | null {
  const norm = normalizeFoodQuery(token);
  if (norm === "yarim" || norm === "halbe" || norm === "halbes" || norm === "halber" || norm === "half") {
    return 0.5;
  }
  if (norm === "ceyrek" || norm === "quarter" || norm === "viertel") return 0.25;
  if (norm === "bir" || norm === "ein" || norm === "eine" || norm === "one") return 1;
  if (norm === "iki" || norm === "zwei" || norm === "two") return 2;
  if (norm === "uc" || norm === "drei" || norm === "three") return 3;
  if (norm === "dort" || norm === "vier" || norm === "four") return 4;
  if (norm === "bes" || norm === "funf" || norm === "five") return 5;
  if (/^\d+\/\d+$/.test(norm)) {
    const [a, b] = norm.split("/").map(Number);
    return b > 0 ? a / b : null;
  }
  const num = Number(norm.replace(",", "."));
  return Number.isFinite(num) && num > 0 ? num : null;
}

/**
 * Parses natural English, Turkish & German food strings like:
 * - "250 g chicken breast" / "250g tavuk göğsü" / "150g skyr"
 * - "2 eggs" / "2 yumurta" / "1 tbsp peanut butter" / "half avocado"
 */
export function parseFoodInput(input: string): ParsedFoodInput {
  const rawInput = input;
  const trimmed = input.trim();
  if (!trimmed) {
    return { rawInput, cleanQuery: "", quantity: null, unit: null, explicitGrams: null };
  }

  const spaced = trimmed
    .replace(/(\d+(?:[.,]\d+)?)([a-zA-ZçğıöşüÇĞİÖŞÜäöüß]+)/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();

  const tokens = spaced.split(" ");
  let quantity: number | null = null;
  let unit: FoodUnit | null = null;
  let remainingTokens = [...tokens];

  // 1) Prefix quantity
  if (tokens.length >= 2) {
    const prefixNum = parseNumberToken(tokens[0]);
    if (prefixNum !== null) {
      quantity = prefixNum;
      const twoWordUnit = tokens.length >= 4 ? matchUnit(`${tokens[1]} ${tokens[2]}`) : null;
      const oneWordUnit = tokens.length >= 3 ? matchUnit(tokens[1]) : null;

      if (twoWordUnit) {
        unit = twoWordUnit;
        remainingTokens = tokens.slice(3);
      } else if (oneWordUnit) {
        unit = oneWordUnit;
        remainingTokens = tokens.slice(2);
      } else {
        unit = null;
        remainingTokens = tokens.slice(1);
      }
    }
  }

  // 2) Suffix quantity
  if (quantity === null && tokens.length >= 2) {
    if (tokens.length >= 4) {
      const num = parseNumberToken(tokens[tokens.length - 3]);
      const u = matchUnit(`${tokens[tokens.length - 2]} ${tokens[tokens.length - 1]}`);
      if (num !== null && u) {
        quantity = num;
        unit = u;
        remainingTokens = tokens.slice(0, tokens.length - 3);
      }
    }
    if (quantity === null && tokens.length >= 3) {
      const num = parseNumberToken(tokens[tokens.length - 2]);
      const u = matchUnit(tokens[tokens.length - 1]);
      if (num !== null && u) {
        quantity = num;
        unit = u;
        remainingTokens = tokens.slice(0, tokens.length - 2);
      }
    }
    if (quantity === null) {
      const num = parseNumberToken(tokens[tokens.length - 1]);
      if (num !== null) {
        quantity = num;
        unit = num >= 15 ? "g" : "adet";
        remainingTokens = tokens.slice(0, tokens.length - 1);
      }
    }
  }

  const cleanQuery = remainingTokens.join(" ").trim();
  let explicitGrams: number | null = null;
  if (quantity !== null && unit) {
    if (unit === "g" || unit === "ml") explicitGrams = Math.round(quantity);
    else if (unit === "kg" || unit === "l") explicitGrams = Math.round(quantity * 1000);
  }

  return {
    rawInput,
    cleanQuery,
    quantity,
    unit,
    explicitGrams,
  };
}

export function inferGramsForFood(
  parsed: ParsedFoodInput,
  item: FoodItem,
  locale: Locale = "en"
): { grams: number; unitLabel: string } {
  if (parsed.explicitGrams !== null) {
    const unitSuffix = parsed.unit === "ml" || parsed.unit === "l" ? "ml" : "g";
    return { grams: Math.max(1, parsed.explicitGrams), unitLabel: `${parsed.explicitGrams}${unitSuffix}` };
  }

  if (parsed.quantity !== null) {
    const effectiveUnit: FoodUnit =
      parsed.unit ??
      (item.unitWeights?.adet
        ? "adet"
        : item.unitWeights?.porsiyon
          ? "porsiyon"
          : item.unitWeights?.dilim
            ? "dilim"
            : item.unitWeights?.bardak
              ? "bardak"
              : item.unitWeights?.kase
                ? "kase"
                : "adet");

    const unitWeight =
      item.unitWeights?.[effectiveUnit] ??
      (effectiveUnit === "adet" && item.baseGrams !== 100
        ? item.baseGrams
        : DEFAULT_UNIT_WEIGHTS[effectiveUnit]);

    const grams = Math.max(1, Math.round(parsed.quantity * unitWeight));
    const unitNameMap = UNIT_LABELS[locale] ?? UNIT_LABELS.en;
    return { grams, unitLabel: `${parsed.quantity} ${unitNameMap[effectiveUnit]}` };
  }

  const defaultGrams = item.unitWeights?.porsiyon ?? item.unitWeights?.adet ?? item.baseGrams ?? 100;
  return { grams: Math.round(defaultGrams), unitLabel: `${Math.round(defaultGrams)}g` };
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

function scoreCandidate(queryNorm: string, candidateNorm: string): number {
  if (!queryNorm || !candidateNorm) return 0;
  if (queryNorm === candidateNorm) return 1;
  if (candidateNorm.startsWith(queryNorm)) return 0.93;
  if (candidateNorm.includes(queryNorm)) return 0.85;

  const qTokens = queryNorm.split(" ").filter((t) => t.length >= 2);
  const cTokens = candidateNorm.split(" ").filter((t) => t.length >= 2);
  if (qTokens.length === 0 || cTokens.length === 0) return 0;

  let matchedSum = 0;
  for (const qt of qTokens) {
    let bestTokenScore = 0;
    for (const ct of cTokens) {
      if (ct === qt) {
        bestTokenScore = 1;
        break;
      }
      if (ct.startsWith(qt) || qt.startsWith(ct)) {
        bestTokenScore = Math.max(bestTokenScore, 0.88);
      } else if (qt.length >= 4 && ct.length >= 4) {
        const dist = levenshtein(qt, ct);
        const maxLen = Math.max(qt.length, ct.length);
        if (dist <= 2 && dist / maxLen <= 0.34) {
          bestTokenScore = Math.max(bestTokenScore, 1 - dist / maxLen);
        }
      }
    }
    matchedSum += bestTokenScore;
  }

  const coverage = matchedSum / qTokens.length;
  const precisionBonus = Math.min(1, qTokens.length / cTokens.length) * 0.08;
  return Math.min(0.95, coverage * 0.88 + (coverage > 0.6 ? precisionBonus : 0));
}

export function findLocalFoodMatches(
  parsed: ParsedFoodInput,
  database: FoodItem[],
  limit = 5,
  locale: Locale = "en"
): ScoredFoodMatch[] {
  const queryNorm = normalizeFoodQuery(parsed.cleanQuery);
  if (queryNorm.length < 2) return [];

  const matches: ScoredFoodMatch[] = [];

  for (const item of database) {
    const candidates = [item.name, ...(item.aliases || [])].map(normalizeFoodQuery);
    let bestScore = 0;
    for (const cand of candidates) {
      const s = scoreCandidate(queryNorm, cand);
      if (s > bestScore) bestScore = s;
    }

    if (bestScore >= 0.58) {
      const boostedScore = item.source === "custom" ? Math.min(1, bestScore + 0.03) : bestScore;
      const { grams, unitLabel } = inferGramsForFood(parsed, item, locale);
      matches.push({ item, score: boostedScore, inferredGrams: grams, unitLabel });
    }
  }

  return matches.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function scaleFoodMacros(item: FoodItem, grams: number) {
  const base = item.baseGrams > 0 ? item.baseGrams : 100;
  const ratio = Math.max(0, grams) / base;
  return {
    calories: Math.round(item.calories * ratio),
    protein: Number((item.protein * ratio).toFixed(1)),
    carbs: Number((item.carbs * ratio).toFixed(1)),
    fat: Number((item.fat * ratio).toFixed(1)),
    fiber: Number(((item.fiber || 0) * ratio).toFixed(1)),
  };
}
