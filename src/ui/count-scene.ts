/**
 * The count: one tower of chips, under one lamp, with a line to climb to. Reads `view.count` only.
 * Each chip in the tower is worth what a chip was worth today, so the tower is as tall as you are rich.
 */
import { clock } from './clock';
import { clamp } from './dom';
import { B2, B3, BO, K, K2, R, chip, el, li, pa, write, x } from './ink';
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

export function drawCount(t: number, vw: number, bar: number): void {
  roof = Math.min(bar, TABLE - 84);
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
  // Compress layers for hundreds of chips. Keep the true height and
  // every top face without drawing thousands of sub-pixel outlines.
  const stride = Math.max(1, Math.ceil(5 / h));
  for (let i = 0; i < whole; i++) {
    const col = i % c.cols;
    const layer = Math.floor(i / c.cols);
    const lean = Math.sin(t * 1.9 + col) * layer * 0.045 * (c.cols < 2 ? 1 : 0.5);
    const top = i >= whole - c.cols;
    if (!top && layer % stride !== stride - 1) continue;
    chip(X(col) + lean + (((i * 37) % 5) - 2) * 0.7, TABLE - 4 - (layer + 1) * h + (top ? bounce : 0), r, h * stride);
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
      K,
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
      chip(X(a.col) + (1 - u) * a.off * 22, Y, r, Math.max(h, 7));
    } else if (a.way === 'lost') chip(X(a.col) - u * u * vw * 0.5, top + u * 40, r, Math.max(h, 7), true);
    else
      chip(
        X(a.col) + (a.off * 230 - X(a.col)) * u,
        top + (560 - top) * u * u - Math.sin(u * 3.1) * 90,
        r,
        Math.max(h, 7),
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
