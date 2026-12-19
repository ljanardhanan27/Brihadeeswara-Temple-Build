import { CLUES, CLUES_BY_ID, THEORIES } from '../data/clues.js';
import { ERAS, getEra } from '../data/eras.js';
import { THEORY_UNLOCK_COUNT } from '../state/caseStore.js';
import {
  drawCholaFrescoCanvas,
  drawNayakOverlayCanvas,
} from '../scene/ProceduralTextures.js';

export function createHudController({ root, store, sceneApi, audioApi }) {
  // Local UI draft state for Theory Board selection
  let selectedTheoryId = '';
  let pinnedClueIds = [];
  let theoryError = '';

  // Floating 2D hotspot label chips container (behind HUD modals)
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
        <div class="brand-kicker">Brihadeeswara · Case #82</div>
        <div class="brand-title">The Mystery of the Missing Dancer</div>
        <div class="brand-subtitle" id="hud-era-subtitle"></div>
      </div>

      <div class="hud-actions">
        <button type="button" class="hud-btn" id="btn-camera-mode" title="Toggle Eye-Level and God-View Diorama"></button>
        <button type="button" class="hud-btn" id="btn-audio" title="Toggle ambient audio"></button>
        <button type="button" class="hud-btn" id="btn-notebook">
          <span>Notebook</span>
          <span class="hud-badge" id="notebook-badge">0/5</span>
        </button>
      </div>
    </div>

    <div class="hud-hint" id="hud-hint">
      Click any glowing beacon to investigate. Drag to orbit · Scroll to zoom · Scrub <strong>5 Eras</strong> below.
    </div>

    <aside class="notebook-drawer hidden" id="notebook-drawer" aria-label="Case Notebook">
      <div class="notebook-header">
        <h2>Case Notebook</h2>
        <button type="button" class="icon-close" id="btn-close-notebook" aria-label="Close notebook">×</button>
      </div>
      <div class="evidence-list" id="evidence-list"></div>
      <div class="notebook-footer" id="notebook-footer"></div>
    </aside>

    <section class="clue-card hidden" id="clue-card" aria-live="polite"></section>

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
  const elBtnCamera = root.querySelector('#btn-camera-mode');
  const elBtnAudio = root.querySelector('#btn-audio');
  const elBtnNotebook = root.querySelector('#btn-notebook');
  const elNotebookBadge = root.querySelector('#notebook-badge');
  const elHint = root.querySelector('#hud-hint');
  const elNotebook = root.querySelector('#notebook-drawer');
  const elBtnCloseNotebook = root.querySelector('#btn-close-notebook');
  const elEvidenceList = root.querySelector('#evidence-list');
  const elNotebookFooter = root.querySelector('#notebook-footer');
  const elClueCard = root.querySelector('#clue-card');
  const elEraTitle = root.querySelector('#timeline-era-title');
  const elEraSummary = root.querySelector('#timeline-era-summary');
  const elTimelineTrack = root.querySelector('#timeline-track');
  const elTheoryModal = root.querySelector('#theory-modal');
  const elTheoryCard = root.querySelector('#theory-modal-card');

  // Build 5-era buttons once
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
    // Clicking Blank Panel #82 once 4+ clues found offers/opens the Theory Board directly
    if (clueId === 'karana-gallery' && st.canOpenTheoryBoard && st.discoveredClues.has('karana-gallery')) {
      store.openTheoryBoard();
      return;
    }
    store.openClue(clueId);
    sceneApi.focusClue(clueId);
  }

  elBtnCamera.addEventListener('click', () => {
    const next = store.getState().cameraMode === 'eye-level' ? 'diorama' : 'eye-level';
    store.setCameraMode(next);
    sceneApi.setCameraMode(next);
  });

  elBtnAudio.addEventListener('click', async () => {
    const enabled = await audioApi.toggle();
    store.setAudioEnabled(enabled);
  });

  elBtnNotebook.addEventListener('click', () => store.toggleNotebook());
  elBtnCloseNotebook.addEventListener('click', () => store.toggleNotebook(false));

  elTheoryModal.addEventListener('click', (e) => {
    if (e.target === elTheoryModal) store.closeTheoryBoard();
  });

  // Render interactive palimpsest canvases inside Clue #3 card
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
              ${st.solarZenithActive ? 'Exit Solar Noon (Return to Era Sun)' : 'Activate May 24 Noon Sun'}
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
        // Re-open board in edit mode by clearing lastDebrief temporarily in local view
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
    elEraSubtitle.textContent = `${era.yearLabel} · ${era.shortLabel}`;
    elEraTitle.textContent = era.title;
    elEraSummary.textContent = era.summary;

    for (const [id, btn] of eraBtns.entries()) {
      btn.classList.toggle('active', id === st.activeEra);
    }

    elBtnCamera.textContent = st.cameraMode === 'eye-level' ? 'God-View Diorama' : 'Eye-Level Walk';
    elBtnAudio.textContent = st.audioEnabled ? 'Audio: On' : 'Audio: Off';
    elBtnAudio.classList.toggle('active', st.audioEnabled);

    elNotebookBadge.textContent = `${st.clueCount}/5`;
    elBtnNotebook.classList.toggle('active', st.notebookOpen);

    if (st.clueCount >= THEORY_UNLOCK_COUNT && !st.caseSolved) {
      elHint.innerHTML = '<strong>Panel #82 Unlocked!</strong> Click #2 Karana Gallery or open Notebook to submit your theory.';
      elHint.classList.remove('hidden');
    } else if (st.caseSolved) {
      elHint.innerHTML = '<strong>Case #82 Solved!</strong> Scrub the 5 eras freely or revisit the Historical Debrief in Notebook.';
      elHint.classList.remove('hidden');
    } else if (st.activeClueId || st.notebookOpen || st.theoryBoardOpen) {
      elHint.classList.add('hidden');
    } else {
      elHint.classList.remove('hidden');
    }

    renderClueCard(st);
    renderNotebook(st);
    renderTheoryModal(st);
  }

  function updateProjectedLabels(projected) {
    const st = store.getState();
    const hideChips = st.theoryBoardOpen;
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
