import { $, calm, clamp, esc, money } from '../ui/dom';
import { click, drawTopBar, overlay, panel, showTopBar, unpinAll } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play, setRoar } from '../ui/audio';
import { hushAll, say } from '../ui/talk';
import { FALL } from '../ui/count-scene';
import { flash, kick, resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { save } from '../app/save';
import { session } from '../app/session';
import { stand, type StandId } from '../sim/content';
import {
  NAMES,
  bankDay,
  buyTicket,
  chipOn,
  chipsTomorrow,
  deskCash,
  hasTicket,
  isLastDay,
  rename,
  sellTicket,
  ticketPrice,
  type Name,
} from '../story/campaign';
import { client } from '../story/clients';
import { SOLD, TICKETED, bill, deed } from '../story/lines';
import { OFFICE } from '../story/powers';
import { ending } from './ending';
import { evening } from './evening';

/** One line of the day's takings, in pounds. */
interface Row {
  id: string;
  name: string;
  gain: number;
}
let rows: Row[] = [];
let at = 0;
/** Chips of this row already moved. */
let moved = 0;
let holding = false;
let resting = 0;
let crossed = false;
let settled = false;
let total = 0;
let done = 0;
/** Chips landed so far. Each one is a note higher. */
let landed = 0;
/** Pile value in chips, exactly. The tower only shows whole ones. */
let exact = 0;
let crossing: Name | null = null;

const chip = (): number => chipOn(session.campaign.day);
const num = (v: number): string => (Math.abs(v) < 9.95 ? v.toFixed(1).replace('.0', '') : String(Math.round(v)));

/** The bell has gone. Tip the bag out and see what you've got. */
export const count: Scene = {
  name: 'count',
  enter() {
    const c = session.campaign;
    const d = session.day;
    resetView();
    view.stage = 'count';
    view.god = view.godT = 0.42;
    view.dark = view.darkT = 0.72;
    setRoar(0);
    overlay('');
    unpinAll();
    $('#tick').hidden = true;
    holding = settled = false;
    at = moved = done = landed = resting = 0;
    crossing = null;

    // Coming back to a saved evening: the counting is done, and the table is as you left it.
    const back = c.evening;
    const before = Math.max(c.bank, 0);
    rows = back ? [] : takings();
    if (!back) {
      bankDay(c, d, session.promises);
      save(c);
    }
    showTopBar(true);
    exact = (back ? c.bank : before) / chip();
    let most = exact;
    let run = exact;
    for (const r of rows) most = Math.max(most, (run += r.gain / chip()));
    total = rows.reduce((n, r) => n + Math.abs(r.gain) / chip(), 0);
    const price = ticketPrice(c);
    // Nobody sells tickets on the first two nights, but you can see what one would be.
    const goal = price ?? (c.tickets.length < 3 ? 3e6 : null);
    const line = goal ? goal / chip() : null;
    Object.assign(view.count, {
      chips: exact,
      most,
      line,
      label: lineLabel(),
      cols: Math.max(1, Math.ceil(Math.max(line ?? 0, most) / (innerWidth < 600 ? 34 : 30))),
      landedAt: -9,
      pouring: 0,
      air: [],
    });
    view.count.cols = Math.min(view.count.cols, innerWidth < 600 ? 4 : 7);
    crossed = !line || exact >= line;
    if (back) return settle(true);
    panel(
      `<div id="tally"><div class="rows" id="rows"></div><div class="pourer"><button class="go" id="pour">Hold to tip the bag out</button><button class="link" id="skip">Count it for me</button></div></div>`,
    );
    // Silence first. The shutters come down, and nobody says anything.
    play('thud');
    after(0.9, () => say('mags', deed(d), 4.5));
    const pour = $('#pour');
    pour.onpointerdown = (e) => {
      e.preventDefault();
      pour.setPointerCapture?.(e.pointerId);
      holding = true;
    };
    pour.onpointerup = pour.onpointercancel = () => void (holding = false);
    // A keyboard, or a switch: one press starts it, and another stops it.
    pour.onclick = (e) => void (e.detail === 0 && (holding = !holding));
    click('#skip', finish);
    if (!rows.length) finish();
  },
  update(dt) {
    drawTopBar('After the bell');
    const v = view.count;
    v.air = v.air.filter((a) => clock.now < a.at + a.len);
    const run = holding && !settled && clock.now > resting;
    v.pouring += ((run && rows[at]?.gain > 0 ? 1 : 0) - v.pouring) * Math.min(1, dt * 12);
    if (run) tip(dt);
  },
  exit() {
    holding = false;
    overlay('');
  },
};

/** What each stall and each client came to. Worst first, so it ends on the good one. */
function takings(): Row[] {
  const d = session.day;
  const out: Row[] = Object.entries(d.net).map(([id, gain]) => ({ id, name: stand(id as StandId).short, gain }));
  for (const j of d.jobs)
    out.push({
      id: `job-${j.client}`,
      name: `${client(j.client).name}: ${j.status === 'kept' ? 'kept' : 'broken'}`,
      gain: j.status === 'kept' ? j.reward : -j.forfeit,
    });
  const rest = d.cash - deskCash(session.campaign) - out.reduce((n, r) => n + r.gain, 0);
  if (Math.abs(rest) > chip() * 0.1)
    out.push({ id: 'tin', name: rest > 0 ? 'The biscuit tin' : 'Sundries', gain: rest });
  return out.filter((r) => Math.abs(r.gain) > chip() * 0.02).sort((a, b) => a.gain - b.gain);
}

/** Moves a few chips. It starts slowly and gets faster, and every chip is a note higher than the last. */
function tip(dt: number): void {
  const r = rows[at];
  if (!r) return;
  const all = Math.abs(r.gain) / chip();
  const up = r.gain > 0;
  if (!moved) {
    $('#rows').insertAdjacentHTML(
      'beforeend',
      `<div class="tr ${up ? '' : 'down'}" id="tr-${at}"><span>${esc(r.name)}</span><b></b></div>`,
    );
    $('#rows').scrollTop = 1e6;
    hushAll();
  }
  const far = total ? done / total : 1;
  const want = clamp(total / 7, 3, 26) * (0.45 + far * 1.5) * (up ? 1 : 1.6);
  const step = Math.min(all - moved, want * dt);
  moved += step;
  done += step;
  const was = Math.floor(exact);
  exact = Math.max(0, exact + (up ? step : -step));
  const now = Math.floor(exact);
  $(`#tr-${at} b`).textContent = `${up ? '+' : '−'}${num(moved)}`;
  if (up) for (let i = was; i < now; i++) land(i);
  else {
    for (let i = was; i > now; i--)
      view.count.air.push({ at: clock.now, len: 0.5, way: 'lost', col: (i - 1) % view.count.cols, off: 0 });
    view.count.chips = exact;
  }
  if (moved >= all - 1e-6) {
    if (r.id.startsWith('job-')) {
      play('stamp');
      kick(8);
      $(`#tr-${at}`).classList.add('stamped');
    }
    $(`#tr-${at}`).classList.add('in');
    at++;
    moved = 0;
    resting = clock.now + (up ? 0.28 : 0.45);
    if (at >= rows.length) after(FALL + 0.35, () => settle(false));
  }
}

function land(i: number): void {
  const v = view.count;
  v.air.push({ at: clock.now, len: FALL, way: 'in', col: i % v.cols, off: ((i * 7) % 5) / 2.5 - 0.8 });
  after(FALL, () => {
    if (settled && v.chips >= i + 1) return;
    v.chips = Math.max(v.chips, i + 1);
    v.landedAt = clock.now;
    play('chip', Math.min(44, landed++ * 1.6));
    if (!crossed && v.line && v.chips >= v.line) cross();
  });
}

/** You've got enough. The ship says so, and Oswin falls off his chair. */
function cross(): void {
  crossed = true;
  const c = session.campaign;
  play('horn');
  kick(22);
  flash(0.55);
  view.fellAt = clock.now + 0.25;
  after(0.3, () => play('clunk'));
  after(1, () =>
    say(
      'oswin',
      ticketPrice(c) ? 'That’s a TICKET! That’s a whole TICKET!' : 'That’d be a ticket! If they were selling them!',
      3.4,
    ),
  );
}

/** Everything that's left, at once, for anybody who'd rather get on. */
function finish(): void {
  if (settled) return;
  holding = false;
  const html = rows
    .map(
      (r) =>
        `<div class="tr in ${r.gain > 0 ? '' : 'down'} ${r.id.startsWith('job-') ? 'stamped' : ''}"><span>${esc(r.name)}</span><b>${r.gain > 0 ? '+' : '−'}${num(Math.abs(r.gain) / chip())}</b></div>`,
    )
    .join('');
  if ($('#rows')) $('#rows').innerHTML = html;
  settle(false);
}

/** The pile is what you have. Now you decide whose name goes on it. */
function settle(back: boolean): void {
  if (settled) return;
  settled = true;
  holding = false;
  const c = session.campaign;
  const v = view.count;
  v.chips = exact = c.bank / chip();
  v.landedAt = clock.now;
  if (!crossed && v.line && v.chips >= v.line) cross();
  const ledger = back ? '' : $('#rows').innerHTML;
  const last = c.history[c.history.length - 1];
  const counts = back
    ? [['Persons inconvenienced', (last?.inconvenienced ?? 0).toLocaleString('en-GB')]]
    : bill(session.day);
  const office = OFFICE[c.day - 1];
  panel(`<div id="tally" class="settled${back ? ' alone' : ''}">
    ${back ? '' : `<div class="rows" id="rows">${ledger}<div class="tr sum"><span>The day</span><b>${last.profit >= 0 ? '+' : '−'}${money(Math.abs(last.profit))}</b></div></div>`}
    <div class="desk"><div class="bill">${counts.map(([a, b]) => `<span>${esc(a)} <b>${esc(b)}</b></span>`).join('')}</div>
      <p class="office"><b>The ticket office:</b> ${esc(office.says)}</p>
      <div id="envs"></div>
      <div class="row"><button class="go" id="on"></button><span id="left"></span></div></div></div>`);
  click('#on', () => go(isLastDay(c) ? ending : evening));
  envelopes();
}

function lineLabel(): string {
  const c = session.campaign;
  const n = c.tickets.length;
  const price = ticketPrice(c);
  if (n >= 3) return '';
  const which = ['One ticket', 'A second ticket', 'A third ticket'][n];
  return price ? `${which}, ${money(price)}` : 'One ticket, £3.00m';
}

const ENV = (name: string, has: boolean): string =>
  `<svg viewBox="0 0 150 92" aria-hidden="true"><path d="M4 6H146V88H4z" fill="${has ? '#d8ceb6' : '#17151a'}" stroke="#d8ceb6" stroke-width="3"/><path d="M4 6L75 ${has ? 52 : -2}L146 6" fill="none" stroke="${has ? '#0a090b' : '#d8ceb6'}" stroke-width="3"/>${has ? '<circle cx="75" cy="50" r="13" fill="#b3141b"/>' : '<path d="M22 6V-2H128V6" fill="none" stroke="#857d6f" stroke-width="2"/>'}<text x="75" y="${has ? 81 : 60}" text-anchor="middle" font-family="Grenze Gotisch" font-weight="700" font-size="${has ? 21 : 30}" fill="${has ? '#0a090b' : '#d8ceb6'}">${name}</text></svg>`;

/** Three envelopes. Push the chips into one, and it has a ticket in it. */
function envelopes(): void {
  const c = session.campaign;
  const price = ticketPrice(c);
  const last = isLastDay(c);
  const free = NAMES.filter((n) => !hasTicket(c, n));
  $('#envs').innerHTML = NAMES.map((name) => {
    const t = c.tickets.find((x) => x.name === name);
    const short = price ? Math.ceil((price - c.bank) / chip()) : 0;
    const note = t
      ? 'Has a ticket'
      : !price
        ? c.day === 1
          ? 'On sale in two nights'
          : 'On sale tomorrow night'
        : short > 0
          ? `${short} chip${short === 1 ? '' : 's'} short`
          : `Buy for ${money(price)}`;
    const extra = t
      ? last && free.length
        ? crossing === name
          ? free.map((to) => `<button class="link" data-from="${name}" data-to="${to}">Write “${to}”</button>`).join('')
          : `<button class="link" data-cross="${name}">Cross out the name</button>`
        : `<button class="link" data-sell="${name}">Sell back for ${money(t.paid / 2)}</button>`
      : '';
    return `<div class="env ${t ? 'has' : ''}"><button class="buyit" id="env-${name}" ${t || !price || short > 0 ? 'disabled' : ''}>${ENV(name, Boolean(t))}<b>${note}</b></button>${extra}</div>`;
  }).join('');
  for (const name of NAMES) click(`#env-${name}`, () => buy(name));
  document
    .querySelectorAll<HTMLElement>('[data-sell]')
    .forEach((b) => (b.onclick = () => sell(b.dataset.sell as Name)));
  document
    .querySelectorAll<HTMLElement>('[data-cross]')
    .forEach((b) => (b.onclick = () => ((crossing = b.dataset.cross as Name), envelopes())));
  document.querySelectorAll<HTMLElement>('[data-to]').forEach(
    (b) =>
      (b.onclick = () => {
        const from = b.dataset.from as Name;
        const to = b.dataset.to as Name;
        crossing = null;
        if (!rename(c, from, to)) return;
        save(c);
        play('stamp');
        say(
          'mags',
          to === 'You'
            ? 'I see.'
            : to === 'Mags'
              ? 'You’ve crossed out a name to write that. I can still read it.'
              : 'He’ll never know whose it was. I will.',
          5,
        );
        envelopes();
      }),
  );
  const v = view.count;
  const now = ticketPrice(c);
  v.line = now ? now / chip() : c.tickets.length < 3 ? 3e6 / chip() : null;
  v.label = lineLabel();
  v.chips = exact = c.bank / chip();
  v.most = Math.max(v.chips, 1);
  v.cols = clamp(Math.ceil(Math.max(v.line ?? 0, v.most) / (innerWidth < 600 ? 34 : 30)), 1, innerWidth < 600 ? 4 : 7);
  crossed = true;
  $('#on').textContent = last ? 'Go down to the harbour' : 'Stay late';
  $('#left').textContent = last
    ? c.tickets.length
      ? 'The ship goes tonight. Whoever’s name is in an envelope goes with it.'
      : 'The ship goes tonight. All three envelopes are empty.'
    : `You’ll start tomorrow with ${chipsTomorrow(c)} of 10 chips.`;
}

function buy(name: Name): void {
  const c = session.campaign;
  const n = Math.min(26, Math.floor((ticketPrice(c) ?? 0) / chip()));
  if (!buyTicket(c, name)) return play('bad');
  save(c);
  const off = [-1, 0, 1][NAMES.indexOf(name)];
  for (let i = 0; i < (calm ? 4 : n); i++) {
    view.count.air.push({ at: clock.now + i * 0.03, len: 0.55, way: 'ticket', col: i % view.count.cols, off });
    after(i * 0.03, () => play('chip', 24 - i));
  }
  envelopes();
  after(0.55 + n * 0.03, () => {
    play('seat');
    kick(10);
    $(`#env-${name}`)?.classList.add('jolt');
    say(TICKETED[name].who, TICKETED[name].text, 4.5);
  });
}
function sell(name: Name): void {
  const c = session.campaign;
  if (!sellTicket(c, name)) return;
  save(c);
  play('flip');
  envelopes();
  say(SOLD[name].who, SOLD[name].text, 4.5);
}
