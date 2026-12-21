// Spot the Difference history, this browser only (localStorage), newest first.
import type { LevelId } from './round';
export interface SpotGame { playedAt: string; level: LevelId; score: number; found: number; misses: number }
const KEY = 'color-spot-games', MAX_GAMES = 200;

export function loadSpot(): SpotGame[] {
  // games saved before points existed have no score: count them as 100 a find
  try { return (JSON.parse(localStorage.getItem(KEY) ?? '[]') as SpotGame[]).map(g => ({ ...g, score: g.score ?? g.found * 100 })); } catch { return []; }
}
export function saveSpot(g: SpotGame): void {
  try { localStorage.setItem(KEY, JSON.stringify([g, ...loadSpot()].slice(0, MAX_GAMES))); } catch { /* private mode / full: history is optional */ }
}
