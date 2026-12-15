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

  // The story: menu, opening, skip, tutorial.
  await pass(p, 1);
  await shot('menu');
  await p.click('#new');
  await pass(p, 2);
  await expectScene('opening');
  await shot('opening');
  await p.click('#skip');
  await pass(p, 1);
  await expectScene('paper');
  await shot('paper');
  await p.click('#down');
  await pass(p, 2);
  await shot('tutorial-morning');
  await p.click('#bell');
  await pass(p, 4);
  await shot('tutorial-frozen');
  const stuck = await p.evaluate(() => (window as any).game.session.day.t);
  await pass(p, 3);
  if (stuck !== (await p.evaluate(() => (window as any).game.session.day.t)))
    errors.push(`${name}: tutorial did not wait`);
  await p.click('#short-harbour');
  await pass(p, 14);
  await shot('tutorial-take-it');
  await p.click('#out-harbour');
  await pass(p, 42);
  await shot('last-call');
  await p.click('#home');
  await pass(p, 9);
  await shot('window');
  await p.click('#after');
  await pass(p, 1);
  await shot('night');
  await p.click('#tomorrow');
  await pass(p, 1);
  await shot('day-two-paper');
  await p.reload();
  await p.waitForFunction(() => 'game' in window);
  await pass(p, 1);
  await shot('menu-continue');
  if (!(await p.$('#continue'))) errors.push(`${name}: the save was not found`);

  // One wild day: calls, contracts, full board, sabotage, lever.
  await p.evaluate(() => ((window as any).game.session.forcedSeed = 4));
  await p.click('#practice');
  await pass(p, 0.5);
  await p.click('#down');
  await pass(p, 2);
  await shot('calls');
  await p.click('#call-mags');
  await pass(p, 1);
  await p.click('#call-penny');
  await pass(p, 1);
  await p.click('#offer-0');
  await p.click('#offer-1');
  await shot('contracts');
  await p.click('#bell');
  await pass(p, 3);
  await p.click('#short-harbour');
  await p.click('#sab-harbour');
  await pass(p, 8);
  await shot('market');
  await pass(p, 16);
  await pullLever();
  await expectScene('lever');
  await shot('lever-choose');
  await p.click('#flood');
  await pass(p, 3.5);
  await shot('lever-decide');
  for (let i = 0; i < 40 && (await scene(p)) === 'lever'; i++) {
    await pass(p, 1);
    if (i === 14 || (await p.$('#big'))) {
      await pass(p, 1.5);
      await shot('lever-result');
      await pass(p, 5);
    }
  }
  await pass(p, 9);
  await shot('window-again');
  await p.click('#after').catch(() => {});
  await pass(p, 1);
  await shot('night-again');
  await p.click('#sail').catch(() => {});
  await pass(p, 1);
  await shot('ending');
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
