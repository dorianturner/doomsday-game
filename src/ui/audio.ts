import { clock } from './clock';
import { startMusic } from './music';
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
  buy: ['chipLay1', 0.56, 0.04],
  short: ['chipsStack4', 0.5, 0.035],
  out: ['chipsCollide2', 0.46, 0.025],
  hover: ['tick_001', 0.12, 0],
  chip: ['chipsStack2', 0.32, 0.009],
  whole: ['chipsStack4', 0.31, 0.035],
  lift: ['chipsHandle2', 0.48, 0.04],
  scatter: ['chipsCollide2', 0.6, 0.025],
  stack: ['chipsStack2', 0.58, 0.009],
  'deal-card': ['cardSlide2', 0.6, 0.03],
  fan: ['cardFan1', 0.44, 0.025],
  stamp: ['cardPlace2', 0.54, 0.037],
  'award-machine': ['switch_003', 0.42, 0],
  'award-church': ['glass_001', 0.24, 0],
  'award-council': ['impactWood_medium_001', 0.43, 0],
  'award-bay': ['chipsHandle2', 0.4, 0.045],
  punch: ['metalLatch', 0.55, 0.01],
  jackpot: ['handleCoins', 0.42, 0.046],
};
export let duckUntil = 0;
let hoverAt = -1;
export function startAudio(): void {
  if (ac) return;
  try {
    ac = new AudioContext();
    const squash = ac.createDynamicsCompressor();
    volume = ac.createGain();
    level();
    squash.connect(volume).connect(ac.destination);
    priority = squash;
    out = ac.createGain();
    out.connect(squash);
    const context = ac;
    for (const [path, url] of Object.entries(clips)) {
      const id = path.split('/').pop()!.slice(0, -4);
      void fetch(url)
        .then((r) => r.arrayBuffer())
        .then((data) => context.decodeAudioData(data))
        .then((buffer) => buffers.set(id, buffer))
        .catch(() => undefined);
    }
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

let roar: GainNode | null = null;
/** The noise of the crowd, 0 to 1. It is always there in the pit, so that silence means something. */
export function setRoar(loud: number): void {
  if (!ac || !out || clock.manual) return;
  if (!roar) {
    const len = ac.sampleRate * 3;
    const b = ac.createBuffer(1, len, ac.sampleRate);
    const d = b.getChannelData(0);
    let v = 0;
    for (let i = 0; i < len; i++)
      d[i] = v = v * 0.96 + (Math.random() * 2 - 1) * 0.2 * (0.7 + 0.3 * Math.sin(i / 2600) * Math.sin(i / 910));
    const src = ac.createBufferSource();
    const f = ac.createBiquadFilter();
    roar = ac.createGain();
    src.buffer = b;
    src.loop = true;
    f.type = 'bandpass';
    f.frequency.value = 620;
    f.Q.value = 0.6;
    roar.gain.value = 0;
    src.connect(f).connect(roar).connect(out);
    src.start();
  }
  roar.gain.setTargetAtTime(loud * 0.8, ac.currentTime, 0.12);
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
  if (name === 'whistle' && priority) {
    const mix = (out as GainNode).gain,
      t = ac.currentTime;
    mix.cancelScheduledValues(t);
    mix.setTargetAtTime(0.14, t, 0.014);
    mix.setTargetAtTime(1, t + whistleDuration, 0.15);
    return synth(ac, priority, t, name, a);
  }
  if (!side) return synth(ac, out, ac.currentTime, name, a);
  // From the same side as the stall it came from.
  const pan = ac.createStereoPanner();
  pan.pan.value = side;
  pan.connect(out);
  synth(ac, pan, ac.currentTime, name, a);
}

/** One syllable. `up` is how many semitones off their usual note. */
function syllable(ac: BaseAudioContext, dst: AudioNode, t: number, v: Voice, up: number): void {
  const f = v.pitch * 2 ** (up / 12);
  const s = ac.createOscillator();
  const ring = ac.createBiquadFilter();
  const g = ac.createGain();
  s.type = v.wave;
  s.frequency.setValueAtTime(f, t);
  s.frequency.exponentialRampToValueAtTime(f * v.bend, t + v.long);
  ring.type = 'bandpass';
  // The mouth opens and shuts again, which is most of what makes it sound like talking.
  ring.frequency.setValueAtTime(v.mouth * 0.7, t);
  ring.frequency.linearRampToValueAtTime(v.mouth * 1.25, t + v.long * 0.4);
  ring.frequency.linearRampToValueAtTime(v.mouth * 0.8, t + v.long);
  ring.Q.value = v.tight;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v.loud, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + v.long);
  if (v.warble) {
    const w = ac.createOscillator();
    const deep = ac.createGain();
    w.frequency.value = v.warble;
    deep.gain.value = f * 0.06;
    w.connect(deep).connect(s.frequency);
    w.start(t);
    w.stop(t + v.long + 0.02);
  }
  s.connect(ring).connect(g).connect(dst);
  s.start(t);
  s.stop(t + v.long + 0.02);
  if (!v.rough) return;
  const b = ac.createBuffer(1, Math.max(1, (ac.sampleRate * v.long) | 0), ac.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const n = ac.createBufferSource();
  const q = ac.createGain();
  n.buffer = b;
  q.gain.value = v.rough * v.loud * 0.35;
  n.connect(ring);
  n.connect(q);
  n.start(t);
}

export function synth(ac: BaseAudioContext, dst: AudioNode, t: number, n: string, a = 0): void {
  if (n.startsWith('say-')) return syllable(ac, dst, t, VOICES[n.slice(4)] ?? VOICES.mags, a);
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
    let b = noiseBank.get(ac);
    if (!b) {
      b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
      const samples = b.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      noiseBank.set(ac, b);
    }
    const s = ac.createBufferSource(),
      fl = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = b;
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
      g.gain.value = gain;
      source.buffer = buffer;
      source.playbackRate.value = 2 ** (Math.min(a, 9) / 24);
      source.connect(g).connect(dst);
      source.start(t, trim);
    } else if (!n.startsWith('award-') && !['chip', 'whole', 'stamp', 'jackpot'].includes(n)) {
      o('triangle', n === 'short' ? 360 : 520, 180, 0.065, n === 'hover' ? 0.024 : 0.11);
    }
  }
  if (n === 'jackpot') {
    [196, 392, 494, 587, 784, 988, 1175].forEach((hz, i) => o('triangle', hz * 0.98, hz, 0.48, 0.085, i * 0.038));
    return;
  }
  if (n.startsWith('award-')) {
    const root = 294 * 2 ** ([0, 0, 2, 4, 7, 9, 12, 16, 19][Math.min(8, a)] / 12);
    if (n === 'award-council') noise(900, 0.08, 0.13);
    const intervals =
      n === 'award-church' ? [1, 1.5, 2] : n === 'award-machine' ? [2, 3] : n === 'award-bay' ? [0.5, 1] : [1, 2];
    intervals.forEach((ratio, i) =>
      o(
        n === 'award-machine' ? 'triangle' : 'sine',
        root * ratio * (n === 'award-bay' ? 0.67 : 1),
        root * ratio,
        0.36,
        0.07,
        i * 0.05,
      ),
    );
    return;
  }
  const k: Record<string, () => void> = {
    /** Vane's hat, setting off. */
    whoosh: () => {
      for (let i = 0; i < 6; i++) noise(500 + i * 170, 0.18, 0.16, i * 0.05, 1.4);
    },
    ring: () => {
      for (let i = 0; i < 8; i++) o('square', i % 2 ? 880 : 740, i % 2 ? 880 : 740, 0.045, 0.05, i * 0.05);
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
      o('square', 330, 440, 0.07, 0.07);
      noise(3000, 0.04, 0.15);
    },
    cash: () => {
      [0, 3, 7, 12].forEach((s, i) =>
        o('triangle', 440 * 2 ** ((s + a) / 12), 440 * 2 ** ((s + a) / 12), 0.16, 0.15, i * 0.05),
      );
    },
    bad: () => {
      o('sawtooth', 190, 90, 0.28, 0.12);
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
      o('square', 70, 48, 0.11, 0.1);
      noise(900, 0.04, 0.25);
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
      const f = 588 * 2 ** (Math.min(36, a) / 24);
      noise(f * 3, 0.03, 0.4, 0, 6);
      o('triangle', f, f * 0.92, 0.06, 0.16);
      o('sine', f * 2.02, f * 2, 0.04, 0.05);
    },
    stamp: () => {
      o('sine', 130, 38, 0.22, 0.8);
      noise(700, 0.08, 0.9);
      noise(2400, 0.04, 0.3);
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
    /** Two buoys, a long way out. Up if it's about to stand, and down if it's about to sit. */
    'ask-harbour': () => {
      const [lo, hi] = a < 0 ? [330, 220] : [294, 440];
      for (const [f, at] of [
        [lo, 0],
        [hi, 0.24],
      ]) {
        o('sine', f, f * 0.985, 0.5, 0.13, at);
        o('sine', f * 2.01, f * 2, 0.22, 0.035, at);
        noise(f * 2, 0.05, 0.16, at, 3);
      }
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
      for (const t of [0, 0.22]) o('square', 620, 600, 0.12, 0.07, t);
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
    /** A chip filling up, and one running out. */
    whole: () => {
      o('triangle', 880 * 2 ** (a / 12), 880 * 2 ** (a / 12), 0.12, 0.16);
      o('sine', 1320 * 2 ** (a / 12), 1320 * 2 ** (a / 12), 0.22, 0.12, 0.05);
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
      o('triangle', 330 * 2 ** (a / 12), 440 * 2 ** (a / 12), 0.13, 0.08);
      noise(1200, 0.045, 0.08);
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
