import { CONTRACTS, pairing } from '../sim/content';
import type { Score } from '../sim/press';
import { after, clock } from './clock';
import { play } from './audio';
import { calm, esc } from './dom';
import { ownerMark, stallIcon } from './drawings';
import { kick, view } from './view';

const bigWin = 24;
const signed = (n: number) => (n > 0 ? '+' + n : String(n));

const spacing = (r: Score, replay: boolean) => (replay ? 0.32 : Math.min(0.17, 0.84 / Math.max(1, r.parts.length)));
export const replayTime = (r: Score) => 1.25 + spacing(r, true) * (r.parts.length + 1);
/** Replay actual ledger entries. A later trade can take over the tape at any time. */
export function payout(box: HTMLElement, r: Score, replay = false, audible = () => true) {
  const tape = document.createElement('div');
  tape.className = 'payout';
  box.replaceChildren(tape);
  const wins = r.parts.filter((p) => p.gain > 0);
  const name = pairing(wins.map((p) => p.card));
  const big = wins.length >= 3 || r.total >= bigWin || r.held >= 18;
  const delay = spacing(r, replay);
  const show = (icon: string, label: string, n: string, color = 'bone') => {
    tape.style.setProperty('--own', 'var(--' + color + ')');
    tape.innerHTML = icon + '<span>' + esc(label) + '</span><b>' + esc(n) + '</b>';
    tape.title = label + ' ' + n;
  };
  show(r.id ? stallIcon(r.id) : '✓', r.id ? 'Trade' : 'Job', signed(r.base));
  let sum = r.base,
    held = 0,
    note = 0;
  r.parts.forEach(({ card, gain, held: bank }, i) =>
    after(delay * (i + 1), () => {
      if (!tape.isConnected) return;
      const [by, title] = CONTRACTS[card];
      if (bank) held += gain;
      else sum += gain;
      show(ownerMark(by), title + ' ' + signed(gain), bank ? 'Bay +' + held : signed(sum), by);
      if (gain > 0 && audible()) {
        play('award-' + by, ++note);
        if (!replay && big) view.winBurst = clock.now;
      }
    }),
  );
  const end = delay * (r.parts.length + 1);
  if (!r.id && !wins.length && r.total >= 20 && audible()) play('whole', 4);
  if (wins.length)
    after(end, () => {
      if (!tape.isConnected) return;
      const by = CONTRACTS[wins.at(-1)!.card][0];
      const total = (r.total ? signed(r.total) : '') + (r.held ? (r.total ? ' · ' : '') + 'Bay +' + r.held : '');
      show(ownerMark(by), name ?? (wins.length > 1 ? wins.length + ' deals' : CONTRACTS[wins[0].card][1]), total, by);
      if (!big) return;
      tape.classList.add('windfall');
      if (audible()) {
        // Each doubling buys another note. Replays use the same receipt as the pit.
        const size = Math.max(1, (r.total + r.held) / bigWin);
        play('jackpot', Math.min(3, Math.floor(Math.log2(size))));
        if (!calm) kick(replay ? 10 : 4);
        if (!replay) view.winBurst = clock.now;
      }
    });
  after(end + (replay ? 1.25 : 0.83), () => tape.remove());
}
