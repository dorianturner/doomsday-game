/** The parts of the screen every scene shares: top bar, desk panel, overlay, notes pinned to the wall. */
import { $, esc, money } from './dom';
import { play } from './audio';
import { measure } from './scene';
import { dayLabel, held, standing } from '../app/session';

export function overlay(html: string, look = ''): void {
  const o = $('#over');
  o.className = look;
  o.innerHTML = html;
  o.hidden = !html;
  o.scrollTop = 0;
}
export function panel(html: string): void {
  $('#panel').innerHTML = html;
  $('#panel').hidden = !html;
  measure();
}
export const click = (selector: string, run: () => void): void => void ($(selector).onclick = run);

let pinned: string[] = [];
export function pin(text: string): void {
  pinned.push(text);
  $('#notes').innerHTML = pinned.map((n) => `<p>${esc(n)}</p>`).join('');
}
export function unpinAll(): void {
  pinned = [];
  $('#notes').innerHTML = '';
}

let shown = 0;
/** Lets the page layout know how tall the top bar is, on any screen. */
new ResizeObserver(() => document.documentElement.style.setProperty('--bar', `${$('#hud').offsetHeight}px`)).observe(
  $('#hud'),
);

export function showTopBar(on: boolean): void {
  $('#hud').hidden = !on;
  $('#deals').hidden = true;
  if (!on) return;
  $('#day').innerHTML = dayLabel().join('<br>');
  $('#read').hidden = true;
  shown = held();
}
/** Chips first, because that's what you bet with. Then who has a ticket, and how far off the next one is. */
export function drawTopBar(clock: string): void {
  if ($('#hud').hidden) return;
  const w = held();
  shown += (w - shown) * 0.22;
  if (Math.abs(w - shown) < 500) shown = w;
  const { chips, seats } = standing(shown);
  const n = chips < 10 ? chips.toFixed(1).replace('.0', '') : Math.round(chips);
  $('#cash').innerHTML = `${n} chips<small>${money(shown)}</small>`;
  $('#clock').textContent = clock;
  $('#seats').innerHTML = seats
    .map(
      (s) =>
        `<div class="seat ${s.has ? 'full' : ''}" title="${s.name}: ${s.has ? 'has a ticket' : 'no ticket yet'}"><i style="transform:scaleX(${s.near.toFixed(3)})"></i><span>${s.name}</span></div>`,
    )
    .join('');
}
