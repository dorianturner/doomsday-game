/** The count. Chips can fly anywhere on the desk without changing the ledger. */
import { ChipTable } from './chip-table';
import { after, clock } from './clock';
import { play } from './audio';
import { $, calm, clamp } from './dom';
import { B3, BO, K, K2, R, bx, chip, drawOn, el, li, pa, write, x } from './ink';
import { view } from './view';

const TABLE = 452;
/** How far down the top bar comes, so the line is never hidden behind it. */
let roof = 60;

/** Every chip is as thick as every other. They only thin out, all together, if the table gets short. */
function thick(): number {
  const c = view.count;
  const most = Math.max(c.line ? c.line * 1.12 : 0, c.most * 1.05) / c.unit;
  return Math.min(14, (TABLE - 60 - roof) / (Math.max(most, 8) / c.cols));
}

let table: ChipTable | null = null;
let scale = 1,
  last = 0;
let pointer: {
  id: number;
  x: number;
  y: number;
  last: number;
  vx: number;
  vy: number;
  lift: boolean;
  sweep: boolean;
} | null = null;

export function restack() {
  pointer = null;
  if (!table) return;
  table.restack();
  if (calm) table.step(1);
  for (let i = 0; i < table.desk.centres.length; i++) after(i * 0.055, () => play('stack', i * 1.5));
}

function point(e: PointerEvent) {
  return { x: (e.clientX - innerWidth / 2) / scale, y: (e.clientY - view.oy) / scale };
}

export function playWithChips(on: boolean) {
  const surface = $('#c');
  surface.style.touchAction = on ? 'none' : '';
  surface.style.cursor = on ? 'pointer' : '';
  surface.onpointerdown = !on
    ? null
    : (e) => {
        if (e.button !== 0 || pointer || !table) return;
        const { x, y } = point(e);
        surface.setPointerCapture(e.pointerId);
        pointer = { id: e.pointerId, x, y, last: clock.now, vx: 0, vy: 0, lift: false, sweep: false };
        const hold = pointer;
        after(0.18, () => {
          if (pointer !== hold || !table || hold.sweep) return;
          hold.lift = table.lift(x, y);
          if (hold.lift) play('lift');
        });
      };
  surface.onpointermove = !on
    ? null
    : (e) => {
        if (!pointer || pointer.id !== e.pointerId || !table) return;
        const { x, y } = point(e);
        const dx = x - pointer.x,
          dy = y - pointer.y;
        if (pointer.lift) {
          const dt = Math.max(0.016, clock.now - pointer.last);
          table.drag(dx, dy);
          Object.assign(pointer, { x, y, vx: dx / dt, vy: dy / dt, last: clock.now });
          return;
        }
        const steps = Math.floor(Math.hypot(dx, dy) / 16);
        if (steps && !pointer.sweep) {
          pointer.sweep = true;
          if (table.push(pointer.x, pointer.y, calm ? 0.35 : 0.75)) play('scatter');
        }
        for (let i = 1; i <= steps; i++)
          table.push(pointer.x + (dx * i) / steps, pointer.y + (dy * i) / steps, calm ? 0.09 : 0.22);
        if (steps) Object.assign(pointer, { x, y });
      };
  surface.onpointerup =
    surface.onpointercancel =
    surface.onlostpointercapture =
      !on
        ? null
        : (e) => {
            if (pointer?.id !== e.pointerId) return;
            if (pointer.lift) {
              const f = clock.now - pointer.last > 0.12 ? 0 : calm ? 0.35 : 1;
              table?.release(pointer.vx * f, pointer.vy * f);
              play('stack');
            } else if (!pointer.sweep && e.type === 'pointerup' && table?.push(pointer.x, pointer.y, calm ? 0.45 : 1))
              play('scatter');
            pointer = null;
          };
  table = null;
  pointer = null;
  last = clock.now;
  sprite = null;
}

// One engraving, for every chip on the table.
let sprite: HTMLCanvasElement | null = null;
let cutFor = '';
function disc(a: number, b: number, r: number, depth: number) {
  const margin = Math.ceil(r * 0.32) + 3;
  const width = Math.ceil(2 * r + 6),
    height = Math.ceil(depth + margin * 2);
  const size = `${r.toFixed(2)} ${depth.toFixed(2)}`;
  if (!sprite || cutFor !== size) {
    sprite = document.createElement('canvas');
    drawOn(sprite, width, height, () => chip(width / 2, margin, r, depth));
    cutFor = size;
  }
  x.drawImage(sprite, a - width / 2, b - margin, width, height);
}

export function drawCount(t: number, vw: number, bar: number, oswin: number): void {
  roof = Math.min(bar, TABLE - 84);
  const c = view.count;
  const h = thick();
  const r = Math.min(innerWidth < 600 ? 34 : 42, (vw - 22) / c.cols / 2 - 1.5);
  const gap = r * 2 + 3;
  const X = (col: number) => (col - (c.cols - 1) / 2) * gap;
  const wide = (c.cols * gap) / 2 + 26;

  // The table, and the light on it.
  pa(`M${-vw} 520V${TABLE + 6}H${vw}V520z`, K2);
  li(`M${-vw} ${TABLE + 6}H${vw}`, B3, 2.4);
  el(0, TABLE + 12, wide + 60, 17, '#2a262e');
  el(0, TABLE + 10, wide + 22, 11, K);

  const whole = Math.floor(c.chips + 1e-6);
  scale = innerWidth / vw;
  const desk = {
    radius: r,
    thickness: h,
    edge: vw / 2 - r - 6,
    roof: roof + r * 0.32,
    centres: Array.from({ length: c.cols }, (_, i) => X(i)),
  };
  const pieces = (n: number) => (n >= 1 ? Math.max(1, Math.floor(n / c.unit + 1e-6)) : 0);
  table ??= new ChipTable(desk, pieces(whole));
  table.fit(desk);
  table.setAmount(pieces(c.released + 1e-6), c.released > c.chips);
  table.step(clamp(t - last, 0, 0.1));
  last = t;
  for (const p of table.drawing()) {
    if (!calm && Math.abs(p.vx) > 20) {
      x.save();
      x.translate(p.x, p.y - h / 2);
      x.rotate(p.vx * 0.00068);
      disc(0, -h / 2, r, h);
      x.restore();
    } else disc(p.x, p.y - h, r, h);
    if (
      !calm &&
      Math.abs(p.vx) > 280 &&
      Math.abs(p.x - oswin) < 46 &&
      Math.abs(p.y - 320) < 54 &&
      t - view.fellAt > 2.4
    ) {
      view.fellAt = t;
      play('clunk');
    }
  }
  const top = TABLE - 4 - Math.ceil(whole / c.unit / c.cols) * h;

  if (c.unit > 1) {
    // What one of them is worth tonight.
    const X = Math.max(-wide - 44, -vw / 2 + 58);
    chip(X - 20, TABLE + 24, 17, 6);
    write('= ' + c.unit, X + 4, TABLE + 34, 22, BO, K, 'left');
  }
  if (c.line) {
    const Y = TABLE - 4 - (c.line / c.unit / c.cols) * h;
    const done = c.chips >= c.line;
    x.setLineDash(done ? [] : [11, 9]);
    li(`M${-wide - 26} ${Y}H${wide + 26}`, K, 9);
    li(`M${-wide - 26} ${Y}H${wide + 26}`, done ? R : BO, 4);
    x.setLineDash([]);
    const size = innerWidth < 600 ? 23 : 29;
    x.font = `700 ${size}px "Grenze Gotisch", serif`;
    const above = innerWidth < 600 || wide + 48 + x.measureText(c.label).width > vw / 2;
    write(
      c.label,
      above ? 0 : wide + 36,
      Y + (above ? -12 : 9),
      size,
      done ? '#f2483f' : BO,
      K,
      above ? 'center' : 'left',
    );
  }

  if (c.tide > 0.01) {
    // It's got as far as the desk. It stops short of your money.
    const y = 520 - c.tide * 50 + (calm ? 0 : Math.sin(t * 1.3) * 2);
    bx(-vw, y, vw * 2, 80, '#16343a');
    let edge = `M${-vw} ${y}`;
    for (let X = -vw; X < vw; X += 40) edge += `q20 ${-6 - 2 * Math.sin(calm ? X : t * 1.7 + X)} 40 0`;
    li(edge, BO, 3);
  }
  if (c.week) {
    const u = calm ? 1 : clamp((t - c.week.at) / 0.22);
    const size = (innerWidth < 600 ? 92 : 128) * (1.7 - 0.7 * u);
    x.globalAlpha = u;
    write('This week', 0, roof + 58, innerWidth < 600 ? 30 : 36);
    write(c.week.text, 0, roof + 58 + size * 0.82, size, '#f5c542');
    x.globalAlpha = 1;
  }
  for (const a of c.air) {
    const age = clock.now - a.at;
    if (age < 0) continue;
    const u = age / a.len;
    if (u >= 1) continue;
    chip(X(a.col) - u * u * vw * 0.5, top + u * 40, r, Math.max(h, 7), true);
  }
}
