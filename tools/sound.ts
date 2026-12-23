/** npx tsx tools/sound.ts — exercise the real pit and Web Audio graph in Chromium. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const server = await createServer({ logLevel: 'error', server: { port: 5196 } });
try {
  await server.listen();
  const page = await browser.newPage();
  await page.addInitScript('window.__manual = true');
  await page.goto(server.resolvedUrls!.local[0]);
  await page.click('#new');
  const result = await page.evaluate(async () => {
    const src = '/src';
    const { session }: typeof import('../src/app/session') = await import(src + '/app/session.ts');
    const { go }: typeof import('../src/app/flow') = await import(src + '/app/flow.ts');
    const { pit }: typeof import('../src/scenes/pit') = await import(src + '/scenes/pit.ts');
    const { createDay, apply, STANDARD_DAY }: typeof import('../src/sim/day') = await import(src + '/sim/day.ts');
    const { advance, clock }: typeof import('../src/ui/clock') = await import(src + '/ui/clock.ts');
    const { soundLog, synth }: typeof import('../src/ui/audio') = await import(src + '/ui/audio.ts');
    const day = (session.day = createDay(1, {
      ...STANDARD_DAY,
      board: ['harbour', 'candle', 'lemon'],
      plans: [2, 12, 18.2].map((at) => ({ at, id: 'harbour' })),
    }));
    session.campaign.seen = day.board.slice();
    // The old crowd loop bypassed play() and the sound log. Check the actual sources too.
    let loops = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) loops++;
      start.apply(this, args);
    };
    // Let the mixer run while driving every tick synchronously, including the back-to-back tides.
    clock.manual = false;
    apply(day, { type: 'ring' });
    go(pit);
    soundLog.length = 0;
    const cues = [];
    for (let i = 0; i < 290; i++) {
      advance(0.1);
      pit.update!(0.1);
      for (const [, name, dir] of soundLog.splice(0)) {
        if (name !== 'tick' || dir !== 0) cues.push([day.t, name, Math.sign(dir)]);
      }
    }
    clock.manual = true;
    const ac = new OfflineAudioContext(1, 48000, 48000);
    synth(ac, ac.destination, 0, 'tide', 1);
    const samples = (await ac.startRendering()).getChannelData(0);
    return {
      loops,
      cues,
      audible: samples.some((x) => Math.abs(x) > 0.01),
      silentTail: samples.slice(28800).every((x) => x === 0),
    };
  });
  assert.deepEqual(result, {
    loops: 0,
    cues: [
      [4.6, 'tide', 1],
      [14.6, 'tide', -1],
      [20.8, 'tide', 1],
    ],
    audible: true,
    silentTail: true,
  });
  console.log('One brief cue per moving tide. No other stall sounds or loops.');
} finally {
  await browser.close();
  await server.close();
}
