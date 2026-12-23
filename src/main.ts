import '@fontsource/grenze-gotisch/latin-700.css';
import '@fontsource/grenze/latin-500.css';
import '@fontsource/grenze/latin-600.css';
import './style.css';
import { $ } from './ui/dom';
import { advance, clock } from './ui/clock';
import { duckUntil, fetchClips, soundLog, synth, whistleDuration } from './ui/audio';
import { mountPlayer, showPlayer } from './ui/player';
import { fadeMusic } from './ui/music';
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
import { bookOpen } from './ui/book';
import { menu } from './scenes/menu';
import { lesson, mountRules } from './scenes/rules';

/** The music steps back for tension and goes for the count, so the game's own sounds carry those moments. */
function musicLevel(): number {
  if (view.stage === 'count') return 0;
  if (clock.now < duckUntil) return 0.08;
  if (view.stage === 'office') return talking() ? 0.14 : 0.22;
  if (view.stage === 'morning' && talking()) return 0.35;
  const m = session.day.moment;
  // The music holds its breath with you.
  if (m?.kind === 'drill' || (view.reaction?.m.kind === 'drill' && clock.now - view.reaction.at < whistleDuration))
    return 0.08;
  if (view.stage === 'market' && m) return m.kind === 'still' ? 0.12 : 0.28;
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
