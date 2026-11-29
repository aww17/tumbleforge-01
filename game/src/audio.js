// Synthesised sound with the WebAudio API: no audio files ship with Tumbleforge. Each sound is built
// on demand from oscillators and a filtered noise buffer, so a creak, a snap, a thud and ferrous
// ringing all come from the same few primitives. The context starts suspended until the first
// user gesture (browsers require it); every play() call is a no-op until then.
let context = null;
let master = null;
let noiseBuffer = null;
let muted = false;

function noise() {
  if (noiseBuffer) return noiseBuffer;
  const length = Math.floor(context.sampleRate * 1.6);
  noiseBuffer = context.createBuffer(1, length, context.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

export function unlockAudio() {
  if (context) return;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return;
  context = new Ctor();
  master = context.createGain();
  master.gain.value = 0.34;
  master.connect(context.destination);
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.34;
  return muted;
}

function now() {
  return context.currentTime;
}

function envelope(node, attack, release, peak) {
  const t = now();
  node.gain.setValueAtTime(0.0001, t);
  node.gain.linearRampToValueAtTime(peak, t + attack);
  node.gain.linearRampToValueAtTime(0.0001, t + attack + release);
}

function weightedVolume(weight) {
  return Math.max(0.001, Math.min(0.9, weight));
}

/** A short filtered-noise burst: the physical click of metal, wood or rope meeting. */
export function burst(weight, cutoff, duration) {
  if (!context) return;
  const source = context.createBufferSource();
  source.buffer = noise();
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = cutoff;
  filter.Q.value = 1.1;
  const gain = context.createGain();
  envelope(gain, 0.004, duration, weightedVolume(weight));
  source.connect(filter).connect(gain).connect(master);
  source.start(now());
  source.stop(now() + duration + 0.02);
}

export function tone(frequency, weight, length) {
  if (!context) return;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.frequency.value = frequency;
  osc.type = 'triangle';
  envelope(gain, 0.01, length, weightedVolume(weight));
  osc.connect(gain).connect(master);
  osc.start(now());
  osc.stop(now() + length + 0.02);
}

/** The named sounds the game plays. Each scales with `strength` (0..1). */
export function playSound(name, strength = 0.5) {
  if (!context || muted) return;
  const weight = Math.max(0.08, Math.min(1, strength));
  if (name === 'place') {
    burst(weight * 0.3, 900, 0.05);
    tone(380 + weight * 200, weight * 0.14, 0.07);
  } else if (name === 'weld') {
    burst(weight * 0.4, 2600, 0.018);
    tone(1200, weight * 0.1, 0.03);
  } else if (name === 'cut') {
    burst(weight * 0.35, 1800, 0.04);
    tone(620, weight * 0.1, 0.05);
  } else if (name === 'thud') {
    burst(weight * 0.7, 160, 0.12);
    tone(62 + weight * 18, weight * 0.5, 0.13);
  } else if (name === 'thump') {
    burst(weight * 0.8, 110, 0.16);
    tone(48, weight * 0.4, 0.16);
  } else if (name === 'creak') {
    burst(weight * 0.22, 420, 0.07);
  }
}


