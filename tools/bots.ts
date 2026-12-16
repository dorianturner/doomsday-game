/**
 * Robots that play thousands of rounds, to check the two promises the Pit makes:
 *
 *   1. There are no sure things. A player who has read the front page, and nothing else, makes next to nothing.
 *   2. Reading the stalls pays. A player who watches for the clues does well, and still loses a fair share of the time.
 *
 * The five players differ in how much they can watch at once, how fast they are, and how often they misread a stall.
 * Run `npm run bots` after any change to sim/. Nobody uses anything that isn't on the screen.
 */
import { pathToFileURL } from 'node:url';
import { LUGGAGE, MIRACLES, PICTURES, PROPS, STANDS, TUNING } from '../src/sim/content';
import { duckOdds } from '../src/sim/stalls';
import {
  STANDARD_DAY,
  apply,
  createDay,
  open,
  openStalls,
  placed,
  step,
  tell,
  type Day,
  type DaySetup,
  type Dir,
  type Owner,
  type StandId,
} from '../src/sim/day';

/** What a careful player would want to be holding on this stall right now: buying, shorting or nothing. */
export function read(d: Day, id: StandId, nerve = 5): -1 | 0 | 1 {
  const s = d.stands[id];
  const t = tell(d, id);
  switch (id) {
    case 'harbour': {
      const age = d.t - s.n.at;
      if (t.hot || s.n.held > 0) return 0;
      if (d.pos.harbour) return s.n.dir as 1 | -1;
      return age > 1 && age < 4 ? (s.n.dir as 1 | -1) : 0;
    }
    case 'candle':
      if (s.phase === 'dark') return t.hot || s.price < s.from * 0.8 ? 0 : -1;
      // Sits through the early ducks, and leaves at the bad ones.
      return (s.phase === 'gather' || s.phase === 'live') && !(t.hot && duckOdds(d, s) > 0.4) ? 1 : 0;
    case 'lifeboat': {
      if (s.phase !== 'live' && s.phase !== 'gather') return 0;
      const room = s.n.cap - s.n.aboard;
      const w = LUGGAGE[s.s.size as 's' | 'm' | 'b'];
      const q = w.filter(([, n]) => n > room).length / 2;
      return q === 0 ? 1 : q === 1 ? -1 : 0;
    }
    case 'lemon': {
      const p = PROPS.find((x) => x.id === s.s.prop);
      if (!p || s.s.other || (s.phase !== 'gather' && s.phase !== 'live')) return 0;
      const age = s.phase === 'live' ? d.t - s.since : 0;
      if (p.id === 'sign') return age < 2.4 ? -1 : s.price > s.from * 1.1 ? 0 : 1;
      if (p.id === 'sums') return age < 2.4 ? 1 : 0;
      if (p.id === 'bucket') return age < 3.9 ? 1 : 0;
      return p.id === 'watch' ? -1 : 1;
    }
    case 'miracle': {
      if (s.phase !== 'gather' && s.phase !== 'live') return 0;
      return s.n.props ? 1 : MIRACLES[s.n.hard].chance > 0.7 ? 0 : -1;
    }
    case 'land':
      if (s.phase !== 'gather' && s.phase !== 'live') return 0;
      if (s.s.state === 'chewing') return 0;
      return s.n.rumble ? (s.n.bites > 0 ? 1 : 0) : s.n.bites >= 3 ? 0 : -1;
    case 'machine': {
      if (s.phase !== 'live' || s.n.line < 2 || s.n.line > nerve) return 0;
      const l = d.setup.laws.machine;
      const set = PICTURES.filter((p) =>
        l === 'council' || l === 'bay' ? p.set === l : l === 'church' ? p.set === l || p.also === l : !p.set,
      );
      const drawn = PICTURES.find((p) => p.id === s.s.pic)!.lines.slice(0, s.n.line);
      const could = set.filter((p) => drawn.every((n, i) => p.lines[i] === n));
      // It has lifted its pencil. What would come next, if it's one of these?
      const next = could.reduce((a, p) => a + (p.lines[s.n.line] ?? 0), 0) / could.length;
      return next > 0.45 ? 1 : next < -0.45 ? -1 : 0;
    }
  }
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
}
export const PLAYERS: Record<string, Player> = {
  new: { eyes: 1, react: 1.3, late: 1.5, wrong: 0.38 },
  casual: { eyes: 2, react: 0.9, late: 1.0, wrong: 0.27 },
  steady: { eyes: 2, react: 0.7, late: 0.7, wrong: 0.17 },
  good: { eyes: 3, react: 0.5, late: 0.45, wrong: 0.1 },
  great: { eyes: 4, react: 0.35, late: 0.3, wrong: 0.04 },
};

/** What they've promised, bent into what they want on this stall: which way, and the least to have down. */
function dutiful(d: Day, id: StandId, want: -1 | 0 | 1): { want: -1 | 0 | 1; least: number } {
  const s = d.stands[id];
  const on = s.phase === 'gather' || s.phase === 'live';
  let least = 0;
  for (const j of d.jobs) {
    if (j.status !== 'open' || (j.target && j.target !== id)) continue;
    if (j.kind === 'avoid' && (!j.dir || j.dir === want)) return { want: 0, least: 0 };
    if (j.kind === 'hold' && on) return { want: 1, least: j.goal };
    if (j.kind === 'park' && (on || placed(d, id))) return { want: 1, least: j.goal };
    if (j.kind === 'room' && s.phase === 'live' && placed(d, id) && s.n.cap - s.n.aboard > j.goal) want = 1;
    if (j.kind === 'lose' && d.t > d.setup.seconds * 0.4 && (id === 'harbour' || on) && d.hand + placed(d, id) >= 3)
      return { want: id === 'harbour' ? (-s.n.dir as Dir) : want ? (-want as Dir) : 0, least: 3 };
    if (j.kind === 'win' && want && (!j.dir || j.dir === want)) least = 3;
  }
  return { want, least };
}

/** Plays a whole day. Player randomness is separate from the day's, so everybody sees the same days. */
export function play(seed: number, w: Player | 'random', setup: DaySetup = STANDARD_DAY): Day {
  const d = createDay(seed, setup);
  let r = (seed * 48271) % 2147483647;
  const roll = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const mind: Record<string, { want: number; t: number; key: string; bad: boolean; skip: boolean }> = {};
  const fed: Record<string, number> = {};
  apply(d, { type: 'ring' });
  while (d.phase === 'market') {
    for (const id of openStalls(d)) {
      if (!open(d, id)) continue;
      const p = d.pos[id];
      if (w === 'random') {
        if (roll() < 0.03)
          apply(d, p && roll() < 0.6 ? { type: 'cash', id } : { type: roll() < 0.5 ? 'buy' : 'short', id });
        continue;
      }
      const s = d.stands[id];
      let want = w.blind ? (id === 'harbour' || s.phase === 'gather' || s.phase === 'live' ? w.blind : 0) : read(d, id);
      const key = id === 'harbour' ? `h${s.n.at}` : `${s.rounds}${s.phase === 'dark'}`;
      const m = (mind[id] ??= { want: 0, t: 0, key: '', bad: false, skip: false });
      if (m.key !== key) Object.assign(m, { key, bad: roll() < w.wrong, skip: roll() < 0.15 });
      if (m.bad) want = -want as Dir;
      const duty = dutiful(d, id, want);
      want = duty.want;
      if (m.want !== want) Object.assign(m, { want, t: d.t });
      if (d.t - m.t < (p ? w.late : w.react)) continue;
      if (p && p.dir !== want) {
        apply(d, { type: 'cash', id });
        continue;
      }
      if (!want || m.skip || d.t > d.setup.seconds - 3) continue;
      if (!p && Object.keys(d.pos).length >= w.eyes) continue;
      // Half of what's in hand, one press at a time.
      if (!p) fed[`${id}n`] = Math.max(duty.least, Math.ceil(d.hand / 2));
      if (placed(d, id) < Math.min(TUNING.cap, fed[`${id}n`]) && d.t - (fed[id] ?? -9) > 0.15) {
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

/** Average move in the price on one bet, and how often it loses, over many rounds on one stall under one law. */
export function perBet(
  id: StandId,
  law: Owner | undefined,
  blind?: Dir,
  days = 220,
): { avg: number; loses: number; n: number } {
  const setup: DaySetup = {
    ...STANDARD_DAY,
    chips: 99,
    board:
      id === 'harbour'
        ? ['harbour']
        : (['harbour', id, 'candle', 'lemon'].filter((x, i, a) => a.indexOf(x) === i) as StandId[]),
    laws: law ? { [id]: law } : {},
    keith: false,
  };
  let sum = 0;
  let lost = 0;
  let n = 0;
  for (let seed = 1; seed <= days; seed++) {
    const d = createDay(seed, setup);
    apply(d, { type: 'ring' });
    let since: [number, number] = [0, 0];
    let paid = 0;
    let dir: -1 | 0 | 1 = 0;
    // Everything on one round counts as one bet, however many times you got in and out.
    let round = -1;
    let made = 0;
    let bet = false;
    const bank = () => {
      if (bet) {
        sum += made;
        if (made < 0) lost++;
        n++;
      }
      made = 0;
      bet = false;
    };
    while (d.phase === 'market') {
      const st = d.stands[id];
      const key = id === 'harbour' ? st.n.at : st.rounds * 2 + (st.phase === 'dark' ? 1 : 0);
      if (key !== round) {
        if (id !== 'harbour' || !d.pos[id]) bank();
        round = key;
      }
      const want = blind ? (id === 'harbour' || st.phase === 'gather' || st.phase === 'live' ? blind : 0) : read(d, id);
      if (since[0] !== want) since = [want, d.t];
      if (open(d, id) && d.t - since[1] >= (blind ? 0 : 0.4)) {
        if (d.pos[id] && d.pos[id].dir !== want) apply(d, { type: 'cash', id });
        else if (want && !d.pos[id] && apply(d, { type: want > 0 ? 'buy' : 'short', id })) {
          paid = d.stands[id].price;
          dir = want;
          bet = true;
        }
      }
      step(d);
      for (const e of d.events.splice(0)) {
        if (e.type !== 'took' || e.id !== id) continue;
        made += dir * (d.stands[id].price / paid - 1);
        // The tide never ends, so there every time you get out is the end of a bet.
        if (id === 'harbour') bank();
      }
    }
    bank();
  }
  return { avg: sum / Math.max(1, n), loses: lost / Math.max(1, n), n };
}

export const LAWS: (Owner | undefined)[] = [undefined, 'council', 'church', 'machine', 'bay'];

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const only = process.argv[2];
  const pc = (n: number) => `${Math.round(n * 100)}%`.padStart(5);
  if (only !== 'days') {
    console.log('How far the price goes your way on one bet. The first two columns should be near nought.\n');
    console.log('stall'.padEnd(10), 'law'.padEnd(9), ' buys', 'shorts', '| reads', 'loses', ' bets');
    for (const { id } of STANDS.filter((s) => !only || s.id === only))
      for (const law of LAWS) {
        const r = perBet(id, law);
        console.log(
          id.padEnd(10),
          (law ?? '-').padEnd(9),
          pc(perBet(id, law, 1).avg),
          pc(perBet(id, law, -1).avg),
          ' |',
          pc(r.avg),
          pc(r.loses),
          String(r.n).padStart(5),
        );
      }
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
