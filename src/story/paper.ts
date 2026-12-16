/** Puts the morning paper together: the headline, what you did, what somebody did back, and the law at today's stalls. */
import { RULES, stand, type Owner, type StandId } from '../sim/content';
import type { DaySetup } from '../sim/types';
import type { Campaign, Story } from './campaign';

export interface Page {
  headline: string;
  news: Story[];
  laws: { id: StandId; name: string; rule: string; by: Owner }[];
}
export const makePage = (headline: string, setup: DaySetup, c: Campaign): Page => ({
  headline,
  news: c.news.slice(0, 5),
  laws: setup.board
    .filter((id) => setup.laws[id])
    .map((id) => ({ id, name: stand(id).short, rule: RULES[id][setup.laws[id]!], by: setup.laws[id]! })),
});
