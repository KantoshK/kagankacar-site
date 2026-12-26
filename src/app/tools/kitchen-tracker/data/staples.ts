import { StaplePreset, ProductCategory, StorageLocation } from '../types';

export const POPULAR_STAPLES: StaplePreset[] = [
  {
    name: 'Tam Yağlı Süt (1 L)',
    category: 'Süt & Kahvaltılık',
    defaultLocation: 'fridge',
    defaultUnit: 'lt',
    defaultShelfLifeDays: 5,
    emoji: '🥛',
    barcode: '8690504000100',
    typicalMinQuantity: 1,
  },
  {
    name: 'Yumurta (10\'lu)',
    category: 'Süt & Kahvaltılık',
    defaultLocation: 'fridge',
    defaultUnit: 'kutu',
    defaultShelfLifeDays: 21,
    emoji: '🥚',
    barcode: '8690000000010',
    typicalMinQuantity: 1,
  },
  {
    name: 'Tam Yağlı Beyaz Peynir',
    category: 'Süt & Kahvaltılık',
    defaultLocation: 'fridge',
    defaultUnit: 'g',
    defaultShelfLifeDays: 14,
    emoji: '🧀',
    barcode: '8690504000200',
    typicalMinQuantity: 250,
  },
  {
    name: 'Taze Kaşar Peyniri',
    category: 'Süt & Kahvaltılık',
    defaultLocation: 'fridge',
    defaultUnit: 'g',
    defaultShelfLifeDays: 20,
    emoji: '🧀',
    barcode: '8690504000250',
    typicalMinQuantity: 300,
  },
  {
    name: 'Doğal Yoğurt (1 kg)',
    category: 'Süt & Kahvaltılık',
    defaultLocation: 'fridge',
    defaultUnit: 'kg',
    defaultShelfLifeDays: 14,
    emoji: '🥣',
    barcode: '8690504000300',
    typicalMinQuantity: 1,
  },
  {
    name: 'Tereyağı (250 g)',
    category: 'Süt & Kahvaltılık',
    defaultLocation: 'fridge',
    defaultUnit: 'paket',
    defaultShelfLifeDays: 30,
    emoji: '🧈',
    barcode: '8690504000400',
    typicalMinQuantity: 1,
  },
  {
    name: 'Somun Ekmek',
    category: 'Fırın & Unlu Mamul',
    defaultLocation: 'pantry',
    defaultUnit: 'adet',
    defaultShelfLifeDays: 3,
    emoji: '🍞',
    typicalMinQuantity: 1,
  },
  {
    name: 'Tost Ekmeği',
    category: 'Fırın & Unlu Mamul',
    defaultLocation: 'pantry',
    defaultUnit: 'paket',
    defaultShelfLifeDays: 7,
    emoji: '🥪',
    barcode: '8690504000500',
    typicalMinQuantity: 1,
  },
  {
    name: 'Tavuk Göğsü (Fileto)',
    category: 'Et & Tavuk & Balık',
    defaultLocation: 'fridge',
    defaultUnit: 'kg',
    defaultShelfLifeDays: 3,
    emoji: '🍗',
    typicalMinQuantity: 1,
  },
  {
    name: 'Dana Kıyma (Az Yağlı)',
    category: 'Et & Tavuk & Balık',
    defaultLocation: 'fridge',
    defaultUnit: 'kg',
    defaultShelfLifeDays: 2,
    emoji: '🥩',
    typicalMinQuantity: 0.5,
  },
  {
    name: 'Domates',
    category: 'Meyve & Sebze',
    defaultLocation: 'fridge',
    defaultUnit: 'kg',
    defaultShelfLifeDays: 7,
    emoji: '🍅',
    typicalMinQuantity: 1,
  },
  {
    name: 'Salatalık',
    category: 'Meyve & Sebze',
    defaultLocation: 'fridge',
    defaultUnit: 'kg',
    defaultShelfLifeDays: 6,
    emoji: '🥒',
    typicalMinQuantity: 1,
  },
  {
    name: 'Kuru Soğan',
    category: 'Meyve & Sebze',
    defaultLocation: 'pantry',
    defaultUnit: 'kg',
    defaultShelfLifeDays: 30,
    emoji: '🧅',
    typicalMinQuantity: 2,
  },
  {
    name: 'Patates',
    category: 'Meyve & Sebze',
    defaultLocation: 'pantry',
    defaultUnit: 'kg',
    defaultShelfLifeDays: 30,
    emoji: '🥔',
    typicalMinQuantity: 2,
  },
  {
    name: 'Limon',
    category: 'Meyve & Sebze',
    defaultLocation: 'fridge',
    defaultUnit: 'adet',
    defaultShelfLifeDays: 14,
    emoji: '🍋',
    typicalMinQuantity: 3,
  },
  {
    name: 'Muz (Yerli)',
    category: 'Meyve & Sebze',
    defaultLocation: 'pantry',
    defaultUnit: 'kg',
    defaultShelfLifeDays: 5,
    emoji: '🍌',
    typicalMinQuantity: 1,
  },
  {
    name: 'Elma (Amasya)',
    category: 'Meyve & Sebze',
    defaultLocation: 'fridge',
    defaultUnit: 'kg',
    defaultShelfLifeDays: 14,
    emoji: '🍎',
    typicalMinQuantity: 1,
  },
  {
    name: 'Spagetti Makarna',
    category: 'Fırın & Unlu Mamul',
    defaultLocation: 'pantry',
    defaultUnit: 'paket',
    defaultShelfLifeDays: 365,
    emoji: '🍝',
    barcode: '8690504000600',
    typicalMinQuantity: 2,
  },
  {
    name: 'Osmancık Pirinç (1 kg)',
    category: 'Bakliyat & Temel Gıda',
    defaultLocation: 'pantry',
    defaultUnit: 'kg',
    defaultShelfLifeDays: 365,
    emoji: '🍚',
    barcode: '8690504000700',
    typicalMinQuantity: 1,
  },
  {
    name: 'Kırmızı Mercimek (1 kg)',
    category: 'Bakliyat & Temel Gıda',
    defaultLocation: 'pantry',
    defaultUnit: 'kg',
    defaultShelfLifeDays: 365,
    emoji: '🥣',
    barcode: '8690504000800',
    typicalMinQuantity: 1,
  },
  {
    name: 'Sızma Zeytinyağı (1 L)',
    category: 'Bakliyat & Temel Gıda',
    defaultLocation: 'pantry',
    defaultUnit: 'lt',
    defaultShelfLifeDays: 365,
    emoji: '🫒',
    barcode: '8690504000900',
    typicalMinQuantity: 1,
  },
  {
    name: 'Domates Salçası (830 g)',
    category: 'Konserve & Sos',
    defaultLocation: 'pantry',
    defaultUnit: 'kutu',
    defaultShelfLifeDays: 365,
    emoji: '🥫',
    barcode: '8690504001000',
    typicalMinQuantity: 1,
  },
  {
    name: 'Siyah Çay (1 kg)',
    category: 'İçecek',
    defaultLocation: 'pantry',
    defaultUnit: 'paket',
    defaultShelfLifeDays: 365,
    emoji: '🫖',
    barcode: '8690504001100',
    typicalMinQuantity: 1,
  },
  {
    name: 'Dondurulmuş Bezelye',
    category: 'Donuk Gıda',
    defaultLocation: 'freezer',
    defaultUnit: 'paket',
    defaultShelfLifeDays: 180,
    emoji: '🧊',
    barcode: '8690504001200',
    typicalMinQuantity: 1,
  },
];

export interface QuickPresetItem {
  name: string;
  fullName: string;
  emoji: string;
  category: ProductCategory;
  location: StorageLocation;
  days: number;
  unit: string;
  isCustom?: boolean;
}

export const DEFAULT_QUICK_SUGGESTIONS: QuickPresetItem[] = [
  { name: 'Süt', fullName: 'Tam Yağlı Süt (1 L)', emoji: '🥛', category: 'Süt & Kahvaltılık', location: 'fridge', days: 5, unit: 'lt' },
  { name: 'Yumurta', fullName: 'Yumurta (10\'lu)', emoji: '🥚', category: 'Süt & Kahvaltılık', location: 'fridge', days: 21, unit: 'kutu' },
  { name: 'Kaşar Peyniri', fullName: 'Taze Kaşar Peyniri', emoji: '🧀', category: 'Süt & Kahvaltılık', location: 'fridge', days: 20, unit: 'g' },
  { name: 'Beyaz Peynir', fullName: 'Tam Yağlı Beyaz Peynir', emoji: '🧀', category: 'Süt & Kahvaltılık', location: 'fridge', days: 14, unit: 'g' },
  { name: 'Yoğurt', fullName: 'Doğal Yoğurt (1 kg)', emoji: '🥣', category: 'Süt & Kahvaltılık', location: 'fridge', days: 14, unit: 'kg' },
  { name: 'Tereyağı', fullName: 'Tereyağı (250 g)', emoji: '🧈', category: 'Süt & Kahvaltılık', location: 'fridge', days: 30, unit: 'paket' },
  { name: 'Ekmek', fullName: 'Somun Ekmek', emoji: '🍞', category: 'Fırın & Unlu Mamul', location: 'pantry', days: 3, unit: 'adet' },
  { name: 'Tavuk Göğsü', fullName: 'Tavuk Göğsü (Fileto)', emoji: '🍗', category: 'Et & Tavuk & Balık', location: 'fridge', days: 3, unit: 'kg' },
  { name: 'Dana Kıyma', fullName: 'Dana Kıyma (Az Yağlı)', emoji: '🥩', category: 'Et & Tavuk & Balık', location: 'fridge', days: 2, unit: 'kg' },
  { name: 'Domates', fullName: 'Domates', emoji: '🍅', category: 'Meyve & Sebze', location: 'fridge', days: 7, unit: 'kg' },
  { name: 'Salatalık', fullName: 'Salatalık', emoji: '🥒', category: 'Meyve & Sebze', location: 'fridge', days: 6, unit: 'kg' },
  { name: 'Muz', fullName: 'Muz (Yerli)', emoji: '🍌', category: 'Meyve & Sebze', location: 'pantry', days: 5, unit: 'kg' },
  { name: 'Elma', fullName: 'Elma (Amasya)', emoji: '🍎', category: 'Meyve & Sebze', location: 'fridge', days: 14, unit: 'kg' },
  { name: 'Makarna', fullName: 'Spagetti Makarna', emoji: '🍝', category: 'Fırın & Unlu Mamul', location: 'pantry', days: 365, unit: 'paket' },
  { name: 'Pirinç', fullName: 'Osmancık Pirinç (1 kg)', emoji: '🍚', category: 'Bakliyat & Temel Gıda', location: 'pantry', days: 365, unit: 'kg' },
  { name: 'Zeytinyağı', fullName: 'Sızma Zeytinyağı (1 L)', emoji: '🫒', category: 'Bakliyat & Temel Gıda', location: 'pantry', days: 365, unit: 'lt' },
  { name: 'Salça', fullName: 'Domates Salçası (830 g)', emoji: '🥫', category: 'Konserve & Sos', location: 'pantry', days: 365, unit: 'kutu' },
  { name: 'Çay', fullName: 'Siyah Çay (1 kg)', emoji: '🫖', category: 'İçecek', location: 'pantry', days: 365, unit: 'paket' },
  { name: 'Patates', fullName: 'Patates', emoji: '🥔', category: 'Meyve & Sebze', location: 'pantry', days: 30, unit: 'kg' },
  { name: 'Soğan', fullName: 'Kuru Soğan', emoji: '🧅', category: 'Meyve & Sebze', location: 'pantry', days: 30, unit: 'kg' },
  { name: 'Limon', fullName: 'Limon', emoji: '🍋', category: 'Meyve & Sebze', location: 'fridge', days: 14, unit: 'adet' },
];

export const QUICK_SUGGESTIONS = DEFAULT_QUICK_SUGGESTIONS;

export const getCustomPresets = (): QuickPresetItem[] => {
  try {
    const saved = localStorage.getItem('taze_tazye_custom_presets_v1');
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

const DELETED_PRESETS_KEY = 'taze_tazye_deleted_presets_v1';
const PRESET_OVERRIDES_KEY = 'taze_tazye_preset_overrides_v1';

export const getDeletedPresetNames = (): string[] => {
  try {
    const saved = localStorage.getItem(DELETED_PRESETS_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

export const getPresetOverrides = (): Record<string, Partial<QuickPresetItem>> => {
  try {
    const saved = localStorage.getItem(PRESET_OVERRIDES_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
};

export const saveCustomPreset = (preset: {
  name: string;
  category?: string;
  days?: number;
  emoji?: string;
  location?: StorageLocation;
  unit?: string;
}): QuickPresetItem => {
  const trimmedName = preset.name.trim();
  const existing = getCustomPresets();
  const filtered = existing.filter(p => p.name.toLowerCase() !== trimmedName.toLowerCase());

  // Also remove from deleted if re-added
  const deleted = getDeletedPresetNames();
  if (deleted.some(d => d.toLowerCase() === trimmedName.toLowerCase())) {
    const updatedDeleted = deleted.filter(d => d.toLowerCase() !== trimmedName.toLowerCase());
    try {
      localStorage.setItem(DELETED_PRESETS_KEY, JSON.stringify(updatedDeleted));
    } catch {}
  }

  const newPreset: QuickPresetItem = {
    name: trimmedName,
    fullName: trimmedName,
    emoji: preset.emoji || '🛍️',
    category: preset.category || 'Diğer',
    location: preset.location || 'fridge',
    days: preset.days || 7,
    unit: preset.unit || 'adet',
    isCustom: true,
  };

  const updated = [newPreset, ...filtered];
  try {
    localStorage.setItem('taze_tazye_custom_presets_v1', JSON.stringify(updated));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('taze_presets_updated'));
    }
  } catch {}
  return newPreset;
};

export const updatePreset = (
  oldName: string,
  updated: Partial<QuickPresetItem>
): QuickPresetItem => {
  const trimmedOld = oldName.trim();
  const newName = updated.name?.trim() || trimmedOld;
  const lowerOld = trimmedOld.toLowerCase();

  const custom = getCustomPresets();
  const isCustom = custom.some(p => p.name.toLowerCase() === lowerOld);

  if (isCustom) {
    const updatedCustom = custom.map(p => {
      if (p.name.toLowerCase() === lowerOld) {
        return {
          ...p,
          ...updated,
          name: newName,
          fullName: updated.fullName || newName,
        };
      }
      return p;
    });
    localStorage.setItem('taze_tazye_custom_presets_v1', JSON.stringify(updatedCustom));
  } else {
    // Override for default preset
    const overrides = getPresetOverrides();
    // Check if there is an existing override key
    let targetKey = lowerOld;
    for (const [key, val] of Object.entries(overrides)) {
      if (key.toLowerCase() === lowerOld || (val.name && val.name.toLowerCase() === lowerOld)) {
        targetKey = key.toLowerCase();
        break;
      }
    }
    const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
    if (!FORBIDDEN_KEYS.has(targetKey)) {
      overrides[targetKey] = {
        ...overrides[targetKey],
        ...updated,
        name: newName,
      };
      localStorage.setItem(PRESET_OVERRIDES_KEY, JSON.stringify(overrides));
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('taze_presets_updated'));
  }

  return {
    name: newName,
    fullName: updated.fullName || newName,
    emoji: updated.emoji || '🛍️',
    category: updated.category || 'Diğer',
    location: updated.location || 'fridge',
    days: updated.days || 7,
    unit: updated.unit || 'adet',
    isCustom,
  };
};

export const deletePreset = (presetName: string): boolean => {
  const trimmed = presetName.trim();
  const lower = trimmed.toLowerCase();

  // 1. Remove from custom presets
  const custom = getCustomPresets();
  const filtered = custom.filter(p => p.name.toLowerCase() !== lower && p.fullName?.toLowerCase() !== lower);
  try {
    localStorage.setItem('taze_tazye_custom_presets_v1', JSON.stringify(filtered));
  } catch {}

  // 2. Clear from overrides and mark in deleted list
  const overrides = getPresetOverrides();
  const deleted = getDeletedPresetNames();
  const deletedSet = new Set(deleted.map(d => d.toLowerCase()));

  deletedSet.add(lower);

  // If this was an override of a default item, find the original default key and mark it deleted
  for (const [origKey, val] of Object.entries(overrides)) {
    if (origKey.toLowerCase() === lower || (val.name && val.name.toLowerCase() === lower)) {
      deletedSet.add(origKey.toLowerCase());
      delete overrides[origKey];
    }
  }
  try {
    localStorage.setItem(PRESET_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {}

  // Also check DEFAULT_QUICK_SUGGESTIONS for any matches
  for (const def of DEFAULT_QUICK_SUGGESTIONS) {
    if (def.name.toLowerCase() === lower || def.fullName?.toLowerCase() === lower) {
      deletedSet.add(def.name.toLowerCase());
    }
  }

  try {
    localStorage.setItem(DELETED_PRESETS_KEY, JSON.stringify(Array.from(deletedSet)));
  } catch {}

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('taze_presets_updated'));
  }
  return true;
};

export const resetPresetsToDefault = () => {
  localStorage.removeItem('taze_tazye_custom_presets_v1');
  localStorage.removeItem(DELETED_PRESETS_KEY);
  localStorage.removeItem(PRESET_OVERRIDES_KEY);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('taze_presets_updated'));
  }
};

export const getAllQuickSuggestions = (): QuickPresetItem[] => {
  const custom = getCustomPresets();
  const deleted = new Set(getDeletedPresetNames().map(d => d.toLowerCase()));
  const overrides = getPresetOverrides();

  // Apply overrides & exclusions to defaults
  const filteredDefaults: QuickPresetItem[] = [];
  for (const def of DEFAULT_QUICK_SUGGESTIONS) {
    const key = def.name.toLowerCase();
    if (deleted.has(key)) continue;

    const override = overrides[key];
    if (override) {
      filteredDefaults.push({
        ...def,
        ...override,
        name: override.name || def.name,
      });
    } else {
      filteredDefaults.push(def);
    }
  }

  const defaultNames = new Set(filteredDefaults.map(p => p.name.toLowerCase()));
  const customFiltered = custom.filter(p => !defaultNames.has(p.name.toLowerCase()) && !deleted.has(p.name.toLowerCase()));

  return [...customFiltered, ...filteredDefaults];
};

export interface CategoryItem {
  name: ProductCategory;
  icon: string;
  defaultColor: string;
  isCustom?: boolean;
}

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { name: 'Süt & Kahvaltılık', icon: '🥛', defaultColor: 'text-sky-600 bg-sky-50 dark:bg-sky-950/40 dark:text-sky-400' },
  { name: 'Et & Tavuk & Balık', icon: '🥩', defaultColor: 'text-rose-600 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-400' },
  { name: 'Meyve & Sebze', icon: '🥗', defaultColor: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400' },
  { name: 'Fırın & Unlu Mamul', icon: '🍞', defaultColor: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400' },
  { name: 'Bakliyat & Temel Gıda', icon: '🍚', defaultColor: 'text-yellow-700 bg-yellow-50 dark:bg-yellow-950/40 dark:text-yellow-400' },
  { name: 'Konserve & Sos', icon: '🥫', defaultColor: 'text-orange-600 bg-orange-50 dark:bg-orange-950/40 dark:text-orange-400' },
  { name: 'İçecek', icon: '🧃', defaultColor: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/40 dark:text-cyan-400' },
  { name: 'Donuk Gıda', icon: '❄️', defaultColor: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-400' },
  { name: 'Atıştırmalık', icon: '🍫', defaultColor: 'text-purple-600 bg-purple-50 dark:bg-purple-950/40 dark:text-purple-400' },
  { name: 'Kişisel Bakım & Temizlik', icon: '🧼', defaultColor: 'text-teal-600 bg-teal-50 dark:bg-teal-950/40 dark:text-teal-400' },
  { name: 'Diğer', icon: '📦', defaultColor: 'text-slate-600 bg-slate-50 dark:bg-slate-800 dark:text-slate-300' },
];

export const CATEGORIES = DEFAULT_CATEGORIES;

const DELETED_CATEGORIES_KEY = 'taze_tazye_deleted_categories_v1';
const CATEGORY_OVERRIDES_KEY = 'taze_tazye_category_overrides_v1';

export const getDeletedCategoryNames = (): string[] => {
  try {
    const saved = localStorage.getItem(DELETED_CATEGORIES_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

export const getCategoryOverrides = (): Record<string, Partial<CategoryItem>> => {
  try {
    const saved = localStorage.getItem(CATEGORY_OVERRIDES_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
};

const BANNED_TEST_CATEGORY_NAMES = new Set(['saasd', 'zaa', 'asdasd', 'test', 'deneme']);

export const getCustomCategories = (): CategoryItem[] => {
  try {
    const saved = localStorage.getItem('taze_tazye_custom_categories_v1');
    if (!saved) return [];
    const parsed: CategoryItem[] = JSON.parse(saved);
    // Filter out test categories like 'saasd', 'zaa'
    const cleaned = parsed.filter(c => !BANNED_TEST_CATEGORY_NAMES.has(c.name.trim().toLowerCase()));
    if (cleaned.length !== parsed.length) {
      localStorage.setItem('taze_tazye_custom_categories_v1', JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
};

export const saveCustomCategory = (name: string, icon = '🏷️'): CategoryItem => {
  const trimmed = name.trim();
  const existing = getCustomCategories();
  const found = existing.find(c => c.name.toLowerCase() === trimmed.toLowerCase());
  if (found) return found;

  // If previously deleted, un-delete it
  const deleted = getDeletedCategoryNames();
  if (deleted.some(d => d.toLowerCase() === trimmed.toLowerCase())) {
    const updatedDeleted = deleted.filter(d => d.toLowerCase() !== trimmed.toLowerCase());
    try {
      localStorage.setItem(DELETED_CATEGORIES_KEY, JSON.stringify(updatedDeleted));
    } catch {}
  }

  const newCat: CategoryItem = {
    name: trimmed,
    icon: icon || '🏷️',
    defaultColor: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-400',
    isCustom: true,
  };
  const updated = [...existing, newCat];
  try {
    localStorage.setItem('taze_tazye_custom_categories_v1', JSON.stringify(updated));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('taze_categories_updated'));
    }
  } catch {}
  return newCat;
};

export const updateCategory = (
  oldName: string,
  updated: { name: string; icon?: string; defaultColor?: string }
): CategoryItem => {
  const trimmedOld = oldName.trim();
  const trimmedNew = updated.name.trim();
  const lowerOld = trimmedOld.toLowerCase();

  const custom = getCustomCategories();
  const isCustom = custom.some(c => c.name.toLowerCase() === lowerOld);

  if (isCustom) {
    const updatedCustom = custom.map(c => {
      if (c.name.toLowerCase() === lowerOld) {
        return {
          ...c,
          name: trimmedNew,
          icon: updated.icon || c.icon,
          defaultColor: updated.defaultColor || c.defaultColor,
        };
      }
      return c;
    });
    localStorage.setItem('taze_tazye_custom_categories_v1', JSON.stringify(updatedCustom));
  } else {
    // Override for default category
    const overrides = getCategoryOverrides();
    let targetKey = lowerOld;
    for (const [key, val] of Object.entries(overrides)) {
      if (key.toLowerCase() === lowerOld || (val.name && val.name.toLowerCase() === lowerOld)) {
        targetKey = key.toLowerCase();
        break;
      }
    }
    overrides[targetKey] = {
      ...overrides[targetKey],
      name: trimmedNew,
      icon: updated.icon,
      defaultColor: updated.defaultColor,
    };
    localStorage.setItem(CATEGORY_OVERRIDES_KEY, JSON.stringify(overrides));
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('taze_categories_updated'));
  }

  return {
    name: trimmedNew,
    icon: updated.icon || '🏷️',
    defaultColor: updated.defaultColor || 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-400',
    isCustom,
  };
};

export const deleteCategory = (categoryName: string): boolean => {
  const trimmed = categoryName.trim();
  const lower = trimmed.toLowerCase();

  // 1. Remove from custom
  const custom = getCustomCategories();
  const filtered = custom.filter(c => c.name.toLowerCase() !== lower);
  try {
    localStorage.setItem('taze_tazye_custom_categories_v1', JSON.stringify(filtered));
  } catch {}

  // 2. Mark as deleted & clean overrides
  const overrides = getCategoryOverrides();
  const deleted = getDeletedCategoryNames();
  const deletedSet = new Set(deleted.map(d => d.toLowerCase()));

  deletedSet.add(lower);

  for (const [origKey, val] of Object.entries(overrides)) {
    if (origKey.toLowerCase() === lower || (val.name && val.name.toLowerCase() === lower)) {
      deletedSet.add(origKey.toLowerCase());
      delete overrides[origKey];
    }
  }
  try {
    localStorage.setItem(CATEGORY_OVERRIDES_KEY, JSON.stringify(overrides));
  } catch {}

  for (const def of DEFAULT_CATEGORIES) {
    if (def.name.toLowerCase() === lower) {
      deletedSet.add(def.name.toLowerCase());
    }
  }

  try {
    localStorage.setItem(DELETED_CATEGORIES_KEY, JSON.stringify(Array.from(deletedSet)));
  } catch {}

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('taze_categories_updated'));
  }
  return true;
};

export const resetCategoriesToDefault = () => {
  localStorage.removeItem('taze_tazye_custom_categories_v1');
  localStorage.removeItem(DELETED_CATEGORIES_KEY);
  localStorage.removeItem(CATEGORY_OVERRIDES_KEY);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('taze_categories_updated'));
  }
};

export const getAllCategories = (extraCategoryNames: string[] = []): CategoryItem[] => {
  const custom = getCustomCategories();
  const deleted = new Set(getDeletedCategoryNames().map(d => d.toLowerCase()));
  const overrides = getCategoryOverrides();

  // Apply overrides & exclusions to default categories
  const filteredDefaults: CategoryItem[] = [];
  for (const def of DEFAULT_CATEGORIES) {
    const key = def.name.toLowerCase();
    if (deleted.has(key)) continue;

    const override = overrides[key];
    if (override) {
      filteredDefaults.push({
        ...def,
        ...override,
        name: override.name || def.name,
        icon: override.icon || def.icon,
      });
    } else {
      filteredDefaults.push(def);
    }
  }

  const defaultNames = new Set(filteredDefaults.map(c => c.name.toLowerCase()));
  const customMap = new Map<string, CategoryItem>();
  
  for (const c of custom) {
    if (!defaultNames.has(c.name.toLowerCase()) && !deleted.has(c.name.toLowerCase())) {
      customMap.set(c.name.toLowerCase(), c);
    }
  }

  for (const name of extraCategoryNames) {
    const trimmed = name?.trim();
    if (trimmed && !BANNED_TEST_CATEGORY_NAMES.has(trimmed.toLowerCase()) && !defaultNames.has(trimmed.toLowerCase()) && !customMap.has(trimmed.toLowerCase()) && !deleted.has(trimmed.toLowerCase())) {
      customMap.set(trimmed.toLowerCase(), {
        name: trimmed,
        icon: '🏷️',
        defaultColor: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-400',
        isCustom: true,
      });
    }
  }

  return [...filteredDefaults, ...Array.from(customMap.values())];
};

export const STORAGE_LOCATIONS: { id: StorageLocation; label: string; icon: string; description: string }[] = [
  { id: 'fridge', label: 'Buzdolabı', icon: 'Refrigerator', description: '+4°C Soğutucu Bölme' },
  { id: 'freezer', label: 'Dondurucu', icon: 'Snowflake', description: '-18°C Derin Dondurucu' },
  { id: 'pantry', label: 'Kiler & Dolap', icon: 'Archive', description: 'Oda Sıcaklığı / Kuru Alan' },
  { id: 'other', label: 'Diğer', icon: 'Box', description: 'Tezgah, Banyo veya Özel Alan' },
];

export const UNITS = [
  'adet',
  'kg',
  'g',
  'lt',
  'ml',
  'paket',
  'kutu',
  'demet',
  'şişe',
  'koli',
  'dilim',
];
