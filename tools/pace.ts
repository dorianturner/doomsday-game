/** How much the pit asks of you, day by day: how often a stall wants a decision, for how long, and how often two want one at once. Run `npm run pace`. */
import { apply, tell, asks, createDay, openStalls, step } from '../src/sim/day';
import { newCampaign, setupFor } from '../src/story/campaign';

export function pace(
  day: number,
  runs = 40,
): {
  every: number;
  lasts: number;
  quickest: number;
  together: number;
  thirds: number[];
  peak: number;
  overload: number;
  quiet: number;
  empty: number;
} {
  const long: number[] = [];
  let peak = 0,
    overload = 0,
    quiet = 0,
    empty = 0;
  let secs = 0;
  let busy = 0;
  let both = 0;
  const thirds = [0, 0, 0];
  for (let seed = 1; seed <= runs; seed++) {
    const d = createDay(seed, setupFor({ ...newCampaign(seed), day }));
    apply(d, { type: 'ring' });
    const since: Record<string, number> = {};
    while (d.phase === 'market') {
      step(d);
      d.events.length = 0;
      const now = openStalls(d).filter((id) => asks(d, id));
      for (const id of now) since[id] ??= d.t;
      for (const id of Object.keys(since))
        if (!now.includes(id as never)) {
          long.push(d.t - since[id]);
          thirds[Math.min(2, Math.floor((since[id] / d.setup.seconds) * 3))] += 1 / runs;
          delete since[id];
        }
      peak = Math.max(peak, now.length);
      if (now.length >= 4) overload++;
      const active = d.board.filter((id) => tell(d, id).next).length;
      if (d.resting && active === 1) quiet++;
      if (d.phase === 'market' && !active) empty++;
      if (now.length) busy++;
      if (now.length > 1) both++;
    }
    secs += d.t;
  }
  long.sort((a, b) => a - b);
  return {
    every: secs / long.length,
    lasts: long[Math.floor(long.length / 2)],
    quickest: long[0],
    together: both / Math.max(1, busy),
    thirds,
    peak,
    overload: overload / 10 / runs,
    quiet: quiet / 10 / runs,
    empty: empty / 10 / runs,
  };
}

if (process.argv[1]?.endsWith('pace.ts'))
  for (let day = 1; day <= 10; day++) {
    const p = pace(day);
    console.log(
      `day ${String(day).padStart(2)}: something to decide every ${p.every.toFixed(1)}s, for ${p.lasts.toFixed(1)}s (the quickest ${p.quickest.toFixed(1)}s). Two at once ${Math.round(p.together * 100)}% of the time. Peak ${p.peak}, 4+ for ${p.overload.toFixed(1)}s, solo lulls ${p.quiet}s, empty ${p.empty}s. By thirds of the day: ${p.thirds.map((n) => n.toFixed(1)).join(', ')}`,
    );
  }

// npm run pace -- trace 10 12 prints the first visible frame, the last
// payable beat, and simultaneous requests. Read actual events, never plans.
function trace(day: number, seed: number) {
  const d = createDay(seed, setupFor({ ...newCampaign(seed), day }));
  apply(d, { type: 'ring' });
  let previous = '';
  while (d.phase === 'market') {
    step(d);
    const hot = d.board.filter((id) => asks(d, id)).join(' ');
    const beats: string[] = [];
    for (const e of d.events.splice(0)) {
      if (e.type === 'beat') beats.push(e.id + ' ' + e.what);
      if (e.type === 'start' || e.type === 'settle') beats.push(e.id + ' ' + e.type);
      if (e.type === 'lull' || e.type === 'bell') beats.push(e.type);
    }
    if (!d.stands.harbour?.n.len && d.moves.some((m) => m.key.endsWith(':tide'))) beats.push('harbour end');
    if (hot !== previous || beats.length)
      console.log(d.t.toFixed(1).padStart(5), beats.join(', ').padEnd(38), '|', hot);
    previous = hot;
  }
}
if (process.argv[1]?.endsWith('pace.ts') && process.argv[2] === 'trace')
  trace(Number(process.argv[3] ?? 10), Number(process.argv[4] ?? 1));
