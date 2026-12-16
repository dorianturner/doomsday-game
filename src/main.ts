import '@fontsource/grenze-gotisch/latin-700.css';
import '@fontsource/grenze/latin-500.css';
import '@fontsource/grenze/latin-600.css';
import './style.css';
import { $ } from './ui/dom';
import { advance, clock } from './ui/clock';
import { soundLog, synth, toggleMute } from './ui/audio';
import { musicState, next, setVolume, toggleMusic, tracks } from './ui/music';
import { drawNotes } from './ui/money-rain';
import { H, W, fx, measure, place, scene, size } from './ui/scene';
import { expire } from './ui/talk';
import { ease, view } from './ui/view';
import { go, sceneName, updateScene } from './app/flow';
import { session } from './app/session';
import { apply } from './sim/day';
import { rules } from './story/approved';
import { updateHandle } from './scenes/pull-handle';
import { menu } from './scenes/menu';

/** One frame. The order matters: staged moments, then the scene, then the picture. */
function frame(dt: number): void {
  advance(dt);
  expire();
  updateScene(dt);
  updateHandle(dt);
  ease(dt);
  if (clock.now - view.headlineAt > 3.2) $('#tick').hidden = true;
  fx.clearRect(0, 0, W, H);
  scene();
  drawNotes(dt);
  measure();
  place();
}

$('#mute').onclick = () => void ($('#mute').textContent = toggleMute() ? 'Sound off' : 'Sound on');

const vol = $('#music-vol') as HTMLInputElement;
function showMusic(): void {
  const m = musicState();
  $('#music-on').textContent = m.muted ? 'Music off' : 'Music on';
  vol.value = String(m.muted ? 0 : m.volume);
  $('#music-next').title = m.track ? `Playing: ${m.track}` : '';
}
$('#music').hidden = !tracks.length;
$('#music-on').onclick = () => (toggleMusic(), showMusic());
vol.oninput = () => (setVolume(Number(vol.value)), showMusic());
$('#music-next').onclick = () => (next(), showMusic());
showMusic();

// Tests and filming drive the game by hand through this. Nothing in the game itself uses it.
const w = window as unknown as Record<string, unknown>;
clock.manual = Boolean(w.__manual);
w.game = { frame, session, view, clock, apply, sceneName, soundLog, synth };

rules.approvedOnly = import.meta.env.VITE_APPROVED_ONLY === '1';
size();
view.sh = H;
go(menu);
let last = 0;
requestAnimationFrame(function loop(t) {
  if (!clock.manual) frame(Math.min(0.05, (t - last) / 1000 || 0));
  last = t;
  requestAnimationFrame(loop);
});
