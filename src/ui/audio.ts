/** Every sound effect is made in code. Background music is the one exception: see music.ts. */
import { clock } from './clock';
import { startMusic } from './music';

let ac: AudioContext | null = null;
let out: AudioNode | null = null;
let muted = false;
/** What was played and when, in game time. Used to add sound to filmed gameplay. */
export const soundLog: [number, string, number][] = [];

export function startAudio(): void {
  try {
    ac = new AudioContext();
    const squash = ac.createDynamicsCompressor();
    const volume = ac.createGain();
    volume.gain.value = 0.8;
    squash.connect(volume).connect(ac.destination);
    out = squash;
  } catch {
    ac = null;
  }
  startMusic(ac);
}
export const toggleMute = (): boolean => {
  muted = !muted;
  setRoar(0);
  return muted;
};

let roar: GainNode | null = null;
/** The noise of the crowd, 0 to 1. It is always there in the pit, so that silence means something. */
export function setRoar(level: number): void {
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
  roar.gain.setTargetAtTime(muted ? 0 : level * 0.8, ac.currentTime, 0.12);
}

export function play(name: string, a = 0): void {
  soundLog.push([clock.now, name, a]);
  if (ac && out && !muted && !clock.manual) synth(ac, out, ac.currentTime, name, a);
}

export function synth(ac: BaseAudioContext, dst: AudioNode, t: number, n: string, a = 0): void {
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
  const noise = (f: number, len: number, v: number, at = 0, q = 1) => {
    const b = ac.createBuffer(1, Math.max(1, (ac.sampleRate * len) | 0), ac.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = ac.createBufferSource(),
      fl = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = b;
    fl.type = 'bandpass';
    fl.frequency.value = f;
    fl.Q.value = q;
    g.gain.value = v;
    s.connect(fl).connect(g).connect(dst);
    s.start(t + at);
  };
  const k: Record<string, () => void> = {
    blip: () => o('triangle', a * (0.9 + Math.random() * 0.25), a * 0.8, 0.06, 0.1),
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
    heart: () => {
      o('sine', 62, 38, 0.2, 0.75);
      o('sine', 54, 34, 0.22, 0.55, 0.2);
    },
    pull: () => {
      o('sawtooth', 60 + a * 190, 64 + a * 200, 0.07, 0.09);
      noise(240 + a * 900, 0.05, 0.3);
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
    count: () => o('triangle', 260 * 2 ** (a / 12), 260 * 2 ** (a / 12), 0.08, 0.13),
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
    tone: () => o('sine', 3100, 3080, 3.6, 0.012),
    nerve: () => {
      [0, 4, 7].forEach((s, i) =>
        o('square', 330 * 2 ** ((s + a * 3) / 12), 330 * 2 ** ((s + a * 3) / 12), 0.12, 0.09, i * 0.06),
      );
      noise(4000, 0.2, 0.15);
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
    rattle: () => {
      for (let i = 0; i < 6; i++) o('square', 170 + (i % 2) * 40, 120, 0.04, 0.08, i * 0.07);
    },
    honk: () => {
      o('sawtooth', 330, 290, 0.16, 0.16);
      o('sawtooth', 350, 260, 0.26, 0.18, 0.2);
    },
    ding: () => {
      o('sine', 1320, 1320, 0.18, 0.12);
      o('sine', 1760, 1760, 0.3, 0.12, 0.1);
    },
    hold: () => {
      [392, 494, 587, 494].forEach((f, i) => o('sine', f, f, 0.22, 0.05, i * 0.24));
    },
    seat: () => {
      o('square', 196, 196, 0.1, 0.1);
      o('triangle', 587, 587, 0.4, 0.17, 0.07);
    },
  };
  k[n]?.();
}
