/** The game being played now: which story, which day, what you have signed, and who is directing it. Scenes share this and nothing else. */
import { apply, createDay } from '../sim/day';
import { allowed } from '../story/approved';
import { NAMES, daySeed, newCampaign, script, setupFor, type Campaign, type Promise_ } from '../story/campaign';
import { DAYS, type DayScript } from '../story/days';
import { Director } from '../story/director';
import { WORLD } from '../story/world';
import { view } from '../ui/view';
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

/** Compact layout, same market. */
export const small = (): boolean => innerWidth < 720 || innerHeight < 480;

export function openDay(campaign: Campaign, sample = session.sample): void {
  session.campaign = campaign;
  session.sample = sample;
  session.seed = daySeed(campaign);
  const today = script(campaign);
  session.script = { ...today, clients: today.clients.filter((id) => allowed(`client:${id}`)) };
  session.promises = [];
  wardrobe.hat = campaign.day >= PIPS_HAT;
  view.world = WORLD[campaign.day - 1];
  lights();
  refresh();
}

/** Everybody you've paid for has a light on, all week, wherever you can see the ship. */
export const lights = (): void => void (view.booked = NAMES.map((_, i) => i < session.campaign.tickets.length));

/** Works the day out again from what you have signed so far. Nothing has happened yet, so nothing is lost. */
export function refresh(): void {
  session.day = createDay(session.seed, setupFor(session.campaign, session.promises));
}

export function ringBell(): void {
  refresh();
  session.director = new Director(session.script.beats, session.campaign);
  apply(session.day, { type: 'ring' });
}
