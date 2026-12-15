/**
 * The rules of one trading day. No drawing, no sound, no clock, no Math.random.
 *
 *   createDay(seed)        makes a day
 *   apply(day, command)    everything a player can do
 *   step(day)              moves the market on by one TICK
 *
 * Both push to day.events, which the screen reads and empties. The state is plain JSON.
 */
import { BULLETINS, CONTRACTS, TRADEABLES, TUNING, tradeable, type ContractKind, type TradeableId } from './content';
import { chanceAtLeast, without } from './odds';
import { pick, rnd, shuffle } from './rng';

export const TICK = 0.1;

export type Caller = 'mags' | 'oswin' | 'penny' | 'line';
export type Side = 'flood' | 'hold';
export type Phase = 'morning' | 'market' | 'lastcall' | 'lever' | 'done';
export type Ending = 'won' | 'lost' | 'took' | 'home';

export interface Position {
  stake: number;
  dir: 1 | -1;
  entry: number;
  held: number;
  ripe: number;
  nerve: number;
}
export interface News {
  id: TradeableId;
  dir: 1 | -1;
  at: number;
  size: number;
  headline: string;
  big?: boolean;
  mine?: boolean;
  stage: 'waiting' | 'telling' | 'landed' | 'passed';
  landedAt: number;
  move: number;
}
export interface Contract {
  kind: ContractKind;
  from: string;
  title: string;
  pitch: string;
  target?: TradeableId;
  reward: number;
  forfeit: number;
  goal: number;
  progress: number;
  status: 'offered' | 'open' | 'done' | 'failed';
}
export type DayEvent =
  | { type: 'tell'; news: News }
  | { type: 'news'; news: News }
  | { type: 'knock'; id: TradeableId; dir: number }
  | { type: 'nerve'; id: TradeableId; nerve: number; good: boolean }
  | { type: 'opened'; id: TradeableId }
  | { type: 'closed'; id: TradeableId; gain: number; nerve: number; wiped: boolean }
  | { type: 'sabotage'; id: TradeableId }
  | { type: 'contract'; contract: Contract }
  | { type: 'leverLive' }
  | { type: 'bell' };

/** Everything that can differ from one day to the next. The story hands one of these in, so a new day is data and not code. */
export interface DaySetup {
  seconds: number;
  /** Money allowed on the desk this morning. */
  cash: number;
  seatPrice: number;
  /** Tradeables that can turn up. The harbour always does. */
  pool: TradeableId[];
  boardSize: number;
  /** Leave out for a random day. Give a list to script one. */
  news?: { id: TradeableId; dir: 1 | -1; at: number; headline?: string; big?: boolean }[];
  callers: Caller[];
  contracts: boolean;
  sabotages: number;
  /** Second at which the lever can be pulled early. null means only after the bell. */
  leverLiveAt: number | null;
  /** How many metres the sea must climb to flood. Lower is more dangerous. */
  need: number[];
}

/** A full day with everything switched on. */
export const STANDARD_DAY: DaySetup = {
  seconds: 60,
  cash: 1_000_000,
  seatPrice: 2_000_000,
  pool: TRADEABLES.map((t) => t.id),
  boardSize: 4,
  callers: ['mags', 'oswin', 'penny', 'line'],
  contracts: true,
  sabotages: 2,
  leverLiveAt: 24,
  need: [6, 7],
};

export interface Day {
  setup: DaySetup;
  rng: number;
  phase: Phase;
  t: number;
  cash: number;
  owed: number;
  seatPrice: number;
  board: TradeableId[];
  price: Record<string, number>;
  chart: Record<string, number[]>;
  pos: Record<string, Position>;
  news: News[];
  dream: TradeableId;
  calls: Caller[];
  contracts: Contract[];
  sabotages: number;
  shorted: Record<string, number>;
  winStreak: number;
  wonBuying: TradeableId[];
  wonShorting: TradeableId[];
  wealth: number[];
  /** Metres still needed to flood, the three hidden bulletins, and how many have been shown. */
  need: number;
  draw: number[];
  shown: number;
  side: Side | null;
  stake: number;
  pays: number;
  startChance: number;
  flooded: boolean;
  ending: Ending | null;
  events: DayEvent[];
}

export type Command =
  | { type: 'call'; who: Caller }
  | { type: 'contract'; index: number }
  | { type: 'ring' }
  | { type: 'buy' | 'short' | 'close' | 'sabotage'; id: TradeableId }
  | { type: 'pull' }
  | { type: 'side'; side: Side }
  | { type: 'reveal' }
  | { type: 'cashOut' }
  | { type: 'goHome' };

const deckValues = BULLETINS.map((b) => b[0]);

/* ---------- setting up ---------- */

export function createDay(seed: number, setup: DaySetup = STANDARD_DAY): Day {
  const d: Day = {
    setup,
    rng: seed | 0,
    phase: 'morning',
    t: 0,
    cash: setup.cash,
    owed: 0,
    seatPrice: setup.seatPrice,
    board: [],
    price: {},
    chart: {},
    pos: {},
    news: [],
    dream: 'harbour',
    calls: [],
    contracts: [],
    sabotages: 0,
    shorted: {},
    winStreak: 0,
    wonBuying: [],
    wonShorting: [],
    wealth: [setup.cash],
    need: 0,
    draw: [],
    shown: 0,
    side: null,
    stake: 0,
    pays: 0,
    startChance: 0,
    flooded: false,
    ending: null,
    events: [],
  };
  // The harbour is always on the board, because the story is about it.
  const others = shuffle(
    d,
    TRADEABLES.filter((t) => t.id !== 'harbour' && setup.pool.includes(t.id)),
  ).slice(0, setup.boardSize - 1);
  d.board = TRADEABLES.filter((t) => t.id === 'harbour' || others.includes(t)).map((t) => t.id);
  for (const id of d.board) {
    let p = 100;
    d.chart[id] = [];
    for (let i = 0; i < 50; i++) d.chart[id].push((p *= 1 + (rnd(d) - 0.5) * 0.008));
    d.price[id] = p;
  }
  d.news = planNews(d);
  d.need = pick(d, setup.need);
  d.draw = shuffle(
    d,
    deckValues.map((_, i) => i),
  ).slice(0, 3);
  d.contracts = setup.contracts ? offerContracts(d) : [];
  return d;
}

function planNews(d: Day): News[] {
  const [lo, hi] = TUNING.newsSize;
  d.dream = pick(d, d.board);
  if (d.setup.news)
    return d.setup.news.map((n) => ({
      ...n,
      size: (lo + hi) / 2,
      headline: n.headline ?? pick(d, tradeable(n.id)[n.dir > 0 ? 'up' : 'down']),
      stage: 'waiting',
      landedAt: 0,
      move: 0,
    }));
  const times = [6, 12, 18, 23.5, 30, 36.5, 42, 47, 51.5, 56].filter((t) => t < d.setup.seconds - 2);
  const queue: TradeableId[] = [];
  while (queue.length < times.length) queue.push(...shuffle(d, d.board));
  const used = new Set<string>();
  return times.map((at, i) => {
    const big = at === 30;
    const id = big ? d.dream : queue[i];
    const dir: 1 | -1 = big || rnd(d) < 0.5 ? 1 : -1;
    const lines = tradeable(id)[dir > 0 ? 'up' : 'down'];
    const fresh = lines.filter((l) => !used.has(l));
    const headline = pick(d, fresh.length ? fresh : lines);
    used.add(headline);
    return { id, dir, at, size: lo + rnd(d) * (hi - lo), headline, big, stage: 'waiting', landedAt: 0, move: 0 };
  });
}

function offerContracts(d: Day): Contract[] {
  return shuffle(d, CONTRACTS)
    .slice(0, 3)
    .map((c) => {
      const target = c.needsTarget
        ? pick(
            d,
            d.board.filter((id) => !c.needsShort || tradeable(id).canShort),
          )
        : undefined;
      return {
        kind: c.kind,
        from: c.from,
        pitch: c.pitch,
        target,
        title: c.title.replace('{x}', target ? tradeable(target).name : ''),
        reward: c.reward,
        forfeit: c.forfeit,
        goal: c.goal,
        progress: 0,
        status: 'offered',
      };
    });
}

/* ---------- questions the screen and the bots can ask ---------- */

export const leverLive = (d: Day): boolean => d.setup.leverLiveAt !== null && d.t >= d.setup.leverLiveAt;
/** When this one falls, which one rises? */
export const feeds = (d: Day, id: TradeableId): TradeableId => d.board[(d.board.indexOf(id) + 1) % d.board.length];
export const fedBy = (d: Day, id: TradeableId): TradeableId =>
  d.board[(d.board.indexOf(id) + d.board.length - 1) % d.board.length];

/** Profit on a position before nerve is applied. */
export function rawGain(d: Day, id: TradeableId): number {
  const p = d.pos[id];
  return p ? TUNING.leverage * p.dir * (d.price[id] / p.entry - 1) * p.stake : 0;
}
export function gain(d: Day, id: TradeableId): number {
  const g = rawGain(d, id);
  return g > 0 ? g * d.pos[id].nerve : Math.max(g, -(d.pos[id]?.stake ?? 0));
}
export const worth = (d: Day): number =>
  d.cash + d.board.reduce((s, id) => s + (d.pos[id] ? d.pos[id].stake + gain(d, id) : 0), 0);

export const bulletin = (d: Day, i: number) => BULLETINS[d.draw[i]];
export const metresLeft = (d: Day): number =>
  d.need - d.draw.slice(0, d.shown).reduce((s, b) => s + BULLETINS[b][0], 0);

/** Chance of a flood from what everyone can see, or, if Mags told you the last bulletin, from what you know. */
export function floodChance(d: Day, withTip = false): number {
  let deck = deckValues.slice();
  for (let i = 0; i < d.shown; i++) deck = without(deck, bulletin(d, i)[0]);
  if (!withTip || !d.calls.includes('mags') || d.shown === 3) return chanceAtLeast(metresLeft(d), deck, 3 - d.shown);
  const tip = bulletin(d, 2)[0];
  return chanceAtLeast(metresLeft(d) - tip, without(deck, tip), 2 - d.shown);
}
export const winChance = (d: Day, withTip = false): number =>
  d.side === 'hold' ? 1 - floodChance(d, withTip) : floodChance(d, withTip);
export const cashOutValue = (d: Day): number => ((d.stake * winChance(d)) / d.startChance) * TUNING.cashOutShare;
export const willFlood = (d: Day): boolean => d.draw.reduce((s, b) => s + BULLETINS[b][0], 0) >= d.need;

/* ---------- what the player can do ---------- */

/** Returns false and changes nothing if the move isn't allowed right now. */
export function apply(d: Day, c: Command): boolean {
  switch (c.type) {
    case 'call':
      if (
        d.phase !== 'morning' ||
        d.calls.length >= TUNING.maxCalls ||
        !d.setup.callers.includes(c.who) ||
        d.calls.includes(c.who)
      )
        return false;
      d.calls.push(c.who);
      if (c.who === 'penny') d.seatPrice += TUNING.pennySurcharge;
      if (c.who === 'line') {
        d.cash += TUNING.loan;
        d.owed = TUNING.loanRepay;
        d.wealth = [d.cash];
      }
      return true;
    case 'contract': {
      const k = d.contracts[c.index];
      if (d.phase !== 'morning' || !k) return false;
      if (k.status === 'open') k.status = 'offered';
      else if (d.contracts.filter((x) => x.status === 'open').length >= TUNING.maxContracts) return false;
      else k.status = 'open';
      return true;
    }
    case 'ring':
      if (d.phase !== 'morning') return false;
      d.phase = 'market';
      return true;
    case 'buy':
      return open(d, c.id, 1);
    case 'short':
      return tradeable(c.id).canShort && open(d, c.id, -1);
    case 'close':
      if (d.phase !== 'market' || !d.pos[c.id]) return false;
      close(d, c.id);
      return true;
    case 'sabotage':
      return sabotage(d, c.id);
    case 'pull':
      if (d.phase === 'market' ? !leverLive(d) : d.phase !== 'lastcall') return false;
      if (d.phase === 'market') closeBook(d);
      if (d.cash <= 0) return false;
      d.phase = 'lever';
      d.stake = d.cash;
      return true;
    case 'side':
      if (d.phase !== 'lever' || d.side) return false;
      d.side = c.side;
      d.startChance = winChance(d);
      d.pays = d.stake / d.startChance;
      return true;
    case 'reveal': {
      if (d.phase !== 'lever' || !d.side || d.shown >= 3) return false;
      d.shown++;
      const p = winChance(d);
      if (p === 0 || p === 1 || d.shown === 3) {
        d.shown = 3;
        d.cash = winChance(d) === 1 ? d.pays : 0;
        finish(d, d.cash > 0 ? 'won' : 'lost');
      }
      return true;
    }
    case 'cashOut':
      if (d.phase !== 'lever' || !d.side || d.shown < 1) return false;
      d.cash = cashOutValue(d);
      finish(d, 'took');
      return true;
    case 'goHome':
      if (d.phase !== 'lastcall') return false;
      finish(d, 'home');
      return true;
  }
}

function finish(d: Day, ending: Ending): void {
  d.ending = ending;
  d.flooded = willFlood(d);
  d.phase = 'done';
  d.wealth.push(d.cash);
}

function open(d: Day, id: TradeableId, dir: 1 | -1): boolean {
  if (d.phase !== 'market' || !d.board.includes(id) || d.pos[id]) return false;
  const stake = Math.min(d.cash, worth(d) * TUNING.stakeShare);
  if (stake < 1) return false;
  d.cash -= stake;
  d.pos[id] = { stake, dir, entry: d.price[id], held: 0, ripe: 0, nerve: 1 };
  if (dir < 0) d.shorted[id] = (d.shorted[id] ?? 0) + 1;
  d.events.push({ type: 'opened', id });
  return true;
}

function close(d: Day, id: TradeableId, wiped = false): void {
  const p = d.pos[id];
  const g = gain(d, id);
  d.cash += p.stake + g;
  delete d.pos[id];
  d.events.push({ type: 'closed', id, gain: g, nerve: p.nerve, wiped });
  d.winStreak = g > 0 ? d.winStreak + 1 : 0;
  if (g > 0) (p.dir > 0 ? d.wonBuying : d.wonShorting).push(id);
  for (const k of openContracts(d)) {
    if (k.kind === 'nerve' && g > 0 && p.nerve >= TUNING.maxNerve) complete(d, k);
    if (k.kind === 'throw' && -g >= k.goal) complete(d, k);
    if (k.kind === 'streak' && (k.progress = d.winStreak) >= k.goal) complete(d, k);
    if (k.kind === 'both' && k.target === id) {
      k.progress = Number(d.wonBuying.includes(id)) + Number(d.wonShorting.includes(id));
      if (k.progress >= k.goal) complete(d, k);
    }
  }
}

function sabotage(d: Day, id: TradeableId): boolean {
  if (d.phase !== 'market' || d.sabotages >= d.setup.sabotages || d.t > d.setup.seconds - 5 || !d.board.includes(id))
    return false;
  d.sabotages++;
  d.need--; // it heard you: the sea is a metre higher tonight
  d.news.push({
    id,
    dir: -1,
    at: d.t + 2.6,
    size: TUNING.sabotageSize,
    headline: tradeable(id).sabotage,
    mine: true,
    stage: 'waiting',
    landedAt: 0,
    move: 0,
  });
  for (const b of d.board) {
    const jump = tradeable(b).onSabotage;
    if (jump && b !== id) {
      d.price[b] *= 1 + jump;
      feel(d, b, 1);
      d.events.push({ type: 'knock', id: b, dir: 1 });
    }
  }
  d.events.push({ type: 'sabotage', id });
  for (const k of openContracts(d)) if (k.kind === 'clean') fail(d, k);
  return true;
}

/* ---------- contracts ---------- */

const openContracts = (d: Day) => d.contracts.filter((k) => k.status === 'open');
function complete(d: Day, k: Contract): void {
  k.status = 'done';
  k.progress = k.goal;
  d.cash += k.reward;
  d.events.push({ type: 'contract', contract: k });
}
function fail(d: Day, k: Contract): void {
  k.status = 'failed';
  d.cash = Math.max(0, d.cash - k.forfeit);
  d.events.push({ type: 'contract', contract: k });
}

/** Sell everything and settle every contract. Runs at the bell, or when the lever is pulled early. */
function closeBook(d: Day): void {
  for (const id of d.board) if (d.pos[id]) close(d, id);
  for (const k of openContracts(d)) {
    const ok =
      (k.kind === 'crash' && d.price[k.target!] < k.goal) ||
      (k.kind === 'save' && d.price[k.target!] >= k.goal) ||
      k.kind === 'clean';
    if (ok) complete(d, k);
    else fail(d, k);
  }
  d.wealth.push(d.cash);
}

/* ---------- the market ---------- */

/** Bad news for a position puts its nerve back to one. */
function feel(d: Day, id: TradeableId, dir: number): void {
  const p = d.pos[id];
  if (!p || p.dir * dir > 0) return;
  const had = p.nerve;
  p.ripe = 0;
  p.nerve = 1;
  if (had > 1) d.events.push({ type: 'nerve', id, nerve: 1, good: false });
}

const sized = (id: TradeableId, move: number) => move * (move < 0 ? (tradeable(id).cushion ?? 1) : 1);

export function step(d: Day): void {
  if (d.phase !== 'market') return;
  const wasLive = leverLive(d);
  d.t = Math.round((d.t + TICK) * 10) / 10;
  if (!wasLive && leverLive(d)) d.events.push({ type: 'leverLive' });

  for (const n of d.news) {
    const def = tradeable(n.id);
    if (n.stage === 'waiting' && d.t >= n.at - (n.mine ? 2.6 : def.tell)) {
      n.stage = 'telling';
      d.events.push({ type: 'tell', news: n });
    } else if (n.stage === 'telling' && d.t >= n.at) {
      n.stage = 'landed';
      n.landedAt = d.t;
      n.move = sized(n.id, n.dir * n.size * def.swing * (n.big ? 1.6 : 1));
      d.price[n.id] *= 1 + n.move * 0.62;
      d.events.push({ type: 'news', news: n });
      feel(d, n.id, n.dir);
    } else if (n.stage === 'landed' && d.t >= n.landedAt + TUNING.knockDelay) {
      n.stage = 'passed';
      const next = feeds(d, n.id);
      const move = sized(next, (-n.move / def.swing) * TUNING.knockShare * tradeable(next).swing);
      d.price[next] *= 1 + move;
      d.events.push({ type: 'knock', id: next, dir: Math.sign(move) });
      feel(d, next, move);
    }
  }

  for (const id of d.board) {
    const def = tradeable(id);
    let drift = (rnd(d) - 0.5) * 0.0075 * (0.6 + def.swing * 0.4) + (100 - d.price[id]) * 0.00004;
    for (const n of d.news) {
      if (n.stage === 'telling' && n.id === id) drift += n.dir * 0.0021; // the twitch: always honest
      if ((n.stage === 'landed' || n.stage === 'passed') && n.id === id && d.t - n.landedAt < 3)
        drift += (n.move * 0.38) / 30;
      if (n.stage === 'landed' && feeds(d, n.id) === id) drift -= n.dir * 0.0008;
    }
    d.price[id] = Math.max(8, d.price[id] * (1 + drift));
    d.chart[id].push(d.price[id]);
    if (d.chart[id].length > 110) d.chart[id].shift();

    const p = d.pos[id];
    if (!p) continue;
    p.held += TICK;
    p.ripe = rawGain(d, id) > p.stake * 0.01 ? p.ripe + TICK : Math.max(0, p.ripe - 2 * TICK);
    const nerve = Math.min(TUNING.maxNerve, 1 + Math.floor(p.ripe / def.ripen + 1e-6));
    if (nerve > p.nerve) {
      p.nerve = nerve;
      d.events.push({ type: 'nerve', id, nerve, good: true });
    }
    if (p.stake + gain(d, id) <= 0) close(d, id, true);
  }

  for (const k of openContracts(d)) {
    if (k.kind === 'crash' || k.kind === 'save') k.progress = d.price[k.target!];
    if (k.kind === 'vigil' && (k.progress = d.pos[k.target!]?.held ?? 0) >= k.goal) complete(d, k);
  }
  d.wealth.push(worth(d));
  if (d.t >= d.setup.seconds) {
    closeBook(d);
    d.phase = 'lastcall';
    d.events.push({ type: 'bell' });
  }
}

/* ---------- night ---------- */

export interface Night {
  gross: number;
  net: number;
  repaid: boolean;
  nameTaken: boolean;
  seats: number;
}

/** What the day left you with, once Line Four has been dealt with. */
export function night(d: Day): Night {
  const repaid = d.owed > 0 && d.cash >= d.owed;
  const nameTaken = d.owed > 0 && !repaid;
  const net = repaid ? d.cash - d.owed : nameTaken ? 0 : d.cash;
  return { gross: d.cash, net, repaid, nameTaken, seats: Math.min(3, Math.floor(net / d.seatPrice + 1e-6)) };
}
