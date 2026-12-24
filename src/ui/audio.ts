import { clock } from './clock';
import { startMusic, wakeMusic } from './music';
import { VOICES, type Voice } from './voices';

// Skip the quiet lead-in and stop after the blast, before the handling noise.
const whistleOffset = 0.86;
export const whistleDuration = 1.85;
let retreat: AudioBuffer | undefined;
let priority: AudioNode | null = null;

const noiseBank = new WeakMap<BaseAudioContext, AudioBuffer>();
let ac: AudioContext | null = null;
let out: AudioNode | null = null;
let volume: GainNode | null = null;
const KEY = 'shorting-doomsday/sound';
const prefs = { volume: 0.8, muted: false };
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem(KEY) ?? '{}'));
} catch {
  /* blocked storage: use the defaults */
}
/** What was played and when, in game time. Used to add sound to filmed gameplay. */
export const soundLog: [number, string, number][] = [];

const clips = import.meta.glob('../assets/foley/*.ogg', { eager: true, query: '?url', import: 'default' }) as Record<
  string,
  string
>;
const buffers = new Map<string, AudioBuffer>();
// File, gain, seconds to trim before the attack. Reuse decoded buffers across the whole run.
const cues: Record<string, [string, number, number]> = {
  buy: ['chipLay1', 0.72, 0.04],
  short: ['chipsStack4', 0.68, 0.035],
  out: ['chipsCollide2', 0.56, 0.025],
  hover: ['tick_001', 0.12, 0],
  whole: ['chipsStack4', 0.52, 0.035],
  ratchet: ['switch_003', 0.24, 0],
  cash: ['chipsHandle2', 0.56, 0.045],
  lift: ['chipsHandle2', 0.48, 0.04],
  scatter: ['chipsCollide2', 0.6, 0.025],
  stack: ['chipsStack2', 0.58, 0.009],
  'deal-card': ['cardSlide2', 0.6, 0.03],
  fan: ['cardFan1', 0.44, 0.025],
  stamp: ['cardPlace2', 0.5, 0.037],
  seal: ['cardPlace2', 0.5, 0.037],
  'award-machine': ['switch_003', 0.42, 0],
  'award-church': ['glass_001', 0.24, 0],
  'award-council': ['impactWood_medium_001', 0.43, 0],
  'award-bay': ['chipsHandle2', 0.4, 0.045],
  punch: ['metalLatch', 0.55, 0.01],
  jackpot: ['handleCoins', 0.6, 0.046],
};
export let duckUntil = 0;
let hoverAt = -1;
/** The phone, while it's going. */
let bell: GainNode | null = null;
/** When somebody last touched the game, or came back to it. */
let wokenAt = 0;
/** Browsers put sound to sleep for a phone call, a locked screen or new headphones, and never wake it up again themselves. */
function wake(): void {
  if (!ac || document.hidden) return;
  wokenAt = clock.now;
  if (ac.state !== 'running') void ac.resume().catch(() => undefined);
  wakeMusic();
}
for (const e of ['pointerdown', 'pointerup', 'keydown', 'focus', 'pageshow']) addEventListener(e, wake, true);
document.addEventListener('visibilitychange', wake);

/** The recordings, fetched while you're looking at the title, so the first press already has its sound. */
let fetched: [string, Promise<ArrayBuffer | null>][] = [];
export function fetchClips(): void {
  if (fetched.length) return;
  fetched = Object.entries(clips).map(([path, url]) => [
    path.split('/').pop()!.slice(0, -4),
    fetch(url)
      .then((r) => r.arrayBuffer())
      .catch(() => null),
  ]);
}
export function startAudio(): void {
  if (ac) return wake();
  try {
    ac = new AudioContext();
    wake();
    const squash = ac.createDynamicsCompressor();
    volume = ac.createGain();
    level();
    squash.connect(volume).connect(ac.destination);
    priority = squash;
    out = ac.createGain();
    out.connect(squash);
    const context = ac;
    // A stone room, very quietly, so nothing stops dead.
    const room = ac.createConvolver();
    const wet = ac.createGain();
    room.buffer = walls(ac);
    // Made now, while nothing's moving, and not in the middle of the first thing that needs it.
    hiss(ac);
    wet.gain.value = 0.16;
    out.connect(room).connect(wet).connect(squash);
    fetchClips();
    for (const [id, bytes] of fetched)
      void bytes
        .then((data) => data && context.decodeAudioData(data))
        .then((buffer) => buffer && buffers.set(id, buffer))
        .catch(() => undefined);
    void fetch(new URL('../assets/Trench Whistle.m4a', import.meta.url))
      .then((r) => r.arrayBuffer())
      .then((bytes) => context.decodeAudioData(bytes))
      .then((b) => (retreat = b))
      .catch(() => undefined);
  } catch {
    ac = null;
  }
  startMusic(ac);
}
function walls(ac: AudioContext): AudioBuffer {
  const b = ac.createBuffer(2, (ac.sampleRate * 0.45) | 0, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let soft = 0;
    for (let i = 0; i < d.length; i++) {
      soft += (Math.random() * 2 - 1 - soft) * 0.35;
      d[i] = soft * (1 - i / d.length) ** 4;
    }
  }
  return b;
}
function level(): void {
  if (volume) volume.gain.value = prefs.muted ? 0 : prefs.volume;
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* the game still plays, it just won't remember */
  }
}
export const soundState = () => ({ ...prefs });
export function setSound(v: number): void {
  prefs.volume = v;
  prefs.muted = v === 0;
  level();
}
export function toggleSound(): void {
  prefs.muted = !prefs.muted;
  if (!prefs.muted && !prefs.volume) prefs.volume = 0.8;
  level();
}

/** `side` is where it comes from, -1 on the left to 1 on the right. */
export function play(name: string, a = 0, side = 0): void {
  if (name === 'hover') {
    if (clock.now - hoverAt < 0.11) return;
    hoverAt = clock.now;
  }
  if (name === 'jackpot') duckUntil = clock.now + 0.64;
  soundLog.push([clock.now, name, a]);
  if (!ac || !out || prefs.muted || clock.manual) return;
  // While it's asleep sounds would pile up and all go off at once. Only what woke it is worth keeping.
  if (ac.state !== 'running' && clock.now - wokenAt > 0.3) return;
  if (name === 'whistle' && priority) {
    const mix = (out as GainNode).gain,
      t = ac.currentTime;
    mix.cancelScheduledValues(t);
    mix.setTargetAtTime(0.14, t, 0.014);
    mix.setTargetAtTime(1, t + whistleDuration, 0.15);
    return synth(ac, priority, t, name, a);
  }
  // Picking up, or leaving it, stops the bell dead.
  if (name === 'pickup' || name === 'hangup') bell?.gain.setTargetAtTime(0, ac.currentTime, 0.012);
  if (name === 'ring') {
    bell = ac.createGain();
    bell.connect(out);
    return synth(ac, bell, ac.currentTime, name, a);
  }
  if (!side) return synth(ac, out, ac.currentTime, name, a);
  // From the same side as the stall it came from.
  const pan = ac.createStereoPanner();
  pan.pan.value = side;
  pan.connect(out);
  synth(ac, pan, ac.currentTime, name, a);
}

/** The two notes a mouth rings at for each vowel. It's the difference between talking and beeping. */
const VOWELS: Record<string, [number, number]> = {
  a: [760, 1250],
  e: [540, 1800],
  i: [320, 2250],
  o: [490, 900],
  u: [350, 760],
};
/** One syllable. `up` is how many semitones off their usual note. `how` is a vowel, what it starts with, and ! to lean on it. */
function syllable(ac: BaseAudioContext, dst: AudioNode, t: number, v: Voice, up: number, how: string): void {
  const f = v.pitch * 2 ** (up / 12);
  const hard = how.endsWith('!');
  const len = Math.max(v.long * 1.3, 0.075) * (hard ? 1.35 : 1);
  const [f1, f2] = VOWELS[how[0]] ?? VOWELS.a;
  // Small people have small mouths.
  const size = Math.max(0.78, Math.min(1.4, (v.mouth / 1000) ** 0.4));
  const g = ac.createGain();
  const loud = v.loud * (hard ? 1.25 : 1);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(loud, t + 0.014);
  g.gain.setValueAtTime(loud, t + len * 0.45);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  g.connect(dst);
  const mouth = ac.createGain();
  const ring = (freq: number, q: number, level: number, open: boolean): void => {
    const b = ac.createBiquadFilter();
    const a = ac.createGain();
    b.type = 'bandpass';
    b.Q.value = q;
    b.frequency.setValueAtTime(freq * (open ? 0.7 : 1), t);
    if (open) {
      b.frequency.linearRampToValueAtTime(freq, t + len * 0.35);
      b.frequency.linearRampToValueAtTime(freq * 0.85, t + len);
    }
    a.gain.value = level;
    mouth.connect(b).connect(a).connect(g);
  };
  ring(f1 * size, 4, 1, true);
  ring(f2 * size, 6, 0.7, true);
  // And the one that makes it them.
  ring(v.mouth, v.tight, 0.6, false);
  const chest = ac.createBiquadFilter();
  const under = ac.createGain();
  chest.type = 'lowpass';
  chest.frequency.value = f * 2;
  under.gain.value = 0.3;
  mouth.connect(chest).connect(under).connect(g);
  // A pure note has nothing for a mouth to shape, so it gets a little reed behind it.
  for (const [wave, level] of v.wave === 'sine'
    ? ([
        ['sine', 0.8],
        ['sawtooth', 0.3],
      ] as const)
    : ([[v.wave, 1]] as const)) {
    const s = ac.createOscillator();
    const a = ac.createGain();
    s.type = wave;
    a.gain.value = level;
    s.frequency.setValueAtTime(f, t);
    s.frequency.exponentialRampToValueAtTime(f * v.bend, t + len);
    if (v.warble) {
      const w = ac.createOscillator();
      const deep = ac.createGain();
      w.frequency.value = v.warble;
      deep.gain.value = f * 0.05;
      w.connect(deep).connect(s.frequency);
      w.start(t);
      w.stop(t + len + 0.02);
    }
    s.connect(a).connect(mouth);
    s.start(t);
    s.stop(t + len + 0.02);
  }
  const breath = (freq: number, secs: number, level: number, into: AudioNode): void => {
    const n = ac.createBufferSource();
    const b = ac.createBiquadFilter();
    const a = ac.createGain();
    n.buffer = hiss(ac);
    b.type = 'bandpass';
    b.frequency.value = freq;
    b.Q.value = 0.9;
    a.gain.setValueAtTime(level, t);
    a.gain.exponentialRampToValueAtTime(0.0001, t + secs);
    n.connect(b).connect(a).connect(into);
    n.start(t, Math.random() * 2, secs);
  };
  // A tongue or a lip at the front of it.
  if (how[1] === 't') breath(1700 * size, 0.022, v.loud * 0.8, dst);
  if (how[1] === 's') breath(4200 * size, 0.05, v.loud * 0.3, dst);
  if (v.rough) breath(v.mouth * 1.4, len, v.rough * 1.1, g);
}
/** Three seconds of nothing in particular, made once. */
function hiss(ac: BaseAudioContext): AudioBuffer {
  let b = noiseBank.get(ac);
  if (!b) {
    b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const samples = b.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    noiseBank.set(ac, b);
  }
  return b;
}

// D major pentatonic. Orders, chips and deals share a key even when they overlap.
const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24].map((semitones) => 293.66 * 2 ** (semitones / 12));
const pitch = (step: number) => scale[Math.max(0, Math.min(scale.length - 1, Math.floor(step)))];

/**
 * How much to turn each one up or down, from measuring them side by side. Nothing beats the ship's horn, nothing distorts, and all
 * eight stalls ask for you equally.
 */
const MIX: Record<string, number> = {
  ring: 1.5,
  whistle: 0.31,
  boom: 0.37,
  clunk: 0.4,
  jack: 0.52,
  horn: 0.9,
  moan: 0.56,
  thud: 0.69,
  pop: 0.68,
  flip: 0.62,
  service: 0.51,
  lid: 0.78,
  curtain: 0.76,
  hell: 0.68,
  amen: 0.77,
  hold: 2.24,
  run: 2.63,
  unwind: 2.09,
  train: 1.57,
  whoosh: 1.6,
  tell: 1.95,
  'ask-auction': 2.26,
  'ask-candle': 1.14,
  'ask-lemon': 0.97,
  'ask-miracle': 1.32,
  'ask-lifeboat': 2.19,
  'ask-land': 2.21,
  'ask-machine': 1.24,
  tide: 1.16,
};

export function synth(ac: BaseAudioContext, dst: AudioNode, t: number, n: string, a = 0): void {
  if (n.startsWith('say-')) {
    const [, who, how = 'a-'] = n.split('-', 3);
    return syllable(ac, dst, t, VOICES[who] ?? VOICES.mags, a, n.endsWith('!') ? how + '!' : how);
  }
  if (MIX[n]) {
    const desk = ac.createGain();
    desk.gain.value = MIX[n];
    desk.connect(dst);
    dst = desk;
  }
  const o = (type: OscillatorType, f0: number, f1: number, len: number, v: number, at = 0) => {
    const s = ac.createOscillator(),
      g = ac.createGain();
    s.type = type;
    s.frequency.setValueAtTime(f0, t + at);
    s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + at + len);
    g.gain.setValueAtTime(0.0001, t + at);
    g.gain.linearRampToValueAtTime(v, t + at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + at + len);
    s.connect(g).connect(dst);
    s.start(t + at);
    s.stop(t + at + len + 0.02);
  };
  const noise = (f: number, len: number, v: number, at = 0, q = 1, rise = 0) => {
    const s = ac.createBufferSource(),
      fl = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = hiss(ac);
    fl.type = 'bandpass';
    fl.frequency.value = f;
    fl.Q.value = q;
    g.gain.setValueAtTime(rise ? 0 : v, t + at);
    if (rise) g.gain.linearRampToValueAtTime(v, t + at + rise);
    g.gain.linearRampToValueAtTime(0, t + at + len);
    s.connect(fl).connect(g).connect(dst);
    s.start(t + at, Math.random() * Math.max(0, 3 - len), len);
  };
  const cue = cues[n];
  if (cue) {
    const [id, gain, trim] = cue,
      buffer = buffers.get(id);
    if (buffer) {
      const g = ac.createGain(),
        source = ac.createBufferSource();
      // No two chips land quite alike.
      g.gain.value = gain * (0.93 + Math.random() * 0.14);
      source.buffer = buffer;
      source.playbackRate.value = 2 ** ((Math.min(a, 9) + Math.random() * 0.8 - 0.4) / 24);
      source.connect(g).connect(dst);
      source.start(t, trim);
    } else if (['hover', 'lift', 'scatter', 'stack', 'deal-card', 'fan', 'punch'].includes(n)) {
      o('triangle', 520, 180, 0.065, n === 'hover' ? 0.024 : 0.11);
    }
  }

  // A short, bright strike over a rounder note that rings through the chip sample.
  const pluck = (f: number, at: number, level: number, length = 0.36) => {
    o('triangle', f * 1.007, f, length, level, at);
    o('sine', f * 2.02, f * 2, length * 0.48, level * 0.5, at);
  };
  if (n === 'jackpot') {
    const tier = Math.max(0, Math.min(3, Math.floor(a)));
    o('sine', 164, 52, 0.52, 0.4 + 0.06 * tier);
    // Bigger payouts run higher and ring longer. Leave room for the coins to settle.
    const run = [0, 2, 3, 5, 7, 8].slice(0, 3 + tier);
    const strikes = [0, 0.071, 0.132, 0.183, 0.224, 0.255, 0.3];
    run.forEach((step, i) => pluck(pitch(step), strikes[i], 0.16, 0.42));
    const end = strikes[run.length];
    for (const step of [0, 3, [5, 7, 8, 10][tier]]) pluck(pitch(step), end, 0.12, 0.64 + tier * 0.07);
    o('triangle', pitch(0) / 2, pitch(0) / 2, 0.64 + tier * 0.07, 0.26, end);
    return;
  }
  if (n.startsWith('award-')) {
    const root = pitch(a - 1);
    pluck(root, 0, 0.21, 0.45);
    if (n === 'award-machine') pluck(root * 2, 0.055, 0.105, 0.2);
    if (n === 'award-church') {
      o('sine', root * 1.5, root * 1.5, 0.5, 0.09, 0.04);
      o('sine', root * 2, root * 2, 0.44, 0.075, 0.08);
    }
    if (n === 'award-bay') o('sine', root / 3, root / 2, 0.28, 0.28);
    if (n === 'award-council') o('sine', 180, 65, 0.26, 0.36);
    return;
  }
  const k: Record<string, () => void> = {
    /** Vane's hat, setting off. */
    whoosh: () => {
      for (let i = 0; i < 6; i++) noise(500 + i * 170, 0.18, 0.16, i * 0.05, 1.4);
    },
    ring: () => {
      // Ring-ring. A hammer between two brass bells, twenty-five times a second, and the brass carries on after it.
      for (const at of [0, 0.6]) {
        for (let i = 0; i < 10; i++) {
          const f = i % 2 ? 1046 : 1318;
          const last = i > 7;
          o('sine', f, f, last ? 0.75 : 0.2, 0.1, at + i * 0.04);
          o('sine', f * 2.71, f * 2.71, last ? 0.35 : 0.09, 0.04, at + i * 0.04);
          o('sine', f * 5.15, f * 5.15, 0.035, 0.018, at + i * 0.04);
          noise(3400, 0.008, 0.09, at + i * 0.04);
        }
        // The box it's sat in.
        o('triangle', 262, 262, 0.42, 0.05, at);
      }
    },
    tick: () => {
      o('sine', 110, 45, 0.12, 0.28);
      noise(5000, 0.025, 0.12);
    },
    tell: () => {
      for (let i = 0; i < 5; i++) noise(2600 + i * 300, 0.05, 0.22, i * 0.07, 4);
    },
    thud: () => {
      o('sine', 150, 32, 0.4, 0.65);
      noise(400, 0.14, 0.6);
    },
    buy: () => {
      o('sine', 230, 98, 0.16, 0.31);
      pluck(pitch(0), 0, 0.13, 0.14);
      pluck(pitch(3), 0.041, 0.14, 0.2);
    },
    short: () => {
      o('sine', 230, 73, 0.19, 0.34);
      pluck(pitch(3), 0, 0.13, 0.14);
      pluck(pitch(0), 0.041, 0.15, 0.2);
    },
    cash: () => {
      [0, 2, 3, 5].forEach((step, i) => pluck(pitch(step), i * 0.052, 0.17, i === 3 ? 0.56 : 0.32));
    },
    bad: () => {
      // Two wooden notes, going the wrong way.
      o('triangle', 262, 247, 0.13, 0.2);
      o('triangle', 196, 175, 0.24, 0.24, 0.11);
      o('sine', 110, 58, 0.2, 0.3, 0.11);
    },
    bell: () => {
      [523, 786, 1318, 1890].forEach((f, i) => o('sine', f, f * 0.995, 1.5, 0.2 / (i + 1)));
      [523, 786, 1318].forEach((f, i) => o('sine', f, f * 0.995, 1.5, 0.18 / (i + 1), 0.28));
    },
    clunk: () => {
      o('sine', 95, 24, 0.9, 0.9);
      noise(200, 0.3, 0.9);
      noise(1800, 0.07, 0.5);
    },
    flip: () => {
      noise(1700, 0.09, 0.6);
      o('sine', 170, 55, 0.35, 0.5);
    },
    jack: () => {
      [0, 3, 7, 12, 15, 19, 24].forEach((s, i) => {
        o('triangle', 262 * 2 ** (s / 12), 262 * 2 ** (s / 12), 1, 0.16, i * 0.06);
        o('square', 131 * 2 ** (s / 12), 131 * 2 ** (s / 12), 0.5, 0.035, i * 0.06);
      });
      noise(6000, 0.8, 0.22);
      o('sine', 120, 28, 1, 0.8);
    },
    moan: () => {
      o('sine', 68, 38, 4.4, 0.55);
      o('triangle', 102, 52, 4.4, 0.13, 0.2);
    },
    out: () => {
      o('sine', 245, 86, 0.15, 0.26);
      pluck(pitch(2), 0.012, 0.09, 0.16);
    },
    knock: () => {
      o('sine', 210, 70, 0.18, 0.4);
      noise(900, 0.06, 0.3);
    },
    run: () => {
      for (let i = 0; i < 9; i++) noise(260 + (i % 3) * 120, 0.06, 0.3, i * 0.055, 2);
    },
    rise: () => o('triangle', 220 * 2 ** (a / 12), 226 * 2 ** (a / 12), 0.1, 0.09),
    pop: () => {
      o('sine', 900, 60, 0.16, 0.7);
      noise(1400, 0.22, 0.9);
      noise(300, 0.5, 0.5, 0.04);
      o('sawtooth', 320, 70, 0.6, 0.1, 0.06);
    },
    boom: () => {
      o('sine', 90, 20, 1.8, 1);
      noise(120, 1.6, 1.4);
      noise(900, 0.5, 0.9);
      for (let i = 0; i < 7; i++) noise(2000 + i * 300, 0.08, 0.2, 0.4 + i * 0.13, 5);
    },
    ding: () => {
      o('sine', 1320, 1320, 0.18, 0.12);
      o('sine', 1760, 1760, 0.3, 0.12, 0.1);
    },
    hold: () => {
      [392, 494, 587, 494].forEach((f, i) => o('sine', f, f, 0.22, 0.05, i * 0.24));
    },
    /** A chip going down. `a` is how high the pile is: it climbs, so you can hear it. */
    chip: () => {
      const f = 900 * 2 ** (a / 24);
      noise(f * 3, 0.03, 0.4, 0, 6);
      o('triangle', f, f * 0.92, 0.06, 0.16);
      o('sine', f * 2.02, f * 2, 0.04, 0.05);
    },
    stamp: () => {
      o('sine', 165, 48, 0.2, 0.6);
      o('triangle', 294, 220, 0.09, 0.16);
      noise(700, 0.07, 0.5);
      noise(2400, 0.03, 0.25);
    },
    /** Somebody at the desk, wanting to be served. */
    counter: () => {
      noise(3000, 0.012, 0.2);
      o('sine', 1568, 1566, 0.9, 0.16);
      o('sine', 3730, 3728, 0.4, 0.035);
      o('sine', 784, 784, 0.3, 0.05);
    },
    /** The phone comes up, and goes down. */
    pickup: () => {
      noise(1500, 0.03, 0.4);
      o('triangle', 210, 330, 0.07, 0.2);
      noise(2300, 0.025, 0.3, 0.085);
      o('triangle', 330, 392, 0.09, 0.15, 0.085);
    },
    hangup: () => {
      noise(1300, 0.035, 0.45);
      o('sine', 240, 95, 0.13, 0.4);
      noise(900, 0.04, 0.35, 0.075);
      o('sine', 170, 70, 0.17, 0.4, 0.075);
      o('sine', 1397, 1397, 0.3, 0.03, 0.08);
    },
    /** One breath of a purr. It rises as he settles. */
    purr: () => {
      for (let i = 0; i < 6; i++) {
        o('triangle', 92 + a * 14, 70 + a * 10, 0.045, 0.3, i * 0.038);
        noise(380 + a * 60, 0.03, 0.22, i * 0.038, 1.2);
      }
    },
    /** Shaken on. The stamp, and then three notes home. */
    seal: () => {
      o('sine', 165, 48, 0.22, 0.6);
      noise(700, 0.07, 0.45);
      [0, 2, 3].forEach((step, i) => pluck(pitch(step), 0.07 + i * 0.065, 0.16, i === 2 ? 0.55 : 0.28));
      pluck(pitch(5), 0.265, 0.1, 0.6);
    },
    /** The ship. You'll know it. */
    horn: () => {
      for (const [f, v] of [
        [87, 0.3],
        [110, 0.24],
        [131, 0.18],
      ]) {
        o('sawtooth', f, f * 0.985, 2.1, v * 0.5);
        o('sine', f, f * 0.985, 2.3, v);
      }
      noise(180, 1.6, 0.12);
    },
    /* One sound for each stall that wants you. You should be able to play with your eyes on another one. */
    /** One pair of buoy notes when the tide actually moves. */
    tide: () => {
      const notes = a < 0 ? [440, 294] : [294, 440];
      notes.forEach((f, i) => {
        o('sine', f, f * 0.997, 0.38, 0.14, i * 0.13);
        o('sine', f * 2.01, f * 2, 0.18, 0.04, i * 0.13);
      });
    },
    'ask-auction': () => {
      o('triangle', 659, 652, 0.22, 0.11);
      o('triangle', 494, 490, 0.29, 0.1, 0.14);
    },
    train: () => {
      o('sine', 330, 294, 0.55, 0.08);
      o('sine', 494, 440, 0.5, 0.045, 0.04);
    },
    'ask-candle': () => {
      for (let i = 0; i < 6; i++) noise(3200 - i * 260, 0.07, 0.4, i * 0.055, 3);
    },
    'ask-lemon': () => {
      o('sine', 1568, 1560, 0.35, 0.14);
      o('sine', 2093, 2080, 0.4, 0.12, 0.12);
    },
    'ask-miracle': () => {
      for (const f of [392, 494, 587]) o('triangle', f, f, 0.7, 0.07);
    },
    'ask-lifeboat': () => {
      // A ship's bell, twice, a long way off.
      for (const at of [0, 0.22]) {
        o('triangle', 622, 618, 0.26, 0.1, at);
        o('sine', 1494, 1490, 0.12, 0.035, at);
      }
    },
    'ask-land': () => {
      o('triangle', 523, 510, 0.36, 0.08);
      o('sine', 392, 380, 0.42, 0.07, 0.16);
    },
    'ask-machine': () => {
      noise(530, 0.12, 0.4);
      o('triangle', 220, 110, 0.18, 0.16);
      o('sine', 720, 720, 0.28, 0.11, 0.09);
    },
    /** A whole chip lands. Larger wins climb the scale. */
    whole: () => {
      const f = pitch(a - 1);
      pluck(f, 0, 0.195);
      pluck(f * 1.5, 0.055, 0.13, 0.29);
      o('sine', 185, 82, 0.17, 0.24);
    },
    crack: () => {
      noise(1500, 0.07, 0.6, 0, 2);
      o('triangle', 260, 130, 0.16, 0.14);
    },
    /** A page landing on a desk. */
    page: () => {
      noise(900, 0.1, 0.5);
      o('sine', 110, 50, 0.16, 0.4);
    },
    shell: () => {
      o('sine', 1900, 420, 1.5, 0.1);
      o('triangle', 1880, 410, 1.5, 0.05);
    },
    /** Colonel Thrupp's whistle. */
    whistle: () => {
      if (retreat) {
        const src = ac.createBufferSource();
        src.buffer = retreat;
        src.connect(dst);
        src.start(t, whistleOffset, whistleDuration);
        return;
      }
      for (const at of [0, 0.19, 0.4]) {
        const len = at === 0.4 ? 0.79 : 0.21;
        o('sine', 1780, 2020, len, 0.26, at);
        o('sine', 1815, 2060, len, 0.18, at);
        noise(3600, len, 0.13, at);
      }
    },
    ratchet: () => {
      const f = pitch(a / 2);
      o('triangle', f / 2, f, 0.092, 0.15);
      pluck(f, 0.043, 0.15, 0.22);
    },
    unwind: () => {
      o('triangle', 380, 145, 0.15, 0.08);
    },
    pipHorn: () => {
      noise(1300, 0.06, 0.23, 0.42);
      o('triangle', 245, 135, 0.1, 0.28, 0.44);
      for (const at of [0, 0.22]) for (const f of [415, 523]) o('triangle', f, f * 0.78, 0.48, 0.25, at);
    },
    service: () => {
      for (const f of [196, 392, 591, 802]) o('sine', f, f, 2.6, 0.17);
    },
    hooves: () => {
      for (const at of [0, 0.08, 0.29, 0.37]) {
        noise(660, 0.13, 0.45, at);
        o('sine', 179, 56, 0.14, 0.35, at);
      }
      o('triangle', 523, 784, 0.7, 0.18, 0.31);
    },
    printer: () => {
      noise(850, 0.4, 0.4);
      o('triangle', 125, 422, 0.4, 0.2);
      o('sine', 920, 920, 0.31, 0.16, 0.3);
    },
    splash: () => {
      noise(330, 1.1, 0.9, 0, 0.6, 0.09);
      noise(1600, 1.4, 0.17, 0.1);
    },
    curtain: () => {
      for (const at of [0, 0.15, 0.32]) o('sine', 164, 48, 0.35, 0.45, at);
    },
    heaven: () => {
      for (const f of [330, 415, 494, 660]) o('triangle', f * 0.97, f, 1.6, 0.13);
    },
    hell: () => {
      o('sawtooth', 147, 42, 1, 0.14);
      o('sine', 196, 66, 1.35, 0.27);
    },
    meow: () => {
      o('triangle', 780, 460, 0.47, 0.22, 0.48);
      o('sawtooth', 520, 900, 0.16, 0.06);
      o('sawtooth', 900, 430, 0.36, 0.07, 0.15);
    },
    /** Amen. */
    amen: () => {
      for (const f of [131, 262, 330, 392]) o('triangle', f, f, 1.25, 0.16);
      for (const f of [98, 247, 294, 392]) o('triangle', f, f, 1.75, 0.16, 0.45);
    },
    /** Something very large opening one eye. */
    lid: () => {
      for (const at of [0, 0.79, 1.58]) {
        o('sine', 118, 46, 0.29, 0.38, at);
        o('sine', 104, 39, 0.23, 0.27, at + 0.17);
      }
      o('sine', 42, 96, 2.2, 0.5);
      o('triangle', 63, 140, 2.2, 0.1, 0.2);
    },
    seat: () => {
      o('square', 196, 196, 0.1, 0.1);
      o('triangle', 587, 587, 0.4, 0.17, 0.07);
    },
  };
  k[n]?.();
}
