import { $, calm, clamp, esc, money } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play } from '../ui/audio';
import { ownerMark, chipIcon, stallIcon } from '../ui/drawings';
import { hushAll, say } from '../ui/talk';
import { rain } from '../ui/money-rain';
import type { Score } from '../sim/press';
import { payout, replayTime } from '../ui/payout';
import { FALL } from '../ui/chip-table';
import { playWithChips, restack } from '../ui/count-scene';
import { flash, kick, resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { keep, session } from '../app/session';
import { stand, type ClientId, type Power } from '../sim/content';
import { bankDay, isLastDay, nextTicket } from '../story/campaign';
import { office } from './office';
import { client } from '../story/clients';
import { POWERS } from '../story/powers';
import { buyIn, chipWorth } from '../story/money';
import { evening } from './evening';

/** One thing the day came to, in chips. */
interface Row {
  by?: Power;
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
let notes = 0,
  noteStep = 0;
let state: 'full' | 'pouring' | 'cashing' | 'done' = 'full';
let crossed = false;

const restackButton = '<button id="restack" title="Put the chips back in stacks">Restack</button>';
const worth = (): number => chipWorth(session.campaign.day);
const signed = (n: number): string => (n === 0 ? '0' : `${n > 0 ? '+' : '−'}${Math.abs(n)}`);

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
    overlay('');
    showTopBar(true, false);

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
      ${restackButton}<button class="go" id="pour">Count it</button></div>`,
      'counting',
    );
    click('#restack', restack);
    click('#pour', () => {
      if (state !== 'full') return finish();
      state = 'pouring';
      next = clock.now;
      const all = rows.reduce((n, r) => n + Math.abs(r.n), 0);
      batch = Math.max(1, Math.ceil(all / 42));
      const drops = rows.reduce((n, r) => n + (r.n > 0 ? Math.ceil(r.n / batch) : 0), 0);
      noteStep = Math.min(2, 44 / Math.max(1, drops - 1));
      gap = clamp(4 / Math.max(1, all), 0.08, 0.2);
      $('#pour').textContent = 'Skip';
      if (!rows.length) cash();
      else row();
    });
    $('#pour').focus({ preventScroll: true });
  },
  update() {
    const v = view.count;
    v.air = v.air.filter((a) => clock.now < a.at + a.len);
    while (state === 'pouring' && clock.now >= next) step();
  },
  exit() {
    playWithChips(false);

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
      out.push({ by, pic: ownerMark(by), name: POWERS[by].name, n });
    }
  out.sort((a, b) => a.n - b.n);
  const people = d.jobs.flatMap((j) => {
    const pic = `<canvas data-who="${j.client}" data-mood="${j.status === 'kept' ? 0.8 : -0.8}"></canvas>`;
    const name = client(j.client).name;
    return [
      { pic, name, n: j.earned + (j.status === 'kept' ? j.pays : 0) },
      { pic, name: 'Bill · ' + name.split(' ').at(-1), n: j.status === 'broken' ? -j.costs : 0 },
    ];
  });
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
  if (r.by && r.n > 0) play('award-' + r.by, Math.min(7, at + 1));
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
  v.released = n;
  if (up) {
    const arrived = chips;
    after(FALL, () => state !== 'done' && land(arrived));
    // Every one is a note higher than the last.
    play('chip', notes++ * noteStep);
  } else {
    // A loss doesn't get a noise of its own. It just isn't there any more.
    v.air.push({ at: clock.now, len: 0.5, col: n % v.cols });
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
  if ($('#left')) $('#left').innerHTML = chipIcon(Math.max(0, n));
  if (!crossed && v.line && v.chips >= v.line && session.campaign.bank >= v.line * worth()) cross();
}

/** Re-use the signed receipt, including when a player skips the automatic count. */
function encore(best: Score) {
  document.querySelector('#encore')?.remove();
  const slip = document.createElement('div');
  slip.id = 'encore';
  slip.innerHTML = 'Best chain<div></div>';
  $('#panel').append(slip);
  payout(slip.querySelector('div')!, best, true);
  after(replayTime(best), () => slip.remove());
}

/** Chips in, pounds out. */
function cash(): void {
  state = 'cashing';
  const c = session.campaign;
  const best = session.day.desk.press.best;
  const wait = best ? replayTime(best) : 0;
  if (best)
    after(FALL + 0.22, () => {
      if (state !== 'cashing') return;
      encore(best);
    });
  after(FALL + 0.35 + wait, () => {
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
  const price = nextTicket(c);
  const line = price ? price / worth() : null;
  const narrow = innerWidth < 600;
  const which = ['One seat', 'Second seat', 'Third seat'][c.tickets.length];
  Object.assign(view.count, {
    chips: now,
    most: Math.max(most, now, 1),
    line,
    label: price ? `${which} ${money(price)}` : '',
    cols: clamp(Math.ceil(Math.max(line ?? 0, most) / (narrow ? 30 : 26)), 1, narrow ? 4 : 7),
    released: now,
    air: [],
  });
}

/** You've got enough. The ship says so, and Oswin falls off his chair. */
function cross(): void {
  crossed = true;
  play('horn');
  after(0.15, () => {
    if (view.stage !== 'count') return;
    play('punch');
    const ticket = document.createElement('div');
    ticket.className = 'punched';
    ticket.textContent = 'Seat in reach';
    $('#panel').append(ticket);
    after(1.3, () => ticket.remove());
  });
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
  v.released = v.chips;
  if (!crossed && v.line && v.chips >= v.line && session.campaign.bank >= v.line * worth()) cross();
  const best = ledger ? d.calls.best : null;
  const chain = ledger ? d.desk.press.best : null;
  const highlight = chain
    ? `<button id="rerun" class="best" aria-label="Replay best chain"><small>↻ Best chain</small><b>${signed(chain.total)}${chain.held ? ' · Bay +' + chain.held : ''}</b></button>`
    : best
      ? `<div class="best"><small>Best call</small>${stallIcon(best.id)}<b>+${best.gain}</b></div>`
      : '';
  const show = (): void => {
    panel(
      `${ledger ? `<div id="rows">${ledger}</div>` : ''}<div id="tally"><div class="sum">${ledger ? chipIcon(d.hand) : ''}<b id="sum"></b></div>
      ${highlight ? `<div class="calls">${highlight}<div class="best"><small>Won</small><b>${d.calls.won} of ${d.calls.n}</b></div></div>` : ''}
      ${restackButton}<button class="go" id="on">${isLastDay(c) ? 'Back to the office' : 'After hours'}</button></div>`,
      'counting',
    );
    if (chain) click('#rerun', () => encore(chain));
    click('#on', () => (hushAll(), go(isLastDay(c) ? office : dusk)));
    $('#sum').textContent = money(c.bank);
    click('#restack', restack);
  };
  show();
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
