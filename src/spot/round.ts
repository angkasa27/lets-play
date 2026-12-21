// One round: a grid of the same color with one tile nudged by an exact OKLab distance.
import { type RGB, hsl2rgb, oklab, oklab2rgb } from '../ui/color';

export interface Round { size: number; base: RGB; odd: RGB; at: number; diff: number }
export type LevelId = 'easy' | 'medium' | 'hard';

// size: the grid, fixed for the whole game. start → floor: the OKLab difference, shrinking SHRINK per find.
// ~0.02 is about where people stop seeing a difference side by side, so Hard ends at the edge of seeing.
export const LEVELS: Record<LevelId, { name: string; size: number; start: number; floor: number }> = {
  easy:   { name: 'Easy',   size: 3, start: 0.10,  floor: 0.045 },
  medium: { name: 'Medium', size: 4, start: 0.07,  floor: 0.028 },
  hard:   { name: 'Hard',   size: 5, start: 0.045, floor: 0.018 },
};
const SHRINK = 0.92;

export const difference = (level: LevelId, found: number) => Math.max(LEVELS[level].floor, LEVELS[level].start * SHRINK ** found);

export function makeRound(level: LevelId, found: number, rand = Math.random): Round {
  const size = LEVELS[level].size, diff = difference(level, found);
  for (;;) { // ponytail: retry until the nudged color stays in gamut; a handful of tries at most
    const base = hsl2rgb({ h: rand() * 360, s: 0.35 + rand() * 0.5, l: 0.35 + rand() * 0.35 });
    const [L, a, b] = oklab(base), t = rand() * 2 * Math.PI, u = rand() * 2 - 1, r = Math.sqrt(1 - u * u);
    const odd = oklab2rgb([L + diff * u, a + diff * r * Math.cos(t), b + diff * r * Math.sin(t)]);
    if (odd && odd.some((v, i) => v !== base[i])) return { size, base, odd, at: Math.floor(rand() * size * size), diff };
  }
}
