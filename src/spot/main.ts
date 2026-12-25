// Spot the Difference: idle → 3·2·1 → 30s of grids (one tile is off) → done.
import '../ui/style.css';
import '../home/art.css';
import './style.css';
import { playSpot } from '../home/art';
import { type RGB } from '../ui/color';
import { BOARD_ROWS, renderBoard, renderLevelKeys } from '../ui/board';
import { LEVELS, type LevelId, type Round, makeRound } from './round';
import { scores } from '../scores/store';

// a find is FIND points plus STREAK_STEP for each find in a row before it (up to STREAK_MAX); a miss costs MISS and ends the streak.
// MISS = 30 is the smallest round number where tapping blindly loses points on every level (Easy: ~4 misses a find).
const HINT = "Tap the one that's different";
const SECS = 30, WARN_SECS = 5, FIND = 100, MISS = 30, STREAK_STEP = 10, STREAK_MAX = 50;

const $ = (id: string): HTMLElement => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing from spot/index.html`);
  return el;
};
const rgb = (c: RGB, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`; // k < 1 darkens, for the 3D edge
const top = async () => (await scores.list('spot')).filter(g => g.level === level).sort((a, b) => b.score - a.score); // this level, best first

let level: LevelId = 'medium';
let score = 0, streak = 0, found = 0, misses = 0, end = 0, raf = 0, playing = false, cur: Round | null = null; // cur: the round on the grid

function show(id: 'idle' | 'count' | 'play' | 'done'): void {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + id));
  $('hud').hidden = id !== 'count' && id !== 'play';
  $('hud').style.visibility = id === 'count' ? 'hidden' : '';
}
function tiles(n: number, base: RGB, oddColor: RGB | null, at: number): string {
  return Array.from({ length: n * n }, (_, i) => {
    const c = i === at && oddColor ? oddColor : base;
    return `<button class="tile" data-i="${i}" style="--c:${rgb(c)};--d:${rgb(c, 0.7)}" aria-label="Tile ${i + 1}"></button>`;
  }).join('');
}
async function renderIdle(): Promise<void> {
  renderLevelKeys(LEVELS, level); show('idle');
  const shown = level, rows = (await top()).slice(0, BOARD_ROWS);
  if (level === shown) renderBoard(`Top scores · ${LEVELS[level].name}`, rows.map(g => ({ score: g.score, note: `${g.found} found`, playedAt: g.playedAt })));
}
// The next round's colors wave out from the tile just found. The grid size is fixed per level, so only the colors change.
function nextGrid(): void {
  const r = makeRound(level, found), prev = cur, grid = $('grid');
  cur = r;
  if (!prev) { grid.style.setProperty('--n', String(r.size)); grid.innerHTML = tiles(r.size, r.base, r.odd, r.at); return; }
  const ox = (prev.at % r.size + .5) / r.size, oy = (Math.floor(prev.at / r.size) + .5) / r.size, n = r.size;
  const els = [...grid.children] as HTMLElement[];
  els.forEach((el, i) => {
    el.style.setProperty('--delay', Math.hypot((i % n + .5) / n - ox, (Math.floor(i / n) + .5) / n - oy) * n * 30 + 'ms');
    const c = i === r.at ? r.odd : r.base;
    el.style.setProperty('--c', rgb(c)); el.style.setProperty('--d', rgb(c, 0.7));
  });
  void grid.offsetWidth; // the transitions now exist with their delays; drop --delay so the next press isn't delayed
  els.forEach(el => el.style.removeProperty('--delay'));
}

function setScore(add: number): void {
  score += add; $('score').textContent = score.toLocaleString();
  // the middle of the screen calls each tap, like a rhythm game: the hint until the first find, then Combo ×N from 2 in a row,
  // Miss on a miss, and nothing for a single find
  const h = $('hint'), call = add === 0 ? 'hint' : add < 0 ? 'miss' : streak >= 2 ? 'combo' : '';
  h.textContent = { hint: HINT, miss: 'Miss', combo: 'Combo ×' + streak, '': '' }[call];
  h.className = 'hint ' + call;
  if (call === 'miss' || call === 'combo') { void h.offsetWidth; h.classList.add('bump'); }
}
// "+110" / "−30" floats up from the tapped tile and fades
function pop(t: HTMLElement, text: string, bad: boolean): void {
  const r = t.getBoundingClientRect(), el = document.createElement('span');
  el.className = 'pop' + (bad ? ' bad' : ''); el.textContent = text;
  el.style.left = r.left + r.width / 2 + 'px'; el.style.top = r.top + 'px';
  el.onanimationend = () => el.remove();
  document.body.append(el);
}
function tick(): void {
  const left = Math.max(0, end - Date.now());
  $('bar').style.width = (left / (SECS * 1000)) * 100 + '%';
  $('clock').textContent = Math.ceil(left / 1000) + 's';
  if (left <= WARN_SECS * 1000) $('clockPill').classList.add('warn');
  if (left <= 0) return void finish();
  raf = requestAnimationFrame(tick);
}
function start(): void {
  score = 0; streak = 0; found = 0; misses = 0; cur = null; setScore(0);
  $('clockPill').classList.remove('warn'); $('clock').textContent = SECS + 's'; $('bar').style.width = '100%';
  show('count');
  let n = 3;
  const step = () => {
    if (!n) { show('play'); nextGrid(); playing = true; end = Date.now() + SECS * 1000; tick(); return; }
    $('countNum').innerHTML = `<span>${n--}</span>`; setTimeout(step, 800);
  };
  step();
}
async function finish(): Promise<void> {
  playing = false; cancelAnimationFrame(raf);
  $('doneScore').innerHTML = [...String(score).replace('-', '−')].map(d => `<i>${d}</i>`).join(''); // one tile per digit
  $('doneScore').setAttribute('aria-label', score.toLocaleString());
  $('doneFound').textContent = String(found);
  $('doneMiss').textContent = String(misses);
  $('doneBest').textContent = '';
  show('done');
  const before = (await top())[0]?.score; // read before saving, so a failed save can't hide this game
  await scores.save('spot', { playedAt: new Date().toISOString(), level, score, found, misses });
  $('doneBest').textContent = Math.max(score, before ?? -Infinity).toLocaleString();
}
$('grid').addEventListener('pointerdown', e => {
  const t = (e.target as Element).closest<HTMLElement>('.tile');
  if (!t || !playing || t.classList.contains('sunk')) return;
  t.classList.add('down');
  if (Number(t.dataset.i) === cur?.at) {
    const add = FIND + Math.min(STREAK_MAX, STREAK_STEP * streak);
    found++; streak++; setScore(add); pop(t, '+' + add, false); playing = false;
    setTimeout(() => { t.classList.remove('down'); nextGrid(); playing = true; }, 90); // a beat pressed, then the wave
  } else {
    misses++; streak = 0; setScore(-MISS); pop(t, '−' + MISS, true); navigator.vibrate?.(40);
    t.classList.replace('down', 'sunk'); setTimeout(() => t.classList.remove('sunk'), 350);
    const grid = $('grid'); grid.classList.remove('shake'); void grid.offsetWidth; grid.classList.add('shake');
  }
});
$('toHub').onclick = () => { location.href = new URL('../', location.href).href; };
$('toIdle').onclick = () => void renderIdle();
$('levels').onclick = e => { const b = (e.target as Element).closest<HTMLElement>('.level'); if (b) { level = b.dataset.v as LevelId; void renderIdle(); } };
$('start').onclick = start; $('again').onclick = start;
void renderIdle();
void playSpot($('art')); // pauses by itself while another screen is on
