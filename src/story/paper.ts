/** Puts the morning paper together: one headline, and the law at today's stalls. What you did is in the overnight news. */
import { RULES, stand, type Owner, type StandId } from '../sim/content';
import type { DaySetup } from '../sim/types';

export interface Page {
  headline: string;
  laws: { id: StandId; name: string; rule: string; by: Owner }[];
}
export const makePage = (headline: string, setup: DaySetup): Page => ({
  headline,
  laws: setup.board
    .filter((id) => setup.laws[id])
    .map((id) => ({ id, name: stand(id).short, rule: RULES[id][setup.laws[id]!], by: setup.laws[id]! })),
});
