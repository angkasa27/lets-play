// #dev panel: scoring knobs, curve preview, spam simulation and a per-round table.
import { type HSL, css } from '../ui/color';
import { type Level, accuracy, deltaE, points, randomTarget, tuning } from './scoring';
import type { RoundRecord } from './storage';

interface Hooks { level: () => Level; rounds: () => RoundRecord[]; roundsPerGame: number; memorize: { get: () => number; set: (s: number) => void } }
let hooks: Hooks | null = null;

const el = (id: string) => document.getElementById(id) as HTMLElement;
const input = (id: string) => document.getElementById(id) as HTMLInputElement;

export function initDev(h: Hooks): void {
  if (location.hash !== '#dev') return;
  hooks = h;
  document.body.classList.add('dev');
  input('k').value = String(tuning.cutoff); input('p').value = String(tuning.exp); input('mem').value = String(h.memorize.get());
  input('k').oninput = () => { tuning.cutoff = +input('k').value; renderDev(); renderSim(); };
  input('p').oninput = () => { tuning.exp = +input('p').value; renderDev(); renderSim(); };
  input('mem').oninput = () => { h.memorize.set(+input('mem').value); renderDev(); };
  renderDev(); renderSim();
}

const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function renderSim(): void {
  if (!hooks) return;
  const L = hooks.level(), N = 2000, R = hooks.roundsPerGame;
  const noisy = (t: HSL, hs: number, ss: number, ls: number): HSL =>
    ({ h: (t.h + gauss() * hs + 360) % 360, s: clamp(t.s + gauss() * ss), l: L.fixedL ? t.l : clamp(t.l + gauss() * ls) });
  const strats: [string, (t: HSL) => HSL][] = [
    ['Spam: random click', t => ({ h: Math.random() * 360, s: Math.sqrt(Math.random()), l: L.fixedL ? t.l : 0.5 })],
    ['Spam: always mid grey', t => ({ h: 0, s: 0, l: L.fixedL ? t.l : 0.5 })],
    ['OK memory (±25° hue, ±.15 sat, ±.1 light)', t => noisy(t, 25, 0.15, 0.1)],
    ['Great memory (±10°, ±.06, ±.04)', t => noisy(t, 10, 0.06, 0.04)],
  ];
  el('sim').innerHTML = '<tr><th style="text-align:left">Strategy</th><th>avg acc</th><th>avg pts / game</th></tr>' +
    strats.map(([name, pickFn]) => {
      let acc = 0, pts = 0;
      for (let i = 0; i < N * R; i++) { const t = randomTarget(L), a = accuracy(deltaE(t, pickFn(t), L)); acc += a; pts += points(a); }
      return `<tr><td style="text-align:left">${name}</td><td>${Math.round(acc / N / R)}%</td><td>${Math.round(pts / N).toLocaleString()}</td></tr>`;
    }).join('');
}

export function renderDev(): void {
  if (!hooks) return;
  el('kv').textContent = String(tuning.cutoff); el('pv').textContent = String(tuning.exp); el('mv').textContent = String(hooks.memorize.get());
  el('curve').textContent = 'ΔE → acc  ' + [0.02, 0.05, 0.1, 0.15, 0.2, 0.3].map(d => `${d}→${accuracy(d)}%`).join('  ');
  el('hist').innerHTML = '<tr><th>#</th><th>target</th><th>pick</th><th>acc</th><th>H/V/L</th><th>s</th><th>pts</th></tr>' +
    hooks.rounds().map((r, i) => `<tr><td>${i + 1}</td><td><span class="sw" style="background:${css(r.target)}"></span></td><td><span class="sw" style="background:${css(r.pick)}"></span></td><td>${r.acc}%</td><td>${r.hue}/${r.vivid}/${r.light}</td><td>${(r.ms / 1000).toFixed(1)}</td><td>${r.pts}</td></tr>`).join('');
}
