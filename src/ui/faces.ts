/** Everybody who isn't staff: the sellers in the pit and the clients in your waiting room. Drawn from the chin up, standing at 0,0. */
import { B2, B3, BO, K, K2, R, R2, bx, el, flame, hB, hK, li, pa, x } from './ink';

export interface Mood {
  t: number;
  /** -1 is despair, 1 is mania. */
  mood: number;
  /** Size of the head. 1 is normal. */
  swell: number;
  /** 0 to 1, how open the mouth is from talking. */
  talk: number;
  look: number;
}
interface Spec {
  w: number;
  h: number;
  skin?: string;
  coat?: string;
  /** No ordinary face: skull, screen, or nothing at all. */
  kind?: 'skull' | 'screen' | 'none';
  over?: (m: Mood) => void;
  under?: (m: Mood) => void;
  brow?: number;
}

const FACE = '#e9e0c8';
const bow = (y: number, c = R) => pa(`M0 ${y}l-17-9v18zM0 ${y}l17-9v18z`, c);
const collar = () => pa('M-22 -62L0 -34L22 -62L14 -70H-14z', BO);

/** What people are wearing this week. Arthur Pip buys a hat. */
export const wardrobe = { hat: false };

const SPECS: Record<string, Spec> = {
  /** You. Nobody has ever got a good look. */
  you: {
    w: 36,
    h: 44,
    kind: 'none',
    under: () => {
      pa('M-36 -106C-36 -150 36 -150 36 -106C36 -76 22 -54 0 -54S-36 -76 -36 -106z', K);
      li('M-36 -106C-36 -150 36 -150 36 -106C36 -76 22 -54 0 -54S-36 -76 -36 -106z', B2, 2.4);
      pa('M-52 -128H52L40 -138H-40z', K);
      bx(-30, -168, 60, 34, K);
      li('M-52 -128H52M-30 -136V-168H30V-136', B2, 2.4);
      for (const k of [-1, 1]) el(k * 14, -104, 5, 6, BO);
    },
    over: () => {
      collar();
      pa('M0 -60l-7 8l7 34l7 -34z', R);
    },
  },
  mags: {
    w: 34,
    h: 46,
    brow: 0.5,
    under: () => {
      pa('M-44 -86C-62 -150 -38 -226 2 -230C42 -226 62 -150 44 -86z', BO);
      for (let i = 0; i < 7; i++)
        li(`M${-40 + i * 13} -90C${-50 + i * 16} -150 ${-22 + i * 7} -206 0 -228`, K, i === 5 ? 6 : 1.5);
    },
    over: () => {
      for (const k of [-1, 1]) {
        x.strokeStyle = R;
        x.lineWidth = 6;
        x.beginPath();
        x.ellipse(k * 15, -101, 13, 11, 0, 0, 7);
        x.stroke();
        li(`M${k * 27} -107L${k * 38} -118`, R, 7);
      }
      pa('M-30 -66L0 -46L30 -66L20 -78L0 -60L-20 -78z', BO);
      el(0, -46, 7, 8, R);
    },
  },
  oswin: {
    w: 38,
    h: 42,
    brow: -0.5,
    under: () => {
      for (const k of [-1, 1]) pa(`M${k * 34} -112Q${k * 64} -132 ${k * 62} -102Q${k * 58} -78 ${k * 34} -82z`, BO);
    },
    over: (m) => {
      pa(
        'M-42 -112C-48 -150 -20 -164 0 -156L-4 -172L12 -156C36 -160 50 -140 42 -112C34 -130 22 -134 12 -128L4 -138L-6 -126L-18 -138L-28 -126C-36 -122 -40 -118 -42 -112z',
        K,
      );
      collar();
      bow(-50);
      bx(50, -60, 12, 46, BO);
      flame(56, -60, 1, m.t);
    },
  },
  dray: {
    w: 40,
    h: 42,
    brow: 0.5,
    over: () => {
      bx(-56, -146, 112, 9, K);
      bx(-34, -204, 68, 60, K);
      li('M-56 -146H56M-34 -146V-204H34', B2, 2.4);
      bx(-34, -160, 68, 12, '#6f9fe3');
      pa('M-26 -86Q-14 -96 0 -87Q14 -96 26 -86Q14 -76 0 -80Q-14 -76 -26 -86z', K);
      collar();
      bow(-50, '#6f9fe3');
      li('M-54 -44Q0 10 54 -44', '#6f9fe3', 9);
      el(0, -16, 12, 12, BO);
      el(0, -16, 6, 6, '#6f9fe3');
    },
  },
  bishop: {
    w: 37,
    h: 46,
    brow: 0.6,
    over: () => {
      pa('M-40 -130Q-52 -180 0 -232Q52 -180 40 -130Q0 -118 -40 -130z', BO);
      pa('M6 -226Q52 -180 40 -130Q26 -124 14 -123z', hK);
      li('M0 -222V-128M-20 -176H20', '#b48ae6', 9);
      li('M-40 -130Q-52 -180 0 -232Q52 -180 40 -130', K, 2.6);
      pa('M-30 -64L0 -22L30 -64L16 -72H-16z', BO);
      li('M0 -60V-30M-9 -50H9', '#b48ae6', 4);
    },
  },
  harbour: {
    w: 36,
    h: 44,
    over: () => {
      pa('M-58 -118Q0 -100 58 -118Q44 -160 0 -164Q-44 -160 -58 -118z', K);
      li('M-56 -118Q0 -101 56 -118M-38 -136Q0 -124 38 -136', B2, 2.4);
      pa('M14 -162Q46 -156 56 -119L30 -111z', hB);
      bx(-30, -40, 26, 13, BO);
      li('M-27 -36h20M-27 -31h13', K, 1.4);
    },
  },
  candle: {
    w: 33,
    h: 46,
    coat: K2,
    under: () => {
      pa('M-52 -52Q-64 -168 0 -178Q64 -168 52 -52z', K);
      li('M-51 -54Q-63 -167 0 -177Q63 -167 51 -54', B2, 2.4);
    },
    over: (m) => {
      bx(-7, -204, 14, 30, BO);
      bx(0, -204, 7, 30, hK);
      flame(0, -204, 1.1, m.t);
    },
  },
  machine: {
    w: 46,
    h: 42,
    kind: 'screen',
    under: () => {
      li('M-16 -150L-30 -186M16 -150L30 -186', B2, 3);
      el(-30, -188, 5, 5, R);
      el(30, -188, 5, 5, R);
    },
  },
  lifeboat: {
    w: 37,
    h: 42,
    over: () => {
      pa('M-44 -132Q0 -118 44 -132L38 -158H-38z', BO);
      pa('M-40 -133Q0 -120 40 -133L42 -124Q0 -110 -42 -124z', K);
      el(0, -144, 8, 8, R);
      x.strokeStyle = BO;
      x.lineWidth = 17;
      x.beginPath();
      x.ellipse(0, -26, 50, 26, 0, 0, 7);
      x.stroke();
      x.strokeStyle = R;
      x.setLineDash([22, 31]);
      x.stroke();
      x.setLineDash([]);
      li('M-30 -128L10 -108', K, 3);
      el(-16, -112, 12, 10, K);
    },
  },
  lemon: {
    w: 33,
    h: 36,
    brow: -0.6,
    over: () => {
      pa('M-38 -104Q-42 -148 0 -150Q42 -148 38 -104Q30 -122 0 -122Q-30 -122 -38 -104z', K);
      pa('M-20 -146L0 -178L20 -146z', BO);
      li('M-20 -146L0 -178L20 -146M-8 -158H8', K, 2);
      bow(-50);
    },
  },
  miracle: {
    w: 34,
    h: 43,
    over: (m) => {
      // A bath towel, worn with conviction.
      pa('M-38 -112Q-40 -148 0 -148Q40 -148 38 -112Q26 -132 0 -130Q-26 -132 -38 -112z', B2);
      pa('M-30 -74Q0 -50 30 -74L34 -40Q0 -20 -34 -40z', BO);
      li('M-30 -66Q0 -42 30 -66M-31 -54Q0 -30 31 -54', B3, 2);
      if (m.mood < 0)
        for (let i = 0; i < 3; i++) {
          const d = (m.t * 0.9 + i * 0.33) % 1;
          pa(`M${-26 + i * 26} ${-128 + d * 30}q-4 8 0 11q4 -3 0 -11z`, BO);
        }
    },
  },
  auction: {
    w: 31,
    h: 45,
    coat: K2,
    over: () => {
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          el(s * (25 + i * 2), -132 + i * 12, 10, 11, BO);
          el(s * (25 + i * 2), -132 + i * 12, 6, 6, B3);
        }
      li('M-23 -133Q0 -152 23 -133', BO, 15);
      bow(-44);
    },
  },
  land: {
    w: 33,
    h: 41,
    coat: K2,
    under: () => {
      el(22, -148, 17, 15, B2);
      li('M12 -156q10 6 20 0M11 -148q11 7 22 0', K, 1.6);
    },
    over: () => {
      pa('M-36 -106Q-34 -142 0 -142Q36 -142 36 -106Q22 -130 -4 -126Q-26 -124 -36 -106z', B2);
      li('M-30 -118Q-10 -134 20 -130', K, 1.6);
      x.strokeStyle = K;
      x.lineWidth = 2.6;
      for (const s of [-1, 1]) {
        x.beginPath();
        x.ellipse(s * 15, -100, 13, 10, 0, 0, 7);
        x.stroke();
      }
      // The rubber behind her ear.
      bx(34, -112, 18, 9, R, 2);
    },
  },
  /* ---------- clients ---------- */
  pellow: {
    w: 38,
    h: 41,
    coat: K2,
    under: () => {
      el(0, -152, 27, 23, B2);
      el(0, -120, 48, 36, BO);
      li('M-30 -146Q0 -128 30 -146M-42 -124Q-30 -150 0 -154Q30 -150 42 -124', K, 1.8);
    },
    over: () => {
      pa('M-40 -108Q-30 -134 0 -134Q30 -134 40 -108Q20 -124 0 -122Q-20 -124 -40 -108z', BO);
      x.strokeStyle = K;
      x.lineWidth = 2.6;
      for (const s of [-1, 1]) {
        x.beginPath();
        x.arc(s * 16, -100, 14, 0, 7);
        x.stroke();
      }
      for (let i = -3; i < 4; i++) el(i * 10, -50 + Math.abs(i) * -3.5, 5, 5, BO);
      el(0, -38, 5, 6, R);
    },
  },
  hoshino: {
    w: 34,
    h: 45,
    over: (m) => {
      pa('M-36 -108Q-42 -150 -8 -152Q40 -154 36 -108Q34 -126 18 -132Q-10 -128 -24 -136Q-34 -126 -36 -108z', K);
      li('M-26 -144Q0 -138 24 -146', B3, 1.5);
      for (const s of [-1, 1]) {
        li(`M${s * 7} -86q${s * 9} 8 ${s * 18} 0M${s * 8} -82q${s * 8} 7 ${s * 15} 0`, B3, 1.8);
        x.strokeStyle = K;
        x.lineWidth = 2.2;
        x.strokeRect(s * 16 - 12, -109, 24, 17);
      }
      li('M-4 -101h8', K, 2.2);
      collar();
      pa('M-2 -50L10 -46L4 -38L16 2H2L-4 -40z', R);
      const d = (m.t * 0.6) % 1;
      pa(`M-30 ${-76 + d * 70}q-5 10 0 13q5 -3 0 -13z`, B2);
    },
  },
  pip: {
    w: 35,
    h: 36,
    brow: 1.4,
    over: () => {
      pa('M-40 -92Q-46 -144 0 -146Q46 -144 40 -92L34 -112H-34z', K);
      li('M-34 -113H34M-30 -136Q0 -144 28 -136', B3, 2);
      collar();
      bow(-48);
      el(28, -24, 9, 7, BO);
      li('M22 -24h12', K, 1.5);
      if (!wardrobe.hat) return;
      // It's far too big for him.
      bx(-31, -190, 62, 50, '#f28b3c');
      bx(-31, -156, 62, 11, K);
      bx(-54, -145, 108, 9, '#f28b3c');
      li('M-31 -145V-190H31V-145M-54 -145H54V-136H-54z', K, 3);
    },
  },
  crumb: {
    w: 37,
    h: 44,
    under: () => {
      for (const s of [-1, 1]) {
        el(s * 42, -94, 13, 18, BO);
        el(s * 43, -93, 6, 10, B2);
      }
    },
    over: (m) => {
      pa('M-39 -100Q-48 -128 -30 -136Q-34 -118 -32 -104zM39 -100Q48 -128 30 -136Q34 -118 32 -104z', K);
      bx(-16, -60, 32, 11, BO);
      for (let i = 0; i < 3; i++) {
        const d = (m.t * 0.8 + i * 0.33) % 1;
        pa(`M${-26 + i * 26} ${-128 + d * 30}q-4 8 0 11q4 -3 0 -11z`, B2);
      }
    },
  },
  thrupp: {
    w: 41,
    h: 42,
    brow: 0.8,
    over: () => {
      pa('M-50 -118Q0 -104 50 -118Q46 -160 0 -164Q-46 -160 -50 -118z', K2);
      li('M-50 -118Q0 -104 50 -118Q46 -160 0 -164Q-46 -160 -50 -118', B2, 2.6);
      pa('M-5 -162L0 -198L5 -162z', BO);
      el(0, -136, 9, 11, R);
      pa('M0 -86Q-22 -98 -56 -76Q-30 -74 0 -78Q30 -74 56 -76Q22 -98 0 -86z', BO);
      li('M0 -84Q-22 -94 -50 -77M0 -84Q22 -94 50 -77', K, 1.6);
      for (let i = 0; i < 5; i++) bx(-40 + i * 11, -34, 8, 12, i % 2 ? R : BO);
    },
  },
  vane: {
    w: 32,
    h: 47,
    over: () => {
      for (const [y, w] of [
        [-146, 50],
        [-186, 42],
      ] as const) {
        bx(-w, y, w * 2, 7, K);
        bx(-w * 0.62, y - 40, w * 1.24, 41, K);
        bx(-w * 0.62, y - 9, w * 1.24, 8, y === -146 ? R : BO);
        li(`M${-w} ${y}H${w}M${-w * 0.62} ${y}V${y - 40}H${w * 0.62}V${y}`, B2, 2);
      }
      x.strokeStyle = K;
      x.lineWidth = 2.6;
      x.beginPath();
      x.arc(15, -102, 13, 0, 7);
      x.stroke();
      li('M28 -100Q38 -70 24 -44M-18 -80Q-8 -86 0 -81Q8 -86 18 -80', K, 2.2);
      collar();
      bow(-50);
      el(-34, -30, 9, 8, R);
    },
  },
};

export function drawFace(who: string, m: Mood): void {
  const s = SPECS[who] ?? SPECS.harbour;
  const { w, h } = s;
  const cy = -98;
  // coat
  const coat = 'M-70 4C-70 -46 -46 -66 0 -66S70 -46 70 4z';
  pa(coat, s.coat ?? K);
  x.save();
  x.clip(new Path2D(coat));
  pa('M-70 4C-70 -46 -46 -66 -10 -66C-36 -40 -40 -18 -38 4z', hB);
  x.restore();
  li('M-69 2C-69 -46 -46 -65 -10 -66', B2, 2.4);

  // The head grows from the neck, which is the whole joke.
  x.save();
  x.translate(0, -60);
  const wob = m.swell > 1.25 ? Math.sin(m.t * 34) * (m.swell - 1.2) * 3.4 : 0;
  x.translate(wob, 0);
  x.scale(m.swell * (1 + Math.sin(m.t * 9) * 0.02 * (m.swell - 1) * 4), m.swell);
  x.translate(0, 60);
  s.under?.(m);

  const happy = m.mood;
  const px = Math.max(-5, Math.min(5, m.look / 60));
  if (s.kind === 'screen') {
    bx(-w - 6, cy - h - 6, w * 2 + 12, h * 2 + 10, K2, 8);
    li(`M${-w - 6} ${cy + h}V${cy - h - 6}H${w + 6}V${cy + h + 4}H${-w - 6}z`, B2, 2.4);
    bx(-w + 2, cy - h + 2, w * 2 - 4, h * 2 - 8, K, 4);
    const c = m.swell > 1.3 ? '#f2483f' : FACE;
    bx(-22, cy - 16, 11, 14 + happy * 4, c);
    bx(11, cy - 16, 11, 14 + happy * 4, c);
    if (happy > 0.2) {
      bx(-22, cy + 12, 7, 7, c);
      bx(-15, cy + 17, 30, 7, c);
      bx(15, cy + 12, 7, 7, c);
    } else if (happy < -0.2) {
      bx(-22, cy + 21, 7, 7, c);
      bx(-15, cy + 14, 30, 7, c);
      bx(15, cy + 21, 7, 7, c);
    } else bx(-16, cy + 15, 32, 6 + m.talk * 8, c);
  } else {
    if (s.kind !== 'none') {
      const f = `M${-w} ${cy - 8}C${-w} ${cy - h * 1.15} ${w} ${cy - h * 1.15} ${w} ${cy - 8}C${w} ${cy + h * 0.5} ${w * 0.6} ${cy + h} 0 ${cy + h}C${-w * 0.6} ${cy + h} ${-w} ${cy + h * 0.5} ${-w} ${cy - 8}z`;
      pa(f, s.skin ?? FACE);
      x.save();
      x.clip(new Path2D(f));
      pa(
        `M${w * 0.4} ${cy - h * 1.2}C${w * 0.7} ${cy - 10} ${w * 0.6} ${cy + 20} ${w * 0.1} ${cy + h}H${w + 4}V${cy - h * 1.2}z`,
        hK,
      );
      if (m.swell > 1.2)
        for (const k of [-1, 1])
          el(k * w * 0.62, cy + 12, 11, 8, `rgba(179,20,27,${Math.min(0.85, (m.swell - 1.15) * 1.3)})`);
      x.restore();
    }
    const wide = Math.abs(happy) > 0.6 ? 2.5 : 0;
    for (const k of [-1, 1]) {
      if (s.kind === 'skull') {
        el(k * 15, cy - 2, 11 + wide, 12 + wide, K);
        el(k * 15 + px, cy - 1, 3, 3, happy > 0.5 ? R : BO);
      } else {
        el(k * 15, cy - 3, 9.5 + wide, 10 + wide, '#f7f0de');
        x.strokeStyle = K;
        x.lineWidth = 1.8;
        x.stroke();
        el(k * 15 + px, cy - 2 - happy * 1.5, 3.4, 4.2, K);
        const tilt = (s.brow ?? 0) * 5 + happy * -5;
        li(`M${k * 27} ${cy - 19 - tilt * 0.6}L${k * 6} ${cy - 18 + tilt}`, K, 3.4);
      }
    }
    if (s.kind === 'skull') {
      pa(`M0 ${cy + 10}l-5 10h10z`, K);
      bx(-18, cy + 25, 36, 12 + Math.max(0, happy) * 8 + m.talk * 7, K);
      for (let i = 0; i < 5; i++) bx(-16 + i * 7, cy + 25, 5, 6, BO);
    } else {
      if (s.kind !== 'none') li(`M0 ${cy + 4}l-4 10h7`, K, 1.8);
      if (s.kind !== 'none') {
        const my = cy + 26;
        if (m.talk > 0.25) el(0, my, 10, 3 + m.talk * 7, K);
        else if (happy > 0.55) {
          pa(`M-19 ${my - 7}Q0 ${my - 1} 19 ${my - 7}Q15 ${my + 15} 0 ${my + 16}Q-15 ${my + 15} -19 ${my - 7}z`, K);
          pa(`M-15 ${my - 5}Q0 ${my} 15 ${my - 5}L13 ${my + 1}Q0 ${my + 5} -13 ${my + 1}z`, BO);
        } else if (happy < -0.55)
          pa(`M-15 ${my + 10}Q-17 ${my - 8} 0 ${my - 9}Q17 ${my - 8} 15 ${my + 10}Q0 ${my + 2} -15 ${my + 10}z`, K);
        else li(`M-11 ${my}Q0 ${my + happy * 12} 11 ${my}`, K, 3);
      }
    }
  }
  s.over?.(m);
  if (m.swell > 1.35) {
    // Steam, and the beginning of a split.
    for (const k of [-1, 1])
      for (let i = 0; i < 3; i++)
        li(
          `M${k * (w + 10 + i * 8)} ${cy - 20 + i * 12}q${k * 10} ${-6 - Math.sin(m.t * 20 + i) * 4} ${k * 20} 0`,
          BO,
          2.4,
        );
    if (m.swell > 1.6) li(`M-6 ${cy - h}l7 9l-8 8l9 8`, R, 2.6);
  }
  x.restore();
}
