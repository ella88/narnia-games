# 🏛️ Odyssey Quest — Greek Mythology Map Adventure

A 2D storybook exploration, relic-hunting, sailing, and monster-battling web adventure set in **Ancient Greece**, featuring **The Argo** and **The Clashing Rocks (Symplegades)** — built for young heroes who love navigating with an interactive parchment sea chart.

**Play Live:** [https://ella88.github.io/narnia-games/](https://ella88.github.io/narnia-games/)

---

## Highlights & Features

* **Interactive Aegean Parchment Sea Chart (`M`) & Live Corner Minimap**
  * 1-to-1 illustrated cartography matching every Greek temple, river, bridge, trail, Clashing Rocks strait, Charybdis whirlpool, key, and monster lair.
  * Drag to pan infinitely across **The Aegean Sea**, zoom in/out (`+` / `−` or mouse wheel), drop **Golden Compass Pins (`📍`)**, and **Fast Travel** to discovered temples and islands.
* **7 Iconic Mainland Greek Regions**
  * Explore **Mount Olympus Slope**, **Peaks of Boreas**, **Hephaestus's Crossing**, **Oracle of Delphi**, **Grove of Artemis**, **Ruins of Mycenae**, and **Harbor of Iolcus** to uncover **6 Sacred Relics** and earn hero tools (**Shovel**, **Forge Torch**, **Owl Spyglass**).
* **Sailable Trireme *The Argo* (`⛵`) & The Clashing Rocks (Symplegades)**
  * Board **The Argo** at Iolcus Pier and sail endlessly across **The Aegean Sea**.
  * Time your passage through **The Clashing Rocks (`🪨`)** — jagged dark-basalt sea cliffs topped with broken marble columns that slam together across the sea channels (getting trapped between closing Clashing Rocks triggers a **Shipwrecked! Game Over**!).
  * Steer past **Charybdis Whirlpools (`🌀`)**, battle patrolling **Sea Serpents (`🐍`)** everywhere in the oceans, and hunt mythic relics to shatter Poseidon's sea barriers around larger islands.
* **5 Legendary Big Magic Greek Islands**
  1. **🔮 Circe's Island (Aeaea)** *(2 Relics)* — Arcane Teleport Mirror Portals, 3 Spell Runes, and **Chimaera of Aeaea**.
  2. **🔥 Mount Etna (Volcano Isle)** *(3 Relics)* — Erupting Volcanic Fire Geysers, 2 Flame Keys, and a **Twin Drakon** boss fight (`Typhon's Emberjaw` & `Pyrodrakon`).
  3. **🌊 Island of King Midas** *(4 Relics)* — Midas Gold Slow Pool, timed **3 Helios Sun Pillar** puzzle, and **Ladon the Golden Drakon**.
  4. **🌑 Isle of Tartarus** *(6 Relics)* — Living Stygian Shadow Mist banished by lighting **4 Starlight Beacons**, guarded by **Cerberus-Wyrm of Hades**.
  5. **⭐ Garden of the Hesperides** *(8 Relics)* — 4 Helios/Selene Star-Gates, volcanic vents, and **Python, Celestial Dragon King**.
* **Monster Lairs, Ocean-Wide Sea Serpents & Olympian Blessings (`K`)**
  * Collect **Lair Keys (`🗝️`)** to unlock Monster Lairs, deflect incoming monster fireballs with your Bronze Sword (`F`), and fire **The Argo's Bronze Ballista Broadside (`F`)** at swarming **Sea Serpents (`🐍`)**.
  * Spend **Golden Drachmas (`🪙`)** in **`⚡ Blessings (K)`** to unlock **Zeus's Thunderbolt (`1`)**, **Athena's Aegis Shield (`2`)**, **Poseidon's Maelstrom (`3`)**, **Helios's Solar Meteor (`4`)**, **Ambrosia Heal (`5`)**, **Blade of Achilles**, **Blessing of Heracles**, and **Winged Sandals of Hermes (`Shift`)**.
* **4-Layer Auto-Save & Safe-Harbor Respawn**
  * Progress saves automatically to `localStorage`, `IndexedDB`, a 1-year cookie mirror, and a live bookmarkable `#save=...` URL hash (fully backward-compatible with earlier saves!).
  * Export/import save backups (`odyssey-save.json`) or copy a **`🔗 Save Link`** inside **`📖 Log (R)`**.
  * Shipwreck retries always respawn safely on your last safe island dock (or The Argo Pier) with full Hull and Hearts.

---

## Controls

| Action | Keys / Input |
| :--- | :--- |
| **Walk / Sail The Argo** | `WASD`, `Arrow Keys`, or **Click** anywhere |
| **Talk / Dig / Unlock Lair / Board or Anchor Argo** | `SPACE` or `E` (or click the prompt/button) |
| **Sword Slash / Deflect Fireballs / Argo Ballista** | `F`, `J`, or click a monster |
| **Olympian Blessings** | `1` Thunderbolt • `2` Aegis • `3` Maelstrom • `4` Solar Meteor • `5` Ambrosia Heal |
| **Winged Sandals Dash** *(after unlocking)* | `Shift` |
| **Open / Close Aegean Sea Map** | `M` (or click the corner minimap) |
| **Open Olympian Blessings Shop** | `K` |
| **Open Odyssey Journal & Save Tools** | `R` |
| **Hermes Guide** | `C` |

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
