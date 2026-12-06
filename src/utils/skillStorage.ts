import type { UploadedSkillBundle } from '../types/studio';

const DB_NAME = 'jadi_gini_studio_db';
const DB_VERSION = 1;
const STORE_NAME = 'skills';
const ACTIVE_KEY = 'active_skill_bundle';
const LOCAL_STORAGE_KEY = 'jg_skill_bundle';

function isValidSkillBundle(val: unknown): val is UploadedSkillBundle {
  if (!val || typeof val !== 'object') return false;
  const candidate = val as Partial<UploadedSkillBundle>;
  return typeof candidate.fileName === 'string' && Array.isArray(candidate.files);
}

function openSkillDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB tidak tersedia'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB'));
  });
}

export function readSyncSkillBundle(): UploadedSkillBundle | null {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return isValidSkillBundle(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function loadPersistedSkillBundle(): Promise<UploadedSkillBundle | null> {
  try {
    const db = await openSkillDb();
    const result = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(ACTIVE_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (isValidSkillBundle(result)) {
      return result;
    }
  } catch {
    // Fallback to localStorage below
  }
  return readSyncSkillBundle();
}

export async function savePersistedSkillBundle(bundle: UploadedSkillBundle): Promise<void> {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(bundle));
  } catch {
    // Larger bundles exceed localStorage (~5MB); remove stale mirror and rely on IndexedDB
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }

  try {
    const db = await openSkillDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(bundle, ACTIVE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Ignore if browser blocks IndexedDB in restricted private mode
  }
}

export async function clearPersistedSkillBundle(): Promise<void> {
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    // Ignore
  }

  try {
    const db = await openSkillDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(ACTIVE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Ignore
  }
}
