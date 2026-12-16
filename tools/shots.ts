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
    // Stamps and headlines move on their own clock. Let them land.
    await p.waitForTimeout(320);
    await p.screenshot({ path: `shots/${name}-${String(++n).padStart(2, '0')}-${what}.png` });
    const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 0) errors.push(`${name} ${what}: ${wide}px too wide`);
  };
  const expectScene = async (want: string) => {
    const got = await scene(p);
    if (got !== want) errors.push(`${name}: expected ${want}, got ${got}`);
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
  const D = 'game.session.day';
  /** Nothing important may hang off the bottom or the side of the screen, or sit under the top bar. */
  const fits = async (what: string) => {
    const bad = await ev<string[]>(`(() => {
      const out = [];
      const bar = document.querySelector('#hud').hidden ? 0 : document.querySelector('#hud').getBoundingClientRect().bottom;
      const panel = document.querySelector('#panel');
      if (!panel.hidden && panel.getBoundingClientRect().top < bar + 40) out.push('the desk covers the picture: only ' + Math.round(panel.getBoundingClientRect().top - bar) + 'px left');
      for (const b of document.querySelectorAll('#panel button, #panel .col, #press')) {
        const r = b.getBoundingClientRect();
        if (r.width && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1)) out.push('off the edge: ' + (b.id || b.textContent.slice(0, 30)));
        if (b.tagName === 'BUTTON' && b.scrollWidth > b.clientWidth + 2) out.push('words cut off: ' + (b.id || b.textContent.slice(0, 30)));
      }
      return out;
    })()`);
    for (const b of bad) errors.push(`${name} ${what}: ${b}`);
  };
  const look = async (what: string) => (await shot(what), await fits(what));
  const meet = async (id: string, ask: number, deal: number, take: boolean, picture = false) => {
    await p.click(`#see-${id}`);
    await pass(p, 1);
    if (picture) await look(`client-${id}-asks`);
    await p.click(`#ask-${ask}`);
    await pass(p, 1);
    if (picture) await look(`client-${id}-deals`);
    await p.click(`[id^=deal-] >> nth=${deal}`);
    await pass(p, 1);
    if (picture) await look(`client-${id}-contract`);
    // You can always go back a step, all the way out of the room, until you sign.
    if (picture) {
      await p.click('#back');
      await p.click('#back');
      await p.click('#back');
      if (await p.$('.sheet')) errors.push(`${name}: going back left the contract up`);
      await p.click(`#see-${id}`);
      await p.click(`#ask-${ask}`);
      await p.click(`[id^=deal-] >> nth=${deal}`);
      await pass(p, 0.3);
    }
    await p.click(take ? '#take' : '#refuse');
    await pass(p, 0.6);
    if (picture) await look(`client-${id}-${take ? 'signed' : 'refused'}`);
    await p.click('#next');
    await pass(p, 0.4);
  };
  const hold = async (seconds: number) => {
    await press('#pour');
    await pass(p, seconds);
    await p.evaluate(() =>
      document.querySelector('#pour')?.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 })),
    );
  };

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
  await look('waiting-room');
  if (!(await p.$('#bell:disabled'))) errors.push(`${name}: the bell can be rung before anybody is seen`);
  const first = await ev<string[]>('game.session.script.clients');
  for (const [i, id] of first.entries()) await meet(id, 0, i, true, true);
  await p.click('#read');
  await pass(p, 0.5);
  if (!(await p.$('.paper'))) errors.push(`${name}: the paper did not reopen`);
  await p.click('#down');
  await look('waiting-room-done');
  await p.click('#bell');
  await until(`!!game.session.director.blocked`);
  await look('tutorial');
  const stuck = await ev<number>(`${D}.t`);
  await pass(p, 3);
  if (stuck !== (await ev<number>(`${D}.t`))) errors.push(`${name}: the tutorial did not wait`);
  let lessons = 0;
  for (let i = 0; i < 900 && (await scene(p)) === 'pit'; i++) {
    const told = await ev<{ do: string; id: string } | null>(`game.session.director.blocked?.until ?? null`);
    if (told) {
      if (lessons++ && lessons < 5) await look(`tutorial-${lessons}`);
      await press(`#${told.do === 'close' ? 'cash' : told.do}-${told.id}`);
    }
    await pass(p, 0.17);
  }
  if (lessons < 2) errors.push(`${name}: the tutorial taught only ${lessons} things`);
  await pass(p, 2);
  await expectScene('count');
  await look('count-before');
  await hold(1.6);
  await look('count-pouring');
  await hold(14);
  await pass(p, 2);
  if (!(await p.$('#on'))) errors.push(`${name}: the count never finished`);
  await look('count-done');
  await p.click('#on');
  await pass(p, 2);
  await expectScene('evening');
  await look('after-hours');
  await p.click('#talk-bay');
  await pass(p, 1);
  await look('talk');
  await p.click('[id^=about-] >> nth=0');
  await pass(p, 1);
  await look('talk-how-far');
  await p.click('#far-law');
  await pass(p, 1);
  await look('talk-done');
  await p.reload();
  await p.waitForFunction(() => 'game' in window);
  await pass(p, 1);
  await p.click('#continue');
  await pass(p, 1);
  await expectScene('evening');
  if (await p.$('[id^=talk-]:not(:disabled)')) errors.push(`${name}: reloading gives you a second call`);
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
  await shot('paper-halfway');
  await p.click('#down');
  await pass(p, 1);
  await look('waiting-room-halfway');
  const who = await ev<string[]>('game.session.script.clients');
  // Contracts open in the middle of a conversation too, and put you back where you were.
  await meet(who[0], 0, 0, true);
  await p.click(`#see-${who[1]}`);
  await p.click('#deals');
  await p.click('#shut');
  if (!(await p.$('#ask-0'))) errors.push(`${name}: reading a contract lost the conversation`);
  await p.click('#back');
  for (const [i, id] of who.entries()) if (i) await meet(id, i % 3, i % 2, i !== 1, true);
  await p.click('#bell');
  await pass(p, 1);
  await look('pit-quiet');
  const paused = await ev<number>(`${D}.t`);
  await p.click('#deals');
  await pass(p, 2);
  await shot('contracts-in-the-pit');
  if ((await ev<number>(`${D}.t`)) !== paused) errors.push(`${name}: the pit moved while you were reading`);
  await p.click('#shut');
  await pass(p, 0.5);
  if ((await ev<number>(`${D}.t`)) === paused) errors.push(`${name}: the pit never started again`);

  // Every stall, up close and busy, four at a time. Passed as text, because the tool that runs this file rewrites functions.
  const seen = new Set<string>();
  let best = 0;
  for (let i = 0; i < 900 && (await scene(p)) === 'pit' && (await ev<string>(`${D}.phase`)) === 'market'; i++) {
    await p.evaluate(`{
      const d = game.session.day;
      for (const id of d.board) {
        const s = d.stands[id], age = d.t - s.since;
        const b = (q) => document.querySelector(q)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
        const short = id === 'harbour' ? s.n.dir < 0 : id === 'land';
        if (!d.pos[id] && (s.phase === 'gather' || (s.phase === 'live' && age < 1))) { b((short ? '#short-' : '#buy-') + id); }
        else if (d.pos[id] && (age > 7 || s.phase === 'dazed' || s.phase === 'calm')) b('#cash-' + id);
      }
    }`);
    await pass(p, 0.17);
    const on = await ev<string[]>(
      `${D}.sabotage.filter(s => s.stage === 'on' || s.stage === 'warning').map(s => s.who + '-' + s.stage).concat(${D}.resting ? ['tea'] : [], game.view.keith ? ['keith'] : [], ...${D}.board.filter(id => ${D}.stands[id].phase === 'live' || ${D}.stands[id].phase === 'dark').map(id => id + '-' + ${D}.stands[id].phase))`,
    );
    for (const k of on)
      if (!seen.has(k)) {
        seen.add(k);
        await pass(p, 0.8);
        await look(`pit-${k}`);
      }
    const strain = await ev<number>('Math.max(0, ...game.view.pit.map(s => s.strain))');
    if (strain > 0.55 && strain > best + 0.2) {
      best = strain;
      await look('pit-strain');
    }
  }
  await pass(p, 2.2);
  await expectScene('count');
  await hold(3.5);
  await look('count-halfway');
  await p.click('#skip').catch(() => {});
  await pass(p, 1);
  await look('count-halfway-done');
  // Rich enough for one more.
  await p.evaluate(`{
    const c = game.session.campaign;
    c.bank = 24e6;
    localStorage.setItem('thirty-days-left/campaign', JSON.stringify(c));
  }`);
  await p.reload();
  await p.waitForFunction(() => 'game' in window);
  await pass(p, 0.5);
  await p.click('#continue');
  await pass(p, 1);
  await look('count-rich');
  const env = await p.$('.buyit:not([disabled])');
  if (!env) errors.push(`${name}: £24m won't buy a ticket`);
  else {
    await env.click();
    await pass(p, 0.4);
    await look('ticket-flying');
    await pass(p, 2);
    await look('ticket-bought');
  }
  await p.click('#on');
  await pass(p, 1);
  await expectScene('evening');
  await look('after-hours-halfway');

  // The last night, with one ticket and not enough for another.
  await p.evaluate(`{
    const c = game.session.campaign;
    c.day = 10; c.evening = true; c.rung = false; c.bank = 3e6;
    c.tickets = [{ name: 'You', paid: 3e6 }];
    localStorage.setItem('thirty-days-left/campaign', JSON.stringify(c));
  }`);
  await p.reload();
  await p.waitForFunction(() => 'game' in window);
  await pass(p, 0.5);
  await p.click('#continue');
  await pass(p, 1);
  await expectScene('count');
  await look('last-night');
  await p.click('[data-cross]');
  await look('last-night-crossing');
  await p.click('[data-to=Oswin]');
  await p.click('#on');
  await pass(p, 2);
  await expectScene('ending');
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
