/** Flying banknotes. */
import { calm } from './dom';
import { after } from './clock';
import { fx, H } from './scene';

interface Note {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  w: number;
  life: number;
  fall: number;
}
const notes: Note[] = [];

export function rain(n: number): void {
  for (let i = 0; i < (calm ? 14 : n); i++)
    after(i * 0.033, () =>
      notes.push({
        x: Math.random() * innerWidth,
        y: -30,
        vx: (Math.random() - 0.5) * 120,
        vy: 260 + Math.random() * 320,
        r: Math.random() * 6,
        w: 3 + Math.random() * 6,
        life: 4,
        fall: 40,
      }),
    );
}
export const raining = (): boolean => notes.length > 0;
export function drawNotes(dt: number): void {
  for (let i = notes.length; i--;) {
    const n = notes[i];
    n.vy += n.fall * dt;
    n.x += n.vx * dt;
    n.y += n.vy * dt;
    n.r += n.w * dt;
    n.life -= dt;
    if (n.life < 0 || n.y > H + 60) {
      notes.splice(i, 1);
      continue;
    }
    fx.save();
    fx.translate(n.x, n.y);
    fx.rotate(n.r);
    fx.scale(1, Math.cos(n.r * 1.7));
    for (const [c, x, y, w, h] of [
      ['#0a090b', -21, -12, 42, 24],
      ['#d8ceb6', -19, -10, 38, 20],
      ['#0a090b', -15, -7, 30, 14],
      ['#d8ceb6', -5, -5, 10, 10],
    ] as const) {
      fx.fillStyle = c;
      fx.fillRect(x, y, w, h);
    }
    fx.restore();
  }
}
