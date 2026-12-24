import '@fontsource/grenze-gotisch/latin-700.css';
import '@fontsource/grenze/latin-500.css';
import '@fontsource/grenze/latin-600.css';
import './style.css';
import { $ } from './ui/dom';
import { advance, clock } from './ui/clock';
import { fetchClips, soundLog, startAudio, synth } from './ui/audio';
import { mountPlayer, showPlayer } from './ui/player';
import { fadeMusic, placeMusic } from './ui/music';
import { RECORDINGS, tune } from './app/soundtrack';
import { dressPaper } from './ui/ink';
import { missionFilms } from './ui/mission-demo';
import { portraits } from './ui/drawings';
import { drawNotes, raining } from './ui/money-rain';
import { pace } from './ui/pace';
import { H, W, fx, measure, place, scene, size } from './ui/scene';
import { expire, talking } from './ui/talk';
import { ease, view } from './ui/view';
import { go, sceneName, updateScene } from './app/flow';
import { session } from './app/session';
import { apply } from './sim/day';
import { rules } from './story/approved';
import { HIGH_TIDE } from './sim/content';
import { isLastDay } from './story/campaign';
import { ARMFUL } from './story/finale';
import { bookOpen } from './ui/book';
import { menu } from './scenes/menu';
import { lesson, mountRules } from './scenes/rules';

/** You've packed, so this is the last time you see the pier. */
const leaving = (): boolean => session.campaign.took.length >= ARMFUL;
/** The music leans back while people talk, and goes for the count, which has its own sounds. */
function musicLevel(): number {
  if (view.stage === 'count') return 0;
  if (view.stage === 'office') return talking() ? 0.32 : 0.45;
  if (view.stage === 'film' || (view.stage === 'pier' && !leaving())) return 0.5;
  if (view.stage === 'morning' && talking()) return 0.6;
  // In the pit it's left alone, start to finish.
  return 1;
}

let sparkling = true;
/** One frame. The order matters: staged moments, then the scene, then the picture. */
function frame(dt: number): void {
  // You're reading, so everything waits.
  if (bookOpen()) {
    lesson(dt);
    dt = 0;
  }
  advance(dt);
  expire();
  updateScene(dt);
  fadeMusic(musicLevel());
  const d = session.day;
  const counting = sceneName() === 'pit';
  const left = d.setup.seconds - HIGH_TIDE - d.t;
  const { song, open, fresh } = tune(sceneName(), {
    day: session.campaign.day,
    lastDay: isLastDay(session.campaign),
    leaving: leaving(),
  });
  placeMusic(
    song,
    open,
    !!fresh,
    RECORDINGS,
    counting || sceneName() === 'room' || sceneName() === 'paper' ? { left, counting } : undefined,
  );
  ease(dt);
  // The top sheet is only there for money and flashes. The rest of the time the browser needn't lay it over everything.
  const sparkle = raining() || view.flash > 0.01;
  if (sparkle !== sparkling) fx.canvas.style.visibility = (sparkling = sparkle) ? '' : 'hidden';
  if (sparkle) fx.clearRect(0, 0, W, H);
  scene();
  drawNotes(dt);
  measure();
  place();
  portraits(clock.now);
  missionFilms();
  showPlayer();
  $('#veil').style.opacity = view.veil.toFixed(3);
}

dressPaper();
mountPlayer();
mountRules();

// Tests and filming drive the game by hand through this. Nothing in the game itself uses it.
const w = window as unknown as Record<string, unknown>;
clock.manual = Boolean(w.__manual);
if (!clock.manual) fetchClips();
// Browsers allow no sound before the first press, so any press will do. Otherwise the title has no music.
addEventListener('pointerdown', startAudio, { once: true });
w.game = { frame, session, view, clock, apply, sceneName, soundLog, synth };

rules.approvedOnly = import.meta.env.VITE_APPROVED_ONLY === '1';
size();
view.sh = H;
go(menu);
let last = 0;
requestAnimationFrame(function loop(t) {
  if (!clock.manual) {
    if (last) pace((t - last) / 1000);
    frame(Math.min(0.05, (t - last) / 1000 || 0));
  }
  last = t;
  requestAnimationFrame(loop);
});
