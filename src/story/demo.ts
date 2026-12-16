/**
 * The demo starts halfway: morning of day 26, five days in, everybody met at least once.
 * The bank is behind a player who holds their nerve, so the race for seats is still on.
 */
import { newCampaign, type Campaign } from './campaign';

export const HALFWAY_DAY = 6;

export const halfway = (seed: number): Campaign => ({
  ...newCampaign(seed),
  day: HALFWAY_DAY,
  bank: 12_000_000,
  favour: { council: 1, church: -1, machine: 0, deep: 1 },
  clients: {
    hoshino: { visits: 3, last: 'kept' },
    pip: { visits: 3, last: 'broken' },
    crumb: { visits: 2, last: 'kept' },
    pellow: { visits: 2, last: 'broken' },
    thrupp: { visits: 2, last: 'kept' },
    vane: { visits: 1, last: 'broken' },
  },
  memory: { ruins: 3, inconvenienced: 2, shortedHarbour: 2 },
});
