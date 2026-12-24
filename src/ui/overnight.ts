/** Six short films, one for each night. Reads `view.film` and knows no rules. What's said over them is in story/nights.ts. */
import { beast, gull } from './bay';
import { calm, clamp } from './dom';
import { drawFace } from './faces';
import { B2, B3, BO, K, K2, K3, R, SOON, block, bx, cut, el, flame, hB, hK, hS, li, seg, pa, shape, x } from './ink';
import { ship, sign } from './sailing';
import type { FilmView } from './view';

const NIGHT = '#222a2e';
const face = (who: string, t: number, X: number, y: number, k: number, mood = 0.2, look = 0): void => {
  x.save();
  x.translate(X, y);
  x.scale(k, k);
  drawFace(who, { t, mood, swell: 1, talk: 0, look });
  x.restore();
};
const ease = (u: number): number => {
  const v = clamp(u);
  return v * v * (3 - 2 * v);
};
const sky = (w: number, moon: [number, number, number] | null, tone = K3): void => {
  bx(-w, -900, w * 2, 1800, tone);
  bx(-w, -900, w * 2, 1800, hS);
  if (!moon) return;
  el(moon[0], moon[1], moon[2], moon[2], BO);
  for (let i = 0; i < 26; i++) {
    const X = ((i * 173) % 1200) - 600,
      y = -300 + ((i * 61) % 230);
    if (Math.hypot(X - moon[0], y - moon[1]) > moon[2] + 14) el(X, y, 1.8, 1.8, BO);
  }
};
/** Sea across the whole picture from `y` down. */
const sea = (w: number, y: number, t: number, tone: string = K): void => {
  bx(-w, y, w * 2, 900, tone);
  for (let i = 0; i < 46; i++) {
    const X = ((i * 157 + t * 12) % (w * 2)) - w,
      Y = y + 5 + ((i * 29) % 150);
    cut(X, Y, X + 18, Y - 4, X + 40, Y, i % 4 ? 1.5 : 3, i % 3 ? BO : B3);
  }
};
const house = (X: number, base: number, w: number, tall: number, lit: number): void => {
  pa(`M${X} ${base}V${base - tall}L${X + w / 2} ${base - tall - w * 0.62}L${X + w} ${base - tall}V${base}Z`, K);
  li(`M${X + 2} ${base}V${base - tall}L${X + w / 2} ${base - tall - w * 0.6}L${X + w - 2} ${base - tall}`, B3, 2);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++)
      bx(X + w * (0.2 + i * 0.38), base - tall + 12 + j * 34, w * 0.2, 20, lit > j * 2 + i ? SOON : K2);
};

/** 1. The lamps go out as the water gets to them. It stops at the crossing, because it's polite. */
function lamps(t: number, w: number): void {
  sky(w, [150, -120, 34]);
  const front = t < 2.6 ? -460 + ease(t / 2.6) * 390 : t < 4 ? -70 : -70 + ease((t - 4) / 3) * 760;
  for (let i = -6; i < 7; i++)
    house(i * 92 - 40, 70, 78, 74 + ((i * i * 13) % 44), i * 92 < front - 20 ? 0 : 1 + ((i * i) % 4));
  bx(-w, 66, w * 2, 500, B3);
  bx(-w, 66, w * 2, 500, hK);
  li(`M${-w} 66H${w}`, K, 5);
  // The crossing, and its beacon, which works.
  for (let i = 0; i < 5; i++) pa(`M${-46 + i * 26} 84h15l${10 + i * 3} 78h${-24}z`, BO);
  li('M-66 100V-34', K, 9);
  for (let i = 0; i < 4; i++) bx(-69, -26 + i * 30, 6, 15, BO);
  el(-66, -44, 15, 15, Math.floor(t * 2) % 2 ? SOON : B2);
  for (let i = -4; i < 5; i++) {
    const X = i * 118 + 48;
    const on = X > front + 6;
    li(`M${X} 92V-42M${X - 13} -42H${X + 13}`, K, 7);
    if (on) {
      x.globalAlpha = 0.12;
      el(X, -56, 58, 58, SOON);
      x.globalAlpha = 1;
      bx(X - 9, -68, 18, 26, SOON);
    } else bx(X - 9, -68, 18, 26, K2);
    li(`M${X - 9} -68h18v26h-18z`, K, 3);
  }
  const top = 74 + Math.sin(t * 2) * 2;
  pa(`M${-w} ${top}H${front - 60}q40 -10 60 8q20 24 34 118L${front + 60} 900H${-w}Z`, NIGHT);
  li(`M${-w} ${top}H${front - 60}q40 -10 60 8q20 24 34 118L${front + 60} 500`, BO, 4);
  for (let i = 0; i < 26; i++) {
    const X = front - 50 - ((i * 97) % 900),
      Y = 88 + ((i * 31) % 110);
    cut(X, Y, X + 14, Y - 4, X + 32, Y, 1.8, BO);
  }
  // The postbox has decided to come.
  x.save();
  x.translate(Math.min(front - 130, 210), top + 6 + Math.sin(t * 2.4) * 4);
  x.rotate(Math.sin(t * 1.6) * 0.16);
  block('M-17 22V-46Q0 -64 17 -46V22Z', R, K, 3);
  bx(-11, -34, 22, 5, K);
  x.restore();
}

/** 2. The ship, all its lights on, and the whole town stood looking. */
function arrival(t: number, w: number): void {
  sky(w, [-130, -110, 42]);
  sea(w, 26, t, NIGHT);
  const u = ease(t / 5);
  x.save();
  x.translate(620 - u * 590, 58 + Math.sin(t * 1.4) * 3);
  const k = 0.7 + u * 0.55;
  x.scale(k, k);
  ship(t, [], true);
  for (let i = 0; i < 13; i++) el(-138 + i * 24, -46, 4, 4, (i + Math.floor(t * 3)) % 5 ? SOON : BO);
  for (let i = 0; i < 5; i++) bx(-74 + i * 29, -90, 10, 10, SOON);
  x.restore();
  bx(-w, 104, w * 2, 700, B3);
  bx(-w, 104, w * 2, 700, hK);
  li(`M${-w} 104H${w}`, K, 7);
  // The backs of everybody's heads. The hats come off when they've read the prices.
  for (let i = 0; i < 21; i++) {
    const X = (i - 10) * 44 + ((i * 17) % 13),
      y = 122 + ((i * 23) % 26) + Math.sin(t * 2 + i) * 1.5,
      off = i % 3 === 0 ? ease((t - 4.6 - (i % 5) * 0.12) / 0.4) * 26 : 0;
    block(`M${X - 27} 300Q${X - 28} ${y + 26} ${X} ${y + 22}Q${X + 28} ${y + 26} ${X + 27} 300Z`, K, B3, 2);
    el(X, y, 17, 20, K);
    li(`M${X - 15} ${y + 8}Q${X - 22} ${y - 21} ${X} ${y - 20}`, B2, 2);
    if (i % 3 === 0) block(`M${X - 23} ${y - 8 - off}h46v-6h-10v-22h-26v22h-10z`, K, BO, 2);
  }
}

/** 3. The last bus goes home. Oswin comes back. */
function bus(t: number, w: number): void {
  sky(w, [140, -120, 36]);
  sea(w, 40, t, NIGHT);
  // A road, and then no road.
  pa(`M${-w} 30H-10L150 120L190 900H${-w}Z`, B3);
  pa(`M${-w} 30H-10L150 120L190 900H${-w}Z`, hK);
  li(`M${-w} 30H-10L150 120`, K, 6);
  for (let i = 0; i < 6; i++) li(`M${-430 + i * 72} 74h36`, BO, 6);
  li('M-150 40V-74', K, 7);
  sign('BUS STOP', -150, -84, 84);
  const u = clamp(t / 3.4);
  const X = -520 + u * 720,
    dip = clamp((X + 10) / 210);
  if (dip < 1 || t < 4.6) {
    x.save();
    x.beginPath();
    x.rect(-w, -600, w * 2, 684);
    x.clip();
    x.translate(X, 40 + dip * dip * 150 + clamp((t - 3.4) / 1.4) * 90 + (dip ? 0 : Math.abs(Math.sin(t * 14)) * 2));
    x.rotate(dip * 0.42);
    block('M-92 0V-104Q-92 -116 -80 -116H74Q92 -116 92 -98V0Z', R, K, 4);
    for (const y of [-104, -56]) for (let i = 0; i < 5; i++) bx(-80 + i * 33, y, 26, 26, SOON);
    bx(-92, -70, 184, 8, BO);
    for (const a of [-52, 54]) {
      el(a, 0, 18, 18, K);
      el(a, 0, 7, 7, B2);
    }
    x.restore();
  }
  if (t > 2.9)
    for (let i = 0; i < 9; i++) {
      const v = (t - 2.9) * 0.7 - i * 0.09;
      if (v > 0 && v < 1) el(206 + Math.sin(i * 7) * 46, 88 - v * 34, 9 * (1 - v) + 2, 8 * (1 - v) + 2, BO);
    }
  // He's got his pillow. Nobody's mentioned it.
  if (t > 4) {
    const v = ease((t - 4) / 3.6);
    const at = 60 - v * 330,
      hop = Math.abs(Math.sin(t * 8)) * 7;
    face('oswin', t, at, 160 - hop, 1.08, 0.75, -140);
    block(`M${at + 34} ${146 - hop}q34 -16 68 0q8 22 0 42q-34 14 -68 0q-8 -20 0 -42Z`, BO, K, 3);
  }
  bx(-w, 142, w * 2, 700, K);
  li(`M${-w} 142H${w}`, B2, 4);
  for (let i = 0; i < 30; i++) li(`M${-w + i * 66 + (i % 2) * 30} 154h40M${-w + i * 66} 170h44`, B3, 2);
}

/** 4. Somebody comes to meet it. */
function meeting(t: number, w: number): void {
  sky(w, [0, -96, 196], '#3b3630');
  const up = ease((t - 1.4) / 2.6),
    near = ease((t - 3.8) / 1.6);
  for (const [X, k, y, late] of [
    [-150 + near * 26, 0.92, 40, 0],
    [160 - near * 30, 0.74, 40 + (1 - up) * 210, 1.7],
  ]) {
    x.save();
    x.beginPath();
    x.rect(-w, -700, w * 2, 742);
    x.clip();
    x.translate(X, y);
    x.scale(k, k);
    beast(t + late);
    x.restore();
  }
  if (near > 0) {
    // An arm each.
    const tip = 14,
      lift = 26 + Math.sin(t * 1.4) * 5;
    for (const [from, side] of [
      [-96, -1],
      [104, 1],
    ]) {
      const to = from + (tip - from) * near;
      const arm = `M${from} 46Q${from - side * 14} ${-46 * near} ${to} ${-lift * near}`;
      li(arm, BO, 25);
      li(arm, K, 19);
    }
    if (near >= 1)
      for (let i = 0; i < 3; i++) {
        const v = (t * 0.5 + i / 3) % 1;
        const X = 14 + Math.sin(i * 5 + t) * 12,
          y = -58 - v * 80,
          s = 1.3 - v * 0.7;
        x.globalAlpha = 1 - v;
        pa(
          `M${X} ${y}c${-14 * s} ${-14 * s} ${-26 * s} ${4 * s} 0 ${20 * s}c${26 * s} ${-16 * s} ${14 * s} ${-34 * s} 0 ${-20 * s}z`,
          R,
        );
        x.globalAlpha = 1;
      }
  }
  sea(w, 40, t);
}

/** 5. The bunting goes up. Then so does the water. */
function bunting(t: number, w: number): void {
  sky(w, [-130, -130, 34]);
  for (let i = -5; i < 6; i++) house(i * 128 - 50, 330, 104, 270 + ((i * i * 17) % 50), 4);
  bx(-w, 330, w * 2, 600, K);
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 14; i++) {
      const n = row * 5 + i;
      if (t < 0.7 + n * 0.12) continue;
      const pop = clamp((t - 0.7 - n * 0.12) / 0.18);
      const sag = (a: number) => -44 + row * 66 + Math.sin(((a + 1200) % 230) / 73) * 24;
      const X = (i - 7) * 62 + row * 20,
        wet = t > 3.9 ? Math.sin(t * 2 + i) * 6 : 0;
      seg(X, sag(X), X + 62, sag(X + 62), K, 3);
      pa(`M${X + 14} ${sag(X + 14)}h34l${-17 + wet} ${34 * pop}z`, (i + row) % 2 ? R : BO);
    }
  const y = 300 - ease((t - 3) / 3.2) * 330;
  x.globalAlpha = 0.62;
  bx(-w, y, w * 2, 900, '#16343a');
  x.globalAlpha = 1;
  let top = `M${-w} ${y}`;
  for (let X = -w; X < w; X += 40) top += `q20 ${-8 - 3 * Math.sin(t * 2 + X)} 40 0`;
  li(top, BO, 4);
  // First guests.
  for (let i = 0; i < 6; i++) {
    const X = ((i * 211 + t * (46 + i * 9)) % 1100) - 550,
      Y = 70 + ((i * 47) % 130);
    if (Y < y + 26) continue;
    block(`M${X} ${Y}q22 -20 46 0l16 -11v22l-16 -11q-24 20 -46 0z`, i % 2 ? BO : B2, K, 2);
    el(X + 10, Y - 2, 2.4, 2.4, K);
    if (i % 2) block(`M${X + 4} ${Y - 11}h20v-3h-4v-13h-12v13h-4z`, K, BO, 1.5);
  }
  if (y < 120) {
    x.save();
    x.translate(120, y + 4 + Math.sin(t * 1.8) * 3);
    x.rotate(Math.sin(t * 1.3) * 0.07);
    sign('THIS WAY TO THE WEDDING', 0, -14, 226);
    x.restore();
  }
}

/** 6. Three of you on the roof, PENNY minding the door, and the ship with its engines running. */
function roof(t: number, w: number): void {
  const dawn = ease((t - 2.5) / 5);
  sky(w, null, '#3b3630');
  el(150, 40 - dawn * 96, 96, 96, R);
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI * (i / 25),
      b = 108 + ((i * 53) % 26);
    seg(
      150 + Math.cos(a) * b,
      40 - dawn * 96 + Math.sin(a) * b,
      150 + Math.cos(a) * (b + 26 * dawn),
      40 - dawn * 96 + Math.sin(a) * (b + 26 * dawn),
      R,
      3,
    );
  }
  sea(w, 40, t, NIGHT);
  const going = t > 1.8;
  x.save();
  x.translate((w < 440 ? 70 : 150) + (going && !calm ? Math.sin(t * 46) * 1.4 : 0), 64 + Math.sin(t * 1.3) * 3);
  x.scale(0.86, 0.86);
  ship(t, [], going);
  if (going) for (let i = 0; i < 12; i++) el(-136 + i * 26, -46, 4, 4, SOON);
  x.restore();
  for (let i = -6; i < 7; i++) house(i * 88 - 40, 210, 74, 74 + ((i * i * 19) % 40), i % 3 ? 0 : 1);
  const y = 146;
  ['mags', 'you', 'oswin'].forEach((who, i) =>
    face(who, t, (w < 440 ? -140 : -196) + i * (w < 440 ? 92 : 112), y + 4, 0.86, who === 'oswin' ? 0.8 : 0.15, 160),
  );
  block('M-262 146H88V600H-262Z', B3, K, 5);
  bx(-262, 146, 350, 400, hK);
  li('M-274 146H100', K, 13);
  flame(-28, 134, 0.8, t);
  bx(-33, 134, 10, 10, BO);
  gull(66, 132, 0.7, 0);
}

/** Somebody's window, as you go by. */
function glimpse(t: number, w: number, g: NonNullable<FilmView['glimpse']>): void {
  const good = g.fate === 'good';
  bx(-w, -900, w * 2, 1800, K3);
  for (let j = -9; j < 14; j++) for (let i = -9; i < 10; i++) li(`M${i * 86 + (j % 2) * 43} ${j * 34}h70`, B3, 1.6);
  bx(-w, -900, w * 2, 1800, hK);
  const drift = calm ? 0 : 26 - t * 13;
  x.translate(drift, 0);
  if (good) {
    x.globalAlpha = 0.13;
    el(0, -40, 270, 250, SOON);
    x.globalAlpha = 1;
  }
  block('M-142 142V-128Q0 -238 142 -128V142Z', BO, K, 6);
  const glass = 'M-120 122V-116Q0 -212 120 -116V122Z';
  pa(glass, good ? SOON : K2);
  x.save();
  x.clip(shape(glass));
  if (!good) bx(-140, -240, 280, 400, hB);
  face(g.who, t, 0, 128, 1.62, good ? 0.9 : -0.9, good ? 0 : -30);
  x.restore();
  if (good) {
    // Waving, or as near as they get.
    x.save();
    x.translate(98, 96);
    x.rotate(Math.sin(t * 6) * 0.28);
    li('M0 30V-34', K, 20);
    el(0, -44, 13, 16, BO);
    li('M-7 -56v-11M0 -58v-14M7 -56v-11', BO, 5);
    x.restore();
  } else {
    li('M0 -188V122M-120 -30H120', K, 7);
    for (const [y, a] of [
      [82, 0.07],
      [-128, -0.09],
    ]) {
      x.save();
      x.translate(0, y);
      x.rotate(a);
      block('M-166 -17H164L160 17H-162Z', B2, K, 4);
      bx(-164, -17, 326, 34, hK);
      for (const X of [-146, 146]) el(X, 0, 5, 5, K);
      x.restore();
    }
  }
  block('M-164 142H164V166H-164Z', B2, K, 5);
}

const FILM = [lamps, arrival, bus, meeting, bunting, roof];
/** Safe area: 390 either side of the middle on a wide screen, 195 on a tall one, 200 up and 140 down. */
export function drawOvernight(now: number, W: number, H: number, f: FilmView): void {
  const cut = f.cutAt !== null;
  // Without movement you get the last picture, not a frozen first one.
  const t = calm ? 9 : Math.floor((now - (f.cutAt ?? f.since)) * 24) / 24;
  const tall = W < H;
  const z = tall ? W / 430 : Math.min(W / 800, H / 460);
  const bar = H * (tall ? 0.12 : 0.09);
  x.save();
  x.translate(W / 2, H * (tall ? 0.46 : 0.455));
  // A very slow push in.
  const push = calm ? 1 : 1 + t * 0.006;
  x.scale(z * push, z * push);
  const w = W / z / 2 + 40;
  if (cut && f.glimpse) glimpse(t, w, f.glimpse);
  else {
    // A tall screen can't see the whole street, so it follows whatever's moving.
    if (tall && f.night === 3)
      x.translate(t < 4 ? 40 - clamp((t - 0.6) / 2.6) * 110 : -30 + ease((t - 4) / 3.6) * 150, 0);
    FILM[f.night - 1](t, w + 160);
  }
  x.restore();
  bx(0, 0, W, bar, K);
  bx(0, H * 0.825, W, H * 0.175 + 2, K);
}
