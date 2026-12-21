// Game history, this browser only (localStorage). The future api/ replaces this for the shared leaderboard.
import type { HSL } from '../ui/color';
import type { LevelId, ModeId, Part, RoundScore } from './scoring';

export interface RoundRecord extends RoundScore { target: HSL; pick: HSL | null; ms: number }
export interface GameRecord extends Record<Part, number> {
  mode: ModeId; level: LevelId; playedAt: string;
  total: number; avgAcc: number; avgMs: number; weakest: Part; durationMs: number;
  rounds: RoundRecord[];
}

const KEY = 'color-recall-games', MAX_GAMES = 200;

export function loadGames(): GameRecord[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as GameRecord[]; } catch { return []; }
}
export function saveGame(g: GameRecord): void {
  try { localStorage.setItem(KEY, JSON.stringify([g, ...loadGames()].slice(0, MAX_GAMES))); } catch { /* private mode / full: history is optional */ }
}
