import { $, clamp, esc } from '../ui/dom';
import { ownerMark, stallIcon } from '../ui/drawings';
import { session } from '../app/session';
import { apply, exposed, deal, highTide, ledger } from '../sim/day';
import { stand, type StandId } from '../sim/content';
import type { Day, Moment } from '../sim/types';
import { client } from '../story/clients';
import { POWERS } from '../story/powers';
import { progress } from '../story/terms';

/** The middle window: whoever wants something from you this second, and how you're doing with everything you promised. */

const PLATE =
  '<svg viewBox="0 0 120 60" role="img" aria-label="A collection plate"><ellipse cx="60" cy="36" rx="56" ry="19" fill="#a89d86" stroke="#0a090b" stroke-width="2"/><ellipse cx="60" cy="32" rx="44" ry="12" fill="#5b5548"/><circle cx="44" cy="30" r="7" fill="#d8ceb6"/><circle cx="72" cy="33" r="7" fill="#d8ceb6"/><path d="M60 2v16M54 8h12" stroke="#b48ae6" stroke-width="5"/></svg>';
const SLOT =
  '<svg viewBox="0 0 120 120" role="img" aria-label="The eye has gone flat and round, with a slot in it"><circle cx="60" cy="60" r="57" fill="#d8ceb6" stroke="#0a090b" stroke-width="3"/><circle cx="60" cy="60" r="50" fill="none" stroke="#35b8a6" stroke-width="10" stroke-dasharray="17 22"/><circle cx="60" cy="60" r="38" fill="#d8ceb6" stroke="#0a090b" stroke-width="3"/><rect x="53" y="30" width="14" height="60" rx="7" fill="#0a090b"/></svg>';

/** What the thing in front of you is, and what you can press. Pressing is always optional. */
function offer(m: Moment, d: Day): string {
  const b = (n: number, inside: string, cls = ''): string => `<button data-n="${n}" class="${cls}">${inside}</button>`;
  switch (m.who) {
    case 'council': {
      const boxes = [0, 1, 2].map((i) => b(0, i < m.done ? '✓' : 'Stamp', `form ${i < m.done ? 'done' : ''}`)).join('');
      return `<b>Stamp it 3 times</b><div>${boxes}</div>`;
    }
    case 'church':
    case 'bay':
      // He can't take what you haven't got.
      return `<b>${m.who === 'church' ? 'Spare a chip?' : 'It wants feeding'}</b><div><button data-n="0" class="pic" ${d.hand < 1 ? 'disabled' : ''}>${m.who === 'church' ? PLATE : SLOT}</button></div>${d.hand < 1 ? '<small>Empty pot</small>' : ''}`;
    default: {
      const what = stand(m.pictures[m.answer]).short;
      return `<b>Human? Pick ${esc(what)}</b><div>${m.pictures.map((id, i) => b(i, stallIcon(id), 'shot')).join('')}</div>`;
    }
  }
}

function words(m: Moment, d: Day): string {
  const names = m.targets.map((id) => stand(id).short).join(' and ');
  switch (m.kind) {
    case 'still':
      return d.t < m.at ? 'Hands off in a moment…' : 'No *trades*';
    case 'says':
      return `${m.dir > 0 ? 'Buy' : 'Short'} ${names}!`;
    case 'grace':
      return `Leave ${names} alone`;
    case 'drill':
      return 'All positions *Out*!';
    case 'race':
      return d.pos[m.targets[0]] ? `Switch or re-enter *${names}*!` : `Beat him to *${names}*!`;
    default:
      return m.who === 'hoshino' && d.t >= m.at ? 'Buy or Short costs 1' : client(m.who as never).foe;
  }
}

/** Draws it, if it's changed. */
export function drawMoment(): void {
  const d = session.day;
  const box = $('#moment');
  const m = d.phase === 'market' ? d.moment : null;
  box.hidden = !m;
  if (!m) return void (box.dataset.h = '');
  const face = m.kind === 'offer' ? POWERS[m.who as 'bay'].face : m.who;
  const t = m.kind === 'offer' ? offer(m, d) : `<b>${esc(words(m, d)).replace(/\*(.+?)\*/g, '<em>$1</em>')}</b>`;
  const html = `<canvas data-who="${face}" data-mood="${m.kind === 'foe' ? -1 : 0.4}"></canvas><div class="ask">${t}</div><i class="run"></i>`;
  if (box.dataset.h !== html) {
    box.innerHTML = box.dataset.h = html;
    box.className = `${m.kind} ${m.who}`;
  }
  // It fills up as a warning, and runs down once it counts.
  const waiting = d.t < m.at && m.kind !== 'foe';
  const u = waiting
    ? (d.t - m.from) / (m.at - m.from)
    : (m.until - d.t) / Math.max(0.1, m.until - (m.kind === 'foe' && m.who !== 'hoshino' ? m.from : m.at));
  box.querySelector<HTMLElement>('.run')!.style.transform = `scaleX(${clamp(u).toFixed(3)})`;
  box.classList.toggle('waiting', waiting);
}

/** Presses reach the rules through here, and come back as an answer. */
export function wireMoment(after: (ok: boolean) => void): void {
  $('#moment').onpointerdown = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-n]');
    if (!b || b.disabled) return;
    e.preventDefault();
    after(apply(session.day, { type: 'answer', n: Number(b.dataset.n) }));
  };
}

/** A face, and how far through it you are. One for each promise. */
export function promises(): string[] {
  const d = session.day;
  const on = d.jobs.map((j) => {
    const open = j.status === 'open';
    const t = open ? progress(j) : '';
    return `<i class="pill ${j.status}"><canvas data-who="${j.client}" data-mood="${open ? 0.2 : j.status === 'kept' ? 0.9 : -1}"></canvas>${t}</i>`;
  });
  if (d.task) {
    const { who, status } = d.task;
    const cls = status === 'missed' ? 'gone' : status;
    on.unshift(`<i class="pill task ${cls}" style="--own:var(--${who})">${ownerMark(who)}</i>`);
  }
  if (d.blessed)
    on.push(
      `<i class="pill next ${d.blessed < 0 ? 'bad' : ''}"aria-label="Your next win">★${d.blessed > 0 ? '+' : '−'}${Math.abs(d.blessed)}</i>`,
    );
  return on;
}

/** What a deal has waiting for you, in as few characters as it takes. */
export function due(d: Day, id: StandId): string {
  const { is, free } = deal(d, id);
  const l = ledger(d, id);
  const good = (t: string | number): string => `<b class="up">${t}</b>`;
  const bad = (t: string | number): string => (free ? '' : `<b class="down">${t}</b>`);
  switch (is) {
    case 'expenses':
      return l.claimed ? bad('−1') : good('paid');
    case 'forgive':
      return l.last === 'lost' ? good('+3') : l.last === 'won' ? bad('−1') : '';
    case 'penance':
      return l.saved ? good(`+${l.saved}`) : '';
    case 'multi': {
      const n = Math.min(3, d.board.filter((k) => k !== id && exposed(d, k)).length);
      return n ? good(`+${n}`) : bad('−1');
    }
    case 'tidy':
      return good('save 2') + bad('−1');
    case 'matched':
      return good('×1½') + bad('−2');
    case 'rounded':
      return good('×1½') + bad('×1¼');
    case 'deep':
      return good('max +4') + bad('×1½');
    case 'hungry':
      return l.run ? good(`+${Math.min(3, l.run)}`) + bad(`−${l.extra + 1}`) : '';
    case 'tide':
      return highTide(d) ? good('+2') : bad('−1');
    default:
      return '';
  }
}
