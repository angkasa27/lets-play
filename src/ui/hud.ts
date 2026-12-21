// The in-game top bar, the same in every game: time bar, clock pill, a middle cell the game fills, score pill.
// Each game's page has an empty <div id="hud" hidden></div>; the game fills it once at load.
import { svg } from './icons';

const STAR = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/></svg>';

export function mountHud(middle = '<span></span>'): void {
  document.getElementById('hud')!.innerHTML =
    `<div class="bar"><div id="bar"></div></div>` +
    `<div class="hudrow"><span class="pill clockp" id="clockPill">${svg('clock', 14)}<span id="clock"></span></span>${middle}` +
    `<span class="pill scorep">${STAR}<span id="score">0</span></span></div>`;
}
