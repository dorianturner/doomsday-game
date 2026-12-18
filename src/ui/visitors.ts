/** Business at the eye. All coordinates here are derived from the measured
 * windows, including when the eye sits above the market on a phone. */
import type { Moment } from '../sim/types';
import { clock } from './clock';
import { calm, clamp, lerp } from './dom';
import { drawFace } from './faces';
import { B2, BO, GAIN, K, LOSS, OWN, R, SOON, block, bx, chip, el, hB, li, pa, write, x } from './ink';
import { view, type Box, type PitStand } from './view';

const mid = (b: Box) => b.x + b.w / 2;
const time = () => view.pit[0]?.now ?? 0;
const left = (m: Moment) => clamp((m.until - time()) / (m.until - m.from));
const result = () =>
  view.reaction && clock.now - view.reaction.at < (view.reaction.m.kind === 'grace' ? 1.2 : 0.75)
    ? view.reaction
    : null;
const direction = (a: Box, b: Box) => (mid(a) < mid(b) ? 1 : -1);
const windowHeight = ({ w, h }: Box) => h - Math.min(h * 0.44, w * 0.25);

function ring(X: number, Y: number, r: number, c: string, width: number) {
  x.strokeStyle = c;
  x.lineWidth = width;
  x.beginPath();
  x.arc(X, Y, r, 0, Math.PI * 2);
  x.stroke();
}
function almond(w: number, h: number, c: string) {
  const d = `M${-w} 0Q0 ${-h * 2} ${w} 0Q0 ${h * 2} ${-w} 0Z`;
  pa(d, c);
  li(d, K, 5);
}

/** A second impression over the floor. The opaque eye and type stay in the
 * visitor window. The wash never masks a price, a direction or a button. */
export function watch(W: number, H: number) {
  const m = view.visit;
  const end = view.reaction;
  if (end?.m.kind === 'grace' && end.good && clock.now - end.at < 1.25) {
    const age = clock.now - end.at;
    const meet = calm ? 1 : clamp(age * 4);
    x.save();
    x.translate(W / 2, H / 2);
    x.globalAlpha = 0.18 * clamp(4 - 3.2 * age);
    for (let i = 0; i < 24; i++) {
      x.rotate(Math.PI / 12);
      pa(`M0 0L${W + H} 0l0 ${(W + H) * 0.12}Z`, i % 2 ? OWN.church : SOON);
    }
    x.globalAlpha = 0.21 * meet * clamp(4 - 3.2 * age);
    const size = Math.min(W / 190, H / 148);
    x.scale(size, size);
    prayer(meet);
    x.restore();
  }
  if (m?.kind === 'drill') {
    const b = view.self.box;
    const a = clamp(1 - (time() - m.from) / 1.35);
    x.save();
    x.globalAlpha = 0.14 * a;
    x.translate(mid(b), b.y + windowHeight(b) / 2);
    const size = Math.min(W, H) / 180;
    x.scale(size, size);
    x.translate(0, 72);
    drawFace('thrupp', { t: clock.now, swell: 1, talk: 1, look: 0, mood: -1 });
    x.restore();
  }
  if (m?.who !== 'hoshino') return;
  const open = clamp((time() - m.from) / (m.at - m.from));
  const active = time() >= m.at;
  const wide = calm ? 1 : active ? 1 : open ** 3;
  const c = m.kind === 'foe' ? LOSS : SOON;
  const b = view.self.box;
  const r = lerp(windowHeight(b) * 0.4, Math.min(W, H) * 0.38, wide);
  x.save();
  x.globalAlpha = wide * (active ? 0.095 : 0.05);
  bx(0, 0, W, H, c);
  x.translate(lerp(mid(b), W / 2, wide), lerp(b.y + windowHeight(b) / 2, H / 2, wide));
  x.globalAlpha = 0.14 * wide;
  almond(lerp(r, W * 0.54, wide), r, c);
  el(0, 0, r * 0.88, r * 0.88, K);
  ring(0, 0, r * 0.9, c, 6);
  for (let i = 0; i < 56; i++) {
    x.rotate(Math.PI / 28);
    li(`M0 ${r * (0.52 + 0.14 * Math.sin(i * 9))}V${r * 0.84}`, c, i % 3 ? 1 : 4);
  }
  x.restore();
}
export function pupil(m: Pick<Moment, 'kind' | 'from' | 'at' | 'until'>, age: number, good: boolean, now = time()) {
  const toll = m.kind === 'foe',
    c = toll ? LOSS : SOON;
  const opening = clamp((now - m.from) / (m.at - m.from));
  const active = now >= m.at;
  const shut = age >= 0 ? clamp(age * (good ? 3 : 11)) : 0;
  const height =
    (active ? 0.27 + 0.73 * clamp((m.until - now) / (m.until - m.at)) : 0.24 + 0.76 * opening) * (1 - shut);
  x.save();
  x.scale(1, height);
  almond(118, 49, c);
  el(0, 0, 12 + opening * 39, 48, K);
  el(-14, -23, 7, 7, BO);
  x.restore();
  if (shut > 0) li('M-112 0Q0 25 112 0', good ? GAIN : LOSS, 6);
  else if (toll) {
    el(0, 0, 31, 31, BO);
    x.setLineDash([9, 6]);
    ring(0, 0, 27, R, 6);
    x.setLineDash([]);
    write('−1', 0, 11, 36, K, BO);
  } else if (active) write('PAUSE', 0, 14, 46, BO, K);
}

export function flag(X: number, Y: number, angle: number) {
  x.save();
  x.translate(X, Y);
  x.rotate(angle);
  li('M0 9V-61', K, 8);
  li('M0 9V-61', BO, 4);
  pa('M2 -60H45V-31H2Z', SOON);
  pa('M2 -60H19L45 -31H28Z', K);
  li('M2 -60H45V-31H2Z', K, 3);
  x.restore();
}
function prayer(meet: number) {
  for (const side of [-1, 1]) {
    x.save();
    x.scale(side, 1);
    x.translate((1 - meet) * 80, 0);
    const hand = 'M0 -58Q7 -66 11 -49L27 -9Q32 1 46 16L24 39L5 21Q1 17 0 -1Z';
    pa(hand, BO);
    li(hand, K, 3);
    li('M5 -46L14 -9M12 -39L20 -10M1 -11Q14 -4 16 12', K, 2);
    pa('M19 37L46 11L87 37V56H33Z', OWN.church);
    li('M28 40L51 17', BO, 6);
    x.restore();
  }
}
export function sign(label: string, X: number, Y: number, c: string) {
  x.save();
  x.translate(X, Y);
  x.rotate(-0.06);
  li('M0 0V39', B2, 6);
  bx(-52, -22, 104, 44, c);
  li('M-52 -22H52V22H-52Z', K, 4);
  write(label, 0, 11, 32, K, c);
  el(0, 32, 10, 8, BO);
  x.restore();
}

export function visitor(t: number): boolean {
  const reaction = result();
  const m = view.visit ?? reaction?.m;
  if (!m) return false;
  const b = view.self.box,
    h = windowHeight(b);
  const age = !view.visit && reaction ? clock.now - reaction.at : -1;
  const good = age >= 0 && !!reaction?.good;
  const z = Math.min(h / 112, b.w / 276);
  if (z <= 0) return false;
  x.save();
  x.translate(mid(b), b.y + h / 2);
  x.scale(z, z);
  if (m.who === 'hoshino') pupil(m, age, good);
  else if (m.kind === 'offer') {
    if (age >= 0) {
      if (m.who === 'council' && good)
        for (let i = -5; i <= 5; i++) bx(i * 10, -42 + age * (90 + i * i * 4), 7, 65, BO);
      if (m.who === 'machine') {
        bx(-38, -43, 76, 86, BO);
        el(0, 0, 23, 23, K);
        ring(0, 0, 24, good ? GAIN : LOSS, 5);
      }
      if (m.who === 'bay' || m.who === 'church') {
        el(0, 7, 62, 13, K);
        ring(0, 7, 38, OWN[m.who], 6);
        if (good && age < 0.34) chip(0, -36 + age * 125, 22, 7);
      }
      if (good) li('M-19 0L-5 17L24 -21', GAIN, 8);
      else li('M-19 -19L19 19M-19 19L19 -19', LOSS, 8);
    }
  } else {
    const target = view.pit.find((p) => p.id === m.targets[0]);
    const side = target ? direction(b, target.box) : 1;
    const foe = m.kind === 'foe';
    const nod = age >= 0 && good ? Math.sin(age * 13) * 6 : 0;
    const tap = calm ? 0 : Math.abs(Math.sin(t * 9)) * 6;
    if (m.kind === 'drill') {
      for (const a of [-1, 1]) {
        x.save();
        x.scale(a, 1);
        flag(53, 22, age >= 0 ? 0.1 : 0.5 + tap * 0.09);
        x.restore();
      }
    }
    if (m.kind === 'says') {
      bx(-51, 27, 102, 27, B2);
      bx(-51, 27, 102, 27, hB);
      li('M-48 29L48 51M48 29L-48 51', K, 4);
      el(19, 27 - tap, 13, 5, K);
      li(`M${-side * 16} 13L${-side * 80} ${19 - tap * 0.6}`, K, 15);
      li(`M${-side * 16} 13L${-side * 80} ${19 - tap * 0.6}`, OWN.pip, 8);
      sign(m.dir > 0 ? 'BUY' : 'SHORT', -side * 82, -13 - tap * 0.6, OWN.pip);
    }
    x.save();
    x.translate(m.kind === 'grace' && !good ? -101 : 0, (m.kind === 'says' ? 27 : 46) + nod);
    const scale = m.kind === 'says' ? 0.41 : m.who === 'thrupp' ? 0.5 : 0.54;
    x.scale(scale, scale);
    drawFace(m.who, {
      t,
      look: side * 120,
      swell: 1,
      talk: tap / 10,
      mood: foe || (age >= 0 && !good) ? -1 : good ? 0.9 : 0.3,
    });
    x.restore();
    if (m.kind === 'grace') {
      if (good) {
        if (!calm && age < 0.25) skim(Math.floor(age * 12), m.done);
        else {
          prayer(calm ? 1 : clamp((age - 0.25) * 6));
          write('AMEN', 0, 47, 44, BO, K);
        }
      } else {
        const now = view.pit[0].now;
        const turn = clamp((now - m.at) / (m.until - m.at));
        plate(t, turn, m.done, age);
      }
    }
    if (m.kind === 'race' && age < 0) {
      const dir = m.dir;
      sign(dir ? (dir > 0 ? 'BUY' : 'SHORT') : '?', 84, 0, dir ? (dir > 0 ? GAIN : LOSS) : SOON);
      write('3', -80, 15, 44, SOON, K);
    }
    if (m.kind === 'drill') {
      if (good) {
        li('M26 39L70 4L26 -32', BO, 11);
        pa('M-20 12L-7 47H7L20 12Z', R);
        el(0, 38, 14, 14, SOON);
        ring(0, 38, 10, K, 2);
      } else if (age < 0) {
        el(-13, 0, 8, 7, BO);
        el(13, 0, 8, 7, BO);
        el(29, 1, 15, 15, SOON);
        bx(4, -5, 25, 10, SOON);
        el(29, 1, 6, 6, K);
        bx(-101, 16, 202, 38, R);
        write('RETREAT!', 0, 47, 38, BO, K);
        const soldiers = view.pit.filter((p) => p.dir);
        for (const [i] of soldiers.entries()) {
          const u = (i - (soldiers.length - 1) / 2) * 26;
          x.save();
          x.translate(0, 6);
          el(u, -37, 8, 9, BO);
          bx(u - 11, -43, 22, 5, SOON);
          el(u, -46, 9, 6, SOON);
          bx(u - 7, -29, 14, 8, BO);
          bx(u + 2, -38, 3, 4, K);
          x.restore();
        }
      } else write('×', 0, 40, 44, LOSS, K);
    }
    if (foe) {
      if (m.who === 'pip') {
        sign('FREE', -83, -13, BO);
        x.save();
        x.translate(71, -17);
        x.rotate(0.65);
        li('M-13 -14Q-42 4 -13 15', BO, 6);
        pa('M-17 -26H33L16 -10L22 24H-19Z', BO);
        bx(-12, -5, 24, 24, SOON);
        x.restore();
        li('M110 -16Q123 12 115 37', SOON, 6);
      }
      if (m.who === 'thrupp') {
        li('M45 29L104 -17', B2, 30);
        el(106, -17, 12, 14, K);
        el(59, 30, 22, 22, K);
        ring(59, 30, 18, BO, 4);
      }
      if (m.who === 'pellow') {
        chip(84, 34, 23, 6);
        li('M44 -2Q91 -16 91 25', LOSS, 13);
        el(91, 26, 17, 9, LOSS);
      }
      if (m.who === 'crumb') {
        pa('M64 -35L108 -35L80 -4H104L53 44L66 9H49Z', LOSS);
      }
      if (m.who === 'vane') {
        chip(89, 13, 30, 8, true);
        write(m.dir > 0 ? '▲' : '▼', 89, -8, 35, LOSS);
      }
    }
  }
  x.restore();
  return true;
}

/** Pip threads his sleeve up the edge of a column. The summons always
 * occupies the right corner. The order has its own mark on the left. */
function point(source: Box, p: PitStand, order: boolean, t: number) {
  const dst = p.box;
  const z = order ? Math.min(windowHeight(source) / 112, source.w / 276) : Math.min(source.w / 258, source.h / 234);
  const k = Math.min(dst.w / 258, dst.h / 234);
  const side = order ? direction(source, dst) : -1;
  const startX = mid(source) + side * z * (order ? 22 : 29);
  const startY = order ? source.y + windowHeight(source) / 2 + z * 8 : source.y + source.h - z * 139;
  const endX = mid(dst) + (order ? -1 : 1) * (dst.w / 2 - 68 * k);
  const endY = dst.y + 29 * k;
  const edge = source.x + (side === 1 ? source.w : 0) - side * 4;
  const lane = dst.x + (order ? 0 : dst.w) + (order ? 4 : -4);
  const y = order ? dst.y + 1 : source.y + 1;
  const finger = order ? 1 : -1;
  const hand = endX - finger * (42 * k + 3 + (calm ? 0 : Math.sin(t * 14) * 2));
  const bend = Math.abs(edge - lane) < 6 ? '' : `V${y}H${lane}`;
  const d = `M${startX} ${startY}Q${edge} ${startY + 24 * z} ${edge} ${startY}${bend}V${endY}H${hand}`;
  x.save();
  x.lineJoin = 'round';
  const width = clamp(k * 14, 4, 9);
  li(d, K, width + 3);
  li(d, order ? OWN.pip : R, width);
  x.setLineDash([width * 0.7, width * 1.25]);
  li(d, BO, width);
  x.setLineDash([]);
  x.translate(hand, endY);
  const size = width / 7;
  x.scale(size * finger, size);
  const glove = 'M-6 -5Q-5 -11 1 -9L5 -6H15Q21 -5 16 -1H8Q10 6 3 8H-6Z';
  pa(glove, BO);
  li(glove, K, 1.8);
  li('M-4 -5V6M3 0H8M3 4H7', K, 1.2);
  x.restore();
}
export function arms(t: number) {
  const pip = view.pit.find((p) => p.id === 'lemon');
  const victim = view.pit.find((p) => p.eyed);
  if (pip && victim) point(pip.box, victim, false, t);
  const task = view.pit.find((p) => p.mark?.kind === 'says');
  if (task) point(view.self.box, task, true, t);
}

export function business(p: PitStand, half: number, up: number, t: number) {
  const stamped = view.summons?.id === p.id ? clock.now - view.summons.at : 99;
  if (p.eyed || stamped < 0.75) {
    x.save();
    x.translate(half - 68, up + 34);
    x.rotate(0.12);
    bx(-23, -28, 46, 56, BO);
    li('M-23 -28H23V28H-23ZM-14 -16H15M-14 -9H15M-14 -2H8', K, 4);
    el(0, -24, 5, 5, R);
    el(9, 14, 12, 12, R);
    li('M9 7V20M3 14L9 20L15 14', BO, 3);
    if (stamped < 0.75) {
      x.scale(1 + Math.max(0, 1 - stamped * 6), 1);
      ring(0, 1, 21, R, 6);
      li('M-12 -11L12 13M-12 13L12 -11', R, 5);
    }
    x.restore();
  }
  if (view.visit?.kind === 'drill' && p.dir) flag(-half + 24, up + 70, 0.1 * Math.sin(t * 12));
  const reaction = result();
  const end = reaction?.m.targets.includes(p.id) ? reaction : null;
  if (p.mark?.kind === 'foe' || end?.m.kind === 'foe') {
    const who = p.mark?.who ?? end?.m.who;
    if (who === 'pellow' && end && !end.good) {
      li('M-61 -56Q-95 -12 -125 -24', LOSS, 12);
      chip(-112, -19, 15, 6, true);
    }
    if (who === 'crumb') {
      pa(`M-52 ${up + 28}q-19 -17 12 -21q14 -14 35 0q33 -11 43 8q21 13 -1 18Z`, K);
      if (end) pa(`M0 ${up + 24}l-27 53h21l-11 54 41 -70H3L18 ${up + 24}Z`, LOSS);
      else for (let i = 0; i < 3; i++) li(`M${i * 25 - 25} ${up + 33}l-4 ${6 + Math.sin(t * 9 + i) * 4}`, LOSS, 3);
    }
    if (who === 'pip')
      for (let i = 0; i < 3; i++) {
        const X = -half + (1 - ((t * 0.65 + i / 3) % 1)) * half * 0.68;
        el(X, 14, 7, 8, BO);
        li(`M${X} 23v14m-6 -6l6 -4l6 5`, BO, 5);
      }
    if (who === 'vane') {
      x.save();
      x.globalAlpha = 0.8;
      x.translate(-half + 31, end ? -4 : up + 83);
      chip(0, 4, 24, 7, (p.mark?.dir ?? end?.m.dir) === 1);
      bx(-13, -33, 26, 30, K);
      bx(-13, -14, 26, 6, R);
      bx(-21, -6, 42, 4, BO);
      x.restore();
    }
  }
}

/** Fired in full view, with the impact site marked throughout the flight. */
export function shell() {
  const m = view.visit;
  if (m?.kind !== 'foe' || m.who !== 'thrupp') return;
  const b = view.self.box,
    dst = view.pit.find((p) => p.id === m.targets[0])!.box;
  const u = 1 - left(m),
    z = Math.min(windowHeight(b) / 112, b.w / 276);
  const ax = mid(b) + 106 * z,
    ay = b.y + windowHeight(b) / 2 - 17 * z;
  const X = dst.x + 16,
    Y = dst.y + 16;
  const lift = Math.min(110, Math.min(ay, Y) * 0.6);
  x.save();
  x.globalAlpha = 0.65;
  x.setLineDash([3, 8]);
  li(`M${ax} ${ay}Q${(ax + X) / 2} ${(ay + Y) / 2 - lift} ${X} ${Y}`, LOSS, 2);
  x.setLineDash([]);
  el(lerp(ax, X, u), lerp(ay, Y, u) - 2 * u * (1 - u) * lift, 8, 8, K);
  x.lineWidth = 3;
  x.strokeStyle = LOSS;
  x.stroke();
  x.restore();
}

export function plate(t: number, turn: number, count: number, age = -1) {
  x.save();
  x.translate(103, 39);
  x.scale(0.53, 0.53);
  drawFace('bishop', { t, swell: 1, look: 110 - 230 * turn, talk: 0, mood: age >= 0 ? -1 : 0.4 - turn });
  x.restore();
  collection(count);
  write(age >= 0 ? 'CAUGHT' : '+' + count, 0, -13, 42, turn ? SOON : BO, K);
  if (turn) write('!', 70, -24, 44, LOSS, K);
}

function collection(count: number, offset = 0) {
  block('M-69 24Q0 4 69 24Q61 48 13 49L24 54H-24L-13 49Q-55 48 -69 24Z', OWN.church, K, 3);
  el(0, 24, 68, 11, K);
  el(0, 24, 64, 9, BO);
  li('M-57 33Q0 54 57 33M-34 39L-29 44M29 44L34 39', K, 2);
  li('M0 36V47M-4 40H4', BO, 3);
  for (let i = 0; i < count; i++) chip(offset + ((i % 3) - 1) * 31, 22 - 8 * Math.floor(i / 3), 17, 6);
}

/** Reach, sweep, disappear up the sleeve. The hands meet in prayer on the next pose. */
function skim(frame: number, count: number) {
  const shift = [0, -26, -74][frame];
  collection(count, shift);
  x.save();
  x.translate(shift, [0, -2, 6][frame]);
  if (frame) pa('M8 -4L126 -14L42 0ZM10 4L99 6L11 10ZM2 13L115 18L6 18Z', BO);
  block(
    'M-54 22L-34 -6Q-23 -17 11 -13L44 -7Q54 -3 49 4L44 13Q42 20 36 16L33 4L20 5Q19 19 8 16L4 7L-22 11L-29 33Z',
    BO,
    K,
    3,
  );
  li('M42 12L39 0L21 -4M31 4L28 12Q24 16 20 11M-11 -8L-16 -3', K, 2);
  el(2, -3, 8, 9, K);
  el(2, -3, 6, 6, R);
  el(0, -5, 2, 2, BO);
  block('M-60 -2L-33 9L-39 42L-60 46Z', K, BO, 2);
  li('M-42 9L-49 37', OWN.church, 5);
  x.restore();
}
