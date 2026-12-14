// Variant B: Live 3D hero and framed Instagram-style sections.
import { initCommon } from '../shared/motion.js';
import { initMap } from '../shared/map.js';
import { liveHero, dive, rooms, spatial, stack, eclipse } from './sections.js';

const $ = (s, r = document) => r.querySelector(s);
const nav = $('[data-nav]');
const link = (k) => $(`[data-link="${k}"]`, nav);
const lenis = initCommon({
  nav,
  sections: [
    { el: $('#arrival'), theme: 'light' },
    { el: $('#idea'), theme: 'dark' },
    { el: $('#overview'), link: link('overview'), theme: 'dark' },
    { el: $('#inside'), link: link('inside'), theme: 'dark' },
    { el: $('#residences'), link: link('residences'), theme: 'dark' },
    { el: $('#life'), theme: 'dark' },
    { el: $('#location'), link: link('location'), theme: 'dark' },
    { el: $('#crown'), theme: 'dark' },
  ],
});

liveHero({ nav, lenis });
dive();
rooms();
spatial();
stack();
initMap($('[data-loc]'));
eclipse();
