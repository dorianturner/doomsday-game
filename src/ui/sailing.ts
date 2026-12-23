/** The last ship out, and everybody it goes past. Reads `view.sailing` and knows no rules. */
import { beast, gull } from './bay';
import { calm, clamp } from './dom';
import { drawFace } from './faces';
import { cat } from './pit-scene';
import { B2, B3, BO, K, OWN, R, SEA, block, bx, cut, el, hK, li, pa, x } from './ink';
import type { Sailing } from './view';

const face = (who: string, t: number, X: number, y: number, k: number, mood: number, tilt = 0): void => {
  x.save();
  x.translate(X, y);
  x.rotate(tilt);
  x.scale(k, k);
  drawFace(who, { t, mood, swell: 1, talk: 0, look: -120 });
  x.restore();
};
/** The sea in front of whatever's floating. Everything below here has sunk. */
const water = (t: number, wide: number): void => {
  bx(-wide, 0, wide * 2, 150, K);
  for (let i = 0; i < 9; i++) {
    const X = -wide + (i * wide * 2) / 9 + Math.sin(t * 1.3 + i) * 5;
    cut(X, 2 + (i % 3) * 7, X + 16, -4 + (i % 3) * 7, X + 34, 2 + (i % 3) * 7, i % 3 ? 1.6 : 3.4, BO);
  }
};
export const sign = (words: string, X: number, y: number, w: number): void => {
  bx(X - w / 2, y - 11, w, 21, BO);
  li(`M${X - w / 2} ${y - 11}h${w}v21h${-w}z`, K, 2);
  x.fillStyle = K;
  x.font = '700 16px Grenze,serif';
  x.textAlign = 'center';
  x.fillText(words, X, y + 5, w - 8);
};

type Fate = 'good' | 'bad' | 'plain';
const mood = (f: Fate): number => (f === 'good' ? 0.85 : f === 'bad' ? -0.75 : 0.15);

/** What each of them is standing on. 0,0 is the water. */
const AFLOAT: Record<string, (t: number, f: Fate) => void> = {
  pellow(t, f) {
    x.save();
    if (f === 'bad') {
      x.translate(0, 78);
      x.rotate(0.16);
    }
    block('M-92 20V-86H92V20Z', BO, K, 3);
    pa('M-110 -82L-66 -142H66L110 -82Z', K);
    for (let i = 0; i < 9; i++) cut(-84 + i * 19, -86, -76 + i * 17, -110, -62 + i * 15, -138, 1.3, B2);
    bx(-62, -172, 20, 44, K);
    bx(-62, -162, 20, 7, R);
    for (const X of [-66, 38]) {
      bx(X, -64, 28, 34, K);
      li(`M${X + 14} -64v34M${X} -47h28`, BO, 2);
    }
    sign('GUESTHOUSE', 0, -112, 104);
    x.restore();
    face('pellow', t, 0, f === 'bad' ? -46 : -4, 0.56, mood(f));
    cat(f === 'bad' ? 58 : 112, f === 'bad' ? -58 : -8, t, f === 'bad');
    if (f === 'good') {
      li('M150 6V-34', K, 5);
      x.strokeStyle = K;
      x.lineWidth = 5;
      x.beginPath();
      x.arc(150, -44, 17, 0, 7);
      x.stroke();
      li('M133 -44h34M150 -61v34', K, 3);
    }
  },
  hoshino(t, f) {
    if (f === 'bad') {
      x.save();
      x.translate(94, 4);
      x.scale(0.3, 0.3);
      beast(t);
      x.restore();
    }
    if (f === 'good') {
      block('M52 10V-52L96 -88L140 -52V10Z', BO, K, 3);
      pa('M42 -48L96 -98L150 -48L142 -40L96 -82L50 -40Z', K);
      bx(86, -34, 22, 44, R);
    }
    face('hoshino', t, -22, -30, 0.95, mood(f));
    block('M-104 -40H62V-28H-104Z', BO, K, 3);
    pa('M-96 -28H-74V16H-96Z M32 -28H54V16H32Z', K);
    for (let i = 0; i < 4; i++) bx(-94 + i, -48 - i * 5, 34, 4, i % 2 ? B2 : BO);
  },
  pip(t, f) {
    face('pip', t, 0, -34, 0.95, mood(f));
    li('M-76 0V-168M76 0V-168', K, 5);
    for (let i = 0; i < 6; i++) pa(`M${-90 + i * 30} -170h30v22q-15 14 -30 0z`, i % 2 ? BO : OWN.pip);
    li('M-90 -170H90', K, 4);
    block('M-88 14V-40H88V14Z', BO, K, 3);
    sign(f === 'good' ? 'PIP (GLOBAL)' : 'LEMONADE', 0, -14, 122);
    if (f === 'plain')
      for (const [i, X] of [-122, 116].entries()) {
        const y = -10 - Math.abs(Math.sin(t * 1.6 + i)) * 20;
        block(
          `M${X - 18} ${y}Q${X} ${y - 16} ${X + 14} ${y}L${X + 26} ${y - 9}V${y + 9}L${X + 14} ${y}Q${X} ${y + 14} ${X - 18} ${y}Z`,
          SEA,
          K,
          2,
        );
        el(X - 9, y - 2, 2, 2, K);
      }
  },
  crumb(t, f) {
    block('M-116 16L-80 -50H98L126 16Z', B2, K, 3);
    for (let i = 0; i < 11; i++) cut(-70 + i * 16, -46, -82 + i * 18, -20, -98 + i * 20, 12, 1.8);
    pa('M58 -44V-112L80 -178L102 -112V-44Z', K);
    li('M80 -178v-24M71 -192h18', K, 4);
    el(80, -96, 9, 14, BO);
    face('crumb', t, -26, -34, 0.95, mood(f));
    if (f === 'bad') face('bishop', t, 48, -34, 0.95, -0.9);
    else {
      el(-104, -52, 26, 8, K);
      el(-104, -55, 26, 8, BO);
      for (let i = 0; i < 4; i++) el(-114 + i * 7, -57, 4, 3, i % 2 ? R : B3);
      if (f === 'good') gull(-124, -78, 0.8, 0.1);
    }
  },
  thrupp(t, f) {
    if (f === 'bad') {
      // The hedge. It won't say what it wants.
      block('M62 14Q48 -20 66 -44Q60 -84 88 -92Q104 -122 128 -96Q158 -92 150 -58Q168 -26 150 14Z', B3, BO, 2.4);
      for (let i = 0; i < 22; i++) {
        const X = 70 + ((i * 29) % 70),
          y = -4 - ((i * 31) % 84);
        cut(X, y, X + 6, y - 9, X + 14, y + 1, 1.8, i % 3 ? K : BO);
      }
    }
    if (f === 'plain') {
      block('M84 12L98 -56H118L132 12Z', R, K, 3);
      el(108, -66, 9, 10, BO);
    }
    face('thrupp', t, -14, -40, 0.95, mood(f));
    block('M-96 -20Q-94 -46 -66 -46H36Q62 -46 64 -20Z', B2, K, 3);
    block('M-118 14L-104 -22H72L86 14Z', B3, K, 3);
    li('M-90 -34L-162 -48', K, 11);
    li('M-90 -34L-160 -48', B2, 4);
    li('M58 -44V-150', K, 4);
    const w = Math.sin(t * 3) * 5;
    block(`M58 -150Q84 ${-162 + w} 116 -148V-112Q84 ${-126 + w} 58 -112Z`, f === 'bad' ? '#f4ecd8' : R, K, 2);
  },
  vane(t, f) {
    block('M-72 20V-92H72V20Z', f === 'bad' ? SEA : BO, K, 4);
    for (let i = 0; i < 4; i++) li(`M${-72 + i * 48} 20V-92`, K, 4);
    for (const y of [-62, -30, 2]) li(`M-72 ${y}H72`, K, 4);
    if (f === 'bad')
      for (let i = 0; i < 4; i++) {
        const X = -48 + i * 32 + Math.sin(t + i) * 5,
          y = -76 + ((i * 41) % 66);
        pa(`M${X - 8} ${y}q8 -8 15 0l6 -5v10l-6 -5q-7 8 -15 0z`, K);
      }
    face('vane', t, 0, -90, 0.72, f === 'plain' ? 0.1 : 0.7);
  },
};

function town(t: number, who: string): void {
  for (let i = 0; i < 9; i++) {
    const X = -148 + i * 37,
      tall = 34 + ((i * 47) % 50);
    pa(`M${X - 17} 14V${-tall}L${X} ${-tall - 30}L${X + 17} ${-tall}V14Z`, K);
    li(`M${X - 15} 8V${-tall}L${X} ${-tall - 27}`, B3, 1.6);
    bx(X - 4, -tall + 12, 8, 11, i % 4 ? BO : R);
  }
  if (who === 'bay')
    for (const [X, k] of [
      [-70, 0.48],
      [74, 0.38],
    ]) {
      x.save();
      x.translate(X, 6);
      x.scale(k, k);
      beast(t + X);
      x.restore();
    }
  else if (who === 'nobody') {
    for (const [i, c] of [OWN.council, OWN.church, OWN.machine, OWN.bay, OWN.pip].entries()) {
      const X = -112 + i * 56,
        y = -104 - (i % 2) * 34;
      li(`M${X} -40V${y - 34}`, K, 4);
      block(`M${X} ${y - 34}h34l-9 12 9 12h-34z`, c, K, 2);
    }
  } else {
    const head = ({ council: 'dray', church: 'bishop', machine: 'machine', pip: 'pip' } as Record<string, string>)[who];
    face(head, t, 0, -4, 1.12, 0.85);
    for (let i = 0; i < 7; i++) {
      const X = -120 + i * 40;
      pa(`M${X - 20} 14V-14L${X} -38L${X + 20} -14V14Z`, K);
      li(`M${X - 18} 8V-14L${X} -35L${X + 18} -14`, B2, 2);
    }
  }
}
/** Your own office. PENNY has the shop, and whoever wasn't booked has the roof. */
function office(t: number, left: string[]): void {
  block('M-128 20V-44H128V20Z', B2, K, 4);
  bx(-128, -44, 256, 64, hK);
  for (const X of [-104, -40, 24, 88]) pa(`M${X - 13} 10V-16Q${X} -38 ${X + 13} -16V10Z`, K);
  li('M-138 -44H138', K, 8);
  const all = ['machine', ...left];
  all.forEach((who, i) => {
    const X = (i - (all.length - 1) / 2) * 74,
      hop = who === 'oswin' && !calm ? Math.abs(Math.sin(t * 5)) * 13 : 0;
    face(who, t, X, -46 - hop, 0.6, who === 'mags' ? -0.2 : 0.8);
    if (who === 'machine') return;
    // Everybody waves in their own way.
    const a = who === 'oswin' ? Math.sin(t * 10) * 0.5 : who === 'mags' ? 0.15 : Math.sin(t * 4) * 0.25;
    x.save();
    x.translate(X + 32, -66 - hop);
    x.rotate(a);
    li('M0 12L12 -36', K, 11);
    el(13, -42, 7, 9, BO);
    x.restore();
  });
}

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

export function drawSailing(t: number, W: number, H: number, s: Sailing): void {
  if (calm) t = 0;
  t = Math.floor(t * 12) / 12;
  const tall = W < H;
  const z = tall ? Math.min(W / 400, H / 700) : Math.min(W / 860, H / 540);
  const horizon = H * (tall ? 0.36 : 0.43);
  bx(0, 0, W, H, BO);
  x.save();
  x.translate(W / 2, horizon);
  x.scale(z, z);
  x.save();
  x.translate(tall ? -40 : -120, -46);
  el(0, 0, 104, 104, R);
  for (let i = 0; i < 48; i++) {
    x.rotate((Math.PI * 2) / 48);
    cut(0, 108, 2, 118, 0, 126 + ((i * 53) % 34), i % 3 ? 1.4 : 3.2, R);
  }
  x.restore();
  // The happy couple, seeing you off.
  for (const [X, k] of tall
    ? [
        [-104, 0.42],
        [-14, 0.32],
      ]
    : [
        [-190, 0.5],
        [-70, 0.38],
      ]) {
    x.save();
    x.translate(X, 6);
    x.scale(k, k);
    beast(t + X);
    x.restore();
  }
  bx(-4000, 0, 8000, 4000, K);
  for (let i = 0; i < 80; i++) {
    const X = ((((i * 157 - t * 26) % 1300) + 1300) % 1300) - 650,
      y = 4 + ((i * 29) % (tall ? 250 : 118));
    cut(X, y, X + 20, y - 4, X + 28 + ((i * 19) % 50), y - 1, i % 5 ? 1.4 : 3, i % 3 ? BO : B3);
  }
  const place = tall ? [0, 74] : [218, 62];
  const u = calm ? 1 : clamp((t - s.since) / 0.9);
  const slide = 1 - (1 - u) ** 3;
  const pass = (p: NonNullable<Sailing['now']>, X: number): void => {
    x.save();
    x.translate(place[0] + X, place[1] + Math.sin(t * 1.5) * 4);
    x.rotate(Math.sin(t * 1.1) * 0.025);
    x.scale(1.12, 1.12);
    if (p.kind === 'town') town(t, p.who);
    else if (p.kind === 'office') office(t, s.left);
    else AFLOAT[p.who]?.(t, p.fate);
    water(t, 176);
    x.restore();
  };
  const off = tall ? 460 : 640;
  if (s.was && u < 1) pass(s.was, -off * slide);
  if (s.now) pass(s.now, off * (1 - slide));
  x.save();
  x.translate(tall ? 0 : -214, (tall ? 232 : 106) + Math.sin(t * 1.7) * 3);
  x.rotate(Math.sin(t * 1.7) * 0.02);
  if (tall) x.scale(0.92, 0.92);
  // On a tall screen whoever you're passing is right above the funnels.
  ship(t, s.sailed, !tall);
  water(t, 200);
  x.restore();
  x.restore();
}
