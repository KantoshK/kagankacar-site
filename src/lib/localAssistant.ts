import { links, projects, site, tools, type Link, type Project, type Tool } from "@/data/items";
import { pickLocalized, type Locale } from "@/lib/i18n";
import { isSafeHttpUrl } from "@/lib/urlSafety";

export type AssistantActionKind =
  | "tool"
  | "project"
  | "page"
  | "link"
  | "theme"
  | "locale";

export type AssistantAction = {
  id: string;
  kind: AssistantActionKind;
  title: string;
  description: string;
  href?: string;
  external?: boolean;
  badge?: string;
  /** Optional target sub-tab for built-in tools (used both in query param & live tab switch event) */
  toolSlug?: string;
  toolTab?: string;
  /** Optional site-level commands */
  themeTarget?: "dark" | "light" | "toggle";
  localeTarget?: Locale;
};

export type AssistantReply = {
  text: string;
  actions: AssistantAction[];
  /** Suggested action to auto-navigate when confidence is high and user allows auto-open */
  autoAction?: AssistantAction;
};

const TR_DE_CHAR_MAP: Record<string, string> = {
  ç: "c",
  ğ: "g",
  ı: "i",
  İ: "i",
  ö: "o",
  ş: "s",
  ü: "u",
  ä: "a",
  ß: "ss",
};

export function normalizeText(input: string): string {
  const mapped = input
    .toLowerCase()
    .replace(/[çğıİöşüäß]/g, (ch) => TR_DE_CHAR_MAP[ch] ?? ch)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return mapped
    .replace(/[^a-z0-9\s/-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(input: string): string[] {
  const norm = normalizeText(input);
  if (!norm) return [];
  return norm.split(/\s+/).filter((w) => w.length >= 2);
}

/** Fast bounded Levenshtein distance <= 1 check for forgiving typos on words >= 4 chars */
function isWithinEditDistance1(a: string, b: string): boolean {
  if (a === b) return true;
  const lenDiff = Math.abs(a.length - b.length);
  if (lenDiff > 1) return false;
  if (a.length < 4 || b.length < 4) return false;

  let i = 0;
  let j = 0;
  let edits = 0;

  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
    } else {
      edits++;
      if (edits > 1) return false;
      if (a.length > b.length) {
        i++;
      } else if (b.length > a.length) {
        j++;
      } else {
        i++;
        j++;
      }
    }
  }
  if (i < a.length || j < b.length) edits++;
  return edits <= 1;
}

function scoreKeywords(
  queryNorm: string,
  queryTokens: string[],
  phrases: string[],
  keywords: string[]
): number {
  let score = 0;

  for (const rawPhrase of phrases) {
    const phrase = normalizeText(rawPhrase);
    if (!phrase) continue;
    if (queryNorm === phrase) {
      score += 18;
    } else if (queryNorm.includes(phrase)) {
      score += phrase.includes(" ") ? 13 : 9;
    }
  }

  for (const rawKw of keywords) {
    const kw = normalizeText(rawKw);
    if (!kw || kw.length < 2) continue;

    let bestForKw = 0;
    for (const tok of queryTokens) {
      if (tok === kw) {
        bestForKw = Math.max(bestForKw, 7);
      } else if (tok.length >= 3 && kw.length >= 3 && (tok.startsWith(kw) || kw.startsWith(tok))) {
        bestForKw = Math.max(bestForKw, 5);
      } else if (isWithinEditDistance1(tok, kw)) {
        bestForKw = Math.max(bestForKw, 4);
      }
    }
    score += bestForKw;
  }

  return score;
}

type BuiltinSubIntent = {
  id: string;
  toolSlug: string;
  toolTab?: string;
  href: string;
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  phrases: string[];
  keywords: string[];
};

const BUILTIN_SUB_INTENTS: BuiltinSubIntent[] = [
  // SimDispatch
  {
    id: "tool-sim-dispatch",
    toolSlug: "sim-dispatch",
    href: "/tools/sim-dispatch",
    title: { en: "SimDispatch", tr: "SimDispatch", de: "SimDispatch" },
    description: {
      en: "Flight simulator OFP planner with live METAR/TAF, route map, fuel & ATC.",
      tr: "Canlı METAR/TAF, OFP uçuş planı, rota haritası, yakıt ve ATC brifingi.",
      de: "Flugsimulator-OFP-Planer mit Live-METAR/TAF, Routenkarte, Treibstoff & ATC.",
    },
    phrases: [
      "ucus plani",
      "ucus planla",
      "ucus yapmak",
      "ucus rotasi",
      "flight plan",
      "flight planner",
      "flight dispatch",
      "flight sim",
      "flugplan",
      "flug planen",
      "hava durumu metar",
      "sim dispatch",
      "simdispatch",
    ],
    keywords: [
      "ucus",
      "ucak",
      "pilot",
      "dispatch",
      "simdispatch",
      "ofp",
      "metar",
      "taf",
      "icao",
      "atc",
      "rota",
      "havacilik",
      "havalimani",
      "kalkis",
      "inis",
      "yakit",
      "flight",
      "aviation",
      "airport",
      "aircraft",
      "runway",
      "msfs",
      "xplane",
      "simbrief",
      "flug",
      "flughafen",
      "wetter",
      "treibstoff",
      "ltfm",
      "ltba",
      "eddf",
      "eddm",
    ],
  },
  // PDF Tools sub-tabs
  {
    id: "tool-pdf-merge",
    toolSlug: "pdf-tools",
    toolTab: "merge",
    href: "/tools/pdf-tools?tab=merge",
    title: {
      en: "PDF Tools · Merge",
      tr: "PDF Araçları · Birleştir",
      de: "PDF-Werkzeuge · Verbinden",
    },
    description: {
      en: "Combine multiple PDF documents in order.",
      tr: "Birden fazla PDF dosyasını sırayla tek belgede birleştir.",
      de: "Mehrere PDF-Dateien in gewünschter Reihenfolge zusammenfügen.",
    },
    phrases: [
      "pdf birlestir",
      "pdf birlestirme",
      "dosya birlestir",
      "merge pdf",
      "combine pdf",
      "pdf zusammenfugen",
      "pdf verbinden",
    ],
    keywords: ["birlestir", "birlestirme", "merge", "combine", "verbinden", "zusammenfugen"],
  },
  {
    id: "tool-pdf-split",
    toolSlug: "pdf-tools",
    toolTab: "split",
    href: "/tools/pdf-tools?tab=split",
    title: {
      en: "PDF Tools · Split",
      tr: "PDF Araçları · Böl",
      de: "PDF-Werkzeuge · Teilen",
    },
    description: {
      en: "Extract pages or split a PDF into separate files.",
      tr: "PDF sayfalarını ayır veya istediğin aralığı çıkar.",
      de: "Seiten extrahieren oder eine PDF in mehrere Dateien teilen.",
    },
    phrases: [
      "pdf bol",
      "pdf bolme",
      "sayfa ayir",
      "sayfa cikar",
      "split pdf",
      "extract pages",
      "pdf teilen",
      "pdf aufteilen",
    ],
    keywords: ["bol", "bolme", "ayir", "split", "extract", "teilen", "aufteilen"],
  },
  {
    id: "tool-pdf-compress",
    toolSlug: "pdf-tools",
    toolTab: "compress",
    href: "/tools/pdf-tools?tab=compress",
    title: {
      en: "PDF Tools · Compress",
      tr: "PDF Araçları · Sıkıştır",
      de: "PDF-Werkzeuge · Komprimieren",
    },
    description: {
      en: "Reduce PDF file size directly in your browser.",
      tr: "PDF dosya boyutunu küçült ve sıkıştır.",
      de: "PDF-Dateigröße direkt im Browser reduzieren.",
    },
    phrases: [
      "pdf sikistir",
      "pdf kucult",
      "boyut kucult",
      "boyut azalt",
      "compress pdf",
      "shrink pdf",
      "reduce pdf",
      "pdf komprimieren",
      "pdf verkleinern",
    ],
    keywords: [
      "sikistir",
      "sikistirma",
      "kucult",
      "boyut",
      "compress",
      "shrink",
      "reduce",
      "komprimieren",
      "verkleinern",
    ],
  },
  {
    id: "tool-pdf-rotate",
    toolSlug: "pdf-tools",
    toolTab: "rotate",
    href: "/tools/pdf-tools?tab=rotate",
    title: {
      en: "PDF Tools · Rotate",
      tr: "PDF Araçları · Döndür",
      de: "PDF-Werkzeuge · Drehen",
    },
    description: {
      en: "Rotate individual or all PDF pages 90° / 180°.",
      tr: "PDF sayfalarını 90° veya 180° döndür.",
      de: "Einzelne oder alle PDF-Seiten um 90° / 180° drehen.",
    },
    phrases: [
      "pdf dondur",
      "sayfa dondur",
      "pdf cevir",
      "rotate pdf",
      "pdf drehen",
    ],
    keywords: ["dondur", "dondurme", "ters", "rotate", "drehen"],
  },
  {
    id: "tool-pdf-image",
    toolSlug: "pdf-tools",
    toolTab: "image-to-pdf",
    href: "/tools/pdf-tools?tab=image-to-pdf",
    title: {
      en: "PDF Tools · Image to PDF",
      tr: "PDF Araçları · Fotoğraftan PDF",
      de: "PDF-Werkzeuge · Bild zu PDF",
    },
    description: {
      en: "Convert JPG/PNG photos into a single PDF document.",
      tr: "JPG/PNG fotoğrafları tek bir PDF dosyasına dönüştür.",
      de: "JPG/PNG-Bilder in ein einzelnes PDF-Dokument umwandeln.",
    },
    phrases: [
      "fotografi pdf",
      "fotograftan pdf",
      "resmi pdf",
      "resimden pdf",
      "jpg pdf",
      "png pdf",
      "image to pdf",
      "photo to pdf",
      "bild zu pdf",
      "foto zu pdf",
    ],
    keywords: ["fotograf", "foto", "resim", "gorsel", "jpg", "jpeg", "png", "image", "photo", "bild"],
  },
  // Kitchen Tracker sub-tabs
  {
    id: "tool-kitchen-shopping",
    toolSlug: "kitchen-tracker",
    toolTab: "shopping",
    href: "/tools/kitchen-tracker?tab=shopping",
    title: {
      en: "Kitchen Tracker · Shopping List",
      tr: "Mutfak Takip · Alışveriş Listesi",
      de: "Küchen-Tracker · Einkaufsliste",
    },
    description: {
      en: "Manage your grocery shopping list and share via WhatsApp.",
      tr: "Market alışveriş listeni düzenle ve WhatsApp'ta paylaş.",
      de: "Einkaufsliste verwalten und per WhatsApp teilen.",
    },
    phrases: [
      "alisveris listesi",
      "market listesi",
      "shopping list",
      "grocery list",
      "einkaufsliste",
    ],
    keywords: ["alisveris", "market", "shopping", "grocery", "einkauf", "einkaufsliste"],
  },
  {
    id: "tool-kitchen-pantry",
    toolSlug: "kitchen-tracker",
    toolTab: "pantry",
    href: "/tools/kitchen-tracker?tab=pantry",
    title: {
      en: "Kitchen Tracker",
      tr: "Mutfak Takip",
      de: "Küchen-Tracker",
    },
    description: {
      en: "Track pantry items, expiry dates, opened dates & shopping lists.",
      tr: "Dolap envanteri, son kullanma tarihi, açılan ürünler ve alışveriş takibi.",
      de: "Vorräte, Haltbarkeitsdaten, geöffnete Produkte und Einkaufslisten.",
    },
    phrases: [
      "mutfak takip",
      "son kullanma",
      "dolap takibi",
      "buzdolabi",
      "kitchen tracker",
      "pantry tracker",
      "expiry date",
      "kuchen tracker",
      "vorrat",
      "haltbarkeit",
    ],
    keywords: [
      "mutfak",
      "dolap",
      "buzdolabi",
      "kiler",
      "skt",
      "stt",
      "envanter",
      "yiyecek",
      "gida",
      "kitchen",
      "pantry",
      "fridge",
      "expiry",
      "food",
      "kuche",
      "kuhlschrank",
      "vorrate",
      "lebensmittel",
    ],
  },
  // Macro Tracker sub-tabs
  {
    id: "tool-macro-calc",
    toolSlug: "macro-tracker",
    toolTab: "calc",
    href: "/tools/macro-tracker?tab=calc",
    title: {
      en: "Macro Tracker · Calculator",
      tr: "Macro Tracker · Hesaplayıcı",
      de: "Macro Tracker · Rechner",
    },
    description: {
      en: "Calculate daily BMR, TDEE, calorie, protein, carb, and fat goals.",
      tr: "Günlük BMR, TDEE, kalori ve makro hedeflerini hesapla.",
      de: "Berechne täglichen BMR, TDEE sowie Kalorien- und Makroziele.",
    },
    phrases: [
      "makro hesapla",
      "makro hesaplayici",
      "kalori hesapla",
      "kalori hesaplayici",
      "tdee hesapla",
      "bmr hesapla",
      "macro calculator",
      "calorie calculator",
      "makro rechner",
      "kalorien berechnen",
      "kalorienrechner",
    ],
    keywords: ["tdee", "bmr", "hesaplayici", "calculator", "rechner"],
  },
  {
    id: "tool-macro-stats",
    toolSlug: "macro-tracker",
    toolTab: "stats",
    href: "/tools/macro-tracker?tab=stats",
    title: {
      en: "Macro Tracker · Progress",
      tr: "Macro Tracker · Gelişim",
      de: "Macro Tracker · Verlauf",
    },
    description: {
      en: "View 7-day calorie history and track your weight trend.",
      tr: "Son 7 günün kalori grafiğini ve kilo değişimini takip et.",
      de: "7-Tage-Kalorienverlauf und Gewichtstrend ansehen.",
    },
    phrases: [
      "kilo takibi",
      "kilo kaydet",
      "haftalik kalori",
      "weight tracker",
      "weight trend",
      "gewichtsverlauf",
      "gewicht tracken",
    ],
    keywords: ["kilo", "weight", "gewicht"],
  },
  {
    id: "tool-macro-today",
    toolSlug: "macro-tracker",
    toolTab: "today",
    href: "/tools/macro-tracker?tab=today",
    title: {
      en: "Macro Tracker",
      tr: "Macro Tracker",
      de: "Macro Tracker",
    },
    description: {
      en: "Track daily calories, protein, carbs, fat, water, and meals.",
      tr: "Günlük kalori, protein, karbonhidrat, yağ, su ve öğün takibi.",
      de: "Tägliches Kalorien-, Protein-, Kohlenhydrat-, Fett- und Wassertracking.",
    },
    phrases: [
      "macro tracker",
      "makro takip",
      "kalori takip",
      "kalori takibi",
      "beslenme takibi",
      "ogun ekle",
      "su takibi",
      "calorie tracker",
      "track calories",
      "track macros",
      "kalorien tracken",
      "makros tracken",
    ],
    keywords: [
      "macro",
      "macros",
      "makro",
      "makrolar",
      "kalori",
      "kcal",
      "protein",
      "karbonhidrat",
      "beslenme",
      "diyet",
      "ogun",
      "calorie",
      "calories",
      "carbs",
      "nutrition",
      "diet",
      "kalorien",
      "kohlenhydrate",
      "ernahrung",
    ],
  },
];

const GENERAL_PDF_KEYWORDS = ["pdf", "belge", "dokuman", "document", "dokument"];

function isToolAvailable(slug: string): boolean {
  const found = tools.find((t) => t.slug === slug);
  return Boolean(found && !found.hidden);
}

function getToolHref(tool: Tool): { href: string; external: boolean } {
  if (tool.kind === "external" && isSafeHttpUrl(tool.url)) {
    return { href: tool.url!.trim(), external: true };
  }
  return { href: `/tools/${tool.slug}`, external: false };
}

function getSafeLinkHref(link: Link): string | null {
  const raw = link.href.trim();
  if (raw.toLowerCase().startsWith("mailto:") && !/[\r\n]/.test(raw)) {
    return raw;
  }
  return isSafeHttpUrl(raw) ? raw : null;
}

const MESSAGES: Record<
  Locale,
  {
    greeting: string;
    foundSingle: (title: string) => string;
    foundMultiple: string;
    foundProjects: string;
    foundTools: string;
    foundLinks: string;
    switchedDark: string;
    switchedLight: string;
    switchedTheme: string;
    switchedLocale: string;
    alreadyThere: (title: string) => string;
    fallback: string;
    badgeTool: string;
    badgeProject: string;
    badgePage: string;
    badgeLink: string;
    allToolsTitle: string;
    allToolsDesc: string;
    allProjectsTitle: string;
    allProjectsDesc: string;
    allLinksTitle: string;
    allLinksDesc: string;
    homeTitle: string;
    homeDesc: string;
  }
> = {
  en: {
    greeting: "Tell me what you're looking for — I'll point you to the right tool, project, or page.",
    foundSingle: (title) => `Here is what you need: **${title}**.`,
    foundMultiple: "Here are the best matches on the site:",
    foundProjects: "Here are Kagan's projects:",
    foundTools: "Here are the web tools available on the site:",
    foundLinks: "Here is where you can reach Kagan:",
    switchedDark: "Switched to dark mode.",
    switchedLight: "Switched to light mode.",
    switchedTheme: "Toggled the color theme.",
    switchedLocale: "Language updated.",
    alreadyThere: (title) => `You're already on **${title}**.`,
    fallback: "I didn't find an exact match for that, so here are the main sections you can jump to:",
    badgeTool: "Tool",
    badgeProject: "Project",
    badgePage: "Page",
    badgeLink: "Link",
    allToolsTitle: "All Tools",
    allToolsDesc: "Browse all web tools on the site",
    allProjectsTitle: "Projects",
    allProjectsDesc: "See all projects",
    allLinksTitle: "Links & Contact",
    allLinksDesc: "Social profiles and contact links",
    homeTitle: "Home",
    homeDesc: "Back to the main page",
  },
  tr: {
    greeting: "Ne yapmak istediğini veya ne aradığını yaz — seni ilgili araca ya da sayfaya yönlendireyim.",
    foundSingle: (title) => `Aradığın araç hazır: **${title}**.`,
    foundMultiple: "Sitede en yakın eşleşmeler şunlar:",
    foundProjects: "Kağan'ın projeleri:",
    foundTools: "Sitedeki web araçları:",
    foundLinks: "Kağan'a ulaşabileceğin bağlantılar:",
    switchedDark: "Karanlık tema açıldı.",
    switchedLight: "Aydınlık tema açıldı.",
    switchedTheme: "Tema değiştirildi.",
    switchedLocale: "Dil güncellendi.",
    alreadyThere: (title) => `Zaten **${title}** sayfasındasın.`,
    fallback: "Tam eşleşen bir şey bulamadım, ama şu bölümlere hızlıca geçebilirsin:",
    badgeTool: "Araç",
    badgeProject: "Proje",
    badgePage: "Sayfa",
    badgeLink: "Bağlantı",
    allToolsTitle: "Tüm Araçlar",
    allToolsDesc: "Sitedeki tüm web araçlarına göz at",
    allProjectsTitle: "Projeler",
    allProjectsDesc: "Tüm projeleri incele",
    allLinksTitle: "Bağlantılar",
    allLinksDesc: "Sosyal medya ve iletişim adresleri",
    homeTitle: "Ana Sayfa",
    homeDesc: "Ana sayfaya dön",
  },
  de: {
    greeting: "Sag mir einfach, wonach du suchst — ich führe dich zum passenden Werkzeug oder zur richtigen Seite.",
    foundSingle: (title) => `Hier ist genau das Richtige: **${title}**.`,
    foundMultiple: "Hier sind die besten Treffer auf der Seite:",
    foundProjects: "Hier sind Kagans Projekte:",
    foundTools: "Hier sind die verfügbaren Web-Werkzeuge:",
    foundLinks: "Hier findest du Kagans Profile und Links:",
    switchedDark: "Dunkelmodus aktiviert.",
    switchedLight: "Heller Modus aktiviert.",
    switchedTheme: "Farbschema gewechselt.",
    switchedLocale: "Sprache geändert.",
    alreadyThere: (title) => `Du bist bereits auf **${title}**.`,
    fallback: "Ich habe keinen genauen Treffer gefunden — hier sind die wichtigsten Bereiche:",
    badgeTool: "Werkzeug",
    badgeProject: "Projekt",
    badgePage: "Seite",
    badgeLink: "Link",
    allToolsTitle: "Alle Werkzeuge",
    allToolsDesc: "Alle Web-Werkzeuge ansehen",
    allProjectsTitle: "Projekte",
    allProjectsDesc: "Alle Projekte ansehen",
    allLinksTitle: "Links & Kontakt",
    allLinksDesc: "Soziale Profile und Kontaktlinks",
    homeTitle: "Startseite",
    homeDesc: "Zurück zur Startseite",
  },
};

export function resolveLocalAssistantQuery(
  rawQuery: string,
  locale: Locale,
  currentPathname: string
): AssistantReply {
  const m = MESSAGES[locale];
  const queryNorm = normalizeText(rawQuery);
  const queryTokens = tokenize(rawQuery);

  if (!queryNorm) {
    return {
      text: m.greeting,
      actions: buildDefaultQuickActions(locale),
    };
  }

  // 1. Site commands: Theme toggle
  const darkScore = scoreKeywords(
    queryNorm,
    queryTokens,
    ["dark mode", "karanlik mod", "koyu tema", "gece modu", "dunkelmodus", "dark theme"],
    ["karanlik", "dunkel"]
  );
  const lightScore = scoreKeywords(
    queryNorm,
    queryTokens,
    ["light mode", "aydinlik mod", "acik tema", "gunduz modu", "heller modus", "light theme"],
    ["aydinlik"]
  );
  const genericThemeScore = scoreKeywords(
    queryNorm,
    queryTokens,
    ["tema degistir", "change theme", "toggle theme", "design wechseln"],
    []
  );

  if (darkScore >= 7 || lightScore >= 7 || genericThemeScore >= 9) {
    const themeTarget = darkScore > lightScore ? "dark" : lightScore > darkScore ? "light" : "toggle";
    const text =
      themeTarget === "dark"
        ? m.switchedDark
        : themeTarget === "light"
          ? m.switchedLight
          : m.switchedTheme;
    const action: AssistantAction = {
      id: `cmd-theme-${themeTarget}`,
      kind: "theme",
      title: text,
      description: "",
      themeTarget,
    };
    return { text, actions: [], autoAction: action };
  }

  // 2. Site commands: Language switch
  if (
    scoreKeywords(
      queryNorm,
      queryTokens,
      [
        "turkce yap",
        "turkceye gec",
        "switch to turkish",
        "auf turkisch",
        "dil turkce",
      ],
      []
    ) >= 9
  ) {
    const action: AssistantAction = {
      id: "cmd-locale-tr",
      kind: "locale",
      title: "Türkçe",
      description: "",
      localeTarget: "tr",
    };
    return { text: MESSAGES.tr.switchedLocale, actions: [], autoAction: action };
  }
  if (
    scoreKeywords(
      queryNorm,
      queryTokens,
      [
        "ingilizce yap",
        "switch to english",
        "in english",
        "auf englisch",
        "dil ingilizce",
      ],
      []
    ) >= 9
  ) {
    const action: AssistantAction = {
      id: "cmd-locale-en",
      kind: "locale",
      title: "English",
      description: "",
      localeTarget: "en",
    };
    return { text: MESSAGES.en.switchedLocale, actions: [], autoAction: action };
  }
  if (
    scoreKeywords(
      queryNorm,
      queryTokens,
      [
        "almanca yap",
        "almancaya gec",
        "switch to german",
        "auf deutsch",
        "dil almanca",
      ],
      []
    ) >= 9
  ) {
    const action: AssistantAction = {
      id: "cmd-locale-de",
      kind: "locale",
      title: "Deutsch",
      description: "",
      localeTarget: "de",
    };
    return { text: MESSAGES.de.switchedLocale, actions: [], autoAction: action };
  }

  // 3. Greetings & help
  const greetingScore = scoreKeywords(
    queryNorm,
    queryTokens,
    [
      "merhaba",
      "selam",
      "hey",
      "hello",
      "hi",
      "hallo",
      "guten tag",
      "yardim",
      "help",
      "hilfe",
      "ne yapabilirsin",
      "what can you do",
      "was kannst du",
    ],
    []
  );
  if (greetingScore >= 9 && queryTokens.length <= 4) {
    return {
      text: m.greeting,
      actions: buildDefaultQuickActions(locale),
    };
  }

  // 4. Score built-in sub-intents (rich synonyms + sub-tab deep-links)
  type ScoredCandidate = { score: number; action: AssistantAction };
  const candidates: ScoredCandidate[] = [];
  const matchedToolSlugs = new Set<string>();

  const hasPdfWord = queryTokens.some(
    (tok) => GENERAL_PDF_KEYWORDS.includes(tok) || isWithinEditDistance1(tok, "pdf")
  );

  for (const intent of BUILTIN_SUB_INTENTS) {
    if (!isToolAvailable(intent.toolSlug)) continue;
    let score = scoreKeywords(queryNorm, queryTokens, intent.phrases, intent.keywords);
    // Boost PDF sub-tab intents when "pdf" is also mentioned
    if (intent.toolSlug === "pdf-tools" && hasPdfWord && score > 0) {
      score += 6;
    }
    if (score >= 6) {
      matchedToolSlugs.add(intent.toolSlug);
      candidates.push({
        score,
        action: {
          id: intent.id,
          kind: "tool",
          title: intent.title[locale],
          description: intent.description[locale],
          href: intent.href,
          badge: m.badgeTool,
          toolSlug: intent.toolSlug,
          toolTab: intent.toolTab,
        },
      });
    }
  }

  // Generic PDF mention without specific sub-action
  if (hasPdfWord && !matchedToolSlugs.has("pdf-tools") && isToolAvailable("pdf-tools")) {
    const pdfTool = tools.find((t) => t.slug === "pdf-tools");
    if (pdfTool) {
      matchedToolSlugs.add("pdf-tools");
      candidates.push({
        score: 12,
        action: {
          id: "tool-pdf-tools",
          kind: "tool",
          title: pickLocalized(pdfTool.title, locale),
          description: pickLocalized(pdfTool.description, locale),
          href: "/tools/pdf-tools",
          badge: m.badgeTool,
          toolSlug: "pdf-tools",
        },
      });
    }
  }

  // 5. Dynamic scoring across ALL visible tools from content.json (so Admin-added tools work automatically!)
  for (const tool of tools) {
    if (tool.hidden) continue;
    if (matchedToolSlugs.has(tool.slug)) continue;

    const allTitles = [tool.title.en, tool.title.tr, tool.title.de, tool.slug.replace(/-/g, " ")];
    const descTokens = tokenize(`${tool.description.en} ${tool.description.tr} ${tool.description.de}`);
    const titleTokens = tokenize(allTitles.join(" "));
    const score =
      scoreKeywords(queryNorm, queryTokens, allTitles, titleTokens) +
      Math.min(10, Math.floor(scoreKeywords(queryNorm, queryTokens, [], descTokens) * 0.5));

    if (score >= 6) {
      const { href, external } = getToolHref(tool);
      candidates.push({
        score,
        action: {
          id: `tool-${tool.slug}`,
          kind: "tool",
          title: pickLocalized(tool.title, locale),
          description: pickLocalized(tool.description, locale),
          href,
          external,
          badge: m.badgeTool,
          toolSlug: external ? undefined : tool.slug,
        },
      });
    }
  }

  // 6. Dynamic scoring across projects from content.json
  const GENERIC_PROJECT_WORDS = new Set([
    "project",
    "projects",
    "proje",
    "projeler",
    "projekt",
    "projekte",
    "new",
    "yeni",
    "neu",
    "neues",
  ]);
  const specificQueryTokens = queryTokens.filter((tok) => !GENERIC_PROJECT_WORDS.has(tok));

  if (specificQueryTokens.length > 0) {
    for (let idx = 0; idx < projects.length; idx++) {
      const project: Project = projects[idx];
      const allTitles = [project.title.en, project.title.tr, project.title.de];
      const projectTokens = tokenize(
        `${allTitles.join(" ")} ${project.tags.join(" ")} ${project.description.en} ${project.description.tr} ${project.description.de}`
      ).filter((tok) => !GENERIC_PROJECT_WORDS.has(tok));
      const specificPhrases = allTitles.filter((title) => {
        const toks = tokenize(title).filter((tok) => !GENERIC_PROJECT_WORDS.has(tok));
        return toks.length > 0;
      });
      const score = scoreKeywords(queryNorm, specificQueryTokens, specificPhrases, projectTokens);

      if (score >= 7) {
        candidates.push({
          score,
          action: {
            id: `project-${project.id || idx}`,
            kind: "project",
            title: pickLocalized(project.title, locale),
            description: pickLocalized(project.description, locale),
            href: project.id ? `/projects#${project.id}` : "/projects",
            badge: m.badgeProject,
          },
        });
      }
    }
  }

  // 7. Dynamic scoring across social/contact links from content.json
  for (let idx = 0; idx < links.length; idx++) {
    const link = links[idx];
    const safeHref = getSafeLinkHref(link);
    if (!safeHref) continue;

    const linkPhrases = [link.label, link.handle, link.icon];
    const linkKeywords = [link.label, link.icon];
    if (link.icon === "instagram") linkKeywords.push("insta", "ig");
    if (link.icon === "github") linkKeywords.push("git", "kod", "repo", "kaynak");
    if (link.icon === "linkedin") linkKeywords.push("cv", "kariyer", "is");
    if (link.icon === "email") linkKeywords.push("mail", "eposta", "iletisim", "contact", "kontakt");

    const score = scoreKeywords(queryNorm, queryTokens, linkPhrases, linkKeywords);
    if (score >= 7) {
      candidates.push({
        score,
        action: {
          id: `link-${idx}-${link.icon}`,
          kind: "link",
          title: `${link.label} (${link.handle})`,
          description: safeHref.replace(/^https?:\/\//, ""),
          href: safeHref,
          external: !safeHref.startsWith("mailto:"),
          badge: m.badgeLink,
        },
      });
    }
  }

  // 8. Section-level intents (All Tools, All Projects, Links/Contact, Home)
  const wantToolsPage = scoreKeywords(
    queryNorm,
    queryTokens,
    ["tum araclar", "araclar", "all tools", "tools", "alle werkzeuge", "werkzeuge"],
    ["arac", "tool", "werkzeug", "uygulama", "app"]
  );
  const wantProjectsPage = scoreKeywords(
    queryNorm,
    queryTokens,
    ["projeler", "projelerin", "projects", "projekte", "portfolyo", "portfolio"],
    ["proje", "project", "projekt", "calisma"]
  );
  const wantLinksPage = scoreKeywords(
    queryNorm,
    queryTokens,
    [
      "iletisim",
      "baglantilar",
      "linkler",
      "sosyal medya",
      "ulas",
      "contact",
      "links",
      "social media",
      "reach",
      "kontakt",
      "kimsin",
      "hakkimda",
      "about",
    ],
    ["iletisim", "baglanti", "link", "linkler", "sosyal", "contact", "kontakt", "social", "email", "mail"]
  );
  const wantHomePage = scoreKeywords(
    queryNorm,
    queryTokens,
    ["ana sayfa", "anasayfa", "home", "startseite", "basa don"],
    ["home", "startseite"]
  );

  // Combined "Projects & Links" query (e.g. quick prompt chip)
  if (wantProjectsPage >= 7 && wantLinksPage >= 7 && candidates.length === 0) {
    return {
      text: m.foundMultiple,
      actions: [
        {
          id: "page-projects",
          kind: "page",
          title: m.allProjectsTitle,
          description: m.allProjectsDesc,
          href: "/projects",
          badge: m.badgePage,
        },
        {
          id: "page-links",
          kind: "page",
          title: m.allLinksTitle,
          description: m.allLinksDesc,
          href: "/links",
          badge: m.badgePage,
        },
      ],
    };
  }

  // If we have strong specific candidates, rank and return them
  if (candidates.length > 0) {
    candidates.sort((a, b) => b.score - a.score);
    const top = candidates[0];
    const second = candidates[1];
    const topActions = candidates.slice(0, 3).map((c) => c.action);

    // Determine whether to offer auto-navigation:
    // High confidence single internal tool/page match that clearly outranks #2
    const isClearWinner =
      top.score >= 9 && (!second || top.score >= second.score + 3 || top.action.toolSlug === second.action.toolSlug);

    if (isClearWinner && top.action.href && !top.action.external) {
      const targetPath = top.action.href.split("?")[0].split("#")[0];
      const alreadyOnSamePageWithoutTab =
        targetPath === currentPathname && !top.action.toolTab;

      if (alreadyOnSamePageWithoutTab) {
        return {
          text: m.alreadyThere(top.action.title),
          actions: [top.action],
        };
      }

      return {
        text: m.foundSingle(top.action.title),
        actions: topActions.slice(0, 2),
        autoAction: top.action,
      };
    }

    return {
      text: topActions.length === 1 ? m.foundSingle(topActions[0].title) : m.foundMultiple,
      actions: topActions,
    };
  }

  // Section fallbacks when no specific item matched
  if (wantToolsPage >= 7) {
    const toolActions: AssistantAction[] = tools
      .filter((t) => !t.hidden)
      .slice(0, 4)
      .map((t) => {
        const { href, external } = getToolHref(t);
        return {
          id: `list-tool-${t.slug}`,
          kind: "tool",
          title: pickLocalized(t.title, locale),
          description: pickLocalized(t.description, locale),
          href,
          external,
          badge: m.badgeTool,
          toolSlug: external ? undefined : t.slug,
        };
      });
    return { text: m.foundTools, actions: toolActions };
  }

  if (wantProjectsPage >= 7) {
    const projectActions: AssistantAction[] = projects.slice(0, 3).map((p, idx) => ({
      id: `list-project-${p.id || idx}`,
      kind: "project",
      title: pickLocalized(p.title, locale),
      description: pickLocalized(p.description, locale),
      href: p.id ? `/projects#${p.id}` : "/projects",
      badge: m.badgeProject,
    }));
    if (projectActions.length === 0) {
      projectActions.push({
        id: "page-projects",
        kind: "page",
        title: m.allProjectsTitle,
        description: m.allProjectsDesc,
        href: "/projects",
        badge: m.badgePage,
      });
    }
    return { text: m.foundProjects, actions: projectActions };
  }

  if (wantLinksPage >= 7) {
    const linkActions: AssistantAction[] = links
      .map((l, idx) => {
        const safeHref = getSafeLinkHref(l);
        if (!safeHref) return null;
        return {
          id: `list-link-${idx}`,
          kind: "link" as const,
          title: `${l.label} (${l.handle})`,
          description: safeHref.replace(/^https?:\/\//, ""),
          href: safeHref,
          external: !safeHref.startsWith("mailto:"),
          badge: m.badgeLink,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .slice(0, 4);

    if (linkActions.length === 0) {
      linkActions.push({
        id: "page-links",
        kind: "page",
        title: m.allLinksTitle,
        description: m.allLinksDesc,
        href: "/links",
        badge: m.badgePage,
      });
    }
    return {
      text: `${pickLocalized(site.intro, locale)} ${m.foundLinks}`,
      actions: linkActions,
    };
  }

  if (wantHomePage >= 7) {
    const homeAction: AssistantAction = {
      id: "page-home",
      kind: "page",
      title: m.homeTitle,
      description: m.homeDesc,
      href: "/",
      badge: m.badgePage,
    };
    return {
      text: m.foundSingle(homeAction.title),
      actions: [homeAction],
      autoAction: currentPathname !== "/" ? homeAction : undefined,
    };
  }

  // Graceful fallback with main shortcuts
  return {
    text: m.fallback,
    actions: buildDefaultQuickActions(locale),
  };
}

export function buildDefaultQuickActions(locale: Locale): AssistantAction[] {
  const m = MESSAGES[locale];
  const visibleTools = tools.filter((t) => !t.hidden).slice(0, 3);
  const actions: AssistantAction[] = visibleTools.map((tool) => {
    const { href, external } = getToolHref(tool);
    return {
      id: `quick-${tool.slug}`,
      kind: "tool",
      title: pickLocalized(tool.title, locale),
      description: pickLocalized(tool.description, locale),
      href,
      external,
      badge: m.badgeTool,
      toolSlug: external ? undefined : tool.slug,
    };
  });

  actions.push({
    id: "quick-projects",
    kind: "page",
    title: m.allProjectsTitle,
    description: m.allProjectsDesc,
    href: "/projects",
    badge: m.badgePage,
  });

  return actions;
}
