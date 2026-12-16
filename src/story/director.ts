/**
 * Decides who says what, and when. A day's script is a list of beats. Each waits for something to happen in the pit,
 * then speaks, and can stop the pit until the player does one particular thing. The tutorial is nothing more than this.
 */
import { tell } from '../sim/day';
import type { StandId } from '../sim/content';
import type { Command, Day, DayEvent, Dir } from '../sim/types';
import type { Campaign } from './campaign';

export type Speaker = 'mags' | 'oswin' | 'penny' | 'hoshino';
export interface Line {
  who: Speaker;
  text: string;
  seconds?: number;
}

export type When =
  | { time: number }
  /** This stall is giving itself away, and you have chips on it. Or haven't, if `idle`. */
  | { hot: StandId; idle?: boolean }
  | { event: DayEvent['type']; id?: StandId; dir?: Dir; what?: string };

export interface Beat {
  when: When;
  /** Extra condition, for example on what the player did days ago. */
  only?: (day: Day, campaign: Campaign | null) => boolean;
  lines: Line[];
  /** Freeze the pit until this is done. */
  until?: { id: StandId; do: 'buy' | 'short' | 'close' };
}

export class Director {
  private waiting: Beat[];
  blocked: Beat | null = null;

  constructor(
    beats: Beat[],
    private campaign: Campaign | null = null,
  ) {
    this.waiting = beats.slice();
  }

  /** Give it what just happened. It returns the beats that should play now. */
  feed(day: Day, events: readonly DayEvent[]): Beat[] {
    if (this.blocked && this.satisfied(day, this.blocked)) this.blocked = null;
    if (this.blocked) return [];
    const fired = this.waiting.filter((b) => this.matches(b, day, events));
    this.waiting = this.waiting.filter((b) => !fired.includes(b));
    // Something the player has already done doesn't need teaching.
    const needed = fired.filter((b) => !b.until || !this.satisfied(day, b));
    for (const b of needed) if (b.until) this.blocked = b;
    return needed;
  }

  /** While the pit is frozen, only the move being taught is allowed. */
  allows(c: Command): boolean {
    const u = this.blocked?.until;
    if (!u) return true;
    if (!('id' in c) || c.id !== u.id) return false;
    if (u.do === 'close') return c.type === 'close';
    return c.type === 'chips' && Math.sign(c.n) === (u.do === 'buy' ? 1 : -1);
  }

  private matches(b: Beat, day: Day, events: readonly DayEvent[]): boolean {
    const w = b.when;
    let hit = false;
    if ('time' in w) hit = day.phase === 'market' && day.t >= w.time;
    else if ('hot' in w)
      hit = Boolean(day.pos[w.hot]) !== Boolean(w.idle) && Boolean(day.stands[w.hot]) && Boolean(tell(day, w.hot).hot);
    else
      hit = events.some(
        (e) =>
          e.type === w.event &&
          (!w.id || ('id' in e && e.id === w.id)) &&
          (!w.dir || ('dir' in e && e.dir === w.dir)) &&
          (!w.what || ('what' in e && e.what === w.what)),
      );
    return hit && (!b.only || b.only(day, this.campaign));
  }

  private satisfied(day: Day, b: Beat): boolean {
    const u = b.until!;
    const p = day.pos[u.id];
    if (u.do === 'close') return !p;
    return p?.dir === (u.do === 'buy' ? 1 : -1);
  }
}
