/** The parts of the screen every scene shares: the top bar, the desk panel and the overlay. */
import { $, money } from './dom';
import { measure } from './scene';
import { session } from '../app/session';

export function overlay(html: string, look = ''): void {
  const o = $('#over');
  o.className = look;
  o.innerHTML = html;
  o.hidden = !html;
  o.scrollTop = 0;
}
export function panel(html: string, look = ''): void {
  const p = $('#panel');
  p.innerHTML = html;
  p.className = look;
  p.hidden = !html;
  measure();
}
export const click = (selector: string, run: () => void): void => void ($(selector).onclick = run);

/** Lets the page layout know how tall the top bar is, on any screen. */
new ResizeObserver(() => document.documentElement.style.setProperty('--bar', `${$('#hud').offsetHeight}px`)).observe(
  $('#hud'),
);

/** Which day it is, and what you have in the bank. In the pit there are no pounds, so there's only the day. */
export function showTopBar(on: boolean, pounds = true): void {
  $('#hud').hidden = !on;
  $('#deals').hidden = $('#read').hidden = true;
  $('#day').textContent = `Day ${session.campaign.day}`;
  $('#cash').hidden = !pounds;
  $('#cash').textContent = money(session.campaign.bank);
}
