/** What's on the desk while you shake on it. The same props as the pit, close enough to touch. */
import { MISSIONS, plateValue, TUNING } from '../sim/content';
import { HOLD, LEAD, type Toy } from '../sim/handshake';
import { calm, clamp } from './dom';
import { B3, BO, GAIN, K, LOSS, OWN, R, SOON, bx, chip, drawOn, li, pa, write, x } from './ink';
import { cat, topper } from './pit-scene';
import { flag, lemonade, plate, pupil } from './visitors';

const check = (X: number, Y: number): void => li(`M${X - 15} ${Y}l12 12 24 -28`, GAIN, 7);
/** How long is left. */
function fuse(left: number): void {
  bx(30, 130, 400, 7, B3);
  bx(30, 130, 400 * clamp(left), 7, SOON);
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
        x.translate(230, 66);
        x.scale(1.5, 1.35);
        lemonade(t, { from: 0, at: LEAD.pip, until: LEAD.pip + MISSIONS.pip.secs }, g.done || g.t < 0 ? 1 : -1, g.done);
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
        // His hat on your stall, and a price that couldn't be plainer.
        const up = clamp(t / LEAD.vane);
        topper(100, 116, 1.25, calm ? 0 : (1 - up) * -0.4);
        li(`M190 112L225 96L250 104L${250 + 60 * up} ${104 - 74 * up}`, t >= LEAD.vane ? GAIN : B3, 7);
        if (g.done) check(376, 74);
        else if (t >= LEAD.vane) write('▲', 376, 92, 60, GAIN);
        break;
      }
    }
    x.restore();
  });
}
