/**
 * The count: one tower of chips, under one lamp, with a line to climb to. Reads `view.count` only.
 * Each chip in the tower is worth what a chip was worth today, so the tower is as tall as you are rich.
 */
import { clock } from './clock';
import { play } from './audio';
import { $, clamp } from './dom';
import { B2, B3, BO, K, K2, R, bx, chip, el, li, pa, write, x } from './ink';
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

// Rigid piles share the illustrated desk. They carry no monetary state.
// The count adds or takes layers from the bases while a loose chip is in flight.
type Pile = { x: number; y: number; vx: number; vy: number; layers: number; col: number };
const piles: Pile[] = [];
const floor = TABLE - 4;
let drag: { id: number; pile: Pile; dx: number; dy: number; distance: number } | null = null;
let scale = 1,
  last = 0,
  radius = 0,
  thickness = 0;
export function restack() {
  piles.length = 0;
  drag = null;
  last = clock.now;
}
function point(e: PointerEvent) {
  return { x: (e.clientX - innerWidth / 2) / scale, y: (e.clientY - view.oy) / scale };
}
export function playWithChips(on: boolean) {
  const surface = $('#c');
  surface.style.touchAction = on ? 'none' : '';
  surface.style.cursor = on ? 'grab' : '';
  surface.ondblclick = on ? restack : null;
  surface.onpointerdown = !on
    ? null
    : (e) => {
        if (drag) return;
        const { x, y } = point(e);
        const pile = piles
          .slice()
          .reverse()
          .find(
            (p) => p.layers && Math.abs(x - p.x) < radius + 8 && y > p.y - thickness * p.layers - 20 && y < p.y + 14,
          );
        if (!pile) return;
        surface.setPointerCapture(e.pointerId);
        drag = { id: e.pointerId, pile, dx: pile.x - x, dy: pile.y - y, distance: 0 };
        surface.style.cursor = 'grabbing';
      };
  surface.onpointermove = !on
    ? null
    : (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const p = drag.pile,
          q = point(e),
          dx = q.x + drag.dx - p.x,
          dy = q.y + drag.dy - p.y;
        drag.distance += Math.abs(dx) + Math.abs(dy);
        p.x += dx;
        p.y += dy;
        p.vx = clamp(dx * 36, -820, 820);
        p.vy = clamp(dy * 36, -750, 650);
      };
  surface.onpointerup = surface.onpointercancel = !on
    ? null
    : (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        let p = drag.pile;
        if (drag.distance < 6) {
          if (p.layers > 1 && piles.length < 32) {
            p.layers--;
            p = { ...p, y: p.y - p.layers * thickness, layers: 1 };
            piles.push(p);
          }
          p.vy = -510;
          p.vx = point(e).x < p.x ? -270 : 270;
        }
        play('chip', p.col);
        drag = null;
        surface.style.cursor = 'grab';
      };
  restack();
}
function integrate(dt: number, edge: number) {
  for (const p of piles) {
    if (p !== drag?.pile) {
      p.vy += 1550 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-dt * (p.y >= floor ? 10 : 1));
    }
    if (Math.abs(p.x) > edge) {
      p.x = clamp(p.x, -edge, edge);
      p.vx *= -0.45;
    }
    if (p.y < roof + p.layers * thickness) {
      p.y = roof + p.layers * thickness;
      p.vy = Math.abs(p.vy) * 0.35;
    }
    if (p.y >= floor) {
      p.y = floor;
      p.vy = p.vy > 68 ? -p.vy * 0.26 : 0;
    }
  }
  for (let i = 0; i < piles.length; i++)
    for (let j = 0; j < i; j++) {
      let a = piles[i],
        b = piles[j];
      if (!a.layers || !b.layers) continue;
      const dx = b.x - a.x,
        over = radius * 1.92 - Math.abs(dx);
      if (over <= 0) continue;
      const atop = a.y - b.y + b.layers * thickness,
        btop = b.y - a.y + a.layers * thickness;
      if (atop <= 0 || btop <= 0) continue;
      if (Math.min(atop, btop) < over && Math.abs(dx) < radius * 1.45) {
        if (btop < atop) [a, b] = [b, a];
        if (a !== drag?.pile && b.y - (a.layers + b.layers) * thickness >= roof) {
          a.y = b.y - b.layers * thickness;
          a.vy = a.vy > 120 ? -a.vy * 0.2 : 0;
          a.vx *= 0.89;
          continue;
        }
      }
      const sign = dx < 0 ? -1 : 1;
      if (b === drag?.pile || (a !== drag?.pile && Math.abs(b.x + sign * over) > edge)) [a, b] = [b, a];
      const dir = b.x < a.x ? -1 : 1;
      b.x = clamp(b.x + dir * over, -edge, edge);
      b.vx += dir * Math.min(460, Math.max(0, (a.vx - b.vx) * dir) * 0.65);
      if (a !== drag?.pile) a.vx *= 0.6;
    }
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
  scale = innerWidth / vw;
  radius = r;
  thickness = h;
  if (!piles.length)
    for (let col = 0; col < c.cols; col++) piles.push({ col, x: X(col), y: floor, layers: 0, vx: 0, vy: 0 });
  for (let col = 0; col < c.cols; col++) {
    let remaining = Math.max(0, Math.ceil((whole - col) / c.cols));
    for (let i = piles.length - 1; i >= c.cols; i--) {
      const p = piles[i];
      if (p.col !== col) continue;
      if (remaining) remaining--;
      else piles.splice(i, 1);
    }
    piles[col].layers = remaining;
  }
  const dt = clamp(t - last, 0, 0.05);
  last = t;
  const steps = Math.ceil(dt * 120);
  for (let j = 0; j < steps; j++) integrate(dt / steps, Math.max(r, vw / 2 - r - 6));
  const stride = Math.max(1, Math.ceil(5 / h));
  for (const p of piles) {
    for (let i = 0; i < p.layers; i += stride) {
      const k = Math.min(i + stride, p.layers);
      chip(p.x + (((i * 37) % 5) - 2) * 0.5, p.y - k * h + (k === p.layers ? bounce : 0), r, h * (k - i));
    }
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

  const ticket = c.air.find((a) => a.way === 'ticket' && a.at <= t);
  if (ticket) {
    const u = clamp((t - ticket.at) / ticket.len);
    x.save();
    x.translate(ticket.off * 220 * u, 340 + 90 * u);
    x.rotate(-0.16 + 0.21 * u);
    bx(-82, -32, 164, 64, BO);
    bx(-79, -29, 158, 58, K);
    bx(-76, -26, 152, 52, BO);
    write('ONE BERTH', 0, 9, 24, K, BO);
    li('M-57 -25v50M57 -25v50', R, 3);
    pa('M149 51L63 36L36 21Q39 11 64 17L83 21L70 2Q81 -8 104 11L149 22Z', BO);
    bx(119, 6, 55, 60, K);
    x.restore();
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
