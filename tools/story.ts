/**
 * Clicks through the whole seven-day story in the real build, answering every client and every phone call.
 * Fails if anything breaks, gets stuck or says "undefined". Run `npm run build` first, then `npm run story`.
 * Give it a web address to test the live site instead: `npm run story -- https://…`
 */
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = process.argv[2] ? null : await preview({ preview: { port: 5198 }, logLevel: 'error' });
const address = process.argv[2] ?? server!.resolvedUrls!.local[0];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors: string[] = [];
p.on('pageerror', (e) => errors.push(e.message));
await p.addInitScript(`window.__manual = true`);
await p.goto(address);
await p.waitForFunction(`'game' in window`);
await p.evaluate(`game.session.forcedSeed = ${process.env.SEED ?? 3}`);

const pass = (s: number) => p.evaluate(`for (let i = 0; i < ${s * 12}; i++) game.frame(1 / 12)`);
const scene = () => p.evaluate(`game.sceneName()`) as Promise<string>;
/** Presses the first of these that is there and can be pressed. */
const press = (...q: string[]) =>
  p.evaluate(`(() => {
    for (const q of ${JSON.stringify(q)}) {
      const e = document.querySelector(q);
      if (!e || e.disabled || !e.getClientRects().length) continue;
      e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1 }));
      e.click();
      return q;
    }
    return '';
  })()`) as Promise<string>;

const seen = new Set<string>();
let last = '';
let still = 0;

let cards = 0;
let calls = 0;
const moments: Record<string, number> = {};
let trail = '';
let didPier = 0;
await pass(1);
for (let i = 0; i < 6000 && !errors.length; i++) {
  const now = await scene();
  const text = (await p.evaluate(`document.body.innerText`)) as string;
  if (now === 'pit' && /[£%]|\dp\b/.test(text))
    errors.push(`money in the pit: ${text.match(/.{0,30}([£%]|\dp\b).{0,20}/)?.[0]}`);
  if (/undefined|NaN|\[object/.test(text))
    errors.push(`bad text in ${now}: ${text.match(/.{0,40}(undefined|NaN|\[object).{0,40}/)?.[0]}`);
  const day = (await p.evaluate(`game.session.campaign?.day ?? 0`)) as number;
  if (`${day} ${now}` !== trail) console.log((trail = `${day} ${now}`));
  seen.add(now);
  if (now === 'menu' && seen.has('shop')) break;
  if (now === 'edition') console.log(text);
  let did = '';
  if (await press('#shutbook')) {
    cards++;
    await pass(0.2);
    continue;
  }
  if (now === 'pit' && (await p.evaluate(`game.session.day.phase`)) === 'market') {
    did = (await p.evaluate(`(() => {
      const d = game.session.day, u = game.session.director.blocked?.until;
      const b = (q) => document.querySelector(q)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      if (u) { b('#' + (u.do === 'close' ? 'cash' : u.do) + '-' + u.id); return 'told'; }
      if (d.moment?.kind === 'offer') b('[data-n="' + d.moment.answer + '"]');
      if (d.moment?.kind === 'slide' && d.t >= d.moment.at) b('#moment [data-n]');
      if(d.moment?.kind==='grace'&&d.moment.done>=5)b('#moment [data-n]');
      if(d.desk.bonus>0)document.querySelector('#takeBay')?.click();
      if (d.moment?.kind === 'still') return 'still';
      for (const id of d.board) {
        const s = d.stands[id], age = d.t - s.since;
        if (!d.pos[id] && s.phase === 'gather') b((id === 'land' ? '#short-' : '#buy-') + id);
        else if (d.pos[id] && (age > 6 || s.phase === 'dazed' || s.phase === 'calm')) b('#cash-' + id);
      }
      return 'trade';
    })()`)) as string;
    const m = (await p.evaluate(
      `(() => { const m = game.session.day.moment; return m ? m.kind + ' ' + m.who : ''; })()`,
    )) as string;
    if (m) moments[m] = (moments[m] ?? 0) + 1;
    await pass(0.25);
  } else if (await p.evaluate(`!!document.querySelector('canvas[data-toy]') && !document.querySelector('#next')`)) {
    // Shaking on it. The picture knows which button is right, and nothing's right while the eye is open.
    const want = (await p.evaluate(`document.querySelector('canvas[data-toy]').dataset.want ?? ''`)) as string;
    if (want) did = await press('#toy-' + want);
    await pass(0.25);
  } else {
    did = await press(
      '#new',
      '#firstbuy:enabled',
      '#firstout:enabled',
      '#begin',
      '#down',
      '#hurry',
      '#next',
      '[id^=see-]:not(:disabled)',
      '[id^=pickup-]',
      '#fine',
      `.training:has(.window:not([inert])) [data-n="${await p.evaluate("document.querySelector('.training .window')?.dataset.want")}"]`,
      '#bell',
      '#pour',
      // Nothing lets go of it, so one press pays the lot.
      '#pay',
      '[id^=seat-]',
      ...(now === 'office' && didPier !== day ? ['#passage:enabled'] : []),
      '#back-office',
      '[data-take][aria-pressed=false]:not(.full *)',
      '#lock',
      '#sail',
      '#more',
      '#menu',
      '#sleep',
      '#leave',
      '#on',
      '#dawn',
    );
    if (did === '#passage:enabled') didPier = day;
    if (did === '#fine') calls++;

    await pass(0.5);
  }
  const state = (await p.evaluate(
    `game.sceneName() + (document.querySelector('canvas[data-toy]') ? game.clock.now : '') + game.session.day.t + document.body.innerText`,
  )) as string;
  still = state === last ? still + 1 : 0;
  last = state;
  if (still > 60)
    errors.push(
      `stuck in ${now} on day ${day}. Last press: ${did || 'nothing to press'}. Screen says: ${text.slice(0, 400)}`,
    );
}
if (calls !== 6) errors.push(`only ${calls} phone calls`);
if (cards !== 8) errors.push(`${cards} cards for eight stalls`);
console.log(`Moments: ${Object.keys(moments).sort().join(', ')}`);
for (const s of ['pack', 'pier', 'ending', 'edition', 'shop']) if (!seen.has(s)) errors.push(`never reached the ${s}`);
await browser.close();
await server?.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('The whole story played through.');
