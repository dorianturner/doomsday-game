/** Something to read that goes over everything, whatever screen you're on. While it's open, nothing anywhere moves. */
import { $ } from './dom';
import { play } from './audio';

let then: (() => void) | null = null;
export const bookOpen = (): boolean => !$('#book').hidden;
export function openBook(html: string, done?: () => void): void {
  const b = $('#book');
  b.innerHTML = html;
  b.hidden = false;
  b.scrollTop = 0;
  then = done ?? null;
  $('#shutbook').onclick = closeBook;
  $('#shutbook').focus({ preventScroll: true });
  play('page');
}
export function closeBook(): void {
  if (!bookOpen()) return;
  $('#book').hidden = true;
  $('#book').innerHTML = '';
  play('flip');
  then?.();
  then = null;
}
