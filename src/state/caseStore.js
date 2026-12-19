import { CLUES_BY_ID, evaluateTheory } from '../data/clues.js';
import { LIGHTING_MOODS, TOUR_STOPS } from '../data/culture.js';
import { ERAS_BY_ID } from '../data/eras.js';

export const THEORY_UNLOCK_COUNT = 4;
export const VALID_CAMERA_MODES = ['first-person', 'orbit', 'diorama'];

export function createCaseStore(initialOverrides = {}) {
  const state = {
    activeEra: 'modern-asi',
    cameraMode: 'first-person', // 'first-person' | 'orbit' | 'diorama'
    lightingMood: 'golden', // 'dawn' | 'golden' | 'noon' | 'dusk'
    tourStopIndex: null, // null when inactive, 0..TOUR_STOPS.length-1 when active
    cultureOpen: false,
    discoveredClues: new Set(),
    activeClueId: null,
    notebookOpen: false,
    theoryBoardOpen: false,
    palimpsestReveal: 0.25, // 0 = full Nayak, 1 = full Chola revealed
    solarZenithActive: false,
    audioEnabled: false,
    caseSolved: false,
    lastDebrief: null,
    ...initialOverrides,
  };

  if (!(state.discoveredClues instanceof Set)) {
    state.discoveredClues = new Set(state.discoveredClues);
  }

  const listeners = new Set();
  const emit = () => {
    for (const fn of listeners) fn(snapshot());
  };

  function snapshot() {
    return {
      ...state,
      discoveredClues: new Set(state.discoveredClues),
      canOpenTheoryBoard: state.discoveredClues.size >= THEORY_UNLOCK_COUNT,
      clueCount: state.discoveredClues.size,
      tourActive: state.tourStopIndex !== null,
    };
  }

  return {
    getState: snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setEra(eraId) {
      if (!ERAS_BY_ID[eraId] || state.activeEra === eraId) return false;
      state.activeEra = eraId;
      emit();
      return true;
    },
    setCameraMode(mode) {
      if (!VALID_CAMERA_MODES.includes(mode)) return false;
      if (state.cameraMode === mode && state.tourStopIndex === null) return false;
      state.cameraMode = mode;
      state.tourStopIndex = null;
      emit();
      return true;
    },
    setLightingMood(moodId) {
      if (!LIGHTING_MOODS[moodId]) return false;
      state.lightingMood = moodId;
      if (state.solarZenithActive) {
        state.solarZenithActive = false;
      }
      emit();
      return true;
    },
    startTour(startIndex = 0) {
      const clamped = Math.max(0, Math.min(TOUR_STOPS.length - 1, startIndex));
      state.tourStopIndex = clamped;
      state.activeClueId = null;
      state.notebookOpen = false;
      state.cultureOpen = false;
      state.theoryBoardOpen = false;
      emit();
      return clamped;
    },
    setTourStop(index) {
      const wrapped = ((index % TOUR_STOPS.length) + TOUR_STOPS.length) % TOUR_STOPS.length;
      state.tourStopIndex = wrapped;
      emit();
      return wrapped;
    },
    stopTour() {
      if (state.tourStopIndex === null) return;
      state.tourStopIndex = null;
      emit();
    },
    toggleCulture(force) {
      state.cultureOpen = typeof force === 'boolean' ? force : !state.cultureOpen;
      if (state.cultureOpen) {
        state.notebookOpen = false;
        state.activeClueId = null;
      }
      emit();
    },
    discoverClue(clueId) {
      if (!CLUES_BY_ID[clueId]) return false;
      const isNew = !state.discoveredClues.has(clueId);
      state.discoveredClues.add(clueId);
      emit();
      return isNew;
    },
    openClue(clueId) {
      if (!CLUES_BY_ID[clueId]) return false;
      state.discoveredClues.add(clueId);
      state.activeClueId = clueId;
      state.notebookOpen = false;
      state.cultureOpen = false;
      state.tourStopIndex = null;
      emit();
      return true;
    },
    closeClue() {
      if (state.activeClueId === null) return;
      state.activeClueId = null;
      emit();
    },
    toggleNotebook(force) {
      state.notebookOpen = typeof force === 'boolean' ? force : !state.notebookOpen;
      if (state.notebookOpen) {
        state.activeClueId = null;
        state.cultureOpen = false;
      }
      emit();
    },
    canOpenTheoryBoard() {
      return state.discoveredClues.size >= THEORY_UNLOCK_COUNT;
    },
    openTheoryBoard() {
      if (state.discoveredClues.size < THEORY_UNLOCK_COUNT) {
        return false;
      }
      state.theoryBoardOpen = true;
      state.notebookOpen = false;
      state.cultureOpen = false;
      state.activeClueId = null;
      state.tourStopIndex = null;
      emit();
      return true;
    },
    closeTheoryBoard() {
      if (!state.theoryBoardOpen) return;
      state.theoryBoardOpen = false;
      emit();
    },
    setPalimpsestReveal(value) {
      const clamped = Math.max(0, Math.min(1, Number(value) || 0));
      state.palimpsestReveal = clamped;
      emit();
    },
    toggleSolarZenith(force) {
      state.solarZenithActive = typeof force === 'boolean' ? force : !state.solarZenithActive;
      emit();
      return state.solarZenithActive;
    },
    setAudioEnabled(enabled) {
      state.audioEnabled = Boolean(enabled);
      emit();
    },
    submitTheory(theoryId, pinnedClueIds) {
      const result = evaluateTheory(theoryId, pinnedClueIds, state.discoveredClues);
      if (!result.valid) return result;
      state.caseSolved = true;
      state.lastDebrief = result;
      emit();
      return result;
    },
    resetCase() {
      state.discoveredClues = new Set();
      state.activeClueId = null;
      state.notebookOpen = false;
      state.cultureOpen = false;
      state.theoryBoardOpen = false;
      state.tourStopIndex = null;
      state.caseSolved = false;
      state.lastDebrief = null;
      state.solarZenithActive = false;
      state.palimpsestReveal = 0.25;
      emit();
    },
  };
}
