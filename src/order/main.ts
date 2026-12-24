// Color Order: idle → see the gradient, it shuffles → swap tiles until it flows again → done.
import '../ui/style.css';
import './board.css';
import './style.css';
import { type RGB } from '../ui/color';
import { STAR } from '../ui/icons';
import { when } from '../ui/when';
import { BOARD_ROWS, renderLevelKeys } from '../ui/board';
import { CORNERS, LEVELS, type LevelId, fewest, gradient, shuffled } from './puzzle';
import { boardHTML, moveTo, rgb } from './board';
import { scores } from '../scores/store';

const PREVIEW_MS = 1600, SHUFFLE_MS = 520, DRAG_PX = 6; // a press that moves less than DRAG_PX is a tap

const $ = (id: string): HTMLElement => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing from order.astro`);
  return el;
};
const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

let level: LevelId = 'medium';
let corners: string[] = [], colors: RGB[] = [], order: number[] = []; // order[cell] = the tile lying there
let swaps = 0, best = 0, playing = false, picked = -1; // best: the fewest swaps possible; picked: the cell tapped first
let run = 0; // goes up when a screen is left, so a wait that started on it stops there
const L = () => LEVELS[level];

function show(id: 'idle' | 'play' | 'done'): void {
  run++; playing = false; drop(false);
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + id));
}

// ---- level + top scores
let saving: Promise<void> = Promise.resolve(); // reads wait for the last save, so a game just played is in the list
async function renderIdle(): Promise<void> {
  renderLevelKeys(LEVELS, level); show('idle');
  const shown = level;
  await saving;
  const top = (await scores.list('order')).filter(g => g.level === shown).sort((a, b) => b.score - a.score);
  if (level !== shown) return;
  $('boardTitle').textContent = `Top scores · ${L().name}`;
  $('board').innerHTML = Array.from({ length: BOARD_ROWS }, (_, i) => {
    const g = top[i];
    if (!g) return '<li><div class="mini"></div><div><b>–</b></div></li>';
    const picture = `<div class="mini" style="--cols:${L().cols}">${gradient(g.corners, L()).map(c => `<i style="background:${rgb(c)}"></i>`).join('')}</div>`;
    return `<li>${picture}<div><b>${g.score.toLocaleString()}</b>${i ? '' : `<span>${g.swaps} swaps</span><span>${when(g.playedAt)}</span>`}</div></li>`;
  }).join('');
}

// ---- playing
const tileAt = (cell: number) => (cell < 0 ? null : $('wall').querySelector<HTMLElement>(`.ct[data-t="${order[cell]}"]`));
const place = (cell: number) => { const t = tileAt(cell); if (t) moveTo(t, cell, L().cols); };
const free = (t: HTMLElement) => !t.classList.contains('lock');

async function start(fresh = true): Promise<void> {
  const { cols, rows } = L();
  if (fresh) { const others = CORNERS.filter(c => c !== corners); corners = others[Math.floor(Math.random() * others.length)]!; }
  colors = gradient(corners, L()); order = colors.map((_, i) => i); swaps = 0; picked = -1;
  $('wall').innerHTML = boardHTML(cols, rows, colors, order, 'button');
  $('swaps').textContent = '0'; $('fewest').textContent = '–'; $('hint').textContent = 'Remember how it flows';
  show('play');
  const me = run;
  await sleep(PREVIEW_MS); if (me !== run) return;
  order = shuffled(cols, rows); best = fewest(order); order.forEach((_, cell) => place(cell));
  $('fewest').textContent = String(best);
  await sleep(SHUFFLE_MS); if (me !== run) return;
  $('hint').textContent = 'Drag a tile onto another to swap them'; playing = true;
}
function swap(a: number, b: number): void { // two cells
  if (a === b) return;
  [order[a], order[b]] = [order[b]!, order[a]!]; place(a); place(b);
  $('swaps').textContent = String(++swaps); $('hint').textContent = '';
  if (order.every((tile, cell) => tile === cell)) void finish();
}
function pick(cell: number): void {
  $('wall').querySelector('.pick')?.classList.remove('pick');
  picked = cell; tileAt(cell)?.classList.add('pick');
}
// tap (or Enter) one tile, then the other
function tap(cell: number): void {
  const t = tileAt(cell);
  if (!t) return;
  if (!free(t)) { t.classList.remove('no'); void t.offsetWidth; t.classList.add('no'); return; }
  if (picked < 0) return pick(cell);
  const a = picked; pick(-1); swap(a, cell);
}

// drag: the tile follows the finger; the one under it moves into the empty spot, and home again if the finger moves on
interface Drag { id: number; el: HTMLElement; from: number; x: number; y: number; moved: boolean; over: HTMLElement | null; overCell: number }
let drag: Drag | null = null;
const cellAt = (e: PointerEvent) => {
  const r = $('wall').firstElementChild!.getBoundingClientRect(), { cols, rows } = L();
  const x = Math.floor((e.clientX - r.left) / r.width * cols), y = Math.floor((e.clientY - r.top) / r.height * rows);
  return x < 0 || y < 0 || x >= cols || y >= rows ? -1 : y * cols + x;
};
function hover(d: Drag, cell: number): void {
  const t = tileAt(cell), next = t && t !== d.el && free(t) ? t : null;
  if (next === d.over) return;
  if (d.over) { d.over.classList.remove('over'); place(d.overCell); }
  if (next) { next.classList.add('over'); moveTo(next, d.from, L().cols); }
  d.over = next; d.overCell = cell;
}
function drop(swapIt: boolean): void {
  const d = drag; if (!d) return;
  drag = null;
  d.el.classList.remove('lift'); d.el.style.removeProperty('--dx'); d.el.style.removeProperty('--dy');
  if (!d.over) return;
  d.over.classList.remove('over');
  if (swapIt) swap(d.from, d.overCell); else place(d.overCell);
}
const wall = $('wall');
wall.addEventListener('pointerdown', e => {
  if (!playing || drag) return;
  const from = cellAt(e), el = tileAt(from);
  if (!el) return;
  if (!free(el)) return tap(from);
  drag = { id: e.pointerId, el, from, x: e.clientX, y: e.clientY, moved: false, over: null, overCell: -1 };
  wall.setPointerCapture(e.pointerId); el.classList.add('lift');
});
wall.addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved) { if (Math.hypot(dx, dy) < DRAG_PX) return; drag.moved = true; pick(-1); }
  drag.el.style.setProperty('--dx', dx + 'px'); drag.el.style.setProperty('--dy', dy + 'px');
  hover(drag, cellAt(e));
});
wall.addEventListener('pointerup', e => {
  if (drag?.id !== e.pointerId) return;
  const { moved, from } = drag;
  if (moved) hover(drag, cellAt(e)); // a fast flick can end on a tile no move event saw
  drop(true);
  if (!moved) tap(from);
});
wall.addEventListener('pointercancel', e => { if (drag?.id === e.pointerId) drop(false); });
wall.addEventListener('keydown', e => {
  const t = (e.target as Element).closest<HTMLElement>('.ct');
  if (!t || !playing || drag || (e.key !== 'Enter' && e.key !== ' ')) return;
  e.preventDefault(); tap(order.indexOf(Number(t.dataset.t)));
});

// ---- done: the board glides up → its tiles grow into one picture, a light crosses it (board.css) → stars and score
async function finish(): Promise<void> {
  playing = false;
  const score = Math.round(1000 * best / swaps), extra = swaps - best, stars = extra ? (score >= 750 ? 2 : 1) : 3; // twice the swaps, half the points
  saving = scores.save('order', { playedAt: new Date().toISOString(), level, score, swaps, fewest: best, corners });
  let me = run;
  await sleep(380); if (me !== run) return; // the last tile settles first
  const from = $('wall').firstElementChild!.getBoundingClientRect(), late = $('late'), big = $('doneScore');
  $('prize').innerHTML = boardHTML(L().cols, L().rows, colors, order);
  $('stars').innerHTML = [1, 2, 3].map(k => `<i class="${k <= stars ? 'lit' : ''}" style="--k:${k}">${STAR}</i>`).join('');
  $('stars').setAttribute('aria-label', `${stars} of 3 stars`);
  $('doneLine').textContent = extra ? `${swaps} swaps, ${extra} more than needed` : `${swaps} swaps, the fewest possible`;
  late.classList.remove('in'); big.textContent = '0';
  show('done'); me = run;
  const board = $('prize').firstElementChild as HTMLElement;
  if (still()) { board.classList.add('whole'); late.classList.add('in'); big.textContent = score.toLocaleString(); return; }
  const to = board.getBoundingClientRect();
  board.animate([{ transformOrigin: '0 0', transform: `translate(${from.x - to.x}px,${from.y - to.y}px) scale(${from.width / to.width})` }, { transformOrigin: '0 0', transform: 'none' }],
    { duration: 560, easing: 'cubic-bezier(.22,1,.36,1)' });
  await sleep(520); if (me !== run) return;
  board.classList.add('whole');
  await sleep(900); if (me !== run) return;
  late.classList.add('in');
  for (let t0 = performance.now(), k = 0; k < 1 && me === run;) { // count up
    await new Promise(requestAnimationFrame);
    k = Math.min(1, (performance.now() - t0) / 700); big.textContent = Math.round(score * (1 - (1 - k) ** 3)).toLocaleString();
  }
}

$('toHub').onclick = () => { location.href = new URL('../', location.href).href; };
$('quit').onclick = $('toIdle').onclick = () => void renderIdle();
$('levels').onclick = e => { const b = (e.target as Element).closest<HTMLElement>('.level'); if (b) { level = b.dataset.v as LevelId; void renderIdle(); } };
$('start').onclick = $('again').onclick = () => void start();
$('restart').onclick = () => void start(false); // the same colors, shuffled again
void renderIdle();
