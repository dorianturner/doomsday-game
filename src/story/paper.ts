/** Puts the morning paper together: one headline, and the deals at today's stalls. What you did is in the overnight news. */
import type { DealId, StandId } from '../sim/content';
import type { DaySetup } from '../sim/types';

export interface Page {
  headline: string;
  deals: { id: StandId; deal: DealId; gift: boolean }[];
}
export const makePage = (headline: string, setup: DaySetup): Page => ({
  headline,
  deals: setup.board
    .filter((id) => setup.deals[id])
    .map((id) => ({ id, deal: setup.deals[id]!, gift: setup.gifts.includes(id) })),
});
