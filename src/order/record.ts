// A finished Color Order game, as src/scores keeps it. corners: the puzzle's colors, to draw its picture in the top scores.
import type { LevelId } from './puzzle';
export interface OrderGame { playedAt: string; level: LevelId; score: number; swaps: number; fewest: number; corners: string[] }
