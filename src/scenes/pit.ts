import { $, calm, clamp, esc } from '../ui/dom';
import { overlay, panel, showTopBar } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play, setRoar } from '../ui/audio';
import { chipIcon, ownerMark } from '../ui/drawings';
import { hush, hushAll, mumble, say } from '../ui/talk';
import { bookOpen } from '../ui/book';
import { flash, kick, view, type Box, type PitStand } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { keep, session, small } from '../app/session';
import {
  TICK,
  apply,
  asks,
  cap,
  deal,
  exactly,
  friend,
  height,
  open,
  openStalls,
  opensAt,
  placed,
  step,
  tell,
  worth,
  type ClientId,
  type Command,
  type DayEvent,
  type Moment,
} from '../sim/day';
import { DEALS, TUNING, stand, type Power, type StandId } from '../sim/content';
import { POWERS } from '../story/powers';
import { VOICES } from '../ui/voices';
import { count } from './count';
import { showContracts } from './contracts';
import { drawMoment, due, promises, wireMoment } from './moment';
import { firstTime } from './rules';

let unspent = 0;
let lastBeat = 0;
let hushed = 0;
/** You're reading your contracts, so nothing moves. */
let reading = false;
let picked = 0;

export const pit: Scene = {
  name: 'pit',
  enter() {
    const d = session.day;
    view.stage = 'market';
    unspent = lastBeat = hushed = 0;
    reading = false;
    overlay('');
    hushAll();
    showTopBar(true, false);
    play('bell');
    view.pit = d.board.map(blank);
    view.flying = [];
    const n = d.board.length;
    $('#hud').classList.add('in-pit');
    panel(
      `<div id="cells" class="${small() ? 'small' : ''}" data-n="${n}">${d.board.map(cell).join('')}
      <div id="self"><div id="moment" hidden></div><div class="pills" id="pills-self"></div></div></div>`,
      'pit',
    );
    d.board.forEach(wire);
    wireMoment((ok) => {
      play(ok ? 'stamp' : 'bad');
      drain();
      refresh();
    });
    const any = [d.jobs, d.task ? [1] : [], d.setup.friends, d.setup.foes, Object.keys(d.setup.deals)].some(
      (l) => l.length > 0,
    );
    $('#deals').hidden = !any;
    $('#deals').onclick = () => read(!reading);
    pick(0);
    addEventListener('keydown', onKey);
    addEventListener('resize', measure);
    measure();
    direct([]);
    refresh();
  },
  update(dt) {
    const d = session.day;
    if (d.phase !== 'market') return;
    if (bookOpen() || meet()) return;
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
    refresh();
    const hot = Math.max(0, ...view.pit.map((p) => (p.phase === 'live' ? p.strain : 0)));
    const busy = view.pit.filter((p) => p.mobs > 0).length / Math.max(1, d.opened);
    const quiet = frozen || (d.moment?.kind === 'still' && d.t > d.moment.at) || clock.now < hushed;
    setRoar(quiet ? 0.02 : d.resting ? 0.07 : 0.14 + busy * 0.34 + hot * 0.4);
    if (!quiet && clock.now - lastBeat > (left < 10 ? 0.25 : d.resting ? 1.1 : 0.66 - hot * 0.26)) {
      lastBeat = clock.now;
      play('tick');
    }
  },
  exit() {
    removeEventListener('keydown', onKey);
    removeEventListener('resize', measure);
    $('#hud').classList.remove('in-pit');
    setRoar(0);
    if (reading) overlay('');
    reading = false;
    view.pit = [];
    view.flying = [];
    view.keith = null;
    view.eyeT = 0.45;
    view.cross = false;
    view.glance = null;
    view.hat = null;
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

function cell(id: StandId, i: number): string {
  const name = esc(stand(id).short);
  const at = opensAt(session.day, i);
  return `<div class="cell" id="col-${id}"><div class="head"><b class="name">${name}</b><span class="by" id="pills-${id}"></span></div><div class="art" id="art-${id}"></div>
    <div class="acts"><button class="buy" id="buy-${id}">Buy<i></i></button><button class="short" id="short-${id}">Short<i></i></button><button class="cash" id="cash-${id}" disabled>Cash out</button></div>
    ${i >= session.day.opened ? `<div class="shutter" id="shutter-${id}" aria-label="Opens at ${at} chips">${chipIcon(at)}</div>` : ''}</div>`;
}
function wire(id: StandId): void {
  const down = (sel: string, c: Command): void => {
    const b = $(sel);
    // Act on press, not release: in a fast market the difference is felt.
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
  exact: 0,
  popAt: -9,
  pile: 0,
  placed: 0,
  dir: 0,
  cat: 0,
  mark: null,
  eyed: null,
  open: false,
  box: { x: 0, y: 0, w: 0, h: 0 },
  burstAt: -9,
});
/** -1 to 1, for where its noises come from. */
const side = (p: PitStand): number => clamp(((p.box.x + p.box.w / 2) / innerWidth) * 2 - 1, -1, 1) * 0.8;
const at = (id: StandId): PitStand => view.pit.find((p) => p.id === id)!;

/** The pictures are drawn on the canvas behind, so it needs to know where the windows are. They only move if the screen does. */
function measure(): void {
  const box = (sel: string): Box => {
    const r = $(sel).getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  };
  for (const p of view.pit) p.box = box(`#art-${p.id}`);
  const s = box('#self');
  const foot = ($('#pills-self').offsetHeight || 0) + 4;
  view.self.box = { ...s, h: s.h - foot };
}

/** Tells the picture, and the buttons, what the rules know. */
function refresh(): void {
  const d = session.day;
  const lemon = d.stands.lemon;
  const suing = lemon && (lemon.phase === 'gather' || (lemon.phase === 'live' && !lemon.glide)) ? lemon.s.target : '';
  const m = d.moment;
  // Mrs Pellow's cats, if you're minding them. If you're only friends, one of them knows what's next.
  const minding = d.jobs.some((j) => j.kind === 'cat' && j.status === 'open');
  const sits = minding ? d.cats.filter((c) => c.until).map((c) => c.id) : [];
  if (friend(d, 'pellow') && !minding && d.coming) sits.push(d.coming.id);
  if (m?.kind === 'foe' && m.who === 'pellow') sits.push(...m.targets);
  for (const p of view.pit) {
    p.deal = d.setup.deals[p.id] ?? null;
    const s = d.stands[p.id];
    const t = tell(d, p.id);
    const q = d.pos[p.id];
    const n = placed(d, p.id);
    const ask = asks(d, p.id);
    const pile = worth(d, p.id);
    if (ask && !p.ask) play(`ask-${p.id}`, t.next, side(p));
    // A whole chip, won or lost. You should hear it as well as see it.
    if (n && n === p.placed && pile !== p.pile) {
      p.popAt = clock.now;
      play(pile > p.pile ? 'whole' : 'crack', Math.max(0, pile - n) * 2, side(p));
    }
    Object.assign(p, {
      ask,
      exact: exactly(d, p.id),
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
      pile,
      placed: n,
      dir: q?.dir ?? 0,
      cat: sits.filter((id) => id === p.id).length,
      mark: m?.targets.includes(p.id) ? marked(m, d.t) : null,
      eyed: suing === p.id ? lemon.s.prop : null,
      open: openStalls(d).includes(p.id),
    });
    buttons(p);
  }
  view.keith = d.keith && d.keith.until > d.t ? { at: d.keith.id, dir: d.keith.dir } : null;
  view.self.left = d.setup.seconds - d.t;
  view.self.chips = d.hand;
  eye(m, d.t);
  if (m?.kind === 'race')
    view.hat = { to: m.targets[0], how: 'racing', u: clamp((d.t - m.from) / (m.until - m.from)), since: 0 };
  else if (view.hat && clock.now - view.hat.since > (view.hat.how === 'sat' ? 3 : 0.7)) view.hat = null;
  // Whatever Pip's after, the button for it is jumping up and down.
  document.querySelectorAll('.wanted').forEach((e) => e.classList.remove('wanted'));
  if (m?.kind === 'says') $(`#${m.dir > 0 ? 'buy' : 'short'}-${m.targets[0]}`).classList.add('wanted');
  pills();
  drawMoment();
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
  view.eyeT = on ? 0.45 + 0.55 * clamp((t - m.from) / Math.max(0.1, m.at - m.from)) : 0.45;
  if (on) view.eye = Math.max(view.eye, view.eyeT);
  $('#cells').classList.toggle('still', Boolean(on && t >= m.at));
  $('#cells').classList.toggle('home', m?.kind === 'drill');
  // If it likes you, it looks at whichever stall has been waiting the longest.
  const asking = friend(d, 'hoshino') && !on ? openStalls(d).filter((id) => asks(d, id)) : [];
  view.glance = asking.includes(view.glance as StandId) ? view.glance : (asking[0] ?? null);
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
  const full = d.hand < 1 || p.placed >= cap(d, p.id);
  const pips = '●'.repeat(p.placed) + '○'.repeat(Math.max(0, cap(d, p.id) - p.placed));
  $<HTMLButtonElement>(`#buy-${p.id}`).disabled = shut || full || p.dir < 0;
  $<HTMLButtonElement>(`#short-${p.id}`).disabled = shut || full || p.dir > 0;
  html(`#buy-${p.id} i`, p.dir > 0 ? pips : '');
  html(`#short-${p.id} i`, p.dir < 0 ? pips : '');
  const cash = $<HTMLButtonElement>(`#cash-${p.id}`);
  html(`#cash-${p.id}`, p.dir ? `Cash out ${p.pile}` : 'Cash out');
  cash.disabled = shut || !p.dir;
  cash.classList.toggle('good', p.pile > p.placed);
  cash.classList.toggle('bad', p.pile < p.placed);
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
  if (html('#pills-self', promises().join(''))) measure();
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
  picked = clamp(i, 0, session.day.opened - 1);
  session.day.board.forEach((id, j) => $(`#col-${id}`).classList.toggle('picked', j === picked));
}
function onKey(e: KeyboardEvent): void {
  const d = session.day;
  if (d.phase !== 'market' || e.ctrlKey || e.metaKey || bookOpen()) return;
  const key = e.key.toLowerCase();
  if (key === 'c' || (reading && key === 'escape')) return e.repeat ? undefined : read(!reading);
  if (reading) return;
  const id = d.board[picked];
  const n = Number(e.code.replace('Digit', ''));
  if (n >= 1 && n <= d.opened) pick(n - 1);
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
  // Pressing twice to get out is only somebody being sure.
  if (c.type === 'cash' && !d.pos[c.id]) return;
  if (!session.director.allows(c) || !apply(d, c)) {
    play('bad');
    if ('id' in c) jolt(c.id);
    return;
  }
  drain();
  refresh();
}
function jolt(id: StandId): void {
  const e = $(`#col-${id}`);
  e?.classList.remove('jolt');
  void e?.offsetWidth;
  e?.classList.add('jolt');
}

/* ---------- what happened ---------- */

function drain(): void {
  const events = session.day.events.splice(0);
  for (const e of events) show(e);
  direct(events);
}

function direct(events: DayEvent[]): void {
  const was = session.director.blocked;
  const beats = session.director.feed(session.day, events);
  const now = session.director.blocked;
  if (was && !now) was.lines.forEach((l) => hush(l.who));
  for (const b of beats) for (const l of b.lines) say(l.who, l.text, l.seconds ?? 4);
  document.querySelectorAll('.teach').forEach((e) => e.classList.remove('teach'));
  if (now?.until) {
    $(`#${now.until.do === 'close' ? 'cash' : now.until.do}-${now.until.id}`)?.classList.add('teach');
    pick(session.day.board.indexOf(now.until.id));
  }
}

const NOISE: Record<string, string> = {
  sails: 'horn',
  miracle: 'jack',
  arrives: 'horn',
  departs: 'horn',
  curtain: 'tell',
  scribble: 'flip',
  heavy: 'clunk',
  stood: 'clunk',
  swell: 'moan',
  stands: 'bad',
  relit: 'tell',
  caught: 'tell',
  wave: 'knock',
  tide: 'water',
  aboard: 'chip',
  line: 'chip',
};

function send(a: Box, b: Box, n: number, dark: boolean): void {
  for (let i = 0; i < Math.min(calm ? 1 : 14, n); i++)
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
      if (e.what === 'scribble') d.stands.machine.s.went = 'scribble';
      if (NOISE[e.what]) play(NOISE[e.what], e.dir * 3, side(at(e.id)));
      break;
    case 'settle':
      if (e.why === 'left') play('run');
      if (e.why !== 'burst') break;
      at(e.id).burstAt = clock.now;
      play('pop');
      kick(9);
      jolt(e.id);
      break;
    case 'put':
      play('chip', (e.dir > 0 ? 4 : -4) + e.n * 3);
      send(view.self.box, at(e.id).box, 1, e.dir < 0);
      break;
    case 'took':
      took(e);
      break;
    case 'opens': {
      play('seat');
      kick(5);
      const s = $(`#shutter-${e.id}`);
      s?.classList.add('up');
      after(0.7, () => s?.remove());
      break;
    }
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
      play('meow', 0, side(at(e.id)));
      break;
    case 'gift': {
      const id = e.id ?? 'self';
      if (e.n) float(id, `${e.n > 0 ? '+' : '−'}${Math.abs(e.n)}`, e.n > 0, 'job');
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
    case 'lull':
      play('hold');
      break;
    case 'job': {
      const { status, pays, costs, client: who } = e.job;
      const kept = status === 'kept';
      const n = kept ? pays : costs;
      play(kept ? 'stamp' : 'bad');
      if (n) float('self', `${kept ? '+' : '−'}${n}`, kept, 'job');
      if (kept) send({ ...view.self.box, h: 40 }, view.self.box, pays, false);
      mumble(who, kept ? 'Oh, well done you.' : 'Oh.');
      break;
    }
    case 'bell':
      lastBell();
      break;
  }
}

function took(e: Extract<DayEvent, { type: 'took' }>): void {
  const gain = e.got - e.owed - e.put;
  send(at(e.id).box, view.self.box, e.got, false);
  if (gain) float(e.id, `${gain > 0 ? '+' : '−'}${Math.abs(gain)}`, gain > 0);
  if (gain > 0) {
    // Good news is only ever played for real profit, and it gets louder with the size of it.
    play('cash', clamp(gain * 2, 0, 14));
    if (gain > 4) {
      play('jack');
      flash(0.4);
      kick(18);
    }
  } else if (gain < 0 && e.why !== 'you') {
    // A loss is silence. Everything stops for a moment, so you can hear it.
    hushed = clock.now + 1;
  } else play('clunk');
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
  if (m.kind === 'foe') play(CALLS[m.who] ?? 'knock');
  else if (m.kind === 'still') play('lid');
  else if (m.kind === 'drill') play('whistle');
  else if (m.kind === 'race') play('whoosh');
  else if (m.kind === 'says') play('ding');
  else if (m.kind === 'offer') play('ding');
  if (m.kind === 'offer') mumble(POWERS[m.who as Power].face, 'If you would, please.');
  else if (m.kind !== 'still') mumble(m.who, m.kind === 'says' ? 'Do it now!' : 'Now then, listen here.');
}
function over(m: Moment, good: boolean): void {
  if (m.kind === 'grace' && good) play('amen');
  if (m.kind === 'race' && view.hat) {
    Object.assign(view.hat, { how: good ? 'home' : 'sat', since: clock.now });
    play(good ? 'whole' : 'clunk', 4);
  }
  if (m.kind !== 'foe') return;
  if (m.who === 'thrupp' || m.who === 'crumb') {
    play('boom');
    kick(40);
    flash(0.6);
  } else if (m.who === 'vane') play('clunk');
}

/** Chips won or lost, over the stall it happened at. */
function float(id: StandId | 'self', text: string, good: boolean, kind = ''): void {
  const b = id === 'self' ? view.self.box : at(id).box;
  const e = document.createElement('div');
  e.className = `float ${good ? '' : 'bad'} ${kind}`;
  e.textContent = text;
  $('#game').append(e);
  e.style.left = `${b.x + b.w / 2}px`;
  e.style.top = `${b.y + b.h * 0.62}px`;
  after(1.2, () => e.remove());
}

function lastBell(): void {
  setRoar(0);
  play('bell');
  hushAll();
  refresh();
  removeEventListener('keydown', onKey);
  $('#cells').classList.add('shut');
  after(1.6, () => go(count));
}
