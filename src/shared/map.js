// Cyanotype map of the Al Jaddaf area (illustrative, not to scale).
import { drawLines } from './motion.js';

export const DEST = [
  ['Dubai Creek Harbour', 6, 1190, 300],
  ['Dubai Design District', 7, 860, 700],
  ['Downtown · Burj Khalifa', 9, 730, 800],
  ['DIFC', 10, 660, 690],
  ['DXB Airport', 12, 1300, 200],
  ['Palm Jumeirah', 25, 600, 880],
];
const DX = 975, DY = 548;

export function mapSVG() {
  const roads = ['M 560 600 L 1440 360', 'M 760 950 C 820 700 900 640 1000 560', 'M 600 420 L 1000 600 L 1440 690', 'M 1180 0 L 1240 950'];
  const legs = DEST.map(([n, m, x, y], i) => `
    <g class="map__dest${x > 1100 ? ' map__dest--right' : ''}" data-i="${i}">
      <path data-draw d="M ${DX} ${DY} L ${x} ${y}" class="map__leg"/>
      <circle cx="${x}" cy="${y}" r="5" class="map__dot"/>
      <text x="${x + 12}" y="${y - 10}" class="map__name" style="transform-origin:${x}px ${y}px">${n}</text>
      <text x="${x + 12}" y="${y + 6}" class="map__min" style="transform-origin:${x}px ${y}px">${m} min</text>
    </g>`).join('');
  return `<svg class="map__svg" viewBox="540 100 900 840" role="img" aria-label="Map: Daraj on the Al Jaddaf waterfront with drive times">
    <path d="M 640 140 C 820 220 880 400 1000 470 C 1120 540 1260 600 1440 820" class="map__creek"/>
    <path data-draw d="M 640 140 C 820 220 880 400 1000 470 C 1120 540 1260 600 1440 820" class="map__centre"/>
    <text x="1180" y="690" class="map__creek-label" style="transform-origin:1180px 690px;rotate:-28deg">D U B A I   C R E E K</text>
    ${roads.map((d) => `<path data-draw d="${d}" class="map__road"/>`).join('')}
    ${legs}
    <circle cx="${DX}" cy="${DY}" r="35" class="map__halo"/>
    <circle cx="${DX}" cy="${DY}" r="20" class="map__halo map__halo--2"/>
    <circle cx="${DX}" cy="${DY}" r="8" class="map__pin"/>
    <g class="map__tag" style="transform-origin:${DX}px ${DY}px"><rect x="${DX + 20}" y="${DY + 12}" width="88" height="30" rx="15"/><text x="${DX + 64}" y="${DY + 32}" text-anchor="middle">DARAJ</text></g>
  </svg>`;
}

export function initMap(root) {
  if (!root) return;
  const holder = root.querySelector('[data-map]');
  if (!holder) return;
  holder.innerHTML = mapSVG();
  const svg = holder.querySelector('svg');
  // labels keep their CSS size on screen; on small screens dots and the pin stay readable too
  const fit = () => {
    const s = Math.min(svg.clientWidth / 900, svg.clientHeight / 840);
    const mk = s > 0 && s < 0.7 ? 0.9 / s : 1;
    const tk = s > 0 && s < 1 ? 1 / s : 1;
    svg.style.setProperty('--mk', mk.toFixed(3));
    svg.style.setProperty('--tk', tk.toFixed(3));
    svg.classList.toggle('is-small', mk > 1);
  };
  fit();
  new ResizeObserver(fit).observe(svg);
  drawLines(svg, { trigger: root, start: 'top 70%', stagger: 0.06 });
  // list rows light up their map destination
  root.querySelectorAll('[data-dest]').forEach((row) => {
    const g = svg.querySelector(`.map__dest[data-i="${row.dataset.dest}"]`);
    const on = () => { g && g.classList.add('is-on'); row.classList.add('is-on'); };
    const off = () => { g && g.classList.remove('is-on'); row.classList.remove('is-on'); };
    row.addEventListener('mouseenter', on); row.addEventListener('mouseleave', off);
    row.addEventListener('focus', on); row.addEventListener('blur', off);
  });
}

