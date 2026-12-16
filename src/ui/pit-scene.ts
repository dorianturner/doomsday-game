/** The trading floor: the sellers at their stands, the crowd running between them, and the thing looking in. Reads `view` only. */
import { clamp } from './dom';
import { clock } from './clock';
import { drawFace } from './faces';
import { B2, B3, BO, K, K2, R, bx, el, flame, hB, hB2, hK, li, pa, x } from './ink';
import { view, type PitStand } from './view';

interface Trader {
  at: number;
  x: number;
  off: number;
  row: number;
  size: number;
  hat: number;
  run: number;
  slow: number;
  seed: number;
}
const CROWD = 78;
const crowd: Trader[] = Array.from({ length: CROWD }, (_, i) => {
  const r = (n: number) => Math.abs(Math.sin(i * 127.1 + n * 311.7) * 43758.5) % 1;
  return {
    at: i % 4,
    x: 0,
    off: r(1) - 0.5,
    row: Math.floor(r(2) * 4),
    size: 0.85 + r(3) * 0.35,
    hat: Math.floor(r(4) * 5),
    run: 0,
    slow: 0.5 + r(5),
    seed: r(6),
  };
}).sort((a, b) => a.row - b.row);

const PULL: Record<PitStand['mood'], number> = {
  calm: 1,
  gathering: 5,
  bubble: 8,
  leaving: 0.25,
  panic: 0.12,
  dazed: 0.5,
};
let last = 0;

/** Moves people from stands with too many to stands with too few. They leave one at a time, so it looks like a crowd and not a tide. */
function herd(dt: number): void {
  const n = view.pit.length;
  if (!n) return;
  const total = view.pit.reduce((s, p) => s + PULL[p.mood] * (1 + p.strain * 0.6), 0);
  const want = view.pit.map((p) => (PULL[p.mood] * (1 + p.strain * 0.6) * CROWD) / total);
  const have = new Array<number>(n).fill(0);
  for (const c of crowd) have[(c.at = Math.min(c.at, n - 1))]++;
  for (const c of crowd) {
    if (have[c.at] - want[c.at] < 1 || Math.random() > dt * 2.4 * c.slow) continue;
    let best = -1;
    for (let i = 0; i < n; i++)
      if (want[i] - have[i] > 1 && (best < 0 || want[i] - have[i] > want[best] - have[best])) best = i;
    if (best < 0) continue;
    have[c.at]--;
    have[best]++;
    c.at = best;
  }
}

export function drawPit(t: number, o: { vw: number; sc: number; W: number; look: number }): void {
  const { vw, sc, W } = o;
  const h = vw / 2 + 30;
  const dt = Math.min(0.1, Math.max(0, clock.now - last));
  last = clock.now;
  const n = Math.max(1, view.pit.length);
  const X = (p: PitStand) => (p.at - W / 2) / sc;
  const wide = vw / n;
  const k = clamp(wide / 240, 0.5, 1.15);

  /* the hall */
  bx(-h, -400, 2 * h, 950, K2);
  x.globalAlpha = 0.45;
  bx(-h, -400, 2 * h, 950, hB2);
  x.globalAlpha = 1;
  for (let i = -6; i < 7; i++) {
    const cx = i * 150;
    if (Math.abs(cx) < 150) continue;
    pa(`M${cx - 50} 260V120Q${cx - 46} 60 ${cx} 30Q${cx + 46} 60 ${cx + 50} 120V260z`, K);
    li(`M${cx - 50} 260V120Q${cx - 46} 60 ${cx} 30Q${cx + 46} 60 ${cx + 50} 120V260`, B3, 2);
    for (let j = 0; j < 3; j++) flame(cx - 18 + j * 18, 150 + (j % 2) * 12, 0.6, t + i);
  }
  /* the round window, and who is at it */
  const g = x.createRadialGradient(0, 110, 10, 0, 110, 120);
  g.addColorStop(0, '#c9bfa7');
  g.addColorStop(1, '#6d685f');
  x.fillStyle = g;
  x.beginPath();
  x.arc(0, 108, 112, 0, 7);
  x.fill();
  x.save();
  x.beginPath();
  x.arc(0, 108, 112, 0, 7);
  x.clip();
  const s = view.stare;
  const gy = 190 - view.god * 70 - s * 70;
  pa(`M-190 260C-180 ${gy + 40} -90 ${gy - 60} 0 ${gy - 60}S180 ${gy + 40} 190 260z`, K);
  for (let i = 0; i < 9; i++)
    li(
      `M${-170 + i * 8} 260C${-160 + i * 8} ${gy + 50 + i * 10} ${-90 + i * 6} ${gy - 48 + i * 11} ${-14 + i} ${gy - 48 + i * 11}`,
      B3,
      1.6,
    );
  const open = clamp(0.5 + s * 0.6) * (t % 5.3 < 0.14 && s < 0.2 ? 0.1 : 1);
  const ex = clamp(o.look / sc, -260, 260) / 14;
  pa(
    `M-72 ${gy + 14}Q0 ${gy + 14 - 78 * open} 72 ${gy + 14}Q0 ${gy + 14 + 78 * open} -72 ${gy + 14}z`,
    s > 0.3 ? '#d9382f' : '#e9e0c8',
  );
  el(ex * (1 - s), gy + 14, 9 + s * 4, 34 * open, K);
  x.restore();
  x.strokeStyle = K;
  x.lineWidth = 13;
  x.beginPath();
  x.arc(0, 108, 112, 0, 7);
  x.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.39;
    li(`M${Math.cos(a) * 84} ${108 + Math.sin(a) * 84}L${Math.cos(a) * 112} ${108 + Math.sin(a) * 112}`, K, 6);
  }
  x.strokeStyle = B2;
  x.lineWidth = 2;
  x.beginPath();
  x.arc(0, 108, 119, 0, 7);
  x.stroke();

  /* pipes, which rattle */
  const rattle = view.smoke > 0.9 ? 0 : Math.sin(t * 60) * view.shake * 0.15;
  for (const side of [-1, 1]) {
    li(`M${side * (h - 60) + rattle} -400V230`, K, 22);
    li(`M${side * (h - 66) + rattle} -400V230`, B3, 2);
    for (let i = 0; i < 4; i++) bx(side * (h - 60) - 15 + rattle, -20 + i * 70, 30, 9, '#3a3640');
  }

  /* sellers */
  bx(-h, 318, 2 * h, 40, K);
  li(`M${-h} 318H${h}`, B3, 2);
  for (const p of view.pit) {
    const cx = X(p);
    const since = t - p.burstAt;
    const up = p.mood === 'bubble' || p.mood === 'gathering';
    const down = p.mood === 'panic' || p.mood === 'leaving';
    const swell =
      p.mood === 'bubble' ? 1.04 + p.strain * 0.86 : p.mood === 'dazed' ? 0.72 : down ? 0.94 - p.strain * 0.24 : 1;
    x.save();
    x.translate(cx, 338);
    x.scale(k, k);
    if (since < 0.9 && since >= 0) {
      // The pop.
      const r = 60 + since * 190;
      x.globalAlpha = 1 - since / 0.9;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283 + p.burstAt;
        pa(
          `M${Math.cos(a) * r * 0.5} ${-100 + Math.sin(a) * r * 0.5}L${Math.cos(a + 0.12) * r} ${-100 + Math.sin(a + 0.12) * r}L${Math.cos(a + 0.24) * r * 0.5} ${-100 + Math.sin(a + 0.24) * r * 0.5}z`,
          i % 2 ? R : BO,
        );
      }
      x.globalAlpha = 1;
    }
    drawFace(p.id, {
      t,
      swell,
      talk: up || p.mood === 'calm' ? Math.max(0, Math.sin(t * (up ? 15 : 3) + cx)) * (up ? 0.9 : 0.3) : 0,
      mood:
        p.mood === 'bubble'
          ? 1
          : p.mood === 'gathering'
            ? 0.7
            : p.mood === 'panic'
              ? -1
              : p.mood === 'leaving'
                ? -0.7
                : p.mood === 'dazed'
                  ? -0.8
                  : 0.1,
      look: o.look / sc - cx,
    });
    if (p.mood === 'dazed')
      for (let i = 0; i < 3; i++) el(Math.cos(t * 5 + i * 2.1) * 44, -150 + Math.sin(t * 5 + i * 2.1) * 10, 5, 5, BO);
    if (p.mood === 'panic')
      for (let i = 0; i < 4; i++) {
        const d = (t * 1.7 + i * 0.25) % 1;
        pa(`M${-48 + i * 32} ${-130 + d * 80}q-5 11 0 15q5 -4 0 -15z`, BO);
      }
    x.restore();
    /* pulpit and sign */
    const pw = Math.min(104, wide * 0.42);
    pa(`M${cx - pw} 332H${cx + pw}L${cx + pw * 0.86} 420H${cx - pw * 0.86}z`, K);
    pa(`M${cx - pw} 332H${cx - pw * 0.3}L${cx - pw * 0.36} 420H${cx - pw * 0.86}z`, hB);
    li(`M${cx - pw} 332H${cx + pw}`, p.mine ? R : B2, p.mine ? 5 : 3);
    x.font = `700 ${Math.round(clamp(wide * 0.13, 17, 34))}px "Grenze Gotisch", serif`;
    x.textAlign = 'center';
    x.fillStyle = BO;
    x.lineWidth = 5;
    x.strokeStyle = K;
    x.strokeText(p.name, cx, 366);
    x.fillText(p.name, cx, 366);
  }

  /* the crowd */
  herd(dt);
  for (const c of crowd) {
    const p = view.pit[c.at];
    if (!p) continue;
    const goal = X(p) + c.off * Math.min(wide * 0.92, 230);
    if (!c.x) c.x = goal;
    const gap = goal - c.x;
    c.run = Math.abs(gap) > 12 ? 1 : Math.max(0, c.run - dt * 4);
    c.x += Math.sign(gap) * Math.min(Math.abs(gap), dt * (330 + c.slow * 260));
    const mad = p.mood === 'bubble' || p.mood === 'gathering';
    const bob = c.run
      ? Math.abs(Math.sin(t * 13 + c.seed * 9)) * 11
      : mad
        ? Math.abs(Math.sin(t * 8 + c.seed * 9)) * 9 * (0.4 + p.strain)
        : Math.sin(t * 1.5 + c.seed * 9) * 1.5;
    const y = 398 + c.row * 19 - bob;
    const z = c.size * clamp(k * 1.15, 0.72, 1.12);
    x.save();
    x.translate(c.x, y);
    x.scale(z, z);
    pa('M-21 60C-21 22 -14 14 0 14S21 22 21 60z', K);
    li('M-20 60C-20 23 -13 15 -2 14', B3, 1.6);
    if (mad || c.run) {
      const a = Math.sin(t * 10 + c.seed * 20) * 6;
      const hands = c.run && !mad ? 0 : 1;
      if (hands) {
        li(`M14 24L${21 + a * 0.5} -18`, K, 8);
        el(21 + a * 0.5, -24, 5, 7, BO);
        if (c.seed > 0.4) {
          li(`M-14 24L${-20 + a * 0.4} -14`, K, 8);
          el(-20 + a * 0.4, -20, 5, 7, BO);
        }
        if (c.seed > 0.7) bx(17 + a * 0.5, -38, 13, 9, BO);
      }
    }
    el(0, 0, 13, 15, K);
    x.strokeStyle = B2;
    x.lineWidth = 1.7;
    x.beginPath();
    x.ellipse(0, 0, 13, 15, 0, 2.3, 4.9);
    x.stroke();
    if (c.hat === 1) {
      bx(-18, -11, 36, 4, K);
      bx(-11, -30, 22, 20, K);
      li('M-18 -11H18M-11 -12V-30H11', B3, 1.6);
    } else if (c.hat === 2) pa('M-14 -6Q0 -26 14 -6z', B3);
    else if (c.hat === 3) pa('M-9 -13Q0 -22 9 -13L5 -9H-5z', B2);
    x.restore();
  }
  pa(`M${-h} 500V486Q0 474 ${h} 486V500z`, K);

  if (view.smoke > 0) {
    for (let i = 0; i < 16; i++) {
      const a = view.smoke * 0.75;
      const px = Math.sin(i * 91.7) * h;
      const r = 60 + ((i * 37) % 60) + (1 - view.smoke) * 120;
      x.globalAlpha = a * 0.8;
      el(
        px + Math.sin(t + i) * 12,
        330 - (1 - view.smoke) * 260 - ((i * 53) % 130),
        r,
        r * 0.7,
        i % 3 ? '#3a3640' : '#5b5548',
      );
      pa(`M${px - r * 0.6} 320h${r}v20h-${r}z`, hK);
    }
    x.globalAlpha = 1;
  }
  if (view.black > 0.01) {
    x.globalAlpha = Math.min(1, view.black * 0.97);
    bx(-h, -400, 2 * h, 950, '#050406');
    x.globalAlpha = 1;
    if (view.black > 0.6) {
      for (const c of crowd)
        if ((t * 0.7 + c.seed * 5) % 3 > 0.2) for (const q of [-4, 4]) el(c.x + q, 398 + c.row * 19, 2.2, 2.8, BO);
      for (const p of view.pit)
        for (const q of [-9, 9])
          el(X(p) + q * (1 + p.strain), 285, 4 + p.strain * 8, 5 + p.strain * 9, p.strain > 0.5 ? '#d9382f' : BO);
    }
  }
}
