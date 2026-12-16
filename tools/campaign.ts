/** Robots play the whole ten days, to show whether the story's prices are fair and its contracts can be kept. Run `npm run campaign`. */
import { createDay } from '../src/sim/day';
import { CLIENTS } from '../src/story/clients';
import {
  NAMES,
  bankDay,
  buyTicket,
  chipsTomorrow,
  clash,
  daySeed,
  eyeing,
  grudges,
  newCampaign,
  nextDay,
  ring,
  setupFor,
  ticketPrice,
  visitsToday,
  whoRunsGrimble,
  type Promise_,
} from '../src/story/campaign';
import { ORDER } from '../src/story/powers';
import { play, quantiles, type Style } from './bots';

const runs = Number(process.argv[2] ?? 150);
const STYLES: Record<string, Style> = {
  timid: { share: 0.12, timid: true, slow: 1.2, keeps: true },
  careful: { share: 0.2, slow: 0.9, keeps: true },
  good: { share: 0.35, slow: 0.6, keeps: true },
  reckless: { share: 0.9, slow: 0.6, keeps: true },
};
console.log(
  `${runs} stories each. They refuse the second of two promises that clash, ring somebody every night, and buy a ticket as soon as it leaves them a full desk.\n`,
);
const kept: Record<string, [number, number]> = {};
for (const [name, style] of Object.entries(STYLES)) {
  const banks: number[][] = [];
  const seats = [0, 0, 0, 0];
  const runsIt: Record<string, number> = {};
  let trouble = 0;
  for (let i = 0; i < runs; i++) {
    const c = newCampaign(i * 101 + 1);
    const b: number[] = [];
    do {
      const promises: Promise_[] = [];
      for (const [id, visit] of visitsToday(c)) {
        const taken = !promises.some((p) => p.taken && clash(p.visit, visit) === 'never');
        promises.push({ client: id, visit, deal: (['push', 'scheme', 'listen'] as const)[(i + c.day) % 3], taken });
      }
      trouble += grudges(c, promises).length;
      const setup = setupFor(c, promises);
      createDay(daySeed(c), setup);
      const d = play(daySeed(c), style, setup);
      for (const j of d.jobs) {
        const k = `day ${String(c.day).padStart(2)} ${j.client.padEnd(8)} ${j.kind} ${j.target ?? ''} ${j.goal || ''}`;
        kept[k] ??= [0, 0];
        if (name === 'careful' || name === 'good') {
          kept[k][1]++;
          if (j.status === 'kept') kept[k][0]++;
        }
      }
      bankDay(c, d, promises);
      for (;;) {
        const p = ticketPrice(c);
        if (p === null || p > c.bank) break;
        const free = NAMES.find((n) => !c.tickets.some((t) => t.name === n))!;
        const before = chipsTomorrow(c);
        c.bank -= p;
        const after = chipsTomorrow(c);
        c.bank += p;
        if (c.day < 10 && after < Math.min(10, before)) break;
        buyTicket(c, free);
      }
      b.push(c.bank + c.tickets.reduce((s, t) => s + t.paid, 0));
      if (c.day < 10) {
        const who = ORDER[(i + c.day) % 4];
        ring(c, who, eyeing(c, who)[0], (['notice', 'law', 'parade'] as const)[(i + c.day) % 3]);
      }
    } while (nextDay(c));
    banks.push(b);
    seats[c.tickets.length]++;
    const w = whoRunsGrimble(c) ?? 'nobody';
    runsIt[w] = (runsIt[w] ?? 0) + 1;
  }
  const mid = banks[0].map((_, day) => (quantiles(banks.map((b) => b[day]))[1] / 1e6).toFixed(1).padStart(5));
  const pc = (n: number) => `${Math.round((n / runs) * 100)}%`;
  console.log(
    name.padEnd(9),
    '£m made by each night',
    mid.join(' '),
    '| tickets 0/1/2/3:',
    seats.map(pc).join(' '),
    `| sabotage ${(trouble / runs).toFixed(1)} a story`,
  );
  console.log(
    ' '.repeat(10) + 'Grimble:',
    Object.entries(runsIt)
      .sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${k} ${pc(n)}`)
      .join(', '),
  );
}
console.log('\nHow often the careful and good robots keep each promise:');
for (const k of Object.keys(kept).sort())
  console.log('  ', k.padEnd(40), `${Math.round((kept[k][0] / Math.max(1, kept[k][1])) * 100)}%`.padStart(5));
void CLIENTS;
