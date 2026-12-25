// The moving pictures on the collection page and above Spot's and Order's top scores: each plays its own game in a loop. The markup
// is drawn at build time (index.astro, LevelStep.astro), the page's main.ts starts the loops. Off screen they pause; with reduced motion they stay still.
import { type HSL, css, hsl2rgb, oklab, oklab2rgb } from '../ui/color';
import { CORNERS, gradient, shuffled } from '../order/puzzle';
import { boardHTML, moveTo } from '../order/board';

const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
// only play while on screen
function whileSeen(el: HTMLElement) {
  let seen = false, wake: (() => void)[] = [];
  new IntersectionObserver(es => { seen = es[es.length - 1]!.isIntersecting; if (seen) { wake.forEach(f => f()); wake = []; } }).observe(el);
  return () => (seen ? Promise.resolve() : new Promise<void>(r => wake.push(r)));
}

const TARGETS: HSL[] = [{ h: 172, s: .6, l: .5 }, { h: 38, s: .9, l: .55 }, { h: 222, s: .75, l: .6 }, { h: 96, s: .5, l: .5 }, { h: 12, s: .8, l: .58 }];

export const recallHTML = `<div class="ra" data-step="memo"><div class="ra-wheel"><i class="ra-knob"></i></div>
    <div class="ra-chip t"><div style="background:${css(TARGETS[0]!)}"></div><span>Remember</span></div><div class="ra-chip y"><div></div><span>You</span></div></div>`;
// Remember a color → it's gone → turn the wheel until your card matches → compare
export async function playRecall(el: HTMLElement): Promise<void> {
  const root = el.firstElementChild as HTMLElement, q = (s: string) => root.querySelector<HTMLElement>(s)!;
  const tCol = q('.t div'), yCol = q('.y div'), tCap = q('.t span'), yCap = q('.y span'), wheel = q('.ra-wheel');
  const knob = (h: number, s: number) => { wheel.style.setProperty('--a', h + 'deg'); wheel.style.setProperty('--r', String(s)); };
  const ready = whileSeen(el);
  for (let n = 0; ; n = (n + 1) % TARGETS.length) {
    const t = TARGETS[n]!, miss = [5, -8, 3, 7, -4][n]!, acc = [96, 91, 98, 93, 97][n]!;
    root.dataset.step = 'memo'; tCap.textContent = 'Remember'; tCol.style.background = css(t); yCol.style.background = '#c9c9cb'; yCap.textContent = 'You';
    if (still()) { yCol.style.background = css({ ...t, h: t.h + miss }); tCap.textContent = 'Target'; yCap.textContent = `You ${acc}%`; root.dataset.step = 'result'; return; }
    await ready(); await sleep(1500);
    const from = t.h + (n % 2 ? 150 : -140), s0 = .25;
    knob(from, s0); root.dataset.step = 'pick'; await sleep(550);
    const path: [number, number, number][] = [[t.h + (n % 2 ? -26 : 24), .9, 1000], [t.h + miss, t.s, 550]]; // overshoot, then settle, like a hand
    let [h, s] = [from, s0];
    for (const [h1, s1, ms] of path) {
      const h0 = h, sA = s, t0 = performance.now();
      for (let k = 0; k < 1;) {
        await new Promise(requestAnimationFrame);
        k = Math.min(1, (performance.now() - t0) / ms); const e = k * k * (3 - 2 * k);
        h = h0 + (h1 - h0) * e; s = sA + (s1 - sA) * e;
        knob(h, s); yCol.style.background = css({ h: (h + 720) % 360, s, l: t.l });
      }
      await sleep(160);
    }
    await sleep(350);
    tCap.textContent = 'Target'; yCap.textContent = `You ${acc}%`; root.dataset.step = 'result';
    await sleep(2100);
  }
}

const BASES: HSL[] = [{ h: 168, s: .5, l: .5 }, { h: 32, s: .85, l: .6 }, { h: 205, s: .7, l: .58 }, { h: 344, s: .75, l: .64 }, { h: 88, s: .45, l: .52 }];
const ODD = [4, 2, 6, 7, 3];
const tiles = (n: number) => { // the odd one: same color, a step lighter
  const base = hsl2rgb(BASES[n]!), [L, a, b] = oklab(base), odd = oklab2rgb([L + .085, a, b]) ?? oklab2rgb([L - .085, a, b]) ?? base;
  return Array.from({ length: 9 }, (_, i) => { const c = i === ODD[n] ? odd : base; return [`rgb(${c})`, `rgb(${c.map(v => Math.round(v * .7))})`] as const; });
};
export const spotHTML = `<div class="sa">${tiles(0).map(([c, d]) => `<i style="--c:${c};--d:${d}"></i>`).join('')}<b>+100</b></div>`;
// Look → press the odd one → +100 → the next colors wave out from it
export async function playSpot(el: HTMLElement): Promise<void> {
  const root = el.firstElementChild as HTMLElement, cells = [...root.querySelectorAll<HTMLElement>('i')], pop = root.querySelector('b')!;
  const paint = (n: number, from: number) => tiles(n).forEach(([c, d], i) => {
    const cell = cells[i]!, far = Math.hypot(i % 3 - from % 3, (i / 3 | 0) - (from / 3 | 0));
    cell.style.setProperty('--delay', far * 90 + 'ms'); cell.style.setProperty('--c', c); cell.style.setProperty('--d', d);
  });
  if (still()) return;
  const ready = whileSeen(el);
  for (let n = 0; ; n = (n + 1) % BASES.length) {
    await ready(); await sleep(1500);
    const at = ODD[n]!, cell = cells[at]!;
    cell.classList.add('down'); await sleep(170); cell.classList.remove('down');
    pop.style.left = (at % 3 + .5) / 3 * 100 + '%'; pop.style.top = ((at / 3 | 0) + .5) / 3 * 100 + '%';
    pop.classList.remove('go'); void pop.offsetWidth; pop.classList.add('go');
    paint((n + 1) % BASES.length, at);
    await sleep(700);
  }
}

const SIDE = 4;
const puzzle = (n: number) => boardHTML(SIDE, SIDE, gradient(CORNERS[n]!, { cols: SIDE, rows: SIDE, spread: 1 }), shuffled(SIDE, SIDE));
export const orderHTML = puzzle(0);
// Tiles swap home one pair at a time → they grow into one picture, a light crosses it → the next colors
export async function playOrder(el: HTMLElement): Promise<void> {
  const tiles = () => [...el.querySelectorAll<HTMLElement>('.ct')], home = (t: HTMLElement) => Number(t.dataset.t);
  if (still()) { tiles().forEach(t => moveTo(t, home(t), SIDE)); el.firstElementChild!.classList.add('whole'); return; }
  const ready = whileSeen(el);
  for (let n = 0; ; el.innerHTML = puzzle(n = (n + 1) % CORNERS.length)) {
    const at = tiles(); // at[cell] = the tile lying there
    await ready(); await sleep(900);
    for (let cell = 0; cell < at.length; cell++) {
      const from = at.findIndex(t => home(t) === cell); if (from === cell) continue;
      await ready();
      const t = at[from]!; t.classList.add('lift'); await sleep(140); t.classList.remove('lift');
      [at[cell], at[from]] = [t, at[cell]!]; moveTo(t, cell, SIDE); moveTo(at[from]!, from, SIDE);
      await sleep(380);
    }
    el.firstElementChild!.classList.add('whole'); await sleep(2800);
  }
}
