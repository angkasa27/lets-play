// Collection page: the cards are static (src/pages/index.astro); this only sets their pictures moving.
import '../ui/style.css';
import './style.css';
import { playRecall, playSpot } from './art';

const play = { recall: playRecall, spot: playSpot };
document.querySelectorAll<HTMLElement>('.stage').forEach(el => void play[el.dataset.game as keyof typeof play](el));
