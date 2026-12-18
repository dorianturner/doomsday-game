import { $, esc } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { chipIcon, ownerMark, stallIcon } from '../ui/drawings';
import { kick, resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { keep, session } from '../app/session';
import { EXAMPLE, CONTRACTS, type Contract } from '../sim/content';
import { leave, proposals, ring } from '../story/campaign';
import { verdict, POWERS } from '../story/powers';
import { converse, stopTalking } from './converse';
import { office } from './office';
import { showContracts } from './contracts';

export const evening: Scene = {
  name: 'evening',
  enter() {
    const c = session.campaign;
    resetView();
    view.stage = 'evening';
    view.god = view.godT = 0.45 + c.day * 0.02;
    view.dark = view.darkT = 0.42;
    overlay('');
    showTopBar(true);
    if (c.rung) return go(office);
    const offers = proposals(c);
    const print = (card: Contract, index: number) => {
      const [p, name, good, cost] = CONTRACTS[card];
      const P = POWERS[p],
        copies = c.contracts.filter((k) => k === card).length;
      return `<button class="indenture" id="pick-${p}" style="--own:var(--${p})">
       <div class="signatory"><canvas data-who="${P.face}" data-mood="${c.powers[p] * 0.45 - 0.5}"></canvas>
       <span>${esc(P.name)}<small>${esc(P.who)}</small></span>${ownerMark(p)}</div>
       <strong>${esc(name)}${copies ? ' ×' + (copies + 1) : ''}</strong>
       <span class="sequence" aria-hidden="true">${EXAMPLE[card].map((v, i, a) => `<span style="--step:${i}">${i === a.length - 1 ? '→ ' : ''}${typeof v === 'number' ? chipIcon(v > 0 ? '+' + v : v) : v === 'machine' ? stallIcon(v) : v}</span>`).join('')}</span>
       <span class="benefit">${esc(good)}</span><span class="cost">${esc(cost)}</span>
       ${p === 'bay' ? '<small class="risk">Take or Double · Bonus only</small>' : ''}
       <small class="tomorrow"><svg width="15" height="14" viewBox="0 0 24 20" aria-label="Morning call"><path fill="currentColor" d="M0 9Q0 0 12 0T24 9H18V6H6V9ZM7 7H17L22 19H2Z"/></svg> ${esc(P.tomorrow)} · +2</small><span class="serial" aria-hidden="true">№ ${String(c.day).padStart(2, '0')}·${index + 1}</span><i>Sign here</i></button>`;
    };
    panel(
      `<header><h1>After hours</h1><p>Pick 1 · All stalls · Until sailing · Copies stack</p><p class="basis">Each move counts once, on its first whole payout.</p></header>
      <div class="offers">${offers.map(print).join('')}</div>
      <footer><button class="go q" id="light">Pass</button>${c.contracts.length ? '<button id="review">Your deals · ' + c.contracts.length + '</button>' : ''}</footer>`,
      'office offers-page',
    );
    if (c.contracts.length) click('#review', () => showContracts(() => overlay(''), true));
    click('#light', () => {
      if (c.rung) return;
      leave(c);
      keep();
      go(office);
    });
    for (const card of offers) {
      const [p] = CONTRACTS[card];
      click('#pick-' + p, () => {
        if (!ring(c, card)) return;
        keep();
        document
          .querySelectorAll<HTMLButtonElement>('.offers button, .offers-page footer button')
          .forEach((b) => (b.disabled = true));
        const chosen = $('#pick-' + p);
        chosen.classList.add('signed');
        chosen.querySelector('i')!.textContent = {
          church: 'Blessed',
          machine: 'Filed',
          council: 'Approved',
          bay: 'Claimed',
        }[p];
        play({ church: 'amen', machine: 'printer', council: 'stamp', bay: 'splash' }[p]);
        kick(7);
        after(0.65, () => {
          const P = POWERS[p],
            n = c.signed[p];
          view.visitor = P.face;
          const lines = n === 1 ? P.meet : P.chats[n - 2];
          converse(
            [...lines, ...c.history.slice(-1).map((last) => verdict(p, last))].map((text) => ({
              who: 'visitor',
              text,
            })),
            () => go(office),
            { name: P.who, voice: P.face },
          );
        });
      });
    }
  },
  exit() {
    stopTalking();
    view.visitor = null;
  },
};
