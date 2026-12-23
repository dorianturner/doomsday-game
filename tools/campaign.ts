/** Different players go through the whole week, to show whether the prices are fair and the contracts can be kept. Run `npm run campaign`. */
import {
  NAMES,
  bailedOut,
  bankDay,
  buyTicket,
  daySeed,
  foesOf,
  friendsOf,
  isLastDay,
  newCampaign,
  nextDay,
  nextTicket,
  proposals,
  ring,
  setupFor,
  visitsToday,
  pickUp,
  whoRunsGrimble,
  type Promise_,
} from '../src/story/campaign';
import { TICKETS, buyIn } from '../src/story/money';
import { ringing } from '../src/story/powers';

import { PLAYERS, play, quantiles, type Player } from './bots';

const runs = Number(process.argv[2] ?? 120);

const WAYS: Record<string, { on: (day: number) => Player | 'random'; refuses?: boolean; deals?: boolean }> = {
  'new, and never improves': { on: () => PLAYERS.new },
  'new to steady': { on: (d) => (d < 4 ? PLAYERS.new : d < 7 ? PLAYERS.casual : PLAYERS.steady) },
  casual: { on: () => PLAYERS.casual },
  steady: { on: () => PLAYERS.steady },
  good: { on: () => PLAYERS.good },
  great: { on: () => PLAYERS.great },
  'steady, no clients (control)': { on: () => PLAYERS.steady, refuses: true },
  'steady, old deals': { on: () => PLAYERS.steady, deals: true },
  'steady, trading only': { on: () => PLAYERS.steady, refuses: true },
  'steady, bust first': { on: () => ({ ...PLAYERS.steady, bust: true }), refuses: true },
  'great, trading only': { on: () => PLAYERS.great, refuses: true },
  'cautious, one at once': { on: () => ({ ...PLAYERS.great, eyes: 1 }), refuses: true },
  'blind buy, jobs': { on: () => ({ ...PLAYERS.new, blind: 1 }) },
  'blind short, jobs': { on: () => ({ ...PLAYERS.new, blind: -1 }) },
  'random, jobs': { on: () => 'random' },
  'buy all': { on: () => ({ ...PLAYERS.new, blind: 1 }), refuses: true },
  'short all': { on: () => ({ ...PLAYERS.new, blind: -1 }), refuses: true },
  random: { on: () => 'random', refuses: true },
  reckless: { on: () => ({ ...PLAYERS.new, eyes: 7, reckless: true }), refuses: true },
};
console.log(
  `${runs} stories each. Unless marked, players through great play all jobs. Cautious, bust and blind controls trade only. All buy a ticket as soon as it leaves them tomorrow's buy-in.\n`,
);
const kept: Record<string, [number, number]> = {};
for (const [name, way] of Object.entries(WAYS)) {
  const made: number[][] = [];
  const tickets = [0, 0, 0, 0];
  const nights = TICKETS.map(() => [] as number[]);
  const grimble: Record<string, number> = {};
  const cash: number[] = [],
    chips: number[] = [];
  let rescues = 0,
    recovered = 0;
  let trouble = 0;
  let pals = 0;
  let bails = 0;
  for (let i = 0; i < runs; i++) {
    const c = newCampaign(i * 101 + 1);
    const b: number[] = [];
    do {
      const promises: Promise_[] = [];
      for (const [id, visit] of visitsToday(c))
        promises.push({
          client: id,
          visit,
          taken: !way.refuses,
        });
      // One of the two phones, turn and turn about.
      const lines = ringing(c.day);
      if (lines.length && !way.refuses) pickUp(c, lines[(i + c.day) % lines.length]);
      trouble += foesOf(c).length;
      pals += friendsOf(c).length;
      if (bailedOut(c)) bails++;
      const d = play(daySeed(c), way.on(c.day), setupFor(c, promises));
      if (name === 'steady' || name === 'good')
        for (const j of d.jobs) {
          const k = `day ${String(c.day).padStart(2)} ${j.client.padEnd(8)} ${j.kind}`;
          kept[k] ??= [0, 0];
          kept[k][1]++;
          if (j.status === 'kept') kept[k][0]++;
        }
      chips.push(d.hand);
      if (d.bailed) {
        rescues++;
        if (d.hand > 5) recovered++;
      }
      bankDay(c, d, promises);
      for (let p = nextTicket(c); p !== null && c.bank - p >= (isLastDay(c) ? 0 : buyIn(c.day + 1)); p = nextTicket(c))
        if (
          !buyTicket(
            c,
            NAMES.find((n) => !c.tickets.includes(n))!,
          )
        )
          break;
        else nights[c.tickets.length - 1].push(c.day);
      b.push(c.bank + TICKETS.slice(0, c.tickets.length).reduce((s, t) => s + t, 0));
      if (way.deals && !isLastDay(c)) {
        const offer = proposals(c)[(i + c.day) % 4];
        if (offer) ring(c, offer);
      }
    } while (nextDay(c));
    cash.push(c.bank);
    made.push(b);
    tickets[c.tickets.length]++;
    for (const absent of nights.slice(c.tickets.length)) absent.push(11);
    const w = whoRunsGrimble(c) ?? 'nobody';
    grimble[w] = (grimble[w] ?? 0) + 1;
  }
  const mid = made[0].map((_, day) => (quantiles(made.map((b) => b[day]))[1] / 1e6).toFixed(1).padStart(5));
  const pc = (n: number) => `${Math.round((n / runs) * 100)}%`.padStart(4);
  console.log(
    name,
    'chips',
    quantiles(chips),
    'cash £m',
    quantiles(cash).map((n) => (n / 1e6).toFixed(2)),
    'recovered/rescues',
    recovered,
    rescues,
  );
  console.log(name.padEnd(26), '£m by each night', mid.join(' '));
  console.log(
    ' '.repeat(26),
    'tickets 0/1/2/3:',
    tickets.map(pc).join(' '),
    'median nights',
    nights.map((ns) => (quantiles(ns)[1] === 11 ? '-' : quantiles(ns)[1])).join('/'),
    `| friends ${(pals / runs / 7).toFixed(1)} and enemies ${(trouble / runs / 7).toFixed(1)} a day, bailed out ${(bails / runs).toFixed(1)} times a story | Grimble:`,
    Object.entries(grimble)
      .sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${k}${pc(n)}`)
      .join(', '),
  );
}
console.log('\nHow often steady and good players keep each promise:');
for (const k of Object.keys(kept).sort())
  console.log('  ', k.padEnd(40), `${Math.round((kept[k][0] / Math.max(1, kept[k][1])) * 100)}%`.padStart(5));

// Same market and reaction model, once free, then with each job in isolation.
// Include foregone trades and failures, not just the contents of the envelope.
console.log('\nMean change in final chips vs no clients, same seed, no deals or friends');
for (const day of [6, 7]) {
  const c = { ...newCampaign(1), day };
  const all = visitsToday(c).map(([client, visit]) => ({ client, visit, taken: true }));
  for (const skill of ['steady', 'great']) {
    const scores = [[], ...all.map((j) => [j]), all].map((promises) => {
      const setup = setupFor(c, promises);
      let chips = 0;
      for (let i = 0; i < runs; i++) chips += play(daySeed({ ...c, seed: i * 101 + 1 }), PLAYERS[skill], setup).hand;
      return chips / runs;
    });
    const [base, ...paid] = scores;
    console.log(
      day,
      skill,
      'free',
      base.toFixed(1),
      ...[...all.map((p) => p.client), 'all'].map((name, i) => name + ' ' + (paid[i] - base).toFixed(1)),
    );
  }
}
