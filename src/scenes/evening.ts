import { $, esc, money } from '../ui/dom';
import { click, drawTopBar, overlay, panel, showTopBar, unpinAll } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { hushAll, mime, say as speak } from '../ui/talk';
import { resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { save } from '../app/save';
import { openDay, session } from '../app/session';
import { nextDay, say } from '../story/campaign';
import { FACTIONS, feeling, talkFor, type Faction, type Reply, type Talk } from '../story/factions';
import { paper } from './paper';

let talked = new Set<Faction>();

/** After hours. No clock, no limit. Everybody is tired and honest. You end it by putting out the light. */
export const evening: Scene = {
  name: 'evening',
  enter() {
    resetView();
    view.stage = 'evening';
    view.god = view.godT = 0.45;
    view.dark = view.darkT = 0.42;
    talked = new Set();
    overlay('');
    unpinAll();
    showTopBar(true);
    after(0.8, () => !talked.size && speak('mags', 'Kettle’s on. Nobody’s going home, are they?', 4));
    office();
  },
  update: () => drawTopBar('After hours'),
};

function office(): void {
  const c = session.campaign!;
  panel(
    `<div id="say"><h2>Who do you want to talk to?</h2><div id="calls" style="--n:4">${(
      Object.keys(FACTIONS) as Faction[]
    )
      .map(
        (f) =>
          `<button class="call" id="talk-${f}" ${talked.has(f) ? 'disabled' : ''}><strong>${esc(FACTIONS[f].who)}</strong>${esc(FACTIONS[f].name)}<span class="feel" style="--f:${(c.favour[f] + 4) / 8}"><i></i></span><em>${esc(feeling(c.favour[f]))}</em></button>`,
      )
      .join(
        '',
      )}</div><div class="row"><button class="go" id="light">Put out the light</button><span>${talked.size ? 'Tomorrow is already changing.' : 'Or just go to bed.'}</span></div></div>`,
  );
  for (const f of Object.keys(FACTIONS) as Faction[])
    if (!talked.has(f))
      click(`#talk-${f}`, () => {
        hushAll();
        if (f === 'deep') play('ring');
        const t = talkFor(f, c.favour[f], c.heard);
        if (t) step(f, t, 'start');
      });
  click('#light', () => {
    play('out');
    hushAll();
    view.lamp = 0;
    view.darkT = 1;
    panel('');
    after(1.4, () => {
      nextDay(c);
      save(c);
      openDay(c);
      go(paper);
    });
  });
}

function step(f: Faction, t: Talk, at: string): void {
  const s = t.steps[at];
  mime(FACTIONS[f].through, s.text);
  panel(
    `<div id="say" class="meet"><h2>${esc(FACTIONS[f].who)}</h2><p id="words">${esc(s.text)}</p><div class="asks">${s.replies.map((r, i) => `<button class="ask" id="reply-${i}">${esc(r.say)}</button>`).join('')}</div></div>`,
  );
  s.replies.forEach((r, i) => click(`#reply-${i}`, () => answer(f, t, r)));
}

function answer(f: Faction, t: Talk, r: Reply): void {
  const c = session.campaign!;
  const before = { ...c.favour };
  say(c, t.id, r);
  if (r.to) return step(f, t, r.to);
  talked.add(f);
  save(c);
  play(r.cash && r.cash > 0 ? 'cash' : 'clunk');
  mime(FACTIONS[f].through, r.back ?? '…');
  const changes = (Object.keys(FACTIONS) as Faction[])
    .filter((k) => c.favour[k] !== before[k])
    .map((k) => `${FACTIONS[k].name} ${c.favour[k] > before[k] ? 'likes you more' : 'likes you less'}.`);
  if (r.cash) changes.push(r.cash > 0 ? `You took ${money(r.cash)}.` : `It cost ${money(-r.cash)}.`);
  if (r.tomorrow) changes.push('You’ll read about this tomorrow.');
  panel(
    `<div id="say" class="meet"><h2>${esc(FACTIONS[f].who)}</h2><p id="words">${esc(r.back ?? '…')}</p><p class="changes">${esc(changes.join(' ') || 'Nothing changes. It was nice, though.')}</p><div class="row"><button class="go" id="done">Back to the kettle</button></div></div>`,
  );
  click('#done', () => {
    hushAll();
    office();
  });
  $('#done').focus({ preventScroll: true });
}
