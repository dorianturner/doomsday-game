/** The count. Chips can fly anywhere on the desk without changing the ledger. */
import { ChipTable } from './chip-table';
import { clock } from './clock';
import { play } from './audio';
import { $, calm, clamp } from './dom';
import { B3, BO, K, K2, R, chip, el, li, pa, write, x } from './ink';
import { view } from './view';

const TABLE = 452;
/** How far down the top bar comes, so the line is never hidden behind it. */
let roof = 60;

/** Chips get thinner only when there's a very tall line to reach. */
function thick(): number {
  const c = view.count;
  return Math.min(14, (TABLE - 60 - roof) / (Math.max(c.line ? c.line * 1.12 : 0, c.most * 1.05, 8) / c.cols));
}

let table: ChipTable | null = null;
let scale = 1,
  last = 0;
let pointer: { id: number; x: number; y: number } | null = null;

export function restack() {
  table = null;
  pointer = null;
  last = clock.now;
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
        pointer = { id: e.pointerId, x, y };
        const hits = table.push(x, y, calm ? 0.45 : 1);
        if (hits) play('chip', Math.min(hits, 16));
      };
  surface.onpointermove = !on
    ? null
    : (e) => {
        if (!pointer || pointer.id !== e.pointerId || !table) return;
        const { x, y } = point(e);
        const dx = x - pointer.x,
          dy = y - pointer.y;
        const steps = Math.floor(Math.hypot(dx, dy) / 16);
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
            if (pointer?.id === e.pointerId) pointer = null;
          };
  restack();
}

export function drawCount(t: number, vw: number, bar: number): void {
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
  table ??= new ChipTable(desk, whole);
  table.desk = desk;
  table.setAmount(Math.floor(c.released + 1e-6), c.released > c.chips);
  table.step(clamp(t - last, 0, 0.1));
  last = t;
  for (const p of table.drawing()) {
    const depth = p.depth;
    if (!calm && Math.abs(p.vx) > 20) {
      x.save();
      x.translate(p.x, p.y - depth / 2);
      x.rotate(p.vx * 0.00068);
      chip(0, -depth / 2, r, depth);
      x.restore();
    } else chip(p.x, p.y - depth, r, depth);
  }
  const top = TABLE - 4 - Math.ceil(whole / c.cols) * h;

  if (c.line) {
    const Y = TABLE - 4 - (c.line / c.cols) * h;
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

  for (const a of c.air) {
    const age = clock.now - a.at;
    if (age < 0) continue;
    const u = age / a.len;
    if (u >= 1) continue;
    chip(X(a.col) - u * u * vw * 0.5, top + u * 40, r, Math.max(h, 7), true);
  }
}
