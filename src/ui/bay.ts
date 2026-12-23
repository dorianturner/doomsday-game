/** The cover and the Argus use the same engraved plate. The type stays in HTML. */
import { x, bx, el, pa, li, cut, block, BO, B2, B3, K, R, hK } from './ink';
import { fromBehind } from './farewell';
import { calm } from './dom';

export function gull(a: number, b: number, size: number, tilt: number) {
  x.save();
  x.translate(a, b);
  x.scale(size, size);
  x.rotate(tilt);
  block('M-23 -3L-9 -5Q1 -4 2 -11C4 -21 16 -18 15 -9Q12 8 -8 4L-17 0L-25 0Z', BO, K, 1.6);
  pa('M-20 -3Q0 -6 3 -1L-14 0Z M14 -12l12 5-13 -1Z', K);
  el(10, -13, 1.7, 1.9, K);
  li('M-1 5l-2 6h5M4 4v6h4', K, 1.5);
  x.restore();
}

function curl(t: number, side: number) {
  x.save();
  x.scale(side, 1);
  x.translate(79, 34);
  x.rotate(Math.sin(t * 1.3 + side) * 0.032);
  x.scale(side < 0 ? 0.82 : 1, side < 0 ? 0.78 : 1);
  const arm =
    'M-5 15C55 -53 127 -18 93 -118C62 -222 163 -250 177 -175C181 -149 158 -130 143 -148C132 -166 155 -180 154 -162C177 -181 134 -212 120 -179C100 -135 211 -79 112 26Z';
  block(arm, K, BO, 3);
  pa(
    'M14 -1C67 -32 113 -40 96 -117C122 -37 78 -24 54 -8L16 3Z M104 -186C119 -225 165 -208 172 -183Q136 -226 104 -186Z',
    BO,
  );
  for (let i = 0; i < 7; i++) {
    cut(119 - i * 6, 4, 175 - i * 5, -41, 126 - i * 3, -137, 1 + i * 0.16, i % 3 === 0 ? BO : B3);
    cut(102 + i, -126, 76 + i * 3, -180, 133, -207 + i, 1, BO);
  }
  // Follow the first cubic of the arm so the suckers stay on the flesh.
  for (let i = 0; i < 13; i++) {
    const u = 0.19 + i * 0.062,
      v = 1 - u;
    const a = -5 * v ** 3 + 3 * 55 * v * v * u + 3 * 127 * v * u * u + 93 * u ** 3 + 5,
      b = 15 * v ** 3 - 3 * 53 * v * v * u - 3 * 18 * v * u * u - 118 * u ** 3 + 2,
      r = 6.5 - 3 * u;
    el(a, b, r + 1, r * 0.77 + 1, K);
    el(a, b, r, r * 0.77, BO);
    el(a + 0.6, b, r * 0.58, r * 0.39, K);
  }
  x.restore();
}

function eye(a: number, b: number, r: number, t: number, angle: number) {
  x.save();
  x.translate(a, b);
  x.rotate(angle);
  x.scale(r / 42, r / 42);
  const blink = calm ? 0 : Math.max(0, 1 - Math.abs(((t + angle + 8) % 6) - 3) * 8);
  for (let i = 0; i < 5; i++) {
    cut(-56 - i * 4, 6, -9, -65 - i * 8, 50 + i * 4, -4, 1 + i * 0.3, BO);
    cut(-47 - i, 11, 3, 56 + i * 7, 55 + i * 3, -8, 1.7, BO);
  }
  for (let i = -5; i <= 5; i++)
    cut(i * 8, -27 + i * i * 0.55, i * 9, -32 + i * i * 0.5, i * 11, -44 + i * i * 0.63, 2, BO);
  x.scale(1, 1 - blink * 0.96);
  pa('M-48 4Q-7 -47 47 -3C21 26 -12 36 -48 4Z', BO);
  const dx = calm ? -5 : t % 7 > 5 ? 9 : -6;
  el(dx, 0, 17, 21, R);
  el(dx - 2, 0, 8, 21, K);
  el(dx + 6, -10, 4, 4, BO);
  x.restore();
}

export function beast(t: number) {
  curl(t, -1);
  curl(t, 1);
  x.save();
  x.translate(0, Math.sin(t * 1.6) * 2);
  const mantle = 'M-133 30C-100 -32 -147 -137 -52 -178Q-9 -196 36 -178C106 -157 93 -82 137 22Z';
  block(mantle, K, BO, 3);
  for (let i = 0; i < 23; i++) {
    cut(-123 + i * 3, 10, -135 + i * 2, -146, -39 + i, -179 + i * 2, i % 4 ? 1.2 : 3.4, i % 5 ? BO : B3);
    cut(120 - i * 2, 8, 102 - i * 2, -142, 38 - i, -175 + i, 1.1, BO);
  }
  for (let i = -4; i <= 4; i++) {
    const a = i * 14,
      b = -171 + i * i * 1.6;
    pa(`M${a - 7} ${b}l${i * 3 - 8} ${-28 + ((i * i) % 11)}l${20 + i} 34z`, K);
  }
  eye(-9, -115, 49, t, -0.14);
  eye(-69, -59, 22, t, 0.36);
  eye(55, -81, 24, t, -0.47);
  eye(13, -32, 31, t, 0.19);
  for (let i = 0; i < 28; i++) {
    const a = 35 + Math.sin(i * 27) * 40,
      b = -157 + ((i * 37) % 148);
    if ((b < -140 && a < 40) || (b > -91 && b < -65 && a < 16) || (b > -34 && a > 63)) el(a, b, (i % 3) + 0.7, 1.3, B2);
  }
  x.restore();
}

function lighthouse() {
  x.save();
  x.rotate(0.15);
  pa('M-64 14L-34 -9L-23 -11L-12 -110H12L26 -16L42 -6L68 14Z', K);
  pa('M-20 -9L-10 -109H6L3 -13Z', BO);
  pa('M-14 -80L9 -94V-75L-16 -61Z M-18 -46L8 -56L8 -37L-20 -26Z', R);
  pa('M-11 -111L4 -111L1 -11L-14 -11Z', hK);
  bx(-18, -119, 36, 10, K);
  bx(-12, -143, 24, 25, K);
  bx(-9, -139, 13, 17, BO);
  li('M-4 -139v19M-23 -112v-16h46v16M0 -144v-24', K, 2);
  pa('M-18 -142L-1 -157L19 -142Z M1 -167l23 6-23 3Z', K);
  for (let i = -1; i <= 1; i++) cut(-16, -130 + i * 3, -47, -129 + i * 10, -85, -129 + i * 22, 2, K);
  x.restore();
}

/** Origin is the water line below the beast. */
export function broadside(t: number, paper = false) {
  if (calm || paper) t = 0;
  t = Math.floor(t * 12) / 12;
  bx(-1500, -1200, 3000, 2400, BO);
  x.save();
  x.translate(12, -85);
  el(0, 0, 182, 182, R);
  for (let i = 0; i < 69; i++) {
    x.rotate((Math.PI * 2) / 69);
    const len = 182 + ((i * 53) % 51);
    cut(0, 160, 2, 174, 0, len, i % 3 === 0 ? 3.5 : 1.4, R);
  }
  x.restore();
  for (let i = 0; i < 30; i++) {
    const y = -188 + i * 6;
    cut(-173 - ((i * 89) % 210), y, -70, y - 3, 60 + i * 3, y, 1.4, BO);
    cut(168 + i * 4, y, 122, y + 2, 76, y, 1, BO);
  }
  for (const [a, b, k] of [
    [-232, -181, 0.65],
    [226, -75, 0.9],
    [288, -105, 0.48],
  ]) {
    x.save();
    x.translate(a, b);
    x.scale(k, k);
    pa('M-97 1Q-86 -7 -46 -10Q-40 -25 -12 -22C-5 -54 50 -50 50 -23Q73 -23 81 -8L132 -2Z', K);
    pa('M-84 6L102 3L75 7L-28 9Z M-63 13L59 11L29 14Z', K);
    for (let j = 0; j < 4; j++) cut(-5 + j * 5, -25, 6 + j * 3, -53, 44, -30 + j * 2, 1.3, BO);
    x.restore();
  }
  for (let i = 0; i < 9; i++) {
    const a = -277 + ((i * 97) % 205),
      b = -230 + ((i * 39) % 96);
    x.save();
    x.translate(a, b);
    x.rotate(0.28 * Math.sin(i * 67 + t * 0.6));
    x.scale(0.5 + (i % 3) * 0.28, 0.66);
    pa('M-18 -7Q-4 -8 0 0Q11 -15 21 -11Q10 -10 0 7Q-6 -4 -18 -7Z', K);
    x.restore();
  }
  beast(t);
  x.save();
  x.translate(-202, 1);
  x.scale(0.7, 0.7);
  lighthouse();
  x.restore();
  // Whitecaps, with the sea cut out from a solid slab of ink.
  pa('M-1500 0H-176Q-126 -9 -83 -1L-46 -5L-18 -1L22 -7L61 -2L119 -6L154 0H1500V1200H-1500Z', K);
  for (let i = 0; i < 91; i++) {
    const a = ((i * 157) % 740) - 390 + 5 * Math.sin(t + i),
      b = (i * 29) % 107;
    cut(a, b, a + 20, b - 4, a + 26 + ((i * 19) % 62), b - 2, i % 5 === 0 ? 3 : 1.3, i % 3 ? BO : B3);
  }
  steamer(t);
  for (let i = 0; i < 8; i++) cut(-113 + i * 5, 41 + i * 5, -47, 30 + i * 6, 47 - i * 8, 40 + i * 5, 1.8, BO);
  gull(113, 19, 0.8, -0.11);
}

/** The title. Once a story's finished the ship has gone, and whoever stayed is still stood there looking. */
export function cover(t: number, stayed: string[] | null = null) {
  if (calm) t = 0;
  t = Math.floor(t * 12) / 12;
  const rise = Math.max(0, Math.sin(t * 0.85));
  if (rise > 0) {
    x.save();
    x.beginPath();
    x.rect(0, -260, 260, 260);
    x.clip();
    x.translate(-56, 158 * (1 - rise));
    x.scale(0.83, 0.83);
    curl(t, 1);
    x.restore();
  }
  pa('M-4000 0H-110L-32 -3L60 1L152 -4L241 0H4000V3000H-4000Z', K);
  if (stayed) jetty(stayed);
  else steamer(t);
  for (let i = 0; i < 13; i++) {
    const a = -175 + ((i * 71) % 282) + Math.sin(t + i) * 3,
      b = 16 + i * 4;
    cut(a, b, a + 22, b - 3, a + 28 + ((i * 37) % 45), b - 1, i % 4 ? 1.3 : 3, BO);
  }
}

function jetty(stayed: string[]) {
  const gap = Math.min(27, 190 / stayed.length);
  const X = (i: number) => -44 + (i - (stayed.length - 1) / 2) * gap;
  stayed.forEach((who, i) => fromBehind(who, X(i), 40, 0.27));
  block(`M${X(0) - 26} 37H${X(stayed.length - 1) + 26}V46H${X(0) - 26}Z`, BO, K, 3);
  for (let i = 0; i < stayed.length; i += 2) bx(X(i) - 3, 46, 6, 30, BO);
}

function steamer(t: number) {
  x.save();
  x.translate(-32, 24 + 2 * Math.sin(t * 1.7));
  x.rotate(-0.12 + 0.045 * Math.sin(t * 1.7));
  block('M-66 -3L74 -8L56 12L-48 14Z', BO, K, 3);
  pa('M-56 6L68 1L56 11L-49 14Z', R);
  block('M-41 -4L-45 -21L32 -23L46 -7Z', BO);
  for (let j = 0; j < 6; j++) bx(-37 + j * 12, -18, 7, 7, K);
  for (const a of [-29, -6]) {
    bx(a, -41, 13, 19, K);
    bx(a, -37, 13, 5, BO);
    pa(`M${a} -44q-23 0-42 -16q32 5 42 16Z`, B2);
  }
  li('M25 -20L23 -63M-48 -6L23 -57L66 -6', K, 2);
  pa('M22 -63l-24 6 24 6Z', R);
  x.restore();
}
