/**
 * Decides who says what, and when. A day's script is a list of beats. Each waits for something to happen in the day,
 * then speaks, and can stop the market until the player does one particular thing. The tutorial is nothing more than this.
 */
import type { Command, Day, DayEvent, Phase } from '../sim/day';
import type { TradeableId } from '../sim/content';
import type { Campaign } from './campaign';

export type Speaker = 'mags' | 'oswin' | 'penny' | 'line';
export interface Line {
  who: Speaker;
  text: string;
  seconds?: number;
}

export type When = { phase: Phase } | { time: number } | { event: DayEvent['type']; id?: TradeableId; good?: boolean };

export interface Beat {
  when: When;
  /** Extra condition, for example on what the player did days ago. */
  only?: (day: Day, campaign: Campaign | null) => boolean;
  lines: Line[];
  /** Freeze the market until this trade is opened or closed. */
  until?: { id: TradeableId; do: 'buy' | 'short' | 'close' };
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
    for (const b of fired) if (b.until && !this.satisfied(day, b)) this.blocked = b;
    return fired;
  }

  /** While the market is frozen, only the move being taught is allowed. */
  allows(c: Command): boolean {
    const u = this.blocked?.until;
    return !u || (c.type === u.do && 'id' in c && c.id === u.id);
  }

  private matches(b: Beat, day: Day, events: readonly DayEvent[], newPhase: boolean): boolean {
    const w = b.when;
    const hit =
      'phase' in w
        ? newPhase && w.phase === day.phase
        : 'time' in w
          ? day.phase === 'market' && day.t >= w.time
          : events.some((e) => {
              if (e.type !== w.event) return false;
              const id = 'news' in e ? e.news.id : 'id' in e ? e.id : undefined;
              return (!w.id || w.id === id) && (w.good === undefined || ('good' in e && e.good === w.good));
            });
    return hit && (!b.only || b.only(day, this.campaign));
  }

  private satisfied(day: Day, b: Beat): boolean {
    const u = b.until!;
    const p = day.pos[u.id];
    if (u.do === 'close') return !p;
    return p?.dir === (u.do === 'buy' ? 1 : -1);
  }
}
