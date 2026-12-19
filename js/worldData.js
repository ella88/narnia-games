// Ancient Greece & Aegean Sea World Data
// Mainland Greece occupies 0..3600 x 0..2600, surrounded by the INFINITE Aegean Sea, Clashing Rocks & Greek Islands!
import { getIslandAtPoint, isPointOnIsland, getIslandsInRect, getSeaHazardsInRect } from './infiniteIslands.js';

export const WORLD_WIDTH = 3600;
export const WORLD_HEIGHT = 2600;
export const SHIP_START = { x: 3415, y: 1848 };

// Regions with bounds & visual theme (IDs kept intact for 100% save compatibility)
export const REGIONS = [
  {
    id: 'lantern_waste',
    name: 'Mount Olympus Slope',
    subtitle: 'Snowy Marble Peaks & Olive Pines',
    biome: 'snow',
    x: 0, y: 1200, w: 1250, h: 1400,
    labelX: 540, labelY: 1850,
    mapColor: '#e6eff3',
    description: 'High marble slopes blanketed in mountain snow, where the Eternal Olympic Flame welcomes young Greek heroes.'
  },
  {
    id: 'frozen_spire',
    name: 'Peaks of Boreas',
    subtitle: 'Icy Citadel of the North Wind',
    biome: 'ice',
    x: 0, y: 0, w: 1250, h: 1200,
    labelX: 600, labelY: 560,
    mapColor: '#d7e8f4',
    description: 'Glittering frozen pillars swept by Boreas’s winter gusts. Three unlit braziers guard Zeus’s Laurel Crown.'
  },
  {
    id: 'beavers_dam',
    name: "Hephaestus's Crossing",
    subtitle: 'River Styx Dam & Forge',
    biome: 'snow_meadow',
    x: 1250, y: 0, w: 1050, h: 1150,
    labelX: 1860, labelY: 250,
    mapColor: '#e3ecdf',
    description: 'Where mountain snow melts into golden valleys! Hephaestus’s glowing forge sits beside the timber dam.'
  },
  {
    id: 'aslan_camp',
    name: 'Oracle of Delphi',
    subtitle: "Athena's Sacred Meadow & Altar",
    biome: 'meadow',
    x: 1250, y: 1150, w: 1050, h: 1450,
    labelX: 1760, labelY: 1860,
    mapColor: '#dce8c6',
    description: 'Sunlit olive meadows, fluttering Greek banners, and the sacred marble Oracle Altar where Athena guides heroes.'
  },
  {
    id: 'whispering_woods',
    name: 'Grove of Artemis',
    subtitle: 'Enchanted Woods & Silver Lyre Chimes',
    biome: 'forest',
    x: 2300, y: 0, w: 720, h: 1250,
    labelX: 2630, labelY: 520,
    mapColor: '#cfe2bc',
    description: 'Ancient dryad olive groves and glowing shrines where Apollo’s silver chimes sing when rung in order.'
  },
  {
    id: 'beruna_fords',
    name: 'Ruins of Mycenae',
    subtitle: 'Ancient Marble Arches & Star Obelisk',
    biome: 'meadow',
    x: 2300, y: 1250, w: 720, h: 1350,
    labelX: 2620, labelY: 1900,
    mapColor: '#dde6be',
    description: 'Moss-covered Greek columns beside the sparkling river ford where Odysseus charts the constellations.'
  },
  {
    id: 'cair_paravel',
    name: 'Harbor of Iolcus',
    subtitle: 'Marble Acropolis & The Aegean Sea',
    biome: 'beach',
    x: 3020, y: 0, w: 580, h: 2600,
    labelX: 3250, labelY: 1280,
    mapColor: '#f3e5be',
    description: 'The gleaming marble Acropolis overlooking the Aegean Sea, where Jason’s legendary ship — The Argo — waits at the pier!'
  }
];

// Great River of Narnia polyline (flows from northwest icy peaks down across Beaver's Dam & Beruna Fords to the Eastern Sea)
export const RIVER_PATH = [
  { x: 1120, y: 0, width: 85 },
  { x: 1320, y: 260, width: 92 },
  { x: 1640, y: 520, width: 105 },
  { x: 1780, y: 780, width: 105 },
  { x: 2040, y: 1040, width: 100 },
  { x: 2340, y: 1290, width: 108 },
  { x: 2490, y: 1620, width: 105 },
  { x: 2680, y: 1940, width: 112 },
  { x: 2980, y: 2120, width: 130 },
  { x: 3320, y: 2180, width: 170 }
];

// Secondary stream branching south from Beaver's Dam into Lantern Waste pond
export const SOUTH_STREAM = [
  { x: 1640, y: 520, width: 52 },
  { x: 1410, y: 920, width: 55 },
  { x: 1210, y: 1290, width: 56 },
  { x: 1040, y: 1650, width: 60 },
  { x: 960, y: 2050, width: 64 },
  { x: 930, y: 2600, width: 72 }
];

// Eastern Sea shoreline x-coordinate as a function of y
export function getShorelineX(y) {
  return 3260 + Math.sin(y * 0.0045) * 65 + Math.cos(y * 0.009) * 30;
}

// Wooden Bridges & Stone Fords (walkable across water!)
export const BRIDGES = [
  { id: 'bridge_beaver_north', x: 1515, y: 420, w: 170, h: 74, angle: -0.58, name: "Beaver's Dam Bridge" },
  { id: 'bridge_central_river', x: 2195, y: 1170, w: 170, h: 76, angle: -0.68, name: 'Stone Table Crossing' },
  { id: 'bridge_beruna', x: 2560, y: 1755, w: 180, h: 82, angle: -0.45, name: 'Fords of Beruna Bridge' },
  { id: 'bridge_lantern_east', x: 1115, y: 1495, w: 130, h: 72, angle: 0.42, name: 'Lantern Creek Bridge' },
  { id: 'bridge_south_meadow', x: 970, y: 1995, w: 135, h: 72, angle: 0.14, name: 'South Pine Footbridge' },
  { id: 'bridge_spire_pass', x: 1245, y: 160, w: 155, h: 72, angle: -0.7, name: 'Frostbite Bridge' },
  { id: 'bridge_coast_south', x: 3060, y: 2145, w: 76, h: 175, angle: 0.12, name: 'Harbor Arch Bridge' }
];

// Scenic walking trails connecting every major landmark (helps navigation on the map!)
export const TRAILS = [
  // Wardrobe -> Lamp-post -> Tumnus -> Lantern Creek Bridge -> Aslan's Camp
  [
    { x: 270, y: 2180 },
    { x: 470, y: 2030 },
    { x: 670, y: 1760 },
    { x: 890, y: 1560 },
    { x: 1115, y: 1495 },
    { x: 1460, y: 1520 },
    { x: 1780, y: 1580 }
  ],
  // Lamp-post north toward Frozen Spire
  [
    { x: 470, y: 2030 },
    { x: 430, y: 1560 },
    { x: 520, y: 1090 },
    { x: 640, y: 690 }
  ],
  // Frozen Spire east across Frostbite Bridge to Beaver's Dam
  [
    { x: 640, y: 690 },
    { x: 980, y: 390 },
    { x: 1245, y: 160 },
    { x: 1515, y: 420 },
    { x: 1760, y: 540 }
  ],
  // Aslan's Camp north to Beaver's Dam & northeast to Whispering Woods
  [
    { x: 1780, y: 1580 },
    { x: 1850, y: 1140 },
    { x: 1760, y: 540 }
  ],
  // Aslan's Camp across Stone Table Crossing into Whispering Woods & Cair Paravel
  [
    { x: 1780, y: 1580 },
    { x: 2020, y: 1330 },
    { x: 2195, y: 1170 },
    { x: 2540, y: 890 },
    { x: 2660, y: 560 }
  ],
  // Whispering Woods east to Cair Paravel
  [
    { x: 2540, y: 890 },
    { x: 2880, y: 1060 },
    { x: 3110, y: 1180 }
  ],
  // Aslan's Camp southeast to Beruna Fords & Cair Paravel
  [
    { x: 1780, y: 1580 },
    { x: 2160, y: 1760 },
    { x: 2560, y: 1755 },
    { x: 2820, y: 1760 },
    { x: 3060, y: 1460 },
    { x: 3110, y: 1180 }
  ],
  // Cair Paravel down to Dawn Treader Pier
  [
    { x: 3110, y: 1180 },
    { x: 3130, y: 1660 },
    { x: 3210, y: 1850 }
  ]
];

// Major Discoverable Landmarks (IDs kept intact for 100% save compatibility!)
export const LANDMARKS = [
  {
    id: 'wardrobe',
    name: 'Temple Gate of Hermes',
    region: 'lantern_waste',
    x: 255, y: 2210,
    icon: '🏛️',
    discoveredByDefault: true,
    fastTravel: true,
    description: 'The golden-lit marble gate of Mount Olympus where your Greek mythology odyssey begins.'
  },
  {
    id: 'lamppost',
    name: 'Eternal Olympic Flame',
    region: 'lantern_waste',
    x: 470, y: 2010,
    icon: '🔥',
    discoveredByDefault: true,
    fastTravel: true,
    description: 'A sacred bronze brazier pillar burning bright in the snowy foothills of Mount Olympus.'
  },
  {
    id: 'tumnus_cave',
    name: "Chiron's Mountain Grotto",
    region: 'lantern_waste',
    x: 710, y: 1700,
    icon: '🏹',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'The warm sandstone grotto where Chiron trains young Greek heroes in maps, bows, and bravery.'
  },
  {
    id: 'beaver_lodge',
    name: "Hephaestus's Forge",
    region: 'beavers_dam',
    x: 1770, y: 520,
    icon: '⚒️',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'A roaring timber-and-stone smithy right beside the river crossing, puffing sparks into the sky.'
  },
  {
    id: 'stone_table',
    name: 'Oracle Altar of Delphi',
    region: 'aslan_camp',
    x: 1780, y: 1540,
    icon: '🦉',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'The sacred carved marble altar atop the sunlit hill where Athena blesses passing heroes.'
  },
  {
    id: 'dryad_glade',
    name: "Apollo's Lyre Glade",
    region: 'whispering_woods',
    x: 2660, y: 550,
    icon: '🔔',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'A ring of ancient silver temple chimes hanging beneath golden olive boughs.'
  },
  {
    id: 'beruna_ruins',
    name: 'Ruins of Mycenae',
    region: 'beruna_fords',
    x: 2810, y: 1840,
    icon: '🏛️',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'Moss-covered Greek marble columns and a starlight obelisk overlooking the river ford.'
  },
  {
    id: 'frozen_spire',
    name: 'Citadel of Boreas',
    region: 'frozen_spire',
    x: 630, y: 620,
    icon: '❄️',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'Glittering ice towers of the North Wind. Three unlit sacred braziers await Prometheus’s fire.'
  },
  {
    id: 'cair_paravel',
    name: 'Acropolis of Iolcus',
    region: 'cair_paravel',
    x: 3110, y: 1140,
    icon: '🏛️',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'The gleaming marble citadel overlooking the Aegean Sea.'
  },
  {
    id: 'dawn_treader',
    name: 'The Argo Harbor Pier',
    region: 'cair_paravel',
    x: 3255, y: 1850,
    icon: '⛵',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'Jason’s legendary trireme — The Argo — waiting to sail past the Clashing Rocks!'
  }
];

// Friendly Greek Gods & Mythological Heroes
export const NPCS = [
  {
    id: 'tumnus',
    name: 'Chiron',
    title: 'Wise Centaur Trainer',
    sprite: 'centaur',
    x: 560, y: 1940,
    region: 'lantern_waste',
    givesTool: 'shovel',
    revealsTreasure: 'lucy_cordial',
    linesIntro: [
      'Hail, young hero! Welcome to Mount Olympus Slope! I am Chiron, trainer of Heracles, Achilles, and Jason!',
      'Six Sacred Relics of Olympus were hidden across Ancient Greece. Take this Bronze Spade — and inspect your Sea Chart (press M)!',
      'Your first quest: Look for the Red X in the snowy pine clearing north-east of my grotto. Walk there and press SPACE to dig!'
    ],
    linesAfter: [
      'Tip for master navigators: Click anywhere on the big Map (M) to drop a golden Compass Pin, and Hermes’s guiding light will lead you!',
      'Once you uncover Asclepius’s Ambrosia Vial, cross east to visit Athena at the Oracle of Delphi!'
    ]
  },
  {
    id: 'beaver',
    name: 'Hephaestus',
    title: 'God of the Forge',
    sprite: 'beaver',
    x: 1840, y: 565,
    region: 'beavers_dam',
    givesTool: 'lantern',
    revealsTreasure: 'peter_shield',
    linesIntro: [
      'Ho there, brave traveler! Welcome to my riverside forge! I am Hephaestus, smith of the Olympian gods.',
      'Take this Flame of Prometheus! Its eternal fire melts Boreas’s enchanted ice and lights frozen temple braziers!',
      'I spotted Athena’s Aegis Shield frozen inside a frost block WEST of my crossing. Walk up to the ice chest and press SPACE to thaw it!'
    ],
    linesAfter: [
      'With Prometheus’s Flame, brave the Citadel of Boreas in the far north-west! Light all 3 Ice Braziers there to unlock Zeus’s Laurel Crown!',
      'Watch out for Boreas’s howling snow-whirlwinds — time your steps between the gusts!'
    ]
  },
  {
    id: 'aslan',
    name: 'Athena',
    title: 'Goddess of Wisdom',
    sprite: 'lion',
    x: 1780, y: 1475,
    region: 'aslan_camp',
    givesTool: 'spyglass',
    revealsTreasure: 'susan_horn',
    linesIntro: [
      'Greetings, young hero. Courage and wisdom shine bright within you — I have restored your Hearts to full!',
      'Accept Argus’s Golden Spyglass — it marks distant relics, keys, and heroes right across your parchment map!',
      'Hunt the 6 Sacred Relics of Olympus across Greece, collect Keys to slay Drakons, and sail The Argo past the Clashing Rocks into the Aegean Sea!'
    ],
    linesAfter: [
      'Remember, wise navigator: open your Sea Chart (M) anytime to Fast Travel to discovered landmarks or Greek islands!',
      'You have recovered {FOUND} of 6 Sacred Relics of Olympus. Onward — Mount Olympus cheers you on!'
    ],
    linesVictory: [
      'Glorious victory! All 6 Sacred Relics of Olympus have been restored! You are crowned Champion of the Aegean!',
      'Sail east aboard The Argo past the Clashing Rocks to conquer Circe’s Isle, Dragon Island, King Midas’s Tarn, Tartarus, and the Garden of the Hesperides!'
    ]
  },
  {
    id: 'trufflehunter',
    name: 'Pan',
    title: 'Satyr of the Groves',
    sprite: 'faun',
    x: 2510, y: 650,
    region: 'whispering_woods',
    revealsTreasure: 'susan_horn',
    linesIntro: [
      'Well met, traveler! Listen closely to the music in Artemis’s Sacred Grove...',
      'Artemis’s Silver Bow rests inside the enchanted glade nearby, sealed by 3 Silver Lyre Chimes.',
      'Ring the chimes in order from 1 (Blue), to 2 (Green), to 3 (Gold) — I’ve marked all three on your map!'
    ],
    linesAfter: [
      'Ring Lyre Chime 1 (Blue), then 2 (Green), then 3 (Gold) to unlock Artemis’s Silver Bow!'
    ]
  },
  {
    id: 'glenstorm',
    name: 'Odysseus',
    title: 'Master Navigator',
    sprite: 'badger',
    x: 2745, y: 1780,
    region: 'beruna_fords',
    revealsTreasure: 'edmund_torch',
    linesIntro: [
      'Hail, fellow voyager! I am Odysseus of Ithaca, master of sea charts and clever plans.',
      'My star charts show where Prometheus’s Silver Torch is buried: "South of the Mycenae Bridge, beside the mossy obelisk near the southern columns."',
      'I’ve sketched its Red X onto your Map. Bring your Bronze Spade!'
    ],
    linesAfter: [
      'Check your Map (M) for the Red X south of the Mycenae Ruins. Use your Spade (SPACE) on the sparkling mound!'
    ]
  },
  {
    id: 'reepicheep',
    name: 'Jason',
    title: 'Captain of the Argonauts',
    sprite: 'mouse',
    x: 3170, y: 1790,
    region: 'cair_paravel',
    revealsTreasure: 'dawn_compass',
    linesIntro: [
      'Ahoy, hero! I am Jason, Captain of the Argonauts! My ship — The Argo — awaits right on this wooden pier!',
      'Beware! Just east of the harbor wait THE CLASHING ROCKS (Symplegades) — giant moving sea-cliffs that slam together! Time the gap or your ship will be crushed!',
      'Also check the golden sands NORTH of the Acropolis beneath the twin palms for the Golden Fleece Compass!'
    ],
    linesAfter: [
      'Step onto the pier and press SPACE to sail The Argo! Beware the Clashing Rocks & swarming Aegean Sea Serpents — fire cannons with [F]!',
      'Hunt treasures to break the magic seals around Circe’s Isle, Mount Etna, Midas’s Tarn, Tartarus, and the Garden of the Hesperides!'
    ]
  }
];

// The 6 Sacred Relics of Olympus (IDs kept intact for 100% save compatibility!)
export const TREASURES = [
  {
    id: 'lucy_cordial',
    name: 'Ambrosia Vial of Asclepius',
    icon: '🏺',
    region: 'lantern_waste',
    x: 845, y: 1445,
    method: 'dig',
    requiresTool: 'shovel',
    clue: 'Buried in the snowy pine clearing north-east of Chiron’s Grotto, just west of the mountain stream.',
    story: 'A golden amphora filled with nectar of Olympus that restores a hero’s full strength.',
    revealedByDefault: true
  },
  {
    id: 'peter_shield',
    name: 'Aegis Shield of Athena',
    icon: '🛡️',
    region: 'beavers_dam',
    x: 1370, y: 540,
    method: 'thaw',
    requiresTool: 'lantern',
    clue: 'Frozen in Boreas’s frost west of Hephaestus’s Crossing! Borrow Prometheus’s Flame from Hephaestus to thaw it.',
    story: 'Athena’s legendary bronze shield gleaming with the golden owl of wisdom.',
    revealedByDefault: false
  },
  {
    id: 'susan_horn',
    name: 'Silver Bow of Artemis',
    icon: '🏹',
    region: 'whispering_woods',
    x: 2665, y: 515,
    method: 'chimes',
    requiresTool: null,
    clue: 'Sealed in the Grove of Artemis! Ring Apollo’s 3 Lyre Chimes in order: 1 (Blue) → 2 (Green) → 3 (Gold).',
    story: 'A moonlit silver bow blessed by Artemis, goddess of the hunt and wild forests.',
    revealedByDefault: false
  },
  {
    id: 'edmund_torch',
    name: 'Torch of Prometheus',
    icon: '🔦',
    region: 'beruna_fords',
    x: 2790, y: 2150,
    method: 'dig',
    requiresTool: 'shovel',
    clue: 'Buried south of Mycenae Ruins beside the ancient mossy obelisk near the river bank.',
    story: 'A silver Olympian torch carrying a spark of undying celestial fire.',
    revealedByDefault: false
  },
  {
    id: 'narnia_crown',
    name: 'Laurel Crown of Zeus',
    icon: '👑',
    region: 'frozen_spire',
    x: 630, y: 530,
    method: 'braziers',
    requiresTool: 'lantern',
    clue: 'Locked in the Citadel of Boreas! Use Prometheus’s Flame to light all 3 Frozen Temple Braziers.',
    story: 'A radiant wreath of golden olive leaves crowned upon the greatest heroes of Ancient Greece.',
    revealedByDefault: false
  },
  {
    id: 'dawn_compass',
    name: 'Golden Fleece Compass',
    icon: '🧭',
    region: 'cair_paravel',
    x: 3165, y: 690,
    method: 'dig',
    requiresTool: 'shovel',
    clue: 'Buried in the golden beach sands north of the Acropolis of Iolcus beneath the twin Aegean palms!',
    story: 'An enchanted compass woven with threads of the Golden Fleece that guides the Argo through the Clashing Rocks.',
    revealedByDefault: false
  }
];

// Puzzle Objects: Whispering Woods Musical Chimes (ring 1 -> 2 -> 3)
export const CHIMES = [
  { id: 'chime_1', order: 1, label: '1', color: '#4da8ff', name: 'Blue Chime', x: 2535, y: 425 },
  { id: 'chime_2', order: 2, label: '2', color: '#49d17c', name: 'Green Chime', x: 2810, y: 465 },
  { id: 'chime_3', order: 3, label: '3', color: '#ffbe3d', name: 'Gold Chime', x: 2675, y: 710 }
];

// Puzzle Objects: Frozen Spire Crystal Braziers (light all 3 with Warm Lantern)
export const BRAZIERS = [
  { id: 'brazier_1', name: 'West Frost Brazier', x: 430, y: 615 },
  { id: 'brazier_2', name: 'East Frost Brazier', x: 830, y: 615 },
  { id: 'brazier_3', name: 'North Spire Brazier', x: 630, y: 360 }
];

// Playful Frost Whirlwinds patrolling Frozen Spire courtyard (kid-friendly gentle pushback, no HP loss!)
export const WHIRLWINDS = [
  { cx: 535, cy: 520, rx: 95, ry: 60, speed: 1.05, phase: 0 },
  { cx: 725, cy: 520, rx: 95, ry: 60, speed: -0.95, phase: Math.PI },
  { cx: 630, cy: 700, rx: 145, ry: 40, speed: 0.85, phase: 1.4 }
];

// 20 Golden Star Acorns scattered in fun nooks across every region
export const ACORNS = [
  { id: 'a1', x: 365, y: 2140 },
  { id: 'a2', x: 610, y: 2290 },
  { id: 'a3', x: 300, y: 1710 },
  { id: 'a4', x: 825, y: 1790 },
  { id: 'a5', x: 1120, y: 2010 },
  { id: 'a6', x: 1455, y: 1840 },
  { id: 'a7', x: 1620, y: 1320 },
  { id: 'a8', x: 2040, y: 1680 },
  { id: 'a9', x: 1965, y: 820 },
  { id: 'a10', x: 1585, y: 265 },
  { id: 'a11', x: 1990, y: 310 },
  { id: 'a12', x: 960, y: 890 },
  { id: 'a13', x: 350, y: 420 },
  { id: 'a14', x: 890, y: 320 },
  { id: 'a15', x: 2450, y: 260 },
  { id: 'a16', x: 2890, y: 690 },
  { id: 'a17', x: 2420, y: 1990 },
  { id: 'a18', x: 2940, y: 1560 },
  { id: 'a19', x: 3175, y: 1360 },
  { id: 'a20', x: 3090, y: 2330 }
];

// Mainland Collectible Lair Keys (IDs kept intact for 100% save compatibility!)
export const MAINLAND_KEYS = [
  { id: 'key_frost', name: 'Boreas Ice Key', color: '#38bdf8', x: 640, y: 1525, region: 'lantern_waste' },
  { id: 'key_emerald', name: 'Artemis Grove Key', color: '#22c55e', x: 2375, y: 390, region: 'whispering_woods' },
  { id: 'key_sunstone', name: 'Apollo Sun Key', color: '#f59e0b', x: 2560, y: 2130, region: 'beruna_fords' },
  { id: 'key_royal', name: 'Olympian Vault Key', color: '#c084fc', x: 3060, y: 880, region: 'cair_paravel' }
];

// Mainland Locked Monster Lairs (IDs kept intact for 100% save compatibility!)
export const MAINLAND_LAIRS = [
  {
    id: 'lair_frost',
    name: 'Boreas Ice-Drakon Lair',
    keysRequired: 1,
    x: 630, y: 825,
    dragon: {
      id: 'dragon_frostfang',
      name: 'Boreas Ice-Drakon',
      element: 'frost',
      maxHp: 9,
      speed: 122,
      fireRate: 2.1,
      acornReward: 5,
      homeX: 630, homeY: 790
    },
    hoardName: 'Crystal of the North Wind',
    hoardIcon: '❄️'
  },
  {
    id: 'lair_emerald',
    name: 'Lernaean Hydra Lair',
    keysRequired: 1,
    x: 2825, y: 865,
    dragon: {
      id: 'dragon_briarwing',
      name: 'Lernaean Hydra-Drake',
      element: 'emerald',
      maxHp: 11,
      speed: 134,
      fireRate: 1.9,
      acornReward: 6,
      homeX: 2825, homeY: 840
    },
    hoardName: 'Venom Fang of Lerna',
    hoardIcon: '🐉'
  },
  {
    id: 'lair_elder',
    name: 'Cavern of the Pythian Drakon',
    keysRequired: 2,
    x: 2145, y: 2180,
    dragon: {
      id: 'dragon_elder',
      name: 'Pythian Elder Drakon',
      element: 'fire',
      maxHp: 18,
      speed: 142,
      fireRate: 1.55,
      spreadShot: true,
      dashAttack: true,
      ringAttack: true,
      acornReward: 10,
      homeX: 2145, homeY: 2140
    },
    hoardName: 'Scepter of Delphi',
    hoardIcon: '🔥'
  }
];

// Wild Roaming Greek Mythological Drakons
export const WILD_DRAGONS = [
  {
    id: 'wild_lantern_drake',
    name: 'Olympus Frost-Drakon',
    element: 'frost',
    maxHp: 6,
    speed: 108,
    fireRate: 2.4,
    acornReward: 3,
    homeX: 900, homeY: 1245
  },
  {
    id: 'wild_beaver_drake',
    name: 'Colchian Ember-Drake',
    element: 'fire',
    maxHp: 7,
    speed: 118,
    fireRate: 2.2,
    acornReward: 4,
    homeX: 1995, homeY: 440
  },
  {
    id: 'wild_beruna_drake',
    name: 'Mycenaean Storm-Wyrm',
    element: 'storm',
    maxHp: 9,
    speed: 128,
    fireRate: 1.95,
    acornReward: 5,
    homeX: 2740, homeY: 1475
  }
];

// Olympian Battle Blessings / Skill Tree (IDs kept intact for 100% save compatibility!)
export const SKILLS = [
  {
    id: 'starlight_bolt',
    name: "Zeus's Thunderbolt",
    icon: '⚡',
    hotkey: '1',
    cost: 3,
    maxLevel: 1,
    cooldown: 1.6,
    desc: 'Press [1] to hurl a homing Thunderbolt of Zeus that blasts Drakons & Sea Serpents from afar!'
  },
  {
    id: 'aslan_shield',
    name: "Athena's Aegis Shield",
    icon: '🛡️',
    hotkey: '2',
    cost: 4,
    maxLevel: 1,
    cooldown: 9.0,
    desc: 'Press [2] to raise Athena’s 5-second Golden Aegis that blocks & reflects enemy fireballs!'
  },
  {
    id: 'whirlwind_slash',
    name: "Poseidon's Maelstrom",
    icon: '🌪️',
    hotkey: '3',
    cost: 5,
    maxLevel: 1,
    cooldown: 5.5,
    desc: 'Press [3] to unleash a giant 360° sword cyclone that crushes nearby monsters & clears projectiles!'
  },
  {
    id: 'dragon_blade',
    name: 'Blade of Achilles',
    icon: '⚔️',
    hotkey: 'Passive',
    cost: 5,
    maxLevel: 3,
    desc: 'Permanently boosts your Greek Xiphos Sword & Thunderbolt damage (+1 attack power per level)!'
  },
  {
    id: 'heart_narnia',
    name: 'Blessing of Heracles',
    icon: '❤️',
    hotkey: 'Passive',
    cost: 4,
    maxLevel: 3,
    desc: 'Permanently adds +2 Max Hearts and immediately heals you to full health!'
  },
  {
    id: 'swift_boots',
    name: 'Winged Sandals of Hermes',
    icon: '💨',
    hotkey: 'Shift',
    cost: 5,
    maxLevel: 1,
    cooldown: 2.4,
    desc: 'Walk & sail 25% faster, plus press [SHIFT] to dash safely past fireballs & volcanic geysers!'
  },
  {
    id: 'starfall_meteor',
    name: "Helios's Solar Meteor",
    icon: '☄️',
    hotkey: '4',
    cost: 7,
    maxLevel: 1,
    cooldown: 7.5,
    desc: 'Press [4] to call down blazing solar meteors from Helios’s chariot for HUGE area damage!'
  },
  {
    id: 'phoenix_heal',
    name: 'Ambrosia Heal of Asclepius',
    icon: '🏺',
    hotkey: '5',
    cost: 6,
    maxLevel: 1,
    cooldown: 14.0,
    desc: 'Press [5] to drink divine Ambrosia — restores +3 Hearts (and +1 Argo Ship Hull at sea)!'
  }
];

// Deterministic pseudo-random generator for scenic trees, rocks, flowers, mushrooms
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

// Helper: distance from point to segment
export function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) {
    t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  }
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

export function isOnBridge(x, y, pad = 6) {
  for (const b of BRIDGES) {
    const dx = x - b.x;
    const dy = y - b.y;
    const cos = Math.cos(-b.angle);
    const sin = Math.sin(-b.angle);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    if (Math.abs(lx) <= b.w * 0.5 + pad && Math.abs(ly) <= b.h * 0.5 + pad) {
      return b;
    }
  }
  return null;
}

export function isOnMainlandPier(x, y, pad = 4) {
  return x >= 3165 - pad && x <= 3375 + pad && y >= 1812 - pad && y <= 1884 + pad;
}

export function isOnMainlandDryLand(x, y) {
  if (x < 35 || y < 35 || y > WORLD_HEIGHT - 35) return false;
  if (isOnMainlandPier(x, y, 4)) return true;
  if (x > getShorelineX(y)) return false;
  if (isOnBridge(x, y, 4)) return true;

  for (let i = 0; i < RIVER_PATH.length - 1; i++) {
    const a = RIVER_PATH[i];
    const b = RIVER_PATH[i + 1];
    const w = (a.width + b.width) * 0.25;
    if (distToSegment(x, y, a.x, a.y, b.x, b.y) < w) return false;
  }
  for (let i = 0; i < SOUTH_STREAM.length - 1; i++) {
    const a = SOUTH_STREAM[i];
    const b = SOUTH_STREAM[i + 1];
    const w = (a.width + b.width) * 0.25;
    if (distToSegment(x, y, a.x, a.y, b.x, b.y) < w) return false;
  }
  return true;
}

export function isInWater(x, y, time = 0) {
  // Check Mainland Narnia bounds
  if (x >= 0 && x <= 3420 && y >= 0 && y <= WORLD_HEIGHT) {
    if (isOnMainlandDryLand(x, y)) return false;
  }
  // Check infinite procedural islands & their wooden docks
  if (getIslandAtPoint(x, y, 0, time)) return false;
  return true;
}

// Can the Dawn Treader sail smoothly at (x, y)?
// Respects Mainland coast, Infinite Islands, Treasure-Locked Sea Barriers, AND Moving Smaller Islands!
export function canShipFloatAt(x, y, time = 0, totalTreasures = 0) {
  const hullClear = 30;
  const nearMainlandY = y >= -hullClear && y <= WORLD_HEIGHT + hullClear;
  if (nearMainlandY && x >= -hullClear && x <= getShorelineX(Math.max(0, Math.min(WORLD_HEIGHT, y))) + hullClear) {
    return false;
  }
  if (isOnMainlandPier(x, y, 10)) return false;

  const nearby = getIslandsInRect(x - 560, y - 560, x + 560, y + 560, time);
  for (const isl of nearby) {
    const locked = totalTreasures < (isl.requiredTreasures || 0);
    const pad = locked ? hullClear + 72 : hullClear;
    if (isPointOnIsland(isl, x, y, pad)) return false;
  }

  // Check Moving Smaller Islands (Clashing Skerries)!
  const hazards = getSeaHazardsInRect(x - 260, y - 260, x + 260, y + 260, time);
  for (const m of hazards.movers) {
    if (Math.hypot(x - m.x, y - m.y) < m.radius + hullClear) return false;
  }
  return true;
}

// Check if the Dawn Treader is touching a Treasure-Locked Island Barrier (so we can show a clear message!)
export function getBlockingLockedIsland(x, y, time = 0, totalTreasures = 0) {
  const nearby = getIslandsInRect(x - 560, y - 560, x + 560, y + 560, time);
  for (const isl of nearby) {
    if (totalTreasures < (isl.requiredTreasures || 0)) {
      if (isPointOnIsland(isl, x, y, 118)) return isl;
    }
  }
  return null;
}

// Find a walkable dry-land or pier spot near the Dawn Treader (only on unlocked islands!)
export function findNearestLandingSpot(shipX, shipY, maxDist = 135, time = 0, totalTreasures = 0) {
  if (Math.hypot(shipX - 3355, shipY - 1848) <= maxDist + 35) {
    return { x: 3325, y: 1848, label: 'The Argo Pier' };
  }

  const nearby = getIslandsInRect(shipX - 580, shipY - 580, shipX + 580, shipY + 580, time);
  for (const isl of nearby) {
    if (totalTreasures < (isl.requiredTreasures || 0)) continue;
    if (isl.dock && Math.hypot(shipX - isl.dock.x, shipY - isl.dock.y) <= maxDist + 25) {
      return { x: isl.dock.landX, y: isl.dock.landY, label: isl.name, island: isl };
    }
  }

  for (let r = 46; r <= maxDist; r += 16) {
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const lx = shipX + Math.cos(a) * r;
      const ly = shipY + Math.sin(a) * r;
      if (!isInWater(lx, ly, time)) {
        const isl = getIslandAtPoint(lx, ly, 4, time);
        if (isl && totalTreasures < (isl.requiredTreasures || 0)) continue;
        const inX = shipX + Math.cos(a) * (r + 16);
        const inY = shipY + Math.sin(a) * (r + 16);
        const fx = !isInWater(inX, inY, time) ? inX : lx;
        const fy = !isInWater(inX, inY, time) ? inY : ly;
        return { x: fx, y: fy, label: isl ? isl.name : 'Iolcus Shore', island: isl };
      }
    }
  }
  return null;
}

export function isNearTrail(x, y, clearance = 62) {
  for (const trail of TRAILS) {
    for (let i = 0; i < trail.length - 1; i++) {
      if (distToSegment(x, y, trail[i].x, trail[i].y, trail[i + 1].x, trail[i + 1].y) < clearance) {
        return true;
      }
    }
  }
  return false;
}

export function getRegionAt(x, y, time = 0) {
  // Check if standing on an infinite procedural island
  const isl = getIslandAtPoint(x, y, 24, time);
  if (isl) {
    return {
      id: isl.id,
      name: isl.name,
      subtitle: `${isl.sizeLabel} • ${isl.biome.label}${isl.driftAmp ? ' (Drifting!)' : ''}`,
      biome: isl.biome.id === 'glacier' ? 'snow' : isl.biome.id === 'mushroom' ? 'forest' : 'beach'
    };
  }
  // Check Mainland Greece regions
  if (x >= 0 && x <= getShorelineX(Math.max(0, Math.min(WORLD_HEIGHT, y))) + 45 && y >= 0 && y <= WORLD_HEIGHT) {
    for (const r of REGIONS) {
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
        return r;
      }
    }
  }
  // Open Aegean Sea!
  return {
    id: 'eastern_sea',
    name: 'The Aegean Sea',
    subtitle: 'Beware the Clashing Rocks & Sea Serpents!',
    biome: 'sea'
  };
}

// Generate rich deterministic props (trees, boulders, ice crystals, flowers, mushrooms)
export function generateWorldProps() {
  const rand = mulberry32(19501016); // Classic Narnia publication date seed!
  const trees = [];
  const rocks = [];
  const decor = [];

  const clearPoints = [
    ...LANDMARKS.map(l => ({ x: l.x, y: l.y, r: 125 })),
    ...NPCS.map(n => ({ x: n.x, y: n.y, r: 85 })),
    ...TREASURES.map(t => ({ x: t.x, y: t.y, r: 78 })),
    ...CHIMES.map(c => ({ x: c.x, y: c.y, r: 65 })),
    ...BRAZIERS.map(b => ({ x: b.x, y: b.y, r: 72 })),
    ...ACORNS.map(a => ({ x: a.x, y: a.y, r: 44 })),
    ...MAINLAND_KEYS.map(k => ({ x: k.x, y: k.y, r: 58 })),
    ...MAINLAND_LAIRS.map(l => ({ x: l.x, y: l.y, r: 105 })),
    ...WILD_DRAGONS.map(d => ({ x: d.homeX, y: d.homeY, r: 95 })),
    { x: 630, y: 580, r: 240 }, // Open courtyard at Frozen Spire
    { x: 1780, y: 1550, r: 210 }, // Open hill at Stone Table
    { x: 3110, y: 1150, r: 170 } // Open approach at Cair Paravel
  ];

  const isTooClose = (x, y, extra = 0) => {
    if (x < 90 || x > WORLD_WIDTH - 120 || y < 90 || y > WORLD_HEIGHT - 90) return true;
    if (isInWater(x, y) || isInWater(x + 26, y) || isInWater(x - 26, y) || isInWater(x, y + 26) || isInWater(x, y - 26)) return true;
    if (isOnBridge(x, y, 45)) return true;
    if (isNearTrail(x, y, 56 + extra)) return true;
    for (const p of clearPoints) {
      if (Math.hypot(x - p.x, y - p.y) < p.r + extra) return true;
    }
    return false;
  };

  // Place trees (320 lush trees across biomes)
  for (let i = 0; i < 650 && trees.length < 320; i++) {
    const x = 110 + rand() * (WORLD_WIDTH - 360);
    const y = 110 + rand() * (WORLD_HEIGHT - 220);
    if (isTooClose(x, y, 16)) continue;

    let overlap = false;
    for (const t of trees) {
      if (Math.hypot(x - t.x, y - t.y) < 62) {
        overlap = true;
        break;
      }
    }
    if (overlap) continue;

    const region = getRegionAt(x, y);
    let kind = 'oak';
    if (region.biome === 'snow') kind = 'snow_pine';
    else if (region.biome === 'ice') kind = rand() < 0.55 ? 'ice_crystal' : 'snow_pine';
    else if (region.biome === 'snow_meadow') kind = rand() < 0.65 ? 'snow_pine' : 'pine';
    else if (region.biome === 'forest') kind = rand() < 0.5 ? 'golden_tree' : 'oak';
    else if (region.biome === 'beach') kind = 'palm';
    else kind = rand() < 0.4 ? 'pine' : 'oak';

    // Keep meadow more open & sunny
    if (region.biome === 'meadow' && rand() < 0.45) continue;
    if (region.biome === 'beach' && x < 3060) kind = 'pine';

    trees.push({
      x,
      y,
      kind,
      scale: 0.85 + rand() * 0.42,
      radius: 18 // collision trunk radius
    });
  }

  // Place twin coastal palms specifically near Dawn Treader Compass spot for visual clue!
  trees.push({ x: 3125, y: 660, kind: 'palm', scale: 1.15, radius: 16 });
  trees.push({ x: 3205, y: 665, kind: 'palm', scale: 1.05, radius: 16 });

  // Place scenic boulders & mossy stones
  for (let i = 0; i < 160 && rocks.length < 70; i++) {
    const x = 120 + rand() * (WORLD_WIDTH - 420);
    const y = 120 + rand() * (WORLD_HEIGHT - 240);
    if (isTooClose(x, y, 8)) continue;
    let overlap = false;
    for (const t of trees) {
      if (Math.hypot(x - t.x, y - t.y) < 55) { overlap = true; break; }
    }
    if (overlap) continue;
    const region = getRegionAt(x, y);
    rocks.push({
      x,
      y,
      r: 14 + rand() * 14,
      snowy: region.biome === 'snow' || region.biome === 'ice' || region.biome === 'snow_meadow',
      mossy: region.biome === 'forest' || region.biome === 'meadow'
    });
  }

  // Non-blocking decorative ground accents (flowers, glowing mushrooms, pebbles, seashells)
  for (let i = 0; i < 360; i++) {
    const x = 80 + rand() * (WORLD_WIDTH - 340);
    const y = 80 + rand() * (WORLD_HEIGHT - 160);
    if (isInWater(x, y)) continue;
    const region = getRegionAt(x, y);
    let kind = 'flower';
    if (region.biome === 'snow' || region.biome === 'ice') kind = 'snow_tuft';
    else if (region.biome === 'forest') kind = rand() < 0.55 ? 'mushroom' : 'flower';
    else if (region.biome === 'beach') kind = 'shell';
    decor.push({
      x,
      y,
      kind,
      color: ['#ffd166', '#ff7aa2', '#9be5ff', '#fff3b0', '#c792ea'][Math.floor(rand() * 5)],
      size: 0.7 + rand() * 0.6
    });
  }

  return { trees, rocks, decor };
}
