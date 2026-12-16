/** The parts of the screen every scene shares: top bar, desk panel, overlay, notes pinned to the wall. */
import { $, clamp, esc, money } from './dom';
import { play } from './audio';
import { measure } from './scene';
import { dayLabel, session, total } from '../app/session';
import { worth } from '../sim/day';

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
let seatsFull = 0;
/** Lets the page layout know how tall the top bar is, on any screen. */
new ResizeObserver(() => document.documentElement.style.setProperty('--bar', `${$('#hud').offsetHeight}px`)).observe(
  $('#hud'),
);

export function showTopBar(on: boolean): void {
  $('#hud').hidden = !on;
  if (!on) return;
  $('#day').innerHTML = dayLabel().join('<br>');
  $('#read').hidden = true;
  shown = worth(session.day);
  seatsFull = 3;
}
export function drawTopBar(clock: string): void {
  if ($('#hud').hidden) return;
  const d = session.day;
  const w = worth(d);
  shown += (w - shown) * 0.22;
  if (Math.abs(w - shown) < 500) shown = w;
  $('#cash').textContent = money(shown);
  $('#clock').textContent = clock;
  const share = total() / d.seatPrice;
  $('#seats').innerHTML = ['You', 'Mags', 'Oswin']
    .map((name, i) => {
      const f = clamp(share - i);
      return `<div class="seat ${f >= 1 ? 'full' : ''}"><i style="transform:scaleX(${f.toFixed(3)})"></i><span>${name}</span></div>`;
    })
    .join('');
  const full = Math.min(3, Math.floor(share));
  if (full > seatsFull) play('seat');
  seatsFull = full;
}
