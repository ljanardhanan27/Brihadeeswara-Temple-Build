import { CLUES, CLUES_BY_ID, THEORIES } from '../data/clues.js';
import {
  GLOSSARY,
  LIGHTING_MOODS,
  LIGHTING_MOOD_ORDER,
  SCALE_FACTS,
  TOUR_STOPS,
  VISIT_GUIDE,
} from '../data/culture.js';
import { ERAS, getEra } from '../data/eras.js';
import { THEORY_UNLOCK_COUNT } from '../state/caseStore.js';
import {
  drawCholaFrescoCanvas,
  drawNayakOverlayCanvas,
} from '../scene/ProceduralTextures.js';

export function createHudController({ root, store, sceneApi, audioApi }) {
  let selectedTheoryId = '';
  let pinnedClueIds = [];
  let theoryError = '';
  let cultureTab = 'scale'; // 'scale' | 'glossary' | 'visit'

  // Floating 2D hotspot label chips container
  const labelsLayer = document.createElement('div');
  labelsLayer.className = 'hotspot-labels';
  document.body.appendChild(labelsLayer);

  const chipEls = new Map();
  for (const clue of CLUES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hotspot-chip';
    btn.dataset.clueId = clue.id;
    btn.innerHTML = `<span class="dot"></span><span>#${clue.number} ${clue.shortLabel}</span>`;
    btn.addEventListener('click', () => handleSelectClue(clue.id));
    labelsLayer.appendChild(btn);
    chipEls.set(clue.id, btn);
  }

  root.innerHTML = `
    <div class="hud-top">
      <div class="brand-pill">
        <div class="brand-kicker">பெரிய கோவில் · THANJAI PERIYA KOVIL</div>
        <div class="brand-title">Brihadeeswara Temple</div>
        <div class="brand-subtitle" id="hud-era-subtitle"></div>
      </div>

      <div class="hud-actions">
        <div class="segmented" role="group" aria-label="Camera mode">
          <button type="button" class="seg-btn" data-cam="first-person">Walk</button>
          <button type="button" class="seg-btn" data-cam="orbit">Orbit</button>
          <button type="button" class="seg-btn" data-cam="diorama">Diorama</button>
        </div>
        <button type="button" class="hud-btn accent" id="btn-tour">Guided Walk</button>
        <button type="button" class="hud-btn" id="btn-culture">Culture &amp; Visit</button>
        <button type="button" class="hud-btn" id="btn-audio" title="Toggle ambient audio"></button>
        <button type="button" class="hud-btn" id="btn-notebook">
          <span>Case #82</span>
          <span class="hud-badge" id="notebook-badge">0/5</span>
        </button>
      </div>
    </div>

    <div class="mood-bar" id="mood-bar" role="group" aria-label="Lighting mood">
      ${LIGHTING_MOOD_ORDER.map(
        (id) => `<button type="button" class="mood-btn" data-mood="${id}">${LIGHTING_MOODS[id].label}</button>`
      ).join('')}
    </div>

    <aside class="notebook-drawer hidden" id="notebook-drawer" aria-label="Case Notebook">
      <div class="notebook-header">
        <div>
          <div class="clue-kicker">Detective Vertical Slice</div>
          <h2>Case #82 · Missing Dancer</h2>
        </div>
        <button type="button" class="icon-close" id="btn-close-notebook" aria-label="Close notebook">×</button>
      </div>
      <div class="evidence-list" id="evidence-list"></div>
      <div class="notebook-footer" id="notebook-footer"></div>
    </aside>

    <aside class="culture-drawer hidden" id="culture-drawer" aria-label="Culture and Visit Guide">
      <div class="notebook-header">
        <div>
          <div class="clue-kicker">UNESCO World Heritage · 1010 CE</div>
          <h2>Culture &amp; Visit Thanjavur</h2>
        </div>
        <button type="button" class="icon-close" id="btn-close-culture" aria-label="Close culture guide">×</button>
      </div>
      <div class="tab-bar" role="tablist">
        <button type="button" class="tab-btn active" data-tab="scale">Scale &amp; Wonder</button>
        <button type="button" class="tab-btn" data-tab="glossary">Glossary</button>
        <button type="button" class="tab-btn" data-tab="visit">Plan Visit</button>
      </div>
      <div class="culture-body" id="culture-body"></div>
    </aside>

    <section class="clue-card hidden" id="clue-card" aria-live="polite"></section>

    <section class="tour-card hidden" id="tour-card" aria-live="polite"></section>

    <div class="mobile-walk-pad hidden" id="mobile-walk-pad" aria-label="Walk controls">
      <button type="button" class="pad-btn" data-dir="fwd" aria-label="Walk forward">↑</button>
      <div class="pad-row">
        <button type="button" class="pad-btn" data-dir="left" aria-label="Step left">←</button>
        <button type="button" class="pad-btn" data-dir="back" aria-label="Walk back">↓</button>
        <button type="button" class="pad-btn" data-dir="right" aria-label="Step right">→</button>
      </div>
    </div>

    <div class="hud-hint" id="hud-hint"></div>

    <div class="hud-bottom">
      <div class="timeline-top">
        <div class="timeline-era-title" id="timeline-era-title"></div>
        <div class="timeline-era-summary" id="timeline-era-summary"></div>
      </div>
      <div class="timeline-track" id="timeline-track"></div>
    </div>

    <div class="modal-backdrop hidden" id="theory-modal" role="dialog" aria-modal="true" aria-label="Theory Board">
      <div class="modal-card" id="theory-modal-card"></div>
    </div>
  `;

  const elEraSubtitle = root.querySelector('#hud-era-subtitle');
  const elBtnTour = root.querySelector('#btn-tour');
  const elBtnCulture = root.querySelector('#btn-culture');
  const elBtnAudio = root.querySelector('#btn-audio');
  const elBtnNotebook = root.querySelector('#btn-notebook');
  const elNotebookBadge = root.querySelector('#notebook-badge');
  const elMoodBar = root.querySelector('#mood-bar');
  const elHint = root.querySelector('#hud-hint');
  const elNotebook = root.querySelector('#notebook-drawer');
  const elBtnCloseNotebook = root.querySelector('#btn-close-notebook');
  const elEvidenceList = root.querySelector('#evidence-list');
  const elNotebookFooter = root.querySelector('#notebook-footer');
  const elCulture = root.querySelector('#culture-drawer');
  const elBtnCloseCulture = root.querySelector('#btn-close-culture');
  const elCultureBody = root.querySelector('#culture-body');
  const elClueCard = root.querySelector('#clue-card');
  const elTourCard = root.querySelector('#tour-card');
  const elWalkPad = root.querySelector('#mobile-walk-pad');
  const elEraTitle = root.querySelector('#timeline-era-title');
  const elEraSummary = root.querySelector('#timeline-era-summary');
  const elTimelineTrack = root.querySelector('#timeline-track');
  const elTheoryModal = root.querySelector('#theory-modal');
  const elTheoryCard = root.querySelector('#theory-modal-card');

  const camBtns = [...root.querySelectorAll('.seg-btn')];
  const moodBtns = [...root.querySelectorAll('.mood-btn')];
  const tabBtns = [...root.querySelectorAll('.tab-btn')];

  // Camera mode buttons
  for (const btn of camBtns) {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.cam;
      store.setCameraMode(mode);
      sceneApi.setCameraMode(mode);
    });
  }

  // Lighting mood buttons
  for (const btn of moodBtns) {
    btn.addEventListener('click', () => {
      const moodId = btn.dataset.mood;
      store.setLightingMood(moodId);
      sceneApi.setLightingMood(moodId);
    });
  }

  // Guided tour helper
  function applyTourStop(idx) {
    const stop = TOUR_STOPS[idx];
    if (!stop) return;
    if (stop.recommendedEra) {
      store.setEra(stop.recommendedEra);
      sceneApi.setEra(stop.recommendedEra);
    }
    if (stop.recommendedMood) {
      store.setLightingMood(stop.recommendedMood);
      sceneApi.setLightingMood(stop.recommendedMood);
    }
    sceneApi.goToTourStop(stop);
  }

  elBtnTour.addEventListener('click', () => {
    if (store.getState().tourActive) {
      store.stopTour();
    } else {
      const idx = store.startTour(0);
      applyTourStop(idx);
    }
  });

  elBtnCulture.addEventListener('click', () => store.toggleCulture());
  elBtnCloseCulture.addEventListener('click', () => store.toggleCulture(false));
  for (const btn of tabBtns) {
    btn.addEventListener('click', () => {
      cultureTab = btn.dataset.tab;
      renderCultureContent();
    });
  }

  // Mobile walk pad hold-to-move
  const padMap = {
    fwd: [1, 0],
    back: [-1, 0],
    left: [0, -1],
    right: [0, 1],
  };
  elWalkPad.querySelectorAll('.pad-btn').forEach((btn) => {
    const [f, r] = padMap[btn.dataset.dir];
    const start = (e) => {
      e.preventDefault();
      sceneApi.setMobileMove(f, r);
    };
    const stop = () => sceneApi.setMobileMove(0, 0);
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointerleave', stop);
    btn.addEventListener('pointercancel', stop);
  });

  // 5-era buttons
  const eraBtns = new Map();
  for (const era of ERAS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'era-btn';
    b.dataset.eraId = era.id;
    b.innerHTML = `<span class="yr">${era.yearLabel}</span><span class="lbl">${era.shortLabel}</span>`;
    b.addEventListener('click', () => {
      store.setEra(era.id);
      sceneApi.setEra(era.id);
    });
    elTimelineTrack.appendChild(b);
    eraBtns.set(era.id, b);
  }

  function handleSelectClue(clueId) {
    const st = store.getState();
    if (clueId === 'karana-gallery' && st.canOpenTheoryBoard && st.discoveredClues.has('karana-gallery')) {
      store.openTheoryBoard();
      return;
    }
    store.openClue(clueId);
    sceneApi.focusClue(clueId);
  }

  elBtnAudio.addEventListener('click', async () => {
    const enabled = await audioApi.toggle();
    store.setAudioEnabled(enabled);
  });

  elBtnNotebook.addEventListener('click', () => store.toggleNotebook());
  elBtnCloseNotebook.addEventListener('click', () => store.toggleNotebook(false));
  elTheoryModal.addEventListener('click', (e) => {
    if (e.target === elTheoryModal) store.closeTheoryBoard();
  });

  // Render interactive palimpsest widget inside Clue #3
  function mountPalimpsestWidget(container, reveal) {
    const stage = container.querySelector('.palimpsest-stage');
    const cChola = document.createElement('canvas');
    cChola.width = 480;
    cChola.height = 270;
    drawCholaFrescoCanvas(cChola);

    const cNayak = document.createElement('canvas');
    cNayak.width = 480;
    cNayak.height = 270;
    drawNayakOverlayCanvas(cNayak);

    const applyClip = (val) => {
      const pct = Math.round(val * 100);
      cNayak.style.clipPath = `inset(0 0 0 ${pct}%)`;
    };
    applyClip(reveal);

    stage.prepend(cNayak);
    stage.prepend(cChola);

    const slider = container.querySelector('#palimpsest-slider');
    const readout = container.querySelector('#palimpsest-pct');
    slider.addEventListener('input', () => {
      const v = Number(slider.value) / 100;
      applyClip(v);
      readout.textContent = `${Math.round(v * 100)}% Chola fresco revealed`;
      store.setPalimpsestReveal(v);
    });
  }

  function renderCultureContent() {
    for (const btn of tabBtns) {
      btn.classList.toggle('active', btn.dataset.tab === cultureTab);
    }

    if (cultureTab === 'scale') {
      elCultureBody.innerHTML = `
        <p class="culture-intro">
          Built over a single decade by Emperor <strong>Rajaraja Chola I</strong>, Thanjai Periya Kovil remains one of humanity’s finest granite achievements.
        </p>
        <div class="stat-grid">
          ${SCALE_FACTS.map(
            (s) => `
            <div class="stat-card">
              <div class="stat-val">${s.value}</div>
              <div class="stat-lbl">${s.label}</div>
              <div class="stat-det">${s.detail}</div>
            </div>`
          ).join('')}
        </div>
        <button type="button" class="hud-btn accent" id="btn-culture-start-tour" style="width:100%;justify-content:center;margin-top:12px;">
          Experience the 5-Stop Guided Walk
        </button>
      `;
      elCultureBody.querySelector('#btn-culture-start-tour').addEventListener('click', () => {
        const idx = store.startTour(0);
        applyTourStop(idx);
      });
    } else if (cultureTab === 'glossary') {
      elCultureBody.innerHTML = `
        <div class="glossary-list">
          ${GLOSSARY.map(
            (g) => `
            <div class="glossary-item">
              <div class="glossary-top">
                <strong>${g.term}</strong>
                <span class="tamil-word">${g.native}</span>
              </div>
              <div class="glossary-pron">/${g.pronunciation}/</div>
              <div class="glossary-mean">${g.meaning}</div>
            </div>`
          ).join('')}
        </div>
      `;
    } else {
      elCultureBody.innerHTML = `
        <div class="visit-block">
          <div class="visit-label">Best Season</div>
          <div>${VISIT_GUIDE.bestSeason}</div>
        </div>
        <div class="visit-block">
          <div class="visit-label">Best Light Hours</div>
          <div>${VISIT_GUIDE.bestHours}</div>
        </div>
        <div class="visit-block">
          <div class="visit-label">Location</div>
          <div>${VISIT_GUIDE.location}</div>
        </div>
        <div class="visit-block">
          <div class="visit-label">Visitor Etiquette</div>
          <ul class="visit-list">
            ${VISIT_GUIDE.etiquette.map((e) => `<li>${e}</li>`).join('')}
          </ul>
        </div>
        <div class="visit-block">
          <div class="visit-label">Great Living Chola Temples Trail (UNESCO)</div>
          <div class="trail-list">
            ${VISIT_GUIDE.cholaTrail
              .map(
                (t) => `<div class="trail-item"><strong>${t.name}</strong><span>${t.year}</span><p>${t.note}</p></div>`
              )
              .join('')}
          </div>
        </div>
        <div class="visit-links">
          ${VISIT_GUIDE.links
            .map(
              (l) => `<a href="${l.url}" target="_blank" rel="noopener noreferrer" class="hud-btn" style="text-decoration:none;">${l.label} ↗</a>`
            )
            .join('')}
        </div>
      `;
    }
  }

  function renderTourCard(st) {
    if (!st.tourActive) {
      elTourCard.classList.add('hidden');
      return;
    }
    const stop = TOUR_STOPS[st.tourStopIndex];
    if (!stop) return;
    elTourCard.classList.remove('hidden');
    elTourCard.innerHTML = `
      <div class="tour-head">
        <div>
          <div class="clue-kicker">Guided Walk · Stop ${stop.index + 1} of ${TOUR_STOPS.length}</div>
          <h2>${stop.title} <span class="tamil-inline">${stop.tamil}</span></h2>
          <div class="tour-sub">${stop.subtitle}</div>
        </div>
        <button type="button" class="icon-close" id="btn-exit-tour" aria-label="Exit guided walk">×</button>
      </div>
      <p>${stop.caption}</p>
      <div class="tour-actions">
        <button type="button" class="hud-btn" id="btn-tour-prev">← Prev</button>
        <div class="tour-dots">
          ${TOUR_STOPS.map(
            (s) => `<span class="tour-dot ${s.index === stop.index ? 'active' : ''}"></span>`
          ).join('')}
        </div>
        <button type="button" class="hud-btn accent" id="btn-tour-next">${
          stop.index === TOUR_STOPS.length - 1 ? 'Restart ↻' : 'Next Stop →'
        }</button>
      </div>
    `;
    elTourCard.querySelector('#btn-exit-tour').addEventListener('click', () => store.stopTour());
    elTourCard.querySelector('#btn-tour-prev').addEventListener('click', () => {
      const idx = store.setTourStop(stop.index - 1);
      applyTourStop(idx);
    });
    elTourCard.querySelector('#btn-tour-next').addEventListener('click', () => {
      const idx = store.setTourStop(stop.index + 1);
      applyTourStop(idx);
    });
  }

  function renderClueCard(st) {
    if (!st.activeClueId) {
      elClueCard.classList.add('hidden');
      return;
    }
    const clue = CLUES_BY_ID[st.activeClueId];
    if (!clue) {
      elClueCard.classList.add('hidden');
      return;
    }
    elClueCard.classList.remove('hidden');

    let interactiveHtml = '';
    if (clue.interactiveType === 'palimpsest') {
      const pct = Math.round(st.palimpsestReveal * 100);
      interactiveHtml = `
        <div class="palimpsest-box" id="palimpsest-widget">
          <div class="palimpsest-stage">
            <span class="palimpsest-label left">11th c. Chola</span>
            <span class="palimpsest-label right">16th c. Nayak</span>
          </div>
          <div class="palimpsest-controls">
            <label for="palimpsest-slider">Peel back Nayak over-paint: <strong id="palimpsest-pct">${pct}% Chola fresco revealed</strong></label>
            <input id="palimpsest-slider" type="range" min="0" max="100" value="${pct}" />
          </div>
        </div>
      `;
    } else if (clue.interactiveType === 'solar') {
      interactiveHtml = `
        <div class="solar-box">
          <strong>May 24 · 10°47' N Solar Zenith Check:</strong>
          Compare normal angled sunlight against near-vertical solar noon (~84.5° altitude) to watch the 66 m Vimana shadow collapse beneath its wide stepped base.
          <div class="solar-actions">
            <button type="button" class="hud-btn ${st.solarZenithActive ? 'active' : 'accent'}" id="btn-solar-toggle">
              ${st.solarZenithActive ? 'Exit Solar Noon (Return to Mood)' : 'Activate May 24 Noon Sun'}
            </button>
          </div>
        </div>
      `;
    } else if (clue.interactiveType === 'finale-gate') {
      if (st.canOpenTheoryBoard) {
        interactiveHtml = `
          <div class="solar-box">
            <strong>Case #82 Ready:</strong> You have gathered ${st.clueCount}/5 clues. Unlock Panel #82 to test your theory against the historical record.
            <div class="solar-actions">
              <button type="button" class="hud-btn accent" id="btn-open-theory">Open Theory Board</button>
            </div>
          </div>
        `;
      } else {
        interactiveHtml = `
          <div class="solar-box">
            Find <strong>${THEORY_UNLOCK_COUNT - st.clueCount} more clue(s)</strong> to unlock the Panel #82 Theory Board.
          </div>
        `;
      }
    }

    const chipLabel =
      clue.interactiveType === 'solar' && st.solarZenithActive
        ? 'May 24 Noon Active ✓'
        : `${clue.eraHintLabel} →`;

    elClueCard.innerHTML = `
      <div class="clue-card-header">
        <div>
          <div class="clue-kicker">Clue #${clue.number} · Saved to Notebook</div>
          <h2>${clue.title}</h2>
        </div>
        <button type="button" class="icon-close" id="btn-close-clue" aria-label="Close clue card">×</button>
      </div>
      <p>${clue.cardText}</p>
      ${interactiveHtml}
      <div class="clue-meta">
        <button type="button" class="era-chip" id="btn-jump-era" style="cursor:pointer;">${chipLabel}</button>
        <span style="font-size:0.72rem;color:#cbbba3;">Evidence ${st.clueCount}/5</span>
      </div>
    `;

    elClueCard.querySelector('#btn-close-clue')?.addEventListener('click', () => store.closeClue());
    elClueCard.querySelector('#btn-jump-era')?.addEventListener('click', () => {
      store.setEra(clue.eraHint);
      sceneApi.setEra(clue.eraHint);
    });
    if (clue.interactiveType === 'palimpsest') {
      mountPalimpsestWidget(elClueCard.querySelector('#palimpsest-widget'), st.palimpsestReveal);
    }
    elClueCard.querySelector('#btn-solar-toggle')?.addEventListener('click', () => {
      const next = store.toggleSolarZenith();
      sceneApi.setSolarZenith(next);
    });
    elClueCard.querySelector('#btn-open-theory')?.addEventListener('click', () => {
      store.openTheoryBoard();
    });
  }

  function renderNotebook(st) {
    elNotebook.classList.toggle('hidden', !st.notebookOpen);
    if (!st.notebookOpen) return;

    elEvidenceList.innerHTML = '';
    for (const clue of CLUES) {
      const found = st.discoveredClues.has(clue.id);
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `evidence-item ${found ? 'discovered' : 'locked'}`;
      item.disabled = !found;
      item.innerHTML = `
        <div class="evidence-title">${found ? `✓ #${clue.number} ${clue.title}` : `• #${clue.number} Undiscovered Clue`}</div>
        <div class="evidence-summary">${found ? clue.evidenceSummary : 'Click this glowing beacon in the 3D scene to investigate.'}</div>
      `;
      if (found) {
        item.addEventListener('click', () => {
          store.openClue(clue.id);
          sceneApi.focusClue(clue.id);
        });
      }
      elEvidenceList.appendChild(item);
    }

    if (st.canOpenTheoryBoard) {
      elNotebookFooter.innerHTML = `
        <button type="button" class="hud-btn accent" id="btn-notebook-theory" style="width:100%;justify-content:center;">
          ${st.caseSolved ? 'Review Historical Debrief' : 'Open Theory Board (Panel #82)'}
        </button>
      `;
      elNotebookFooter.querySelector('#btn-notebook-theory').addEventListener('click', () => store.openTheoryBoard());
    } else {
      elNotebookFooter.innerHTML = `<div style="font-size:0.76rem;color:#cbbba3;text-align:center;">Gather ${THEORY_UNLOCK_COUNT - st.clueCount} more clue(s) to unlock the Theory Board.</div>`;
    }
  }

  function renderTheoryModal(st) {
    elTheoryModal.classList.toggle('hidden', !st.theoryBoardOpen);
    if (!st.theoryBoardOpen) return;

    if (st.lastDebrief) {
      const d = st.lastDebrief;
      elTheoryCard.innerHTML = `
        <div class="modal-header">
          <div>
            <div class="clue-kicker">Case #82 Solved · ${d.matchQuality}</div>
            <h2>${d.debriefTitle}</h2>
          </div>
          <button type="button" class="icon-close" id="btn-close-theory" aria-label="Close theory board">×</button>
        </div>
        <div class="debrief-box">
          <h3>Your Theory: ${d.theoryTitle}</h3>
          <p>${d.debriefText}</p>
          <div class="debrief-note">${d.historicalNote}</div>
        </div>
        <div class="modal-actions">
          <button type="button" class="hud-btn" id="btn-try-another">Test Another Theory</button>
          <button type="button" class="hud-btn accent" id="btn-keep-exploring">Keep Exploring</button>
        </div>
      `;
      elTheoryCard.querySelector('#btn-close-theory').addEventListener('click', () => store.closeTheoryBoard());
      elTheoryCard.querySelector('#btn-keep-exploring').addEventListener('click', () => store.closeTheoryBoard());
      elTheoryCard.querySelector('#btn-try-another').addEventListener('click', () => {
        selectedTheoryId = '';
        pinnedClueIds = [];
        theoryError = '';
        renderTheoryEditor(st);
      });
      return;
    }

    renderTheoryEditor(st);
  }

  function renderTheoryEditor(st) {
    const discovered = CLUES.filter((c) => st.discoveredClues.has(c.id));
    elTheoryCard.innerHTML = `
      <div class="modal-header">
        <div>
          <div class="clue-kicker">Blank Panel #82 · Theory Board</div>
          <h2>Why were 27 dance panels left uncarved?</h2>
        </div>
        <button type="button" class="icon-close" id="btn-close-theory" aria-label="Close theory board">×</button>
      </div>

      <div class="section-label">1. Choose 1 Historically Grounded Theory</div>
      <div class="theory-grid">
        ${THEORIES.map(
          (t) => `
          <label class="theory-option ${selectedTheoryId === t.id ? 'selected' : ''}">
            <input type="radio" name="theory" value="${t.id}" ${selectedTheoryId === t.id ? 'checked' : ''} />
            <div>
              <strong>${t.title}</strong>
              <span>${t.summary}</span>
            </div>
          </label>`
        ).join('')}
      </div>

      <div class="section-label">2. Pin Exactly 2 Supporting Clues (${pinnedClueIds.length}/2)</div>
      <div class="pin-grid">
        ${discovered
          .map(
            (c) => `
          <button type="button" class="pin-btn ${pinnedClueIds.includes(c.id) ? 'selected' : ''}" data-pin-id="${c.id}">
            #${c.number} ${c.shortLabel}
          </button>`
          )
          .join('')}
      </div>

      <div class="modal-error" id="theory-error">${theoryError}</div>
      <div class="modal-actions">
        <button type="button" class="hud-btn" id="btn-cancel-theory">Cancel</button>
        <button type="button" class="hud-btn accent" id="btn-submit-theory">Unlock Real Historical Record</button>
      </div>
    `;

    elTheoryCard.querySelector('#btn-close-theory').addEventListener('click', () => store.closeTheoryBoard());
    elTheoryCard.querySelector('#btn-cancel-theory').addEventListener('click', () => store.closeTheoryBoard());

    elTheoryCard.querySelectorAll('input[name="theory"]').forEach((inp) => {
      inp.addEventListener('change', () => {
        selectedTheoryId = inp.value;
        theoryError = '';
        renderTheoryEditor(store.getState());
      });
    });

    elTheoryCard.querySelectorAll('.pin-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.pinId;
        if (pinnedClueIds.includes(id)) {
          pinnedClueIds = pinnedClueIds.filter((x) => x !== id);
        } else if (pinnedClueIds.length < 2) {
          pinnedClueIds = [...pinnedClueIds, id];
        } else {
          pinnedClueIds = [pinnedClueIds[1], id];
        }
        theoryError = '';
        renderTheoryEditor(store.getState());
      });
    });

    elTheoryCard.querySelector('#btn-submit-theory').addEventListener('click', () => {
      const res = store.submitTheory(selectedTheoryId, pinnedClueIds);
      if (!res.valid) {
        theoryError = res.error;
        elTheoryCard.querySelector('#theory-error').textContent = theoryError;
      }
    });
  }

  function render(st) {
    const era = getEra(st.activeEra);
    elEraSubtitle.textContent = `66 m · ${era.yearLabel} · ${era.shortLabel}`;
    elEraTitle.textContent = era.title;
    elEraSummary.textContent = era.summary;

    for (const [id, btn] of eraBtns.entries()) {
      btn.classList.toggle('active', id === st.activeEra);
    }

    for (const btn of camBtns) {
      btn.classList.toggle('active', btn.dataset.cam === st.cameraMode);
    }

    for (const btn of moodBtns) {
      btn.classList.toggle('active', !st.solarZenithActive && btn.dataset.mood === st.lightingMood);
    }

    elBtnTour.textContent = st.tourActive ? 'Exit Walk' : 'Guided Walk';
    elBtnCulture.classList.toggle('active', st.cultureOpen);
    elBtnAudio.textContent = st.audioEnabled ? 'Audio: On' : 'Audio: Off';
    elBtnAudio.classList.toggle('active', st.audioEnabled);

    elNotebookBadge.textContent = `${st.clueCount}/5`;
    elBtnNotebook.classList.toggle('active', st.notebookOpen);

    elCulture.classList.toggle('hidden', !st.cultureOpen);
    if (st.cultureOpen) renderCultureContent();

    // Hide mood bar when clue card overlaps right edge
    elMoodBar.classList.toggle('hidden', Boolean(st.activeClueId || st.theoryBoardOpen));

    // Mobile walk pad only in first-person without blocking modals
    elWalkPad.classList.toggle(
      'hidden',
      st.cameraMode !== 'first-person' || Boolean(st.theoryBoardOpen || st.tourActive)
    );

    if (st.clueCount >= THEORY_UNLOCK_COUNT && !st.caseSolved) {
      elHint.innerHTML = '<strong>Panel #82 Unlocked!</strong> Click #2 Karana Gallery or open Case #82 to submit your theory.';
      elHint.classList.remove('hidden');
    } else if (st.tourActive || st.activeClueId || st.notebookOpen || st.cultureOpen || st.theoryBoardOpen) {
      elHint.classList.add('hidden');
    } else if (st.cameraMode === 'first-person') {
      elHint.innerHTML =
        '<strong>First-Person:</strong> Drag to look up · <strong>WASD</strong> or double-click stone to walk · Click glowing beacons';
      elHint.classList.remove('hidden');
    } else {
      elHint.innerHTML = 'Drag to orbit · Scroll to zoom · Scrub <strong>5 Eras</strong> or click any beacon.';
      elHint.classList.remove('hidden');
    }

    renderClueCard(st);
    renderTourCard(st);
    renderNotebook(st);
    renderTheoryModal(st);
  }

  function updateProjectedLabels(projected) {
    const st = store.getState();
    const hideChips = st.theoryBoardOpen || st.tourActive;
    for (const p of projected) {
      const el = chipEls.get(p.id);
      if (!el) continue;
      if (!p.visible || hideChips) {
        el.style.display = 'none';
        continue;
      }
      el.style.display = 'inline-flex';
      el.style.left = `${p.x.toFixed(1)}px`;
      el.style.top = `${p.y.toFixed(1)}px`;
      const found = st.discoveredClues.has(p.id);
      const isFinale = p.id === 'karana-gallery' && st.canOpenTheoryBoard;
      el.classList.toggle('discovered', found && !isFinale);
      el.classList.toggle('finale', isFinale);
      if (isFinale) {
        el.innerHTML = `<span class="dot"></span><span>★ Panel #82 Ready</span>`;
      } else {
        el.innerHTML = `<span class="dot"></span><span>#${p.number} ${p.shortLabel}</span>`;
      }
    }
  }

  const unsub = store.subscribe(render);
  render(store.getState());

  return {
    updateProjectedLabels,
    handleSelectClue,
    dispose() {
      unsub();
      labelsLayer.remove();
    },
  };
}
