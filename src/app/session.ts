/** The game being played now: which story, which day, and who is directing it. Scenes share this and nothing else. */
import { STANDARD_DAY, createDay, worth, type Day } from '../sim/day';
import { daySeed, script, setupFor, type Campaign } from '../story/campaign';
import { DAYS, type DayScript } from '../story/days';
import { Director } from '../story/director';

/** null campaign means a single practice day. */
export const session = {
  campaign: null as Campaign | null,
  script: DAYS[0] as DayScript,
  day: createDay(1),
  director: new Director([]),
  /** Wealth chart only counts the desk. The rest of the bank sits here. */
  banked: 0,
  forcedSeed: null as number | null,
};

const PRACTICE: DayScript = { ...DAYS[0], setup: STANDARD_DAY, beats: [] };

export function openDay(campaign: Campaign | null): void {
  session.campaign = campaign;
  session.script = campaign ? script(campaign) : PRACTICE;
  const setup = campaign ? setupFor(campaign) : STANDARD_DAY;
  const seed = session.forcedSeed ?? (campaign ? daySeed(campaign) : (Math.random() * 1e9) | 0);
  session.day = createDay(seed, setup);
  session.banked = campaign ? Math.max(0, campaign.bank - setup.cash) : 0;
  session.director = new Director(session.script.beats, campaign);
}

/** Everything you own, less what you owe. This is what buys seats. */
export const total = (d: Day = session.day): number => session.banked + worth(d) - d.owed;
export const dayLabel = (): [string, string] => {
  const n = 20 + (session.campaign?.day ?? 1);
  return [`Day ${n}`, n === 30 ? 'The last day' : n === 29 ? '1 day left' : `${30 - n} days left`];
};
