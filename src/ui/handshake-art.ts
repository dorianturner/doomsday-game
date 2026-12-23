/** What's on the desk while you shake on it. The same props as the pit, close enough to touch. */
import { MISSIONS, plateValue, TUNING } from '../sim/content';
import { HOLD, LEAD, pointing, type Toy } from '../sim/handshake';
import { calm, clamp } from './dom';
import { B3, BO, GAIN, K, LOSS, OWN, R, SOON, bx, chip, drawOn, li, pa, write, x } from './ink';
import { cat } from './pit-scene';
import { flag, plate, pupil, sign } from './visitors';

const check = (X: number, Y: number): void => li(`M${X - 15} ${Y}l12 12 24 -28`, GAIN, 7);
/** How long is left. */
function fuse(left: number): void {
  bx(30, 130, 400, 7, B3);
  bx(30, 130, 400 * clamp(left), 7, SOON);
}
/** A sleeve and an open hand, reaching in from the left. */
function hand(X: number, grip: boolean): void {
  x.save();
  x.translate(X, 72);
  pa('M-420 -30H-64V32H-420Z', K);
  li('M-420 -30H-64V32H-420', BO, 3);
  bx(-70, -26, 16, 54, BO);
  bx(-66, 14, 8, 8, R);
  pa(
    grip
      ? 'M-54 -22L4 -26Q34 -22 32 4Q28 30 0 28L-54 24Z'
      : 'M-54 -22L-14 -30L4 -44L14 -38L6 -22L62 -14Q72 -4 60 2L64 12L50 20L8 28L-54 24Z',
    BO,
  );
  li(grip ? 'M4 -24V26M16 -20V22' : 'M10 -4L58 -4M10 8L58 9M-54 -22L-14 -30L4 -44L14 -38L6 -22', K, 3);
  x.restore();
}

export function drawToy(cv: HTMLCanvasElement, g: Toy, now: number): void {
  drawOn(cv, 460, 144, () => {
    bx(0, 0, 460, 144, K);
    const t = Math.max(0, g.t);
    x.save();
    switch (g.who) {
      case 'pellow': {
        const full = clamp(g.have / HOLD);
        const purr = g.held && !calm ? Math.sin(now * 60) * 1.6 : 0;
        x.translate(230 + purr, 124);
        x.scale(1.9, 1.9);
        cat(0, 0, calm ? 0 : now, false, full, g.done);
        x.restore();
        x.save();
        if (g.held && !g.done) write('prrr', 350, 58 - full * 14, 24 + full * 20, SOON);
        break;
      }
      case 'hoshino': {
        const at = LEAD.hoshino;
        const until = at + MISSIONS.hoshino.secs;
        x.translate(230, 74);
        pupil({ kind: 'still', from: 0, at, until }, g.done ? 1 : -1, true, Math.min(t, until));
        break;
      }
      case 'pip':
        if (g.done) check(230, 76);
        else {
          x.translate(230, 58 - (calm ? 0 : Math.abs(Math.sin(now * 6)) * 6));
          x.scale(1.6, 1.6);
          sign(pointing(g) > 0 ? 'BUY' : 'SHORT', 0, 0, OWN.pip);
        }
        break;
      case 'crumb': {
        const { secs } = MISSIONS.crumb;
        x.translate(210, 80);
        if (g.done) {
          chip(0, 26, 40, 9);
          write('+' + g.have, 0, -8, 52, GAIN);
        } else plate(now, clamp((t - secs + TUNING.warn) / TUNING.warn), plateValue(t), g.t < 0 ? 1 : -1);
        break;
      }
      case 'thrupp': {
        const blown = t >= LEAD.thrupp;
        for (let i = 0; i < 3; i++) {
          const X = 77 + 153 * i;
          if (g.out[i]) check(X, 82);
          else for (let k = 0; k < 3; k++) chip(X, 100 - k * 9, 34, 9, i === 1);
        }
        x.save();
        for (const X of [146, 299]) {
          x.save();
          x.translate(X, 104);
          x.scale(0.72, 0.72);
          flag(0, 0, blown && !g.done && !calm ? Math.sin(now * 14) * 0.3 : 0);
          x.restore();
        }
        x.restore();
        if (blown && !g.done) {
          write('RETREAT!', 230, 34, 34, BO, K);
          fuse(1 - (t - LEAD.thrupp) / MISSIONS.thrupp.secs);
        }
        break;
      }
      case 'vane': {
        const here = clamp(t / LEAD.vane);
        const X = g.t < 0 ? 210 : -70 + 280 * here;
        hand(g.done ? 150 : X, g.t < 0 || g.done);
        if (g.done) check(330, 74);
        else if (here === 1) {
          write('NOW', 350, 66, 48, SOON);
          fuse(1 - (t - LEAD.vane) / 2);
        } else if (g.t < 0) write('×', 330, 92, 60, LOSS);
        break;
      }
    }
    x.restore();
  });
}
