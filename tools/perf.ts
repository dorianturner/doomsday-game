/**
 * Plays the heavy screens in real time and says how smooth they were: how long the game took over each frame, how unevenly, and
 * what it was doing. `npm run build` first, then `npm run perf`. `-- pit count` does just those, `-- --slow=4` pretends the
 * computer is four times slower, `-- --chrome=http://…` uses a Chrome that's already running with its debugging port open, and `-- --dist=folder` measures another build. Close everything else first: it's a stopwatch.
 */
import { chromium, type CDPSession, type Page } from 'playwright';
import { preview } from 'vite';
import { STANDS } from '../src/sim/content';
import { newCampaign, type Campaign } from '../src/story/campaign';

const arg = (name: string): string | undefined =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const slow = Number(arg('slow') ?? 1);
const why = process.argv.includes('--why');
const full = process.argv.includes('--trace');

const press = (...q: string[]): string => `(() => {
  for (const q of ${JSON.stringify(q)}) {
    const e = document.querySelector(q);
    if (!e || e.disabled || !e.getClientRects().length) continue;
    e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1 }));
    e.click();
    return q;
  }
})()`;
const skip = (s: number): string => `for (let i = 0; i < ${Math.round(s * 12)}; i++) game.frame(1 / 12)`;
/** Gets on with the morning until the bell, then trades up to a time. */
const toPit = (t: number): string => `(() => {
  const go = (q) => { const e = document.querySelector(q); if (!e || e.disabled || !e.getClientRects().length) return false;
    e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1 })); e.click(); return true; };
  for (let i = 0; i < 6000 && !(game.sceneName() === 'pit' && game.session.day.phase === 'market' && game.session.day.t >= ${t}); i++) {
    const want = document.querySelector('canvas[data-toy]')?.dataset.want;
    if (game.sceneName() === 'pit') { document.querySelector('#book:not([hidden]) #shutbook')?.click(); bot(); }
    else if (i % 4 === 0) [want ? '#toy-' + want : '#zz', '#hurry', '#next', '#more', '#down', '#begin', '[id^=pickup-]:enabled', '#fine', '.training [data-n="' + document.querySelector('.training .window')?.dataset.want + '"]', '[id^=see-]:enabled', '#bell'].some(go);
    if (game.sceneName() === 'count') return;
    game.frame(1 / 12);
  }
})()`;
/** Trades like somebody in a hurry. */
const BOT = `window.__name = (f) => f; window.bot = () => {
  const d = game.session.day;
  if (d.phase !== 'market') return;
  const b = (q) => document.querySelector(q)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  for (const id of d.board) {
    const p = d.stands[id];
    if (!d.pos[id] && p.phase === 'gather') b((id === 'land' ? '#short-' : '#buy-') + id);
    else if (d.pos[id] && (d.t - p.since > 6 || p.phase === 'dazed' || p.phase === 'calm')) b('#cash-' + id);
  }
};`;

interface Test {
  save: Partial<Campaign> | null;
  /** Gets there, off the clock. */
  ready: (p: Page) => Promise<void>;
  seconds: number;
  bot?: boolean;
}
const evening = { evening: true, atOffice: true, rung: true };
const TESTS: Record<string, Test> = {
  menu: { save: null, seconds: 5, ready: async (p) => void (await p.evaluate(skip(1))) },
  room: {
    save: { day: 5, bank: 5e6 },
    seconds: 7,
    async ready(p) {
      await p.evaluate(press('#down', '#begin'));
      await p.evaluate(skip(1));
    },
  },
  pit: {
    save: { day: 7, bank: 5e6, tickets: ['You'] },
    seconds: 20,
    bot: true,
    ready: async (p) => void (await p.evaluate(toPit(1))),
  },
  sea: {
    save: { day: 7, bank: 5e6, tickets: ['You'] },
    seconds: 15,
    bot: true,
    ready: async (p) => void (await p.evaluate(toPit(86))),
  },
  count: {
    save: { day: 7, bank: 5e6, tickets: ['You'] },
    seconds: 12,
    async ready(p) {
      await p.evaluate(toPit(999));
      await p.evaluate(skip(1));
      await p.evaluate(press('#pour'));
    },
  },
  office: { save: { day: 6, ...evening, bank: 5e6 }, seconds: 6, ready: async (p) => void (await p.evaluate(skip(1))) },
  pier: {
    save: { day: 6, ...evening, bank: 5e7, tickets: ['You'] },
    seconds: 5,
    async ready(p) {
      await p.evaluate(skip(1));
      await p.evaluate(press('#hurry'));
      await p.evaluate(press('#passage'));
      await p.evaluate(skip(0.5));
      await p.evaluate(press('#pay'));
    },
  },
  night: {
    save: { day: 5, ...evening, bank: 5e6 },
    seconds: 12,
    async ready(p) {
      await p.evaluate(skip(1));
      await p.evaluate(press('#hurry'));
      await p.evaluate(press('#sleep'));
      await p.evaluate(skip(0.3));
      await p.evaluate(press('#leave'));
    },
  },
  wall: {
    save: { day: 7, ...evening, bank: 1e6, tickets: [] },
    seconds: 8,
    async ready(p) {
      await p.evaluate(skip(1));
      await p.evaluate(press('#hurry'));
      await p.evaluate(press('#sleep'));
      await p.evaluate(skip(0.3));
      await p.evaluate(press('#leave'));
      await p.evaluate(`document.querySelectorAll('[data-take]').forEach((b, i) => i < 3 && b.click())`);
      await p.evaluate(press('#lock'));
      await p.evaluate(skip(0.5));
      await p.evaluate(press('#sail'));
      await p.evaluate(`for (let i = 0; i < 200 && game.sceneName() !== 'ending'; i++) game.frame(1 / 12)`);
      await p.evaluate(skip(3));
    },
  },
};

interface Node {
  id: number;
  callFrame: { functionName: string; url: string; lineNumber: number };
  children?: number[];
}
/** What the time went on, by function. */
async function profile(cdp: CDPSession, during: () => Promise<void>): Promise<string[]> {
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
  await cdp.send('Profiler.start');
  await during();
  const { profile } = (await cdp.send('Profiler.stop')) as unknown as {
    profile: { nodes: Node[]; samples: number[]; timeDeltas: number[] };
  };
  const self = new Map<number, number>();
  profile.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + profile.timeDeltas[i] / 1000));
  const by = new Map(profile.nodes.map((n) => [n.id, n]));
  const own = new Map<string, number>(),
    all = new Map<string, number>();
  const name = (n: Node): string => `${n.callFrame.functionName || '(anonymous)'}:${n.callFrame.lineNumber + 1}`;
  const walk = (n: Node, above: Set<string>): number => {
    const k = name(n);
    const inside = new Set(above).add(k);
    const mine = self.get(n.id) ?? 0;
    const total = mine + (n.children ?? []).reduce((s, c) => s + walk(by.get(c)!, inside), 0);
    own.set(k, (own.get(k) ?? 0) + mine);
    if (!above.has(k)) all.set(k, (all.get(k) ?? 0) + total);
    return total;
  };
  walk(profile.nodes[0], new Set());
  const top = (m: Map<string, number>, n: number): string =>
    [...m]
      .filter(([k]) => !/^\((root|idle|program)\)/.test(k))
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([k, v]) => `${k} ${v.toFixed(0)}`)
      .join(', ');
  // The slowest frames, and what was going on in each.
  const parent = new Map<number, number>();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const chain = (id: number): string[] => {
    const out: string[] = [];
    for (let at: number | undefined = id; at !== undefined; at = parent.get(at)) out.push(name(by.get(at)!));
    return out;
  };
  const chains = new Map(profile.nodes.map((n) => [n.id, chain(n.id)]));
  const frames: { ms: number; in: Map<string, number> }[] = [];
  let now: (typeof frames)[number] | null = null;
  profile.samples.forEach((id, i) => {
    const c = chains.get(id)!;
    const ms = profile.timeDeltas[i] / 1000;
    if (c.some((f) => f.startsWith('(idle)') || f.startsWith('(program)'))) return void (now = null);
    if (!now) frames.push((now = { ms: 0, in: new Map() }));
    now.ms += ms;
    for (const f of new Set(c)) now.in.set(f, (now.in.get(f) ?? 0) + ms);
  });
  const worst = frames
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 6)
    .map((f) => `${f.ms.toFixed(1)}ms: ${top(f.in, 16)}`);
  return [`own ms: ${top(own, 14)}`, `with what they call: ${top(all, 26)}`, ...worst];
}

interface Trace {
  name: string;
  ph: string;
  dur?: number;
  pid: number;
  tid: number;
  args: { name?: string };
}
/** What every part of the browser spent its time on. */
function breakdown(ev: Trace[]): string[] {
  const thread = new Map(ev.filter((e) => e.name === 'thread_name').map((e) => [`${e.pid}/${e.tid}`, e.args.name]));
  const sum = new Map<string, [number, number, number]>();
  for (const e of ev) {
    if (e.ph !== 'X' || !e.dur) continue;
    const k = `${thread.get(`${e.pid}/${e.tid}`)} ${e.name}`;
    const [ms, n, worst] = sum.get(k) ?? [0, 0, 0];
    sum.set(k, [ms + e.dur / 1000, n + 1, Math.max(worst, e.dur / 1000)]);
  }
  return [...sum]
    .sort((a, b) => b[1][0] - a[1][0])
    .slice(0, 30)
    .map(([k, [ms, n, worst]]) => `${ms.toFixed(0).padStart(6)}ms x${n} worst ${worst.toFixed(0)}  ${k}`);
}

const server = await preview({ build: { outDir: arg('dist') ?? 'dist' }, preview: { port: 5196 }, logLevel: 'error' });
const there = arg('chrome');
const browser = there
  ? await chromium.connectOverCDP(there)
  : await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
      args: ['--autoplay-policy=no-user-gesture-required'],
    });
const gpu = !!there;
const row = (cells: (string | number)[]): string =>
  cells.map((c, i) => String(c)[i ? 'padStart' : 'padEnd'](9)).join('');
const probe = await browser.newPage();
const painter = (await probe.evaluate(`(() => {
  const g = document.createElement('canvas').getContext('webgl');
  const e = g?.getExtension('WEBGL_debug_renderer_info');
  return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'no graphics card';
})()`)) as string;
await probe.close();
console.log(`Painted by ${gpu ? painter : 'the processor'}.`);
console.log(
  `Milliseconds the game took over each frame${slow > 1 ? `, on a computer ${slow} times slower` : ''}. "late" is frames over 5ms, which a fast screen can't wait for.`,
);
console.log(row(['', 'middle', '95%', '99%', 'worst', 'late', 'fps', 'missed']));
for (const [name, test] of Object.entries(TESTS)) {
  if (only.length && !only.includes(name)) continue;
  const p = await browser.newPage({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.5 });
  p.on('pageerror', (e) => console.log(`${name}: ${e.message}`));
  const cdp = await p.context().newCDPSession(p);
  await p.addInitScript('window.__manual = true');
  await p.addInitScript(BOT);
  if (test.save)
    await p.addInitScript(
      (s) => localStorage.setItem('thirty-days-left/campaign', s),
      JSON.stringify({ ...newCampaign(3), seen: STANDS.map((s) => s.id), ...test.save }),
    );
  await p.goto(server.resolvedUrls!.local[0]);
  await p.waitForFunction(`'game' in window`);
  await p.evaluate('game.session.forcedSeed = 11; document.fonts.ready');
  await p.evaluate(skip(0.5));
  if (test.save) await p.evaluate(`${press('#new')};${press('#carry')}`);
  await test.ready(p);
  if (slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
  const run = (): Promise<{ took: number[]; gaps: number[] }> =>
    p.evaluate(
      ([seconds, bot]) =>
        new Promise((done) => {
          const g = window as unknown as {
            game: { frame: (dt: number) => void; clock: { manual: boolean } };
            bot: () => void;
          };
          const took: number[] = [],
            gaps: number[] = [];
          let was = 0,
            start = 0,
            n = 0;
          const loop = (t: number): void => {
            start ||= t;
            if (was) gaps.push(t - was);
            const a = performance.now();
            if (bot && n++ % 12 === 0) g.bot();
            // The sounds only play if the game thinks it's being played.
            g.game.clock.manual = false;
            g.game.frame(was ? Math.min(0.05, (t - was) / 1000) : 0);
            g.game.clock.manual = true;
            took.push(performance.now() - a);
            was = t;
            if (t - start < seconds * 1000) requestAnimationFrame(loop);
            else done({ took, gaps });
          };
          requestAnimationFrame(loop);
        }),
      [test.seconds, !!test.bot] as const,
    );
  let out!: { took: number[]; gaps: number[] };
  let notes: string[] = [];
  if (full) await browser.startTracing(p, { categories: ['devtools.timeline', 'cc', 'viz', 'gpu', 'toplevel'] });
  if (why) notes = await profile(cdp, async () => void (out = await run()));
  else out = await run();
  if (full)
    notes.push(
      ...breakdown((JSON.parse((await browser.stopTracing()).toString()) as { traceEvents: Trace[] }).traceEvents),
    );
  // The first few are the pictures being drawn for the first time, which a player sees as a cut.
  const took = out.took.slice(3).sort((a, b) => a - b);
  const q = (u: number): string => took[Math.min(took.length - 1, Math.floor(took.length * u))].toFixed(1);
  const gaps = out.gaps.slice(3);
  // However often this screen shows a picture, a gap half as long again is one it had to show twice.
  const beat = [...gaps].sort((a, b) => a - b)[gaps.length >> 1];
  const mean = gaps.reduce((s, v) => s + v, 0) / gaps.length;
  console.log(
    row([
      name,
      q(0.5),
      q(0.95),
      q(0.99),
      q(1),
      `${((took.filter((v) => v > 5).length / took.length) * 100).toFixed(0)}%`,
      (1000 / mean).toFixed(0),
      gaps.filter((v) => v > beat * 1.5).length,
    ]),
  );
  for (const s of notes) console.log(`   ${s}`);
  await p.close();
}
await browser.close();
await server.close();
