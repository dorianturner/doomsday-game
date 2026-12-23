/**
 * How everybody talks. Nobody in Grimble says real words out loud: they each make their own noise, at their own speed, so you
 * know who it is with your eyes shut. To add somebody, give them a line here, under the same name as their face.
 */
export interface Voice {
  wave: OscillatorType;
  /** How high, in Hz, and how far it wanders about from one syllable to the next, in semitones. */
  pitch: number;
  wander: number;
  /** Where each syllable ends up, as a multiple of where it started. Over 1 goes up, like a question. */
  bend: number;
  /** Seconds each syllable lasts, and seconds between them. */
  long: number;
  gap: number;
  /** The shape of their mouth: what note it rings at, and how tightly. Low is mumbling, and high is pinched. */
  mouth: number;
  tight: number;
  /** Set by measuring, so everybody at the desk is as loud as everybody else, and the stalls are a little behind them. */
  loud: number;
  /** A wobble, in Hz. */
  warble?: number;
  /** Breath, gravel or static. */
  rough?: number;
  /** Syllables in a row before they stop for breath. */
  breath: number;
}

export const VOICES: Record<string, Voice> = {
  // Staff. Mags has smoked since she was nine. Oswin has never finished a sentence at the pitch he started it. PENNY is a till.
  mags: {
    wave: 'sawtooth',
    pitch: 225,
    wander: 2,
    bend: 0.82,
    long: 0.09,
    gap: 0.115,
    mouth: 880,
    tight: 2,
    loud: 0.69,
    rough: 0.5,
    breath: 5,
  },
  oswin: {
    wave: 'triangle',
    pitch: 400,
    wander: 7,
    bend: 1.3,
    long: 0.05,
    gap: 0.062,
    mouth: 1500,
    tight: 1,
    loud: 0.84,
    breath: 9,
  },
  penny: {
    wave: 'square',
    pitch: 660,
    wander: 5,
    bend: 1,
    long: 0.045,
    gap: 0.09,
    mouth: 1900,
    tight: 3,
    loud: 0.4,
    breath: 4,
  },
  // Clients. A warbling landlady, a man speaking from under water, a squeak, a tremble, a bark and a drawl.
  pellow: {
    wave: 'triangle',
    pitch: 350,
    wander: 4,
    bend: 1.12,
    long: 0.13,
    gap: 0.14,
    mouth: 1000,
    tight: 1.5,
    loud: 0.51,
    warble: 9,
    breath: 4,
  },
  hoshino: {
    wave: 'sine',
    pitch: 150,
    wander: 1,
    bend: 0.94,
    long: 0.12,
    gap: 0.17,
    mouth: 360,
    tight: 1,
    loud: 0.39,
    warble: 3,
    breath: 3,
  },
  pip: {
    wave: 'square',
    pitch: 620,
    wander: 3,
    bend: 1.22,
    long: 0.045,
    gap: 0.07,
    mouth: 2400,
    tight: 2,
    loud: 0.52,
    breath: 7,
  },
  crumb: {
    wave: 'triangle',
    pitch: 230,
    wander: 5,
    bend: 1.06,
    long: 0.07,
    gap: 0.12,
    mouth: 900,
    tight: 1.5,
    loud: 0.9,
    warble: 13,
    breath: 2,
  },
  thrupp: {
    wave: 'sawtooth',
    pitch: 118,
    wander: 1,
    bend: 0.6,
    long: 0.09,
    gap: 0.16,
    mouth: 560,
    tight: 1.5,
    loud: 0.69,
    rough: 0.8,
    breath: 2,
  },
  vane: {
    wave: 'sawtooth',
    pitch: 190,
    wander: 3,
    bend: 0.78,
    long: 0.17,
    gap: 0.19,
    mouth: 1250,
    tight: 5,
    loud: 0.58,
    breath: 4,
  },
  // After hours. Dray is a filing cabinet. The Bishop is an organ. The Machine was built to sort the post.
  dray: {
    wave: 'square',
    pitch: 140,
    wander: 0.6,
    bend: 0.97,
    long: 0.07,
    gap: 0.105,
    mouth: 480,
    tight: 1,
    loud: 0.44,
    breath: 8,
  },
  bishop: {
    wave: 'sine',
    pitch: 110,
    wander: 0.4,
    bend: 1,
    long: 0.3,
    gap: 0.26,
    mouth: 300,
    tight: 0.7,
    loud: 0.28,
    warble: 5,
    breath: 5,
  },
  machine: {
    wave: 'square',
    pitch: 480,
    wander: 12,
    bend: 1,
    long: 0.035,
    gap: 0.055,
    mouth: 1200,
    tight: 1,
    loud: 0.37,
    rough: 0.2,
    breath: 6,
  },
  // It's nine thousand years old, and it's very sorry to bother you.
  thing: {
    wave: 'sine',
    pitch: 880,
    wander: 2,
    bend: 1.1,
    long: 0.09,
    gap: 0.15,
    mouth: 1700,
    tight: 2,
    loud: 0.36,
    warble: 6,
    breath: 3,
  },
  // The stalls. They only ever shout.
  harbour: {
    wave: 'sawtooth',
    pitch: 250,
    wander: 3,
    bend: 1.15,
    long: 0.08,
    gap: 0.1,
    mouth: 1300,
    tight: 2,
    loud: 0.37,
    breath: 3,
  },
  candle: {
    wave: 'sine',
    pitch: 205,
    wander: 0.5,
    bend: 1,
    long: 0.2,
    gap: 0.19,
    mouth: 420,
    tight: 1,
    loud: 0.14,
    warble: 6,
    breath: 3,
  },
  lemon: {
    wave: 'square',
    pitch: 590,
    wander: 2,
    bend: 1.3,
    long: 0.06,
    gap: 0.085,
    mouth: 2300,
    tight: 2,
    loud: 0.25,
    breath: 4,
  },
  miracle: {
    wave: 'triangle',
    pitch: 290,
    wander: 8,
    bend: 1.25,
    long: 0.11,
    gap: 0.13,
    mouth: 1100,
    tight: 1.5,
    loud: 0.35,
    warble: 11,
    breath: 3,
  },
  lifeboat: {
    wave: 'sawtooth',
    pitch: 300,
    wander: 1,
    bend: 1.4,
    long: 0.13,
    gap: 0.15,
    mouth: 1500,
    tight: 2.5,
    loud: 0.29,
    breath: 2,
  },
  auction: {
    wave: 'triangle',
    pitch: 215,
    wander: 4,
    bend: 1.3,
    long: 0.055,
    gap: 0.08,
    mouth: 990,
    tight: 2,
    loud: 0.54,
    breath: 4,
  },
  land: {
    wave: 'triangle',
    pitch: 270,
    wander: 2,
    bend: 0.75,
    long: 0.07,
    gap: 0.13,
    mouth: 800,
    tight: 2,
    loud: 0.44,
    rough: 0.35,
    breath: 2,
  },
};

/** One syllable: when, how far off their usual note, the shape of the mouth, what it starts with, and whether it's leant on. */
export interface Syllable {
  at: number;
  up: number;
  vowel: 'a' | 'e' | 'i' | 'o' | 'u';
  start: 't' | 's' | '-';
  hard: boolean;
  /** How long it lasts. */
  long: number;
}
/** Nobody goes on for longer than this, however long the line is. */
const BREATH = 3.4;

/**
 * Turns a line into talking. Every syllable written is one spoken, with its own vowel, so it has the rhythm of the words. They
 * stop at commas and full stops, lean on *starred* words, drift down as they go, and go up for a question.
 */
export function speech(who: string, text: string): Syllable[] {
  const v = VOICES[who];
  if (!v) return [];
  const out: Syllable[] = [];
  let at = 0;
  let starred = false;
  let run = 0;
  for (const word of text.split(/\s+/)) {
    if (/^\W*\*/.test(word)) starred = true;
    const groups = [...word.toLowerCase().matchAll(/([^aeiouy\W\d_]*)([aeiouy]+)/g)];
    // An e on the end doesn't usually make a sound.
    if (groups.length > 1 && /[^aeiouy\W]e\W*$/i.test(word)) groups.pop();
    if (!groups.length && /[a-z\d]/i.test(word)) groups.push(['', '', 'a'] as unknown as RegExpExecArray);
    groups.forEach(([, before, vowels], i) => {
      if (at > BREATH) return;
      const vowel = (vowels[0] === 'y' ? 'i' : vowels[0]) as Syllable['vowel'];
      const hard = starred && i === 0;
      // The same line always sounds the same.
      const seed = (vowels.charCodeAt(0) * 7 + (before.charCodeAt(0) || 3) * 5 + out.length * 3) % 11;
      const long = Math.max(v.long * 1.3, 0.075) * (hard ? 1.35 : 1);
      out.push({
        at,
        up: ((seed - 5) / 5) * v.wander - Math.min(2, run * 0.2) + (hard ? 3 : 0),
        vowel,
        start: /^[ptkbdgcqx]/.test(before) ? 't' : /^[sfzhvj]/.test(before) ? 's' : '-',
        hard,
        long,
      });
      at += v.gap * (hard ? 1.3 : 1) * (++run % (v.breath * 2) ? 1 : 1.7);
    });
    if (/\*\W*$/.test(word)) starred = false;
    const last = out[out.length - 1];
    if (last && /[.!?…]\W*$/.test(word)) {
      last.up += /\?\W*$/.test(word) ? 4 : /!\W*$/.test(word) ? 1.5 : -2;
      last.long *= 1.3;
      at += v.gap * 1.8;
      run = 0;
    } else if (/[,;:—]\W*$/.test(word)) at += v.gap * 0.9;
  }
  return out;
}
