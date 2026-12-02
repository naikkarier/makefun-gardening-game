// Small WebAudio synth effects: no audio files, everything is generated.

let ctx = null;
let muted = false;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume();
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noiseBurst(dur, gain, freq) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume();
  const size = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, size, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export function playPlant() { tone(320, 0.12, 'sine', 0.12, 520); }
export function playWater() { noiseBurst(0.35, 0.1, 1800); tone(700, 0.2, 'sine', 0.04, 400); }
export function playHarvest() { tone(660, 0.1, 'triangle', 0.14); setTimeout(() => tone(990, 0.14, 'triangle', 0.12), 70); }
export function playCoin() { tone(1240, 0.08, 'square', 0.05); setTimeout(() => tone(1660, 0.12, 'square', 0.05), 60); }
export function playBuy() { tone(520, 0.09, 'triangle', 0.1, 780); }
export function playRefill() { noiseBurst(0.25, 0.08, 900); tone(300, 0.15, 'sine', 0.06, 500); }
export function playDayEnd() { tone(440, 0.18, 'sine', 0.1); setTimeout(() => tone(587, 0.22, 'sine', 0.1), 140); }
export function playError() { tone(180, 0.16, 'sawtooth', 0.05, 120); }
export function playGrow() { tone(880, 0.1, 'sine', 0.06, 1320); }
