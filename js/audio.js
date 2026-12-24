// =========================================================================
// WEB AUDIO API: CHIPTUNE SFX & 16-BIT LOOP BGM SYNTHESIZER (NO EXTERNAL FILES)
// =========================================================================

import { store } from "./state.js";

// MIDI note number -> frequency (Hz)
const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Relaxing Tropical FIRE Island Loop (F major / D minor breezy marimba groove, 32 steps)
const FIELD_MELODY = [
  77, 0,  81, 84, 0,  81, 79, 77,
  74, 0,  77, 81, 0,  79, 77, 0,
  76, 0,  79, 84, 0,  81, 79, 76,
  77, 79, 81, 0,  77, 0,  0,  0
];
const FIELD_HARMONY = [
  69, 0,  72, 0,  69, 0,  72, 0,
  65, 0,  69, 0,  65, 0,  69, 0,
  67, 0,  72, 0,  67, 0,  70, 0,
  69, 0,  72, 0,  69, 0,  65, 0
];
const FIELD_BASS = [
  53, 0,  0,  60, 53, 0,  57, 0,
  50, 0,  0,  57, 50, 0,  53, 0,
  48, 0,  0,  55, 48, 0,  52, 0,
  53, 0,  60, 0,  53, 0,  0,  0
];

// Boss Battle Loop (D minor tense driving rhythm, 32 steps)
const BOSS_MELODY = [
  74, 74, 77, 74, 81, 0,  79, 77,
  76, 74, 73, 76, 74, 0,  69, 0,
  74, 77, 81, 86, 85, 81, 79, 77,
  76, 79, 77, 76, 74, 0,  74, 0
];
const BOSS_BASS = [
  50, 50, 57, 50, 50, 50, 57, 50,
  49, 49, 55, 49, 50, 50, 45, 45,
  46, 46, 53, 46, 48, 48, 55, 48,
  49, 49, 55, 49, 50, 50, 50, 0
];

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.bgmTimer = null;
    this.step = 0;
    this.bossMode = false;
    this.noiseBuffer = null;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  getNoiseBuffer(ctx) {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = ctx.sampleRate * 0.1;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
    return buf;
  }

  playNote(freq, dur, wave = "square", delay = 0, vol = 0.045) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(now);
    o.stop(now + dur + 0.01);
  }

  playHat(vol = 0.015, dur = 0.03) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 6000;
    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.01);
  }

  play(type) {
    if (!store.state?.sound) return;
    try {
      if (type === "click") this.playNote(660, 0.045, "square", 0, 0.03);
      if (type === "coin") {
        this.playNote(987, 0.06, "square", 0, 0.045);
        this.playNote(1318, 0.14, "square", 0.06, 0.045);
      }
      if (type === "attack") this.playNote(210, 0.055, "sawtooth", 0, 0.025);
      if (type === "crit") {
        this.playNote(330, 0.05, "sawtooth", 0, 0.04);
        this.playNote(660, 0.09, "square", 0.04, 0.04);
      }
      if (type === "spell") {
        this.playNote(523, 0.07, "triangle", 0, 0.05);
        this.playNote(784, 0.08, "triangle", 0.05, 0.05);
        this.playNote(1046, 0.16, "triangle", 0.11, 0.05);
      }
      if (type === "boss") {
        this.playNote(140, 0.16, "sawtooth", 0, 0.05);
        this.playNote(110, 0.25, "sawtooth", 0.16, 0.05);
      }
      if (type === "bossKill") {
        this.playNote(180, 0.12, "sawtooth", 0, 0.06);
        this.playNote(120, 0.22, "sawtooth", 0.1, 0.06);
        [523, 659, 784, 1046, 1318].forEach((f, i) =>
          this.playNote(f, 0.14, "square", 0.28 + i * 0.075, 0.05)
        );
      }
      if (type === "victory" || type === "hatch") {
        [523, 659, 784, 1046].forEach((f, i) =>
          this.playNote(f, 0.12, "square", i * 0.075, 0.045)
        );
      }
      if (type === "chest") {
        [392, 494, 587, 784, 987, 1175].forEach((f, i) =>
          this.playNote(f, 0.11, "square", i * 0.06, 0.045)
        );
      }
      if (type === "evolve") {
        [440, 554, 659, 880, 1109, 1318].forEach((f, i) =>
          this.playNote(f, 0.16, "triangle", i * 0.08, 0.06)
        );
        [523, 659, 784, 1046].forEach((f, i) =>
          this.playNote(f, 0.14, "square", 0.45 + i * 0.08, 0.045)
        );
      }
      if (type === "defeat") {
        [392, 370, 349, 311, 261, 196].forEach((f, i) =>
          this.playNote(f, 0.2, "sawtooth", i * 0.13, 0.048)
        );
      }
      if (type === "dodge") {
        this.playNote(880, 0.045, "triangle", 0, 0.03);
        this.playNote(1175, 0.06, "triangle", 0.04, 0.025);
      }
      if (type === "statUp") {
        this.playNote(587, 0.05, "square", 0, 0.032);
        this.playNote(880, 0.08, "square", 0.045, 0.035);
      }
      if (type === "build") {
        [523, 659, 784, 1046, 1318].forEach((f, i) =>
          this.playNote(f, 0.14, "triangle", i * 0.065, 0.055)
        );
      }
      if (type === "greet") {
        this.playNote(784, 0.07, "sine", 0, 0.045);
        this.playNote(1046, 0.11, "sine", 0.06, 0.045);
      }
    } catch (e) {}
  }

  setBossMode(isBoss) {
    this.bossMode = Boolean(isBoss);
  }

  startBgm() {
    if (!store.state?.bgm) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (this.bgmTimer) return;
    const stepMs = 215; // Relaxing island town breeze tempo
    this.bgmTimer = setInterval(() => {
      if (!store.state?.bgm) {
        this.stopBgm();
        return;
      }
      if (!this.ctx || this.ctx.state !== "running") return;

      const idx = this.step % 32;
      const mel = FIELD_MELODY[idx];
      const bas = FIELD_BASS[idx];
      const har = FIELD_HARMONY[idx];

      if (mel > 0) this.playNote(midiToFreq(mel), 0.24, "triangle", 0, 0.028);
      if (har > 0) this.playNote(midiToFreq(har), 0.22, "sine", 0, 0.018);
      if (bas > 0) this.playNote(midiToFreq(bas), 0.24, "sine", 0, 0.028);
      if (idx % 4 === 2) this.playHat(0.005, 0.02);

      this.step = (this.step + 1) % 32;
    }, stepMs);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  syncBgmState() {
    if (store.state?.bgm) this.startBgm();
    else this.stopBgm();
  }
}

export const Audio = new AudioEngine();
export const SFX = Audio;
