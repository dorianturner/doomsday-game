import { $, clamp, esc, money } from '../ui/dom';
import { click, overlay } from '../ui/chrome';
import { play } from '../ui/audio';
import { view } from '../ui/view';
import { go, type Scene } from '../app/flow';
import { clearSave, save } from '../app/save';
import { openDay, session } from '../app/session';
import { floodChance, night as settle, type Day } from '../sim/day';
import { bankDay, isLastDay, nextDay, script, seatsAffordable } from '../story/campaign';
import { nightNote, nightTitle } from '../story/lines';
import { ending } from './ending';
import { paper } from './paper';

/** The ledger. In the story it leads to tomorrow, and on the last night it sells you seats. */
export const night: Scene = {
  name: 'night',
  enter() {
    view.stage = 'night';
    const d = session.day;
    const c = session.campaign;
    const n = settle(d);
    const lastNight = !c || isLastDay(c);
    const price = d.seatPrice;
    if (c) bankDay(c, d);
    const seats = c ? seatsAffordable(c, price) : n.seats;
    const wall = floodChance({ ...d, shown: 0 });
    const tomorrow = c && !lastNight ? script({ ...c, day: c.day + 1 }).setup.seatPrice : 0;
    const names = ['You', 'Mags', n.nameTaken ? 'The junior' : 'Oswin'];

    overlay(`<section class="end"><h1>${nightTitle(d)}</h1><p>${nightNote(d, money, d.cash / (d.flooded ? wall : 1 - wall))}</p>${chart(d)}
      <div class="led"><span>The desk finished with</span><b>${money(n.gross)}</b>
        ${d.owed ? `<span>${n.nameTaken ? 'Line Four couldn’t be paid. It took Oswin’s name instead. Nobody can remember it.' : 'Line Four, repaid'}</span><b>${n.repaid ? `-${money(d.owed)}` : ''}</b>` : ''}
        ${c ? `<span>In the bank</span><b>${money(c.bank)}</b>` : ''}
        <span>${lastNight ? 'A seat on the ship' : 'A seat today, and tomorrow'}${d.calls.includes('penny') ? '. PENNY booked one too, so it costs more' : ''}</span><b>${money(price)}${tomorrow ? ` → ${money(tomorrow)}` : ''}</b></div>
      ${
        lastNight
          ? `<p><b>${seats === 3 ? 'You can save everyone.' : seats ? `You can afford ${seats === 1 ? 'one seat' : 'two seats'}. Who goes?` : 'You can’t afford a single seat.'}</b></p>
           ${seats ? `<div class="who">${names.map((x, i) => `<button id="seat-${i}">${esc(x)}<small></small></button>`).join('')}</div>` : ''}
           <div class="row"><button class="go" id="sail">${seats ? 'Sail' : 'Watch it leave'}</button></div>`
          : `<p><b>${seats === 3 ? 'Today, that would save everyone. The ship doesn’t sail until day 30.' : seats ? `Today, that would buy ${seats === 1 ? 'one seat' : 'two seats'}.` : 'Not enough for a seat yet.'}</b></p>
           <div class="row"><button class="go" id="tomorrow">Come in tomorrow</button></div>`
      }
      </section>`);

    if (!lastNight && c) {
      nextDay(c);
      save(c);
      click('#tomorrow', () => {
        openDay(c);
        go(paper);
      });
      return;
    }
    if (c) clearSave();
    const aboard = [seats === 3, seats === 3, seats === 3];
    const draw = (): void =>
      names.forEach((_, i) => {
        const b = $(`#seat-${i}`);
        if (!b) return;
        b.setAttribute('aria-pressed', String(aboard[i]));
        b.querySelector('small')!.textContent = aboard[i] ? 'on the ship' : 'left behind';
      });
    draw();
    if (seats)
      names.forEach((_, i) =>
        click(`#seat-${i}`, () => {
          if (!aboard[i] && aboard.filter(Boolean).length >= seats) return play('bad');
          aboard[i] = !aboard[i];
          play('seat');
          draw();
        }),
      );
    click('#sail', () => {
      if (seats && !aboard.some(Boolean)) return play('bad');
      go(ending({ you: aboard[0], mags: aboard[1], oswin: aboard[2] }, n));
    });
  },
};

/** The day's money, with the exact moment you were richest marked on it. */
function chart(d: Day): string {
  const v = d.wealth;
  const top = Math.max(...v, 1);
  const at = v.indexOf(top);
  const X = (i: number) => 14 + (i / Math.max(1, v.length - 1)) * 572;
  const Y = (m: number) => 138 - (m / top) * 108;
  const line = v.map((m, i) => `L${X(i).toFixed(1)} ${Y(m).toFixed(1)}`).join('');
  const label = `${d.ending === 'won' ? 'Now' : 'You had'} ${money(top)}${d.ending === 'lost' ? '. Here.' : ''}`;
  return `<svg viewBox="0 0 600 150" role="img" aria-label="Your money through the day, peaking at ${money(top)}"><path d="M14 138${line}L586 138z" fill="#17151a"/>
    <circle cx="${X(at)}" cy="${Y(top)}" r="7" fill="#b3141b"/><text x="${clamp(X(at), 120, 470)}" y="20" text-anchor="middle" font-size="18" font-weight="600" font-family="Grenze,serif" fill="#0a090b">${label}</text></svg>`;
}
