/** Any day, as a steady player might reach it: the town already changed, and a believable amount in the bank. For the day select. */
import { newCampaign, nextDay, proposals, ring, visitPower, type Campaign } from './campaign';
import { visitors } from './clients';
import { shift } from './mood';
import { ORDER } from './powers';

/** Pounds in the bank on the morning of each day, after buying the tickets below. */
const BANK = [0.5, 1.3, 2.6, 1.6, 4, 7, 11, 4, 11, 20].map((m) => m * 1e6);
const TICKETS = [0, 0, 0, 1, 1, 1, 1, 2, 2, 2];

export function sampleDay(day: number, seed: number): Campaign {
  const c = newCampaign(seed);
  while (c.day < day) {
    // Two jobs kept, and one that wasn't.
    visitors(c.day).forEach((id, i) => {
      const bad = i === (seed + c.day) % 3;
      c.clients[id] = { mood: shift(c.clients[id].mood, bad ? -2 : 1), last: bad ? 'broken' : 'kept' };
    });
    c.evening = true;
    const p = ORDER[(seed + c.day) % 4];
    visitPower(c, p);
    const [id] = proposals(c)[p];
    if (id) ring(c, p, id);
    nextDay(c);
    if (c.day < day) {
      c.news = [];
      c.last = null;
    }
  }
  c.bank = BANK[day - 1];
  c.tickets = (['Oswin', 'Mags'] as const).slice(0, TICKETS[day - 1]);
  return c;
}
