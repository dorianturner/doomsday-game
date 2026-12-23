import { $, esc, money } from '../ui/dom';
import { click, overlay, panel, showTopBar } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play } from '../ui/audio';
import { stallIcon } from '../ui/drawings';
import { hushAll, say } from '../ui/talk';
import { kick, resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import { buyIn } from '../story/money';
import { CANDLE, OPENING, PREMISE, type Card } from '../story/opening';
import { BEFORE, WORLD } from '../story/world';
import { paper } from './paper';

const leave = (): void => go(paper);
/** Seconds for one candle to become a fortune. */
const CLIMB = 2.6;
let at = -1;
let turn = 0;
/** When the candle took off. */
let soared = 0;
let ticks = 0;

const price = (n: number): string => (n < 1000 ? `£${n.toFixed(2)}` : money(n));
const onKey = (e: KeyboardEvent): void => {
  if (e.key === 'Escape') leave();
  // A focused button already turns Space and Enter into a click.
  else if ([' ', 'Enter', 'ArrowRight'].includes(e.key) && !(e.target as HTMLElement).closest('button')) {
    e.preventDefault();
    hurry();
  }
};
/** On to the next thing, unless it's your turn. */
function hurry(): void {
  if (at < OPENING.length && !OPENING[at].buy) show(at + 1);
}

function show(i: number): void {
  const mine = ++turn;
  at = i;
  hushAll();
  const card: Card | undefined = OPENING[i];
  if (!card) return slam();
  view.godT = card.god;
  if (card.sound) play(card.sound);
  if (card.shake) kick(card.shake);
  if (card.line) say(card.line.who, card.line.text, card.buy ? 999 : card.seconds);
  const buy = $<HTMLButtonElement>('#firstbuy');
  buy.disabled = !card.buy;
  buy.classList.toggle('lit', !!card.buy);
  if (card.buy) buy.focus({ preventScroll: true });
  if (card.soar) {
    soared = clock.now;
    ticks = 0;
  }
  if (!card.buy) after(card.seconds, () => mine === turn && show(i + 1));
}

/** The name of the game, once you've seen what it's about. */
function slam(): void {
  $('#c').onclick = null;
  panel('');
  view.world = WORLD[0];
  view.darkT = 0.6;
  overlay(
    `<section id="slam"><h1><span>Shorting</span><br>Doomsday</h1><p>${esc(PREMISE)}</p><button class="go" id="begin">Day 1</button></section>`,
  );
  play('horn');
  kick(16);
  click('#begin', leave);
  $('#begin').focus({ preventScroll: true });
}

/** An ordinary morning at your desk. Then it isn't. The words and the order are in story/opening.ts. */
export const opening: Scene = {
  name: 'opening',
  enter() {
    turn++;
    soared = 0;
    view.world = BEFORE;
    resetView();
    view.stage = 'morning';
    view.god = BEFORE.god;
    view.dark = 0;
    overlay('');
    showTopBar(false);
    panel(
      `<section id="first">${stallIcon('candle')}<div><span>One candle</span><b id="price">${price(CANDLE)}</b></div><button class="go" id="firstbuy" disabled>Buy</button><button class="link" id="skip">Skip</button></section>`,
      'talking',
    );
    addEventListener('keydown', onKey);
    click('#skip', leave);
    click('#firstbuy', () => {
      if (!OPENING[at]?.buy) return;
      play('buy');
      show(at + 1);
    });
    $('#c').onclick = hurry;
    show(0);
  },
  update() {
    const tag = $('#price');
    if (!soared || !tag) return;
    const u = Math.min(1, (clock.now - soared) / CLIMB);
    const n = CANDLE * (buyIn(session.campaign.day) / CANDLE) ** u;
    tag.textContent = price(n);
    // One tick for every step up, each a little higher than the last.
    for (; ticks < Math.floor(u * 24); ticks++) play('chip', ticks * 1.6);
    if (u < 1) return;
    soared = 0;
    tag.classList.add('made');
    play('cash');
  },
  exit() {
    removeEventListener('keydown', onKey);
    $('#c').onclick = null;
    view.world = WORLD[session.campaign.day - 1];
    overlay('');
    panel('');
  },
};
