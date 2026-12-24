/**
 * The trading floor. Every stall has a window of its own, and everything a careful player needs to know is drawn in it: there
 * are no words, no odds and no bars. Reads `view` only.
 *
 * The test for every stall: cover the name, and you should still know which one it is and how close it is to going.
 */
import { gull } from './bay';
import { terrace, fund } from './scenery';
import { RAIL_GAP, STANDS, LEGAL_FUND } from '../sim/content';
import type { Power, StandId } from '../sim/types';
import { calm, clamp, lerp } from './dom';
import { business, shell, visitor, watch } from './visitors';
import { emblem } from './drawings';
import { clock } from './clock';
import { drawFace, type Mood } from './faces';
import { B2, B3, BO, GAIN, K, K2, K3, LOSS, OWN, R, SEA, SOON } from './ink';
import { block, bx, chip, cut, el, flame, hB, hB2, hK, li, seg, pa, stamp, token, write, x } from './ink';
import { view, type Box, type PitStand } from './view';

const TAU = 6.2832;
const wave = (X: number, Y: number, w: number, t: number, c: string, thick: number): void => {
  x.beginPath();
  x.moveTo(X, Y);
  // Each crest and then the dip after it.
  for (let i = 0, at = X; i < w; i += 22, at += 22) {
    const high = 7 + Math.sin(t * 2 + i) * 2;
    x.quadraticCurveTo(at + 5.5, Y - high, at + 11, Y);
    x.quadraticCurveTo(at + 16.5, Y + high, at + 22, Y);
  }
  x.strokeStyle = c;
  x.lineWidth = thick;
  x.lineCap = 'round';
  x.lineJoin = 'round';
  x.stroke();
};

/* ---------- one drawing per stall, standing on the counter at 0,0 ---------- */

type Illustration = Pick<
  PitStand,
  'id' | 'phase' | 'price' | 'n' | 's' | 'age' | 'mobs' | 'strain' | 'now' | 'water' | 'ask' | 'box'
>;
export function illustrate(p: Illustration, t: number) {
  x.save();
  x.translate(130, 179);
  bx(-130, -179, 260, 181, p.ask ? '#c9951a' : K2);

  PROPS[p.id](p, t, (who, X, z, m) => {
    x.save();
    x.translate(X, 0);
    x.scale(z, z);
    drawFace(who, { t, swell: 1, talk: 0, mood: 0, look: 0, ...m });
    x.restore();
  });
  x.restore();
}
/** The lemonade, stacked by somebody who's proud of it. */
function cups(): void {
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 7 - r; c++) {
      const X = (c - (6 - r) / 2) * 22 + Math.sin(11 * c + 7 * r) * 1.45;
      const Y = -(r + 1) * 17;
      pa(`M${X - 10} ${Y}h20l-4 17h-12z`, BO);
      li(`M${X - 10} ${Y}h20l-4 17h-12z`, K, 2);
      pa(`M${X + 3} ${Y}l6 2-4 14-3 -2Z`, B2);
      li(`M${X - 9} ${Y + 4}l17 1`, K, 1.5);
    }
}
type Draw = (
  p: Illustration,
  t: number,
  face: (who: string, X: number, size: number, m?: Partial<Mood>) => void,
) => void;
const PROPS: Record<StandId, Draw> = {
  harbour(p, t, face) {
    // The tide is the thing in the bay, standing up and sitting down. It stands, and the water drops away from it. It
    // sits, and the water goes over the houses. Watch what it does, and you know what the price does.
    const rising = p.n.dir > 0;
    const stopped = p.n.still > 0;
    const breath = stopped ? 0 : Math.sin(t * 2.6) * 3;
    const top = -98 - (1 - p.water) * 60 + breath;
    const cx = -34;
    const w = 66 + (stopped ? 5 : 0);
    const sea = -6 - p.water * 82;

    // Arms: thrown up when it's getting up, pressed down on the water when it's sitting.
    for (const s of [-1, 1]) {
      const sway = stopped ? 0 : Math.sin(t * 3 + s) * 7;
      const X = cx + s * w * 0.8;
      const d = rising
        ? `M${X} -20Q${X + s * 34} ${top + 60} ${X + s * 20 + sway} ${top + 16}q${s * 4} -22 ${s * 16} -14`
        : `M${X} ${top + 50}Q${X + s * 34} ${top + 40} ${X + s * 30 + sway} ${sea - 4}q${s * 4} 16 ${s * 16} 8`;
      li(d, SEA, 21);
      li(d, K, 14);
    }
    const body = `M${cx - w} 4C${cx - w + 2} ${top + 46} ${cx - w * 0.62} ${top} ${cx} ${top}S${cx + w - 2} ${top + 46} ${cx + w} 4z`;
    pa(body, K);
    li(body, SEA, 4);
    for (let i = 1; i < 4; i++)
      li(
        `M${cx - w + i * 13} 0C${cx - w + i * 13} ${top + 56 + i * 12} ${cx - 34} ${top + 10 + i * 13} ${cx - 8} ${top + 10 + i * 13}`,
        B3,
        1.6,
      );
    // It looks where it's going next, from the moment it stops.
    const gaze = stopped ? -p.n.next : rising ? -1 : 1;
    const eyes = () => {
      for (const [ex, ey, er] of [
        [-34, 38, 16],
        [4, 27, 22],
        [41, 42, 14],
      ]) {
        x.save();
        x.translate(cx + ex, top + ey + gaze * (stopped ? 5 : 0));
        x.rotate(gaze * ex * 0.009);
        el(0, 0, er, er, stopped ? SOON : BO);
        el(0, gaze * er * 0.56, er * 0.45, er * 0.44, K);
        x.restore();
      }
    };
    eyes();
    if (stopped)
      for (let i = 0; i < 3; i++) {
        // The gulls only land on it when it's still.
        const X = cx - 32 + i * 32;
        const Y = top - 8 + Math.abs(i - 1) * 9;
        gull(X, Y, i === 1 ? 0.73 : 0.59, i === 2 ? -0.12 : 0.08);
      }

    terrace();
    face('harbour', -98, 0.46, { mood: 0.5 - p.water * 1.5 });

    x.save();
    x.beginPath();
    x.rect(-124, -220, 248, 220);
    x.clip();
    x.globalAlpha = 0.7;
    bx(-124, sea, 248, 150, '#14575b');
    x.globalAlpha = 1;
    const still = stopped ? 0.12 : 1;
    for (let i = 1; i < 6; i++) wave(-128, sea + i * 19, 252, t * still + i, '#2c8c88', 1.8);
    wave(-128, sea, 252, t * 1.4 * still, '#a9ece0', 5);
    x.restore();
    // Still, and about to say which way it's going. You can always see that, however deep it is.
    if (stopped) eyes();
  },

  candle(p, t, face) {
    const dark = p.phase === 'dark';
    const duck = p.phase === 'live' && p.n.duck > 0;
    const dying = duck && p.n.dying > 0;
    face('candle', -66, 0.8, { mood: dark || dying ? -0.8 : p.phase === 'live' ? 0.8 : 0.1 });
    const wax = p.phase === 'calm' || p.phase === 'dazed' ? 0 : Math.max(0, p.n.wax ?? 0);
    const hgt = 8 + Math.min(16, wax) * 3.4;

    bx(8, -8, 92, 8, K3);
    li('M8 -8h92', B2, 2.4);
    if (dark) {
      bx(32, -14, 44, 8, B2);
      for (let i = 0; i < 4; i++) {
        const u = (t * 0.35 + i * 0.25) % 1;
        x.globalAlpha = 1 - u;
        li(`M${54 + Math.sin(u * 8 + i) * 9} ${-18 - u * 110}q8 -10 0 -20`, B2, 4);
        x.globalAlpha = 1;
      }
      if (p.ask) {
        // Patting his pockets. A match is coming.
        const j = Math.sin(t * 26) * 5;
        el(-98, -24 + j, 10, 12, BO);
        el(-34, -24 - j, 10, 12, BO);
        li(`M54 -84v26`, BO, 5);
        el(54, -90, 8, 12, SOON);
      }
      return;
    }
    if (!wax && !dying) return;
    bx(30, -8 - hgt, 48, hgt, BO);
    bx(58, -8 - hgt, 20, hgt, hK);
    const lit = p.phase === 'live' || p.phase === 'gather';
    if (lit) {
      x.save();
      x.translate(54, -8 - hgt);
      block(
        'M-24 0Q-15 -7 -2 -3Q14 -6 25 0L23 13Q18 14 19 8C10 0 16 26 9 26Q5 25 7 12L1 6Q-6 4 -8 14Q-11 26 -15 7L-24 11Z',
        BO,
        K,
        1.6,
      );
      cut(-18, -1, -1, -5, 23, 2, 2, B3);
      x.restore();
      // Leaning is only a draught: it's as big as ever, and it's bent over. Sinking is small, red and full of smoke.
      const big = dying ? 0.46 + Math.sin(t * 30) * 0.05 : (1 + p.mobs * 0.55) * (p.phase === 'gather' ? 0.8 : 1);
      x.save();
      x.translate(54, -8 - hgt);
      if (duck && !dying) {
        x.rotate(1.31 + Math.sin(t * 9) * 0.08);
        x.scale(1.45, 2.62 / big);
      }
      flame(0, 0, big, t, dying ? LOSS : SOON);
      x.restore();
      if (dying)
        for (let i = 0; i < 5; i++) {
          const u = (t * 0.6 + i * 0.2) % 1;
          x.globalAlpha = 1 - u;
          li(`M${54 + Math.sin(u * 7 + i) * 10} ${-30 - hgt - u * 94}q15 -12 0 -25`, i % 2 ? LOSS : K, 7);
          x.globalAlpha = 1;
        }
      if (duck && !dying)
        for (let i = 0; i < 3; i++)
          li(`M${-2 + i * 5} ${-40 - hgt + i * 13}h${26 + Math.sin(t * 8 + i) * 6}q8 0 6 -7`, BO, 3);
      if (!duck && p.phase === 'live')
        for (let i = 0; i < 4 + p.mobs * 2; i++) {
          const a = (i / (4 + p.mobs * 2)) * TAU + t * 0.4;
          const r = 34 + p.mobs * 9;
          const Y = -24 - hgt;
          seg(
            54 + Math.cos(a) * r,
            Y + Math.sin(a) * r,
            54 + Math.cos(a) * (r + 12),
            Y + Math.sin(a) * (r + 12),
            BO,
            3,
          );
        }
    }
  },

  lemon(p, t, face) {
    stamp('cups', [-90, -78, 90, 6], cups);
    const on = p.phase === 'gather' || p.phase === 'live';
    x.save();
    x.translate(0, -66);
    const target = view.pit.find((q) => q.eyed);
    const look = target
      ? (target.box.x === p.box.x ? Math.sign(target.box.y - p.box.y) : Math.sign(target.box.x - p.box.x)) * 180
      : 0;
    x.rotate(target ? look * 0.0009 : Math.sin(t * 2.2) * 0.04);
    face('lemon', 0, 0.62, { look, mood: p.phase === 'gather' ? 0.8 : on ? 0.4 : 0.1 });
    x.restore();
    fund(LEGAL_FUND);
    if (!on) return;
    const y = -118 + 18 * clamp(1 - p.age * 4);
    li(`M30 -90Q52 -48 81 ${y + 36}`, K, 17);
    li(`M30 -90Q52 -48 81 ${y + 36}`, BO, 8);
    held(p.s.prop, 82, y, t);
    if (p.s.prop === 'suit') {
      li('M-19 -98L-59 -115', K, 14);
      li('M-19 -98L-59 -115', BO, 8);
      block('M-57 -120L-80 -124Q-91 -123 -83 -117L-74 -114Q-77 -99 -56 -109Z', BO);
      write('▲', -86, -134, 36, GAIN, K);
    }
    el(79, y + 41, 12, 9, BO);
    li(`M72 ${y + 40}h14m-13 5h11`, K, 2);
  },

  miracle(p, t, face) {
    const reveal = p.phase === 'live' || p.phase === 'dazed';
    const u = reveal ? 1 : 0;

    // A feather caught in his sleeve never adds a bird to the performance.
    li('M-22 -19L-7 -46', K, 2);
    pa('M-18 -32Q-19 -49 -6 -56Q-3 -36 -18 -32', BO);
    face('miracle', -50, 0.74, { mood: reveal ? (p.n.heaven ? 1 : -1) : 0.1 });
    if (!p.n.promise) return;
    // The bill and the birds stay side by side, even on small screens.
    x.save();
    x.translate(-57, -144);
    x.rotate(-0.075);
    bx(-46, -30, 92, 60, K);
    bx(-42, -26, 84, 52, BO);
    li('M-39 -20L34 -22M-36 22L39 18', R, 2);
    el(-33, -18, 2, 2, K);
    el(35, -18, 2, 2, K);
    write(String(p.n.promise), -19, 16, 46, K, BO);
    const dove = (X: number, Y: number, wing: number, colour: string) => {
      x.save();
      x.translate(X, Y);
      x.rotate(-0.12);
      pa('M-19 4L-13 -4L-6 0Q8 1 9 -6Q16 -13 19 -5L24 -3L17 0Q15 14 -7 7Z', colour);
      pa(`M-7 3L-16 ${-wing}Q-1 ${-wing + 2} 8 4Z`, colour);
      el(14, -5, 1.6, 1.6, colour === K ? BO : K);
      x.restore();
    };
    dove(17, 2, 13, K);
    x.restore();
    x.save();
    x.translate(52, -12);
    bx(-33, -32, 66, 42, K);
    bx(-33, -24, 66, 9, R);
    el(0, -36, 49, 10, BO);
    el(0, -36, 43, 7, K);
    if (u)
      for (let i = 0; i < p.n.doves; i++)
        dove((i % 2 ? 1 : -1) * 12, -66 - i * 35 + Math.sin(5 * t + i) * 4, 14 + 9 * Math.sin(t * 12 + i), BO);
    x.restore();
  },

  auction(p, t, face) {
    const sold = p.phase === 'dazed',
      final = p.phase === 'live' || sold;
    const leading = final ? p.n.last : p.phase === 'gather' ? p.n.first : 0;
    face('auction', 0, 0.84, { mood: sold ? 1 : 0.2, talk: leading && !final ? Math.abs(Math.sin(t * 14)) : 0 });
    for (const side of [-1, 1]) {
      const high = leading === side;
      x.save();
      x.translate(side * 86, high ? -110 : -29);
      bx(-6, 0, 12, 110, BO);
      el(0, 0, 34, 34, K);
      el(0, 0, 30, 30, high && final ? SOON : B3);
      el(0, 0, 25, 25, K);
      x.scale(1, side);
      pa('M-17 1L0 -18L17 1H7V16H-7V1Z', side === 1 ? GAIN : LOSS);
      x.restore();
    }
    // Lot one. Upholstery slightly damp.
    block('M-48 -54H-20L-21 -34Q-39 -26 -47 -36Z', R);
    for (const a of [-40, -28]) el(a, -41, 2.3, 2.3, B2);
    li('M-49 -6V-62H-17V-6M-49 -26H-17M-46 -49H-20', K, 11);
    li('M-49 -6V-62H-17V-6M-49 -26H-17M-46 -49H-20', BO, 5);
    x.save();
    x.translate(5, -18);
    x.rotate(final && !sold ? -1.4 + p.strain ** 4 * 1.4 : 0);
    bx(-5, -5, 58, 10, BO);
    bx(38, -17, 24, 34, K);
    bx(41, -14, 18, 28, SOON);
    bx(40, -8, 20, 4, K);
    bx(40, 4, 20, 4, K);
    x.restore();
  },

  lifeboat(p, t, face) {
    const on = p.phase === 'gather' || p.phase === 'live';
    const cap = p.n.cap ?? 12;
    const wreck = p.phase === 'dazed' && !!p.s.went;
    const sailing = p.phase === 'dazed' && !wreck;
    const fall = calm ? 1 : clamp(p.age * 2);
    const aboard = on || wreck || sailing ? Math.min(cap, p.n.aboard ?? 0) : 0;
    const full = aboard / cap;
    const stands = on && p.n.stands > 0;
    const deep = on ? full * 16 + (stands ? Math.sin(t * 9) * 4 : 0) : 0;
    face('lifeboat', -86, 0.62, { mood: stands ? -0.8 : 0.5, talk: on ? Math.abs(Math.sin(t * 9)) : 0 });
    const half = 58;
    const X0 = 4;
    const Y = -43 + deep;
    const bad = on && (stands || p.n.weight > cap - aboard);
    x.save();
    if (wreck) x.translate(0, 135 * fall ** 2);
    if (sailing) x.translate(-230 * fall, 0);
    if (bad && !calm) x.rotate(Math.sin(21 * t) * 0.25);
    // Empty benches have a back and an open seat. Occupied ones show heads.
    for (let i = 0; (on || wreck || sailing) && i < cap; i++) {
      const X = X0 - half + 9 + (i % 6) * ((half * 2 - 18) / 5);
      const S = Y - 10 - Math.floor(i / 6) * 21;
      const up = stands && i === aboard - 1 ? -20 + Math.sin(t * 12) * 3 : 0;
      if (i < aboard) {
        const jump = calm ? 1 : clamp((p.now - p.n.boardedAt) * 2.8);
        const newMan = i >= aboard - p.n.boarded;
        const a = newMan ? lerp(92, X, jump) : X,
          b = newMan ? S - 75 * Math.sin(jump * Math.PI) : S + up;
        li(`M${a} ${b + 5}v10`, K, 13);
        el(a, b, 9, 10, K);
        el(a, b, 7.6, 8.6, up ? SOON : BO);
        el(a - 3, b, 1.4, 2, K);
        el(a + 3, b, 1.4, 2, K);
        if (i % 2) li(`M${a - 9} ${b - 7}h18`, K, 3);

        if (up)
          li(`M${X} ${S + up + 8}V${Y}M${X - 12} ${S + up - 8}L${X} ${S + up + 14}L${X + 12} ${S + up - 8}`, SOON, 5);
      } else {
        x.strokeStyle = p.ask ? K : BO;
        x.lineWidth = 3;
        x.beginPath();
        x.rect(X - 7, S - 8, 14, 14);
        x.stroke();
        li(`M${X - 7} ${S + 2}h14`, p.ask ? K : BO, 2);
      }
    }
    pa(`M${X0 - half - 12} ${Y - 4}H${X0 + half + 12}L${X0 + half - 8} ${Y + 38}H${X0 - half + 8}z`, BO);
    pa(`M${X0 + half * 0.2} ${Y - 4}H${X0 + half + 12}L${X0 + half - 8} ${Y + 38}H${X0 + half * 0.1}z`, hK);
    li(`M${X0 - half - 6} ${Y + 7}H${X0 + half + 6}`, K, 2.4);
    for (const a of [-38, 0, 38]) {
      el(a, Y + 16, 6, 6, K);
      el(a - 2, Y + 14, 1.75, 1.75, BO);
    }
    cut(-53, Y + 22, 0, Y + 30, 54, Y + 21, 2, K);
    x.restore();
    if (wreck) {
      for (let i = -9; i <= 9; i++) {
        const h = clamp(p.age / 1.2);
        const a = i * 13 * h,
          b = -12 - (160 + 100 * Math.cos(i * 13)) * Math.sin(h * Math.PI) * 0.6;
        li(`M${a} ${b}l${i * 1.3} -15`, i % 3 ? SEA : BO, 7);
      }
      el(8, -24, 25, 9, R);
      el(8, -24, 13, 4, K);
      li('M-67 -28h31M-60 -33h18', BO, 6);
    }
    x.save();
    x.beginPath();
    x.rect(-122, -30, 244, 30);
    x.clip();
    bx(-122, -12, 244, 20, '#14575b');
    wave(-126, -12, 250, t * 1.5, p.strain > 0.6 ? LOSS : '#a9ece0', 5);
    x.restore();
    if (on) {
      write(String(cap - aboard), 5, -119, 48, BO, K);
      li('M-32 -147v36h67v-36', BO, 4);
    }
    if (!on || stands) return;
    // Who's getting on next, and the tag that says how many.
    const n = p.n.weight ?? 0;
    li(`M64 ${Y}L120 -10M64 ${Y + 6}L120 -4`, B2, 5);
    for (let i = 0; i < n; i++) {
      const X = 88 + (i % 2) * 22;
      const S = -29 + (i % 2) * 8 - Math.floor(i / 2) * 25 + Math.abs(Math.sin(t * 6 + i)) * -4;
      pa(`M${X - 10} ${S + 14}Q${X - 9} ${S - 6} ${X} ${S - 6}T${X + 10} ${S + 14}z`, B2);
      el(X, S - 12, 7.6, 8.6, BO);
    }
    const T = -62 - Math.ceil(n / 2) * 22;
    pa(`M76 ${T - 17}h44v34h-44l-12 -17z`, BO);
    el(76, T, 3, 3, K);
    write(`+${n}`, 99, T + 10, 29, K, BO);
  },

  land(p, t, face) {
    const on = p.phase === 'gather' || p.phase === 'live';
    x.save();
    x.translate(0, -122);
    face('land', -80, 0.38, { mood: on ? 0.3 : 0 });
    x.restore();
    pa('M-64 -131L-14 -161L36 -131z', K);
    li('M-64 -131L-14 -161L36 -131M-60 -130H32', BO, 3);
    el(-14, -143, 8, 8, BO);
    li('M-14 -149v6l4 2', K, 2);
    for (const [X, Y, sign] of [
      [-114, -90, 1],
      [114, -28, -1],
    ]) {
      x.save();
      x.translate(X, Y);
      x.scale(1, sign);
      pa('M0 -14L-10 6H10z', BO);
      x.restore();
    }
    // Opposite directions, on separate tracks. Distance to each signal encodes time.
    for (const Y of [-92, -30]) {
      for (let X = -105; X < 116; X += 15) li(`M${X} ${Y - 5}v22`, B3, 2);
      li(`M-110 ${Y}H115M-110 ${Y + 10}H115`, BO, 2.5);
    }
    for (const [X, Y] of [
      [102, -92],
      [-102, -30],
    ]) {
      bx(X - 2, Y - 29, 5, 36, R);
      const next = on && (p.s.trains?.[p.n.train ?? 0] === '+') === X > 0;
      const side = Math.sign(X);
      const arm = `M${X} ${Y - 29}l${-side * 27} ${next ? -20 : 0}`;
      li(arm, K, 10);
      li(arm, next ? SOON : R, 6);
      el(X, Y - 29, 7, 7, next ? SOON : B2);
    }

    if (!on) return;
    const order = p.s.trains ?? '';
    const first = p.n.train ?? 0;
    for (let i = order.length - 1; i >= first; i--) {
      const incoming = order[i] === '+';
      const dir = incoming ? 1 : -1;
      const remain = p.n.next + (i - first) * RAIL_GAP - p.now;
      const X = dir * (82 - remain * 11.5);
      const Y = incoming ? -92 : -30;
      x.save();
      x.translate(X, Y);
      x.scale(dir * 1.1, 1.12);
      for (let j = 0; j < 3; j++) {
        const u = (t + j / 3) % 1;
        x.globalAlpha = (1 - u) * 0.76;
        el(8 - u * 23, -37 - u * 14, 4 + u * 7, 4 + u * 6, BO);
      }
      x.globalAlpha = 1;
      bx(-16, -24, 30, 23, BO);
      bx(-14, -22, 26, 20, K);
      bx(-13, -19, 9, 8, BO);
      bx(6, -32, 6, 10, BO);
      bx(3, -34, 12, 4, BO);
      pa('M13 -17l8 7l-8 5z', BO);
      el(-9, 0, 5, 5, BO);
      el(7, 0, 5, 5, BO);
      el(-9, 0, 2, 2, K);
      el(7, 0, 2, 2, K);
      li('M-10 -2L8 -2M-17 -25L-2 -25M0 -16h11', B2, 1.65);
      x.restore();
    }
  },

  machine(p, _t, face) {
    const on = p.phase === 'gather' || p.phase === 'live';
    const original = view.pit.find((q) => q.id === p.s.copy);
    const side = original && original.box.x < p.box.x ? -1 : 1;
    const up = original && original.box.y < p.box.y ? -1 : 1;
    face('machine', -69, 0.7, { mood: on ? 0.85 : 0 });
    if (!on) return;
    x.save();
    x.translate(-66, -119);
    x.scale(side, 1);
    x.rotate(up * 0.36);
    bx(-28, -20, 52, 40, BO);
    bx(-24, -16, 44, 32, K);
    pa('M20 -8L48 -21V21L20 8Z', B2);
    el(47, 0, 6, 21, SOON);
    el(47, 0, 4, 15, K);
    x.restore();
    x.save();
    x.translate(49, -88);
    bx(-67, -78, 134, 156, K);
    bx(-63, -74, 126, 148, BO);
    bx(-56, -55, 112, 108, K2);
    for (let i = -3; i < 4; i++) li(`M${i * 16 - 5} 68l6 6l6 -6`, K, 1.6);
    li('M-59 -44h3M-59 -38h3M50 54l7 5', K, 1.8);
    for (let i = -2; i <= 2; i++) el(i * 22, -65, 5, 4, K);
    // Only who it's copying. Which way that stall is going is there to see at that stall.
    emblem(p.s.copy as StandId, 0, 0, 98);
    bx(-43, 58, 86, 7, B2);
    x.restore();
  },
};

function held(id: string, X: number, Y: number, t: number): void {
  x.save();
  x.translate(X, Y);
  x.rotate(Math.sin(t * 3) * 0.06);
  el(0, 0, 43, 43, K);
  x.strokeStyle = SOON;
  x.lineWidth = 5.5;
  x.beginPath();
  x.arc(0, 0, 41, 0, 7);
  x.stroke();
  switch (id) {
    case 'sign':
      bx(-31, -19, 62, 32, BO);
      li('M0 13V34', BO, 6);
      write('FREE', 0, 6, 25, K, BO);
      break;
    case 'sums':
      bx(-18, -29, 36, 56, BO, 3);
      bx(-13, -24, 26, 13, K);
      for (let i = 0; i < 9; i++) bx(-12 + (i % 3) * 9, -5 + Math.floor(i / 3) * 10, 6, 7, i === 8 ? R : K);
      break;
    case 'bucket':
      li('M-21 -10Q0 -42 21 -10', BO, 3.4);
      pa('M-25 -12H25L17 26H-17z', BO);
      el(0, -12, 25, 6, '#5d6c70');
      li('M-19 -13q6 -5 12 0t12 0t12 0', BO, 2.4);
      break;
    case 'watch':
      bx(-8, -33, 16, 66, B2);
      el(0, 0, 22, 22, BO);
      li('M0 0V-13M0 0L10 5', K, 4);
      break;
    case 'suit':
      el(0, -21, 9, 10, BO);
      pa('M-29 28Q-27 -10 0 -10Q27 -10 29 28z', BO);
      pa('M-9 -10L0 10L9 -10z', K);
      pa('M0 -5l-4 7l4 19l4 -19z', R);
      break;
    case 'brush':
      x.rotate(0.6);
      bx(-5, -4, 10, 37, BO, 3);
      bx(-11, -13, 22, 11, B2);
      pa('M-11 -13H11Q13 -30 3 -33Q-1 -26 -5 -33Q-13 -28 -11 -13z', R);
      break;
  }
  x.restore();
}

/* ---------- whose stall is it? ---------- */

/** Tape, candles, cables, or barnacles. Drawn on the front of the counter, from -w to w. */
function trim(by: Power, w: number, t: number): void {
  switch (by) {
    case 'council':
      x.save();
      x.beginPath();
      x.rect(-w, 4, w * 2, 15);
      x.clip();
      bx(-w, 4, w * 2, 15, OWN.council);
      for (let i = -w - 20; i < w + 20; i += 24) pa(`M${i} 19l12 -15h12l-12 15z`, K);
      x.restore();
      break;
    case 'church':
      for (let i = 0; i < 7; i++) {
        const X = -w * 0.94 + (i * w * 1.88) / 6;
        bx(X - 5, 2, 10, 13 + (i % 3) * 5, OWN.church);
        flame(X, 2, 0.6, t + i, SOON);
      }
      break;
    case 'machine':
      for (let i = 0; i < 3; i++)
        li(`M${-w} ${8 + i * 5}Q${-w * 0.4} ${26 + i * 4} 0 ${10 + i * 5}T${w} ${10 + i * 4}`, OWN.machine, 3);
      for (const X of [-w * 0.7, 0, w * 0.7]) {
        bx(X - 12, 4, 24, 16, K2);
        li(`M${X - 12} 4h24v16h-24z`, OWN.machine, 2.4);
        bx(X - 6, 9, 4, 5, Math.sin(t * 4 + X) > 0 ? R : BO);
        bx(X + 2, 9, 4, 5, BO);
      }
      break;
    case 'bay':
      for (let i = 0; i < 15; i++) {
        const X = -w + ((i * 37) % 100) * 0.02 * w;
        const Y = 8 + ((i * 53) % 18);
        el(X, Y, 8.5, 7.5, OWN.bay);
        el(X, Y, 3.4, 3, K);
      }
      for (let i = 0; i < 4; i++) {
        const u = (t * 0.6 + i * 0.27) % 1;
        pa(`M${-w * 0.8 + i * w * 0.5} ${18 + u * 40}q-4 8 0 11q4 -3 0 -11z`, OWN.bay);
      }
      break;
  }
}

// The only unfinished chip here is the signed fraction still to reach the pot.
function feedback(p: PitStand, half: number) {
  if (p.carry) {
    const X = half - 29;
    el(X, 26, 21, 21, K);
    x.beginPath();
    x.arc(X, 26, 18, 0, TAU);
    x.strokeStyle = B2;
    x.lineWidth = 2;
    x.stroke();
    x.beginPath();
    x.moveTo(X, 26);
    x.arc(X, 26, 17, -TAU / 4, TAU * (Math.abs(p.carry) - 0.25));
    x.fillStyle = p.carry > 0 ? GAIN : LOSS;
    x.fill();
  }
  const e = p.effect;
  if (e && e.delta && clock.now - e.at < 0.86) {
    const a = clock.now - e.at;
    const y = 32 - (calm ? 0 : 6 * Math.sin(a * 4));
    el(-half + 37, y - 7, 32, 20, OWN[e.by]);
    write((e.delta > 0 ? '+' : '−') + Math.abs(e.delta), -half + 37, y + 3, 29, K, OWN[e.by]);
  }
  if (clock.now - p.popAt < 0.9) {
    write((p.gain > 0 ? '+' : '−') + Math.abs(p.gain), 0, 39, 46, p.gain > 0 ? GAIN : LOSS, K);
  }
}

/* ---------- the people ---------- */

interface Trader {
  mob: number;
  off: number;
  side: number;
  row: number;
  size: number;
  hat: number;
  seed: number;
  slow: number;
  x: number | null;
  run: number;
}
const EACH = 8;
const crowds = new Map<StandId, Trader[]>(
  STANDS.map((s, k) => [
    s.id,
    Array.from({ length: EACH * 3 }, (_, i) => {
      const r = (n: number) => Math.abs(Math.sin((i + k * 40) * 127.1 + n * 311.7) * 43758.5) % 1;
      return {
        mob: i % 3,
        off: ((Math.floor(i / 3) + r(1) * 0.8) / EACH - 0.45) * 1.02,
        side: r(7) < 0.5 ? -1 : 1,
        row: i % 3,
        size: 0.82 + r(3) * 0.3,
        hat: Math.floor(r(4) * 5),
        seed: r(6),
        slow: r(5),
        x: null,
        run: 0,
      };
    }).sort((a, b) => a.row - b.row),
  ]),
);

/** They run in when something is about to happen, and leave when it has. How many come tells you how big it is. */
function crowd(p: PitStand, t: number, dt: number, half: number): void {
  const busy = p.phase === 'gather' || p.phase === 'live';
  for (const c of crowds.get(p.id)!) {
    const here = busy && c.mob < p.mobs;
    const away = c.side * (half + 40);
    const goal = here ? c.off * half * 2 : away;
    c.x ??= away;
    const gap = goal - c.x;
    c.run = Math.abs(gap) > 6 ? 1 : Math.max(0, c.run - dt * 4);
    c.x = c.x + Math.sign(gap) * Math.min(Math.abs(gap), dt * (200 + c.slow * 190));
    if (Math.abs(c.x) > half + 30) continue;
    const bob = c.run ? Math.abs(Math.sin(t * 13 + c.seed * 9)) * 9 : Math.abs(Math.sin(t * 8 + c.seed * 9)) * 7;
    x.save();
    x.translate(c.x, 34 + c.row * 9 - bob);
    x.scale(c.size, c.size);
    pa('M-21 60C-21 22 -14 14 0 14S21 22 21 60z', K);
    li('M-20 60C-20 23 -13 15 -2 14', B3, 1.6);
    if (here && !c.run && c.seed > 0.4) {
      const a = Math.sin(t * 10 + c.seed * 20) * 6;
      seg(14, 24, 21 + a * 0.5, -10, K, 8);
      el(21 + a * 0.5, -16, 5, 7, BO);
    }
    el(0, 0, 13, 15, K);
    x.strokeStyle = B2;
    x.lineWidth = 1.7;
    x.beginPath();
    x.ellipse(0, 0, 13, 15, 0, 2.3, 4.9);
    x.stroke();
    if (c.hat === 1) {
      bx(-18, -11, 36, 4, K);
      bx(-11, -27, 22, 17, K);
      li('M-18 -11H18M-11 -12V-27H11', B3, 1.6);
    } else if (c.hat === 2) pa('M-14 -6Q0 -26 14 -6z', B3);
    else if (c.hat === 3) pa('M-9 -13Q0 -22 9 -13L5 -9H-5z', B2);
    x.restore();
  }
}

/** Keith. The only umbrella in the building. He holds up which way he's betting, and he's always wrong. */
const keith = { at: null as StandId | null, x: 0 };
/** The client themselves, in front of the counter and below the picture, so they're never over anything you need to read. */
function company(p: PitStand, t: number, half: number): void {
  const here = view.guests.filter((g) => g.at === p.id && !(g.who === 'pip' && p.id === 'lemon'));
  here.forEach((g, i) => {
    const age = clock.now - g.since;
    const felt = clock.now - g.felt;
    const leave = g.gone ? clamp((clock.now - g.gone - 2) / 0.5) : 0;
    const up = calm ? (leave < 1 ? 1 : 0) : clamp(age * 3.5) * (1 - leave);
    const cheer = !calm && felt < 1.4 && g.mood > 0 ? Math.abs(Math.sin(felt * 9)) * 11 : 0;
    const shake = !calm && felt < 0.9 && g.mood < 0 ? Math.sin(felt * 45) * 3 : 0;
    // Head and shoulders, as big as the strip allows.
    const z = g.who === 'thrupp' || g.who === 'vane' ? 0.42 : 0.5;
    x.save();
    x.translate(half - 78 - i * 62 + shake, 56 + z * 48 + (1 - up) * 80 - cheer);
    x.scale(z, z);
    drawFace(g.who, { t, swell: 1, look: -130, talk: felt < 0.9 ? Math.abs(Math.sin(t * 16)) : 0, mood: g.mood });
    x.restore();
  });
}

function umbrella(p: PitStand, t: number, dt: number, half: number): void {
  if (view.keith?.at !== p.id) return;
  if (keith.at !== p.id) Object.assign(keith, { at: p.id, x: -half - 60 });
  // On the seller's side, so he's never in front of anything you need to see.
  const goal = -half + 39;
  const gap = goal - keith.x;
  keith.x += Math.sign(gap) * Math.min(Math.abs(gap), dt * 420);
  const run = Math.abs(gap) > 4;
  const up = view.keith.dir > 0;
  x.save();
  x.translate(keith.x, 26 - (run ? Math.abs(Math.sin(t * 14)) * 9 : 0));
  x.scale(0.64, 0.64);
  pa('M-20 40C-20 10 -13 2 0 2S20 10 20 40z', BO);
  pa('M2 2C14 3 20 12 20 40H6z', hK);
  el(0, -12, 13, 15, '#e9e0c8');
  el(-5, -13, 2, 2.6, K);
  el(5, -13, 2, 2.6, K);
  li('M-4 -4q4 -3 8 0', K, 2);
  li('M18 22V-50', BO, 3.4);
  pa('M-26 -42Q18 -94 62 -42Q52 -50 41 -42Q30 -50 18 -42Q7 -50 -5 -42Q-16 -50 -26 -42z', R);
  bx(-58, -36, 36, 32, BO, 2);
  pa(up ? 'M-40 -31l12 21h-24z' : 'M-40 -9l12 -21h-24z', up ? '#2f6b12' : R);
  li('M-40 -4L-16 18', BO, 3.4);
  x.restore();
}

/* ---------- things people want, drawn where they want them ---------- */

/** Gerald, or the other one. Red eyes and his back up mean he's cross. */
function leap(t: number) {
  const g = view.gerald;
  if (!g || clock.now - g.at >= 0.42) return;
  const u = clamp((clock.now - g.at) / 0.42);
  const at = (id: StandId | null) => {
    const b = view.pit.find((p) => p.id === id)?.box ?? view.self.box;
    const z = Math.min(b.w / 258, b.h / 234);
    return [b.x + 38 * z, b.y + b.h - 54 * z, z];
  };
  const a = at(g.from),
    b = at(g.id);
  x.save();
  x.globalAlpha = 0.5 + 0.5 * u;
  x.translate(lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * 24);
  x.scale(b[2], b[2]);
  cat(0, 0, t, false);
  x.restore();
}
export function cat(X: number, Y: number, t: number, cross: boolean, progress = 0, asleep = false): void {
  x.save();
  x.translate(X, Y);
  const c = cross ? R : SOON;
  if (asleep) {
    el(0, -17, 33, 17, c);
    li('M29 -11Q-9 10 -11 -16Q-7 -26 0 -19', K, 4);
    pa('M-33 -19L-36 -41L-26 -33L-11 -34L-4 -44L-2 -18Z', c);
    li('M-29 -24q3 5 7 0M-15 -24q3 5 7 0', K, 3);
    x.restore();
    return;
  }
  if (progress) {
    x.scale(1 + progress * 0.18, 0.82 - progress * 0.18);
    li(`M-20 -12Q-12 -6 ${progress * 30} -14`, SOON, 9);
    li('M20 -57q12 5 6 15M29 -65q17 9 10 27', SOON, 3);
  } else if (!cross) x.scale(0.87, 1.17);
  const tail = Math.sin(t * (progress ? 2 : 8)) * (progress ? 4 : 13);
  li(`M16 -6Q36 -8 ${32 + tail} ${-34}`, K, 13);
  li(`M16 -6Q36 -8 ${32 + tail} ${-34}`, c, 7);
  pa('M-19 0Q-22 -34 -5 -42Q18 -40 20 0z', c);
  li('M-19 0Q-22 -34 -5 -42Q18 -40 20 0z', K, 2.6);
  pa('M-27 -46L-25 -70L-13 -60H1L13 -70L15 -46Q12 -32 -6 -32T-27 -46z', c);
  li('M-27 -46L-25 -70L-13 -60H1L13 -70L15 -46Q12 -32 -6 -32T-27 -46z', K, 2.6);
  if (cross) li('M-21 -54l11 5M9 -54l-11 5', K, 3);
  const shut = !cross && (progress > 0 || t % 4 < 0.2);
  for (const k of [-15, 3]) shut ? li(`M${k - 4} -47h8`, K, 2.4) : el(k, -47, 3.4, 5, K);
  li('M-9 -40l3 3l3 -3M-27 -42l-9 -2M-27 -39l-9 2M15 -42l9 -2M15 -39l9 2', K, 1.8);
  x.restore();
}

/** Vane's. Very tall, very expensive, and coming towards you. */
export function topper(X: number, Y: number, k: number, tilt: number): void {
  x.save();
  x.translate(X, Y);
  x.scale(k, k);
  x.rotate(tilt);
  pa('M-30 -4V-62Q0 -70 30 -62V-4z', K);
  li('M-30 -4V-62Q0 -70 30 -62V-4z', BO, 4);
  bx(-30, -20, 60, 12, R);
  el(0, 0, 50, 11, K);
  x.strokeStyle = BO;
  x.lineWidth = 4;
  x.stroke();
  x.restore();
}
/** It slides out of your window and over to the stall, and everybody can see how long you've got. */
function race(t: number): void {
  const h = view.hat;
  const p = h && view.pit.find((q) => q.id === h.to);
  if (!h || !p || h.how === 'sat') return;
  const a = view.self.box;
  const from = [a.x + a.w / 2, a.y + a.h * 0.5];
  const to = [p.box.x + Math.min(40, p.box.w * 0.17), p.box.y + p.box.h * 0.72];
  // It shrinks as it lands, so the stall it's sitting at can still be read.
  const k = Math.min(1.1, p.box.h / 190, p.box.w / 250) * (h.how === 'racing' ? 1 - 0.4 * h.u : 1);
  const age = clock.now - h.since;
  const u = h.how === 'racing' ? h.u : 1 - clamp(age / 0.7);
  const at = h.how === 'home' ? lerp(0, h.u, u) : u;
  const X = lerp(from[0], to[0], at);
  const Y = lerp(from[1], to[1], at);
  if (h.how === 'racing') {
    // Where it's going, and how much of the way is left.
    x.setLineDash([4, 12]);
    seg(X, Y, to[0], to[1], SOON, 2);
    x.setLineDash([]);
  }
  x.globalAlpha = h.how === 'home' ? clamp(u * 2) : 1;
  if (h.how === 'home') chip(X, Y + 3, 26 * k, 8 * k);
  if (view.pit.some(({ box: b }) => X > b.x + 44 && X < b.x + b.w - 44 && Y > b.y && Y < b.y + b.h))
    x.globalAlpha *= 0.26;
  topper(X, Y, k, h.how === 'home' ? age * 9 : Math.sin(t * 16) * 0.14);
  x.globalAlpha = 1;
}

/** A ring that runs down, round a picture of what's going on. Yellow if it's somebody's mission, and red if it's aimed at you. */
function mark(p: PitStand, half: number, up: number, t: number): void {
  const m = p.mark!;
  const bad = m.kind === 'foe';
  const c = bad ? LOSS : SOON;
  const r = 37;
  x.save();
  x.translate(-half + 28, up + 29);
  x.scale(0.61, 0.61);
  el(0, 0, r, r, K);
  x.strokeStyle = B3;
  x.lineWidth = 7;
  x.beginPath();
  x.arc(0, 0, r, 0, 7);
  x.stroke();
  x.strokeStyle = c;
  x.beginPath();
  x.arc(0, 0, r, -TAU / 4, -TAU / 4 + TAU * clamp(m.left));
  x.stroke();
  const j = Math.sin(t * 10) * 2;
  if (m.kind === 'dare') topper(0, 22, 0.52, 0);
  else if (m.who === 'thrupp') {
    pa(`M-8 ${14 + j}V${-6 + j}Q0 ${-26 + j} 8 ${-6 + j}V${14 + j}L14 ${22 + j}H-14z`, BO);
    bx(-8, 2 + j, 16, 5, R);
  } else if (m.who === 'crumb') {
    pa('M-22 -4Q-26 -20 -10 -20Q0 -32 12 -20Q26 -18 21 -4z', BO);
    pa(`M2 -2L-10 ${14 + j}H-1L-5 ${27 + j}L11 ${9 + j}H3L8 -2z`, SOON);
  } else if (m.who === 'pip') {
    bx(-27, -14 + j, 54, 28, BO);
    write('FREE', 0, 9 + j, 22, K, BO);
  } else if (m.who === 'vane') {
    bx(-22, 2, 44, 6, BO);
    bx(-14, -20, 28, 24, BO);
    bx(-14, -3, 28, 5, R);
    write(m.dir > 0 ? '▲' : '▼', 0, 27, 20, m.dir > 0 ? BO : LOSS);
  } else if (m.who === 'pellow') {
    // Four claw marks.
    for (let i = 0; i < 4; i++) li(`M${-15 + i * 9} ${-18 + i * 2}q-6 16 1 32`, LOSS, 5);
  }
  x.restore();
}

/* ---------- the whole floor ---------- */

/** How much of the drawing is below the counter, and how tall the whole of it is. */
const UNDER = 52;
const TALL = 234;
let last = 0;

/** Draws straight on to the screen, in pixels, under the windows the pit's buttons are in. */
export function drawPit(t: number, o: { W: number; H: number; look: number }): void {
  const dt = Math.min(0.1, Math.max(0, clock.now - last));
  last = clock.now;
  bx(0, 0, o.W, o.H, K);
  if (view.seaAt !== null) sea(t, o.W, o.H);

  for (const p of view.pit) if (p.box.w) stall(p, t, dt, o.look);
  watch(o.W, o.H);
  if (view.self.box.w) {
    self(t, o.look);

    shell();
    race(t);
    leap(t);
  }
}

/** 0 to 1: how far the sea has come into the pit. It never gets in front of anything you need to see. */
const tideIn = (): number => (view.seaAt === null ? 0 : calm ? 1 : clamp((clock.now - view.seaAt) / 7));
/** It comes up behind the stalls. The furniture's floating off. */
function sea(t: number, W: number, H: number): void {
  if (calm) t = 0;
  const u = tideIn();
  const y = H * (1.02 - 0.62 * u * (2 - u));
  bx(0, y, W, H - y + 2, '#16343a');
  let top = `M0 ${y}`;
  for (let X = 0; X < W; X += 40) top += `q20 ${-7 - 3 * Math.sin(t * 1.6 + X)} 40 0`;
  li(top, B2, 3);
  for (let i = 0; i < 34; i++) {
    const X = ((i * 157 + t * 14) % (W + 60)) - 30,
      Y = y + 14 + ((i * 71) % Math.max(20, H - y));
    cut(X, Y, X + 14, Y - 4, X + 32, Y, 1.6, i % 3 ? '#3d6a70' : B3);
  }
  const bob = (X: number, i: number, draw: () => void) => {
    x.save();
    x.translate(X, y + 4 + Math.sin(t * 1.3 + i * 2) * 5);
    x.rotate(Math.sin(t * 0.9 + i) * 0.16);
    draw();
    x.restore();
  };
  if (W < 900) return;
  bob(W * 0.07 + ((t * 4) % 40), 0, () => block('M-34 14V-24H34V14ZM-34 -6H34M-10 -15H10M-10 4H10', B2, K, 3));
  bob(W * 0.94 - ((t * 3) % 40), 1, () => {
    block('M-26 6H26V16H-26ZM-22 6V-46H22V6', BO, K, 3);
    li('M-20 16v18M20 16v18', B2, 4);
  });
}

function stall(p: PitStand, t: number, dt: number, look: number): void {
  const { box } = p;
  const z = Math.min(box.w / 258, box.h / TALL);
  const half = box.w / 2 / z;
  const cx = box.x + box.w / 2;
  x.save();
  x.beginPath();
  x.rect(box.x, box.y, box.w, box.h);
  x.clip();
  // Afloat, a little. The buttons don't move.
  const wet = tideIn();
  const float = calm ? 0 : wet * Math.sin(t * 1.5 + box.x * 0.01 + box.y * 0.02) * 3.5;
  x.translate(cx, box.y + box.h - UNDER * z + float);
  x.scale(z, z);
  const up = -(box.h / z - UNDER);

  bx(-half, up, half * 2, box.h / z, K2);
  const arch = `M${-half} 0V${up}H${half}V0z`;
  // The light goes on when it wants you. It's the one thing you can see without looking at it.
  pa(arch, p.ask ? '#c9951a' : K);
  li(arch, p.ask ? SOON : B3, 2);

  burst(p, t);
  const busy = p.phase === 'gather' || p.phase === 'live';

  const pose = busy || p.mark || p.eyed ? t : 0;
  // Pip minds his own stall, so he shows you there how it's going.
  const own = p.id === 'lemon' ? view.guests.find((g) => g.who === 'pip') : undefined;
  PROPS[p.id](p, pose, (who, X, size, m) => {
    x.save();
    x.translate(X, 0);
    x.scale(size, size);
    drawFace(who, {
      t: pose,
      swell: 1,
      mood: p.phase === 'dazed' ? -0.8 : (own?.mood ?? 0.2),
      look: (look - cx) / z - X,
      talk: Math.max(0, Math.sin(pose * (busy ? 15 : 3) + cx)) * (busy ? 0.8 : 0.25),
      ...(p.phase === 'dazed' ? {} : m),
    });
    const hat = view.hat;
    if (hat?.how === 'sat' && hat.to === p.id) {
      x.globalAlpha = clamp(3 - (clock.now - hat.since));
      topper(0, -132, 0.78, -0.12);
    }
    x.restore();
  });

  const copier = view.pit.find((q) => q.id === 'machine');
  if (copier?.ask && copier.s.copy === p.id) {
    x.save();
    x.translate(-half + 30, up + 26);
    bx(-24, -16, 48, 32, BO);
    bx(-14, -22, 18, 8, BO);
    el(0, 0, 15, 15, K);
    el(0, 0, 10, 10, SOON);
    el(0, 0, 6, 6, K);
    x.restore();
  }
  const w = Math.min(half - 4, 150);
  pa(`M${-w} -2H${w}V70H${-w}z`, K);
  pa(`M${-w} -2H${-w * 0.45}L${-w * 0.5} 70H${-w}z`, hB);
  li(`M${-w} -2H${w}`, p.dir ? (p.dir > 0 ? BO : R) : B2, p.dir ? 6 : 3);

  if (p.by) trim(p.by, w, t);
  if (wet) {
    const y = 74 - wet * 30;
    bx(-half, y, half * 2, 80, '#16343a');
    let top = `M${-half} ${y}`;
    for (let X = -half; X < half; X += 26) top += `q13 ${-5 - 2 * Math.sin(t * 2 + X)} 26 0`;
    li(top, B2, 2.4);
  }

  const quiet = p.phase === 'calm' && !p.eyed && !p.dir && !p.cat && !p.mark;
  if (!quiet) company(p, t, half);
  if (p.id !== 'miracle' && p.id !== 'land' && p.id !== 'auction') crowd(p, t, dt, half);
  umbrella(p, t, dt, half);
  const gerald = view.gerald;
  const home = gerald?.id === p.id;
  const asleep = home && gerald.asleep > 0 && clock.now - gerald.asleep < 1.8;
  if (asleep || (p.cat && (!home || clock.now - gerald.at >= 0.42)))
    cat(-half + 38, -2, t, false, home && p.dir ? gerald.progress + 0.1 : 0, asleep);
  if (p.mark?.who === 'pellow') {
    const u = 1 - p.mark.left;
    cat(-half + 36 + u * 26, -3, t, true);
    li(`M${-half + 45 + u * 26} -17l${28 * u} 12`, LOSS, 9);
  }
  if (quiet) {
    // Nothing on here. Not worth your eyes.
    x.globalAlpha = 0.6;
    bx(-half, up, half * 2, box.h / z, K);
    x.globalAlpha = 1;
    company(p, t, half);
  }
  business(p, half, up, t);
  if (p.mark) mark(p, half, up, t);
  feedback(p, half);
  x.restore();
  if (p.mark?.kind === 'dare') {
    x.strokeStyle = SOON;
    x.lineWidth = 5 + Math.sin(t * 9) * 1.5;
    x.strokeRect(box.x + 6, box.y + 6, box.w - 12, box.h - 12);
  }
  if (p.dir) {
    x.strokeStyle = p.exposed ? SOON : B2;
    x.lineWidth = p.exposed ? 4 : 2;
    x.strokeRect(box.x + x.lineWidth / 2, box.y + x.lineWidth / 2, box.w - x.lineWidth, box.h - x.lineWidth);
  }
}

/** Off to the boats, past your window, with a suitcase. A friend throws you something on the way. */
function leaver(t: number, X: number, floor: number, w: number, room: number): void {
  const l = view.leaver;
  if (!l) return;
  const u = (clock.now - l.at) / 2.6;
  if (u < 0 || u > 1) return;
  const k = room / 165;
  const hop = calm ? 0 : Math.abs(Math.sin(t * 13)) * 9;
  x.save();
  x.translate(X + (calm ? 0.24 : u * 1.3 - 0.15) * w, floor + (6 - hop) * k);
  x.scale(k, k);
  drawFace(l.who, { t, mood: l.paid ? 0.9 : -0.2, swell: 1, talk: 0, look: l.paid ? 0 : 200 });
  block('M52 6V-34H112V6Z', R, K, 3);
  li('M70 -34q0 -14 12 -14t12 14M52 -14H112', K, 4);
  x.restore();
}

/** Your corner: what's at the window, the stopwatch, and the chips in your hand. */
function self(t: number, look: number): void {
  const { box, left, chips } = view.self;

  x.save();
  x.beginPath();
  x.rect(box.x, box.y, box.w, box.h);
  x.clip();
  bx(box.x, box.y, box.w, box.h, K2);
  x.globalAlpha = 0.4;
  bx(box.x, box.y, box.w, box.h, hB2);
  x.globalAlpha = 1;
  const { x: X, y: Y, w, h } = box;
  // The top portion can host a visitor. The entire lower row stays visible.
  const band = Math.min(h * 0.44, w * 0.25);
  const y = Y + h - band / 2;
  const radius = band * 0.45;
  if (!visitor(t)) {
    eye(X + w * 0.5, Y + (h - band) / 2, Math.min(w * 0.17, (h - band) * 0.44), t, look);
    leaver(t, X, Y + h - band, w, h - band);
  }
  x.restore();
  fly();
  x.save();
  // Punch the pot, inside its own panel. The timer and every stall stay clear.
  const u = calm ? 1 : clamp((t - view.winBurst) / 0.52);
  if (u < 1) {
    x.save();
    x.beginPath();
    x.rect(X, Y, w, h);
    x.clip();
    x.translate(X + w * 0.17, y);
    x.globalAlpha = 1 - u;
    for (let i = 0; i < 15; i++) {
      x.rotate(TAU / 15);
      const a = radius * (0.9 + u * 0.6),
        b = a + radius * (i % 2 ? 0.28 : 0.6);
      li(`M${a} 0H${b}`, i % 2 ? BO : SOON, 2);
    }
    x.restore();
  }
  token(X + w * 0.17, y, radius * (1 + 0.14 * Math.sin(u * Math.PI)), String(chips));
  const { mult, changed, split } = view.self;
  const dial = X + w * 0.46;
  const age = calm ? 2 : t - changed;
  if (mult > 1 && age < 0.42) {
    x.save();
    x.globalAlpha = 0.65 * (1 - age / 0.42);
    for (const p of view.pit)
      if (p.exposed) {
        const b = p.box;
        seg(b.x + b.w / 2, b.y + b.h, dial, y, SOON, 2);
      }
    x.restore();
  }
  x.save();
  x.translate(dial + (mult >= 7 && !calm ? Math.sin(t * 42) * 1.5 : 0), y);
  const pulse = 1 + 0.15 * clamp(1 - age / 0.32);
  x.scale(pulse, pulse);
  const rim = mult > 1 ? SOON : B2;
  el(0, 0, radius, radius, K);
  x.strokeStyle = rim;
  x.lineWidth = radius * 0.08;
  x.beginPath();
  x.arc(0, 0, radius * 0.93, 0, TAU);
  x.stroke();
  for (let i = 0; i < 16; i++) {
    x.rotate(TAU / 16);
    bx(-0.7, -radius * 0.89, 1.4, radius * (i % 2 ? 0.08 : 0.16), rim);
  }
  if (mult > 1) {
    x.strokeStyle = SOON;
    x.lineWidth = mult >= 5 ? 2.4 : 1.4;
    for (let i = 0; i < (mult >= 3 ? 2 : 1); i++) {
      x.beginPath();
      x.arc(0, 0, radius * (1 - i * 0.14), 0, TAU);
      x.stroke();
    }
    if (mult >= 5)
      for (let i = 0; i < 12; i++) {
        const angle = (i * TAU) / 12 + (calm ? 0 : t * mult * 0.27);
        const len = radius * (mult >= 6 ? 1.19 : 1.07);
        seg(
          Math.cos(angle) * radius * 0.92,
          Math.sin(angle) * radius * 0.92,
          Math.cos(angle) * len,
          Math.sin(angle) * len,
          mult === 8 ? BO : SOON,
          2,
        );
      }
  }
  // The number is seated in the drum as soon as the bet is placed.
  const flip = calm ? 0 : clamp(1 - age / 0.18);
  bx(-radius * 0.75, -radius * 0.52, radius * 1.5, radius * 1.04, K2, 2);
  bx(-radius * 0.75, -radius * 0.52, radius * 1.5, radius * 0.51, K3, 2);
  x.scale(1, 1 - 0.17 * flip);
  write('×' + mult, 0, radius * 0.31, radius * (mult > 9 ? 0.86 : 1), mult > 1 ? SOON : BO, K);
  x.restore();
  if (!calm && t - split < 0.5) {
    const u = clamp((t - split) * 2);
    for (const sign of [-1, 1])
      chip(lerp(dial, X + w * 0.17, u), y + sign * radius * 0.65 * Math.sin(u * Math.PI), radius * 0.34, 3);
  }
  const warning = t - view.self.danger;
  if (warning < 1.8) {
    x.save();
    x.globalAlpha = clamp((1.8 - warning) * 3);
    for (const sign of [-1, 1])
      chip(dial + sign * radius * 0.65 * (calm ? 1 : clamp(warning * 3)), y - radius * 1.6, radius * 0.53, 5, true);
    x.restore();
  }
  digits(X + w * 0.79, y, Math.min(radius, w * 0.128), left);
  x.restore();
}

/** The same thing as at the Harbour stall, doing the same thing at the same time. */
function eye(X: number, Y: number, r: number, t: number, look: number): void {
  x.save();
  x.translate(X, Y);
  const z = r / 112;
  x.scale(z, z);
  x.save();
  x.beginPath();
  x.arc(0, 0, 112, 0, 7);
  x.clip();
  bx(-120, -120, 240, 240, '#8c8679');
  // Half shut, most of the time. It opens slowly, so you can see it coming.
  const open = view.eye;
  const s = clamp((open - 0.5) * 2);
  const tide = view.pit.find((p) => p.id === 'harbour')?.water ?? 0.5;
  const gy = 72 - view.god * 60 - s * 46 + (tide - 0.5) * 60 * (1 - s);
  pa(`M-190 152C-180 ${gy + 40} -90 ${gy - 60} 0 ${gy - 60}S180 ${gy + 40} 190 152z`, K);
  for (let i = 0; i < 9; i++)
    li(
      `M${-170 + i * 8} 152C${-160 + i * 8} ${gy + 50 + i * 10} ${-90 + i * 6} ${gy - 48 + i * 11} ${-14 + i} ${gy - 48 + i * 11}`,
      B3,
      1.6,
    );
  const wide = open * (t % 5.3 < 0.14 && s < 0.2 ? 0.1 : 1);
  const span = 72 + s * 26;
  pa(
    `M${-span} ${gy + 14}Q0 ${gy + 14 - 96 * wide} ${span} ${gy + 14}Q0 ${gy + 14 + 96 * wide} ${-span} ${gy + 14}z`,
    s > 0.15 ? (view.cross ? LOSS : SOON) : '#e9e0c8',
  );
  // A friend of his looks out for you. Otherwise it only watches your hand.
  const to = view.pit.find((p) => p.id === view.glance);
  const gx = to ? to.box.x + to.box.w / 2 - X : (look - X) / 6;
  const g2 = to ? to.box.y + to.box.h / 2 - Y : 0;
  const far = Math.hypot(gx, g2) || 1;
  const reach = to ? 34 : Math.min(19, Math.abs(gx));
  el((gx / far) * reach * (1 - s), gy + 14 + (g2 / far) * (to ? 9 : 0), 9 + s * 5, 38 * wide, K);
  x.restore();
  x.strokeStyle = K;
  x.lineWidth = 13;
  x.beginPath();
  x.arc(0, 0, 112, 0, 7);
  x.stroke();
  x.strokeStyle = s > 0.15 ? (view.cross ? LOSS : SOON) : B2;
  x.lineWidth = 3 + s * 9;
  x.beginPath();
  x.arc(0, 0, 119, 0, 7);
  x.stroke();
  x.restore();
}

// Split flaps. The printed time is always the live one, even during a change.
function digits(X: number, Y: number, h: number, left: number) {
  const s = Math.max(0, Math.ceil(left));
  const late = s <= 10;
  const colour = late ? LOSS : BO;
  const width = h * 0.72;
  x.save();
  x.translate(X, Y);
  bx(-h * 1.38, -h * 0.79, h * 2.76, h * 1.58, K, 3);
  li(`M${-1.36 * h} ${-0.77 * h}h${2.72 * h}v${1.54 * h}h${-2.72 * h}Z`, late ? LOSS : B2, 1.7);
  x.textAlign = 'center';
  x.font = '700 ' + h * 1.52 + 'px Grenze,serif';
  for (const [a, n] of [
    [-0.91, Math.floor(s / 60)],
    [0.06, Math.floor((s % 60) / 10)],
    [0.88, s % 10],
  ]) {
    x.save();
    x.translate(a * h, 0);
    bx(-width / 2, -h * 0.64, width, h * 1.28, K3, 2);
    x.fillStyle = colour;
    x.fillText(String(n), 0, h * 0.47, width * 0.87);
    const flick = calm || !s ? 0 : Math.max(0, 1 - (s - left) * 7);
    if (flick > 0 && (a > 0.8 || (s % 10 === 9 && a > 0) || s % 60 === 59))
      bx(-width / 2, -h * 0.64, width, h * 0.61, `rgba(216,206,182,${0.23 * flick})`);
    bx(-width / 2, -0.5, width, 1, K);
    x.restore();
  }
  for (const a of [-1, 1]) el(-0.43 * h, a * 0.2 * h, h * 0.06, h * 0.07, colour);
  x.restore();
}

const FLIGHT = 0.42;
/** Chips going out to a stall, and coming home again. */
function fly(): void {
  view.flying = view.flying.filter((f) => clock.now < f.at + FLIGHT);
  for (const f of view.flying) {
    const u = (clock.now - f.at) / FLIGHT;
    if (u < 0) continue;
    const e = u * u * (3 - 2 * u);
    const mid = (b: Box): [number, number] => [
      b.x + b.w * (b === view.self.box ? 0.17 : 0.5),
      b.y + b.h * (b === view.self.box ? 0.8 : 0.92),
    ];
    const [ax, ay] = mid(f.a);
    const [bx_, by] = mid(f.b);
    const X = lerp(ax, bx_, e) + f.off * 22 * Math.sin(u * Math.PI);
    const Y = lerp(ay, by, e) - Math.sin(u * Math.PI) * 28;
    // Keep the sellers and their clues clear as chips cross the floor.
    if (view.pit.some(({ box: b }) => X > b.x - 8 && X < b.x + b.w + 8 && Y > b.y - 6 && Y < b.y + b.h * 0.8)) continue;
    x.globalAlpha = 0.72;
    chip(X, Y, 9, 5, f.dark);
    x.globalAlpha = 1;
  }
}

function burst(p: PitStand, t: number): void {
  const since = t - p.burstAt;
  if (since >= 0.9 || since < 0) return;
  const r = 60 + since * 190;
  x.globalAlpha = 1 - since / 0.9;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + p.burstAt;
    pa(
      `M${Math.cos(a) * r * 0.5} ${-90 + Math.sin(a) * r * 0.5}L${Math.cos(a + 0.12) * r} ${-90 + Math.sin(a + 0.12) * r}L${Math.cos(a + 0.24) * r * 0.5} ${-90 + Math.sin(a + 0.24) * r * 0.5}z`,
      i % 2 ? R : BO,
    );
  }
  x.globalAlpha = 1;
}
