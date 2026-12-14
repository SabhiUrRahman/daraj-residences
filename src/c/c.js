// Variant C: one page that merges A (the ascent) and B (framed sections).
import { gsap, ScrollTrigger, EASE, REDUCED, initCommon } from '../shared/motion.js';
import { initMap } from '../shared/map.js';
import { ideaA, architecture, scanA, insideA, amenities, ownership } from '../a/sections.js';
import { liveHero, dive, stack, eclipse } from '../b/sections.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const nav = $('[data-nav]');
const link = (k) => $(`[data-link="${k}"]`, nav);
const lenis = initCommon({
  nav,
  sections: [
    { el: $('#arrival'), theme: 'light' },
    { el: $('#idea'), theme: 'dark' },
    { el: $('#descent'), theme: 'dark' },
    { el: $('#location'), link: link('location'), theme: 'dark' },
    { el: $('#architecture'), theme: 'dark' },
    { el: $('#residences'), theme: 'light' },
    { el: $('#inside'), link: link('inside'), theme: 'light' },
    { el: $('#amenities'), link: link('amenities'), theme: 'light' },
    { el: $('#life'), theme: 'dark' },
    { el: $('#ownership'), theme: 'dark' },
    { el: $('#crown'), theme: 'light' },
    { el: $('[data-cfoot]'), theme: 'light' },
  ],
});

liveHero({ nav, lenis });
ideaA();
dive();
initMap($('[data-loc]'));
architecture();

/* ---------- Residences: the night scan; nav and menu links jump to a type ---------- */
(() => {
  const TYPE_TO_JUMP = [0.08, 0.35, 0.62, 0.91, 0.97]; // 1 bed, 2 bed, 3 bed, duplex, penthouse
  const scan = scanA({ lenis });
  // phones: the level card sits just above the type cards, whatever their height
  const types = document.querySelector('.res .scan__types');
  if (types) {
    const setH = () => types.parentElement.style.setProperty('--types-h', `${types.offsetHeight + 12}px`);
    setH();
    new ResizeObserver(setH).observe(types);
  }
  document.addEventListener('daraj:select', (e) => {
    setTimeout(() => scan && scan.jump(TYPE_TO_JUMP[e.detail] ?? 0.5), 60);
  });
})();

insideA();
amenities();
stack();
ownership();
eclipse();

/* ---------- Footer: crown stays sticky, the 100vh footer slides up over it ---------- */
(() => {
  const crown = $('#crown'), foot = $('[data-cfoot]');
  if (!crown || !foot) return;
  const setTop = () => crown.style.setProperty('--crown-top', `${Math.min(0, window.innerHeight - crown.offsetHeight)}px`);
  setTop();
  window.addEventListener('resize', setTop);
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

window.addEventListener('load', () => ScrollTrigger.refresh());
