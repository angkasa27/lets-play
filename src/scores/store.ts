// Finished games, per game. Games only talk to `scores`; this file is the one place that picks where they're kept:
// today this browser (localStore), later the server (/api/scores + Postgres) behind the same interface.
import type { GameRecord } from '../recall/record';
import type { SpotGame } from '../spot/record';
import type { OrderGame } from '../order/record';
import { localStore } from './local';

export interface Records { recall: GameRecord; spot: SpotGame; order: OrderGame }
export type GameId = keyof Records;

export interface ScoreStore {
  /** This player's games, newest first. */
  list<G extends GameId>(game: G): Promise<Records[G][]>;
  save<G extends GameId>(game: G, record: Records[G]): Promise<void>;
}

export const scores: ScoreStore = localStore;
