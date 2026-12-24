import { PantryItem, ShoppingItem, ConsumptionLog, StorageLocation, ExpiryUrgency, ActiveTab } from '../types';

const PANTRY_STORAGE_KEY = 'taze_tazye_pantry_items_v1';
const SHOPPING_STORAGE_KEY = 'taze_tazye_shopping_items_v1';
const LOGS_STORAGE_KEY = 'taze_tazye_consumption_logs_v1';
const PREFERENCES_STORAGE_KEY = 'taze_tazye_preferences_v1';

export type SortOption = 'expiry-asc' | 'expiry-desc' | 'name-asc' | 'name-desc' | 'created-desc';

export interface UserPreferences {
  activeTab?: ActiveTab;
  sortBy?: SortOption;
  selectedUrgency?: ExpiryUrgency | 'all';
  selectedCategory?: string | 'all';
  selectedLocation?: StorageLocation | 'all';
  viewMode?: 'grid' | 'table';
}

export function loadUserPreferences(): UserPreferences {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading preferences:', e);
    return {};
  }
}

export function saveUserPreferences(prefs: Partial<UserPreferences>): void {
  if (typeof window === 'undefined') return;
  try {
    const current = loadUserPreferences();
    const merged = { ...current, ...prefs };
    localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(merged));
  } catch (e) {
    console.error('Error saving preferences:', e);
  }
}

export const INITIAL_PANTRY_ITEMS: PantryItem[] = [];

export const INITIAL_SHOPPING_ITEMS: ShoppingItem[] = [];

export const INITIAL_LOGS: ConsumptionLog[] = [];

const BANNED_CATEGORIES = new Set(['saasd', 'zaa', 'asdasd', 'test', 'deneme']);

function sanitizeImageUrl(url?: string): string | undefined {
  if (typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (/^data:image\/(png|jpe?g|webp|gif|avif);base64,/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
  } catch {
    // Reject malformed or unsupported schemes (e.g. javascript:, data:text/html)
  }
  return undefined;
}

export function loadPantryItems(): PantryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    // Clear old demo legacy keys if present
    localStorage.removeItem('tazelik_pantry_items_v1');
    
    const raw = localStorage.getItem(PANTRY_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PANTRY_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const items: PantryItem[] = JSON.parse(raw);
    let mutated = false;
    const sanitized = items.map(item => {
      let next = item;
      if (item.category && BANNED_CATEGORIES.has(item.category.trim().toLowerCase())) {
        mutated = true;
        next = { ...next, category: 'Diğer' as const };
      }
      if (item.imageUrl !== undefined) {
        const safeImg = sanitizeImageUrl(item.imageUrl);
        if (safeImg !== item.imageUrl) {
          mutated = true;
          next = { ...next, imageUrl: safeImg };
        }
      }
      return next;
    });
    if (mutated) {
      savePantryItems(sanitized);
    }
    return sanitized;
  } catch (e) {
    console.error('Error loading pantry items:', e);
    return [];
  }
}

export function savePantryItems(items: PantryItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PANTRY_STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.error('Error saving pantry items:', e);
  }
}

export function loadShoppingItems(): ShoppingItem[] {
  if (typeof window === 'undefined') return [];
  try {
    localStorage.removeItem('tazelik_shopping_items_v1');
    const raw = localStorage.getItem(SHOPPING_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const items: ShoppingItem[] = JSON.parse(raw);
    let mutated = false;
    const sanitized = items.map(item => {
      if (item.category && BANNED_CATEGORIES.has(item.category.trim().toLowerCase())) {
        mutated = true;
        return { ...item, category: 'Diğer' as const };
      }
      return item;
    });
    if (mutated) {
      saveShoppingItems(sanitized);
    }
    return sanitized;
  } catch (e) {
    console.error('Error loading shopping items:', e);
    return [];
  }
}

export function saveShoppingItems(items: ShoppingItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.error('Error saving shopping items:', e);
  }
}

export function loadConsumptionLogs(): ConsumptionLog[] {
  if (typeof window === 'undefined') return [];
  try {
    localStorage.removeItem('tazelik_consumption_logs_v1');
    const raw = localStorage.getItem(LOGS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Error loading logs:', e);
    return [];
  }
}

export function saveConsumptionLogs(logs: ConsumptionLog[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
  } catch (e) {
    console.error('Error saving logs:', e);
  }
}

export function exportBackupJson(): string {
  const data = {
    version: '1.0',
    exportDate: new Date().toISOString(),
    pantryItems: loadPantryItems(),
    shoppingItems: loadShoppingItems(),
    logs: loadConsumptionLogs(),
  };
  return JSON.stringify(data, null, 2);
}

export function importBackupJson(jsonString: string): boolean {
  try {
    const parsed = JSON.parse(jsonString);
    if (Array.isArray(parsed.pantryItems)) {
      const sanitizedPantry = parsed.pantryItems.map((item: PantryItem) => ({
        ...item,
        status: item?.status || 'active',
        imageUrl: sanitizeImageUrl(item?.imageUrl),
      }));
      savePantryItems(sanitizedPantry);
    }
    if (Array.isArray(parsed.shoppingItems)) {
      saveShoppingItems(parsed.shoppingItems);
    }
    if (Array.isArray(parsed.logs)) {
      saveConsumptionLogs(parsed.logs);
    }
    return true;
  } catch (e) {
    console.error('Import error:', e);
    return false;
  }
}
