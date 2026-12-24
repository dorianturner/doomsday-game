/** Scenery always sits behind the trade. Both the pit and the notebook use these blocks. */
import { stamp, x, el, pa, li, block, BO, B2, K, OWN } from './ink';

export const terrace = () => stamp('terrace', [18, -140, 126, 6], drawTerrace);
function drawTerrace() {
  block('M32 0V-78L69 -123L112 -81V0Z', BO);
  pa('M22 -74L67 -132H74L121 -78L114 -72L69 -117L29 -70Z', K);
  for (const a of [45, 81]) {
    pa(`M${a} -75h15v23h-15Z`, K);
    li(`M${a + 7} -74v21m-7 -10h14`, BO, 1);
  }
  pa('M61 0V-32H80V0Z', K);
  el(76, -17, 1.5, 1.5, BO);
}

export const fund = (label: string) => stamp('fund ' + label, [-130, -60, 116, 10], () => drawFund(label));
function drawFund(label: string) {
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
}
