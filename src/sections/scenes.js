// Cinematic scenes of the page: the hero fly-in from the street into Residence 3402, the dive
// over the Creek, the moments-of-the-day card stack and the crown booking card.
import { gsap, ScrollTrigger, EASE, EASE_IO, REDUCED } from '../lib/motion.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Horizontal swipe / drag: calls back with +1 (next) or -1 (previous).
function swipe(el, cb) {
  if (!el) return;
  let x0 = null, y0 = 0, swiped = false;
  el.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; });
  el.addEventListener('click', (e) => { if (swiped) { e.stopPropagation(); e.preventDefault(); swiped = false; } }, true);
  el.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { swiped = true; cb(dx < 0 ? 1 : -1); }
  });
  el.addEventListener('pointercancel', () => { x0 = null; });
  el.style.touchAction = 'pan-y';
}

/* ---------- Hero · Live 3D fly-in ---------- */
export function liveHero({ nav, lenis } = {}) {
  const live = $('[data-live]');
  if (!live) return;
  const q = (s) => $(s, live);
  const street = q('[data-street]'), word = $$('.live__word span', live);
  const info = q('.live__info'), hint = q('.live__hint'), ui = q('.live__ui'), wordBox = q('.live__word'), flare = q('.live__flare'), gt = q('.live__glass-title');
  const living = q('.live__room--living'), dining = q('.live__room--dining'), shade = q('.live__shade');
  const roomtext = q('.live__roomtext'), index = q('.live__index'), cta = q('.live__cta'), bar = q('.live__progress i');
  const rtL = q('.rt--living'), rtD = q('.rt--dining'), chL = q('.live__chips--living'), chD = q('.live__chips--dining');
  const links = $$('.live__index a', live);
  const soft = q('.live__soft');

  // the room photos sit in the first screen, so loading="lazy" cannot hold them back:
  // they load once the page is idle after load, or as soon as the scene starts
  let roomsAsked = false;
  const loadRooms = () => {
    if (roomsAsked) return;
    roomsAsked = true;
    [living, dining].forEach((im) => { if (im && im.dataset.src) im.src = im.dataset.src; });
  };
  const idle = window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 4000 }) : (f) => setTimeout(f, 2500);
  if (document.readyState === 'complete') idle(loadRooms); else window.addEventListener('load', () => idle(loadRooms), { once: true });

  // entrance
  if (!REDUCED) {
    gsap.timeline({ defaults: { ease: EASE } })
      .from(q('.live__canvas'), { scale: 1.12, duration: 2.2, clearProps: 'all' }, 0) // hand the position back to CSS so resizing keeps the framing
      .from(word, { yPercent: 55, opacity: 0, duration: 1.3, stagger: 0.09 }, 0.25)
      .from([info, hint], { y: 40, opacity: 0, duration: 0.9, stagger: 0.12 }, 0.9)
      .fromTo(nav, { y: -24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, clearProps: 'transform,opacity,visibility' }, 0.7);
  }

  const tl = gsap.timeline({ defaults: { ease: 'none' }, paused: REDUCED });
  tl.to(ui, { opacity: 0, y: 24, duration: 0.08 }, 0.05)
    .to(wordBox, { opacity: 0, duration: 0.1 }, 0.08)
    .to(street, { scale: 3, duration: 0.26 }, 0.08)
    .to(soft, { opacity: 1, duration: 0.26 }, 0.08)
    .to(flare, { opacity: 1, duration: 0.06 }, 0.25)
    .fromTo(gt, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.06 }, 0.27)
    .to(street, { opacity: 0, duration: 0.05 }, 0.33)
    .to(flare, { opacity: 0, duration: 0.1 }, 0.33)
    .fromTo(living, { opacity: 0, scale: 1.22 }, { opacity: 1, scale: 1, duration: 0.14 }, 0.33)
    .to(gt, { opacity: 0, letterSpacing: '0.3em', duration: 0.06 }, 0.4)
    .to(shade, { opacity: 1, duration: 0.08 }, 0.42)
    .fromTo(roomtext, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.08 }, 0.45)
    .fromTo(index, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.08 }, 0.47)
    .fromTo(dining, { opacity: 1, clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.14 }, 0.66)
    .fromTo(dining, { scale: 1.12 }, { scale: 1, duration: 0.16 }, 0.66)
    .to([rtL, chL], { opacity: 0, y: -16, duration: 0.05 }, 0.68)
    .fromTo([rtD, chD], { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.05 }, 0.72)
    .fromTo(cta, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.06 }, 0.84)
    .to({}, { duration: 0.1 }, 0.9);

  const st = ScrollTrigger.create({
    trigger: live, start: 'top top', end: 'bottom bottom', scrub: REDUCED ? false : 0.8, animation: REDUCED ? null : tl,
    onUpdate: (self) => {
      const p = self.progress;
      if (p > 0.02) loadRooms();
      bar.style.transform = `scaleX(${p})`;
      links.forEach((a, i) => a.classList.toggle('is-on', (i === 0 && p < 0.68) || (i === 1 && p >= 0.68)));
      cta.classList.toggle('is-live', p > 0.84);
    },
  });
  // index links jump to their room inside the pinned scene
  links.slice(0, 2).forEach((a, i) => a.addEventListener('click', (e) => {
    e.preventDefault(); e.stopImmediatePropagation();
    const y = st.start + (st.end - st.start) * (i === 0 ? 0.55 : 0.82);
    if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: 'smooth' });
  }, true));
}

/* ---------- 01 · Sky → water ---------- */
export function dive() {
  const dive = $('[data-dive]');
  if (!dive || REDUCED) return;
  const tl = gsap.timeline({ scrollTrigger: { trigger: dive, start: 'top 90%', end: 'bottom 20%', scrub: 0.8 }, defaults: { ease: 'none' } });
  tl.fromTo($('.dive__img', dive), { yPercent: 0, scale: 1.14 }, { yPercent: -25.9, scale: 1 }, 0)
    .fromTo($('.dive__haze', dive), { opacity: 1 }, { opacity: 0 }, 0);
}

/* ---------- 05 · Card stack ---------- */
export function stack() {
  const box = $('[data-stack]');
  if (!box) return;
  const cards = $$('.stack__card', box);
  const cap = $('[data-stack-cap]', box), count = $('[data-stack-count]', box);
  const caps = cards.map((c) => c.dataset.cap); // each card carries its caption
  const N = cards.length;
  let cur = 3;
  let spread = REDUCED ? 1 : 0;
  const wrap = (k) => ((k + N + Math.floor(N / 2)) % N) - Math.floor(N / 2);
  const layout = (animate) => {
    const step = Math.min(120, box.clientWidth * 0.1);
    cards.forEach((c, i) => {
      const k = wrap(i - cur), a = Math.abs(k);
      // phones: only the card and its two neighbours, so nothing is cut by the screen edge
      const narrow = window.innerWidth <= 760;
      const props = { x: k * step * spread, y: a * 22 * spread, rotation: k * 7 * spread, zIndex: 20 - a, autoAlpha: narrow && a >= 2 ? 0 : 1 };
      c.classList.toggle('is-front', k === 0); // the front card has nothing to click
      if (animate) gsap.to(c, { ...props, duration: 0.8, ease: EASE }); else gsap.set(c, props);
    });
    // only when it changes: the caption is a live region and layout runs on every scroll frame
    const n = `${String(cur + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`;
    if (cap.textContent !== caps[cur]) cap.textContent = caps[cur];
    if (count.textContent !== n) count.textContent = n;
  };
  layout(false);
  if (!REDUCED) {
    const o = { s: 0 };
    gsap.to(o, { s: 1, ease: 'none', scrollTrigger: { trigger: box, start: 'top 85%', end: 'top 35%', scrub: 0.7 }, onUpdate: () => { spread = o.s; layout(false); } });
  }
  const go = (d) => { cur = (cur + d + N) % N; layout(!REDUCED); if (!REDUCED) gsap.fromTo([cap, count], { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.45, ease: EASE, stagger: 0.06 }); };
  $('[data-stack-next]', box).addEventListener('click', () => go(1));
  swipe($('.stack__deck', box), (d) => go(d));
  $('[data-stack-prev]', box).addEventListener('click', () => go(-1));
  cards.forEach((c, i) => c.addEventListener('click', () => { const k = wrap(i - cur); if (k) go(k); }));
}

/* ---------- 07 · Eclipse booking ---------- */
export function eclipse() {
  const box = $('[data-eclipse]');
  if (!box) return;
  const btn = $('[data-open-form]', box), form = $('#viewing', box);
  btn.addEventListener('click', () => {
    const open = form.hidden;
    form.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open && !REDUCED) gsap.fromTo(form, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, ease: EASE });
    if (open) form.querySelector('input').focus({ preventScroll: true });
  });
  if (REDUCED) return;
  const tl = gsap.timeline({ scrollTrigger: { trigger: box, start: 'top 70%', once: true }, defaults: { ease: EASE } });
  tl.from($('.eclipse__ring', box), { scale: 0.82, opacity: 0, duration: 1.6 }, 0)
    .from($('.eclipse__tower', box), { yPercent: 8, opacity: 0, duration: 1.4 }, 0.2)
    .fromTo($('.eclipse__word', box), { letterSpacing: '1.1em', opacity: 0 }, { letterSpacing: getComputedStyle($('.eclipse__word', box)).letterSpacing, opacity: 1, duration: 1.6, ease: EASE_IO, clearProps: 'letterSpacing' }, 0.4)
    .from($$('.eclipse__copy > *', box), { y: 24, opacity: 0, duration: 0.8, stagger: 0.12 }, 0.9);
}
