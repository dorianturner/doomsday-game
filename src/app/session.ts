/** The game being played now: which story, which day, what you have signed, and who is directing it. Scenes share this and nothing else. */
import { apply, createDay } from '../sim/day';
import { allowed } from '../story/approved';
import { daySeed, newCampaign, script, setupFor, type Campaign, type Promise_ } from '../story/campaign';
import { DAYS, ON_A_PHONE, type DayScript } from '../story/days';
import { Director } from '../story/director';
import { wardrobe } from '../ui/faces';
import { PIPS_HAT } from '../story/clients';
import { save } from './save';

export const session = {
  campaign: newCampaign(1) as Campaign,
  script: DAYS[0] as DayScript,
  day: createDay(1),
  director: new Director([]),
  promises: [] as Promise_[],
  seed: 1,
  forcedSeed: null as number | null,
  /** A day picked from the menu. It never touches your own story. */
  sample: false,
};

/** Remembers where you are, unless you're only visiting. */
export const keep = (): void => void (session.sample || save(session.campaign));

/** A phone only has room for a few stalls. */
export const small = (): boolean => innerWidth < 720 || innerHeight < 480;

export function openDay(campaign: Campaign, sample = session.sample): void {
  session.campaign = campaign;
  session.sample = sample;
  session.seed = daySeed(campaign);
  const today = script(campaign);
  session.script = { ...today, clients: today.clients.filter((id) => allowed(`client:${id}`)) };
  session.promises = [];
  wardrobe.hat = campaign.day >= PIPS_HAT;
  refresh();
}

/** Works the day out again from what you have signed so far. Nothing has happened yet, so nothing is lost. */
export function refresh(): void {
  session.day = createDay(session.seed, setupFor(session.campaign, session.promises, small() ? ON_A_PHONE : undefined));
}

export function ringBell(): void {
  refresh();
  session.director = new Director(session.script.beats, session.campaign);
  apply(session.day, { type: 'ring' });
}
