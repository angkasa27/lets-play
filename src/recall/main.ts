// Game flow and screens: menu → level → 3·2·1 → (memorize → pick → result)× → done.
import '../ui/style.css';
import './style.css';
import { type HSL, css, hsl2rgb } from '../ui/color';
import { LEVELS, type LevelId, type ModeId, type Part, PART_NAMES, partsFor, randomTarget, scoreRound, tip, verdict } from './scoring';
import { type IconName, PARTY, svg } from '../ui/icons';
import { when } from '../ui/when';
import { mountHud } from '../ui/hud';

mountHud('<div class="dots" id="dots"></div>'); // Recall's middle cell: one dot per round
import { type RoundRecord, loadGames, saveGame } from './storage';
import { initDev, renderDev, renderSim } from './dev';

const ROUNDS = 10, PICK_SECS = 10, RUSH_SECS = 60, BOARD_ROWS = 5;
let memorizeSecs = 3; // #dev can change it

const MODES: Record<ModeId, { name: string; hint: string; color: string; dark: string; icon: IconName }> = {
  classic: { name: 'Classic', hint: '10 colors', color: '#4fc1b0', dark: '#2f8a7d', icon: 'target' },
  rush:    { name: 'Rush',    hint: '60 seconds', color: '#ff9a4d', dark: '#c4651f', icon: 'zap' },
};

function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing from index.html`);
  return el as T;
}

type Phase = 'idle' | 'level' | 'count' | 'memorize' | 'pick' | 'result' | 'done' | 'games';
let mode: ModeId = 'classic', level: LevelId = 'medium';
const LV = () => LEVELS[level];

let phase: Phase = 'idle', round = 0, rounds: RoundRecord[] = [];
let target: HSL = { h: 0, s: 0, l: 0.5 }, pick: HSL | null = null, pickStart = 0, gameStart = 0;
let timeout = 0, interval = 0, rushTimeout = 0, rushInterval = 0, ringInterval = 0, rushOver = false;

const total = () => rounds.reduce((s, r) => s + r.pts, 0);
const no = (n: number) => 'No. ' + String(n).padStart(2, '0');
const avg = (key: 'acc' | 'ms' | Part) => (rounds.length ? Math.round(rounds.reduce((s, r) => s + r[key], 0) / rounds.length) : 0);

// ---- HUD
// score pill rolls up from the shown value to the new total
let shownTotal = 0, totalRaf = 0;
function setTotal(v: number): void {
  cancelAnimationFrame(totalRaf);
  const from = shownTotal, t0 = performance.now();
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / 600);
    shownTotal = Math.round(from + (v - from) * (1 - (1 - k) ** 3));
    $('score').textContent = shownTotal.toLocaleString();
    if (k < 1) totalRaf = requestAnimationFrame(step);
  };
  totalRaf = requestAnimationFrame(step);
}
function show(id: Phase): void {
  phase = id;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + id));
  const hud = $('hud');
  hud.hidden = !['count', 'memorize', 'pick', 'result'].includes(id);
  hud.style.visibility = id === 'count' || id === 'memorize' ? 'hidden' : ''; // keeps its space so the card never jumps; memorize is 'locked in'
  $('dots').innerHTML = mode === 'rush' ? no(round)
    : Array.from({ length: ROUNDS }, (_, i) => `<i class="${i === round - 1 ? 'now' : i < rounds.length ? 'done' : ''}"></i>`).join('');
  setTotal(total());
  if (id === 'idle') renderModes();
  renderDev();
}

// ---- timers
const after = (secs: number, fn: () => void) => { clearTimeout(timeout); timeout = window.setTimeout(fn, secs * 1000); };
const clearTimers = () => { clearTimeout(timeout); clearInterval(interval); clearTimeout(rushTimeout); clearInterval(rushInterval); clearInterval(ringInterval); };
// memorize ring: drains over `secs` while the big number counts down
function runRing(secs: number): void {
  const arc = $('ringArc'), end = Date.now() + secs * 1000;
  arc.style.transition = 'none'; arc.style.strokeDashoffset = '0'; void arc.getBoundingClientRect();
  arc.style.transition = `stroke-dashoffset ${secs}s linear`; arc.style.strokeDashoffset = '100';
  const tick = () => { const left = Math.ceil((end - Date.now()) / 1000); $('ringNum').textContent = String(Math.max(1, left)); if (left <= 0) clearInterval(ringInterval); };
  clearInterval(ringInterval); tick(); ringInterval = window.setInterval(tick, 100);
}
// rolls a number up from 0 once `delay` ms have passed
function countUp(el: HTMLElement, to: number, fmt: (n: number) => string, delay: number): void {
  const t0 = performance.now() + delay;
  const step = (now: number) => {
    const k = Math.min(1, Math.max(0, (now - t0) / 600));
    el.textContent = fmt(Math.round(to * (1 - (1 - k) ** 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// shrink the HUD bar from full to empty over `secs`
function runBar(secs: number): void {
  const el = $('bar');
  el.style.transition = 'none'; el.style.width = '100%'; void el.offsetWidth;
  el.style.transition = `width ${secs}s linear`; el.style.width = '0%';
}
// Classic: HUD bar + clock count down each phase
function phaseTimer(secs: number, showClock: boolean, onEnd: () => void): void {
  const end = Date.now() + secs * 1000;
  runBar(secs); clearInterval(interval);
  const tick = () => { const left = Math.ceil((end - Date.now()) / 1000); $('clock').textContent = showClock && left > 0 ? left + 's' : ''; };
  tick(); interval = window.setInterval(tick, 100);
  after(secs, () => { clearInterval(interval); onEnd(); });
}

// ---- game flow
// 3 · 2 · 1, then the game (and the Rush clock) begins
function start(): void {
  clearTimers();
  round = 0; rounds = []; rushOver = false; shownTotal = 0;
  $('clockPill').classList.remove('warn');
  show('count');
  const bar = $('bar'); bar.style.transition = 'none'; bar.style.width = '100%';
  $('clock').textContent = mode === 'rush' ? RUSH_SECS + 's' : '';
  let n = 3;
  const step = () => { if (!n) return begin(); $('countNum').innerHTML = `<span>${n--}</span>`; after(0.8, step); };
  step();
}
function begin(): void {
  gameStart = Date.now();
  // Rush: one 60s clock from Start that never pauses; the HUD shows only that clock
  if (mode === 'rush') {
    const end = gameStart + RUSH_SECS * 1000;
    runBar(RUSH_SECS);
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      $('clock').textContent = left + 's'; $('clockPill').classList.toggle('warn', left <= 10);
    };
    tick(); rushInterval = window.setInterval(tick, 100);
    rushTimeout = window.setTimeout(endRush, RUSH_SECS * 1000);
  }
  nextRound();
}
function endRush(): void {
  rushOver = true;
  clearInterval(rushInterval);
  if (phase === 'result') return; // let the result finish; nextRound() then ends the game
  clearTimers();
  if (phase === 'pick' && pick) recordRound(); // a picked color still counts when time runs out
  finish();
}
function nextRound(): void {
  if (mode === 'classic' ? round >= ROUNDS : rushOver) return finish();
  round++; target = randomTarget(LV()); pick = null;
  light.value = String(LV().fixedL ? Math.round(target.l * 100) : 50);
  $('target').style.background = css(target);
  $('capNo').textContent = no(round);
  $('ltSpace').hidden = !!LV().fixedL; // Easy has no slider, so the wheel (and the ring) sit centered
  show('memorize'); runRing(memorizeSecs);
  if (mode === 'rush') after(memorizeSecs, startPick); else phaseTimer(memorizeSecs, true, startPick);
}
function startPick(): void {
  $('pickNo').textContent = no(round);
  show('pick'); light.hidden = !!LV().fixedL; drawWheel(); updatePick();
  pickStart = Date.now();
  if (mode === 'rush') clearTimeout(timeout); else phaseTimer(PICK_SECS, true, submit);
}
function recordRound(): RoundRecord {
  const ms = Date.now() - pickStart;
  const r: RoundRecord = { target, pick, ms, ...scoreRound(target, pick, ms, mode, LV()) };
  rounds.push(r);
  return r;
}
// Result: big Hue / Vividness / Lightness bars that rise in one after another; 90%+ lights up
const bigBarsHTML = (v: Record<Part, number>) => partsFor(LV()).map((k, i) => `<div class="bb ${v[k] >= 90 ? 'good' : ''}" style="--d:${750 + i * 80}ms">
  <div><span>${PART_NAMES[k]}</span><span data-to="${v[k]}" data-d="${750 + i * 80}">0%</span></div><div class="track"><span style="width:${v[k]}%"></span></div></div>`).join('');
// Done: compact bars; 90%+ lights up
const breakdownHTML = (v: Record<Part, number>) => partsFor(LV()).map(k => `<div class="${v[k] >= 90 ? 'good' : ''}">
  <div class="row"><span>${PART_NAMES[k]}</span><span>${v[k]}%</span></div><div class="track"><span style="width:${v[k]}%"></span></div></div>`).join('');

function submit(): void {
  const r = recordRound(), [icon, text] = tip(target, pick, LV());
  $('resTarget').style.background = css(target); $('resYou').style.background = css(pick);
  $('youNo').textContent = no(round);
  countUp($('pct'), r.acc, n => n + '%', 450);
  $('verdict').textContent = verdict(r.acc);
  countUp($('gain'), r.pts, n => '+' + n.toLocaleString(), 550);
  $('speed').textContent = r.sf < 1 ? `speed ×${r.sf.toFixed(1)}` : '';
  $('tip').innerHTML = svg(icon) + `<span>${text}</span>`;
  $('breakdown').innerHTML = bigBarsHTML(r);
  $('breakdown').querySelectorAll<HTMLElement>('[data-to]').forEach(el => countUp(el, +(el.dataset.to ?? 0), n => n + '%', +(el.dataset.d ?? 0)));
  $('popper').innerHTML = r.acc >= 70 ? `<span class="popper">${PARTY}</span>` : '';
  if (r.acc >= 70) window.setTimeout(confetti, 700); // lands with the score, after the cards fan out
  $('nextDeck').hidden = mode === 'rush'; // Rush's clock runs through the result, so it can't be skipped
  show('result');
  // the result stays up exactly as long as the color was shown
  if (mode === 'rush') after(memorizeSecs, nextRound); else phaseTimer(memorizeSecs, false, nextRound);
}
function finish(): void {
  clearTimers();
  const avgAcc = avg('acc'), avgMs = avg('ms'), parts: Record<Part, number> = { hue: avg('hue'), vivid: avg('vivid'), light: avg('light') };
  const weakest = partsFor(LV()).reduce((a, b) => (parts[b] < parts[a] ? b : a));
  if (rounds.length) saveGame({ mode, level, playedAt: new Date().toISOString(), total: total(), avgAcc, avgMs, ...parts, weakest,
    durationMs: Date.now() - gameStart, rounds: rounds.map(r => ({ ...r })) });
  $('doneTotal').textContent = total().toLocaleString();
  $('doneAcc').textContent = avgAcc + '%';
  $('doneTime').textContent = (avgMs / 1000).toFixed(1) + 's';
  $('doneBreakdown').innerHTML = breakdownHTML(parts);
  $('pairs').innerHTML = rounds.map(r => `<span class="pair"><span style="background:${css(r.target)}"></span><span style="background:${css(r.pick)}"></span></span>`).join('');
  show('done');
}
function confetti(): void {
  for (let i = 0; i < 40; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + '%';
    c.style.background = `hsl(${Math.random() * 360} 80% 60%)`;
    c.style.animationDelay = Math.random() * 0.4 + 's';
    $('game').append(c); setTimeout(() => c.remove(), 2400);
  }
}

// ---- menus: step 1 mode · step 2 level + top scores (this browser only for now) · my games
function renderModes(): void {
  $('modes').innerHTML = (Object.entries(MODES) as [ModeId, (typeof MODES)[ModeId]][]).map(([k, m]) =>
    `<button class="mode" data-v="${k}" style="--c:${m.color};--d:${m.dark}">${svg(m.icon, 48)}<b>${m.name}</b><span>${m.hint}</span></button>`).join('');
}
function renderLevel(): void {
  const m = MODES[mode], badge = $('modeBadge');
  badge.style.cssText = `--c:${m.color};--d:${m.dark}`; badge.innerHTML = svg(m.icon, 14) + m.name;
  $('levels').innerHTML = (Object.entries(LEVELS) as [LevelId, (typeof LEVELS)[LevelId]][]).map(([k, L]) =>
    `<button class="level ${k === level ? 'on' : ''}" data-v="${k}" role="tab" aria-selected="${k === level}">${L.name}</button>`).join('');
  const top = loadGames().filter(g => g.mode === mode && g.level === level).sort((a, b) => b.total - a.total).slice(0, BOARD_ROWS);
  $('boardTitle').textContent = `Top scores · ${LV().name}`;
  // always BOARD_ROWS rows, empty spots as a dash, so switching levels never shifts the layout
  $('board').innerHTML = Array.from({ length: BOARD_ROWS }, (_, i) => {
    const g = top[i];
    return g ? `<li><span class="meta">${i + 1}</span><span>${g.total.toLocaleString()} <span class="meta">${g.avgAcc}%</span></span><span class="meta">${when(g.playedAt)}</span></li>`
             : `<li><span class="meta">${i + 1}</span><span class="meta">—</span><span></span></li>`;
  }).join('');
}
function showGames(): void {
  const games = loadGames();
  const best = Math.max(0, ...games.map(g => g.total)), acc = games.length ? Math.round(games.reduce((s, g) => s + g.avgAcc, 0) / games.length) : 0;
  $('gamesBody').innerHTML = !games.length ? '<div class="empty">No games yet</div>' :
    `<div class="games-sum"><div><b>${games.length}</b><span>Games</span></div><div><b>${best.toLocaleString()}</b><span>Best</span></div><div><b>${acc}%</b><span>Avg accuracy</span></div></div>
     <ul class="games">${games.map(g => `<li>
       <span>${MODES[g.mode].name} · ${LEVELS[g.level].name}</span><span class="pts">${g.total.toLocaleString()}</span>
       <span class="meta">${when(g.playedAt)} · weakest: ${PART_NAMES[g.weakest].toLowerCase()}</span><span class="meta" style="text-align:right">${g.avgAcc}% · ${g.rounds.length} colors</span>
     </li>`).join('')}</ul>`;
  show('games');
}
const closest = (e: Event, sel: string) => (e.target as Element).closest<HTMLElement>(sel);
$('modes').onclick = e => { const b = closest(e, '.mode'); if (b) { mode = b.dataset.v as ModeId; renderLevel(); show('level'); } };
$('levels').onclick = e => { const b = closest(e, '.level'); if (b) { level = b.dataset.v as LevelId; renderLevel(); renderSim(); } };
$('toModes').onclick = $('toMenu').onclick = $('back').onclick = () => show('idle');
$('next').onclick = () => { if (phase === 'result') nextRound(); }; // Classic only: skip the wait
$('start').onclick = start; $('again').onclick = start;
$('openGames').onclick = showGames; $('doneGames').onclick = showGames;
// My games → Play: replay the last game's mode + level (default ones if there is no history)
$('gamesPlay').onclick = () => { const last = loadGames()[0]; if (last) { mode = last.mode; level = last.level; } start(); };
$('openGames').innerHTML = svg('trophy') + 'My games';
$('toHub').innerHTML = svg('back');
$('toHub').onclick = () => { location.href = new URL('../', location.href).href; }; // the collection page
$('toModes').innerHTML = $('back').innerHTML = svg('back');
$('toMenu').innerHTML = svg('home'); $('doneGames').innerHTML = svg('trophy');
$('fan').innerHTML = [1, 2, 3].map(n => `<div class="chip"><div class="chip-color" style="background:${css(randomTarget(LV()))}"></div><div class="chip-cap"><span>${no(n)}</span></div></div>`).join('');

// ---- wheel: angle = hue, distance from center = saturation, slider = lightness (Easy: fixed to the target's)
const cv = $<HTMLCanvasElement>('wheel'), light = $<HTMLInputElement>('light'), submitBtn = $<HTMLButtonElement>('submit');
const ctx = cv.getContext('2d');
if (!ctx) throw new Error('2D canvas not supported');
const R = cv.width / 2;
const curL = () => (LV().fixedL ? target.l : +light.value / 100);
function drawWheel(): void {
  if (!ctx) return;
  const img = ctx.createImageData(cv.width, cv.height), l = curL();
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
    const dx = x - R, dy = y - R, r = Math.hypot(dx, dy) / R;
    if (r > 1) continue;
    img.data.set([...hsl2rgb({ h: (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, s: r, l }), 255], (y * cv.width + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  if (pick) {
    const a = pick.h * Math.PI / 180;
    ctx.beginPath(); ctx.arc(R + Math.cos(a) * pick.s * R, R + Math.sin(a) * pick.s * R, 10, 0, 7);
    ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#141415'; ctx.stroke();
  }
}
function updatePick(): void {
  const mid = pick ? css({ ...pick, l: 0.5 }) : '#85858b';
  light.style.background = `linear-gradient(0deg, #000, ${mid}, #fff)`;
  $('preview').style.background = css(pick);
  submitBtn.disabled = !pick;
}
function pickAt(e: PointerEvent): void {
  const b = cv.getBoundingClientRect(), sc = cv.width / b.width;
  const dx = (e.clientX - b.left) * sc - R, dy = (e.clientY - b.top) * sc - R;
  pick = { h: (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, s: Math.min(1, Math.hypot(dx, dy) / R), l: curL() };
  drawWheel(); updatePick();
}
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pickAt(e); });
cv.addEventListener('pointermove', e => { if (cv.hasPointerCapture(e.pointerId)) pickAt(e); });
light.oninput = () => { if (pick) pick.l = curL(); drawWheel(); updatePick(); };
submitBtn.onclick = submit;

initDev({ level: LV, rounds: () => rounds, roundsPerGame: ROUNDS, memorize: { get: () => memorizeSecs, set: s => { memorizeSecs = s; } } });
renderModes();
