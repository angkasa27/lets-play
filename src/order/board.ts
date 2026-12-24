// The board of tiles: the game plays on it, the collection page's card animates it. Styles: board.css
import { type RGB } from '../ui/color';
import { locked } from './puzzle';

export const rgb = (c: RGB) => `rgb(${c})`;
// a tile sits on cell (--x, --y); moving it is changing those two
export const moveTo = (tile: HTMLElement, cell: number, cols: number): void => {
  tile.style.setProperty('--x', String(cell % cols)); tile.style.setProperty('--y', String(Math.floor(cell / cols)));
};
// tag: 'button' to play on, 'span' for a picture
export function boardHTML(cols: number, rows: number, colors: RGB[], order: number[], tag: 'button' | 'span' = 'span'): string {
  const lock = locked(cols, rows);
  return `<div class="cb" style="--cols:${cols};--rows:${rows}">${order.map((tile, cell) => {
    const x = tile % cols, y = Math.floor(tile / cols), fixed = lock.includes(tile); // --in: the ending starts top left
    return `<${tag} class="ct${fixed ? ' lock' : ''}" data-t="${tile}" style="--x:${cell % cols};--y:${Math.floor(cell / cols)};--in:${(x + y) * 27}ms"${tag === 'button' ? ` aria-label="Tile ${tile + 1}${fixed ? ', fixed' : ''}"` : ''}><i style="background:${rgb(colors[tile]!)}"></i></${tag}>`;
  }).join('')}</div>`;
}
