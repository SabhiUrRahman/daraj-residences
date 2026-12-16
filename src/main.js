// Daraj by Ufuq: the one-page site. Wires the shared motion system, every section,
// and the live content from the database (see sections/live-content.js).
import { gsap, ScrollTrigger, EASE, REDUCED, initCommon } from './lib/motion.js';
import { initMap } from './lib/map.js';
import { idea, architecture, residenceScan, insideResidence, amenities, ownership } from './sections/story.js';
import { liveHero, dive, stack, eclipse } from './sections/scenes.js';
import { startLive, sendLead } from './sections/live-content.js';
import roomLiving from './img/apartment.webp';
import roomDining from './img/dining.webp';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// The hero room photos load late (liveHero sets src from data-src once the page is idle);
// their built URLs come from these imports.
$('.live__room--living').dataset.src = roomLiving;
$('.live__room--dining').dataset.src = roomDining;

const nav = $('[data-nav]');
const link = (k) => $(`[data-link="${k}"]`, nav);
const trig = (k) => $(`[data-dd="${k}"] .nav__trigger`, nav);
const lenis = initCommon({
  nav,
  themeLine: '56px', // the nav's own height on screen
  send: sendLead, // the viewing and brochure forms store their request
  sections: [
    { el: $('#arrival'), theme: 'light' },
    { el: $('#idea'), link: trig('tower'), theme: 'dark' },
    { el: $('#descent'), link: trig('tower'), theme: 'dark' },
    { el: $('[data-dive]'), theme: 'light' },
    { el: $('#location'), link: trig('tower'), theme: 'dark' },
    { el: $('#architecture'), link: trig('tower'), theme: 'dark' },
    { el: $('#residences'), link: trig('res'), theme: 'light' },
    { el: $('#inside'), link: link('inside'), theme: 'light' },
    { el: $('#amenities'), link: link('amenities'), theme: 'light' },
    { el: $('#life'), theme: 'dark' },
    { el: $('#ownership'), link: link('ownership'), theme: 'dark' },
    { el: $('#crown'), theme: 'light' },
    { el: $('[data-cfoot]'), theme: 'light' },
  ],
});

liveHero({ nav, lenis });
idea();
dive();
initMap($('[data-loc]'));
architecture();

/* ---------- Residences: the night scan; nav and menu links jump to a type ---------- */
(() => {
  // five types, as in the nav: 1 bed, 2 bed, 3 bed, duplex, penthouse (Level 34 reads as 3 Bedroom, like Residence 3402 in the hero)
  const zones = [
    { max: 24, type: '1 Bedroom', beds: '1', area: '78–96 m²', view: 'Garden and Creek', price: 'AED 2.4M', zone: 'the garden residences.' },
    { max: 33, type: '2 Bedroom', beds: '2', area: '118–142 m²', view: 'Creek', price: 'AED 3.9M', zone: 'the Creek residences.' },
    { max: 52, type: '3 Bedroom', beds: '3 + maid', area: '198–226 m²', view: 'Creek and skyline', price: 'AED 7.9M', zone: 'the sky residences.' },
    { max: 55, type: 'Duplex', beds: '4', area: '260–290 m²', view: 'Skyline', price: 'AED 11.5M', zone: 'the duplexes.' },
    { max: 62, type: 'Sky Penthouse', beds: '4 + pool', area: '410 m²', view: 'Full skyline', price: 'On request', zone: 'the penthouses.' },
  ];
  const scan = residenceScan({ lenis, zones });
  // residences, prices and amenities come from the database once it answers, and stay live
  startLive({ zones, refreshScan: () => scan && scan.refresh() });
  const jumps = [...document.querySelectorAll('.res .scan__types button')].map((b) => Number(b.dataset.jump));
  // phones: the level card sits just above the type cards, whatever their height
  const types = document.querySelector('.res .scan__types');
  if (types) {
    const setH = () => types.parentElement.style.setProperty('--types-h', `${types.offsetHeight + 12}px`);
    setH();
    new ResizeObserver(setH).observe(types);
  }
  document.addEventListener('daraj:select', (e) => {
    setTimeout(() => scan && scan.jump(jumps[e.detail] ?? 0.5), 60);
  });
})();

insideResidence();
amenities();
stack();
ownership();
eclipse();

/* ---------- Footer: crown stays sticky, the 100vh footer slides up over it ---------- */
(() => {
  const crown = $('#crown'), foot = $('[data-cfoot]');
  if (!crown || !foot) return;
  const setTop = () => crown.style.setProperty('--crown-top', `${Math.min(0, window.innerHeight - crown.offsetHeight)}px`);
  // the wordmark takes the height that is left, so the footer is exactly one screen tall
  const word = $('.cfoot__word', foot), cols = $('.cfoot__cols', foot), top = $('.cfoot__top', foot);
  const fitWord = () => {
    word.style.fontSize = '';
    const cs = getComputedStyle(word), max = parseFloat(cs.fontSize);
    const used = top.offsetTop + top.offsetHeight + parseFloat(getComputedStyle(top).marginBottom) + cols.offsetHeight;
    const fs = (window.innerHeight - used - parseFloat(cs.paddingTop)) / 1.28; // letters are 1.28em tall with their padding
    if (fs < max && fs >= 96) word.style.fontSize = `${fs}px`;
  };
  const layout = () => { fitWord(); setTop(); };
  layout();
  window.addEventListener('resize', layout);
  foot.addEventListener('submit', () => setTimeout(layout, 50)); // the thank-you line adds height
  document.fonts.ready.then(() => { layout(); ScrollTrigger.refresh(); });
  if (REDUCED) return;
  const card = $('.eclipse', crown), shade = $('.cend__shade', crown);
  gsap.timeline({ scrollTrigger: { trigger: foot, start: 'top bottom', end: 'top top', scrub: true } })
    .fromTo(card, { scale: 1 }, { scale: 0.92, ease: 'none' }, 0)
    .fromTo(shade, { opacity: 0 }, { opacity: 0.6, ease: 'none' }, 0);
  gsap.from($$('.cfoot__lead > *, .cfoot__brochure, .cfoot__cols > div', foot), {
    y: 40, opacity: 0, duration: 0.8, ease: EASE, stagger: 0.1,
    scrollTrigger: { trigger: foot, start: 'top 70%', once: true },
  });
  gsap.from($$('.cfoot__word span', foot), {
    yPercent: 110, duration: 1.1, ease: EASE, stagger: 0.1,
    scrollTrigger: { trigger: foot, start: 'top 45%', once: true },
  });
})();

