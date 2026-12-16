import { $, esc } from '../ui/dom';
import { click, drawTopBar, overlay, panel, showTopBar, unpinAll } from '../ui/chrome';
import { after } from '../ui/clock';
import { play } from '../ui/audio';
import { hushAll, mime, say } from '../ui/talk';
import { kick, resetView, view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { save } from '../app/save';
import { openDay, session } from '../app/session';
import { RULES, STANDS, stand, type Owner, type Power, type StandId } from '../sim/content';
import { farFor, frontPage, known, nextDay, ownerOf, proposals, ring } from '../story/campaign';
import { DAYS } from '../story/days';
import { CROSS, FOND, MOODS } from '../story/mood';
import { roomMood } from '../story/lines';
import { ORDER, POWERS, isAllowed, type Far } from '../story/powers';
import { paper } from './paper';

const FAR: Record<Far, string> = {
  notice: 'Tomorrow only, because they’re cross with you',
  law: 'Stays until somebody overturns it',
  parade: 'They’re Fond of you: it takes two goes to overturn, and tomorrow starts 20 seconds late',
};
const TERM: Record<Far, string> = { notice: 'for a day', law: 'for good', parade: 'for good, with a parade' };
const who = (o: Owner): string => (o === 'pip' ? 'Pip' : POWERS[o].short);
/** The same name in the middle of a sentence. */
const mid = (o: Owner): string => who(o).replace(/^The /, 'the ');

/** After hours. You ring one of them, talk them into something, and it's true in the morning. */
export const evening: Scene = {
  name: 'evening',
  enter() {
    const c = session.campaign;
    resetView();
    view.stage = 'evening';
    view.god = view.godT = 0.45 + c.day * 0.02;
    view.dark = view.darkT = 0.42;
    overlay('');
    unpinAll();
    showTopBar(true);
    const m = roomMood(c);
    after(0.8, () => {
      if (m) say(m.who, m.text, 5);
      else if (c.day === 1)
        say('mags', 'Nobody goes home, you know. They ring people. You get *one* call before the line goes.', 6);
    });
    refused = new Set();
    if (c.rung) office(true);
    else office(false);
  },
  update: () => drawTopBar('After hours'),
};

const tomorrow = (): StandId[] => DAYS[Math.min(DAYS.length, session.campaign.day + 1) - 1].board;

/** Who has which stall. Tomorrow's are marked, because those are the ones that will matter first. */
function town(): string {
  const c = session.campaign;
  const next = tomorrow();
  return `<div class="town"><b>Who runs what</b>${STANDS.filter((s) => known(c).includes(s.id))
    .map((s) => {
      const by = ownerOf(c, s.id);
      return `<span class="law-${by} ${next.includes(s.id) ? 'next' : ''}" title="${esc(c.laws[s.id] ? RULES[s.id][by] : s.trait)}">${esc(s.short)}<i>${esc(who(by))}</i></span>`;
    })
    .join('')}</div>`;
}

/** Who you've turned down tonight. They don't ask twice. */
let refused = new Set<Power>();

function office(rung: boolean): void {
  const c = session.campaign;
  const wants = proposals(c);
  const powers = ORDER.filter(isAllowed);
  const cards = powers
    .map((p) => {
      const P = POWERS[p];
      const m = c.powers[p];
      const id = wants[p];
      const note = refused.has(p)
        ? 'Turned down.'
        : id
          ? `Wants: ${stand(id).short}, ${TERM[farFor(c, p)]}`
          : 'Wants nothing tonight.';
      return `<button class="call power law-${p}" id="talk-${p}" ${rung || !id || refused.has(p) ? 'disabled' : ''}><strong>${esc(P.short)} <i class="mood m${m}">${MOODS[m]}</i></strong>${esc(note)}<em>${esc(P.doing[m])}</em></button>`;
    })
    .join('');
  panel(`<div id="say"><h2>${rung ? 'You’ve had your call' : 'One favour a night. Who do you ring?'}</h2><div id="calls" class="four-up" style="--n:4">${cards}</div>${town()}
    <div class="row"><button class="go ${rung ? '' : 'q'}" id="light">Put out the light</button><span>${rung ? 'It’ll be in the paper.' : 'Or ring nobody. They’ll carry on without you.'}</span></div></div>`);
  if (!rung) for (const p of powers) if (wants[p]) click(`#talk-${p}`, () => talk(p, wants[p]!));
  click('#light', sleep);
}

/** Tomorrow's front page, exactly as it will run if you say yes. */
function press(p: Power, id: StandId): string {
  const c = session.campaign;
  const page = frontPage(p, id, farFor(c, p));
  const was = ownerOf(c, id);
  const now = c.laws[id] ? ` ${RULES[id][was]}` : '';
  const tight = (c.laws[id]?.hold ?? 1) > 1;
  return `<div class="mast">Tomorrow’s Argus, if you say yes</div><h3>${esc(page.title)}</h3><p>${esc(page.text)}</p>
    <p class="law-${p} newrule"><b>${esc(stand(id).name)}</b>${esc(page.rule ?? '')}</p>
    <p class="was">At the moment it’s ${esc(mid(was))}’s.${esc(now)}${tight ? ' That’s nailed on: this will only loosen it.' : was !== p ? ` ${esc(who(was))} won’t like this.` : ''}</p>`;
}

/** The same shape as the waiting room: they talk, you say yes or no, and they say one more thing. */
function talk(p: Power, id: StandId): void {
  const c = session.campaign;
  const P = POWERS[p];
  const mood = c.powers[p];
  const far = farFor(c, p);
  hushAll();
  play(p === 'bay' ? 'ring' : 'ding');
  const speak = (text: string): void => {
    $('#words').innerHTML = esc(text).replace(/\*(.+?)\*/g, '<em>$1</em>');
    mime(P.through, text.replace(/\*/g, ''));
  };
  panel(`<div id="say" class="meet talk"><div class="chat"><h2>${esc(P.colleague)} <i class="mood m${mood}">${esc(P.short)}: ${MOODS[mood]}</i></h2><div id="words"></div>
    <div id="choices"><div class="deal"><button class="go" id="agree">${esc(P.laws[id].say)}<span>${esc(FAR[far])}${mood <= CROSS ? '. They’ll bill you a chip' : ''}</span></button>
    <button class="go q" id="no">Not tonight<span>Nothing changes. You can ring somebody else</span></button></div></div></div><article id="press">${press(p, id)}</article></div>`);
  speak(P.trouble[c.calls[p] % P.trouble.length]);

  click('#no', () => {
    refused.add(p);
    speak(P.no);
    play('clunk');
    $('#press').style.opacity = '0.35';
    $('#choices').innerHTML = '<div class="row"><button class="go q" id="done">Ring off</button></div>';
    click('#done', () => {
      hushAll();
      office(false);
    });
  });
  click('#agree', () => {
    const was = ownerOf(c, id);
    const before = { ...c.powers };
    const story = ring(c, p, id);
    save(c);
    speak(
      [P.laws[id].back, P.far[far], mood === FOND ? P.fond : mood <= CROSS ? P.cross : ''].filter(Boolean).join(' '),
    );
    $('#press .mast').textContent = 'Tomorrow’s Argus';
    $('#press h3').textContent = story.title;
    $('#press .newrule').innerHTML = `<b>${esc(stand(id).name)}</b>${esc(story.rule ?? '')}`;
    $('#press .was').remove();
    $('#press').insertAdjacentHTML('beforeend', '<b class="stamp">To print</b>');
    play('stamp');
    kick(10);
    const moved = ORDER.filter((q) => c.powers[q] !== before[q]).map(
      (q) => `${POWERS[q].short} is now ${MOODS[c.powers[q]]}.`,
    );
    if (was !== p && was !== 'pip') moved.push(`${POWERS[was].short} will probably answer this overnight.`);
    if (mood <= CROSS) moved.push('One chip less tomorrow.');
    $('#choices').innerHTML =
      `<p class="changes">${esc(moved.join(' '))}</p><div class="row"><button class="go" id="light">Put out the light</button></div>`;
    click('#light', sleep);
  });
}

function sleep(): void {
  const c = session.campaign;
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
}
