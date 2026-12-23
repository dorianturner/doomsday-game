/** The desk is a toy. A piece can represent several chips on very rich nights. */
export const FALL = 0.4;
const floor = 448;
type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  layers: number;
  col: number;
  drop: number;
};

type Desk = { radius: number; thickness: number; edge: number; roof: number; centres: number[] };
const limit = (v: number, max: number) => Math.max(-max, Math.min(max, v));

export class ChipTable {
  pieces: Piece[] = [];
  private total = 0;
  private serial = 0;
  private order: Piece[] = [];
  private bins: Piece[][] = [];
  private asleep = false;
  private held: Piece[] = [];
  private returnTrip: { x: number; y: number; toX: number; toY: number }[] = [];
  private elapsed = 0;
  private ink?: { x: number; y: number; vx: number; depth: number }[];
  private wake() {
    this.asleep = false;
    this.ink = undefined;
    this.returnTrip = [];
  }
  private sorted() {
    if (this.order.length !== this.pieces.length) this.order = this.pieces.slice();
    return this.order.sort((a, b) => b.y - a.y);
  }
  /** The ledger grows beneath the table. Refit in place so a row arriving
   * during a throw or a long press cannot replace the pile under the pointer. */
  fit(desk: Desk) {
    const old = this.desk;
    if (
      Math.max(
        Math.abs(old.radius - desk.radius),
        Math.abs(old.thickness - desk.thickness),
        Math.abs(old.roof - desk.roof),
        Math.abs(old.edge - desk.edge),
      ) < 0.001
    )
      return;
    const gap = (desk.radius + 1.5) / (old.radius + 1.5);
    const scaleY = desk.thickness / old.thickness;
    const horizontal = (x: number) => limit(x * gap, desk.edge);
    const vertical = (y: number) => Math.max(desk.roof, floor - (floor - y) * scaleY);
    for (const p of this.pieces) {
      p.x = horizontal(p.x);
      p.y = vertical(p.y);
    }
    for (const trip of this.returnTrip) {
      trip.x = horizontal(trip.x);
      trip.toX = horizontal(trip.toX);
      trip.y = vertical(trip.y);
      trip.toY = vertical(trip.toY);
    }
    this.desk = desk;
    this.ink = undefined;
  }
  restack() {
    this.wake();
    this.held = [];
    this.elapsed = 0;
    const { centres, thickness } = this.desk;
    const heights = centres.map(() => 0);
    this.returnTrip = this.pieces.map((p) => {
      const col = p.col % centres.length;
      const toY = floor - heights[col];
      heights[col] += thickness * p.layers;
      p.drop = p.vx = p.vy = 0;
      return { x: p.x, y: p.y, toX: centres[col], toY };
    });
  }
  lift(x: number, y: number) {
    const { radius, thickness } = this.desk;
    let hit: Piece | undefined;
    let nearest = Infinity;
    for (const p of this.pieces) {
      const h = p.layers * thickness,
        dx = Math.abs(x - p.x),
        dy = Math.abs(y - p.y + h / 2);
      if (dx > radius || dy > h / 2 + radius * 0.32) continue;
      const distance = dx * dx + dy * dy;
      if (distance < nearest) {
        nearest = distance;
        hit = p;
      }
    }
    if (!hit) return false;
    this.wake();
    this.held = this.pieces.filter((p) => Math.abs(p.x - hit.x) < radius * 0.5 && p.y <= hit.y);
    for (const p of this.held) p.drop = p.vx = p.vy = 0;
    return true;
  }
  drag(dx: number, dy: number) {
    const { edge, roof, thickness } = this.desk;
    this.ink = undefined;
    for (const p of this.held) {
      p.x = limit(p.x + dx, edge);
      p.y = Math.min(floor, Math.max(roof + p.layers * thickness, p.y + dy));
    }
  }
  release(vx: number, vy: number) {
    for (const p of this.held) {
      p.vx = limit(vx, 960);
      p.vy = limit(vy, 980);
    }
    this.held = [];
  }

  constructor(
    public desk: Desk,
    amount: number,
  ) {
    this.add(amount, false);
  }

  private add(amount: number, pour: boolean) {
    const { centres, thickness, roof } = this.desk;
    const cols = centres.length;
    const heights = centres.map(() => 0);
    for (const p of this.pieces) heights[p.col % cols] += p.layers;
    // Split the opening balance evenly. Big payouts arrive in the count's own batches.
    const pack = Math.ceil(amount / (pour ? 2 : cols * 16));
    const target = Math.ceil((this.total + amount) / cols);
    while (amount > 0) {
      const col = heights.indexOf(Math.min(...heights));
      const layers = Math.min(amount, pour ? pack : Math.min(pack, target - heights[col]));
      this.pieces.push({
        col,
        layers,
        x: pour ? 0 : centres[col],
        y: pour ? roof : floor - heights[col] * thickness,
        vx: 0,
        vy: 0,
        drop: pour ? FALL : 0,
      });
      heights[col] += layers;
      this.total += layers;
      amount -= layers;
    }
  }

  setAmount(amount: number, pour = true) {
    if (amount === this.total) return;
    this.wake();
    this.order = [];
    if (amount > this.total) this.add(amount - this.total, pour);
    // A loss or a seat purchase removes chips without gathering up the rest.
    while (this.total > amount) {
      const p = this.pieces.at(-1)!;
      const take = Math.min(p.layers, this.total - amount);
      p.layers -= take;
      this.total -= take;
      if (!p.layers) this.pieces.pop();
    }
  }

  /** Swipes apply a series of smaller impulses, including between pointer samples. */
  push(x: number, y: number, strength = 1) {
    const { radius, thickness } = this.desk;
    const reach = radius * 4.6;
    let hits = 0;
    for (const [i, p] of this.pieces.entries()) {
      const dx = p.x - x,
        dy = p.y - (p.layers * thickness) / 2 - y;
      const distance = Math.hypot(dx, dy);
      if (distance >= reach) continue;
      // A straight tower still fans out when struck exactly down the middle.
      const fan = Math.sin((i + 1) * 2.4 + this.serial * 0.8);
      const power = (1 - distance / reach) * strength;
      const dir = Math.max(distance, radius);
      p.drop = 0;
      p.vx = limit(p.vx + power * ((740 * dx) / dir + 470 * fan), 960);
      p.vy = limit(p.vy + power * ((520 * dy) / dir - 450 - 130 * fan), 980);
      if (p.y >= floor - 1) p.vy = -Math.abs(p.vy);
      hits++;
    }
    if (hits) this.wake();
    this.serial++;
    return hits;
  }

  /** Combine thin, touching layers for the engraver. Each still moves independently. */
  drawing() {
    if (this.ink) return this.ink;
    const bands = [];
    const tops = new Map<number, { y: number; depth: number }>();
    for (const p of this.sorted()) {
      const depth = p.layers * this.desk.thickness;
      const below = tops.get(p.x);
      if (below && below.depth < 5 && Math.abs(below.y - below.depth - p.y) < 0.01 && !p.vx && !p.vy && !p.drop) {
        below.depth += depth;
        continue;
      }
      const band = { x: p.x, y: p.y, vx: p.vx, depth };
      bands.push(band);
      if (!p.vx && !p.vy && !p.drop) tops.set(p.x, band);
    }
    this.ink = bands;
    return bands;
  }

  step(dt: number) {
    if (this.asleep || dt <= 0) return;
    this.ink = undefined;
    if (this.returnTrip.length) {
      this.elapsed += dt;
      this.pieces.forEach((p, i) => {
        const { x, y, toX, toY } = this.returnTrip[i];
        const u = Math.max(0, Math.min(1, (this.elapsed - p.col * 0.035) / 0.31));
        const v = 1 - (1 - u) ** 3;
        p.x = x + (toX - x) * v;
        p.y = Math.max(this.desk.roof, y + (toY - y) * v - Math.sin(u * Math.PI) * 34);
      });
      if (this.elapsed > 0.31 + this.desk.centres.length * 0.035) {
        this.returnTrip = [];
        this.order = [];
        this.asleep = true;
      }
      return;
    }
    const steps = Math.ceil(dt * 120);
    for (let i = 0; i < steps; i++) this.move(dt / steps);
    this.asleep = !this.held.length && !this.pieces.some((p) => p.vx || p.vy || p.drop);
  }

  private move(dt: number) {
    const { thickness, radius, edge, roof, centres } = this.desk;
    const width = radius * 2;
    const bins = this.bins;
    for (const b of bins) if (b) b.length = 0;
    // Resolve contacts from the desk up. Keep insertion order for removing losses.
    for (const p of this.sorted()) {
      if (this.held.length && this.held.includes(p)) continue;
      const height = p.layers * thickness;
      const falling = p.drop > 0;
      if (falling) {
        p.drop = Math.max(0, p.drop - dt);
        const u = 1 - p.drop / FALL;
        p.x = centres[p.col % centres.length] * (1 - (1 - u) ** 3);
      } else {
        p.vy += 2000 * dt;
        p.x += p.vx * dt;
        p.vx *= Math.exp(-dt * 0.95);
      }
      if (Math.abs(p.x) > edge) {
        p.x = limit(p.x, edge);
        p.vx *= -0.58;
      }
      // A rim alone cannot support a chip. Slide off it unless wedged
      // between neighbours. A falling chip aims for its final column.
      const landing = falling ? centres[p.col % centres.length] : p.x;
      let base = floor,
        left = -edge,
        right = edge;
      const index = Math.floor((landing + edge) / width);
      for (let i = index - 1; i <= index + 1; i++) {
        const near = bins[i];
        if (!near) continue;
        for (const q of near) {
          const dx = landing - q.x;
          if (Math.abs(dx) >= radius * 1.92) continue;
          const top = q.y - thickness * q.layers;
          if (top < roof + height) continue;
          if (Math.abs(dx) < radius * 0.94) base = Math.min(base, top);
          else if (!falling && p.y >= top && p.y - height < q.y) {
            if (dx > 0) left = Math.max(left, q.x + radius * 1.92);
            else right = Math.min(right, q.x - radius * 1.92);
            if (left > right) base = Math.min(base, top);
          }
        }
      }
      if (left <= right && (p.x < left || p.x > right)) {
        p.x = Math.max(left, Math.min(right, p.x));
        p.vx *= -0.3;
      }
      if (falling) {
        p.y = roof + (base - roof) * (1 - p.drop / FALL) ** 2;
        if (p.drop) continue;
        p.vy = -95;
      } else {
        p.y += p.vy * dt;
        if (p.y < roof + height) {
          p.y = roof + height;
          p.vy = Math.abs(p.vy) * 0.4;
        }
        if (p.y >= base) {
          p.y = base;
          p.vy = p.vy > 100 ? -p.vy * 0.32 : 0;
          p.vx *= Math.exp(-dt * 10);
          if (Math.abs(p.vx) < 1) p.vx = 0;
        }
      }
      (bins[Math.floor((p.x + edge) / width)] ??= []).push(p);
    }
  }
}
