/** The side of the last ship, close up, with three portholes to fill. Reads `view.pier` and knows no rules. Same scale as the office. */
import { calm, clamp } from './dom';
import { drawFace } from './faces';
import { B2, B3, BO, K, K2, K3, R, SOON, bx, chip, cut, el, hB, hK, hS, hW, li, pa, write, x } from './ink';
import type { Pier } from './view';

/** Seconds each. */
export const BOARDING = 1.5;
const CRATE = 452;
/** How many chips the fare looks like. It's only a picture: the price is on the button. */
const PILE = 18;

function porthole(X: number, y: number, r: number, t: number, who: string | undefined, lit: number): void {
  el(X, y, r + 10, r + 10, K);
  el(X, y, r + 6, r + 6, B2);
  el(X, y, r, r, who ? SOON : K2);
  x.save();
  x.beginPath();
  x.arc(X, y, r, 0, 7);
  x.clip();
  if (who) {
    const k = r / 58;
    // They come up to the glass once the light's on.
    x.translate(X, y + 96 * k + (1 - lit) * r * 2);
    x.scale(k, k);
    drawFace(who, { t, mood: 0.85, swell: 1, talk: 0, look: 0 });
  } else bx(X - r, y - r, r * 2, r * 2, hB);
  x.restore();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.2;
    el(X + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5), 2, 2, K);
  }
  if (!who || lit >= 1) return;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      b = r + 16 + lit * 30;
    li(
      `M${X + Math.cos(a) * b} ${y + Math.sin(a) * b}L${X + Math.cos(a) * (b + 14)} ${y + Math.sin(a) * (b + 14)}`,
      SOON,
      4,
    );
  }
}

/** Up they go. Everybody else has been given a suitcase. */
function gangplank(t: number, vw: number, p: Pier, gap: number): void {
  const door = gap * 0.5,
    from = -gap * 0.35;
  bx(door - 27, 158, 54, 104, K);
  li(`M${door - 27} 262V158H${door + 27}V262`, B2, 4);
  pa(`M${door - 25} 256H${door + 25}L${from + 46} 432H${from - 46}Z`, B2);
  li(`M${door - 25} 256L${from - 46} 432M${door + 25} 256L${from + 46} 432`, K, 5);
  for (let i = 1; i < 7; i++) {
    const u = i / 7,
      X = from + (door - from) * u,
      y = 432 - 176 * u;
    li(`M${X - 44 + u * 18} ${y}H${X + 44 - u * 18}`, K, 3);
  }
  const { since, left } = p.boarding!;
  const bag = (X: number, y: number, k: number, colour: string): void => {
    li(`M${X - 9 * k} ${y - 34 * k}q0 ${-14 * k} ${9 * k} ${-14 * k}t${9 * k} ${14 * k}`, K, 5 * k);
    pa(`M${X - 26 * k} ${y - 34 * k}H${X + 26 * k}V${y}H${X - 26 * k}Z`, colour);
    li(
      `M${X - 26 * k} ${y - 34 * k}H${X + 26 * k}V${y}H${X - 26 * k}ZM${X - 26 * k} ${y - 18 * k}H${X + 26 * k}`,
      K,
      3,
    );
  };
  p.aboard.forEach(({ face }, i) => {
    const u = (t - since - i * BOARDING) / BOARDING;
    if (u < 0 || u > 0.94) return;
    const k = 0.95 - u * 0.42,
      X = from + (door - from) * u,
      y = 486 - 226 * u - (calm ? 0 : Math.abs(Math.sin(t * 9)) * 7);
    x.save();
    x.beginPath();
    x.rect(-vw, 160, vw * 2, 400);
    x.clip();
    x.translate(X, y);
    x.scale(k, k);
    drawFace(face, { t, mood: 0.8, swell: 1, talk: 0, look: 60 });
    x.restore();
  });
  const size = vw < 560 ? 0.85 : 1.2;
  left.forEach((who, i) => {
    const X = (i % 2 ? -1 : 1) * Math.min(300, vw * 0.33) + (i === 2 ? -110 : 0);
    x.save();
    x.translate(X, 506);
    x.scale(size, size);
    drawFace(who, { t, mood: 0.1, swell: 1, talk: 0, look: -X });
    x.restore();
    bag(X - 40 * size, 506, 0.9 * size, R);
    bag(X + 42 * size, 510, 1.1 * size, BO);
  });
}

export function drawPier(t: number, vw: number, p: Pier): void {
  if (calm) t = 0;
  const h = vw / 2 + 30;
  bx(-h, -500, h * 2, 1000, K3);
  bx(-h, -500, h * 2, 800, hS);
  const rock = Math.sin(t * 1.1) * 2.5;
  x.save();
  x.translate(0, rock);
  const wide = h + 60;
  bx(-wide, 26, wide * 2, 260, BO);
  bx(-wide, 26, wide * 2, 26, hK);
  bx(-wide, 232, wide * 2, 60, R);
  li(`M${-wide} 26H${wide}M${-wide} 206H${wide}M${-wide} 232H${wide}`, K, 4);
  // The rail, and the seams.
  li(`M${-wide} -8H${wide}`, BO, 4);
  for (let X = -Math.ceil(wide / 60) * 60; X < wide; X += 60) {
    li(`M${X} -8V26`, BO, 3);
    for (let y = 40; y < 200; y += 40) el(X, y, 2.2, 2.2, B3);
  }
  const gap = Math.min(170, vw * 0.31),
    r = Math.min(50, gap * 0.36);
  for (let i = 0; i < 3; i++) {
    const X = (i - 1) * gap,
      up = p.boarding ? (t - p.boarding.since) / BOARDING - i : 1,
      who = up < 1 ? undefined : p.aboard[i];
    const lit = !who
      ? 1
      : p.boarding
        ? clamp((up - 1) * 3)
        : i < p.aboard.length - 1 || calm
          ? 1
          : clamp((t - p.litAt) / 0.7);
    porthole(X, 116, r, t, who?.face, lit);
    if (who) write(who.name, X, 116 - r - 17, 24);
  }
  x.restore();
  bx(-h, 276, h * 2, 90, '#222a2e');
  bx(-h, 276, h * 2, 90, hW);
  for (let i = 0; i < 22; i++) {
    const X = ((i * 157 + t * 9) % (h * 2)) - h,
      y = 284 + ((i * 23) % 62);
    cut(X, y, X + 16, y - 4, X + 34, y, 1.8, BO);
  }
  // Each light on the water is somebody who's going.
  p.aboard.forEach((_, i) => {
    if (p.boarding && t < p.boarding.since + (i + 1) * BOARDING) return;
    for (let j = 0; j < 6; j++) {
      const w = 34 - j * 4;
      bx((i - 1) * gap - w / 2 + Math.sin(t * 2 + j) * 5, 284 + j * 9, w, 3, SOON);
    }
  });
  bx(-h, 346, h * 2, 200, B3);
  bx(-h, 346, h * 2, 200, hK);
  li(`M${-h} 346H${h}`, K, 6);
  for (let X = -Math.ceil(h / 74) * 74; X < h; X += 74) li(`M${X} 349L${X * 1.4} 500`, K, 3);
  if (p.boarding) return gangplank(t, vw, p, gap);
  // The purser's crate, and your money on it.
  pa(`M-62 500V${CRATE}H62V500Z`, B2);
  bx(-62, CRATE, 124, 50, hK);
  li(`M-62 500V${CRATE}H62V500M-62 ${CRATE + 22}H62`, K, 4);
  const n = Math.round(p.paid * PILE);
  for (let i = 0; i < n; i++) chip(((i % 3) - 1) * 34, CRATE - 5 - Math.floor(i / 3) * 9, 17, 7, i % 4 === 3);
  if (p.holding && !calm)
    for (let i = 0; i < 4; i++) {
      const u = (t * 2.6 + i / 4) % 1;
      const top = CRATE - 12 - Math.floor(n / 3) * 9;
      chip(((i % 3) - 1) * 34 * u, 520 + (top - 520) * u - Math.sin(u * Math.PI) * 70, 17, 7);
    }
}
