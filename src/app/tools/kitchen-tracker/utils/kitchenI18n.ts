import type { Locale } from "@/lib/i18n";
import type { StorageLocation } from "../types";

export function getKitchenLocale(): Locale {
  if (typeof document !== "undefined") {
    const lang = document.documentElement.lang;
    if (lang === "en" || lang === "tr" || lang === "de") return lang;
  }
  return "en";
}

export function getDateLocaleTag(locale: Locale): string {
  if (locale === "tr") return "tr-TR";
  if (locale === "de") return "de-DE";
  return "en-US";
}

const CATEGORY_LABELS: Record<string, Record<Locale, string>> = {
  "Süt & Kahvaltılık": {
    en: "Dairy & Breakfast",
    tr: "Süt & Kahvaltılık",
    de: "Milch & Frühstück",
  },
  "Et & Tavuk & Balık": {
    en: "Meat, Poultry & Fish",
    tr: "Et & Tavuk & Balık",
    de: "Fleisch, Geflügel & Fisch",
  },
  "Meyve & Sebze": {
    en: "Fruits & Vegetables",
    tr: "Meyve & Sebze",
    de: "Obst & Gemüse",
  },
  "Fırın & Unlu Mamul": {
    en: "Bakery & Bread",
    tr: "Fırın & Unlu Mamul",
    de: "Backwaren & Brot",
  },
  "Bakliyat & Temel Gıda": {
    en: "Grains & Pantry Staples",
    tr: "Bakliyat & Temel Gıda",
    de: "Grundnahrungsmittel",
  },
  "Konserve & Sos": {
    en: "Canned & Sauces",
    tr: "Konserve & Sos",
    de: "Konserven & Soßen",
  },
  "İçecek": {
    en: "Beverages",
    tr: "İçecek",
    de: "Getränke",
  },
  "Donuk Gıda": {
    en: "Frozen Foods",
    tr: "Donuk Gıda",
    de: "Tiefkühlkost",
  },
  "Atıştırmalık": {
    en: "Snacks & Sweets",
    tr: "Atıştırmalık",
    de: "Snacks & Süßes",
  },
  "Kişisel Bakım & Temizlik": {
    en: "Personal Care & Cleaning",
    tr: "Kişisel Bakım & Temizlik",
    de: "Pflege & Reinigung",
  },
  "Diğer": {
    en: "Other",
    tr: "Diğer",
    de: "Sonstiges",
  },
};

export function getCategoryLabel(categoryName: string, locale: Locale): string {
  return CATEGORY_LABELS[categoryName]?.[locale] ?? categoryName;
}

const LOCATION_LABELS: Record<StorageLocation, Record<Locale, { label: string; description: string }>> = {
  fridge: {
    en: { label: "Fridge", description: "+4°C Chilled Compartment" },
    tr: { label: "Buzdolabı", description: "+4°C Soğutucu Bölme" },
    de: { label: "Kühlschrank", description: "+4°C Kühlbereich" },
  },
  freezer: {
    en: { label: "Freezer", description: "-18°C Deep Freeze" },
    tr: { label: "Dondurucu", description: "-18°C Derin Dondurucu" },
    de: { label: "Gefrierschrank", description: "-18°C Tiefkühlfach" },
  },
  pantry: {
    en: { label: "Pantry & Cupboard", description: "Room Temp / Dry Storage" },
    tr: { label: "Kiler & Dolap", description: "Oda Sıcaklığı / Kuru Alan" },
    de: { label: "Vorrat & Schrank", description: "Raumtemperatur / Trocken" },
  },
  other: {
    en: { label: "Other", description: "Counter, Bathroom or Custom Area" },
    tr: { label: "Diğer", description: "Tezgah, Banyo veya Özel Alan" },
    de: { label: "Sonstiges", description: "Arbeitsplatte, Bad oder eigener Bereich" },
  },
};

export function getLocationLabel(loc: StorageLocation, locale: Locale): string {
  return LOCATION_LABELS[loc]?.[locale]?.label ?? loc;
}

export function getLocationDescription(loc: StorageLocation, locale: Locale): string {
  return LOCATION_LABELS[loc]?.[locale]?.description ?? "";
}

const UNIT_LABELS: Record<string, Record<Locale, string>> = {
  adet: { en: "pcs", tr: "adet", de: "Stk." },
  kg: { en: "kg", tr: "kg", de: "kg" },
  g: { en: "g", tr: "g", de: "g" },
  lt: { en: "L", tr: "lt", de: "L" },
  ml: { en: "ml", tr: "ml", de: "ml" },
  paket: { en: "pack", tr: "paket", de: "Packung" },
  kutu: { en: "box", tr: "kutu", de: "Box" },
  demet: { en: "bunch", tr: "demet", de: "Bund" },
  "şişe": { en: "bottle", tr: "şişe", de: "Flasche" },
  koli: { en: "tray", tr: "koli", de: "Karton" },
  dilim: { en: "slice", tr: "dilim", de: "Scheibe" },
};

export function getUnitLabel(unit: string, locale: Locale): string {
  return UNIT_LABELS[unit]?.[locale] ?? unit;
}

const PRESET_NAME_TRANSLATIONS: Record<string, { en: string; de: string }> = {
  "Tam Yağlı Süt (1 L)": { en: "Whole Milk (1 L)", de: "Vollmilch (1 L)" },
  "Yumurta (10'lu)": { en: "Eggs (10-pack)", de: "Eier (10er-Pack)" },
  "Tam Yağlı Beyaz Peynir": { en: "Feta / White Cheese", de: "Hirtenkäse / Feta" },
  "Taze Kaşar Peyniri": { en: "Mild Yellow Cheese", de: "Junger Schnittkäse" },
  "Doğal Yoğurt (1 kg)": { en: "Natural Yogurt (1 kg)", de: "Naturjoghurt (1 kg)" },
  "Tereyağı (250 g)": { en: "Butter (250 g)", de: "Butter (250 g)" },
  "Somun Ekmek": { en: "Loaf Bread", de: "Brotlaib" },
  "Tost Ekmeği": { en: "Toast Bread", de: "Toastbrot" },
  "Tavuk Göğsü (Fileto)": { en: "Chicken Breast Fillet", de: "Hähnchenbrustfilet" },
  "Dana Kıyma (Az Yağlı)": { en: "Lean Ground Beef", de: "Rinderhackfleisch (mager)" },
  "Dana Kıyma": { en: "Ground Beef", de: "Rinderhackfleisch" },
  "Domates Salçası (830 g)": { en: "Tomato Paste (830 g)", de: "Tomatenmark (830 g)" },
  "Dondurulmuş Bezelye": { en: "Frozen Peas", de: "Tiefkühl-Erbsen" },
  "Elma (Amasya)": { en: "Apples", de: "Äpfel" },
  "Kırmızı Mercimek (1 kg)": { en: "Red Lentils (1 kg)", de: "Rote Linsen (1 kg)" },
  "Kuru Soğan": { en: "Yellow Onions", de: "Speisezwiebeln" },
  "Muz (Yerli)": { en: "Bananas", de: "Bananen" },
  "Osmancık Pirinç (1 kg)": { en: "White Rice (1 kg)", de: "Reis (1 kg)" },
  "Siyah Çay (1 kg)": { en: "Black Tea (1 kg)", de: "Schwarzer Tee (1 kg)" },
  "Sızma Zeytinyağı (1 L)": { en: "Extra Virgin Olive Oil (1 L)", de: "Natives Olivenöl extra (1 L)" },
  "Spagetti Makarna": { en: "Spaghetti Pasta", de: "Spaghetti" },
  "Süt": { en: "Milk", de: "Milch" },
  "Yumurta": { en: "Eggs", de: "Eier" },
  "Yoğurt": { en: "Yogurt", de: "Joghurt" },
  "Beyaz Peynir": { en: "White Cheese", de: "Weißkäse" },
  "Kaşar Peyniri": { en: "Cheddar / Kashar Cheese", de: "Schnittkäse" },
  "Tereyağı": { en: "Butter", de: "Butter" },
  "Labne": { en: "Cream Cheese", de: "Frischkäse" },
  "Krema": { en: "Heavy Cream", de: "Sahne" },
  "Ayran": { en: "Ayran Yogurt Drink", de: "Ayran" },
  "Ekmek": { en: "Bread", de: "Brot" },
  "Tavuk Göğsü": { en: "Chicken Breast", de: "Hähnchenbrust" },
  "Kıyma": { en: "Ground Meat", de: "Hackfleisch" },
  "Somon": { en: "Salmon", de: "Lachs" },
  "Sucuk": { en: "Spiced Beef Sausage", de: "Knoblauchwurst (Sucuk)" },
  "Domates": { en: "Tomatoes", de: "Tomaten" },
  "Salatalık": { en: "Cucumbers", de: "Gurken" },
  "Patates": { en: "Potatoes", de: "Kartoffeln" },
  "Soğan": { en: "Onions", de: "Zwiebeln" },
  "Sarımsak": { en: "Garlic", de: "Knoblauch" },
  "Biber": { en: "Peppers", de: "Paprika" },
  "Elma": { en: "Apples", de: "Äpfel" },
  "Muz": { en: "Bananas", de: "Bananen" },
  "Limon": { en: "Lemons", de: "Zitronen" },
  "Marul": { en: "Lettuce", de: "Salat" },
  "Maydanoz": { en: "Parsley", de: "Petersilie" },
  "Havuç": { en: "Carrots", de: "Karotten" },
  "Makarna": { en: "Pasta", de: "Nudeln" },
  "Pirinç": { en: "Rice", de: "Reis" },
  "Mercimek": { en: "Lentils", de: "Linsen" },
  "Zeytinyağı": { en: "Olive Oil", de: "Olivenöl" },
  "Ayçiçek Yağı": { en: "Sunflower Oil", de: "Sonnenblumenöl" },
  "Salça": { en: "Tomato Paste", de: "Tomatenmark" },
  "Zeytin": { en: "Olives", de: "Oliven" },
  "Bal": { en: "Honey", de: "Honig" },
  "Reçel": { en: "Jam", de: "Marmelade" },
  "Çay": { en: "Tea", de: "Tee" },
  "Kahve": { en: "Coffee", de: "Kaffee" },
  "Su": { en: "Water", de: "Wasser" },
  "Maden Suyu": { en: "Sparkling Water", de: "Mineralwasser" },
  "Donuk Pizza": { en: "Frozen Pizza", de: "Tiefkühlpizza" },
  "Dondurma": { en: "Ice Cream", de: "Eiscreme" },
  "Çikolata": { en: "Chocolate", de: "Schokolade" },
  "Un": { en: "Flour", de: "Mehl" },
  "Şeker": { en: "Sugar", de: "Zucker" },
  "Tuz": { en: "Salt", de: "Salz" },
};

export function getPresetName(name: string, locale: Locale): string {
  if (locale === "tr") return name;
  return PRESET_NAME_TRANSLATIONS[name]?.[locale] ?? name;
}
