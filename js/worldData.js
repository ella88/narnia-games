// Narnia World Map & Adventure Data
// Mainland Narnia occupies 0..3600 x 0..2600, surrounded by the INFINITE Great Eastern Sea & Islands!
import { getIslandAtPoint, isPointOnIsland, getIslandsInRect, getSeaHazardsInRect } from './infiniteIslands.js';

export const WORLD_WIDTH = 3600;
export const WORLD_HEIGHT = 2600;
export const SHIP_START = { x: 3415, y: 1848 };

// Regions with bounds & visual theme
export const REGIONS = [
  {
    id: 'lantern_waste',
    name: 'Lantern Waste',
    subtitle: 'Snowy Woods of the Lamp-post',
    biome: 'snow',
    x: 0, y: 1200, w: 1250, h: 1400,
    labelX: 540, labelY: 1850,
    mapColor: '#e6eff3',
    description: 'Evergreen pines blanketed in gentle snow, where the glowing Lamp-post welcomes travelers from the Wardrobe.'
  },
  {
    id: 'frozen_spire',
    name: 'The Frozen Spire',
    subtitle: 'Icy Courtyard of the White Witch',
    biome: 'ice',
    x: 0, y: 0, w: 1250, h: 1200,
    labelX: 600, labelY: 560,
    mapColor: '#d7e8f4',
    description: 'Glittering ice towers and playful frost winds. Warm braziers hold the secret to melting the enchanted crystal seal.'
  },
  {
    id: 'beavers_dam',
    name: "Beaver's Dam",
    subtitle: 'The Great Frozen Bend',
    biome: 'snow_meadow',
    x: 1250, y: 0, w: 1050, h: 1150,
    labelX: 1860, labelY: 250,
    mapColor: '#e3ecdf',
    description: 'Where winter meets spring! Mr. Beaver’s cozy lodge sits right by the dam and wooden bridges.'
  },
  {
    id: 'aslan_camp',
    name: "Aslan's Camp",
    subtitle: 'The Stone Table Meadow',
    biome: 'meadow',
    x: 1250, y: 1150, w: 1050, h: 1450,
    labelX: 1760, labelY: 1860,
    mapColor: '#dce8c6',
    description: 'Warm spring sunshine, bright pavilions, and the ancient Stone Table where Aslan greets brave explorers.'
  },
  {
    id: 'whispering_woods',
    name: 'Whispering Woods',
    subtitle: 'Dryad Glade & Musical Chimes',
    biome: 'forest',
    x: 2300, y: 0, w: 720, h: 1250,
    labelX: 2630, labelY: 520,
    mapColor: '#cfe2bc',
    description: 'Ancient talking trees, glowing mushrooms, and hidden chimes that sing when rung in the right order.'
  },
  {
    id: 'beruna_fords',
    name: 'Beruna Fords',
    subtitle: 'Mossy Ruins & Star Obelisk',
    biome: 'meadow',
    x: 2300, y: 1250, w: 720, h: 1350,
    labelX: 2620, labelY: 1900,
    mapColor: '#dde6be',
    description: 'Ancient stone arches beside the sparkling river fork where Centaurs watch the stars.'
  },
  {
    id: 'cair_paravel',
    name: 'Cair Paravel',
    subtitle: 'Golden Castle by the Eastern Sea',
    biome: 'beach',
    x: 3020, y: 0, w: 580, h: 2600,
    labelX: 3250, labelY: 1280,
    mapColor: '#f3e5be',
    description: 'The gleaming four-towered castle overlooking the Great Eastern Ocean, where the Dawn Treader waits at the pier!'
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

// Major Discoverable Landmarks (stamped onto the Parchment Map + Fast Travel once discovered!)
export const LANDMARKS = [
  {
    id: 'wardrobe',
    name: 'The Spare Wardrobe',
    region: 'lantern_waste',
    x: 255, y: 2210,
    icon: '🚪',
    discoveredByDefault: true,
    fastTravel: true,
    description: 'The enchanted wooden wardrobe that leads from Professor Kirke’s house straight into snowy Narnia.'
  },
  {
    id: 'lamppost',
    name: 'The Iron Lamp-post',
    region: 'lantern_waste',
    x: 470, y: 2010,
    icon: '🏮',
    discoveredByDefault: true,
    fastTravel: true,
    description: 'A glowing street lamp standing mysteriously in the middle of the snowy forest.'
  },
  {
    id: 'tumnus_cave',
    name: "Mr. Tumnus's Cozy Cave",
    region: 'lantern_waste',
    x: 710, y: 1700,
    icon: '🧣',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'A warm sandstone cave filled with books, toast, and friendly faun hospitality.'
  },
  {
    id: 'beaver_lodge',
    name: "Beaver's Dam Lodge",
    region: 'beavers_dam',
    x: 1770, y: 520,
    icon: '🦫',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'A clever timber lodge right above the dam, with chimney smoke curling into the crisp sky.'
  },
  {
    id: 'stone_table',
    name: 'The Stone Table',
    region: 'aslan_camp',
    x: 1780, y: 1540,
    icon: '🦁',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'The sacred carved stone slab atop the sunny hill, surrounded by colorful royal banners.'
  },
  {
    id: 'dryad_glade',
    name: 'Whispering Chime Glade',
    region: 'whispering_woods',
    x: 2660, y: 550,
    icon: '🔔',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'A ring of ancient silver chimes hanging among golden-leafed trees.'
  },
  {
    id: 'beruna_ruins',
    name: 'Beruna Star Ruins',
    region: 'beruna_fords',
    x: 2810, y: 1840,
    icon: '🏛️',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'Moss-covered marble arches and a carved compass obelisk near the river ford.'
  },
  {
    id: 'frozen_spire',
    name: 'Courtyard of the Frozen Spire',
    region: 'frozen_spire',
    x: 630, y: 620,
    icon: '❄️',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'Glittering towers of eternal ice. Three unlit braziers wait for a warm flame.'
  },
  {
    id: 'cair_paravel',
    name: 'Castle Cair Paravel',
    region: 'cair_paravel',
    x: 3110, y: 1140,
    icon: '🏰',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'The gleaming four-spired castle of the High Kings and Queens of Narnia.'
  },
  {
    id: 'dawn_treader',
    name: 'Dawn Treader Pier',
    region: 'cair_paravel',
    x: 3255, y: 1850,
    icon: '⛵',
    discoveredByDefault: false,
    fastTravel: true,
    description: 'A proud golden dragon-prowed ship bobbing gently in the Eastern Sea!'
  }
];

// Friendly Narnia Characters who give clues, tools, and story!
export const NPCS = [
  {
    id: 'tumnus',
    name: 'Mr. Tumnus',
    title: 'Friendly Faun',
    sprite: 'faun',
    x: 560, y: 1940,
    region: 'lantern_waste',
    givesTool: 'shovel',
    revealsTreasure: 'lucy_cordial',
    linesIntro: [
      'Oh! A Son of Adam, right by the Lamp-post! Welcome to Narnia, young explorer!',
      'Six Royal Treasures of Narnia were hidden long ago to keep them safe from the endless winter. Take this Explorer’s Shovel — and check your Map (press M)!',
      'Your first clue: Look for the Red X in the snowy cedar clearing EAST of my cave (north-east of here). Walk there and press SPACE to dig!'
    ],
    linesAfter: [
      'Tip for master map-readers: Click anywhere on the big Map (M) to drop a golden Compass Pin, and a glowing firefly will guide your way!',
      'Once you find Lucy’s Healing Cordial, cross the Lantern Creek Bridge east to visit Aslan at the Stone Table!'
    ]
  },
  {
    id: 'beaver',
    name: 'Mr. Beaver',
    title: 'Master Builder',
    sprite: 'beaver',
    x: 1840, y: 565,
    region: 'beavers_dam',
    givesTool: 'lantern',
    revealsTreasure: 'peter_shield',
    linesIntro: [
      'Huzzah! You crossed my dam safe and sound! I’m Mr. Beaver, and I’ve got something mighty handy for a treasure hunter.',
      'Take this Warm Narnian Lantern! It melts enchanted ice blocks and lights frozen braziers!',
      'I spotted Peter’s Shield frozen inside an ice block on the snowy bank WEST of my dam (just north of the river bend). Walk up to the ice chest and press SPACE to thaw it!'
    ],
    linesAfter: [
      'With that Warm Lantern, you can also brave the Frozen Spire in the far north-west! Light all 3 Crystal Braziers there to unlock the Crown of Cair Paravel!',
      'Don’t worry about the silly frost-whirlwinds at the Spire — they only give a playful snowy push!'
    ]
  },
  {
    id: 'aslan',
    name: 'Aslan',
    title: 'The Great Lion',
    sprite: 'lion',
    x: 1780, y: 1475,
    region: 'aslan_camp',
    givesTool: 'spyglass',
    revealsTreasure: 'susan_horn',
    linesIntro: [
      'Welcome, brave Explorer. Your footsteps have brought spring back to these meadows.',
      'I grant you the Golden Spyglass — it marks distant mysteries on your parchment map whenever you press the Spyglass or Map button!',
      'Seek the 6 Royal Treasures across Narnia: in Lantern Waste, Beaver’s Dam, Whispering Woods, Beruna Fords, the Frozen Spire, and by the Eastern Sea. Return to me or Cair Paravel when all 6 shine in your satchel!'
    ],
    linesAfter: [
      'Remember, young cartographer: open your Map (M) whenever you wish to fast-travel to any landmark you have already discovered!',
      'You have found {FOUND} of 6 Royal Treasures. Courage, dear heart — Narnia cheers you on!'
    ],
    linesVictory: [
      'Magnificent! All 6 Royal Treasures of Narnia have been restored! You are hereby named High Explorer of Cair Paravel!',
      'Walk east to the Dawn Treader Pier whenever you wish to celebrate — or keep exploring to find all 20 Golden Star Acorns!'
    ]
  },
  {
    id: 'trufflehunter',
    name: 'Trufflehunter',
    title: 'Wise Badger',
    sprite: 'badger',
    x: 2510, y: 650,
    region: 'whispering_woods',
    revealsTreasure: 'susan_horn',
    linesIntro: [
      'Good day, traveler! Listen closely to the Whispering Woods...',
      'Susan’s Ivory Horn rests inside the enchanted glade nearby, sealed by 3 Silver Forest Chimes.',
      'Ring the chimes in order from 1 (Blue), to 2 (Green), to 3 (Gold) — I’ve marked all three chimes right on your map!'
    ],
    linesAfter: [
      'Ring Chime 1 (Blue), then Chime 2 (Green), then Chime 3 (Gold) to unlock Susan’s Ivory Horn!'
    ]
  },
  {
    id: 'glenstorm',
    name: 'Glenstorm',
    title: 'Star-Gazing Centaur',
    sprite: 'centaur',
    x: 2745, y: 1780,
    region: 'beruna_fords',
    revealsTreasure: 'edmund_torch',
    linesIntro: [
      'Hail, young navigator! I am Glenstorm, watcher of the heavens.',
      'The stars reveal where Edmund’s Silver Torch lies hidden: "South of the Beruna Bridge, buried beside the mossy Star Obelisk near the southern ruin pillars."',
      'I have sketched its Red X onto your Parchment Map. Bring your shovel!'
    ],
    linesAfter: [
      'Check your Map (M) for the Red X south of my ruins. Use your Shovel (SPACE) on the sparkling mound!'
    ]
  },
  {
    id: 'reepicheep',
    name: 'Reepicheep',
    title: 'Chief Mouse of Narnia',
    sprite: 'mouse',
    x: 3170, y: 1790,
    region: 'cair_paravel',
    revealsTreasure: 'dawn_compass',
    linesIntro: [
      'En garde—ah, pardon me! A fellow adventurer! I am Reepicheep, at your noble service!',
      'Walk right onto the wooden pier beside me and press SPACE to board the Dawn Treader! You can sail east across the Great Eastern Sea to discover INFINITE hidden treasure islands!',
      'And don’t forget: atop the golden sands NORTH of Castle Cair Paravel beneath the twin palms lies buried the Starlight Compass!'
    ],
    linesAfter: [
      'Step onto the pier and press SPACE to sail the Dawn Treader! Sail up to any island’s dock or sandy shore and press SPACE to drop anchor and explore!',
      'Check the beach north of Castle Cair Paravel on your map for the Starlight Compass too!'
    ]
  }
];

// The 6 Royal Treasures (Main Quest!)
export const TREASURES = [
  {
    id: 'lucy_cordial',
    name: "Lucy's Healing Cordial",
    icon: '🧪',
    region: 'lantern_waste',
    x: 845, y: 1445,
    method: 'dig', // Requires digging (shovel)
    requiresTool: 'shovel',
    clue: 'Buried in the snowy cedar clearing north-east of Mr. Tumnus’s cave, just west of Lantern Creek.',
    story: 'A diamond bottle glowing with drops of fire-flower nectar that can heal any traveler.',
    revealedByDefault: true
  },
  {
    id: 'peter_shield',
    name: "Peter's Shield of the Lion",
    icon: '🛡️',
    region: 'beavers_dam',
    x: 1370, y: 540,
    method: 'thaw', // Frozen in ice chest — needs Mr. Beaver's Warm Lantern
    requiresTool: 'lantern',
    clue: 'Encased in magical frost west of Beaver’s Dam! Ask Mr. Beaver for his Warm Lantern to melt the ice.',
    story: 'A gleaming silver shield emblazoned with a proud crimson lion.',
    revealedByDefault: false
  },
  {
    id: 'susan_horn',
    name: "Susan's Ivory Horn",
    icon: '📯',
    region: 'whispering_woods',
    x: 2665, y: 515,
    method: 'chimes', // Unlocked by ringing the 3 chimes in order 1 -> 2 -> 3
    requiresTool: null,
    clue: 'Sealed in the Whispering Woods glade! Ring Chime 1 (Blue), Chime 2 (Green), and Chime 3 (Gold) in order.',
    story: 'Whenever blown in times of need, brave friends of Narnia always answer its call.',
    revealedByDefault: false
  },
  {
    id: 'edmund_torch',
    name: "Edmund's Silver Torch",
    icon: '🔦',
    region: 'beruna_fords',
    x: 2790, y: 2150,
    method: 'dig',
    requiresTool: 'shovel',
    clue: 'Buried south of Beruna Star Ruins by the ancient mossy obelisk near the river bank.',
    story: 'A silver explorer’s torch whose gentle flame never flickers out, even in strong winds.',
    revealedByDefault: false
  },
  {
    id: 'narnia_crown',
    name: 'Crown of Cair Paravel',
    icon: '👑',
    region: 'frozen_spire',
    x: 630, y: 530,
    method: 'braziers', // Light all 3 Frozen Spire braziers with the Warm Lantern
    requiresTool: 'lantern',
    clue: 'Locked in the Frozen Spire courtyard! Use Mr. Beaver’s Warm Lantern to light all 3 Crystal Braziers.',
    story: 'A golden circlet forged with emerald leaves, worn by the High Explorers of Narnia.',
    revealedByDefault: false
  },
  {
    id: 'dawn_compass',
    name: 'Starlight Compass',
    icon: '🧭',
    region: 'cair_paravel',
    x: 3165, y: 690,
    method: 'dig',
    requiresTool: 'shovel',
    clue: 'Buried in the golden beach sands north of Castle Cair Paravel beneath the twin sea palms!',
    story: 'Captain Caspian’s enchanted compass that always points toward the next grand adventure.',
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

// Mainland Collectible Lair Keys (find keys to unlock Dragon Lairs!)
export const MAINLAND_KEYS = [
  { id: 'key_frost', name: 'Frost Lair Key', color: '#38bdf8', x: 640, y: 1525, region: 'lantern_waste' },
  { id: 'key_emerald', name: 'Emerald Lair Key', color: '#22c55e', x: 2375, y: 390, region: 'whispering_woods' },
  { id: 'key_sunstone', name: 'Sunstone Lair Key', color: '#f59e0b', x: 2560, y: 2130, region: 'beruna_fords' },
  { id: 'key_royal', name: 'Royal Dragon Key', color: '#c084fc', x: 3060, y: 880, region: 'cair_paravel' }
];

// Mainland Locked Dragon Lairs (unlock with Keys to awaken & battle Dragons for big Acorn & Loot rewards!)
export const MAINLAND_LAIRS = [
  {
    id: 'lair_frost',
    name: 'Frostfang Dragon Lair',
    keysRequired: 1,
    x: 630, y: 825,
    dragon: {
      id: 'dragon_frostfang',
      name: 'Frostfang the Ice Wyrm',
      element: 'frost',
      maxHp: 8,
      speed: 118,
      fireRate: 2.3,
      acornReward: 5,
      homeX: 630, homeY: 790
    },
    hoardName: 'Heart of Eternal Ice',
    hoardIcon: '❄️'
  },
  {
    id: 'lair_emerald',
    name: 'Briarwing Forest Lair',
    keysRequired: 1,
    x: 2825, y: 865,
    dragon: {
      id: 'dragon_briarwing',
      name: 'Briarwing the Emerald Drake',
      element: 'emerald',
      maxHp: 10,
      speed: 132,
      fireRate: 2.0,
      acornReward: 6,
      homeX: 2825, homeY: 840
    },
    hoardName: 'Emerald Dragon Fang',
    hoardIcon: '🐉'
  },
  {
    id: 'lair_elder',
    name: 'Vault of the Crimson Elder',
    keysRequired: 2,
    x: 2145, y: 2180,
    dragon: {
      id: 'dragon_elder',
      name: 'Ignis the Elder Dragon',
      element: 'fire',
      maxHp: 16,
      speed: 138,
      fireRate: 1.65,
      spreadShot: true,
      acornReward: 10,
      homeX: 2145, homeY: 2140
    },
    hoardName: 'Crown of the Dragon King',
    hoardIcon: '🔥'
  }
];

// Wild Roaming Mainland Dragons (keeps exploring exciting right away!)
export const WILD_DRAGONS = [
  {
    id: 'wild_lantern_drake',
    name: 'Snowfire Whelp',
    element: 'frost',
    maxHp: 5,
    speed: 105,
    fireRate: 2.6,
    acornReward: 3,
    homeX: 900, homeY: 1245
  },
  {
    id: 'wild_beaver_drake',
    name: 'River Ember Wyrm',
    element: 'fire',
    maxHp: 6,
    speed: 115,
    fireRate: 2.4,
    acornReward: 4,
    homeX: 1995, homeY: 440
  },
  {
    id: 'wild_beruna_drake',
    name: 'Ruins Storm Drake',
    element: 'storm',
    maxHp: 8,
    speed: 126,
    fireRate: 2.1,
    acornReward: 5,
    homeX: 2740, homeY: 1475
  }
];

// Acorn Battle Skill Tree (spend Golden Star Acorns to power up!)
export const SKILLS = [
  {
    id: 'starlight_bolt',
    name: 'Starlight Bolt',
    icon: '✨',
    hotkey: '1',
    cost: 3,
    maxLevel: 1,
    cooldown: 1.6,
    desc: 'Press [1] to fire a homing golden Starlight Bolt that blasts dragons from afar!'
  },
  {
    id: 'aslan_shield',
    name: "Aslan's Golden Shield",
    icon: '🛡️',
    hotkey: '2',
    cost: 4,
    maxLevel: 1,
    cooldown: 9.0,
    desc: 'Press [2] to wrap yourself in a 5-second Golden Shield that blocks & reflects dragon fireballs!'
  },
  {
    id: 'whirlwind_slash',
    name: 'Whirlwind Spin Slash',
    icon: '🌪️',
    hotkey: '3',
    cost: 5,
    maxLevel: 1,
    cooldown: 5.5,
    desc: 'Press [3] to unleash a giant 360° golden sword hurricane that crushes dragons & destroys fireballs!'
  },
  {
    id: 'dragon_blade',
    name: 'Dragon-Slayer Blade',
    icon: '⚔️',
    hotkey: 'Passive',
    cost: 5,
    maxLevel: 3,
    desc: 'Permanently boosts your Sword & Starlight Bolt damage (+1 attack power per level)!'
  },
  {
    id: 'heart_narnia',
    name: 'Heart of Narnia',
    icon: '❤️',
    hotkey: 'Passive',
    cost: 4,
    maxLevel: 3,
    desc: 'Permanently adds +2 Max Hearts and immediately heals you to full health!'
  },
  {
    id: 'swift_boots',
    name: 'Swift Explorer & Dash',
    icon: '💨',
    hotkey: 'Shift',
    cost: 5,
    maxLevel: 1,
    cooldown: 2.4,
    desc: 'Walk & sail 25% faster, plus press [SHIFT] to dash safely past dragon fireballs & lava geysers!'
  },
  {
    id: 'starfall_meteor',
    name: 'Starfall Meteor',
    icon: '☄️',
    hotkey: '4',
    cost: 7,
    maxLevel: 1,
    cooldown: 7.5,
    desc: 'Press [4] to call down blazing Narnian star-meteors that deal HUGE damage to dragons & sea serpents!'
  },
  {
    id: 'phoenix_heal',
    name: 'Phoenix Fire-Flower Heal',
    icon: '🌺',
    hotkey: '5',
    cost: 6,
    maxLevel: 1,
    cooldown: 14.0,
    desc: 'Press [5] to channel Lucy’s fire-flower magic — restores +3 Hearts (and +1 Ship Hull at sea)!'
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
    return { x: 3325, y: 1848, label: 'Dawn Treader Pier' };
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
        return { x: fx, y: fy, label: isl ? isl.name : 'Cair Paravel Shore', island: isl };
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
  // Check Mainland Narnia regions
  if (x >= 0 && x <= getShorelineX(Math.max(0, Math.min(WORLD_HEIGHT, y))) + 45 && y >= 0 && y <= WORLD_HEIGHT) {
    for (const r of REGIONS) {
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) {
        return r;
      }
    }
  }
  // Open Great Eastern Sea!
  return {
    id: 'eastern_sea',
    name: 'Great Eastern Sea',
    subtitle: 'Infinite Archipelago — Sail & Explore!',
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
