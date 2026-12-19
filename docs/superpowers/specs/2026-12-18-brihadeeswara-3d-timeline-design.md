# Brihadeeswara Temple — "The Mystery of the Missing Dancer (Case #82)" Design

**Date:** 2026-12-18
**Status:** Approved (with Case #82 Detective Vertical Slice)

## 1. Intent & Why
Build an immersive, browser-based interactive 3D map and playable detective vertical slice of **Brihadeeswara Temple (Thanjavur, India)**—**"The Mystery of the Missing Dancer (Case #82)"**. Players investigate the standing temple as it exists today, then use the 1,000-year **5-Era Timeline Scrubber** (1010 CE Chola → 13th c. Pandya → 16th–17th c. Nayak → 18th–19th c. Maratha → Modern ASI/UNESCO) as a forensic tool to uncover why 27 of the 108 *Karana* dance panels in the upper gallery were left uncarved.

## 2. Goals, Non-Goals & Anti-Goals
### Goals
- **Real-world spatial accuracy:** Parse and use the actual geometry from `topoexport_3D_modeling.dxf` (~594 m × 693 m site, 52.9 m–63.6 m terrain elevation, 594 buildings, 1,029 roofs, 781 trees, 75 road meshes, 9 waterway/moat meshes, 6 green spaces).
- **Immersive 3D atmosphere:** Real-time sunlight with soft shadows, golden-hour / time-of-day lighting, atmospheric sky/fog, animated reflective water in the moat/canals, textured terrain, and natural tree canopies.
- **Architectural hero detail:** Enhance the coarse DXF massing of the key temple landmarks (the 66 m Sri Vimana, 26 m/18 m eastern gopurams, 57×40 m Maha Mandapa, 16×16 m Nandi Mandapam, and 269×195 m Prakara enclosure) with procedural Chola/Dravidian tiered profiles, sandstone/granite PBR materials, and warm stone lighting.
- **Over-time experience (1010 CE → Present):** A smooth timeline scrubber and era chapters (**Chola 1010 CE**, **Pandya 13th c.**, **Nayak 16th–17th c.**, **Maratha 18th–19th c.**, **Modern ASI/UNESCO**) that animate structures appearing/changing, shift the surrounding landscape (from lush riverside groves to fortified town to dense modern Thanjavur), and smoothly fly the camera to highlight each era's additions.
- **Free exploration:** Users can orbit, pan, zoom, and switch to a ground-level/eye-level view at any time.

### Non-Goals
- Photogrammetry-grade sculpted stone carvings or interior sanctum walkthroughs.
- Backend database, user accounts, or multi-user editing.
- Sub-meter micro-topography beyond what can be inferred/smoothed from the 30 m EDTM terrain + flat temple courtyard plinths.

### Anti-Goals
- Flat, untextured CAD-block look ("grey box wireframe").
- Cluttered GIS/dashboard UI that breaks immersion—controls should be minimal, translucent, and story-driven.

## 3. Approaches Considered
1. **Free-Roam 3D Web World (Three.js):** Full 3D scene with a timeline slider and free orbit/walkthrough, but minimal narrative guidance. *Trade-off:* Great sandbox, but visitors without prior history knowledge may miss what changed between eras.
2. **3D Era Diorama + Guided Story Mode (Selected):** Real-time Three.js 3D world built from the DXF data, paired with curated era chapters that fly the camera to each dynasty's additions, animate new structures rising into place, and shift the surrounding environment—while still allowing free 3D exploration at any moment. *Trade-off:* Slightly more UI/narrative scaffolding, but delivers both immersion and clear storytelling.
3. **2.5D Geographic Time-Map (MapLibre / Vector + Satellite):** Tilted top-down map over real satellite imagery with era footprint overlays. *Trade-off:* Good for cartographic comparison, but lacks the immersive 3D presence of standing before the 66 m Vimana.

## 4. Architecture & How It Gets Built
- **Data Pipeline (Build-time / Node.js):**
  - Parse `topoexport_3D_modeling.dxf` (AutoCAD Binary DXF `AC1024`) into a clean, lightweight JSON/glTF-ready scene bundle (`terrain`, `buildings`, `roofs`, `roads`, `waterways`, `trees`, `greenSpaces`) centered at `(0, 0)` with normalized coordinates.
  - Tag structures by historical era based on spatial location and footprint/height matching (e.g., Sri Vimana + Keralantakan Gopuram → `1010 CE`; Brihanayaki Amman shrine area → `13th c.`; Nandi Mandapam + Subrahmanya shrine → `16th–17th c.`; Maratha outer gateway/fort walls/moat → `18th–19th c.`; surrounding 580+ town buildings & modern roads → `20th c.–Present`).
- **3D Web App (Vite + Three.js):**
  - **Terrain & Water:** Smooth vertex-colored/textured terrain mesh with subtle normal/roughness detail; animated reflective water shader on the moat/waterways.
  - **Architecture:** Procedural Dravidian/Chola tiered Vimana & Gopuram geometry overlaid on the exact DXF footprints/heights; instanced or batched town buildings with era-based fade/rise transitions.
  - **Foliage:** Instanced 3D tree canopies placed at the 781 `TPX_VEGETATION_TREES_INDIVIDUAL` coordinates, scaling density between historical eras and modern times.
  - **UI & Camera:** Minimal HUD with a bottom timeline scrubber + 5 era chapters, a compact story card for the active era, and camera presets (Aerial Overview, Courtyard Eye-Level, Vimana Hero, Free Orbit).

## 5. "Case #82: The Mystery of the Missing Dancer" (Playable Detective Vertical Slice)
- **Start "As It Is" (Present-Day Eye-Level):** Launch in the **Modern ASI** era at eye-level in the temple courtyard (with free toggle between **God-View Diorama** and **Eye-Level Courtyard Walk**) so the player investigates the standing temple first, then uses the 5-Era Timeline Scrubber as a forensic tool to reveal what changed over 1,000 years.
- **5 Clickable Physical Clue Hotspots (Zero New Heavy 3D Models):**
  1. **Sri Vimana Plinth Inscriptions** — Chola-era donor & architectural records carved into the base.
  2. **Upper Gallery: 81 Carved / 27 Blank Karana Panels** — 81 *Natya Shastra* dance poses carved, 27 left blank (including Panel #82).
  3. **Inner Corridor Palimpsest Mural Slider** — Interactive peel slider revealing 11th-c. Chola dancer frescoes beneath 16th-c. Nayak over-painting.
  4. **Unfinished Courtyard Granite Block** — Near Rajarajan Gopuram, showing abrupt cessation of later work.
  5. **Moat/Gateway Axis + Solar Zenith Noon Check** — Interactive sun-angle check for **May 24 at 10°47' N** showing the Vimana's noon shadow behavior and east-west alignment.
- **Lightweight Case Notebook & Theory Board UI:**
  - Clicking a hotspot smoothly frames the landmark, displays a concise (`< 80` words) clue card, and saves an **Evidence Card** to a collapsible **Notebook** drawer.
  - Once **4+ clues** are found, clicking **Blank Panel #82** opens a **Theory Board** modal where the player chooses **1 of 3 historically grounded theories** and pins **2 supporting clues** to unlock a tailored **"Real Historical Record"** debrief.
- **Weekend Guardrails:**
  - Build-time DXF pre-processing (`< 3s` load, `60 FPS` desktop).
  - No animated crowd NPCs.
  - Clean click-to-enable Web Audio ambience.
  - Concise, mobile-clean HUD.

## 6. Open Decisions / Left to the Builder
- Exact procedural texture/shader parameters for granite sandstone, foliage, and water.
- Smoothness curves and timing for era transitions and camera fly-tos.
