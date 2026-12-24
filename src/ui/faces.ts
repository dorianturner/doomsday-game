/** Everybody who isn't staff: the sellers in the pit and the clients in your waiting room. Drawn from the chin up, standing at 0,0. */
import { calm } from './dom';
import {
  block,
  cut,
  chip,
  OWN,
  B2,
  B3,
  BO,
  K,
  K2,
  R,
  bx,
  el,
  flame,
  hB,
  hK,
  li,
  seg,
  pa,
  stamp,
  shape,
  x,
} from './ink';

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
const collar = () => pa('M-21 -57L0 -34L21 -57L15 -61L0 -54L-15 -61Z', BO);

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
      const hair =
        'M-36 -95Q-52 -101 -42 -117Q-56 -157 -29 -191Q-43 -206 -14 -203C9 -225 48 -210 36 -183Q56 -145 40 -126L37 -96Z';
      block(hair, BO);
      x.save();
      x.clip(shape(hair));
      for (let i = 0; i < 11; i++) cut(-53, -156 + 7 * i, 20, -183 + 6 * i, 49, -212 + 7 * i, i % 3 ? 1.6 : 4);
      pa('M-27 -135L44 -199L42 -93Z', hK);
      x.restore();
      for (let i = 0; i < 3; i++) el(28 + i * 8, -182 + i * 6, 3, 3, R);
    },
    over: () => {
      for (const k of [-1, 1]) {
        x.save();
        x.scale(k, 1);
        li('M2 -107L38 -119L30 -96Q15 -80 6 -95Z', R, 5);
        cut(3, -107, 18, -105, 35, -114, 4);
        el(34, -89, 4, 6, R);
        x.restore();
      }
      pa('M-30 -66L0 -46L30 -66L20 -70L0 -55L-20 -70z', BO);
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
      for (const k of [-1, 1]) {
        cut(35 * k, -109, 50 * k, -119, 54 * k, -100, 2);
        seg(30 * k, -136, 7 * k, -117, K, 3);
        cut(26 * k, -96, 17 * k, -81, 5 * k, -94, 2.2);
      }
      collar();
      bow(-50);
      bx(50, -60, 12, 46, BO);
      bx(50, -60, 12, 46, hK);
      el(56, -15, 11, 9, BO);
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
      for (let i = 0; i < 6; i++) cut(-30 + i * 5, -201, -30 + i * 4, -185, -28 + i * 4, -161, 1.5, B2);
      for (let i = -4; i <= 4; i++) el(i * 11, -18 - i * i * 1.1, 2.5, 2.5, K);
      li('M-29 -108L-7 -112M7 -113L30 -105', K, 3);
    },
  },
  bishop: {
    w: 37,
    h: 46,
    brow: 0.6,
    over: () => {
      pa('M-40 -130Q-52 -180 0 -232Q52 -180 40 -130Q0 -118 -40 -130z', BO);
      pa('M6 -226Q52 -180 40 -130Q26 -124 14 -123z', hK);
      li('M0 -222V-128M-20 -176H20', OWN.church, 9);
      li('M-32 -143Q-30 -181 0 -217L32 -141Q3 -133 -32 -143Z', K, 2);
      pa('M-27 -150l8 -10 6 10 -6 6ZM15 -150l6 -10 6 10 -6 6Z', K);
      cut(-20, -130, 4, -125, 35, -135, 3);
      cut(-10, -74, -5, -71, 6, -76, 2);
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
      for (let i = 0; i < 10; i++) el(-22 + (i % 3) * 4, -82 + (i % 4) * 3, (i % 3) + 0.6, 1.8, B3);
      li('M-42 -90L-32 -53L-9 -38M42 -80L31 -58L3 -33M-12 -33L-17 -5', B2, 2);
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
    w: 43,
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
      cut(-33, -115, -36, -143, 10, -139, 5);
      cut(-22, -128, 0, -144, 31, -130, 3);
      li('M-24 -50L-33 -11M-17 -44L-18 -15M23 -44L28 -17', BO, 3);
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
      li('M-23 -102l8 -6M11 -96l12 -11', BO, 2.4);
      cut(-32, -136, -24, -147, -13, -146, 1.5, BO);
      if (m.talk < 0.25) cut(-11, -68, -6, -65, 6, -65, 1.3);
      collar();
      pa('M-2 -50L10 -46L4 -38L16 2H2L-4 -40z', R);
      const d = (m.t * 0.6) % 1;
      pa(`M-30 ${-76 + d * 70}q-5 10 0 13q5 -3 0 -13z`, B2);
    },
  },
  pip: {
    w: 45,
    h: 42,
    brow: 1.4,
    over: () => {
      pa('M-40 -92Q-46 -144 0 -146Q46 -144 40 -92L34 -112H-34z', K);
      li('M-34 -113H34M-30 -136Q0 -144 28 -136', B3, 2);
      pa('M-41 -118L-45 -91L-32 -109L-27 -104L-19 -117L-6 -110L2 -122L18 -111L22 -116L42 -99L35 -124Z', K);
      li('M-33 -116Q-19 -134 19 -125M-21 -131L0 -134', B3, 1.8);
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
    w: 50,
    h: 47,
    under: () => {
      block('M-79 3Q-83 -57 -41 -63L44 -69Q85 -48 79 4', K, B2, 2);
      pa('M-71 -5Q-70 -43 -38 -61L-58 0ZM51 -58Q78 -34 70 -3Z', hB);
      block('M-40 -108C-81 -146 -68 -73 -44 -87M33 -109C68 -135 71 -92 42 -87', BO);
    },
    over: (m) => {
      pa(
        'M-50 -102Q-56 -152 -9 -147C22 -158 50 -134 43 -102L34 -119L41 -113L25 -137Q-12 -113 -30 -122Q-8 -120 9 -142Q-17 -126 -36 -134ZM-39 -137L-42 -103L-32 -118Z',
        K,
      );
      li('M-49 -119Q-46 -148 -18 -144M-37 -138Q-20 -130 2 -143M18 -142Q39 -136 40 -120', B3, 1.7);
      cut(-47, -81, -43, -64, -21, -67);
      cut(42, -89, 44, -65, 18, -66);
      cut(-19, -64, -6, -53, 13, -61, 1.6);
      cut(-22, -59, 1, -43, 22, -61, 2.5);
      for (const k of [-1, 1]) {
        cut(k * 13, -89, k * 21, -87, k * 24, -76, 1.7);
        for (let i = 0; i < 3; i++) cut(k * (29 + i * 4), -94, k * (31 + i * 4), -89, k * (33 + i * 4), -86, 1.2);
      }
      el(32, -78, 2, 2, K);
      block('M-14 -50L13 -51L11 -41H-15Z', FACE);
      counting(m.t);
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
    w: 31,
    h: 52,
    brow: 1,
    under: () => {
      block('M-63 2Q-49 -74 -19 -69L-12 -80L2 -51L30 -80L28 -60L45 -55L60 4', K, B3, 2);
      pa('M-31 -85L-9 -61L19 -26L34 -75L30 -39L10 -3Z', BO);
      pa('M-37 -121L-22 -134L-25 -78L-38 -98Z', K);
    },
    over: (m) => {
      x.save();
      x.translate(0, -136);
      x.rotate(0.12);
      block('M-54 -4L-31 -9L-43 -80Q-13 -87 25 -81L28 -12L54 -10L47 -3Q7 6 -54 1Z', K, B2, 2);
      pa('M-39 -78L-31 -14L-17 -16L-29 -80Z', hB);
      pa('M-33 -23Q-9 -17 27 -25L28 -11Q7 -5 -31 -10Z', R);
      li('M-49 -2Q13 1 51 -8M-31 -19L-27 -17', B2, 1.5);
      x.restore();
      block(
        'M-60 -89Q-64 -75 -41 -82Q-13 -94 -4 -82Q9 -96 37 -84Q53 -80 53 -95Q64 -66 28 -75Q9 -74 -3 -81Q-31 -65 -57 -75Q-67 -79 -60 -89Z',
        K,
        K,
        1,
      );
      cut(-60, -83, -55, -69, -20, -82, 1.2, B2);
      li('M27 -99Q52 -73 27 -29M25 -59L16 -52', B3, 1.6);
      x.strokeStyle = K;
      x.lineWidth = 2.5;
      x.beginPath();
      x.arc(14, -102, 14, 0, 7);
      x.stroke();
      li('M8 -95l10 -12', BO, 2);
      bow(-33);
      el(-27, -25, 8, 10, R);
      cut(-31, -28, -16, -34, -30, -21, 2, K);
      examine(m.t);
    },
  },
};

// A held pose costs one drawing. Move the eyes first, then the hand follows.
const pose = (t: number, period: number, hold: number) => {
  const frame = Math.floor(t * 12) % period;
  if (frame >= hold) return 0;
  return frame === 0 ? -0.13 : frame === 1 ? 0.35 : frame === 2 ? 1.14 : frame === hold - 1 ? 0.33 : 1;
};

function counting(t: number) {
  const j = pose(t, 23, 12);
  x.save();
  x.translate(12 * j, -5 * j);
  block('M-68 3Q-64 -26 -51 -32L-39 -15L-44 2', K, B2, 2);
  block('M-57 -26Q-64 -34 -49 -38L-27 -33L-22 -15L-46 -11Z', BO);
  chip(-37, -37, 20, 7);
  chip(-37, -43, 20, 6);
  li('M-49 -26l12 -3M-47 -20l10 -3', K, 1.5);
  x.restore();
  x.save();
  x.translate(-6 * j, -10 * j);
  block('M65 6L41 -8L34 -32Q61 -32 65 6', K, B2, 2);
  block(
    'M46 -15Q49 -27 43 -35L38 -33L35 -39L27 -38Q26 -47 19 -43L-6 -36Q-9 -30 -2 -30L14 -32Q2 -25 9 -22L14 -22Q12 -15 17 -15Q20 -8 29 -10L41 -10Z',
    FACE,
  );
  block('M43 -35L54 -31L50 -9L41 -9Z', BO);
  li('M14 -22l13 -6M17 -15l13 -8M24 -11l11 -8', K, 1.8);
  for (const [a, b] of [
    [22, -35],
    [33, -18],
  ]) {
    el(a, b, 6, 6, K);
    el(a, b, 5, 5, B2);
    el(a, b, 3, 3, R);
    el(a - 1, b - 1, 1, 1, BO);
  }
  x.restore();
}

function examine(t: number) {
  x.save();
  const f = pose(t, 67, 26);
  x.translate(49 + 10 * f, -20 - 39 * f);
  x.rotate(f * 0.37);
  block('M14 72L-10 3L9 -4L21 22L25 61Z', K, B3, 2);
  block('M-11 8L-14 -1L9 -8L13 1Z', BO);
  block(
    'M-9 0C-20 -12 -19 -23 -14 -23L-8 -15L-9 -36Q-5 -43 -3 -34L0 -23L2 -39Q6 -42 7 -36L7 -20Q14 -26 12 -15L7 -4Z',
    FACE,
  );
  cut(-10, -13, -4, -7, 3, -9);
  if (f > 1) li('M-20 -28l-7 -4M12 -38l3 -8', BO);
  x.restore();
}

const jaws: Record<string, string> = {
  crumb:
    'M-45 -108C-46 -151 -6 -153 14 -143Q38 -137 40 -110C70 -96 59 -62 36 -58Q-4 -38 -43 -62C-71 -73 -60 -101 -45 -108Z',
  vane: 'M-31 -129Q-14 -159 30 -134L22 -93L35 -51Q29 -39 6 -36L-5 -60L-30 -92Z',
  bishop: 'M-36 -133L39 -130L20 -64L3 -42L-15 -64Z',
  pip: 'M-44 -111C-45 -156 45 -147 45 -109L51 -90Q36 -53 1 -58C-36 -55 -55 -84 -44 -111Z',
  hoshino: 'M-34 -135Q-4 -151 32 -131L35 -88L25 -58L-8 -49L-28 -65L-34 -87Z',
  thrupp: 'M-42 -122L40 -127L44 -77L27 -52L-31 -56L-44 -85Z',
  miracle: 'M-36 -119Q-2 -166 33 -119L31 -94Q57 -45 0 -55Q-38 -55 -31 -98Z',
  dray: 'M-41 -133Q0 -155 37 -135L41 -92Q64 -54 12 -57Q-43 -41 -37 -82Z',
  pellow: 'M-41 -120Q0 -163 39 -124L38 -94Q50 -62 4 -55Q-50 -65 -39 -88Z',
};
const noses: Record<string, string> = {
  vane: 'M-4 -101L-18 -82L5 -87',
  crumb: 'M-7 -98C-17 -85 -5 -81 6 -86Q12 -89 7 -96',
  bishop: 'M0 -110L-9 -80L6 -86',
  pip: 'M-1 -96Q-11 -88 0 -89L4 -91',
  hoshino: 'M-3 -99L-9 -85L3 -83',
  miracle: 'M-3 -98C-15 -77 4 -82 7 -91',
};
/** All the room anybody ever takes up, hats, hands and all. */
const ROOM = [-150, -300, 150, 80] as const;
/** Everybody has twelve drawings a second, but not all at the same moment, or that's the frame that's late. */
const turn = new Map<string, number>();
export function drawFace(who: string, mood: Mood): void {
  if (!turn.has(who)) turn.set(who, (turn.size * 5) % 12);
  const m = {
    ...mood,
    t: calm ? 0 : Math.floor(mood.t * 12 + turn.get(who)! / 12) / 12,
    talk: Math.round(mood.talk * 4) / 4,
    look: Math.round(mood.look / 6) * 6,
    mood: Math.round(mood.mood * 50) / 50,
  };
  // Somebody about to go off changes every frame, and takes up more room than this.
  if (m.swell !== 1) return paintFace(who, m);
  stamp(`${who} ${m.t} ${m.talk} ${m.look} ${m.mood}`, ROOM, () => paintFace(who, m));
}
function paintFace(who: string, m: Mood): void {
  const s = SPECS[who] ?? SPECS.harbour;
  const { w, h } = s;
  const { t } = m;
  const flick = who === 'crumb' ? pose(t, 59, 14) - pose(t + 2.25, 59, 20) : who === 'vane' ? pose(t, 67, 26) : 0;
  m = { ...m, look: m.look + flick * 270 };

  const cy = -98;
  // coat
  const coat = 'M-72 5L-65 -25L-66 -30Q-55 -54 -13 -66L23 -65L57 -45L67 -16L72 5Z';
  pa(coat, s.coat ?? K);
  x.save();
  x.clip(shape(coat));
  pa('M-70 4C-70 -46 -46 -66 -10 -66C-36 -40 -40 -18 -38 4z', hB);
  x.restore();
  li('M-69 2C-69 -46 -46 -65 -10 -66', B2, 2.4);

  li('M-65 -20L-67 -27L-57 -38M-22 -55L-41 -41L-34 -35L-41 -32L-19 2M19 -59L42 -44L36 -38L44 -31L25 -5', B3, 1.6);
  cut(-46, -36, -61, -28, -69, -4, 2.7, BO);
  cut(44, -42, 68, -36, 72, 2, 2.5, B2);
  // The head grows from the neck, which is the whole joke.
  x.save();
  x.translate(0, -60);
  const wob = m.swell > 1.25 ? Math.sin(m.t * 34) * (m.swell - 1.2) * 3.4 : 0;
  x.translate(wob, 0);
  x.rotate(flick * 0.052);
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
      const f =
        jaws[who === 'lemon' ? 'pip' : who] ??
        `M${-w} ${cy - 8}C${-w} ${cy - h * 1.15} ${w} ${cy - h * 1.15} ${w} ${cy - 8}C${w} ${cy + h * 0.5} ${w * 0.6} ${cy + h} 0 ${cy + h}C${-w * 0.6} ${cy + h} ${-w} ${cy + h * 0.5} ${-w} ${cy - 8}z`;
      block(f, s.skin ?? FACE);

      x.save();
      x.clip(shape(f));
      pa(
        `M${w * 0.4} ${cy - h * 1.2}C${w * 0.7} ${cy - 10} ${w * 0.6} ${cy + 20} ${w * 0.1} ${cy + h}H${w + 4}V${cy - h * 1.2}z`,
        hK,
      );
      if (who === 'crumb' || who === 'pip' || who === 'lemon') {
        x.globalAlpha = 0.23;
        for (const k of [-1, 1]) el(k * (w * 0.62), -87, 10, 6, R);
        x.globalAlpha = 1;
      }
      if (m.swell > 1.2)
        for (const k of [-1, 1])
          el(k * w * 0.62, cy + 12, 11, 8, `rgba(179,20,27,${Math.min(0.85, (m.swell - 1.15) * 1.3)})`);
      x.restore();
    }
    const wide =
      (Math.abs(happy) > 0.6 ? 2.5 : 0) +
      (who === 'pip' || who === 'lemon' ? 2.3 : who === 'bishop' ? -3 : who === 'crumb' || who === 'vane' ? -1.6 : 0);
    const blink = !calm && (Math.floor(t * 12) + who.charCodeAt(0)) % 61 < 2;
    for (const k of [-1, 1]) {
      if (s.kind === 'skull') {
        el(k * 15, cy - 2, 11 + wide, 12 + wide, K);
        el(k * 15 + px, cy - 1, 3, 3, happy > 0.5 ? R : BO);
      } else {
        x.save();
        x.translate(k * 15, cy - 3 + (k === 1 ? 0 : 1.5));
        x.rotate(k * -0.11);
        const narrow = ['crumb', 'vane', 'bishop', 'thrupp'].includes(who);
        x.scale(k === 1 ? 1 : 1.06, blink && who !== 'bishop' ? 0.1 : narrow ? 0.72 : 1);
        el(0, 0, 9.5 + wide, 10 + wide, '#f7f0de');
        x.strokeStyle = K;
        x.lineWidth = 1.8;
        x.stroke();
        el(px * 0.82, 1 - happy * 1.5, 3.4, 4.2, K);
        x.restore();
        cut(k * 7, -92, k * 15, -85, k * 24, -95, 1.2);

        const tilt = (s.brow ?? 0) * 5 + happy * -5;
        cut(k * 29, cy - 17 - tilt * 0.5, k * 18, -123 + (k === 1 ? 2 : -2), k * 4, cy - 16 + tilt, 4.6);
      }
    }
    if (s.kind === 'skull') {
      pa(`M0 ${cy + 10}l-5 10h10z`, K);
      bx(-18, cy + 25, 36, 12 + Math.max(0, happy) * 8 + m.talk * 7, K);
      for (let i = 0; i < 5; i++) bx(-16 + i * 7, cy + 25, 5, 6, BO);
    } else {
      if (s.kind !== 'none') li(noses[who] ?? 'M0 -97L-5 -86L3 -85', K, 1.9);
      if (s.kind !== 'none') {
        const my = cy + 26;
        if ((who === 'pip' || who === 'lemon') && happy >= 0) {
          pa(`M-19 -82Q-6 -73 21 -84Q9 ${-55 + m.talk * 4} -14 -68Z`, K);
          pa('M-11 -78L-4 -77L-5 -71L-12 -73ZM-2 -77L5 -78L7 -72H-2ZM11 -79L16 -81L14 -75H11Z', FACE);
          for (let i = 0; i < 6; i++) el((i % 2 ? 1 : -1) * (21 + i), -87 + (i % 3) * 3, 1, 1, K);
        } else if (who === 'crumb' && m.talk < 0.3 && happy > 0) cut(-16, -77, 1, -64, 20, -81, 4);
        else if (m.talk > 0.25) el(0, my, 10, 3 + m.talk * 7, K);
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
