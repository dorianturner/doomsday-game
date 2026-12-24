/**
 * Films every scene in a real browser, so you can watch the lot without playing it. `npm run reel`, then open reel/index.html.
 * One set only: `npm run reel -- night`. There's no sound: the browser that films it can't record any.
 */
import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { chromium, type Page } from 'playwright';
import { createServer } from 'vite';
import { newCampaign, type Campaign } from '../src/story/campaign';
import { CLIENTS } from '../src/story/clients';
import { FILMS } from '../src/story/nights';
import type { Name } from '../src/story/campaign';

const SIZE = { width: 1280, height: 720 };
const OUT = 'reel';
interface Clip {
  id: string;
  set: string;
  title: string;
  /** Where it starts, or null for somebody who's never played. */
  save: Partial<Campaign> | null;
  friends?: boolean;
  film: (c: Camera) => Promise<void>;
}
interface Camera {
  p: Page;
  /** Gets on with it, without filming. */
  skip: (seconds: number) => Promise<void>;
  /** Lets it run, as it would for a player. */
  roll: (seconds: number) => Promise<void>;
  press: (...q: string[]) => Promise<string>;
  /** Presses through a scene, at a reading pace, until this is true. */
  through: (until: string, q: string[], pace?: number) => Promise<void>;
  /** The clip starts here. */
  action: () => void;
  mark: (what: string) => void;
}
const at = 'game.sceneName()';

/** Trades like somebody in a hurry, up to a moment in the day. */
const trade = (to: number): string => `(() => {
  const s = game.session;
  for (let i = 0; i < 4000 && game.sceneName() === 'pit' && !(s.day.phase === 'market' && s.day.t >= ${to}); i++) {
    const d = s.day;
    document.querySelector('#book:not([hidden]) #shutbook')?.click();
    const b = (q) => document.querySelector(q)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    if (d.phase === 'market')
      for (const id of d.board) {
        const p = d.stands[id];
        if (!d.pos[id] && p.phase === 'gather') b((id === 'land' ? '#short-' : '#buy-') + id);
        else if (d.pos[id] && (d.t - p.since > 6 || p.phase === 'dazed' || p.phase === 'calm')) b('#cash-' + id);
      }
    else for (const q of ['#bell', '#begin', '#pour']) document.querySelector(q)?.click();
    for (let k = 0; k < 3; k++) game.frame(1 / 12);
  }
})()`;

/** Everything there is to press before the bell. The handshake knows which button is right. */
const WORK = [
  'toy',
  '#next',
  '#more',
  '#down',
  '#begin',
  '[id^=pickup-]:enabled',
  '#fine',
  'favour',
  '[id^=see-]:enabled',
  '#bell',
];
const THINGS = ['kettle', 'cat', 'typewriter'];
/** Everything after the last bell. */
const ending = (tickets: Name[], bank: number, friends: boolean, title: string): Clip => ({
  id: `ending-${tickets.length}`,
  set: 'The ending',
  title,
  friends,
  save: { day: 7, evening: true, atOffice: true, rung: true, tickets, bank },
  async film(c) {
    await c.skip(1);
    await c.press('#hurry');
    await c.press('#sleep');
    await c.skip(0.5);
    await c.press('#leave');
    c.action();
    c.mark('Locking up');
    await c.roll(2);
    for (const t of THINGS) {
      await c.press(`[data-take=${t}]`);
      await c.roll(2.4);
    }
    await c.press('#lock');
    c.mark('The ship');
    await c.roll(2);
    await c.press('#sail');
    let last = '';
    for (let i = 0; i < 400 && (await c.p.evaluate(at)) !== 'edition'; i++) {
      const scene = (await c.p.evaluate('game.view.fin?.scene ?? ""')) as string;
      if (scene && scene !== last) c.mark((last = scene) === 'wall' ? 'The wall' : 'The thing in the bay');
      // Whoever's talking gets read. Anything else takes as long as it takes.
      if (await c.p.evaluate("!!document.querySelector('.bub')")) {
        await c.roll(2.7);
        await c.press('#more');
      } else await c.roll(0.4);
    }
    c.mark('The last front page');
    await c.roll(6);
    await c.press('#menu');
    c.mark('We are open');
    await c.through(`${at} === 'menu'`, []);
    c.mark('The menu');
    await c.roll(4);
  },
});

const CLIPS: Clip[] = [
  {
    id: 'opening',
    set: 'The start',
    title: 'The last candle',
    save: null,
    async film(c) {
      await c.skip(1);
      c.action();
      c.mark('The menu');
      await c.roll(2.5);
      await c.press('#new');
      c.mark('The candle');
      await c.through(
        `${at} !== 'opening' && ${at} !== 'menu'`,
        ['#firstbuy:enabled', '#firstout:enabled', '#begin'],
        3.5,
      );
      await c.roll(1.5);
    },
  },
  ...[1, 4, 7].map((day): Clip => ({
    id: `morning-${day}`,
    set: 'Mornings',
    title: `Morning ${day}: the paper, who rings, and who comes in`,
    friends: true,
    // There's nothing to carry on from on the first day, so it plays the opening off camera.
    save: day === 1 ? null : { day, bank: 2e6 },
    async film(c) {
      for (let k = 0; day === 1 && k < 200 && (await c.p.evaluate(at)) !== 'paper'; k++) {
        await c.press('#new', '#firstbuy:enabled', '#firstout:enabled', '#begin');
        await c.skip(0.5);
      }
      await c.skip(0.5);
      c.action();
      c.mark('The paper');
      await c.roll(3);
      await c.press('#down', '#begin');
      await c.through(`${at} === 'pit'`, WORK, 1.7);
      await c.roll(1);
    },
  })),
  {
    id: 'last-day',
    set: 'The last day',
    title: 'Day seven: everything that happens, then the last count',
    friends: true,
    save: { day: 7, bank: 5e6, tickets: ['You'] },
    async film(c) {
      for (let i = 0; i < 80 && (await c.p.evaluate(at)) !== 'pit'; i++) {
        await c.press('#hurry', ...WORK);
        await c.skip(0.5);
      }
      await c.p.evaluate(trade(1));
      c.action();
      c.mark('The first bell');
      await c.roll(9);
      for (const [t, what] of [
        [37, 'The sea comes in'],
        [89, 'The horn'],
      ] as const) {
        await c.p.evaluate(trade(t));
        c.mark(what);
        await c.roll(10);
      }
      await c.p.evaluate(trade(999));
      c.mark('The last count');
      await c.through("!!document.querySelector('#on')", ['#pour']);
      await c.roll(4);
    },
  },
  {
    id: 'evening',
    set: 'Evenings',
    title: 'The office, after work',
    save: { day: 3, evening: true, atOffice: true, rung: true, bank: 3e6 },
    async film(c) {
      await c.skip(0.5);
      c.action();
      await c.roll(4);
      for (const who of ['mags', 'oswin', 'penny']) {
        await c.press(`#talk-${who}`);
        await c.roll(3.5);
      }
    },
  },
  {
    id: 'pier',
    set: 'Evenings',
    title: 'Paying for a seat',
    save: { day: 4, evening: true, atOffice: true, rung: true, bank: 4e7, tickets: ['Oswin'] },
    async film(c) {
      await c.skip(1);
      await c.press('#hurry');
      await c.press('#passage');
      c.action();
      await c.roll(2.5);
      await c.press('#pay');
      await c.roll(4.5);
      await c.press('#seat-You');
      await c.roll(5);
    },
  },
  ...FILMS.map((_, i): Clip => ({
    id: `night-${i + 1}`,
    set: 'Nights',
    title: `Night ${i + 1}`,
    friends: i % 2 === 0,
    save: { day: i + 1, evening: true, atOffice: true, rung: true, bank: 1e6 },
    async film(c) {
      await c.skip(1);
      await c.press('#hurry');
      await c.press('#sleep');
      await c.skip(0.2);
      await c.press('#leave');
      c.action();
      await c.through(`${at} !== 'night' && ${at} !== 'office'`, []);
    },
  })),
  ending(['You', 'Mags', 'Oswin'], 4e6, true, 'Everybody sails, and everybody likes you'),
  ending(['You'], 3e6, false, 'You go alone, and nobody likes you'),
  ending([], 2e6, true, 'Nobody sails'),
];

const server = await createServer({ server: { port: 5197, hmr: false }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
mkdirSync(OUT, { recursive: true });
const errors: string[] = [];
type Filmed = { id: string; set: string; title: string; from: number; marks: { at: number; what: string }[] };

async function film(clip: Clip): Promise<Filmed> {
  const context = await browser.newContext({ viewport: SIZE, recordVideo: { dir: `${OUT}/raw`, size: SIZE } });
  const p = await context.newPage();
  const began = Date.now();
  const now = (): number => (Date.now() - began) / 1000;
  p.on('pageerror', (e) => errors.push(`${clip.id}: ${e.message}`));
  await p.addInitScript('window.__manual = true');
  if (clip.save) {
    const c = { ...newCampaign(3), ...clip.save };
    for (const { id } of CLIENTS)
      c.clients[id] = { bond: clip.friends ? 2 : -2, last: clip.friends ? 'kept' : 'broken' };
    // Only the first time. The game's own saves have to stick after that.
    await p.addInitScript((s) => {
      if (sessionStorage.reel) return;
      sessionStorage.reel = '1';
      localStorage.setItem('thirty-days-left/campaign', s);
    }, JSON.stringify(c));
  }
  await p.goto(server.resolvedUrls!.local[0]);
  await p.waitForFunction("'game' in window");
  await p.evaluate(`(() => {
    game.session.forcedSeed = 11;
    let was = 0;
    const loop = (t) => { if (window.rolling && was) game.frame(Math.min(0.1, (t - was) / 1000)); was = t; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  })()`);
  const done: Filmed = { id: clip.id, set: clip.set, title: clip.title, from: 0, marks: [] };
  let ran = 0,
    took = 0;
  const c: Camera = {
    p,
    skip: (s) => p.evaluate(`for (let i = 0; i < ${Math.round(s * 12)}; i++) game.frame(1 / 12)`),
    async roll(s) {
      const before = (await p.evaluate('game.clock.now')) as number;
      await p.evaluate('window.rolling = true');
      await p.waitForTimeout(s * 1000);
      await p.evaluate('window.rolling = false');
      ran += ((await p.evaluate('game.clock.now')) as number) - before;
      took += s;
    },
    press: (...q) =>
      p.evaluate((all) => {
        for (let s of all) {
          if (s === 'toy') {
            const want = document.querySelector<HTMLElement>('canvas[data-toy]')?.dataset.want;
            if (!want) continue;
            s = '#toy-' + want;
          }
          if (s === 'favour') {
            const want = document.querySelector<HTMLElement>('.training .window:not([inert])')?.dataset.want;
            if (!want) continue;
            s = `.training [data-n="${want}"]`;
          }
          const e = document.querySelector<HTMLButtonElement>(s);
          if (!e || e.disabled || !e.getClientRects().length) continue;
          e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1 }));
          e.click();
          return s;
        }
        return '';
      }, q),
    async through(until, q, pace = 1) {
      for (let i = 0; i < 50; i++) {
        if (await p.evaluate(until)) return;
        await c.roll(pace);
        if (await p.evaluate(until)) return;
        if (q.length) await c.press(...q);
      }
      errors.push(`${clip.id}: never got to ${until}`);
    },
    action: () => void (done.from = now()),
    mark: (what) => void done.marks.push({ at: now(), what }),
  };
  if (clip.save) {
    await c.skip(0.5);
    await c.press('#new');
    await c.press('#carry');
  }
  try {
    await clip.film(c);
  } catch (e) {
    errors.push(`${clip.id}: ${(e as Error).message}`);
  }
  await context.close();
  await p.video()!.saveAs(`${OUT}/${clip.id}.webm`);
  await p.video()!.delete();
  console.log(`${clip.id}: ${Math.round(took)}s, at ${Math.round((ran / took) * 100)}% speed`);
  return done;
}

// Filming is real time, so several at once, longest first. Not so many that the pictures stutter.
const only = process.argv.slice(2);
const queue = CLIPS.filter((c) => !only.length || only.some((o) => c.id.includes(o))).sort(
  (a, b) => Number(b.id.startsWith('ending')) - Number(a.id.startsWith('ending')),
);
const fresh: Filmed[] = [];
await Promise.all(
  Array.from({ length: Math.max(1, Math.min(4, Math.floor(cpus().length / 4))) }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) fresh.push(await film(next));
  }),
);
await browser.close();
await server.close();

// Anything filmed before and not this time stays on the page.
const list = `${OUT}/clips.json`;
const before: Filmed[] = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : [];
const all = CLIPS.flatMap((c) => fresh.find((f) => f.id === c.id) ?? before.find((f) => f.id === c.id) ?? []);
writeFileSync(list, JSON.stringify(all, null, 1));
const sets = [...new Set(all.map((c) => c.set))];
writeFileSync(
  `${OUT}/index.html`,
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Shorting Doomsday: every scene</title>
<style>body{margin:0;padding:24px;background:#17151b;color:#d8cfb8;font:18px/1.35 Georgia,serif}h1,h2{margin:28px 0 10px}h1{margin-top:0}
.set{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,460px),1fr));gap:22px}video{width:100%;aspect-ratio:16/9;background:#000;display:block}
p{margin:8px 0 6px}button{font:inherit;font-size:16px;margin:0 6px 6px 0;padding:5px 11px;background:none;border:1px solid #8b8375;color:inherit;cursor:pointer}button:hover,button:focus-visible{background:#d8cfb8;color:#17151b}</style>
<h1>Every scene</h1><p>No sound. Press a name to jump to that part.</p>
${sets
  .map(
    (s) =>
      `<h2>${s}</h2><div class="set">${all
        .filter((c) => c.set === s)
        .map(
          (c) =>
            `<div><video id="${c.id}" controls muted preload="metadata" src="${c.id}.webm#t=${c.from.toFixed(1)}"></video><p>${c.title}</p>${c.marks
              .map((m) => `<button data-clip="${c.id}" data-at="${m.at.toFixed(1)}">${m.what}</button>`)
              .join('')}</div>`,
        )
        .join('')}</div>`,
  )
  .join('')}
<script>
document.onclick = (e) => {
  const b = e.target.closest('[data-at]');
  if (!b) return;
  const v = document.getElementById(b.dataset.clip);
  v.currentTime = Number(b.dataset.at);
  v.play();
};
document.addEventListener('play', (e) => document.querySelectorAll('video').forEach((v) => v !== e.target && v.pause()), true);
</script></html>`,
);
console.log(errors.length ? `Problems:\n${errors.join('\n')}` : `${fresh.length} filmed. Open ${OUT}/index.html`);
process.exit(errors.length ? 1 : 0);
