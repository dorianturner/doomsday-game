/** Any day, as a steady player might reach it: deals already made, and a believable amount in the bank. For the day select. */
import { STANDS } from '../sim/content';
import { newCampaign, nextDay, proposals, ring, visitPower, type Campaign } from './campaign';
import { visitors } from './clients';
import { DAYS } from './days';
import { shift } from './mood';
import { ORDER } from './powers';

/** Pounds in the bank on the morning of each day, after buying the tickets below. */
const BANK = [0.5, 1.5, 3.5, 2.1, 5.8, 10.8, 2.2, 8.3, 18.4, 30.4].map((m) => m * 1e6);
const TICKETS = [0, 0, 0, 1, 1, 1, 2, 2, 2, 2];

export function sampleDay(day: number, seed: number): Campaign {
  const c = newCampaign(seed);
  while (c.day < day) {
    // Two jobs kept, and one that wasn't.
    visitors(c.day).forEach((id, i) => {
      const bad = i === (seed + c.day) % 3;
      c.clients[id] = {
        bond: Math.max(-2, Math.min(3, c.clients[id].bond + (bad ? -1 : 1))),
        last: bad ? 'broken' : 'kept',
      };
    });
    c.evening = true;
    const p = ORDER[(seed + c.day) % 4];
    visitPower(c, p);
    const [offer] = proposals(c)[p];
    if (offer) ring(c, offer);
    nextDay(c);
    // And did what they rang about.
    if (c.caller) c.powers[c.caller] = shift(c.powers[c.caller], 1);
    if (c.day < day) {
      c.news = [];
      c.last = null;
    }
  }
  // You've met everything that turned up before today.
  c.seen = STANDS.map((s) => s.id).filter((id) => DAYS.some((d, i) => i + 1 < day && d.board.includes(id)));
  c.bank = BANK[day - 1];
  c.tickets = (['Oswin', 'Mags'] as const).slice(0, TICKETS[day - 1]);
  return c;
}
