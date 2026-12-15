import { $, esc, money } from '../ui/dom';
import { click, drawTopBar, overlay, panel, pin } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { hushAll, say } from '../ui/talk';
import { view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { session } from '../app/session';
import { apply, bulletin, type Caller } from '../sim/day';
import { TUNING, tradeable } from '../sim/content';
import { market } from './market';

const CALLERS: Record<Caller, { name: string; tease: string }> = {
  mags: { name: 'Mags', tease: 'Your broker. Says her cousin works on the sea wall.' },
  oswin: { name: 'Oswin', tease: 'Your junior. Has had a dream about the market.' },
  penny: { name: 'PENNY', tease: 'Your trading AI. Would like one small favour.' },
  line: { name: 'Line Four', tease: 'Unknown number. It knows how much you need.' },
};

function answer(who: Caller): void {
  const d = session.day;
  if (who === 'mags') {
    const m = bulletin(d, 2)[0];
    say(
      'mags',
      `My cousin’s seen tonight’s last bulletin. Sea goes up ${m || 'zero'} metre${m === 1 ? '' : 's'}. Vane doesn’t know.`,
      6,
    );
    pin(`Mags: the last bulletin is +${m}m`);
  } else if (who === 'oswin') {
    const name = tradeable(d.dream).name;
    say('oswin', `I dreamt of ${name}. At half past, everyone wanted it. You were there, you were a horse.`, 6);
    pin(`Oswin: buy ${name} just before 30 seconds`);
  } else if (who === 'penny') {
    view.penny = true;
    say('penny', 'Thank you for the door codes. I will tell you what is about to happen. :)', 6);
    pin('PENNY: warns you which way');
  } else {
    say('line', 'A million. Yours. One and a half back tonight. Your mother sends her love.', 6);
    pin(`Line Four: owe ${money(d.owed)} tonight`);
  }
}

/** No timer here, on purpose. Calls first, then contracts, then the bell. */
export const morning: Scene = {
  name: 'morning',
  enter() {
    view.stage = 'morning';
    overlay('');
    let at = 0.2;
    for (const l of session.script.morning) {
      after(at, () => !session.day.calls.length && say(l.who, l.text, l.seconds ?? 4.5));
      at += (l.seconds ?? 4.5) - 1;
    }
    if (session.day.setup.callers.length) calls();
    else contracts();
  },
  update: () => drawTopBar(null),
};

function calls(): void {
  const d = session.day;
  const left = TUNING.maxCalls - d.calls.length;
  panel(
    `<div id="say"><h2>Time for ${left === 1 ? 'one more call' : 'two calls'}</h2><div id="calls">${d.setup.callers
      .map(
        (k) =>
          `<button class="call" id="call-${k}" ${d.calls.includes(k) ? 'disabled' : ''}><strong>${CALLERS[k].name}</strong>${CALLERS[k].tease}</button>`,
      )
      .join('')}</div></div>`,
  );
  for (const k of d.setup.callers)
    click(`#call-${k}`, () => {
      if (!apply(d, { type: 'call', who: k })) return;
      play('ring');
      hushAll();
      after(0.55, () => answer(k));
      if (d.calls.length < TUNING.maxCalls) calls();
      else contracts();
    });
}

function contracts(): void {
  const d = session.day;
  const taken = d.contracts.filter((k) => k.status === 'open').length;
  const board = d.board.map((id) => tradeable(id).name).join(', ');
  const offers = d.contracts
    .map(
      (k, i) =>
        `<button class="offer" id="offer-${i}" aria-pressed="${k.status === 'open'}"><em>${esc(k.from)}</em><strong>${esc(k.title)}</strong>${esc(k.pitch)}<span><b>Pays ${money(k.reward)}</b>. Fail: lose ${money(k.forfeit)}</span></button>`,
    )
    .join('');
  panel(`<div id="say"><h2>${offers ? `Take up to two jobs${taken ? `. ${taken} taken` : ''}` : 'Ready when you are'}</h2>${offers ? `<div id="offers">${offers}</div>` : ''}
    <div class="row"><button class="go" id="bell">Ring the bell</button><span>On the board today: ${board}</span></div></div>`);
  d.contracts.forEach((_, i) =>
    click(`#offer-${i}`, () => {
      play(apply(d, { type: 'contract', index: i }) ? 'clunk' : 'bad');
      contracts();
    }),
  );
  click('#bell', () => {
    apply(d, { type: 'ring' });
    $('#bell').blur();
    go(market);
  });
}
