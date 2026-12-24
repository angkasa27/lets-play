// The level step's moving parts, shared by every game (LevelStep.astro has the empty shells).
import { when } from './when';

export const BOARD_ROWS = 5;

export function renderLevelKeys(levels: Record<string, { name: string }>, on: string): void {
  document.getElementById('levels')!.innerHTML = Object.entries(levels).map(([k, L]) =>
    `<button class="level ${k === on ? 'on' : ''}" data-v="${k}" role="tab" aria-selected="${k === on}">${L.name}</button>`).join('');
}

// score: the big number; note: the small text after it (accuracy, finds…). Rows are best first.
export function renderBoard(title: string, rows: { score: number; note: string; playedAt: string }[]): void {
  document.getElementById('boardTitle')!.textContent = title;
  // always BOARD_ROWS rows, empty spots as a dash, so switching levels never shifts the layout
  document.getElementById('board')!.innerHTML = Array.from({ length: BOARD_ROWS }, (_, i) => {
    const g = rows[i];
    return g ? `<li><span class="meta">${i + 1}</span><span><b>${g.score.toLocaleString()}</b> <span class="meta">${g.note}</span></span><span class="meta">${when(g.playedAt)}</span></li>`
             : `<li><span class="meta">${i + 1}</span><span class="meta">—</span><span></span></li>`;
  }).join('');
}
