import { $, calm, clamp, esc, money } from '../ui/dom';
import { click, drawTopBar, overlay, panel, unpinAll } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play, setRoar } from '../ui/audio';
import { burst as notes, rain } from '../ui/money-rain';
import { hush, hushAll, say } from '../ui/talk';
import { GOOSE, LEVER } from '../ui/drawings';
import { flash, kick, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import {
  TICK,
  apply,
  gain,
  gooseOn,
  on,
  risk,
  running,
  step,
  worth,
  type Command,
  type DayEvent,
  type Incident,
} from '../sim/day';
import { COVER, INCIDENTS, stand, type StandId } from '../sim/content';
import { aftermath } from './aftermath';
import { lever } from './lever';
import { pullHandle } from './pull-handle';

const BETS = [
  ['Nibble', '10%'],
  ['Fistful', '25%'],
  ['Far too much', '50%'],
];
/** The risk at which a seller's head is as big as it gets. */
const FULL = 0.2;
const COLOUR = { up: '#e9e0c8', down: '#f2483f', quiet: '#857d6f' };

const REROUTE = [
  'Please hold. You are important to somebody.',
  'Trying Grimsby…',
  'Grimsby is also on fire.',
  'Trying a man called Keith…',
  'Keith is putting his shoes on.',
  'Keith has the prices. He’s reading them out to his wife.',
  'Connecting you to Keith’s wife…',
];
const ADS = [
  ['Has YOUR exchange exploded?', 'You could be owed up to <b>some money</b>.'],
  [
    'Explosion cover',
    `Pays <b>${money(COVER.pays)}</b> if the boiler goes in the next ${COVER.seconds} seconds. No reason.`,
  ],
  ['Were you mis-sold a god?', 'Millions were. Call now, kneeling.'],
  ['Hot single premiums in your area', 'They want to <b>renew</b>.'],
  ['You have won 1 (one) policy', 'Click anywhere to refuse. There is nowhere.'],
  ['Pre-existing doom?', 'We say <b>maybe</b> when others say <b>run</b>.'],
];
const WARN: Record<Incident['kind'], string> = {
  explosion: 'The boiler is making a face',
  blackout: 'The candles don’t like it',
  goose: 'Honking, getting closer',
  stare: 'Something is coming to the window',
  ads: 'Your screen feels warm',
};
const GOOD = ['Lovely. Awful, but lovely.', 'Someone’s worst day. Nice work.', 'I’ll put the kettle on gold.'];
const BAD = ['Wrong way, love.', 'That’s somebody’s rent. Ours.', 'We’ll have the cheap biscuits, then.'];

let unspent = 0;
let lastBeat = 0;
let lastRise = 0;
let bet = 1;
let armed = false;
let picked = 0;
let lastPress: Record<string, number> = {};
/** The last thing you sold, so Mags can tell you what you missed. */
let sold: { id: StandId; t: number; price: number; told: boolean } | null = null;

export const pit: Scene = {
  name: 'pit',
  enter() {
    const d = session.day;
    view.stage = 'market';
    unspent = lastBeat = lastRise = 0;
    armed = false;
    sold = null;
    lastPress = {};
    overlay('');
    hushAll();
    unpinAll();
    play('bell');
    kick(8);
    view.pit = d.board.map((id) => ({
      id,
      name: stand(id).short,
      mood: 'calm',
      strain: 0,
      at: innerWidth / 2,
      burstAt: -9,
      mine: 0,
    }));
    panel(`<div id="jobs"></div><div id="cols" style="--n:${d.board.length}">${d.board.map(column).join('')}</div>
      <div id="tools"><span class="label">Bet</span>${BETS.map(([n, p], i) => `<button class="bet" id="bet-${i}">${n}<small>${p}</small></button>`).join('')}
      ${d.setup.ruins ? '<button class="bet ruin" id="ruin"></button>' : ''}<span id="keys">1 to ${d.board.length} pick, ↑ buy, ↓ short, space cash in${d.setup.ruins ? ', R ruin' : ''}</span></div>`);
    BETS.forEach((_, i) => click(`#bet-${i}`, () => setBet(i)));
    setBet(bet);
    if (d.setup.ruins) click('#ruin', () => arm(!armed));
    d.board.forEach(wire);
    arm(false);
    pick(0);
    drawJobs();
    addEventListener('keydown', onKey);
    direct([]);
  },
  update(dt) {
    const d = session.day;
    if (d.phase !== 'market') return drawTopBar('');
    const frozen = Boolean(session.director.blocked);
    unspent += frozen ? 0 : dt;
    while (unspent >= TICK && d.phase === 'market' && !session.director.blocked) {
      unspent -= TICK;
      step(d);
      drain();
    }
    if (d.phase !== 'market') return;
    const left = d.setup.seconds - d.t;
    drawTopBar(`${Math.ceil(left)}s`);
    d.board.forEach(drawColumn);
    const hot = Math.max(0, ...d.board.map((id) => strain(id)));
    const busy = d.board.filter((id) => d.stands[id].mood !== 'calm').length / d.board.length;
    setRoar(frozen || on(d, 'stare') ? 0.04 : on(d, 'explosion') ? 0.1 : 0.16 + busy * 0.3 + hot * 0.5);
    const gap = left < 10 ? 0.25 : 0.62 - hot * 0.26;
    if (!frozen && !on(d, 'stare') && clock.now - lastBeat > gap) {
      lastBeat = clock.now;
      play('tick');
    }
    // While you're riding something, you can hear how high you are.
    const ride = d.board
      .filter((id) => d.pos[id] && running(d.stands[id]) === d.pos[id].dir)
      .sort((a, b) => gain(d, b) - gain(d, a))[0];
    if (ride && !frozen && clock.now - lastRise > 0.34 - strain(ride) * 0.2) {
      lastRise = clock.now;
      play('rise', clamp(Math.round((gain(d, ride) / d.pos[ride].stake) * 8), -6, 30));
    }
    whatYouMissed();
  },
  exit() {
    removeEventListener('keydown', onKey);
    setRoar(0);
    $('#tick').hidden = true;
    $('#cols')?.classList.remove('boom');
    document.body.classList.remove('black');
    view.holding = false;
    view.pull = view.blackT = view.stareT = 0;
    view.pit = [];
  },
};

const strain = (id: StandId): number => {
  const s = session.day.stands[id];
  const age = session.day.t - s.since;
  // While the tutorial holds a run open the risk is truly nought, but the head still has to swell.
  if (running(s) && age < s.safe) return clamp(age / s.safe) * 0.9;
  return clamp(risk(session.day, id) / FULL);
};

/* ---------- controls ---------- */

function setBet(i: number): void {
  bet = i;
  BETS.forEach((_, j) => $(`#bet-${j}`).setAttribute('aria-pressed', String(i === j)));
}
function arm(yes: boolean): void {
  const d = session.day;
  const left = d.setup.ruins - d.ruins;
  armed = yes && left > 0;
  $('#cols')?.classList.toggle('armed', armed);
  const b = $<HTMLButtonElement>('#ruin');
  if (!b) return;
  b.innerHTML = armed
    ? 'Ruin which?<small>Pick one</small>'
    : `Ruin something<small>${left ? `${left} left` : 'No more favours'}</small>`;
  b.disabled = !left;
  b.setAttribute('aria-pressed', String(armed));
}
function pick(i: number): void {
  picked = clamp(i, 0, session.day.board.length - 1);
  session.day.board.forEach((id, j) => $(`#col-${id}`).classList.toggle('picked', j === picked));
}
function onKey(e: KeyboardEvent): void {
  const d = session.day;
  if (e.repeat || d.phase !== 'market') return;
  const id = d.board[picked];
  const n = Number(e.key);
  const key = e.key.toLowerCase();
  if (n >= 1 && n <= d.board.length) {
    pick(n - 1);
    if (armed) press({ type: 'ruin', id: d.board[n - 1] });
  } else if (key === 'arrowright' || key === 'arrowleft') pick(picked + (key === 'arrowright' ? 1 : -1));
  else if (key === 'arrowup' || key === 'w') press(gooseOn(d, id) ? { type: 'shoo', id } : { type: 'buy', id, bet });
  else if (key === 'arrowdown' || key === 's') press({ type: 'short', id, bet });
  else if (key === ' ') press({ type: 'close', id });
  else if (key === 'r' && d.setup.ruins) arm(!armed);
  else if (key === 'q') setBet((bet + 1) % BETS.length);
  else return;
  e.preventDefault();
}

/** Every move goes through here. A second press on the same stand within a quarter of a second is a slip, not a decision. */
function press(c: Command): void {
  const d = session.day;
  if ('id' in c && c.type !== 'shoo') {
    if (clock.now - (lastPress[c.id] ?? -9) < 0.25) return;
    lastPress[c.id] = clock.now;
  }
  if (!session.director.allows(c) || !apply(d, c)) {
    play('bad');
    if ('id' in c) jolt(c.id);
    return;
  }
  if (c.type === 'ruin') arm(false);
  if (c.type === 'shoo') {
    play('honk');
    jolt(c.id);
  }
  if (c.type === 'takeCover') say('oswin', 'We’ve bought insurance! For a boiler! Why?', 3);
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
  return `<div class="col" id="col-${id}"><div class="top"><b class="pr" id="price-${id}"></b><small class="trait">${esc(s.trait)}</small></div>
    <canvas id="chart-${id}"></canvas>
    <div class="odds" id="odds-${id}"><i></i><span></span></div>
    <button class="cash" id="cash-${id}" disabled></button>
    <div class="pair"><button class="buy" id="buy-${id}"></button><button class="short" id="short-${id}"></button></div>
    <button class="goose" id="goose-${id}" hidden></button><div class="ads" id="ads-${id}"></div></div>`;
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
  down(`#buy-${id}`, () => press({ type: 'buy', id, bet }));
  down(`#short-${id}`, () => press({ type: 'short', id, bet }));
  down(`#cash-${id}`, () => press({ type: 'close', id }));
  down(`#goose-${id}`, () => press({ type: 'shoo', id }));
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
  const now_ = session.director.feed(session.day, events);
  const now = session.director.blocked;
  if (was && !now) was.lines.forEach((l) => hush(l.who));
  for (const b of now_) for (const l of b.lines) say(l.who, l.text, l.seconds ?? 4);
  document.querySelectorAll('.teach').forEach((e) => e.classList.remove('teach'));
  if (now?.until) {
    $(`#${now.until.do === 'close' ? 'cash' : now.until.do}-${now.until.id}`)?.classList.add('teach');
    pick(session.day.board.indexOf(now.until.id));
  }
}

const at = (id: StandId) => view.pit.find((p) => p.id === id)!;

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
    case 'rush':
      play('run');
      headline(e.headline, e.dir < 0 ? 'down' : '');
      kick(4);
      view.godT = Math.min(0.75, view.godT + 0.012);
      break;
    case 'run':
      play(e.dir > 0 ? 'tell' : 'knock');
      kick(6);
      break;
    case 'burst': {
      at(e.id).burstAt = clock.now;
      play(e.dir > 0 ? 'pop' : 'knock');
      kick(e.dir > 0 ? 18 : 8);
      jolt(e.id);
      if (e.id === 'harbour') view.hurt += 0.06;
      const p = d.pos[e.id];
      if (p && p.dir === e.dir) {
        flash(0.25);
        float(e.id, e.dir > 0 ? 'POP' : 'SAVED', false);
        if (Math.random() < 0.6) say('mags', BAD[Math.floor(Math.random() * BAD.length)], 2.4);
      } else if (sold?.id === e.id && clock.now - sold.t < 1.6 && !sold.told) {
        sold.told = true;
        say(
          'mags',
          `${(clock.now - sold.t).toFixed(1)} seconds. You had ${(clock.now - sold.t).toFixed(1)} seconds.`,
          3.2,
        );
      }
      break;
    }
    case 'opened':
      play('buy');
      jolt(e.id);
      float(e.id, `${e.added ? 'More! ' : ''}${money(e.stake)}`, true);
      break;
    case 'closed': {
      sold = e.wiped ? null : { id: e.id, t: clock.now, price: d.stands[e.id].price, told: false };
      const share = e.gain / d.setup.cash;
      float(e.id, `${e.gain >= 0 ? '+' : ''}${money(e.gain)}`, e.gain >= 0);
      if (e.gain > 0) {
        play('cash', clamp(Math.floor(share * 20), 0, 12));
        notes(`#col-${e.id}`, e.gain * 1.4);
        if (share > 0.5) {
          play('jack');
          flash(0.5);
          kick(26);
          rain(Math.round(clamp(share * 40, 20, 80)));
          say(
            'oswin',
            share > 1.2
              ? 'THAT’S ALL THE MONEY! THAT’S ALL OF IT!'
              : `Times ${e.times.toFixed(1)}! I’ve dropped my candle!`,
            3,
          );
        } else if (share > 0.15 && Math.random() < 0.5) say('mags', GOOD[Math.floor(Math.random() * GOOD.length)], 2.4);
      } else {
        play(e.wiped ? 'clunk' : 'bad');
        if (e.wiped) {
          kick(22);
          say('mags', 'That’s gone, then.', 2.4);
        }
      }
      break;
    }
    case 'ruin':
      play('moan');
      play('clunk');
      kick(16);
      view.godT = Math.min(0.9, view.godT + 0.13);
      view.sabotagedAt = clock.now;
      headline(stand(e.id).ruin, 'down');
      say(
        d.ruins === 1 ? 'mags' : 'oswin',
        d.ruins === 1 ? 'You did that. And it heard you. Sea’s up a metre.' : 'It’s looking at us. It’s LOOKING at us.',
        3.2,
      );
      break;
    case 'warning':
      headline(WARN[e.incident.kind], 'warn');
      if (e.incident.kind === 'explosion')
        for (let i = 0; i < 4; i++)
          after(i, () => (play('rattle'), kick(6 + i * 4), headline(`The boiler is making a face. ${4 - i}`, 'warn')));
      else if (e.incident.kind === 'goose') play('honk');
      else if (e.incident.kind === 'stare') play('moan');
      else play('out');
      if (e.incident.kind === 'blackout')
        for (let i = 0; i < 5; i++) after(i * 0.6, () => ((view.black = i % 2 ? 0.7 : 0.3), play('out')));
      break;
    case 'incident':
      began(e.incident);
      break;
    case 'incidentOver':
      if (e.incident.kind === 'explosion') {
        $('#reroute')?.remove();
        play('bell');
        headline('You’re through to Keith. Trading resumes');
      }
      if (e.incident.kind === 'blackout') {
        view.blackT = 0;
        document.body.classList.remove('black');
      }
      if (e.incident.kind === 'stare') {
        view.stareT = 0;
        play('run');
        kick(14);
        headline('It’s gone. Everybody’s changed their mind');
      }
      if (e.incident.kind === 'goose') {
        $(`#goose-${e.incident.stand}`).hidden = true;
        play('honk');
      }
      break;
    case 'ad':
      play('ding');
      drawAds();
      break;
    case 'covered':
      after(0.9, () => {
        play('jack');
        rain(50);
        say('oswin', `It PAID! ${money(e.pays)}! We were insured!`, 4);
      });
      break;
    case 'job':
      play(e.job.status === 'kept' ? 'seat' : 'bad');
      if (e.job.status === 'kept') notes('#jobs', Math.max(2e5, e.job.reward));
      drawJobs();
      break;
    case 'bell':
      lastCall();
      break;
  }
}

function began(i: Incident): void {
  switch (i.kind) {
    case 'explosion': {
      play('boom');
      kick(60);
      flash(1);
      view.smoke = 1;
      drawAds();
      const box = document.createElement('div');
      box.id = 'reroute';
      box.innerHTML = `<h2>The exchange has exploded</h2><p id="hold"></p><div id="bar"><i></i></div><small>You can’t trade. Your bets are still out there.</small>`;
      $('#panel').append(box);
      REROUTE.forEach((line, n) =>
        after(n * 1.35, () => {
          if ($('#hold')) $('#hold').textContent = line;
          play('hold');
        }),
      );
      say('mags', session.day.ads.length ? 'Nobody touch anything that’s on fire.' : 'I’ve still got the kettle.', 3);
      break;
    }
    case 'blackout':
      view.blackT = 1;
      document.body.classList.add('black');
      break;
    case 'stare':
      view.stareT = 1;
      headline('Act natural', 'warn');
      break;
    case 'goose': {
      const g = $(`#goose-${i.stand}`);
      g.innerHTML = `${GOOSE}<span>Shoo</span>`;
      g.hidden = false;
      play('honk');
      break;
    }
    case 'ads':
      break;
  }
}

function drawAds(): void {
  const d = session.day;
  for (const id of d.board) {
    const ad = d.ads.find((a) => a.stand === id);
    const box = $(`#ads-${id}`);
    if (!ad) {
      box.innerHTML = '';
      continue;
    }
    if (box.dataset.n === String(ad.n) && box.innerHTML) continue;
    box.dataset.n = String(ad.n);
    const [title, text] = ad.cover ? ADS[1] : (ADS[ad.n === 1 ? 0 : 1 + (ad.n % (ADS.length - 1)) || 2] ?? ADS[2]);
    box.innerHTML = `<div class="ad" style="rotate:${((ad.n * 37) % 7) - 3}deg"><button class="x" aria-label="Close advert">×</button><strong>${title}</strong><p>${text}</p>${ad.cover ? `<button class="take">Buy it, ${money(COVER.cost)}</button>` : ''}</div>`;
    const tap = (sel: string, c: Command) => {
      const b = box.querySelector<HTMLElement>(sel);
      if (b)
        b.onpointerdown = (e) => {
          e.preventDefault();
          e.stopPropagation();
          press(c);
          drawAds();
        };
    };
    tap('.x', { type: 'closeAd', n: ad.n });
    tap('.take', { type: 'takeCover', n: ad.n });
  }
}

/** A number that flies off a stand. */
function float(id: StandId, text: string, good: boolean): void {
  const r = $(`#col-${id}`)?.getBoundingClientRect();
  if (!r) return;
  const e = document.createElement('div');
  e.className = `float ${good ? '' : 'bad'}`;
  e.textContent = text;
  e.style.left = `${r.left + r.width / 2}px`;
  e.style.top = `${r.top - 10}px`;
  $('#game').append(e);
  after(1.3, () => e.remove());
}

/** Gamblers remember what got away. So does Mags. */
function whatYouMissed(): void {
  if (!sold || sold.told) return;
  const s = session.day.stands[sold.id];
  if (s.mood !== 'bubble') return;
  if (s.price > sold.price * 1.5) {
    sold.told = true;
    say('oswin', 'It’s still going up. Don’t look. Oh, don’t LOOK.', 3);
  }
}

function lastCall(): void {
  const d = session.day;
  view.stage = 'last';
  setRoar(0);
  play('bell');
  hushAll();
  $('#tick').hidden = true;
  document.body.classList.remove('black');
  view.blackT = view.stareT = 0;
  removeEventListener('keydown', onKey);
  const all = money(worth(d));
  say(
    'mags',
    session.campaign?.day === 1
      ? 'That’s the bell. Go home. Or there’s that lever. It’s everything on one bet, and the odds are honest.'
      : 'That’s the bell. Go home, or pull that thing.',
    60,
  );
  panel(`<div id="jobs"></div><div id="mk"><div><h2 id="last">One bet left: will the sea get over the wall tonight?</h2><p>Hold the lever to put all ${all} on it.</p>
    <div class="row"><button class="go q" id="home">Go home with ${all}</button></div></div><button id="lever" aria-label="All in lever. Hold to pull.">${LEVER}</button></div>`);
  $<HTMLButtonElement>('#lever').disabled = worth(d) <= 0;
  drawJobs();
  pullHandle(() => {
    if (!apply(d, { type: 'pull' })) return;
    d.events.length = 0;
    play('clunk');
    kick(34);
    flash(0.8);
    go(lever);
  });
  click('#home', () => {
    apply(d, { type: 'goHome' });
    go(aftermath);
  });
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
  const box = col.getBoundingClientRect();
  Object.assign(at(id), { mood: s.mood, strain: strain(id), at: box.left + box.width / 2, mine: p?.dir ?? 0 });
  const blind = stand(id).hidden && !p;
  const dark = Boolean(on(d, 'blackout'));
  const shut = Boolean(on(d, 'explosion')) || gooseOn(d, id);

  const price = $(`#price-${id}`);
  text(`#price-${id}`, blind || dark ? '??p' : `${s.price.toFixed(0)}p`);
  price.style.color = blind || dark ? COLOUR.quiet : running(s) < 0 || s.mood === 'leaving' ? COLOUR.down : COLOUR.up;
  price.style.transform = calm ? '' : `scale(${1 + strain(id) * 0.35})`;
  drawChart($<HTMLCanvasElement>(`#chart-${id}`), blind || dark ? null : s.chart, running(s), p ? p.entry : null);

  const r = risk(d, id);
  const odds = $(`#odds-${id}`);
  odds.style.setProperty('--r', String(strain(id)));
  text(
    `#odds-${id} span`,
    dark
      ? ''
      : s.mood === 'gathering'
        ? 'They’re running in!'
        : s.mood === 'leaving'
          ? 'They’re running out!'
          : s.mood === 'dazed'
            ? 'Dazed'
            : running(s) && d.t - s.since < s.safe
              ? running(s) > 0
                ? 'Swelling…'
                : 'Falling…'
              : running(s)
                ? `${running(s) > 0 ? 'Bursts' : 'Bounces'}: ${Math.round(r * 100)}% a second`
                : 'Quiet',
  );
  col.dataset.mood = s.mood;

  const cash = $<HTMLButtonElement>(`#cash-${id}`);
  const g = p ? gain(d, id) : 0;
  text(`#cash-${id}`, p ? `${g >= 0 ? 'Cash in +' : 'Get out '}${money(g)}` : 'No bet');
  cash.disabled = !p || shut;
  cash.classList.toggle('good', Boolean(p) && g >= 0);
  cash.classList.toggle('bad', Boolean(p) && g < 0);
  const buy = $<HTMLButtonElement>(`#buy-${id}`);
  const short = $<HTMLButtonElement>(`#short-${id}`);
  text(`#buy-${id}`, p?.dir === 1 ? 'More' : 'Buy');
  text(`#short-${id}`, p?.dir === -1 ? 'More' : 'Short');
  buy.disabled = shut || p?.dir === -1;
  short.disabled = shut || p?.dir === 1 || !stand(id).canShort;
}

function drawChart(cv: HTMLCanvasElement, values: number[] | null, dir: number, entry: number | null): void {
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
  if (!values) {
    c.strokeStyle = '#4a4540';
    c.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      for (let q = 0; q <= w; q += 8)
        c.lineTo(q, h * (0.24 + i * 0.18) + Math.sin(q * 0.04 + clock.now * 1.4 + i * 2) * h * 0.07);
      c.stroke();
    }
    return;
  }
  const all = entry ? [...values, entry] : values;
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const span = Math.max(hi - lo, hi * 0.09);
  const Y = (v: number) => h / 2 - ((v - (hi + lo) / 2) / span) * (h - 12);
  const X = (i: number) => (i / 109) * (w - 8);
  if (entry) {
    c.strokeStyle = '#857d6f';
    c.lineWidth = 1.5;
    c.setLineDash([4, 5]);
    c.beginPath();
    c.moveTo(0, Y(entry));
    c.lineTo(w, Y(entry));
    c.stroke();
    c.setLineDash([]);
  }
  const last = values[values.length - 1];
  c.strokeStyle = c.fillStyle = dir < 0 ? COLOUR.down : COLOUR.up;
  c.lineWidth = dir ? 4 : 2.5;
  c.lineJoin = 'round';
  c.beginPath();
  values.forEach((v, i) => c.lineTo(X(i), Y(v)));
  c.stroke();
  c.beginPath();
  c.arc(X(values.length - 1), Y(last), dir ? 6 : 4, 0, 7);
  c.fill();
}

/* ---------- promises ---------- */

function drawJobs(): void {
  const tips = session.promises
    .filter((p) => p.answer === 'collude')
    .map((p) => `<div class="job tipoff"><span>${esc(p.pitch.collude!.note)}</span></div>`);
  $('#jobs').innerHTML = session.day.jobs
    .map(
      (j) =>
        `<div class="job ${j.status}"><span>${esc(j.title)}</span><b>${j.status === 'kept' ? `Kept${j.reward ? `, +${money(j.reward)}` : ''}` : j.status === 'broken' ? 'Broken' : goal(j)}</b></div>`,
    )
    .concat(session.day.phase === 'market' ? tips : [])
    .join('');
}
function goal(j: (typeof session.day.jobs)[number]): string {
  const n = j.target ? stand(j.target).short : '';
  return {
    below: `${n} under ${j.goal}p at the bell`,
    above: `${n} at ${j.goal}p+ at the bell`,
    cashIn: `make ${money(j.goal)} on ${n}`,
    avoid: `never touch ${n}`,
    inBurst: `hold ${n} when it bursts`,
    lose: `lose ${money(j.goal)} in one go`,
  }[j.kind];
}

export const incidentLength = INCIDENTS.explosion.lasts;
