import { $, calm, clamp, esc } from '../ui/dom';
import { overlay, panel, showTopBar } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play, setRoar } from '../ui/audio';
import { chipIcon } from '../ui/drawings';
import { BO, GAIN, LOSS } from '../ui/ink';
import { hush, hushAll, say } from '../ui/talk';
import { flash, kick, view, type Box, type PitStand } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session, small } from '../app/session';
import {
  TICK,
  apply,
  hidden,
  isDark,
  open,
  openStalls,
  placed,
  risk,
  staring,
  step,
  tell,
  water,
  worth,
  type Command,
  type Day,
  type DayEvent,
  type Sabotage,
} from '../sim/day';
import { TUNING, stand, type StandId } from '../sim/content';
import { client } from '../story/clients';
import { inShort, onTheClock } from '../story/terms';
import { count } from './count';
import { showContracts } from './contracts';

const COLOUR = { up: GAIN, down: LOSS, flat: BO };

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
    panel(
      `<div id="cells" class="${small() ? 'small' : ''}" data-n="${n}">${d.board.map(cell).join('')}
      <div id="self"><div class="pills" id="pills-self"></div><button id="deals2">Contracts</button></div></div>`,
      'pit',
    );
    d.board.forEach(wire);
    // On a phone there's only room for it in the top bar.
    const any = d.jobs.length > 0 || Object.keys(d.setup.laws).length > 0;
    $('#deals2').hidden = small() || !any;
    $('#deals').hidden = !small() || !any;
    $('#deals').onclick = $('#deals2').onclick = () => read(!reading);
    pick(0);
    addEventListener('keydown', onKey);
    addEventListener('resize', measure);
    measure();
    direct([]);
    refresh();
    if (d.setup.parade) headline('A parade is going through');
  },
  update(dt) {
    const d = session.day;
    if (d.phase !== 'market') return;
    const frozen = reading || Boolean(session.director.blocked);
    unspent += frozen ? 0 : dt;
    while (unspent >= TICK && d.phase === 'market' && !session.director.blocked && !reading) {
      unspent -= TICK;
      step(d);
      drain();
    }
    if (d.phase !== 'market') return;
    const left = d.setup.seconds - d.t;
    view.parade = d.t < d.setup.parade;
    refresh();
    const hot = Math.max(0, ...view.pit.map((p) => (p.phase === 'live' ? p.strain : 0)));
    const busy = view.pit.filter((p) => p.mobs > 0).length / Math.max(1, d.opened);
    const quiet = frozen || staring(d) || clock.now < hushed;
    setRoar(quiet ? 0.02 : d.resting ? 0.07 : 0.14 + busy * 0.34 + hot * 0.4);
    if (!quiet && clock.now - lastBeat > (left < 10 ? 0.25 : d.resting ? 1.1 : 0.66 - hot * 0.26)) {
      lastBeat = clock.now;
      play('tick');
    }
  },
  exit() {
    removeEventListener('keydown', onKey);
    removeEventListener('resize', measure);
    setRoar(0);
    $('#tick').hidden = true;
    if (reading) overlay('');
    reading = false;
    view.blackT = view.stareT = 0;
    view.pit = [];
    view.flying = [];
    view.keith = null;
    view.parade = false;
  },
};

/* ---------- the windows ---------- */

const CLOCK =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="11" r="8"/><path d="M10 6v5l3 2M8 1h4"/></svg>';

function cell(id: StandId, i: number): string {
  const name = esc(stand(id).short);
  const at = TUNING.opensAt[i - TUNING.open];
  return `<div class="cell" id="col-${id}"><b class="name">${name}</b><div class="art" id="art-${id}"></div>
    <div class="pills" id="pills-${id}"></div><canvas id="chart-${id}"></canvas>
    <div class="acts"><button class="buy" id="buy-${id}">Buy<i></i></button><button class="short" id="short-${id}">Short<i></i></button><button class="cash" id="cash-${id}" disabled>Cash out</button></div>
    <button class="feed" id="feed-${id}" hidden>Give him a chip</button>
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
  down(`#feed-${id}`, { type: 'feed', id });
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
  hot: false,
  water: 0.5,
  law: null,
  risk: 0,
  pile: 0,
  placed: 0,
  dir: 0,
  shutBy: null,
  aimed: false,
  eyed: null,
  open: false,
  box: { x: 0, y: 0, w: 0, h: 0 },
  burstAt: -9,
});
const at = (id: StandId): PitStand => view.pit.find((p) => p.id === id)!;

/** The pictures are drawn on the canvas behind, so it needs to know where the windows are. They only move if the screen does. */
function measure(): void {
  const box = (sel: string): Box => {
    const r = $(sel).getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  };
  for (const p of view.pit) p.box = box(`#art-${p.id}`);
  const s = box('#self');
  const foot = ($('#pills-self').offsetHeight || 0) + (small() ? 2 : ($('#deals2').offsetHeight || 0) + 14);
  view.self.box = { ...s, h: s.h - foot };
}

/** Tells the picture, and the buttons, what the rules know. */
function refresh(): void {
  const d = session.day;
  const dark = isDark(d);
  const lemon = d.stands.lemon;
  const pip = lemon && (lemon.phase === 'gather' || lemon.phase === 'live') ? lemon.s : null;
  for (const p of view.pit) {
    const s = d.stands[p.id];
    const t = tell(d, p.id);
    const q = d.pos[p.id];
    const n = placed(d, p.id);
    Object.assign(p, {
      phase: s.phase,
      price: s.price,
      n: s.n,
      s: s.s,
      age: d.t - s.since,
      mobs: s.phase === 'gather' || s.phase === 'live' ? s.mobs : 0,
      strain: t.strain,
      hot: Boolean(t.hot),
      water: p.id === 'harbour' ? water(d, s) : 0,
      law: d.setup.laws[p.id] ?? null,
      risk: risk(d, p.id),
      pile: dark ? n : worth(d, p.id),
      placed: n,
      dir: q?.dir ?? 0,
      shutBy: s.shut > d.t ? s.shutBy : null,
      aimed: d.sabotage.some((x) => x.stage === 'warning' && x.target === p.id),
      eyed: pip?.target === p.id && !(pip.other && !lemon.n.first) ? pip.prop : null,
      open: openStalls(d).includes(p.id),
    });
    buttons(p, dark);
    drawChart($<HTMLCanvasElement>(`#chart-${p.id}`), d, p.id, hidden(d, p.id));
  }
  view.keith = d.keith && d.keith.until > d.t ? { at: d.keith.id, dir: d.keith.dir } : null;
  view.self.left = d.setup.seconds - d.t;
  view.self.chips = d.hand;
  pills();
}

/** Returns true if anything changed. */
const html = (sel: string, t: string): boolean => {
  const e = $(sel);
  if (!e || e.dataset.h === t) return false;
  e.innerHTML = e.dataset.h = t;
  return true;
};
function buttons(p: PitStand, dark: boolean): void {
  const d = session.day;
  const shut = !open(d, p.id);
  const full = d.hand < 1 || p.placed >= TUNING.cap;
  const pips = '●'.repeat(p.placed) + '○'.repeat(TUNING.cap - p.placed);
  $<HTMLButtonElement>(`#buy-${p.id}`).disabled = shut || full || p.dir < 0;
  $<HTMLButtonElement>(`#short-${p.id}`).disabled = shut || full || p.dir > 0;
  html(`#buy-${p.id} i`, p.dir > 0 ? pips : '');
  html(`#short-${p.id} i`, p.dir < 0 ? pips : '');
  const cash = $<HTMLButtonElement>(`#cash-${p.id}`);
  html(`#cash-${p.id}`, p.dir && !dark ? `Cash out ${p.pile}` : 'Cash out');
  cash.disabled = shut || !p.dir;
  // In the dark, not even the colour tells you.
  cash.classList.toggle('good', p.pile > p.placed && !dark);
  cash.classList.toggle('bad', p.pile < p.placed && !dark);
  $(`#feed-${p.id}`).hidden = p.shutBy !== 'man';
}

/** What you promised, pinned to the stall it's about, and when you've been told something will happen there. */
function pills(): void {
  const d = session.day;
  const on: Record<string, string[]> = { self: [] };
  const put = (id: string | null | undefined, t: string) =>
    (on[id && d.board.includes(id as StandId) ? id : 'self'] ??= []).push(t);
  for (const j of d.jobs) {
    const far = j.kind === 'park' && j.status === 'open' && j.have > 0 ? ` ${Math.floor(j.have)}` : '';
    put(j.target, `<i class="pill ${j.status}">${esc(inShort(j))}${far}</i>`);
  }
  // Only the next one at each stall, or there'd be no room for the stall.
  for (const p of d.plans.filter((p) => !d.plans.some((q) => q.tag && q.id === p.id && q.at < p.at)))
    if (p.tag && p.tag !== 'lesson')
      put(p.id, `<i class="pill soon">${CLOCK}${onTheClock(d.setup.seconds - p.at)}</i>`);
  for (const s of d.sabotage)
    if (s.stage === 'waiting' || s.stage === 'warning')
      put(
        s.target,
        `<i class="pill coming">${esc(client(s.who).name)} ${onTheClock(d.setup.seconds - Math.round(s.at / 5) * 5)}</i>`,
      );
  // They take up room, so the pictures have to move over.
  if ([...d.board, 'self'].filter((id) => html(`#pills-${id}`, (on[id] ?? []).join(''))).length) measure();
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
  if (d.phase !== 'market' || e.ctrlKey || e.metaKey) return;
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
  if (c.type === 'feed') play('buy');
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

/** Only for trouble. It goes over the top bar, where it hides nothing. */
function headline(text: string, kind = ''): void {
  const t = $('#tick');
  t.textContent = text;
  t.className = kind;
  t.hidden = false;
  view.headlineAt = clock.now;
}

const NOISE: Record<string, string> = {
  sails: 'horn',
  miracle: 'jack',
  burp: 'boom',
  bite: 'thud',
  scribble: 'flip',
  overboard: 'clunk',
  relit: 'tell',
  ducks: 'out',
  caught: 'tell',
  wave: 'knock',
  mind: 'knock',
  more: 'knock',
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
      if (e.tag && e.tag !== 'lesson') play('ding');
      break;
    case 'go':
      play('tell');
      break;
    case 'beat':
      if (e.what === 'scribble') d.stands.machine.s.went = 'scribble';
      if (NOISE[e.what]) play(NOISE[e.what], e.dir * 3);
      break;
    case 'settle':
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
    case 'warning':
      warning(e.s);
      break;
    case 'sabotage':
      struck(e.s);
      break;
    case 'sabotageOver':
      if (e.s.who === 'crumb') view.blackT = 0;
      if (e.s.who === 'hoshino') {
        view.stareT = 0;
        play('run');
        kick(14);
      }
      break;
    case 'vaneFooled':
      float('self', '+2', true);
      play('cash', 6);
      break;
    case 'keith':
      play('knock');
      break;
    case 'lull':
      play('hold');
      break;
    case 'job': {
      const { status, target, pays, costs } = e.job;
      play(status === 'kept' ? 'stamp' : 'bad');
      const id = target && d.board.includes(target) ? target : 'self';
      float(id, status === 'kept' ? `+${pays}` : `−${costs}`, status === 'kept', 'job');
      if (status === 'kept') send(id === 'self' ? view.self.box : at(id).box, view.self.box, pays, false);
      break;
    }
    case 'bell':
      lastBell();
      break;
  }
}

function took(e: Extract<DayEvent, { type: 'took' }>): void {
  const gain = e.got - e.put;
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

/* ---------- somebody you let down ---------- */

const ALARM: Record<Sabotage['who'], string> = {
  thrupp: 'shell',
  hoshino: 'moan',
  pellow: 'knock',
  pip: 'ding',
  vane: 'out',
  crumb: 'out',
};
function warning(s: Sabotage): void {
  headline(client(s.who).sabotage, 'warn');
  play(ALARM[s.who]);
  if (s.who === 'crumb')
    for (let i = 0; i < 5; i++) after(s.warn - 3 + i * 0.6, () => ((view.black = i % 2 ? 0.7 : 0.3), play('out')));
}
function struck(s: Sabotage): void {
  if (s.who === 'thrupp') {
    play('boom');
    kick(60);
    flash(0.9);
  } else if (s.who === 'pip') play('ring');
  else if (s.who === 'vane') play('clunk');
  else if (s.who === 'pellow') play('thud');
  else if (s.who === 'crumb') view.blackT = 1;
  else view.stareT = 1;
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
  view.blackT = view.stareT = 0;
  refresh();
  removeEventListener('keydown', onKey);
  $('#cells').classList.add('shut');
  after(1.6, () => go(count));
}

/* ---------- the charts ---------- */

/** The price. The Machine's is a drawing, so it gets the whole page and starts again each time. */
function drawChart(cv: HTMLCanvasElement, d: Day, id: StandId, blind: boolean): void {
  const r = devicePixelRatio || 1;
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  if (!w || !h) return;
  if (cv.width !== Math.floor(w * r) || cv.height !== Math.floor(h * r)) {
    cv.width = w * r;
    cv.height = h * r;
  }
  const c = cv.getContext('2d')!;
  c.setTransform(r, 0, 0, r, 0, 0);
  c.clearRect(0, 0, w, h);
  if (blind) {
    c.strokeStyle = '#4a4540';
    c.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      for (let q = 0; q <= w; q += 8)
        c.lineTo(q, h * (0.2 + i * 0.2) + (calm ? 0 : Math.sin(q * 0.04 + clock.now * 1.4 + i * 2) * h * 0.07));
      c.stroke();
    }
    return;
  }
  const s = d.stands[id];
  const p = d.pos[id];
  const art = id === 'machine' && (s.phase === 'live' || s.phase === 'dazed');
  let values = s.chart;
  let wide = 129;
  if (art) {
    const secs = (s.n.secs ?? 1.3) * 8;
    wide = secs * 10 + 4;
    values = s.chart.slice(
      -Math.max(2, Math.min(s.chart.length, Math.round((s.phase === 'live' ? d.t - s.since : secs) * 10) + 1)),
    );
  }
  // What you paid, on average.
  const paid = p ? p.at.reduce((a, b) => a + b, 0) / p.at.length : 0;
  const all = p ? [...values, paid] : values;
  const lo = art ? Math.min(s.from * 0.62, ...all) : Math.min(...all);
  const hi = art ? Math.max(s.from * 1.4, ...all) : Math.max(...all);
  const span = Math.max(hi - lo, hi * 0.09);
  const Y = (v: number) => h / 2 - ((v - (hi + lo) / 2) / span) * (h - 14);
  const X = (i: number) => (i / wide) * (w - 10) + 2;
  if (art) {
    c.fillStyle = '#d8ceb6';
    c.fillRect(0, 0, w, h);
  }
  if (p) {
    c.strokeStyle = p.dir > 0 ? (art ? '#0a090b' : '#857d6f') : '#b3141b';
    c.lineWidth = 1.5;
    c.setLineDash([4, 5]);
    c.beginPath();
    c.moveTo(0, Y(paid));
    c.lineTo(w, Y(paid));
    c.stroke();
    c.setLineDash([]);
  }
  const last = values[values.length - 1];
  const busy = s.phase === 'live' || s.phase === 'dark';
  c.strokeStyle = c.fillStyle = art
    ? '#0a090b'
    : values.length > 8 && last < values[values.length - 8] * 0.995
      ? COLOUR.down
      : values.length > 8 && last > values[values.length - 8] * 1.005
        ? COLOUR.up
        : COLOUR.flat;
  c.lineWidth = art ? 5 : busy ? 3.5 : 2.2;
  c.lineJoin = c.lineCap = 'round';
  c.beginPath();
  values.forEach((v, i) => c.lineTo(X(i), Y(v)));
  c.stroke();
  if (art) c.fillStyle = '#b3141b';
  c.beginPath();
  c.arc(X(values.length - 1), Y(last), busy ? 6 : 4, 0, 7);
  c.fill();
}
