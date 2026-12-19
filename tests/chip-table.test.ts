import { expect, it } from 'vitest';
import { ChipTable, FALL } from '../src/ui/chip-table';

const desk = { radius: 34, thickness: 12, edge: 400, roof: 45, centres: [-213, -142, -71, 0, 71, 142, 213] };
const chips = (table: ChipTable) => table.pieces.reduce((n, p) => n + p.layers, 0);

it('new winnings fall from top centre, accelerate and settle on the existing chips', () => {
  const table = new ChipTable(desk, 7);
  table.setAmount(9);
  const awards = table.pieces.slice(7);
  expect(awards.map((p) => [p.x, p.y])).toEqual([
    [0, desk.roof],
    [0, desk.roof],
  ]);
  table.step(FALL / 2);
  for (const p of awards) expect(p.y).toBeCloseTo(desk.roof + (448 - desk.thickness - desk.roof) / 4);
  table.step(1);
  for (const p of awards) {
    expect(p.x).toBe(desk.centres[p.col]);
    expect(p.y).toBe(448 - desk.thickness);
  }
  expect(chips(table)).toBe(9);
});

it('repeated pushes between chips scatter the neighbours and leave distant stacks still', () => {
  const table = new ChipTable(desk, 35);
  const before = structuredClone(table.pieces);
  expect(table.push(0, 410)).toBeGreaterThan(5);
  table.step(0.05);
  const once = structuredClone(table.pieces);
  expect(table.push(0, 410)).toBeGreaterThan(5);
  expect(table.pieces.filter((p, i) => p.vx !== once[i].vx).length).toBeGreaterThan(5);
  expect(table.pieces[0]).toEqual(before[0]);
  expect(table.pieces[1].vx).toBeLessThan(0);
  expect(table.pieces[5].vx).toBeGreaterThan(0);
  table.step(3);
  expect(chips(table)).toBe(35);
  expect(table.pieces).not.toEqual(before);
});

it('a chip caught mid-drop can be deflected without changing the amount', () => {
  const table = new ChipTable(desk, 0);
  table.setAmount(1);
  table.step(0.15);
  const p = table.pieces[0];
  expect(table.push(p.x - 30, p.y)).toBe(1);
  table.step(2);
  expect(p.x).toBeGreaterThan(desk.centres[p.col]);
  expect(chips(table)).toBe(1);
});

it('large balances use batches and stay on the desk through sweeps, losses and a skipped count', () => {
  const table = new ChipTable({ ...desk, thickness: 0.25 }, 6000);
  expect(table.pieces.length).toBeLessThanOrEqual(7 * 16);
  for (let i = 0; i < 40; i++) {
    table.push(i * 17 - 340, 420);
    table.step(0.04);
  }
  const first = { ...table.pieces[0] };
  table.setAmount(4700);
  expect(chips(table)).toBe(4700);
  expect(table.pieces[0]).toEqual(first);
  table.setAmount(7000, false);
  table.step(2);
  expect(chips(table)).toBe(7000);
  for (const p of table.pieces) {
    expect(Math.abs(p.x)).toBeLessThanOrEqual(desk.edge);
    expect(p.y).toBeLessThanOrEqual(448);
    expect(p.y).toBeGreaterThanOrEqual(desk.roof);
  }
  table.setAmount(0);
  expect(table.pieces).toHaveLength(0);
});

it('thin layers share ink only until scattered', () => {
  const table = new ChipTable({ ...desk, centres: [0], thickness: 1 }, 15);
  const bands = table.drawing();
  expect(bands.map((b) => b.depth)).toEqual([5, 5, 5]);
  expect(table.push(0, 440)).toBe(15);
  expect(table.drawing()).toHaveLength(15);
  expect(chips(table)).toBe(15);
});

it('sleeps without rebuilding the same stack and wakes for lift, throw, restack and losses', () => {
  const t = new ChipTable(desk, 70);
  t.step(1);
  const ink = t.drawing();
  t.step(1);
  expect(t.drawing()).toBe(ink);
  expect(t.lift(0, 440)).toBe(true);
  t.drag(80, -120);
  t.step(0.1);
  expect(t.pieces.some((p) => p.x === 80 && p.y === 328)).toBe(true);
  t.release(800, -300);
  t.step(0.12);
  expect(t.pieces.some((p) => p.vx > 0)).toBe(true);
  t.restack();
  t.step(0.6);
  expect(t.drawing()).toEqual(new ChipTable(desk, 70).drawing());
  t.setAmount(39);
  t.step(0.25);
  expect(chips(t)).toBe(39);
});

it('keeps the held pieces and the throw when another ledger row changes the scale', () => {
  const t = new ChipTable(desk, 70);
  const bottom = t.pieces[3];
  expect(t.lift(0, 440)).toBe(true);
  t.fit({ ...desk, radius: 31, thickness: 10, edge: 350 });
  t.drag(40, -170);
  expect(bottom.y).toBe(278);
  t.release(700, -320);
  t.fit({ ...desk, thickness: 11 });
  t.step(0.05);
  expect(bottom.vx).toBeGreaterThan(0);
  expect(chips(t)).toBe(70);
  t.restack();
  t.fit(desk);
  t.step(0.7);
  expect(t.drawing()).toEqual(new ChipTable(desk, 70).drawing());
});
