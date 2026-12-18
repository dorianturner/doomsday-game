/** The music player in the top bar, and the two volumes. */
import { $, esc } from './dom';
import { setSound, soundState, toggleSound } from './audio';
import { musicState, next, previous, seek, setVolume, toggleMusic, togglePlaying, tracks } from './music';

const icon = (d: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  previous: icon('<path d="M5 5h3v14H5zM20 5v14L9 12z"/>'),
  next: icon('<path d="M16 5h3v14h-3zM4 5v14l11-7z"/>'),
  play: icon('<path d="M6 4l14 8-14 8z"/>'),
  pause: icon('<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>'),
  note: icon('<path d="M9 4l11-2v14a3.5 3 0 1 1-2.4-2.9V7.2L11.4 8.500v9.500A3.500 3 0 1 1 9 15.100z"/>'),
  sound: icon(
    '<path d="M3 9h4l6-5v16l-6-5H3z"/><path d="M16 8q3 4 0 8M18.500 5.500q5 6.500 0 13" fill="none" stroke="currentColor" stroke-width="2"/>',
  ),
};
const OFF = '<path d="M3 21L21 3" stroke="#f2483f" stroke-width="3"/>';

const vol = (id: string, label: string): string =>
  `<div class="vol" id="${id}"><button aria-label="${label}: on or off"></button><div class="drop"><input type="range" min="0" max="1" step="0.05" aria-label="${label} volume"></div></div>`;

/** Puts it in the page. Call once. */
export function mountPlayer(): void {
  $('#player').innerHTML = `${
    tracks.length
      ? `<div class="deck"><button id="song-back" aria-label="Previous song">${ICON.previous}</button><button id="song-play" aria-label="Play or pause"></button>
        <button id="song-next" aria-label="Next song">${ICON.next}</button>
        <label class="now"><span id="song"></span><input id="seek" type="range" min="0" max="1" step="0.001" value="0" aria-label="Place in the song"></label></div>${vol('vol-music', 'Music')}`
      : ''
  }${vol('vol-sound', 'Sounds')}`;
  const wire = (id: string, set: (v: number) => void, toggle: () => void): void => {
    const box = $(id);
    const slider = $<HTMLInputElement>(`${id} input`);
    slider.oninput = () => (set(Number(slider.value)), showPlayer());
    $(`${id} button`).onclick = () => {
      // A finger can't hover, so there the first tap opens it, and the slider does the rest.
      if (matchMedia('(hover: none)').matches) box.classList.toggle('open');
      else toggle();
      showPlayer();
    };
  };
  wire('#vol-sound', setSound, toggleSound);
  if (tracks.length) {
    wire('#vol-music', setVolume, toggleMusic);
    $('#song-back').onclick = () => (previous(), showPlayer());
    $('#song-next').onclick = () => (next(), showPlayer());
    $('#song-play').onclick = () => (togglePlaying(), showPlayer());
    const bar = $<HTMLInputElement>('#seek');
    bar.oninput = () => seek(Number(bar.value));
  }
  showPlayer();
}

const put = (sel: string, html: string): void => {
  const e = $(sel);
  if (e.dataset.h !== html) e.innerHTML = e.dataset.h = html;
};
/** Brings it up to date. Cheap enough to call every frame. */
export function showPlayer(): void {
  const s = soundState();
  put('#vol-sound button', s.muted ? ICON.sound.replace('</svg>', `${OFF}</svg>`) : ICON.sound);
  const at = (sel: string, v: number): void => {
    const e = $<HTMLInputElement>(sel);
    if (document.activeElement === e && e.matches(':active')) return;
    const val = String(v);
    if (e.dataset.value === val) return;
    e.value = e.dataset.value = val;
    e.style.setProperty('--at', `${v * 100}%`);
  };
  at('#vol-sound input', s.muted ? 0 : s.volume);
  if (!tracks.length) return;
  const m = musicState();
  put('#vol-music button', m.muted ? ICON.note.replace('</svg>', `${OFF}</svg>`) : ICON.note);
  put('#song-play', m.playing ? ICON.pause : ICON.play);
  put('#song', esc(m.track));
  at('#vol-music input', m.muted ? 0 : m.volume);
  at('#seek', m.along);
}
