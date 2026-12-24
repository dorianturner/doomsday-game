/** The engraver's tools: one palette, the hatching, and a few shapes. Everything on the canvas is drawn with these. */
import { $ } from './dom';

export type Paint = string | CanvasPattern;
export let x = $<HTMLCanvasElement>('#c').getContext('2d')!;
/** Pixels to a point. No screen needs more than two, and a slow machine is given fewer (see pace.ts). */
export let grain = Math.min(2, devicePixelRatio || 1);
export const setGrain = (quality: number): void => void (grain = Math.min(2, devicePixelRatio || 1) * quality);

const kept = new Map<string, { cv: HTMLCanvasElement; key: string; seen: string }>();
/**
 * A picture that isn't moving, drawn once and put back every frame after that. `at` is the part of the screen it covers, and
 * `shake` is how far the screen has jumped, which moves the picture without redrawing it. While its key is changing every
 * frame it's drawn straight on to the screen, unless it's `eager`, because keeping it would be the slower way.
 */
export function still(
  name: string,
  key: string,
  at: { x: number; y: number; w: number; h: number },
  shake: [number, number],
  draw: () => void,
  eager = false,
): void {
  const m = x.getTransform();
  const [left, top] = [Math.floor(at.x * grain), Math.floor(at.y * grain)];
  const [wide, high] = [Math.ceil(at.w * grain) + 1, Math.ceil(at.h * grain) + 1];
  const e = m.e - shake[0] * grain,
    f = m.f - shake[1] * grain;
  const id = `${key} ${m.a.toFixed(4)} ${e.toFixed(1)} ${f.toFixed(1)} ${left} ${top} ${wide} ${high}`;
  let k = kept.get(name);
  if (!k) kept.set(name, (k = { cv: document.createElement('canvas'), key: '', seen: '' }));
  if (k.key !== id) {
    if (k.seen !== id && !eager) {
      k.seen = id;
      return draw();
    }
    const { cv } = k;
    if (cv.width !== wide || cv.height !== high) Object.assign(cv, { width: wide, height: high });
    const was = x;
    x = cv.getContext('2d')!;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, wide, high);
    x.setTransform(m.a, 0, 0, m.d, e - left, f - top);
    x.save();
    draw();
    x.restore();
    x = was;
    k.key = id;
  }
  x.save();
  x.setTransform(1, 0, 0, 1, Math.round(shake[0] * grain), Math.round(shake[1] * grain));
  x.drawImage(k.cv, left, top);
  x.restore();
}

const screen = x;
const stamps = new Map<string, HTMLCanvasElement>();
/** How many to keep. The one that's gone longest without being used is rubbed out for the next. */
const DRAWER = 48;
/**
 * Something small that looks the same for a few frames running. It's cut once, exactly where it falls between the pixels, so
 * it's as sharp as drawing it. `box` is all the room it ever needs: left, top, right and bottom. `key` is everything that
 * changes how it looks.
 */
export function stamp(key: string, box: readonly [number, number, number, number], draw: () => void): void {
  const m = x.getTransform();
  // Only straight on to the screen, and only if it's upright and solid. Anything else would show.
  if (x !== screen || m.b || m.c || x.globalAlpha !== 1) return draw();
  const left = m.e + box[0] * m.a,
    top = m.f + box[1] * m.d;
  const [X, Y] = [Math.floor(left), Math.floor(top)];
  // A quarter of a pixel is as fine as anybody can see.
  const [dx, dy] = [Math.round((left - X) * 4) / 4, Math.round((top - Y) * 4) / 4];
  const id = `${key} ${m.a.toFixed(3)} ${m.d.toFixed(3)} ${dx} ${dy}`;
  let cv = stamps.get(id);
  if (cv) stamps.delete(id);
  else {
    // In round sizes, so an old one can usually be used again as it is.
    const wide = Math.ceil(((box[2] - box[0]) * m.a + 2) / 32) * 32,
      high = Math.ceil(((box[3] - box[1]) * m.d + 2) / 32) * 32;
    if (stamps.size >= DRAWER) {
      const [oldest, was] = stamps.entries().next().value!;
      stamps.delete(oldest);
      cv = was;
    } else cv = document.createElement('canvas');
    if (cv.width !== wide || cv.height !== high) Object.assign(cv, { width: wide, height: high });
    x = cv.getContext('2d')!;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, wide, high);
    x.setTransform(m.a, 0, 0, m.d, dx - box[0] * m.a, dy - box[1] * m.d);
    x.save();
    draw();
    x.restore();
    x = screen;
  }
  stamps.set(id, cv);
  x.save();
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.drawImage(cv, X, Y);
  x.restore();
}

/** Draws on some other canvas for a moment: a portrait on a button, say. */
export function drawOn(cv: HTMLCanvasElement, wide: number, high: number, run: () => void): void {
  const r = Math.min(2, devicePixelRatio || 1);
  const was = x;
  if (cv.width !== Math.round(wide * r)) {
    cv.width = Math.round(wide * r);
    cv.height = Math.round(high * r);
  }
  x = cv.getContext('2d')!;
  x.setTransform(r, 0, 0, r, 0, 0);
  x.clearRect(0, 0, wide, high);
  run();
  x = was;
}

/* woodcut palette: ink, bone, one red */
export const K = '#0a090b',
  K2 = '#17151a',
  K3 = '#2a262e',
  BO = '#d8ceb6',
  B2 = '#a89d86',
  B3 = '#5b5548',
  R = '#b3141b',
  R2 = '#6f0d12';
/*
 * The world is ink, bone and red. Colour is kept for what's happening to you, and each one means one thing.
 * The same values are in style.css, as --gain, --loss, --soon and one for each owner.
 */
export const GAIN = '#8ed162',
  LOSS = '#f2483f',
  /** Something is about to happen. */
  SOON = '#f5c542',
  SEA = '#35b8a6';
export const OWN = { council: '#6f9fe3', church: '#b48ae6', machine: '#e879b4', bay: SEA, pip: '#f28b3c' };
/* engraving lines: wobbly hatches drawn once into tiles, used as fills for every shadow */
export const hatch = (col: string, gap: number, w: number, ang: number) => {
  const c = document.createElement('canvas'),
    N = 240;
  c.width = c.height = N * 2;
  const g = c.getContext('2d')!;
  g.scale(2, 2);
  g.strokeStyle = col;
  g.lineCap = 'round';
  let sd = gap * 91 + w * 7;
  const q = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < N; y += gap) {
    for (let X = 0; X < N;) {
      const L = (N / 3) * (0.45 + q() * 0.55);
      g.lineWidth = w * (0.65 + q() * 0.7);
      g.beginPath();
      g.moveTo(X, y + gap / 2);
      g.quadraticCurveTo(X + L / 2, y + gap / 2 + (q() - 0.5) * gap * 0.35, Math.min(N, X + L), y + gap / 2);
      g.stroke();
      X += L + q() * 5;
    }
  }
  const p = x.createPattern(c, 'repeat')!;
  p.setTransform(new DOMMatrix().rotate(ang).scale(0.5));
  return p;
};
export const hK = hatch(K, 5, 2.3, -38),
  hK2 = hatch(K, 4, 2.2, 38),
  hB = hatch(BO, 6, 1.1, -38),
  hB2 = hatch(B3, 7, 1.2, 0),
  hS = hatch(K, 6, 2.2, 0),
  hW = hatch('#8f9a99', 8, 1.3, 0);
/**
 * Shapes are written as text, and most of them are the same text every frame. Reading one is slow, so it's kept. The ones that
 * move are never asked for again, so whatever wasn't used since the last clear-out goes.
 */
const MOST = 1500;
let shapes = new Map<string, Path2D>(),
  older = new Map<string, Path2D>();
export function shape(d: string): Path2D {
  let p = shapes.get(d);
  if (p) return p;
  p = older.get(d) ?? new Path2D(d);
  if (shapes.size >= MOST) {
    older = shapes;
    shapes = new Map();
  }
  shapes.set(d, p);
  return p;
}
export const el = (X: number, Y: number, a: number, b: number, c: Paint) => {
    x.fillStyle = c;
    x.beginPath();
    x.ellipse(X, Y, Math.abs(a), Math.abs(b), 0, 0, 7);
    x.fill();
  },
  bx = (X: number, Y: number, w: number, h: number, c: Paint, r = 0) => {
    x.fillStyle = c;
    x.beginPath();
    x.roundRect(X, Y, w, h, r);
    x.fill();
  },
  pa = (d: string, c: Paint) => {
    x.fillStyle = c;
    x.fill(shape(d));
  },
  li = (d: string, c: Paint, w = 2) => {
    x.strokeStyle = c;
    x.lineWidth = w;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.stroke(shape(d));
  };
/** One straight stroke. The same as writing it out for `li`, without having to be read. */
export const seg = (a: number, b: number, c: number, d: number, colour: Paint, w = 2): void => {
  x.strokeStyle = colour;
  x.lineWidth = w;
  x.lineCap = 'round';
  x.lineJoin = 'round';
  x.beginPath();
  x.moveTo(a, b);
  x.lineTo(c, d);
  x.stroke();
};
export const flame = (X: number, Y: number, s: number, t: number, c: string = R) => {
  const j = Math.sin(t * 13 + X) * 1.6;
  pa(
    `M${X} ${Y}c${-7 * s} ${-8 * s} ${-3 * s} ${-16 * s} ${j} ${-25 * s}c${5 * s} ${9 * s} ${8 * s} ${17 * s} ${-j} ${25 * s}z`,
    c,
  );
  pa(
    `M${X} ${Y - 1}c${-3 * s} ${-5 * s} ${-1 * s} ${-9 * s} 0 ${-13 * s}c${3 * s} ${5 * s} ${4 * s} ${9 * s} 0 ${13 * s}z`,
    BO,
  );
};

/** Gothic letters with an ink edge, for anything that has to be read over a picture. */
export const write = (
  t: string,
  X: number,
  Y: number,
  size: number,
  c = BO,
  edge = K,
  align: CanvasTextAlign = 'center',
): void => {
  x.font = `700 ${size}px "Grenze Gotisch", serif`;
  x.textAlign = align;
  x.lineJoin = 'round';
  x.lineWidth = size * 0.22;
  x.strokeStyle = edge;
  x.strokeText(t, X, Y);
  x.fillStyle = c;
  x.fillText(t, X, Y);
};
/** One chip, lying down. Bone if it's yours to keep or bet on a rise, black and red if it's bet on a fall. */
export const chip = (X: number, Y: number, r: number, h: number, dark = false): void => {
  const k = r * 0.32;
  const d = `M${X - r} ${Y}v${h}a${r} ${k} 0 0 0 ${r * 2} 0v${-h}`;
  pa(`${d}z`, dark ? K : BO);
  li(d, dark ? R : K, 1.8);
  el(X, Y, r, k, dark ? K : BO);
  x.strokeStyle = dark ? R : K;
  x.lineWidth = 1.7;
  x.stroke();
  if (r >= 12) {
    el(X, Y, r * 0.69, k * 0.65, dark ? R : B2);
    el(X - r * 0.04, Y - k * 0.07, r * 0.58, k * 0.48, dark ? K : BO);
  }
  if (h > 5 && !dark)
    for (const s of [-0.62, 0, 0.62])
      bx(X + s * r - r * 0.06, Y + k * 0.75 * Math.sqrt(1 - s * s), r * 0.12, h - 0.6, R);
};
/** One chip, face up, with a number on it. This is what chips look like everywhere you have to count them. */
export const token = (X: number, Y: number, r: number, n: string): void => {
  el(X, Y + r * 0.075, r, r, B3);
  el(X, Y, r, r, BO);
  for (let i = 0; i < 8; i++) {
    x.strokeStyle = R;
    x.lineWidth = r * 0.17;
    x.beginPath();
    x.arc(X, Y, r * 0.9, i * 0.785, i * 0.785 + 0.36);
    x.stroke();
  }
  x.strokeStyle = K;
  x.lineWidth = r * 0.05;
  x.beginPath();
  x.arc(X, Y, r * 0.78, 0, 7);
  x.stroke();
  x.font = `700 ${r * (n.length > 2 ? 0.8 : 1.12)}px "Grenze Gotisch", serif`;
  x.textAlign = 'center';
  x.fillStyle = K;
  x.fillText(n, X, Y + r * (n.length > 2 ? 0.25 : 0.36), r * 1.38);
};

/** A pointed nib travels along the curve, then lifts off the paper. */
export function cut(a: number, b: number, c: number, d: number, e: number, f: number, width = 2, colour: Paint = K) {
  x.fillStyle = colour;
  x.beginPath();
  x.moveTo(a, b);
  x.quadraticCurveTo(c, d, e, f);
  const k = (width * 2) / (Math.hypot(e - a, f - b) || 1);
  x.quadraticCurveTo(c + (b - f) * k, d + (e - a) * k, a, b);
  x.fill();
}
export function block(path: string, colour: Paint, edge: Paint = K, width = 2.5) {
  pa(path, colour);
  li(path, edge, width);
}
/** One plate per print run. Scratches stay fixed in the paper, even on held frames. */
export function dressPaper() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 384;
  const g = tile.getContext('2d')!;
  let n = 379;
  const roll = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 36500; i++) {
    const a = roll() * 384,
      b = roll() * 384;
    g.fillStyle = roll() < 0.54 ? K : '#fff9e4';
    g.globalAlpha = 0.04 + 0.16 * roll();
    g.fillRect(a, b, roll() * 1.8 + 0.4, roll() + 0.6);
    if (i % 84 === 0) {
      g.beginPath();
      g.moveTo(a, b);
      g.quadraticCurveTo(a + 2, b - 1, a + roll() * 9, b + roll() * 5 - 3);
      g.lineTo(a + 1, b + 0.7);
      g.fill();
    }
  }
  // As a link, not as the picture itself. Half a million letters in a style get read again every time a button changes.
  const png = Uint8Array.from(atob(tile.toDataURL().split(',')[1]), (c) => c.charCodeAt(0));
  const link = URL.createObjectURL(new Blob([png], { type: 'image/png' }));
  document.documentElement.style.setProperty('--stock', `url(${link})`);
}
