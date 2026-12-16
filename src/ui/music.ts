/** Background music: every file in src/assets/music, played in turn under the game's own sounds. Drop a file in to add a track. */
import { clock } from './clock';

const files = import.meta.glob('../assets/music/*.{m4a,mp3,ogg}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export const tracks = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, url]) => ({ url, name: path.replace(/^.*\/|\.\w+$/g, '').replace(/-/g, ' ') }));

const KEY = 'shorting-doomsday/music';
const prefs: { volume: number; muted: boolean } = { volume: 0.4, muted: false };
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem(KEY) ?? '{}'));
} catch {
  /* blocked storage: use the defaults */
}
const keep = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* the game still plays, it just won't remember */
  }
};

const el = new Audio();
let gain: GainNode | null = null;
let at = 0;
let started = false;
el.preload = 'none';
el.onended = () => next();

/** Phones ignore an audio element's volume, so the music goes through a gain node when it can. */
function level(): void {
  const v = prefs.muted ? 0 : prefs.volume;
  if (gain) gain.gain.value = v;
  else el.volume = v;
}

function load(i: number): void {
  at = (i + tracks.length) % tracks.length;
  el.src = tracks[at].url;
  if (!prefs.muted) void el.play().catch(() => {});
}

/** Starts on the first click, because browsers block sound before one. Tests and filming stay quiet. */
export function startMusic(ac: AudioContext | null): void {
  if (started || clock.manual || !tracks.length) return;
  started = true;
  if (ac)
    try {
      gain = ac.createGain();
      ac.createMediaElementSource(el).connect(gain).connect(ac.destination);
    } catch {
      gain = null;
    }
  level();
  load(0);
}

export function next(): void {
  if (started) load(at + 1);
}
export function setVolume(v: number): void {
  prefs.volume = v;
  prefs.muted = v === 0;
  level();
  if (!prefs.muted && started && el.paused) void el.play().catch(() => {});
  keep();
}
export function toggleMusic(): boolean {
  prefs.muted = !prefs.muted;
  if (!prefs.muted && prefs.volume === 0) prefs.volume = 0.4;
  level();
  if (prefs.muted) el.pause();
  else if (started) void el.play().catch(() => {});
  keep();
  return prefs.muted;
}
export const musicState = () => ({ ...prefs, track: tracks[at]?.name ?? '' });
