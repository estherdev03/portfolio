const DB_NAME = 'esther-portfolio-glb-cache';
const STORE_NAME = 'models';
const KEY = 'companion-glb';

interface StoredGlbRecord {
  name: string;
  buffer: ArrayBuffer;
  savedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCustomGlbToStorage(file: File): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const buffer = await file.arrayBuffer();
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const record: StoredGlbRecord = {
        name: file.name,
        buffer,
        savedAt: Date.now(),
      };
      tx.objectStore(STORE_NAME).put(record, KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage quota or private-mode restrictions gracefully
  }
}

export async function loadCustomGlbFromStorage(): Promise<File | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const db = await openDb();
    const record = await new Promise<StoredGlbRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(KEY);
      req.onsuccess = () => resolve(req.result as StoredGlbRecord | undefined);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!record) return null;
    return new File([record.buffer], record.name, { type: 'model/gltf-binary' });
  } catch {
    return null;
  }
}

export async function clearCustomGlbFromStorage(): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore errors
  }
}
