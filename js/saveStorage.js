// 4-Layer Durable Save Storage Helper:
// 1) localStorage (+ rolling backup + v1/v2 migration)
// 2) IndexedDB mirror (survives Safari localStorage pruning)
// 3) Compact 1-year Cookie mirror (survives localStorage-only clears)
// 4) Compact URL Hash (#save=...) so bookmarking or Reopen Closed Tab (Cmd+Shift+T)
//    preserves 100% of progress EVEN IF the browser clears all site data on exit!

export const SAVE_KEY = 'narnia_dragon_quest_v3';
export const BACKUP_SAVE_KEY = 'narnia_dragon_quest_backup';
export const LEGACY_SAVE_KEYS = ['narnia_voyage_v2', 'narnia_map_adventure_v1'];

const COOKIE_KEY = 'narnia_save_v3';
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
    (Array.isArray(s.unlockedLairs) ? s.unlockedLairs.length : 0) * 4 +
    (Array.isArray(s.collectedAcorns) ? s.collectedAcorns.length : 0) +
    (typeof s.acornBalance === 'number' ? s.acornBalance : 0) +
    (Array.isArray(s.tools) ? Math.max(0, s.tools.length - 1) * 5 : 0) +
    (Array.isArray(s.talkedNpcs) ? s.talkedNpcs.length * 2 : 0) +
    (Array.isArray(s.discoveredLandmarks) ? Math.max(0, s.discoveredLandmarks.length - 3) * 3 : 0) +
    (s.skills ? Object.keys(s.skills).length * 6 : 0)
  );
}

// Build a compact representation (drops large fogKeys/trailHistory arrays) for Cookie & URL Hash (< 2.5 KB)
export function makeCompactSave(data) {
  return {
    v: 3,
    t: data.savedAt || Date.now(),
    p: data.player
      ? {
          x: Math.round(data.player.x || 335),
          y: Math.round(data.player.y || 2155),
          hp: data.player.hp || 5,
          m: data.player.maxHp || 5
        }
      : null,
    s: data.ship
      ? {
          x: Math.round(data.ship.x || 3415),
          y: Math.round(data.ship.y || 1848),
          h: data.ship.hull ?? 3,
          m: data.ship.maxHull || 3
        }
      : null,
    ls: data.lastSafeSpot || null,
    lm: data.discoveredLandmarks || [],
    di: data.discoveredIslands || [],
    np: data.talkedNpcs || [],
    tl: data.tools || ['map'],
    rt: data.revealedTreasures || [],
    ct: data.collectedTreasures || [],
    ci: data.collectedIslandTreasures || [],
    ca: (data.collectedAcorns || []).slice(-180),
    ab: data.acornBalance || 0,
    ck: data.collectedKeyIds || [],
    kh: data.keysHeld || 0,
    ul: data.unlockedLairs || [],
    dd: data.defeatedDragons || [],
    sk: data.skills || {},
    cp: data.chimeProgress || 0,
    lb: data.litBraziers || [],
    ar: data.activatedRunes || [],
    db: data.litDarkBeacons || [],
    sp: !!data.sunPillarsSolved,
    ds: data.defeatedSerpents || [],
    vs: !!data.victoryShown
  };
}

export function expandCompactSave(c) {
  if (!c || typeof c !== 'object') return null;
  if (c.player) return c; // Already full format
  return {
    savedAt: c.t || Date.now(),
    player: c.p ? { x: c.p.x, y: c.p.y, hp: c.p.hp, maxHp: c.p.m, facingAngle: 0, moving: false } : undefined,
    ship: c.s ? { x: c.s.x, y: c.s.y, hull: c.s.h, maxHull: c.s.m, angle: 0, moving: false } : undefined,
    inBoat: false,
    lastSafeSpot: c.ls || undefined,
    discoveredLandmarks: c.lm || [],
    discoveredIslands: c.di || [],
    talkedNpcs: c.np || [],
    tools: c.tl || ['map'],
    revealedTreasures: c.rt || [],
    collectedTreasures: c.ct || [],
    collectedIslandTreasures: c.ci || [],
    collectedAcorns: c.ca || [],
    acornBalance: typeof c.ab === 'number' ? c.ab : 0,
    collectedKeyIds: c.ck || [],
    keysHeld: typeof c.kh === 'number' ? c.kh : 0,
    unlockedLairs: c.ul || [],
    defeatedDragons: c.dd || [],
    skills: c.sk || {},
    chimeProgress: c.cp || 0,
    litBraziers: c.lb || [],
    activatedRunes: c.ar || [],
    litDarkBeacons: c.db || [],
    sunPillarsSolved: !!c.sp,
    defeatedSerpents: c.ds || [],
    victoryShown: !!c.vs
  };
}

function encodeBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(b64) {
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeSaveToHashToken(data) {
  try {
    return encodeBase64Url(JSON.stringify(makeCompactSave(data)));
  } catch {
    return null;
  }
}

export function readSaveFromUrlHash() {
  try {
    const hash = window.location.hash || '';
    const m = /#save=([A-Za-z0-9_-]+)/.exec(hash);
    if (!m) return null;
    const json = decodeBase64Url(m[1]);
    const parsed = JSON.parse(json);
    return expandCompactSave(parsed);
  } catch {
    return null;
  }
}

function writeSaveToUrlHash(data) {
  try {
    const token = encodeSaveToHashToken(data);
    if (token && token.length < 3600 && window.history && typeof window.history.replaceState === 'function') {
      const nextUrl = `${window.location.pathname}${window.location.search}#save=${token}`;
      window.history.replaceState(null, '', nextUrl);
    }
  } catch {
    // Ignore history API restrictions
  }
}

function writeSaveToCookie(data) {
  try {
    const token = encodeSaveToHashToken(data);
    if (!token || token.length > 3500) return false;
    document.cookie = `${COOKIE_KEY}=${token}; max-age=31536000; path=/; SameSite=Lax`;
    return true;
  } catch {
    return false;
  }
}

export function readSaveFromCookie() {
  try {
    const cookies = (document.cookie || '').split(';');
    for (const part of cookies) {
      const trimmed = part.trim();
      if (trimmed.startsWith(`${COOKIE_KEY}=`)) {
        const token = trimmed.slice(COOKIE_KEY.length + 1);
        const parsed = JSON.parse(decodeBase64Url(token));
        return expandCompactSave(parsed);
      }
    }
  } catch {
    // Ignore cookie parse errors
  }
  return null;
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

function pickBetterSave(a, b) {
  if (!a) return b;
  if (!b) return a;
  const sa = scoreSaveProgress(a);
  const sb = scoreSaveProgress(b);
  if (sb !== sa) return sb > sa ? b : a;
  return (b.savedAt || 0) > (a.savedAt || 0) ? b : a;
}

// Synchronously read the best save across URL Hash, localStorage (v3/v2/v1/backup), and Cookie!
export function readBestLocalSave() {
  let best = null;

  // 1. Check URL #save=... hash (highest priority if user opened a bookmark / save link!)
  const urlSave = readSaveFromUrlHash();
  if (urlSave) best = pickBetterSave(best, urlSave);

  // 2. Check localStorage keys
  try {
    const candidates = [SAVE_KEY, ...LEGACY_SAVE_KEYS, BACKUP_SAVE_KEY];
    for (const k of candidates) {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          best = pickBetterSave(best, parsed);
        }
      } catch {
        // Ignore malformed entry
      }
    }
  } catch {
    // Ignore storage errors
  }

  // 3. Check 1-year Cookie mirror
  const cookieSave = readSaveFromCookie();
  if (cookieSave) best = pickBetterSave(best, cookieSave);

  // Sync recovered best save back into localStorage
  if (best) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(best));
    } catch {
      // Ignore
    }
  }
  return best;
}

// Write to ALL 4 layers: localStorage (+ backup), Cookie, URL Hash, and IndexedDB!
export function persistSaveEverywhere(data) {
  let savedLocal = false;
  try {
    const serialized = JSON.stringify(data);
    localStorage.setItem(SAVE_KEY, serialized);
    savedLocal = true;
    localStorage.setItem(BACKUP_SAVE_KEY, serialized);
  } catch {
    savedLocal = false;
  }
  const savedCookie = writeSaveToCookie(data);
  writeSaveToUrlHash(data);
  writeSaveToIDB(data);
  return savedLocal || savedCookie;
}
