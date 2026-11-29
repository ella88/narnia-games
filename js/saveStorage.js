// Durable Save Storage Helper (localStorage + IndexedDB mirror + legacy migration)
// Designed so player progress survives refreshes, updates, and Safari/Chrome cleanup on GitHub Pages!

export const SAVE_KEY = 'narnia_dragon_quest_v3';
export const BACKUP_SAVE_KEY = 'narnia_dragon_quest_backup';
export const LEGACY_SAVE_KEYS = ['narnia_voyage_v2', 'narnia_map_adventure_v1'];

const IDB_NAME = 'narnia_games_save_db';
const IDB_STORE = 'saves';
const IDB_RECORD_KEY = 'primary';

export function scoreSaveProgress(s) {
  if (!s || typeof s !== 'object') return -1;
  return (
    (Array.isArray(s.collectedTreasures) ? s.collectedTreasures.length : 0) * 10 +
    (Array.isArray(s.collectedIslandTreasures) ? s.collectedIslandTreasures.length : 0) * 10 +
    (Array.isArray(s.defeatedDragons) ? s.defeatedDragons.length : 0) * 8 +
    (Array.isArray(s.discoveredIslands) ? s.discoveredIslands.length : 0) * 5 +
    (Array.isArray(s.collectedKeyIds) ? s.collectedKeyIds.length : 0) * 4 +
    (Array.isArray(s.collectedAcorns) ? s.collectedAcorns.length : 0) +
    (s.skills ? Object.keys(s.skills).length * 6 : 0)
  );
}

function openSaveDB() {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function writeSaveToIDB(data) {
  const db = await openSaveDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(data, IDB_RECORD_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function readSaveFromIDB() {
  const db = await openSaveDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_RECORD_KEY);
      req.onsuccess = () => {
        db.close();
        resolve(req.result || null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export function requestPersistentBrowserStorage() {
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      navigator.storage.persist().catch(() => {});
    }
  } catch {
    // Ignore unsupported browsers
  }
}

export function isLocalStorageWritable() {
  try {
    const testKey = '__narnia_storage_test__';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

// Synchronously read the best save available in localStorage (auto-migrating v1/v2/backup if needed)
export function readBestLocalSave() {
  try {
    const candidates = [SAVE_KEY, ...LEGACY_SAVE_KEYS, BACKUP_SAVE_KEY];
    let best = null;
    let bestScore = -1;
    let bestKey = null;
    let primary = null;

    for (const k of candidates) {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') continue;
        const sc = scoreSaveProgress(parsed);
        if (k === SAVE_KEY) primary = { parsed, sc };
        if (sc > bestScore) {
          best = parsed;
          bestScore = sc;
          bestKey = k;
        }
      } catch {
        // Ignore malformed entry
      }
    }

    if (primary && primary.sc > 0) return primary.parsed;
    if (best) {
      if (bestKey !== SAVE_KEY) {
        localStorage.setItem(SAVE_KEY, JSON.stringify(best));
      }
      return best;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

// Write to localStorage (+ rolling backup) AND mirror asynchronously to IndexedDB
export function persistSaveEverywhere(data) {
  let savedLocal = false;
  try {
    const serialized = JSON.stringify(data);
    localStorage.setItem(SAVE_KEY, serialized);
    savedLocal = true;
    if (scoreSaveProgress(data) > 0) {
      localStorage.setItem(BACKUP_SAVE_KEY, serialized);
    }
  } catch {
    savedLocal = false;
  }
  writeSaveToIDB(data);
  return savedLocal;
}
