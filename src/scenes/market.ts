import { $, calm, clamp, esc, money } from '../ui/dom';
import { click, drawTopBar, panel } from '../ui/chrome';
import { clock } from '../ui/clock';
import { play } from '../ui/audio';
import { burst } from '../ui/money-rain';
import { hush, hushAll, say } from '../ui/talk';
import { LEVER } from '../ui/drawings';
import { flash, kick, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import { TICK, apply, fedBy, gain, step, worth, type Command, type DayEvent } from '../sim/day';
import { TUNING, tradeable, type TradeableId } from '../sim/content';
import { aftermath } from './aftermath';
import { lever } from './lever';
import { pullHandle } from './pull-handle';

const REMARKS = {
  good: ['Good. Awful, but good.', 'Someone’s worst day. Nice work.', 'Don’t fall in love with it.'],
  bad: ['Wrong way, love.', 'Get out of that. Now.', 'That’s somebody’s rent. Ours.'],
};
let unspent = 0;
let lastBeat = 0;

export const market: Scene = {
  name: 'market',
  enter() {
    view.stage = 'market';
    unspent = lastBeat = 0;
    play('bell');
    kick(8);
    const d = session.day;
    panel(`<div id="jobs"></div><div id="mk"><div id="cards" style="--n:${d.board.length}">${d.board.map(cardHtml).join('')}</div>
      <button id="lever" aria-label="All in lever. Hold to pull." disabled>${LEVER}</button></div>`);
    d.board.forEach(drawButtons);
    drawJobs();
    pullHandle(pull);
    direct([]);
  },
  update(dt) {
    const d = session.day;
    if (d.phase === 'market') {
      const speed = session.director.blocked ? 0 : view.holding ? 0.3 : 1;
      unspent += dt * speed;
      while (unspent >= TICK && d.phase === 'market' && !session.director.blocked) {
        unspent -= TICK;
        step(d);
        drain();
      }
      const left = d.setup.seconds - d.t;
      const gap = left < 10 ? 0.28 : left < 28 ? 0.42 : 0.6;
      if (speed && clock.now - lastBeat > gap / speed) {
        lastBeat = clock.now;
        play('tick');
      }
    }
    drawTopBar(d.phase === 'market' ? d.setup.seconds - d.t : null);
    if (d.phase === 'market') d.board.forEach(drawCard);
  },
  exit() {
    $('#tick').hidden = true;
    view.holding = false;
    view.pull = 0;
  },
};

/** Every click goes through here, so the tutorial can refuse it and one place turns events into sights and sounds. */
function act(c: Command): void {
  if (!session.director.allows(c)) return play('bad');
  if (apply(session.day, c)) drain();
  else play('bad');
}

function drain(): void {
  const events = session.day.events.splice(0);
  for (const e of events) show(e);
  direct(events);
}

function direct(events: DayEvent[]): void {
  const was = session.director.blocked;
  for (const b of session.director.feed(session.day, events))
    for (const l of b.lines) say(l.who, l.text, l.seconds ?? 4);
  const now = session.director.blocked;
  if (was && !now) was.lines.forEach((l) => hush(l.who));
  document.querySelectorAll('.teach').forEach((e) => e.classList.remove('teach'));
  if (now?.until) $(`#${now.until.do === 'close' ? 'out' : now.until.do}-${now.until.id}`)?.classList.add('teach');
}

function pull(): void {
  if (!apply(session.day, { type: 'pull' })) return;
  session.day.events.length = 0;
  play('clunk');
  kick(34);
  flash(0.8);
  go(lever);
}

/** What each event looks and sounds like. The rules decide that something happened. This decides how it feels. */
function show(e: DayEvent): void {
  const d = session.day;
  switch (e.type) {
    case 'tell': {
      play('tell');
      view.twitch[e.news.id] = e.news.mine ? 2.6 : tradeable(e.news.id).tell;
      if (view.penny || e.news.mine)
        tip(e.news.id, e.news.mine ? 'Your doing: down' : `PENNY: ${e.news.dir > 0 ? 'up' : 'down'}`);
      break;
    }
    case 'news': {
      const n = e.news;
      play('thud');
      kick(n.big ? 22 : 11);
      const t = $('#tick');
      t.textContent = n.headline;
      t.style.top = `${$('#hud').offsetHeight}px`;
      t.hidden = false;
      view.headlineAt = clock.now;
      view.godT = Math.min(0.75, view.godT + 0.04);
      if (n.id === 'harbour' && n.dir < 0) view.hurt += 0.09;
      tip(n.id, '');
      const p = d.pos[n.id];
      if (n.big)
        say(
          'oswin',
          d.calls.includes('oswin')
            ? 'I was right! I’ve never been right!'
            : 'Oh! I dreamt this! I did try to ring you!',
          3,
        );
      else if (p && Math.random() < 0.65) {
        const good = p.dir === n.dir;
        say('mags', REMARKS[good ? 'good' : 'bad'][Math.floor(Math.random() * 3)], 2.4);
      }
      break;
    }
    case 'knock':
      play('knock');
      kick(5);
      view.twitch[e.id] = 0.35;
      if (e.id === 'harbour' && e.dir < 0) view.hurt += 0.05;
      break;
    case 'nerve':
      if (!e.good) return play('bad');
      play('nerve', e.nerve);
      view.pop[e.id] = 0.5;
      burst(`#card-${e.id}`, 9e4 * e.nerve);
      if (e.nerve === 3) say('oswin', 'Times three! Don’t sell! Or do! I’m going to be sick!', 2.4);
      break;
    case 'opened':
      play('buy');
      drawButtons(e.id);
      break;
    case 'closed':
      drawButtons(e.id);
      if (e.gain > 0) {
        play('cash', clamp(Math.floor(e.gain / 6e4), 0, 12));
        burst(`#card-${e.id}`, e.gain);
      } else play('bad');
      if (e.wiped) say('mags', 'That’s gone, then.', 2.2);
      break;
    case 'sabotage':
      play('moan');
      play('clunk');
      kick(16);
      view.godT = Math.min(0.9, view.godT + 0.13);
      view.sabotagedAt = clock.now;
      d.board.forEach(drawButtons);
      say(
        d.sabotages === 1 ? 'mags' : 'oswin',
        d.sabotages === 1
          ? 'You did that. And it heard you. Sea’s up a metre.'
          : 'It’s looking at us. It’s LOOKING at us.',
        3.2,
      );
      break;
    case 'contract':
      play(e.contract.status === 'done' ? 'seat' : 'bad');
      if (e.contract.status === 'done') burst('#jobs', e.contract.reward);
      drawJobs();
      break;
    case 'leverLive':
      ($('#lever') as HTMLButtonElement).disabled = false;
      say('mags', 'Lever’s live. Hold it down and it’s everything, on one bet.', 4);
      break;
    case 'bell':
      lastCall();
      break;
  }
}

function lastCall(): void {
  view.stage = 'last';
  play('bell');
  hushAll();
  $('#tick').hidden = true;
  const all = money(worth(session.day));
  say(
    'mags',
    session.campaign?.day === 1
      ? 'That’s the bell. You can go home. Or there’s that lever. It’s everything on one bet, and the odds are honest.'
      : 'That’s the bell. Go home, or pull that thing.',
    60,
  );
  $('#cards').style.cssText = 'display:block;align-self:center';
  $('#cards').innerHTML =
    `<h2 id="last">One bet left: will the sea get over the wall tonight?</h2><p>Hold the lever to put all ${all} on it.</p>
    <div class="row"><button class="go q" id="home">Go home with ${all}</button></div>`;
  ($('#lever') as HTMLButtonElement).disabled = worth(session.day) <= 0;
  drawJobs();
  click('#home', () => {
    apply(session.day, { type: 'goHome' });
    go(aftermath);
  });
}

/* ---------- cards ---------- */

function cardHtml(id: TradeableId): string {
  const t = tradeable(id);
  return `<div class="card" id="card-${id}"><h2>${esc(t.name)}<small>${esc(t.trait)}</small><small class="link">Rises when ${esc(tradeable(fedBy(session.day, id)).name)} falls</small></h2>
    <span class="pr" id="price-${id}"></span><b class="nx" id="nerve-${id}"></b><canvas id="chart-${id}"></canvas>
    <span class="tip" id="tip-${id}" hidden></span><div class="bt" id="buttons-${id}"></div></div>`;
}

function tip(id: TradeableId, text: string): void {
  const t = $(`#tip-${id}`);
  if (!t) return;
  t.textContent = text;
  t.hidden = !text;
}

function drawButtons(id: TradeableId): void {
  const box = $(`#buttons-${id}`);
  if (!box) return;
  const d = session.day;
  const p = d.pos[id];
  const left = d.setup.sabotages - d.sabotages;
  box.innerHTML =
    (p
      ? `<button class="out" id="out-${id}"></button>`
      : `<button class="buy ${tradeable(id).canShort ? '' : 'wide'}" id="buy-${id}">Buy ↑</button>${tradeable(id).canShort ? `<button class="short" id="short-${id}">Short ↓</button>` : ''}`) +
    (d.setup.sabotages
      ? `<button class="sab" id="sab-${id}" ${left ? '' : 'disabled'}>${left ? `Sabotage (${left} left)` : 'No more favours'}</button>`
      : '');
  const on = (name: string, type: 'buy' | 'short' | 'close' | 'sabotage') => {
    const b = $(`#${name}-${id}`);
    if (!b) return;
    // Act on press, not release: in a fast market the difference is felt.
    b.onpointerdown = (e) => {
      e.preventDefault();
      act({ type, id });
    };
    b.onkeydown = (e) => {
      if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
      e.preventDefault();
      act({ type, id });
    };
  };
  on('out', 'close');
  on('buy', 'buy');
  on('short', 'short');
  on('sab', 'sabotage');
  $(`#nerve-${id}`).textContent = p ? `×${p.nerve}` : '';
}

function drawCard(id: TradeableId): void {
  const d = session.day;
  const t = tradeable(id);
  const p = d.pos[id];
  const twitching = view.twitch[id] > 0;
  const blind = t.hidden && !p;
  drawChart($<HTMLCanvasElement>(`#chart-${id}`), blind ? null : d.chart[id], twitching);
  const price = $(`#price-${id}`);
  price.textContent = blind ? '??p' : `${d.price[id].toFixed(0)}p`;
  price.style.color = blind ? '#857d6f' : d.price[id] >= 100 ? '#e9e0c8' : '#f2483f';
  $(`#nerve-${id}`).textContent = p ? `×${p.nerve}` : '';
  $(`#nerve-${id}`).style.transform = `scale(${1 + (view.pop[id] ?? 0) * 2.4})`;
  $(`#card-${id}`).style.transform =
    twitching && !calm ? `translate(${Math.sin(clock.now * 60) * 2.5}px,${Math.cos(clock.now * 71) * 2}px)` : '';
  if (!p) return;
  const g = gain(d, id);
  const out = $(`#out-${id}`);
  out.textContent = `${p.dir > 0 ? 'Bought' : 'Shorted'}: ${g >= 0 ? 'take +' : 'cut '}${money(g)}`;
  out.classList.toggle('neg', g < 0);
}

function drawChart(cv: HTMLCanvasElement, values: number[] | null, hot: boolean): void {
  const r = devicePixelRatio || 1;
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  if (!w) return;
  if (cv.width !== Math.floor(w * r) || cv.height !== Math.floor(h * r)) {
    cv.width = w * r;
    cv.height = h * r;
  }
  const x = cv.getContext('2d')!;
  x.setTransform(r, 0, 0, r, 0, 0);
  x.clearRect(0, 0, w, h);
  if (!values) {
    x.strokeStyle = hot ? '#d8ceb6' : '#4a4540';
    x.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      x.beginPath();
      for (let X = 0; X <= w; X += 8)
        x.lineTo(X, h * (0.24 + i * 0.18) + Math.sin(X * 0.04 + clock.now * 1.4 + i * 2) * h * 0.07);
      x.stroke();
    }
    return;
  }
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = Math.max(hi - lo, 7);
  const Y = (v: number) => h / 2 - ((v - (hi + lo) / 2) / span) * (h - 12);
  const X = (i: number) => (i / 109) * (w - 6);
  const last = values[values.length - 1];
  x.strokeStyle = x.fillStyle = hot ? '#fff' : last >= (values.at(-25) ?? last) ? '#e9e0c8' : '#f2483f';
  x.lineWidth = hot ? 4 : 3;
  x.lineJoin = 'round';
  x.beginPath();
  values.forEach((v, i) => x.lineTo(X(i), Y(v)));
  x.stroke();
  x.beginPath();
  x.arc(X(values.length - 1), Y(last), hot ? 6 : 4, 0, 7);
  x.fill();
}

/* ---------- contracts ---------- */

function drawJobs(): void {
  $('#jobs').innerHTML = session.day.contracts
    .filter((k) => k.status !== 'offered')
    .map(
      (k) =>
        `<div class="job ${k.status}"><span>${esc(k.title)}</span><b>${k.status === 'done' ? `+${money(k.reward)}` : k.status === 'failed' ? `-${money(k.forfeit)}` : progress(k)}</b></div>`,
    )
    .join('');
}
function progress(k: (typeof session.day.contracts)[number]): string {
  if (k.kind === 'crash') return 'under 85p at the bell';
  if (k.kind === 'save') return '105p or more at the bell';
  if (k.kind === 'vigil') return `hold ${k.goal} seconds`;
  if (k.kind === 'throw') return `lose ${money(k.goal)}`;
  if (k.kind === 'nerve') return `cash in at ×${TUNING.maxNerve}`;
  if (k.kind === 'clean') return 'no sabotage';
  return k.kind === 'both' ? 'buy it and short it' : 'three wins in a row';
}
