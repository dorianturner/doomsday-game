/** The sea, the wall, and the houses behind it. */
import { metresLeft, type Day } from '../sim/day';

export function gauge(d: Day): string {
  const H = 230,
    m = 15,
    wall = 10,
    lev = wall - metresLeft(d),
    y = (v: number) => H - 30 - v * m,
    f = lev >= wall;
  const L = d.side && f;
  return `<svg viewBox="0 0 620 ${H}" role="img" aria-label="Sea at ${lev} metres, wall at ${wall} metres"><path d="M60 ${H}C40 70 130 26 190 34s110 80 96 ${H - 34}z" fill="#2c2932"/><circle cx="150" cy="84" r="15" fill="#d8ceb6"/><circle cx="212" cy="76" r="21" fill="#d8ceb6"/><ellipse cx="156" cy="84" rx="4" ry="11" fill="#050406"/><ellipse cx="220" cy="76" rx="5" ry="16" fill="#050406"/>
 <g><path d="M372 ${H - 8}v-46l22-18 22 18v46zM430 ${H - 8}v-34h44v34zM490 ${H - 8}v-58l20-16 20 16v58zM546 ${H - 8}v-38l18-14 18 14v38z" fill="#17151a"/>${[
   [386, 182],
   [402, 182],
   [442, 200],
   [458, 200],
   [500, 172],
   [514, 172],
   [500, 194],
   [558, 196],
 ]
   .map((p) => `<rect x="${p[0]}" y="${p[1]}" width="8" height="10" fill="${L ? '#0a090b' : '#d8ceb6'}"/>`)
   .join('')}</g>
 <path d="M0 ${y(lev)}q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V${H}H0z" fill="#3d4f55"/>${f ? `<path d="M300 ${y(lev) + 4}Q350 ${y(lev)} 372 ${H - 70}q20-8 40 0t40 0 40 0 40 0 40 0 48 0V${H}H300z" fill="#3d4f55" opacity=".93"/>` : ''}
 <rect x="320" y="${y(wall)}" width="24" height="${H - y(wall)}" fill="#a89d86"/><rect x="336" y="${y(wall)}" width="8" height="${H - y(wall)}" fill="#6a6252"/><text x="356" y="${y(wall) + 8}" fill="#d8ceb6" font-size="17" font-family="Grenze,serif" font-weight="600">Wall 10m</text><text x="14" y="${Math.max(24, y(lev) - 14)}" fill="#d8ceb6" font-size="20" font-family="Grenze,serif" font-weight="600">Sea ${lev}m</text></svg>`;
}
