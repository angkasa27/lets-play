// Every game in the collection. Add a game here and it shows up on the home page.
import { svg, type IconName } from '../ui/icons';
import { type RGB } from '../ui/color';
import { scores } from '../scores/store';
import { makeRound } from '../spot/round';

// color + edge paint the game's Play button; art() is the game's own picture on its slide
export interface Game { id: string; name: string; tagline: string; color: string; edge: string; href: string; best: () => Promise<number | null>; art: (no: number) => string }

const bestOf = (scores: number[]) => (scores.length ? Math.max(...scores) : null);
const rgb = (c: RGB, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
// the card's color area is the stage: a looping gameplay preview can replace the icon here later
const chip = (no: number, name: string, color: string, icon: IconName) =>
  `<div class="chip tall"><div class="chip-color card-art" style="background:${color}">${svg(icon, 72)}</div>` +
  `<div class="chip-cap"><span>No. ${String(no).padStart(2, '0')}</span><span>${name}</span></div></div>`;
const spotGrid = () => {
  const r = makeRound('easy', 0);
  return `<div class="spot-art">${Array.from({ length: 9 }, (_, i) => { const c = i === r.at ? r.odd : r.base; return `<i style="--c:${rgb(c)};--d:${rgb(c, 0.7)}"></i>`; }).join('')}</div>`;
};

export const GAMES: Game[] = [
  { id: 'recall', name: 'Color Recall', tagline: 'Remember it. Find it.', color: '#ff5fa2', edge: '#b83b74', href: 'recall/',
    best: async () => bestOf((await scores.list('recall')).map(g => g.total)), art: no => chip(no, 'Color Recall', '#ff5fa2', 'drop') },
  { id: 'spot', name: 'Spot the Difference', tagline: 'One is off. Find it fast.', color: '#9b7bff', edge: '#6a4fd1', href: 'spot/',
    best: async () => bestOf((await scores.list('spot')).map(g => g.score)), art: spotGrid },
];
