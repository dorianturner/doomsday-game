import { $, esc } from '../ui/dom';
import { click, panel } from '../ui/chrome';
import { play } from '../ui/audio';
import { hushAll, say, type Who } from '../ui/talk';
import { view } from '../ui/view';

export interface Said {
  who: Who;
  text: string;
  /** How they feel while they say it, -1 to 1. */
  feeling?: number;
}

/**
 * Somebody talks, one bubble at a time. Click anywhere for the next one. There's never anything to answer, and you can always
 * skip to the end.
 */
export function converse(
  lines: Said[],
  done: () => void,
  o: { name?: string; about?: string; pitch?: number } = {},
): void {
  let at = -1;
  const canvas = $('#c');
  const end = (): void => {
    canvas.onclick = null;
    hushAll();
    done();
  };
  const next = (): void => {
    const l = lines[++at];
    if (!l) return end();
    hushAll();
    view.visitorMood = l.feeling ?? 0.2;
    say(l.who, l.text, 99, o.pitch);
    const dots = $('#dots');
    if (dots) dots.innerHTML = lines.map((_, i) => `<i class="${i <= at ? 'on' : ''}"></i>`).join('');
  };
  if (!lines.length) return done();
  panel(
    `<div id="chat"><div>${o.name ? `<h2>${esc(o.name)}</h2>` : ''}${o.about ? `<p>${esc(o.about)}</p>` : ''}<div id="dots"></div></div>
      <button class="link" id="hurry">Skip</button><button class="go" id="more">Next</button></div>`,
    'talking',
  );
  click('#more', next);
  click('#hurry', end);
  // Only a click on the room itself. The buttons look after themselves.
  canvas.onclick = () => (play('tick'), next());
  next();
  $('#more').focus({ preventScroll: true });
}
/** Leaves the room without finishing. */
export const stopTalking = (): void => void ($('#c').onclick = null);
