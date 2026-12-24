/**
 * Background music: the songs in src/assets/music, under the game's own sounds. app/soundtrack.ts says which one goes where.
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

export interface Recording {
  trim: number;
  from: number;
  to: number;
  /** The second it all comes back in, so that can be made to land on something. */
  peak?: number;
  /** Where to go round again when it's next door. Only the bass gets through a wall, so it needs a stretch that has some. */
  behind?: number;
}
/** Two of them, so one song can sink while the next comes up. */
interface Deck {
  el: HTMLAudioElement;
  /** Which song. -1 before its first. */
  at: number;
  wall: BiquadFilterNode | null;
  gain: GainNode | null;
}
const deck = (): Deck => {
  const d: Deck = { el: new Audio(), at: -1, wall: null, gain: null };
  d.el.preload = 'none';
  // The song belongs to the place, so it goes round again.
  d.el.onended = () => {
    d.el.currentTime = about(d.at).from;
    if (playing) void d.el.play().catch(() => {});
  };
  return d;
};
let on = deck();
let off = deck();
let ac: AudioContext | null = null;
let gain: GainNode | null = null;
/** A second gain for fading under tense moments, so the player's own volume is never touched. */
let fade: GainNode | null = null;
let fadeTo = 1;
let recordings: Record<string, Recording> = {};
let openTo = 1;
/** The song this place asked for, and the one it's getting. */
let wanted = '';
let due = 0;
/** When the last blend is over, and the other deck's free. */
let freeAt = 0;
/** Where each song had got to, so coming back isn't always the same first ten seconds. */
const places = new Map<string, number>();
/** If you skip to another song, that's the song for this place until you close the game. */
const picked = new Map<string, string>();
/** How gently songs change over, in seconds. It's all but done after four of these. A skip is you asking, so it's quicker. */
const BLEND = 1.6;
const SKIP = 0.3;
let started = false;
let playing = true;

const about = (i: number): Recording => recordings[tracks[i]?.name] ?? { trim: 0, from: 0, to: Infinity };
const loud = (i: number): number => 10 ** (about(i).trim / 20);
/** Phones ignore an audio element's volume, so the music goes through a gain node when it can. */
function level(): void {
  const v = prefs.muted ? 0 : prefs.volume;
  if (gain) gain.gain.value = v;
  else on.el.volume = v * fadeTo * loud(on.at);
}
const find = (name: string): number => tracks.findIndex((t) => t.name === name);
/** From a thud, at 0, to everything there is, at 1. Even steps to the ear. */
const hertz = (open: number): number => 260 * 75 ** open;
function glide(p: AudioParam | undefined, to: number, slow: number): void {
  if (ac) p?.setTargetAtTime(to, ac.currentTime, slow);
}
/** Puts a deck away, and remembers where its song had got to. */
function rest(d: Deck): void {
  if (d.at >= 0 && !d.el.paused) places.set(tracks[d.at].name, d.el.currentTime);
  d.el.pause();
}

/** Gets a song ready on the spare deck, silent and wound to the right second. */
function cue(to: number, start: number): void {
  rest(off);
  off.at = to;
  off.el.preload = 'auto';
  off.el.src = tracks[to].url;
  off.el.currentTime = start;
  if (!ac || !off.gain || !off.wall) return;
  off.gain.gain.cancelScheduledValues(ac.currentTime);
  off.gain.gain.setValueAtTime(0, ac.currentTime);
  off.wall.frequency.cancelScheduledValues(ac.currentTime);
  off.wall.frequency.setValueAtTime(hertz(0), ac.currentTime);
}
/** Swaps the decks. The old song goes behind a wall as it sinks, so the two never argue about what key they're in. */
function swap(rise: number, sink = rise): void {
  [on, off] = [off, on];
  cued = -1;
  if (playing) void on.el.play().catch(() => {});
  glide(off.gain?.gain, 0, sink);
  glide(off.wall?.frequency, hertz(0), sink / 2);
  glide(on.gain?.gain, loud(on.at), rise);
  glide(on.wall?.frequency, hertz(openTo), Math.max(rise, 0.5));
  freeAt = (ac?.currentTime ?? 0) + Math.max(rise, sink) * 5;
  if (!ac) rest(off);
  level();
}
function change(to: number, slow: number): void {
  // Still sinking from last time, so it only has to turn round.
  if (off.at !== to || off.el.paused) {
    const { from, to: last, behind: end = last } = about(to);
    const was = places.get(tracks[to].name) ?? from;
    cue(to, was < end - 10 ? was : from);
  }
  swap(slow);
}

/** Starts on the first click, because browsers block sound before one. Tests and filming stay quiet. */
export function startMusic(context: AudioContext | null): void {
  if (started || clock.manual || !tracks.length) return;
  started = true;
  if (context)
    try {
      gain = context.createGain();
      fade = context.createGain();
      fade.gain.value = fadeTo;
      fade.connect(gain).connect(context.destination);
      for (const d of [on, off]) {
        d.wall = context.createBiquadFilter();
        d.wall.type = 'lowpass';
        d.wall.Q.value = 0.5;
        d.gain = context.createGain();
        d.gain.gain.value = 0;
        context.createMediaElementSource(d.el).connect(d.wall).connect(d.gain).connect(fade);
      }
      ac = context;
    } catch {
      ac = gain = fade = null;
    }
  change(due, 0.4);
}

let aimed = false;
/** Where the spare deck is wound to, ready for the bell. -1 if it isn't. */
let cued = -1;
/** Where to come in, for the big moment to be `left` seconds away. */
const entry = (left: number): number => Math.max(about(due).from, (about(due).peak ?? 0) - left);
/**
 * Starts the song at the second that puts its big moment `left` seconds from now. It's on the bell, from the deck that was cued in
 * the waiting room, and the old one's gone before the bell is, so there are never two. **After that nobody touches it.** The owner
 * asked for that: where it starts is the only thing we choose.
 */
function start(left: number): void {
  aimed = true;
  const at = entry(left);
  if (cued < 0 || off.at !== due || Math.abs(cued - at) > 0.5) cue(due, at);
  swap(0.25, 0.1);
}

/**
 * The song for where you are, and how much of it gets through the wall. Safe to call every frame. If you change your mind halfway
 * through a blend, it turns round. If there's a third song, it waits for the first two to finish.
 */
export function placeMusic(
  song: string | undefined,
  open: number,
  fresh: boolean,
  known: Record<string, Recording>,
  /** How long until something big, and whether that's counting down yet. */
  peak?: { left: number; counting: boolean },
): void {
  recordings = known;
  if (fresh) places.clear();
  if (song && song !== wanted) {
    wanted = song;
    // If it's been taken away, whatever's playing carries on.
    const i = find(picked.get(song) ?? song);
    if (i >= 0) due = i;
  }
  if (!started) {
    openTo = open;
    return;
  }
  if (open !== openTo) {
    openTo = open;
    glide(on.wall?.frequency, hertz(open), 0.9);
  }
  if (!peak?.counting) aimed = false;
  else if (!aimed && ac && about(due).peak) return start(peak.left);
  const free = !ac || ac.currentTime >= freeAt;
  if (free && !off.el.paused) rest(off);
  if (due !== on.at && (free || due === off.at)) change(due, BLEND);
  else if (peak?.counting) return;
  else if (free && on.el.currentTime >= ((peak && about(on.at).behind) || about(on.at).to)) {
    cue(on.at, about(on.at).from);
    swap(BLEND);
  } else if (free && ac && peak && about(due).peak && cued !== entry(peak.left)) {
    cue(due, entry(peak.left));
    cued = entry(peak.left);
  }
}

/** If the browser stopped it, and you didn't, it carries on. */
export function wakeMusic(): void {
  if (started && playing && on.el.paused) void on.el.play().catch(() => {});
}

/** How much of the music to let through, 0 to 1. Always a slope, never a step. Safe to call every frame. */
export function fadeMusic(to: number): void {
  if (to === fadeTo) return;
  const slow = to === 0 ? 1.2 : fadeTo === 0 ? 2.5 : to < fadeTo ? 0.6 : 1.6;
  fadeTo = to;
  if (ac && fade) glide(fade.gain, to, slow);
  else level();
}

function pick(i: number): void {
  due = (i + tracks.length) % tracks.length;
  if (wanted) picked.set(wanted, tracks[due].name);
  if (started && due !== on.at) change(due, SKIP);
}
export const next = (): void => pick(due + 1);
/** Back to the start of this one, or to the one before if it's only just begun. */
export function previous(): void {
  if (on.el.currentTime > 3) on.el.currentTime = about(on.at).from;
  else pick(due - 1);
}
export function togglePlaying(): void {
  playing = !playing;
  if (!started) return;
  if (playing) return void on.el.play().catch(() => {});
  on.el.pause();
  rest(off);
}
/** 0 to 1, along the song. */
export function seek(u: number): void {
  if (started && on.el.duration) on.el.currentTime = u * on.el.duration;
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
  track: tracks[due]?.name ?? '',
  along: started && on.el.duration ? on.el.currentTime / on.el.duration : 0,
});
