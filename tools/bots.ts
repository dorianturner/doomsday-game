/**
 * Robots that play thousands of rounds, to check the two promises the Pit makes:
 *
 *   1. The picture is always true. A player who watches it does well, and better the faster they are.
 *   2. Nobody gets paid for not looking. Always buying, always shorting and clicking at random make next to nothing.
 *
 * The five players differ in how much they can watch at once, how fast they are, and how often they misread a stall.
 * Run `npm run bots` after any change to sim/. Nobody uses anything that isn't on the screen.
 */
import { pathToFileURL } from 'node:url';
import { DEALS, STANDS } from '../src/sim/content';
import {
  STANDARD_DAY,
  apply,
  cap,
  createDay,
  open,
  openStalls,
  placed,
  step,
  tell,
  type Day,
  type DaySetup,
  type Dir,
  type Power,
  type StandId,
} from '../src/sim/day';

/** What a careful player would want to be holding on this stall right now: buying, shorting or nothing. */
export function read(d: Day, id: StandId): -1 | 0 | 1 {
  const s = d.stands[id];
  const t = tell(d, id);
  const had = d.pos[id]?.dir ?? 0;
  if (t.ask) return t.next;
  if (id === 'harbour') return had ? t.next : d.t - s.n.at < 2.5 ? t.next : 0;
  if (id === 'candle' && s.phase === 'live') return 1;
  // Nothing new to see, so you leave it as it is.
  return had;
}

export interface Player {
  /** How many stalls they can have chips on at once and still keep up. */
  eyes: number;
  /** Seconds to get in, and to get out. */
  react: number;
  late: number;
  /** How often they get the wrong idea about a round altogether. */
  wrong: number;
  /** Doesn't look. Always bets this way. */
  blind?: Dir;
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

/** Things people ask for, while the market goes on. `sure` is whether they're paying attention this time. */
function oblige(d: Day, w: Player, roll: () => number, sure: { m: unknown; yes: boolean }): 'still' | StandId[] | null {
  const m = d.moment;
  if (!m) return null;
  if (sure.m !== m) Object.assign(sure, { m, yes: roll() > w.wrong });
  const taken = d.jobs.some((j) => j.client === m.who && j.status === 'open');
  const seen = d.t - m.from > w.react + 0.4;
  if (m.kind === 'offer' && seen) {
    const right = sure.yes || !(m.who === 'machine' || m.version === 2) ? m.answer : (m.answer + 1) % 3;
    apply(d, { type: 'answer', n: right });
    return null;
  }
  if (m.kind === 'foe')
    return m.who === 'hoshino'
      ? sure.yes && d.t > m.at - 0.5
        ? 'still'
        : null
      : (m.targets.forEach((id) => sure.yes && seen && m.who !== 'vane' && apply(d, { type: 'cash', id })), null);
  if (!taken || !sure.yes) return null;
  switch (m.kind) {
    case 'still':
      return d.t > m.at - 0.5 ? 'still' : null;
    case 'says':
      if (m.hat && seen) apply(d, { type: m.dir > 0 ? 'buy' : 'short', id: m.targets[0] });
      return m.hat ? null : m.targets;
    case 'grace':
      return m.targets;
    case 'drill':
      if (seen) for (const id of d.board) apply(d, { type: 'cash', id });
      return 'still';
    case 'charge':
      if (seen) for (const id of openStalls(d).slice(0, 2)) if (!d.pos[id]) apply(d, { type: 'buy', id });
      return 'still';
  }
  return null;
}

/** Plays a whole day. Player randomness is separate from the day's, so everybody sees the same days. */
export function play(seed: number, w: Player | 'random', setup: DaySetup = STANDARD_DAY): Day {
  const d = createDay(seed, setup);
  let r = (seed * 48271) % 2147483647;
  const roll = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const mind: Record<string, { want: number; t: number; key: string; bad: boolean; skip: boolean }> = {};
  const fed: Record<string, number> = {};
  const sure = { m: null as unknown, yes: true };
  apply(d, { type: 'ring' });
  while (d.phase === 'market') {
    const duty = w === 'random' ? null : oblige(d, w, roll, sure);
    for (const id of openStalls(d)) {
      if (!open(d, id) || duty === 'still' || (w !== 'random' && w.only && w.only !== id)) continue;
      const p = d.pos[id];
      if (w === 'random') {
        if (roll() < 0.03)
          apply(d, p && roll() < 0.6 ? { type: 'cash', id } : { type: roll() < 0.5 ? 'buy' : 'short', id });
        continue;
      }
      const s = d.stands[id];
      const on = id === 'harbour' || s.phase === 'gather' || s.phase === 'live';
      let want = w.blind ? (on ? w.blind : 0) : read(d, id);
      const t = tell(d, id);
      // A new thing to look at is a new chance to get it wrong.
      const key = `${s.rounds}${s.phase === 'dark'}${t.ask ? t.clue : ''}${id === 'harbour' ? s.n.at : ''}`;
      const m = (mind[id] ??= { want: 0, t: 0, key: '', bad: false, skip: false });
      if (m.key !== key && (t.ask || !m.key)) Object.assign(m, { key, bad: roll() < w.wrong, skip: roll() < 0.15 });
      if (m.bad && t.ask) want = -want as Dir;
      const cat = d.cats.some((c) => c.id === id) && d.jobs.some((j) => j.kind === 'cat' && j.status === 'open');
      // One chip by the cat, whatever it's doing.
      if (cat && !want && !w.blind) want = p?.dir ?? (t.next || 1);
      if (m.want !== want) Object.assign(m, { want, t: d.t });
      if (d.t - m.t < (p ? w.late : w.react)) continue;
      if (Array.isArray(duty) && duty.includes(id)) continue;
      if (p && p.dir !== want) {
        apply(d, { type: 'cash', id });
        continue;
      }
      if (!want || m.skip || d.t > d.setup.seconds - 3) continue;
      if (!p && Object.keys(d.pos).length >= w.eyes + (cat ? 1 : 0)) continue;
      // Half of what's in hand, one press at a time.
      if (!p) fed[`${id}n`] = cat && !t.ask ? 1 : Math.ceil(d.hand / 2);
      if (placed(d, id) < Math.min(cap(d, id), fed[`${id}n`]) && d.t - (fed[id] ?? -9) > 0.15) {
        fed[id] = d.t;
        apply(d, { type: want > 0 ? 'buy' : 'short', id });
      }
    }
    step(d);
    d.events.length = 0;
  }
  return d;
}

export function quantiles(values: number[]): [number, number, number] {
  const v = values.slice().sort((a, b) => a - b);
  return [0.1, 0.5, 0.9].map((q) => v[Math.floor(v.length * q)]) as [number, number, number];
}

const alone = (id: StandId, by?: Power, gift = false): DaySetup => ({
  ...STANDARD_DAY,
  chips: 12,
  // Only this one ever has anything put on it. The others are there so there's somebody to sue.
  board: [id, ...(['harbour', 'candle', 'lemon'] as StandId[]).filter((x) => x !== id)].slice(0, 3) as StandId[],
  busy: [2, 2, 2],
  deals: by ? { [id]: by } : {},
  gifts: gift ? [id] : [],
  keith: false,
});
/** Chips made in a day by somebody who only plays one stall, with somebody's deal on it or without. */
export function perDay(id: StandId, by?: Power, who: Player = PLAYERS.steady, days = 150, gift = false): number {
  const setup = alone(id, by, gift);
  let sum = 0;
  for (let seed = 1; seed <= days; seed++) sum += play(seed, { ...who, only: id }, setup).net[id] ?? 0;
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
    for (const { id } of STANDS.filter((s) => !only || s.id === only))
      console.log(
        id.padEnd(10),
        n(perDay(id, undefined, { ...PLAYERS.steady, blind: 1 })),
        n(perDay(id, undefined, { ...PLAYERS.steady, blind: -1 })),
        '| ',
        n(perDay(id)),
        n(perDay(id, undefined, PLAYERS.good)),
        '|',
        (Object.keys(DEALS) as Power[]).map((p) => n(perDay(id, p) - perDay(id)).padStart(8)).join(''),
      );
  }
  if (!only || only === 'days') {
    const days = 300;
    console.log(`\n${days} full days each. Everybody starts with ${STANDARD_DAY.chips} chips.\n`);
    console.log('player'.padEnd(16), 'bad day', 'typical', 'great day', ' all seven open', ' bailed out');
    const all: Record<string, Player | 'random'> = {
      'clicks at random': 'random',
      'always buys': { ...PLAYERS.steady, blind: 1 },
      'always shorts': { ...PLAYERS.steady, blind: -1 },
      ...PLAYERS,
    };
    for (const [name, w] of Object.entries(all)) {
      const runs = Array.from({ length: days }, (_, i) => play(i + 1, w));
      console.log(
        name.padEnd(16),
        quantiles(runs.map((r) => r.hand))
          .map((x) => String(x).padStart(7))
          .join(' '),
        pc(runs.filter((r) => r.opened === r.board.length).length / days).padStart(16),
        pc(runs.filter((r) => r.bailed).length / days).padStart(12),
      );
    }
  }
}
