# Brihadeeswara Temple: "The Mystery of the Missing Dancer (Case #82)" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an interactive 3D web diorama and playable detective vertical slice ("Case #82: The Mystery of the Missing Dancer") of Brihadeeswara Temple using the real-world `topoexport_3D_modeling.dxf` site data and a 5-Era Timeline Scrubber.

**Architecture:** A build-time Node.js script parses the AutoCAD Binary DXF (`AC1024`) inside `topoexport-3E0CC5.zip` into a compact `public/data/temple-scene.json` bundle, tagging structures by historical era. A Vite + Three.js frontend launches at present-day eye-level in the Modern ASI era, renders the 3D terrain, moat water, instanced trees, and procedural Chola-tiered landmarks, and pairs a 5-Era Timeline Scrubber with 5 clickable clue hotspots, a Case Notebook, and a Theory Board modal.

**Tech Stack:** Vite, Three.js, Node.js (v24+), Vitest, Web Audio API.

**Spec:** `docs/superpowers/specs/2026-12-18-brihadeeswara-3d-timeline-design.md`

## Global Constraints
- Build-time DXF pre-processing only; browser loads pre-processed JSON (`< 3s` load, `60 FPS` desktop).
- Zero new heavy 3D models; use DXF geometry + lightweight procedural Chola/Dravidian tiers.
- Launch in **Modern ASI** era at **Eye-Level Courtyard Walk**, with free toggle to **God-View Diorama**.
- All 5 clue cards must be `< 80` words.
- No animated crowd NPCs; clean click-to-enable Web Audio ambience; concise mobile-clean HUD.

## Review Focus
- **Corrupted or missing DXF zip:** `build-scene-data.mjs` must fail loudly with a clear error if `topoexport-3E0CC5.zip` or `topoexport_3D_modeling.dxf` is missing.
- **Scrubbing eras mid-camera-fly:** Switching eras or camera modes while a fly-to animation is active must cancel the prior tween cleanly without camera jitter.
- **Theory Board premature access:** Clicking Blank Panel #82 with `< 4` clues found must show the clue card (not the Theory Board modal).
- **Theory Board invalid submission:** Submitting without 1 theory + 2 pinned clues must be blocked with clear feedback.
- **Web Audio autoplay policy:** AudioContext must only initialize/resume on explicit user click, never on page load.

---

### Task 1: Project Scaffolding & Test Runner

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `src/style.css`

- [ ] **Step 1: Initialize `package.json` with Vite, Three.js, and Vitest**
  Run `npm init -y` and install `three` (runtime) and `vite`, `vitest` (devDependencies), adding `"dev": "vite"`, `"build": "node scripts/build-scene-data.mjs && vite build"`, and `"test": "vitest run"` scripts.
- [ ] **Step 2: Create `index.html` and `src/style.css`**
  Minimal full-viewport canvas container (`#app`) and mobile-clean HUD overlay root (`#hud`), loading cleanly with zero external blocking fonts.
- [ ] **Step 3: Verify `npx vitest run` executes**
  Expected: Vitest runs and reports 0 test files (or passes a smoke test).

---

### Task 2: Build-Time Binary DXF Pre-Processor

**Files:**
- Create: `scripts/build-scene-data.mjs`
- Test: `tests/build-scene-data.test.js`

**Interfaces:**
- Produces: `public/data/temple-scene.json` with `{ bounds, terrain, buildings, roofs, roads, waterways, greenSpaces, trees }` where coordinates are centered around `(0, 0)` and each building/roof has an `era` tag (`chola-1010` | `pandya-1250` | `nayak-1600` | `maratha-1800` | `modern-asi`).

- [ ] **Step 1: Write failing test `tests/build-scene-data.test.js`**
  Assert `parseBinaryDxf(buffer)` extracts `terrain` (`verts > 1000`), `buildings` (`>= 500`), `trees` (`>= 700`), and `tagBuildingEra(bbox)` assigns `chola-1010` to the 60m+ Vimana and `modern-asi` to outer town buildings.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/build-scene-data.test.js`
- [ ] **Step 3: Implement `scripts/build-scene-data.mjs`**
  Read `topoexport_3D_modeling.dxf` from `topoexport-3E0CC5.zip` (using Node `zlib` or PowerShell/yauzl-free zip reader), parse binary DXF `MESH`, `POLYLINE`/`VERTEX`, and `INSERT` entities, normalize coordinates around the temple center, and write `public/data/temple-scene.json`.
- [ ] **Step 4: Run script & tests**
  Run: `node scripts/build-scene-data.mjs && npx vitest run tests/build-scene-data.test.js`
  Expected: `public/data/temple-scene.json` generated; all tests PASS.

---

### Task 3: Eras, Clues & Case State Store

**Files:**
- Create: `src/data/eras.js`, `src/data/clues.js`, `src/state/caseStore.js`
- Test: `tests/caseStore.test.js`

**Interfaces:**
- Produces:
  - `ERAS`: 5 era definitions (`chola-1010`, `pandya-1250`, `nayak-1600`, `maratha-1800`, `modern-asi`) with `year`, `title`, `summary`, `sunElevation`, `sunAzimuth`, `fogColor`.
  - `CLUES`: 5 hotspot objects (`id`, `title`, `eraHint`, `position`, `cameraTarget`, `cardText`, `evidenceSummary`, `interactiveType`).
  - `THEORIES`: 3 historically grounded theories + `evaluateTheory(theoryId, pinnedClueIds) -> { valid, debriefTitle, debriefText }`.
  - `createCaseStore()`: manages `activeEra`, `cameraMode` (`'eye-level'` default), `discoveredClues`, `solarZenithActive`, and `canOpenTheoryBoard()` (`discoveredClues.size >= 4`).

- [ ] **Step 1: Write failing test `tests/caseStore.test.js`**
  Assert initial state is `activeEra === 'modern-asi'` and `cameraMode === 'eye-level'`; assert all 5 `CLUES` have `cardText.split(/\s+/).length < 80`; assert `canOpenTheoryBoard()` is `false` with 3 clues and `true` with 4 clues; assert `evaluateTheory()` requires 1 theory + 2 pinned clues.
- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/caseStore.test.js`
- [ ] **Step 3: Implement `src/data/eras.js`, `src/data/clues.js`, and `src/state/caseStore.js`**
- [ ] **Step 4: Run test to verify it passes**
  Run: `npx vitest run tests/caseStore.test.js`
  Expected: PASS.

---

### Task 4: Three.js 3D Scene, Procedural Chola Landmarks & Era Transitions

**Files:**
- Create: `src/scene/TempleScene.js`, `src/scene/HotspotMarkers.js`, `src/audio/AmbienceAudio.js`

**Interfaces:**
- Consumes: `public/data/temple-scene.json`, `ERAS`, `CLUES`.
- Produces:
  - `TempleScene(container, sceneData)`: renders terrain, animated moat water, instanced trees, era-filtered buildings/roofs, procedural Chola tiered Vimana & Gopuram overlays, and 5 `HotspotMarkers`.
  - `setEra(eraId)`: animates structures/trees/lighting for the selected era.
  - `setCameraMode(mode)` & `flyTo(position, target)`: smooth cancellable camera transitions.
  - `setSolarZenith(enabled)`: sets directional sun to **May 24 at 10°47' N** solar noon.

- [ ] **Step 1: Implement `src/scene/TempleScene.js`**
  Build terrain mesh, reflective water shader for `waterways`, instanced tree canopies, granite/sandstone PBR materials, procedural stepped tiers on the 66 m Vimana and 26 m Gopuram, and era-based visibility/rise transitions.
- [ ] **Step 2: Implement `src/scene/HotspotMarkers.js`**
  5 glowing pulsing markers pinned to the 5 DXF landmark coordinates with raycasting for pointer hover/click.
- [ ] **Step 3: Implement `src/audio/AmbienceAudio.js`**
  Click-to-enable Web Audio API procedural temple wind/bell/water ambience with mute toggle.

---

### Task 5: HUD, Clue Cards (Palimpsest & Solar Check), Notebook & Theory Board

**Files:**
- Create: `src/ui/HudController.js`
- Modify: `src/main.js`

**Interfaces:**
- Consumes: `caseStore`, `TempleScene`, `AmbienceAudio`, `ERAS`, `CLUES`, `THEORIES`.

- [ ] **Step 1: Implement `src/ui/HudController.js`**
  - Top bar: Case #82 title, Eye-Level / God-View toggle, Audio toggle, Notebook drawer button (`X/5 Clues`).
  - Bottom bar: 5-Era Timeline Scrubber (`1010 CE` → `Modern ASI`).
  - Clue Card modal/popover: `< 80` word clue text, plus interactive **Palimpsest Mural Slider** (on Clue #3) and **Solar Zenith Noon Check** toggle (on Clue #5).
  - Theory Board modal: unlocked when `discoveredClues.size >= 4` and clicking Blank Panel #82; lets player pick 1 of 3 theories + pin 2 clues to reveal the tailored **"Real Historical Record"** debrief.
- [ ] **Step 2: Wire `src/main.js`**
  Fetch `/data/temple-scene.json`, initialize `TempleScene`, `caseStore`, `AmbienceAudio`, and `HudController`.
- [ ] **Step 3: Build & verify in browser**
  Run: `npm run build && npx vitest run`
  Expected: Build succeeds cleanly, all unit tests pass, and `dist/` is ready.
