/** Five kinds of player go through the whole ten days, to show whether the prices are fair and the contracts can be kept. Run `npm run campaign`. */
import {
  NAMES,
  bailedOut,
  bankDay,
  buyTicket,
  clash,
  daySeed,
  grudges,
  isLastDay,
  newCampaign,
  nextDay,
  nextTicket,
  proposals,
  ring,
  setupFor,
  visitPower,
  visitsToday,
  whoRunsGrimble,
  type Promise_,
} from '../src/story/campaign';
import { TICKETS, buyIn } from '../src/story/money';
import { ORDER } from '../src/story/powers';
import { PLAYERS, play, quantiles, type Player } from './bots';

const runs = Number(process.argv[2] ?? 120);
/** `most` is how many stalls the screen has room for. */
const WAYS: Record<string, { on: (day: number) => Player; refuses?: boolean; most?: number }> = {
  'new, and never improves': { on: () => PLAYERS.new },
  'new to steady': { on: (d) => (d < 4 ? PLAYERS.new : d < 7 ? PLAYERS.casual : PLAYERS.steady) },
  casual: { on: () => PLAYERS.casual },
  steady: { on: () => PLAYERS.steady },
  good: { on: () => PLAYERS.good },
  great: { on: () => PLAYERS.great },
  'steady, refuses everybody': { on: () => PLAYERS.steady, refuses: true },
  'steady, on a phone': { on: () => PLAYERS.steady, most: 4 },
};
console.log(
  `${runs} stories each. They refuse the second of two promises that clash, say yes to somebody every night, and buy a ticket as soon as it leaves them tomorrow's buy-in.\n`,
);
const kept: Record<string, [number, number]> = {};
for (const [name, way] of Object.entries(WAYS)) {
  const made: number[][] = [];
  const tickets = [0, 0, 0, 0];
  const grimble: Record<string, number> = {};
  let trouble = 0;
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
          taken: !way.refuses && !promises.some((p) => p.taken && clash(p.visit, visit) === 'never'),
        });
      trouble += grudges(c, promises).length;
      if (bailedOut(c)) bails++;
      const d = play(daySeed(c), way.on(c.day), setupFor(c, promises, way.most));
      if (name === 'steady' || name === 'good')
        for (const j of d.jobs) {
          const k = `day ${String(c.day).padStart(2)} ${j.client.padEnd(8)} ${j.kind} ${j.target ?? ''} ${j.goal || ''}`;
          kept[k] ??= [0, 0];
          kept[k][1]++;
          if (j.status === 'kept') kept[k][0]++;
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
      b.push(c.bank + TICKETS.slice(0, c.tickets.length).reduce((s, t) => s + t, 0));
      if (!isLastDay(c)) {
        const who = ORDER[(i + c.day) % 4];
        visitPower(c, who);
        const id = proposals(c)[who][(i >> 2) % 2];
        if (id) ring(c, who, id);
      }
    } while (nextDay(c));
    made.push(b);
    tickets[c.tickets.length]++;
    const w = whoRunsGrimble(c) ?? 'nobody';
    grimble[w] = (grimble[w] ?? 0) + 1;
  }
  const mid = made[0].map((_, day) => (quantiles(made.map((b) => b[day]))[1] / 1e6).toFixed(1).padStart(5));
  const pc = (n: number) => `${Math.round((n / runs) * 100)}%`.padStart(4);
  console.log(name.padEnd(26), '£m by each night', mid.join(' '));
  console.log(
    ' '.repeat(26),
    'tickets 0/1/2/3:',
    tickets.map(pc).join(' '),
    `| trouble ${(trouble / runs).toFixed(1)}, bailed out ${(bails / runs).toFixed(1)} times a story | Grimble:`,
    Object.entries(grimble)
      .sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${k}${pc(n)}`)
      .join(', '),
  );
}
console.log('\nHow often steady and good players keep each promise:');
for (const k of Object.keys(kept).sort())
  console.log('  ', k.padEnd(40), `${Math.round((kept[k][0] / Math.max(1, kept[k][1])) * 100)}%`.padStart(5));
