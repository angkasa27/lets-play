// One puzzle: four corner colors, everything between them blended in OKLab, then shuffled. The corners stay put as hints.
import { type Lab, type RGB, oklab, oklab2rgb } from '../ui/color';

export type LevelId = 'easy' | 'medium' | 'hard';
export interface Level { name: string; cols: number; rows: number; spread: number }
// spread < 1 pulls the corner colors together, so neighbors get harder to tell apart
export const LEVELS: Record<LevelId, Level> = {
  easy:   { name: 'Easy',   cols: 3, rows: 4, spread: 1 },
  medium: { name: 'Medium', cols: 4, rows: 5, spread: 1 },
  hard:   { name: 'Hard',   cols: 5, rows: 6, spread: 0.8 },
};
// top left, top right, bottom left, bottom right. Hand-picked: on Hard the two closest tiles of any set stay
// about 0.02 apart in OKLab, the edge of what people can see (check that before adding a set)
export const CORNERS: string[][] = [
  ['#ffd98a', '#ff6f7d', '#57c9c0', '#4a3fa3'], ['#f7f0b5', '#58b26b', '#f08a5a', '#2a4b8d'], ['#ffc7d9', '#8a5be0', '#ffb24d', '#c22f5b'],
  ['#c9f2e3', '#2f8fd8', '#f3e07a', '#1f6b5a'], ['#ffe3c2', '#e0563f', '#a7c8ff', '#43307a'], ['#d8e8ff', '#3f5fd0', '#ffb0cc', '#7a1f6e'],
];

const rgbOf = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as RGB;
const mix = (a: Lab, b: Lab, t: number) => a.map((v, i) => v + (b[i]! - v) * t) as Lab;
const fit = ([L, a, b]: Lab): RGB => { // less vivid until the screen can show it
  for (let k = 1; k > 0; k -= 0.04) { const c = oklab2rgb([L, a * k, b * k]); if (c) return c; }
  return [128, 128, 128];
};

// the finished picture, tile by tile, row after row
export function gradient(corners: string[], { cols, rows, spread }: Omit<Level, 'name'>): RGB[] {
  const raw = corners.map(h => oklab(rgbOf(h)));
  const mid = [0, 1, 2].map(i => raw.reduce((s, c) => s + c[i]!, 0) / 4) as Lab;
  const [tl, tr, bl, br] = raw.map(c => mix(mid, c, spread)) as [Lab, Lab, Lab, Lab];
  return Array.from({ length: cols * rows }, (_, i) => {
    const x = (i % cols) / (cols - 1), y = Math.floor(i / cols) / (rows - 1);
    return fit(mix(mix(tl, tr, x), mix(bl, br, x), y));
  });
}
export const locked = (cols: number, rows: number) => [0, cols - 1, cols * (rows - 1), cols * rows - 1];

// order[cell] = the tile lying there. Fewest swaps that sort it = tiles minus cycles.
export function fewest(order: number[]): number {
  const seen = new Set<number>(); let cycles = 0;
  order.forEach((_, i) => { if (seen.has(i)) return; cycles++; for (let j = i; !seen.has(j); j = order[j]!) seen.add(j); });
  return order.length - cycles;
}
export function shuffled(cols: number, rows: number, rand = Math.random): number[] {
  const all = Array.from({ length: cols * rows }, (_, i) => i), free = all.filter(i => !locked(cols, rows).includes(i));
  for (;;) { // retry until it's well mixed; a couple of tries at most
    const order = [...all];
    for (let k = free.length - 1; k > 0; k--) { const a = free[k]!, b = free[Math.floor(rand() * (k + 1))]!; [order[a], order[b]] = [order[b]!, order[a]!]; }
    if (fewest(order) >= free.length * 0.75) return order;
  }
}
