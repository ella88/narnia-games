// 5 Handcrafted Iconic BIG Greek Mythology Magic Islands in the Aegean Sea!
// Inspired by the Odyssey & Argonauts — each with unique Olympian Magic, puzzles, and mythic boss battles!

export const LEGENDARY_ISLANDS = [
  {
    id: 'leg_magician',
    name: "Circe's Island (Aeaea)",
    subtitle: "Sorceress's Arcane Isle • Mirror Portals & Spell Runes",
    icon: '🔮',
    requiredTreasures: 2,
    sizeLabel: 'Mythic Magic Isle',
    biome: { id: 'mushroom', label: 'Enchanted Aeaea Glade', sandColor: '#e8d7b0', grassColor: '#568d79', mapColor: '#c7e3dc' },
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
      { id: 'mp_a', x: 4720, y: 920, targetX: 5165, targetY: 750, color: '#38bdf8', label: 'Aegean Mirror Portal' },
      { id: 'mp_b', x: 5165, y: 750, targetX: 4720, targetY: 920, color: '#a855f7', label: 'Return Mirror Portal' }
    ],
    magicRunes: [
      { id: 'mr_1', x: 4840, y: 660, color: '#38bdf8', label: 'Rune I' },
      { id: 'mr_2', x: 5060, y: 1040, color: '#c084fc', label: 'Rune II' },
      { id: 'mr_3', x: 5190, y: 890, color: '#fde047', label: 'Rune III' }
    ],
    key: { id: 'leg_magician_key', name: "Circe's Arcane Key", color: '#c084fc', x: 5230, y: 690 },
    lair: {
      id: 'leg_magician_lair',
      islandId: 'leg_magician',
      name: "Sanctum of the Chimaera",
      keysRequired: 1,
      x: 4970,
      y: 830,
      dragon: {
        id: 'dragon_coriakin_wyrm',
        name: 'Chimaera of Aeaea',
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
        name: "Circe's Spellbook",
        icon: '📖',
        method: 'chest',
        requiresRunes: true,
        story: 'Scrolls of shimmering Olympian magic that undo enchantments and reveal hidden sea-paths!',
        x: 5040,
        y: 650
      },
      {
        id: 'leg_magician_tr_2',
        islandId: 'leg_magician',
        name: 'Moly Herb Crystal',
        icon: '🔮',
        method: 'dig',
        story: 'Hermes’s sacred protective charm that shields Greek heroes from Circe’s spells.',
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
      name: 'Circe',
      title: 'Sorceress of Aeaea',
      sprite: 'centaur',
      x: 4655,
      y: 935,
      legendaryHint: 'Step into my glowing Mirror Portals to warp across Aeaea, activate all 3 Spell Runes to unlock my Spellbook, and beware the Chimaera’s teleport lightning!'
    }
  },
  {
    id: 'leg_dragon_isle',
    name: 'Mount Etna (Volcano Isle)',
    subtitle: "Forge of Typhon • Lava Geysers & Twin Drakons",
    icon: '🔥',
    requiredTreasures: 3,
    sizeLabel: 'Legendary Volcano Isle',
    biome: { id: 'amber', label: 'Volcanic Forge Cliffs', sandColor: '#e6b87c', grassColor: '#9b7c4f', mapColor: '#f0cfa4' },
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
    extraKey: { id: 'leg_dragon_key_2', name: 'Typhon Ruby Key', color: '#ef4444', x: 5280, y: 2890 },
    lair: {
      id: 'leg_dragon_lair',
      islandId: 'leg_dragon_isle',
      name: 'Twin-Drakon Volcanic Citadel',
      keysRequired: 2,
      x: 5080,
      y: 2630,
      dragon: {
        id: 'dragon_emberjaw',
        name: "Typhon's Emberjaw",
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
        name: 'Pyrodrakon the Flame Twin',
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
        name: 'Golden Fleece Armband',
        icon: '💍',
        method: 'chest',
        story: 'A gleaming Colchian armring forged beside the fire-breathing bulls of Aeetes!',
        x: 5290,
        y: 2510
      },
      {
        id: 'leg_dragon_tr_2',
        islandId: 'leg_dragon_isle',
        name: 'Heartfire Ruby of Etna',
        icon: '💎',
        method: 'dig',
        story: 'A blazing gem hammered in the deep volcano forge beneath Mount Etna.',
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
      name: 'Orpheus',
      title: 'Argonaut Bard',
      sprite: 'faun',
      x: 4700,
      y: 2610,
      legendaryHint: 'Watch your sandals! Volcanic fire geysers erupt across Mount Etna — find BOTH flame keys to unlock the Volcanic Citadel and battle the TWIN DRAKONS!'
    }
  },
  {
    id: 'leg_goldwater',
    name: 'Island of King Midas',
    subtitle: 'Golden River Pactolus • Midas Pool & Helios Sun Pillars',
    icon: '🌊',
    requiredTreasures: 4,
    sizeLabel: 'Mythic Gold Isle',
    biome: { id: 'meadow', label: 'Gilded Pactolus Valley', sandColor: '#f5dc93', grassColor: '#76b865', mapColor: '#f5e7ad' },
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
      { id: 'sp_1', x: 5720, y: 1580, label: 'West Helios Pillar' },
      { id: 'sp_2', x: 6080, y: 1580, label: 'East Helios Pillar' },
      { id: 'sp_3', x: 5900, y: 1965, label: 'South Helios Pillar' }
    ],
    key: { id: 'leg_gold_key', name: 'Midas Golden Key', color: '#facc15', x: 6200, y: 1740 },
    lair: {
      id: 'leg_gold_lair',
      islandId: 'leg_goldwater',
      name: 'Vault of Ladon the Golden Drakon',
      keysRequired: 1,
      x: 6100,
      y: 1900,
      dragon: {
        id: 'dragon_aurum',
        name: 'Ladon the Golden Drakon',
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
        name: 'Chalice of King Midas',
        icon: '🏆',
        method: 'chest',
        requiresSunPillars: true,
        story: 'Unlocked by striking all 3 enchanted Helios Sun Pillars before their golden rays fade!',
        x: 5900,
        y: 1505
      },
      {
        id: 'leg_gold_tr_2',
        islandId: 'leg_goldwater',
        name: 'Diadem of Helios',
        icon: '👑',
        method: 'dig',
        story: 'Forged from pure sunlight shimmering over the golden river Pactolus.',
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
      name: "King Midas's Herald",
      title: 'Keeper of the Golden Pool',
      sprite: 'beaver',
      x: 5575,
      y: 1735,
      legendaryHint: 'Careful! The Golden Pool in the center slows your feet with Midas magic! Strike all 3 Helios Sun Pillars with your Sword [F] or Thunderbolt [1] quickly to unlock the Chalice of King Midas!'
    }
  },
  {
    id: 'leg_dark_island',
    name: 'Isle of Tartarus',
    subtitle: 'Shadow Realm of Hades • Light 4 Stygian Starlight Beacons!',
    icon: '🌑',
    requiredTreasures: 6,
    sizeLabel: 'Mythic Shadow Isle',
    biome: { id: 'glacier', label: 'Stygian Shadow Crags', sandColor: '#6d7187', grassColor: '#363952', mapColor: '#8d8ca8' },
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
    key: { id: 'leg_dark_key', name: 'Stygian Starlight Key', color: '#e0f2fe', x: 6740, y: 780 },
    lair: {
      id: 'leg_dark_lair',
      islandId: 'leg_dark_island',
      name: 'Abyss of the Cerberus-Wyrm',
      keysRequired: 1,
      x: 6480,
      y: 780,
      dragon: {
        id: 'dragon_nyx',
        name: 'Cerberus-Wyrm of Hades',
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
        name: 'Winged Feather of Hermes',
        icon: '🪶',
        method: 'chest',
        requiresBeacons: true,
        story: 'A radiant messenger feather from Mount Olympus that banishes all mists of the Underworld!',
        x: 6480,
        y: 525
      },
      {
        id: 'leg_dark_tr_2',
        islandId: 'leg_dark_island',
        name: 'Lantern of Persephone',
        icon: '🌟',
        method: 'dig',
        story: 'Glows with springtime starlight even in the deepest shadows of Tartarus.',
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
      name: "Charon's Guide",
      title: 'Ferryman of the Styx',
      sprite: 'badger',
      x: 6125,
      y: 825,
      legendaryHint: 'Courage, hero! Living shadows of Tartarus blanket this isle — press SPACE at all 4 Starlight Beacons to banish the mist, then challenge the Cerberus-Wyrm of Hades!'
    }
  },
  {
    id: 'leg_ramandu',
    name: 'Garden of the Hesperides',
    subtitle: "Golden Apple Sanctum • Python, Celestial Dragon King",
    icon: '⭐',
    requiredTreasures: 8,
    sizeLabel: 'Mythic Olympian Isle',
    biome: { id: 'meadow', label: 'Hesperides Starlight Gardens', sandColor: '#fae8b6', grassColor: '#5da68a', mapColor: '#f7ebb9' },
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
      { id: 'rp_a', x: 6735, y: 1640, targetX: 7295, targetY: 1640, color: '#fde047', label: 'Helios Gate East' },
      { id: 'rp_b', x: 7295, y: 1640, targetX: 6735, targetY: 1640, color: '#38bdf8', label: 'Helios Gate West' },
      { id: 'rp_c', x: 6735, y: 2060, targetX: 7295, targetY: 2060, color: '#f472b6', label: 'Selene Gate East' },
      { id: 'rp_d', x: 7295, y: 2060, targetX: 6735, targetY: 2060, color: '#34d399', label: 'Selene Gate West' }
    ],
    geysers: [
      { x: 6910, y: 1710, period: 3.1, offset: 0.4, radius: 48 },
      { x: 7130, y: 1710, period: 3.1, offset: 1.4, radius: 48 },
      { x: 6910, y: 1990, period: 3.1, offset: 2.2, radius: 48 },
      { x: 7130, y: 1990, period: 3.1, offset: 0.9, radius: 48 }
    ],
    key: { id: 'leg_ram_key_1', name: 'Helios Dawn Key', color: '#fde047', x: 7340, y: 1580 },
    extraKey: { id: 'leg_ram_key_2', name: 'Selene Dusk Key', color: '#f472b6', x: 7340, y: 2110 },
    lair: {
      id: 'leg_ramandu_lair',
      islandId: 'leg_ramandu',
      name: "Sanctum of Python, Dragon King",
      keysRequired: 2,
      x: 7020,
      y: 1850,
      dragon: {
        id: 'dragon_aurelius',
        name: 'Python, Celestial Dragon King',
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
        name: 'Golden Apple of the Hesperides',
        icon: '🍎',
        method: 'chest',
        story: 'The legendary golden fruit of Olympus, bestowed upon champions who conquer the far Aegean!',
        x: 7020,
        y: 1500
      },
      {
        id: 'leg_ram_tr_2',
        islandId: 'leg_ramandu',
        name: 'Nectar of Olympus',
        icon: '🧪',
        method: 'dig',
        story: 'A gleaming chalice of golden nectar guarded by the daughters of Atlas.',
        x: 7020,
        y: 2210
      },
      {
        id: 'leg_ram_tr_3',
        islandId: 'leg_ramandu',
        name: 'Harpe Blade of Perseus',
        icon: '🗡️',
        method: 'dig',
        story: 'The diamond-edged curved sword gifted by Zeus and Hermes to Perseus.',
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
      name: 'Apollo',
      title: 'Olympian God of Light',
      sprite: 'lion',
      x: 6655,
      y: 1850,
      legendaryHint: 'Welcome to the Garden of the Hesperides! Use the 4 Star-Gates to zip across the garden, collect BOTH Celestial Keys, and face Python, Celestial Dragon King! (Unlock Helios Solar Meteor [4] & Ambrosia Heal [5] first!)'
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
