// Scoring rules. Pure functions with no DOM, so the future api/ backend can import this file and score the same way.
import { type HSL, hsl2rgb, hueName, oklab } from '../ui/color';

export type ModeId = 'classic' | 'rush';
export type LevelId = 'easy' | 'medium' | 'hard';
export type Part = 'hue' | 'vivid' | 'light';

// lo/hi: target lightness range · wL: how much lightness error counts · fixedL: slider hidden, set to the target's lightness
export interface Level { name: string; lo: number; hi: number; wL: number; fixedL?: boolean }
export const LEVELS: Record<LevelId, Level> = {
  easy:   { name: 'Easy',   lo: 0.35, hi: 0.65, wL: 1, fixedL: true },
  medium: { name: 'Medium', lo: 0.35, hi: 0.65, wL: 0.5 },
  hard:   { name: 'Hard',   lo: 0.2,  hi: 0.8,  wL: 1 },
};

/** Accuracy curve knobs; the #dev panel changes them live. */
export const tuning = { cutoff: 0.35, exp: 1.5 };

export const PART_NAMES: Record<Part, string> = { hue: 'Hue', vivid: 'Vividness', light: 'Lightness' };
export const partsFor = (level: Level): Part[] => (level.fixedL ? ['hue', 'vivid'] : ['hue', 'vivid', 'light']);

export const randomTarget = (level: Level): HSL =>
  ({ h: Math.random() * 360, s: 0.4 + Math.random() * 0.6, l: level.lo + Math.random() * (level.hi - level.lo) });

// error split into lightness (weighted by level), chroma (vividness) and hue; ΔE = hypot of the three
export interface Errors { dL: number; dC: number; dH: number }
export function errors(t: HSL, p: HSL, level: Level): Errors {
  const [L1, a1, b1] = oklab(hsl2rgb(t)), [L2, a2, b2] = oklab(hsl2rgb(p));
  const dC = Math.hypot(a2, b2) - Math.hypot(a1, b1);
  return { dL: (L2 - L1) * level.wL, dC, dH: Math.sqrt(Math.max(0, (a2 - a1) ** 2 + (b2 - b1) ** 2 - dC ** 2)) };
}
export function deltaE(t: HSL, p: HSL | null, level: Level): number {
  if (!p) return Infinity;
  const e = errors(t, p, level);
  return Math.hypot(e.dL, e.dC, e.dH);
}

export const accuracy = (d: number): number => Math.round(100 * Math.max(0, 1 - d / tuning.cutoff) ** tuning.exp);
// every +10% accuracy doubles the points: 50% ≈ 64, 70% ≈ 256, 90% ≈ 1024, 100% = 2048
export const points = (acc: number): number => (acc ? Math.round(2 * 2 ** (acc / 10)) : 0);
// Rush only: full points within 2s, sliding to half at 10s+
export const speedFactor = (ms: number, mode: ModeId): number =>
  mode === 'rush' ? Math.min(1, Math.max(0.5, 1 - (0.5 * (ms / 1000 - 2)) / 8)) : 1;

export interface RoundScore extends Record<Part, number> { acc: number; sf: number; pts: number }
export function scoreRound(t: HSL, p: HSL | null, ms: number, mode: ModeId, level: Level): RoundScore {
  const acc = accuracy(deltaE(t, p, level)), sf = speedFactor(ms, mode), e = p && errors(t, p, level);
  return {
    acc, sf, pts: Math.round(points(acc) * sf),
    hue: e ? accuracy(e.dH) : 0, vivid: e ? accuracy(Math.abs(e.dC)) : 0, light: e ? accuracy(Math.abs(e.dL)) : 0,
  };
}

// feedback line under the result: name the biggest error
export type TipIcon = 'clock' | 'check' | 'hue' | 'sun' | 'moon' | 'drop';
export function tip(t: HSL, p: HSL | null, level: Level): [TipIcon, string] {
  if (!p) return ['clock', "Time's up"];
  const { dL, dC, dH } = errors(t, p, level), worst = Math.max(Math.abs(dL), Math.abs(dC), dH);
  if (worst < 0.03) return ['check', 'Spot on'];
  if (worst === dH) return ['hue', hueName(t.h) === hueName(p.h) ? 'Hue slightly off' : `It was ${hueName(t.h)}`];
  if (worst === Math.abs(dL)) return dL > 0 ? ['sun', 'Too light'] : ['moon', 'Too dark'];
  return ['drop', dC > 0 ? 'Too vivid' : 'Too dull'];
}
export const verdict = (a: number): string => (a >= 90 ? 'Perfect' : a >= 70 ? 'Great' : a >= 40 ? 'Close' : a > 0 ? 'Not quite' : 'Missed');

const same: HSL = { h: 10, s: 0.5, l: 0.5 };
console.assert(accuracy(deltaE(same, same, LEVELS.hard)) === 100 && points(100) === 2048, 'perfect pick scores 100% / 2048');
