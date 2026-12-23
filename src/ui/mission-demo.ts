/** Loop the actual pit props beside miniature controls. These are illustrations,
 * independent of the market clock, orders, visitor queue and random draws. */
import { DUD, STILL, plateValue, MISSIONS, TUNING, type ClientId } from '../sim/content';
import { clock, DEMO_SPEED } from './clock';
import { calm, clamp } from './dom';
import { cat, topper } from './pit-scene';
import { flag, plate, pupil, sign } from './visitors';
import { B3, BO, K, GAIN, LOSS, SOON, OWN, drawOn, x, bx, li, pa, write, chip } from './ink';

function point(X: number, Y: number, t: number) {
  x.save();
  x.translate(X, Y + (calm ? 0 : Math.abs(Math.sin(5 * t)) * 6));
  const hand = 'M0 0L37 25H21L29 40L19 45L11 29L0 39Z';
  pa(hand, BO);
  li(hand, K, 3);
  x.restore();
}

function controls(selected: number, press: boolean, t: number) {
  for (const [i, label] of ['Buy', 'Out', 'Short'].entries()) {
    const c = i === selected ? SOON : i === 0 ? BO : i === 1 ? B3 : K;
    bx(209 + i * 81, 76, 77, 43, c);
    li(`M${209 + i * 81} 76h77v43h-77Z`, BO, 2);
    write(label, 247 + i * 81, 106, 28, c === K || c === B3 ? BO : K, c);
  }
  if (press) point(249 + selected * 81, 95, t);
}
function draw(id: ClientId, t: number) {
  const secs = MISSIONS[id].secs;
  const u =
    t % { hoshino: TUNING.warn + secs + 1, crumb: secs + 0.6, vane: 5, pellow: 5, pip: secs + 1, thrupp: secs }[id];
  bx(0, 0, 460, 144, K);
  const check = (X: number, Y: number) => li(`M${X - 15} ${Y}l12 12 24 -28`, GAIN, 7);
  switch (id) {
    case 'hoshino': {
      const at = TUNING.warn,
        until = at + secs;
      x.save();
      x.translate(100, 72);
      x.scale(0.8, 0.8);
      pupil({ kind: 'still', from: 0, at, until }, u - until, true, u);
      x.restore();
      controls(0, false, u);
      if (u < at) {
        // An existing trade may stay open. No position is required.
        write('Ready', 326, 53, 34, BO);
      } else if (u < until) {
        write(Math.ceil(until - u) + 's', 330, 55, 44, SOON);
        for (let i = 0; i < 2; i++) bx(250 + i * 15, 24, 9, 30, SOON);
        if (u > at + 1) chip(403, 46, 23, 7);
      } else {
        check(92, 69);
        chip(254, 50, 22, 7);
        chip(254, 39, 22, 7);
        write('×' + (STILL + 1), 334, 56, 44, GAIN);
      }
      break;
    }
    case 'crumb': {
      const take = u >= secs - 0.75;
      const n = plateValue(u);
      x.save();
      x.translate(151, 77);
      x.scale(1.08, 1.08);
      if (!take) plate(u, clamp((u - secs + TUNING.warn) / TUNING.warn), n);
      else check(0, 0);
      x.restore();
      if (u > secs - 2 && !take) point(145, 92, u);
      const f = clamp((u - secs + 0.75) * 2);
      if (take)
        for (let j = 0; j < Math.ceil(n / 3); j++)
          chip(156 + 216 * f, 98 - j * 4 - (calm ? 0 : 38 * Math.sin(f * Math.PI)), 32, 6);
      if (take) write('+' + n, 374, 39, 40, GAIN);
      else {
        bx(329, 58, 100, 10, B3);
        bx(329, 58, 100 * (1 - u / secs), 10, SOON);
      }
      break;
    }
    case 'vane': {
      // A falling price. He copies Buy at the instant the hat lands.
      const copied = u >= secs,
        switched = u > secs + 0.65;
      const f = clamp(u / secs);
      topper(calm ? 94 : 36 + 58 * f, 66, 0.79, calm ? 0 : (1 - f) * 0.46);
      if (copied) sign('BUY', 95, 101, BO);
      controls(switched ? 2 : 0, u < 0.8 || (switched && u < 3), u);
      if (u < secs + TUNING.warn) {
        pa('M256 15h18v22h16l-25 26-26-26h17Z', LOSS);
        write(copied ? 'Copied' : 'Buy', 360, 50, 32, BO);
      } else write('+' + DUD, 333, 53, 45, GAIN);
      break;
    }
    case 'pellow': {
      const fill = clamp((u - 0.7) / 3.6);
      x.save();
      x.translate(96, 114);
      x.scale(1.25, 1.25);
      cat(0, 0, calm ? 0 : u, false, fill, fill === 1);
      x.restore();
      controls(u < 0.7 ? -1 : 0, u >= 0.7 && u < 1.6, u);
      bx(218, 38, 207, 9, B3);
      bx(218, 38, 207 * fill, 9, SOON);
      if (fill === 1) check(166, 48);
      break;
    }
    case 'pip': {
      const up = Math.floor(t / (secs + 1)) % 2 === 0;
      x.save();
      x.translate(93, 60);
      x.scale(1.44, 1.44);
      sign(up ? 'BUY' : 'SHORT', 0, 0, OWN.pip);
      x.restore();
      const i = up ? 0 : 2;
      controls(u < 1 ? -1 : i, u >= 1 && u < 2, u);
      if (u >= 1) check(246 + i * 81, 41);
      break;
    }
    case 'thrupp': {
      flag(56, 101, 0);
      flag(128, 101, -0.2);
      const n = Math.max(0, 3 - Math.floor(u));
      for (let i = 0; i < 3; i++)
        if (i < n) chip(253 + 72 * i, 49, 27, 8, i === 1);
        else check(253 + 72 * i, 40);
      controls(u < 1 ? -1 : 1, u >= 1 && n > 0, u);
      break;
    }
  }
}
export function missionFilms() {
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-film]').forEach((cv) => {
    if (!cv.clientWidth) return;
    const t = (clock.now - Number(cv.dataset.start)) * DEMO_SPEED;
    drawOn(cv, 460, 144, () => draw(cv.dataset.film as ClientId, t));
  });
}
