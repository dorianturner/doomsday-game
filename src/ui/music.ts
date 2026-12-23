/**
 * Background music: every file in src/assets/music, played in turn under the game's own sounds. Drop a file in to add a track.
 * The name of the file is the name on the screen, so call it what the song is called.
 */
import { clock } from './clock';

const files = import.meta.glob('../assets/music/*.{m4a,mp3,ogg}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export const tracks = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, url]) => ({ url, name: path.replace(/^.*\/|\.\w+$/g, '') }));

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
let ac: AudioContext | null = null;
let gain: GainNode | null = null;
/** A second gain for fading under tense moments, so the player's own volume is never touched. */
let fade: GainNode | null = null;
let fadeTo = 1;
let at = 0;
let started = false;
let playing = true;
el.preload = 'none';
el.onended = () => next();

/** Phones ignore an audio element's volume, so the music goes through a gain node when it can. */
function level(): void {
  const v = prefs.muted ? 0 : prefs.volume;
  if (gain) gain.gain.value = v;
  else el.volume = v * fadeTo;
}

function load(i: number): void {
  at = (i + tracks.length) % tracks.length;
  el.src = tracks[at].url;
  if (playing) void el.play().catch(() => {});
}

/** Starts on the first click, because browsers block sound before one. Tests and filming stay quiet. */
export function startMusic(context: AudioContext | null): void {
  if (started || clock.manual || !tracks.length) return;
  started = true;
  if (context)
    try {
      ac = context;
      gain = ac.createGain();
      fade = ac.createGain();
      fade.gain.value = fadeTo;
      ac.createMediaElementSource(el).connect(fade).connect(gain).connect(ac.destination);
    } catch {
      ac = gain = fade = null;
    }
  level();
  load(0);
}

/** If the browser stopped it, and you didn't, it carries on. */
export function wakeMusic(): void {
  if (started && playing && el.paused) void el.play().catch(() => {});
}

/** How much of the music to let through, 0 to 1. Fades over about a second; safe to call every frame. */
export function fadeMusic(to: number): void {
  if (to === fadeTo) return;
  fadeTo = to;
  if (ac && fade) fade.gain.setTargetAtTime(to, ac.currentTime, to === 0.08 ? 0.025 : to < 1 ? 0.35 : 0.8);
  else level();
}

export const next = (): void => void (started ? load(at + 1) : (at = (at + 1) % tracks.length));
/** Back to the start of this one, or to the one before if it's only just begun. */
export function previous(): void {
  if (el.currentTime > 3) el.currentTime = 0;
  else if (started) load(at - 1);
  else at = (at - 1 + tracks.length) % tracks.length;
}
export function togglePlaying(): void {
  playing = !playing;
  if (!started) return;
  if (playing) void el.play().catch(() => {});
  else el.pause();
}
/** 0 to 1, along the song. */
export function seek(u: number): void {
  if (started && el.duration) el.currentTime = u * el.duration;
}
export function setVolume(v: number): void {
  prefs.volume = v;
  prefs.muted = v === 0;
  level();
  keep();
}
export function toggleMusic(): void {
  prefs.muted = !prefs.muted;
  if (!prefs.muted && prefs.volume === 0) prefs.volume = 0.4;
  level();
  keep();
}
export const musicState = () => ({
  ...prefs,
  playing,
  track: tracks[at]?.name ?? '',
  along: started && el.duration ? el.currentTime / el.duration : 0,
});
