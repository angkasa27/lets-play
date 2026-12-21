// A finished Spot the Difference game, as src/scores keeps it.
import type { LevelId } from './round';
export interface SpotGame { playedAt: string; level: LevelId; score: number; found: number; misses: number }
