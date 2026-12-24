import type { Recording } from '../ui/music';

/**
 * Which song goes where, and how much of it gets through the wall. To swap a song, put the file in src/assets/music and change its
 * name here. It has to match the file's name, without the ending.
 */
export const SONGS = {
  title: 'Xtal',
  pit: 'Clash',
  pitToo: 'Get a Move On',
  evening: 'Nightswim',
  lastDay: 'Liverpool Street in the Rain',
  leaving: 'Summer Madness',
} as const;

/**
 * From measuring them. `trim` is in decibels, because some were recorded much louder than others. `from` and `to` are the seconds
 * worth playing: several take ages to get going, then all come in at once, and trail off at the end. It blends back round.
 * `peak` is when everything drops back in after a quiet bit. In the pit, that lands on the start of the last rush.
 */
export const RECORDINGS: Record<string, Recording> = {
  [SONGS.title]: { trim: -2, from: 20, to: 266 },
  [SONGS.pit]: { trim: -6, from: 33.4, to: 228, behind: 92, peak: 181.6 },
  // It never lets up after the start, so it has no late moment to land. The drums come in on the bell instead.
  [SONGS.pitToo]: { trim: 7, from: 31.4, to: 184, peak: 31.4 },
  [SONGS.evening]: { trim: 0, from: 2, to: 256 },
  [SONGS.lastDay]: { trim: -4, from: 30, to: 304, peak: 221.6 },
  [SONGS.leaving]: { trim: 0, from: 0, to: 246 },
};

/** Behind two walls, behind one, out of the window, and in the room with you. */
const DOWNSTAIRS = 0.05;
const NEXT_DOOR = 0.12;
const OUTSIDE = 0.4;
const HERE = 1;

export interface Tune {
  /** Nothing means carry on with whatever's playing. */
  song?: string;
  /** From 0, a thud through a wall, to 1, all of it. */
  open: number;
  /** A new story, or the end of one, so every song starts again from the top. */
  fresh?: boolean;
}

export interface Moment {
  day: number;
  /** The whole of day seven. */
  lastDay: boolean;
  /** You've packed, and this is the last you'll see of the place. */
  leaving?: boolean;
}

/**
 * Songs change as seldom as they can: morning, evening, and for good. Popping out to look at the boat isn't worth a new one. The
 * pit's two take turns, a day each.
 */
export function tune(scene: string, { day, lastDay, leaving = false }: Moment): Tune {
  const pit = lastDay ? SONGS.lastDay : day % 2 ? SONGS.pit : SONGS.pitToo;
  const evening = lastDay ? SONGS.lastDay : SONGS.evening;
  switch (scene) {
    case 'menu':
      return { song: SONGS.title, open: HERE };
    case 'opening':
      return { song: SONGS.title, open: HERE, fresh: true };
    case 'paper':
      return { song: pit, open: DOWNSTAIRS };
    case 'room':
      return { song: pit, open: NEXT_DOOR };
    case 'pit':
      return { song: pit, open: HERE };
    // The count is silent, so the evening's song gets in then, and it's just there when you reach the office.
    case 'count':
    case 'office':
      return { song: evening, open: HERE };
    // The same evening, seen from further off.
    case 'night':
      return { song: evening, open: 0.7 };
    case 'pier':
      return leaving ? { song: SONGS.leaving, open: HERE } : { song: evening, open: OUTSIDE };
    // It starts so quietly that it can creep in while you pack.
    case 'pack':
      return { song: SONGS.leaving, open: HERE, fresh: true };
    case 'ending':
    case 'edition':
    case 'shop':
      return { song: SONGS.leaving, open: HERE };
  }
  return { open: HERE };
}
