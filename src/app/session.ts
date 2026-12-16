/** The game being played now: which story, which day, what you have promised, and who is directing it. Scenes share this and nothing else. */
import { STANDARD_DAY, apply, createDay, worth, type Day, type DaySetup } from '../sim/day';
import { agree, daySeed, script, setupFor, type Campaign, type Promise_ } from '../story/campaign';
import { allowed } from '../story/approved';
import { CLIENTS } from '../story/clients';
import { DAYS, type DayScript } from '../story/days';
import { Director } from '../story/director';

export const session = {
  /** null means a single wild day. */
  campaign: null as Campaign | null,
  script: DAYS[0] as DayScript,
  day: createDay(1),
  director: new Director([]),
  promises: [] as Promise_[],
  /** The desk is only part of your money. The rest sits here. */
  banked: 0,
  seed: 1,
  forcedSeed: null as number | null,
};

function wildDay(seed: number): DayScript {
  const start = Math.abs(seed) % CLIENTS.length;
  return {
    headline: {
      title: 'Everything at once',
      text: 'Experts had hoped it would be one thing at a time. They have asked to be called something else.',
    },
    clients: [0, 1, 2]
      .map((i) => CLIENTS[(start + i * 2 + (i === 2 ? 1 : 0)) % CLIENTS.length].id)
      .filter((id, i, a) => a.indexOf(id) === i),
    morning: [{ who: 'mags', text: 'One day. Make it a stupid one.' }],
    setup: STANDARD_DAY,
    beats: [],
  };
}

const setup = (): DaySetup => {
  if (session.campaign) return setupFor(session.campaign, session.promises);
  const { jobs, waves, advance } = agree(session.promises, STANDARD_DAY.cash);
  return { ...STANDARD_DAY, jobs, waves, cash: STANDARD_DAY.cash + advance };
};

export function openDay(campaign: Campaign | null): void {
  session.campaign = campaign;
  session.seed = session.forcedSeed ?? (campaign ? daySeed(campaign) : (Math.random() * 1e9) | 0);
  const today = campaign ? script(campaign) : wildDay(session.seed);
  session.script = { ...today, clients: today.clients.filter((id) => allowed(`client:${id}`)) };
  session.promises = [];
  refresh();
}

/** Works the day out again from what you have promised so far. Nothing has happened yet, so nothing is lost. */
export function refresh(): void {
  const s = setup();
  session.day = createDay(session.seed, s);
  session.banked = session.campaign ? Math.max(0, session.campaign.bank - setupFor(session.campaign).cash) : 0;
}

export function ringBell(): void {
  refresh();
  session.director = new Director(session.script.beats, session.campaign);
  apply(session.day, { type: 'ring' });
}

/** Everything you own. This is what buys seats. */
export const total = (d: Day = session.day): number => session.banked + worth(d);
export const dayLabel = (): [string, string] => {
  if (!session.campaign) return ['One wild day', 'No tomorrow'];
  const n = 20 + session.campaign.day;
  return [`Day ${n}`, n === 30 ? 'The last day' : n === 29 ? '1 day left' : `${30 - n} days left`];
};
