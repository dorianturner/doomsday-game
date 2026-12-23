/** Alongside the ship. Hold to pay, write a name, and somebody's window lights up. */
import { $, money } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play } from '../ui/audio';
import { hushAll, say } from '../ui/talk';
import { flash, kick, resetView, view } from '../ui/view';
import { BOARDING } from '../ui/pier';
import { go, type Scene } from '../app/flow';
import { keep, lights, session } from '../app/session';
import { NAMES, buyTicket, hasTicket, isLastDay, nextTicket, rename, type Name } from '../story/campaign';
import { NAME_IT, PASSED, RENAMED, TICKETED } from '../story/lines';
import { office } from './office';
import { ending } from './ending';
import { ARMFUL } from '../story/finale';

/** Seconds to hand over a fare. Letting go gives it back faster than that. */
const HOLD = 1.9;
/** What's owed on the seat you're holding for, or null if you're not paying for one. */
let price: number | null = null;
let clinks = 0;
/** Seconds each of them takes to get aboard. The picture keeps the same time. */
const STEP = BOARDING;

const face = (n: Name): string => n.toLowerCase();
const free = (): Name[] => NAMES.filter((n) => !hasTicket(session.campaign, n));
const aboard = () => session.campaign.tickets.map((n) => ({ face: face(n), name: n }));
const portrait = (n: Name, extra = ''): string =>
  `<button class="port" id="seat-${n}" ${extra}><canvas data-who="${face(n)}" data-mood="0.5" width="96" height="96"></canvas><b>${n}</b></button>`;

const hold = (on: boolean): void => {
  if (!view.pier || price === null) return;
  if (view.pier.holding && !on && view.pier.paid > 0.12) play('scatter');
  view.pier.holding = on;
};
const letGo = (): void => hold(false);
const isPay = (e: Event): boolean => !!(e.target as HTMLElement).closest?.('#pay');
const down = (e: KeyboardEvent): void => {
  if (![' ', 'Enter'].includes(e.key) || !isPay(e)) return;
  e.preventDefault();
  hold(true);
};
const up = (e: KeyboardEvent): void => {
  if ([' ', 'Enter'].includes(e.key)) letGo();
};

/** What the next seat costs, and a button to lean on. */
function quay(): void {
  const c = session.campaign;
  const next = nextTicket(c);
  const can = next !== null && c.bank >= next;
  const nth = ['First', 'Second', 'Last'][c.tickets.length];
  price = can ? next : null;
  clinks = 0;
  view.pier = { aboard: aboard(), paid: 0, holding: false, litAt: view.pier?.litAt ?? -9, boarding: null };
  view.party = next === null;
  // On the last night a name can be crossed out, and another written in.
  const swaps = isLastDay(c) && free().length ? c.tickets : [];
  panel(
    `<section class="late pier"><div class="fareline"><h2>${next === null ? 'All aboard' : `${nth} seat · ${money(next)}`}</h2>
     <p>${next === null ? 'Three seats. Three of you.' : can ? `You’ve got ${money(c.bank)}` : `You’re ${money(next - c.bank)} short`}</p></div>
     ${can ? `<button class="go" id="pay"><span id="due">Hold to pay</span></button>` : ''}
     ${swaps.map((n) => `<button class="swap" data-cross="${n}">Cross out ${n}</button>`).join('')}
     ${leaving() ? `<button class="go ${can ? 'q' : ''}" id="sail">${c.tickets.length ? 'Cast off' : 'Wave it off'}</button>` : '<button class="go q" id="back-office">Back to office</button>'}</section>`,
    'late-panel',
  );
  if (leaving()) click('#sail', board);
  else click('#back-office', () => go(office));
  document
    .querySelectorAll<HTMLElement>('[data-cross]')
    .forEach((b) => (b.onclick = () => cross(b.dataset.cross as Name)));
  if (!can) return;
  const pay = $('#pay');
  pay.onpointerdown = (e) => {
    e.preventDefault();
    pay.focus({ preventScroll: true });
    hold(true);
  };
  pay.oncontextmenu = (e) => e.preventDefault();
}

/** You've locked up, so there's no office to go back to. */
const leaving = (): boolean => isLastDay(session.campaign) && session.campaign.took.length === ARMFUL;
/** Up the gangplank, one at a time. Whoever hasn't got a seat has got the bags. */
function board(): void {
  const c = session.campaign;
  price = null;
  hushAll();
  panel('');
  showTopBar(false);
  view.party = false;
  const left = free().map(face);
  view.pier = {
    ...view.pier!,
    aboard: aboard(),
    paid: 0,
    holding: false,
    litAt: -9,
    boarding: { since: clock.now, left },
  };
  c.tickets.forEach((_, i) => {
    after(i * STEP + 0.2, () => play('run'));
    after((i + 1) * STEP, () => (play('ding'), kick(3)));
  });
  const all = c.tickets.length * STEP;
  after(all + 0.6, () => (play('horn'), kick(14)));
  after(all + 2.6, () => (view.veilT = 1));
  after(all + 3.2, () => go(ending));
}

/** It's paid for. It isn't anybody's yet. */
function whose(): void {
  price = null;
  view.pier!.holding = false;
  play('cash', 4);
  kick(6);
  hushAll();
  say('mags', NAME_IT, 60);
  panel(
    `<section class="late pier naming">${free()
      .map((n) => portrait(n))
      .join('')}<button class="go q" id="unpay">Take it back</button></section>`,
    'late-panel',
  );
  click('#unpay', () => {
    hushAll();
    play('scatter');
    quay();
  });
  for (const n of free()) click(`#seat-${n}`, () => sign(n));
}

function sign(n: Name): void {
  const c = session.campaign;
  if (!buyTicket(c, n)) return quay();
  keep();
  lights();
  hushAll();
  view.pier!.litAt = clock.now;
  showTopBar(true);
  play('stamp');
  kick(12);
  flash(0.55);
  after(0.3, () => play('horn'));
  quay();
  const line = TICKETED[n];
  after(0.7, () => say(line.who, line.text, 5));
  // And whoever's stood next to them.
  const other = (['Mags', 'Oswin'] as const).find((who) => who !== n && !hasTicket(c, who));
  if (!other) return;
  after(line.who === face(other) ? 5.4 : 3, () => say(other === 'Mags' ? 'mags' : 'oswin', PASSED[other], 4));
}

function cross(from: Name): void {
  price = null;
  hushAll();
  panel(
    `<section class="late pier naming"><h2>Give ${from}’s seat to…</h2>${free()
      .map((n) => portrait(n, `data-to="${n}"`))
      .join('')}<button class="go q" id="uncross">Leave it</button></section>`,
    'late-panel',
  );
  click('#uncross', quay);
  for (const n of free())
    click(`#seat-${n}`, () => {
      if (!rename(session.campaign, from, n)) return;
      keep();
      play('stamp');
      quay();
      say('mags', RENAMED[n], 4);
    });
}

export const pier: Scene = {
  name: 'pier',
  enter() {
    resetView();
    view.stage = 'pier';
    view.dark = view.darkT = 0;
    overlay('');
    showTopBar(true);
    addEventListener('pointerup', letGo);
    addEventListener('pointercancel', letGo);
    addEventListener('blur', letGo);
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    quay();
    play('tide');
  },
  update(dt) {
    const p = view.pier;
    if (!p || price === null) return;
    const was = p.paid;
    p.paid = Math.max(0, Math.min(1, p.paid + (p.holding ? dt / HOLD : -dt / (HOLD * 0.4))));
    if (p.paid === was) return;
    // One chip at a time, each a little higher than the last.
    for (; p.holding && clinks < Math.floor(p.paid * 18); clinks++) play('chip', clinks * 1.4);
    if (!p.holding) clinks = Math.floor(p.paid * 18);
    $('#pay').style.setProperty('--paid', String(p.paid));
    $('#due').textContent = p.paid ? money(Math.ceil((price * (1 - p.paid)) / 1e5) * 1e5) : 'Hold to pay';
    if (p.paid >= 1) whose();
  },
  exit() {
    removeEventListener('pointerup', letGo);
    removeEventListener('pointercancel', letGo);
    removeEventListener('blur', letGo);
    removeEventListener('keydown', down);
    removeEventListener('keyup', up);
    price = null;
    view.pier = null;
    panel('');
  },
};
