/** The thing in the bay, close up, and the harbour wall with everybody stood on it. Reads `view.fin` and knows no rules. */
import { beast } from './bay';
import { calm, clamp } from './dom';
import { clock } from './clock';
import { drawFace } from './faces';
import { B2, B3, BO, K, K2, R, SOON, bx, cut, drawOn, el, hB, hK, hW, li, x } from './ink';
import { ship } from './sailing';
import { mouth } from './talk';
import { view, type Farewell } from './view';

const WIDE = 260,
  HIGH = 330;
const backs = new Map<string, HTMLCanvasElement>();
/** Somebody from behind: their own outline, filled in. */
function back(who: string, colour: string): HTMLCanvasElement {
  const key = who + colour;
  let cv = backs.get(key);
  if (cv) return cv;
  backs.set(key, (cv = document.createElement('canvas')));
  drawOn(cv, WIDE, HIGH, () => {
    x.translate(WIDE / 2, HIGH - 20);
    drawFace(who, { t: 0, mood: 0, swell: 1, talk: 0, look: 0 });
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.save();
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = colour;
    x.fillRect(0, 0, cv!.width, cv!.height);
    if (colour === K2) {
      x.fillStyle = hB;
      x.globalAlpha = 0.25;
      x.fillRect(0, 0, cv!.width, cv!.height);
    }
    x.restore();
  });
  return cv;
}
export function fromBehind(who: string, X: number, y: number, k: number): void {
  for (const [colour, off] of [
    [BO, -3],
    [K2, 0],
  ] as const)
    x.drawImage(back(who, colour), X - (WIDE / 2) * k + off * k, y - (HIGH - 20) * k + off * k, WIDE * k, HIGH * k);
}
const ease = (u: number): number => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
const chop = (w: number, y: number, t: number): void => {
  bx(-w, y, w * 2, 1600, '#222a2e');
  bx(-w, y, w * 2, 1600, hW);
  li(`M${-w} ${y}H${w}`, K, 3);
  for (let i = 0; i < 60; i++) {
    const X = ((i * 157 + t * 14) % (w * 2)) - w,
      Y = y + 9 + ((i * 29) % 190);
    cut(X, Y, X + 18, Y - 4, X + 42, Y, i % 4 ? 1.5 : 3, i % 3 ? BO : B3);
  }
};
const dawn = (X: number, y: number, r: number): void => {
  el(X, y, r, r, R);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2,
      b = r + 10 + ((i * 53) % 34);
    li(
      `M${X + Math.cos(a) * (r + 6)} ${y + Math.sin(a) * (r + 6)}L${X + Math.cos(a) * b} ${y + Math.sin(a) * b}`,
      R,
      2.4,
    );
  }
};
/** Where the bubble comes out, in pixels. */
const speak = (X: number, y: number): void => {
  const m = x.getTransform(),
    dpr = x.canvas.width / innerWidth;
  view.mouth = { x: (m.a * X + m.e) / dpr, y: (m.d * y + m.f) / dpr };
};

/** It leans down until there's nothing else to look at. Mr Hoshino has the arm. */
function thing(t: number, W: number, H: number, z: number, f: Farewell): void {
  const w = W / z / 2 + 40,
    foot = (H * 0.5) / z;
  const go = f.arm === null ? 0 : ease((t - f.arm) / 1.6);
  const lean = (calm ? 1 : ease((t - f.since - 0.5) / 3)) * (1 - go);
  const close = (Math.min(W / z, H / z) * 0.36) / 49;
  const k = 0.95 + (close - 0.95) * lean;
  bx(-w, -1400, w * 2, 2800, BO);
  x.save();
  x.translate(0, 40 * (1 - lean));
  x.scale(k, k);
  x.translate(9 * lean, 115 * lean);
  dawn(60, -60, 120);
  x.save();
  x.translate((go * w * 0.62) / k, 0);
  beast(t);
  x.restore();
  chop(w * 1.3, 2, t);
  x.restore();
  // Out of the way, please.
  if (go) {
    const arm = `M${w} ${foot}Q${w * 0.5} ${foot - 260 * go} ${w * 0.1} ${foot - 330 * go}q-50 -20 -40 26`;
    li(arm, BO, 42);
    li(arm, K, 35);
  }
  // He's stood on one of its arms, with his briefcase.
  const X = Math.min(70, w * 0.24),
    y = foot - 52 + (calm ? 0 : Math.sin(t * 1.3) * 5) + go * 260;
  const under = `M${w + 80} ${y + 90}Q${X + 190} ${y - 6} ${X - 70} ${y + 14}q-46 10 -36 -26`;
  li(under, BO, 50);
  li(under, K, 43);
  for (let i = 0; i < 6; i++) el(X - 50 + i * 38, y + 24 + i * i * 1.5, 6, 4, B2);
  x.save();
  x.translate(X, y);
  drawFace('hoshino', { t, mood: view.visitorMood, swell: 1, talk: f.itself ? 0 : mouth('visitor'), look: 0 });
  x.restore();
  if (f.itself) speak(-w * 0.35, -foot * 0.45);
  else speak(X + 58, y - 142);
  // Whoever it's talking to, at the rail or on the wall.
  f.near.forEach((who, i) => fromBehind(who, -w + 90 + i * Math.min(104, w * 0.3), foot + 14, 0.86));
  li(`M${-w} ${foot - 12}H${-w + 60 + f.near.length * Math.min(104, w * 0.3)}`, BO, 7);
}

let cam = 0;
let last = 0;
/** All of them in a row with their backs to you. Whoever's talking turns round. */
function wall(t: number, W: number, H: number, z: number, f: Farewell, sky: number): void {
  const w = W / z / 2 + 40,
    foot = (H * (1 - sky)) / z;
  const age = calm ? 99 : t - f.since;
  bx(-w, -1400, w * 2, 2800, BO);
  dawn(-60, -20, 88);
  for (const [X, k, d] of [
    [Math.min(w * 0.56, 250), 0.5, 0],
    [Math.min(w * 0.56, 250) - 100, 0.38, 1.7],
  ]) {
    x.save();
    x.translate(X, 6);
    x.scale(k, k);
    beast(t + d);
    x.restore();
  }
  // Out past the end of it, getting smaller.
  const gone = calm ? 0.6 : clamp(age / 40);
  const far = 0.5 - gone * 0.36;
  x.save();
  x.translate(-60 - gone * 50, 12 + far * 10);
  x.scale(far, far);
  ship(t, [], true);
  for (let i = 0; i < f.aboard; i++) el(-40 + i * 40, -82, 11, 11, SOON);
  x.restore();
  chop(w, 14, t);

  const n = f.row.length,
    gap = 126,
    span = (n - 1) * gap;
  const half = w - 100;
  const want =
    span / 2 <= half
      ? span / 2
      : clamp(((f.at ?? (n - 1) / 2) * gap - half) / (span - half * 2)) * (span - half * 2) + half;
  const dt = clamp(clock.now - last, 0, 0.2);
  last = clock.now;
  cam = calm || age < 0.3 ? want : cam + (want - cam) * Math.min(1, dt * 3.4);
  // Up from under the picture, as if you'd looked back.
  const y = foot + 14 + (1 - ease((age - 0.7) / 1.9)) * 330;
  bx(-w, y - 74, w * 2, 700, B3);
  bx(-w, y - 74, w * 2, 700, hK);
  li(`M${-w} ${y - 74}H${w}`, K, 8);
  li(`M${-w} ${y - 82}H${w}`, BO, 5);
  f.row.forEach((who, i) => {
    const X = i * gap - cam;
    const turn = clamp((t - f.turned) / 0.3);
    const u = i === f.at ? turn : i === f.was ? 1 - turn : 0;
    const wave = f.wave !== null;
    const hop = who === 'oswin' && wave && !calm ? Math.abs(Math.sin(t * 6)) * 14 : 0;
    x.save();
    x.translate(X, y - hop);
    if (wave) {
      const a = calm ? 0.2 : Math.sin(t * (who === 'oswin' ? 9 : 4.5) + i) * 0.32;
      x.save();
      x.translate(46, -26);
      x.rotate(a);
      li('M0 10L10 -92', BO, 25);
      li('M0 10L10 -92', K2, 19);
      el(12, -102, 12, 15, BO);
      el(12, -102, 9, 12, K2);
      x.restore();
    }
    x.scale(Math.max(0.05, Math.abs(Math.cos(u * Math.PI))), 1);
    if (u > 0.5)
      drawFace(who, { t, mood: view.visitorMood, swell: 1, talk: i === f.at ? mouth('visitor') : 0, look: 0 });
    else fromBehind(who, 0, 0, 1);
    x.restore();
    if (i === f.at) speak(X, y - 188);
  });
}

/** Safe area: 380 either side of the middle on a wide screen, 195 on a tall one. */
export function drawFarewell(now: number, W: number, H: number, f: Farewell): void {
  const t = Math.floor(now * 24) / 24;
  const z = W < H ? W / 430 : Math.min(W / 800, H / 460);
  x.save();
  // The horizon. On a tall screen it comes down to meet the wall.
  const sky = f.scene === 'wall' ? Math.max(0.46, 1 - (270 * z) / H) : 0.5;
  x.translate(W / 2, H * sky);
  x.scale(z, z);
  (f.scene === 'wall' ? wall : thing)(t, W, H, z, f, sky);
  x.restore();
}
