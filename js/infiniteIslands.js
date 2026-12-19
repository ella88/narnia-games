// Infinite Procedural Aegean Archipelago Generator — The Clashing Rocks (Symplegades),
// Drifting Isles, Relic-Gated Grand Islands, Legendary Big Magic Greek Islands, Charybdis Whirlpools & Sea Serpents!
import { LEGENDARY_ISLANDS, hydrateLegendaryIslands, getLegendaryIslandRadiusAtAngle } from './legendaryIslands.js';

hydrateLegendaryIslands();

export const SECTOR_SIZE = 1380;

// Patrolling Greek Mythic Sea Serpents guarding the deep waters around the 5 Legendary Big Islands!
export const SEA_SERPENTS = [
  { id: 'serpent_magician', name: "Scylla's Tide-Serpent", element: 'storm', homeX: 4460, homeY: 1320, maxHp: 10, speed: 125, fireRate: 2.0, acornReward: 5 },
  { id: 'serpent_dragon', name: 'Etna Magma-Serpent', element: 'fire', homeX: 4520, homeY: 2290, maxHp: 12, speed: 132, fireRate: 1.85, acornReward: 6 },
  { id: 'serpent_goldwater', name: 'Gilded Cetus Leviathan', element: 'emerald', homeX: 5280, homeY: 1620, maxHp: 14, speed: 136, fireRate: 1.75, acornReward: 7 },
  { id: 'serpent_dark', name: 'Stygian Abyssal Serpent', element: 'storm', homeX: 5840, homeY: 1120, maxHp: 16, speed: 142, fireRate: 1.65, acornReward: 8 },
  { id: 'serpent_ramandu', name: "Poseidon's Celestial Wyrm", element: 'frost', homeX: 6420, homeY: 1520, maxHp: 18, speed: 148, fireRate: 1.55, acornReward: 9 }
];

// Mainland Ancient Greece occupies sectors (sx: 0..2, sy: 0..1)
export function isMainlandSector(sx, sy) {
  return sx >= 0 && sx <= 2 && sy >= 0 && sy <= 1;
}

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
  'Aegean', 'Delos', 'Ithaca', 'Naxos', 'Olympian', 'Apollo’s', 'Athena’s', 'Poseidon’s',
  'Crete', 'Pegasus', 'Samos', 'Rhodes', 'Spartan', 'Helios’s', 'Golden', 'Mycenaean',
  'Siren', 'Delphi', 'Hermes’s', 'Artemis’s', 'Thera', 'Argonaut', 'Cyclades', 'Aphrodite’s'
];

const NAME_SUFFIXES = [
  'Isle', 'Atoll', 'Cove', 'Haven', 'Reef', 'Acropolis', 'Island', 'Sanctuary', 'Lagoon', 'Peak', 'Shore', 'Citadel'
];

const ISLAND_BIOMES = [
  { id: 'tropical', label: 'Aegean Olive Isle', sandColor: '#f2d99b', grassColor: '#69b35a', mapColor: '#d9ebb8', treeKind: 'palm', decorKind: 'shell' },
  { id: 'meadow', label: 'Laurel Meadow Isle', sandColor: '#ecd6a3', grassColor: '#82be68', mapColor: '#e2eec2', treeKind: 'golden_tree', decorKind: 'flower' },
  { id: 'glacier', label: 'Boreas Marble Isle', sandColor: '#d6eaf5', grassColor: '#e4f2fa', mapColor: '#dcecf7', treeKind: 'snow_pine', decorKind: 'snow_tuft' },
  { id: 'amber', label: 'Sunstone Temple Isle', sandColor: '#ecc88d', grassColor: '#b9c96b', mapColor: '#f1dfb8', treeKind: 'oak', decorKind: 'flower' },
  { id: 'mushroom', label: 'Oracle Grove Isle', sandColor: '#dcd2a6', grassColor: '#4c9473', mapColor: '#c3e2cf', treeKind: 'golden_tree', decorKind: 'mushroom' }
];

const ISLAND_TREASURE_NAMES = [
  ['💎', 'Nereid’s Sapphire', 'A glowing sea-blue gem blessed by the sea nymphs of the Aegean.'],
  ['🏆', 'Golden Krater of Corinth', 'A royal Greek banquet vessel forged for heroes aboard The Argo.'],
  ['🔱', 'Silver Trident Charm', 'A miniature silver trident blessed by Poseidon for fair winds and calm seas.'],
  ['💍', 'Signet of King Minos', 'A gleaming gold ring from the ancient labyrinth of Crete.'],
  ['🧿', 'Antikythera Star-Dial', 'An enchanted bronze Greek navigator that reads constellations by day.'],
  ['🐚', 'Triton’s Conch Horn', 'Hold it to your ear to hear Triton’s mighty horn calm the ocean waves.'],
  ['🗝️', 'Argonaut’s Bronze Key', 'An ornate key carved with the prow of The Argo.'],
  ['🌟', 'Helios Sun Medallion', 'Warm to the touch, forged from golden rays of Apollo’s chariot.'],
  ['🔮', 'Oracle’s Crystal Sphere', 'Tiny sparkling prophecies swirl forever inside this Delphic orb.'],
  ['👑', 'Laurel Crown of Victory', 'Woven from golden olive and laurel leaves for Olympic champions.'],
  ['🪙', 'Chest of Owl Drachmas', 'Gleaming Athenian gold coins stamped with Athena’s wise owl!'],
  ['🪶', 'Pegasus Wing-Feather', 'A radiant white feather from the winged horse of Mount Olympus.']
];

const ISLAND_FRIENDS = [
  { name: 'Captain Glaucus', title: 'Aegean Sea Pilot', sprite: 'beaver' },
  { name: 'Tiphys the Helmsman', title: 'Argonaut Navigator', sprite: 'mouse' },
  { name: 'Old Nestor', title: 'Wise Greek Elder', sprite: 'badger' },
  { name: 'Silenus', title: 'Island Satyr', sprite: 'faun' }
];

// Relic Milestones required to break Poseidon's sea barrier around bigger islands!
export const SIZE_TIERS = {
  small: { label: 'Small Isle', requiredTreasures: 0, minR: 215, maxR: 265, badge: '' },
  medium: { label: 'Medium Island', requiredTreasures: 2, minR: 295, maxR: 350, badge: '🔒 2 Relics' },
  grand: { label: 'Grand Acropolis Isle', requiredTreasures: 5, minR: 375, maxR: 435, badge: '🔒 5 Relics' },
  mythic: { label: 'Mythic Titan Isle', requiredTreasures: 9, minR: 445, maxR: 495, badge: '🔒 9 Relics' }
};

const sectorCache = new Map();
const hazardCache = new Map();

export function getIslandRadiusAtAngle(island, angle) {
  if (island.isLegendary) return getLegendaryIslandRadiusAtAngle(island, angle);
  const h = island.harmonics;
  return (
    island.baseRadius +
    Math.sin(angle * 2 + h[0]) * island.baseRadius * 0.12 +
    Math.cos(angle * 3 + h[1]) * island.baseRadius * 0.085 +
    Math.sin(angle * 5 + h[2]) * island.baseRadius * 0.04
  );
}

// Compute live drifting position of an island at a given simulation time!
export function getIslandPositionAtTime(island, time) {
  if (!island.driftAmp) return { x: island.homeX, y: island.homeY, vx: 0, vy: 0 };
  const phase = time * island.driftSpeed + island.driftPhase;
  const offset = Math.sin(phase) * island.driftAmp;
  const vel = Math.cos(phase) * island.driftAmp * island.driftSpeed;
  return {
    x: island.homeX + Math.cos(island.driftAxis) * offset,
    y: island.homeY + Math.sin(island.driftAxis) * offset,
    vx: Math.cos(island.driftAxis) * vel,
    vy: Math.sin(island.driftAxis) * vel
  };
}

// Sync an island's live cx/cy and child offsets (dock, treasures, trees, rocks, etc.) for the current time
export function updateIslandLiveTransform(island, time) {
  if (island._lastTime === time) return;
  const pos = getIslandPositionAtTime(island, time);
  const dx = pos.x - island.cx;
  const dy = pos.y - island.cy;
  island.vx = pos.vx;
  island.vy = pos.vy;
  island._lastTime = time;
  if (dx === 0 && dy === 0) return;

  island.cx = pos.x;
  island.cy = pos.y;
  if (island.dock) {
    island.dock.x += dx; island.dock.y += dy;
    island.dock.landX += dx; island.dock.landY += dy;
    island.dock.seaX += dx; island.dock.seaY += dy;
  }
  for (const tr of island.treasures) { tr.x += dx; tr.y += dy; }
  for (const ac of island.acorns) { ac.x += dx; ac.y += dy; }
  for (const t of island.trees) { t.x += dx; t.y += dy; }
  for (const rk of island.rocks) { rk.x += dx; rk.y += dy; }
  for (const d of island.decor) { d.x += dx; d.y += dy; }
  if (island.npc) { island.npc.x += dx; island.npc.y += dy; }
  if (island.key) { island.key.x += dx; island.key.y += dy; }
  if (island.lair) {
    island.lair.x += dx; island.lair.y += dy;
    island.lair.dragon.homeX += dx; island.lair.dragon.homeY += dy;
  }
}

export function getIslandInSector(sx, sy, time = 0) {
  if (isMainlandSector(sx, sy)) return null;
  const key = `${sx},${sy}`;
  if (sectorCache.has(key)) {
    const cached = sectorCache.get(key);
    if (cached) updateIslandLiveTransform(cached, time);
    return cached;
  }

  const seed = hashCoords(sx, sy);
  const rand = mulberry32(seed);

  const isStarterIsland = sx === 3 && sy === 1;
  const isNearMedium = sx === 3 && sy === 0; // Guaranteed Medium Island (2 treasures) just north of starter!
  const isNearGrand = sx === 4 && sy === 1;  // Guaranteed Grand Island (5 treasures) just east of starter!

  if (!isStarterIsland && !isNearMedium && !isNearGrand && rand() > 0.88) {
    sectorCache.set(key, null);
    return null;
  }

  // Pick Size Tier & Treasure Requirement!
  const rawDist = Math.hypot((sx + 0.5) * SECTOR_SIZE - 3300, (sy + 0.5) * SECTOR_SIZE - 1500);
  let sizeClass = 'small';
  if (isStarterIsland) {
    sizeClass = 'small';
  } else if (isNearMedium) {
    sizeClass = 'medium';
  } else if (isNearGrand) {
    sizeClass = 'grand';
  } else {
    const roll = rand();
    if (rawDist > 4200 && roll < 0.25) sizeClass = 'mythic';
    else if (rawDist > 2200 && roll < 0.5) sizeClass = 'grand';
    else if (roll < 0.62) sizeClass = 'medium';
    else sizeClass = 'small';
  }

  const tierDef = SIZE_TIERS[sizeClass];
  const baseRadius = isStarterIsland
    ? 260
    : tierDef.minR + rand() * (tierDef.maxR - tierDef.minR);

  const margin = baseRadius + 200;
  const homeX = isStarterIsland
    ? 4220
    : sx * SECTOR_SIZE + margin + rand() * Math.max(80, SECTOR_SIZE - margin * 2);
  const homeY = isStarterIsland
    ? 1840
    : sy * SECTOR_SIZE + margin + rand() * Math.max(80, SECTOR_SIZE - margin * 2);

  // Never spawn a procedural island overlapping one of our 5 Legendary Big Magic Islands!
  for (const leg of LEGENDARY_ISLANDS) {
    if (Math.hypot(homeX - leg.cx, homeY - leg.cy) < leg.maxRadius + baseRadius + 260) {
      sectorCache.set(key, null);
      return null;
    }
  }

  const biome = isStarterIsland
    ? ISLAND_BIOMES[0]
    : ISLAND_BIOMES[Math.floor(rand() * ISLAND_BIOMES.length)];

  const prefix = isStarterIsland ? 'Delos Starlight' : NAME_PREFIXES[Math.floor(rand() * NAME_PREFIXES.length)];
  const suffix = isStarterIsland ? 'Isle' : NAME_SUFFIXES[Math.floor(rand() * NAME_SUFFIXES.length)];
  const name = `${prefix} ${suffix}`;
  const harmonics = [rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2];

  // ALL Small & Medium islands visibly move on enchanted sea currents! (Grand & Mythic titans stay anchored)
  // Even Lone Starlight Isle gently drifts north-south so moving islands are immediately noticeable!
  const canDrift = sizeClass === 'small' || sizeClass === 'medium';
  const driftAmp = isStarterIsland
    ? 145
    : sizeClass === 'small'
    ? 185 + rand() * 115
    : sizeClass === 'medium'
    ? 135 + rand() * 85
    : 0;
  const driftSpeed = isStarterIsland
    ? 0.72
    : sizeClass === 'small'
    ? 0.78 + rand() * 0.45
    : sizeClass === 'medium'
    ? 0.58 + rand() * 0.34
    : 0;
  const driftAxis = isStarterIsland ? Math.PI / 2 : rand() * Math.PI * 2;
  const driftPhase = isStarterIsland ? 0 : rand() * Math.PI * 2;

  const distFromMainland = Math.hypot(homeX - 3300, homeY - 1500);
  const dangerLevel =
    sizeClass === 'mythic' ? 5 :
    sizeClass === 'grand' ? Math.max(3, Math.min(5, Math.floor(distFromMainland / 1500) + 2)) :
    sizeClass === 'medium' ? Math.max(2, Math.min(4, Math.floor(distFromMainland / 1600) + 1)) :
    Math.max(1, Math.min(3, Math.floor(distFromMainland / 1800) + 1));

  const island = {
    id: `isl_${sx}_${sy}`,
    sx,
    sy,
    name,
    biome,
    sizeClass,
    requiredTreasures: tierDef.requiredTreasures,
    sizeLabel: tierDef.label,
    homeX,
    homeY,
    cx: homeX,
    cy: homeY,
    vx: 0,
    vy: 0,
    driftAmp,
    driftSpeed,
    driftAxis,
    driftPhase,
    _lastTime: 0,
    baseRadius,
    maxRadius: baseRadius * 1.25,
    harmonics,
    dockAngle: Math.PI,
    dock: null,
    treasures: [],
    acorns: [],
    trees: [],
    rocks: [],
    decor: [],
    npc: null,
    key: null,
    lair: null,
    tier: dangerLevel,
    hasRuins: rand() < 0.6 || isStarterIsland || sizeClass === 'grand' || sizeClass === 'mythic'
  };

  island.dockAngle = isStarterIsland ? Math.PI : Math.PI + (rand() - 0.5) * 1.1;
  const shoreR = getIslandRadiusAtAngle(island, island.dockAngle);
  island.dock = {
    x: homeX + Math.cos(island.dockAngle) * (shoreR + 24),
    y: homeY + Math.sin(island.dockAngle) * (shoreR + 24),
    landX: homeX + Math.cos(island.dockAngle) * (shoreR - 36),
    landY: homeY + Math.sin(island.dockAngle) * (shoreR - 36),
    seaX: homeX + Math.cos(island.dockAngle) * (shoreR + 108),
    seaY: homeY + Math.sin(island.dockAngle) * (shoreR + 108),
    angle: island.dockAngle
  };

  // Key & Locked Dragon Lair
  const hasDragonLair = isStarterIsland || sizeClass !== 'small' || rand() < 0.78;
  if (hasDragonLair) {
    const keyAngle = island.dockAngle - 0.95;
    const keyR = getIslandRadiusAtAngle(island, keyAngle) * 0.62;
    const keyColors = ['#facc15', '#38bdf8', '#22c55e', '#c084fc', '#fb923c'];
    island.key = {
      id: `${island.id}_key`,
      name: `${name} Lair Key`,
      color: keyColors[Math.floor(rand() * keyColors.length)],
      x: homeX + Math.cos(keyAngle) * keyR,
      y: homeY + Math.sin(keyAngle) * keyR
    };

    const lairAngle = island.dockAngle + Math.PI + (rand() - 0.5) * 0.6;
    const lairR = getIslandRadiusAtAngle(island, lairAngle) * 0.42;
    const lx = homeX + Math.cos(lairAngle) * lairR;
    const ly = homeY + Math.sin(lairAngle) * lairR;
    const elements = biome.id === 'glacier' ? ['frost'] : biome.id === 'mushroom' ? ['emerald', 'storm'] : ['fire', 'storm', 'emerald'];
    const element = elements[Math.floor(rand() * elements.length)];
    const dragonTitles = {
      fire: ['Colchian Drakon', 'Etna Pyro-Wyrm', 'Chimaera Flame', 'Typhon-Spawn'],
      frost: ['Boreas Ice-Drakon', 'Thracian Frost-Wyrm', 'Hyperborean Drake', 'Rime-Hydra'],
      emerald: ['Lernaean Hydra', 'Nemean Wyrm', 'Gorgon-Scale', 'Cretan Drakon'],
      storm: ['Aegean Storm-Wyrm', 'Olympus Bolt-Drakon', 'Thunder Chimaera', 'Harpy-Drake']
    };
    const dNames = dragonTitles[element];
    const dName = `${dNames[Math.floor(rand() * dNames.length)]} (Lv.${dangerLevel})`;
    const keysRequired = sizeClass === 'mythic' ? 2 : sizeClass === 'grand' ? 2 : 1;

    island.lair = {
      id: `${island.id}_lair`,
      islandId: island.id,
      name: `${name} Monster Lair`,
      keysRequired,
      x: lx,
      y: ly,
      dragon: {
        id: `${island.id}_dragon`,
        name: dName,
        element,
        maxHp: 6 + dangerLevel * 3,
        speed: 112 + dangerLevel * 12,
        fireRate: Math.max(1.2, 2.35 - dangerLevel * 0.22),
        spreadShot: dangerLevel >= 3,
        dashAttack: dangerLevel >= 2,
        acornReward: 3 + dangerLevel * 2,
        homeX: lx,
        homeY: ly
      }
    };
  }

  // Treasures scale with island size! (1 on small, 2 on medium/grand, 3 on mythic!)
  const treasureCount = sizeClass === 'mythic' ? 3 : sizeClass === 'small' ? 1 : 2;
  for (let ti = 0; ti < treasureCount; ti++) {
    const tAngle = (ti * 2.1 + 0.3) + (rand() - 0.5) * 0.7;
    const maxR = getIslandRadiusAtAngle(island, tAngle) * 0.56;
    const tDist = 48 + rand() * Math.max(40, maxR - 48);
    const [icon, tName, story] = ISLAND_TREASURE_NAMES[Math.floor(rand() * ISLAND_TREASURE_NAMES.length)];
    island.treasures.push({
      id: `${island.id}_tr_${ti}`,
      islandId: island.id,
      name: tName,
      icon,
      story,
      method: ti === 0 ? 'dig' : 'chest',
      x: homeX + Math.cos(tAngle) * tDist,
      y: homeY + Math.sin(tAngle) * tDist
    });
  }

  if (isStarterIsland || rand() < 0.55) {
    const friend = ISLAND_FRIENDS[Math.floor(rand() * ISLAND_FRIENDS.length)];
    const npcAngle = island.dockAngle + 0.36;
    const npcR = getIslandRadiusAtAngle(island, npcAngle) * 0.68;
    island.npc = {
      id: `${island.id}_npc`,
      ...friend,
      x: homeX + Math.cos(npcAngle) * npcR,
      y: homeY + Math.sin(npcAngle) * npcR,
      islandName: name
    };
  }

  const acornCount = sizeClass === 'mythic' ? 8 : sizeClass === 'grand' ? 6 : 4 + Math.floor(rand() * 2);
  for (let ai = 0; ai < acornCount; ai++) {
    const aAngle = (ai / acornCount) * Math.PI * 2 + rand() * 0.45;
    const aR = getIslandRadiusAtAngle(island, aAngle) * (0.35 + rand() * 0.42);
    island.acorns.push({
      id: `${island.id}_ac_${ai}`,
      x: homeX + Math.cos(aAngle) * aR,
      y: homeY + Math.sin(aAngle) * aR
    });
  }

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
    if (island.hasRuins && Math.hypot(px - homeX, py - homeY) < 72) return false;
    for (const t of island.trees) {
      if (Math.hypot(px - t.x, py - t.y) < pad) return false;
    }
    return true;
  };

  const treeTarget = Math.floor(baseRadius / 25);
  for (let i = 0; i < treeTarget * 4 && island.trees.length < treeTarget; i++) {
    const a = rand() * Math.PI * 2;
    const rLimit = getIslandRadiusAtAngle(island, a) - 46;
    if (rLimit < 45) continue;
    const d = 30 + rand() * (rLimit - 30);
    const tx = homeX + Math.cos(a) * d;
    const ty = homeY + Math.sin(a) * d;
    if (!isClearOnIsland(tx, ty, 58)) continue;
    let kind = biome.treeKind;
    if (biome.id === 'glacier' && rand() < 0.45) kind = 'ice_crystal';
    if (biome.id === 'tropical' && rand() < 0.25) kind = 'oak';
    island.trees.push({ x: tx, y: ty, kind, scale: 0.85 + rand() * 0.4, radius: 17 });
  }

  const rockTarget = 3 + Math.floor(rand() * 4);
  for (let i = 0; i < 20 && island.rocks.length < rockTarget; i++) {
    const a = rand() * Math.PI * 2;
    const rLimit = getIslandRadiusAtAngle(island, a) - 36;
    if (rLimit < 40) continue;
    const d = 35 + rand() * (rLimit - 35);
    const rx = homeX + Math.cos(a) * d;
    const ry = homeY + Math.sin(a) * d;
    if (!isClearOnIsland(rx, ry, 44)) continue;
    island.rocks.push({ x: rx, y: ry, r: 13 + rand() * 11, snowy: biome.id === 'glacier', mossy: biome.id !== 'glacier' });
  }

  for (let i = 0; i < 22; i++) {
    const a = rand() * Math.PI * 2;
    const rLimit = getIslandRadiusAtAngle(island, a) - 22;
    const d = rand() * Math.max(20, rLimit);
    island.decor.push({
      x: homeX + Math.cos(a) * d,
      y: homeY + Math.sin(a) * d,
      kind: biome.decorKind,
      color: ['#ffd166', '#ff7aa2', '#9be5ff', '#fff3b0', '#c792ea'][Math.floor(rand() * 5)],
      size: 0.75 + rand() * 0.55
    });
  }

  sectorCache.set(key, island);
  updateIslandLiveTransform(island, time);
  return island;
}

// ==================== MOVING SMALLER ISLANDS (CRUSHING SKERRIES) & WHIRLPOOLS ====================
// Every ocean sector spawns a pair of Moving Mini-Islands ("Clashing Isles") in the sea lanes!
// If the Dawn Treader gets pinched/stuck between two moving smaller islands, SHIPWRECK (Game Over)!
// Generate 2-3 fierce patrolling Sea Serpents in EVERY ocean sector (infinite oceans full of serpents!)
const serpentSectorCache = new Map();

export function getSeaSerpentsInSector(sx, sy) {
  if (isMainlandSector(sx, sy)) return [];
  const key = `${sx},${sy}`;
  if (serpentSectorCache.has(key)) return serpentSectorCache.get(key);

  const seed = hashCoords(sx * 43 + 11, sy * 59 + 23);
  const rand = mulberry32(seed);
  const list = [];

  const mainIsl = getIslandInSector(sx, sy, 0);
  const distFromPier = Math.hypot((sx + 0.5) * SECTOR_SIZE - 3415, (sy + 0.5) * SECTOR_SIZE - 1848);
  const tier = Math.max(1, Math.min(5, Math.floor(distFromPier / 1450) + 1));
  const count = sx === 3 && sy === 1 ? 3 : 2 + (rand() < 0.65 ? 1 : 0);

  const types = [
    { element: 'emerald', names: ['Lernaean Sea-Hydra', 'Cetus Reef-Serpent', 'Aegean Sea-Viper', 'Triton Coil-Wyrm'] },
    { element: 'frost', names: ['Boreas Sea-Wyrm', 'Northern Cetus', 'Frost-Crest Serpent', 'Thracian Leviathan'] },
    { element: 'storm', names: ["Scylla's Storm-Serpent", "Poseidon's Bolt-Wyrm", 'Abyssal Kraken-Coil', 'Cyclades Sea-Serpent'] },
    { element: 'fire', names: ['Etna Magma-Serpent', 'Volcanic Cetus', 'Typhon Sea-Drake', 'Ember Leviathan'] }
  ];

  for (let i = 0; i < count; i++) {
    let hx = 0;
    let hy = 0;
    let placed = false;

    for (let attempt = 0; attempt < 18; attempt++) {
      // Starter sector (sx=3, sy=1): put 1 right north/south of the moving-island channel so danger starts immediately,
      // while keeping a clean 260px safe harbor right at Dawn Treader Pier (3415, 1848)!
      if (sx === 3 && sy === 1 && i === 0 && attempt === 0) {
        hx = 3820;
        hy = 1520;
      } else if (sx === 3 && sy === 1 && i === 1 && attempt === 0) {
        hx = 3860;
        hy = 2190;
      } else {
        hx = sx * SECTOR_SIZE + 160 + rand() * (SECTOR_SIZE - 320);
        hy = sy * SECTOR_SIZE + 160 + rand() * (SECTOR_SIZE - 320);
      }

      if (Math.hypot(hx - 3415, hy - 1848) < 280) continue; // Keep pier boarding spot fair
      if (mainIsl && Math.hypot(hx - mainIsl.homeX, hy - mainIsl.homeY) < mainIsl.maxRadius + 150) continue;
      if (LEGENDARY_ISLANDS.some(leg => Math.hypot(hx - leg.cx, hy - leg.cy) < leg.maxRadius + 130)) continue;
      if (list.some(other => Math.hypot(hx - other.homeX, hy - other.homeY) < 280)) continue;
      placed = true;
      break;
    }

    if (!placed) continue;

    const tp = types[Math.floor(rand() * types.length)];
    const baseName = tp.names[Math.floor(rand() * tp.names.length)];
    const isAlpha = tier >= 3 && i === 0;

    list.push({
      id: `srp_${sx}_${sy}_${i}`,
      name: isAlpha ? `${baseName} Alpha (Lv.${tier})` : `${baseName} (Lv.${tier})`,
      element: tp.element,
      homeX: hx,
      homeY: hy,
      maxHp: (isAlpha ? 10 : 7) + tier * 2,
      speed: 126 + tier * 10,
      fireRate: Math.max(1.15, 2.05 - tier * 0.16),
      spreadShot: tier >= 2 || isAlpha,
      lungeAttack: true,
      isAlpha,
      acornReward: (isAlpha ? 5 : 3) + tier
    });
  }

  serpentSectorCache.set(key, list);
  return list;
}

export function getSeaSerpentsInRect(minX, minY, maxX, maxY) {
  const pad = 420;
  const sxMin = Math.floor((minX - pad) / SECTOR_SIZE);
  const sxMax = Math.floor((maxX + pad) / SECTOR_SIZE);
  const syMin = Math.floor((minY - pad) / SECTOR_SIZE);
  const syMax = Math.floor((maxY + pad) / SECTOR_SIZE);

  const res = [];
  // Include our 5 named guardian serpents near the Legendary Islands
  for (const sp of SEA_SERPENTS) {
    if (sp.homeX >= minX - pad && sp.homeX <= maxX + pad && sp.homeY >= minY - pad && sp.homeY <= maxY + pad) {
      res.push(sp);
    }
  }
  for (let sx = sxMin; sx <= sxMax; sx++) {
    for (let sy = syMin; sy <= syMax; sy++) {
      for (const sp of getSeaSerpentsInSector(sx, sy)) {
        if (sp.homeX >= minX - pad && sp.homeX <= maxX + pad && sp.homeY >= minY - pad && sp.homeY <= maxY + pad) {
          res.push(sp);
        }
      }
    }
  }
  return res;
}

// Generate 2-3 fierce patrolling Sea Serpents in every ocean sector (already defined above)
export function getSeaHazardsInSector(sx, sy) {
  if (isMainlandSector(sx, sy)) return { movers: [], whirlpools: [] };
  const key = `${sx},${sy}`;
  if (hazardCache.has(key)) return hazardCache.get(key);

  const seed = hashCoords(sx * 19 + 7, sy * 31 + 13);
  const rand = mulberry32(seed);
  const movers = [];
  const whirlpools = [];

  // Place a signature pair of THE CLASHING ROCKS (Symplegades) in the channel entering this sector!
  // For the starter sea lane (sx=3, sy=1), put the iconic Symplegades Clashing Rocks right outside The Argo Pier!
  const isStarterChannel = sx === 3 && sy === 1;
  const pairCx = isStarterChannel ? 3725 : sx * SECTOR_SIZE + 260 + rand() * (SECTOR_SIZE - 520);
  const pairCy = isStarterChannel ? 1845 : sy * SECTOR_SIZE + 260 + rand() * (SECTOR_SIZE - 520);

  // Avoid spawning Clashing Rocks or whirlpools on top of our 5 Legendary Big Greek Islands!
  const overlapsLegendary = (px, py, pad = 210) =>
    LEGENDARY_ISLANDS.some(leg => Math.hypot(px - leg.cx, py - leg.cy) < leg.maxRadius + pad);

  const mainIsl = getIslandInSector(sx, sy, 0);
  const clearOfMain =
    (!mainIsl || Math.hypot(pairCx - mainIsl.homeX, pairCy - mainIsl.homeY) > mainIsl.baseRadius + 160) &&
    !overlapsLegendary(pairCx, pairCy, 230);

  if (clearOfMain || isStarterChannel) {
    const axisAngle = isStarterChannel ? Math.PI / 2 : rand() * Math.PI;
    const speed = isStarterChannel ? 1.25 : 1.05 + rand() * 0.65;
    const phase = isStarterChannel ? 0.6 : rand() * Math.PI * 2;
    const radiusA = isStarterChannel ? 74 : 68 + rand() * 28;
    const radiusB = isStarterChannel ? 74 : 68 + rand() * 28;
    // Gap oscillates from wide open (~280px gap) down to tight crush (~8px gap — crushes The Argo!)
    const minSep = radiusA + radiusB + 8;
    const maxSep = radiusA + radiusB + 280;

    movers.push({
      id: `mv_${sx}_${sy}_a`,
      pairId: `pair_${sx}_${sy}`,
      isClashingRock: true,
      isStarterClashing: isStarterChannel,
      cx: pairCx,
      cy: pairCy,
      axisAngle,
      side: -1,
      minSep,
      maxSep,
      speed,
      phase,
      radius: radiusA,
      color: '#475569',
      sand: '#94a3b8',
      x: pairCx,
      y: pairCy,
      vx: 0,
      vy: 0
    });
    movers.push({
      id: `mv_${sx}_${sy}_b`,
      pairId: `pair_${sx}_${sy}`,
      isClashingRock: true,
      isStarterClashing: isStarterChannel,
      cx: pairCx,
      cy: pairCy,
      axisAngle,
      side: 1,
      minSep,
      maxSep,
      speed,
      phase,
      radius: radiusB,
      color: '#3f4b5b',
      sand: '#94a3b8',
      x: pairCx,
      y: pairCy,
      vx: 0,
      vy: 0
    });
  }

  // Also add an Ocean Whirlpool in ~65% of open ocean sectors (not right at starter pier)
  if (!isStarterChannel && rand() < 0.68) {
    const wx = sx * SECTOR_SIZE + 260 + rand() * (SECTOR_SIZE - 520);
    const wy = sy * SECTOR_SIZE + 260 + rand() * (SECTOR_SIZE - 520);
    if (!mainIsl || Math.hypot(wx - mainIsl.homeX, wy - mainIsl.homeY) > mainIsl.baseRadius + 240) {
      whirlpools.push({
        id: `wp_${sx}_${sy}`,
        x: wx,
        y: wy,
        radius: 125 + rand() * 40,
        spinDir: rand() < 0.5 ? 1 : -1
      });
    }
  }

  const res = { movers, whirlpools };
  hazardCache.set(key, res);
  return res;
}

export function getSeaHazardsInRect(minX, minY, maxX, maxY, time) {
  const pad = 420;
  const sxMin = Math.floor((minX - pad) / SECTOR_SIZE);
  const sxMax = Math.floor((maxX + pad) / SECTOR_SIZE);
  const syMin = Math.floor((minY - pad) / SECTOR_SIZE);
  const syMax = Math.floor((maxY + pad) / SECTOR_SIZE);

  const movers = [];
  const whirlpools = [];

  for (let sx = sxMin; sx <= sxMax; sx++) {
    for (let sy = syMin; sy <= syMax; sy++) {
      const h = getSeaHazardsInSector(sx, sy);
      for (const m of h.movers) {
        const wave = 0.5 - 0.5 * Math.cos(time * m.speed + m.phase); // 0 = closest (pinch!), 1 = widest open
        const dWave = 0.5 * Math.sin(time * m.speed + m.phase) * m.speed;
        const halfSep = (m.minSep + (m.maxSep - m.minSep) * wave) * 0.5;
        const speedScalar = ((m.maxSep - m.minSep) * dWave) * 0.5 * m.side;
        m.x = m.cx + Math.cos(m.axisAngle) * halfSep * m.side;
        m.y = m.cy + Math.sin(m.axisAngle) * halfSep * m.side;
        m.vx = Math.cos(m.axisAngle) * speedScalar;
        m.vy = Math.sin(m.axisAngle) * speedScalar;
        m.closing = dWave < -0.05;
        if (m.x + m.radius >= minX - 180 && m.x - m.radius <= maxX + 180 && m.y + m.radius >= minY - 180 && m.y - m.radius <= maxY + 180) {
          movers.push(m);
        }
      }
      for (const wp of h.whirlpools) {
        if (wp.x + wp.radius >= minX - 160 && wp.x - wp.radius <= maxX + 160 && wp.y + wp.radius >= minY - 160 && wp.y - wp.radius <= maxY + 160) {
          whirlpools.push(wp);
        }
      }
    }
  }
  return { movers, whirlpools };
}

export function getIslandsInRect(minX, minY, maxX, maxY, time = 0) {
  const pad = 540;
  const sxMin = Math.floor((minX - pad) / SECTOR_SIZE);
  const sxMax = Math.floor((maxX + pad) / SECTOR_SIZE);
  const syMin = Math.floor((minY - pad) / SECTOR_SIZE);
  const syMax = Math.floor((maxY + pad) / SECTOR_SIZE);

  const list = [];
  for (let sx = sxMin; sx <= sxMax; sx++) {
    for (let sy = syMin; sy <= syMax; sy++) {
      const isl = getIslandInSector(sx, sy, time);
      if (!isl) continue;
      if (
        isl.cx + isl.maxRadius >= minX - 180 &&
        isl.cx - isl.maxRadius <= maxX + 180 &&
        isl.cy + isl.maxRadius >= minY - 180 &&
        isl.cy - isl.maxRadius <= maxY + 180
      ) {
        list.push(isl);
      }
    }
  }
  // Include our 5 Legendary Big Magic Narnia Islands in rect queries!
  for (const leg of LEGENDARY_ISLANDS) {
    if (
      leg.cx + leg.maxRadius >= minX - 200 &&
      leg.cx - leg.maxRadius <= maxX + 200 &&
      leg.cy + leg.maxRadius >= minY - 200 &&
      leg.cy - leg.maxRadius <= maxY + 200
    ) {
      list.push(leg);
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

export function getIslandAtPoint(x, y, radiusOffset = 0, time = 0) {
  for (const leg of LEGENDARY_ISLANDS) {
    if (isPointOnIsland(leg, x, y, radiusOffset) || isPointOnIslandDock(leg, x, y, 6)) {
      return leg;
    }
  }
  const sx = Math.floor(x / SECTOR_SIZE);
  const sy = Math.floor(y / SECTOR_SIZE);
  for (let ox = -1; ox <= 1; ox++) {
    for (let oy = -1; oy <= 1; oy++) {
      const isl = getIslandInSector(sx + ox, sy + oy, time);
      if (!isl) continue;
      if (isPointOnIsland(isl, x, y, radiusOffset) || isPointOnIslandDock(isl, x, y, 6)) {
        return isl;
      }
    }
  }
  return null;
}

export function getIslandById(id, time = 0) {
  const leg = LEGENDARY_ISLANDS.find(l => l.id === id);
  if (leg) return leg;
  const m = /^isl_(-?\d+)_(-?\d+)$/.exec(id);
  if (!m) return null;
  return getIslandInSector(parseInt(m[1], 10), parseInt(m[2], 10), time);
}

export function findNearestUndiscoveredIsland(x, y, discoveredIds, totalTreasures = 0, time = 0) {
  const sx = Math.floor(x / SECTOR_SIZE);
  const sy = Math.floor(y / SECTOR_SIZE);
  let best = null;
  let bestD = Infinity;
  for (let ring = 0; ring <= 4; ring++) {
    for (let ox = -ring; ox <= ring; ox++) {
      for (let oy = -ring; oy <= ring; oy++) {
        const isl = getIslandInSector(sx + ox, sy + oy, time);
        if (!isl || discoveredIds.includes(isl.id)) continue;
        // Prefer islands the player has enough treasures to unlock!
        const unlockedBonus = totalTreasures >= isl.requiredTreasures ? 0 : 2500;
        const d = Math.hypot(isl.cx - x, isl.cy - y) + unlockedBonus;
        if (d < bestD) { bestD = d; best = isl; }
      }
    }
    if (best) return best;
  }
  return best;
}
