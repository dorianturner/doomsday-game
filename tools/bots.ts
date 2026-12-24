/**
 * Robots that play thousands of rounds, to check the two promises the Pit makes:
 *
 *   1. The picture is always true. A player who watches it does well, and better the faster they are.
 *   2. Nobody gets paid for not looking. Always buying, always shorting and clicking at random make next to nothing.
 *
 * The five players differ in how much they can watch at once, how fast they are, and how often they misread a stall.
 * Run `npm run bots` after any change to sim/. Nobody uses anything that isn't on the screen.
 */
import { newCampaign, setupFor } from '../src/story/campaign';
import { pathToFileURL } from 'node:url';
import { DEALS, STANDS } from '../src/sim/content';
import {
  STANDARD_DAY,
  apply,
  threat,
  createDay,
  step,
  tell,
  type Day,
  type DaySetup,
  type Dir,
  type DealId,
  type StandId,
} from '../src/sim/day';

export interface Player {
  /** How many stalls they can follow at once and still keep up. */
  eyes: number;
  /** Seconds to get in, and to get out. */
  react: number;
  late: number;
  /** How often they get the wrong idea about a round altogether. */
  wrong: number;
  /** Doesn't look. Always bets this way. */
  blind?: Dir;
  reckless?: boolean;
  /** Deliberately take the wrong side until broke twice, then play normally. */
  bust?: boolean;
  /** Only ever touches this one. */
  only?: StandId;
}
export const PLAYERS: Record<string, Player> = {
  new: { eyes: 1, react: 1.3, late: 1.5, wrong: 0.38 },
  casual: { eyes: 2, react: 0.9, late: 1.0, wrong: 0.27 },
  steady: { eyes: 2, react: 0.7, late: 0.7, wrong: 0.17 },
  good: { eyes: 3, react: 0.5, late: 0.45, wrong: 0.1 },
  great: { eyes: 4, react: 0.35, late: 0.3, wrong: 0.04 },
};

// One decision per reaction interval. A missed or misread signal stays missed
// until a new cue. Closing a dormant position also takes a turn.
export function play(seed: number, w: Player | 'random', setup: DaySetup = STANDARD_DAY): Day {
  const d = createDay(seed, setup);
  let r = Math.abs(seed * 48271) % 2147483647;
  const roll = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const mind: Record<string, { key: string; want: number; at: number }> = {};
  let next = 0,
    visitor = d.moment,
    oblige = false;
  apply(d, { type: 'ring' });
  const set = (id: StandId, n: number) => apply(d, { id, type: n > 0 ? 'buy' : n < 0 ? 'short' : 'cash' });
  if (w !== 'random' && (w.blind || w.reckless))
    for (const id of d.board) if (!w.only || id === w.only) set(id, w.blind ?? (roll() < 0.5 ? 1 : -1));
  function think(w: Player) {
    if (w.blind) {
      for (const id of d.board) if (!w.only || w.only === id) set(id, w.blind);
      return;
    }
    if (w.bust && !(d.bailed && d.wealth.includes(0))) {
      for (const id of d.board) {
        const cue = threat(d, id) || tell(d, id).next;
        if (cue && d.pos[id]?.dir !== -cue) return set(id, -cue);
      }
      return;
    }
    const m = d.moment;
    if (visitor !== m) {
      visitor = m;
      oblige = roll() >= w.wrong;
    }
    if (m && oblige && d.t >= m.from + w.react) {
      const id = m.targets[0];
      if (m.kind === 'offer') return apply(d, { type: 'answer', n: m.answer });
      if (m.kind === 'slide' && d.t >= m.at + w.react * 0.6) return apply(d, { type: 'answer', n: 0 });
      if (m.kind === 'grace' && m.done >= 5) return apply(d, { type: 'answer', n: 0 });
      if (m.kind === 'dare' && tell(d, id).next && set(id, tell(d, id).next)) return true;
      if (m.kind === 'still' || (m.kind === 'foe' && m.who === 'hoshino')) return;
      if (m.kind === 'drill') {
        const held = d.board.find((i) => d.pos[i]);
        if (held) return set(held, 0);
      }
    }
    const cat = d.cats.find((c) => c.until)?.id;
    const held = Object.keys(d.pos).length;
    const choices: StandId[] = [];
    for (const id of d.board) {
      if (w.only && id !== w.only) continue;
      const t = tell(d, id),
        outside = threat(d, id);
      const key = [t.next, outside, t.clue].join('/');
      const old = d.pos[id]?.dir ?? 0;
      if (mind[id]?.key !== key) {
        const signal = outside || t.next;
        const miss = roll() < w.wrong * 0.7;
        const want = !signal ? (w.reckless ? old : 0) : miss ? old : roll() < w.wrong ? -signal : signal;
        mind[id] = { key, want, at: d.t + (old ? w.late : w.react) };
      }
      const a = mind[id];
      if (id === cat && !a.want) a.want = old || 1;

      if (d.t < a.at || old === a.want) continue;
      if (!old && held >= w.eyes && id !== cat) continue;
      choices.push(id);
    }
    const id = choices.sort((a, b) => mind[a].at - mind[b].at)[0];
    if (id) set(id, mind[id].want);
  }
  while (d.phase === 'market') {
    if (d.t >= next) {
      if (w === 'random') {
        set(d.board[Math.floor(roll() * d.board.length)], Math.floor(roll() * 3) - 1);
        next = d.t + 0.45;
      } else {
        const before = d.events.length;
        think(w);
        if (d.events.length !== before) next = d.t + w.react * (0.75 + roll() * 0.6);
      }
    }
    step(d);
    for (const e of d.events) if (e.type === 'closed') delete mind[e.id];
    d.events.length = 0;
  }
  return d;
}

export function quantiles(values: number[]): [number, number, number] {
  const v = values.slice().sort((a, b) => a - b);
  return [0.1, 0.5, 0.9].map((q) => v[Math.floor(v.length * q)]) as [number, number, number];
}

const alone = (id: StandId, by?: DealId, gift = false): DaySetup => ({
  ...STANDARD_DAY,
  chips: 12,
  // Only this one ever has anything put on it. The others are there so there's somebody to sue.
  board: [id, ...(['harbour', 'candle', 'lemon'] as StandId[]).filter((x) => x !== id)].slice(0, 3) as StandId[],

  deals: by ? { [id]: by } : {},
  gifts: gift ? [id] : [],
  keith: false,
});
/** Chips made in a day by somebody who only plays one stall, with somebody's deal on it or without. */
export function perDay(id: StandId, by?: DealId, who: Player = PLAYERS.steady, days = 150, gift = false): number {
  const setup = alone(id, by, gift);
  let sum = 0;
  for (let seed = 1; seed <= days; seed++) sum += play(seed, { ...who, only: id }, setup).hand - setup.chips;
  return sum / days;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const only = process.argv[2];
  const pc = (n: number) => `${Math.round(n * 100)}%`.padStart(5);
  if (only !== 'days') {
    console.log(
      'Chips made in a day by somebody who only plays this stall. The first two columns are for not looking.\n',
    );
    const n = (x: number) => x.toFixed(1).padStart(6);
    console.log(
      'stall'.padEnd(10),
      '  buys shorts |  steady  good |',
      Object.values(DEALS)
        .map((x) => x.name.slice(0, 7).padStart(8))
        .join(''),
    );
    for (const { id } of STANDS.filter((s) => !only || s.id === only)) {
      const normal = perDay(id);
      console.log(
        id.padEnd(10),
        n(perDay(id, undefined, { ...PLAYERS.steady, blind: 1 })),
        n(perDay(id, undefined, { ...PLAYERS.steady, blind: -1 })),
        '| ',
        n(normal),
        n(perDay(id, undefined, PLAYERS.good)),
        '|',
        (Object.keys(DEALS) as DealId[]).map((p) => n(perDay(id, p) - normal).padStart(8)).join(''),
      );
    }
  }
  if (!only || only === 'days') {
    const days = 300;
    console.log(
      `\n${days} campaign days each, rotating through all seven. Everybody starts with ${STANDARD_DAY.chips} chips.\n`,
    );
    console.log('player'.padEnd(16), 'bad day', 'typical', 'great day', ' rescued, ends >5', ' bailed out');
    const all: Record<string, Player | 'random'> = {
      'clicks at random': 'random',
      'always buys': { ...PLAYERS.steady, blind: 1 },
      'always shorts': { ...PLAYERS.steady, blind: -1 },
      reckless: { ...PLAYERS.new, eyes: 7, reckless: true },
      ...PLAYERS,
    };
    for (const [name, w] of Object.entries(all)) {
      const runs = Array.from({ length: days }, (_, i) =>
        play(i + 1, w, setupFor({ ...newCampaign(i + 1), day: (i % 7) + 1 })),
      );
      console.log(
        name.padEnd(16),
        quantiles(runs.map((r) => r.hand))
          .map((x) => String(x).padStart(7))
          .join(' '),
        pc(runs.filter((r) => r.bailed && r.hand > 5).length / days).padStart(16),
        pc(runs.filter((r) => r.bailed).length / days).padStart(12),
      );
    }
  }
}
