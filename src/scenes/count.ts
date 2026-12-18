import { $, calm, clamp, esc, money } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play, setRoar } from '../ui/audio';
import { ownerMark, chipIcon, stallIcon } from '../ui/drawings';
import { hushAll, say } from '../ui/talk';
import { rain } from '../ui/money-rain';
import { FALL, playWithChips, restack } from '../ui/count-scene';
import { flash, kick, resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { keep, session } from '../app/session';
import { stand, type ClientId, type Power } from '../sim/content';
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
import { client } from '../story/clients';
import { POWERS } from '../story/powers';
import { RENAMED, SHIP, TICKETED } from '../story/lines';
import { ON_SALE, buyIn, chipWorth } from '../story/money';
import { converse, stopTalking } from './converse';
import { ending } from './ending';
import { evening } from './evening';

/** One thing the day came to, in chips. */
interface Row {
  pic: string;
  name: string;
  n: number;
}
let rows: Row[] = [];
/** Which row is being counted, and how much of it is left. */
let at = 0;
let left = 0;
/** Chips on the table from today, and pounds that were there before. */
let chips = 0;
let base = 0;
let gap = 0,
  batch = 1;
let next = 0;
let notes = 0;
let state: 'full' | 'pouring' | 'cashing' | 'done' = 'full';
let crossed = false;
let crossing: Name | null = null;

const worth = (): number => chipWorth(session.campaign.day);
const signed = (n: number): string => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;

/** The bell has gone. The day is counted out one stall at a time, worst first, and then it all turns into money. */
export const count: Scene = {
  name: 'count',
  enter() {
    const c = session.campaign;
    const d = session.day;
    resetView();
    view.stage = 'count';
    playWithChips(true);
    view.god = view.godT = 0.42;
    view.dark = view.darkT = 0.72;
    setRoar(0);
    overlay('');
    showTopBar(true, false);
    crossing = null;

    // Coming back to a saved evening: the counting is done, and the table is as you left it.
    if (c.evening) {
      frame(c.bank / worth(), c.bank / worth());
      crossed = true;
      return settle();
    }
    base = Math.max(0, c.bank - buyIn(c.day));
    rows = tally();
    bankDay(c, d, session.promises);
    keep();
    chips = d.setup.chips;
    at = notes = 0;
    left = rows[0]?.n ?? 0;
    let most = chips;
    rows.reduce((sum, r) => ((most = Math.max(most, sum + r.n)), sum + r.n), chips);
    frame(base / worth() + chips, base / worth() + most);
    crossed = !view.count.line || view.count.chips >= view.count.line;

    state = 'full';
    panel(
      `<div id="rows"></div><div id="tally"><div class="sum"><span id="left">${chipIcon(chips)}</span><b id="sum"></b></div>
      <button class="go" id="pour">Count it</button></div>`,
      'counting',
    );
    click('#pour', () => {
      if (state !== 'full') return finish();
      state = 'pouring';
      next = clock.now;
      const all = rows.reduce((n, r) => n + Math.abs(r.n), 0);
      batch = Math.max(1, Math.ceil(all / 42));
      gap = clamp(4 / Math.max(1, all), 0.08, 0.2);
      $('#pour').textContent = 'Skip';
      if (!rows.length) cash();
      else row();
    });
    $('#pour').focus({ preventScroll: true });
  },
  update(dt) {
    const v = view.count;
    v.air = v.air.filter((a) => clock.now < a.at + a.len);
    v.pouring += ((state === 'pouring' && left > 0 ? 1 : 0) - v.pouring) * Math.min(1, dt * 12);
    while (state === 'pouring' && clock.now >= next) step();
  },
  exit() {
    playWithChips(false);
    stopTalking();
    overlay('');
  },
};

/** Where every chip came from. Worst first, so it ends on the good one, with the people you promised in between. */
function tally(): Row[] {
  const d = session.day;
  // Separate what each order earned from what the signed terms added.
  const out: Row[] = d.board
    .map((id) => ({
      pic: stallIcon(id),
      name: stand(id).short,
      n: (d.net[id] ?? 0) - (d.adjusted[id] ?? 0),
    }))
    .filter((row) => row.n);
  for (const [power, n] of Object.entries(d.effects))
    if (n) {
      const by = power as Power;
      out.push({ pic: ownerMark(by), name: POWERS[by].name, n });
    }
  out.sort((a, b) => a.n - b.n);
  const people = d.jobs.map((j) => ({
    pic: `<canvas data-who="${j.client}" data-mood="${j.status === 'kept' ? 0.8 : -0.8}"></canvas>`,
    name: client(j.client).name,
    n: j.earned + (j.status === 'kept' ? j.pays : -j.costs),
  }));
  const bad = [...out, ...people].filter((r) => r.n < 0);
  const good = [...people, ...out].filter((r) => r.n > 0);
  const all = [...bad, ...good];
  // Last night's company, and anybody who did you a favour.
  for (const [who, n] of Object.entries(d.gifts))
    if (n && who !== 'mags') {
      const power = POWERS[who as Power];
      const r: Row = {
        pic: `<canvas data-who="${power ? power.face : who}" data-mood="${n > 0 ? 0.8 : -0.8}"></canvas>`,
        name: power ? power.who : client(who as ClientId).name,
        n,
      };
      if (n < 0) all.unshift(r);
      else all.splice(all.length - out.filter((o) => o.n > 0).length, 0, r);
    }
  const rest = d.gifts.mags;
  // Whatever Mags found you.
  if (rest)
    all.splice(bad.length, 0, { pic: '<canvas data-who="mags" data-mood="0"></canvas>', name: 'Mags', n: rest });
  // Replaying losses first can suggest debt. Bring forward only the
  // earnings needed to fund them, leaving the largest win until last.
  let balance = d.setup.chips;
  for (let i = 0; i < all.length; i++) {
    if (balance + all[i].n < 0) {
      const k = all.findIndex((r, j) => j > i && r.n > 0);
      if (k >= 0) all.splice(i, 0, ...all.splice(k, 1));
    }
    balance += all[i].n;
  }
  return all;
}

function row(): void {
  const r = rows[at];
  $('#rows').insertAdjacentHTML(
    'beforeend',
    `<div class="tr ${r.n > 0 ? '' : 'down'}" id="tr-${at}">${r.pic}<b>0</b><span>${esc(r.name)}</span></div>`,
  );
}

/** One chip on to the table, or off it. */
function step(): void {
  const r = rows[at];
  const v = view.count;
  const up = r.n > 0;
  next += gap;
  const group = Math.sign(left) * Math.min(Math.abs(left), batch);
  left -= group;
  chips += group;
  $(`#tr-${at} b`).textContent = signed(r.n - left);
  const n = Math.max(0, Math.floor(base / worth()) + chips);
  if (up) {
    v.air.push({ at: clock.now, len: FALL, way: 'in', col: (n - 1) % v.cols, off: ((n * 7) % 5) / 2.5 - 0.8 });
    const arrived = chips;
    after(FALL, () => state !== 'done' && land(arrived));
    // Every one is a note higher than the last.
    play('chip', Math.min(44, notes++ * 1.6));
  } else {
    // A loss doesn't get a noise of its own. It just isn't there any more.
    v.air.push({ at: clock.now, len: 0.5, way: 'lost', col: n % v.cols, off: 0 });
    land(chips);
  }
  if (left) return;
  $(`#tr-${at}`).classList.add('in');
  next += up ? FALL : 0.22;
  at++;
  if (at < rows.length) {
    left = rows[at].n;
    after(next - clock.now - 0.02, () => state === 'pouring' && row());
  } else cash();
}
function land(n: number): void {
  const v = view.count;
  v.chips = Math.max(0, base / worth() + n);
  v.landedAt = clock.now;
  if ($('#left')) $('#left').innerHTML = chipIcon(Math.max(0, n));
  if (!crossed && v.line && v.chips >= v.line && session.campaign.bank >= v.line * worth()) cross();
}

/** Chips in, pounds out. */
function cash(): void {
  state = 'cashing';
  const c = session.campaign;
  after(FALL + 0.35, () => {
    if (state !== 'cashing') return;
    play('cash', 6);
    const steps = calm ? 1 : 14;
    for (let i = 1; i <= steps; i++)
      after(i * 0.06, () => {
        if (state !== 'cashing') return;
        $('#sum').textContent = money(base + ((c.bank - base) * i) / steps);
        if (i === steps) after(0.6, finish);
      });
  });
}

/** Sets the table out so that the pile, and the line above it, always fit. */
function frame(now: number, most: number): void {
  const c = session.campaign;
  restack();
  const price = nextTicket(c);
  const line = price ? price / worth() : null;
  const narrow = innerWidth < 600;
  const which = ['One seat', 'Second seat', 'Third seat'][c.tickets.length];
  Object.assign(view.count, {
    chips: now,
    most: Math.max(most, now, 1),
    // Nobody's heard of the ship until it's in.
    line: onSale(c) ? line : null,
    label: price ? `${which} ${money(price)}` : '',
    cols: clamp(Math.ceil(Math.max(onSale(c) ? (line ?? 0) : 0, most) / (narrow ? 30 : 26)), 1, narrow ? 4 : 7),
    landedAt: -9,
    pouring: 0,
    air: [],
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
  after(1, () => state !== 'done' && say('oswin', 'That’s a *seat*!', 3));
}

function finish(): void {
  if (state === 'done') return;
  const done = rows.map(
    (r) => `<div class="tr in ${r.n > 0 ? '' : 'down'}">${r.pic}<b>${signed(r.n)}</b><span>${esc(r.name)}</span></div>`,
  );
  settle(done.join(''));
}

/** The whole day on one line, and then, once there's a ship, who's going on it. */
function settle(ledger = ''): void {
  state = 'done';
  const c = session.campaign;
  const d = session.day;
  const v = view.count;
  v.chips = c.bank / worth();
  v.landedAt = clock.now;
  if (!crossed && v.line && v.chips >= v.line && session.campaign.bank >= v.line * worth()) cross();
  const best = ledger ? d.calls.best : null;
  const show = (): void => {
    panel(
      `${ledger ? `<div id="rows">${ledger}</div>` : ''}<div id="tally"><div class="sum">${ledger ? chipIcon(d.hand) : ''}<b id="sum"></b></div>
      ${best ? `<div class="calls"><div class="best"><small>Best call</small>${stallIcon(best.id)}<b>+${best.gain}</b></div><div class="best"><small>Won</small><b>${d.calls.won} of ${d.calls.n}</b></div></div>` : ''}
      <div id="ship"></div><button class="go" id="on">${isLastDay(c) ? 'To the ship' : 'After hours'}</button></div>`,
      'counting',
    );
    click('#on', () => (hushAll(), go(isLastDay(c) ? ending : dusk)));
    ship();
    const reset = document.createElement('button');
    reset.id = 'restack';
    reset.textContent = 'Restack';
    reset.title = 'Tap a chip or drag a pile';
    reset.onclick = restack;
    $('#on').before(reset);
  };
  // The night it comes in, they tell you what it is.
  if (ledger && c.day === ON_SALE) after(1.2, () => converse(SHIP, show));
  else show();
}

/** The last ship out. Three round windows, and a face for each of you. Buy somebody a seat, and the light goes on. */
function ship(): void {
  const c = session.campaign;
  $('#sum').textContent = money(c.bank);
  if (!onSale(c)) return;
  const price = nextTicket(c);
  const can = price !== null && price <= c.bank;
  const free = NAMES.filter((n) => !hasTicket(c, n));
  $('#ship').innerHTML = `<i class="funnel"></i>${NAMES.map((name) => {
    const has = hasTicket(c, name);
    // On the last night you can change your mind about who goes.
    const swap =
      has && isLastDay(c) && free.length
        ? crossing === name
          ? free.map((to) => `<button class="swap" data-from="${name}" data-to="${to}">${to}</button>`).join('')
          : `<button class="swap" data-cross="${name}">Swap</button>`
        : '';
    return `<div class="berth ${has ? 'has' : can ? 'can' : ''}"><button class="port" id="seat-${name}" aria-label="${name}: ${has ? 'has a seat' : 'no seat yet'}" ${has || !can ? 'disabled' : ''}><canvas data-who="${name.toLowerCase()}" data-mood="${has ? 0.8 : 0}"></canvas></button>
      <b>${name}</b>${swap || (has ? '<i>Aboard</i>' : price !== null ? `<i>${money(price)}</i>` : '')}</div>`;
  }).join('')}`;
  for (const name of NAMES) click(`#seat-${name}`, () => buy(name));
  document
    .querySelectorAll<HTMLElement>('[data-cross]')
    .forEach((b) => (b.onclick = () => ((crossing = b.dataset.cross as Name), ship())));
  document.querySelectorAll<HTMLElement>('[data-to]').forEach(
    (b) =>
      (b.onclick = () => {
        crossing = null;
        const to = b.dataset.to as Name;
        if (!rename(c, b.dataset.from as Name, to)) return;
        keep();
        play('stamp');
        say('mags', RENAMED[to], 4);
        ship();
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
  ship();
  after(0.55 + n * 0.03, () => {
    play('horn');
    kick(10);
    $(`#seat-${name}`)?.classList.add('jolt');
    say(TICKETED[name].who, TICKETED[name].text, 4);
  });
}

/** The exchange shuts for the night. A press skips straight to the doors. */
const dusk: Scene = {
  name: 'dusk',
  enter() {
    panel('');
    showTopBar(false);
    view.stage = 'evening';
    view.darkT = 1;
    const lights = (['council', 'church', 'machine', 'bay'] as const).map((p) => `<i>${ownerMark(p)}</i>`).join('');
    overlay(
      `<button id="dusk"><span>Grimble Exchange</span><strong>After hours</strong><div>${lights}</div></button>`,
      'shutter',
    );
    play('out');
    const next = () => go(evening);
    click('#dusk', next);
    $('#dusk').focus();
    after(calm ? 0.25 : 1.65, next);
  },
  exit() {
    overlay('');
  },
};
