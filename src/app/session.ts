/** The game being played now: which story, which day, what you have signed, and who is directing it. Scenes share this and nothing else. */
import { apply, createDay, worth, type Day } from '../sim/day';
import { allowed } from '../story/approved';
import {
  NAMES,
  chipOn,
  daySeed,
  deskCash,
  hasTicket,
  newCampaign,
  script,
  setupFor,
  ticketPrice,
  type Campaign,
  type Promise_,
} from '../story/campaign';
import { DAYS, type DayScript } from '../story/days';
import { Director } from '../story/director';

export const session = {
  campaign: newCampaign(1) as Campaign,
  script: DAYS[0] as DayScript,
  day: createDay(1),
  director: new Director([]),
  promises: [] as Promise_[],
  seed: 1,
  forcedSeed: null as number | null,
};

export function openDay(campaign: Campaign): void {
  session.campaign = campaign;
  session.seed = daySeed(campaign);
  const today = script(campaign);
  session.script = { ...today, clients: today.clients.filter((id) => allowed(`client:${id}`)) };
  session.promises = [];
  refresh();
}

/** Works the day out again from what you have signed so far. Nothing has happened yet, so nothing is lost. */
export function refresh(): void {
  session.day = createDay(session.seed, setupFor(session.campaign, session.promises));
}

export function ringBell(): void {
  refresh();
  session.director = new Director(session.script.beats, session.campaign);
  apply(session.day, { type: 'ring' });
}

/** Everything you own, on the desk and in the bank. This is what buys tickets. */
export const total = (d: Day = session.day): number => {
  const c = session.campaign;
  return c.evening ? c.bank : Math.max(0, c.bank - deskCash(c)) + worth(d);
};
export const dayLabel = (): [string, string] => {
  const n = 20 + session.campaign.day;
  return [`Day ${n}`, n === 30 ? 'The last day' : n === 29 ? '1 day left' : `${30 - n} days left`];
};

/** The top bar: what you have, in chips and pounds, and how near each of you is to a ticket, 0 to 1. */
export function standing(shown: number): { chips: number; seats: { name: string; has: boolean; near: number }[] } {
  const c = session.campaign;
  const price = ticketPrice(c);
  const next = NAMES.find((n) => !hasTicket(c, n));
  return {
    chips: shown / chipOn(c.day),
    seats: NAMES.map((name) => {
      const has = hasTicket(c, name);
      return { name, has, near: has ? 1 : name === next && price ? Math.min(1, total() / price) : 0 };
    }),
  };
}
/** At night the desk is empty, and what you have is in the bank. */
export const held = (): number => (session.campaign.evening ? session.campaign.bank : worth(session.day));
