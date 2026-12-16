// Variant A sections. Each export wires one section; pages call the ones they use.
import { gsap, ScrollTrigger, SplitText, EASE, EASE_IO, REDUCED } from '../shared/motion.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- 01 · Hero ---------- */
export function heroA({ nav } = {}) {
  const hero = $('#arrival');
  const canvas = $('.hero__canvas', hero);
  const letters = $$('.hero__word span', hero);
  const intro = $('.hero__intro', hero);
  if (REDUCED) return;
  const tl = gsap.timeline({ defaults: { ease: EASE } });
  tl.from(canvas, { scale: 1.12, duration: 2.2 }, 0)
    .from(letters, { yPercent: 55, opacity: 0, duration: 1.3, stagger: 0.09 }, 0.25)
    .from(intro, { y: 40, opacity: 0, duration: 0.9 }, 0.9)
    .fromTo(nav, { y: -24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, clearProps: 'transform,opacity,visibility' }, 0.7);
  // scroll: the word opens around the tower, the city settles back
  const out = gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 } });
  out.to(letters.slice(0, 2), { xPercent: -28, ease: 'none' }, 0)
    .to(letters.slice(2), { xPercent: 22, ease: 'none' }, 0)
    .to(canvas, { scale: 1.08, ease: 'none' }, 0)
    .to(intro, { y: -40, opacity: 0, ease: 'none' }, 0);
}

/* ---------- 02 · The idea ---------- */
export function ideaA() {
  const stage = $('.idea__stage');
  if (!stage || REDUCED) return;
  const tl = gsap.timeline({ scrollTrigger: { trigger: stage, start: 'top 92%', end: 'center 55%', scrub: 0.7 } });
  tl.fromTo('.idea__arch', { scale: 0.78, borderRadius: '999px 999px 999px 999px' }, { scale: 1, borderRadius: '999px 999px 0px 0px', ease: 'none' }, 0)
    .fromTo('.idea__arch img', { scale: 1.3 }, { scale: 1, ease: 'none' }, 0);
  $$('[data-slide]', stage).forEach((s, i) => {
    tl.fromTo(s, { xPercent: 40 * Number(s.dataset.slide), opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'none' }, 0.05 * (i % 2));
  });
}

/* ---------- 04 · Architecture: Almas Tower elevation, drawn with the scroll ---------- */
export function architecture() {
  const host = $('[data-drawing]');
  if (!host) return;
  const P = (d, o = 1, w = 1.2) => `<path data-draw class="dwg-line" d="${d}" stroke-width="${w}" stroke-opacity="${o}"/>`;
  let s = '';
  s += P('M 751 776 L 751 219 C 772 204 798 194 822 190 L 844 189 L 844 776', 0.95, 1.3);
  s += P('M 822 190 L 822 776', 0.7, 1);
  s += P('M 824 189 L 828 150 L 832 189', 0.95, 1.1);
  s += P('M 828 150 L 828 116', 0.9, 1);
  s += P('M 751 312 C 740 307 728 304 717 304 L 717 766 L 751 766', 0.9, 1.2);
  for (let y = 226; y <= 770; y += 9) s += P(`M 751 ${y} L 822 ${y}`, 0.45, 0.8);
  for (const x of [723, 729, 735, 741, 747]) s += P(`M ${x} ${308 + (x - 717) * 0.2} L ${x} 766`, 0.32, 0.7);
  for (let y = 330; y <= 760; y += 36) s += P(`M 717 ${y} L 751 ${y}`, 0.32, 0.7);
  s += P('M 680 776 L 880 776 L 880 798 L 680 798 Z', 0.9, 1);
  s += P('M 600 798 L 990 798', 1, 2);
  for (let x = 606; x < 984; x += 12) s += P(`M ${x} 802 L ${x + 9} 813`, 0.35, 1);
  s += P('M 990 116 L 990 798', 0.8, 1);
  s += P('M 984 122 L 996 110 M 984 804 L 996 792', 1, 1);
  const marks = [['+248.0', 'Crown · L62', 150, 826], ['+212.4', 'Sky pool · L61', 232, 751], ['+142.0', 'Sky residences · L34', 430, 717], ['+64.8', 'Garden · L04', 660, 717], ['±0.00', 'Arrival · L00', 798, 680]];
  // labels grow around their anchor (--tk) so they keep their CSS size on screen when the drawing is scaled down
  const T = (x, y, inner) => `<g class="dwg-t" style="transform-origin:${x}px ${y}px">${inner}</g>`;
  let t = '';
  for (const [lv, lab, y, edge] of marks) {
    s += P(`M 560 ${y} L ${edge - 6} ${y}`, 0.35, 1);
    t += `<g data-fade>${T(470, y, `<text class="dwg-text" x="470" y="${y - 6}">▽ ${lv}</text><text class="dwg-sub" x="470" y="${y + 12}">${lab}</text>`)}</g>`;
  }
  for (const [n, y] of [[1, 300], [2, 480], [3, 680]]) t += `<g data-fade>${T(844, y, `<circle cx="844" cy="${y}" r="11" fill="#f3f4f1" stroke="#17325e"/><text class="dwg-text" x="844" y="${y + 4}" text-anchor="middle">${n}</text>`)}</g>`;
  t += `<g data-fade>${T(1004, 457, '<text class="dwg-text" x="1004" y="457" transform="rotate(90 1004 457)" letter-spacing="1">248.00 m</text>')}${T(990, 836, '<text class="dwg-sub" x="990" y="836" text-anchor="end">≈ ≈ ≈ ≈ ≈  Dubai Creek</text>')}</g>`;
  host.innerHTML = `<svg viewBox="440 100 600 760" role="img" aria-label="Elevation drawing of the tower with level markers">${s}${t}</svg>`;
  const svg = host.querySelector('svg');
  const fit = () => {
    const k = Math.min(svg.clientWidth / 600, svg.clientHeight / 760);
    svg.style.setProperty('--tk', (k > 0 && k < 1 ? 1 / k : 1).toFixed(3));
  };
  fit();
  new ResizeObserver(fit).observe(svg);
  const paths = $$('[data-draw]', svg);
  paths.forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = REDUCED ? 0 : l; });
  if (REDUCED) return;
  gsap.set($$('[data-fade]', svg), { opacity: 0 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#architecture', start: 'top 70%', end: 'center 45%', scrub: 0.8 } });
  tl.to(paths, { strokeDashoffset: 0, ease: 'none', stagger: 0.004, duration: 0.5 }, 0)
    .to($$('[data-fade]', svg), { opacity: 1, ease: 'none', stagger: 0.04, duration: 0.15 }, 0.35);
}

/* ---------- 05 · Residences: pinned night scan ---------- */
export function scanA({ lenis, onZone, zones: customZones } = {}) {
  const scan = $('[data-scan]');
  if (!scan) return;
  const pin = $('.scan__pin', scan);
  const canvas = $('.scan__canvas', scan);
  const lit = $('.scan__lit', scan);
  const marker = $('[data-scan-marker]', scan);
  const tabs = $$('.scan__types button', scan);
  const el = (k) => $(`[data-scan-${k}]`, scan);
  const put = (k, v) => { const e = el(k); if (e) e.textContent = v; };
  const zones = customZones || [
    { max: 24, type: '1 Bedroom', beds: '1', area: '78–96 m²', view: 'Garden and Creek', price: 'AED 2.4M', zone: 'the garden residences.' },
    { max: 40, type: '2 Bedroom', beds: '2', area: '118–142 m²', view: 'Creek', price: 'AED 3.9M', zone: 'the Creek residences.' },
    { max: 55, type: '3 Bedroom', beds: '3 + maid', area: '198–226 m²', view: 'Creek and skyline', price: 'AED 7.9M', zone: 'the sky residences.' },
    { max: 62, type: 'Sky Penthouse', beds: '4 + pool', area: '410 m²', view: 'Full skyline', price: 'On request', zone: 'the penthouses.' },
  ];
  let zi = -1;
  const update = (p) => {
    const scanPct = 88 - p * 74; // line rises from 88% to 14% of the screen
    pin.style.setProperty('--scan', `${scanPct}%`);
    const pr = pin.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
    const lineY = pr.top + (pr.height * scanPct) / 100;
    lit.style.clipPath = `inset(${Math.max(0, ((lineY - cr.top) / cr.height) * 100)}% 0 0 0)`;
    const lvl = Math.round(12 + p * 46);
    put('num', String(lvl).padStart(2, '0'));
    put('level', lvl);
    if (marker) marker.parentElement.style.setProperty('--rp', 1 - (lvl / 62));
    const z = zones.findIndex((q) => lvl <= q.max);
    put('label', `Level ${lvl} · ${zones[z].type}`);
    if (z !== zi) {
      zi = z;
      if (onZone) onZone(z);
      const q = zones[z];
      put('beds', q.beds); put('area', q.area); put('view', q.view); put('price', q.price); put('zone', q.zone);
      tabs.forEach((t, i) => { t.classList.toggle('is-on', i === z); t.setAttribute('aria-current', String(i === z)); });
      if (!REDUCED) gsap.fromTo('.scan__card dl, .scan__line2', { opacity: 0.2, y: 6 }, { opacity: 1, y: 0, duration: 0.5, ease: EASE });
    }
  };
  update(0);
  const st = ScrollTrigger.create({ trigger: scan, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (self) => update(self.progress), onRefresh: (self) => update(self.progress) });
  const jump = (f) => {
    const y = st.start + (st.end - st.start) * f;
    if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: 'smooth' });
  };
  tabs.forEach((t) => t.addEventListener('click', () => jump(Number(t.dataset.jump))));
  // redraw the card for the current level (the zones changed, for example from the database)
  const refresh = () => { zi = -1; update(st.progress); };
  return { jump, refresh };
}

/* ---------- 06 · Inside: slab bands ---------- */
export function insideA() {
  const sec = $('[data-inside]');
  if (!sec) return;
  const host = $('[data-bands]', sec);
  const im = $('.inside__src', sec);
  const src = im.getAttribute('src');
  const N = 11;
  const bands = [];
  for (let k = 0; k < N; k++) {
    const b = document.createElement('div');
    b.className = 'inside__band';
    b.style.backgroundImage = `url("${src}")`;
    host.appendChild(b);
    bands.push(b);
  }
  const layout = () => {
    const W = sec.clientWidth, H = sec.clientHeight, A = im.naturalWidth ? im.naturalWidth / im.naturalHeight : 2000 / 1333;
    const cw = Math.max(W, H * A), ch = cw / A, ox = (W - cw) / 2, oy = (H - ch) / 2;
    const bh = H / N;
    bands.forEach((b, k) => {
      const t = k / (N - 1);
      const wPct = 100 - Math.abs(Math.sin(t * Math.PI * 1.3 + 0.4)) * 18;
      const w = (W * wPct) / 100;
      const x = (W - w) / 2 + Math.sin(k * 0.9) * W * 0.028;
      const y = k * bh + 3;
      Object.assign(b.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${bh - 6}px`, backgroundSize: `${cw}px ${ch}px`, backgroundPosition: `${ox - x}px ${oy - y}px` });
    });
    // hotspots pinned to the photo (data-ix / data-iy are fractions of the image), hidden when cropped away
    $$('.hot[data-ix]', sec).forEach((h) => {
      const hx = ox + cw * Number(h.dataset.ix), hy = oy + ch * Number(h.dataset.iy);
      h.style.setProperty('--x', `${hx - 13}px`);
      h.style.setProperty('--y', `${hy - 13}px`);
      h.hidden = hx < 24 || hx > W - 24 || hy < 24 || hy > H - 24;
    });
  };
  layout();
  if (!im.complete) im.addEventListener('load', layout, { once: true });
  window.addEventListener('resize', layout);
  if (!REDUCED) {
    gsap.fromTo(bands, { xPercent: (i) => (i % 2 ? 26 : -26), opacity: 0.15 }, {
      xPercent: 0, opacity: 1, ease: 'none', stagger: 0.02,
      scrollTrigger: { trigger: sec, start: 'top 90%', end: 'top 10%', scrub: 0.7 },
    });
  }
  $$('[data-tod]', sec).forEach((b) => b.addEventListener('click', () => {
    $$('[data-tod]', sec).forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    sec.classList.toggle('is-night', b.dataset.tod === 'night');
  }));
}

/* ---------- 07 · Amenities: list drives the arch preview ---------- */
export function amenities() {
  const sec = $('#amenities');
  if (!sec) return;
  const imgs = $$('.amen__preview img', sec);
  const title = $('[data-amen-title]', sec), text = $('[data-amen-text]', sec);
  const cap = [
    ['Infinity sky pool', '244 m above the Creek · open sunrise to midnight · residents only'],
    ['Residents’ majlis', 'A long table for twenty, with the Creek beyond'],
    ['Spa and hammam', 'Steam, stone and a cold plunge on Level 5'],
    ['Podium garden', 'Shaded paths and water courts on Level 4'],
    ['Private cinema', 'Twelve seats, booked from the residents’ app'],
    ['Creek-side marina', 'Berths for day boats at the foot of the tower'],
  ];
  // a page can give its own caption per photo (data-cap-title / data-cap-text)
  imgs.forEach((im, i) => { if (im.dataset.capTitle && cap[i]) cap[i] = [im.dataset.capTitle, im.dataset.capText || cap[i][1]]; });
  const set = (i) => {
    $$('[data-amen]', sec).forEach((b) => { b.classList.toggle('is-on', Number(b.dataset.amen) === i); b.setAttribute('aria-pressed', String(Number(b.dataset.amen) === i)); });
    imgs.forEach((im, k) => im.classList.toggle('is-on', k === i));
    // a caption set on the photo (from the markup or the database) wins over the default
    title.textContent = imgs[i].dataset.capTitle || cap[i][0];
    text.textContent = imgs[i].dataset.capText || cap[i][1];
    if (!REDUCED) gsap.fromTo([title, text], { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: EASE, stagger: 0.08 });
  };
  $$('[data-amen]', sec).forEach((b) => {
    b.addEventListener('mouseenter', () => set(Number(b.dataset.amen)));
    b.addEventListener('focus', () => set(Number(b.dataset.amen)));
    b.addEventListener('click', () => set(Number(b.dataset.amen)));
  });
}

/* ---------- 08 · Ownership: plan bar grows in three steps ---------- */
export function ownership() {
  if (REDUCED) return;
  gsap.from('.own__seg', { scaleX: 0, opacity: 0, duration: 0.8, ease: EASE_IO, stagger: 0.14, scrollTrigger: { trigger: '.own__plan', start: 'top 88%', once: true } });
}

/* ---------- 09 · Crown ---------- */
export function crownA() {
  const word = $('.crown__word');
  if (!word) return;
  const split = SplitText.create(word, { type: 'chars' });
  if (REDUCED) return;
  gsap.from(split.chars, { yPercent: 60, opacity: 0, duration: 1.2, ease: EASE, stagger: 0.1, scrollTrigger: { trigger: '#crown', start: 'top 70%', once: true } });
  gsap.fromTo('.crown__img', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#crown', start: 'top bottom', end: 'bottom bottom', scrub: 0.6 } });
}
