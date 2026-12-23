/** What a contract says. The same words on the paper you sign and in the list you can open at any time. */
import { DUD, STILL, instalment, plateValue, MISSIONS } from '../sim/content';
import { LEAD, type Toy } from '../sim/handshake';
import type { ClientId, Job } from '../sim/types';

/** What to do, in one line. */
export const TASK: Record<ClientId, string> = {
  pellow: 'Trade where the cat sits',
  hoshino: 'PAUSE means hands off for 3s',
  pip: 'Copy Pip’s sign',
  crumb: 'Tap the plate before he turns',
  thrupp: 'Whistle? Press Out everywhere',
  vane: 'Let him copy a loser. Switch.',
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
      return `3 of 5 · He loses +${DUD} · He wins −3`;
    case 'pip':
      return `${need} of ${tries} · ${secs}s · +${extra} each`;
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
      return 'Press what he’s holding up';
    case 'crumb':
      return 'Take it before he turns';
    case 'thrupp':
      return g.t < LEAD.thrupp ? 'Wait for the whistle' : 'Press all three';
    case 'vane':
      return g.t < LEAD.vane ? 'Wait for his hand' : 'Switch, now';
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
