/**
 * 100% free procedural Web Audio API ambience (courtyard breeze, gentle moat
 * shimmer, occasional distant bronze temple bell).
 * Strictly lazy-initialized on explicit user click to satisfy autoplay rules.
 */
export function createAmbienceAudio() {
  let ctx = null;
  let masterGain = null;
  let bellTimer = null;
  let enabled = false;

  function initGraph() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(ctx.destination);

    // Filtered noise buffer for soft Thanjavur evening breeze
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 2.4;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'bandpass';
    breezeFilter.frequency.value = 340;
    breezeFilter.Q.value = 0.7;

    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.14;

    noise.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(masterGain);
    noise.start();

    // Very subtle low tanpura-like harmonic drone (D3 + A3)
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.018;
    for (const freq of [146.83, 220.0]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(droneGain);
      osc.start();
    }
    droneGain.connect(masterGain);

    return true;
  }

  function ringSoftBell() {
    if (!ctx || !masterGain || !enabled) return;
    const now = ctx.currentTime;
    const harmonics = [
      { f: 440, g: 0.055, d: 4.5 },
      { f: 880, g: 0.025, d: 3.1 },
      { f: 1320, g: 0.012, d: 2.2 },
    ];
    for (const h of harmonics) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = h.f;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(h.g, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + h.d);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + h.d + 0.1);
    }
  }

  function scheduleBells() {
    if (bellTimer) clearTimeout(bellTimer);
    if (!enabled) return;
    const delay = 12000 + Math.random() * 10000;
    bellTimer = setTimeout(() => {
      ringSoftBell();
      scheduleBells();
    }, delay);
  }

  async function toggle(force) {
    const next = typeof force === 'boolean' ? force : !enabled;
    if (next) {
      if (!ctx) {
        const ok = initGraph();
        if (!ok) return false;
      }
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      enabled = true;
      masterGain.gain.cancelScheduledValues(ctx.currentTime);
      masterGain.gain.setTargetAtTime(0.42, ctx.currentTime, 0.35);
      ringSoftBell();
      scheduleBells();
    } else {
      enabled = false;
      if (bellTimer) {
        clearTimeout(bellTimer);
        bellTimer = null;
      }
      if (ctx && masterGain) {
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
      }
    }
    return enabled;
  }

  function dispose() {
    if (bellTimer) clearTimeout(bellTimer);
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
    }
  }

  return {
    toggle,
    isEnabled: () => enabled,
    dispose,
  };
}
