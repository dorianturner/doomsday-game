/** Puts the morning paper together: the biggest thing you did yesterday, what's happened to the world, and the deals at today's stalls. */
import type { DealId, StandId } from '../sim/content';
import type { DaySetup } from '../sim/types';
import type { Story } from './campaign';

export interface Page {
  /** What the world's up to today. */
  headline: string;
  /** The front page, when you've done something to be on it. */
  lead: Story | null;
  /** Everything else you did, biggest first. */
  rest: Story[];
  deals: { id: StandId; deal: DealId; gift: boolean }[];
}
export const makePage = (headline: string, setup: DaySetup, news: readonly Story[] = []): Page => {
  const [lead = null, ...rest] = [...news].sort((a, b) => (b.size ?? 0) - (a.size ?? 0));
  return {
    headline,
    lead,
    rest,
    deals: setup.board
      .filter((id) => setup.deals[id])
      .map((id) => ({ id, deal: setup.deals[id]!, gift: setup.gifts.includes(id) })),
  };
};
