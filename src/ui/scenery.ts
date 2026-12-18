/** Scenery always sits behind the trade. Both the pit and the notebook use these blocks. */
import type { StandId } from '../sim/content';
import { x, bx, el, pa, li, cut, block, hK, hB, BO, B2, B3, K, K2, R, R2, OWN } from './ink';

export function backdrop(id: StandId, lit: boolean) {
  const c = lit ? K : B2;
  x.save();
  x.globalAlpha = lit ? 0.23 : 0.39;
  switch (id) {
    case 'harbour':
      pa(
        'M-132 -66V-117L-111 -127L-108 -157L-100 -155L-96 -125L-82 -120L-71 -76L47 -92L90 -144L96 -151L99 -166L105 -151L123 -138L130 -30Z',
        c,
      );
      for (let i = 0; i < 8; i++)
        cut(-112 + i * 15, -153 + i * 5, -60 + i * 21, -163 + i * 5, -2 + i * 21, -152 + i * 5, 2, c);
      break;
    case 'candle':
      for (let i = 0; i < 2; i++) {
        x.save();
        x.translate(-40 + i * 92, 0);
        li('M-39 0V-101Q-40 -143 0 -169Q40 -144 39 -105V0M0 -114V-4M-18 -4V-97L-1 -114L18 -96V-4', c, 3);
        for (let j = 0; j < 3; j++) {
          x.save();
          x.translate(0, -137);
          x.rotate(2.094 * j);
          el(0, -8, 6, 10, c);
          x.restore();
        }
        x.restore();
      }
      break;
    case 'lemon':
      li('M-109 0L-116 -185M111 0L120 -181M-126 -54L-70 -31M-120 -43L-85 -30', c, 6);
      li('M-150 -167Q-49 -147 -26 -174M35 -169Q94 -133 139 -165', c, 2);
      for (const a of [-107, -85, -66, -44, 52, 73, 98, 122]) {
        pa(`M${a} -158l17 2 -12 21Z`, c);
      }
      break;
    case 'miracle':
      for (let i = 0; i < 18; i++) {
        x.save();
        x.translate(50, -57);
        x.rotate(i * 0.349);
        pa('M-2 0L-13 -135L1 -125Z', c);
        x.restore();
      }
      break;
    case 'lifeboat':
      li('M-140 -87Q-26 -92 24 -71L128 -112L135 -147M-100 -110L-112 -180L-52 -104M80 -23L52 -185L111 -49', c, 2);
      pa('M-123 -100L-94 -78L-60 -92L30 -64H117L128 -52H-124ZM54 -176L69 -104L105 -121Z', c);
      break;
    case 'land':
      for (const a of [-101, -34, 34, 101]) {
        x.save();
        x.translate(a, 0);
        li('M-33 -180V-28M-33 -96V-141Q0 -197 33 -141V-116M-33 -129L0 -168L33 -129', c, 3);
        x.restore();
      }
      break;
    case 'auction':
      for (const a of [-62, 64]) {
        x.save();
        x.translate(a, -103);
        x.rotate(a * 0.002);
        bx(-23, -49, 46, 68, c);
        bx(-19, -45, 38, 60, K);
        el(2, -23, 11, 14, c);
        pa('M-17 9Q-12 -15 -4 -14L5 -14L15 10Z', c);
        li('M-25 -51L0 -75L23 -49', c, 2);
        x.restore();
      }
      break;
    case 'machine':
      li('M-117 -3V-150Q-107 -190 -67 -166L65 -157L87 -84V-4M-113 -143L-27 -113L99 -122', c, 8);
      for (const a of [-98, -37, 85]) {
        x.save();
        x.translate(a, a === -37 ? -109 : -41);
        for (let i = 0; i < 10; i++) {
          x.rotate(0.628);
          bx(-5, -33, 10, 18, c);
        }
        el(0, 0, 25, 25, c);
        el(0, 0, 12, 12, K);
        x.restore();
      }
      break;
  }
  x.restore();
}

export function terrace(t: number) {
  x.save();
  x.translate(29, 0);
  // A chimney is all that keeps the washing out of the bay.
  block('M0 -1L-3 -77L-8 -82L21 -121L49 -78L44 -76L47 0Z', B2);
  pa('M2 -84L19 -111L29 -74L31 -1H4Z', hK);
  block('M39 0L35 -96L60 -134L75 -126L80 -149L89 -148L87 -109L99 -92L96 0Z', BO);
  block('M25 -89L57 -143L66 -141L104 -91L100 -84L61 -131L33 -85Z', K, BO, 1.5);
  pa('M66 -124L95 -88L96 0L77 0Z', hK);
  li('M79 -147l12 1M66 -116l-13 1M45 -97l8 -2M72 -56h11M9 -34l10 1M47 -51l9 -2', K, 2);
  for (const [a, b] of [
    [11, -76],
    [18, -35],
    [53, -97],
    [70, -92],
    [70, -48],
  ]) {
    x.save();
    x.translate(a, b);
    x.rotate(a < 40 ? -0.05 : 0.062);
    bx(-6, -4, 13, 22, K);
    bx(-7, 16, 16, 3, K);
    li('M0 -3V14M-6 4H6', B2, 1.6);
    x.restore();
  }
  bx(48, -38, 17, 37, K);
  el(61, -20, 1.6, 1.6, BO);
  li('M-7 -92Q47 -26 101 -83', K, 1.7);
  for (const [a, b] of [
    [23, -66],
    [33, -62],
    [79, -68],
  ]) {
    x.save();
    x.translate(a, b);
    x.rotate(0.2 * Math.sin(t * 2 + a));
    block('M-6 -1L7 0L8 13L2 12L0 6L-2 14L-7 13Z', BO, K, 1.3);
    x.restore();
  }
  // A chap in an upstairs window, determined to get some use out of it.
  el(53, -90, 4.6, 6, BO);
  el(50, -91, 1, 1, K);
  pa('M44 -95L48 -101L58 -100L62 -94Z', K);
  li('M52 -85L42 -86L17 -111Q4 -110 -1 -40', K, 1.8);
  el(0, -38, 3, 4, R);
  x.restore();
}

export function gutter(now: number, spent: number) {
  const size = Math.min(1, 0.15 + now / 120 + spent * 0.04);
  x.save();
  x.translate(40, -3);
  x.scale(size, 1);
  block('M-64 2L-56 -7L-37 -6Q-23 -19 -7 -12L28 -14Q39 -19 49 -9L80 -4L85 2Z', BO, K, 1.3);
  cut(-45, -4, -10, -14, 12, -8, 2, B3);
  x.restore();
  for (const [a, b] of [
    [-9, -12],
    [-2, -19],
    [99, -15],
  ]) {
    li(`M${a} ${b}l15 5`, BO, 3);
    el(a, b, 3, 3, K);
  }
}

export function fund(label: string) {
  x.save();
  x.translate(-92, -25);
  x.rotate(-0.09);
  block('M-26 -13L-14 -22L28 -19L32 -9L29 24L-24 23Z', B2);
  li('M-23 -14L32 -12M-6 -18H10', K, 2.4);
  pa('M-22 -9L25 -10L26 20L-23 18Z', BO);
  x.font = '700 14px Grenze,serif';
  x.fillStyle = K;
  x.textAlign = 'center';
  label.split(' ').forEach((s, i) => x.fillText(s, 1, 3 + i * 13, 45));
  x.restore();
  block('M78 -9Q84 -22 99 -16L105 -10L99 -6Q86 0 78 -9Z', OWN.pip);
  pa('M91 -15Q89 -29 108 -25Q103 -16 91 -15', B2);
  x.save();
  x.translate(-80, -99);
  x.rotate(-0.16);
  block('M-30 -20L25 -23L30 14L-24 18Z', BO);
  for (let i = 0; i < 2; i++) {
    x.translate(0, 13);
    li('M-18 -20H9M-15 -15L2 -16', B3, 2);
    li('M-22 -13L18 -25', R, 3);
  }
  x.restore();
}

export function curtains() {
  for (const side of [-1, 1]) {
    x.save();
    x.scale(side, 1);
    block('M81 -180H136L127 0L98 -3Q109 -40 107 -70Q97 -83 81 -180Z', R, K, 2);
    for (let i = 0; i < 4; i++) cut(90 + i * 10, -174, 110 + i * 8, -75, 119 - i * 4, -53, 5, R2);
    pa('M111 -60L124 -65L129 -4L114 -18Z', hB);
    li('M108 -64L128 -72M95 -181L107 -159L84 -125', BO, 2);
    el(107, -158, 9, 9, K);
    el(107, -158, 5, 5, B2);
    el(107, -158, 2, 2, K);
    x.restore();
  }
}

export function counter(w: number) {
  for (let i = 0; i < 7; i++) cut(-w + 4, 3 + i * 7, -32, 5 + i * 5, w - 3 - i * 4, 6 + i * 6, 1.3, B3);
  for (const a of [-1, 1]) {
    x.save();
    x.scale(a, 1);
    x.translate(w - 14, 12);
    pa('M-10 -8H10V36L-4 32Z', K2);
    el(0, 0, 4.8, 4.2, B2);
    li('M-3 2L2 -2', K, 1.4);
    x.restore();
  }
}

/** A pair of carved scrolls in the unused margins of a wide trading floor. */
export function margin(w: number, h: number, space: number) {
  if (space < 75) return;
  const z = Math.min((space - 22) / 171, (h - 150) / 506);
  if (z <= 0) return;
  for (const side of [1, -1]) {
    x.save();
    x.translate(side === 1 ? 0 : w, h - 6);
    x.scale(z * side, z);
    x.globalAlpha = 0.42;
    li('M12 0L11 -474L22 -486L16 -499M17 -10L16 -432', B3, 1.6);
    pa('M13 -513l8 13-8 11-7 -10Z', B3);
    for (let i = 0; i < 13; i++) cut(17, -240 - i * 10, 34 + i * 8, -282 - i * 9, 6, -420 - i * 4, 1.4, B3);
    // A rolled tip, and the wake it leaves in the ink.
    const curl =
      'M17 -10C134 -177 5 -201 42 -308C63 -377 170 -365 150 -281C141 -243 92 -248 99 -285C104 -303 126 -301 121 -284C141 -303 98 -348 78 -292C55 -231 193 -124 62 -1Z';
    block(curl, K2, B3, 2);
    for (let i = 0; i < 9; i++) {
      cut(23 + i * 6, -12, 137 + i * 7, -163, 50 + i * 3, -245, 1.3, B3);
      cut(48 + i * 2, -285, 60 + i * 3, -385 + i * 5, 140, -319, 1.4, B3);
    }
    for (let i = 0; i < 10; i++) {
      const u = 0.055 + i * 0.073,
        v = 1 - u;
      const a = 62 * v ** 3 + 3 * 193 * v * v * u + 3 * 55 * v * u * u + 78 * u ** 3,
        b = -(v ** 3) - 3 * 124 * v * v * u - 3 * 231 * v * u * u - 292 * u ** 3;
      el(a, b, 10 - i * 0.6, 8 - i * 0.4, B3);
      el(a - 1, b, 7 - i * 0.48, 5 - i * 0.3, K);
    }
    for (let i = 0; i < 13; i++) cut(1, -1 - i * 3, 48, -8 - i * 5, 100 + ((i * 27) % 68), -i * 3, 2, B3);
    x.restore();
  }
}
