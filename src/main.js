import './style.css';
import { CLUES } from './data/clues.js';
import { createCaseStore } from './state/caseStore.js';
import { createTempleScene } from './scene/TempleScene.js';
import { createAmbienceAudio } from './audio/AmbienceAudio.js';
import { createHudController } from './ui/HudController.js';

const overlay = document.getElementById('loading-overlay');
const loadingStatus = document.getElementById('loading-status');
const loadingProgress = document.getElementById('loading-progress');
const canvasRoot = document.getElementById('canvas-root');
const hudRoot = document.getElementById('hud-root');

async function bootstrap() {
  try {
    loadingProgress.style.width = '40%';
    loadingStatus.textContent = 'Loading pre-processed Thanjavur 3D geometry…';

    const res = await fetch('./data/temple-scene.json');
    if (!res.ok) {
      throw new Error(`Failed to load temple-scene.json (${res.status}).`);
    }
    const sceneData = await res.json();

    loadingProgress.style.width = '78%';
    loadingStatus.textContent = 'Sculpting Sri Vimana, moat, and 781 trees…';

    const store = createCaseStore();
    const audioApi = createAmbienceAudio();

    let hudApi = null;
    const sceneApi = createTempleScene({
      container: canvasRoot,
      sceneData,
      clues: CLUES,
      onSelectClue: (clueId) => {
        if (hudApi) hudApi.handleSelectClue(clueId);
      },
    });

    hudApi = createHudController({
      root: hudRoot,
      store,
      sceneApi,
      audioApi,
    });

    sceneApi.bindStore(store, (projected) => hudApi.updateProjectedLabels(projected));

    loadingProgress.style.width = '100%';
    requestAnimationFrame(() => {
      overlay.classList.add('hidden');
    });

    window.addEventListener('beforeunload', () => {
      sceneApi.dispose();
      hudApi.dispose();
      audioApi.dispose();
    });
  } catch (err) {
    console.error(err);
    loadingStatus.textContent = `Could not launch scene: ${err.message}`;
    loadingProgress.style.background = '#c86442';
    loadingProgress.style.width = '100%';
  }
}

bootstrap();
