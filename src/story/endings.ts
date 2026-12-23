/** The last ship passes everybody you dealt with. What each of them is doing out there depends on how you left things. */
import { hasTicket, whoRunsGrimble, type Campaign } from './campaign';
import { CLIENTS, type ClientId } from './clients';
import { GRIMBLE } from './lines';
import type { Owner } from '../sim/content';

export type Fate = 'good' | 'bad' | 'plain';
/** You looked after them, you let them down, or you never got involved. */
export const FATES: Record<ClientId, Record<Fate, string>> = {
  pellow: {
    good: 'The guesthouse floats. Gerald has the wheel.',
    bad: 'The guesthouse has sunk. Breakfast is still at eight.',
    plain: 'She has a sea view at last. She’s put the prices up.',
  },
  hoshino: {
    good: 'He’s been promoted. He can go home, once it drifts past.',
    bad: 'He’s been moved. He’s liaison to a much smaller thing.',
    plain: 'He’s still in the meeting. It’s still Tuesday.',
  },
  pip: {
    good: 'He’s bought the horizon. You’re staff.',
    bad: 'He’s let the sea go. It wasn’t a team player.',
    plain: 'He’s selling lemonade to the fish. They keep coming back.',
  },
  crumb: {
    good: 'The church has come loose. He’s passing the plate to the gulls.',
    bad: 'The Bishop caught him by the collar. He’s sold the collar.',
    plain: 'His roof still leaks. So does everything else.',
  },
  thrupp: {
    good: 'His finest retreat yet. He’s leading it.',
    bad: 'He has surrendered to the hedge.',
    plain: 'Still no enemy. He’s saluted a buoy.',
  },
  vane: {
    good: 'He’s lost everything. He’s never looked so well.',
    bad: 'He still owns the glass building. It’s an aquarium.',
    plain: 'He’s waving. He’ll say it was at somebody else.',
  },
};

export const fateOf = (c: Campaign, id: ClientId): Fate => {
  const { bond, last } = c.clients[id];
  // If it all came out even, they go by the last thing you did.
  const sum = bond || (last === 'kept' ? 1 : last === 'broken' ? -1 : 0);
  return sum > 0 ? 'good' : sum < 0 ? 'bad' : 'plain';
};

export interface Passing {
  kind: 'client' | 'town' | 'office';
  /** Whose picture it is. */
  who: string;
  fate: Fate;
  name: string;
  text: string;
}
/** Everybody the ship goes past, in the order you met them, then the town. */
export function voyage(c: Campaign): Passing[] {
  const met = CLIENTS.map((p) => ({ ...p, first: p.visits[0].day }))
    .sort((a, b) => a.first - b.first)
    .map(({ id, name }): Passing => {
      const fate = fateOf(c, id);
      return { kind: 'client', who: id, fate, name, text: FATES[id][fate] };
    });
  const boss: Owner | 'nobody' = whoRunsGrimble(c) ?? 'nobody';
  return [...met, { kind: 'town', who: boss, fate: 'plain', name: GRIMBLE[boss].title, text: GRIMBLE[boss].text }];
}
/** Faces for the ship, and for the office roof. PENNY always minds the shop. */
export const aboard = (c: Campaign) => {
  const all = [
    ['You', 'you'],
    ['Mags', 'mags'],
    ['Oswin', 'oswin'],
  ] as const;
  return {
    sailed: all.filter(([n]) => hasTicket(c, n)).map(([, face]) => face as string),
    left: all.filter(([n]) => !hasTicket(c, n)).map(([, face]) => face as string),
  };
};
