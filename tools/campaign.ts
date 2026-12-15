/** Bots play the whole ten days, to show whether the story's prices are fair. Run `npm run campaign`. */
import { STYLES, play, quantiles } from './bots';
import { bankDay, daySeed, newCampaign, nextDay, script, seatsAffordable, setupFor } from '../src/story/campaign';

const runs = Number(process.argv[2] ?? 120);
console.log(`${runs} stories each. Bank in £m after each day, typical run. None of these bots pull the lever.\n`);
for (const name of ['clicks at random', 'first-timer', 'sells early', 'holds nerve', '+ contracts']) {
  const banks: number[][] = [];
  const seats = [0, 0, 0, 0];
  for (let i = 0; i < runs; i++) {
    const c = newCampaign(i * 101 + 1);
    const b: number[] = [];
    do {
      const d = play(daySeed(c), STYLES[name], setupFor(c));
      d.phase = 'done';
      bankDay(c, d);
      b.push(c.bank);
    } while (nextDay(c));
    banks.push(b);
    seats[seatsAffordable(c, script(c).setup.seatPrice)]++;
  }
  const mid = banks[0].map((_, day) => (quantiles(banks.map((b) => b[day]))[1] / 1e6).toFixed(1).padStart(5));
  console.log(
    name.padEnd(18),
    mid.join(' '),
    ' seats on the last day 0/1/2/3:',
    seats.map((n) => `${Math.round((n / runs) * 100)}%`).join(' '),
  );
}
