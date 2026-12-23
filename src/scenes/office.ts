import { $, money } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { hushAll, say } from '../ui/talk';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session, keep, openDay } from '../app/session';
import {
  NAMES,
  buyTicket,
  hasTicket,
  isLastDay,
  leave,
  nextDay,
  nextTicket,
  onSale,
  rename,
  type Name,
} from '../story/campaign';
import { afterWork, evening, RENAMED, TICKETED } from '../story/lines';
import { night } from './night';
import { ending } from './ending';
import { converse, stopTalking } from './converse';

const crew = ['mags', 'oswin', 'penny'] as const;
export const office: Scene = {
  name: 'office',
  enter() {
    const c = session.campaign;
    const first = !c.atOffice;
    c.atOffice = true;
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
  view.passage = onSale(c) ? NAMES.map((n) => hasTicket(c, n)) : null;
  view.party = c.tickets.length === 3;
  return `<svg class="liner" viewBox="0 0 340 105" aria-hidden="true">
 <path d="M44 72V37H80V23H222L245 37H275V71M100 24V5H127V24M154 24V5H181V24" fill="var(--bone)" stroke="var(--ink)" stroke-width="4"/>
 <path d="M6 64H246L324 49L294 89H47Z" fill="var(--ink)" stroke="var(--bone)" stroke-width="3"/>
 <path d="M20 96Q53 86 88 96T156 96T224 96T292 96L332 91" fill="none" stroke="var(--bone)" stroke-width="3"/>
 <path d="M103 11H125M157 11H179" stroke="var(--red)" stroke-width="6"/>
 ${NAMES.map((n, i) => `<circle cx="${98 + 62 * i}" cy="46" r="13" stroke="var(--ink)" stroke-width="4" fill="${hasTicket(c, n) ? '#efb835' : 'var(--ink)'}"/>`).join('')}
 </svg>`;
}
function home() {
  hushAll();
  const c = session.campaign;
  const price = nextTicket(c);
  const lines = afterWork(c, price, money);
  panel(
    `<section class="late"><div class="staff">${crew.map((w) => `<button id="talk-${w}"><canvas data-who="${w === 'penny' ? 'machine' : w}" data-mood="${c.tickets.length === 3 ? 0.8 : isLastDay(c) ? -0.6 : 0.1}"></canvas>${w === 'penny' ? 'PENNY' : w === 'mags' ? 'Mags' : 'Oswin'}</button>`).join('')}</div>
 <button id="passage" ${onSale(c) ? '' : 'disabled'}>${liner()}<strong>${!onSale(c) ? 'Tickets from night three' : price === null ? 'All aboard' : c.bank >= price ? 'Buy passage · ' + money(price) : 'View passage · ' + money(price)}</strong></button>
 <button class="go q" id="sleep">${isLastDay(c) ? 'Sail at dawn' : 'End night'}</button></section>`,
    'late-panel',
  );
  for (const who of crew)
    click('#talk-' + who, () => {
      hushAll();
      say(who, lines[who], 6);
    });
  click('#passage', () => pier());
  $('#c').onclick = (e) => {
    const scale = (view.sh - view.oy) / 500;
    const dx = (e.clientX - innerWidth / 2) / scale,
      y = (e.clientY - view.oy) / scale;
    if (onSale(c) && Math.abs(dx) < 95 && y > 235 && y < 320) return pier();
    if (y > 305 || (dx < 0 && y > 190)) {
      const who = dx < 0 ? 'mags' : dx > Math.min(355, (innerWidth / scale) * 0.26) ? 'penny' : 'oswin';
      $('#talk-' + who).click();
    }
  };
  click('#sleep', () => {
    if (price !== null && onSale(c) && c.bank >= price) {
      stopTalking();
      hushAll();
      panel(
        `<section class="late"><b>You can still buy passage.</b><button class="go" id="return">To the pier</button><button class="go q" id="leave">Leave anyway</button></section>`,
        'late-panel',
      );
      click('#return', () => pier());
      click('#leave', finish);
    } else finish();
  });
}

function pier(selected?: Name, swap?: Name, issued?: Name) {
  stopTalking();
  hushAll();
  const c = session.campaign;
  const price = nextTicket(c),
    can = price !== null && c.bank >= price;
  const free = NAMES.filter((n) => !hasTicket(c, n));
  const options = swap ? free : NAMES;
  panel(
    `<section class="late pier">
 <div class="manifest">${liner()}<h2>${swap ? 'Give ' + swap + '’s seat to…' : price === null ? 'All aboard' : money(c.bank) + ' in the bank'}</h2>
 <p>${price === null ? 'Three berths paid for' : 'Next berth ' + money(price) + (can ? '' : ' · ' + money(price - c.bank) + ' short')}</p></div>
 <div class="passengers">${options
   .map(
     (n) => `<div class="berth ${hasTicket(c, n) ? 'has' : can ? 'can' : ''} ${selected === n ? 'chosen' : ''}">
 <button class="port" id="seat-${n}" ${swap ? 'data-to="' + n + '"' : ''} aria-label="${n}" aria-pressed="${selected === n}" ${hasTicket(c, n) ? 'disabled' : ''}><canvas data-who="${n.toLowerCase()}" data-mood="${hasTicket(c, n) ? 0.85 : 0}"></canvas></button><b>${n}</b>
 ${hasTicket(c, n) ? (isLastDay(c) && free.length ? `<button class="swap" data-cross="${n}">Swap</button>` : '<i>Aboard</i>') : ''}</div>`,
   )
   .join('')}</div>
 <div class="voyage">${!swap && price !== null ? `<button class="go" id="purchase" ${can && selected ? '' : 'disabled'}>${selected ? 'Buy for ' + selected : 'Choose a passenger'}</button>` : ''}
 <button class="go q" id="back-office">${swap ? 'Cancel' : 'Back to office'}</button></div>
 ${issued ? `<div class="pass-stub">GRIMBLE • ONE BERTH<strong>${issued}</strong><i>PAID</i></div><div class="fare">${Array.from({ length: 8 }, (_, i) => `<b style="--n:${i}"></b>`).join('')}</div>` : ''}</section>`,
    'late-panel',
  );
  click('#back-office', () => (swap ? pier() : home()));
  for (const n of options)
    click('#seat-' + n, () => {
      if (swap) {
        if (rename(c, swap, n)) {
          keep();
          play('stamp');
          pier();
          say('mags', RENAMED[n], 4);
        }
      } else {
        play('tick');
        pier(n);
      }
    });
  document
    .querySelectorAll<HTMLElement>('[data-cross]')
    .forEach((b) => (b.onclick = () => pier(undefined, b.dataset.cross as Name)));
  if (selected && can)
    click('#purchase', () => {
      if (!buyTicket(c, selected)) return;
      keep();
      showTopBar(true);
      pier(undefined, undefined, selected);
      play('stamp');
      after(0.35, () => play('horn'));
      const line = TICKETED[selected];
      say(line.who, line.text, 5);
    });
}
function finish() {
  const c = session.campaign;
  if (isLastDay(c)) return go(ending);
  if (nextDay(c)) {
    keep();
    openDay(c);
    go(night);
  }
}
