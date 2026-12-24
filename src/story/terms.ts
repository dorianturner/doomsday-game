/** What a contract says. The same words on the paper you sign and in the list you can open at any time. */
import { BET, STILL, instalment, plateValue, MISSIONS } from '../sim/content';
import { LEAD, type Toy } from '../sim/handshake';
import type { ClientId, Job } from '../sim/types';

/** What to do, in one line. */
export const TASK: Record<ClientId, string> = {
  pellow: 'Trade where the cat sits',
  hoshino: 'PAUSE means hands off for 3s',
  pip: 'Catch it at the end of the counter',
  crumb: 'Tap the plate before he turns',
  thrupp: 'Whistle? Press Out everywhere',
  vane: 'Win once where he’s standing',
};
export function detail(who: ClientId, stalls: number): string {
  const { need, tries, secs } = MISSIONS[who];
  const extra = instalment(stalls);
  switch (who) {
    case 'pellow':
      return `${need}s total · +${extra} per 5s`;
    case 'hoshino':
      return `No Buy, Short or Out · Wins ×${STILL + 1} · 1 retry`;
    case 'crumb':
      return `${need} of ${tries} · ${plateValue(0)} → ${plateValue(secs)} in ${secs}s`;
    case 'thrupp':
      return `${secs}s · +${extra} per live exit · 1 retry`;
    case 'vane':
      return `${need} of ${tries} · ${secs}s · +${BET} each`;
    case 'pip':
      return `${need} of ${tries} · +${extra} each`;
  }
}
/** How to say yes: what to do with your hands, right now. */
export function toAgree(g: Toy): string {
  if (g.done) return 'Agreed';
  switch (g.who) {
    case 'pellow':
      return 'Hold to stroke him';
    case 'hoshino':
      return 'Touch nothing until it shuts';
    case 'pip':
      return g.t < LEAD.pip ? 'Wait for the end' : 'Catch it';
    case 'crumb':
      return 'Take it before he turns';
    case 'thrupp':
      return g.t < LEAD.thrupp ? 'Wait for the whistle' : 'Press all three';
    case 'vane':
      return g.t < LEAD.vane ? 'Watch the price' : 'It’s going up. Buy';
  }
}
/** How far through it you are. */
export const progress = (j: Job): string =>
  j.status === 'kept' ? `${j.need}/${j.need}` : `${Math.floor(j.have)}/${j.need}`;

/** The stopwatch counts down, so every time anybody tells you is a time on it. */
export const onTheClock = (left: number): string => {
  const s = Math.max(0, Math.ceil(left));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
