// Infinite Procedural Archipelago Generator for the Great Eastern Sea of Narnia
// Deterministic per ocean sector (sx, sy) so unlimited islands exist in every direction
// and stay permanently in the exact same coordinates when you sail back!

export const SECTOR_SIZE = 1380;

// Mainland Narnia occupies roughly x: [0..3450], y: [0..2600]
// Sectors (sx: 0..2, sy: 0..1) overlap mainland; all other sectors are open Great Eastern Sea!
export function isMainlandSector(sx, sy) {
  return sx >= 0 && sx <= 2 && sy >= 0 && sy <= 1;
}

// Fast deterministic hash for any integer (sx, sy)
function hashCoords(sx, sy) {
  let h = (Math.imul(sx, 374761393) + Math.imul(sy, 668265263)) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAME_PREFIXES = [
  'Emerald', 'Starlight', 'Dragon', 'Silver', 'Golden', 'Aslan’s', 'Dawn', 'Sapphire',
  'Whispering', 'Coral', 'Sunbeam', 'Crystal', 'Caspian’s', 'Mermaid', 'Lantern', 'Ruby',
  'Misty', 'Breezy', 'Faun', 'Lionheart', 'Amber', 'Moonstone', 'Rainbow', 'Pearl'
];

const NAME_SUFFIXES = [
  'Isle', 'Atoll', 'Cay', 'Cove', 'Haven', 'Reef', 'Key', 'Island', 'Shoal', 'Sanctuary', 'Lagoon', 'Peak'
];

const ISLAND_BIOMES = [
  {
    id: 'tropical',
    label: 'Tropical Palm Isle',
    sandColor: '#f2d99b',
    grassColor: '#69b35a',
    mapColor: '#d9ebb8',
    treeKind: 'palm',
    decorKind: 'shell'
  },
  {
    id: 'meadow',
    label: 'Starflower Isle',
    sandColor: '#ecd6a3',
    grassColor: '#82be68',
    mapColor: '#e2eec2',
    treeKind: 'golden_tree',
    decorKind: 'flower'
  },
  {
    id: 'glacier',
    label: 'Frost Crystal Isle',
    sandColor: '#d6eaf5',
    grassColor: '#e4f2fa',
    mapColor: '#dcecf7',
    treeKind: 'snow_pine',
    decorKind: 'snow_tuft'
  },
  {
    id: 'amber',
    label: 'Sunstone Ruins Isle',
    sandColor: '#ecc88d',
    grassColor: '#b9c96b',
    mapColor: '#f1dfb8',
    treeKind: 'oak',
    decorKind: 'flower'
  },
  {
    id: 'mushroom',
    label: 'Lantern Mushroom Isle',
    sandColor: '#dcd2a6',
    grassColor: '#4c9473',
    mapColor: '#c3e2cf',
    treeKind: 'golden_tree',
    decorKind: 'mushroom'
  }
];

const ISLAND_TREASURE_NAMES = [
  ['💎', 'Mermaid’s Sapphire', 'A glowing sea-blue gem sung into existence by the Sea People.'],
  ['🏆', 'Golden Goblet of Galma', 'A royal chalice forged for feasts aboard the Dawn Treader.'],
  ['🔱', 'Silver Sea-Trident', 'A miniature silver charm blessed with fair winds and calm seas.'],
  ['💍', 'Ring of the Seven Lords', 'A shimmering gold band lost during Lord Bern’s eastern voyage.'],
  ['🧿', 'Starlight Astrolabe', 'An enchanted brass navigator that reads constellations by day.'],
  ['🐚', 'Whispering Conch', 'Hold it to your ear to hear Aslan’s gentle roar across the waves.'],
  ['🗝️', 'Captain’s Golden Key', 'An ornate key carved with a leaping dragon prow.'],
  ['🌟', 'Sunbeam Medallion', 'Warm to the touch, forged from golden rays at the Utter East.'],
  ['🔮', 'Crystal Tide-Orb', 'Tiny sparkling ocean waves swirl forever inside this glass sphere.'],
  ['👑', 'Coral Crownlet', 'Woven from rainbow coral and white pearls by friendly dolphins.'],
  ['🪙', 'Chest of Narnian Lions', 'Gleaming golden coins stamped with the Great Lion’s crest!'],
  ['🪶', 'Phoenix Sail-Feather', 'A radiant crimson feather that keeps explorer boots light and dry.']
];

const ISLAND_FRIENDS = [
  { name: 'Captain Barnacle', title: 'Friendly Sea Otter', sprite: 'beaver' },
  { name: 'Pip the Scout', title: 'Island Mouse', sprite: 'mouse' },
  { name: 'Old Mossback', title: 'Wise Island Badger', sprite: 'badger' },
  { name: 'Starwind', title: 'Island Faun', sprite: 'faun' }
];

// Cache generated sectors so repeated lookups are O(1)
const sectorCache = new Map();

export function getIslandRadiusAtAngle(island, angle) {
  const h = island.harmonics;
  return (
    island.baseRadius +
    Math.sin(angle * 2 + h[0]) * island.baseRadius * 0.13 +
    Math.cos(angle * 3 + h[1]) * island.baseRadius * 0.09 +
    Math.sin(angle * 5 + h[2]) * island.baseRadius * 0.045
  );
}

export function getIslandInSector(sx, sy) {
  if (isMainlandSector(sx, sy)) return null;
  const key = `${sx},${sy}`;
  if (sectorCache.has(key)) return sectorCache.get(key);

  const seed = hashCoords(sx, sy);
  const rand = mulberry32(seed);

  // Guarantee an island immediately east of Cair Paravel (sx=3, sy=1) so he sees his first island right away!
  const isStarterIsland = sx === 3 && sy === 1;
  // 88% of ocean sectors have an island so the sea feels rich and exciting, never empty
  if (!isStarterIsland && rand() > 0.88) {
    sectorCache.set(key, null);
    return null;
  }

  const baseRadius = isStarterIsland ? 330 : 240 + rand() * 175;
  const margin = baseRadius + 180;
  const cx = isStarterIsland
    ? 4180
    : sx * SECTOR_SIZE + margin + rand() * Math.max(80, SECTOR_SIZE - margin * 2);
  const cy = isStarterIsland
    ? 1840
    : sy * SECTOR_SIZE + margin + rand() * Math.max(80, SECTOR_SIZE - margin * 2);

  const biome = isStarterIsland
    ? ISLAND_BIOMES[0]
    : ISLAND_BIOMES[Math.floor(rand() * ISLAND_BIOMES.length)];

  const prefix = isStarterIsland ? 'Lone Starlight' : NAME_PREFIXES[Math.floor(rand() * NAME_PREFIXES.length)];
  const suffix = isStarterIsland ? 'Isle' : NAME_SUFFIXES[Math.floor(rand() * NAME_SUFFIXES.length)];
  const name = `${prefix} ${suffix}`;

  const harmonics = [rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2];
  const island = {
    id: `isl_${sx}_${sy}`,
    sx,
    sy,
    name,
    biome,
    cx,
    cy,
    baseRadius,
    maxRadius: baseRadius * 1.28,
    harmonics,
    dockAngle: Math.PI, // West-facing dock by default, rotated slightly for variety
    dock: null,
    treasures: [],
    acorns: [],
    trees: [],
    rocks: [],
    decor: [],
    npc: null,
    key: null,
    lair: null,
    tier: 1,
    hasRuins: rand() < 0.55 || isStarterIsland
  };

  // Escalating Difficulty Tier based on distance from Cair Paravel!
  const distFromMainland = Math.hypot(cx - 3300, cy - 1500);
  island.tier = Math.max(1, Math.min(5, Math.floor(distFromMainland / 1600) + 1));

  // Place wooden landing pier smoothly extending out from the island's shoreline
  island.dockAngle = isStarterIsland ? Math.PI : Math.PI + (rand() - 0.5) * 1.1;
  const shoreR = getIslandRadiusAtAngle(island, island.dockAngle);
  island.dock = {
    x: cx + Math.cos(island.dockAngle) * (shoreR + 24),
    y: cy + Math.sin(island.dockAngle) * (shoreR + 24),
    landX: cx + Math.cos(island.dockAngle) * (shoreR - 36),
    landY: cy + Math.sin(island.dockAngle) * (shoreR - 36),
    seaX: cx + Math.cos(island.dockAngle) * (shoreR + 108),
    seaY: cy + Math.sin(island.dockAngle) * (shoreR + 108),
    angle: island.dockAngle
  };

  // Place a Lair Key & Locked Dragon Lair on 75% of infinite islands (always on Starter Island!)
  const hasDragonLair = isStarterIsland || rand() < 0.78;
  if (hasDragonLair) {
    const keyAngle = island.dockAngle - 0.95;
    const keyR = getIslandRadiusAtAngle(island, keyAngle) * 0.62;
    const keyColors = ['#facc15', '#38bdf8', '#22c55e', '#c084fc', '#fb923c'];
    island.key = {
      id: `${island.id}_key`,
      name: `${name} Lair Key`,
      color: keyColors[Math.floor(rand() * keyColors.length)],
      x: cx + Math.cos(keyAngle) * keyR,
      y: cy + Math.sin(keyAngle) * keyR
    };

    const lairAngle = island.dockAngle + Math.PI + (rand() - 0.5) * 0.6;
    const lairR = getIslandRadiusAtAngle(island, lairAngle) * 0.42;
    const lx = cx + Math.cos(lairAngle) * lairR;
    const ly = cy + Math.sin(lairAngle) * lairR;
    const elements = biome.id === 'glacier' ? ['frost'] : biome.id === 'mushroom' ? ['emerald', 'storm'] : ['fire', 'storm', 'emerald'];
    const element = elements[Math.floor(rand() * elements.length)];
    const dragonTitles = {
      fire: ['Emberclaw', 'Cinderwing', 'Blazefang', 'Pyroscale'],
      frost: ['Glaciermaw', 'Snowfang', 'Rimewing', 'Icecrest'],
      emerald: ['Thornback', 'Jadewing', 'Mossfang', 'Sylvanscale'],
      storm: ['Tempestwing', 'Boltscale', 'Thunderclaw', 'Skywyrm']
    };
    const dNames = dragonTitles[element];
    const dName = `${dNames[Math.floor(rand() * dNames.length)]} (Lv.${island.tier})`;
    const keysRequired = island.tier >= 4 ? 2 : 1;

    island.lair = {
      id: `${island.id}_lair`,
      islandId: island.id,
      name: `${name} Dragon Lair`,
      keysRequired,
      x: lx,
      y: ly,
      dragon: {
        id: `${island.id}_dragon`,
        name: dName,
        element,
        maxHp: 5 + island.tier * 3,
        speed: 108 + island.tier * 11,
        fireRate: Math.max(1.3, 2.5 - island.tier * 0.22),
        spreadShot: island.tier >= 3,
        acornReward: 3 + island.tier * 2,
        homeX: lx,
        homeY: ly
      }
    };
  }

  // Place 1 or 2 Island Treasures inside the island
  const treasureCount = baseRadius > 335 ? 2 : 1;
  for (let ti = 0; ti < treasureCount; ti++) {
    const tAngle = (ti === 0 ? 0.25 : 2.3) + (rand() - 0.5) * 1.2;
    const maxR = getIslandRadiusAtAngle(island, tAngle) * 0.58;
    const tDist = 45 + rand() * Math.max(40, maxR - 45);
    const [icon, tName, story] = ISLAND_TREASURE_NAMES[Math.floor(rand() * ISLAND_TREASURE_NAMES.length)];
    island.treasures.push({
      id: `${island.id}_tr_${ti}`,
      islandId: island.id,
      name: tName,
      icon,
      story,
      method: ti === 0 ? 'dig' : 'chest',
      x: cx + Math.cos(tAngle) * tDist,
      y: cy + Math.sin(tAngle) * tDist
    });
  }

  // Optional friendly island castaway near the dock (60% of islands, always on starter island)
  if (isStarterIsland || rand() < 0.55) {
    const friend = ISLAND_FRIENDS[Math.floor(rand() * ISLAND_FRIENDS.length)];
    const npcAngle = island.dockAngle + 0.36;
    const npcR = getIslandRadiusAtAngle(island, npcAngle) * 0.68;
    island.npc = {
      id: `${island.id}_npc`,
      ...friend,
      x: cx + Math.cos(npcAngle) * npcR,
      y: cy + Math.sin(npcAngle) * npcR,
      islandName: name
    };
  }

  // Place 4 to 6 Golden Star Acorns around the island
  const acornCount = 4 + Math.floor(rand() * 3);
  for (let ai = 0; ai < acornCount; ai++) {
    const aAngle = (ai / acornCount) * Math.PI * 2 + rand() * 0.5;
    const aR = getIslandRadiusAtAngle(island, aAngle) * (0.35 + rand() * 0.42);
    island.acorns.push({
      id: `${island.id}_ac_${ai}`,
      x: cx + Math.cos(aAngle) * aR,
      y: cy + Math.sin(aAngle) * aR
    });
  }

  // Helper to ensure props don't block treasures, dock, key, lair, or NPC
  const isClearOnIsland = (px, py, pad = 54) => {
    if (Math.hypot(px - island.dock.landX, py - island.dock.landY) < 76) return false;
    if (island.npc && Math.hypot(px - island.npc.x, py - island.npc.y) < 64) return false;
    if (island.key && Math.hypot(px - island.key.x, py - island.key.y) < 58) return false;
    if (island.lair && Math.hypot(px - island.lair.x, py - island.lair.y) < 92) return false;
    for (const tr of island.treasures) {
      if (Math.hypot(px - tr.x, py - tr.y) < 68) return false;
    }
    for (const ac of island.acorns) {
      if (Math.hypot(px - ac.x, py - ac.y) < 38) return false;
    }
    if (island.hasRuins && Math.hypot(px - cx, py - cy) < 72) return false;
    for (const t of island.trees) {
      if (Math.hypot(px - t.x, py - t.y) < pad) return false;
    }
    return true;
  };

  // Place scenic island trees
  const treeTarget = Math.floor(baseRadius / 24);
  for (let i = 0; i < treeTarget * 4 && island.trees.length < treeTarget; i++) {
    const a = rand() * Math.PI * 2;
    const rLimit = getIslandRadiusAtAngle(island, a) - 46;
    if (rLimit < 45) continue;
    const d = 30 + rand() * (rLimit - 30);
    const tx = cx + Math.cos(a) * d;
    const ty = cy + Math.sin(a) * d;
    if (!isClearOnIsland(tx, ty, 58)) continue;
    let kind = biome.treeKind;
    if (biome.id === 'glacier' && rand() < 0.45) kind = 'ice_crystal';
    if (biome.id === 'tropical' && rand() < 0.25) kind = 'oak';
    island.trees.push({
      x: tx,
      y: ty,
      kind,
      scale: 0.85 + rand() * 0.4,
      radius: 17
    });
  }

  // Place rocks
  const rockTarget = 3 + Math.floor(rand() * 4);
  for (let i = 0; i < 20 && island.rocks.length < rockTarget; i++) {
    const a = rand() * Math.PI * 2;
    const rLimit = getIslandRadiusAtAngle(island, a) - 36;
    if (rLimit < 40) continue;
    const d = 35 + rand() * (rLimit - 35);
    const rx = cx + Math.cos(a) * d;
    const ry = cy + Math.sin(a) * d;
    if (!isClearOnIsland(rx, ry, 44)) continue;
    island.rocks.push({
      x: rx,
      y: ry,
      r: 13 + rand() * 11,
      snowy: biome.id === 'glacier',
      mossy: biome.id !== 'glacier'
    });
  }

  // Place ground decor (flowers, mushrooms, shells)
  for (let i = 0; i < 22; i++) {
    const a = rand() * Math.PI * 2;
    const rLimit = getIslandRadiusAtAngle(island, a) - 22;
    const d = rand() * Math.max(20, rLimit);
    island.decor.push({
      x: cx + Math.cos(a) * d,
      y: cy + Math.sin(a) * d,
      kind: biome.decorKind,
      color: ['#ffd166', '#ff7aa2', '#9be5ff', '#fff3b0', '#c792ea'][Math.floor(rand() * 5)],
      size: 0.75 + rand() * 0.55
    });
  }

  sectorCache.set(key, island);
  return island;
}

export function getIslandsInRect(minX, minY, maxX, maxY) {
  const pad = 480;
  const sxMin = Math.floor((minX - pad) / SECTOR_SIZE);
  const sxMax = Math.floor((maxX + pad) / SECTOR_SIZE);
  const syMin = Math.floor((minY - pad) / SECTOR_SIZE);
  const syMax = Math.floor((maxY + pad) / SECTOR_SIZE);

  const list = [];
  for (let sx = sxMin; sx <= sxMax; sx++) {
    for (let sy = syMin; sy <= syMax; sy++) {
      const isl = getIslandInSector(sx, sy);
      if (!isl) continue;
      if (
        isl.cx + isl.maxRadius >= minX - 160 &&
        isl.cx - isl.maxRadius <= maxX + 160 &&
        isl.cy + isl.maxRadius >= minY - 160 &&
        isl.cy - isl.maxRadius <= maxY + 160
      ) {
        list.push(isl);
      }
    }
  }
  return list;
}

export function isPointOnIsland(island, x, y, radiusOffset = 0) {
  const dx = x - island.cx;
  const dy = y - island.cy;
  const dist = Math.hypot(dx, dy);
  if (dist > island.maxRadius + Math.max(0, radiusOffset)) return false;
  const angle = Math.atan2(dy, dx);
  return dist <= getIslandRadiusAtAngle(island, angle) + radiusOffset;
}

export function isPointOnIslandDock(island, x, y, pad = 10) {
  if (!island.dock) return false;
  const dx = x - island.dock.x;
  const dy = y - island.dock.y;
  const cos = Math.cos(-island.dock.angle);
  const sin = Math.sin(-island.dock.angle);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  return Math.abs(lx) <= 58 + pad && Math.abs(ly) <= 28 + pad;
}

export function getIslandAtPoint(x, y, radiusOffset = 0) {
  const sx = Math.floor(x / SECTOR_SIZE);
  const sy = Math.floor(y / SECTOR_SIZE);
  for (let ox = -1; ox <= 1; ox++) {
    for (let oy = -1; oy <= 1; oy++) {
      const isl = getIslandInSector(sx + ox, sy + oy);
      if (!isl) continue;
      if (isPointOnIsland(isl, x, y, radiusOffset) || isPointOnIslandDock(isl, x, y, 6)) {
        return isl;
      }
    }
  }
  return null;
}

export function getIslandById(id) {
  const m = /^isl_(-?\d+)_(-?\d+)$/.exec(id);
  if (!m) return null;
  return getIslandInSector(parseInt(m[1], 10), parseInt(m[2], 10));
}

// Find the closest nearby island (used by NPCs & compass clues!)
export function findNearestUndiscoveredIsland(x, y, discoveredIds) {
  const sx = Math.floor(x / SECTOR_SIZE);
  const sy = Math.floor(y / SECTOR_SIZE);
  let best = null;
  let bestD = Infinity;
  for (let ring = 0; ring <= 4; ring++) {
    for (let ox = -ring; ox <= ring; ox++) {
      for (let oy = -ring; oy <= ring; oy++) {
        const isl = getIslandInSector(sx + ox, sy + oy);
        if (!isl || discoveredIds.includes(isl.id)) continue;
        const d = Math.hypot(isl.cx - x, isl.cy - y);
        if (d < bestD) {
          bestD = d;
          best = isl;
        }
      }
    }
    if (best) return best;
  }
  return best;
}
