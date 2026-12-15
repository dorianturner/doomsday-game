/** Draws the office, the window and everyone in it. Reads `view` and nothing else: it knows no rules. */
import { $, clamp, lerp } from './dom';
import { clock } from './clock';
import { view } from './view';
import { bubs, type Who } from './talk';

type Paint = string | CanvasPattern;

const cv = $('#c') as HTMLCanvasElement,
  x = cv.getContext('2d')!,
  fc = $('#fx') as HTMLCanvasElement;
export const fx = fc.getContext('2d')!;
export let W = 0,
  H = 0;
let sc = 0,
  sh = 0,
  vw = 0,
  mx = 0,
  my = 0;
export const size = () => {
  const r = Math.min(2, devicePixelRatio || 1);
  W = innerWidth;
  H = innerHeight;
  for (const c of [cv, fc]) {
    c.width = W * r;
    c.height = H * r;
  }
  x.setTransform(r, 0, 0, r, 0, 0);
  fx.setTransform(r, 0, 0, r, 0, 0);
  const p = $('#panel');
  sh = p.hidden ? H : H - p.offsetHeight;
  view.sh = view.sh || sh;
};
addEventListener('resize', size);
addEventListener('pointermove', (e) => {
  mx = e.clientX;
  my = e.clientY;
});
/* woodcut palette: ink, bone, one red */
const K = '#0a090b',
  K2 = '#17151a',
  K3 = '#2a262e',
  BO = '#d8ceb6',
  B2 = '#a89d86',
  B3 = '#5b5548',
  R = '#b3141b',
  R2 = '#6f0d12';
/* engraving lines: wobbly hatches drawn once into tiles, used as fills for every shadow */
const hatch = (col: string, gap: number, w: number, ang: number) => {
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
const hK = hatch(K, 5, 2.3, -38),
  hK2 = hatch(K, 4, 2.2, 38),
  hB = hatch(BO, 6, 1.1, -38),
  hB2 = hatch(B3, 7, 1.2, 0),
  hS = hatch(K, 6, 2.2, 0),
  hW = hatch('#8f9a99', 8, 1.3, 0);
const BL: { x: number; w: number; h: number; t: number; c: number; o: number; n: number }[] = [];
{
  let r = 7;
  const Q = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++)
    BL.push({
      x: -760 + i * 34 + Q() * 12,
      w: 20 + Q() * 22,
      h: 26 + Q() * 70 * (1 - Math.abs(i - 23) / 40),
      t: Q(),
      c: i % 3,
      o: Q(),
      n: Q(),
    });
  BL.sort((a, b) => b.h - a.h);
}
const el = (X: number, Y: number, a: number, b: number, c: Paint) => {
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
const pos = () => ({
  mags: -Math.min(390, vw * 0.335),
  oswin: Math.min(250, vw * 0.155),
  penny: Math.min(455, vw * 0.365),
});
export function place() {
  if (!sc) return;
  const p: Record<string, number> = pos(),
    top: Record<string, number> = { mags: 190, oswin: 268, penny: 236, line: 250 };
  for (const k of Object.keys(bubs) as Who[]) {
    const e = bubs[k]!.e,
      X = W / 2 + (k == 'line' ? 0 : p[k]) * sc,
      w = e.offsetWidth / 2;
    e.style.left = clamp(X, w + 10, W - w - 10) + 'px';
    e.style.top = Math.max(e.offsetHeight + ($('#hud').hidden ? 10 : 66), top[k] * sc + view.oy) + 'px';
  }
}
const flame = (X: number, Y: number, s: number, t: number) => {
  const j = Math.sin(t * 13 + X) * 1.6;
  pa(
    `M${X} ${Y}c${-7 * s} ${-8 * s} ${-3 * s} ${-16 * s} ${j} ${-25 * s}c${5 * s} ${9 * s} ${8 * s} ${17 * s} ${-j} ${25 * s}z`,
    R,
  );
  pa(
    `M${X} ${Y - 1}c${-3 * s} ${-5 * s} ${-1 * s} ${-9 * s} 0 ${-13 * s}c${3 * s} ${5 * s} ${4 * s} ${9 * s} 0 ${13 * s}z`,
    BO,
  );
};
const arch = (X: number, w: number, top: number, bot: number) => {
  const sp = Math.min(230, top + w * 0.5);
  return `M${X} ${bot}V${sp}Q${X + w * 0.04} ${top + (sp - top) * 0.34} ${X + w / 2} ${top}Q${X + w * 0.96} ${top + (sp - top) * 0.34} ${X + w} ${sp}V${bot}z`;
};
export const measure = () => {
  const p = $('#panel');
  sh = p.hidden ? H : H - p.offsetHeight;
};
export function scene() {
  const t = clock.now;
  view.sh += (sh - view.sh) * 0.25;
  sc = view.sh / 500;
  if (W / sc > 1500) sc = W / 1500;
  vw = W / sc;
  view.oy = view.sh - 500 * sc;
  const s = view.shake;
  x.save();
  x.fillStyle = K;
  x.fillRect(0, 0, W, H);
  x.translate(W / 2 + (Math.random() - 0.5) * s, view.oy + (Math.random() - 0.5) * s);
  x.scale(sc, sc);
  const h = vw / 2 + 30;
  /* sky: pale at the horizon, engraved dark above */
  const g = x.createLinearGradient(0, -40, 0, 280);
  g.addColorStop(0, '#4d4b4d');
  g.addColorStop(0.55, '#8c8679');
  g.addColorStop(1, '#c9bfa7');
  x.fillStyle = g;
  x.fillRect(-h, -400, 2 * h, 900);
  x.save();
  x.beginPath();
  x.rect(-h, -400, 2 * h, 560);
  x.clip();
  x.fillStyle = hS;
  x.globalAlpha = 0.8;
  x.fillRect(-h, -400, 2 * h, 470);
  x.globalAlpha = 0.35;
  x.fillRect(-h, 70, 2 * h, 90);
  x.restore();
  el(-190, 112, 60, 60, BO);
  el(-190, 112, 52, 52, '#e9e0c8');
  el(-206, 98, 11, 8, B2);
  el(-172, 126, 15, 10, B2);
  el(-196, 138, 6, 4, B2);
  for (let i = 0; i < 5; i++) {
    const X = ((i * 330 + t * 5) % 1700) - 850,
      Y = 64 + i * 34;
    pa(`M${X - 130} ${Y}q30-14 62-8q22-18 60-6q34-10 58 6q34-4 60 8q-60 10-120 8t-120-8z`, K2);
    li(`M${X - 96} ${Y + 12}q80 8 180 0`, K2, 2);
  }
  for (let i = 0; i < 5; i++) {
    const X = ((i * 97 + t * 22) % (vw * 0.9)) - vw * 0.45,
      Y = 60 + i * 17 + Math.sin(t + i) * 8,
      f = Math.sin(t * 9 + i * 2) * 6;
    li(`M${X - 9} ${Y - f}L${X} ${Y}L${X + 9} ${Y - f}`, K, 2.6);
  }
  if (view.partyOn)
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7 + t * 0.5;
      x.fillStyle = i % 2 ? R : BO;
      x.beginPath();
      x.moveTo(0, 250);
      x.lineTo(Math.cos(a) * 1400, 250 + Math.sin(a) * 1400);
      x.lineTo(Math.cos(a + 0.45) * 1400, 250 + Math.sin(a + 0.45) * 1400);
      x.fill();
    }
  /* the thing: pure ink with white engraved ribs */
  const gy = lerp(262, 12, view.god) + Math.sin(t * 0.6) * 4,
    gx = 20 + view.turn * 330,
    gw = 235,
    mad = clamp(1 - (t - view.sabotagedAt) / 4) || (view.holding ? view.pull : 0);
  x.save();
  x.beginPath();
  x.rect(-h, -400, 2 * h, 676);
  x.clip();
  for (let i = 0; i < 6; i++) {
    const L = i < 3 ? -1 : 1,
      X = gx + L * (150 + (i % 3) * 66),
      ht = (170 - (i % 3) * 34) * clamp(view.god * 1.7) * (1 + 0.08 * Math.sin(t + i)),
      sw = Math.sin(t * 0.9 + i * 1.7) * 20,
      w = 30 - (i % 3) * 6,
      tx = X + L * 40 + sw * 2,
      ty = 290 - ht;
    pa(
      `M${X - w / 2} 330Q${X + sw - w * 0.6} ${290 - ht * 0.6} ${tx - 3} ${ty}q${L * 22} ${-22} ${L * 34} 2q${-L * 14} ${-6} ${-L * 20} 10Q${X + sw + w * 0.7} ${290 - ht * 0.5} ${X + w / 2} 330z`,
      K,
    );
    for (let j = 1; j < 7; j++) {
      const u = j / 7.5,
        yy = 330 - (40 + ht) * u,
        xx = lerp(X, tx, u * u) + sw * u * (1 - u) * 1.6;
      el(xx - L * w * 0.12 * (1 - u), yy, 3.6 * (1.2 - u), 2.6 * (1.2 - u), B2);
    }
  }
  const body = `M${gx - gw} 330C${gx - gw + 6} ${gy + 90} ${gx - 120} ${gy} ${gx} ${gy}S${gx + gw - 6} ${gy + 90} ${gx + gw} 330z`;
  pa(body, K);
  x.save();
  x.clip(new Path2D(body));
  for (let i = 0; i < 15; i++) {
    const k = 1 - i * 0.055,
      o = i * 13;
    li(
      `M${gx - gw * k} ${345 + o * 0.2}C${gx - gw * k + 6} ${gy + 92 + o} ${gx - 150 * k} ${gy + 8 + o} ${gx - 34 + i * 3} ${gy + 7 + o}`,
      i % 3 ? B3 : B2,
      i % 3 ? 1.2 : 1.8,
    );
  }
  x.restore();
  for (let i = 0; i < 9; i++) {
    const u = -0.8 + i * 0.2,
      X = gx + u * gw * 0.82,
      Y = gy + Math.pow(Math.abs(u), 2.3) * 190 + 4;
    pa(`M${X - 9} ${Y + 9}L${X + u * 26} ${Y - 26 - 6 * Math.sin(t * 1.3 + i)}L${X + 9} ${Y + 9}z`, K);
  }
  const bl = Math.sin(t * 0.7) > 0.985 || t % 6.3 < 0.13;
  [
    [-84, 82, 23],
    [-14, 58, 32],
    [66, 88, 20],
    [-46, 128, 14],
    [32, 132, 17],
    [104, 134, 11],
  ].forEach(([ex, ey, er], i) => {
    const X = gx + ex,
      Y = gy + ey,
      dx = (clamp(((mx || W / 2) - W / 2) / sc - X, -300, 300) / 300) * er * 0.4,
      dy = (clamp(((my || H) - view.oy) / sc - Y, -300, 300) / 300) * er * 0.35;
    el(X, Y, er + 6, er + 4, K);
    for (let j = 0; j < 10; j++) {
      const a = j * 0.628 + 0.3;
      li(
        `M${X + Math.cos(a) * (er + 5)} ${Y + Math.sin(a) * (er + 3)}L${X + Math.cos(a) * (er + 11)} ${Y + Math.sin(a) * (er + 9)}`,
        B3,
        1.4,
      );
    }
    if (bl && i % 2 == 0) {
      li(`M${X - er} ${Y}q${er} 7 ${er * 2} 0`, BO, 2.5);
      return;
    }
    pa(
      `M${X - er * 1.1} ${Y}Q${X} ${Y - er * 1.35} ${X + er * 1.1} ${Y}Q${X} ${Y + er * 1.35} ${X - er * 1.1} ${Y}z`,
      mad > 0.05 ? '#d9382f' : '#e9e0c8',
    );
    el(X + dx, Y + dy, er * (mad > 0.05 ? 0.14 : 0.24), er * 0.6, K);
  });
  x.restore();
  /* sea, wall, town of spires */
  const sy = 274;
  x.fillStyle = '#222a2e';
  x.fillRect(-h, sy, 2 * h, 300);
  x.save();
  x.translate(-((t * 9) % 120), 0);
  x.fillStyle = hW;
  x.globalAlpha = 0.55;
  x.fillRect(-h, sy, 2 * h + 130, 60);
  x.restore();
  for (let i = 0; i < 16; i++) {
    const X = -190 + Math.sin(i * 2.1 + t * 1.6) * (10 + i * 2.4),
      w = 44 - i * 1.2;
    bx(X - w / 2, sy + 3 + i * 3.6, w, 1.9, BO);
  }
  bx(-h, 330, 2 * h, 24, '#6a6252');
  x.fillStyle = hK;
  x.fillRect(-h, 336, 2 * h, 18);
  li(`M${-h} 330H${h}`, BO, 2.4);
  for (let X = -h - (-h % 22); X < h; X += 22) bx(X, 323, 12, 9, '#6a6252');
  for (const b of BL) {
    const Y = 470 - b.h * 1.12,
      m = b.x + b.w / 2,
      sp = b.t > 0.75 ? 46 : b.t > 0.4 ? 26 : 12;
    bx(b.x, Y, b.w, 150, K);
    pa(`M${b.x - 3} ${Y + 1}L${m} ${Y - sp}L${b.x + b.w + 3} ${Y + 1}z`, K);
    if (b.t > 0.75) {
      li(`M${m} ${Y - sp}v-12M${m - 4} ${Y - sp - 7}h8`, K, 2);
      pa(`M${b.x} ${Y}l3-12 3 12zM${b.x + b.w} ${Y}l-3-12-3 12z`, K);
    }
    li(`M${b.x + 1} ${Y + 90}V${Y}L${m} ${Y - sp + 2}`, B3, 1.5);
    x.fillStyle = hB;
    x.globalAlpha = 0.16;
    x.fillRect(b.x, Y, b.w * 0.45, 150);
    x.globalAlpha = 1;
    const lit = view.out < b.o * 0.96 && view.hurt < b.n * 1.05;
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 2; k++)
        if ((j * 3 + k * 5 + ((b.n * 9) | 0)) % 4) {
          const X = b.x + 4 + k * (b.w - 13),
            yy = Y + 9 + j * 17;
          pa(`M${X} ${yy + 9}v-6l2.5-4 2.5 4v6z`, lit ? (b.n > 0.9 ? '#d9382f' : '#e9e0c8') : '#1d1a20');
        }
  }
  if (view.sea > 0.01) {
    const Y = lerp(350, 392, view.sea);
    let d = `M${-h} 600`;
    for (let X = -h; X <= h; X += 20)
      d += `L${X} ${lerp(520, Y, clamp(view.sea * 1.3)) + Math.sin(X * 0.03 + t * 2) * 5}`;
    d += `L${h} 600z`;
    x.globalAlpha = 0.94;
    pa(d, '#222a2e');
    x.globalAlpha = 0.5;
    pa(d, hW);
    x.globalAlpha = 1;
    li(d, B2, 2);
  }
  if (view.turn > 0.05)
    for (let i = 0; i < 7; i++) bx(h * 0.55 + i * 13, 318 - (i % 3) * 4, 4, 7, view.far && t % 9 > i ? K : '#e9e0c8');
  /* gothic window wall */
  const n = vw > 560 ? 3 : 1,
    side = 20,
    gap = vw > 900 ? 34 : 20,
    tot = 2 * h - 60 - side * 2 - gap * (n - 1),
    ws = n == 3 ? [0.27, 0.46, 0.27] : [1];
  let X = -h + 30 + side,
    wall = `M${-h} -400H${h}V500H${-h}z`;
  const ar: [number, number][] = [];
  for (const u of ws) {
    const w = tot * u;
    ar.push([X, w]);
    wall += arch(X, w, 34, 474);
    X += w + gap;
  }
  x.fillStyle = K2;
  x.fill(new Path2D(wall), 'evenodd');
  x.save();
  x.globalAlpha = 0.5;
  x.fillStyle = hB2;
  x.fill(new Path2D(wall), 'evenodd');
  x.restore();
  for (const [X, w] of ar) {
    li(arch(X, w, 34, 474), K, 12);
    li(arch(X - 5, w + 10, 27, 474), B3, 2);
    const m = X + w / 2,
      rr = Math.min(34, w * 0.1),
      cy = 34 + rr + Math.min(40, w * 0.12),
      b = w > 330 ? 3 : 2;
    for (let i = 1; i < b; i++) {
      const q = X + (w * i) / b;
      li(`M${q} 474V${cy + rr + 30}`, K, 7);
    }
    for (let i = 0; i < b; i++) {
      const q = X + (w * i) / b,
        ww = w / b,
        yy = Math.max(cy + rr + 34, 150);
      li(
        `M${q} ${yy + 40}Q${q + ww * 0.1} ${yy + 6} ${q + ww / 2} ${yy - 18}Q${q + ww * 0.9} ${yy + 6} ${q + ww} ${yy + 40}`,
        K,
        6,
      );
    }
    x.strokeStyle = K;
    x.lineWidth = 7;
    x.beginPath();
    x.arc(m, cy, rr, 0, 7);
    x.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.785;
      x.lineWidth = 4;
      x.beginPath();
      x.arc(m + Math.cos(a) * rr * 0.48, cy + Math.sin(a) * rr * 0.48, rr * 0.45, 0, 7);
      x.stroke();
    }
  }
  bx(-h, 470, 2 * h, 44, K);
  li(`M${-h} 470H${h}`, B3, 2);
  /* iron chandelier */
  if (view.stage != 'title') {
    const l = -pos().oswin * 0.62,
      c = view.lamp;
    li(`M${l} -400V56M${l - 52} 70Q${l} 104 ${l + 52} 70M${l} 56V98M${l - 52} 70V60M${l + 52} 70V60`, K, 6);
    pa(`M${l} 116l-6-18h12z`, K);
    for (const o of [-52, 0, 52]) {
      bx(l + o - 5, o ? 36 : 30, 10, 26, BO);
      bx(l + o, o ? 36 : 30, 5, 26, hK);
      bx(l + o - 10, o ? 60 : 54, 20, 5, K);
      if (c) flame(l + o, o ? 36 : 30, 0.8, t);
      else li(`M${l + o} ${o ? 34 : 28}q6-10 0-18t2-16`, B2, 1.6);
    }
  }
  people(t);
  /* telephone */
  {
    const r = view.stage == 'morning' || view.partyOn ? Math.sin(t * 50) * (Math.sin(t * 4) > 0.3 ? 2 : 0) : 0;
    const px = vw < 600 ? -12 : -60;
    pa(`M${px - 36} 502l10-36h52l10 36z`, K);
    li(`M${px - 35} 500l10-34h50`, B2, 2);
    el(px, 483, 14, 10, BO);
    el(px, 483, 5, 4, K);
    x.save();
    x.translate(px + r, 458 + r);
    x.rotate(r * 0.03);
    bx(-40, -9, 80, 11, K, 5);
    bx(-42, -9, 20, 20, K, 5);
    bx(22, -9, 20, 20, K, 5);
    li('M-38 -9H36M-42 2V-4M22 10V2', B2, 2);
    x.restore();
  }
  x.restore();
  /* vignette */
  {
    const v = x.createRadialGradient(
      W / 2,
      view.sh * 0.5,
      view.sh * 0.45,
      W / 2,
      view.sh * 0.5,
      Math.max(W, view.sh) * 0.72,
    );
    v.addColorStop(0, 'rgba(5,4,6,0)');
    v.addColorStop(1, 'rgba(5,4,6,.62)');
    if (!view.partyOn) {
      x.fillStyle = v;
      x.fillRect(0, 0, W, view.sh + 2);
    }
  }
  if (view.dark > 0.01 && view.stage != 'lever') {
    x.fillStyle = `rgba(5,4,6,${view.dark * 0.74})`;
    x.fillRect(0, 0, W, view.sh + 2);
  }
  if (view.flash > 0.01) {
    fx.fillStyle = `rgba(233,224,200,${view.flash})`;
    fx.fillRect(0, 0, W, H);
  }
}
function people(t: number) {
  const p = pos(),
    party = view.partyOn,
    tk = (k: Who) => (bubs[k] && clock.now < bubs[k]!.talk ? Math.abs(Math.sin(t * 17)) * 7 : 0),
    lost = view.ending == 'lost' && view.stage == 'after',
    mkt = view.stage == 'market',
    look = (X: number, d: number) => clamp(((mx || W / 2) - W / 2) / sc - X, -200, 200) / d;
  /* Mags */ if (view.stage != 'title') {
    const X = p.mags,
      b = Math.sin(t * 1.6) * 2 - (party ? Math.abs(Math.sin(t * 9)) * 22 : 0);
    x.save();
    x.translate(X, b);
    if (party)
      for (const s of [-1, 1]) {
        li(`M${s * 52} 446L${s * 94} 340`, K, 27);
        li(`M${s * 52 - 11} 440L${s * 94 - 11} 342`, B3, 2);
        el(s * 97, 322, 11, 15, BO);
        for (let i = -1; i < 2; i++) li(`M${s * 97 + i * 6} 314l${i * 5} -18`, BO, 4.5);
      }
    const gown = 'M-78 520C-80 436-52 400 0 400s80 36 78 120z';
    pa(gown, K);
    x.save();
    x.clip(new Path2D(gown));
    pa('M-78 520C-80 436-52 400-14 400C-40 430-46 470-44 520z', hB);
    x.restore();
    li('M-77 516C-79 436-50 401-16 400', B2, 2.4);
    for (let i = 0; i < 4; i++) el(0, 440 + i * 19, 3.4, 3.4, B2);
    pa('M-34 404L-40 366L-24 380L-14 364L0 382L14 364L24 380L40 366L34 404Q0 420-34 404z', BO);
    pa('M8 412L14 364L24 380L40 366L34 404z', hK);
    el(0, 412, 8, 9, R);
    el(-2, 409, 2.4, 2.6, '#f3a79c');
    /* hair */ pa('M-50 322C-66 262-40 196 2 190C46 196 66 262 50 322C30 296-30 296-50 322z', BO);
    x.save();
    x.clip(new Path2D('M-50 322C-66 262-40 196 2 190C46 196 66 262 50 322C30 296-30 296-50 322z'));
    for (let i = 0; i < 9; i++)
      li(`M${-54 + i * 13} 326C${-62 + i * 15} 268 ${-30 + i * 8} 214 ${-4 + i * 1.5} 188`, K, i == 6 ? 7 : 1.5);
    pa('M18 190C60 200 70 270 52 326H30C44 270 40 220 18 190z', hK);
    x.restore();
    /* face */ const f = 'M-40 318C-42 296 42 296 40 318C42 350 22 386 0 390C-22 386-42 350-40 318z';
    pa(f, '#e9e0c8');
    x.save();
    x.clip(new Path2D(f));
    pa('M14 296C22 330 20 360 4 392H50V296z', hK);
    li('M-30 352q8 8 10 20M-24 350q8 6 10 16M30 350q-8 8-10 20', K, 1.6);
    x.restore();
    for (const s of [-1, 1]) {
      pa(`M${s * 3} 324L${s * 44} 308Q${s * 38} 348 ${s * 20} 348T${s * 3} 324z`, R);
      pa(`M${s * 8} 328Q${s * 19} 319 ${s * 31} 325Q${s * 28} 341 ${s * 19} 341T${s * 8} 328z`, '#e9e0c8');
      el(s * 19 + look(X, 60), 332, 3.6, 5, K);
    }
    li('M0 336l-5 18h9', K, 2);
    const m = tk('mags');
    if (party) el(0, 370, 13, 11, K);
    else if (m > 2) el(0, 370, 10, 2 + m, R2);
    else li('M-13 372q13-9 26 0', R2, 4.5);
    x.restore();
  }
  /* Oswin */ {
    const X = p.oswin,
      b =
        Math.sin(t * 2.7 + 1) * 2 + (mkt ? Math.sin(t * 22) * 1.3 : 0) - (party ? Math.abs(Math.sin(t * 12)) * 32 : 0);
    x.save();
    x.translate(X, b + 6);
    if (party) {
      li('M-50 462L-80 372', K, 23);
      li('M-60 462L-89 374', B3, 2);
      el(-82, 356, 10, 13, BO);
      for (let i = -1; i < 2; i++) li(`M${-82 + i * 5} 350l${i * 5} -16`, BO, 4);
    }
    const co = 'M-72 520C-76 452-52 430 0 430s76 22 72 90z';
    pa(co, K);
    x.save();
    x.clip(new Path2D(co));
    pa('M-72 520C-76 452-52 430-14 430C-38 456-42 490-40 520z', hB);
    x.restore();
    li('M-71 516C-75 452-50 431-18 430', B2, 2.2);
    pa('M-24 432L-32 452L0 474L32 452L24 432z', BO);
    pa('M4 436L24 432L32 452L4 472z', hK);
    pa('M0 444L-19 434V458zM0 444L19 434V458z', R);
    el(0, 446, 5, 6, R2);
    for (const s of [-1, 1]) {
      pa(`M${s * 38} 372Q${s * 66} 350 ${s * 64} 378Q${s * 62} 402 ${s * 40} 402z`, BO);
      li(`M${s * 44} 378q${s * 12} -10 ${s * 13} 2`, K, 1.8);
    }
    const f = 'M-43 372C-43 330 43 330 43 372C43 402 24 428 0 430C-24 428-43 402-43 372z';
    pa(f, '#e9e0c8');
    x.save();
    x.clip(new Path2D(f));
    pa('M18 330C28 366 26 400 8 432H50V330z', hK);
    for (const s of [-1, 1]) {
      el(s * 17, 384, 17, 17, hK2);
    }
    x.restore();
    pa(
      'M-46 366C-52 330-24 312-2 320L-6 304L10 320C34 314 52 336 46 366C40 348 30 342 18 346L10 338L2 350L-10 338L-18 350L-28 342C-38 346-44 354-46 366z',
      K,
    );
    li('M-40 350Q-30 328-8 326M-36 342Q-24 330-12 331', B3, 1.6);
    const wide = party || lost || (view.ending == 'won' && view.stage == 'after') ? 3 : 0;
    for (const s of [-1, 1]) {
      el(s * 16, 380, 11 + wide, 11.5 + wide, '#f4ecd8');
      x.strokeStyle = K;
      x.lineWidth = 2;
      x.stroke();
      el(s * 16 + (lost ? 0 : look(X, 50)), 382 + (lost ? 4 : 0), 3.6, 4.4, K);
      li(
        `M${s * 30} ${lost || view.stage == 'after' ? 366 : 363}L${s * 8} ${lost || view.stage == 'after' ? 355 : 360}`,
        K,
        3,
      );
    }
    li('M0 388l-3 9h6', K, 1.6);
    const m = tk('oswin');
    if (party) el(0, 412, 13, 11, K);
    else if (m > 2) el(0, 411, 7, 2 + m * 0.8, K);
    else li('M-7 412q7-5 14 0', K, 3);
    if (view.box) {
      bx(-60, 454, 120, 70, '#6a6252');
      bx(-60, 454, 120, 70, hK);
      li('M-60 454H60V520', K, 3);
      li('M-60 520V454H60', B2, 2);
      pa('M-34 454l4-22h14l4 22z', K);
      li('M-32 452l3-19h12', B2, 1.6);
      bx(10, 430, 8, 24, BO);
      bx(30, 438, 20, 16, R);
    } else {
      bx(52, 414, 14, 54, BO);
      bx(59, 414, 7, 54, hK);
      pa('M52 414q2 12 0 20q5 2 5-8z', BO);
      flame(59, 414, 1.05, t);
      el(59, 474, 15, 13, '#e9e0c8');
      li('M50 470h16M49 476h16', K, 1.6);
    }
    x.restore();
  }
  /* PENNY: a terminal in an iron shrine */ {
    const X = p.penny;
    x.save();
    x.translate(X, party ? Math.sin(t * 20) * 4 : 0);
    if (vw < 560) (x.translate(0, 500), x.scale(0.78, 0.78), x.translate(0, -500));
    const sh = 'M-68 504V352Q-62 306 0 276Q62 306 68 352V504z';
    for (const s of [-1, 1]) {
      bx(s * 68 - 8, 330, 16, 174, K);
      pa(`M${s * 68 - 11} 332L${s * 68} 288L${s * 68 + 11} 332z`, K);
      li(`M${s * 68 - 7} 500V332L${s * 68} 292`, B3, 1.8);
    }
    pa(sh, K2);
    pa(sh, hB2);
    li('M-67 504V352Q-61 306 0 277Q61 306 67 352V504', B2, 2.6);
    li('M0 277V254M-8 263H8', B2, 3.2);
    x.strokeStyle = B2;
    x.lineWidth = 2;
    x.beginPath();
    x.arc(0, 316, 13, 0, 7);
    x.stroke();
    el(0, 316, 6, 6, view.penny ? '#d9382f' : B3);
    bx(-54, 346, 108, 94, K);
    li('M-54 346H54V440H-54z', B2, 2);
    const c = view.penny ? '#f2483f' : '#e9e0c8',
      tl = tk('penny') > 3,
      wk = t % 5 < 0.14;
    bx(-36, 372, 12, wk ? 3 : 14, c);
    bx(22, 372, 12, wk ? 3 : 14, c);
    if (tl) bx(-14, 400, 28, 14, c);
    else {
      bx(-26, 398, 7, 7, c);
      bx(-19, 405, 38, 6, c);
      bx(19, 398, 7, 7, c);
    }
    if (view.penny) {
      x.font = '700 14px "Courier New",monospace';
      x.fillStyle = c;
      x.textAlign = 'center';
      x.fillText('door codes', 0, 432);
    }
    for (let i = 0; i < 7; i++) {
      bx(-50 + i * 15, 456, 10, 9, i == 3 ? R : B2);
      bx(-50 + i * 15, 471, 10, 9, B2);
    }
    li('M-60 488H60', B2, 2);
    x.restore();
  }
}
