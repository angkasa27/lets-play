// Every game in the collection. Add a game here and it shows up on the home page.
import type { IconName } from '../ui/icons';

// color + edge paint the game's card and its Play button, so each game has its own color
export interface Game { id: string; name: string; tagline: string; icon: IconName; color: string; edge: string; href: string; best: () => number | null }

import { loadGames } from '../recall/storage';
const bestOf = (totals: number[]) => (totals.length ? Math.max(...totals) : null);

export const GAMES: Game[] = [
  { id: 'recall', name: 'Color Recall', tagline: 'Remember it. Find it.', icon: 'drop', color: '#ff5fa2', edge: '#b83b74', href: 'recall/',
    best: () => bestOf(loadGames().map(g => g.total)) },
];
