import { DEMO_SPEED } from '../ui/clock';
import { drawOn, x, li, BO, K } from '../ui/ink';
import { magsPortrait } from '../ui/scene';
import { illustrate } from '../ui/pit-scene';
import { apply, createDay, step, tell, height, STANDARD_DAY, type Day, type Plan, MULTIPLIERS } from '../sim/day';
import { INTRO } from '../story/tutorial';
import { $, calm } from '../ui/dom';
import { bookOpen, closeBook, openBook } from '../ui/book';
import { chipIcon } from '../ui/drawings';
import { deskRows, standCard } from '../ui/cards';
import { STANDS, TUNING, type StandId } from '../sim/content';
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
      <ul><li><b>!</b><span>Miss a job? Pay from today’s chips until the bell.</span></li><li><b class="up">▲</b><span>Rise · Buy</span></li>
      <li><b class="down">▼</b><span>Fall · Short</span></li>
      <li><b>●</b><span>Out · Leave now. Switch in one press.</span></li>
      <li><b>↻</b><span>Trade after the cue. Quiet orders expire.</span></li>
      <li><b>×</b><span>Live trades multiply wins and losses.</span></li>
      <li><b>8</b><span>${MULTIPLIERS.slice(1)
        .map((n) => '×' + n)
        .join(' · ')}</span></li></ul></article>
    ${seen.map((s) => standCard(s.id)).join('') || '<p class="none">Each stall gets a card in here, once you’ve seen it.</p>'}
    ${met ? `<article class="card deals"><h2>Deals</h2>${deskRows(c.contracts)}</article>` : ''}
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

const teacher = `<div class="teacher"><canvas aria-hidden="true"></canvas><div><strong>Mags</strong><p>Watch the buttons.</p></div></div>`;
// The notebook runs its own miniature market. No ticks or random draws from the player's day.
type Lesson = { name: string; plan: Partial<Plan>; start: number; end: number; source?: number };
const demo = (name: string, plan: Partial<Plan>, end: number, start = 0, source?: number): Lesson => ({
  name,
  plan,
  start,
  end,
  source,
});
const candle = { n: { wax: 4, leanAt: 3 } };
const rehearsals: Record<StandId, Lesson[]> = {
  harbour: [demo('Rise', { n: { dir: 1 } }, 6.8), demo('Fall', { n: { dir: -1 } }, 6.8)],
  candle: [
    demo('Burning', { n: { wax: 4 } }, 6.6),
    demo('Draught', candle, 7.5, 3),
    demo('Smoke', candle, 12.1, 8.5),
    demo('Slide', candle, 14.6, 11.9),
    demo('Match', candle, 18, 14.5),
  ],
  lemon: ['brush', 'sign', 'suit'].map((prop, i) =>
    demo(['Brush', 'Free', 'Lawyer · Short Harbour'][i], { s: { prop, target: 'harbour' } }, 5),
  ),
  miracle: [
    [1, 2],
    [3, 2],
    [2, 3],
    [2, 1],
  ].map(([promise, doves]) =>
    demo(promise + ' → ' + doves + (doves === 1 ? ' dove' : ' doves'), { n: { promise, doves } }, 5.5),
  ),
  lifeboat: ['324', '323', '320', '233'].map((queue, i) =>
    demo(['Too many', 'Full', 'Standing', 'Room left'][i], { s: { queue } }, i === 3 ? 4.6 : 11.6, i === 3 ? 0 : 7.3),
  ),
  land: ['++--', '--++', '+--+', '-++-'].map((trains) =>
    demo(
      trains
        .slice(0, 2)
        .split('')
        .map((d) => (d === '+' ? 'In' : 'Out'))
        .join(' · '),
      { s: { trains } },
      8.2,
    ),
  ),
  machine: [1, -1].flatMap((source) =>
    [0, 1].map((flip) =>
      demo(
        (flip ? 'Invert' : 'Copy') + (source > 0 ? ' rise' : ' fall'),
        { s: { copy: 'harbour' }, n: { flip } },
        7,
        0,
        source,
      ),
    ),
  ),
  auction: [1, -1].flatMap((first) =>
    [1, -1].map((last) =>
      demo((first === last ? 'Held' : 'Late bid') + (last > 0 ? ' ▲' : ' ▼'), { n: { first, last } }, 5.4),
    ),
  ),
};
function practice(id: StandId, i: number) {
  const l = rehearsals[id][i];
  const d = createDay(53, {
    ...STANDARD_DAY,
    keith: false,
    plans: [
      { at: 0.1, id, ...l.plan },
      ...(l.source ? [{ id: 'harbour' as const, at: 0.1, n: { dir: l.source } }] : []),
    ],
  });
  apply(d, { type: 'ring' });
  do step(d);
  while (d.t < l.start);
  d.events = [];
  return d;
}
let demos: { b: HTMLButtonElement; id: StandId; i: number; d: Day }[] = [];
let time = 0,
  owed = 0;
function teach() {
  owed = 0;
  demos = Array.from(document.querySelectorAll<HTMLButtonElement>('#book .demo'), (b) => {
    const id = b.dataset.example as StandId;
    const example = { b, id, i: 0, d: practice(id, 0) };
    const select = (change: number) => {
      example.i = (example.i + change + rehearsals[id].length) % rehearsals[id].length;
      example.d = practice(id, example.i);
      lesson(0);
    };
    b.onclick = () => select(1);
    b.nextElementSibling!.querySelectorAll('button').forEach((button, i) => (button.onclick = () => select(i - 1)));
    return example;
  });
  const msg = $('.teacher p');
  if (!demos.length) msg.textContent = 'Follow the signs.';
  lesson(0);
}
export function lesson(dt: number) {
  const portrait = $<HTMLCanvasElement>('#book .teacher canvas');
  if (!portrait) return;
  time += dt;
  owed += dt * DEMO_SPEED;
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
      const dir = tell(ex.d, id).next;
      if (dir) apply(ex.d, { type: dir > 0 ? 'buy' : 'short', id });
      step(ex.d);
      ex.d.events.length = 0;
      if (ex.d.t >= rehearsals[id][ex.i].end) {
        ex.i = (ex.i + 1) % rehearsals[id].length;
        ex.d = practice(id, ex.i);
      }
    }
    const d = ex.d,
      s = d.stands[id],
      cue = tell(d, id);
    const label = b.querySelector('span')!;
    const action = cue.next > 0 ? 'buy' : cue.next < 0 ? 'short' : d.stands[id].phase === 'gather' ? 'wait' : 'out';
    b.dataset.action = action;
    b.dataset.count = String(rehearsals[id].length);
    b.closest('article')!.querySelector('.folio')!.textContent = ex.i + 1 + ' / ' + rehearsals[id].length;
    const dots = b.parentElement!.querySelector('.frames')!;
    if (dots.childElementCount !== rehearsals[id].length) {
      dots.innerHTML = rehearsals[id]
        .map((p, i) => `<button aria-label="${p.name}" data-frame="${i}"></button>`)
        .join('');
      dots.querySelectorAll('button').forEach(
        (btn, i) =>
          (btn.onclick = () => {
            ex.i = i;
            ex.d = practice(id, i);
            lesson(0);
          }),
      );
    }
    for (const el of dots.children) el.classList.toggle('showing', Number((el as HTMLElement).dataset.frame) === ex.i);
    const credit = d.net[id] ?? 0;
    const text = rehearsals[id][ex.i].name + (action === 'wait' ? ' · Wait' : credit ? ' · +' + credit : '');
    if (label.textContent !== text) label.textContent = text;
    b.ariaLabel = text + '. ' + action + '. Next example';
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
