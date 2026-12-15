import { $, calm, clamp, esc, money, pct } from '../ui/dom';
import { click, overlay, panel, showTopBar, unpinAll } from '../ui/chrome';
import { after, cancelAll, clock } from '../ui/clock';
import { play } from '../ui/audio';
import { clearNotes, rain } from '../ui/money-rain';
import { gauge } from '../ui/gauge';
import { flash, kick, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import { apply, bulletin, cashOutValue, floodChance, winChance, type Side } from '../sim/day';
import { BULLETINS } from '../sim/content';
import { aftermath } from './aftermath';

const DECIDE = 7;
let decideBy = 0;

/** Darkness, one bet, three bulletins. Every number shown comes from the rules and is true. */
export const lever: Scene = {
  name: 'lever',
  enter() {
    view.stage = 'lever';
    view.darkT = 1;
    panel('');
    unpinAll();
    showTopBar(false);
    overlay('', 'dark');
    $('#over').hidden = false;
    after(0.9, () => {
      play('heart');
      draw('choose');
    });
  },
  update() {
    const bar = $('#bar i');
    if (bar) bar.style.transform = `scaleX(${clamp((decideBy - clock.now) / DECIDE)})`;
    const odds = $('#odds');
    if (odds && !calm) odds.style.transform = `scale(${1 + Math.max(0, 1 - (clock.now - view.beat) * 3) * 0.07})`;
    const big = $('#big');
    if (big && view.partyOn && !calm)
      big.style.transform = `rotate(${Math.sin(clock.now * 11) * 2}deg) scale(${1 + Math.sin(clock.now * 17) * 0.03})`;
  },
  exit() {
    view.partyOn = false;
    clearNotes();
  },
};

function heartbeats(seconds: number, faster = false): void {
  let gap = faster ? 0.75 : 0.95;
  for (let t = 0; t < seconds - 0.35; t += gap, gap *= faster ? 0.86 : 0.95)
    after(t, () => {
      play('heart');
      view.beat = clock.now;
    });
}

function draw(step: 'choose' | 'wait' | 'decide'): void {
  const d = session.day;
  const tipped = d.calls.includes('mags') && d.shown < 3;
  const chance = winChance(d, true);
  const head = d.side
    ? `${money(d.stake)} says it ${d.side === 'hold' ? 'holds' : 'floods'}`
    : `${money(d.stake)}. All of it. Will the sea get over the wall?`;
  const cards = [0, 1, 2]
    .map((i) =>
      i < d.shown
        ? `<div class="nc up">${esc(bulletin(d, i)[1])}<b>+${bulletin(d, i)[0]}m</b></div>`
        : `<div class="nc ${i === d.shown ? 'next' : ''}">${i === 2 && tipped ? `Mags says<br>+${bulletin(d, 2)[0]}m` : `Bulletin ${i + 1}`}</div>`,
    )
    .join('');
  const middle = d.side
    ? `<div id="odds">${pct(chance)}<small>${tipped ? `your real chance, knowing what Mags knows. Vane thinks ${pct(winChance(d))}` : 'chance you win'}</small></div><div id="news">${cards}</div>`
    : `<p>${d.sabotages ? `Your sabotage has already raised the sea ${d.sabotages} metre${d.sabotages > 1 ? 's' : ''}. ` : ''}Three bulletins will land. Each one raises it more. They’re drawn from these nine:</p>
       <div class="chips">${BULLETINS.map((b) => `<span>+${b[0]}m</span>`).join('')}</div>`;
  overlay(`<section id="lv"><h1>${head}</h1>${gauge(d)}${middle}<div id="act"></div></section>`, 'dark');

  const act = $('#act');
  const orNothing = `<p class="stakes">${money(d.pays)} or nothing</p>`;
  if (step === 'choose') {
    const p = floodChance(d);
    const mine = floodChance(d, true);
    const tip = (f: number) => (tipped ? `<span>Mags’s tip makes it ${pct(f)}</span>` : '');
    act.innerHTML = `<button class="go" id="flood">It floods<span>${pct(p)} likely. Win ${money(d.stake / p)}</span>${tip(mine)}</button>
      <button class="go q" id="hold">It holds<span>${pct(1 - p)} likely. Win ${money(d.stake / (1 - p))}</span>${tip(1 - mine)}</button>
      <p class="full">Sterling Vane is on the line. He’ll take whichever side you don’t.</p>`;
    for (const side of ['flood', 'hold'] as Side[]) click(`#${side}`, () => choose(side));
  } else if (step === 'decide') {
    act.innerHTML = `<button class="go q" id="cashout">Take ${money(cashOutValue(d))} now</button><button class="go" id="ride">Let it ride<span>for ${money(d.pays)}</span></button><div id="bar"><i></i></div>`;
    click('#cashout', () => {
      apply(d, { type: 'cashOut' });
      play('cash', 6);
      go(aftermath);
    });
    const ride = (): void => {
      cancelAll();
      act.innerHTML = orNothing;
      const last = d.shown === 2;
      const wait = last ? 4.2 : 2.4;
      heartbeats(wait, last);
      after(wait, reveal);
    };
    click('#ride', ride);
    decideBy = clock.now + DECIDE;
    after(DECIDE, ride);
  } else act.innerHTML = orNothing;
}

function choose(side: Side): void {
  if (!apply(session.day, { type: 'side', side })) return;
  play('clunk');
  kick(12);
  draw('wait');
  heartbeats(3);
  after(3, reveal);
}

function reveal(): void {
  const d = session.day;
  const size = bulletin(d, d.shown)[0];
  apply(d, { type: 'reveal' });
  play('flip');
  kick(6 + size * 5);
  draw(d.phase === 'done' ? 'wait' : 'decide');
  if (d.phase === 'done') after(d.ending === 'won' ? 0.75 : 1.5, d.ending === 'won' ? won : lost);
}

/** The loudest moment in the game. Everything else stays quiet so that this can be. */
function won(): void {
  const d = session.day;
  view.stage = 'won';
  view.ending = 'won';
  view.darkT = view.dark = 0;
  view.partyOn = true;
  flash(1);
  kick(40);
  play('jack');
  overlay('<div id="big"></div>', 'win');
  for (let i = 0; i < 26; i++)
    after(0.15 + i * 0.1, () => {
      $('#big').textContent = money(d.stake + (d.pays - d.stake) * ((i + 1) / 26) ** 2);
      play('count', i);
      kick(5 + i * 0.6);
      if (i % 5 === 0) play('ring');
    });
  after(0.6, () => rain(90));
  after(3, () => {
    play('jack');
    kick(30);
    flash(0.6);
  });
  after(4.6, () => go(aftermath));
}

/** No explosion. The sound simply goes, and the money counts itself down to nothing. */
function lost(): void {
  const { stake } = session.day;
  view.stage = 'lost';
  view.ending = 'lost';
  overlay(`<div id="big">${money(stake)}</div>`, 'dark');
  play('tone');
  for (let i = 0; i < 14; i++)
    after(1 + i * 0.11, () => void ($('#big').textContent = money(stake * (1 - (i + 1) / 14))));
  after(4.4, () => go(aftermath));
}
