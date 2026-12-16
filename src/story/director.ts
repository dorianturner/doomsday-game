/**
 * Decides who says what, and when. A day's script is a list of beats. Each waits for something to happen in the pit,
 * then speaks, and can stop the pit until the player does one particular thing. The tutorial is nothing more than this.
 */
import type { Command, Day, DayEvent, Dir, Phase } from '../sim/day';
import type { StandId } from '../sim/content';
import type { Campaign } from './campaign';

export type Speaker = 'mags' | 'oswin' | 'penny' | 'hoshino';
export interface Line {
  who: Speaker;
  text: string;
  seconds?: number;
}

export type When =
  | { phase: Phase }
  | { time: number }
  /** Seconds into a run on this stand. */
  | { run: StandId; age: number }
  | { event: DayEvent['type']; id?: StandId; dir?: Dir };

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
  private lastPhase: Phase | null = null;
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
    const newPhase = day.phase !== this.lastPhase;
    this.lastPhase = day.phase;
    const fired = this.waiting.filter((b) => this.matches(b, day, events, newPhase));
    this.waiting = this.waiting.filter((b) => !fired.includes(b));
    // Something the player has already done doesn't need teaching.
    const needed = fired.filter((b) => !b.until || !this.satisfied(day, b));
    for (const b of needed) if (b.until) this.blocked = b;
    return needed;
  }

  /** While the pit is frozen, only the move being taught is allowed. */
  allows(c: Command): boolean {
    const u = this.blocked?.until;
    return !u || (c.type === u.do && 'id' in c && c.id === u.id);
  }

  private matches(b: Beat, day: Day, events: readonly DayEvent[], newPhase: boolean): boolean {
    const w = b.when;
    let hit = false;
    if ('phase' in w) hit = newPhase && w.phase === day.phase;
    else if ('time' in w) hit = day.phase === 'market' && day.t >= w.time;
    else if ('run' in w) {
      const s = day.stands[w.run];
      hit = Boolean(s) && (s.mood === 'bubble' || s.mood === 'panic') && day.t - s.since >= w.age;
    } else
      hit = events.some(
        (e) =>
          e.type === w.event && (!w.id || ('id' in e && e.id === w.id)) && (!w.dir || ('dir' in e && e.dir === w.dir)),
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
