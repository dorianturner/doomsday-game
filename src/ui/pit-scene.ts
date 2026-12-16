/**
 * The trading floor: seven kinds of stall, each with its own thing that swells, the chips on the counters, the crowd, and
 * Keith. Reads `view` only.
 *
 * The test for every stall: cover the numbers, and you should still know which one it is and how close it is to going.
 */
import { PICTURES } from '../sim/content';
import type { Owner, StandId } from '../sim/types';
import { clamp } from './dom';
import { clock } from './clock';
import { drawFace, type Mood } from './faces';
import { B2, B3, BO, GAIN, K, K2, K3, LOSS, OWN, R, SEA, SOON, bx, el, flame, hB, hB2, hK, li, pa, x } from './ink';
import { view, type PitStand } from './view';

interface Trader {
  mob: number;
  x: number;
  off: number;
  row: number;
  size: number;
  hat: number;
  run: number;
  slow: number;
  seed: number;
}
const EACH = 25;
const crowd: Trader[] = Array.from({ length: EACH * 3 }, (_, i) => {
  const r = (n: number) => Math.abs(Math.sin(i * 127.1 + n * 311.7) * 43758.5) % 1;
  return {
    mob: i % 3,
    x: 0,
    off: r(1) - 0.5,
    row: Math.floor(r(2) * 4),
    size: 0.85 + r(3) * 0.35,
    hat: Math.floor(r(4) * 5),
    run: 0,
    slow: 0.5 + r(5),
    seed: r(6),
  };
}).sort((a, b) => a.row - b.row);
/** Where each of the three mobs is. null is the tea urn. */
const mobs: (StandId | null)[] = [null, null, null];
const keith = { x: 0, seen: false };
let last = 0;

/** Sends the mobs where the rules say they are, moving as few of them as it can. */
function herd(): void {
  const want = new Map(view.pit.map((p) => [p.id, p.mobs]));
  for (let i = 0; i < 3; i++) {
    const at = mobs[i];
    const left = at ? (want.get(at) ?? 0) : 0;
    if (at && left > 0) want.set(at, left - 1);
    else mobs[i] = null;
  }
  for (const [id, n] of want)
    for (let k = 0; k < n; k++) {
      const free = mobs.indexOf(null);
      if (free >= 0) mobs[free] = id;
    }
}

const TAU = 6.2832;
const write = (t: string, X: number, Y: number, size: number, c = BO, edge = K): void => {
  x.font = `700 ${size}px "Grenze Gotisch", serif`;
  x.textAlign = 'center';
  x.lineJoin = 'round';
  x.lineWidth = size * 0.22;
  x.strokeStyle = edge;
  x.strokeText(t, X, Y);
  x.fillStyle = c;
  x.fillText(t, X, Y);
};
const wave = (X: number, Y: number, w: number, t: number, c: string, thick: number): void => {
  let d = `M${X} ${Y}`;
  for (let i = 0; i < w; i += 22) d += `q5.5 ${-7 - Math.sin(t * 2 + i) * 2} 11 0t11 0`;
  li(d, c, thick);
};

/* ---------- what swells, one per stall. Drawn standing on the counter at 0,0 ---------- */

type Draw = (p: PitStand, t: number, face: (who: string, X: number, size: number, m?: Partial<Mood>) => void) => void;
const PROPS: Record<StandId, Draw> = {
  harbour(p, t, face) {
    // The tide is the thing in the bay, standing up and sitting down. It stands, and the water drops away from it. It
    // sits, and the water goes over the houses. Watch what it does, and you know what the price does.
    const rising = p.n.dir > 0;
    const stopped = p.hot || (p.n.held ?? 0) > 0;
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
    // It looks where it's going next. But only at the last moment, so you have to be watching.
    const left = p.n.len - p.age;
    const told = p.hot && (p.n.plain || left < 0.6);
    const on = rising ? -1 : 1;
    const gaze = !p.hot ? on : told ? (p.n.more ? on : -on) : 0;
    for (const [ex, ey, er] of [
      [-28, 34, 13],
      [6, 24, 19],
      [38, 40, 11],
    ]) {
      el(cx + ex, top + ey, er, er, p.hot ? SOON : BO);
      el(cx + ex, top + ey + gaze * er * 0.45, er * 0.4, er * 0.5, K);
    }
    if (p.hot)
      for (let i = 0; i < 3; i++) {
        // The gulls only land on it when it's still.
        const X = cx - 26 + i * 26;
        const Y = top - 8 + Math.abs(i - 1) * 9;
        pa(`M${X - 9} ${Y}q9 -12 19 -3l7 2l-7 3q-9 7 -19 -2z`, BO);
        el(X + 8, Y - 4, 1.6, 1.6, K);
        li(`M${X} ${Y + 3}v6`, SOON, 2.4);
      }

    // Number 9, Dunmore Road, which is where the water goes.
    x.save();
    x.translate(26, 0);
    x.scale(0.86, 0.86);
    pa('M2 0V-84L52 -128L102 -84V0z', BO);
    pa('M52 -128L102 -84V0H74V-84z', hK);
    pa('M-6 -80L52 -132L110 -80L102 -74L52 -118L2 -74z', K);
    li('M-6 -80L52 -132L110 -80', BO, 2.4);
    bx(20, -70, 22, 24, K);
    bx(62, -70, 22, 24, K);
    li('M31 -70v24M20 -58h22M73 -70v24M62 -58h22', B2, 2.4);
    bx(41, -32, 22, 32, K);
    x.restore();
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
    const splash = Math.max(0, p.n.wave ?? 0) * 6;
    if (splash > 0.15) {
      // A stray wave: an arm comes down, and the sea goes everywhere.
      const r = 40 + splash * 70;
      for (let i = 0; i < 9; i++) {
        const a = -2.9 + i * 0.33;
        pa(`M${cx + Math.cos(a) * r} ${sea + Math.sin(a) * r}q-5 12 0 16q6 -4 0 -16z`, '#a9ece0');
      }
    }
    x.restore();
    // Which way the price is going, big enough to see from the door.
    const Y = -138 + (stopped ? 0 : Math.sin(t * 5) * 4);
    if (p.hot) write('!', 98, -122, 60, SOON);
    else if (!stopped)
      pa(
        rising ? `M98 ${Y - 22}l24 27h-14v20h-20v-20h-14z` : `M98 ${Y + 25}l24 -27h-14v-20h-20v20h-14z`,
        rising ? GAIN : LOSS,
      );
  },

  candle(p, t, face) {
    const dark = p.phase === 'dark';
    face('candle', -66, 0.8, { mood: dark ? -0.8 : p.hot ? -0.6 : p.phase === 'live' ? 0.8 : 0.1 });
    const electric = p.law === 'machine';
    const wax = p.phase === 'calm' || p.phase === 'dazed' ? 0 : Math.max(0, p.n.wax ?? 0);
    const hgt = electric ? 92 : 10 + Math.min(27, wax) * 3.6;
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
      if (p.hot) {
        // Patting his pockets. A match is coming.
        const j = Math.sin(t * 26) * 5;
        el(-98, -24 + j, 10, 12, BO);
        el(-34, -24 - j, 10, 12, BO);
        li(`M54 -84v26`, BO, 5);
        el(54, -90, 8, 12, SOON);
      }
      return;
    }
    if (!wax) return;
    bx(30, -8 - hgt, 48, hgt, BO);
    bx(58, -8 - hgt, 20, hgt, hK);
    if (electric) {
      bx(26, -22, 56, 14, K2);
      li('M26 -22h56', B2, 2);
    } else {
      pa(
        `M30 ${-8 - hgt}q4 22 10 ${Math.min(34, hgt)}q4 -10 8 -14q6 12 10 -4q8 14 12 -2q4 -8 8 -${Math.min(16, hgt)}z`,
        BO,
      );
    }
    const lit = p.phase === 'live' || p.phase === 'gather';
    if (lit) {
      const flick = electric && p.hot && Math.sin(t * 40) > 0 ? 0.15 : 1;
      // Ducked: nearly nothing, and red. It either gets up again or it doesn't.
      const big = (1 + p.mobs * 0.55) * (p.phase === 'gather' ? 0.8 : 1) * (p.hot ? 0.3 + Math.sin(t * 30) * 0.08 : 1);
      const glow = p.hot ? LOSS : SOON;
      if (electric) {
        x.globalAlpha = flick;
        el(54, -24 - hgt, 10 + p.mobs * 4, 13 + p.mobs * 5, glow);
        el(54, -22 - hgt, 5 + p.mobs * 2, 7 + p.mobs * 3, BO);
        x.globalAlpha = 1;
      } else flame(54, -8 - hgt, big, t, glow);
      if (p.hot) write('!', 92, -hgt - 6, 56, SOON);
      else if (p.phase === 'live')
        for (let i = 0; i < 4 + p.mobs * 2; i++) {
          const a = (i / (4 + p.mobs * 2)) * TAU + t * 0.4;
          const r = 34 + p.mobs * 9;
          const Y = -24 - hgt;
          li(
            `M${54 + Math.cos(a) * r} ${Y + Math.sin(a) * r}L${54 + Math.cos(a) * (r + 12)} ${Y + Math.sin(a) * (r + 12)}`,
            BO,
            3,
          );
        }
    }
  },

  lemon(p, t, face) {
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 7 - r; c++) {
        const X = (c - (6 - r) / 2) * 23;
        const Y = -(r + 1) * 17;
        pa(`M${X - 10} ${Y}h20l-4 17h-12z`, BO);
        li(`M${X - 10} ${Y}h20l-4 17h-12z`, K, 2);
      }
    const on = p.phase === 'gather' || p.phase === 'live';
    x.save();
    x.translate(0, -66);
    x.rotate(Math.sin(t * 2.2) * 0.04);
    face('lemon', 0, 0.62, { mood: p.phase === 'gather' ? 0.8 : on ? 0.4 : 0.1 });
    x.restore();
    if (!on) return;
    const first = p.s.other && !p.n.first ? p.s.other : p.s.prop;
    const second = p.s.other ? (p.n.first ? p.s.other : p.s.prop) : '';
    const lift = p.phase === 'gather' ? Math.min(1, p.age * 4) : 1;
    held(first, 82, -118 * lift, t);
    if (second) held(second, -82, -118 * lift, t + 1);
  },

  miracle(p, t, face) {
    const on = p.phase === 'gather' || p.phase === 'live';
    const strain = p.phase === 'live' ? p.strain : 0;
    x.save();
    x.translate(0, strain ? -strain * 14 : 0);
    face('miracle', -56, 0.86, { mood: on ? (p.n.props ? 0.6 : -0.7) : 0.1 });
    if (p.phase === 'live') {
      const a = Math.sin(t * 22) * 3 * strain;
      li(`M-104 -40L-122 ${-112 + a}M-8 -40L12 ${-112 - a}`, K, 15);
      el(-122, -120 + a, 10, 13, BO);
      el(12, -120 - a, 10, 13, BO);
    }
    x.restore();
    // Backstage. The curtain is always open a little too far.
    bx(40, -124, 82, 124, K);
    pa('M36 -130H126V-118H36z', B2);
    pa('M36 -120Q50 -60 38 0H52Q62 -60 50 -120zM126 -120Q114 -60 124 0H112Q102 -60 114 -120z', R);
    li('M43 -118Q56 -60 45 -2M119 -118Q108 -60 118 -2', K, 1.8);
    if (!on) return;
    if (p.n.props) {
      li(`M82 -118V${-66 + Math.sin(t * 3) * 4}`, BO, 3);
      pa(`M76 ${-66 + Math.sin(t * 3) * 4}h12l-3 10h-6z`, BO);
      pa('M58 -12L68 -44H98L108 -12z', BO);
      pa('M64 -14L72 -40H94L102 -14z', K);
      li('M70 -24h26M74 -33h20', B2, 2.4);
    } else {
      x.save();
      x.translate(82, -58);
      x.rotate(-0.12 + Math.sin(t * 6) * 0.04);
      bx(-24, -32, 48, 62, BO);
      li('M-16 -20h32M-16 -10h32M-16 0h22M-16 10h28', K, 2.6);
      x.restore();
      write('?', 82, -92, 38, SOON);
    }
  },

  lifeboat(p, t, face) {
    const on = p.phase === 'gather' || p.phase === 'live';
    const cap = p.n.cap ?? 20;
    const aboard = on ? Math.min(cap, p.n.aboard ?? 0) : 0;
    const full = aboard / cap;
    const deep = on ? full * 24 + (p.hot ? Math.sin(t * 9) * 2 : 0) : 0;
    face('lifeboat', -86, 0.62, { mood: p.hot ? 0.9 : 0.5, talk: on ? Math.abs(Math.sin(t * 9)) : 0 });
    const half = cap > 12 ? 72 : 46;
    const X0 = 14;
    const Y = -34 + deep;
    const per = cap > 12 ? 10 : 5;
    for (let i = 0; i < aboard; i++) {
      const row = Math.floor(i / per);
      const X = X0 - half + 13 + (i % per) * ((half * 2 - 26) / (per - 1));
      el(X, Y - 8 - row * 15, 6.6, 7.6, i % 3 ? BO : B2);
      if (i % 3 === 0) bx(X - 6, Y - 21 - row * 15, 12, 7, K3);
    }
    pa(`M${X0 - half - 12} ${Y - 4}H${X0 + half + 12}L${X0 + half - 8} ${Y + 38}H${X0 - half + 8}z`, BO);
    pa(`M${X0 + half * 0.2} ${Y - 4}H${X0 + half + 12}L${X0 + half - 8} ${Y + 38}H${X0 + half * 0.1}z`, hK);
    li(`M${X0 - half - 6} ${Y + 7}H${X0 + half + 6}`, K, 2.4);
    if (on) write(`${aboard}/${cap}`, X0, Y + 28, 25, K, BO);
    x.save();
    x.beginPath();
    x.rect(-122, -30, 244, 30);
    x.clip();
    bx(-122, -12, 244, 20, '#14575b');
    wave(-126, -12, 250, t * 1.5, p.strain > 0.6 ? LOSS : '#a9ece0', 5);
    x.restore();
    if (on) luggage(p.s.size as 's' | 'm' | 'b', 102, -26, t, p.law === 'machine' ? p.n.weight : 0);
  },

  land(p, t, face) {
    const on = p.phase === 'gather' || p.phase === 'live';
    face('land', -78, 0.7, { mood: on ? -0.5 : 0.2 });
    bx(-28, -134, 148, 130, BO);
    pa('M60 -134H120V-4H74z', hK);
    li('M-28 -134H120V-4H-28z', K, 3);
    const eaten = on || p.phase === 'dazed' ? (p.n.bites ?? 0) : 0;
    x.save();
    x.beginPath();
    x.rect(-26, -132, 144, 126);
    x.clip();
    pa(
      'M0 -24Q-18 -52 2 -70Q-6 -104 24 -112Q46 -126 64 -110Q96 -116 100 -86Q114 -64 98 -44Q96 -18 66 -20Q44 -6 26 -18Q12 -12 0 -24z',
      K,
    );
    li('M22 -90q14 8 30 -2M50 -60q18 -8 30 4M20 -44q12 -6 22 2', B2, 2);
    const bite = [
      [96, -40, 30],
      [88, -96, 30],
      [34, -20, 31],
      [10, -88, 31],
    ];
    for (let i = 0; i < Math.min(4, eaten); i++) {
      const [X, Y, r] = bite[i];
      // Rubbed out, with tooth marks.
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * TAU;
        el(X + Math.cos(a) * r * 0.66, Y + Math.sin(a) * r * 0.66, r * 0.44, r * 0.44, BO);
      }
      el(X, Y, r * 0.8, r * 0.8, BO);
    }
    if (on && p.s.state === 'shadow' && eaten < 4) {
      const [X, Y] = bite[eaten];
      const u = Math.min(1, (p.phase === 'gather' ? p.age : 2) / 2);
      x.globalAlpha = 0.82;
      pa(
        `M${X + 130 - u * 130} ${Y - 46}Q${X - 56} ${Y - 44} ${X - 26} ${Y + 20}Q${X - 8} ${Y + 40} ${X + 12} ${Y + 12}Q${X + 34} ${Y - 10} ${X + 130} ${Y + 8}z`,
        R,
      );
      x.globalAlpha = 1;
      for (let i = 0; i < 4; i++) el(X - 14 + i * 13, Y - 6 + Math.sin(i + t * 3) * 3, 4, 3, BO);
    }
    x.restore();
    if (on && p.s.state === 'shadow') {
      if (p.n.rumble) {
        const j = Math.sin(t * 30) * 3;
        li(`M-16 ${-150 + j}l9 -13l9 13l9 -13l9 13l9 -13l9 13l9 -13`, SOON, 5);
        write('grrrn', 84, -144 + j, 27, SOON);
      } else {
        pa(`M22 -154Q46 -168 70 -154Q64 ${-134 + Math.sin(t * 6) * 5} 46 -134Q28 -138 22 -154z`, R);
        li('M46 -158V-142', K, 2);
      }
    }
  },

  machine(p, t, face) {
    const on = p.phase === 'live';
    face('machine', -78, 0.68, { mood: on ? 0.7 : 0.1 });
    // An easel, with whatever it has drawn so far.
    li('M4 0L26 -140M118 0L96 -140', B2, 5);
    bx(-20, -138, 142, 116, BO);
    li('M-20 -138H122V-22H-20z', K, 3.4);
    bx(-26, -24, 154, 7, B2);
    const pic = PICTURES.find((q) => q.id === p.s.pic);
    if (!pic || !(on || p.phase === 'dazed')) return;
    const n = Math.min(p.n.line ?? 0, pic.lines.length);
    let h = 0;
    const pts: [number, number][] = [[0, 0]];
    for (let i = 0; i < n; i++) pts.push([i + 1, (h += pic.lines[i])]);
    const Y = (v: number) => -62 - v * 8.2;
    const d = pts.map(([a, b], i) => `${i ? 'L' : 'M'}${-8 + a * 14.6} ${clamp(Y(b), -132, -28)}`).join('');
    li(d, K, 6);
    const [a, b] = pts[pts.length - 1];
    el(-8 + a * 14.6, clamp(Y(b), -132, -28), 6, 6, R);
    if (p.phase === 'dazed' && p.s.went === 'scribble')
      li('M-6 -120L110 -40M4 -44L100 -124M-4 -84L112 -80M20 -126L70 -32M60 -128L20 -36', R, 5);
  },
};

/** Something in Pip's hand. Six shapes nobody could mix up. */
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

function luggage(size: 's' | 'm' | 'b', X: number, Y: number, t: number, weight: number): void {
  const j = Math.sin(t * 7) * 2;
  if (size === 's') {
    el(X - 6, Y - 14 + j, 6, 7, BO);
    pa(`M${X - 14} ${Y + 12}V${Y - 2 + j}Q${X - 6} ${Y - 12 + j} ${X + 2} ${Y - 2 + j}V${Y + 12}z`, BO);
    li(`M${X + 2} ${Y - 2}Q${X + 10} ${Y - 24} ${X + 9} ${Y - 38}`, B2, 2);
    el(X + 9, Y - 47 + j, 10, 12, R);
  } else if (size === 'm') {
    bx(X - 19, Y - 22 + j, 38, 34, BO, 3);
    bx(X - 19, Y - 8 + j, 38, 6, K);
    li(`M${X - 7} ${Y - 22 + j}v-8h14v8`, BO, 4);
  } else {
    // A grand piano, or something the shape of one.
    pa(
      `M${X - 30} ${Y + 4 + j}V${Y - 40 + j}Q${X - 2} ${Y - 66 + j} ${X + 8} ${Y - 40 + j}Q${X + 14} ${Y - 26 + j} ${X + 26} ${Y - 26 + j}V${Y + 4 + j}z`,
      BO,
    );
    li(`M${X - 22} ${Y + 4 + j}v10M${X + 18} ${Y + 4 + j}v10`, BO, 5);
    bx(X - 28, Y - 4 + j, 52, 7, K);
  }
  if (weight) write(String(weight), X, Y - 64, 26, BO);
}

/* ---------- whose stall is it? ---------- */

/** Tape, candles, cables, barnacles or wet paint. Drawn on the front of the counter, from -w to w. */
function trim(by: Owner, w: number, t: number): void {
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
    case 'pip':
      x.save();
      x.rotate(-0.04);
      bx(-w * 0.96, 3, w * 1.92, 27, OWN.pip);
      for (let i = 0; i < 6; i++) bx(-w * 0.86 + i * w * 0.34, 26, 6, 8 + ((i * 7) % 14), OWN.pip, 3);
      write('PIP’S', 0, 27, 29, K, OWN.pip);
      x.restore();
      break;
  }
}

/* ---------- your chips ---------- */

/** Bone, standing on the counter, if you bought. Black and red, hanging underneath, if you shorted. */
function pile(p: PitStand, w: number): void {
  const n = Math.round(p.pile);
  if (!p.dir) return;
  const many = Math.max(1, n);
  const tall = many > 60 ? 10 : 5;
  const cols = Math.min(14, Math.ceil(many / tall));
  const show = Math.min(many, cols * tall);
  const gap = Math.min(31, (w * 1.86) / Math.max(cols, 3));
  const r = Math.min(14, gap * 0.46);
  const thick = tall > 5 ? 5 : 8;
  const up = p.dir > 0;
  for (let c = 0; c < cols; c++) {
    const X = (c - (cols - 1) / 2) * gap;
    const inCol = Math.min(tall, show - c * tall);
    if (!up) li(`M${X} 6v8`, R, 2.4);
    for (let i = 0; i < inCol; i++) {
      const k = up ? i : inCol - 1 - i;
      const Y = up ? 2 - k * thick : 15 + k * thick;
      pa(`M${X - r} ${Y}v${thick}a${r} ${r * 0.34} 0 0 0 ${r * 2} 0v${-thick}z`, up ? BO : K);
      li(`M${X - r} ${Y}v${thick}a${r} ${r * 0.34} 0 0 0 ${r * 2} 0v${-thick}`, up ? K : R, 2);
      el(X, Y, r, r * 0.34, up ? BO : K);
      x.strokeStyle = up ? K : R;
      x.lineWidth = 1.8;
      x.stroke();
    }
  }
  const tag = `${up ? '▲' : '▼'} ${n || '<1'}`;
  // The chips say which way you bet. The number says how it's going.
  const c = p.gain > 0.05 ? GAIN : p.gain < -0.05 ? LOSS : BO;
  write(tag, 0, up ? -14 - Math.min(tall, show) * thick : 44 + Math.min(tall, show) * thick, 32, c);
}

/** How to frame each stall when it's small: how far to slide it, and how much to grow it. */
const CLOSE: Partial<Record<StandId, [number, number]>> = {
  harbour: [-8, 1.3],
  candle: [-54, 1.7],
  lifeboat: [-30, 1.25],
  land: [-46, 1.6],
  machine: [-51, 1.6],
};

/* ---------- the whole floor ---------- */

export function drawPit(t: number, o: { vw: number; sc: number; W: number; look: number }): void {
  const { vw, sc, W } = o;
  const h = vw / 2 + 30;
  const dt = Math.min(0.1, Math.max(0, clock.now - last));
  last = clock.now;
  const n = Math.max(1, view.pit.length);
  const X = (p: PitStand) => (p.at - W / 2) / sc;
  const wide = vw / n;
  const k = clamp(wide / 262, 0.42, 1.62);

  hall(t, h, o);

  /* the counter, and everybody behind it */
  bx(-h, 318, 2 * h, 40, K);
  li(`M${-h} 318H${h}`, B3, 2);
  for (const p of view.pit) {
    const cx = X(p);
    x.save();
    x.translate(cx, 338);
    // On a phone there's no room for a seller as well, so you get the thing itself, and bigger.
    const [shift, zoom] = wide * sc < 130 ? (CLOSE[p.id] ?? [0, 1]) : [0, 1];
    x.beginPath();
    x.rect(-wide / 2, -500, wide, 560);
    x.clip();
    x.scale(k * zoom, k * zoom);
    x.translate(shift, 0);
    burst(p, t);
    const busy = p.phase === 'gather' || p.phase === 'live';
    PROPS[p.id](p, t, (who, X_, size, m) => {
      if (zoom > 1) return;
      x.save();
      x.translate(X_, 0);
      x.scale(size, size);
      drawFace(who, {
        t,
        swell: 1,
        mood: p.phase === 'dazed' ? -0.8 : 0.2,
        look: o.look / sc - cx - X_,
        talk: Math.max(0, Math.sin(t * (busy ? 15 : 3) + cx)) * (busy ? 0.8 : 0.25),
        ...(p.phase === 'dazed' ? {} : m),
      });
      x.restore();
    });
    if (p.aimed) {
      // A shadow, getting smaller. Somebody is shelling this.
      const z = 1 + Math.sin(t * 8) * 0.06;
      x.globalAlpha = 0.55;
      el(0, -70, 88 * z, 60 * z, K);
      x.globalAlpha = 1;
      x.strokeStyle = R;
      x.lineWidth = 6;
      x.beginPath();
      x.arc(0, -70, 62 * z, 0, 7);
      x.stroke();
      li('M0 -150V-112M0 -28V10M-80 -70H-42M42 -70H80', R, 6);
    }
    if (p.shutBy === 'paint') {
      pa('M-124 -150L124 -120V-40L-124 -66z', OWN.pip);
      write('PIP’S NOW', 0, -78, 46, K, OWN.pip);
    }
    x.restore();
    const pw = Math.min(190, wide * 0.44);
    pa(`M${cx - pw} 332H${cx + pw}L${cx + pw * 0.88} 424H${cx - pw * 0.88}z`, K);
    pa(`M${cx - pw} 332H${cx - pw * 0.4}L${cx - pw * 0.44} 424H${cx - pw * 0.88}z`, hB);
    li(`M${cx - pw} 332H${cx + pw}`, p.dir ? (p.dir > 0 ? BO : R) : B2, p.dir ? 6 : 3);
    x.save();
    x.translate(cx, 334);
    const z = clamp(wide / 250, 0.5, 1.5);
    x.scale(z, z);
    if (p.law) trim(p.law, pw / z, t);
    x.restore();
  }

  herd();
  if (view.tea || mobs.every((m) => !m)) urn(t);
  people(t, dt, { X, wide, h, k });
  for (const p of view.pit) {
    const cx = X(p);
    const z = clamp(wide / 250, 0.5, 1.5);
    x.save();
    x.translate(cx, 334);
    x.scale(z, z);
    pile(p, Math.min(190, wide * 0.44) / z);
    x.restore();
    if (p.shutBy === 'man') {
      // He's only sitting. You can't get past him, that's all.
      x.save();
      x.translate(cx, 424);
      x.scale(k * 1.25, k * 1.25);
      drawFace('six', { t, swell: 1, mood: 0.05, look: 0, talk: 0 });
      x.restore();
    }
  }
  umbrella(t, dt, X, wide, h);
  pa(`M${-h} 500V486Q0 474 ${h} 486V500z`, K);

  if (view.black > 0.01) {
    // Father Crumb has taken his candles back. The shapes are still there, if you know them.
    x.globalAlpha = view.black * 0.62;
    bx(-h, -400, 2 * h, 950, '#050406');
    x.globalAlpha = 1;
    for (const c of crowd)
      if ((t * 0.7 + c.seed * 5) % 3 > 0.2) for (const q of [-4, 4]) el(c.x + q, 398 + c.row * 19, 2.2, 2.8, BO);
  }
}

function hall(t: number, h: number, o: { sc: number; look: number }): void {
  bx(-h, -400, 2 * h, 950, K2);
  x.globalAlpha = 0.45;
  bx(-h, -400, 2 * h, 950, hB2);
  x.globalAlpha = 1;
  for (let i = -6; i < 7; i++) {
    const cx = i * 150;
    if (Math.abs(cx) < 150) continue;
    pa(`M${cx - 50} 260V120Q${cx - 46} 60 ${cx} 30Q${cx + 46} 60 ${cx + 50} 120V260z`, K);
    li(`M${cx - 50} 260V120Q${cx - 46} 60 ${cx} 30Q${cx + 46} 60 ${cx + 50} 120V260`, B3, 2);
  }
  /* the round window, and who is at it */
  x.fillStyle = '#8c8679';
  x.beginPath();
  x.arc(0, 108, 112, 0, 7);
  x.fill();
  x.save();
  x.beginPath();
  x.arc(0, 108, 112, 0, 7);
  x.clip();
  const s = view.stare;
  // The same thing as at the Harbour stall, doing the same thing at the same time.
  const tide = view.pit.find((p) => p.id === 'harbour')?.water ?? 0.5;
  const gy = 190 - view.god * 70 - s * 70 + (tide - 0.5) * 80;
  pa(`M-190 260C-180 ${gy + 40} -90 ${gy - 60} 0 ${gy - 60}S180 ${gy + 40} 190 260z`, K);
  for (let i = 0; i < 9; i++)
    li(
      `M${-170 + i * 8} 260C${-160 + i * 8} ${gy + 50 + i * 10} ${-90 + i * 6} ${gy - 48 + i * 11} ${-14 + i} ${gy - 48 + i * 11}`,
      B3,
      1.6,
    );
  const open = clamp(0.5 + s * 0.6) * (t % 5.3 < 0.14 && s < 0.2 ? 0.1 : 1);
  const ex = clamp(o.look / o.sc, -260, 260) / 14;
  pa(
    `M-72 ${gy + 14}Q0 ${gy + 14 - 78 * open} 72 ${gy + 14}Q0 ${gy + 14 + 78 * open} -72 ${gy + 14}z`,
    s > 0.3 ? '#d9382f' : '#e9e0c8',
  );
  el(ex * (1 - s), gy + 14, 9 + s * 4, 34 * open, K);
  x.restore();
  x.strokeStyle = K;
  x.lineWidth = 13;
  x.beginPath();
  x.arc(0, 108, 112, 0, 7);
  x.stroke();
  x.strokeStyle = B2;
  x.lineWidth = 2;
  x.beginPath();
  x.arc(0, 108, 119, 0, 7);
  x.stroke();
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

/** Where everybody goes when nothing's on. */
function urn(t: number): void {
  x.save();
  x.translate(0, 452);
  pa('M-26 0Q-34 -40 -18 -58H18Q34 -40 26 0z', B2);
  pa('M4 0Q10 -40 4 -58H18Q34 -40 26 0z', hK);
  bx(-9, -70 - Math.abs(Math.sin(t * 22)) * 4, 18, 8, BO);
  li('M26 -20h10v8', BO, 4);
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.5 + i * 0.33) % 1;
    x.globalAlpha = 0.7 * (1 - u);
    li(`M${-8 + i * 8} ${-78 - u * 44}q7 -8 0 -16`, BO, 3);
  }
  x.globalAlpha = 1;
  write('TEA', 0, -18, 19, K, BO);
  x.restore();
}

interface Floor {
  X: (p: PitStand) => number;
  wide: number;
  h: number;
  k: number;
}
function people(t: number, dt: number, { X, wide, h, k }: Floor): void {
  for (const c of crowd) {
    const at = mobs[c.mob];
    const p = at ? view.pit.find((q) => q.id === at) : undefined;
    const secret = p?.id === 'lemon' && p.law === 'church';
    const busy = p && !secret && (p.phase === 'gather' || p.phase === 'live');
    const goal = view.parade
      ? ((t * 90 + c.off * 2 * h * 2 + c.mob * h) % (2 * h + 200)) - h - 100
      : p && !secret
        ? X(p) + c.off * Math.min(wide * 0.9, 400)
        : c.off * 2 * h * (view.tea ? 0.3 : 0.86) + Math.sin(t * 0.3 + c.seed * 20) * 14;
    if (!c.x) c.x = goal;
    const gap = goal - c.x;
    c.run = Math.abs(gap) > 12 ? 1 : Math.max(0, c.run - dt * 4);
    c.x += Math.sign(gap) * Math.min(Math.abs(gap), dt * (330 + c.slow * 260));
    const bob = c.run
      ? Math.abs(Math.sin(t * 13 + c.seed * 9)) * 11
      : busy
        ? Math.abs(Math.sin(t * 8 + c.seed * 9)) * 9 * (0.4 + p.strain)
        : Math.sin(t * 1.5 + c.seed * 9) * 1.5;
    const y = 408 + c.row * 18 - bob;
    const z = c.size * clamp(k * 1.05, 0.6, 1.3);
    x.save();
    x.translate(c.x, y);
    x.scale(z, z);
    pa('M-21 60C-21 22 -14 14 0 14S21 22 21 60z', K);
    li('M-20 60C-20 23 -13 15 -2 14', B3, 1.6);
    if (busy && !c.run) {
      const a = Math.sin(t * 10 + c.seed * 20) * 6;
      li(`M14 24L${21 + a * 0.5} -18`, K, 8);
      el(21 + a * 0.5, -24, 5, 7, BO);
      if (c.seed > 0.7) bx(17 + a * 0.5, -38, 13, 9, BO);
    } else if (!p && !view.parade && c.seed > 0.45) {
      // A cup of tea, held the way you hold one at the end of the world.
      bx(8, 18, 12, 10, BO, 2);
    }
    el(0, 0, 13, 15, K);
    x.strokeStyle = B2;
    x.lineWidth = 1.7;
    x.beginPath();
    x.ellipse(0, 0, 13, 15, 0, 2.3, 4.9);
    x.stroke();
    if (c.hat === 1) {
      bx(-18, -11, 36, 4, K);
      bx(-11, -30, 22, 20, K);
      li('M-18 -11H18M-11 -12V-30H11', B3, 1.6);
    } else if (c.hat === 2) pa('M-14 -6Q0 -26 14 -6z', B3);
    else if (c.hat === 3) pa('M-9 -13Q0 -22 9 -13L5 -9H-5z', B2);
    if (view.parade && c.seed > 0.55) {
      li('M12 20V-46', B2, 2.6);
      pa('M12 -46l26 8l-26 8z', c.seed > 0.8 ? R : BO);
    }
    x.restore();
  }
}

/** Keith. The only umbrella in the building, and the only thing on the floor that's red. */
function umbrella(t: number, dt: number, X: (p: PitStand) => number, wide: number, h: number): void {
  if (!view.keithIn) return;
  const at = view.keith && view.pit.find((p) => p.id === view.keith!.at);
  const goal = at ? X(at) - Math.min(70, wide * 0.3) : Math.sin(t * 0.23) * h * 0.55;
  if (!keith.seen) {
    keith.x = -h;
    keith.seen = true;
  }
  const gap = goal - keith.x;
  const run = Math.abs(gap) > 8;
  keith.x += Math.sign(gap) * Math.min(Math.abs(gap), dt * (at ? 620 : 120));
  x.save();
  x.translate(keith.x, 446 - (run ? Math.abs(Math.sin(t * 14)) * 9 : 0));
  pa('M-20 40C-20 10 -13 2 0 2S20 10 20 40z', BO);
  pa('M2 2C14 3 20 12 20 40H6z', hK);
  el(0, -12, 13, 15, '#e9e0c8');
  el(-5, -13, 2, 2.6, K);
  el(5, -13, 2, 2.6, K);
  li('M-4 -4q4 -3 8 0', K, 2);
  li('M18 22V-64', BO, 3.4);
  pa('M-30 -54Q18 -112 66 -54Q55 -63 43 -54Q31 -63 18 -54Q6 -63 -7 -54Q-19 -63 -30 -54z', R);
  li('M18 -92v-8', BO, 3);
  if (at && view.keith && !run) {
    const up = view.keith.dir > 0;
    bx(-52, -50, 34, 26, BO, 2);
    write(up ? '▲' : '▼', -35, -29, 24, up ? K : R, BO);
    li('M-35 -24L-16 16', BO, 3.4);
  }
  x.restore();
}
