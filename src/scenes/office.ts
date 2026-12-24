import { $, money } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { hushAll, say } from '../ui/talk';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session, keep, openDay } from '../app/session';
import { isLastDay, leave, nextDay, nextTicket, onSale } from '../story/campaign';
import { afterWork, evening } from '../story/lines';
import { night } from './night';
import { pier } from './pier';
import { pack } from './pack';
import { converse, stopTalking } from './converse';

const crew = ['mags', 'oswin', 'penny'] as const;
export const office: Scene = {
  name: 'office',
  enter() {
    const c = session.campaign;
    const first = !c.atOffice;
    c.atOffice = true;
    c.took = [];
    leave(c);
    keep();
    resetView();
    view.stage = 'office';
    view.party = c.tickets.length === 3;
    view.dark = view.darkT = 0.34;
    view.god = view.world.god;
    overlay('');
    showTopBar(true);
    // One small thing happens every night. Then the evening's yours.
    if (first) converse(evening(c.day, c.tickets.length), home);
    else home();
  },
  exit() {
    stopTalking();
    overlay('');
    panel('');
  },
};

function liner() {
  const c = session.campaign;
  view.party = c.tickets.length === 3;
  return `<svg class="liner" viewBox="0 0 340 105" aria-hidden="true">
 <path d="M44 72V37H80V23H222L245 37H275V71M100 24V5H127V24M154 24V5H181V24" fill="var(--bone)" stroke="var(--ink)" stroke-width="4"/>
 <path d="M6 64H246L324 49L294 89H47Z" fill="var(--ink)" stroke="var(--bone)" stroke-width="3"/>
 <path d="M20 96Q53 86 88 96T156 96T224 96T292 96L332 91" fill="none" stroke="var(--bone)" stroke-width="3"/>
 <path d="M103 11H125M157 11H179" stroke="var(--red)" stroke-width="6"/>
 ${view.booked.map((_, i) => `<circle cx="${98 + 62 * i}" cy="46" r="13" stroke="var(--ink)" stroke-width="4" fill="${view.booked[i] ? '#efb835' : 'var(--ink)'}"/>`).join('')}
 </svg>`;
}
function home() {
  hushAll();
  const c = session.campaign;
  const price = nextTicket(c);
  const lines = afterWork(c, price, money);
  panel(
    `<section class="late"><div class="staff">${crew.map((w) => `<button id="talk-${w}"><canvas data-who="${w === 'penny' ? 'machine' : w}" data-mood="${c.tickets.length === 3 ? 0.8 : isLastDay(c) ? -0.6 : 0.1}"></canvas>${w === 'penny' ? 'PENNY' : w === 'mags' ? 'Mags' : 'Oswin'}</button>`).join('')}</div>
 <button id="passage" ${onSale(c) ? '' : 'disabled'}>${liner()}<strong>${!onSale(c) ? 'Tickets from night three' : price === null ? 'All aboard' : c.bank >= price ? 'To the ship · ' + money(price) : 'View passage · ' + money(price)}</strong></button>
 <button class="go q" id="sleep">${isLastDay(c) ? 'Lock up' : 'End night'}</button></section>`,
    'late-panel',
  );
  for (const who of crew)
    click('#talk-' + who, () => {
      hushAll();
      say(who, lines[who], 6);
    });
  click('#passage', () => go(pier));
  $('#c').onclick = (e) => {
    const scale = (view.sh - view.oy) / 500;
    const dx = (e.clientX - innerWidth / 2) / scale,
      y = (e.clientY - view.oy) / scale;
    if (onSale(c) && Math.abs(dx) < 95 && y > 235 && y < 320) return go(pier);
    if (y > 305 || (dx < 0 && y > 190)) {
      const who = dx < 0 ? 'mags' : dx > Math.min(355, (innerWidth / scale) * 0.26) ? 'penny' : 'oswin';
      $('#talk-' + who).click();
    }
  };
  click('#sleep', () => {
    // On the last night you pass the ship on the way out.
    if (!isLastDay(c) && price !== null && onSale(c) && c.bank >= price) {
      stopTalking();
      hushAll();
      panel(
        `<section class="late"><b>You can still buy passage.</b><button class="go" id="return">To the pier</button><button class="go q" id="leave">Leave anyway</button></section>`,
        'late-panel',
      );
      click('#return', () => go(pier));
      click('#leave', finish);
    } else finish();
  });
}

function finish() {
  const c = session.campaign;
  if (isLastDay(c)) return go(pack);
  if (nextDay(c)) {
    keep();
    openDay(c);
    go(night);
  }
}
