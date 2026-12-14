// Variant A: "One ascent, one day".
import { initCommon } from '../shared/motion.js';
import { initMap } from '../shared/map.js';
import { heroA, ideaA, architecture, scanA, insideA, amenities, ownership, crownA } from './sections.js';

const $ = (s, r = document) => r.querySelector(s);
const nav = $('[data-nav]');
const link = (k) => $(`[data-link="${k}"]`, nav);
const lenis = initCommon({
  nav,
  sections: [
    { el: $('#arrival'), theme: 'light' },
    { el: $('#idea'), link: link('idea'), theme: 'dark' },
    { el: $('#location'), link: link('location'), theme: 'dark' },
    { el: $('#architecture'), link: link('idea'), theme: 'dark' },
    { el: $('#residences'), link: link('residences'), theme: 'light' },
    { el: $('#inside'), link: link('inside'), theme: 'light' },
    { el: $('#amenities'), theme: 'light' },
    { el: $('#ownership'), theme: 'light' },
    { el: $('#crown'), theme: 'light' },
  ],
});

heroA({ nav });
ideaA();
initMap($('[data-loc]'));
architecture();
scanA({ lenis });
insideA();
amenities();
ownership();
crownA();
