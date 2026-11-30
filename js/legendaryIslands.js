// 5 Handcrafted Iconic BIG Narnia Magic Islands in the Great Eastern Sea!
// Inspired by The Voyage of the Dawn Treader — each with unique Narnian Magic, puzzles, and boss battles!

export const LEGENDARY_ISLANDS = [
  {
    id: 'leg_magician',
    name: "Magician's Island",
    subtitle: "Coriakin's Arcane Isle • Portal & Rune Magic",
    icon: '🔮',
    requiredTreasures: 2,
    sizeLabel: 'Legendary Magic Isle',
    biome: { id: 'mushroom', label: 'Arcane Star-Glade', sandColor: '#e8d7b0', grassColor: '#568d79', mapColor: '#c7e3dc' },
    cx: 4960,
    cy: 860,
    baseRadius: 430,
    maxRadius: 495,
    harmonics: [0.6, 1.4, 2.1],
    tier: 3,
    magicType: 'portals',
    dockAngle: Math.PI * 0.92,
    dock: { x: 4510, y: 965, landX: 4575, landY: 948, seaX: 4418, seaY: 988, angle: Math.PI * 0.92 },
    portals: [
      { id: 'mp_a', x: 4720, y: 920, targetX: 5165, targetY: 750, color: '#38bdf8', label: 'Blue Mirror Portal' },
      { id: 'mp_b', x: 5165, y: 750, targetX: 4720, targetY: 920, color: '#a855f7', label: 'Return Mirror Portal' }
    ],
    magicRunes: [
      { id: 'mr_1', x: 4840, y: 660, color: '#38bdf8', label: 'Rune I' },
      { id: 'mr_2', x: 5060, y: 1040, color: '#c084fc', label: 'Rune II' },
      { id: 'mr_3', x: 5190, y: 890, color: '#fde047', label: 'Rune III' }
    ],
    key: { id: 'leg_magician_key', name: "Coriakin's Arcane Key", color: '#c084fc', x: 5230, y: 690 },
    lair: {
      id: 'leg_magician_lair',
      islandId: 'leg_magician',
      name: "Coriakin's Storm Vault",
      keysRequired: 1,
      x: 4970,
      y: 830,
      dragon: {
        id: 'dragon_coriakin_wyrm',
        name: 'Aetherwing the Arcane Wyrm',
        element: 'storm',
        maxHp: 16,
        speed: 142,
        fireRate: 1.55,
        spreadShot: true,
        dashAttack: true,
        ringAttack: true,
        blinkMagic: true,
        acornReward: 9,
        homeX: 4970,
        homeY: 830
      }
    },
    treasures: [
      {
        id: 'leg_magician_tr_1',
        islandId: 'leg_magician',
        name: "Coriakin's Spellbook",
        icon: '📖',
        method: 'chest',
        requiresRunes: true,
        story: 'Illuminated with living star-ink that reveals invisible Dufflepuds and hidden secrets!',
        x: 5040,
        y: 650
      },
      {
        id: 'leg_magician_tr_2',
        islandId: 'leg_magician',
        name: 'Orb of Shifting Mirrors',
        icon: '🔮',
        method: 'dig',
        story: 'A crystal sphere that shimmers with reflections of faraway Narnian skies.',
        x: 4780,
        y: 1080
      }
    ],
    acorns: [
      { id: 'leg_mag_a1', x: 4680, y: 780 },
      { id: 'leg_mag_a2', x: 4900, y: 580 },
      { id: 'leg_mag_a3', x: 5180, y: 980 },
      { id: 'leg_mag_a4', x: 4860, y: 1120 },
      { id: 'leg_mag_a5', x: 5260, y: 820 },
      { id: 'leg_mag_a6', x: 4750, y: 690 }
    ],
    npc: {
      id: 'npc_coriakin',
      name: 'Coriakin',
      title: 'Star Magician',
      sprite: 'centaur',
      x: 4655,
      y: 935,
      legendaryHint: 'Step into my glowing Mirror Portals to warp across the isle, activate all 3 Arcane Runes to unlock my Spellbook, and beware Aetherwing’s teleport lightning!'
    }
  },
  {
    id: 'leg_dragon_isle',
    name: 'Dragon Island',
    subtitle: "Eustace's Hoard Peak • Lava Geysers & Twin Dragons",
    icon: '🔥',
    requiredTreasures: 3,
    sizeLabel: 'Legendary Dragon Isle',
    biome: { id: 'amber', label: 'Volcanic Hoard Cliffs', sandColor: '#e6b87c', grassColor: '#9b7c4f', mapColor: '#f0cfa4' },
    cx: 5040,
    cy: 2660,
    baseRadius: 455,
    maxRadius: 525,
    harmonics: [1.2, 2.7, 0.5],
    tier: 4,
    magicType: 'geysers',
    dockAngle: Math.PI * 1.06,
    dock: { x: 4562, y: 2575, landX: 4632, landY: 2590, seaX: 4470, seaY: 2555, angle: Math.PI * 1.06 },
    geysers: [
      { x: 4860, y: 2540, period: 3.4, offset: 0.0, radius: 52 },
      { x: 5020, y: 2770, period: 3.4, offset: 1.1, radius: 54 },
      { x: 5190, y: 2570, period: 3.4, offset: 2.2, radius: 52 },
      { x: 4920, y: 2860, period: 3.8, offset: 1.6, radius: 48 },
      { x: 5260, y: 2760, period: 3.2, offset: 0.5, radius: 50 }
    ],
    key: { id: 'leg_dragon_key_1', name: 'Obsidian Flame Key', color: '#f97316', x: 4820, y: 2370 },
    extraKey: { id: 'leg_dragon_key_2', name: 'Ruby Hoard Key', color: '#ef4444', x: 5280, y: 2890 },
    lair: {
      id: 'leg_dragon_lair',
      islandId: 'leg_dragon_isle',
      name: 'Twin-Dragon Obsidian Citadel',
      keysRequired: 2,
      x: 5080,
      y: 2630,
      dragon: {
        id: 'dragon_emberjaw',
        name: 'Emberjaw the Crimson Tyrant',
        element: 'fire',
        maxHp: 18,
        speed: 145,
        fireRate: 1.5,
        spreadShot: true,
        dashAttack: true,
        ringAttack: true,
        acornReward: 10,
        homeX: 5040,
        homeY: 2610
      },
      twinDragon: {
        id: 'dragon_cinderwing',
        name: 'Cinderwing the Flame Twin',
        element: 'fire',
        maxHp: 13,
        speed: 152,
        fireRate: 1.75,
        spreadShot: false,
        dashAttack: true,
        acornReward: 7,
        homeX: 5150,
        homeY: 2670
      }
    },
    treasures: [
      {
        id: 'leg_dragon_tr_1',
        islandId: 'leg_dragon_isle',
        name: 'Dragon-Gold Armring',
        icon: '💍',
        method: 'chest',
        story: 'Lord Octesian’s gleaming golden armring — thankfully lifted free of any dragon curse!',
        x: 5290,
        y: 2510
      },
      {
        id: 'leg_dragon_tr_2',
        islandId: 'leg_dragon_isle',
        name: 'Heartfire Ruby',
        icon: '💎',
        method: 'dig',
        story: 'A blazing gem born in the volcanic peaks of Dragon Island.',
        x: 4870,
        y: 2945
      }
    ],
    acorns: [
      { id: 'leg_drg_a1', x: 4740, y: 2480 },
      { id: 'leg_drg_a2', x: 5010, y: 2350 },
      { id: 'leg_drg_a3', x: 5340, y: 2640 },
      { id: 'leg_drg_a4', x: 5140, y: 2940 },
      { id: 'leg_drg_a5', x: 4720, y: 2790 },
      { id: 'leg_drg_a6', x: 5220, y: 2410 },
      { id: 'leg_drg_a7', x: 4950, y: 2680 }
    ],
    npc: {
      id: 'npc_eustace_scout',
      name: 'Drinian',
      title: 'Captain of the Dawn Treader',
      sprite: 'faun',
      x: 4700,
      y: 2610,
      legendaryHint: 'Watch your boots! Volcanic fire geysers erupt across this island — find BOTH flame keys to unlock the Obsidian Citadel and battle the TWIN DRAGONS!'
    }
  },
  {
    id: 'leg_goldwater',
    name: 'Goldwater Island',
    subtitle: 'Deathwater Tarn • Midas Pool & Sun-Pillar Magic',
    icon: '🌊',
    requiredTreasures: 4,
    sizeLabel: 'Legendary Magic Isle',
    biome: { id: 'meadow', label: 'Gilded Alpine Valley', sandColor: '#f5dc93', grassColor: '#76b865', mapColor: '#f5e7ad' },
    cx: 5900,
    cy: 1750,
    baseRadius: 455,
    maxRadius: 520,
    harmonics: [2.2, 0.8, 1.7],
    tier: 4,
    magicType: 'goldpool',
    dockAngle: Math.PI,
    dock: { x: 5422, y: 1750, landX: 5492, landY: 1750, seaX: 5330, seaY: 1750, angle: Math.PI },
    goldPool: { x: 5900, y: 1750, radius: 135 },
    sunPillars: [
      { id: 'sp_1', x: 5720, y: 1580, label: 'West Sun Pillar' },
      { id: 'sp_2', x: 6080, y: 1580, label: 'East Sun Pillar' },
      { id: 'sp_3', x: 5900, y: 1965, label: 'South Sun Pillar' }
    ],
    key: { id: 'leg_gold_key', name: 'Gilded Tarn Key', color: '#facc15', x: 6200, y: 1740 },
    lair: {
      id: 'leg_gold_lair',
      islandId: 'leg_goldwater',
      name: 'Vault of the Golden Wyrm',
      keysRequired: 1,
      x: 6100,
      y: 1900,
      dragon: {
        id: 'dragon_aurum',
        name: 'Aurum the Gilded Wyrm',
        element: 'emerald',
        maxHp: 20,
        speed: 148,
        fireRate: 1.45,
        spreadShot: true,
        dashAttack: true,
        ringAttack: true,
        acornReward: 11,
        homeX: 6080,
        homeY: 1870
      }
    },
    treasures: [
      {
        id: 'leg_gold_tr_1',
        islandId: 'leg_goldwater',
        name: 'Chalice of Goldwater',
        icon: '🏆',
        method: 'chest',
        requiresSunPillars: true,
        story: 'Unlocked by striking all 3 enchanted Sun Pillars before their golden light fades!',
        x: 5900,
        y: 1505
      },
      {
        id: 'leg_gold_tr_2',
        islandId: 'leg_goldwater',
        name: 'Crown of Pure Sun-Gold',
        icon: '👑',
        method: 'dig',
        story: 'Forged from sunlight trapped above the cliffs of Goldwater Island.',
        x: 5690,
        y: 1990
      }
    ],
    acorns: [
      { id: 'leg_gld_a1', x: 5620, y: 1640 },
      { id: 'leg_gld_a2', x: 5900, y: 1410 },
      { id: 'leg_gld_a3', x: 6190, y: 1560 },
      { id: 'leg_gld_a4', x: 6210, y: 1940 },
      { id: 'leg_gld_a5', x: 5780, y: 2070 },
      { id: 'leg_gld_a6', x: 5600, y: 1880 }
    ],
    npc: {
      id: 'npc_gold_otter',
      name: 'Lord Restimar’s Otter',
      title: 'Guardian of the Tarn',
      sprite: 'beaver',
      x: 5575,
      y: 1735,
      legendaryHint: 'Careful! The Golden Pool in the center slows your boots with Midas magic! Strike all 3 Sun Pillars with your Sword [F] or Bolt [1] quickly to unlock the Chalice of Goldwater!'
    }
  },
  {
    id: 'leg_dark_island',
    name: 'The Dark Island',
    subtitle: 'Isle of Living Shadows • Light 4 Starlight Beacons!',
    icon: '🌑',
    requiredTreasures: 6,
    sizeLabel: 'Legendary Shadow Isle',
    biome: { id: 'glacier', label: 'Shadow Mist Crags', sandColor: '#6d7187', grassColor: '#363952', mapColor: '#8d8ca8' },
    cx: 6460,
    cy: 780,
    baseRadius: 465,
    maxRadius: 530,
    harmonics: [0.3, 2.5, 1.1],
    tier: 5,
    magicType: 'darkness',
    dockAngle: Math.PI * 0.96,
    dock: { x: 5975, y: 840, landX: 6045, landY: 830, seaX: 5882, seaY: 855, angle: Math.PI * 0.96 },
    beacons: [
      { id: 'dk_b1', x: 6230, y: 610, name: 'North-West Beacon' },
      { id: 'dk_b2', x: 6680, y: 580, name: 'North-East Beacon' },
      { id: 'dk_b3', x: 6720, y: 970, name: 'South-East Beacon' },
      { id: 'dk_b4', x: 6260, y: 1020, name: 'South-West Beacon' }
    ],
    key: { id: 'leg_dark_key', name: 'Albatross Starlight Key', color: '#e0f2fe', x: 6740, y: 780 },
    lair: {
      id: 'leg_dark_lair',
      islandId: 'leg_dark_island',
      name: 'Abyss of the Shadow Elder',
      keysRequired: 1,
      x: 6480,
      y: 780,
      dragon: {
        id: 'dragon_nyx',
        name: 'Nyx, Shadow Elder Dragon',
        element: 'storm',
        maxHp: 24,
        speed: 158,
        fireRate: 1.35,
        spreadShot: true,
        dashAttack: true,
        ringAttack: true,
        blinkMagic: true,
        acornReward: 13,
        homeX: 6480,
        homeY: 780
      }
    },
    treasures: [
      {
        id: 'leg_dark_tr_1',
        islandId: 'leg_dark_island',
        name: 'Albatross Feather of Light',
        icon: '🪶',
        method: 'chest',
        requiresBeacons: true,
        story: 'A radiant white feather from the messenger of Aslan that banishes all nightmare mists!',
        x: 6480,
        y: 525
      },
      {
        id: 'leg_dark_tr_2',
        islandId: 'leg_dark_island',
        name: 'Lantern of Dawn',
        icon: '🌟',
        method: 'dig',
        story: 'Glows with bright morning starlight even in the deepest shadow.',
        x: 6510,
        y: 1065
      }
    ],
    acorns: [
      { id: 'leg_dk_a1', x: 6150, y: 700 },
      { id: 'leg_dk_a2', x: 6420, y: 460 },
      { id: 'leg_dk_a3', x: 6780, y: 690 },
      { id: 'leg_dk_a4', x: 6680, y: 1080 },
      { id: 'leg_dk_a5', x: 6180, y: 950 },
      { id: 'leg_dk_a6', x: 6460, y: 920 },
      { id: 'leg_dk_a7', x: 6600, y: 660 }
    ],
    npc: {
      id: 'npc_rhoop',
      name: 'Lord Rhoop',
      title: 'Rescued Narnian Lord',
      sprite: 'badger',
      x: 6125,
      y: 825,
      legendaryHint: 'Courage! Living darkness covers this island — press SPACE at all 4 Starlight Beacons to banish the shadow mist, then challenge Nyx the Shadow Elder!'
    }
  },
  {
    id: 'leg_ramandu',
    name: "Ramandu's Island",
    subtitle: "Aslan's Table of Stars • Celestial Dragon King",
    icon: '⭐',
    requiredTreasures: 8,
    sizeLabel: 'Mythic Star Isle',
    biome: { id: 'meadow', label: 'Celestial Starlight Gardens', sandColor: '#fae8b6', grassColor: '#5da68a', mapColor: '#f7ebb9' },
    cx: 7020,
    cy: 1850,
    baseRadius: 485,
    maxRadius: 555,
    harmonics: [1.5, 0.4, 2.8],
    tier: 5,
    magicType: 'celestial',
    dockAngle: Math.PI,
    dock: { x: 6510, y: 1850, landX: 6582, landY: 1850, seaX: 6420, seaY: 1850, angle: Math.PI },
    portals: [
      { id: 'rp_a', x: 6735, y: 1640, targetX: 7295, targetY: 1640, color: '#fde047', label: 'Star-Gate East' },
      { id: 'rp_b', x: 7295, y: 1640, targetX: 6735, targetY: 1640, color: '#38bdf8', label: 'Star-Gate West' },
      { id: 'rp_c', x: 6735, y: 2060, targetX: 7295, targetY: 2060, color: '#f472b6', label: 'Moon-Gate East' },
      { id: 'rp_d', x: 7295, y: 2060, targetX: 6735, targetY: 2060, color: '#34d399', label: 'Moon-Gate West' }
    ],
    geysers: [
      { x: 6910, y: 1710, period: 3.1, offset: 0.4, radius: 48 },
      { x: 7130, y: 1710, period: 3.1, offset: 1.4, radius: 48 },
      { x: 6910, y: 1990, period: 3.1, offset: 2.2, radius: 48 },
      { x: 7130, y: 1990, period: 3.1, offset: 0.9, radius: 48 }
    ],
    key: { id: 'leg_ram_key_1', name: 'Morning Star Key', color: '#fde047', x: 7340, y: 1580 },
    extraKey: { id: 'leg_ram_key_2', name: 'Evening Star Key', color: '#f472b6', x: 7340, y: 2110 },
    lair: {
      id: 'leg_ramandu_lair',
      islandId: 'leg_ramandu',
      name: "Sanctum of the Celestial Dragon King",
      keysRequired: 2,
      x: 7020,
      y: 1850,
      dragon: {
        id: 'dragon_aurelius',
        name: 'Aurelius, Celestial Dragon King',
        element: 'fire',
        maxHp: 30,
        speed: 162,
        fireRate: 1.25,
        spreadShot: true,
        fiveWay: true,
        dashAttack: true,
        ringAttack: true,
        blinkMagic: true,
        acornReward: 18,
        homeX: 7020,
        homeY: 1850
      }
    },
    treasures: [
      {
        id: 'leg_ram_tr_1',
        islandId: 'leg_ramandu',
        name: 'Star-Crown of the Utter East',
        icon: '👑',
        method: 'chest',
        story: 'Woven from fire-berries of the sun, bestowed upon champions who conquer the Utter East!',
        x: 7020,
        y: 1500
      },
      {
        id: 'leg_ram_tr_2',
        islandId: 'leg_ramandu',
        name: 'Fire-Berry Elixir',
        icon: '🧪',
        method: 'dig',
        story: 'A glowing golden berry brought each dawn by the white birds of Ramandu.',
        x: 7020,
        y: 2210
      },
      {
        id: 'leg_ram_tr_3',
        islandId: 'leg_ramandu',
        name: 'Stone Knife Relic',
        icon: '🗡️',
        method: 'dig',
        story: 'An ancient artifact kept safe beside Aslan’s Table of Stars.',
        x: 7380,
        y: 1850
      }
    ],
    acorns: [
      { id: 'leg_rm_a1', x: 6680, y: 1750 },
      { id: 'leg_rm_a2', x: 6840, y: 1530 },
      { id: 'leg_rm_a3', x: 7200, y: 1530 },
      { id: 'leg_rm_a4', x: 7390, y: 1740 },
      { id: 'leg_rm_a5', x: 7390, y: 1960 },
      { id: 'leg_rm_a6', x: 7200, y: 2170 },
      { id: 'leg_rm_a7', x: 6840, y: 2170 },
      { id: 'leg_rm_a8', x: 6680, y: 1950 }
    ],
    npc: {
      id: 'npc_ramandu',
      name: 'Ramandu',
      title: 'Retired Star of Narnia',
      sprite: 'lion',
      x: 6655,
      y: 1850,
      legendaryHint: 'Welcome to the Utter East! Use the 4 Star-Gates to zip across my island, collect BOTH Star Keys, and face Aurelius, the Celestial Dragon King! (Unlock Starfall Meteor [4] & Phoenix Heal [5] first!)'
    }
  }
];

// Generate decorative trees & flowers deterministically around each Legendary Island's perimeter (never blocking magic arenas!)
export function hydrateLegendaryIslands() {
  for (const isl of LEGENDARY_ISLANDS) {
    if (isl._hydrated) continue;
    isl._hydrated = true;
    isl.isLegendary = true;
    isl.driftAmp = 0;
    isl.vx = 0;
    isl.vy = 0;
    isl.trees = [];
    isl.rocks = [];
    isl.decor = [];

    const treeKind =
      isl.id === 'leg_magician' ? 'golden_tree' :
      isl.id === 'leg_dragon_isle' ? 'pine' :
      isl.id === 'leg_dark_island' ? 'ice_crystal' :
      isl.id === 'leg_ramandu' ? 'golden_tree' : 'oak';

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.14;
      // Leave wide dock clearing on western shore
      if (Math.abs(Math.atan2(Math.sin(a - isl.dockAngle), Math.cos(a - isl.dockAngle))) < 0.32) continue;
      const r = isl.baseRadius * 0.84;
      const tx = isl.cx + Math.cos(a) * r;
      const ty = isl.cy + Math.sin(a) * r;
      isl.trees.push({ x: tx, y: ty, kind: i % 3 === 0 ? 'palm' : treeKind, scale: 1.05, radius: 17 });
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = isl.baseRadius * (0.45 + (i % 4) * 0.12);
      isl.decor.push({
        x: isl.cx + Math.cos(a) * r,
        y: isl.cy + Math.sin(a) * r,
        kind: isl.id === 'leg_magician' || isl.id === 'leg_dark_island' ? 'mushroom' : 'flower',
        color: ['#fde047', '#c084fc', '#67e8f9', '#fb7185', '#a7f3d0'][i % 5],
        size: 1.05
      });
    }
  }
  return LEGENDARY_ISLANDS;
}

export function getLegendaryIslandRadiusAtAngle(isl, angle) {
  const h = isl.harmonics;
  return (
    isl.baseRadius +
    Math.sin(angle * 2 + h[0]) * isl.baseRadius * 0.08 +
    Math.cos(angle * 3 + h[1]) * isl.baseRadius * 0.06 +
    Math.sin(angle * 5 + h[2]) * isl.baseRadius * 0.03
  );
}
