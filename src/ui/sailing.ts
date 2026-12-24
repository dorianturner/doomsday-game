/** The last ship out, for anywhere it's drawn small. */
import { calm } from './dom';
import { drawFace } from './faces';
import { B3, BO, K, R, block, bx, el, li, pa, x } from './ink';

const face = (who: string, t: number, X: number, y: number, k: number, mood: number, tilt = 0): void => {
  x.save();
  x.translate(X, y);
  x.rotate(tilt);
  x.scale(k, k);
  drawFace(who, { t, mood, swell: 1, talk: 0, look: -120 });
  x.restore();
};
export const sign = (words: string, X: number, y: number, w: number): void => {
  bx(X - w / 2, y - 11, w, 21, BO);
  li(`M${X - w / 2} ${y - 11}h${w}v21h${-w}z`, K, 2);
  x.fillStyle = K;
  x.font = '700 16px Grenze,serif';
  x.textAlign = 'center';
  x.fillText(words, X, y + 5, w - 8);
};

export function ship(t: number, sailed: string[], smoke: boolean): void {
  block('M-96 -58L-90 -106H66L82 -58Z', BO, K, 3);
  for (let i = 0; i < 5; i++) bx(-76 + i * 29, -92, 14, 14, K);
  for (const X of [-56, 6]) {
    block(`M${X} -104V-168H${X + 28}V-104Z`, K, BO, 2);
    bx(X + 1, -154, 26, 12, R);
    for (let i = 0; smoke && i < 4; i++) {
      const u = calm ? i / 4 : (t * 0.35 + i / 4) % 1;
      x.globalAlpha = 1 - u;
      el(X + 14 - u * 78, -176 - u * 46, 7 + u * 15, 6 + u * 10, B3);
      x.globalAlpha = 1;
    }
  }
  sailed.forEach((who, i) => face(who, t, 96 - i * 62, -48, 0.52, 0.85));
  block('M-158 -54H176L142 22H-132Z', BO, K, 3.4);
  pa('M-141 -18H160L142 22H-132Z', R);
  li('M-150 -38H168', K, 2);
  sign('GRIMBLE', -84, -36, 66);
}
