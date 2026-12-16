/**
 * The count: one tower of chips, under one lamp, with a line to climb to. Reads `view.count` only.
 * Each chip in the tower is one of today's chips, so the tower is as tall as you are rich and nothing is made up.
 */
import { clock } from './clock';
import { clamp } from './dom';
import { B2, B3, BO, K, K2, R, bx, el, li, pa, x } from './ink';
import { view } from './view';

export const FALL = 0.3;
const TABLE = 452;
/** How far down the top bar comes, so the line is never hidden behind it. */
let roof = 60;

/** Chips get thinner only when there's a very tall line to reach. */
function thick(): number {
  const c = view.count;
  return Math.min(14, (TABLE - 60 - roof) / (Math.max(c.line ? c.line * 1.12 : 0, c.most * 1.05, 8) / c.cols));
}

const write = (t: string, X: number, Y: number, size: number, c: string, align: CanvasTextAlign = 'center'): void => {
  x.font = `700 ${size}px "Grenze Gotisch", serif`;
  x.textAlign = align;
  x.lineJoin = 'round';
  x.lineWidth = size * 0.24;
  x.strokeStyle = K;
  x.strokeText(t, X, Y);
  x.fillStyle = c;
  x.fillText(t, X, Y);
};

function chip(X: number, Y: number, r: number, h: number, dark: boolean): void {
  const k = r * 0.3;
  pa(`M${X - r} ${Y}v${h}a${r} ${k} 0 0 0 ${r * 2} 0v${-h}z`, dark ? K : BO);
  li(`M${X - r} ${Y}v${h}a${r} ${k} 0 0 0 ${r * 2} 0v${-h}`, dark ? R : K, 1.8);
  el(X, Y, r, k, dark ? K : BO);
  x.strokeStyle = dark ? R : K;
  x.lineWidth = 1.6;
  x.stroke();
  if (h > 5 && !dark)
    for (const s of [-0.62, 0, 0.62]) bx(X + s * r - 2.4, Y + k * 0.75 * Math.sqrt(1 - s * s), 4.8, h - 0.6, R);
}

export function drawCount(t: number, vw: number, bar: number): void {
  roof = bar;
  const c = view.count;
  const h = thick();
  const r = innerWidth < 600 ? 34 : 42;
  const gap = r * 2 + 3;
  const X0 = innerWidth < 600 ? -10 : -30;
  const X = (col: number) => X0 + (col - (c.cols - 1) / 2) * gap;
  const wide = (c.cols * gap) / 2 + 26;

  // The table, and the light on it.
  pa(`M${-vw} 520V${TABLE + 6}H${vw}V520z`, K2);
  li(`M${-vw} ${TABLE + 6}H${vw}`, B3, 2.4);
  el(X0, TABLE + 12, wide + 60, 17, '#2a262e');
  el(X0, TABLE + 10, wide + 22, 11, K);

  const whole = Math.floor(c.chips + 1e-6);
  const bounce = clamp(1 - (clock.now - c.landedAt) / 0.16) * 2.4;
  for (let i = 0; i < whole; i++) {
    const col = i % c.cols;
    const layer = Math.floor(i / c.cols);
    const lean = Math.sin(t * 1.9 + col) * layer * 0.045 * (c.cols < 2 ? 1 : 0.5);
    const top = i >= whole - c.cols;
    chip(X(col) + lean + (((i * 37) % 5) - 2) * 0.7, TABLE - 4 - (layer + 1) * h + (top ? bounce : 0), r, h, false);
  }
  const top = TABLE - 4 - Math.ceil(whole / c.cols) * h;

  if (c.line) {
    const Y = TABLE - 4 - (c.line / c.cols) * h;
    const done = c.chips >= c.line;
    x.setLineDash(done ? [] : [11, 9]);
    li(`M${X0 - wide - 26} ${Y}H${X0 + wide + 26}`, K, 9);
    li(`M${X0 - wide - 26} ${Y}H${X0 + wide + 26}`, done ? R : BO, 4);
    x.setLineDash([]);
    const size = innerWidth < 600 ? 23 : 29;
    write(
      c.label,
      X0 + (innerWidth < 600 ? 0 : wide + 36),
      Y + (innerWidth < 600 ? -12 : 9),
      size,
      done ? '#f2483f' : BO,
      innerWidth < 600 ? 'center' : 'left',
    );
  }

  for (const a of c.air) {
    const age = clock.now - a.at;
    if (age < 0) continue;
    const u = age / a.len;
    if (u >= 1) continue;
    if (a.way === 'in') {
      // Straight down, faster as it goes, on to the top of the pile.
      const Y = top - 210 * (1 - u * u);
      chip(X(a.col) + (1 - u) * a.off * 22, Y, r, Math.max(h, 7), false);
    } else if (a.way === 'lost') {
      // Off the side, with no noise at all.
      chip(X(a.col) - u * u * vw * 0.62, top + u * 46, r, Math.max(h, 7), true);
    } else
      chip(
        X(a.col) + (a.off * 230 - X(a.col)) * u,
        top + (560 - top) * u * u - Math.sin(u * 3.1) * 90,
        r,
        Math.max(h, 7),
        false,
      );
  }

  // The bag, tipped up, while there's anything in it.
  if (c.pouring > 0.02) {
    x.save();
    x.translate(X0 + 4, top - 236);
    x.rotate(2.7 + Math.sin(t * 24) * 0.05 * c.pouring);
    x.globalAlpha = clamp(c.pouring * 3);
    pa('M-40 34Q-58 -18 -20 -40H20Q58 -18 40 34Q0 50 -40 34z', B2);
    pa('M-24 -40Q0 -30 24 -40L30 -58Q0 -48 -30 -58z', BO);
    li('M-22 -40Q0 -30 22 -40', R, 5);
    write('£', 0, 18, 38, K);
    x.restore();
    x.globalAlpha = 1;
  }
}
