import { HistoryItem, HistoryCategory } from '../types';

const DB_NAME = 'LocalPDFToolsHistoryDB';
const DB_VERSION = 1;
const STORE_NAME = 'history_items';

/**
 * Open or upgrade IndexedDB
 */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('Tarayıcınız IndexedDB desteklemiyor.'));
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
      reject(request.error || new Error('IndexedDB açılamadı.'));
    };
  });
}

/**
 * Save a new item to History
 */
export async function addHistoryItem(
  item: Omit<HistoryItem, 'id' | 'createdAt'> & { id?: string; createdAt?: number }
): Promise<HistoryItem> {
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
        resolve(fullItem);
      };

      request.onerror = () => {
        reject(request.error || new Error('Geçmiş kaydı eklenemedi.'));
      };

      transaction.onerror = () => {
        reject(transaction.error || new Error('Geçmiş kaydı eklenemedi.'));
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
        reject(request.error || new Error('Geçmiş kayıtları getirilemedi.'));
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
        reject(request.error || new Error('Geçmiş kaydı silinemedi.'));
      };

      transaction.onerror = () => {
        reject(transaction.error || new Error('Geçmiş kaydı silinemedi.'));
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
        reject(transaction.error || new Error('Kategori geçmişi silinemedi.'));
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
        reject(request.error || new Error('Tüm geçmiş silinemedi.'));
      };

      transaction.onerror = () => {
        reject(transaction.error || new Error('Tüm geçmiş silinemedi.'));
      };
    } catch (err) {
      reject(err);
    }
  });
}
