/** How much the pit asks of you, day by day: how often a stall wants a decision, for how long, and how often two want one at once. Run `npm run pace`. */
import { apply, asks, createDay, openStalls, step } from '../src/sim/day';
import { newCampaign, setupFor } from '../src/story/campaign';

export function pace(
  day: number,
  runs = 40,
): { every: number; lasts: number; quickest: number; together: number; thirds: number[] } {
  const long: number[] = [];
  let secs = 0;
  let busy = 0;
  let both = 0;
  const thirds = [0, 0, 0];
  for (let seed = 1; seed <= runs; seed++) {
    const d = createDay(seed, setupFor({ ...newCampaign(seed), day }));
    apply(d, { type: 'ring' });
    // As if you were doing well enough to have opened a few more.
    if (day > 3) d.opened = Math.min(d.board.length, day < 7 ? 4 : 6);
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
      if (now.length) busy++;
      if (now.length > 1) both++;
    }
    secs += d.t;
  }
  long.sort((a, b) => a - b);
  return {
    every: secs / long.length,
    lasts: long[Math.floor(long.length / 2)],
    quickest: long[Math.floor(long.length * 0.05)],
    together: both / Math.max(1, busy),
    thirds,
  };
}

if (process.argv[1]?.endsWith('pace.ts'))
  for (let day = 1; day <= 10; day++) {
    const p = pace(day);
    console.log(
      `day ${String(day).padStart(2)}: something to decide every ${p.every.toFixed(1)}s, for ${p.lasts.toFixed(1)}s (the quickest ${p.quickest.toFixed(1)}s). Two at once ${Math.round(p.together * 100)}% of the time. By thirds of the day: ${p.thirds.map((n) => n.toFixed(1)).join(', ')}`,
    );
  }
