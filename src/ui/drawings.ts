/** Small pictures used inside the HTML screens. A picture that stands for a word always carries that word for screen readers. */
import type { Owner, StandId } from '../sim/types';
import { broadside } from './bay';
import { drawFace } from './faces';
import { drawOn, stamp, x } from './ink';

export function printBay(cv: HTMLCanvasElement) {
  drawOn(cv, 900, 270, () => {
    x.translate(450, 216);
    x.scale(0.86, 0.86);
    broadside(0, true);
  });
}

const svg = (box: string, inside: string, label: string, cls: string): string =>
  `<svg class="${cls}" viewBox="${box}" role="img" aria-label="${label}"><title>${label}</title>${inside}</svg>`;

/** A chip, face up, with how many on it. */
export const chipIcon = (n: number | string): string => {
  const edge = Array.from(
    { length: 8 },
    (_, i) => `<path d="M21.5 2Q26 0 30.5 2L29 8H23Z" fill="#b3141b" transform="rotate(${i * 45} 26 26)"/>`,
  ).join('');
  return svg(
    '0 0 52 52',
    `<circle cx="26" cy="26" r="25" fill="#d8ceb6" stroke="#0a090b" stroke-width="1.5"/>${edge}<circle cx="26" cy="26" r="21" fill="none" stroke="#0a090b" stroke-dasharray="1 2.3"/><circle cx="26" cy="26" r="18.5" fill="#d8ceb6" stroke="#0a090b" stroke-width="1.5"/><text x="26" y="${String(n).length > 2 ? 33 : 35}" text-anchor="middle" font-family="Grenze Gotisch" font-weight="700" font-size="${Math.min(27, 62 / String(n).length)}" fill="#0a090b">${n}</text>`,
    `${n} chip${n === 1 ? '' : 's'}`,
    'chip',
  );
};

const INK = 'fill="none" stroke="#0a090b" stroke-width="3.4" stroke-linecap="round"';
const FACES = [
  // Furious: red, and all teeth.
  `<circle cx="24" cy="24" r="22.5" fill="#d9382f" stroke="#0a090b" stroke-width="2"/><path d="M9 14l12 7M39 14l-12 7" ${INK}/><circle cx="16" cy="23" r="3"/><circle cx="32" cy="23" r="3"/><path d="M12 39q12-12 24 0z"/><path d="M17 36v-3M21 35v-3M27 35v-3M31 36v-3" stroke="#d8ceb6" stroke-width="2"/>`,
  `<circle cx="24" cy="24" r="22.5" fill="#f5c542" stroke="#0a090b" stroke-width="2"/><path d="M11 16l9 4M37 16l-9 4" ${INK}/><circle cx="16" cy="24" r="3"/><circle cx="32" cy="24" r="3"/><path d="M15 37q9-8 18 0" ${INK}/>`,
  `<circle cx="24" cy="24" r="22.5" fill="#d8ceb6" stroke="#0a090b" stroke-width="2"/><circle cx="16" cy="20" r="3"/><circle cx="32" cy="20" r="3"/><path d="M15 32q9 4 18 0" ${INK}/>`,
  // Fond: eyes shut, beaming.
  `<circle cx="24" cy="24" r="22.5" fill="#8ed162" stroke="#0a090b" stroke-width="2"/><path d="M11 20q5-7 10 0M27 20q5-7 10 0" ${INK}/><path d="M11 27q13 4 26 0q-2 14-13 14t-13-14z"/><path d="M14 29q10 3 20 0l-1 4q-9 2-18 0z" fill="#d8ceb6"/>`,
];
const FEELING = ['Furious', 'Cross', 'Fine', 'Fond'];
/** How somebody feels about you. */
export const moodFace = (m: number): string => svg('0 0 48 48', FACES[m], FEELING[m], 'face');

const MARK: Record<Owner, [string, string, string]> = {
  council: [
    'The Council',
    '#6f9fe3',
    '<path d="M8 36h32v5H8zM14 8h20v26H14z"/><path d="M14 27h20v5H14z" fill="#0a090b"/>',
  ],
  church: [
    'The Church',
    '#b48ae6',
    '<path d="M18 20h12v22H18z"/><path d="M24 3c-7 9-5 15 0 15s7-6 0-15z"/><path d="M10 41h28v4H10z"/>',
  ],
  machine: [
    'The Machine',
    '#e879b4',
    '<path d="M6 14h36v28H6z"/><path d="M15 13L10 3M33 13l5-10" stroke="#e879b4" stroke-width="3"/><path d="M14 21h6v6h-6zM28 21h6v6h-6zM14 33h20v4H14z" fill="#0a090b"/>',
  ],
  bay: [
    'The bay',
    '#35b8a6',
    '<path d="M10 45C6 22 14 5 30 5c12 0 14 15 4 16-5 0-6-6-2-7-9-3-12 12-6 31z"/><path d="M17 34h.1M17 26h.1M20 18h.1" stroke="#0a090b" stroke-width="5" stroke-linecap="round"/>',
  ],
  pip: [
    'Pip',
    '#f28b3c',
    '<path d="M11 14h26l-5 30H16z"/><path d="M26 13l6-10" stroke="#f28b3c" stroke-width="4"/><path d="M14 22h20l-1 5H15z" fill="#0a090b"/>',
  ],
};
/** Who owns something. Always the same shape and the same colour. */
export const ownerMark = (o: Owner): string =>
  svg('0 0 48 48', `<g fill="${MARK[o][1]}">${MARK[o][2]}</g>`, MARK[o][0], 'mark');

const STALLS: Record<StandId, [string, string]> = {
  harbour: [
    'Harbour',
    '<path d="M6 30L24 12l18 18v4H6z"/><path d="M4 39q5-6 10 0t10 0 10 0 10 0" fill="none" stroke="#35b8a6" stroke-width="4"/>',
  ],
  candle: ['Candles', '<path d="M17 20h14v22H17z"/><path d="M24 3c-7 9-5 14 0 14s7-5 0-14z" fill="#f5c542"/>'],
  lemon: [
    'Lemonade',
    '<path d="M11 14h26l-5 30H16z"/><path d="M26 13l6-10" stroke="#d8ceb6" stroke-width="4"/><path d="M14 22h20l-1 6H15z" fill="#f5c542"/>',
  ],
  miracle: [
    'Miracles',
    '<ellipse cx="24" cy="10" rx="14" ry="5" fill="none" stroke="#f5c542" stroke-width="4"/><path d="M12 44c0-20 4-24 12-24s12 4 12 24z"/>',
  ],
  lifeboat: [
    'Lifeboats',
    '<path d="M4 24h40l-7 14H11z"/><circle cx="15" cy="17" r="5"/><circle cx="26" cy="17" r="5"/><circle cx="36" cy="18" r="4"/>',
  ],
  auction: [
    'Auctions',
    '<path transform="rotate(-36 24 24)" d="M4 19H28V9H43V38H28V26H4Z"/><path d="M21 42H45" stroke="#f5c542" stroke-width="5"/>',
  ],
  land: [
    'Railway',
    '<path d="M5 13h29v19H5zM29 7h7v10h-7zM34 21l10 7-10 5z"/><circle cx="12" cy="34" r="5"/><circle cx="29" cy="34" r="5"/><path d="M3 43h42" stroke="#d8ceb6" stroke-width="3"/>',
  ],
  machine: [
    'Machine',
    '<path d="M6 8h36v26H6z"/><path d="M11 28l7-9 6 5 10-12" fill="none" stroke="#0a090b" stroke-width="3"/><path d="M12 44l5-10M36 44l-5-10" stroke="#d8ceb6" stroke-width="3"/>',
  ],
};
/** A stall, as small as it can be and still be itself. */
export const stallIcon = (id: StandId): string =>
  svg('0 0 48 48', `<g fill="#d8ceb6">${STALLS[id][1]}</g>`, STALLS[id][0], 'stall');

/** A telephone, off the hook if it's being talked into. */
export const PHONE = `<svg class="phone" viewBox="0 0 120 100" role="img" aria-label="A telephone"><path d="M24 92l10-38q4-12 18-12h16q14 0 18 12l10 38z" fill="#17151a" stroke="#d8ceb6" stroke-width="3"/><circle cx="60" cy="68" r="16" fill="#d8ceb6"/><circle cx="60" cy="68" r="6" fill="#17151a"/><path class="handset" d="M10 40Q8 14 30 14h60q22 0 20 26H86q0-12-10-12H44q-10 0-10 12z" fill="#17151a" stroke="#d8ceb6" stroke-width="3"/></svg>`;

export const BELL = `<svg viewBox="0 0 120 130" aria-hidden="true" stroke="#0a090b" stroke-linejoin="round" fill="#d8ceb6" stroke-width="3">
<circle cx="60" cy="12" r="9"/><circle cx="60" cy="12" r="3" fill="#0a090b"/>
<circle cx="60" cy="114" r="13" fill="#a89d86"/><path d="M54 116q0 5 6 6" fill="none" stroke="#d8ceb6"/>
<path d="M60 16C29 16 31 47 26 70Q23 90 9 100L110 101Q96 88 94 66C91 41 89 16 60 16Z"/>
<path fill="#0a090b" stroke="none" d="M61 18Q81 24 81 64Q80 85 88 96H104Q93 85 90 58Q90 20 61 18ZM35 70Q35 35 51 29Q42 35 35 70Z"/>
<path fill="none" stroke="#d8ceb6" stroke-width="1.6" d="M76 25Q86 36 87 61T101 98M84 58Q83 87 94 96"/>
<path fill="none" d="M33 38Q60 32 87 37M26 73Q55 69 94 74M22 84Q60 78 98 84"/>
<path d="M11 95Q60 88 108 95L114 107Q58 115 5 107Z" fill="#b3141b"/><path d="M15 99L56 95L22 101Z" stroke="none"/>
</svg>`;

/** Draws somebody's head and shoulders on every canvas marked `data-who`. Call it once a frame while they're on screen. */
const drawn = new WeakMap<HTMLCanvasElement, number>();
/** Twelve drawings a second, like the people in the office, and a new face straight away. They take turns. */
export function portraits(t: number): void {
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-who]').forEach((cv, i) => {
    const beat = Math.floor(t * 12 + (i % 6) / 6);
    if (drawn.get(cv) === beat) return;
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    if (!w || !h) return;
    drawn.set(cv, beat);
    drawOn(cv, w, h, () => {
      // Head and shoulders if there's room, and only the head if there isn't.
      const near = h < 90;
      const tall = h > 36 && ['mags', 'dray', 'bishop', 'vane', 'thrupp'].includes(cv.dataset.who!);
      const k = near ? h / (tall ? 200 : 128) : h / (tall ? 236 : 200);
      x.translate(w / 2, near ? h * (tall ? 1.18 : 1.27) : h);
      x.scale(k, k);
      drawFace(cv.dataset.who!, { t, swell: 1, talk: 0, look: 0, mood: Number(cv.dataset.mood ?? 0) });
    });
  });
}

const cuts = new Map<StandId, HTMLImageElement>();
export function emblem(id: StandId, X: number, Y: number, size: number) {
  if (!cuts.has(id)) {
    const img = new Image();
    img.src =
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(
        stallIcon(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" '),
      );
    cuts.set(id, img);
  }
  const img = cuts.get(id)!;
  if (!img.naturalWidth) return;
  const half = size / 2;
  x.save();
  x.translate(X, Y);
  stamp(`emblem ${id} ${size.toFixed(1)}`, [-half, -half, half, half], () =>
    x.drawImage(img, -half, -half, size, size),
  );
  x.restore();
}
