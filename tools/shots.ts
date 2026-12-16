/**
 * Plays through every screen in a real browser, saves a picture of each, and fails on any error.
 * First time: `npx playwright install chromium`. Then `npm run shots`, and look at the pictures in shots/.
 */
import { mkdirSync } from 'node:fs';
import { chromium, type Page } from 'playwright';
import { createServer } from 'vite';

const sizes = { desktop: [1280, 720], phone: [390, 780] } as const;
const server = await createServer({ server: { port: 5199 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
mkdirSync('shots', { recursive: true });
const errors: string[] = [];

/** Moves the game on by hand, so every run is the same and nothing waits for real time. */
const pass = (p: Page, seconds: number) =>
  p.evaluate((s) => {
    for (let i = 0; i < s * 12; i++) (window as any).game.frame(1 / 12);
  }, seconds);
const scene = (p: Page) => p.evaluate(() => (window as any).game.sceneName() as string);

for (const [name, [width, height]] of Object.entries(sizes)) {
  const p = await browser.newPage({ viewport: { width, height } });
  p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await p.addInitScript(() => ((window as any).__manual = true));
  await p.goto('http://localhost:5199/');
  await p.waitForFunction(() => 'game' in window);
  await p.evaluate(() => ((window as any).game.session.forcedSeed = 11));
  let n = 0;
  const shot = async (what: string) => {
    await p.screenshot({ path: `shots/${name}-${String(++n).padStart(2, '0')}-${what}.png` });
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 0) errors.push(`${name} ${what}: ${wide}px too wide`);
  };
  const expectScene = async (want: string) => {
    const got = await scene(p);
    if (got !== want) errors.push(`${name}: expected ${want}, got ${got}`);
  };
  const pullLever = async () => {
    await p.evaluate(() =>
      document.querySelector('#lever')!.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1 })),
    );
    await pass(p, 1.5);
    await p.evaluate(() =>
      document.querySelector('#lever')?.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 })),
    );
    await pass(p, 1.5);
  };

  const ev = <T>(f: string) => p.evaluate(f) as Promise<T>;
  const until = async (test: string, limit = 60) => {
    for (let i = 0; i < limit * 4; i++) {
      if (await ev<boolean>(test)) return true;
      await pass(p, 0.25);
    }
    errors.push(`${name}: never happened: ${test}`);
    return false;
  };
  const press = (sel: string) =>
    p.evaluate(
      (q) =>
        document
          .querySelector(q)
          ?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1 })),
      sel,
    );
  const meet = async (id: string, answer: string, picture = false) => {
    await p.click(`#see-${id}`);
    await pass(p, 1);
    await p.click('#ask-0');
    await pass(p, 1);
    if (picture) await shot(`client-${id}`);
    await p.click(`#${answer}`);
    await pass(p, 1);
    while (await p.$('#next')) {
      await p.click('#next');
      await pass(p, 0.4);
    }
  };
  const D = 'game.session.day';

  // The story: menu, opening, skip, tutorial.
  await pass(p, 1);
  await shot('menu');
  await p.click('#new');
  await pass(p, 2);
  await expectScene('opening');
  await p.click('#skip');
  await pass(p, 1);
  await expectScene('paper');
  await shot('paper');
  await p.click('#down');
  await pass(p, 2);
  await shot('waiting-room');
  await meet('pellow', 'collude', true);
  await p.click('#read');
  await pass(p, 0.5);
  if (!(await p.$('.paper'))) errors.push(`${name}: the paper did not reopen`);
  await p.click('#down');
  await p.click('#bell');
  await until(`!!game.session.director.blocked`);
  await shot('tutorial-buy');
  const stuck = await ev<number>(`${D}.t`);
  await pass(p, 3);
  if (stuck !== (await ev<number>(`${D}.t`))) errors.push(`${name}: the tutorial did not wait`);
  await press('#buy-candle');
  await press('#buy-candle');
  if (!(await ev<boolean>(`!!${D}.pos.candle`))) errors.push(`${name}: a double press undid the trade`);
  await until(`!!game.session.director.blocked && ${D}.t > 8`);
  await shot('tutorial-cash-in');
  await press('#cash-candle');
  await until(`!!game.session.director.blocked && ${D}.t > 20`);
  await pass(p, 0.3);
  await press('#short-harbour');
  await until(`${D}.phase === 'lastcall'`, 90);
  await pass(p, 0.5);
  await shot('last-call');
  await p.click('#home');
  await pass(p, 9);
  await shot('window');
  await p.click('#after');
  await pass(p, 1);
  await shot('night');
  await p.click('#late');
  await pass(p, 2);
  await expectScene('evening');
  await shot('after-hours');
  await p.click('#talk-deep');
  await pass(p, 1);
  await p.click('#reply-0');
  await pass(p, 1);
  await shot('talk-hoshino');
  await p.click('#reply-0');
  await pass(p, 1);
  await shot('talk-result');
  await p.click('#done');
  await p.click('#talk-council');
  await pass(p, 0.5);
  await p.click('#reply-0');
  await p.click('#done');
  await p.reload();
  await p.waitForFunction(() => 'game' in window);
  await pass(p, 1);
  await p.click('#continue');
  await pass(p, 1);
  await expectScene('evening');
  await p.click('#light');
  await pass(p, 2.5);
  await expectScene('paper');
  await shot('paper-day-two');

  // Continue with no save: halfway through the story, with everything going wrong.
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.waitForFunction(() => 'game' in window);
  await pass(p, 0.5);
  await p.evaluate(() => ((window as any).game.session.forcedSeed = 5));
  await p.click('#continue');
  await pass(p, 0.5);
  await p.click('#down');
  await pass(p, 1);
  const who = await ev<string[]>('game.session.script.clients');
  for (const [i, id] of who.entries()) await meet(id, i === 1 ? 'lie' : 'yes', true);
  await p.click('#bell');
  await pass(p, 4);
  await shot('pit-quiet');
  const seen = new Set<string>();
  let best = 0;
  for (let i = 0; i < 700 && (await ev<string>(`${D}.phase`)) === 'market'; i++) {
    // Buys every run, and stays in until it looks dangerous.
    // Passed as text, because the tool that runs this file rewrites functions in a way the browser doesn't know.
    await p.evaluate(`{
      const d = game.session.day;
      for (const id of d.board) {
        const s = d.stands[id], age = d.t - s.since;
        const b = (q) => document.querySelector(q)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
        if (!d.pos[id] && (s.mood === 'gathering' || (s.mood === 'bubble' && age < 2))) b('#buy-' + id);
        else if (!d.pos[id] && s.mood === 'leaving') b('#short-' + id);
        else if (d.pos[id] && (age > 8 || s.mood === 'dazed' || s.mood === 'calm')) b('#cash-' + id);
      }
    }`);
    await pass(p, 0.17);
    const on = await ev<string[]>(
      `${D}.incidents.filter(i => i.stage === 'on').map(i => i.kind).concat(${D}.ads.length > 1 ? ['ads'] : [])`,
    );
    for (const k of on)
      if (!seen.has(k)) {
        seen.add(k);
        await pass(p, k === 'explosion' ? 2 : 0.6);
        await shot(`pit-${k}`);
      }
    const strain = await ev<number>('Math.max(0, ...game.view.pit.map(s => s.strain))');
    if (strain > 0.55 && strain > best + 0.2 && !on.length) {
      best = strain;
      await shot('pit-bubble');
    }
  }
  await pass(p, 0.6);
  await p.evaluate(() =>
    document.querySelector('#lever')!.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1 })),
  );
  await pass(p, 1.5);
  await p.evaluate(() =>
    document.querySelector('#lever')?.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 })),
  );
  await pass(p, 1.5);
  await expectScene('lever');
  await p.click('#flood');
  await pass(p, 3.5);
  await shot('lever');
  for (let i = 0; i < 40 && (await scene(p)) === 'lever'; i++) await pass(p, 1);
  await pass(p, 9);
  await p.click('#after').catch(() => {});
  await pass(p, 1);
  await shot('night-bill');
  if (await p.$('#seat-0'))
    await p.evaluate(
      () =>
        document.querySelector<HTMLElement>('#seat-0')!.getAttribute('aria-pressed') === 'false' &&
        document.querySelector<HTMLElement>('#seat-0')!.click(),
    );
  // Halfway, the ship hasn't come yet: stay late. `npm run story` sails it on the last day.
  await p.click('#late');
  await pass(p, 1);
  await expectScene('evening');
  await p.close();
}
await browser.close();
await server.close();
console.log(
  errors.length
    ? `Problems:\n${errors.join('\n')}`
    : 'Every screen played through with no errors. Pictures are in shots/.',
);
process.exit(errors.length ? 1 : 0);
