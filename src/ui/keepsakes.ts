/** The eight things worth saving, for any canvas marked `data-thing`. */
import { B2, BO, K, R, SOON, block, bx, cut, drawOn, el, flame, hK, li, pa, x } from './ink';
import { cat } from './pit-scene';

const label = (words: string): void => {
  bx(-25, -34, 50, 17, BO);
  x.fillStyle = K;
  x.font = '700 14px Grenze,serif';
  x.textAlign = 'center';
  x.fillText(words, 0, -21, 46);
};
/** 0,0 is what it's standing on. About 90 wide and 80 tall. */
const THINGS: Record<string, () => void> = {
  kettle() {
    li('M-20 -46Q0 -84 20 -46', BO, 9);
    li('M-20 -46Q0 -84 20 -46', K, 4);
    block('M22 -26Q40 -30 42 -50L50 -48Q48 -16 24 -10Z', BO, K, 3);
    block('M-30 0Q-36 -44 0 -48Q36 -44 30 0Z', BO, K, 3);
    pa('M4 -46Q34 -40 28 -2H8Z', hK);
    el(0, -51, 5, 5, R);
  },
  pillow() {
    block('M-40 -46Q0 -58 40 -46Q50 -24 40 -2Q0 8 -40 -2Q-50 -24 -40 -46Z', BO, K, 3);
    for (let i = 0; i < 4; i++) cut(-30 + i * 16, -44, -34 + i * 20, -24, -30 + i * 16, -4, 1.6, B2);
    li('M-10 -26q10 6 20 0', K, 2.4);
  },
  ledger() {
    block('M-32 0V-62H28L34 -56V4H-26Z', BO, K, 3);
    block('M-34 0V-64H28V0Z', R, K, 3);
    bx(-22, -52, 38, 18, BO);
    li('M-16 -46h26M-16 -40h18', K, 2);
    li('M-26 -64V0', K, 3);
  },
  biscuits() {
    block('M-34 0V-50H34V0Z', B2, K, 3);
    bx(-34, -50, 68, 50, hK);
    label('BISCUITS');
    for (const [X, y] of [
      [-16, -58],
      [8, -60],
      [24, -55],
    ]) {
      el(X, y, 12, 9, K);
      el(X, y, 10, 7, BO);
      el(X - 3, y, 1.4, 1.4, K);
      el(X + 3, y - 2, 1.4, 1.4, K);
    }
  },
  harold() {
    block('M-26 0Q-38 -34 -16 -48H16Q38 -34 26 0Z', B2, K, 3);
    bx(-20, -58, 40, 10, BO, 3);
    li('M-20 -58h40v10h-40z', K, 3);
    label('HAROLD');
  },
  cat() {
    x.save();
    x.translate(0, 0);
    x.scale(1.3, 1.3);
    cat(0, 0, 0, false);
    x.restore();
  },
  typewriter() {
    bx(-20, -72, 40, 30, BO);
    li('M-14 -64h26M-14 -57h20', K, 2);
    bx(-42, -46, 84, 11, K, 5);
    li('M-42 -46h84', B2, 2);
    block('M-32 -36H32L42 0H-42Z', R, K, 3);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) el(-24 + i * 9.6 - r * 2, -24 + r * 12, 3.4, 3.4, BO);
  },
  candle() {
    block('M-24 0V-7H24V0Z', B2, K, 3);
    block('M-9 -7V-40Q0 -45 9 -40V-7Z', BO, K, 3);
    flame(0, -43, 1, 0, SOON);
  },
};
export function drawKeepsakes(): void {
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-thing]').forEach((cv) => {
    const { clientWidth: w, clientHeight: h } = cv;
    if (!w || !h) return;
    drawOn(cv, w, h, () => {
      const k = Math.min(w / 104, h / 92);
      x.translate(w / 2, h - 8 * k);
      x.scale(k, k);
      THINGS[cv.dataset.thing!]();
    });
  });
}
