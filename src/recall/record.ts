// A finished Color Recall game, as src/scores keeps it.
import type { HSL } from '../ui/color';
import type { LevelId, ModeId, Part, RoundScore } from './scoring';

export interface RoundRecord extends RoundScore { target: HSL; pick: HSL | null; ms: number }
export interface GameRecord extends Record<Part, number> {
  mode: ModeId; level: LevelId; playedAt: string;
  total: number; avgAcc: number; avgMs: number; weakest: Part; durationMs: number;
  rounds: RoundRecord[];
}
