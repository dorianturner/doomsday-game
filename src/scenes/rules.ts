import { drawOn, x, li, BO, K } from '../ui/ink';
import { magsPortrait } from '../ui/scene';
import { illustrate } from '../ui/pit-scene';
import { apply, createDay, step, tell, height, STANDARD_DAY, type Day, type Plan, MULTIPLIERS } from '../sim/day';
import { INTRO } from '../story/tutorial';
import { $, calm } from '../ui/dom';
import { bookOpen, closeBook, openBook } from '../ui/book';
import { chipIcon } from '../ui/drawings';
import { dealRow, standCard } from '../ui/cards';
import { DEALS, STANDS, TUNING, type DealId, type StandId } from '../sim/content';
import { sceneName } from '../app/flow';
import { load } from '../app/save';
import { session } from '../app/session';

/** Every card you've been shown so far, to read again whenever you like. It's the first button on every screen. */
export function showRules(): void {
  if (bookOpen()) return closeBook();
  const c = sceneName() === 'menu' ? load() : session.campaign;
  const seen = STANDS.filter((s) => c?.seen.includes(s.id));
  const met = c && (Object.values(c.evenings).some(Boolean) || Object.keys(c.deals).length > 0);
  openBook(`<section class="book"><header><h1>Mags’s notebook</h1><button class="go" id="shutbook">Back</button></header>
    ${teacher}<article class="card basics">${chipIcon(TUNING.chips)}<h2>Chips</h2>
      <ul><li><b class="up">▲</b><span><b>Buy</b> if you think it’s going up.</span></li>
      <li><b class="down">▼</b><span><b>Short</b> if you think it’s going down.</span></li>
      <li><b>●</b><span>We share a pot. The desk cashes you out when the move ends. Pick a side again for the next one.</span></li>
      <li><b>✓</b><span>Switch sides in one press. <b>Out</b> ends your position. Getting in is free. Press the same side twice and nothing changes.</span></li>
      <li><b>×</b><span>Watch the × on your buttons. Hold through a warning or a move to multiply <b>wins and losses</b>. Quiet stalls don’t count.</span></li>
      <li><b>7</b><span>From one to seven moving at once, the pot pays ${MULTIPLIERS.slice(1)
        .map((n) => '×' + n)
        .join(', ')}.</span></li></ul></article>
    ${seen.map((s) => standCard(s.id)).join('') || '<p class="none">Each stall gets a card in here, once you’ve seen it.</p>'}
    ${met ? `<article class="card deals"><h2>Deals</h2><p>A tide, a train or one part of an act counts once, on its first whole chip. Fractions stay with the stall, even when you’re Out. A deduction always leaves one winning chip.</p>${(Object.keys(DEALS) as DealId[]).map((k) => dealRow(k)).join('')}</article>` : ''}
    </section>`);
  teach();
}

/** The first time you ever see a stall, everything stops and you get its card. */
export function firstTime(id: StandId, done: () => void): void {
  openBook(
    `<section class="book one">${teacher}${standCard(id)}<button class="go" id="shutbook">Got it</button></section>`,
    done,
  );
  teach();
  $('.teacher p').textContent = INTRO[id];
}

export function mountRules(): void {
  $('#rules').onclick = showRules;
  addEventListener('keydown', (e) => {
    if (bookOpen() && e.key === 'Escape') closeBook();
  });
}

const teacher = `<div class="teacher"><canvas aria-hidden="true"></canvas><div><strong>Mags</strong><p>Watch my example. Tap it to see the next one.</p></div></div>`;
// The notebook runs its own miniature market. No ticks or random draws from the player's day.
const rehearsals: Record<StandId, Partial<Plan>[]> = {
  harbour: [1, -1].map((dir) => ({ n: { dir } })),
  candle: [{ n: { leanAt: 3, wax: 4 } }],
  lemon: ['brush', 'sign', 'suit'].map((prop) => ({ s: { prop, target: 'harbour' } })),
  miracle: [{ n: { crowd: 1, heaven: 0 } }, { n: { crowd: -1, heaven: 1 } }],
  lifeboat: ['324', '323', '320'].map((queue) => ({ s: { queue } })),
  land: [{ s: { trains: '+-++' } }],
  machine: [0, 1].map((flip) => ({ s: { copy: 'harbour' }, n: { flip } })),
};
function practice(id: StandId, i: number) {
  const d = createDay(53, {
    ...STANDARD_DAY,
    keith: false,
    plans: [{ at: 0.1, id, ...rehearsals[id][i] }, ...(id === 'machine' ? [{ id: 'harbour' as const, at: 0.1 }] : [])],
  });
  apply(d, { type: 'ring' });
  step(d);
  return d;
}
let demos: { b: HTMLButtonElement; id: StandId; i: number; d: Day }[] = [];
let time = 0,
  owed = 0;
function teach() {
  demos = Array.from(document.querySelectorAll<HTMLButtonElement>('#book .demo'), (b) => {
    const id = b.dataset.example as StandId;
    const example = { b, id, i: 0, d: practice(id, 0) };
    b.onclick = () => {
      example.i = (example.i + 1) % rehearsals[id].length;
      example.d = practice(id, example.i);
    };
    return example;
  });
  const msg = $('.teacher p');
  if (!demos.length) msg.textContent = 'I’ll show you the stalls when we get downstairs. Here’s how we trade.';
  lesson(0);
}
export function lesson(dt: number) {
  const portrait = $<HTMLCanvasElement>('#book .teacher canvas');
  if (!portrait) return;
  time += dt;
  owed += dt;
  if (dt && owed < 0.05) return;
  const ticks = Math.floor(owed * 10);
  owed -= ticks / 10;
  drawOn(portrait, 130, 134, () => {
    x.save();
    x.translate(51, -81);
    x.scale(0.46, 0.46);
    magsPortrait(3, calm ? 0 : Math.max(0, Math.sin(time * 11) * 5));
    li('M43 452L151 396', BO, 32);
    li('M43 452L151 396', K, 25);
    li('M110 414L151 396H170M149 396L165 368', BO, 11);
    x.restore();
  });
  for (const ex of demos) {
    const { id, b } = ex;
    for (let j = 0; j < ticks; j++) {
      step(ex.d);
      ex.d.events.length = 0;
      if (!tell(ex.d, id).next && ex.d.t - ex.d.stands[id].since >= 1) b.click();
    }
    const d = ex.d,
      s = d.stands[id],
      cue = tell(d, id);
    const label = b.querySelector('span')!;
    const text =
      (cue.next ? (cue.next > 0 ? '▲ Buy' : '▼ Short') : '● Out') +
      (rehearsals[id].length > 1 ? '\nNext ›' : '\nReplay');
    if (label.textContent !== text) label.textContent = text;
    drawOn(b.querySelector('canvas')!, 260, 180, () =>
      illustrate(
        {
          ...s,
          box: { x: 0, y: 0, w: 260, h: 180 },
          age: d.t - s.since,
          ask: cue.ask,
          strain: cue.strain,
          now: d.t,
          water: id === 'harbour' ? 1 - height(d, s) : 0,
        },
        calm ? 0 : time,
      ),
    );
  }
}
