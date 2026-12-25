// ScoreStore in this browser's localStorage: one key per game, newest first, at most MAX_GAMES each.
import { scoreOf } from '../order/record';
import type { GameId, Records, ScoreStore } from './store';

// recall and spot: the keys those games used before this store existed, so games saved back then carry over
const KEYS: Record<GameId, string> = { recall: 'color-recall-games', spot: 'color-spot-games', order: 'color-order-games' };
const MAX_GAMES = 200;

// games saved by older versions, brought up to date as they're read
const UPGRADE: { [G in GameId]?: (r: Records[G]) => Records[G] } = {
  spot: g => ({ ...g, score: g.score ?? g.found * 100 }), // saved before points existed: 100 a find
  order: g => ({ ...g, score: scoreOf(g.fewest, g.swaps) }), // the first days scored harsher
};

function read<G extends GameId>(game: G): Records[G][] {
  try {
    const rows = JSON.parse(localStorage.getItem(KEYS[game]) ?? '[]') as Records[G][];
    const up = UPGRADE[game] as ((r: Records[G]) => Records[G]) | undefined;
    return up ? rows.map(up) : rows;
  } catch { return []; }
}

export const localStore: ScoreStore = {
  async list(game) { return read(game); },
  async save(game, record) {
    try { localStorage.setItem(KEYS[game], JSON.stringify([record, ...read(game)].slice(0, MAX_GAMES))); }
    catch { /* private mode / storage full: history is optional */ }
  },
};
