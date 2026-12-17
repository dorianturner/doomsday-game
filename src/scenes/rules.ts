import { $, esc } from '../ui/dom';
import { bookOpen, closeBook, openBook } from '../ui/book';
import { chipIcon } from '../ui/drawings';
import { dealRow, standCard } from '../ui/cards';
import { DEALS, STANDS, TUNING, type Power, type StandId } from '../sim/content';
import { sceneName } from '../app/flow';
import { load } from '../app/save';
import { session } from '../app/session';

/** Every card you've been shown so far, to read again whenever you like. It's the first button on every screen. */
export function showRules(): void {
  if (bookOpen()) return closeBook();
  const c = sceneName() === 'menu' ? load() : session.campaign;
  const seen = STANDS.filter((s) => c?.seen.includes(s.id));
  const met = c && (Object.values(c.evenings).some(Boolean) || Object.keys(c.deals).length > 0);
  openBook(`<section class="book"><header><h1>Rules</h1><button class="go" id="shutbook">Back</button></header>
    <article class="card basics">${chipIcon(TUNING.chips)}<h2>Chips</h2>
      <ul><li><b class="up">▲</b><span><b>Buy</b> if you think it’s going up.</span></li>
      <li><b class="down">▼</b><span><b>Short</b> if you think it’s going down.</span></li>
      <li><b>●</b><span>A new chip fills as you win. <b>Full, it’s yours.</b> One drains as you lose. Empty, it’s gone.</span></li>
      <li><b>✓</b><span><b>Cash out</b> whenever you like. It always works.</span></li></ul></article>
    ${seen.map((s) => standCard(s.id)).join('') || '<p class="none">Each stall gets a card in here, once you’ve seen it.</p>'}
    ${met ? `<article class="card deals"><h2>Deals</h2>${(Object.keys(DEALS) as Power[]).map((p) => dealRow(p, DEALS[p].name)).join('')}</article>` : ''}
    </section>`);
}

/** The first time you ever see a stall, everything stops and you get its card. */
export function firstTime(id: StandId, done: () => void): void {
  openBook(
    `<section class="book one"><h1>${esc(id === 'harbour' ? 'Your first stall' : 'A new stall')}</h1>${standCard(id)}<button class="go" id="shutbook">Got it</button></section>`,
    done,
  );
}

export function mountRules(): void {
  $('#rules').onclick = showRules;
  addEventListener('keydown', (e) => {
    if (bookOpen() && e.key === 'Escape') closeBook();
  });
}
