// A finished Color Order game, as src/scores keeps it.
import type { LevelId } from './puzzle';
export interface OrderGame { playedAt: string; level: LevelId; score: number; swaps: number; fewest: number }

// People find a tile's place by trying it next to others, so extra swaps are part of playing and cost little.
// 1,000 for the fewest swaps possible, 800 for double, 667 for triple
export const scoreOf = (fewest: number, swaps: number) => Math.round(4000 * fewest / (3 * fewest + swaps));
// three stars up to double the fewest swaps, two up to triple
export const starsOf = (fewest: number, swaps: number) => (swaps <= 2 * fewest ? 3 : swaps <= 3 * fewest ? 2 : 1);
