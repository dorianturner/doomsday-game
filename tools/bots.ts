/**
 * Robots that play thousands of rounds, to check the two promises the Pit makes:
 *
 *   1. There are no sure things. A player who has read the front page, and nothing else, makes next to nothing.
 *   2. Reading the stalls pays. A player who watches for the clues does well, and still loses a fair share of the time.
 *
 * Run `npm run bots` after any change to sim/. Readers only use what is on the screen.
 */
import { pathToFileURL } from 'node:url';
import { LUGGAGE, MIRACLES, PICTURES, PROPS, STANDS } from '../src/sim/content';
import { duckOdds } from '../src/sim/stalls';
import {
  STANDARD_DAY,
  apply,
  createDay,
  open,
  pips,
  step,
  tell,
  worth,
  type Day,
  type DaySetup,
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

export interface Style {
  /** Share of everything you own that goes on one stall. */
  share: number;
  /** Ignores the stalls and always bets this way. */
  blind?: 1 | -1;
  /** Only ever buys, and only the gentle ones. */
  timid?: boolean;
  nerve?: number;
  /** Slams it all down at once. */
  rush?: boolean;
  ruins?: boolean;
  /** Seconds to notice something. */
  slow?: number;
  only?: StandId;
  /** Tries to do what it has promised. */
  keeps?: boolean;
}

/** Bends what a robot wants towards what it has promised. Returns chips it must hold here, whatever it thinks. */
function dutiful(d: Day, id: StandId, want: -1 | 0 | 1): { want: -1 | 0 | 1; least: number } {
  const s = d.stands[id];
  const on = s.phase === 'gather' || s.phase === 'live';
  const open_ = d.jobs.filter((j) => j.status === 'open');
  let least = 0;
  if (
    open_.some(
      (j) =>
        (j.kind === 'avoid' && j.target === id && (!j.dir || j.dir === want)) || (j.kind === 'only' && !pips(d, id)),
    )
  )
    return { want: 0, least: 0 };
  for (const j of open_) {
    if (j.target && j.target !== id) continue;
    const late = d.t > d.setup.seconds * 0.4;
    if (j.kind === 'hold' && on && late) return { want: 1, least: j.goal };
    if (j.kind === 'park' && on) return { want: 1, least: j.goal + 2 };
    if (
      j.kind === 'lose' &&
      late &&
      (on || id === 'harbour') &&
      (j.target || id === 'lifeboat' || id === 'candle' || id === 'land')
    )
      return { want: id === 'harbour' ? (-s.n.dir as 1 | -1) : 1, least: j.goal * 2 };
    if (j.kind === 'sellAt' && s.phase === 'live' && d.pos[id]?.dir === 1 && s.price < j.goal) want = 1;
    if (j.kind === 'room' && s.phase === 'live' && d.pos[id]?.dir === 1 && s.n.cap - s.n.aboard > j.goal) want = 1;
    if (j.kind === 'profit') least = Math.max(least, j.goal * 3.5);
  }
  return { want, least };
}
/** Ruins what it said it would, once anybody who wanted it standing has been paid. */
function ruinous(d: Day): void {
  for (const j of d.jobs)
    if (j.kind === 'ruin' && j.status === 'open' && j.target && !d.pos[j.target]) {
      const first = d.jobs.some(
        (o) => o.status === 'open' && o.target === j.target && (o.kind === 'sellAt' || o.kind === 'room'),
      );
      if (d.t > d.setup.seconds * (first ? 0.86 : 0.45)) apply(d, { type: 'ruin', id: j.target });
    }
}

/** Plays a whole day. Player randomness is separate from the day's, so every robot sees the same days. */
export function play(seed: number, s: Style | 'random', setup: DaySetup = STANDARD_DAY): Day {
  const d = createDay(seed, setup);
  let r = (seed * 48271) % 2147483647;
  const roll = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const since: Record<string, [number, number]> = {};
  const fed: Record<string, number> = {};
  apply(d, { type: 'ring' });
  while (d.phase === 'market') {
    if (s !== 'random' && s.keeps) ruinous(d);
    for (const id of d.board) {
      const p = d.pos[id];
      if (!open(d, id)) continue;
      if (s === 'random') {
        if (roll() < 0.03) apply(d, p ? { type: 'close', id } : { type: 'chips', id, n: (roll() < 0.5 ? 1 : -1) * 3 });
        continue;
      }
      if (s.only && s.only !== id) continue;
      let want = s.blind ? (['gather', 'live'].includes(d.stands[id].phase) ? s.blind : 0) : read(d, id, s.nerve);
      if (s.timid && (want < 0 || id === 'machine' || id === 'miracle')) want = 0;
      let least = 0;
      if (s.keeps) ({ want, least } = dutiful(d, id, want));
      const was = since[id];
      if (!was || was[0] !== want) since[id] = [want, d.t];
      if (d.t - since[id][1] < (s.slow ?? 0.4)) continue;
      if (p && p.dir !== want) apply(d, { type: 'close', id });
      const n = Math.max(1, Math.ceil(least), Math.round((worth(d) * s.share) / d.setup.chip));
      // Puts it down a chip at a time, the way anybody would who's seen what five at once does to the price.
      const down = d.pos[id] ? d.pos[id].stake / d.setup.chip : 0;
      const last = fed[id] ?? -9;
      if (want && down < n - 0.5 && d.t - last > (s.rush ? 0 : 0.35)) {
        fed[id] = d.t;
        apply(d, { type: 'chips', id, n: (s.rush ? n : 1) * want });
        // The wicked one: ruin whatever you are betting against.
        if (!down && s.ruins && want < 0 && id !== 'harbour' && roll() < 0.4) apply(d, { type: 'ruin', id });
      }
    }
    step(d);
    d.events.length = 0;
  }
  return d;
}

export const STYLES: Record<string, Style | 'random'> = {
  'clicks at random': 'random',
  'always buys': { share: 0.25, blind: 1 },
  'always shorts': { share: 0.25, blind: -1 },
  'first-timer': { share: 0.1, timid: true, slow: 1.4 },
  'careful reader': { share: 0.2, slow: 0.8 },
  'good reader': { share: 0.4, slow: 0.5 },
  'the same, all at once': { share: 0.4, slow: 0.5, rush: true },
  'all of it, every time': { share: 1, slow: 0.5, rush: true },
  'reads and ruins': { share: 0.4, slow: 0.5, ruins: true },
};

export function quantiles(values: number[]): [number, number, number] {
  const v = values.slice().sort((a, b) => a - b);
  return [0.1, 0.5, 0.9].map((q) => v[Math.floor(v.length * q)]) as [number, number, number];
}

/** Average return on one bet, and how often it loses, over many rounds on one stall under one law. */
export function perBet(
  id: StandId,
  law: Owner | undefined,
  s: Style,
  days = 220,
  size = 1,
): { avg: number; loses: number; n: number } {
  const setup: DaySetup = {
    ...STANDARD_DAY,
    cash: 1e9,
    chip: 1e5,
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
    const since: [number, number] = [0, 0];
    let round = -1;
    let total = 0;
    const bank = () => {
      if (total) {
        sum += total;
        if (total < 0) lost++;
        n++;
      }
      total = 0;
    };
    while (d.phase === 'market') {
      const st = d.stands[id];
      const key = id === 'harbour' ? st.n.at : st.rounds * 2 + (st.phase === 'dark' ? 1 : 0);
      if (key !== round) {
        if (id !== 'harbour' || !d.pos[id]) bank();
        round = key;
      }
      const want =
        s.blind && id !== 'harbour'
          ? ['gather', 'live'].includes(st.phase)
            ? s.blind
            : 0
          : s.blind
            ? s.blind
            : read(d, id, s.nerve);
      if (since[0] !== want) since.splice(0, 2, want, d.t);
      if (open(d, id) && d.t - since[1] >= (s.blind ? 0 : 0.4)) {
        if (d.pos[id] && d.pos[id].dir !== want) apply(d, { type: 'close', id });
        if (want && !d.pos[id]) apply(d, { type: 'chips', id, n: want * size });
      }
      step(d);
      for (const e of d.events.splice(0)) if (e.type === 'closed' && e.id === id) total += e.gain / (size * 1e5);
    }
    bank();
  }
  return { avg: sum / Math.max(1, n), loses: lost / Math.max(1, n), n };
}

export const LAWS_FOR = (id: StandId): (Owner | undefined)[] =>
  id === 'lemon'
    ? [undefined, 'council', 'church', 'machine', 'bay']
    : [undefined, 'council', 'church', 'machine', 'bay'];

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const only = process.argv[2];
  const pc = (n: number) => `${Math.round(n * 100)}%`.padStart(5);
  if (only !== 'days') {
    console.log('Average return on one bet. The first two columns should be near nought.\n');
    console.log(
      'stall'.padEnd(10),
      'law'.padEnd(9),
      ' buys',
      'shorts',
      '| reads',
      'loses',
      ' bets',
      '| five',
      '  ten at once',
    );
    for (const { id } of STANDS.filter((s) => !only || s.id === only))
      for (const law of LAWS_FOR(id)) {
        const [b, h, r] = [{ share: 1, blind: 1 as const }, { share: 1, blind: -1 as const }, { share: 1 }].map((s) =>
          perBet(id, law, s),
        );
        console.log(
          id.padEnd(10),
          (law ?? '-').padEnd(9),
          pc(b.avg),
          pc(h.avg),
          ' |',
          pc(r.avg),
          pc(r.loses),
          String(r.n).padStart(5),
          ' |',
          pc(perBet(id, law, { share: 1 }, 220, 5).avg),
          pc(perBet(id, law, { share: 1 }, 220, 10).avg),
        );
      }
  }
  if (!only || only === 'days') {
    const days = 300;
    console.log(`\n${days} full days each, starting with ${TUNED(STANDARD_DAY.cash)}\n`);
    console.log('style'.padEnd(24), 'bad day', 'typical', 'great day', ' tin');
    for (const [name, style] of Object.entries(STYLES)) {
      const runs = Array.from({ length: days }, (_, i) => play(i + 1, style));
      const q = quantiles(runs.map(worth)).map((x) => (x / 1e6).toFixed(2).padStart(7));
      console.log(name.padEnd(24), q.join(' '), pc(runs.filter((r) => r.tin).length / days).padStart(7));
    }
  }
}
function TUNED(n: number): string {
  return `£${n / 1e6}m`;
}
