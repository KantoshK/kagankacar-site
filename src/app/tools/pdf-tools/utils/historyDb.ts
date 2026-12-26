import type { Locale } from '@/lib/i18n';
import { HistoryItem, HistoryCategory } from '../types';

const DB_NAME = 'LocalPDFToolsHistoryDB';
const DB_VERSION = 1;
const STORE_NAME = 'history_items';

function getActiveLocale(): Locale {
  if (typeof document !== 'undefined') {
    const lang = document.documentElement.lang;
    if (lang === 'en' || lang === 'tr' || lang === 'de') {
      return lang;
    }
  }
  return 'en';
}

const DB_ERRORS: Record<
  Locale,
  {
    unsupported: string;
    openFailed: string;
    addFailed: string;
    fetchFailed: string;
    deleteFailed: string;
    clearCategoryFailed: string;
    clearAllFailed: string;
  }
> = {
  en: {
    unsupported: 'Your browser does not support IndexedDB.',
    openFailed: 'Failed to open IndexedDB.',
    addFailed: 'Failed to add history entry.',
    fetchFailed: 'Failed to fetch history entries.',
    deleteFailed: 'Failed to delete history entry.',
    clearCategoryFailed: 'Failed to clear category history.',
    clearAllFailed: 'Failed to clear all history.',
  },
  tr: {
    unsupported: 'Tarayıcınız IndexedDB desteklemiyor.',
    openFailed: 'IndexedDB açılamadı.',
    addFailed: 'Geçmiş kaydı eklenemedi.',
    fetchFailed: 'Geçmiş kayıtları getirilemedi.',
    deleteFailed: 'Geçmiş kaydı silinemedi.',
    clearCategoryFailed: 'Kategori geçmişi silinemedi.',
    clearAllFailed: 'Tüm geçmiş silinemedi.',
  },
  de: {
    unsupported: 'Ihr Browser unterstützt kein IndexedDB.',
    openFailed: 'IndexedDB konnte nicht geöffnet werden.',
    addFailed: 'Verlaufseintrag konnte nicht hinzugefügt werden.',
    fetchFailed: 'Verlaufseinträge konnten nicht abgerufen werden.',
    deleteFailed: 'Verlaufseintrag konnte nicht gelöscht werden.',
    clearCategoryFailed: 'Kategorieverlauf konnte nicht gelöscht werden.',
    clearAllFailed: 'Gesamter Verlauf konnte nicht gelöscht werden.',
  },
};

/**
 * Open or upgrade IndexedDB
 */
function openDB(): Promise<IDBDatabase> {
  const errText = DB_ERRORS[getActiveLocale()];
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error(errText.unsupported));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('category', 'category', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error || new Error(errText.openFailed));
    };
  });
}

/**
 * Save a new item to History
 */
export async function addHistoryItem(
  item: Omit<HistoryItem, 'id' | 'createdAt'> & { id?: string; createdAt?: number }
): Promise<HistoryItem> {
  const errText = DB_ERRORS[getActiveLocale()];
  const db = await openDB();
  const fullItem: HistoryItem = {
    ...item,
    id: item.id || `hist_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    createdAt: item.createdAt || Date.now(),
  };

  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(fullItem);

      request.onsuccess = () => {
        // Keep history bounded to 50 newest entries
        const allReq = store.getAll();
        allReq.onsuccess = () => {
          const all = (allReq.result as HistoryItem[]) || [];
          if (all.length > 50) {
            all
              .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
              .slice(50)
              .forEach((old) => store.delete(old.id));
          }
          resolve(fullItem);
        };
        allReq.onerror = () => resolve(fullItem);
      };

      request.onerror = () => {
        reject(request.error || new Error(errText.addFailed));
      };

      transaction.onerror = () => {
        reject(transaction.error || new Error(errText.addFailed));
      };
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Get all history items, sorted by createdAt descending
 */
export async function getAllHistoryItems(): Promise<HistoryItem[]> {
  const errText = DB_ERRORS[getActiveLocale()];
  const db = await openDB();

  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        const items: HistoryItem[] = request.result || [];
        items.sort((a, b) => b.createdAt - a.createdAt);
        resolve(items);
      };

      request.onerror = () => {
        reject(request.error || new Error(errText.fetchFailed));
      };
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Delete a single history item by ID
 */
export async function deleteHistoryItem(id: string): Promise<void> {
  const errText = DB_ERRORS[getActiveLocale()];
  const db = await openDB();

  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = () => {
        resolve();
      };

      transaction.oncomplete = () => {
        resolve();
      };

      request.onerror = () => {
        reject(request.error || new Error(errText.deleteFailed));
      };

      transaction.onerror = () => {
        reject(transaction.error || new Error(errText.deleteFailed));
      };
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Clear all history items in a specific category
 */
export async function clearCategoryHistory(category: HistoryCategory): Promise<void> {
  const errText = DB_ERRORS[getActiveLocale()];
  const db = await openDB();
  const items = await getAllHistoryItems();
  const targetIds = items.filter((i) => i.category === category).map((i) => i.id);

  if (targetIds.length === 0) {
    return;
  }

  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);

      targetIds.forEach((id) => {
        store.delete(id);
      });

      transaction.oncomplete = () => {
        resolve();
      };

      transaction.onerror = () => {
        reject(transaction.error || new Error(errText.clearCategoryFailed));
      };
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Clear all history entries entirely
 */
export async function clearAllHistory(): Promise<void> {
  const errText = DB_ERRORS[getActiveLocale()];
  const db = await openDB();

  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.clear();

      request.onsuccess = () => {
        resolve();
      };

      transaction.oncomplete = () => {
        resolve();
      };

      request.onerror = () => {
        reject(request.error || new Error(errText.clearAllFailed));
      };

      transaction.onerror = () => {
        reject(transaction.error || new Error(errText.clearAllFailed));
      };
    } catch (err) {
      reject(err);
    }
  });
}
