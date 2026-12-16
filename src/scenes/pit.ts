import { $, calm, clamp, esc, money } from '../ui/dom';
import { click, drawTopBar, overlay, panel, unpinAll } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play, setRoar } from '../ui/audio';
import { burst as notes, rain } from '../ui/money-rain';
import { BO, GAIN, LOSS } from '../ui/ink';
import { hush, hushAll, say } from '../ui/talk';
import { flash, kick, view, type PitStand } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import {
  TICK,
  apply,
  chipsOf,
  gain,
  hidden,
  ifItGoes,
  isDark,
  open,
  priceFor,
  ruleFor,
  staring,
  step,
  takeHome,
  tell,
  value,
  water,
  type Command,
  type Day,
  type DayEvent,
  type Sabotage,
} from '../sim/day';
import { PICTURES, stand, type StandId } from '../sim/content';
import { client } from '../story/clients';
import { inShort } from '../story/terms';
import { count } from './count';
import { showContracts } from './contracts';

const COLOUR = { up: GAIN, down: LOSS, flat: BO, quiet: '#857d6f' };
const GOOD = ['Lovely. Awful, but lovely.', 'Someone’s worst day. Nice work.', 'I’ll put the kettle on gold.'];
const BAD = ['Wrong way, love.', 'That’s somebody’s rent. Ours.', 'We’ll have the cheap biscuits, then.'];
/** What a stall shouts when something happens to it. Short, and over the stall it happened to. */
const SHOUT: Record<string, string> = {
  wave: 'A stray wave!',
  more: 'It carried on!',
  mind: 'Second thoughts!',
  stopped: 'It’s stopped',
  pump: 'The pump’s gone!',
  out: 'Out!',
  relit: 'Relit!',
  ducks: 'It’s ducked!',
  caught: 'Got up again!',
  heavy: 'Too heavy!',
  stood: 'Somebody stood up!',
  overboard: 'Overboard!',
  sails: 'Full! She sails!',
  nibble: 'Nibbled',
  sign: 'Free lemonade!',
  sums: 'Price doubled!',
  bucket: 'Watered down',
  watch: 'Home for tea',
  suit: 'See you in court!',
  brush: 'A fresh coat!',
  miracle: 'He’s done it!',
  flop: 'It was a parable',
  bite: 'Munch',
  burp: 'It came back!',
  nothing: 'Thought better of it',
  full: 'Full up',
  scribble: 'Scribbled out!',
};

/** Who's coming, in as few words as will do. The whole sentence goes across the screen when they set off. */
const COMING: Record<Sabotage['who'], string> = {
  thrupp: 'Thrupp’s shell',
  pip: 'Free lemonade',
  vane: 'Vane copies you',
  pellow: 'Man from room six',
  crumb: 'Lights out',
  hoshino: 'The manager looks in',
};

let unspent = 0;
let lastBeat = 0;
let lastRise = 0;
let hushed = 0;
let armed = false;
/** You're reading your contracts, so nothing moves. */
let reading = false;
let picked = 0;
/** When a pile was last taken down to nothing, so one press too many doesn't turn into a bet the other way. */
let emptied: Record<string, number> = {};
let sold: { id: StandId; t: number; dir: number; price: number; told: boolean } | null = null;

export const pit: Scene = {
  name: 'pit',
  enter() {
    const d = session.day;
    view.stage = 'market';
    unspent = lastBeat = lastRise = hushed = 0;
    armed = reading = false;
    sold = null;
    emptied = {};
    overlay('');
    hushAll();
    unpinAll();
    play('bell');
    kick(8);
    view.keithIn = d.setup.keith;
    view.pit = d.board.map((id) => blank(id));
    const keys = `1 to ${d.board.length} pick a stall. Up and down are one chip, with shift five. Space cashes out. C is your contracts.${d.setup.ruins ? ' R ruins.' : ''}`;
    panel(`<div id="strip"><div id="jobs"></div>${d.setup.ruins ? '<button class="bet ruin" id="ruin"></button>' : ''}</div>
      <div id="cols" style="--n:${d.board.length}" title="${keys}">${d.board.map(column).join('')}</div>`);
    if (d.setup.ruins) $('#ruin').onclick = () => arm(!armed);
    d.board.forEach(wire);
    arm(false);
    pick(0);
    drawJobs();
    $('#deals').hidden = false;
    click('#deals', () => read(!reading));
    $('#jobs').onclick = () => read(true);
    addEventListener('keydown', onKey);
    direct([]);
    refreshStalls();
    if (d.setup.parade) headline('A parade is going through. Nothing starts until it’s gone by');
  },
  update(dt) {
    const d = session.day;
    if (d.phase !== 'market') return drawTopBar('');
    const frozen = reading || Boolean(session.director.blocked);
    unspent += frozen ? 0 : dt;
    while (unspent >= TICK && d.phase === 'market' && !session.director.blocked && !reading) {
      unspent -= TICK;
      step(d);
      drain();
    }
    if (d.phase !== 'market') return;
    const left = d.setup.seconds - d.t;
    // Counting up, so it matches what people tell you in the waiting room.
    drawTopBar(`${Math.floor(d.t)}s of ${d.setup.seconds}`);
    view.parade = d.t < d.setup.parade;
    view.tea = d.resting;
    refreshStalls();
    d.board.forEach(drawColumn);
    const hot = Math.max(0, ...view.pit.map((p) => (p.phase === 'live' ? p.strain : 0)));
    const busy = view.pit.filter((p) => p.mobs > 0).length / Math.max(1, d.board.length);
    const quiet = frozen || staring(d) || clock.now < hushed;
    setRoar(quiet ? 0.02 : d.resting ? 0.07 : 0.14 + busy * 0.34 + hot * 0.4);
    const gap = left < 10 ? 0.25 : d.resting ? 1.1 : 0.66 - hot * 0.26;
    if (!quiet && clock.now - lastBeat > gap) {
      lastBeat = clock.now;
      play('tick');
    }
    // While you're riding something, you can hear how high you are.
    const ride = d.board.filter((id) => gain(d, id) > 0).sort((a, b) => gain(d, b) - gain(d, a))[0];
    if (ride && !quiet && clock.now - lastRise > 0.34) {
      lastRise = clock.now;
      play('rise', clamp(Math.round((gain(d, ride) / d.pos[ride].stake) * 12), -6, 30));
    }
    whatYouMissed();
  },
  exit() {
    removeEventListener('keydown', onKey);
    setRoar(0);
    $('#tick').hidden = true;
    $('#deals').hidden = true;
    if (reading) overlay('');
    reading = false;
    document.body.classList.remove('black');
    view.blackT = view.stareT = 0;
    view.pit = [];
    view.keithIn = view.tea = view.parade = false;
  },
};

/* ---------- telling the picture what the rules know ---------- */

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
  pile: 0,
  dir: 0,
  gain: 0,
  shutBy: null,
  aimed: false,
  at: innerWidth / 2,
  burstAt: -9,
});
const at = (id: StandId): PitStand => view.pit.find((p) => p.id === id)!;

function refreshStalls(): void {
  const d = session.day;
  for (const p of view.pit) {
    const s = d.stands[p.id];
    const t = tell(d, p.id);
    const box = $(`#col-${p.id}`).getBoundingClientRect();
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
      pile: chipsOf(d, value(d, p.id)),
      dir: d.pos[p.id]?.dir ?? 0,
      gain: chipsOf(d, gain(d, p.id)),
      shutBy: s.shut > d.t ? s.shutBy : null,
      aimed: d.sabotage.some((x) => x.stage === 'warning' && x.target === p.id),
      at: box.left + box.width / 2,
    });
  }
  view.keith = d.keith && d.keith.until > d.t ? { at: d.keith.id, dir: d.keith.dir } : null;
}

/* ---------- controls ---------- */

function arm(yes: boolean): void {
  const d = session.day;
  const left = d.setup.ruins - d.ruins;
  armed = yes && left > 0;
  $('#cols')?.classList.toggle('armed', armed);
  const b = $<HTMLButtonElement>('#ruin');
  if (!b) return;
  b.innerHTML = armed
    ? 'Ruin which?<small>Pick a stall</small>'
    : `Ruin something<small>${left ? `${left} left. Bigger tides tomorrow` : 'No more favours'}</small>`;
  b.disabled = !left;
  b.setAttribute('aria-pressed', String(armed));
}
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
  if (d.phase !== 'market') return;
  if (e.key.toLowerCase() === 'c' || (reading && e.key === 'Escape')) return read(!reading);
  if (reading) return;
  const id = d.board[picked];
  const n = Number(e.code.replace('Digit', ''));
  const key = e.key.toLowerCase();
  const many = e.shiftKey ? 5 : 1;
  if (n >= 1 && n <= d.board.length) {
    pick(n - 1);
    if (armed) press({ type: 'ruin', id: d.board[n - 1] });
  } else if (key === 'arrowright' || key === 'arrowleft') pick(picked + (key === 'arrowright' ? 1 : -1));
  else if (key === 'arrowup' || key === 'w') press({ type: 'chips', id, n: many });
  else if (key === 'arrowdown' || key === 's') press({ type: 'chips', id, n: -many });
  else if (key === ' ' && !e.repeat) press({ type: 'close', id });
  else if (key === 'r' && d.setup.ruins && !e.repeat) arm(!armed);
  else return;
  e.preventDefault();
}

/** Every move goes through here. */
function press(c: Command): void {
  const d = session.day;
  if (c.type === 'chips' && !d.pos[c.id] && clock.now - (emptied[c.id] ?? -9) < 0.45) return;
  const had = 'id' in c && Boolean(d.pos[c.id]);
  if (!session.director.allows(c) || !apply(d, c)) {
    play('bad');
    if ('id' in c) jolt(c.id);
    return;
  }
  if (c.type === 'chips' && had && !d.pos[c.id]) emptied[c.id] = clock.now;
  if (c.type === 'ruin') arm(false);
  if (c.type === 'feed') {
    play('buy');
    say('oswin', 'He took the chip! He’s *eating* it!', 2.6);
  }
  drain();
}
function jolt(id: StandId): void {
  const e = $(`#col-${id}`);
  e?.classList.remove('jolt');
  void e?.offsetWidth;
  e?.classList.add('jolt');
}

function column(id: StandId): string {
  const s = stand(id);
  const law = session.day.setup.laws[id];
  const rule = ruleFor(session.day, id);
  return `<div class="col" id="col-${id}"><div class="top"><b class="name">${esc(s.short)}</b><b class="pr" id="price-${id}"></b></div>
    <p class="rule ${law ? `law-${law}` : ''}" title="${esc(rule || s.trait)}">${esc(rule || s.trait)}</p>
    <canvas id="chart-${id}"></canvas>
    <div class="clue" id="clue-${id}"></div>
    <div class="odds" id="odds-${id}"><i></i><span></span></div>
    <div class="four"><button class="buy" id="buy-${id}"></button><button class="buy one" id="buy1-${id}"></button><button class="short one" id="short1-${id}"></button><button class="short" id="short-${id}"></button></div>
    <button class="cash" id="cash-${id}" disabled></button>
    <button class="sitting" id="feed-${id}" hidden></button></div>`;
}
function wire(id: StandId): void {
  const down = (sel: string, run: () => void): void => {
    const b = $(sel);
    // Act on press, not release: in a fast market the difference is felt.
    b.onpointerdown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      pick(session.day.board.indexOf(id));
      if (armed) press({ type: 'ruin', id });
      else run();
    };
    b.onclick = (e) => e.detail === 0 && run();
  };
  down(`#buy-${id}`, () => press({ type: 'chips', id, n: 5 }));
  down(`#buy1-${id}`, () => press({ type: 'chips', id, n: 1 }));
  down(`#short1-${id}`, () => press({ type: 'chips', id, n: -1 }));
  down(`#short-${id}`, () => press({ type: 'chips', id, n: -5 }));
  down(`#cash-${id}`, () => press({ type: 'close', id }));
  down(`#feed-${id}`, () => press({ type: 'feed', id }));
  $(`#col-${id}`).onpointerdown = () => {
    pick(session.day.board.indexOf(id));
    if (armed) press({ type: 'ruin', id });
  };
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

function headline(text: string, kind = ''): void {
  const t = $('#tick');
  t.textContent = text;
  t.className = kind;
  t.hidden = false;
  // Along the edge of the desk, where it hides nobody's head.
  t.style.top = `${innerHeight - $('#panel').offsetHeight - t.offsetHeight + 6}px`;
  view.headlineAt = clock.now;
}

/** What each event looks and sounds like. The rules decide that something happened. This decides how it feels. */
function show(e: DayEvent): void {
  const d = session.day;
  switch (e.type) {
    case 'start':
      if (e.mobs) {
        play('run');
        kick(2 + e.mobs * 2);
      }
      if (e.tag && e.tag !== 'lesson') {
        headline(`That’s ${client(e.tag as never).name}’s doing`);
        play('ding');
      }
      if (e.tag) drawJobs();
      view.godT = Math.min(0.75, view.godT + 0.01);
      break;
    case 'go':
      play('tell');
      kick(4);
      break;
    case 'beat':
      happened(e.id, e.what, e.dir);
      break;
    case 'settle': {
      at(e.id).burstAt = e.why === 'burst' ? clock.now : -9;
      if (e.why === 'burst') {
        play('pop');
        kick(14);
        jolt(e.id);
        if (e.id === 'harbour') view.hurt += 0.06;
      }
      if (e.why === 'left') shout(e.id, 'They’ve all left!', -1);
      if (sold?.id === e.id && !sold.told && clock.now - sold.t < 1.8 && sold.dir * e.change < 0 && e.why === 'burst') {
        sold.told = true;
        const s = (clock.now - sold.t).toFixed(1);
        say('mags', `${s} seconds. You had ${s} seconds.`, 3.2);
      }
      break;
    }
    case 'opened':
      play('chip', (e.dir > 0 ? 4 : -4) + Math.min(8, Math.round(chipsOf(d, value(d, e.id)) / 2)));
      jolt(e.id);
      break;
    case 'closed':
      closed(e);
      break;
    case 'ruin':
      play('moan');
      play('clunk');
      kick(16);
      view.godT = Math.min(0.9, view.godT + 0.13);
      view.sabotagedAt = clock.now;
      headline(stand(e.id).ruin, 'down');
      if (d.ruins === 1) say('mags', 'You did that. And it heard you. Tides’ll be bigger tomorrow.', 3.4);
      else say('oswin', 'It’s looking at us. It’s LOOKING at us.', 3);
      break;
    case 'warning':
      warning(e.s);
      break;
    case 'sabotage':
      struck(e.s);
      break;
    case 'sabotageOver':
      if (e.s.who === 'crumb') {
        view.blackT = 0;
        document.body.classList.remove('black');
        headline('Lights are back. Don’t look at the floor');
      }
      if (e.s.who === 'hoshino') {
        view.stareT = 0;
        play('run');
        kick(14);
        headline('It’s gone. Everybody’s changed their mind');
      }
      drawJobs();
      break;
    case 'vaneFooled':
      headline('Vane copied nothing at all. He’s bought two chips’ worth of it, from you');
      play('cash', 6);
      break;
    case 'keith':
      play('knock');
      break;
    case 'lull':
      play('hold');
      break;
    case 'tin':
      flash(0.3);
      play('seat');
      headline('Mags has been in the biscuit tin');
      say('mags', 'Three chips. From the tin. Don’t ask, and don’t do it again.', 4.5);
      break;
    case 'job':
      play(e.job.status === 'kept' ? 'stamp' : 'bad');
      if (e.job.status === 'kept') notes('#jobs', Math.max(2e5, e.job.reward));
      headline(
        `${client(e.job.client).name}: ${e.job.status === 'kept' ? `job done, ${money(e.job.reward)}` : 'promise broken'}`,
        e.job.status === 'kept' ? 'good' : 'down',
      );
      drawJobs();
      break;
    case 'bell':
      lastBell();
      break;
  }
}

function happened(id: StandId, what: string, dir: number): void {
  const quiet = ['tide', 'aboard', 'line'].includes(what);
  if (what === 'aboard') play('chip', 2);
  if (what === 'line') play('chip', dir * 4);
  if (what === 'signed') {
    const pic = PICTURES.find((p) => p.id === session.day.stands.machine.s.pic);
    shout(id, `${pic?.name}. Signed`, 1);
  }
  if (what === 'scribble') session.day.stands.machine.s.went = 'scribble';
  if (quiet || !SHOUT[what]) return;
  shout(id, SHOUT[what], dir);
  const noise: Record<string, string> = {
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
  };
  if (noise[what]) play(noise[what]);
}

function closed(e: Extract<DayEvent, { type: 'closed' }>): void {
  const d = session.day;
  const share = e.gain / d.setup.chip;
  if (e.why === 'you') sold = { id: e.id, t: clock.now, dir: e.dir, price: d.stands[e.id].price, told: false };
  const n = Math.abs(share) < 10 ? share.toFixed(1).replace('.0', '') : String(Math.round(share));
  if (n.replace('-', '') === '0') float(e.id, 'No change', true, 'flat');
  else float(e.id, `${share >= 0 ? '+' : '−'}${n.replace('-', '')} chips`, share >= 0);
  if (e.gain > 0) {
    // Good news is only ever played for real profit, and it gets louder with the size of it.
    play('cash', clamp(Math.floor(share * 1.4), 0, 14));
    notes(`#col-${e.id}`, e.gain * 1.4);
    if (share > 6) {
      play('jack');
      flash(0.5);
      kick(26);
      rain(Math.round(clamp(share * 4, 20, 90)));
      say(
        'oswin',
        share > 15 ? 'THAT’S ALL THE CHIPS! THAT’S ALL OF THEM!' : 'I’ve dropped my candle! I don’t even mind!',
        3,
      );
    } else if (share > 2 && Math.random() < 0.5) say('mags', GOOD[Math.floor(Math.random() * GOOD.length)], 2.4);
  } else if (e.why !== 'you' && share < -0.5) {
    // A loss is silence. Everything stops for a moment, so you can hear it.
    hushed = clock.now + 1.3;
    flash(0.14);
    if (e.why === 'wiped') say('mags', 'That’s gone, then.', 2.4);
    else if (Math.random() < 0.5) after(1.1, () => say('mags', BAD[Math.floor(Math.random() * BAD.length)], 2.4));
  } else play('clunk');
}

/* ---------- somebody you let down ---------- */

function warning(s: Sabotage): void {
  const c = client(s.who);
  headline(`${c.sabotage}${s.target && s.who === 'thrupp' ? `: ${stand(s.target).short}` : ''}`, 'warn');
  play(
    s.who === 'thrupp'
      ? 'shell'
      : s.who === 'hoshino'
        ? 'moan'
        : s.who === 'pellow'
          ? 'knock'
          : s.who === 'pip'
            ? 'ding'
            : 'out',
  );
  if (s.who === 'crumb')
    for (let i = 0; i < 5; i++) after(s.warn - 3 + i * 0.6, () => ((view.black = i % 2 ? 0.7 : 0.3), play('out')));
  drawJobs();
}
function struck(s: Sabotage): void {
  switch (s.who) {
    case 'thrupp':
      play('boom');
      kick(60);
      flash(0.9);
      headline('Direct hit. Colonel Thrupp has reported a victory', 'down');
      break;
    case 'pip':
      play('ring');
      headline('FREE LEMONADE. Every stall has emptied', 'down');
      break;
    case 'vane':
      play('clunk');
      if (s.target) headline(`Vane has dumped ${stand(s.target).short}`, 'down');
      break;
    case 'pellow':
      play('thud');
      if (s.target) headline(`The man from room six has sat down at ${stand(s.target).short}`, 'down');
      break;
    case 'crumb':
      view.blackT = 1;
      document.body.classList.add('black');
      headline('The candles have gone. Play by shape', 'down');
      break;
    case 'hoshino':
      view.stareT = 1;
      headline('Act natural', 'warn');
      break;
  }
  drawJobs();
}

/* ---------- words that fly off a stall ---------- */

function float(id: StandId, text: string, good: boolean, kind = ''): void {
  const r = $(`#col-${id}`)?.getBoundingClientRect();
  if (!r) return;
  const e = document.createElement('div');
  e.className = `float ${good ? '' : 'bad'} ${kind}`;
  e.textContent = text;
  $('#game').append(e);
  const half = e.offsetWidth * 0.64 + 4;
  e.style.left = `${clamp(r.left + r.width / 2, half, innerWidth - half)}px`;
  // Over the stall, not over the writing.
  e.style.top = `${$('#panel').getBoundingClientRect().top - (kind ? 46 : 8)}px`;
  after(kind ? 1.6 : 1.3, () => e.remove());
}
const shout = (id: StandId, text: string, dir: number): void => float(id, text, dir >= 0, dir ? 'shout' : 'shout flat');

/** Gamblers remember what got away. Oswin does too, but only once a day. */
let missed = 0;
function whatYouMissed(): void {
  if (!sold || sold.told || missed === session.campaign.day) return;
  const s = session.day.stands[sold.id];
  if (s.phase !== 'live' || sold.dir < 0 || s.price < sold.price * 1.5) return;
  sold.told = true;
  missed = session.campaign.day;
  say('oswin', 'It’s still going up. Don’t look. Oh, don’t LOOK.', 3);
}

function lastBell(): void {
  setRoar(0);
  play('bell');
  hushAll();
  $('#tick').hidden = true;
  document.body.classList.remove('black');
  view.blackT = view.stareT = 0;
  view.tea = true;
  removeEventListener('keydown', onKey);
  headline('That’s the bell');
  drawJobs();
  after(1.9, () => go(count));
}

/* ---------- drawing the columns ---------- */

function text(sel: string, t: string): void {
  const e = $(sel);
  if (e && e.textContent !== t) e.textContent = t;
}

function drawColumn(id: StandId): void {
  const d = session.day;
  const s = d.stands[id];
  const p = d.pos[id];
  const col = $(`#col-${id}`);
  const t = tell(d, id);
  const blind = hidden(d, id);
  const dark = isDark(d);
  const shut = !open(d, id);

  const falling = s.chart.length > 8 && s.price < s.chart[s.chart.length - 8] * 0.995;
  const climbing = s.chart.length > 8 && s.price > s.chart[s.chart.length - 8] * 1.005;
  const price = $(`#price-${id}`);
  text(`#price-${id}`, blind ? '??p' : `${s.price.toFixed(0)}p`);
  price.style.color = blind ? COLOUR.quiet : falling ? COLOUR.down : climbing ? COLOUR.up : COLOUR.flat;
  drawChart($<HTMLCanvasElement>(`#chart-${id}`), d, id, blind);

  text(
    `#clue-${id}`,
    dark
      ? 'Too dark to read'
      : staring(d)
        ? 'Holding its breath'
        : t.clue.replace(/looking at (\w+)$/, (_, w) => `looking at ${stand(w as StandId)?.short ?? w}`),
  );
  $(`#clue-${id}`).classList.toggle('hot', Boolean(t.hot) && !dark);
  const odds = $(`#odds-${id}`);
  odds.style.setProperty('--r', String(dark ? 0 : t.strain));
  text(`#odds-${id} span`, dark ? '' : staring(d) ? 'Turns when it looks away' : t.odds);
  col.dataset.phase = s.phase;
  col.dataset.dir = String(p?.dir ?? 0);

  // Four buttons, and what each would do right now.
  const n = (b: string, label: string, what: string, off: boolean): void => {
    const e = $<HTMLButtonElement>(`#${b}-${id}`);
    const html = `${label}<small>${what}</small>`;
    if (e.dataset.h !== html) e.innerHTML = e.dataset.h = html;
    e.disabled = off;
  };
  const broke = d.cash < d.setup.chip * 0.2;
  const up = 'Buy';
  const down = p?.dir === 1 ? 'Sell' : 'Short';
  // What you'd pay for this many, right now. Five at once costs more than five ones.
  const at = (word: string, many: number): string =>
    blind ? word : `<i>${word}</i> ${priceFor(d, id, many).toFixed(0)}p`;
  n('buy', '▲5', at(up, 5), shut || (broke && p?.dir !== -1));
  n('buy1', '▲1', at(up, 1), shut || (broke && p?.dir !== -1));
  n('short1', '▼1', at(down, -1), shut || (broke && p?.dir !== 1));
  n('short', '▼5', at(down, -5), shut || (broke && p?.dir !== 1));

  const cash = $<HTMLButtonElement>(`#cash-${id}`);
  const g = p ? chipsOf(d, takeHome(d, id) - p.stake) : 0;
  const risk = p ? chipsOf(d, ifItGoes(d, id)) : 0;
  const signed = (v: number): string => {
    const n = Math.abs(v) < 9.95 ? Math.abs(v).toFixed(1).replace('.0', '') : String(Math.round(Math.abs(v)));
    return n === '0' ? n : `${v < 0 ? '−' : '+'}${n}`;
  };
  const html = p
    ? `Cash out ${dark ? '?' : signed(g)}<small>${dark ? '' : `If it goes now: about ${signed(risk)}`}</small>`
    : 'No chips here';
  if (cash.dataset.h !== html) cash.innerHTML = cash.dataset.h = html;
  cash.disabled = !p || shut;
  // In the dark, not even the colour tells you.
  cash.classList.toggle('good', Boolean(p) && g > 0.05 && !dark);
  cash.classList.toggle('bad', Boolean(p) && g < -0.05 && !dark);

  const feed = $(`#feed-${id}`);
  feed.hidden = !shut;
  if (shut)
    text(
      `#feed-${id}`,
      s.shutBy === 'man'
        ? `He’s just sitting there. Give him a chip? (${Math.ceil(s.shut - d.t)}s)`
        : `Wet paint. Opens in ${Math.ceil(s.shut - d.t)}s`,
    );
}

/** The price. The Machine's is a drawing, so it gets the whole page and starts again each time. */
function drawChart(cv: HTMLCanvasElement, d: Day, id: StandId, blind: boolean): void {
  const r = devicePixelRatio || 1;
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  if (!w) return;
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
  const all = p ? [...values, p.entry] : values;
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
    c.moveTo(0, Y(p.entry));
    c.lineTo(w, Y(p.entry));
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

/* ---------- the strip above the stalls: what you promised, what you know, and who's coming ---------- */

function drawJobs(): void {
  const d = session.day;
  const jobs = d.jobs.map(
    (j) =>
      `<div class="job ${j.status}"><span>${esc(client(j.client).name)}</span><b>${j.status === 'kept' ? `Done, ${money(j.reward)}` : j.status === 'broken' ? 'Broken' : esc(inShort(j))}</b></div>`,
  );
  // Something they told you goes away once it has happened.
  const tips = session.promises
    .filter((p) => p.helped && d.plans.some((x) => x.tag === p.client))
    .map((p) => `<div class="job tipoff"><span>${esc(p.visit.help.note)}</span></div>`);
  const coming = d.sabotage
    .filter((s) => s.stage !== 'over')
    .map(
      (s) =>
        `<div class="job coming" title="${esc(client(s.who).sabotage)}"><span>${COMING[s.who]}</span><b>${s.stage === 'on' ? 'now' : `at about ${Math.round(s.at / 5) * 5}s`}</b></div>`,
    );
  $('#jobs').innerHTML = d.phase === 'market' ? [...coming, ...jobs, ...tips].join('') : jobs.join('');
}
