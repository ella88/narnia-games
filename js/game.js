// Core Game Loop: Lair Keys, Dragon Battles, Acorn Skills, Sailable Dawn Treader & Infinite Islands
import { SoundEngine } from './audio.js';
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  SHIP_START,
  LANDMARKS,
  NPCS,
  TREASURES,
  CHIMES,
  BRAZIERS,
  WHIRLWINDS,
  ACORNS,
  MAINLAND_KEYS,
  MAINLAND_LAIRS,
  WILD_DRAGONS,
  SKILLS,
  isInWater,
  isOnBridge,
  canShipFloatAt,
  getBlockingLockedIsland,
  findNearestLandingSpot,
  getRegionAt,
  getShorelineX,
  generateWorldProps
} from './worldData.js';
import {
  SEA_SERPENTS,
  getIslandsInRect,
  getIslandAtPoint,
  getIslandById,
  findNearestUndiscoveredIsland,
  getSeaHazardsInRect,
  getSeaSerpentsInRect,
  isPointOnIsland
} from './infiniteIslands.js';
import { LEGENDARY_ISLANDS } from './legendaryIslands.js';
import { MapRenderer, FOG_CELL_SIZE } from './mapRenderer.js';
import { WorldRenderer } from './worldRenderer.js';
import {
  SAVE_KEY,
  scoreSaveProgress,
  readBestLocalSave,
  readSaveFromIDB,
  persistSaveEverywhere,
  encodeSaveToHashToken,
  expandCompactSave,
  requestPersistentBrowserStorage,
  isLocalStorageWritable
} from './saveStorage.js';

class NarniaGame {
  constructor() {
    this.sound = new SoundEngine();
    this.props = generateWorldProps();
    this.mapRenderer = new MapRenderer(this.props);
    this.worldRenderer = new WorldRenderer(this.props);

    this.worldCanvas = document.getElementById('worldCanvas');
    this.worldCtx = this.worldCanvas.getContext('2d');
    this.minimapCanvas = document.getElementById('minimapCanvas');
    this.fullMapCanvas = document.getElementById('fullMapCanvas');

    this.keys = new Set();
    this.state = this.createFreshState();
    this.time = 0;
    this.lastFrame = performance.now();
    this.stepSoundTimer = 0;
    this.wakeTimer = 0;
    this.toastTimer = null;
    this.started = false;

    this.mapDrag = { active: false, moved: false, startX: 0, startY: 0, origCx: 0, origCy: 0 };

    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());

    this.bindUI();
    this.bindInputs();

    // Ask browser for durable persistent storage so Safari/Chrome don't evict saves
    requestPersistentBrowserStorage();
    this.storageAvailable = isLocalStorageWritable();

    // Auto-migrate any older save from localStorage AND check IndexedDB backup if localStorage was cleared!
    const existingSave = this.peekSavedData();
    if (existingSave) {
      this.refreshTitleSaveUI(existingSave);
    }
    this.restoreFromIDBIfNeeded(existingSave);

    // Automatically save progress on tab close, refresh, app switch, or page hide (works on Chrome, Safari & iPad!)
    const safeAutoSave = () => {
      if (this.started && !this.state.gameOver) {
        this.saveGame();
      }
    };
    window.addEventListener('beforeunload', safeAutoSave);
    window.addEventListener('pagehide', safeAutoSave);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') safeAutoSave();
    });

    // Periodic auto-save every 5 seconds while playing so progress is always up to date!
    setInterval(() => {
      if (this.started && !this.state.gameOver && !this.state.pinchWarning) {
        this.saveGame();
      }
    }, 5000);

    requestAnimationFrame((now) => this.loop(now));
  }

  async restoreFromIDBIfNeeded(localSave) {
    try {
      const idbSave = await readSaveFromIDB();
      if (!idbSave) return;
      const localScore = localSave ? scoreSaveProgress(localSave) : -1;
      const idbScore = scoreSaveProgress(idbSave);
      const idbNewer = (idbSave.savedAt || 0) > (localSave?.savedAt || 0);
      if (!localSave || idbScore > localScore || (idbScore === localScore && idbNewer)) {
        persistSaveEverywhere(idbSave);
        if (!this.started) {
          this.refreshTitleSaveUI(idbSave);
        }
      }
    } catch {
      // Ignore IDB errors
    }
  }

  peekSavedData() {
    return readBestLocalSave();
  }

  refreshTitleSaveUI(savedData) {
    const btnCont = document.getElementById('btnContinue');
    const btnNew = document.getElementById('btnStartNew');
    const summaryEl = document.getElementById('savedSummaryPill');
    if (savedData) {
      btnCont.classList.remove('hidden');
      btnNew.className = 'btn-secondary';
      btnNew.textContent = '🚪 Start New Game';
      const tCount =
        (Array.isArray(savedData.collectedTreasures) ? savedData.collectedTreasures.length : 0) +
        (Array.isArray(savedData.collectedIslandTreasures) ? savedData.collectedIslandTreasures.length : 0);
      const dCount = Array.isArray(savedData.defeatedDragons) ? savedData.defeatedDragons.length : 0;
      const iCount = Array.isArray(savedData.discoveredIslands) ? savedData.discoveredIslands.length : 0;
      const aCount =
        typeof savedData.acornBalance === 'number'
          ? savedData.acornBalance
          : Array.isArray(savedData.collectedAcorns)
          ? savedData.collectedAcorns.length
          : 0;
      summaryEl.textContent = `💾 Saved Odyssey: 🏆 ${tCount} Relics • 🐉 ${dCount} Monsters • 🏝️ ${iCount} Islands • 🪙 ${aCount} Drachmas`;
      summaryEl.classList.remove('hidden');
    }
  }

  createFreshState() {
    const fogSet = new Set();
    const state = {
      player: {
        x: 335,
        y: 2155,
        facingAngle: -0.45,
        moving: false,
        hp: 5,
        maxHp: 5
      },
      ship: {
        x: SHIP_START.x,
        y: SHIP_START.y,
        angle: 0,
        moving: false,
        hull: 3,
        maxHull: 3
      },
      inBoat: false,
      shipWake: [],
      pinchTimer: 0,
      pinchWarning: 0,
      hullInvuln: 0,
      barrierCooldown: 0,
      gameOver: false,
      lastSafeSpot: {
        type: 'mainland',
        x: 3295,
        y: 1848,
        shipX: SHIP_START.x,
        shipY: SHIP_START.y,
        label: 'The Argo Pier'
      },
      camera: { x: 0, y: 1500 },
      mapView: { cx: WORLD_WIDTH * 0.52, cy: WORLD_HEIGHT * 0.5, zoom: 0.27 },
      fogSet,
      trailHistory: [{ x: 335, y: 2155 }],
      discoveredLandmarks: [...LANDMARKS.filter(l => l.discoveredByDefault).map(l => l.id), 'dawn_treader'],
      discoveredIslands: [],
      talkedNpcs: [],
      tools: ['map'],
      revealedTreasures: TREASURES.filter(t => t.revealedByDefault).map(t => t.id),
      collectedTreasures: [],
      collectedIslandTreasures: [],
      collectedAcorns: [],
      acornBalance: 0,
      collectedKeyIds: [],
      keysHeld: 0,
      unlockedLairs: [],
      defeatedDragons: [],
      skills: {}, // { skillId: level }
      cooldowns: { slash: 0, bolt: 0, shield: 0, spin: 0, meteor: 0, heal: 0, dash: 0 },
      shieldTimer: 0,
      invulnTimer: 0,
      dashTimer: 0,
      portalCooldown: 0,
      goldSlowTimer: 0,
      activeDragons: [],
      activeSerpents: [],
      defeatedSerpents: [],
      activatedRunes: [],
      litDarkBeacons: [],
      sunPillarsSolved: false,
      sunPillarTimers: {},
      meteors: [],
      slashes: [],
      projectiles: [],
      floatingTexts: [],
      chimeProgress: 0,
      litBraziers: [],
      waypoint: null,
      moveTarget: null,
      selectedLandmarkId: null,
      selectedIslandId: null,
      nearbyInteractable: null,
      activeDialogue: null,
      mapOpen: false,
      journalOpen: false,
      skillsOpen: false,
      victoryShown: false,
      particles: [],
      whirlwinds: WHIRLWINDS.map(w => ({ ...w, x: w.cx, y: w.cy }))
    };
    this.revealFogAround(state, state.player.x, state.player.y, 330);
    this.syncWorldDragons(state);
    return state;
  }

  // Spawn any wild or unlocked-lair dragons that haven't been defeated yet
  spawnDragonInstance(def, lairRef = null) {
    return {
      ...def,
      x: def.homeX,
      y: def.homeY,
      hp: def.maxHp,
      angle: 0,
      fireCooldown: 1.2 + Math.random() * 0.8,
      specialCooldown: 3.5 + Math.random() * 1.5,
      dashBurstTimer: 0,
      hitFlash: 0,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      lairRef
    };
  }

  syncWorldDragons(state) {
    const existingIds = new Set(state.activeDragons.map(d => d.id));
    for (const wd of WILD_DRAGONS) {
      if (!state.defeatedDragons.includes(wd.id) && !existingIds.has(wd.id)) {
        state.activeDragons.push(this.spawnDragonInstance(wd));
        existingIds.add(wd.id);
      }
    }
    for (const lair of MAINLAND_LAIRS) {
      if (state.unlockedLairs.includes(lair.id) && !state.defeatedDragons.includes(lair.dragon.id) && !existingIds.has(lair.dragon.id)) {
        state.activeDragons.push(this.spawnDragonInstance(lair.dragon, lair));
        existingIds.add(lair.dragon.id);
      }
    }
    // Sync Legendary Island unlocked lair bosses (including Twin Dragons!)
    for (const leg of LEGENDARY_ISLANDS) {
      if (leg.lair && state.unlockedLairs.includes(leg.lair.id)) {
        if (!state.defeatedDragons.includes(leg.lair.dragon.id) && !existingIds.has(leg.lair.dragon.id)) {
          state.activeDragons.push(this.spawnDragonInstance(leg.lair.dragon, leg.lair));
          existingIds.add(leg.lair.dragon.id);
        }
        if (leg.lair.twinDragon && !state.defeatedDragons.includes(leg.lair.twinDragon.id) && !existingIds.has(leg.lair.twinDragon.id)) {
          state.activeDragons.push(this.spawnDragonInstance(leg.lair.twinDragon, leg.lair));
          existingIds.add(leg.lair.twinDragon.id);
        }
      }
    }
    // Sync Patrolling Sea Serpents!
    const existingSerpents = new Set((state.activeSerpents || []).map(s => s.id));
    for (const sp of SEA_SERPENTS) {
      if (!(state.defeatedSerpents || []).includes(sp.id) && !existingSerpents.has(sp.id)) {
        state.activeSerpents.push({
          ...sp,
          x: sp.homeX,
          y: sp.homeY,
          hp: sp.maxHp,
          angle: 0,
          fireCooldown: 1.8,
          hitFlash: 0
        });
      }
    }
  }

  buildSaveData() {
    // Only update lastSafeSpot when safely on dry land (never in the middle of moving-island ocean channels!)
    if (!this.state.inBoat && !this.state.gameOver) {
      const isl = getIslandAtPoint(this.state.player.x, this.state.player.y, 12, this.time);
      if (isl) {
        this.state.lastSafeSpot = { type: 'island', islandId: isl.id, label: isl.name };
      } else if (!isInWater(this.state.player.x, this.state.player.y, this.time)) {
        const reg = getRegionAt(this.state.player.x, this.state.player.y, this.time);
        this.state.lastSafeSpot = {
          type: 'mainland',
          x: this.state.player.x,
          y: this.state.player.y,
          shipX: SHIP_START.x,
          shipY: SHIP_START.y,
          label: reg.name
        };
      }
    }
    return {
      savedAt: Date.now(),
      player: this.state.player,
      ship: this.state.ship,
      inBoat: this.state.inBoat,
      lastSafeSpot: this.state.lastSafeSpot,
      fogKeys: Array.from(this.state.fogSet).slice(-4000),
      trailHistory: this.state.trailHistory.slice(-260),
      discoveredLandmarks: this.state.discoveredLandmarks,
      discoveredIslands: this.state.discoveredIslands,
      talkedNpcs: this.state.talkedNpcs,
      tools: this.state.tools,
      revealedTreasures: this.state.revealedTreasures,
      collectedTreasures: this.state.collectedTreasures,
      collectedIslandTreasures: this.state.collectedIslandTreasures,
      collectedAcorns: this.state.collectedAcorns,
      acornBalance: this.state.acornBalance,
      collectedKeyIds: this.state.collectedKeyIds,
      keysHeld: this.state.keysHeld,
      unlockedLairs: this.state.unlockedLairs,
      defeatedDragons: this.state.defeatedDragons,
      skills: this.state.skills,
      chimeProgress: this.state.chimeProgress,
      litBraziers: this.state.litBraziers,
      activatedRunes: this.state.activatedRunes,
      litDarkBeacons: this.state.litDarkBeacons,
      sunPillarsSolved: this.state.sunPillarsSolved,
      defeatedSerpents: this.state.defeatedSerpents,
      waypoint: this.state.waypoint,
      victoryShown: this.state.victoryShown
    };
  }

  saveGame() {
    try {
      const data = this.buildSaveData();
      const ok = persistSaveEverywhere(data);
      if (ok) this.flashSavedIndicator();
    } catch {
      // Ignore storage quota errors
    }
  }

  flashSavedIndicator() {
    const btn = document.getElementById('btnSave');
    if (!btn) return;
    btn.textContent = '💾 Saved ✓';
    clearTimeout(this.saveFlashTimer);
    this.saveFlashTimer = setTimeout(() => {
      btn.textContent = '💾 Save';
    }, 1400);
  }

  applySaveData(data) {
    this.state = this.createFreshState();
    if (data.player) Object.assign(this.state.player, data.player);
    if (data.ship) Object.assign(this.state.ship, data.ship);
    if (typeof this.state.player.maxHp !== 'number' || this.state.player.maxHp < 5) this.state.player.maxHp = 5;
    if (typeof this.state.player.hp !== 'number' || this.state.player.hp <= 0) this.state.player.hp = this.state.player.maxHp;
    if (typeof this.state.ship.maxHull !== 'number' || this.state.ship.maxHull < 3) this.state.ship.maxHull = 3;
    if (typeof this.state.ship.hull !== 'number' || this.state.ship.hull <= 0) this.state.ship.hull = this.state.ship.maxHull;

    this.state.inBoat = !!data.inBoat;
    if (data.lastSafeSpot) this.state.lastSafeSpot = data.lastSafeSpot;
    if (Array.isArray(data.fogKeys)) this.state.fogSet = new Set(data.fogKeys);
    if (Array.isArray(data.trailHistory)) this.state.trailHistory = data.trailHistory;
    if (Array.isArray(data.discoveredLandmarks)) {
      this.state.discoveredLandmarks = Array.from(new Set([...this.state.discoveredLandmarks, ...data.discoveredLandmarks]));
    }
    if (Array.isArray(data.discoveredIslands)) this.state.discoveredIslands = data.discoveredIslands;
    if (Array.isArray(data.talkedNpcs)) this.state.talkedNpcs = data.talkedNpcs;
    if (Array.isArray(data.tools)) this.state.tools = Array.from(new Set(['map', ...data.tools]));
    if (Array.isArray(data.revealedTreasures)) this.state.revealedTreasures = data.revealedTreasures;
    if (Array.isArray(data.collectedTreasures)) this.state.collectedTreasures = data.collectedTreasures;
    if (Array.isArray(data.collectedIslandTreasures)) this.state.collectedIslandTreasures = data.collectedIslandTreasures;
    if (Array.isArray(data.collectedAcorns)) this.state.collectedAcorns = data.collectedAcorns;
    // If migrating from an older v1/v2 save without acornBalance, grant spendable acorns equal to collected acorns!
    if (typeof data.acornBalance === 'number') {
      this.state.acornBalance = data.acornBalance;
    } else if (Array.isArray(data.collectedAcorns)) {
      this.state.acornBalance = data.collectedAcorns.length;
    }
    if (Array.isArray(data.collectedKeyIds)) this.state.collectedKeyIds = data.collectedKeyIds;
    if (typeof data.keysHeld === 'number') this.state.keysHeld = data.keysHeld;
    if (Array.isArray(data.unlockedLairs)) this.state.unlockedLairs = data.unlockedLairs;
    if (Array.isArray(data.defeatedDragons)) this.state.defeatedDragons = data.defeatedDragons;
    if (data.skills && typeof data.skills === 'object') this.state.skills = data.skills;
    if (typeof data.chimeProgress === 'number') this.state.chimeProgress = data.chimeProgress;
    if (Array.isArray(data.litBraziers)) this.state.litBraziers = data.litBraziers;
    if (Array.isArray(data.activatedRunes)) this.state.activatedRunes = data.activatedRunes;
    if (Array.isArray(data.litDarkBeacons)) this.state.litDarkBeacons = data.litDarkBeacons;
    this.state.sunPillarsSolved = !!data.sunPillarsSolved;
    if (Array.isArray(data.defeatedSerpents)) this.state.defeatedSerpents = data.defeatedSerpents;
    if (data.waypoint) this.state.waypoint = data.waypoint;
    this.state.victoryShown = !!data.victoryShown;
    this.state.activeDragons = [];
    this.state.activeSerpents = [];
    this.syncWorldDragons(this.state);
  }

  loadGame() {
    try {
      const data = this.peekSavedData();
      if (!data) return false;
      this.applySaveData(data);
      return true;
    } catch {
      return false;
    }
  }

  exportSaveFile() {
    const data = this.buildSaveData();
    persistSaveEverywhere(data);
    const raw = JSON.stringify(data);
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'odyssey-save.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    this.sound.playSaveChime();
    this.showToast('⬇️', 'Save File Exported!', 'Saved odyssey-save.json — you can import it on any browser or URL!');
  }

  async copySaveLink() {
    const data = this.buildSaveData();
    persistSaveEverywhere(data);
    const token = encodeSaveToHashToken(data);
    if (!token) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}#save=${token}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        this.sound.playSaveChime();
        this.showToast('🔗', 'Save Link Copied!', 'Bookmark this URL (Cmd+D) or paste it anytime — works even if your browser clears data!');
        return;
      }
    } catch {
      // Fallback prompt below
    }
    window.prompt('Copy or bookmark this Save Link:', shareUrl);
  }

  importSaveFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = expandCompactSave(JSON.parse(String(reader.result || '')));
        if (!parsed || typeof parsed !== 'object' || !parsed.player) {
          this.showToast('⚠️', 'Invalid Save File', 'Please pick a valid save JSON file.');
          return;
        }
        this.applySaveData(parsed);
        if (this.state.inBoat) this.respawnAtSafeSpot();
        this.saveGame();
        this.sound.init();
        this.sound.playTreasureFanfare();
        if (!this.started) this.startAdventure();
        else {
          this.toggleJournal(false);
          this.snapCamera();
          this.updateHUD();
        }
        this.showToast('⬆️', 'Progress Restored!', 'Your saved Odyssey progress has been loaded!');
      } catch {
        this.showToast('⚠️', 'Could Not Read Save', 'That file could not be loaded as a save file.');
      }
    };
    reader.readAsText(file);
  }

  resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.worldCanvas.width = Math.floor(window.innerWidth * dpr);
    this.worldCanvas.height = Math.floor(window.innerHeight * dpr);
    this.worldCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  bindUI() {
    document.getElementById('btnStartNew').addEventListener('click', () => {
      if (this.peekSavedData()) {
        const ok = window.confirm('Start a brand-new Odyssey from Mount Olympus? (Your previous save will be replaced.)');
        if (!ok) return;
      }
      this.sound.init();
      this.sound.playDiscoverLandmark();
      this.state = this.createFreshState();
      this.saveGame();
      this.startAdventure();
      this.showToast('⚔️', 'Welcome to Odyssey Quest!', 'Collect 🗝️ Keys to unlock 🐉 Monster Lairs, fight with [F], and spend 🪙 Drachmas on Olympian Blessings [K]!');
    });

    const fileInput = document.getElementById('saveFileInput');
    fileInput.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) this.importSaveFile(f);
      e.target.value = '';
    });
    document.getElementById('btnTitleImport').addEventListener('click', () => fileInput.click());
    document.getElementById('btnImportSave').addEventListener('click', () => fileInput.click());
    document.getElementById('btnExportSave').addEventListener('click', () => this.exportSaveFile());
    document.getElementById('btnCopySaveLink').addEventListener('click', () => this.copySaveLink());

    document.getElementById('btnContinue').addEventListener('click', () => {
      this.sound.init();
      this.loadGame();
      // If the saved session was mid-ocean (e.g. near the Clashing Rocks), respawn safely on the last safe island/pier!
      if (this.state.inBoat) {
        this.respawnAtSafeSpot();
      }
      this.startAdventure();
      this.showToast('🧭', 'Welcome Back, Greek Hero!', 'Your keys, Olympian blessings, The Argo, and sea chart are ready!');
    });

    document.getElementById('btnOpenMap').addEventListener('click', () => this.toggleMap());
    document.getElementById('minimapFrame').addEventListener('click', () => this.toggleMap());
    document.getElementById('btnCloseMap').addEventListener('click', () => this.toggleMap(false));

    document.getElementById('btnSkills').addEventListener('click', () => this.toggleSkills());
    document.getElementById('btnCloseSkills').addEventListener('click', () => this.toggleSkills(false));

    document.getElementById('btnAttack').addEventListener('click', () => this.performSwordSlash());
    document.getElementById('btnSkillBolt').addEventListener('click', () => this.castStarlightBolt());
    document.getElementById('btnSkillShield').addEventListener('click', () => this.castGoldenShield());
    document.getElementById('btnSkillSpin').addEventListener('click', () => this.castWhirlwindSlash());
    document.getElementById('btnSkillMeteor').addEventListener('click', () => this.castStarfallMeteor());
    document.getElementById('btnSkillHeal').addEventListener('click', () => this.castPhoenixHeal());

    document.getElementById('btnBoatAction').addEventListener('click', () => {
      if (this.state.nearbyInteractable && (this.state.nearbyInteractable.type === 'board_ship' || this.state.nearbyInteractable.type === 'land_ship')) {
        this.interactWith(this.state.nearbyInteractable);
      }
    });

    document.getElementById('btnZoomIn').addEventListener('click', () => {
      this.state.mapView.zoom = Math.min(0.55, this.state.mapView.zoom * 1.25);
    });
    document.getElementById('btnZoomOut').addEventListener('click', () => {
      this.state.mapView.zoom = Math.max(0.11, this.state.mapView.zoom / 1.25);
    });
    document.getElementById('btnCenterMe').addEventListener('click', () => {
      this.state.mapView.cx = this.state.inBoat ? this.state.ship.x : this.state.player.x;
      this.state.mapView.cy = this.state.inBoat ? this.state.ship.y : this.state.player.y;
    });
    document.getElementById('btnCenterShip').addEventListener('click', () => {
      this.state.mapView.cx = this.state.ship.x;
      this.state.mapView.cy = this.state.ship.y;
      this.state.mapView.zoom = Math.max(0.22, this.state.mapView.zoom);
      this.selectShipCard();
    });
    document.getElementById('btnCenterNarnia').addEventListener('click', () => {
      this.state.mapView.cx = WORLD_WIDTH * 0.5;
      this.state.mapView.cy = WORLD_HEIGHT * 0.5;
      this.state.mapView.zoom = 0.27;
    });

    document.getElementById('btnClearPin').addEventListener('click', () => {
      this.state.waypoint = null;
      this.updateClearPinButton();
      this.saveGame();
    });

    document.getElementById('btnPinLandmark').addEventListener('click', () => {
      if (this.state.selectedIslandId) {
        const isl = getIslandById(this.state.selectedIslandId);
        if (!isl) return;
        this.state.waypoint = { x: isl.cx, y: isl.cy, label: isl.name };
        this.sound.playPinDrop();
        this.updateClearPinButton();
        this.saveGame();
        this.showToast('📍', 'Compass Pin Placed!', `Sail toward ${isl.name}!`);
        return;
      }
      if (this.state.selectedLandmarkId === '__ship__') {
        this.state.waypoint = { x: this.state.ship.x, y: this.state.ship.y, label: 'The Argo' };
        this.sound.playPinDrop();
        this.updateClearPinButton();
        this.saveGame();
        return;
      }
      const lm = LANDMARKS.find(l => l.id === this.state.selectedLandmarkId);
      if (!lm) return;
      this.state.waypoint = { x: lm.x, y: lm.y, label: lm.name };
      this.sound.playPinDrop();
      this.updateClearPinButton();
      this.saveGame();
      this.showToast('📍', 'Compass Pin Placed!', `Follow the golden arrow to ${lm.name}.`);
    });

    document.getElementById('btnFastTravel').addEventListener('click', () => {
      if (this.state.selectedIslandId) {
        const isl = getIslandById(this.state.selectedIslandId);
        if (!isl || !this.state.discoveredIslands.includes(isl.id)) return;
        this.state.inBoat = false;
        this.state.player.x = isl.dock.landX;
        this.state.player.y = isl.dock.landY;
        this.state.ship.x = isl.dock.seaX;
        this.state.ship.y = isl.dock.seaY;
        this.state.moveTarget = null;
        this.spawnBurst(this.state.player.x, this.state.player.y, '#fde047', 26);
        this.sound.playBoardShip();
        this.toggleMap(false);
        this.snapCamera();
        this.updateHUD();
        this.showToast('⛵', `Sailed to ${isl.name}!`, 'Look for the island Key & Monster Lair!');
        this.saveGame();
        return;
      }

      if (this.state.selectedLandmarkId === '__ship__') {
        this.boardShip();
        this.toggleMap(false);
        this.snapCamera();
        return;
      }

      const lm = LANDMARKS.find(l => l.id === this.state.selectedLandmarkId);
      if (!lm || !this.state.discoveredLandmarks.includes(lm.id)) return;
      this.state.inBoat = false;
      if (lm.id === 'dawn_treader') {
        this.state.player.x = 3295;
        this.state.player.y = 1848;
        this.state.ship.x = SHIP_START.x;
        this.state.ship.y = SHIP_START.y;
        this.state.ship.angle = 0;
      } else {
        this.state.player.x = lm.x;
        this.state.player.y = lm.y + 42;
        if (isInWater(this.state.player.x, this.state.player.y)) this.state.player.y = lm.y;
      }
      this.state.moveTarget = null;
      this.spawnBurst(this.state.player.x, this.state.player.y, '#fde047', 26);
      this.sound.playDiscoverLandmark();
      this.toggleMap(false);
      this.snapCamera();
      this.updateHUD();
      this.saveGame();
    });

    document.getElementById('btnJournal').addEventListener('click', () => this.toggleJournal());
    document.getElementById('btnCloseJournal').addEventListener('click', () => this.toggleJournal(false));

    document.getElementById('btnSave').addEventListener('click', () => {
      if (this.state.gameOver) return;
      if (this.state.pinchWarning > 0) {
        this.showToast('⚠️', 'Cannot Save While Crushed!', 'Steer clear of the Clashing Rocks first!');
        return;
      }
      this.sound.init();
      this.saveGame();
      this.sound.playSaveChime();
      this.showToast('💾', 'Odyssey Saved!', 'If you get shipwrecked or defeated, you can Retry From Last Safe Harbor!');
    });

    document.getElementById('btnRetrySave').addEventListener('click', () => {
      document.getElementById('gameOverModal').classList.remove('visible');
      this.sound.init();
      if (!this.loadGame()) {
        this.state = this.createFreshState();
      }
      const safeLabel = this.respawnAtSafeSpot();
      this.saveGame();
      this.snapCamera();
      this.updateHUD();
      this.sound.playDiscoverLandmark();
      this.showToast('⚓', `Safe Restart at ${safeLabel}!`, 'Full Hull & Hearts restored! The Argo is safely moored at the dock.');
    });

    document.getElementById('btnGameOverNew').addEventListener('click', () => {
      document.getElementById('gameOverModal').classList.remove('visible');
      this.state = this.createFreshState();
      this.saveGame();
      this.snapCamera();
      this.updateHUD();
      this.sound.playDiscoverLandmark();
    });

    document.getElementById('btnCompass').addEventListener('click', () => this.triggerFireflyGuide());

    document.getElementById('btnMute').addEventListener('click', (e) => {
      this.sound.init();
      const muted = this.sound.toggleMute();
      e.currentTarget.textContent = muted ? '🔇' : '🔊';
    });

    document.getElementById('btnMusic').addEventListener('click', (e) => {
      this.sound.init();
      const on = this.sound.toggleMusic();
      e.currentTarget.textContent = on ? '🎵' : '🔕';
    });

    document.getElementById('btnDialogueNext').addEventListener('click', () => this.advanceDialogue());

    document.getElementById('btnResetGame').addEventListener('click', () => {
      if (!window.confirm('Reset and start a brand-new Odyssey? (Your current progress will be cleared.)')) return;
      this.toggleJournal(false);
      this.state = this.createFreshState();
      this.saveGame();
      this.snapCamera();
      this.updateHUD();
      this.showToast('🏛️', 'New Odyssey Quest!', 'You stepped through the Temple Gate of Hermes once again!');
    });

    document.getElementById('btnKeepExploring').addEventListener('click', () => {
      document.getElementById('victoryModal').classList.remove('visible');
    });

    document.getElementById('btnPlayAgain').addEventListener('click', () => {
      document.getElementById('victoryModal').classList.remove('visible');
      this.state = this.createFreshState();
      this.saveGame();
      this.snapCamera();
      this.updateHUD();
      this.sound.playDiscoverLandmark();
    });

    // Map Pan/Drag/Zoom
    this.fullMapCanvas.addEventListener('mousedown', (e) => {
      this.mapDrag = {
        active: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        origCx: this.state.mapView.cx,
        origCy: this.state.mapView.cy
      };
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.mapDrag.active || !this.state.mapOpen) return;
      const dx = e.clientX - this.mapDrag.startX;
      const dy = e.clientY - this.mapDrag.startY;
      if (Math.hypot(dx, dy) > 6) this.mapDrag.moved = true;
      if (this.mapDrag.moved) {
        const rect = this.fullMapCanvas.getBoundingClientRect();
        const scaleCanvasToCss = this.fullMapCanvas.width / rect.width;
        this.state.mapView.cx = this.mapDrag.origCx - (dx * scaleCanvasToCss) / this.state.mapView.zoom;
        this.state.mapView.cy = this.mapDrag.origCy - (dy * scaleCanvasToCss) / this.state.mapView.zoom;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (!this.mapDrag.active) return;
      const wasClick = !this.mapDrag.moved;
      this.mapDrag.active = false;
      if (wasClick && this.state.mapOpen && e.target === this.fullMapCanvas) {
        this.handleFullMapClick(e);
      }
    });

    this.fullMapCanvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.state.mapOpen) return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
        this.state.mapView.zoom = Math.max(0.11, Math.min(0.55, this.state.mapView.zoom * factor));
      },
      { passive: false }
    );
  }

  bindInputs() {
    window.addEventListener('keydown', (e) => {
      if (!this.started) return;
      const code = e.code;

      if (code === 'KeyM') {
        e.preventDefault();
        if (this.state.journalOpen) this.toggleJournal(false);
        if (this.state.skillsOpen) this.toggleSkills(false);
        this.toggleMap();
        return;
      }
      if (code === 'KeyR') {
        e.preventDefault();
        if (this.state.mapOpen) this.toggleMap(false);
        if (this.state.skillsOpen) this.toggleSkills(false);
        this.toggleJournal();
        return;
      }
      if (code === 'KeyK') {
        e.preventDefault();
        if (this.state.mapOpen) this.toggleMap(false);
        if (this.state.journalOpen) this.toggleJournal(false);
        this.toggleSkills();
        return;
      }
      if (code === 'Escape') {
        if (this.state.mapOpen) this.toggleMap(false);
        if (this.state.journalOpen) this.toggleJournal(false);
        if (this.state.skillsOpen) this.toggleSkills(false);
        if (this.state.activeDialogue) this.closeDialogue();
        return;
      }

      if (this.state.mapOpen || this.state.journalOpen || this.state.skillsOpen) return;

      if (code === 'KeyC') {
        this.triggerFireflyGuide();
        return;
      }
      if (code === 'KeyF' || code === 'KeyJ') {
        e.preventDefault();
        if (!this.state.activeDialogue) this.performSwordSlash();
        return;
      }
      if (code === 'Digit1') {
        if (!this.state.activeDialogue) this.castStarlightBolt();
        return;
      }
      if (code === 'Digit2') {
        if (!this.state.activeDialogue) this.castGoldenShield();
        return;
      }
      if (code === 'Digit3') {
        if (!this.state.activeDialogue) this.castWhirlwindSlash();
        return;
      }
      if (code === 'Digit4') {
        if (!this.state.activeDialogue) this.castStarfallMeteor();
        return;
      }
      if (code === 'Digit5') {
        if (!this.state.activeDialogue) this.castPhoenixHeal();
        return;
      }
      if (code === 'ShiftLeft' || code === 'ShiftRight') {
        if (!this.state.activeDialogue) this.performDash();
        return;
      }

      if (code === 'Space' || code === 'KeyE' || code === 'Enter') {
        if (this.state.activeDialogue) {
          e.preventDefault();
          this.advanceDialogue();
          return;
        }
        if (this.state.nearbyInteractable) {
          e.preventDefault();
          this.interactWith(this.state.nearbyInteractable);
          return;
        }
        // Pressing SPACE while fighting a dragon swings your sword too!
        if (code === 'Space') {
          e.preventDefault();
          this.performSwordSlash();
          return;
        }
      }

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(code)) {
        this.keys.add(code);
        this.state.moveTarget = null;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    // Click-to-walk / Click-to-attack-dragon / Click-to-interact
    this.worldCanvas.addEventListener('mousedown', (e) => {
      if (!this.started || this.state.mapOpen || this.state.journalOpen || this.state.skillsOpen) return;
      this.sound.init();

      if (this.state.activeDialogue) {
        this.advanceDialogue();
        return;
      }

      const rect = this.worldCanvas.getBoundingClientRect();
      const worldX = e.clientX - rect.left + this.state.camera.x;
      const worldY = e.clientY - rect.top + this.state.camera.y;

      // Clicking directly on an active dragon or sea serpent attacks it!
      for (const foe of [...this.state.activeDragons, ...(this.state.activeSerpents || [])]) {
        if (foe.hp <= 0) continue;
        if (Math.hypot(worldX - foe.x, worldY - (foe.y - 14)) < 72) {
          const px = this.state.inBoat ? this.state.ship.x : this.state.player.x;
          const py = this.state.inBoat ? this.state.ship.y : this.state.player.y;
          this.state.player.facingAngle = Math.atan2(foe.y - py, foe.x - px);
          if (this.state.inBoat) {
            this.state.ship.angle = Math.atan2(foe.y - py, foe.x - px);
            this.performSwordSlash();
          } else if (Math.hypot(foe.x - px, foe.y - py) < 125) {
            this.performSwordSlash();
          } else if (this.state.skills.starlight_bolt) {
            this.castStarlightBolt(foe);
          } else {
            this.state.moveTarget = { x: foe.x, y: foe.y };
            this.performSwordSlash();
          }
          return;
        }
      }

      if (
        this.state.nearbyInteractable &&
        Math.hypot(worldX - this.state.nearbyInteractable.x, worldY - this.state.nearbyInteractable.y) < 88
      ) {
        this.interactWith(this.state.nearbyInteractable);
        return;
      }

      this.state.moveTarget = { x: worldX, y: worldY };
    });
  }

  startAdventure() {
    this.started = true;
    document.getElementById('titleOverlay').classList.remove('visible');
    document.getElementById('hud').classList.remove('hidden');
    this.snapCamera();
    this.updateHUD();
    if (!this.storageAvailable) {
      this.showToast('⚠️', 'Private Mode Detected', 'Your browser is blocking auto-save. Use a normal window or ⬇️ Export Save inside Log (R)!');
    }
  }

  snapCamera() {
    const viewW = window.innerWidth;
    const viewH = window.innerHeight;
    const tx = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const ty = this.state.inBoat ? this.state.ship.y : this.state.player.y;
    this.state.camera.x = tx - viewW / 2;
    this.state.camera.y = ty - viewH / 2;
  }

  // ==================== COMBAT & ACORN SKILLS ====================

  getAttackPower() {
    return 1 + (this.state.skills.dragon_blade || 0);
  }

  spawnFloatingText(x, y, text, color = '#fef08a') {
    this.state.floatingTexts.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  performSwordSlash() {
    if (this.state.cooldowns.slash > 0) return;
    this.state.cooldowns.slash = 0.32;

    const px = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const py = this.state.inBoat ? this.state.ship.y : this.state.player.y;
    const dmg = this.getAttackPower();

    // When aboard the Dawn Treader, [F] fires a blazing 3-bolt Starlight Cannon Broadside at Sea Serpents & Dragons!
    if (this.state.inBoat) {
      this.sound.playSkillCast();
      let aimAngle = this.state.ship.angle;
      let bestTarget = null;
      let bestD = 560;
      for (const foe of [...this.state.activeSerpents, ...this.state.activeDragons]) {
        if (foe.hp <= 0) continue;
        const d = Math.hypot(foe.x - px, foe.y - py);
        if (d < bestD) { bestD = d; bestTarget = foe; }
      }
      if (bestTarget) aimAngle = Math.atan2(bestTarget.y - py, bestTarget.x - px);
      for (const spread of [-0.14, 0, 0.14]) {
        const a = aimAngle + spread;
        this.state.projectiles.push({
          x: px + Math.cos(a) * 32,
          y: py - 14 + Math.sin(a) * 32,
          vx: Math.cos(a) * 460,
          vy: Math.sin(a) * 460,
          radius: 10,
          color: '#fde047',
          fromDragon: false,
          homing: false,
          damage: dmg,
          life: 1.5
        });
      }
      this.spawnBurst(px + Math.cos(aimAngle) * 32, py - 14, '#fde047', 12);
      return;
    }

    this.sound.playSwordSwing();

    // Auto-face nearest close dragon so combat feels responsive for an 8-year-old!
    let angle = this.state.player.facingAngle;
    let nearest = null;
    let bestD = 140;
    for (const dr of this.state.activeDragons) {
      if (dr.hp <= 0) continue;
      const d = Math.hypot(dr.x - px, dr.y - py);
      if (d < bestD) {
        bestD = d;
        nearest = dr;
      }
    }
    if (nearest) {
      angle = Math.atan2(nearest.y - py, nearest.x - px);
      this.state.player.facingAngle = angle;
    }

    const radius = 86;
    this.state.slashes.push({
      x: px,
      y: py,
      angle,
      radius,
      fiery: (this.state.skills.dragon_blade || 0) > 0,
      whirlwind: false,
      life: 0.2,
      maxLife: 0.2
    });

    // Hit Dragons in front arc!
    for (const dr of this.state.activeDragons) {
      if (dr.hp <= 0) continue;
      const dist = Math.hypot(dr.x - px, dr.y - py);
      if (dist <= radius + 36) {
        const aToDr = Math.atan2(dr.y - py, dr.x - px);
        const diff = Math.abs(Math.atan2(Math.sin(aToDr - angle), Math.cos(aToDr - angle)));
        if (diff <= 1.25 || dist < 52) {
          this.damageDragon(dr, dmg, Math.cos(aToDr) * 34, Math.sin(aToDr) * 34);
        }
      }
    }

    // Strike Goldwater Sun Pillars with Sword!
    const goldIsl = LEGENDARY_ISLANDS.find(i => i.id === 'leg_goldwater');
    if (goldIsl && goldIsl.sunPillars && !this.state.sunPillarsSolved) {
      for (const sp of goldIsl.sunPillars) {
        if (Math.hypot(sp.x - px, sp.y - py) <= radius + 28) {
          this.strikeSunPillar(sp);
        }
      }
    }

    // Sword Deflection! Slash an incoming dragon fireball to send it flying right back!
    for (const pr of this.state.projectiles) {
      if (!pr.fromDragon) continue;
      const d = Math.hypot(pr.x - px, pr.y - py);
      if (d <= radius + 24) {
        pr.fromDragon = false;
        pr.vx = -pr.vx * 1.45;
        pr.vy = -pr.vy * 1.45;
        pr.color = '#fde047';
        pr.damage = dmg + 1;
        pr.life = 1.6;
        this.sound.playShieldBlock();
        this.spawnFloatingText(pr.x, pr.y - 16, 'DEFLECT!', '#fde047');
        this.spawnBurst(pr.x, pr.y, '#fde047', 10);
      }
    }
  }

  strikeSunPillar(sp) {
    if (this.state.sunPillarsSolved) return;
    this.state.sunPillarTimers[sp.id] = 12.0;
    this.sound.playChime(2);
    this.spawnBurst(sp.x, sp.y - 34, '#fde047', 20);
    this.spawnFloatingText(sp.x, sp.y - 60, '☀️ LIT!', '#fde047');

    const goldIsl = LEGENDARY_ISLANDS.find(i => i.id === 'leg_goldwater');
    if (goldIsl && goldIsl.sunPillars.every(p => (this.state.sunPillarTimers[p.id] || 0) > 0)) {
      this.state.sunPillarsSolved = true;
      this.sound.playDiscoverLandmark();
      this.showToast('☀️', 'All 3 Helios Pillars Ignited!', 'The Chalice of King Midas chest north of the pool is now UNLOCKED!');
      this.saveGame();
    }
  }

  castStarfallMeteor() {
    if (!this.state.skills.starfall_meteor) {
      this.showToast('☄️', 'Blessing Locked!', 'Open ⚡ Blessings (K) and spend 7 Golden Drachmas to unlock Helios’s Solar Meteor!');
      return;
    }
    if (this.state.cooldowns.meteor > 0) return;
    this.state.cooldowns.meteor = 7.5;
    this.sound.playSkillCast();

    const px = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const py = this.state.inBoat ? this.state.ship.y : this.state.player.y;

    // Pick up to 3 nearby dragons/serpents, or drop 3 meteors in a ring around player!
    const foes = [...this.state.activeDragons, ...this.state.activeSerpents]
      .filter(f => f.hp > 0 && Math.hypot(f.x - px, f.y - py) < 520)
      .sort((a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py));

    for (let i = 0; i < 3; i++) {
      let mx, my;
      if (foes[i]) {
        mx = foes[i].x;
        my = foes[i].y;
      } else if (foes[0]) {
        const a = (i * Math.PI * 2) / 3;
        mx = foes[0].x + Math.cos(a) * 65;
        my = foes[0].y + Math.sin(a) * 65;
      } else {
        const a = (i * Math.PI * 2) / 3 + this.state.player.facingAngle;
        mx = px + Math.cos(a) * 140;
        my = py + Math.sin(a) * 140;
      }
      this.state.meteors.push({
        x: mx,
        y: my,
        radius: 92,
        damage: this.getAttackPower() + 4,
        hitDone: false,
        life: 0.72,
        maxLife: 0.72
      });
    }
    this.spawnFloatingText(px, py - 48, '☄️ SOLAR METEOR!', '#fb923c');
  }

  castPhoenixHeal() {
    if (!this.state.skills.phoenix_heal) {
      this.showToast('🏺', 'Blessing Locked!', 'Open ⚡ Blessings (K) and spend 6 Golden Drachmas to unlock Ambrosia Heal!');
      return;
    }
    if (this.state.cooldowns.heal > 0) return;
    this.state.cooldowns.heal = 14.0;
    this.sound.playHealChime();

    this.state.player.hp = Math.min(this.state.player.maxHp, this.state.player.hp + 3);
    if (this.state.inBoat) {
      this.state.ship.hull = Math.min(this.state.ship.maxHull || 3, (this.state.ship.hull ?? 3) + 1);
    }
    const px = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const py = this.state.inBoat ? this.state.ship.y : this.state.player.y;
    this.spawnBurst(px, py - 16, '#fb7185', 28);
    this.spawnBurst(px, py - 16, '#fde047', 20);
    this.spawnFloatingText(px, py - 48, this.state.inBoat ? '+3 ❤️ +1 ⛵' : '+3 ❤️ HEAL!', '#fda4af');
    this.updateHUD();
  }

  damageSerpent(srp, amount) {
    if (srp.hp <= 0) return;
    srp.hp = Math.max(0, srp.hp - amount);
    srp.hitFlash = 0.18;
    this.sound.playDragonHit();
    this.spawnBurst(srp.x, srp.y, '#67e8f9', 16);
    this.spawnFloatingText(srp.x, srp.y - 36, `-${amount}!`, '#fde047');

    if (srp.hp <= 0) {
      if (!this.state.defeatedSerpents.includes(srp.id)) this.state.defeatedSerpents.push(srp.id);
      const reward = srp.acornReward || 4;
      this.state.acornBalance += reward;
      // Alpha / Guardian serpents repair +1 Hull; regular ocean serpents keep the sea genuinely risky!
      const hullMsg = srp.isAlpha || srp.id.startsWith('serpent_') ? ' & repaired +1 Ship Hull!' : '!';
      if (srp.isAlpha || srp.id.startsWith('serpent_')) {
        this.state.ship.hull = Math.min(this.state.ship.maxHull || 3, (this.state.ship.hull ?? 3) + 1);
      }
      this.sound.playDragonDefeat();
      this.spawnBurst(srp.x, srp.y, '#facc15', 40);
      this.spawnFloatingText(srp.x, srp.y - 48, `+${reward} 🪙!`, '#fde047');
      this.showToast('🐍', `Defeated ${srp.name}!`, `Won +${reward} Golden Drachmas${hullMsg}`);
      this.updateHUD();
      this.saveGame();
    }
  }

  castStarlightBolt(explicitTarget = null) {
    if (!this.state.skills.starlight_bolt) {
      this.showToast('⚡', 'Blessing Locked!', 'Open ⚡ Blessings (K) and spend 3 Golden Drachmas to unlock Zeus’s Thunderbolt!');
      return;
    }
    if (this.state.cooldowns.bolt > 0) return;
    this.state.cooldowns.bolt = 1.5;
    this.sound.playSkillCast();

    const px = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const py = this.state.inBoat ? this.state.ship.y : this.state.player.y;

    // Auto-aim at nearest dragon in range
    let target = explicitTarget;
    if (!target) {
      let bestD = 560;
      for (const dr of this.state.activeDragons) {
        if (dr.hp <= 0) continue;
        const d = Math.hypot(dr.x - px, dr.y - py);
        if (d < bestD) { bestD = d; target = dr; }
      }
    }
    const angle = target
      ? Math.atan2(target.y - py, target.x - px)
      : this.state.inBoat
      ? this.state.ship.angle
      : this.state.player.facingAngle;

    this.state.projectiles.push({
      x: px + Math.cos(angle) * 24,
      y: py - 14 + Math.sin(angle) * 24,
      vx: Math.cos(angle) * 470,
      vy: Math.sin(angle) * 470,
      radius: 12,
      color: '#fde047',
      fromDragon: false,
      homing: true,
      damage: this.getAttackPower() + 1,
      life: 1.9
    });
    this.spawnBurst(px, py - 14, '#fde047', 10);
  }

  castGoldenShield() {
    if (!this.state.skills.aslan_shield) {
      this.showToast('🛡️', 'Blessing Locked!', 'Open ⚡ Blessings (K) and spend 4 Golden Drachmas to unlock Athena’s Aegis Shield!');
      return;
    }
    if (this.state.cooldowns.shield > 0) return;
    this.state.cooldowns.shield = 9.0;
    this.state.shieldTimer = 5.0;
    this.sound.playSkillCast();
    const px = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const py = this.state.inBoat ? this.state.ship.y : this.state.player.y;
    this.spawnBurst(px, py - 14, '#facc15', 22);
    this.spawnFloatingText(px, py - 46, 'AEGIS SHIELD!', '#fde047');
  }

  castWhirlwindSlash() {
    if (!this.state.skills.whirlwind_slash) {
      this.showToast('🌊', 'Blessing Locked!', 'Open ⚡ Blessings (K) and spend 5 Golden Drachmas to unlock Poseidon’s Maelstrom!');
      return;
    }
    if (this.state.cooldowns.spin > 0) return;
    this.state.cooldowns.spin = 5.5;
    this.sound.playSkillCast();
    this.sound.playSwordSwing();

    const px = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const py = this.state.inBoat ? this.state.ship.y : this.state.player.y;
    const radius = 148;
    const dmg = this.getAttackPower() + 2;

    this.state.slashes.push({
      x: px,
      y: py,
      angle: 0,
      radius,
      whirlwind: true,
      life: 0.36,
      maxLife: 0.36
    });
    this.spawnBurst(px, py - 12, '#fde047', 30);

    for (const dr of this.state.activeDragons) {
      if (dr.hp <= 0) continue;
      const d = Math.hypot(dr.x - px, dr.y - py);
      if (d <= radius + 34) {
        const a = Math.atan2(dr.y - py, dr.x - px);
        this.damageDragon(dr, dmg, Math.cos(a) * 65, Math.sin(a) * 65);
      }
    }
    for (const srp of this.state.activeSerpents || []) {
      if (srp.hp <= 0) continue;
      if (Math.hypot(srp.x - px, srp.y - py) <= radius + 36) {
        this.damageSerpent(srp, dmg);
      }
    }

    // Blast away all nearby dragon fireballs!
    for (let i = this.state.projectiles.length - 1; i >= 0; i--) {
      const pr = this.state.projectiles[i];
      if (pr.fromDragon && Math.hypot(pr.x - px, pr.y - py) <= radius + 24) {
        this.spawnBurst(pr.x, pr.y, '#fef08a', 8);
        this.state.projectiles.splice(i, 1);
      }
    }
  }

  performDash() {
    if (!this.state.skills.swift_boots || this.state.cooldowns.dash > 0) return;
    this.state.cooldowns.dash = 2.2;
    this.state.dashTimer = 0.24;
    this.state.invulnTimer = Math.max(this.state.invulnTimer, 0.32);
    this.sound.playCompassPulse();
    const px = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const py = this.state.inBoat ? this.state.ship.y : this.state.player.y;
    this.spawnBurst(px, py, '#bae6fd', 14);
  }

  damageDragon(dr, amount, knockX = 0, knockY = 0) {
    if (dr.hp <= 0) return;
    dr.hp = Math.max(0, dr.hp - amount);
    dr.hitFlash = 0.18;
    dr.x += knockX;
    dr.y += knockY;
    this.sound.playDragonHit();
    this.spawnBurst(dr.x, dr.y - 16, '#fb923c', 14);
    this.spawnFloatingText(dr.x, dr.y - 44, `-${amount}!`, '#fef08a');

    if (dr.hp <= 0) {
      this.onDragonDefeated(dr);
    }
  }

  onDragonDefeated(dr) {
    if (!this.state.defeatedDragons.includes(dr.id)) {
      this.state.defeatedDragons.push(dr.id);
    }
    const reward = dr.acornReward || 4;
    this.state.acornBalance += reward;
    // Heal +1 heart on every dragon victory!
    this.state.player.hp = Math.min(this.state.player.maxHp, this.state.player.hp + 1);

    this.sound.playDragonDefeat();
    this.spawnBurst(dr.x, dr.y - 15, '#facc15', 44);
    this.spawnBurst(dr.x, dr.y - 15, '#f97316', 26);
    this.spawnFloatingText(dr.x, dr.y - 52, `+${reward} 🪙 DRACHMAS!`, '#fde047');

    const extra = dr.lairRef && dr.lairRef.hoardName ? ` Found ${dr.lairRef.hoardIcon} ${dr.lairRef.hoardName} &` : '';
    this.showToast(
      '🐉',
      `Victory! Defeated ${dr.name}!`,
      `${extra} Won +${reward} Golden Drachmas! Press [K] to unlock Olympian Blessings!`
    );

    this.updateHUD();
    this.saveGame();
  }

  getTotalTreasures() {
    return this.state.collectedTreasures.length + this.state.collectedIslandTreasures.length;
  }

  checkTreasureMilestones(prevTotal) {
    const now = this.getTotalTreasures();
    if (prevTotal < 2 && now >= 2) {
      this.sound.playUnlockLair();
      this.showToast('🔮', "Circe's Island & Medium Isles Unlocked!", '2 Relics hunted! Sail NE to Circe’s Island (Aeaea)!');
    } else if (prevTotal < 3 && now >= 3) {
      this.sound.playUnlockLair();
      this.showToast('🔥', 'Mount Etna (Volcano Isle) Unlocked!', '3 Relics hunted! Sail SE to battle the Twin Drakons & Fire Geysers!');
    } else if (prevTotal < 4 && now >= 4) {
      this.sound.playUnlockLair();
      this.showToast('🌊', 'Island of King Midas Unlocked!', '4 Relics hunted! Solve the 3 Helios Sun Pillars & beware the Midas Pool!');
    } else if (prevTotal < 6 && now >= 6) {
      this.sound.playUnlockLair();
      this.showToast('🌑', 'Isle of Tartarus Unlocked!', '6 Relics hunted! Light all 4 Starlight Beacons to banish Hades’s shadow mist!');
    } else if (prevTotal < 8 && now >= 8) {
      this.sound.playUnlockLair();
      this.showToast('⭐', 'Garden of the Hesperides Unlocked!', '8 Relics hunted! Face Python, Celestial Dragon King at the far Aegean!');
    }
  }

  respawnAtSafeSpot() {
    this.state.gameOver = false;
    this.state.inBoat = false;
    this.state.moveTarget = null;
    this.state.pinchTimer = 0;
    this.state.pinchWarning = 0;
    this.state.projectiles = [];
    this.state.player.hp = this.state.player.maxHp;
    this.state.ship.hull = this.state.ship.maxHull || 3;
    this.state.invulnTimer = 2.5;
    this.state.hullInvuln = 2.5;

    // Reset any half-fought dragons back to home so player never respawns under immediate dragon fire
    for (const dr of this.state.activeDragons) {
      if (dr.hp > 0) {
        dr.x = dr.homeX;
        dr.y = dr.homeY;
        dr.hp = dr.maxHp;
      }
    }

    const spot = this.state.lastSafeSpot;
    // 1. Try respawning on the last visited safe island (at its live dock coordinates!)
    if (spot && spot.type === 'island' && spot.islandId) {
      const isl = getIslandById(spot.islandId, this.time);
      if (isl && isl.dock) {
        const hazards = getSeaHazardsInRect(isl.dock.seaX - 200, isl.dock.seaY - 200, isl.dock.seaX + 200, isl.dock.seaY + 200, this.time);
        const dockClear = !hazards.movers.some(m => Math.hypot(isl.dock.seaX - m.x, isl.dock.seaY - m.y) < m.radius + 55);
        if (dockClear) {
          this.state.player.x = isl.dock.landX;
          this.state.player.y = isl.dock.landY;
          this.state.ship.x = isl.dock.seaX;
          this.state.ship.y = isl.dock.seaY;
          this.state.ship.angle = isl.dock.angle;
          this.state.standingIslandId = isl.id;
          return isl.name;
        }
      }
    }

    // 2. Fallback: Respawn safely on Mainland Greece (or The Argo Pier if spot was unsafe)
    if (spot && spot.type === 'mainland' && !isInWater(spot.x, spot.y, this.time)) {
      this.state.player.x = spot.x;
      this.state.player.y = spot.y;
      this.state.ship.x = SHIP_START.x;
      this.state.ship.y = SHIP_START.y;
      this.state.ship.angle = 0;
      this.state.standingIslandId = null;
      return spot.label || 'The Argo Pier';
    }

    // 3. Guaranteed safe default: The Argo Pier!
    this.state.player.x = 3295;
    this.state.player.y = 1848;
    this.state.ship.x = SHIP_START.x;
    this.state.ship.y = SHIP_START.y;
    this.state.ship.angle = 0;
    this.state.standingIslandId = null;
    return 'The Argo Pier';
  }

  triggerGameOver(icon, title, reason) {
    if (this.state.gameOver) return;
    this.state.gameOver = true;
    this.state.moveTarget = null;
    this.sound.playShipwreck();
    const px = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const py = this.state.inBoat ? this.state.ship.y : this.state.player.y;
    this.spawnBurst(px, py, '#ef4444', 44);
    this.spawnBurst(px, py, '#f59e0b', 30);

    document.getElementById('gameOverIcon').textContent = icon;
    document.getElementById('gameOverTitle').textContent = title;
    document.getElementById('gameOverReason').textContent = reason;
    document.getElementById('gameOverStats').innerHTML = `
      <div class="feature-pill">🏆 ${this.getTotalTreasures()} Relics</div>
      <div class="feature-pill">🐉 ${this.state.defeatedDragons.length} Monsters Slain</div>
      <div class="feature-pill">🏝️ ${this.state.discoveredIslands.length} Islands</div>
      <div class="feature-pill">🪙 ${this.state.acornBalance} Drachmas</div>
    `;
    document.getElementById('gameOverModal').classList.add('visible');
  }

  damageShipHull(amount = 1, reason = 'The Argo’s hull broke apart in the treacherous Aegean Sea!') {
    if (this.state.hullInvuln > 0 || this.state.gameOver) return;
    if (this.state.shieldTimer > 0) {
      this.sound.playShieldBlock();
      this.spawnFloatingText(this.state.ship.x, this.state.ship.y - 52, 'SHIELDED!', '#fde047');
      return;
    }
    this.state.ship.hull = Math.max(0, (this.state.ship.hull ?? 3) - amount);
    this.state.hullInvuln = 1.45;
    this.sound.playHullCreak();
    this.spawnBurst(this.state.ship.x, this.state.ship.y, '#fbbf24', 18);
    this.spawnFloatingText(this.state.ship.x, this.state.ship.y - 52, '-1 ⛵ HULL!', '#fca5a5');
    this.updateHUD();
    if (this.state.ship.hull <= 0) {
      this.triggerGameOver('💥 ⛵ 🌊', 'Shipwrecked!', reason);
    }
  }

  damagePlayer(amount = 1) {
    if (this.state.invulnTimer > 0 || this.state.gameOver) return;
    if (this.state.shieldTimer > 0) {
      this.sound.playShieldBlock();
      const px = this.state.inBoat ? this.state.ship.x : this.state.player.x;
      const py = this.state.inBoat ? this.state.ship.y : this.state.player.y;
      this.spawnFloatingText(px, py - 42, 'BLOCKED!', '#fde047');
      return;
    }

    this.state.player.hp = Math.max(0, this.state.player.hp - amount);
    this.state.invulnTimer = 1.25;
    this.sound.playPlayerHurt();
    const px = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const py = this.state.inBoat ? this.state.ship.y : this.state.player.y;
    this.spawnBurst(px, py - 15, '#ef4444', 16);
    this.spawnFloatingText(px, py - 40, '-1 ❤️', '#fca5a5');
    this.updateHUD();

    if (this.state.player.hp <= 0) {
      this.triggerGameOver(
        '🐉 💔 ⚔️',
        'Defeated in Battle!',
        'The mythic beast overwhelmed you! Unlock stronger Olympian Blessings (K) or deflect fireballs with [F] and try again!'
      );
    }
  }

  // ==================== OLYMPIAN BLESSINGS SHOP MODAL ====================

  toggleSkills(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !this.state.skillsOpen;
    this.state.skillsOpen = next;
    const modal = document.getElementById('skillsModal');
    if (next) {
      this.sound.playMapOpen();
      this.renderSkillsShop();
      modal.classList.add('visible');
    } else {
      this.sound.playMapClose();
      modal.classList.remove('visible');
    }
  }

  renderSkillsShop() {
    document.getElementById('skillsAcornBalance').textContent = `🪙 ${this.state.acornBalance} Drachmas Available`;
    const grid = document.getElementById('skillsGrid');
    grid.innerHTML = '';

    for (const sk of SKILLS) {
      const lvl = this.state.skills[sk.id] || 0;
      const maxed = lvl >= sk.maxLevel;
      const cost = sk.cost + lvl * 2;
      const canAfford = !maxed && this.state.acornBalance >= cost;

      const card = document.createElement('div');
      card.className = `treasure-card${maxed ? ' found' : ''}`;
      const badge = maxed
        ? sk.maxLevel > 1
          ? `★ MAX (Lv.${lvl})`
          : '✓ Unlocked'
        : sk.maxLevel > 1
        ? `Lv.${lvl}/${sk.maxLevel}`
        : `Key: ${sk.hotkey}`;

      card.innerHTML = `
        <div class="treasure-card-top">
          <div class="treasure-card-title">
            <span class="treasure-card-icon">${sk.icon}</span>
            <span>${sk.name}</span>
          </div>
          <span class="treasure-status">${badge}</span>
        </div>
        <p class="treasure-card-desc">${sk.desc}</p>
      `;

      if (!maxed) {
        const buyBtn = document.createElement('button');
        buyBtn.className = canAfford ? 'btn-primary btn-small' : 'btn-secondary';
        buyBtn.textContent = canAfford ? `⚡ Unlock for ${cost} 🪙` : `Need ${cost} 🪙 Drachmas`;
        buyBtn.disabled = !canAfford;
        if (!canAfford) buyBtn.style.opacity = '0.6';
        buyBtn.addEventListener('click', () => this.buySkill(sk, cost));
        card.appendChild(buyBtn);
      }

      grid.appendChild(card);
    }
  }

  buySkill(sk, cost) {
    if (this.state.acornBalance < cost) return;
    this.state.acornBalance -= cost;
    this.state.skills[sk.id] = (this.state.skills[sk.id] || 0) + 1;

    if (sk.id === 'heart_narnia') {
      this.state.player.maxHp += 2;
      this.state.player.hp = this.state.player.maxHp;
    }

    this.sound.playTreasureFanfare();
    this.renderSkillsShop();
    this.updateHUD();
    this.saveGame();
    this.showToast(sk.icon, `Blessing Unlocked: ${sk.name}!`, sk.desc);
  }

  // ==================== MAP & JOURNAL ====================

  toggleMap(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !this.state.mapOpen;
    this.state.mapOpen = next;
    const modal = document.getElementById('mapModal');
    if (next) {
      this.sound.playMapOpen();
      const activeX = this.state.inBoat ? this.state.ship.x : this.state.player.x;
      const activeY = this.state.inBoat ? this.state.ship.y : this.state.player.y;
      if (activeX > 3150 || activeX < 0 || activeY < 0 || activeY > WORLD_HEIGHT) {
        this.state.mapView.cx = activeX;
        this.state.mapView.cy = activeY;
        this.state.mapView.zoom = 0.2;
      } else {
        this.state.mapView.cx = WORLD_WIDTH * 0.56;
        this.state.mapView.cy = WORLD_HEIGHT * 0.5;
        this.state.mapView.zoom = 0.26;
      }
      modal.classList.add('visible');
      this.updateClearPinButton();
    } else {
      this.sound.playMapClose();
      modal.classList.remove('visible');
      this.state.selectedLandmarkId = null;
      this.state.selectedIslandId = null;
      document.getElementById('landmarkCard').classList.add('hidden');
    }
  }

  toggleJournal(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !this.state.journalOpen;
    this.state.journalOpen = next;
    const modal = document.getElementById('journalModal');
    if (next) {
      this.sound.playMapOpen();
      this.renderJournalCards();
      modal.classList.add('visible');
    } else {
      this.sound.playMapClose();
      modal.classList.remove('visible');
    }
  }

  renderJournalCards() {
    document.getElementById('voyageSummaryBadge').textContent =
      `🐉 ${this.state.defeatedDragons.length} Monsters • 🏝️ ${this.state.discoveredIslands.length} Islands • 💎 ${this.state.collectedIslandTreasures.length} Relics`;

    const grid = document.getElementById('treasureGrid');
    grid.innerHTML = '';

    for (const tr of TREASURES) {
      const found = this.state.collectedTreasures.includes(tr.id);
      const revealed = this.state.revealedTreasures.includes(tr.id) || this.state.tools.includes('spyglass');

      const card = document.createElement('div');
      card.className = `treasure-card${found ? ' found' : ''}`;
      const desc = found
        ? tr.story
        : revealed
        ? `🗺️ Clue: ${tr.clue}`
        : '❓ Uncharted Mystery — Talk to Greek heroes across the land or visit Athena at Delphi to reveal this relic’s Red X on your map!';

      card.innerHTML = `
        <div class="treasure-card-top">
          <div class="treasure-card-title">
            <span class="treasure-card-icon">${found || revealed ? tr.icon : '❓'}</span>
            <span>${found || revealed ? tr.name : 'Hidden Sacred Relic'}</span>
          </div>
          <span class="treasure-status">${found ? '✓ Found!' : revealed ? 'On Map' : 'Secret'}</span>
        </div>
        <p class="treasure-card-desc">${desc}</p>
      `;

      if (!found && revealed) {
        const pinBtn = document.createElement('button');
        pinBtn.className = 'btn-secondary';
        pinBtn.textContent = '📍 Pin This Clue on My Map';
        pinBtn.addEventListener('click', () => {
          this.state.waypoint = { x: tr.x, y: tr.y, label: tr.name };
          this.sound.playPinDrop();
          this.toggleJournal(false);
          this.showToast('📍', `Pinned: ${tr.name}`, 'Follow the golden compass arrow & check your minimap!');
          this.saveGame();
        });
        card.appendChild(pinBtn);
      }

      grid.appendChild(card);
    }
  }

  selectShipCard() {
    this.state.selectedIslandId = null;
    this.state.selectedLandmarkId = '__ship__';
    document.getElementById('lmIcon').textContent = '⛵';
    document.getElementById('lmName').textContent = 'The Argo';
    document.getElementById('lmDesc').textContent = 'Jason’s legendary Greek trireme! Board her to sail past the Clashing Rocks across the infinite Aegean Sea!';
    document.getElementById('btnFastTravel').textContent = '⛵ Board The Argo';
    document.getElementById('btnFastTravel').classList.remove('hidden');
    document.getElementById('landmarkCard').classList.remove('hidden');
  }

  handleFullMapClick(e) {
    const rect = this.fullMapCanvas.getBoundingClientRect();
    const canvasX = ((e.clientX - rect.left) / rect.width) * this.fullMapCanvas.width;
    const canvasY = ((e.clientY - rect.top) / rect.height) * this.fullMapCanvas.height;

    const { cx, cy, zoom } = this.state.mapView;
    const clickX = cx + (canvasX - this.fullMapCanvas.width / 2) / zoom;
    const clickY = cy + (canvasY - this.fullMapCanvas.height / 2) / zoom;
    const hitWorldRadius = 26 / zoom;

    if (Math.hypot(clickX - this.state.ship.x, clickY - this.state.ship.y) < hitWorldRadius) {
      this.sound.playPinDrop();
      this.selectShipCard();
      return;
    }

    for (const lm of LANDMARKS) {
      if (!this.state.discoveredLandmarks.includes(lm.id)) continue;
      if (Math.hypot(clickX - lm.x, clickY - lm.y) < hitWorldRadius) {
        this.state.selectedIslandId = null;
        this.state.selectedLandmarkId = lm.id;
        this.sound.playPinDrop();
        document.getElementById('lmIcon').textContent = lm.icon;
        document.getElementById('lmName').textContent = lm.name;
        document.getElementById('lmDesc').textContent = lm.description;
        document.getElementById('btnFastTravel').textContent = '✨ Fast Travel';
        document.getElementById('btnFastTravel').classList.remove('hidden');
        document.getElementById('landmarkCard').classList.remove('hidden');
        return;
      }
    }

    const nearbyIslands = getIslandsInRect(clickX - 500, clickY - 500, clickX + 500, clickY + 500, this.time);
    for (const isl of nearbyIslands) {
      if (Math.hypot(clickX - isl.cx, clickY - isl.cy) < Math.max(isl.baseRadius, hitWorldRadius)) {
        const locked = this.getTotalTreasures() < (isl.requiredTreasures || 0);
        if (locked) {
          this.sound.playBarrierBounce();
          this.state.selectedLandmarkId = null;
          this.state.selectedIslandId = null;
          document.getElementById('lmIcon').textContent = '🔒';
          document.getElementById('lmName').textContent = `${isl.sizeLabel} (Sealed)`;
          document.getElementById('lmDesc').textContent = `Hunt ${isl.requiredTreasures} Total Relics to break Poseidon’s sea barrier (You have ${this.getTotalTreasures()}/${isl.requiredTreasures}).`;
          document.getElementById('btnFastTravel').classList.add('hidden');
          document.getElementById('landmarkCard').classList.remove('hidden');
          return;
        }
        const discovered = this.state.discoveredIslands.includes(isl.id);
        this.sound.playPinDrop();
        if (discovered) {
          this.state.selectedLandmarkId = null;
          this.state.selectedIslandId = isl.id;
          const foundCount = isl.treasures.filter(t => this.state.collectedIslandTreasures.includes(t.id)).length;
          const lairTxt = isl.lair
            ? this.state.defeatedDragons.includes(isl.lair.dragon.id)
              ? ' • 🐉 Lair Cleared'
              : ` • 🐉 Lv.${isl.tier} Monster Lair`
            : '';
          document.getElementById('lmIcon').textContent = '🏝️';
          document.getElementById('lmName').textContent = isl.name;
          document.getElementById('lmDesc').textContent = `${isl.sizeLabel} • ${foundCount}/${isl.treasures.length} Loot${lairTxt}`;
          document.getElementById('btnFastTravel').textContent = '⛵ Sail Here';
          document.getElementById('btnFastTravel').classList.remove('hidden');
          document.getElementById('landmarkCard').classList.remove('hidden');
        } else {
          this.state.selectedLandmarkId = null;
          this.state.selectedIslandId = null;
          document.getElementById('landmarkCard').classList.add('hidden');
          this.state.waypoint = { x: isl.cx, y: isl.cy, label: 'Uncharted Island' };
          this.updateClearPinButton();
          this.saveGame();
        }
        return;
      }
    }

    this.state.selectedLandmarkId = null;
    this.state.selectedIslandId = null;
    document.getElementById('landmarkCard').classList.add('hidden');
    this.state.waypoint = { x: clickX, y: clickY, label: 'Compass Pin' };
    this.sound.playPinDrop();
    this.updateClearPinButton();
    this.saveGame();
  }

  updateClearPinButton() {
    const btn = document.getElementById('btnClearPin');
    if (this.state.waypoint) btn.classList.remove('hidden');
    else btn.classList.add('hidden');
  }

  boardShip() {
    // Remember the safe island or pier we departed from so a shipwreck always restarts safely on dry land!
    const departIsl = getIslandAtPoint(this.state.player.x, this.state.player.y, 45, this.time);
    if (departIsl) {
      this.state.lastSafeSpot = { type: 'island', islandId: departIsl.id, label: departIsl.name };
    } else if (!this.state.lastSafeSpot || this.state.lastSafeSpot.type !== 'island') {
      this.state.lastSafeSpot = {
        type: 'mainland',
        x: 3295,
        y: 1848,
        shipX: SHIP_START.x,
        shipY: SHIP_START.y,
        label: 'The Argo Pier'
      };
    }
    this.state.inBoat = true;
    this.state.moveTarget = null;
    this.state.player.x = this.state.ship.x;
    this.state.player.y = this.state.ship.y;
    if (!this.state.tools.includes('shovel')) this.state.tools.push('shovel');
    this.sound.playBoardShip();
    this.spawnBurst(this.state.ship.x, this.state.ship.y - 20, '#fde047', 24);
    this.updateHUD();
    this.showToast('⛵', 'Aboard The Argo!', 'Brave the Clashing Rocks & sail east across the infinite Aegean Sea!');
    this.saveGame();
  }

  disembarkShip(landing) {
    this.state.inBoat = false;
    this.state.moveTarget = null;
    this.state.player.x = landing.x;
    this.state.player.y = landing.y;
    this.state.pinchTimer = 0;
    this.state.pinchWarning = 0;
    this.sound.playAnchor();
    this.spawnBurst(landing.x, landing.y, '#fef08a', 20);
    const isHomePort =
      landing.label === 'The Argo Pier' ||
      landing.label === 'Iolcus Shore' ||
      landing.label === 'Dawn Treader Pier' ||
      landing.label === 'Cair Paravel Shore';
    if (isHomePort) {
      this.state.ship.hull = this.state.ship.maxHull || 3;
    }
    if (landing.island) this.discoverIslandIfNew(landing.island);
    this.updateHUD();
    this.showToast(
      '⚓',
      `Landed at ${landing.label}!`,
      isHomePort
        ? 'The Argo Hull repaired to full! Explore Harbor of Iolcus or sail back out anytime!'
        : 'Find the 🗝️ Key to unlock the Monster Lair & dig Red X mythic relics!'
    );
    this.saveGame();
  }

  discoverIslandIfNew(isl) {
    if (!isl || this.state.discoveredIslands.includes(isl.id)) return;
    this.state.discoveredIslands.push(isl.id);
    this.sound.playDiscoverLandmark();
    this.spawnBurst(isl.cx, isl.cy, '#fde047', 30);
    this.updateHUD();
    this.showToast(
      '🏝️',
      `New Island Discovered: ${isl.name}!`,
      `${isl.biome.label} (Danger Lv.${isl.tier}) — Hunt its Key & Monster Lair!`
    );
    this.saveGame();
  }

  unlockDragonLair(lair) {
    if (this.state.unlockedLairs.includes(lair.id)) return;
    const req = lair.keysRequired || 1;
    if (this.state.keysHeld < req) {
      this.sound.playWindBump();
      this.showToast(
        '🔒',
        `Needs ${req} Lair Key${req > 1 ? 's' : ''}!`,
        `You have ${this.state.keysHeld} 🗝️ Key(s). Look for golden 🗝️ Keys on your Map (M)!`
      );
      return;
    }

    this.state.keysHeld -= req;
    this.state.unlockedLairs.push(lair.id);
    this.sound.playUnlockLair();
    this.sound.playDragonRoar();
    this.spawnBurst(lair.x, lair.y - 16, '#facc15', 36);
    this.spawnBurst(lair.x, lair.y - 16, '#f97316', 24);

    // Awaken the Dragon Boss (and Twin Dragon on Dragon Island!)
    if (!this.state.defeatedDragons.includes(lair.dragon.id)) {
      const already = this.state.activeDragons.find(d => d.id === lair.dragon.id);
      if (!already) {
        const dr = this.spawnDragonInstance(lair.dragon, lair);
        dr.y = lair.y - 24;
        this.state.activeDragons.push(dr);
      }
    }
    if (lair.twinDragon && !this.state.defeatedDragons.includes(lair.twinDragon.id)) {
      const alreadyTwin = this.state.activeDragons.find(d => d.id === lair.twinDragon.id);
      if (!alreadyTwin) {
        const twin = this.spawnDragonInstance(lair.twinDragon, lair);
        twin.y = lair.y + 24;
        this.state.activeDragons.push(twin);
      }
    }

    this.updateHUD();
    this.saveGame();
    this.showToast(
      '🐉',
      `${lair.name} Unlocked!`,
      `${lair.dragon.name} awakens! Press [F] to Slash (deflect fireballs!) & [1/2/3] for Skills!`
    );
  }

  triggerFireflyGuide() {
    this.sound.init();
    this.sound.playCompassPulse();

    const px = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const py = this.state.inBoat ? this.state.ship.y : this.state.player.y;
    let target = this.state.waypoint;
    let label = 'your Compass Pin';

    if (!target && this.state.inBoat) {
      const nextIsl = findNearestUndiscoveredIsland(px, py, this.state.discoveredIslands);
      if (nextIsl) { target = { x: nextIsl.cx, y: nextIsl.cy }; label = 'an Uncharted Island!'; }
    }
    if (!target && !this.state.inBoat) {
      // Guide to nearest key if player has 0 keys and there's a locked lair nearby!
      const curIsl = getIslandAtPoint(px, py, 20);
      if (curIsl) {
        if (curIsl.key && !this.state.collectedKeyIds.includes(curIsl.key.id)) {
          target = { x: curIsl.key.x, y: curIsl.key.y };
          label = `🗝️ ${curIsl.key.name}`;
        } else if (curIsl.lair && !this.state.unlockedLairs.includes(curIsl.lair.id)) {
          target = { x: curIsl.lair.x, y: curIsl.lair.y };
          label = `🐉 ${curIsl.lair.name}`;
        } else {
          const nextTr = curIsl.treasures.find(t => !this.state.collectedIslandTreasures.includes(t.id));
          if (nextTr) { target = { x: nextTr.x, y: nextTr.y }; label = `Hidden Treasure on ${curIsl.name}`; }
        }
      }
    }
    if (!target) {
      const nextKey = MAINLAND_KEYS.find(k => !this.state.collectedKeyIds.includes(k.id));
      if (nextKey) { target = { x: nextKey.x, y: nextKey.y }; label = `🗝️ ${nextKey.name}`; }
    }
    if (!target) {
      const nextIsl = findNearestUndiscoveredIsland(px, py, this.state.discoveredIslands);
      if (nextIsl) { target = { x: nextIsl.cx, y: nextIsl.cy }; label = 'a New Dragon Island'; }
    }

    if (!target) return;
    if (!this.state.waypoint) this.state.waypoint = { x: target.x, y: target.y, label };

    const angle = Math.atan2(target.y - py, target.x - px);
    for (let i = 0; i < 20; i++) {
      const speed = 75 + i * 16;
      const spread = (Math.random() - 0.5) * 0.22;
      this.state.particles.push({
        x: px, y: py - 16,
        vx: Math.cos(angle + spread) * speed,
        vy: Math.sin(angle + spread) * speed,
        size: 3.5 + Math.random() * 2.5,
        color: i % 2 === 0 ? '#fde047' : '#ffffff',
        life: 1.1, maxLife: 1.1
      });
    }
    this.showToast('✨', 'Firefly Guide!', `Follow the golden compass arrow toward ${label}`);
  }

  openDialogue(npc) {
    if (npc.id === 'aslan' || npc.id === 'npc_ramandu') {
      // Aslan & Ramandu always heal you to full health!
      this.state.player.hp = this.state.player.maxHp;
      this.updateHUD();
    }

    if (npc.legendaryHint) {
      this.state.activeDialogue = {
        npc,
        lines: [
          `Hail, brave hero! Welcome to this mythic island of the Aegean Sea!`,
          npc.legendaryHint
        ],
        index: 0,
        firstTime: !this.state.talkedNpcs.includes(npc.id)
      };
      this.sound.playTalk();
      this.renderDialogueBox();
      return;
    }

    if (npc.islandName) {
      const nextIsl = findNearestUndiscoveredIsland(npc.x, npc.y, this.state.discoveredIslands);
      let dirText = 'further east across the Aegean Sea';
      if (nextIsl) {
        const dx = nextIsl.cx - npc.x;
        const dy = nextIsl.cy - npc.y;
        const ns = dy < -260 ? 'North' : dy > 260 ? 'South' : '';
        const ew = dx > 260 ? 'East' : dx < -260 ? 'West' : '';
        dirText = `${ns}${ns && ew ? '-' : ''}${ew || 'East'} across the waves`;
      }
      this.state.activeDialogue = {
        npc,
        lines: [
          `Ahoy, brave Argonaut! Welcome to ${npc.islandName}!`,
          `Find the hidden 🗝️ Lair Key on this island to unlock the Monster Lair, fight with [F], and win big Golden Drachma rewards!`,
          `When you’re ready for tougher monsters, sail ${dirText} — I’ve pinned a brand-new uncharted Greek island on your Aegean Chart!`
        ],
        index: 0,
        firstTime: !this.state.talkedNpcs.includes(npc.id),
        nextIslandHint: nextIsl
      };
      this.sound.playTalk();
      this.renderDialogueBox();
      return;
    }

    const alreadyMet = this.state.talkedNpcs.includes(npc.id);
    let lines = alreadyMet ? npc.linesAfter : npc.linesIntro;
    if (npc.id === 'aslan' && this.state.collectedTreasures.length >= TREASURES.length) lines = npc.linesVictory;
    lines = lines.map(l => l.replace('{FOUND}', String(this.state.collectedTreasures.length)));

    this.state.activeDialogue = { npc, lines, index: 0, firstTime: !alreadyMet };
    this.sound.playTalk();
    this.renderDialogueBox();
  }

  renderDialogueBox() {
    const dlg = this.state.activeDialogue;
    if (!dlg) return;
    document.getElementById('dialogueBox').classList.remove('hidden');
    document.getElementById('dialogueSpeaker').textContent = dlg.npc.name;
    document.getElementById('dialogueTitle').textContent = dlg.npc.title;
    document.getElementById('dialogueText').textContent = dlg.lines[dlg.index];
    document.getElementById('dialogueStep').textContent = `${dlg.index + 1} / ${dlg.lines.length}`;
    document.getElementById('btnDialogueNext').textContent =
      dlg.index < dlg.lines.length - 1 ? 'Next ▸ (SPACE)' : 'Got It! ✓ (SPACE)';
  }

  advanceDialogue() {
    const dlg = this.state.activeDialogue;
    if (!dlg) return;
    if (dlg.index < dlg.lines.length - 1) {
      dlg.index++;
      this.sound.playTalk();
      this.renderDialogueBox();
    } else {
      const npc = dlg.npc;
      const wasFirst = dlg.firstTime;
      const nextHint = dlg.nextIslandHint;
      this.closeDialogue();

      if (nextHint) {
        this.state.waypoint = { x: nextHint.cx, y: nextHint.cy, label: 'Uncharted Island' };
        this.sound.playPinDrop();
        if (!this.state.talkedNpcs.includes(npc.id)) this.state.talkedNpcs.push(npc.id);
        this.saveGame();
        return;
      }

      if (wasFirst) {
        if (!this.state.talkedNpcs.includes(npc.id)) this.state.talkedNpcs.push(npc.id);
        if (npc.givesTool && !this.state.tools.includes(npc.givesTool)) {
          this.state.tools.push(npc.givesTool);
          this.sound.playTreasureFanfare();
          this.spawnBurst(this.state.player.x, this.state.player.y - 20, '#facc15', 30);
          const names = {
            shovel: ['⛏️', "Hero's Bronze Shovel!", 'Walk to any Red X mound and press SPACE to dig!'],
            lantern: ['🏮', "Hephaestus's Forge Torch!", 'Melts Boreas ice chests & lights Olympic Braziers!'],
            spyglass: ['🔭', "Athena's Owl Spyglass!", 'All hidden Sacred Relics & Greek heroes are now marked on your Map!']
          };
          const [icon, title, desc] = names[npc.givesTool];
          this.showToast(icon, `Received: ${title}`, desc);
          if (npc.givesTool === 'spyglass') {
            for (const tr of TREASURES) {
              if (!this.state.revealedTreasures.includes(tr.id)) this.state.revealedTreasures.push(tr.id);
            }
          }
        }
        if (npc.revealsTreasure && !this.state.revealedTreasures.includes(npc.revealsTreasure)) {
          this.state.revealedTreasures.push(npc.revealsTreasure);
        }
        this.updateHUD();
        this.saveGame();
      }
    }
  }

  closeDialogue() {
    this.state.activeDialogue = null;
    document.getElementById('dialogueBox').classList.add('hidden');
  }

  interactWith(item) {
    if (item.type === 'board_ship') { this.boardShip(); return; }
    if (item.type === 'land_ship') { this.disembarkShip(item.data); return; }
    if (item.type === 'lair') { this.unlockDragonLair(item.data); return; }
    if (item.type === 'npc') { this.openDialogue(item.data); return; }

    if (item.type === 'magic_rune') {
      const r = item.data;
      if (this.state.activatedRunes.includes(r.id)) return;
      this.state.activatedRunes.push(r.id);
      this.sound.playPortalWarp();
      this.spawnBurst(r.x, r.y, '#fde047', 26);
      const count = this.state.activatedRunes.length;
      if (count >= 3) {
        this.sound.playDiscoverLandmark();
        this.showToast('🔮', 'All 3 Spell Runes Lit!', 'Circe’s Spellbook chest is now UNLOCKED!');
      } else {
        this.showToast('🔮', `${r.label} Activated (${count}/3)!`, `Light ${3 - count} more Spell Rune(s) on Circe’s Island!`);
      }
      this.saveGame();
      return;
    }

    if (item.type === 'dark_beacon') {
      const bc = item.data;
      if (this.state.litDarkBeacons.includes(bc.id)) return;
      this.state.litDarkBeacons.push(bc.id);
      this.sound.playThaw();
      this.spawnBurst(bc.x, bc.y - 36, '#fef08a', 32);
      const count = this.state.litDarkBeacons.length;
      if (count >= 4) {
        this.sound.playDiscoverLandmark();
        this.showToast('🌟', 'Tartarus Shadow Mist Banished!', 'All 4 Starlight Beacons glow bright! The Winged Feather of Hermes chest is UNLOCKED!');
      } else {
        this.showToast('🌟', `Beacon Lit (${count}/4)!`, `The Underworld mist pulls back! Light ${4 - count} more Starlight Beacon(s)!`);
      }
      this.saveGame();
      return;
    }

    if (item.type === 'island_treasure') {
      const tr = item.data;
      if (this.state.collectedIslandTreasures.includes(tr.id)) return;
      if (tr.requiresRunes && this.state.activatedRunes.length < 3) {
        this.sound.playBarrierBounce();
        this.showToast('🔮', 'Sealed by Circe’s Magic!', `Activate all 3 Spell Runes on Circe’s Island (${this.state.activatedRunes.length}/3)!`);
        return;
      }
      if (tr.requiresSunPillars && !this.state.sunPillarsSolved) {
        this.sound.playBarrierBounce();
        this.showToast('☀️', 'Sealed by Midas Magic!', 'Strike all 3 Helios Sun Pillars quickly with your Sword [F] or Thunderbolt [1]!');
        return;
      }
      if (tr.requiresBeacons && this.state.litDarkBeacons.length < 4) {
        this.sound.playBarrierBounce();
        this.showToast('🌑', 'Sealed by Tartarus Mist!', `Light all 4 Starlight Beacons on the Isle of Tartarus (${this.state.litDarkBeacons.length}/4)!`);
        return;
      }
      const prevTotal = this.getTotalTreasures();
      if (tr.method === 'dig') this.sound.playDig();
      this.state.collectedIslandTreasures.push(tr.id);
      this.state.acornBalance += 2;
      this.state.player.hp = this.state.player.maxHp;
      this.sound.playTreasureFanfare();
      this.spawnBurst(tr.x, tr.y - 10, '#facc15', 38);
      this.spawnBurst(tr.x, tr.y - 10, '#67e8f9', 18);
      this.showToast(tr.icon, `Mythic Relic: ${tr.name}!`, `${tr.story} (+2 🪙 Drachmas & Full Hearts!)`);
      this.checkTreasureMilestones(prevTotal);
      this.updateHUD();
      this.saveGame();
      return;
    }

    if (item.type === 'chime') {
      const ch = item.data;
      if (this.state.collectedTreasures.includes('susan_horn')) return;
      const expected = this.state.chimeProgress + 1;
      if (ch.order === expected) {
        this.state.chimeProgress = ch.order;
        this.sound.playChime(ch.order - 1);
        this.spawnBurst(ch.x, ch.y - 20, ch.color, 22);
        if (this.state.chimeProgress >= 3) {
          this.sound.playDiscoverLandmark();
          this.showToast('🔔', 'Apollo’s Melody Complete!', 'The Silver Bow of Artemis chest is unlocked!');
        } else {
          this.showToast('🔔', `${ch.name} Rang!`, `Now ring Chime #${expected + 1}!`);
        }
      } else if (ch.order <= this.state.chimeProgress) {
        this.sound.playChime(ch.order - 1);
      } else {
        this.state.chimeProgress = 0;
        this.sound.playWindBump();
        this.showToast('🔔', 'Try in Order 1 → 2 → 3!', 'Start with Blue Chime #1, then Green #2, then Gold #3!');
      }
      this.saveGame();
      return;
    }

    if (item.type === 'brazier') {
      const br = item.data;
      if (this.state.litBraziers.includes(br.id)) return;
      if (!this.state.tools.includes('lantern')) {
        this.sound.playWindBump();
        this.showToast('❄️', 'Too Frozen to Light!', 'Visit Hephaestus at Hephaestus’s Crossing for his Forge Torch!');
        return;
      }
      this.state.litBraziers.push(br.id);
      this.sound.playThaw();
      this.spawnBurst(br.x, br.y - 20, '#fb923c', 26);
      const count = this.state.litBraziers.length;
      if (count >= 3) {
        this.sound.playDiscoverLandmark();
        this.showToast('🔥', 'All 3 Olympic Braziers Lit!', 'The Laurel Crown of Zeus is unlocked!');
      } else {
        this.showToast('🔥', `Brazier Lit (${count} / 3)!`, `Light ${3 - count} more Olympic Brazier(s)!`);
      }
      this.saveGame();
      return;
    }

    if (item.type === 'treasure') {
      const tr = item.data;
      if (tr.method === 'dig') {
        if (!this.state.tools.includes('shovel')) {
          this.sound.playWindBump();
          this.showToast('⛏️', 'Need a Shovel!', 'Talk to Chiron or board The Argo to get a Shovel!');
          return;
        }
        this.sound.playDig();
        this.collectTreasure(tr);
      } else if (tr.method === 'thaw') {
        if (!this.state.tools.includes('lantern')) {
          this.sound.playWindBump();
          this.showToast('❄️', 'Frozen Solid!', 'Talk to Hephaestus for his blazing Forge Torch!');
          return;
        }
        this.sound.playThaw();
        this.collectTreasure(tr);
      } else if (tr.method === 'chimes') {
        if (this.state.chimeProgress < 3) {
          this.sound.playWindBump();
          this.showToast('🔔', 'Sealed by Apollo’s Music!', 'Ring the 3 Lyre Chimes in order: 1 → 2 → 3!');
          return;
        }
        this.collectTreasure(tr);
      } else if (tr.method === 'braziers') {
        if (this.state.litBraziers.length < 3) {
          this.sound.playWindBump();
          this.showToast('❄️', 'Sealed by Boreas Frost!', `Light all 3 Olympic Braziers (${this.state.litBraziers.length}/3 lit)!`);
          return;
        }
        this.collectTreasure(tr);
      }
    }
  }

  collectTreasure(tr) {
    if (this.state.collectedTreasures.includes(tr.id)) return;
    const prevTotal = this.getTotalTreasures();
    this.state.collectedTreasures.push(tr.id);
    if (!this.state.revealedTreasures.includes(tr.id)) this.state.revealedTreasures.push(tr.id);
    if (this.state.waypoint && Math.hypot(this.state.waypoint.x - tr.x, this.state.waypoint.y - tr.y) < 95) {
      this.state.waypoint = null;
    }
    this.state.acornBalance += 3;
    this.state.player.hp = this.state.player.maxHp;

    this.sound.playTreasureFanfare();
    this.spawnBurst(tr.x, tr.y - 10, '#facc15', 42);
    this.showToast(tr.icon, `Sacred Relic: ${tr.name}!`, `${tr.story} (+3 🪙 Drachmas & Full Hearts!)`);
    this.checkTreasureMilestones(prevTotal);
    this.updateHUD();
    this.saveGame();

    if (this.state.collectedTreasures.length >= TREASURES.length && !this.state.victoryShown) {
      this.state.victoryShown = true;
      this.saveGame();
      setTimeout(() => this.showVictoryModal(), 1500);
    }
  }

  showVictoryModal() {
    this.sound.playVictory();
    document.getElementById('victoryStats').innerHTML = `
      <div class="feature-pill">👑 6 / 6 Sacred Relics</div>
      <div class="feature-pill">🐉 ${this.state.defeatedDragons.length} Monsters Defeated</div>
      <div class="feature-pill">🏝️ ${this.state.discoveredIslands.length} Greek Islands</div>
      <div class="feature-pill">💎 ${this.state.collectedIslandTreasures.length} Aegean Relics</div>
    `;
    document.getElementById('victoryModal').classList.add('visible');
  }

  spawnBurst(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 45 + Math.random() * 140;
      this.state.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 25,
        size: 3 + Math.random() * 4,
        color,
        life: 0.65 + Math.random() * 0.45,
        maxLife: 1.1
      });
    }
  }

  showToast(icon, title, desc) {
    const el = document.getElementById('toastBanner');
    document.getElementById('toastIcon').textContent = icon;
    document.getElementById('toastTitle').textContent = title;
    document.getElementById('toastDesc').textContent = desc;
    el.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.add('hidden'), 4800);
  }

  revealFogAround(state, wx, wy, radius = 300) {
    const cMin = Math.floor((wx - radius) / FOG_CELL_SIZE);
    const cMax = Math.floor((wx + radius) / FOG_CELL_SIZE);
    const rMin = Math.floor((wy - radius) / FOG_CELL_SIZE);
    const rMax = Math.floor((wy + radius) / FOG_CELL_SIZE);
    let added = 0;
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        const cx = (c + 0.5) * FOG_CELL_SIZE;
        const cy = (r + 0.5) * FOG_CELL_SIZE;
        if (Math.hypot(cx - wx, cy - wy) <= radius) {
          const k = `${c},${r}`;
          if (!state.fogSet.has(k)) { state.fogSet.add(k); added++; }
        }
      }
    }
    return added;
  }

  updateHUD() {
    const px = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const py = this.state.inBoat ? this.state.ship.y : this.state.player.y;
    const reg = getRegionAt(px, py, this.time);

    document.getElementById('regionName').textContent = this.state.inBoat ? '⛵ The Aegean Sea' : reg.name;
    document.getElementById('regionSub').textContent = this.state.inBoat
      ? 'Dodge the Clashing Rocks, Sea Serpents & Charybdis Whirlpools!'
      : reg.subtitle;

    // Hearts bar & Ship Hull bar
    const full = Math.max(0, this.state.player.hp);
    const empty = Math.max(0, this.state.player.maxHp - full);
    document.getElementById('heartsBar').textContent = '❤️'.repeat(full) + '🖤'.repeat(empty);

    const hullEl = document.getElementById('hullBar');
    if (this.state.inBoat) {
      const h = Math.max(0, this.state.ship.hull ?? 3);
      const mh = this.state.ship.maxHull || 3;
      hullEl.textContent = '⛵'.repeat(h) + '✖️'.repeat(Math.max(0, mh - h));
      hullEl.classList.remove('hidden');
    } else {
      hullEl.classList.add('hidden');
    }

    document.getElementById('statTreasures').textContent = `${this.getTotalTreasures()}`;
    document.getElementById('statKeys').textContent = `${this.state.keysHeld}`;
    document.getElementById('statAcorns').textContent = `${this.state.acornBalance}`;
    document.getElementById('statDragons').textContent = `${this.state.defeatedDragons.length}`;
    document.getElementById('statIslands').textContent = `${this.state.discoveredIslands.length}`;

    // Highlight Skills button & Acorn pill whenever player can afford an upgrade!
    const canBuyAny = SKILLS.some(sk => {
      const lvl = this.state.skills[sk.id] || 0;
      return lvl < sk.maxLevel && this.state.acornBalance >= sk.cost + lvl * 2;
    });
    document.getElementById('pillAcorns').classList.toggle('glow-ready', canBuyAny);
    document.getElementById('btnSkills').classList.toggle('has-upgrade', canBuyAny);

    const setTool = (id, key) => {
      const el = document.getElementById(id);
      el.classList.toggle('unlocked', this.state.tools.includes(key));
      el.classList.toggle('locked', !this.state.tools.includes(key));
    };
    setTool('toolShovel', 'shovel');
    setTool('toolLantern', 'lantern');
    setTool('toolSpyglass', 'spyglass');

    this.updateSkillBarUI();
  }

  updateSkillBarUI() {
    const setSlot = (id, unlocked, cooling, activeBuff = false) => {
      const el = document.getElementById(id);
      el.classList.toggle('locked', !unlocked);
      el.classList.toggle('ready', unlocked && !cooling);
      el.classList.toggle('cooling', unlocked && cooling);
      el.classList.toggle('active-buff', activeBuff);
    };
    setSlot('btnAttack', true, this.state.cooldowns.slash > 0);
    setSlot('btnSkillBolt', !!this.state.skills.starlight_bolt, this.state.cooldowns.bolt > 0);
    setSlot('btnSkillShield', !!this.state.skills.aslan_shield, this.state.cooldowns.shield > 0, this.state.shieldTimer > 0);
    setSlot('btnSkillSpin', !!this.state.skills.whirlwind_slash, this.state.cooldowns.spin > 0);
    setSlot('btnSkillMeteor', !!this.state.skills.starfall_meteor, this.state.cooldowns.meteor > 0);
    setSlot('btnSkillHeal', !!this.state.skills.phoenix_heal, this.state.cooldowns.heal > 0);
  }

  canStandAt(x, y) {
    if (isInWater(x, y, this.time)) return false;
    if (x >= 0 && x <= WORLD_WIDTH && y >= 0 && y <= WORLD_HEIGHT) {
      for (const t of this.props.trees) {
        if (Math.hypot(x - t.x, y - t.y) < t.radius + 10) return false;
      }
      for (const rk of this.props.rocks) {
        if (Math.hypot(x - rk.x, y - rk.y) < rk.r + 8) return false;
      }
    }
    const isl = getIslandAtPoint(x, y, 6, this.time);
    if (isl) {
      for (const t of isl.trees) {
        if (Math.hypot(x - t.x, y - t.y) < t.radius + 10) return false;
      }
      for (const rk of isl.rocks) {
        if (Math.hypot(x - rk.x, y - rk.y) < rk.r + 8) return false;
      }
    }
    return true;
  }

  update(dt) {
    this.time += dt;

    // Tick cooldowns & timers
    for (const k of Object.keys(this.state.cooldowns)) {
      if (this.state.cooldowns[k] > 0) this.state.cooldowns[k] = Math.max(0, this.state.cooldowns[k] - dt);
    }
    if (this.state.shieldTimer > 0) this.state.shieldTimer = Math.max(0, this.state.shieldTimer - dt);
    if (this.state.invulnTimer > 0) this.state.invulnTimer = Math.max(0, this.state.invulnTimer - dt);
    if (this.state.hullInvuln > 0) this.state.hullInvuln = Math.max(0, this.state.hullInvuln - dt);
    if (this.state.barrierCooldown > 0) this.state.barrierCooldown = Math.max(0, this.state.barrierCooldown - dt);
    if (this.state.pinchWarning > 0) this.state.pinchWarning = Math.max(0, this.state.pinchWarning - dt);
    if (this.state.dashTimer > 0) this.state.dashTimer = Math.max(0, this.state.dashTimer - dt);
    if (this.state.portalCooldown > 0) this.state.portalCooldown = Math.max(0, this.state.portalCooldown - dt);
    if (this.state.goldSlowTimer > 0) this.state.goldSlowTimer = Math.max(0, this.state.goldSlowTimer - dt);

    // Tick Goldwater Sun Pillar timers (all 3 must be lit before they fade!)
    if (!this.state.sunPillarsSolved && this.state.sunPillarTimers) {
      for (const k of Object.keys(this.state.sunPillarTimers)) {
        if (this.state.sunPillarTimers[k] > 0) {
          this.state.sunPillarTimers[k] = Math.max(0, this.state.sunPillarTimers[k] - dt);
        }
      }
    }

    // Update Starfall Meteors & trigger blazing AoE impact!
    for (let i = this.state.meteors.length - 1; i >= 0; i--) {
      const m = this.state.meteors[i];
      m.life -= dt;
      const pct = 1 - m.life / m.maxLife;
      if (!m.hitDone && pct >= 0.55) {
        m.hitDone = true;
        this.sound.playMeteorStrike();
        this.spawnBurst(m.x, m.y, '#f97316', 28);
        this.spawnBurst(m.x, m.y, '#fde047', 16);
        for (const dr of this.state.activeDragons) {
          if (dr.hp > 0 && Math.hypot(dr.x - m.x, dr.y - m.y) <= m.radius + 36) {
            this.damageDragon(dr, m.damage, 0, 0);
          }
        }
        for (const srp of this.state.activeSerpents) {
          if (srp.hp > 0 && Math.hypot(srp.x - m.x, srp.y - m.y) <= m.radius + 36) {
            this.damageSerpent(srp, m.damage);
          }
        }
      }
      if (m.life <= 0) this.state.meteors.splice(i, 1);
    }

    // Update particles, slashes, wake, floating texts
    for (let i = this.state.particles.length - 1; i >= 0; i--) {
      const pt = this.state.particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
      if (pt.life <= 0) this.state.particles.splice(i, 1);
    }
    for (let i = this.state.slashes.length - 1; i >= 0; i--) {
      this.state.slashes[i].life -= dt;
      if (this.state.slashes[i].life <= 0) this.state.slashes.splice(i, 1);
    }
    for (let i = this.state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.state.floatingTexts[i];
      ft.y -= 34 * dt; ft.life -= dt;
      if (ft.life <= 0) this.state.floatingTexts.splice(i, 1);
    }
    for (let i = this.state.shipWake.length - 1; i >= 0; i--) {
      this.state.shipWake[i].life -= dt;
      if (this.state.shipWake[i].life <= 0) this.state.shipWake.splice(i, 1);
    }

    // Sync player + moored ship cleanly with any drifting island (even while inspecting the live Sea Map!)
    if (this.started && !this.state.inBoat) {
      const curIsl = this.state.standingIslandId
        ? getIslandById(this.state.standingIslandId, this.time - dt)
        : getIslandAtPoint(this.state.player.x, this.state.player.y, 14, this.time - dt);
      if (curIsl && curIsl.driftAmp > 0) {
        const oldX = curIsl.cx;
        const oldY = curIsl.cy;
        getIslandById(curIsl.id, this.time); // advances curIsl to current this.time
        const dIx = curIsl.cx - oldX;
        const dIy = curIsl.cy - oldY;
        this.state.player.x += dIx;
        this.state.player.y += dIy;
        if (Math.hypot(this.state.ship.x - oldX, this.state.ship.y - oldY) < curIsl.maxRadius + 200) {
          this.state.ship.x += dIx;
          this.state.ship.y += dIy;
        }
        this.state.standingIslandId = curIsl.id;
      } else {
        this.state.standingIslandId = null;
      }
    } else {
      this.state.standingIslandId = null;
    }

    if (!this.started || this.state.gameOver || this.state.mapOpen || this.state.journalOpen || this.state.skillsOpen || this.state.activeDialogue) {
      this.state.player.moving = false;
      this.state.ship.moving = false;
      return;
    }

    this.updateSkillBarUI();
    const totalTreasures = this.getTotalTreasures();

    const activeX = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const activeY = this.state.inBoat ? this.state.ship.y : this.state.player.y;

    let dx = 0;
    let dy = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) dx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) dy -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) dy += 1;

    if (dx === 0 && dy === 0 && this.state.moveTarget) {
      const tx = this.state.moveTarget.x - activeX;
      const ty = this.state.moveTarget.y - activeY;
      const dist = Math.hypot(tx, ty);
      if (dist < (this.state.inBoat ? 22 : 10)) this.state.moveTarget = null;
      else { dx = tx / dist; dy = ty / dist; }
    }

    const swiftMult = (this.state.skills.swift_boots ? 1.25 : 1) * (this.state.dashTimer > 0 ? 2.2 : 1);
    let moved = false;

    if (this.state.inBoat) {
      const shipSpeed = 365 * swiftMult;
      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len; dy /= len;
        const nx = this.state.ship.x + dx * shipSpeed * dt;
        const ny = this.state.ship.y + dy * shipSpeed * dt;
        if (canShipFloatAt(nx, ny, this.time, totalTreasures)) { this.state.ship.x = nx; this.state.ship.y = ny; moved = true; }
        else if (canShipFloatAt(nx, this.state.ship.y, this.time, totalTreasures)) { this.state.ship.x = nx; moved = true; }
        else if (canShipFloatAt(this.state.ship.x, ny, this.time, totalTreasures)) { this.state.ship.y = ny; moved = true; }
        else {
          this.state.moveTarget = null;
          // Check if blocked by a Treasure-Gated Bigger Island!
          if (this.state.barrierCooldown <= 0) {
            const lockedIsl = getBlockingLockedIsland(nx, ny, this.time, totalTreasures);
            if (lockedIsl) {
              this.state.barrierCooldown = 2.2;
              this.sound.playBarrierBounce();
              this.spawnBurst(this.state.ship.x, this.state.ship.y, '#c084fc', 16);
              this.showToast(
                '🔒',
                `${lockedIsl.sizeLabel} Sealed!`,
                `Hunt ${lockedIsl.requiredTreasures} Total Relics to break Poseidon’s barrier (You have ${totalTreasures}/${lockedIsl.requiredTreasures})!`
              );
            }
          }
        }

        this.state.ship.angle = Math.atan2(dy, dx);
        this.state.ship.moving = moved;
        this.state.player.x = this.state.ship.x;
        this.state.player.y = this.state.ship.y;

        if (moved) {
          this.wakeTimer -= dt;
          if (this.wakeTimer <= 0) {
            this.wakeTimer = 0.14;
            this.state.shipWake.push({
              x: this.state.ship.x - Math.cos(this.state.ship.angle) * 34,
              y: this.state.ship.y + 8 - Math.sin(this.state.ship.angle) * 14,
              life: 0.9, maxLife: 0.9
            });
          }
          this.stepSoundTimer -= dt;
          if (this.stepSoundTimer <= 0) { this.stepSoundTimer = 0.55; this.sound.playWave(); }
        }
      } else {
        this.state.ship.moving = false;
      }

      // === MOVING ISLAND CRUSH & OCEAN WHIRLPOOL PHYSICS ===
      const seaHazards = getSeaHazardsInRect(
        this.state.ship.x - 360,
        this.state.ship.y - 360,
        this.state.ship.x + 360,
        this.state.ship.y + 360,
        this.time
      );

      // 1. Ocean Whirlpools pull the ship inward!
      for (const wp of seaHazards.whirlpools) {
        const d = Math.hypot(wp.x - this.state.ship.x, wp.y - this.state.ship.y);
        if (d < wp.radius && d > 1) {
          const pullStrength = (1 - d / wp.radius) * 240;
          const toCenter = Math.atan2(wp.y - this.state.ship.y, wp.x - this.state.ship.x);
          const swirl = toCenter + (Math.PI / 2.6) * wp.spinDir;
          const pullX = (Math.cos(toCenter) * 0.72 + Math.cos(swirl) * 0.55) * pullStrength * dt;
          const pullY = (Math.sin(toCenter) * 0.72 + Math.sin(swirl) * 0.55) * pullStrength * dt;
          if (canShipFloatAt(this.state.ship.x + pullX, this.state.ship.y + pullY, this.time, totalTreasures)) {
            this.state.ship.x += pullX;
            this.state.ship.y += pullY;
            this.state.player.x = this.state.ship.x;
            this.state.player.y = this.state.ship.y;
          }
          if (d < 34) {
            this.damageShipHull(1, 'A roaring Charybdis Whirlpool pulled The Argo under!');
            // Fling ship slightly out of the eye if survived
            if (!this.state.gameOver) {
              const outA = toCenter + Math.PI;
              const fx = this.state.ship.x + Math.cos(outA) * 75;
              const fy = this.state.ship.y + Math.sin(outA) * 75;
              if (canShipFloatAt(fx, fy, this.time, totalTreasures)) {
                this.state.ship.x = fx;
                this.state.ship.y = fy;
                this.state.player.x = fx;
                this.state.player.y = fy;
              }
            }
          }
        }
      }

      // 2. Unified Moving-Island Collision & STUCK-BETWEEN-ISLANDS CRUSH Check!
      // Detects getting pinched between ANY two moving smaller islands, two drifting islands, or a moving island + any coast!
      const hullR = 32;
      const nearbyIslandsForShip = getIslandsInRect(
        this.state.ship.x - 560,
        this.state.ship.y - 560,
        this.state.ship.x + 560,
        this.state.ship.y + 560,
        this.time
      );

      const contacts = [];
      for (const m of seaHazards.movers) {
        const d = Math.hypot(this.state.ship.x - m.x, this.state.ship.y - m.y);
        if (d < m.radius + hullR + 6) {
          contacts.push({
            isMoving: true,
            closing: m.closing,
            pushAngle: Math.atan2(this.state.ship.y - m.y, this.state.ship.x - m.x),
            overlap: Math.max(2, m.radius + hullR + 6 - d)
          });
        }
      }
      for (const isl of nearbyIslandsForShip) {
        const locked = totalTreasures < (isl.requiredTreasures || 0);
        const pad = locked ? hullR + 74 : hullR + 6;
        if (isPointOnIsland(isl, this.state.ship.x, this.state.ship.y, pad)) {
          contacts.push({
            isMoving: isl.driftAmp > 0,
            closing: isl.driftAmp > 0,
            pushAngle: Math.atan2(this.state.ship.y - isl.cy, this.state.ship.x - isl.cx),
            overlap: 8
          });
        }
      }
      if (
        this.state.ship.y >= -hullR &&
        this.state.ship.y <= WORLD_HEIGHT + hullR &&
        this.state.ship.x <= getShorelineX(Math.max(0, Math.min(WORLD_HEIGHT, this.state.ship.y))) + hullR + 6
      ) {
        contacts.push({ isMoving: false, closing: false, pushAngle: 0, overlap: 6 });
      }

      const hasMovingContact = contacts.some(c => c.isMoving);

      if (contacts.length >= 2 && hasMovingContact) {
        // STUCK / CRUSHED BETWEEN THE CLASHING ROCKS!
        this.state.pinchWarning = 0.45;
        this.state.pinchTimer += dt;
        if (this.state.pinchTimer < 0.08) {
          this.sound.playHullCreak();
          this.spawnFloatingText(this.state.ship.x, this.state.ship.y - 54, '⚠️ CRUSHED BY CLASHING ROCKS!', '#ef4444');
        }
        if (this.state.pinchTimer >= 0.28) {
          this.triggerGameOver(
            '💥 🪨 ⛵ 🪨',
            'Shipwrecked!',
            'The Argo was trapped and crushed between the Clashing Rocks (Symplegades)! Time your voyage carefully as the sea-cliffs part!'
          );
          return;
        }
      } else if (contacts.length === 1 && hasMovingContact) {
        const c = contacts[0];
        const px = this.state.ship.x + Math.cos(c.pushAngle) * c.overlap;
        const py = this.state.ship.y + Math.sin(c.pushAngle) * c.overlap;
        if (canShipFloatAt(px, py, this.time, totalTreasures)) {
          this.state.ship.x = px;
          this.state.ship.y = py;
          this.state.player.x = px;
          this.state.player.y = py;
          this.state.pinchTimer = Math.max(0, this.state.pinchTimer - dt);
          if (c.closing) this.damageShipHull(1, 'A Clashing Rock slammed into The Argo’s hull!');
        } else {
          // Pinned with nowhere to float!
          this.state.pinchWarning = 0.45;
          this.state.pinchTimer += dt;
          if (this.state.pinchTimer < 0.08) {
            this.sound.playHullCreak();
            this.spawnFloatingText(this.state.ship.x, this.state.ship.y - 54, '⚠️ CLASHING ROCKS CRUSHING!', '#ef4444');
          }
          if (this.state.pinchTimer >= 0.28) {
            this.triggerGameOver(
              '💥 🪨 ⛵ 🪨',
              'Shipwrecked!',
              'The Argo got crushed by the Clashing Rocks (Symplegades) with nowhere to escape!'
            );
            return;
          }
        }
      } else {
        this.state.pinchTimer = Math.max(0, this.state.pinchTimer - dt * 2);
      }
    } else {
      const walkSpeed = 255 * swiftMult * (this.state.goldSlowTimer > 0 ? 0.45 : 1);
      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len; dy /= len;
        const nx = this.state.player.x + dx * walkSpeed * dt;
        const ny = this.state.player.y + dy * walkSpeed * dt;
        if (this.canStandAt(nx, ny)) { this.state.player.x = nx; this.state.player.y = ny; moved = true; }
        else if (this.canStandAt(nx, this.state.player.y)) { this.state.player.x = nx; moved = true; }
        else if (this.canStandAt(this.state.player.x, ny)) { this.state.player.y = ny; moved = true; }
        else this.state.moveTarget = null;

        this.state.player.moving = moved;
        this.state.player.facingAngle = Math.atan2(dy, dx);

        if (moved) {
          this.stepSoundTimer -= dt;
          if (this.stepSoundTimer <= 0) {
            this.stepSoundTimer = 0.27;
            const onBr = isOnBridge(this.state.player.x, this.state.player.y);
            const reg = getRegionAt(this.state.player.x, this.state.player.y, this.time);
            this.sound.playStep(onBr ? 'bridge' : reg.biome);
          }
        }
      } else {
        this.state.player.moving = false;
      }
    }

    const curX = this.state.inBoat ? this.state.ship.x : this.state.player.x;
    const curY = this.state.inBoat ? this.state.ship.y : this.state.player.y;

    if (moved) {
      const last = this.state.trailHistory[this.state.trailHistory.length - 1];
      if (!last || Math.hypot(curX - last.x, curY - last.y) > 54) {
        this.state.trailHistory.push({ x: Math.round(curX), y: Math.round(curY) });
        if (this.state.trailHistory.length > 260) this.state.trailHistory.shift();
      }
      this.revealFogAround(this.state, curX, curY, this.state.inBoat ? 420 : 290);
    }

    if (this.state.waypoint && Math.hypot(curX - this.state.waypoint.x, curY - this.state.waypoint.y) < (this.state.inBoat ? 120 : 45)) {
      this.state.waypoint = null;
      this.sound.playCoin();
      this.showToast('📍', 'Destination Reached!', 'Explore around you or open your Sea Map (M)!');
      this.saveGame();
    }

    const nearIslands = getIslandsInRect(curX - 750, curY - 750, curX + 750, curY + 750, this.time);
    for (const isl of nearIslands) {
      const isUnlocked = totalTreasures >= (isl.requiredTreasures || 0);
      if (isUnlocked && !this.state.discoveredIslands.includes(isl.id) && Math.hypot(curX - isl.cx, curY - isl.cy) < isl.baseRadius + 290) {
        this.discoverIslandIfNew(isl);
      }
      if (isl.lair && this.state.unlockedLairs.includes(isl.lair.id) && !this.state.defeatedDragons.includes(isl.lair.dragon.id)) {
        if (!this.state.activeDragons.some(d => d.id === isl.lair.dragon.id)) {
          this.state.activeDragons.push(this.spawnDragonInstance(isl.lair.dragon, isl.lair));
        }
      }
    }

    // Collect Keys, Acorns & Discover Landmarks when on foot
    if (!this.state.inBoat) {
      for (const lm of LANDMARKS) {
        if (this.state.discoveredLandmarks.includes(lm.id)) continue;
        if (Math.hypot(curX - lm.x, curY - lm.y) < 135) {
          this.state.discoveredLandmarks.push(lm.id);
          this.sound.playDiscoverLandmark();
          this.spawnBurst(lm.x, lm.y - 20, '#fde047', 28);
          this.showToast(lm.icon, `Landmark Discovered: ${lm.name}!`, 'Stamped on your Map for Fast Travel!');
          this.saveGame();
        }
      }

      // Mainland Keys
      for (const kObj of MAINLAND_KEYS) {
        if (this.state.collectedKeyIds.includes(kObj.id)) continue;
        if (Math.hypot(curX - kObj.x, curY - kObj.y) < 38) {
          this.state.collectedKeyIds.push(kObj.id);
          this.state.keysHeld += 1;
          this.sound.playKeyPickup();
          this.spawnBurst(kObj.x, kObj.y, kObj.color, 26);
          this.spawnFloatingText(kObj.x, kObj.y - 24, '+1 🗝️ KEY!', '#fde047');
          this.showToast('🗝️', `Found: ${kObj.name}!`, `You now carry ${this.state.keysHeld} Key(s) — walk to any 🐉 Dragon Lair to unlock it!`);
          this.updateHUD();
          this.saveGame();
        }
      }

      // Infinite & Legendary Island Keys (including 2nd Extra Keys on Dragon Island & Ramandu's Island!)
      const pickupKey = (kObj) => {
        this.state.collectedKeyIds.push(kObj.id);
        this.state.keysHeld += 1;
        this.sound.playKeyPickup();
        this.spawnBurst(kObj.x, kObj.y, kObj.color, 26);
        this.spawnFloatingText(kObj.x, kObj.y - 24, '+1 🗝️ KEY!', '#fde047');
        this.showToast('🗝️', `Found: ${kObj.name}!`, `You now carry ${this.state.keysHeld} Key(s) — unlock a 🐉 Dragon Lair!`);
        this.updateHUD();
        this.saveGame();
      };
      for (const isl of nearIslands) {
        if (isl.key && !this.state.collectedKeyIds.includes(isl.key.id) && Math.hypot(curX - isl.key.x, curY - isl.key.y) < 38) {
          pickupKey(isl.key);
        }
        if (isl.extraKey && !this.state.collectedKeyIds.includes(isl.extraKey.id) && Math.hypot(curX - isl.extraKey.x, curY - isl.extraKey.y) < 38) {
          pickupKey(isl.extraKey);
        }

        // === LEGENDARY BIG ISLAND LIVE MAGIC HAZARDS & PORTALS ===
        if (isl.isLegendary) {
          // 1. Arcane Teleport Mirror Portals (Magician's Island & Ramandu's Island)
          if (isl.portals && this.state.portalCooldown <= 0) {
            for (const p of isl.portals) {
              if (Math.hypot(curX - p.x, curY - p.y) < 28) {
                this.state.portalCooldown = 1.45;
                this.state.player.x = p.targetX;
                this.state.player.y = p.targetY;
                this.state.moveTarget = null;
                this.sound.playPortalWarp();
                this.spawnBurst(p.x, p.y, p.color, 22);
                this.spawnBurst(p.targetX, p.targetY, '#fde047', 26);
                this.spawnFloatingText(p.targetX, p.targetY - 38, '✨ WARP!', p.color);
                break;
              }
            }
          }

          // 2. Erupting Volcanic Fire Geysers (Dragon Island & Ramandu's Island)
          if (isl.geysers) {
            for (const g of isl.geysers) {
              const cycle = (this.time + g.offset) % g.period;
              const erupting = cycle >= g.period - 0.85;
              if (erupting && Math.hypot(curX - g.x, curY - g.y) < g.radius - 6) {
                this.damagePlayer(1);
              }
            }
          }

          // 3. Goldwater Midas Pool Slow Magic (Goldwater Island)
          if (isl.goldPool && Math.hypot(curX - isl.goldPool.x, curY - isl.goldPool.y) < isl.goldPool.radius - 4) {
            if (this.state.goldSlowTimer <= 0) {
              this.spawnFloatingText(curX, curY - 40, '✨ MIDAS SLOW!', '#fde047');
            }
            this.state.goldSlowTimer = 0.45;
          }
        }
      }

      // Mainland & Island Golden Drachmas
      const collectAcorn = (ac) => {
        this.state.collectedAcorns.push(ac.id);
        this.state.acornBalance += 1;
        this.sound.playCoin();
        this.spawnBurst(ac.x, ac.y, '#fbbf24', 16);
        this.spawnFloatingText(ac.x, ac.y - 20, '+1 🪙', '#fde047');
        this.updateHUD();
        this.saveGame();
      };
      for (const ac of ACORNS) {
        if (!this.state.collectedAcorns.includes(ac.id) && Math.hypot(curX - ac.x, curY - ac.y) < 34) collectAcorn(ac);
      }
      for (const isl of nearIslands) {
        for (const ac of isl.acorns) {
          if (!this.state.collectedAcorns.includes(ac.id) && Math.hypot(curX - ac.x, curY - ac.y) < 34) collectAcorn(ac);
        }
      }

      // Frozen Spire whirlwinds
      if (this.state.litBraziers.length < 3 && !this.state.collectedTreasures.includes('narnia_crown')) {
        for (const w of this.state.whirlwinds) {
          w.x = w.cx + Math.cos(this.time * w.speed + w.phase) * w.rx;
          w.y = w.cy + Math.sin(this.time * w.speed + w.phase) * w.ry;
          if (Math.hypot(curX - w.x, curY - w.y) < 34) {
            const pushAngle = Math.atan2(curY - w.y, curX - w.x);
            const px = curX + Math.cos(pushAngle) * 52;
            const py = curY + Math.sin(pushAngle) * 52;
            if (this.canStandAt(px, py)) { this.state.player.x = px; this.state.player.y = py; }
            this.state.moveTarget = null;
            this.sound.playWindBump();
          }
        }
      }
    }

    // ==================== DRAGON AI & PROJECTILE BATTLE UPDATE ====================
    const fireColors = { fire: '#f97316', frost: '#38bdf8', emerald: '#4ade80', storm: '#c084fc' };
    for (const dr of this.state.activeDragons) {
      if (dr.hp <= 0) continue;
      if (dr.hitFlash > 0) dr.hitFlash = Math.max(0, dr.hitFlash - dt);

      const distToPlayer = Math.hypot(curX - dr.x, curY - dr.y);
      const distHome = Math.hypot(dr.x - dr.homeX, dr.y - dr.homeY);

      if (distToPlayer < 460 && distHome < 580) {
        // Engage in dynamic dragon combat!
        const angleToPlayer = Math.atan2(curY - dr.y, curX - dr.x);
        dr.angle = angleToPlayer;

        // Swoop toward sweet-spot orbit (155px) — or execute a fast Flame Swoop Dash!
        const desiredDist = 148;
        let approach = distToPlayer > desiredDist ? 1 : distToPlayer < 95 ? -0.6 : 0.1;
        let speedMult = 1;
        if (dr.dashBurstTimer > 0) {
          dr.dashBurstTimer = Math.max(0, dr.dashBurstTimer - dt);
          approach = 1.6;
          speedMult = 1.95;
        }
        const strafeAngle = angleToPlayer + (Math.PI / 2) * dr.strafeDir;
        dr.x += (Math.cos(angleToPlayer) * approach + Math.cos(strafeAngle) * (dr.dashBurstTimer > 0 ? 0.1 : 0.65)) * dr.speed * speedMult * dt;
        dr.y += (Math.sin(angleToPlayer) * approach + Math.sin(strafeAngle) * (dr.dashBurstTimer > 0 ? 0.1 : 0.65)) * dr.speed * speedMult * dt;

        // Special Boss Magic Attacks (Ring of Embers, Flame Swoop Dash, Arcane Teleport Blink!)
        if (dr.dashAttack || dr.ringAttack || dr.blinkMagic) {
          dr.specialCooldown = (dr.specialCooldown ?? 4.2) - dt;
          if (dr.specialCooldown <= 0) {
            dr.specialCooldown = dr.maxHp >= 20 ? 4.2 : 5.4;
            const col = fireColors[dr.element] || '#f97316';
            if (dr.blinkMagic && Math.random() < 0.45) {
              // Arcane/Shadow Teleport Blink around the player!
              const blinkA = Math.random() * Math.PI * 2;
              this.spawnBurst(dr.x, dr.y - 16, '#c084fc', 18);
              dr.x = curX + Math.cos(blinkA) * 185;
              dr.y = curY + Math.sin(blinkA) * 185;
              this.spawnBurst(dr.x, dr.y - 16, '#fde047', 18);
              this.sound.playPortalWarp();
              this.spawnFloatingText(dr.x, dr.y - 54, '✨ BLINK!', '#c084fc');
            } else if (dr.ringAttack && Math.random() < 0.55) {
              // 8-orb Ring of Embers / Starlight!
              for (let k = 0; k < 8; k++) {
                const ra = (k / 8) * Math.PI * 2 + this.time;
                this.state.projectiles.push({
                  x: dr.x + Math.cos(ra) * 24,
                  y: dr.y - 16 + Math.sin(ra) * 24,
                  vx: Math.cos(ra) * 215,
                  vy: Math.sin(ra) * 215,
                  radius: 10,
                  color: col,
                  fromDragon: true,
                  damage: 1,
                  life: 2.3
                });
              }
              this.sound.playDragonRoar();
              this.spawnFloatingText(dr.x, dr.y - 54, '🔥 RING OF FIRE!', '#fb923c');
            } else if (dr.dashAttack) {
              // Fast Flame Swoop Dash!
              dr.dashBurstTimer = 0.65;
              this.sound.playDragonRoar();
              this.spawnFloatingText(dr.x, dr.y - 54, '⚡ SWOOP!', '#fde047');
            }
          }
        }

        // Contact bump damage if dragon swoops right into explorer
        if (distToPlayer < 38) {
          this.damagePlayer(1);
        }

        // Breathe Fireballs / Frost Bolts (3-way or 5-way on Celestial Boss!)
        dr.fireCooldown -= dt;
        if (dr.fireCooldown <= 0) {
          dr.fireCooldown = dr.fireRate;
          if (Math.random() < 0.35) dr.strafeDir *= -1;
          const col = fireColors[dr.element] || '#f97316';
          const angles = dr.fiveWay
            ? [angleToPlayer - 0.45, angleToPlayer - 0.22, angleToPlayer, angleToPlayer + 0.22, angleToPlayer + 0.45]
            : dr.spreadShot
            ? [angleToPlayer - 0.28, angleToPlayer, angleToPlayer + 0.28]
            : [angleToPlayer];
          for (const a of angles) {
            this.state.projectiles.push({
              x: dr.x + Math.cos(a) * 28,
              y: dr.y - 16 + Math.sin(a) * 28,
              vx: Math.cos(a) * 250,
              vy: Math.sin(a) * 250,
              radius: 10,
              color: col,
              fromDragon: true,
              damage: 1,
              life: 2.3
            });
          }
          this.sound.playNoise(0.08, 0.04, 650);
        }
      } else {
        // Circle peacefully over home territory
        const patrolAngle = this.time * 0.9 + dr.homeX;
        const tx = dr.homeX + Math.cos(patrolAngle) * 75;
        const ty = dr.homeY + Math.sin(patrolAngle) * 50;
        dr.angle = Math.atan2(ty - dr.y, tx - dr.x);
        dr.x += (tx - dr.x) * Math.min(1, dt * 2.5);
        dr.y += (ty - dr.y) * Math.min(1, dt * 2.5);
      }
    }

    // ==================== OCEAN-WIDE PATROLLING SEA SERPENT AI ====================
    // Dynamically spawn procedural Sea Serpents in EVERY ocean sector near the player!
    const sectorSerpents = getSeaSerpentsInRect(curX - 1050, curY - 1050, curX + 1050, curY + 1050);
    for (const def of sectorSerpents) {
      if ((this.state.defeatedSerpents || []).includes(def.id)) continue;
      if (!this.state.activeSerpents.some(s => s.id === def.id)) {
        this.state.activeSerpents.push({
          ...def,
          x: def.homeX,
          y: def.homeY,
          hp: def.maxHp,
          angle: 0,
          fireCooldown: 1.2 + Math.random() * 0.8,
          lungeCooldown: 3.4 + Math.random() * 1.6,
          lungeTimer: 0,
          hitFlash: 0
        });
      }
    }
    // Prune far-away inactive serpents so infinite sailing stays silky 60fps
    for (let i = this.state.activeSerpents.length - 1; i >= 0; i--) {
      const s = this.state.activeSerpents[i];
      if (s.hp <= 0 || Math.hypot(s.x - curX, s.y - curY) > 1850) {
        this.state.activeSerpents.splice(i, 1);
      }
    }

    for (const srp of this.state.activeSerpents) {
      if (srp.hp <= 0) continue;
      if (srp.hitFlash > 0) srp.hitFlash = Math.max(0, srp.hitFlash - dt);
      const dist = Math.hypot(curX - srp.x, curY - srp.y);
      const distHome = Math.hypot(srp.x - srp.homeX, srp.y - srp.homeY);

      if (this.state.inBoat && dist < 590 && distHome < 860) {
        const aToShip = Math.atan2(curY - srp.y, curX - srp.x);
        srp.angle = aToShip;

        // Occasional aggressive Lunge Surge toward the Dawn Treader!
        let lungeMult = 1;
        if (srp.lungeTimer > 0) {
          srp.lungeTimer = Math.max(0, srp.lungeTimer - dt);
          lungeMult = 1.85;
        } else if (srp.lungeAttack) {
          srp.lungeCooldown = (srp.lungeCooldown ?? 3.8) - dt;
          if (srp.lungeCooldown <= 0) {
            srp.lungeCooldown = 4.2 + Math.random() * 1.4;
            srp.lungeTimer = 0.6;
            this.spawnFloatingText(srp.x, srp.y - 42, '🐍 LUNGE!', '#fca5a5');
          }
        }

        const approach = srp.lungeTimer > 0 ? 1.4 : dist > 175 ? 1 : dist < 95 ? -0.45 : 0.15;
        const strafe = aToShip + Math.PI / 2;
        const nx = srp.x + (Math.cos(aToShip) * approach + Math.cos(strafe) * (srp.lungeTimer > 0 ? 0.15 : 0.65)) * srp.speed * lungeMult * dt;
        const ny = srp.y + (Math.sin(aToShip) * approach + Math.sin(strafe) * (srp.lungeTimer > 0 ? 0.15 : 0.65)) * srp.speed * lungeMult * dt;
        if (isInWater(nx, ny, this.time)) { srp.x = nx; srp.y = ny; }

        if (dist < 48) {
          this.damageShipHull(1, `${srp.name} rammed The Argo!`);
        }

        srp.fireCooldown -= dt;
        if (srp.fireCooldown <= 0) {
          srp.fireCooldown = srp.fireRate;
          const angles = srp.spreadShot ? [aToShip - 0.26, aToShip, aToShip + 0.26] : [aToShip];
          for (const a of angles) {
            this.state.projectiles.push({
              x: srp.x + Math.cos(a) * 26,
              y: srp.y - 10 + Math.sin(a) * 26,
              vx: Math.cos(a) * 275,
              vy: Math.sin(a) * 275,
              radius: 11,
              color: fireColors[srp.element] || '#38bdf8',
              fromDragon: true,
              hitsShip: true,
              damage: 1,
              life: 2.4
            });
          }
          this.sound.playNoise(0.08, 0.04, 720);
        }
      } else {
        const pa = this.time * 0.95 + srp.homeY;
        const tx = srp.homeX + Math.cos(pa) * 125;
        const ty = srp.homeY + Math.sin(pa * 0.75) * 95;
        srp.angle = Math.atan2(ty - srp.y, tx - srp.x);
        srp.x += (tx - srp.x) * Math.min(1, dt * 2.2);
        srp.y += (ty - srp.y) * Math.min(1, dt * 2.2);
      }
    }

    // Update Projectiles (Dragon fireballs, Serpent bolts & Player Starlight Bolts/Cannons)
    for (let i = this.state.projectiles.length - 1; i >= 0; i--) {
      const pr = this.state.projectiles[i];
      pr.life -= dt;
      if (pr.life <= 0) { this.state.projectiles.splice(i, 1); continue; }

      // Gentle homing for player's Starlight Bolt (targets Dragons & Sea Serpents!)
      if (!pr.fromDragon && pr.homing) {
        let target = null;
        let bestD = 420;
        for (const foe of [...this.state.activeDragons, ...this.state.activeSerpents]) {
          if (foe.hp <= 0) continue;
          const d = Math.hypot(foe.x - pr.x, foe.y - pr.y);
          if (d < bestD) { bestD = d; target = foe; }
        }
        if (target) {
          const desired = Math.atan2(target.y - 14 - pr.y, target.x - pr.x);
          const sp = Math.hypot(pr.vx, pr.vy);
          pr.vx += (Math.cos(desired) * sp - pr.vx) * Math.min(1, dt * 7);
          pr.vy += (Math.sin(desired) * sp - pr.vy) * Math.min(1, dt * 7);
        }
      }

      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.fromDragon) {
        if (Math.hypot(pr.x - curX, pr.y - (curY - 14)) < pr.radius + (this.state.inBoat ? 26 : 18)) {
          if (this.state.shieldTimer > 0) {
            pr.fromDragon = false;
            pr.vx = -pr.vx * 1.5;
            pr.vy = -pr.vy * 1.5;
            pr.color = '#fde047';
            pr.damage = this.getAttackPower() + 1;
            pr.life = 1.6;
            this.sound.playShieldBlock();
            this.spawnFloatingText(curX, curY - 46, 'REFLECT!', '#fde047');
          } else {
            if (this.state.inBoat && pr.hitsShip) {
              this.damageShipHull(1, 'An Aegean Sea Serpent blasted The Argo!');
            } else {
              this.damagePlayer(pr.damage);
            }
            this.state.projectiles.splice(i, 1);
          }
        }
      } else {
        let hit = false;
        for (const dr of this.state.activeDragons) {
          if (dr.hp <= 0) continue;
          if (Math.hypot(pr.x - dr.x, pr.y - (dr.y - 16)) < pr.radius + 32) {
            this.damageDragon(dr, pr.damage, pr.vx * 0.05, pr.vy * 0.05);
            hit = true;
            break;
          }
        }
        if (!hit) {
          for (const srp of this.state.activeSerpents || []) {
            if (srp.hp <= 0) continue;
            if (Math.hypot(pr.x - srp.x, pr.y - srp.y) < pr.radius + 34) {
              this.damageSerpent(srp, pr.damage);
              hit = true;
              break;
            }
          }
        }
        // Starlight Bolts can also ignite Goldwater Sun Pillars from afar!
        if (!hit && !this.state.sunPillarsSolved) {
          const goldIsl = LEGENDARY_ISLANDS.find(l => l.id === 'leg_goldwater');
          if (goldIsl && goldIsl.sunPillars) {
            for (const sp of goldIsl.sunPillars) {
              if (Math.hypot(pr.x - sp.x, pr.y - (sp.y - 24)) < pr.radius + 24) {
                this.strikeSunPillar(sp);
                hit = true;
                break;
              }
            }
          }
        }
        if (hit) this.state.projectiles.splice(i, 1);
      }
    }

    // ==================== NEARBY INTERACTABLE CHECK ====================
    let best = null;
    const boatBtn = document.getElementById('btnBoatAction');

    if (this.state.inBoat) {
      const landing = findNearestLandingSpot(this.state.ship.x, this.state.ship.y, 138, this.time, totalTreasures);
      if (landing) {
        best = { type: 'land_ship', data: landing, x: this.state.ship.x, y: this.state.ship.y, prompt: `Go Ashore at ${landing.label}! ⚓` };
        boatBtn.textContent = `⚓ Go Ashore: ${landing.label} (SPACE)`;
        boatBtn.classList.remove('hidden');
      } else {
        boatBtn.classList.add('hidden');
      }
    } else {
      let bestD = 88;
      const shipDist = Math.hypot(curX - this.state.ship.x, curY - this.state.ship.y);
      if (shipDist < 135) {
        best = { type: 'board_ship', data: null, x: this.state.ship.x, y: this.state.ship.y, prompt: 'Sail The Argo! ⛵' };
        boatBtn.textContent = '⛵ Sail The Argo (SPACE)';
        boatBtn.classList.remove('hidden');
      } else {
        boatBtn.classList.add('hidden');
      }

      if (!best) {
        // Locked Mainland Dragon Lairs
        for (const lair of MAINLAND_LAIRS) {
          if (this.state.unlockedLairs.includes(lair.id)) continue;
          const d = Math.hypot(curX - lair.x, curY - lair.y);
          if (d < 98) {
            bestD = d;
            best = {
              type: 'lair',
              data: lair,
              x: lair.x,
              y: lair.y,
              prompt: `Unlock ${lair.name} (${lair.keysRequired} 🗝️)`
            };
          }
        }
        // Locked Infinite Island Dragon Lairs
        for (const isl of nearIslands) {
          if (isl.lair && !this.state.unlockedLairs.includes(isl.lair.id)) {
            const d = Math.hypot(curX - isl.lair.x, curY - isl.lair.y);
            if (d < 98 && d < bestD + 20) {
              bestD = d;
              best = {
                type: 'lair',
                data: isl.lair,
                x: isl.lair.x,
                y: isl.lair.y,
                prompt: `Unlock Dragon Lair (${isl.lair.keysRequired} 🗝️)`
              };
            }
          }
        }
        for (const npc of NPCS) {
          const d = Math.hypot(curX - npc.x, curY - npc.y);
          if (d < bestD) { bestD = d; best = { type: 'npc', data: npc, x: npc.x, y: npc.y, prompt: `Talk to ${npc.name}` }; }
        }
        for (const tr of TREASURES) {
          if (this.state.collectedTreasures.includes(tr.id)) continue;
          const d = Math.hypot(curX - tr.x, curY - tr.y);
          if (d < bestD) {
            bestD = d;
            const verb = tr.method === 'dig' ? 'Dig Treasure' : tr.method === 'thaw' ? 'Thaw Ice Chest' : 'Open Royal Chest';
            best = { type: 'treasure', data: tr, x: tr.x, y: tr.y, prompt: verb };
          }
        }
        for (const ch of CHIMES) {
          if (this.state.collectedTreasures.includes('susan_horn')) continue;
          const d = Math.hypot(curX - ch.x, curY - ch.y);
          if (d < bestD) { bestD = d; best = { type: 'chime', data: ch, x: ch.x, y: ch.y, prompt: `Ring ${ch.name}` }; }
        }
        for (const br of BRAZIERS) {
          if (this.state.litBraziers.includes(br.id)) continue;
          const d = Math.hypot(curX - br.x, curY - br.y);
          if (d < bestD) { bestD = d; best = { type: 'brazier', data: br, x: br.x, y: br.y, prompt: 'Light Crystal Brazier' }; }
        }
        for (const isl of nearIslands) {
          if (isl.magicRunes) {
            for (const r of isl.magicRunes) {
              if (this.state.activatedRunes.includes(r.id)) continue;
              const d = Math.hypot(curX - r.x, curY - r.y);
              if (d < bestD) { bestD = d; best = { type: 'magic_rune', data: r, x: r.x, y: r.y, prompt: `Activate ${r.label} 🔮` }; }
            }
          }
          if (isl.beacons) {
            for (const bc of isl.beacons) {
              if (this.state.litDarkBeacons.includes(bc.id)) continue;
              const d = Math.hypot(curX - bc.x, curY - bc.y);
              if (d < bestD) { bestD = d; best = { type: 'dark_beacon', data: bc, x: bc.x, y: bc.y, prompt: `Light ${bc.name} 🌟` }; }
            }
          }
          for (const tr of isl.treasures) {
            if (this.state.collectedIslandTreasures.includes(tr.id)) continue;
            const d = Math.hypot(curX - tr.x, curY - tr.y);
            if (d < bestD) {
              bestD = d;
              best = { type: 'island_treasure', data: tr, x: tr.x, y: tr.y, prompt: tr.method === 'dig' ? 'Dig Island Treasure!' : 'Open Island Chest!' };
            }
          }
          if (isl.npc) {
            const d = Math.hypot(curX - isl.npc.x, curY - isl.npc.y);
            if (d < bestD) { bestD = d; best = { type: 'npc', data: isl.npc, x: isl.npc.x, y: isl.npc.y, prompt: `Talk to ${isl.npc.name}` }; }
          }
        }
      }
    }

    this.state.nearbyInteractable = best;

    // Smooth Unbounded Camera
    const viewW = window.innerWidth;
    const viewH = window.innerHeight;
    this.state.camera.x += (curX - viewW / 2 - this.state.camera.x) * Math.min(1, dt * 8);
    this.state.camera.y += (curY - viewH / 2 - this.state.camera.y) * Math.min(1, dt * 8);

    const reg = getRegionAt(curX, curY, this.time);
    const expectedTitle = this.state.inBoat ? '⛵ The Aegean Sea' : reg.name;
    if (document.getElementById('regionName').textContent !== expectedTitle) {
      this.updateHUD();
    }
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;

    this.update(dt);

    this.worldRenderer.render(this.worldCtx, window.innerWidth, window.innerHeight, this.state, this.time);

    if (this.started && !this.state.mapOpen) {
      this.mapRenderer.renderMinimap(this.minimapCanvas, this.state, this.time);
    }
    if (this.state.mapOpen) {
      this.mapRenderer.renderFullMap(this.fullMapCanvas, this.state, this.time);
    }

    requestAnimationFrame((t) => this.loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new NarniaGame();
});
