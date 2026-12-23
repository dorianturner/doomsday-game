import { money, clamp } from '../ui/dom';
import { NAMES, nextTicket, onSale, type Campaign } from '../story/campaign';

export function ticket(c: Campaign) {
  const fare = nextTicket(c);
  return `<div class="passage"><svg viewBox="0 0 132 74" aria-hidden="true">
 <path d="M4 44H128L105 65H24Z M21 39V20H96L114 39Z M38 2H51V16H38Z M64 2H77V16H64Z" fill="currentColor"/>
 ${NAMES.map((n, i) => `<circle cx="${40 + 23 * i}" cy="30" r="6" fill="${c.tickets.includes(n) ? 'var(--soon)' : 'var(--bone)'}"/>`).join('')}
 </svg><div><b>${fare === null ? 'All aboard' : 'Ticket ' + (c.tickets.length + 1) + ' · ' + money(c.bank) + ' / ' + money(fare)}</b>
 <div class="inkline"><i style="width:${100 * (fare ? clamp(c.bank / fare) : 1)}%"></i></div>
 <small>${c.tickets.join(' · ') || 'Last sailing · Day seven'}${!onSale(c) ? ' · On sale night three' : fare && c.bank >= fare ? ' · Ready to book' : ''}</small></div></div>`;
}
