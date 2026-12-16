import { $, esc, money } from '../ui/dom';
import { click, drawTopBar, overlay, panel, pin } from '../ui/chrome';
import { after, clock } from '../ui/clock';
import { play } from '../ui/audio';
import { hushAll, mumble, say } from '../ui/talk';
import { kick, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { refresh, ringBell, session } from '../app/session';
import { clash, gossip, opener, terms, type Promise_ } from '../story/campaign';
import { client, visitOn, type ClientId, type Deal, type Visit } from '../story/clients';
import { CROSS, FOND, MOODS } from '../story/mood';
import { inFull, inShort } from '../story/terms';
import { showContracts } from './contracts';
import { pit } from './pit';
import { showPaper } from './paper';

const PITCH: Record<ClientId, number> = { pellow: 330, hoshino: 170, pip: 520, crumb: 260, thrupp: 130, vane: 210 };
const DEALS: Record<Deal, string> = {
  push: 'A quarter more pay. A bigger penalty',
  scheme: 'They help in the Pit. Two fifths less pay',
  listen: 'Normal pay, and something true',
};
const goalOf = (v: Visit) => ({ ...v.job, goal: v.job.goal ?? 0 });

/** 7am to 9am. You see everybody. There's no clock, and the bell won't ring until they've all been heard. */
export const room: Scene = {
  name: 'room',
  enter() {
    view.stage = 'morning';
    overlay('');
    $('#read').hidden = false;
    click('#read', () => {
      const back = () => {
        overlay('');
        room.enter();
      };
      hushAll();
      showPaper(back, 'Put it down');
    });
    $('#deals').hidden = !session.promises.some((p) => p.taken);
    click('#deals', () => showContracts(() => overlay('')));
    if (!session.promises.length) {
      let at = 0.3;
      for (const l of session.script.morning) {
        after(at, () => !view.visitor && say(l.who, l.text, l.seconds ?? 4.5));
        at += (l.seconds ?? 4.5) - 0.8;
      }
    }
    waiting();
  },
  update() {
    const n = session.script.clients.length;
    const mins = Math.round((120 * session.promises.length) / Math.max(1, n));
    drawTopBar(`${7 + Math.floor(mins / 60)}.${String(mins % 60).padStart(2, '0')}am`);
  },
  exit() {
    view.visitor = null;
    $('#read').hidden = $('#deals').hidden = true;
  },
};

const visit = (id: ClientId): Visit => visitOn(id, session.campaign.day)!;

function waiting(): void {
  view.visitor = null;
  const ids = session.script.clients;
  const left = ids.filter((id) => !session.promises.some((p) => p.client === id));
  const cards = ids
    .map((id) => {
      const done = session.promises.find((p) => p.client === id);
      const c = client(id);
      const r = session.campaign.clients[id];
      const mood = r.last ? `<i class="mood m${r.mood}">${MOODS[r.mood]}</i>` : '';
      return `<button class="call" id="see-${id}" ${done ? 'disabled' : ''}><strong>${esc(c.name)} ${mood}</strong>${
        done
          ? `<b>${done.taken ? 'Signed' : 'Refused'}.</b> ${esc(inShort(goalOf(visit(id))))}`
          : `Wants: ${esc(inShort(goalOf(visit(id))))}`
      }</button>`;
    })
    .join('');
  panel(`<div id="say"><h2>${left.length ? 'Waiting to see you' : 'That’s everyone'}</h2><div id="calls" style="--n:${ids.length}">${cards}</div>
    <div class="row"><button class="go ${left.length ? 'q' : ''}" id="bell" ${left.length ? 'disabled' : ''}>Ring the bell</button><span>${
      left.length
        ? `The bell won’t ring till you’ve seen ${left.length === 1 ? esc(client(left[0]).name) : 'them all'}.`
        : 'It’s nine o’clock.'
    }</span></div></div>`);
  for (const id of left) click(`#see-${id}`, () => meet(id));
  click('#bell', () => {
    if (left.length) return;
    ringBell();
    go(pit);
  });
}

/** A short conversation that writes a contract. */
function meet(id: ClientId): void {
  const c = client(id);
  const v = visit(id);
  const camp = session.campaign;
  hushAll();
  play('ring');
  view.visitor = id;
  view.visitorMood = 0.15;
  panel(`<div id="say" class="meet"><h2>${esc(c.name)}</h2><div id="words"></div><div id="choices"></div></div>`);

  const speak = (lines: string[], mood = 0.1): void => {
    const said = lines.filter(Boolean);
    $('#words').innerHTML = said.map((l) => `<p>${esc(l).replace(/\*(.+?)\*/g, '<em>$1</em>')}</p>`).join('');
    const all = said.join(' ');
    view.visitorTalk = clock.now + Math.min(3, all.length * 0.04);
    view.visitorMood = mood;
    mumble(PITCH[id], all);
  };
  const choose = (html: string): void => void ($('#choices').innerHTML = html);

  // Nothing is settled until it's signed, so you can always go back a step.
  const back = (label: string, to: () => void): void => {
    $('#choices').insertAdjacentHTML('beforeend', `<button class="link back" id="back">← ${label}</button>`);
    click('#back', to);
  };
  const talk = (again = false): void => {
    speak([again ? '' : opener(camp, v, id), v.want]);
    choose(
      `<div class="asks">${v.ask.map((a, i) => `<button class="ask" id="ask-${i}">${esc(a.say)}</button>`).join('')}</div>`,
    );
    v.ask.forEach((a, i) => click(`#ask-${i}`, () => deals(a.back, a.opens)));
    back('Ask them to wait', () => {
      hushAll();
      waiting();
    });
  };
  const deals = (reply: string, opens: [Deal, Deal]): void => {
    speak([reply], 0.25);
    choose(
      `<div class="deal">${opens.map((d) => `<button class="go q" id="deal-${d}">${esc(c.deals[d])}<span>${DEALS[d]}</span></button>`).join('')}</div>`,
    );
    for (const d of opens) click(`#deal-${d}`, () => contract(d, () => deals(reply, opens)));
    back('Ask something else', () => talk(true));
  };
  const contract = (deal: Deal, undo: () => void): void => {
    // What they know, they tell you once you've signed. Otherwise you could ask, go back, and owe them nothing.
    const said =
      deal === 'push' ? v.push : deal === 'scheme' ? v.scheme.back : 'Sign first. Then I’ll tell you something.';
    if (deal === 'push') play('cash');
    speak([said], deal === 'push' ? 0.6 : 0.3);
    const t = terms(camp, id, v, deal);
    const against = session.promises.filter((p) => p.taken && clash(p.visit, v));
    const mood = camp.clients[id].mood;
    const no =
      camp.day < 3
        ? `${c.name} won’t forget it.`
        : mood === CROSS || mood === 0
          ? `Already ${MOODS[mood]}. ${c.sabotage}, today.`
          : `${c.name} will be ${MOODS[mood - 1]}.`;
    const note = deal === 'scheme' ? v.scheme.note : deal === 'listen' ? v.listen.note : '';
    const shown = deal === 'listen' ? '' : note;
    play('flip');
    choose(`<div class="contract"><div class="sheet"><h3>${esc(v.job.title)}</h3><p class="must">${esc(inFull(goalOf(v)))}</p>
        <p>Pays <b class="gain">${money(t.reward)}</b>. ${money(t.advance)} of it now.<br>Fail, and you give that back and lose <b class="loss">${money(t.forfeit)}</b> more.</p>
        ${shown ? `<p class="tipoff">${esc(shown)}</p>` : ''}${mood === FOND ? '<p class="fond">A fifth extra, because they like you.</p>' : ''}
        ${against
          .map((p) => {
            const worst = clash(p.visit, v) === 'never';
            return `<p class="clash ${worst ? '' : 'careful'}">You have already promised ${esc(client(p.client).name)}: ${esc(inFull(goalOf(p.visit)))} <b>${worst ? 'You can’t keep both.' : 'You can do both, but not at once.'}</b></p>`;
          })
          .join('')}</div>
      <div class="stamps"><button class="go" id="take">Take the job<span>${money(t.advance)} on your desk now</span></button>
      <button class="go q" id="refuse">Refuse the job<span>${esc(no)}</span></button></div></div>`);
    back('Talk about the deal again', undo);
    const decide = (taken: boolean): void => {
      $('#back')?.remove();
      const p: Promise_ = { client: id, visit: v, deal, taken };
      session.promises.push(p);
      refresh();
      play('stamp');
      kick(9);
      $('.sheet').insertAdjacentHTML(
        'beforeend',
        `<b class="stamp ${taken ? '' : 'no'}">${taken ? 'Signed' : 'Refused'}</b>`,
      );
      const threat = !taken && camp.day >= 3 && mood <= CROSS ? c.threat : '';
      speak(
        [taken && deal === 'listen' ? v.listen.back : '', taken ? v.yes : v.no, threat || gossip(camp, id)],
        taken ? 0.8 : threat ? -1 : -0.6,
      );
      if (taken && note) pin(note);
      if (taken && deal === 'listen') $('.sheet').insertAdjacentHTML('beforeend', `<p class="tipoff">${esc(note)}</p>`);
      $('#deals').hidden = !session.promises.some((q) => q.taken);
      $('.stamps').innerHTML = `<button class="go" id="next">Next</button>`;
      click('#next', waiting);
    };
    click('#take', () => decide(true));
    click('#refuse', () => decide(false));
  };
  talk();
}
