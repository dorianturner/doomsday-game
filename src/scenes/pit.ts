import { $, calm, clamp, esc } from '../ui/dom';
import { overlay, panel, showTopBar } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play } from '../ui/audio';
import { ownerMark } from '../ui/drawings';
import { hush, hushAll, mumble, say } from '../ui/talk';
import { bookOpen } from '../ui/book';
import { flash, kick, view, type Box, type PitStand } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { keep, session, small } from '../app/session';
import {
  TICK,
  apply,
  asks,
  exposed,
  multiplier,
  threat,
  deal,
  friend,
  height,
  open,
  openStalls,
  step,
  doubled,
  tell,
  type ClientId,
  type Command,
  type DayEvent,
  type Moment,
} from '../sim/day';
import { ticketFill, targetChips } from '../story/campaign';
import { client } from '../story/clients';
import { CONTRACTS, DEALS, stand, type Power, type StandId } from '../sim/content';
import { POWERS } from '../story/powers';
import { VOICES } from '../ui/voices';
import { current } from '../ui/cards';
import { lit, hasPress, outstanding } from '../sim/press';
import { payout } from '../ui/payout';
import { count } from './count';
import { showContracts } from './contracts';
import { drawMoment, due, promises, wireMoment } from './moment';
import { firstTime } from './rules';

let unspent = 0;
let lastBeat = 0;
/** Until when the ticking and the small clicks keep quiet. Never anything you've won: that always makes its noise. */
let hushed = 0;
/** You're reading your contracts, so nothing moves. */
let reading = false;
let picked = 0;
let dirty = false;

export const pit: Scene = {
  name: 'pit',
  enter() {
    const d = session.day;
    view.stage = 'market';
    // Harbour does its own rising and falling, so the pit starts from the same place every day.
    view.god = view.godT = 0.3;
    view.self.mult = 1;
    view.self.changed = -10;
    view.winBurst = view.self.split = view.self.danger = -10;
    dirty = false;
    unspent = lastBeat = hushed = 0;
    reading = false;
    overlay('');
    hushAll();
    showTopBar(true, false);
    play('bell');
    view.pit = d.board.map(blank);
    view.guests = [];
    progress.clear();
    const goal = targetChips(session.campaign);
    const hasBay = d.setup.contracts?.some((k) => CONTRACTS[k][0] === 'bay');
    $('#hud').insertAdjacentHTML(
      'beforeend',
      `<div id="desk">
      <div id="passStub"><i></i><span></span></div>
      <div id="armed"></div><div id="receipt" aria-live="polite"></div>
      ${hasBay ? '<div id="bank"><button id="takeBay"></button><button id="doubleBay">Double</button></div>' : ''}
    </div>`,
    );
    if (hasBay)
      for (const action of ['take', 'double'] as const) {
        $('#' + action + 'Bay').onclick = () => {
          if (!reading && !bookOpen() && !session.director.blocked && apply(d, { type: action })) {
            dirty = true;
            drain();
            refresh();
          }
        };
      }
    if (goal === null) $('#passStub span').textContent = 'All aboard';
    view.flying = [];
    const n = d.board.length;
    $('#hud').classList.add('in-pit');
    panel(
      `<div id="cells" class="${small() ? 'small' : ''}" data-n="${n}">${d.board.map(cell).join('')}
      <div id="self" role="group"><div id="moment" role="group" aria-live="polite" hidden></div><div class="pills" id="pills-self"></div></div></div>`,
      'pit',
    );
    d.board.forEach(wire);
    wireMoment((ok) => {
      play(ok ? 'stamp' : 'bad');
      dirty = true;
    });
    const any = [
      d.jobs,
      d.setup.contracts ?? [],
      d.task ? [1] : [],
      d.setup.friends,
      d.setup.foes,
      Object.keys(d.setup.deals),
    ].some((l) => l.length > 0);
    $('#deals').hidden = !any;
    $('#deals').onclick = () => read(!reading);
    pick(0);
    addEventListener('keydown', onKey);
    addEventListener('resize', measure);
    footObserver.observe($('#pills-self'));
    feedback.clear();
    lastNote = -1;
    measure();
    drain();
    refresh();
  },
  update(dt) {
    const d = session.day;
    if (d.phase !== 'market') return;
    if (bookOpen() || meet()) return;
    if (dirty) drain();
    const before = d.t;
    const frozen = reading || Boolean(session.director.blocked);
    unspent += frozen ? 0 : dt;
    while (unspent >= TICK && d.phase === 'market' && !session.director.blocked && !reading) {
      unspent -= TICK;
      step(d);
      drain();
      if (meet()) break;
    }
    if (d.phase !== 'market') return;
    const left = d.setup.seconds - d.t;
    if (dirty || d.t !== before) refresh();
    dirty = false;
    // Harbour stays live even at rest. Its water level mustn't speed up the clock.
    const hot = Math.max(0, ...view.pit.map((p) => (p.phase === 'live' && p.id !== 'harbour' ? p.strain : 0)));
    const quiet = frozen || (d.moment?.kind === 'still' && d.t > d.moment.at) || clock.now < hushed;
    if (!quiet && clock.now - lastBeat > (left < 10 ? 0.25 : d.resting ? 1.1 : 0.66 - hot * 0.26)) {
      lastBeat = clock.now;
      play('tick');
    }
  },
  exit() {
    footObserver.disconnect();
    removeEventListener('keydown', onKey);
    removeEventListener('resize', measure);
    $('#desk')?.remove();
    $('#hud').classList.remove('in-pit');
    if (reading) overlay('');
    reading = false;
    view.pit = [];
    view.flying = [];
    view.keith = null;
    view.eyeT = 0.45;
    view.cross = false;
    view.glance = null;
    view.hat = null;
    view.visit = null;
    view.reaction = null;
    view.summons = null;
    view.gerald = null;
  },
};

/* ---------- the windows ---------- */

/** The first time you see a stall, everything stops and you get its card. True if it has. */
function meet(): boolean {
  const c = session.campaign;
  const d = session.day;
  const id = openStalls(d).find((s) => !c.seen.includes(s) && (s === 'harbour' || d.stands[s].phase === 'gather'));
  if (!id) return false;
  c.seen.push(id);
  keep();
  firstTime(id, () => undefined);
  return true;
}

function cell(id: StandId): string {
  const name = esc(stand(id).short);
  return `<div class="cell" id="col-${id}"><div class="head"><b class="name">${name}</b><span class="by" id="pills-${id}"></span></div><div class="art" id="art-${id}" role="img"></div>
  <div class="acts"><button class="buy" id="buy-${id}">Buy</button><button class="cash" id="cash-${id}">Out</button><button class="short" id="short-${id}">Short</button></div></div>`;
}
function wire(id: StandId): void {
  const down = (sel: string, c: Command): void => {
    const b = $(sel);
    // Act on press, not release: in a fast market the difference is felt.
    b.onpointerenter = () => {
      if (clock.now > hushed) play('hover');
    };
    b.onpointerdown = (e) => {
      e.preventDefault();
      pick(session.day.board.indexOf(id));
      press(c);
    };
    b.onclick = (e) => e.detail === 0 && press(c);
  };
  down(`#buy-${id}`, { type: 'buy', id });
  down(`#short-${id}`, { type: 'short', id });
  down(`#cash-${id}`, { type: 'cash', id });
}

const blank = (id: StandId): PitStand => ({
  id,
  phase: 'calm',
  price: 100,
  n: {},
  s: {},
  age: 0,
  mobs: 0,
  strain: 0,
  now: 0,
  water: 0.5,
  by: null,
  deal: null,
  ask: false,
  carry: 0,
  exposed: false,
  gain: 0,
  popAt: -9,
  dir: 0,
  cat: 0,
  mark: null,
  eyed: null,

  box: { x: 0, y: 0, w: 0, h: 0 },
  burstAt: -9,
});
/** -1 to 1, for where its noises come from. */
const side = (p: PitStand): number => clamp(((p.box.x + p.box.w / 2) / innerWidth) * 2 - 1, -1, 1) * 0.8;
const at = (id: StandId): PitStand => view.pit.find((p) => p.id === id)!;

/** The pictures are drawn on the canvas behind, so it needs to know where the windows are. They only move if the screen does. */
const footObserver = new ResizeObserver(() => {
  if (view.pit.length) measure();
});
function measure(): void {
  const box = (sel: string): Box => {
    const r = $(sel).getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  };
  $('#cells').classList.toggle('small', small());
  for (const p of view.pit) p.box = box(`#art-${p.id}`);
  const s = box('#self');
  const foot = ($('#pills-self').offsetHeight || 0) + 4;
  const h = s.h - foot;
  view.self.box = { ...s, h };
  $('#moment').style.height = Math.max(0, h - Math.min(0.44 * h, 0.25 * s.w)) + 'px';
}

/** Tells the picture, and the buttons, what the rules know. */
function refresh(): void {
  const d = session.day;
  const b = d.desk,
    p = b.press,
    cards = d.setup.contracts ?? [];
  const owed = outstanding(d);
  const focus =
    cards.find(
      (k) =>
        (k === 'sabbath' && p.wins % 7 === 6) ||
        (k === 'punch' && p.pattern.length === 3) ||
        (k === 'scrap' && p.charge >= 6) ||
        (k === 'turbo' && p.fast.filter((v) => d.t - v.at <= 3).length >= 2),
    ) ??
    cards.find((k) =>
      [
        'tape',
        'whale',
        'sabbath',
        'set',
        'belt',
        'punch',
        'hunger',
        'depth',
        'street',
        'scrap',
        'bells',
        'tide',
      ].includes(k),
    );
  const armed = $('#armed');
  const waking = hasPress(cards) && !lit(d);
  const message =
    doubled(d) && !owed
      ? 'Wins pay double'
      : owed
        ? 'Owe ' + owed
        : waking
          ? 'Win ' + (!p.buy ? '▲ Buy' : '') + (!p.buy && !p.short ? ' + ' : '') + (!p.short ? '▼ Short' : '')
          : focus
            ? current(focus, d)
            : hasPress(cards)
              ? 'Desk lit'
              : '';
  armed.classList.toggle('waking', waking);
  if (armed.textContent !== message) {
    armed.textContent = message;
    armed.title = focus && !owed && !waking ? CONTRACTS[focus][1] : message;
  }
  const lemon = d.stands.lemon;
  const suing = lemon?.phase === 'gather' ? lemon.s.target : '';
  const m = d.moment;
  // Mrs Pellow's cats, if you're minding them. If you're only friends, one of them knows what's next.
  view.visit = m;
  const cat = d.jobs.find((j) => j.kind === 'cat');
  const minding = cat?.status === 'open';
  if (view.gerald && cat) view.gerald.progress = cat.have / cat.need;
  const sits = minding ? d.cats.filter((c) => c.until).map((c) => c.id) : [];
  if (friend(d, 'pellow') && !minding && d.coming) sits.push(d.coming.id);

  for (const p of view.pit) {
    p.deal = d.setup.deals[p.id] ?? null;
    const s = d.stands[p.id];
    const t = tell(d, p.id);
    const q = d.pos[p.id];
    const ask = t.ask;
    if (ask && !p.ask && p.id !== 'harbour') play('ask-' + p.id, t.next, side(p));
    const outside = threat(d, p.id);
    const clue = t.clue + (outside ? (outside > 0 ? '. Also facing a rise' : '. Also facing a drop') : '');
    const art = $('#art-' + p.id);
    const mark = waking
      ? ''
      : cards.includes('tape') && p.id === d.board[(b.press.route + b.press.tape) % d.board.length]
        ? '№' + (b.press.tape + 1)
        : cards.includes('whale') && p.id === d.board[b.press.whale]
          ? '≈'
          : cards.includes('confess') && b.press.candle[p.id]
            ? '✝'
            : cards.includes('revive') && b.press.ghost[p.id]
              ? b.press.ghost[p.id]! < 0
                ? '▲'
                : '▼'
              : cards.includes('set') && b.press.stamps[p.id]
                ? '✓'
                : '';
    art.toggleAttribute('data-writ', suing === p.id);
    if (art.dataset.seal !== mark) art.dataset.seal = mark;
    if (art.ariaLabel !== clue) art.ariaLabel = clue;
    Object.assign(p, {
      ask,
      carry: d.carry[p.id] ?? 0,
      exposed: exposed(d, p.id),
      phase: s.phase,
      price: s.price,
      n: s.n,
      s: s.s,
      age: d.t - s.since,
      mobs: s.phase === 'gather' || s.phase === 'live' ? s.mobs : 0,
      strain: t.strain,
      now: d.t,
      water: p.id === 'harbour' ? 1 - height(d, s) : 0,
      by: p.deal && DEALS[p.deal].by,

      dir: q?.dir ?? 0,
      cat: sits.filter((id) => id === p.id).length,
      mark: m?.kind !== 'drill' && m?.targets.includes(p.id) ? marked(m, d.t) : null,
      eyed: suing === p.id ? lemon.s.prop : null,
    });
    buttons(p);
  }
  view.keith = d.keith && d.keith.until > d.t ? { at: d.keith.id, dir: d.keith.dir } : null;
  view.self.left = d.setup.seconds - d.t;
  view.self.chips = d.hand;
  const factor = multiplier(d);
  if (factor !== view.self.mult) {
    play(factor > view.self.mult ? 'ratchet' : 'unwind', factor * 2);
    view.self.changed = clock.now;
    view.self.mult = factor;
  }
  const status = `${d.hand} chips. Times ${view.self.mult}. ${Math.ceil(view.self.left)} seconds left.`;
  if ($('#self').ariaLabel !== status) $('#self').ariaLabel = status;
  const goal = targetChips(session.campaign);
  if (goal !== null) {
    $('#passStub i').style.transform = 'scaleX(' + ticketFill(session.campaign, d.hand) + ')';
    $('#passStub span').textContent = d.hand >= goal ? 'On target' : 'Ticket · ' + (goal - d.hand) + ' to go';
  }
  if ($('#bank')) {
    const { stake, bonus } = d.desk;
    $('#takeBay').textContent = stake ? 'Staked ' + stake : 'Take ' + bonus;
    $<HTMLButtonElement>('#takeBay').disabled = !!stake || !bonus;
    $<HTMLButtonElement>('#doubleBay').disabled = !!stake || !bonus || bonus > 128;
  }
  eye(m, d.t);
  if (m?.kind === 'dare') view.hat = { to: m.targets[0], how: 'racing', u: clamp((d.t - m.from) / 0.8), since: 0 };
  else if (view.hat && clock.now - view.hat.since > (view.hat.how === 'sat' ? 3 : 0.7)) view.hat = null;
  guests();
  pills();
  drawMoment();
}

/** Whoever you're working for turns up in person and stands by a stall: the one they're after, if there is one. */
const progress = new Map<ClientId, string>();
function guests(): void {
  const d = session.day;
  const m = d.moment;
  for (const j of d.jobs) {
    let g = view.guests.find((q) => q.who === j.client);
    const sat = d.cats.find((c) => c.until)?.id;
    const home = j.kind === 'cat' ? sat : client(j.client).stall;
    const at = (m?.who === j.client && m.kind !== 'foe' && m.targets.length === 1 ? m.targets[0] : home) ?? g?.at;
    if (!at || !d.board.includes(at)) continue;
    if (!g) {
      if (j.status !== 'open') continue;
      view.guests.push((g = { who: j.client, at, since: clock.now, mood: 0.2, felt: -9, gone: 0 }));
      progress.set(j.client, `${Math.floor(j.have)} ${j.missed}`);
    }
    if (!g.gone && g.at !== at) Object.assign(g, { at, since: clock.now });
    const now = `${Math.floor(j.have)} ${j.missed}`;
    const [have, missed] = progress.get(j.client)!.split(' ').map(Number);
    progress.set(j.client, now);
    if (j.status !== 'open' && !g.gone)
      Object.assign(g, { gone: clock.now, felt: clock.now, mood: j.status === 'kept' ? 1 : -1 });
    else if (g.gone) continue;
    else if (j.kind === 'cat') g.mood = d.pos[at] ? 0.8 : 0;
    else if (j.missed > missed) Object.assign(g, { felt: clock.now, mood: -1 });
    else if (j.have > have) Object.assign(g, { felt: clock.now, mood: 1 });
    else if (clock.now - g.felt > 2.5) g.mood = 0.2;
  }
  view.guests = view.guests.filter((g) => !g.gone || clock.now - g.gone < 2.6);
}

const marked = (m: Moment, t: number): PitStand['mark'] => ({
  who: m.who as ClientId,
  kind: m.kind,
  left: (m.until - t) / Math.max(0.1, m.until - m.from),
  dir: m.dir,
});

/** It opens as slowly as it says it will, and it's all the way open when it starts to matter. */
function eye(m: Moment | null, t: number): void {
  const d = session.day;
  const on = m && (m.kind === 'still' || (m.kind === 'foe' && m.who === 'hoshino'));
  view.cross = Boolean(on && m.kind === 'foe');
  view.eyeT = on ? 0.45 + 0.55 * clamp((t - m.from) / Math.max(0.1, m.at - m.from)) : doubled(d) ? 1 : 0.45;
  if (on) view.eye = Math.max(view.eye, view.eyeT);
  $('#cells').classList.toggle('still', Boolean(on && !view.cross && t >= m.at));
  $('#cells').classList.toggle('toll', Boolean(on && view.cross && t >= m.at));
  // If it likes you, it looks at whichever stall has been waiting the longest.
  const asking = friend(d, 'hoshino') && !on ? openStalls(d).filter((id) => asks(d, id)) : [];
  view.glance = asking.sort((a, b) => (d.lit[a] ?? d.t) - (d.lit[b] ?? d.t))[0] ?? null;
}

/** Returns true if anything changed. */
const html = (sel: string, t: string): boolean => {
  const e = $(sel);
  if (!e || e.dataset.h === t) return false;
  e.innerHTML = e.dataset.h = t;
  return true;
};
function buttons(p: PitStand): void {
  const d = session.day;
  const shut = !open(d, p.id);
  for (const [name, dir] of [
    ['buy', 1],
    ['cash', 0],
    ['short', -1],
  ] as const) {
    const b = $<HTMLButtonElement>('#' + name + '-' + p.id);
    const active = dir === p.dir;
    if (b.disabled !== shut) b.disabled = shut;
    if (b.ariaPressed !== String(active)) b.ariaPressed = String(active);
    b.classList.toggle('exposed', active && p.exposed);
    b.classList.toggle('settled', !dir && !p.dir && clock.now - (p.closed ?? -2) < 0.6);
    b.classList.toggle('evacuate', d.moment?.kind === 'drill' && !!p.dir && !dir);

    const label =
      (dir === 1 ? 'Buy' : dir === 0 ? 'Out' : 'Short') +
      ' ' +
      stand(p.id).short +
      (active && p.exposed ? ', counts towards multiplier' : '');
    if (b.ariaLabel !== label) b.ariaLabel = label;
  }
}

/** The deal on each stall, and how you're doing with what you promised. */
function pills(): void {
  const d = session.day;
  for (const id of d.board) {
    const { is } = deal(d, id);
    // What it's called and what it does are in your contracts. Out here there's only room for whose it is, and what's due.
    if (is) html(`#pills-${id}`, ownerMark(DEALS[is].by) + due(d, id));
  }
  // They take up room, so the picture has to move over.
  html('#pills-self', promises().join(''));
}

/* ---------- controls ---------- */

/** Opens or closes your contracts. The pit waits. */
function read(yes: boolean): void {
  if (session.day.phase !== 'market' || yes === reading) return;
  reading = yes;
  if (yes) showContracts(() => read(false));
  else overlay('');
}
function pick(i: number): void {
  picked = clamp(i, 0, session.day.board.length - 1);
  session.day.board.forEach((id, j) => $(`#col-${id}`).classList.toggle('picked', j === picked));
}
function onKey(e: KeyboardEvent): void {
  const d = session.day;
  if (d.phase !== 'market' || e.ctrlKey || e.metaKey || bookOpen()) return;
  const key = e.key.toLowerCase();
  if (key === 'c' || (reading && key === 'escape')) return e.repeat ? undefined : read(!reading);
  if (reading || (key === ' ' && document.activeElement?.closest('#moment, #bank'))) return;
  const id = d.board[picked];
  const n = Number(e.code.replace('Digit', ''));
  if (n >= 1 && n <= d.board.length) pick(n - 1);
  else if (key === 'arrowright' || key === 'arrowleft') pick(picked + (key === 'arrowright' ? 1 : -1));
  else if ((key === 'arrowup' || key === 'w') && !e.repeat) press({ type: 'buy', id });
  else if ((key === 'arrowdown' || key === 's') && !e.repeat) press({ type: 'short', id });
  else if (key === ' ' && !e.repeat) press({ type: 'cash', id });
  else return;
  e.preventDefault();
}

/** Every move goes through here. */
function press(c: Command): void {
  const d = session.day;
  if (!session.director.allows(c) || !apply(d, c)) return;
  dirty = true;
  if (session.director.blocked) drain();
}
function jolt(id: StandId): void {
  const e = $(`#col-${id}`);
  e?.classList.remove('jolt');
  after(0, () => e?.classList.add('jolt'));
}

/* ---------- what happened ---------- */

function drain(): void {
  const events = session.day.events.splice(0);
  // Two stalls can settle on a single tick. Give the largest chain the tape.
  let feature: Extract<DayEvent, { type: 'score' }> | undefined;
  // Combine simultaneous instalments, fees and gifts in one receipt.
  let receipt = 0;
  for (const e of events) {
    if (e.type === 'tip' || e.type === 'gift') receipt += e.n;
    if (e.type === 'invoice') receipt -= e.n;
    if (e.type === 'job') receipt += e.job.status === 'kept' ? e.job.pays : -e.job.costs;
    if (e.type === 'score') {
      const best = feature?.receipt;
      if (!best || e.receipt.total + e.receipt.held > best.total + best.held) feature = e;
    } else show(e);
  }
  if (feature) show(feature);
  if (receipt) float(receipt);
  const wins = events.filter((e) => e.type === 'combo' && e.gain > 0);
  if (wins.length > 1) {
    const total = wins.reduce((sum, e) => sum + (e.type === 'combo' ? e.gain : 0), 0);
    const marks = wins.map((e) => (e.type === 'combo' ? ownerMark(CONTRACTS[e.card][0]) : '')).join('');
    stamp('cascade', marks + '<b>+' + total + '</b>');
    if (!calm && clock.now > hushed) kick(Math.min(8, wins.length * 2));
  }
  direct(events);
}

// Pin every simultaneous seal to one receipt in the margin, clear of the controls.
function stamp(kind: string, html: string, by?: Power) {
  const box = $('#receipt');
  const line = document.createElement('span');
  line.className = 'activation ' + kind;
  if (by) line.style.setProperty('--own', 'var(--' + by + ')');
  line.innerHTML = html;
  box.append(line);
  while (box.childElementCount > 2) box.firstChild?.remove();
  after(1.45, () => line.remove());
}

function direct(events: DayEvent[]): void {
  const was = session.director.blocked;
  const beats = session.director.feed(session.day, events);
  const now = session.director.blocked;
  if (was && !now) was.lines.forEach((l) => hush(l.who));
  for (const b of beats) {
    if (b.example === 'gain') view.self.split = clock.now;
    if (b.example === 'loss') view.self.danger = clock.now;
  }
  for (const b of beats) for (const l of b.lines) say(l.who, l.text, l.seconds ?? 4);
  if (was === now) return;
  document.querySelectorAll('.teach').forEach((e) => e.classList.remove('teach'));
  if (now?.until) {
    $(`#${now.until.do === 'close' ? 'cash' : now.until.do}-${now.until.id}`)?.classList.add('teach');
    pick(session.day.board.indexOf(now.until.id));
  }
}

const NOISE: Record<string, string> = {
  tide: 'tide',
  sails: 'ding',
  miracle: 'jack',
  arrives: 'train',
  departs: 'train',
  curtain: 'curtain',
  print: 'printer',
  heavy: 'splash',
  stood: 'splash',
  stands: 'bad',
  relit: 'tell',
  caught: 'tell',
  sold: 'stamp',
  aboard: 'chip',
  line: 'chip',
};

function send(a: Box, b: Box, n: number, dark: boolean): void {
  for (let i = 0; i < Math.min(calm ? 1 : 12, n); i++)
    view.flying.push({ at: clock.now + i * 0.035, a, b, dark, off: ((i * 7) % 5) / 2 - 1 });
}

/** What each event looks and sounds like. The rules decide that something happened. This decides how it feels. */
function show(e: DayEvent): void {
  const d = session.day;
  switch (e.type) {
    case 'start':
      if (e.mobs) {
        play('run');
        kick(1 + e.mobs);
      }
      // Whoever runs it has something to say about that.
      mumble(e.id, 'Roll up, roll up', side(at(e.id)) || 0.01);
      break;
    case 'go':
      break;
    case 'beat':
      if (e.what === 'sued') view.summons = { id: e.id, at: clock.now };
      if (e.what === 'curtain') play(session.day.stands.miracle.n.heaven ? 'heaven' : 'hell', 0, side(at(e.id)));
      if (NOISE[e.what]) play(NOISE[e.what], e.dir * 3, side(at(e.id)));
      break;
    case 'settle':
      if (e.why !== 'burst') break;
      at(e.id).burstAt = clock.now;
      break;
    case 'put':
      play(e.dir > 0 ? 'buy' : 'short', e.dir * 2, side(at(e.id)));
      break;
    case 'took':
      play('out');
      break;
    case 'closed':
      if (e.id !== 'harbour') play('tick', -5, side(at(e.id)));
      send(at(e.id).box, view.self.box, 1, false);
      at(e.id).closed = clock.now;
      break;
    case 'effect': {
      const p = at(e.id);
      const was = p.effect;
      const extra = was && was.by === e.by && clock.now - was.at < 0.45 ? was.delta : 0;
      p.effect = { at: clock.now, by: e.by, delta: e.delta + extra };
      break;
    }
    case 'bank':
      if (e.outcome === 'lost') {
        stamp('forfeit', 'Bay −' + e.n);
        hushed = clock.now + 0.55;
        break;
      }
      if (e.outcome === 'won') stamp('cascade', ownerMark('bay') + ' Doubled · ' + e.n, 'bay');
      play(e.outcome === 'stake' ? 'ratchet' : 'cash', 6);
      if (e.outcome === 'taken') send({ x: innerWidth * 0.7, y: 0, w: 20, h: 20 }, view.self.box, e.n, false);
      break;
    case 'lit':
      stamp('cascade', '▲ Desk lit ▼');
      play('punch');
      break;
    case 'score':
      payout($('#receipt'), e.receipt, false);
      break;

    case 'combo': {
      const [by, name] = CONTRACTS[e.card];
      if (e.gain < 1) {
        stamp('forfeit', ownerMark(by) + esc(name) + ' −' + Math.abs(e.gain));
        break;
      }
      stamp(by, ownerMark(by) + esc(name) + ' +' + e.gain + (e.held ? ' ↗' : ''), by);
      after((e.chain - 1) * 0.08, () => {
        play('award-' + by, e.chain);
        if (!e.held) send(at(e.id).box, view.self.box, e.gain, false);
      });
      break;
    }
    case 'trade':
      trade(e.id, e.gain);
      break;
    case 'bail':
      play('seat');
      flash(0.3);
      send({ x: innerWidth / 2, y: -80, w: 0, h: 0 }, view.self.box, d.setup.chips, false);
      say('mags', 'Five more. Don’t ask where from.', 3.4);
      break;
    case 'moment':
      moment(e.m);
      break;
    case 'over':
      over(e.m, e.good);
      break;
    case 'cat':
      view.gerald = { id: e.id, from: view.gerald?.id ?? null, at: clock.now, asleep: 0, progress: 0 };
      play('meow', 0, side(at(e.id)));
      break;
    case 'gift': {
      const id = e.id ?? 'self';
      if (e.n > 0) {
        play('cash', 4);
        send(id === 'self' ? { ...view.self.box, h: 40 } : at(id).box, view.self.box, e.n, false);
        // A friend did that. They'd like you to know.
        if (e.who in VOICES) mumble(e.who, 'There you are.');
      } else play('clunk');
      break;
    }
    case 'keith':
      play('knock');
      break;
    case 'act':
      if (e.what === 'sea') {
        view.seaAt = clock.now;
        play('tide');
        play('unwind');
      }
      if (e.what === 'horn') {
        play('horn');
        kick(16);
        flash(0.5);
        view.eyeT = 1;
      }
      break;
    case 'leaver':
      view.leaver = { who: e.who, at: clock.now, paid: e.n > 0 };
      play('run');
      break;
    case 'lull':
      play('hold');
      break;
    case 'tip':
      payFrom(e.who, e.n);
      play(
        e.who === 'crumb' ? 'whole' : 'cash',
        e.who === 'crumb' ? (session.day.moment?.pictures.length ?? 3) * 3 : 4,
      );
      break;
    case 'job': {
      const { status, pays, client: who } = e.job;
      const kept = status === 'kept';
      play(kept ? 'stamp' : 'bad');
      if (kept) payFrom(who, pays);
      else {
        hushed = clock.now + 0.55;
        stamp('bill', 'Invoice −' + (e.job.costs + (e.job.owed ?? 0)));
      }
      if (who === 'pellow' && view.gerald) view.gerald.asleep = clock.now;
      mumble(who, kept ? 'Oh, well done you.' : 'Oh.');
      break;
    }
    case 'bell':
      lastBell();
      break;
  }
}

function payFrom(who: ClientId, n: number) {
  const face = document.querySelector(`[data-job="${who}"]`)?.getBoundingClientRect();
  if (face) send({ x: face.x, y: face.y, w: face.width, h: face.height / 2 }, view.self.box, n, false);
}
let lastNote = -1;
const feedback = new Map<StandId, number>();
function trade(id: StandId, gain: number) {
  const p = at(id),
    now = clock.now;
  // Combine adjacent chips from a single sustained move, clear on reversal.
  p.gain = now - p.popAt < 0.45 && Math.sign(p.gain) === Math.sign(gain) ? p.gain + gain : gain;
  p.popAt = now;
  if (now - (feedback.get(id) ?? -1) > 0.14) {
    const a = p.box,
      b = view.self.box;
    send(gain > 0 ? a : b, gain > 0 ? b : a, Math.abs(gain), gain < 0);
    feedback.set(id, now);
  }
  if (gain >= 2 && view.self.mult === 2) view.self.split = clock.now;
  if (gain >= 10 && !calm) {
    jolt(id);
    kick(Math.min(6, gain / 3));
  }
  if (gain < 0) hushed = now + 0.55;
  // Two stalls paying on the same tick are one sound. Anything later gets its own.
  else if (now - lastNote > 0.07) {
    play('whole', Math.min(10, p.gain), side(p));
    lastNote = now;
  }
}

/* ---------- somebody wants something ---------- */

const CALLS: Partial<Record<Moment['who'], string>> = {
  thrupp: 'shell',
  hoshino: 'lid',
  pellow: 'meow',
  pip: 'ding',
  vane: 'out',
  crumb: 'shell',
};
function moment(m: Moment): void {
  hushed = clock.now + 1.1;
  if (m.kind === 'foe') play(CALLS[m.who] ?? 'knock');
  else if (m.kind === 'still') play('lid');
  else if (m.kind === 'drill') play('whistle');
  else if (m.kind === 'grace') play('service');
  else if (m.kind === 'dare') play('hooves');
  else if (m.kind === 'slide') play('pipHorn');
  else if (m.kind === 'offer')
    play({ church: 'service', machine: 'printer', bay: 'splash', council: 'stamp' }[m.who as Power]);
  if (m.kind === 'offer') mumble(POWERS[m.who as Power].face, 'If you would, please.');
  else if (m.kind !== 'still' && m.kind !== 'drill')
    mumble(m.who, m.kind === 'slide' ? 'Lemonade!' : 'Now then, listen here.');
}
function over(m: Moment, good: boolean): void {
  view.reaction = { m, good, at: clock.now };
  if (m.kind === 'drill' && good) play('whole', 10);
  if (m.kind === 'grace' && good) play('amen');
  if (m.kind === 'slide') play(good ? 'whole' : 'clunk', 4);
  if (m.kind === 'dare' && view.hat) {
    Object.assign(view.hat, { how: good ? 'home' : 'sat', since: clock.now });
    play(good ? 'whole' : 'clunk', 4);
  }
  if (m.kind !== 'foe') return;
  if (m.who === 'thrupp' || m.who === 'crumb') {
    play('boom');
    kick(5);
    flash(0.1);
  } else if (m.who === 'vane') play('clunk');
}

/** The margin beside the eye stays clear of both the clock and the stalls. */
function float(n: number): void {
  const b = view.self.box;
  const e = document.createElement('div');
  document.querySelector('.float.job')?.remove();
  e.className = 'float job' + (n < 0 ? ' bad' : '');
  e.textContent = (n > 0 ? '+' : '−') + Math.abs(n);
  $('#game').append(e);
  e.style.left = b.x + b.w * 0.13 + 'px';
  e.style.top = b.y + b.h * 0.46 + 'px';
  after(1.2, () => e.remove());
}

function lastBell(): void {
  play('bell');
  hushAll();
  refresh();
  removeEventListener('keydown', onKey);
  $('#cells').classList.add('shut');
  after(1.6, () => go(count));
}
