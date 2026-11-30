// IndexedDB Offline Sync Service for DukaanDost AI
const DB_NAME = 'dukaandost_offline_db';
const DB_VERSION = 1;

export interface OfflineMutation {
  id: string;
  type: 'sale' | 'purchase' | 'product' | 'udhaar' | 'action';
  actionName: string;
  payload: unknown;
  timestampIso: string;
}

export function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains('products')) {
        db.createObjectStore('products', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('sales')) {
        db.createObjectStore('sales', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('purchases')) {
        db.createObjectStore('purchases', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('udhaarLedger')) {
        db.createObjectStore('udhaarLedger', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('pendingQueue')) {
        db.createObjectStore('pendingQueue', { keyPath: 'id' });
      }
    };
  });
}

export async function cacheStoreData(
  storeName: 'products' | 'sales' | 'purchases' | 'udhaarLedger',
  items: Array<{ id: string; [key: string]: unknown }>
): Promise<void> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const item of items) {
      store.put(item);
    }
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB cache write warning:', err);
  }
}

export async function getCachedStoreData<T>(
  storeName: 'products' | 'sales' | 'purchases' | 'udhaarLedger'
): Promise<T[]> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve((request.result as T[]) || []);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn('IndexedDB cache read warning:', err);
    return [];
  }
}

export async function queueOfflineMutation(mutation: OfflineMutation): Promise<void> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction('pendingQueue', 'readwrite');
    const store = tx.objectStore('pendingQueue');
    store.put(mutation);
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Offline queue write warning:', err);
  }
}

export async function getPendingOfflineMutations(): Promise<OfflineMutation[]> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction('pendingQueue', 'readonly');
    const store = tx.objectStore('pendingQueue');
    const request = store.getAll();
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve((request.result as OfflineMutation[]) || []);
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn('Offline queue read warning:', err);
    return [];
  }
}

export async function clearOfflineMutation(id: string): Promise<void> {
  try {
    const db = await openOfflineDb();
    const tx = db.transaction('pendingQueue', 'readwrite');
    const store = tx.objectStore('pendingQueue');
    store.delete(id);
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Offline queue delete warning:', err);
  }
}
