// 16-Bit Retro Prosedürel Ses Motoru (Web Audio API — harici ses dosyası gerektirmez)
const MUTE_KEY = 'sonen-ocak-muted';

let ctx = null;
let muted = false;
try {
  muted = localStorage.getItem(MUTE_KEY) === '1';
} catch {
  muted = false;
}

const listeners = new Set();

function ensureCtx() {
  if (muted) return null;
  if (!ctx && typeof window !== 'undefined') {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(freq, dur, { type = 'square', vol = 0.08, endFreq = null, delay = 0 } = {}) {
  const c = ensureCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, { vol = 0.05, filterFreq = 900, delay = 0 } = {}) {
  const c = ensureCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const bufSize = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, bufSize, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const filt = c.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.setValueAtTime(filterFreq, t0);
  const gain = c.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  src.connect(filt);
  filt.connect(gain);
  gain.connect(c.destination);
  src.start(t0);
}

export const sound = {
  isMuted: () => muted,
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  toggleMute() {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {}
    listeners.forEach((fn) => fn(muted));
    if (!muted) sound.playCoin();
    return muted;
  },

  playStep() {
    noise(0.045, { vol: 0.028, filterFreq: 420 + Math.random() * 140 });
  },
  playHarvest() {
    tone(523.25, 0.09, { type: 'triangle', vol: 0.09 });
    tone(659.25, 0.12, { type: 'triangle', vol: 0.09, delay: 0.07 });
    tone(783.99, 0.14, { type: 'triangle', vol: 0.08, delay: 0.14 });
  },
  playSlash() {
    noise(0.11, { vol: 0.07, filterFreq: 1600 });
    tone(360, 0.11, { type: 'sawtooth', vol: 0.055, endFreq: 110 });
  },
  playHit() {
    noise(0.08, { vol: 0.09, filterFreq: 520 });
    tone(150, 0.12, { type: 'square', vol: 0.08, endFreq: 55 });
  },
  playFireball() {
    noise(0.18, { vol: 0.08, filterFreq: 1100 });
    tone(480, 0.18, { type: 'sawtooth', vol: 0.06, endFreq: 160 });
  },
  playBuild() {
    tone(330, 0.16, { type: 'triangle', vol: 0.1 });
    tone(440, 0.2, { type: 'triangle', vol: 0.1, delay: 0.09 });
    tone(660, 0.28, { type: 'sine', vol: 0.09, delay: 0.18 });
  },
  playCoin() {
    tone(987.77, 0.08, { type: 'square', vol: 0.06 });
    tone(1318.5, 0.16, { type: 'square', vol: 0.06, delay: 0.07 });
  },
  playRaidHorn() {
    // Kalın savaş borusu + davul vuruşu
    tone(110, 0.85, { type: 'sawtooth', vol: 0.11, endFreq: 98 });
    tone(164.8, 0.85, { type: 'sawtooth', vol: 0.06, endFreq: 146.8, delay: 0.05 });
    tone(72, 0.22, { type: 'triangle', vol: 0.14, endFreq: 38, delay: 0.2 });
    tone(72, 0.22, { type: 'triangle', vol: 0.14, endFreq: 38, delay: 0.55 });
  },
  playQuestDone() {
    tone(523.25, 0.11, { type: 'triangle', vol: 0.1, delay: 0 });
    tone(659.25, 0.11, { type: 'triangle', vol: 0.1, delay: 0.09 });
    tone(783.99, 0.11, { type: 'triangle', vol: 0.1, delay: 0.18 });
    tone(1046.5, 0.28, { type: 'triangle', vol: 0.11, delay: 0.27 });
  },
};
