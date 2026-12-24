import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { RECORDINGS, SONGS, tune } from '../src/app/soundtrack';
import { HIGH_TIDE } from '../src/sim/content';

const files = readdirSync('src/assets/music').map((f) => f.replace(/\.\w+$/, ''));
/** Days one, two and seven: each of the pit's songs. */
const DAYS = [
  { day: 1, lastDay: false },
  { day: 2, lastDay: false },
  { day: 7, lastDay: true },
];

it('has a file for every song, a song for every file, and measurements for both', () => {
  expect(Object.values(SONGS).sort()).toEqual([...files].sort());
  expect(Object.keys(RECORDINGS).sort()).toEqual([...files].sort());
});
it('never turns anything up so far that it distorts', () => {
  // Decibels between the loudest moment and the most there can be. The rest have none to spare.
  const spare: Record<string, number> = { [SONGS.pitToo]: 7.1 };
  for (const [song, { trim }] of Object.entries(RECORDINGS)) expect(trim).toBeLessThanOrEqual(spare[song] ?? 0);
});
it('plays the same song from the paper to the pit, and lets more of it in at every door', () => {
  for (const at of DAYS) {
    const day = ['paper', 'room', 'pit'].map((s) => tune(s, at));
    expect(new Set(day.map((t) => t.song)).size).toBe(1);
    expect(day[0].open).toBeLessThan(day[1].open);
    expect(day[1].open).toBeLessThan(day[2].open);
  }
});
it('has a different pit song from one day to the next', () => {
  expect(new Set(DAYS.map((at) => tune('pit', at).song)).size).toBe(3);
});
it('plays all of it in the pit', () => {
  for (const at of DAYS) expect(tune('pit', at).open).toBe(1);
});
it('changes to the evening song during the count, when nobody can hear it', () => {
  for (const at of DAYS) expect(tune('count', at).song).toBe(tune('office', at).song);
});
it('changes song twice on an ordinary day, and once more when you leave', () => {
  const songs = (scenes: string[], at: (typeof DAYS)[number], leaving = false) =>
    scenes.map((s) => tune(s, { ...at, leaving }).song);
  const day = songs(['paper', 'room', 'pit', 'count', 'office', 'pier', 'office', 'night'], DAYS[0]);
  day.push(...songs(['paper'], DAYS[1]));
  expect(day.filter((s, i) => i && s !== day[i - 1])).toHaveLength(2);
  expect(new Set(songs(['paper', 'room', 'pit', 'count', 'office', 'pier'], DAYS[2])).size).toBe(1);
  expect(new Set(songs(['pack', 'pier', 'ending', 'edition', 'shop'], DAYS[2], true)).size).toBe(1);
});
it('has a big moment for the last rush, with room for the whole rush after it', () => {
  for (const at of DAYS) {
    const { peak, to } = RECORDINGS[tune('pit', at).song!];
    expect(peak! + HIGH_TIDE).toBeLessThanOrEqual(to);
  }
});
it('can start each song early enough for its moment to land on the last rush of a full day', () => {
  const before = 110 - HIGH_TIDE;
  // The other one never lets up, so its drums come in on the bell instead.
  for (const song of [SONGS.pit, SONGS.lastDay]) {
    const { from, peak } = RECORDINGS[song];
    expect(peak! - before).toBeGreaterThanOrEqual(from);
  }
});
