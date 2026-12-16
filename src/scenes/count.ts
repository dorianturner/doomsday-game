import { $, calm, clamp, money } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play, setRoar } from '../ui/audio';
import { chipIcon } from '../ui/drawings';
import { hushAll, say } from '../ui/talk';
import { rain } from '../ui/money-rain';
import { FALL } from '../ui/count-scene';
import { flash, kick, resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { keep, session } from '../app/session';
import {
  NAMES,
  bankDay,
  buyTicket,
  hasTicket,
  isLastDay,
  nextTicket,
  onSale,
  rename,
  type Name,
} from '../story/campaign';
import { RENAMED, TICKETED } from '../story/lines';
import { ON_SALE, buyIn, chipWorth } from '../story/money';
import { ending } from './ending';
import { evening } from './evening';

/** Chips still in the bag, chips out of it, and what was on the table before. */
let bag = 0;
let out = 0;
let base = 0;
let gap = 0;
let next = 0;
let state: 'full' | 'pouring' | 'done' = 'full';
let crossed = false;
let crossing: Name | null = null;

const worth = (): number => chipWorth(session.campaign.day);

/** The bell has gone. One press empties the bag, and every chip that lands turns into money. A second press hurries it up. */
export const count: Scene = {
  name: 'count',
  enter() {
    const c = session.campaign;
    resetView();
    view.stage = 'count';
    view.god = view.godT = 0.42;
    view.dark = view.darkT = 0.72;
    setRoar(0);
    overlay('');
    showTopBar(true, false);
    crossing = null;
    out = 0;

    // Coming back to a saved evening: the counting is done, and the table is as you left it.
    const back = c.evening;
    base = back ? c.bank : Math.max(0, c.bank - buyIn(c.day));
    bag = back ? 0 : session.day.hand;
    if (!back) {
      bankDay(c, session.day, session.promises);
      keep();
    }
    frame(base / worth(), c.bank / worth());
    crossed = !view.count.line || view.count.chips >= view.count.line;
    if (back || !bag) return settle();

    state = 'full';
    panel(
      `<div id="tally"><div class="sum"><span id="left">${chipIcon(bag)}</span><b id="sum">${money(base)}</b></div>
      <button class="go" id="pour">Empty the bag</button></div>`,
      'counting',
    );
    click('#pour', () => {
      if (state === 'pouring') return finish();
      state = 'pouring';
      next = clock.now;
      // About six seconds for a good day, and never long enough to be a chore.
      gap = clamp(6 / bag, 0.13, 0.34);
      $('#pour').textContent = 'Skip';
    });
    $('#pour').focus({ preventScroll: true });
  },
  update(dt) {
    const v = view.count;
    v.air = v.air.filter((a) => clock.now < a.at + a.len);
    v.pouring += ((state === 'pouring' && bag > 0 ? 1 : 0) - v.pouring) * Math.min(1, dt * 12);
    while (state === 'pouring' && bag > 0 && clock.now >= next) {
      next += gap;
      bag--;
      drop(out++);
    }
  },
  exit: () => overlay(''),
};

/** Sets the table out so that the pile, and the line above it, always fit. */
function frame(now: number, most: number): void {
  const c = session.campaign;
  const price = nextTicket(c);
  const line = price ? price / worth() : null;
  const narrow = innerWidth < 600;
  const which = ['One ticket', 'Second ticket', 'Third ticket'][c.tickets.length];
  Object.assign(view.count, {
    chips: now,
    most: Math.max(most, now, 1),
    line,
    label: price ? `${which} ${money(price)}${onSale(c) ? '' : `, from day ${ON_SALE}`}` : '',
    cols: clamp(Math.ceil(Math.max(line ?? 0, most) / (narrow ? 34 : 30)), 1, narrow ? 4 : 7),
    landedAt: -9,
    pouring: 0,
    air: [],
  });
}

function drop(i: number): void {
  const v = view.count;
  const n = Math.floor(base / worth()) + i;
  v.air.push({ at: clock.now, len: FALL, way: 'in', col: n % v.cols, off: ((i * 7) % 5) / 2.5 - 0.8 });
  $('#left').innerHTML = chipIcon(bag);
  after(FALL, () => {
    if (state === 'done') return;
    v.chips = base / worth() + i + 1;
    v.landedAt = clock.now;
    $('#sum').textContent = money(base + (i + 1) * worth());
    // Every one is a note higher than the last.
    play('chip', Math.min(44, i * 1.6));
    if (!crossed && v.line && v.chips >= v.line) cross();
    if (!bag && i + 1 === out) after(0.5, finish);
  });
}

/** You've got enough. The ship says so, and Oswin falls off his chair. */
function cross(): void {
  crossed = true;
  play('horn');
  kick(22);
  flash(0.55);
  rain(50);
  view.fellAt = clock.now + 0.25;
  after(0.3, () => play('clunk'));
  after(1, () => say('oswin', onSale(session.campaign) ? 'That’s a *ticket*!' : 'That’d be a *ticket*!', 3));
}

function finish(): void {
  if (state === 'pouring') settle();
}

/** The pile is what you have. Now you decide whose name goes on it. */
function settle(): void {
  state = 'done';
  const c = session.campaign;
  const v = view.count;
  v.chips = c.bank / worth();
  v.landedAt = clock.now;
  if (!crossed && v.line && v.chips >= v.line) cross();
  panel(
    `<div id="tally"><div class="sum"><b id="sum"></b></div><div id="envs"></div><button class="go" id="on"></button></div>`,
    'counting',
  );
  $('#on').textContent = isLastDay(c) ? 'To the ship' : 'After hours';
  click('#on', () => (hushAll(), go(isLastDay(c) ? ending : evening)));
  envelopes();
}

const ENV = (name: string, has: boolean): string =>
  `<svg viewBox="0 0 150 92" aria-hidden="true"><path d="M4 6H146V88H4z" fill="${has ? '#d8ceb6' : '#17151a'}" stroke="#d8ceb6" stroke-width="3"/><path d="M4 6L75 ${has ? 52 : -2}L146 6" fill="none" stroke="${has ? '#0a090b' : '#d8ceb6'}" stroke-width="3"/>${has ? '<circle cx="75" cy="46" r="13" fill="#b3141b"/>' : ''}<text x="75" y="${has ? 81 : 60}" text-anchor="middle" font-family="Grenze Gotisch" font-weight="700" font-size="${has ? 22 : 32}" fill="${has ? '#0a090b' : '#d8ceb6'}">${name}</text></svg>`;

/** Three envelopes. Push the chips into one, and it has a ticket in it. */
function envelopes(): void {
  const c = session.campaign;
  const price = nextTicket(c);
  const can = price !== null && onSale(c) && price <= c.bank;
  const free = NAMES.filter((n) => !hasTicket(c, n));
  $('#sum').textContent = money(c.bank);
  $('#envs').innerHTML = NAMES.map((name) => {
    const has = hasTicket(c, name);
    // On the last night you can change your mind about who goes.
    const swap =
      has && isLastDay(c) && free.length
        ? crossing === name
          ? free.map((to) => `<button class="swap" data-from="${name}" data-to="${to}">${to}</button>`).join('')
          : `<button class="swap" data-cross="${name}">Cross out</button>`
        : '';
    return `<div class="env ${has ? 'has' : can ? 'can' : ''}"><button class="buyit" id="env-${name}" aria-label="${name}: ${has ? 'has a ticket' : 'no ticket'}" ${has || !can ? 'disabled' : ''}>${ENV(name, has)}</button>${swap || (can && !has ? `<b>${money(price)}</b>` : '')}</div>`;
  }).join('');
  for (const name of NAMES) click(`#env-${name}`, () => buy(name));
  document
    .querySelectorAll<HTMLElement>('[data-cross]')
    .forEach((b) => (b.onclick = () => ((crossing = b.dataset.cross as Name), envelopes())));
  document.querySelectorAll<HTMLElement>('[data-to]').forEach(
    (b) =>
      (b.onclick = () => {
        crossing = null;
        const to = b.dataset.to as Name;
        if (!rename(c, b.dataset.from as Name, to)) return;
        keep();
        play('stamp');
        say('mags', RENAMED[to], 4);
        envelopes();
      }),
  );
}

function buy(name: Name): void {
  const c = session.campaign;
  const n = Math.min(26, Math.floor((nextTicket(c) ?? 0) / worth()));
  if (!buyTicket(c, name)) return play('bad');
  keep();
  frame(c.bank / worth(), c.bank / worth());
  const off = [-1, 0, 1][NAMES.indexOf(name)];
  for (let i = 0; i < (calm ? 4 : n); i++) {
    view.count.air.push({ at: clock.now + i * 0.03, len: 0.55, way: 'ticket', col: i % view.count.cols, off });
    after(i * 0.03, () => play('chip', 24 - i));
  }
  crossed = true;
  envelopes();
  after(0.55 + n * 0.03, () => {
    play('seat');
    kick(10);
    $(`#env-${name}`)?.classList.add('jolt');
    say(TICKETED[name].who, TICKETED[name].text, 4);
  });
}
