/**
 * The demo starts halfway: morning of day 26, five days in, everybody met at least once, and the town already changed.
 * The bank is behind a player who reads the stalls well, so the race for tickets is still on.
 */
import { newCampaign, type Campaign } from './campaign';

export const HALFWAY_DAY = 6;

export const halfway = (seed: number): Campaign => ({
  ...newCampaign(seed),
  day: HALFWAY_DAY,
  bank: 9_000_000,
  clients: {
    hoshino: { mood: 3, last: 'kept' },
    pip: { mood: 1, last: 'broken' },
    crumb: { mood: 3, last: 'kept' },
    pellow: { mood: 1, last: 'refused' },
    thrupp: { mood: 2, last: 'kept' },
    vane: { mood: 0, last: 'broken' },
  },
  powers: { council: 3, church: 1, machine: 2, bay: 2 },
  laws: {
    lifeboat: { by: 'council', hold: 1, until: null },
    harbour: { by: 'bay', hold: 1, until: null },
    miracle: { by: 'church', hold: 1, until: null },
  },
  calls: { council: 2, church: 0, machine: 1, bay: 1 },
  tickets: [{ name: 'Oswin', paid: 3_000_000 }],
  forPip: 1,
  memory: { ruins: 3, inconvenienced: 1800, shortedHarbour: 2 },
});
