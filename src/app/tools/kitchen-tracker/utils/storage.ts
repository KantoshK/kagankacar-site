import { PantryItem, ShoppingItem, ConsumptionLog, StorageLocation, ExpiryUrgency, ActiveTab } from '../types';

const PANTRY_STORAGE_KEY = 'taze_tazye_pantry_items_v1';
const SHOPPING_STORAGE_KEY = 'taze_tazye_shopping_items_v1';
const LOGS_STORAGE_KEY = 'taze_tazye_consumption_logs_v1';
const PREFERENCES_STORAGE_KEY = 'taze_tazye_preferences_v1';

const MAX_IMPORT_ITEMS = 2000;
const MAX_IMAGE_DATA_URL_LEN = 350 * 1024;
const ALLOWED_LOCATIONS = new Set<StorageLocation>(['fridge', 'freezer', 'pantry', 'other']);

export type SortOption = 'expiry-asc' | 'expiry-desc' | 'name-asc' | 'name-desc' | 'created-desc';

export interface UserPreferences {
  activeTab?: ActiveTab;
  sortBy?: SortOption;
  selectedUrgency?: ExpiryUrgency | 'all';
  selectedCategory?: string | 'all';
  selectedLocation?: StorageLocation | 'all';
  viewMode?: 'grid' | 'table';
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val && typeof val === 'object' && !Array.isArray(val));
}

export function loadUserPreferences(): UserPreferences {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return isPlainObject(parsed) ? (parsed as UserPreferences) : {};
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

/**
 * Only allow locally compressed raster data:image/* URLs within a strict size cap.
 * Blocks javascript:, data:image/svg+xml, and external http(s) URLs that could track IPs or probe LAN.
 */
function sanitizeImageUrl(url?: unknown): string | undefined {
  if (typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > MAX_IMAGE_DATA_URL_LEN) return undefined;
  if (/^data:image\/(png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

function sanitizePantryItem(raw: unknown): PantryItem | null {
  if (!isPlainObject(raw)) return null;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 120) : '';
  const expiryDate = typeof raw.expiryDate === 'string' ? raw.expiryDate.trim().slice(0, 20) : '';
  if (!name || !expiryDate) return null;

  const rawCat = typeof raw.category === 'string' ? raw.category.trim().slice(0, 60) : 'Diğer';
  const category =
    !rawCat || BANNED_CATEGORIES.has(rawCat.toLowerCase()) ? 'Diğer' : rawCat;
  const storageLocation = ALLOWED_LOCATIONS.has(raw.storageLocation as StorageLocation)
    ? (raw.storageLocation as StorageLocation)
    : 'fridge';
  const quantity =
    typeof raw.quantity === 'number' && Number.isFinite(raw.quantity) && raw.quantity >= 0
      ? Math.min(100000, raw.quantity)
      : 1;
  const unit = typeof raw.unit === 'string' && raw.unit.trim() ? raw.unit.trim().slice(0, 24) : 'adet';
  const status =
    raw.status === 'consumed' || raw.status === 'discarded' ? raw.status : 'active';

  const now = Date.now();
  const createdAt =
    typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt) ? raw.createdAt : now;
  const updatedAt =
    typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) ? raw.updatedAt : createdAt;

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim().slice(0, 80)
        : `item_${now}_${Math.random().toString(36).slice(2, 8)}`,
    name,
    brand: typeof raw.brand === 'string' ? raw.brand.trim().slice(0, 80) || undefined : undefined,
    category,
    storageLocation,
    quantity,
    unit,
    purchaseDate:
      typeof raw.purchaseDate === 'string' && raw.purchaseDate.trim()
        ? raw.purchaseDate.trim().slice(0, 20)
        : expiryDate,
    expiryDate,
    openedDate:
      typeof raw.openedDate === 'string' && raw.openedDate.trim()
        ? raw.openedDate.trim().slice(0, 20)
        : undefined,
    openedShelfLifeDays:
      typeof raw.openedShelfLifeDays === 'number' &&
      Number.isFinite(raw.openedShelfLifeDays) &&
      raw.openedShelfLifeDays > 0
        ? Math.min(3650, Math.round(raw.openedShelfLifeDays))
        : undefined,
    barcode:
      typeof raw.barcode === 'string' ? raw.barcode.trim().slice(0, 64) || undefined : undefined,
    imageUrl: sanitizeImageUrl(raw.imageUrl),
    price:
      typeof raw.price === 'number' && Number.isFinite(raw.price) && raw.price >= 0
        ? Math.min(1000000, raw.price)
        : undefined,
    minQuantity:
      typeof raw.minQuantity === 'number' && Number.isFinite(raw.minQuantity) && raw.minQuantity >= 0
        ? Math.min(10000, raw.minQuantity)
        : undefined,
    autoRestock: typeof raw.autoRestock === 'boolean' ? raw.autoRestock : true,
    status,
    notes: typeof raw.notes === 'string' ? raw.notes.trim().slice(0, 400) || undefined : undefined,
    emoji: typeof raw.emoji === 'string' ? raw.emoji.trim().slice(0, 12) || undefined : undefined,
    createdAt,
    updatedAt,
  };
}

function sanitizeShoppingItem(raw: unknown): ShoppingItem | null {
  if (!isPlainObject(raw)) return null;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 120) : '';
  if (!name) return null;

  const rawCat = typeof raw.category === 'string' ? raw.category.trim().slice(0, 60) : 'Diğer';
  const category =
    !rawCat || BANNED_CATEGORIES.has(rawCat.toLowerCase()) ? 'Diğer' : rawCat;
  const quantity =
    typeof raw.quantity === 'number' && Number.isFinite(raw.quantity) && raw.quantity >= 0
      ? Math.min(100000, raw.quantity)
      : 1;
  const unit = typeof raw.unit === 'string' && raw.unit.trim() ? raw.unit.trim().slice(0, 24) : 'adet';

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim().slice(0, 80)
        : `shop_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name,
    category,
    quantity,
    unit,
    isChecked: Boolean(raw.isChecked),
    priority: raw.priority === 'urgent' ? 'urgent' : 'normal',
    estimatedPrice:
      typeof raw.estimatedPrice === 'number' &&
      Number.isFinite(raw.estimatedPrice) &&
      raw.estimatedPrice >= 0
        ? Math.min(1000000, raw.estimatedPrice)
        : undefined,
    sourcePantryItemId:
      typeof raw.sourcePantryItemId === 'string'
        ? raw.sourcePantryItemId.trim().slice(0, 80) || undefined
        : undefined,
    notes: typeof raw.notes === 'string' ? raw.notes.trim().slice(0, 400) || undefined : undefined,
    createdAt:
      typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
        ? raw.createdAt
        : Date.now(),
  };
}

function sanitizeLogItem(raw: unknown): ConsumptionLog | null {
  if (!isPlainObject(raw)) return null;
  const itemName = typeof raw.itemName === 'string' ? raw.itemName.trim().slice(0, 120) : '';
  if (!itemName) return null;

  const action = raw.action === 'discarded' ? 'discarded' : 'consumed';
  const quantity =
    typeof raw.quantity === 'number' && Number.isFinite(raw.quantity) && raw.quantity >= 0
      ? Math.min(100000, raw.quantity)
      : 1;
  const today = new Date().toISOString().slice(0, 10);

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim().slice(0, 80)
        : `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    itemId: typeof raw.itemId === 'string' ? raw.itemId.trim().slice(0, 80) : '',
    itemName,
    category: typeof raw.category === 'string' ? raw.category.trim().slice(0, 60) : 'Diğer',
    action,
    quantity,
    unit: typeof raw.unit === 'string' && raw.unit.trim() ? raw.unit.trim().slice(0, 24) : 'adet',
    date: typeof raw.date === 'string' && raw.date.trim() ? raw.date.trim().slice(0, 20) : today,
    estimatedValue:
      typeof raw.estimatedValue === 'number' &&
      Number.isFinite(raw.estimatedValue) &&
      raw.estimatedValue >= 0
        ? Math.min(1000000, raw.estimatedValue)
        : undefined,
  };
}

export function loadPantryItems(): PantryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    localStorage.removeItem('tazelik_pantry_items_v1');
    const raw = localStorage.getItem(PANTRY_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PANTRY_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const sanitized = parsed
      .slice(0, MAX_IMPORT_ITEMS)
      .map(sanitizePantryItem)
      .filter((item): item is PantryItem => Boolean(item));
    return sanitized;
  } catch (e) {
    console.error('Error loading pantry items:', e);
    return [];
  }
}

export function savePantryItems(items: PantryItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PANTRY_STORAGE_KEY, JSON.stringify(items.slice(0, MAX_IMPORT_ITEMS)));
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
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .slice(0, MAX_IMPORT_ITEMS)
      .map(sanitizeShoppingItem)
      .filter((item): item is ShoppingItem => Boolean(item));
  } catch (e) {
    console.error('Error loading shopping items:', e);
    return [];
  }
}

export function saveShoppingItems(items: ShoppingItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SHOPPING_STORAGE_KEY, JSON.stringify(items.slice(0, MAX_IMPORT_ITEMS)));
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
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .slice(0, MAX_IMPORT_ITEMS)
      .map(sanitizeLogItem)
      .filter((item): item is ConsumptionLog => Boolean(item));
  } catch (e) {
    console.error('Error loading logs:', e);
    return [];
  }
}

export function saveConsumptionLogs(logs: ConsumptionLog[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs.slice(0, MAX_IMPORT_ITEMS)));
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
    if (typeof jsonString !== 'string' || jsonString.length > 5 * 1024 * 1024) {
      return false;
    }
    const parsed = JSON.parse(jsonString);
    if (!isPlainObject(parsed)) return false;

    const hasAnyKey =
      Array.isArray(parsed.pantryItems) ||
      Array.isArray(parsed.shoppingItems) ||
      Array.isArray(parsed.logs);
    if (!hasAnyKey) return false;

    if (Array.isArray(parsed.pantryItems)) {
      const sanitizedPantry = parsed.pantryItems
        .slice(0, MAX_IMPORT_ITEMS)
        .map(sanitizePantryItem)
        .filter((item): item is PantryItem => Boolean(item));
      savePantryItems(sanitizedPantry);
    }
    if (Array.isArray(parsed.shoppingItems)) {
      const sanitizedShopping = parsed.shoppingItems
        .slice(0, MAX_IMPORT_ITEMS)
        .map(sanitizeShoppingItem)
        .filter((item): item is ShoppingItem => Boolean(item));
      saveShoppingItems(sanitizedShopping);
    }
    if (Array.isArray(parsed.logs)) {
      const sanitizedLogs = parsed.logs
        .slice(0, MAX_IMPORT_ITEMS)
        .map(sanitizeLogItem)
        .filter((item): item is ConsumptionLog => Boolean(item));
      saveConsumptionLogs(sanitizedLogs);
    }
    return true;
  } catch (e) {
    console.error('Import error:', e);
    return false;
  }
}
