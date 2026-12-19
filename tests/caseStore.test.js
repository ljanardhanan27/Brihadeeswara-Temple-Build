import { describe, expect, it } from 'vitest';
import { CLUES, evaluateTheory } from '../src/data/clues.js';
import { ERAS } from '../src/data/eras.js';
import { THEORY_UNLOCK_COUNT, createCaseStore } from '../src/state/caseStore.js';

describe('Case #82 data integrity and store rules', () => {
  it('starts in Modern ASI era at eye-level courtyard view', () => {
    const store = createCaseStore();
    const s = store.getState();
    expect(s.activeEra).toBe('modern-asi');
    expect(s.cameraMode).toBe('eye-level');
    expect(s.discoveredClues.size).toBe(0);
    expect(s.audioEnabled).toBe(false);
    expect(ERAS).toHaveLength(5);
  });

  it('keeps all 5 clue cards strictly under 80 words', () => {
    expect(CLUES).toHaveLength(5);
    for (const clue of CLUES) {
      const words = clue.cardText.trim().split(/\s+/).length;
      expect(words, `${clue.id} had ${words} words`).toBeLessThan(80);
    }
  });

  it('locks the Theory Board until 4 or more clues are discovered', () => {
    const store = createCaseStore();
    store.openClue('plinth-inscriptions');
    store.openClue('karana-gallery');
    store.openClue('palimpsest-mural');
    expect(store.getState().clueCount).toBe(3);
    expect(store.canOpenTheoryBoard()).toBe(false);
    expect(store.openTheoryBoard()).toBe(false);

    store.openClue('unfinished-granite');
    expect(store.getState().clueCount).toBe(THEORY_UNLOCK_COUNT);
    expect(store.canOpenTheoryBoard()).toBe(true);
    expect(store.openTheoryBoard()).toBe(true);
    expect(store.getState().theoryBoardOpen).toBe(true);
  });

  it('validates Theory Board submission and requires 1 theory + 2 distinct discovered clues', () => {
    const store = createCaseStore();
    store.openClue('plinth-inscriptions');
    store.openClue('unfinished-granite');
    store.openClue('karana-gallery');
    store.openClue('palimpsest-mural');

    expect(evaluateTheory('', ['plinth-inscriptions', 'unfinished-granite']).valid).toBe(false);
    expect(store.submitTheory('reign-halt', ['plinth-inscriptions']).valid).toBe(false);
    expect(store.submitTheory('reign-halt', ['plinth-inscriptions', 'plinth-inscriptions']).valid).toBe(false);
    expect(store.submitTheory('reign-halt', ['plinth-inscriptions', 'solar-zenith-axis']).valid).toBe(false);

    const res = store.submitTheory('reign-halt', ['plinth-inscriptions', 'unfinished-granite']);
    expect(res.valid).toBe(true);
    expect(res.matchQuality).toBe('Strong Evidence Match');
    expect(res.debriefTitle).toContain('Real Historical Record');
    expect(store.getState().caseSolved).toBe(true);
  });

  it('clamps palimpsest slider and toggles solar zenith cleanly', () => {
    const store = createCaseStore();
    store.setPalimpsestReveal(2.5);
    expect(store.getState().palimpsestReveal).toBe(1);
    store.setPalimpsestReveal(-1);
    expect(store.getState().palimpsestReveal).toBe(0);

    expect(store.toggleSolarZenith()).toBe(true);
    expect(store.toggleSolarZenith()).toBe(false);
    expect(store.setEra('chola-1010')).toBe(true);
    expect(store.getState().activeEra).toBe('chola-1010');
  });
});
