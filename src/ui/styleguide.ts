// Fills the style guide's icons and color swatches from the real code and CSS tokens.
import './style.css';
import '../recall/style.css'; // the guide also demos Recall's breakdown, stats and pairs
import { ICONS, type IconName, svg } from './icons';

document.querySelectorAll<HTMLElement>('[data-icon]').forEach(el => {
  const name = el.dataset.icon;
  if (name && name in ICONS) el.outerHTML = svg(name as IconName, Number(el.dataset.size) || 18);
});

const root = getComputedStyle(document.documentElement);
const tokens = ['--bg', '--raised', '--raised2', '--text', '--text2', '--muted', '--chip', '--chip-ink', '--accent'];
const modes: [string, string][] = [['Classic face', '#4fc1b0'], ['Classic edge', '#2f8a7d'], ['Rush face', '#ff9a4d'], ['Rush edge', '#c4651f'], ['Play edge', '#b83b74']];
const swatches = document.getElementById('swatches');
if (swatches) swatches.innerHTML = [...tokens.map(t => [t, root.getPropertyValue(t).trim()] as [string, string]), ...modes]
  .map(([name, value]) => `<div class="sw-tile"><div style="background:${value}"></div><span>${name}<br>${value}</span></div>`).join('');
