/** The engraver's tools: one palette, the hatching, and a few shapes. Everything on the canvas is drawn with these. */
import { $ } from './dom';

export type Paint = string | CanvasPattern;
export const x = $<HTMLCanvasElement>('#c').getContext('2d')!;

/* woodcut palette: ink, bone, one red */
export const K = '#0a090b',
  K2 = '#17151a',
  K3 = '#2a262e',
  BO = '#d8ceb6',
  B2 = '#a89d86',
  B3 = '#5b5548',
  R = '#b3141b',
  R2 = '#6f0d12';
/*
 * The world is ink, bone and red. Colour is kept for what's happening to you, and each one means one thing.
 * The same values are in style.css, as --gain, --loss, --soon and one for each owner.
 */
export const GAIN = '#8ed162',
  LOSS = '#f2483f',
  /** Something is about to happen. */
  SOON = '#f5c542',
  SEA = '#35b8a6';
export const OWN = { council: '#6f9fe3', church: '#b48ae6', machine: '#e879b4', bay: SEA, pip: '#f28b3c' };
/* engraving lines: wobbly hatches drawn once into tiles, used as fills for every shadow */
export const hatch = (col: string, gap: number, w: number, ang: number) => {
  const c = document.createElement('canvas'),
    N = 240;
  c.width = c.height = N * 2;
  const g = c.getContext('2d')!;
  g.scale(2, 2);
  g.strokeStyle = col;
  g.lineCap = 'round';
  let sd = gap * 91 + w * 7;
  const q = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < N; y += gap) {
    for (let X = 0; X < N;) {
      const L = (N / 3) * (0.45 + q() * 0.55);
      g.lineWidth = w * (0.65 + q() * 0.7);
      g.beginPath();
      g.moveTo(X, y + gap / 2);
      g.quadraticCurveTo(X + L / 2, y + gap / 2 + (q() - 0.5) * gap * 0.35, Math.min(N, X + L), y + gap / 2);
      g.stroke();
      X += L + q() * 5;
    }
  }
  const p = x.createPattern(c, 'repeat')!;
  p.setTransform(new DOMMatrix().rotate(ang).scale(0.5));
  return p;
};
export const hK = hatch(K, 5, 2.3, -38),
  hK2 = hatch(K, 4, 2.2, 38),
  hB = hatch(BO, 6, 1.1, -38),
  hB2 = hatch(B3, 7, 1.2, 0),
  hS = hatch(K, 6, 2.2, 0),
  hW = hatch('#8f9a99', 8, 1.3, 0);
export const el = (X: number, Y: number, a: number, b: number, c: Paint) => {
    x.fillStyle = c;
    x.beginPath();
    x.ellipse(X, Y, Math.abs(a), Math.abs(b), 0, 0, 7);
    x.fill();
  },
  bx = (X: number, Y: number, w: number, h: number, c: Paint, r = 0) => {
    x.fillStyle = c;
    x.beginPath();
    x.roundRect(X, Y, w, h, r);
    x.fill();
  },
  pa = (d: string, c: Paint) => {
    x.fillStyle = c;
    x.fill(new Path2D(d));
  },
  li = (d: string, c: Paint, w = 2) => {
    x.strokeStyle = c;
    x.lineWidth = w;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.stroke(new Path2D(d));
  };
export const flame = (X: number, Y: number, s: number, t: number, c: string = R) => {
  const j = Math.sin(t * 13 + X) * 1.6;
  pa(
    `M${X} ${Y}c${-7 * s} ${-8 * s} ${-3 * s} ${-16 * s} ${j} ${-25 * s}c${5 * s} ${9 * s} ${8 * s} ${17 * s} ${-j} ${25 * s}z`,
    c,
  );
  pa(
    `M${X} ${Y - 1}c${-3 * s} ${-5 * s} ${-1 * s} ${-9 * s} 0 ${-13 * s}c${3 * s} ${5 * s} ${4 * s} ${9 * s} 0 ${13 * s}z`,
    BO,
  );
};
