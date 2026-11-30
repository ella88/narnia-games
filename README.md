# 🦁 Narnia Dragon Quest — Map Exploration & Treasure Hunt

A 2D storybook exploration, treasure-hunting, sailing, and dragon-battling web adventure set in the world of **Narnia**, built for young explorers who love navigating with an interactive parchment map.

**Play Live:** [https://ella88.github.io/narnia-games/](https://ella88.github.io/narnia-games/)

---

## Highlights & Features

* **Interactive Parchment Sea Chart (`M`) & Live Corner Minimap**
  * 1-to-1 illustrated cartography matching every river, bridge, trail, castle, moving island, whirlpool, key, and dragon lair.
  * Drag to pan infinitely across the Great Eastern Sea, zoom in/out (`+` / `−` or mouse wheel), drop **Golden Compass Pins (`📍`)**, and **Fast Travel** to discovered landmarks and islands.
* **7 Iconic Mainland Narnia Regions**
  * Explore **Lantern Waste**, **Beaver's Dam**, **Aslan's Camp (The Stone Table)**, **Whispering Woods**, **Beruna Fords**, **The Frozen Spire**, and **Castle Cair Paravel** to uncover **6 Royal Treasures** and earn explorer tools (**Shovel**, **Warm Lantern**, **Golden Spyglass**).
* **Sailable Dawn Treader (`⛵`) & Infinite Moving Archipelago**
  * Board the **Dawn Treader** at Cair Paravel Pier and sail endlessly across the **Great Eastern Sea**.
  * Dodge **moving smaller islands** (getting trapped/crushed between two closing islands triggers a **Shipwrecked! Game Over**), steer past **Ocean Whirlpools (`🌀`)**, and hunt treasures to shatter magical sea barriers around bigger islands.
* **5 Legendary Big Magic Narnia Islands**
  1. **🔮 Magician's Island** *(2 Treasures)* — Arcane Teleport Mirror Portals, 3 Magic Runes, and **Aetherwing the Arcane Wyrm**.
  2. **🔥 Dragon Island** *(3 Treasures)* — Erupting Volcanic Fire Geysers, 2 Flame Keys, and a **Twin Dragon** boss fight.
  3. **🌊 Goldwater Island** *(4 Treasures)* — Midas Slow Pool, timed **3 Sun-Pillar** puzzle, and **Aurum the Gilded Wyrm**.
  4. **🌑 The Dark Island** *(6 Treasures)* — Living Shadow Mist banished by lighting **4 Starlight Beacons**, guarded by **Nyx, Shadow Elder Dragon**.
  5. **⭐ Ramandu's Island** *(8 Treasures)* — 4 Star-Gate teleporters, celestial geysers, and **Aurelius, Celestial Dragon King**.
* **Dragon Lairs, Patrolling Sea Serpents & Acorn Battle Skills (`K`)**
  * Collect **Lair Keys (`🗝️`)** to unlock Dragon Lairs, deflect incoming dragon fireballs with your Sword (`F`), and fire the Dawn Treader's **Starlight Cannon Broadside (`F`)** at patrolling **Sea Serpents (`🐍`)**.
  * Spend **Golden Star Acorns (`🌰`)** in **`⚡ Skills (K)`** to unlock **Starlight Bolt (`1`)**, **Aslan's Golden Shield (`2`)**, **Whirlwind Spin Slash (`3`)**, **Starfall Meteor (`4`)**, **Phoenix Fire-Flower Heal (`5`)**, **Dragon-Slayer Blade**, **Heart of Narnia**, and **Swift Explorer Dash (`Shift`)**.
* **4-Layer Auto-Save & Safe-Island Respawn**
  * Progress saves automatically to `localStorage`, `IndexedDB`, a 1-year cookie mirror, and a live bookmarkable `#save=...` URL hash.
  * Export/import save backups (`narnia-save.json`) or copy a **`🔗 Save Link`** inside **`📖 Log (R)`**.
  * Shipwreck retries always respawn safely on your last safe island dock (or Dawn Treader Pier) with full Hull and Hearts.

---

## Controls

| Action | Keys / Input |
| :--- | :--- |
| **Walk / Sail** | `WASD`, `Arrow Keys`, or **Click** anywhere |
| **Talk / Dig / Unlock Lair / Board or Anchor Ship** | `SPACE` or `E` (or click the prompt/button) |
| **Sword Slash / Deflect Fireballs / Ship Cannon** | `F`, `J`, or click a dragon |
| **Magic Battle Skills** | `1` Bolt • `2` Shield • `3` Spin • `4` Meteor • `5` Heal |
| **Quick Dodge Dash** *(after unlocking Swift Explorer)* | `Shift` |
| **Open / Close Infinite Sea Map** | `M` (or click the corner minimap) |
| **Open Acorn Skills Shop** | `K` |
| **Open Explorer's Journal & Save Tools** | `R` |
| **Firefly Guide** | `C` |

---

## Running Locally

Zero build step or external dependencies required — pure HTML5, Canvas, CSS, and ES Modules.

```bash
./start_game.sh
```

Or run the built-in macOS Ruby server directly:

```bash
ruby server.rb 8080
```

Then open [http://localhost:8080](http://localhost:8080) in your browser.

---

## Project Structure

```text
index.html             — Game HUD, Sea Chart, Acorn Skills Shop, Journal, and modals
style.css              — Storybook parchment & royal Narnia UI styling
server.rb              — Zero-dependency local HTTP server
start_game.sh          — One-command local launcher
js/
  game.js              — Core loop, combat, dragon/serpent AI, puzzles, and save orchestration
  worldData.js         — Mainland Narnia regions, rivers, bridges, landmarks, NPCs, treasures, skills
  legendaryIslands.js  — 5 handcrafted Big Magic Narnia Islands & bosses
  infiniteIslands.js   — Deterministic infinite archipelago, moving islands, whirlpools, sea serpents
  worldRenderer.js     — 2D storybook world, magic effects, ship, dragons, and weather renderer
  mapRenderer.js       — Pan/zoom Infinite Parchment Sea Chart & live corner minimap
  saveStorage.js       — 4-layer save persistence (localStorage, IndexedDB, Cookie, URL hash)
  audio.js             — Synthesized Web Audio sound effects & gentle ambient harp music
```
