// Color math: HSL (what the wheel speaks) → sRGB → OKLab (where distances match human vision).

export interface HSL { h: number; s: number; l: number } // h 0–360, s and l 0–1
export type RGB = [number, number, number];
export type Lab = [number, number, number];

export function hsl2rgb({ h, s, l }: HSL): RGB {
  const k = (n: number) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)].map(v => Math.round(v * 255)) as RGB;
}

export const css = (c: HSL | null): string => (c ? `rgb(${hsl2rgb(c)})` : '#232325');

export function oklab(rgb: RGB): Lab {
  const [r, g, b] = rgb.map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as RGB;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
        m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
        s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
          1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
          0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}

const HUES: [number, string][] = [[15, 'red'], [45, 'orange'], [70, 'yellow'], [160, 'green'], [195, 'cyan'], [255, 'blue'], [290, 'purple'], [335, 'pink'], [361, 'red']];
export const hueName = (h: number): string => HUES.find(([max]) => h < max)?.[1] ?? 'red';

// OKLab → sRGB, or null when the color falls outside the sRGB gamut
export function oklab2rgb([L, a, b]: Lab): RGB | null {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
        m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
        s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
              -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
              -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  if (lin.some(v => v < 0 || v > 1)) return null;
  return lin.map(v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))) as RGB;
}
