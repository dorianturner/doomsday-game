/** Draws the office, the window and everyone in it. Reads `view` and nothing else: it knows no rules. */
import { cover, gull } from './bay';
import { $, calm, clamp, lerp } from './dom';
import { clock } from './clock';
import { view } from './view';
import { bubs, mouth, type Who } from './talk';
import {
  B2,
  B3,
  BO,
  K,
  K2,
  R,
  R2,
  block,
  bx,
  cut,
  el,
  flame,
  grain,
  hB,
  hB2,
  hK,
  hK2,
  hS,
  hW,
  li,
  seg,
  pa,
  shape,
  still,
  x,
} from './ink';
import { drawPit } from './pit-scene';
import { drawCount } from './count-scene';
import { drawFace } from './faces';
import { drawFarewell } from './farewell';
import { drawOvernight } from './overnight';
import { drawPier } from './pier';

const cv = $('#c') as HTMLCanvasElement,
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
  const r = grain;
  W = innerWidth;
  H = innerHeight;
  for (const c of [cv, fc]) {
    c.width = W * r;
    c.height = H * r;
  }
  x.setTransform(r, 0, 0, r, 0, 0);
  fx.setTransform(r, 0, 0, r, 0, 0);
  const p = $('#panel');
  sh = p.hidden ? H : Math.max(1, H - p.offsetHeight);
  view.sh = view.sh || sh;
};
addEventListener('resize', size);
addEventListener('pointermove', (e) => {
  mx = e.clientX;
  my = e.clientY;
});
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
const pos = () => ({
  mags: -Math.min(390, vw * 0.335),
  oswin: view.stage === 'count' || view.stage === 'pier' ? Math.min(400, vw * 0.33) : Math.min(250, vw * 0.155),
  penny: Math.min(455, vw * 0.365),
});
/** Where whoever has come to see you is standing, from the middle, and how big they are. */
const SEAT = () => ({ X: vw < 560 ? -vw * 0.2 : -60, size: view.visitor === 'pip' ? 1.15 : 1.45 });

/** Puts every speech bubble at the mouth it came out of. */
export function place() {
  if (!sc) return;
  const p: Record<string, number> = pos(),
    top: Record<string, number> = { mags: 190, oswin: 268, penny: 236, hoshino: 330 };
  const bar =
    view.stage === 'market' ? 10 : $('#hud').hidden ? $('#rules').offsetHeight + 14 : $('#hud').offsetHeight + 6;
  for (const k of Object.keys(bubs) as Who[]) {
    const e = bubs[k]!.e;
    if (view.stage === 'market') {
      // In the pit your staff talk over the top bar, so nobody's stall is hidden.
      e.classList.add('corner');
      e.dataset.who = k === 'mags' ? 'Mags' : k === 'oswin' ? 'Oswin' : '';
      e.style.left = '0';
      e.style.top = '0';
      continue;
    }
    if (k === 'phone') {
      // It comes out of the thing on the desk.
      e.style.left = `${clamp(W / 2 - 70 * sc, e.offsetWidth / 2 + 10, W - e.offsetWidth / 2 - 10)}px`;
      e.style.top = `${Math.max(e.offsetHeight + bar, 400 * sc + view.oy)}px`;
      continue;
    }
    if (k === 'visitor' && view.stage === 'fin') {
      // Over their heads on the wall, where there's somebody stood on either side.
      if (view.fin?.scene === 'wall') {
        const half = e.offsetWidth / 2 + 8;
        e.classList.remove('beside');
        e.style.left = `${clamp(view.mouth.x, half, W - half)}px`;
        e.style.top = `${Math.max(bar + e.offsetHeight, view.mouth.y - 14)}px`;
        continue;
      }
      e.style.left = `${clamp(view.mouth.x, 8, W - e.offsetWidth - 8)}px`;
      e.style.top = `${Math.max(bar, view.mouth.y - e.offsetHeight + 14)}px`;
      continue;
    }
    if (k === 'visitor') {
      const { X, size } = SEAT();
      const at = (X + 62 * size) * sc + W / 2;
      const y = view.oy + (500 - 148 * size) * sc;
      e.style.left = `${Math.min(at, W - e.offsetWidth - 8)}px`;
      e.style.top = `${Math.max(bar, y - e.offsetHeight + 14)}px`;
      continue;
    }
    const X = W / 2 + (k == 'hoshino' ? 0 : p[k]) * sc,
      w = e.offsetWidth / 2;
    e.style.left = clamp(X, w + 10, W - w - 10) + 'px';
    e.style.top = Math.max(e.offsetHeight + bar, top[k] * sc + view.oy) + 'px';
  }
}
const arch = (X: number, w: number, top: number, bot: number) => {
  const sp = Math.min(230, top + w * 0.5);
  return `M${X} ${bot}V${sp}Q${X + w * 0.04} ${top + (sp - top) * 0.34} ${X + w / 2} ${top}Q${X + w * 0.96} ${top + (sp - top) * 0.34} ${X + w} ${sp}V${bot}z`;
};
/** How much of the window the desk leaves clear. The bell hangs in front of the window, so it doesn't count. */
export const measure = () => {
  const p = $('#panel');
  sh = view.stage === 'market' || p.hidden || p.className === 'belfry' ? H : Math.max(1, H - p.offsetHeight);
};
export function scene() {
  const t = clock.now;
  view.sh += (sh - view.sh) * 0.25;
  // Close enough. If it never quite arrived, nothing could ever be kept.
  if (Math.abs(sh - view.sh) < 0.5) view.sh = sh;
  sc = view.sh / 500;
  if (W / sc > 1500) sc = W / 1500;
  vw = W / sc;
  view.oy = view.sh - 500 * sc;
  // Whole pixels, so a kept picture stays sharp while it's jumping about.
  const jolt = () => Math.round((Math.random() - 0.5) * view.shake * grain) / grain;
  const shake: [number, number] = [jolt(), jolt()];
  if (view.stage === 'title') {
    const portrait = W <= H * 1.11;
    const z = Math.min(W / (portrait ? 460 : 1140), H / 640);
    bx(0, 0, W, H, BO);
    x.save();
    x.translate(W * (portrait ? 0.48 : 0.737), H * (portrait ? 0.36 : 0.71));
    x.scale(z, z);
    cover(t, view.finished);
    x.restore();
    return;
  }
  if (view.stage === 'fin' && view.fin) {
    x.save();
    x.translate(...shake);
    bx(-40, -40, W + 80, H + 80, K);
    drawFarewell(t, W, view.sh, view.fin);
    x.restore();
    if (view.sh < H) bx(0, view.sh, W, H - view.sh, K2);
    return;
  }
  if (view.stage === 'film' && view.film) {
    drawOvernight(t, W, H, view.film);
    return;
  }
  if (view.stage === 'market') {
    x.save();
    x.translate(...shake);
    drawPit(t, { W, H, look: mx || W / 2 });
    x.restore();
    if (view.flash > 0.01) {
      fx.fillStyle = `rgba(233,224,200,${view.flash})`;
      fx.fillRect(0, 0, W, H);
    }
    return;
  }
  x.save();
  x.fillStyle = K;
  x.fillRect(0, 0, W, H);
  x.translate(W / 2 + shake[0], view.oy + shake[1]);
  x.scale(sc, sc);
  if (view.stage === 'pier' && view.pier) {
    drawPier(t, vw, view.pier);
    if (!view.pier.boarding) staff(t, shake);
    x.restore();
    if (view.flash > 0.01) {
      fx.fillStyle = `rgba(233,224,200,${view.flash})`;
      fx.fillRect(0, 0, W, H);
    }
    return;
  }
  const h = vw / 2 + 30;
  // The sky, the town and the window don't move, so they're drawn once. The margin is for when the room shakes.
  const all = { x: -24, y: -24, w: W + 48, h: view.sh + 48 };
  {
    /* sky: pale at the horizon, engraved dark above */
    still('sky', '', all, shake, () => {
      bx(-h, -400, 2 * h, 900, BO);
      bx(-h, -400, 2 * h, 524, B2);
      for (let i = 0; i < 26; i++) {
        const y = 121 + i * 4;
        cut(-h, y, -66, y + 13, h, y, 5 - i * 0.17, B2);
      }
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
    });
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
    if (view.party)
      for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI) / 7 + t * 0.5;
        x.fillStyle = i % 2 ? R : BO;
        x.beginPath();
        x.moveTo(0, 250);
        x.lineTo(Math.cos(a) * 1400, 250 + Math.sin(a) * 1400);
        x.lineTo(Math.cos(a + 0.45) * 1400, 250 + Math.sin(a + 0.45) * 1400);
        x.fill();
      }
    /* the thing in the bay, and whoever it's met */
    const w8 = view.world;
    if (w8.two) {
      const apart = Math.min(150, vw * 0.24);
      thing(t, view.god * 0.86, apart + 20, 0.72, w8.wedding ? 'veil' : '');
      thing(t + 1.7, view.god, 20 - apart * 0.62, 0.86, w8.wedding ? 'hat' : '');
    } else thing(t, view.god, 20, 1);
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
    const berths = w8.ship && !view.alone ? view.booked : null;
    if (berths && view.stage !== 'count') {
      x.save();
      x.translate(0, 292 + Math.sin(t * 1.45) * 1.6);
      pa('M-84 -5H46L83 -15L64 12H-63Z', K);
      li('M-84 -5H46L83 -15L64 12H-63Z', BO, 2);
      bx(-58, -29, 103, 23, BO);
      for (const u of [-36, -8]) {
        bx(u, -43, 13, 15, K);
        bx(u, -41, 13, 4, R);
      }
      berths.forEach((on, i) => {
        el(i * 29 - 35, -17, 8, 8, K);
        if (on) el(i * 29 - 35, -17, 6, 6, '#f5c542');
      });
      li('M-86 16q17-6 34 0t34 0t34 0t34 0t34 0', BO, 1.6);
      x.restore();
    }
    still('town', view.hurt.toFixed(2), all, shake, () => {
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
        const lit = view.hurt < b.n * 1.05;
        for (let j = 0; j < 4; j++)
          for (let k = 0; k < 2; k++)
            if ((j * 3 + k * 5 + ((b.n * 9) | 0)) % 4) {
              const X = b.x + 4 + k * (b.w - 13),
                yy = Y + 9 + j * 17;
              pa(`M${X} ${yy + 9}v-6l2.5-4 2.5 4v6z`, lit ? (b.n > 0.9 ? '#d9382f' : '#e9e0c8') : '#1d1a20');
            }
      }
    });
    if (w8.flood) flood(t, h, w8.flood);
    if (w8.wedding)
      for (let i = -9; i < 9; i++) {
        const X = i * 62,
          sag = (u: number) => 168 + Math.sin((((u % 248) + 248) % 248) / 79) * 26;
        seg(X, sag(X), X + 62, sag(X + 62), K, 2);
        pa(`M${X + 14} ${sag(X + 14)}h30l-15 27z`, i % 2 ? R : BO);
      }
    /* gothic window wall */
    still('window', '', all, shake, () => {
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
      // Worn sill, bolted mullions, and the gull who comes for his cut.
      for (const [a, w] of ar) {
        for (const u of [a - 9, a + w + 9]) {
          li(`M${u} 209v255`, B3, 1.5);
          for (const y of [213, 218, 396, 450]) {
            el(u, y, 3, 3, K);
            el(u - 1, y - 1, 1.3, 1.3, B2);
          }
        }
        for (let i = 0; i < 6; i++) cut(a - 6, 195 + i * 8, a - 4, 146 + i * 6, a + w * 0.23, 78 + i * 4, 1, B3);
      }
      if (vw > 640) gull(-vw * 0.445, 459, 1.03, -0.1);
    });
    if (view.stage !== 'count') {
      if (w8.lodger) washing(t);
      if (w8.packed) boxes();
    }
    /* iron chandelier */
    {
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
    staff(t, shake);
    if (view.visitor) visitor(t);
    if (view.indoor > 0.01) indoors(t, h);
    if (view.stage !== 'count') {
      const r = view.stage == 'morning' || view.party ? Math.sin(t * 50) * (Math.sin(t * 4) > 0.3 ? 2 : 0) : 0;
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
  }
  x.restore();
  if (view.dark > 0.01) {
    x.fillStyle = `rgba(5,4,6,${view.dark * 0.74})`;
    x.fillRect(0, 0, W, view.sh + 2);
  }
  if (view.candle) lastCandle(t, view.candle, shake);
  if (view.stage === 'count') {
    x.save();
    x.translate(W / 2 + shake[0], view.oy + shake[1]);
    x.scale(sc, sc);
    drawCount(t, vw, ($('#hud').offsetHeight - view.oy) / sc, pos().oswin);
    x.restore();
  }
  if (view.flash > 0.01) {
    fx.fillStyle = `rgba(233,224,200,${view.flash})`;
    fx.fillRect(0, 0, W, H);
  }
}
/** The town, a bit less of it every day. */
function flood(t: number, h: number, deep: number): void {
  const y = lerp(468, 385, deep) + Math.sin(t * 0.9) * 2;
  bx(-h, y, 2 * h, 520 - y, '#222a2e');
  x.save();
  x.globalAlpha = 0.5;
  bx(-h, y, 2 * h, 520 - y, hW);
  x.restore();
  let top = `M${-h} ${y}`;
  for (let X = -h; X < h; X += 36) top += `q18 ${-6 - 2 * Math.sin(t * 1.4 + X)} 36 0`;
  li(top, BO, 2.4);
  for (let i = 0; i < 26; i++) {
    const X = ((i * 157 + t * 7) % (2 * h)) - h,
      Y = y + 10 + ((i * 37) % 80);
    cut(X, Y, X + 14, Y - 3, X + 30, Y, 1.5, B2);
  }
  // Things that used to be in the high street.
  const bob = (X: number, i: number, draw: () => void) => {
    x.save();
    x.translate(X, y + 3 + Math.sin(t * 1.2 + i) * 2.4);
    x.rotate(Math.sin(t * 0.8 + i * 2) * 0.12);
    draw();
    x.restore();
  };
  if (deep > 0.2)
    bob(-Math.min(230, vw * 0.2), 0, () => {
      block('M-9 12V-24Q0 -33 9 -24V12Z', R, K, 2.4);
      bx(-6, -17, 12, 3, K);
    });
  if (deep > 0.45)
    bob(Math.min(120, vw * 0.09), 1, () => {
      block('M-30 -8H30Q28 11 17 12H-17Q-28 11 -30 -8Z', BO, K, 2.4);
      el(-12, -14, 7, 8, '#e9e0c8');
      li('M-19 -22q7 -6 14 0M20 -8v-9h-7', K, 2.4);
    });
}
/** The sea, on this side of the glass. */
function indoors(t: number, h: number): void {
  if (calm) t = 0;
  const y = 500 - view.indoor * 250 + Math.sin(t * 1.1) * 3;
  x.save();
  x.globalAlpha = 0.72;
  bx(-h, y, h * 2, 560 - y, '#16343a');
  x.restore();
  let top = `M${-h} ${y}`;
  for (let X = -h; X < h; X += 40) top += `q20 ${-7 - 3 * Math.sin(t * 1.7 + X)} 40 0`;
  li(top, BO, 3);
  for (let i = 0; i < 24; i++) {
    const X = ((i * 157 + t * 12) % (2 * h)) - h,
      Y = y + 12 + ((i * 53) % Math.max(16, 480 - y));
    cut(X, Y, X + 14, Y - 4, X + 32, Y, 1.6, i % 3 ? B2 : BO);
  }
  if (view.indoor < 1.2) return;
  // Customers.
  for (let i = 0; i < 6; i++) {
    const X = ((i * 211 + t * (30 + i * 7)) % (2 * h + 80)) - h - 40,
      Y = y + 70 + ((i * 67) % 250);
    block(`M${X} ${Y}q22 -20 46 0l16 -11v22l-16 -11q-24 20 -46 0z`, i % 2 ? BO : B2, K, 2);
    el(X + 10, Y - 2, 2.4, 2.4, K);
  }
  for (let i = 0; i < 5; i++) {
    const u = (t * 0.3 + i / 5) % 1;
    el(pos().penny + Math.sin(u * 9 + i) * 10, 320 - u * (320 - y), 3 + i, 3 + i, BO);
  }
}
/** All you've got left, on your desk with the lights off. The flame is the price. */
function lastCandle(t: number, c: NonNullable<typeof view.candle>, shake: [number, number]): void {
  if (calm) t = 0;
  x.save();
  x.translate(W / 2 + shake[0], view.oy + shake[1]);
  x.scale(sc, sc);
  const X = vw < 600 ? -74 : 34,
    y = 500 - 74;
  const big = 0.9 + c.flame * 4.2;
  for (const r of [3, 2, 1]) {
    x.globalAlpha = 0.05 + c.flame * 0.05;
    el(X, y - 14 * big, (40 + 46 * big) * (r / 2), (40 + 46 * big) * (r / 2), '#f5c542');
  }
  x.globalAlpha = 1;
  // It leans over and smokes before it goes, the same as the ones in the pit.
  const lean = c.smoke ? Math.sin(t * 11) * 0.3 : Math.sin(t * 3) * 0.03;
  block(`M${X - 34} 500V488H${X + 34}V500Z`, B2, K, 3);
  block(`M${X - 13} 490V${y + 4}Q${X} ${y - 3} ${X + 13} ${y + 4}V490Z`, BO, K, 3);
  li(`M${X - 13} ${y + 14}q-5 14 -2 26M${X} ${y}v-8`, K, 2.4);
  x.save();
  x.translate(X, y - 5);
  x.rotate(lean);
  flame(0, 0, big, t, c.flame > 0.02 ? '#f5c542' : R);
  x.restore();
  if (c.smoke)
    for (let i = 0; i < 7; i++) {
      const u = calm ? i / 7 : (t * 0.8 + i / 7) % 1;
      x.globalAlpha = 0.8 * (1 - u);
      el(X + Math.sin(u * 7 + i) * 22, y - 25 * big - u * 120, 8 + u * 20, 7 + u * 16, B3);
    }
  x.restore();
}
/** Oswin's moved in. He's done his washing. */
function washing(t: number): void {
  const wide = Math.min(118, vw * 0.21),
    a = pos().oswin - wide * 0.9,
    sway = Math.sin(t * 1.1) * 0.05;
  li(`M${a} 196Q${a + wide} 226 ${a + wide * 2} 194`, B2, 2.4);
  const peg = (u: number, draw: () => void) => {
    x.save();
    x.translate(a + wide * 2 * u, 196 + 58 * u * (1 - u));
    x.rotate(sway * (1 + u));
    draw();
    bx(-2, -5, 4, 9, BO);
    x.restore();
  };
  peg(0.2, () => block('M-7 0H7V24L18 34Q14 44 3 38L-7 30Z', BO, K, 2));
  peg(0.45, () => {
    block('M-5 0H5L9 34L0 44L-9 34Z', R, K, 2);
    for (const y of [14, 27]) li(`M0 ${y - 4}v8M-3 ${y}q3 6 6 0`, BO, 1.4);
  });
  peg(0.74, () => {
    block('M-17 0H-6Q0 7 6 0H17V38H-17Z', B2, K, 2);
    li('M-17 13H17M-17 25H17', K, 3);
  });
}
/** The last morning. Everything's in boxes, and the boxes are labelled. */
function boxes(): void {
  const box = (X: number, y: number, w: number, tall: number, label: string) => {
    x.save();
    x.translate(X, y);
    block(`M${-w / 2} 0V${-tall}H${w / 2}V0Z`, B2, K, 3);
    bx(-w / 2, -tall, w, tall, hK);
    bx(-7, -tall, 14, tall, BO);
    bx(-w / 2 + 6, -tall * 0.68, w - 12, 19, BO);
    x.fillStyle = K;
    x.font = '700 15px Grenze,serif';
    x.textAlign = 'center';
    x.fillText(label, 0, -tall * 0.68 + 14, w - 16);
    x.restore();
  };
  const X = vw < 560 ? vw * 0.02 : 36;
  box(X, 500, 92, 60, 'BISCUITS');
  box(X + 6, 440, 74, 44, 'HAROLD');
  if (vw > 760) box(-vw * 0.2, 500, 86, 52, 'INK');
}
/** The thing: pure ink with white engraved ribs. `god` is how far out of the water it is, `at` is where, and `k` how big. */
function thing(t: number, god: number, at: number, k: number, wearing: '' | 'hat' | 'veil' = ''): void {
  const gy = lerp(262, 12, god) + Math.sin(t * 0.6) * 4,
    gx = 0,
    gw = 235,
    mad = clamp(1 - (t - view.sabotagedAt) / 4);
  x.save();
  // Everything is measured from the water line, so a smaller one still sits in the same sea.
  x.translate(at, 276);
  x.scale(k, k);
  x.translate(0, -276);
  x.beginPath();
  x.rect(-2000, -1200, 4000, 1476);
  x.clip();
  for (let i = 0; i < 6; i++) {
    const L = i < 3 ? -1 : 1,
      X = gx + L * (150 + (i % 3) * 66),
      ht = (170 - (i % 3) * 34) * clamp(god * 1.7) * (1 + 0.08 * Math.sin(t + i)),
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
  x.clip(shape(body));
  for (let i = 0; i < 15; i++) {
    const n = 1 - i * 0.055,
      o = i * 13;
    li(
      `M${gx - gw * n} ${345 + o * 0.2}C${gx - gw * n + 6} ${gy + 92 + o} ${gx - 150 * n} ${gy + 8 + o} ${gx - 34 + i * 3} ${gy + 7 + o}`,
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
  const bl = view.stage === 'office' || Math.sin(t * 0.7) > 0.985 || t % 6.3 < 0.13;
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
      dx = (clamp(((mx || W / 2) - W / 2) / sc - at - X, -300, 300) / 300) * er * 0.4,
      dy = (clamp(((my || H) - view.oy) / sc - Y, -300, 300) / 300) * er * 0.35;
    el(X, Y, er + 6, er + 4, K);
    for (let j = 0; j < 10; j++) {
      const a = j * 0.628 + 0.3;
      seg(
        X + Math.cos(a) * (er + 5),
        Y + Math.sin(a) * (er + 3),
        X + Math.cos(a) * (er + 11),
        Y + Math.sin(a) * (er + 9),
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
  if (wearing === 'hat') {
    pa(`M-46 ${gy + 6}H46V${gy - 4}H28V${gy - 58}H-28V${gy - 4}H-46Z`, K);
    li(`M-46 ${gy + 6}H46V${gy - 4}H28V${gy - 58}H-28V${gy - 4}H-46Z`, BO, 2);
    bx(-27, gy - 18, 54, 11, R);
  } else if (wearing === 'veil') {
    pa(
      `M-62 ${gy + 60}Q-58 ${gy - 14} 0 ${gy - 20}Q58 ${gy - 14} 62 ${gy + 60}L44 ${gy + 40}Q34 ${gy + 14} 0 ${gy + 10}Q-34 ${gy + 14} -44 ${gy + 40}Z`,
      BO,
    );
    for (let i = -2; i < 3; i++) el(i * 15, gy - 15 + i * i * 2, 7, 7, i % 2 ? R : '#f4ecd8');
  }
  x.restore();
}
export function magsPortrait(glance: number, talk: number, party = false) {
  const gown = 'M-78 520C-80 436-52 400 0 400s80 36 78 120z';
  pa(gown, K);
  x.save();
  x.clip(shape(gown));
  pa('M-78 520C-80 436-52 400-14 400C-40 430-46 470-44 520z', hB);
  x.restore();
  li('M-77 516C-79 436-50 401-16 400', B2, 2.4);
  for (let i = 0; i < 4; i++) el(0, 440 + i * 19, 3.4, 3.4, B2);
  pa('M-34 404L-40 366L-24 380L-14 364L0 382L14 364L24 380L40 366L34 404Q0 420-34 404z', BO);
  pa('M8 412L14 364L24 380L40 366L34 404z', hK);
  el(0, 412, 8, 9, R);
  el(-2, 409, 2.4, 2.6, '#f3a79c');
  // Three pins hold the whole arrangement together.
  const t = calm ? 0 : Math.floor(clock.now * 12);
  const pin = t % 81;
  const lift =
    party || calm || pin < 63
      ? 0
      : [-0.08, -0.12, 0.04, 0.65, 1.14, 1, 0.96, 0.95, 1, 1, 1, 0.89, 0.6, 0.2, 0.09, 0.05, 0, 0][pin - 63];
  const roll =
    'M-46 329Q-63 325 -55 297C-73 242 -35 218 -35 212Q-49 193 -12 198C12 174 54 195 46 227Q66 249 53 272Q70 293 42 331Z';
  block(roll, BO, K, 3.1);
  x.save();
  x.clip(shape(roll));
  pa('M-49 221Q30 243 46 202L78 335L35 339Z', hK);
  for (let i = 0; i < 13; i++) {
    const b = 195 + i * 8.4;
    cut(-60, b + 43, 17, b + 12, 57, b - 8, i % 4 ? 1.55 : 4.7);
    cut(-63, b + 16, -20, b + 31, 39, b + 6, 1.35);
  }
  pa('M-54 321Q9 263 51 283Q-12 255 -54 321', K);
  x.restore();
  li('M-51 256Q-73 268 -49 289M38 212Q65 212 44 229M-15 196Q-4 176 8 196', K, 2);
  for (let i = 0; i < 3; i++) {
    li(`M${15 + i * 7} 258l${28 + i * 6} ${-28 + i * 8}`, K, 2);
    el(43 + i * 13, 230 + i * 8, 4, 4, R);
  }
  const f = 'M-40 318C-42 296 42 296 40 318C42 350 22 386 0 390C-22 386-42 350-40 318z';
  block(f, '#e9e0c8');
  x.save();
  x.clip(shape(f));
  pa('M14 296C22 330 20 360 4 392H50V296z', hK);
  li('M-30 352q8 8 10 20M-24 350q8 6 10 16M30 350q-8 8-10 20', K, 1.6);
  x.restore();
  for (const side of [-1, 1]) {
    el(side * 39, 349, 5, 8, R);
    cut(side * 38, 349, side * 48, 370, side * 31, 362, 1.2);
    cut(side * 32, 356, side * 24, 357, side * 21, 368, 1.3);
  }
  li('M-1 331L-11 356L4 355', K, 2);
  x.save();
  // Only the rims slide. Eye sockets and brows stay fixed to her face.
  const slip = calm || party ? 0 : Math.min(1, ((pin + 13) % 81) / 61);
  x.translate(0, 2);
  for (const side of [-1, 1]) {
    x.save();
    x.scale(side, 1);
    if (view.stage !== 'office') {
      x.save();
      x.translate(0, slip * 7 * (1 - lift));
      x.rotate(-0.045 * side);
      li('M-1 325L47 308L39 333Q36 347 18 345Q7 345 2 331Z', R2, 7);
      li('M-1 325L47 308L39 333Q36 347 18 345Q7 345 2 331Z', R, 5);
      cut(7, 322, 22, 318, 43, 310, 1.4, BO);
      x.restore();
    }
    pa('M7 328Q14 323 34 322Q32 344 18 342Q11 342 7 328', BO);
    el(19 + side * glance, 332, 3.8, 5, K);
    pa('M6 329L36 323L32 327L8 331Z', K);
    cut(5, 318, 8, 307, 35, 306, 3.5);
    x.restore();
  }
  x.restore();
  cut(-18, 365, -12, 358, -3, 362, 1);
  if (lift && view.stage !== 'office') {
    x.save();
    x.translate(-62 + 13 * lift, 471 - 122 * lift);
    block('M-14 156Q-25 70 -12 20L6 21Q20 58 18 155Z', K, B2);
    block('M-13 34L-17 19L8 18L6 34Z', BO);
    block('M-11 21L-19 2Q-25 -7 -17 -7L-13 -5L-6 -14L9 -26Q16 -26 13 -19L4 -9Q12 -14 12 -6L7 6L4 18Z', BO);
    li('M-14 -5L-7 1M-7 -10L1 -5M-8 12L-3 4', K, 1.6);
    if (lift > 0.2 && lift < 0.8)
      for (let i = 0; i < 3; i++) cut(-22 - i * 4, -4, -34 - i * 4, 4, -32 - i * 4, 42, 2, BO);
    x.restore();
  }
  const m = talk;
  if (party) el(0, 370, 13, 11, K);
  else if (m > 2) el(0, 370, 10, 2 + m, R2);
  else li('M-13 372q13-9 26 0', R2, 4.5);
}
/**
 * Mags, Oswin and PENNY, twelve drawings a second each. They take turns, so no one frame has all three to draw, and each is
 * only as big as they are.
 */
function staff(t: number, shake: [number, number]): void {
  const p = pos();
  STAFF.forEach(({ who, draw, wide, top, foot }, i) => {
    const beat = Math.floor(t * 12 + i / 3);
    const at = {
      x: W / 2 + (p[who] - wide) * sc,
      y: view.oy + top * sc,
      w: wide * 2 * sc,
      h: (foot - top) * sc,
    };
    still(who, `${beat} ${view.stage} ${view.alone} ${view.party}`, at, shake, () => draw(calm ? 0 : beat / 12), true);
  });
}
const tk = (k: Who) => mouth(k) * 7;
const look = (X: number, d: number) => clamp(((mx || W / 2) - W / 2) / sc - X, -200, 200) / d;
function mags(t: number): void {
  const party = view.party;
  if (!view.alone) {
    const X = pos().mags,
      b = Math.sin(t * 1.6) * 2 - (party ? Math.abs(Math.sin(t * 9)) * 22 : 0);
    x.save();
    x.translate(X, b);
    if (party)
      for (const s of [-1, 1]) {
        seg(s * 52, 446, s * 94, 340, K, 27);
        seg(s * 52 - 11, 440, s * 94 - 11, 342, B3, 2);
        el(s * 97, 322, 11, 15, BO);
        for (let i = -1; i < 2; i++) li(`M${s * 97 + i * 6} 314l${i * 5} -18`, BO, 4.5);
      }
    magsPortrait(look(X, 60), tk('mags'), party);
    x.restore();
  }
}
function oswin(t: number): void {
  const party = view.party;
  if (!view.alone) {
    const X = pos().oswin,
      b = Math.sin(t * 2.7 + 1) * 2 - (party ? Math.abs(Math.sin(t * 12)) * 32 : 0);
    x.save();
    x.translate(X, b + 6);
    // Off his chair, and back up again a moment later, pretending he meant it.
    const fell = t - view.fellAt;
    if (fell >= 0 && fell < 2.2) {
      const u = fell < 0.35 ? fell / 0.35 : fell < 1.5 ? 1 : 1 - (fell - 1.5) / 0.7;
      x.translate(u * 46, u * 150);
      x.rotate(u * 1.1);
    }
    if (party) {
      li('M-50 462L-80 372', K, 23);
      li('M-60 462L-89 374', B3, 2);
      el(-82, 356, 10, 13, BO);
      for (let i = -1; i < 2; i++) li(`M${-82 + i * 5} 350l${i * 5} -16`, BO, 4);
    }
    const co = 'M-82 520L-76 446L-56 421L-12 412L43 415L76 434L88 520Z';
    block(co, K, B3);
    li('M-37 423L-64 450L-50 456L-59 465L-19 513M31 424L62 449L47 451L55 464L22 498', B2, 2);
    for (let i = 0; i < 6; i++) cut(36 + i * 6, 433 + i * 3, 51 + i * 5, 453, 65 + i * 5, 513, 1, B3);
    x.save();
    x.clip(shape(co));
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
    x.clip(shape(f));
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
    pa('M-40 344L-29 367L-21 343Q-5 360 11 363L4 351L27 345L41 373L43 348Z', K);
    for (let i = 0; i < 6; i++) cut(-23 + i * 4, 332, -16 + i * 5, 324, 18 + i * 3, 340 + i, 1.5, B2);
    cut(-52, 371, -59, 392, -44, 393, 2);
    cut(54, 376, 69, 388, 42, 395, 2);
    const wide = party ? 3 : 0;
    for (const s of [-1, 1]) {
      el(s * 16, 380, 10 + s * 2 + wide, 12 + s * 2 + wide, '#f4ecd8');
      x.strokeStyle = K;
      x.lineWidth = 2;
      x.stroke();
      el(s * 16 + look(X, 50), 382, 3.6, 4.4, K);
      cut(s * 32, 368, s * 16, 360, s * 9, 356, 4.3);
      cut(s * 28, 392, s * 18, 406, s * 8, 392, 1.6);
    }
    block('M-3 379Q-7 390 -12 396L1 399L4 390', BO, K, 1.8);
    const drop = (t * 0.37) % 1;
    if (!calm && drop < 0.8) el(34, 369 + drop * 40, 2, 4, BO);
    const m = tk('oswin');
    if (party) el(0, 412, 13, 11, K);
    else if (m > 2) el(0, 411, 7, 2 + m * 0.8, K);
    else li('M-7 412q7-5 14 0', K, 3);
    {
      if (view.stage === 'office' && !party) {
        pa('M-68 441L-59 446L-48 440L-40 445L-26 440L-30 495H-64Z', B2);
        li('M-61 454L-58 491M-39 455L-43 482', K, 2);
        el(-30, 469, 11, 10, BO);
        el(-65, 475, 10, 10, BO);
      } else {
        bx(52, 414, 14, 54, BO);
        bx(59, 414, 7, 54, hK);
        pa('M52 414q2 12 0 20q5 2 5-8z', BO);
        flame(59, 414, 1.05, t);
        el(59, 474, 15, 13, '#e9e0c8');
        li('M50 470h16M49 476h16', K, 1.6);
      }
    }
    x.restore();
  }
}
/** A terminal in an iron shrine. */
function penny(t: number): void {
  const party = view.party;
  if (view.stage !== 'count' && view.stage !== 'pier') {
    const X = pos().penny;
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
    el(0, 316, 6, 6, B3);
    bx(-54, 346, 108, 94, K);
    li('M-54 346H54V440H-54z', B2, 2);
    const c = '#e9e0c8',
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
    for (let i = 0; i < 7; i++) {
      bx(-50 + i * 15, 456, 10, 9, i == 3 ? R : B2);
      bx(-50 + i * 15, 471, 10, 9, B2);
    }
    li('M-60 488H60', B2, 2);
    for (const side of [-1, 1]) {
      x.save();
      x.scale(side, 1);
      for (let i = 0; i < 5; i++) cut(0, 281 + i * 6, 44, 299 + i * 6, 60, 346, 1.55, B2);
      for (let i = 0; i < 7; i++) {
        el(61, 354 + i * 20, 3.3, 3.3, B2);
        li(`M59 ${356 + i * 20}l4 -4`, K, 1.2);
      }
      cut(54, 351, 2, 341, 0, 352, 1.4, BO);
      x.restore();
    }
    const receipt = calm ? 0 : Math.min(1, (t % 6) * 1.25) * Math.min(1, (6 - (t % 6)) * 3);
    x.save();
    x.beginPath();
    x.rect(-40, 410, 80, 31);
    x.clip();
    x.translate(0, 440 - Math.round(receipt * 5) * 5);
    pa('M-25 40L-22 1L-17 4L-9 0L-3 4L5 0L12 3L20 0L24 40Z', BO);
    li('M-16 9L15 8M-16 13L9 12M-12 17H9M-17 20H16', K, 1.2);
    x.restore();
    x.restore();
  }
}

/** How far either side of them, and up and down, they ever reach. Oswin needs room to fall off his chair. */
const STAFF = [
  { who: 'mags', draw: mags, wide: 130, top: 130, foot: 530 },
  { who: 'oswin', draw: oswin, wide: 240, top: 240, foot: 620 },
  { who: 'penny', draw: penny, wide: 95, top: 235, foot: 530 },
] as const;

/** Whoever is in the waiting room chair. */
function visitor(t: number): void {
  x.save();
  const { X, size } = SEAT();
  x.translate(X, 500);
  x.scale(size, size);
  drawFace(view.visitor!, {
    t,
    mood: view.visitorMood,
    swell: 1,
    talk: mouth('visitor'),
    look: ((mx || W / 2) - W / 2) / sc,
  });
  x.restore();
}
