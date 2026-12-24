/**
 * Plays through every screen in a real browser, saves a picture of each, and fails on any error.
 * First time: `npx playwright install chromium`. Then `npm run shots`, and look at the pictures in shots/.
 */
import { TICKETS } from '../src/story/money';
import { mkdirSync } from 'node:fs';
import { chromium, type Page } from 'playwright';
import { createServer } from 'vite';

const sizes = { desktop: [1280, 720], phone: [390, 780] } as const;
const server = await createServer({ server: { port: 5199, hmr: false }, logLevel: 'error' });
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
  await p.goto(server.resolvedUrls!.local[0]);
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
  /** The first time there's a new stall, the pit stops and you get its card. */
  let cards = 0;
  const readCard = async (picture = true) => {
    while (await ev<boolean>("!document.querySelector('#book').hidden")) {
      if (picture && !cards++) await look('first-card');
      await p.click('#shutbook');
      await pass(p, 0.1);
    }
  };
  /** Nothing important may hang off the bottom or the side of the screen, or sit under the top bar. */
  const fits = async (what: string) => {
    const bad = await ev<string[]>(`(() => {
      const out = [];
      const bar = document.querySelector('#hud').hidden ? 0 : document.querySelector('#hud').getBoundingClientRect().bottom;
      const panel = document.querySelector('#panel');
      if (!panel.hidden && !/pit|belfry|office/.test(panel.className) && panel.getBoundingClientRect().top < bar + 120) out.push('the desk covers the picture: only ' + Math.round(panel.getBoundingClientRect().top - bar) + 'px left');
      for (const b of document.querySelectorAll('#panel button:not(.pic), #panel .cell, #player button, #rules, #moment, .bub')) {
        const r = b.getBoundingClientRect();
        if (r.width && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1)) out.push('off the edge: ' + (b.id || b.textContent.slice(0, 30)));
        if (b.tagName === 'BUTTON' && b.textContent.trim() && !b.matches('.door') && b.scrollWidth > b.clientWidth + 2) out.push('words cut off: ' + (b.id || b.textContent.slice(0, 30)));
      }
      for(const label of document.querySelectorAll('.tr span')){
        if(label.scrollHeight>label.clientHeight+1)out.push('cropped count label '+label.textContent);
      }
      const m = document.querySelector('#moment:not([hidden])');
      if(m){
        if(!m.ariaLabel || m.innerText.trim())out.push('visitor needs a spoken label and a wordless picture');
        if(m.matches('.offer') && !m.querySelector('button[data-n] svg'))out.push('missing illustrated call');
        const {x,y,w,h}=game.view.self.box;
        if(m.getBoundingClientRect().bottom>y+h-Math.min(h*.44,w*.25)+2)out.push('visitor over the pot');
      }
      return out;
    })()`);
    for (const b of bad) errors.push(`${name} ${what}: ${b}`);
  };
  const look = async (what: string) => (await shot(what), await fits(what));
  /** Click on them, read, choose. One acknowledgement, every time. Then one more line, and on. */
  const meet = async (id: string, picture = false, midway = false) => {
    if (await p.$(`#see-${id}`)) await p.click(`#see-${id}`);
    await pass(p, 0.6);
    if (picture) await look(`talk-${id}`);
    // There's nothing to answer, and nothing to sign, until they've said their piece.
    if (!midway && (await p.$('canvas[data-toy]')))
      errors.push(`${name}: ${id} had a contract out before saying hello`);
    for (let i = 0; i < 8 && !(await p.$('canvas[data-toy]')); i++) await p.click('#more');
    await pass(p, 1);
    if (picture) await look(`client-${id}`);
    if (await p.$('#next, #refuse')) errors.push(`${name}: ${id} let you go without doing it`);
    if ((await ev<number>("document.querySelectorAll('.bub').length")) !== 1)
      errors.push(`${name}: ${id} said nothing`);
    // Do the job once, by hand, whatever it is.
    let near = false;
    for (let i = 0; i < 120 && !(await p.$('#next')); i++) {
      const want = await ev<string>("document.querySelector('canvas[data-toy]').dataset.want ?? ''");
      if (want) await press('#toy-' + want);
      await pass(p, 0.1);
      if (picture && !near && i > 12) {
        near = true;
        await look(`toy-${id}`);
      }
    }
    if (!(await p.$('#next'))) errors.push(`${name}: could not shake on it with ${id}`);
    await pass(p, 0.6);
    if (picture) await look(`client-${id}-signed`);
    await p.click('#next');
    await pass(p, 0.2);
  };
  const reload = async () => {
    await p.reload();
    await p.waitForFunction(() => 'game' in window);
    await pass(p, 0.5);
  };
  /** The pit deals in chips and nothing else. */
  const noMoney = async () => {
    const said = await ev<string>("document.querySelector('#game').innerText");
    if (/[£%]|\dp\b/.test(said)) errors.push(`${name}: money in the pit: ${said.slice(0, 200)}`);
  };

  // The story: menu, opening, skip, tutorial.
  await pass(p, 1);
  await shot('menu');
  await p.click('#rules');
  await look('rules-before-anything');
  await p.click('#shutbook');
  await p.click('#pick');
  await shot('day-select');
  if ((await ev<number>("document.querySelectorAll('.tile').length")) !== 7) errors.push(`${name}: not a week`);
  await p.click('#back');
  await p.click('#new');
  await pass(p, 2);
  await expectScene('opening');
  await look('opening-in-the-dark');
  if (await p.isEnabled('#firstbuy')) errors.push(`${name}: the candle was for sale before anything happened`);
  await until(`game.view.godT > 0.3`);
  await pass(p, 1.4);
  await look('opening-it-stands');
  await until(`!document.querySelector('#firstbuy').disabled`);
  await pass(p, 20);
  if (!(await p.isEnabled('#firstbuy'))) errors.push(`${name}: the opening did not wait for you`);
  await look('opening-buy');
  await p.click('#firstbuy');
  await pass(p, 3);
  await look('opening-soaring');
  await until(`!document.querySelector('#firstout').disabled`);
  await pass(p, 20);
  if ((await p.textContent('#price')) !== '£100k') errors.push(`${name}: the candle did not wait at the top`);
  await look('opening-out');
  await p.click('#firstout');
  await pass(p, 0.8);
  await look('opening-back');
  await until(`!!document.querySelector('#begin')`);
  await pass(p, 0.4);
  await look('opening-title');
  await p.click('#begin');
  await pass(p, 1);
  await expectScene('paper');
  if ((await ev<string>("document.querySelector('.paper h1').textContent")) !== 'It waved')
    errors.push(`${name}: something on the front page before you have done anything`);
  await shot('paper');
  await p.click('#down');
  await pass(p, 2);
  await look('colleagues');
  for (let i = 0; i < 8 && (await p.$('#more')); i++) await p.click('#more');
  await look('waiting-room');
  if (await p.$('#bell')) errors.push(`${name}: there is a bell before anybody is seen`);
  const first = await ev<string[]>('game.session.script.clients');
  for (const id of first) await meet(id, true);
  await p.click('#read');
  await pass(p, 0.5);
  if (!(await p.$('.paper'))) errors.push(`${name}: the paper did not reopen`);
  await p.click('#down');
  if ((await p.textContent('.bell-title')) !== 'RING THE BELL') errors.push(name + ' missing bell prompt');
  await look('bell');
  await p.click('#bell');
  await pass(p, 1);
  if (!(await p.$('#shutbook'))) errors.push(`${name}: no card for the first stall`);
  const read = await ev<number>(`${D}.t`);
  await pass(p, 2);
  if (read !== (await ev<number>(`${D}.t`))) errors.push(`${name}: the pit didn't wait for you to read`);
  const demo = p.locator('.book.one .demo');
  await p.click('.replay button:first-child');
  if ((await p.textContent('.folio')) !== '2 / 2') errors.push(name + ' Harbour examples did not wrap');
  await p.click('.replay button:last-child');
  if ((await p.textContent('.folio')) !== '1 / 2' || (await demo.getAttribute('data-action')) !== 'buy')
    errors.push(name + ' missing first Buy cue');
  await p.click('.replay button:nth-of-type(2)');
  await pass(p, 3.2);
  if ((await demo.getAttribute('data-action')) !== 'out' || !(await demo.textContent())?.includes('+2'))
    errors.push(name + ' Harbour should pay a full tide in half the time in the notebook');
  await pass(p, 0.5);
  if ((await p.textContent('.folio')) !== '2 / 2' || (await demo.getAttribute('data-action')) !== 'short')
    errors.push(name + ' Harbour did not advance automatically');
  await p.click('.frames button:first-child');
  if (await ev<boolean>(`document.querySelectorAll('.acts button').length !== 9`))
    errors.push(name + ' day one must have three sets of controls');
  await p.click('.replay button:nth-of-type(2)');
  await pass(p, 0.8);
  if (read !== (await ev<number>(`${D}.t`))) errors.push(name + ' replay moved the market');
  await readCard();
  await until(`!!game.session.director.blocked`);
  await look('tutorial');
  await noMoney();
  const stuck = await ev<number>(`${D}.t`);
  await pass(p, 3);
  if (stuck !== (await ev<number>(`${D}.t`))) errors.push(`${name}: the tutorial did not wait`);
  let lessons = 0;
  for (let i = 0; i < 900 && (await scene(p)) === 'pit'; i++) {
    await readCard();
    const told = await ev<{ do: string; id: string } | null>(`game.session.director.blocked?.until ?? null`);
    if (told) {
      if (lessons++ && lessons < 5) await look(`tutorial-${lessons}`);
      await press(`#${told.do === 'close' ? 'cash' : told.do}-${told.id}`);
      if (told.do !== 'close') await press(`#${told.do}-${told.id}`);
    }
    await pass(p, 0.17);
    if (told && lessons === 5) await look('multiplier');
  }
  if (lessons < 2) errors.push(`${name}: the tutorial taught only ${lessons} things`);
  await pass(p, 2);
  await expectScene('count');
  await look('count-before');
  await p.click('#pour');
  await pass(p, 1);
  await look('count-pouring');
  await pass(p, 12);
  if (!(await p.$('#on'))) errors.push(`${name}: the count never finished`);
  await look('count-done');
  if (await p.$('.port')) errors.push(`${name}: the ship is in on day one`);
  const adds = await ev<boolean>(
    `[...document.querySelectorAll('.tr b')].reduce((n, b) => n + Number(b.textContent.replace('−', '-')), 5) === ${D}.hand`,
  );
  if (!adds) errors.push(`${name}: the count doesn't add up`);
  const bank = await ev<number>('game.session.campaign.bank');
  await p.click('#on');
  await pass(p, 1);
  await expectScene('office');
  await look('evening-one');
  await p.click('#hurry');
  // Your story waits for you, and a day picked from the menu never touches it.
  await reload();
  await p.click('#pick');
  await p.click('[data-day="5"]');
  await pass(p, 0.5);
  await expectScene('paper');
  await reload();
  await p.click('#new');
  await shot('menu-carry-on');
  await p.click('#carry');
  await pass(p, 1);
  await expectScene('office');
  if (await p.$('#hurry')) errors.push(`${name}: the evening played itself again after a reload`);
  if ((await ev<number>('game.session.campaign.bank')) !== bank) errors.push(`${name}: the sample day spent my money`);
  await p.click('#talk-mags');
  await pass(p, 0.6);
  await look('office');
  await p.click('#sleep');
  await pass(p, 2);
  await expectScene('night');
  await shot('night-film');
  await p.click('#dawn');
  await pass(p, 0.8);
  await expectScene('night');
  await shot('new-day');
  await p.click('#rules');
  await look('rules-at-night');
  await pass(p, 4);
  await expectScene('night');
  await p.keyboard.press('Escape');
  await pass(p, 3);
  await expectScene('paper');
  if (!(await p.$('.paper .lead'))) errors.push(`${name}: yesterday is not on the front page`);
  await shot('paper-day-two');

  // Day six, with everything open and an enemy on the way.
  await reload();
  await p.evaluate(() => ((window as any).game.session.forcedSeed = 5));
  await p.click('#pick');
  await shot('day-select-with-a-story');
  await p.click('[data-day="6"]');
  await pass(p, 0.5);
  await shot('paper-day-six');
  await p.click('#down');
  await p.evaluate(
    `{ const c = game.session.campaign.clients;
      // A save from when there were deals. They're honoured until it sails.
      game.session.campaign.contracts = ['set', 'paper', 'loaves', 'tide', 'belt', 'sabbath']; c.pellow.bond = -2; c.vane.bond = 2; c.hoshino.bond = -2; c.crumb.bond = 1; c.thrupp.bond = 0;
      game.session.campaign.deals = { candle: { deal: 'tidy', from: 6, until: 6, gift: false }, lifeboat: { deal: 'hungry', from: 6, until: 7, gift: true } }; }`,
  );
  await pass(p, 1);
  await look('colleagues-day-six');
  await p.click('#hurry');
  await pass(p, 1);
  // Two of them ring at once.
  await look('phone');
  if (await p.$('[id^=see-]')) errors.push(`${name}: clients got in before the phone was answered`);
  if ((await ev<number>("document.querySelectorAll('[id^=pickup-]').length")) !== 2)
    errors.push(`${name}: not two phones`);
  await p.click('[id^=pickup-]');
  await pass(p, 0.6);
  await look('on-the-phone');
  await p.click('#hurry');
  await pass(p, 0.6);
  // And up they come.
  await look('leader-in-person');
  if (!(await ev('game.view.visitor'))) errors.push(`${name}: whoever rang never came up`);
  await p.click('#hurry');
  await pass(p, 0.5);
  await look('phone-task');
  if (await p.$('#refuse')) errors.push(`${name}: you can say no to the phone`);
  // The wrong thing first, or nothing if there's only one thing to press. Then the right one, as often as it takes.
  await p.locator('.training [data-n]').last().dispatchEvent('pointerdown');
  await pass(p, 1);
  await look('phone-task-again');
  for (let i = 0; i < 4 && !(await p.$('#fine')); i++) {
    const want = await p.getAttribute('.training .window', 'data-want');
    await p.dispatchEvent(`.training [data-n="${want}"]`, 'pointerdown');
  }
  await pass(p, 0.5);
  await look('phone-task-agreed');
  await p.click('#fine');
  await look('waiting-room-day-six');
  const who = await ev<string[]>('game.session.script.clients');
  await meet(who[0], true);
  await p.click(`#see-${who[1]}`);
  await p.click('#hurry');
  // Contracts open in the middle of a conversation too, and put you back where you were.
  await p.click('#deals');
  await p.click('#shut');
  if (!(await p.$('canvas[data-toy]'))) errors.push(`${name}: reading a contract lost the conversation`);
  await meet(who[1], true, true);
  await meet(who[2], true);
  await p.click('#bell');
  await pass(p, 2);
  await readCard(false);
  await look('pit-quiet');
  const paused = await ev<number>(`${D}.t`);
  await p.click('#deals');
  await pass(p, 2);
  await shot('contracts-in-the-pit');
  if ((await ev<number>(`${D}.t`)) !== paused) errors.push(`${name}: the pit moved while you were reading`);
  await p.click('#shut');
  await pass(p, 0.5);
  if ((await ev<number>(`${D}.t`)) === paused) errors.push(`${name}: the pit never started again`);

  // Every stall, up close and busy. Passed as text, because the tool that runs this file rewrites functions.
  const seen = new Set<string>();
  // The earlier blind strategy placed orders before the signal and never
  // unlocked the desk. Read the live hints and use the real buttons.
  await p.evaluate(`import('/src/sim/day.ts').then(({tell,threat})=>{
    window.cue=(d,id)=>threat(d,id)||(tell(d,id).ask?tell(d,id).next:0);
  })`);
  for (let i = 0; i < 900 && (await scene(p)) === 'pit' && (await ev<string>(`${D}.phase`)) === 'market'; i++) {
    await p.evaluate(`{
      const d = game.session.day;
      for (const id of d.board) {
        const s = d.stands[id], age = d.t - s.since;
        const b = (q) => document.querySelector(q)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
        const dir=window.cue(d,id);
        if(dir && d.pos[id]?.dir!==dir)b((dir>0?'#buy-':'#short-')+id);
        else if(!dir && d.pos[id] && (age>7 || s.phase==='dazed' || s.phase==='calm'))b('#cash-'+id);
      }
    }`);
    await pass(p, 0.17);
    const on = await ev<string[]>(
      `[${D}.stands.miracle.n.act===2 && ${D}.stands.miracle.phase==='live'?'reveal':'',${D}.t>=94?'finale':'',${D}.moment ? ${D}.moment.kind + '-' + ${D}.moment.who + (${D}.t >= ${D}.moment.at ? '' : '-warning') : '', ${D}.resting ? 'lull' : '', game.view.keith ? 'keith' : '', ...${D}.board.filter(id => ${D}.stands[id].phase === 'live' || ${D}.stands[id].phase === 'dark').map(id => id + '-' + ${D}.stands[id].phase)].filter(Boolean)`,
    );
    for (const k of on)
      if (!seen.has(k)) {
        seen.add(k);
        await pass(p, 0.8);
        await look(`pit-${k}`);
      }
  }
  if (!(await ev<boolean>(`${D}.desk.press.buy && ${D}.desk.press.short`))) errors.push(name + ' never lit the desk');
  if (await ev<boolean>(`document.querySelectorAll('.acts button').length!==24`))
    errors.push(`${name}: missing controls`);
  await noMoney();
  await pass(p, 2.2);
  await expectScene('count');
  await p.click('#pour');
  await pass(p, 1.5);
  await look('count-half');
  await p.click('#pour');
  await pass(p, 1);
  await look('count-skipped');
  const bestChain = await ev<boolean>(`!!${D}.desk.press.best`);
  if (!bestChain || !(await p.$('#rerun'))) errors.push(name + ' missing best chain');
  else {
    const bankBefore = await ev<number>('game.session.campaign.bank');
    await p.click('#rerun');
    await pass(p, 0.42);
    await look('replay-chain');
    if (!(await p.$('#encore'))) errors.push(name + ' no replay after skipping');
    await pass(p, 6);
    if ((await p.$('#encore')) || (await ev<number>('game.session.campaign.bank')) !== bankBefore)
      errors.push(name + ' replay did not clear cleanly');
  }

  // Rich enough for one more, and then the last night.
  const put = (change: string) =>
    p.evaluate(`{
      const c = JSON.parse(localStorage.getItem('thirty-days-left/campaign'));
      c.evening = true; c.atOffice=false; c.rung = false; c.with = null; ${change}
      localStorage.setItem('thirty-days-left/campaign', JSON.stringify(c));
    }`);
  const carryOn = async () => {
    await reload();
    await p.click('#new');
    await p.click('#carry');
    await pass(p, 1);
  };
  await put(`c.day = 4; c.bank = ${TICKETS[1] + 4e6}; c.tickets = ["Oswin"];`);
  await carryOn();
  await look('count-rich');
  if (await p.$('.port')) errors.push(name + ' tickets before the office');
  await p.click('#on');
  await pass(p, 0.5);
  await expectScene('office');
  await look('evening-four');
  await p.click('#hurry');
  await look('office-four');
  await p.click('#passage');
  await pass(p, 0.6);
  await expectScene('pier');
  await look('pier');
  const lean = async (seconds: number) => {
    await p.locator('#pay').dispatchEvent('pointerdown');
    await pass(p, seconds);
  };
  await lean(1);
  await look('pier-paying');
  await ev(`window.dispatchEvent(new PointerEvent('pointerup'))`);
  await pass(p, 2);
  if (await ev('game.view.pier.paid || game.session.campaign.tickets.length > 1'))
    errors.push(name + ' letting go did not give it back');
  await lean(2.5);
  await look('pier-whose');
  await p.click('#unpay');
  if (await ev('game.session.campaign.tickets.length > 1')) errors.push(name + ' paid without a name');
  await lean(2.5);
  await p.click('#seat-Mags');
  await pass(p, 0.4);
  await look('pier-lit');
  await pass(p, 3);
  await look('pier-bought');
  await carryOn();
  await expectScene('office');
  if (!(await ev('game.session.campaign.bank===4000000 && game.session.campaign.tickets.includes("Mags")')))
    errors.push(name + ' ticket lost after reload');

  await put('c.day = 7; c.bank = 3e6; c.tickets = ["You"];');
  await carryOn();
  await expectScene('count');
  await p.click('#on');
  await pass(p, 0.5);
  await expectScene('office');
  await look('evening-last');
  await p.click('#hurry');
  await p.click('#passage');
  await pass(p, 0.6);
  await expectScene('pier');
  await look('last-night');
  await p.click('[data-cross]');
  await look('last-night-crossing');
  await p.click('[data-to=Oswin]');
  await pass(p, 0.5);
  if (!(await ev('game.session.campaign.tickets[0]==="Oswin"'))) errors.push(name + ' swap failed');
  await p.click('#back-office');
  await p.click('#sleep');
  await pass(p, 1);
  await expectScene('pack');
  await look('lock-up');
  if (await p.isEnabled('#lock')) errors.push(name + ' could lock up with nothing');
  for (const k of ['kettle', 'harold', 'cat', 'ledger']) await ev(`document.querySelector('[data-take=${k}]').click()`);
  if (await ev('game.session.campaign.took.join() !== "kettle,harold,cat"'))
    errors.push(name + ' did not carry exactly three things');
  await pass(p, 2);
  await look('lock-up-full');
  await p.click('#lock');
  await pass(p, 1);
  await expectScene('pier');
  await look('boarding');
  await p.click('#sail');
  await pass(p, 0.8);
  await look('gangplank');
  await until("game.sceneName() === 'ending'");
  // You stayed, so it's the wall first and then the thing comes over.
  const heard = new Set<string>();
  for (let i = 0; i < 40 && (await scene(p)) === 'ending'; i++) {
    await pass(p, 1.2);
    const now = await ev<string>(
      "((f) => (f ? [f.scene, f.row[f.at] ?? (f.itself ? 'itself' : f.wave ? 'waving' : f.arm ? 'moving' : 'quiet')].join('-') : ''))(game.view.fin)",
    );
    if (now && !heard.has(now)) {
      heard.add(now);
      await look(`ending-${now}`);
    }
    if (await p.$('#more')) await p.click('#more');
  }
  const turned = [...heard].filter((k) => /^wall-(?!quiet|waving)/.test(k)).length;
  if (turned !== 7) errors.push(`${name}: ${turned} people turned round on the wall, not seven`);
  for (const k of ['thing-itself', 'thing-moving', 'wall-waving'])
    if (!heard.has(k)) errors.push(`${name}: never saw ${k}`);
  await expectScene('edition');
  await pass(p, 1);
  await look('last-edition');
  await p.click('#menu');
  await pass(p, 3.6);
  await expectScene('shop');
  await look('we-are-open');
  await until("game.sceneName() === 'menu'");
  await pass(p, 1);
  await look('menu-after');
  await expectScene('menu');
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
