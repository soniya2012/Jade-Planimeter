/**
 * Web Audio Synthesizer for Jade Planimeter
 * Generates subtle ancient pentatonic chimes and tactile stone/impact cues
 * with zero external audio assets and full mute/unmute support.
 */

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export class SoundEngine {
  constructor(initialMuted = false) {
    this.muted = Boolean(initialMuted);
    this.ctx = null;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  #ensureContext() {
    if (this.muted || typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  #tone({ freq, endFreq = null, duration = 0.14, type = "sine", gain = 0.12, delay = 0 }) {
    const ctx = this.#ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playUiClick() {
    this.#tone({ freq: 660, endFreq: 740, duration: 0.07, type: "triangle", gain: 0.06 });
  }

  playPlaceNode(stepIndex = 0) {
    const note = PENTATONIC_HZ[stepIndex % PENTATONIC_HZ.length];
    this.#tone({ freq: note, duration: 0.16, type: "sine", gain: 0.11 });
    this.#tone({ freq: note * 2, duration: 0.1, type: "triangle", gain: 0.03 });
  }

  playUndo() {
    this.#tone({ freq: 440, endFreq: 310, duration: 0.11, type: "triangle", gain: 0.08 });
  }

  playInvalid() {
    this.#tone({ freq: 210, endFreq: 155, duration: 0.14, type: "sawtooth", gain: 0.05 });
  }

  playWrongSeal() {
    this.#tone({ freq: 260, endFreq: 185, duration: 0.28, type: "triangle", gain: 0.12 });
    this.#tone({ freq: 196, endFreq: 140, duration: 0.3, type: "sine", gain: 0.1, delay: 0.04 });
  }

  playImpact() {
    this.#tone({ freq: 150, endFreq: 55, duration: 0.25, type: "sawtooth", gain: 0.14 });
    this.#tone({ freq: 95, endFreq: 48, duration: 0.28, type: "square", gain: 0.06 });
  }

  playGameOver() {
    const notes = [392, 329.63, 261.63, 196];
    notes.forEach((f, idx) => {
      this.#tone({ freq: f, duration: 0.26, type: "triangle", gain: 0.1, delay: idx * 0.12 });
    });
  }

  playVictory(isFinal = false) {
    const chord = isFinal
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
      : [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      this.#tone({ freq: f, duration: 0.34, type: "sine", gain: 0.11, delay: idx * 0.085 });
      this.#tone({ freq: f * 1.5, duration: 0.22, type: "triangle", gain: 0.025, delay: idx * 0.085 });
    });
  }
}
