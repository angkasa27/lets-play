// Collection page: the cards are static (src/pages/index.astro); this only sets their pictures moving.
import '../ui/style.css';
import '../order/board.css';
import './art.css';
import './style.css';
import { playOrder, playRecall, playSpot } from './art';

const play = { recall: playRecall, spot: playSpot, order: playOrder };
document.querySelectorAll<HTMLElement>('.stage').forEach(el => void play[el.dataset.game as keyof typeof play](el));
