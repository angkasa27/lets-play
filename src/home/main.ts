// Collection page: one game per slide, then a plain-text 'Coming soon' slide; round keys, swipe or arrow keys flip, Play opens the game.
import '../ui/style.css';
import './style.css';
import { prefetch } from 'astro:prefetch';
import { GAMES } from './games';

const SLIDES = [...GAMES, null]; // null = the last slide, 'Coming soon'

const $ = (id: string): HTMLElement => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing from index.html`);
  return el;
};
let at = 0;

function render(): void {
  const g = SLIDES[at];
  $('gameView').hidden = $('play').hidden = !g; $('soonView').hidden = !!g;
  const view = $(g ? 'gameView' : 'soonView');
  view.classList.remove('in'); void view.offsetWidth; view.classList.add('in');
  if (!g) return;
  prefetch(new URL(g.href, location.href).href); // Play opens it from cache (skipped on data saver / 2G)
  $('art').innerHTML = g.art(at + 1);
  $('play').style.setProperty('--btn', g.color); $('play').style.setProperty('--btn-edge', g.edge);
  $('name').textContent = g.name;
  $('tagline').textContent = g.tagline;
  $('best').textContent = '';
  const shown = at;
  void g.best().then(best => { if (at === shown) $('best').textContent = best === null ? 'Not played yet' : 'Best ' + best.toLocaleString(); });
}
const flip = (step: number) => { at = (at + step + SLIDES.length) % SLIDES.length; render(); };

$('prev').onclick = () => flip(-1);
$('next').onclick = () => flip(1);
$('play').onclick = () => { const g = SLIDES[at]; if (g) location.href = g.href; };
document.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') flip(-1); if (e.key === 'ArrowRight') flip(1); });
let downX: number | null = null; // swipe anywhere on the page
const page = document.querySelector<HTMLElement>('.screen');
page?.addEventListener('pointerdown', e => { downX = e.clientX; });
page?.addEventListener('pointerup', e => { if (downX !== null && Math.abs(e.clientX - downX) > 40) flip(e.clientX < downX ? 1 : -1); downX = null; });
render();
