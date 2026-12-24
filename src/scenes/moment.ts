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

/** The window itself becomes the control. Keep the stock drawings identical to their cards. */
export function offer(m: Pick<Moment, 'kind' | 'who' | 'done' | 'pictures' | 'answer'>, hand: number): string {
  const button = (n: number, name: string, inside: string, disabled = false) =>
    `<button type="button" data-n="${n}" aria-label="${esc(name)}" ${disabled ? 'disabled' : ''}>${inside}</button>`;
  if (m.kind === 'slide') return button(0, 'Catch the lemonade', '');
  if (m.kind === 'grace') return button(0, 'Skim ' + m.done + ' chips', '');
  if (m.who === 'machine') {
    return (
      `<div class="print">${stallIcon(m.pictures[m.answer])}</div>` +
      m.pictures.map((id, i) => button(i, stand(id).short, stallIcon(id))).join('')
    );
  }
  const svg = (art: string) =>
    `<svg viewBox="0 0 240 100" aria-hidden="true" fill="var(--bone)" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round">${art}</svg>`;
  if (m.who === 'council') {
    const papers = [0, 1, 2]
      .map(
        (i) => `<g transform="translate(${35 + i * 58} 28) rotate(${i * 5 - 5} 24 32)">
 <path d="M0 0H35L48 13V66H0ZM35 0V13H48"/><path d="M6 14h21M6 23h35M6 32h31M6 41h35M6 50h21" opacity=".55"/>
 ${i < m.done ? '<circle cx="25" cy="42" r="17" stroke="var(--council)" stroke-width="5"/><path d="M15 41l8 9 14-19" fill="none" stroke-width="5"/>' : ''}</g>`,
      )
      .join('');
    return button(
      0,
      `Stamp form ${m.done + 1} of 3`,
      svg(
        papers +
          `<g transform="translate(${59 + m.done * 58} 2)"><path class="bob" d="M-21 32V22L-6 20Q-18 -1 0 0T6 20L21 22V32Z" fill="var(--council)"/></g>`,
      ),
    );
  }
  const coin =
    '<g class="bob"><circle cx="120" cy="23" r="20"/><circle cx="120" cy="23" r="16" fill="none" stroke="var(--red)" stroke-dasharray="9 8" stroke-width="5"/><path d="M120 12v21m-8-9 8 9 8-9" fill="none" stroke-width="4"/></g>';
  const plate = `<path d="M14 51L61 63L53 99H6Z" fill="var(--church)"/><path d="M58 62Q74 52 86 63L157 81Q158 96 103 96L51 88Z"/>
 <path d="M56 60Q65 87 120 87T184 60Z" fill="#a89d86"/><ellipse cx="120" cy="60" rx="64" ry="13" fill="#5b5548"/><path d="M77 18V48M66 28H88" stroke="var(--church)" stroke-width="7"/>`;
  const slot = `<path d="M18 61Q120 -10 222 61Q120 133 18 61Z" fill="var(--bay)"/><circle cx="120" cy="61" r="37"/><circle cx="120" cy="61" r="31" fill="none" stroke="var(--bay)" stroke-width="7" stroke-dasharray="14 10"/><rect x="99" y="56" width="42" height="10" rx="5" fill="var(--ink)"/>`;
  return button(
    0,
    m.who === 'church' ? 'Put one chip in the plate' : 'Feed the eye one chip',
    svg((m.who === 'church' ? plate : slot) + coin),
    hand < 1,
  );
}

function words(m: Moment, d: Day): string {
  const names = m.targets.map((id) => stand(id).short).join(' and ');
  switch (m.kind) {
    case 'still':
      return d.t < m.at ? 'Hands off in a moment…' : 'No *trades*';
    case 'slide':
      return d.t < m.at ? 'Pip has slid a lemonade' : '*Catch* it';
    case 'grace':
      return `Skim ${m.done} before the Bishop turns`;
    case 'drill':
      return 'All positions *Out*!';
    case 'dare':
      return `Vane bets you can’t win at ${names}`;
    default:
      return m.who === 'hoshino' && d.t >= m.at
        ? 'Buy or Short costs 1'
        : client(m.who as never).foe + (names ? ' · ' + names : '');
  }
}

/** Draws it, if it's changed. */
export function drawMoment(): void {
  const d = session.day;
  const box = $('#moment');
  const m = d.phase === 'market' ? d.moment : null;
  box.hidden = !m;
  if (!m) return void (box.dataset.h = '');
  const asking = m.kind === 'offer';
  const label = asking
    ? m.who === 'machine'
      ? 'Pick ' + stand(m.pictures[m.answer]).short
      : POWERS[m.who as 'bay'].how
    : words(m, d).replaceAll('*', '');
  const html = (asking || m.kind === 'grace' || m.kind === 'slide' ? offer(m, d.hand) : '') + '<i class="run"></i>';
  if (box.ariaLabel !== label) box.ariaLabel = label;
  if (box.dataset.h !== html) {
    const focus = box.contains(document.activeElement);
    box.innerHTML = box.dataset.h = html;
    if (focus) box.querySelector('button')?.focus({ preventScroll: true });
  }
  const cls = m.kind + ' ' + m.who;
  if (box.className !== cls) box.className = cls;
  // The eye itself times the observation and its warning. Other callers run down.
  const u = (m.until - d.t) / Math.max(0.1, m.until - m.from);
  box.querySelector<HTMLElement>('.run')!.style.transform = `scaleX(${clamp(u).toFixed(3)})`;
}

/** Presses reach the rules through here, and come back as an answer. */
export function wireMoment(after: (ok: boolean) => void): void {
  const respond = (e: MouseEvent) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-n]');
    if (!b || b.disabled) return;
    e.preventDefault();
    after(apply(session.day, { type: 'answer', n: Number(b.dataset.n) }));
  };
  $('#moment').onpointerdown = respond;
  $('#moment').onclick = (e) => {
    if (e.detail === 0) respond(e);
  };
}

/** A face, and how far through it you are. One for each promise. */
export function promises(): string[] {
  const d = session.day;
  const on = d.jobs.map((j) => {
    const open = j.status === 'open';
    const active = d.moment?.who === j.client && d.moment.kind !== 'foe';
    const pending = active ? (d.moment?.pending ?? 0) : 0;
    const label = esc(client(j.client).name + ' ' + progress(j) + ', ' + j.earned + ' earned, ' + j.status);
    return `<i data-job="${j.client}" aria-label="${label}" role="img" class="pill contract ${j.status} ${active ? 'active' : ''}"><canvas data-who="${j.client}" data-mood="${open ? 0.2 : j.status === 'kept' ? 0.9 : -1}"></canvas>${open ? `<i class="stake"></i>${j.pays + pending}<i class="progress" style="width:${(100 * j.have) / j.need}%"></i>` : ''}</i>`;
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
