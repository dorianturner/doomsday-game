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
import { eyeing, frontPage, known, nextDay, ownerOf, reallyFar, ring } from '../story/campaign';
import { DAYS } from '../story/days';
import { CROSS, FOND, MOODS } from '../story/mood';
import { roomMood } from '../story/lines';
import { ORDER, POWERS, isAllowed, type Far } from '../story/powers';
import { paper } from './paper';

const FARS: Far[] = ['notice', 'law', 'parade'];
const FAR: Record<Far, string> = {
  notice: 'Tomorrow only, then it comes down',
  law: 'Stays until somebody overturns it',
  parade: 'Stays, and takes two goes to overturn. Tomorrow starts 20 seconds late',
};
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

function office(rung: boolean): void {
  const c = session.campaign;
  const powers = ORDER.filter(isAllowed);
  const cards = powers
    .map((p) => {
      const P = POWERS[p];
      const m = c.powers[p];
      const could = eyeing(c, p).map((id) => stand(id).short);
      return `<button class="call power law-${p}" id="talk-${p}" ${rung || !could.length ? 'disabled' : ''}><strong>${esc(P.short)} <i class="mood m${m}">${MOODS[m]}</i></strong>${esc(P.doing[m])}<em>Could do something about ${esc(list(could))}</em></button>`;
    })
    .join('');
  panel(`<div id="say"><h2>${rung ? 'You’ve had your call' : 'One call, before the line goes. Who do you ring?'}</h2><div id="calls" class="four-up" style="--n:4">${cards}</div>${town()}
    <div class="row"><button class="go ${rung ? '' : 'q'}" id="light">Put out the light</button><span>${rung ? 'It’ll be in the paper.' : 'Or ring nobody. They’ll carry on without you.'}</span></div></div>`);
  if (!rung) for (const p of powers) click(`#talk-${p}`, () => talk(p));
  click('#light', sleep);
}
const list = (a: string[]): string =>
  a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} or ${a[a.length - 1]}`;

/** The page that will run tomorrow, as it stands. It changes while you talk. */
function press(p: Power, id: StandId | null, far: Far, set = false): void {
  const c = session.campaign;
  const e = $('#press');
  if (!id) {
    e.innerHTML = `<div class="mast">The Grimble Argus</div><h3 class="blank">Tomorrow’s front page</h3><p>Nothing yet. They’re holding it for you.</p>`;
    return;
  }
  const page = frontPage(p, id, set ? far : reallyFar(c, p, far));
  const was = ownerOf(c, id);
  const now = c.laws[id] ? RULES[id][was] : 'Nothing special.';
  const tight = (c.laws[id]?.hold ?? 1) > 1;
  e.innerHTML = `<div class="mast">The Grimble Argus</div><h3>${esc(page.title)}</h3><p>${esc(page.text)}</p>
    <p class="law-${p} newrule"><b>${esc(stand(id).name)}</b>${esc(page.rule ?? '')}</p>
    ${set ? '' : `<p class="was">At the moment it’s ${esc(mid(was))}’s. ${esc(now)}${tight ? ' That’s nailed on: this will only loosen it.' : was !== p ? ` ${esc(who(was))} won’t like this.` : ''}</p>`}`;
  e.classList.remove('flip');
  void e.offsetWidth;
  e.classList.add('flip');
}

function talk(p: Power): void {
  const c = session.campaign;
  const P = POWERS[p];
  hushAll();
  play(p === 'bay' ? 'ring' : 'ding');
  const speak = (text: string): void => {
    $('#words').innerHTML = text.replace(/[&<>]/g, (x) => `&#${x.charCodeAt(0)};`).replace(/\*(.+?)\*/g, '<em>$1</em>');
    mime(P.through, text.replace(/\*/g, ''));
  };
  panel(
    `<div id="say" class="meet talk"><div class="chat"><h2>${esc(P.colleague)} <i class="mood m${c.powers[p]}">${esc(P.short)}: ${MOODS[c.powers[p]]}</i></h2><div id="words"></div><div id="choices"></div></div><article id="press"></article></div>`,
  );
  press(p, null, 'law');

  const what = (): void => {
    speak(P.trouble[c.calls[p] % P.trouble.length]);
    const ids = eyeing(c, p);
    $('#choices').innerHTML =
      `<div class="asks">${ids.map((id) => `<button class="ask" id="about-${id}">${esc(P.laws[id].say)}<small>${esc(stand(id).short)}${tomorrow().includes(id) ? ', open tomorrow' : ''}</small></button>`).join('')}<button class="link" id="hang">Ring off</button></div>`;
    for (const id of ids) {
      const b = $(`#about-${id}`);
      b.onpointerenter = () => press(p, id, 'law');
      click(`#about-${id}`, () => how(id));
    }
    click('#hang', () => {
      hushAll();
      office(false);
    });
  };
  const how = (id: StandId): void => {
    speak(P.laws[id].back);
    play('flip');
    press(p, id, 'notice');
    const fond = c.powers[p] === FOND;
    const cross = c.powers[p] <= CROSS;
    $('#choices').innerHTML =
      `<div class="asks">${FARS.map((f) => `<button class="ask" id="far-${f}">${esc(P.far[f].say)}<small>${esc(FAR[f])}</small></button>`).join('')}<button class="link" id="else">Suggest something else</button></div>
      ${fond ? '<p class="changes">They’re Fond of you. They’ll go one further than you say.</p>' : cross ? `<p class="changes">They’re ${MOODS[c.powers[p]]}. They’ll do it, and take a chip off tomorrow’s desk.</p>` : ''}`;
    for (const f of FARS) {
      const b = $(`#far-${f}`);
      b.onpointerenter = b.onfocus = () => press(p, id, f);
      click(`#far-${f}`, () => agreed(id, f));
    }
    click('#else', () => {
      press(p, null, 'law');
      what();
    });
  };
  const agreed = (id: StandId, asked: Far): void => {
    const was = ownerOf(c, id);
    const mood = c.powers[p];
    const before = { ...c.powers };
    const far = reallyFar(c, p, asked);
    const story = ring(c, p, id, asked);
    save(c);
    speak([P.far[far].back, mood === FOND ? P.fond : mood <= CROSS ? P.cross : ''].filter(Boolean).join(' '));
    press(p, id, far, true);
    $('#press h3').textContent = story.title;
    $('#press .newrule').innerHTML = `<b>${esc(stand(id).name)}</b>${esc(story.rule ?? '')}`;
    $('#press').insertAdjacentHTML('beforeend', '<b class="stamp">To print</b>');
    play('stamp');
    kick(10);
    const moved = ORDER.filter((q) => c.powers[q] !== before[q]).map(
      (q) => `${POWERS[q].short} is now ${MOODS[c.powers[q]]}.`,
    );
    if (was !== p && was !== 'pip') moved.push(`${POWERS[was].short} will probably answer this overnight.`);
    if (mood <= CROSS) moved.push('One chip less tomorrow.');
    $('#choices').innerHTML =
      `<p class="changes">${esc(moved.join(' '))}</p><div class="row"><button class="go" id="light">Put out the light</button><button class="link" id="done">Look around first</button></div>`;
    click('#light', sleep);
    click('#done', () => {
      hushAll();
      office(true);
    });
  };
  what();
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
