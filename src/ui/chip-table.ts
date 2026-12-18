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
    this.serial++;
    return hits;
  }

  /** Combine thin, touching layers for the engraver. Each still moves independently. */
  drawing() {
    const bands = [];
    const tops = new Map<number, { y: number; depth: number }>();
    for (const p of this.pieces.slice().sort((a, b) => b.y - a.y)) {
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
    return bands;
  }

  step(dt: number) {
    const steps = Math.ceil(dt * 120);
    for (let i = 0; i < steps; i++) this.move(dt / steps);
  }

  private move(dt: number) {
    const { thickness, radius, edge, roof, centres } = this.desk;
    const settled: Piece[] = [];
    // Resolve contacts from the desk up. Keep insertion order for removing losses.
    for (const p of this.pieces.slice().sort((a, b) => b.y - a.y)) {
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
      for (const q of settled) {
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
      settled.push(p);
    }
  }
}
