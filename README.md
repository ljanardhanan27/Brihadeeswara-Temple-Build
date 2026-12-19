# Brihadeeswara Temple — Case #82: The Mystery of the Missing Dancer

An interactive **100% free**, zero-API-key 3D Era Diorama, First-Person Courtyard Walk, and playable detective vertical slice built directly from real-world Thanjavur CAD/DXF geometry (`topoexport_3D_modeling.dxf`).

**Live Site (GitHub Pages):** https://ljanardhanan27.github.io/Brihadeeswara-Temple-Build/

## Features
- **Present-Day Eye-Level Launch + God-View Diorama Toggle:** Start standing inside the Modern ASI temple courtyard looking up at the 66 m Sri Vimana, or zoom out to explore the entire 594 × 693 m complex, moat, roads, and 781 trees.
- **5-Era Forensic Timeline Scrubber:** Scrub across **1010 CE Chola → 13th c. Pandya → 16th–17th c. Nayak → 18th–19th c. Maratha → Modern ASI** to watch structures, trees, and lighting shift over 1,000 years.
- **5 Physical Clue Hotspots:**
  1. **Sri Vimana Plinth Inscriptions**
  2. **Upper Gallery: 81 Carved / 27 Blank Karana Panels (Panel #82)**
  3. **Inner Corridor Palimpsest Mural Slider** (peel 16th-c. Nayak paint off 11th-c. Chola fresco)
  4. **Unfinished Courtyard Granite Block**
  5. **Gateway Axis & Solar Zenith Noon Check** (May 24 at `10°47' N`)
- **Case Notebook & Theory Board:** Collect 4+ clues to unlock Panel #82, pick 1 of 3 historically grounded theories + pin 2 supporting clues, and reveal the tailored **Real Historical Record** debrief.
- **100% Free Stack:** Vite, Three.js, Vitest, procedural canvas PBR textures, procedural Web Audio API ambience (click-to-enable), system fonts, zero paid services or external CDNs.

## Local Development
```bash
npm install
npm test
npm run dev
```

## Production Build & Free Hosting
```bash
npm run build
```
Outputs a pure static site to `dist/` ready for **\$0/month** hosting on GitHub Pages, Cloudflare Pages, or Netlify Free Tier.
*(If deploying without the raw `topoexport-3E0CC5.zip` archive in the repo, run `vite build` directly since the pre-processed `public/data/temple-scene.json` is already committed.)*
