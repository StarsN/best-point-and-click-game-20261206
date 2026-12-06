// TIDEBOUND — sound: everything is synthesized with the Web Audio API, no audio files.
// A bell chime, a gull's cry, footsteps in the sand, and a soft wave-wash that never stops.
let ctx = null;
let muted = false;
let waveTimer = null;

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  const ac = audio();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sounds = {
  click() { tone(660, 0.07, 'triangle', 0.06); },
  step() { tone(180, 0.05, 'sine', 0.03); },
  pickup() { tone(880, 0.09, 'triangle', 0.08); tone(1320, 0.12, 'triangle', 0.06, 0.06); },
  bell() {
    tone(392, 1.6, 'sine', 0.16);
    tone(587, 1.4, 'sine', 0.08, 0.02);
    tone(784, 1.1, 'sine', 0.05, 0.04);
  },
  gull() {
    const ac = audio();
    if (!ac || muted) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1400, t0);
    osc.frequency.linearRampToValueAtTime(900, t0 + 0.18);
    osc.frequency.linearRampToValueAtTime(1300, t0 + 0.3);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.04, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.35);
  },
  success() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.09, i * 0.09));
  },
  fail() { tone(220, 0.25, 'sine', 0.07); tone(185, 0.3, 'sine', 0.06, 0.08); },
  lit() {
    [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.6, 'sine', 0.1, i * 0.12));
    tone(196, 1.8, 'sine', 0.08, 0.1);
  },
};

/** Start the wave-wash: a slow filtered-noise swell every few seconds. Cheap and endless. */
export function startAmbience() {
  if (waveTimer !== null) return;
  waveTimer = window.setInterval(() => {
    const ac = audio();
    if (!ac || muted) return;
    const dur = 2.4;
    const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      const phase = i / data.length;
      data[i] = (Math.random() * 2 - 1) * Math.sin(phase * Math.PI) * 0.25;
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const g = ac.createGain();
    g.gain.value = 0.05;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  }, 5000);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
