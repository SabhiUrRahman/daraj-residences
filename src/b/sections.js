// Variant B sections. Each export wires one section; pages call the ones they use.
import { gsap, ScrollTrigger, EASE, EASE_IO, REDUCED } from '../shared/motion.js';
import imgApt from '../img/apartment-1000.webp';
import imgDining from '../img/dining-1000.webp';
import imgCreek from '../img/creek-dusk-1000.webp';
import imgPool from '../img/sky-pool-800.webp';
import imgTower from '../img/idea-arch.webp';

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

/* ---------- 03 · Rooms switcher ---------- */
export function rooms() {
  const box = $('[data-rooms]');
  if (!box) return;
  const imgs = $$('.rooms__img', box), btns = $$('[data-room-i]', box);
  const title = $('[data-rooms-title]', box), chips = $('[data-rooms-chips]', box);
  const data = [
    ['The living room', ['6.2 m wide', 'Floor-to-ceiling glass', 'Creek view']],
    ['The dining room', ['Seats 8', 'Open kitchen', 'Morning light']],
    ['The view', ['Dubai Creek', 'Downtown skyline', 'Sunset side']],
  ];
  let cur = 0;
  const set = (i) => {
    if (i === cur) return;
    const from = imgs[cur], to = imgs[i];
    btns.forEach((b, k) => { b.classList.toggle('is-on', k === i); b.setAttribute('aria-selected', k === i); });
    to.classList.add('is-on');
    gsap.set(to, { zIndex: 2 }); gsap.set(from, { zIndex: 1 });
    gsap.fromTo(to, { clipPath: 'inset(0% 0% 0% 100%)', scale: 1.08 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: REDUCED ? 0 : 1, ease: EASE_IO, onComplete: () => { from.classList.remove('is-on'); gsap.set([from, to], { clearProps: 'zIndex' }); } });
    gsap.to([title, chips], { opacity: 0, y: -10, duration: 0.25, ease: EASE, onComplete: () => {
      title.textContent = data[i][0];
      chips.innerHTML = data[i][1].map((c) => `<span class="pill">${c}</span>`).join('');
      gsap.fromTo([title, chips], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, ease: EASE, stagger: 0.08 });
    } });
    cur = i;
  };
  btns.forEach((b) => b.addEventListener('click', () => set(Number(b.dataset.roomI))));
}

/* ---------- 04 · Spatial browsing ---------- */
export function spatial({ box: root, stepMax = 186, onSelect, minimal = false } = {}) {
  const box = root || $('[data-spatial]');
  if (!box) return;
  const stage = $('[data-stage]', box);
  const types = [
    { type: '1 Bedroom', short: '1 Bed', area: '78–96 m²', areaFull: '78–96 m² · 840–1,033 ft²', levels: 'L12 – L24', view: 'Garden + Creek', price: 'AED 2.4M', label: 'Residence 1204', desc: 'Light-filled one-bedroom with a deep balcony over the podium garden.', img: imgApt, floors: [12, 16, 20, 24] },
    { type: '2 Bedroom', short: '2 Bed', area: '118–142 m²', areaFull: '118–142 m² · 1,270–1,528 ft²', levels: 'L18 – L40', view: 'Creek', price: 'AED 3.9M', label: 'Residence 2602', desc: 'Two bedrooms, both opening onto the curved terrace.', img: imgDining, floors: [18, 24, 30, 36, 40] },
    { type: '3 Bedroom', short: '3 Bed', area: '198–226 m²', areaFull: '214 m² · 2,303 ft²', levels: 'L30 – L52', view: 'Creek + skyline', price: 'AED 7.9M', label: 'Residence 3402', desc: 'Creek-facing corner home with a 3.2 m deep curved terrace.', img: imgApt, floors: [30, 34, 40, 46, 52] },
    { type: 'Duplex', short: 'Duplex', area: '260–290 m²', areaFull: '260–290 m² · 2,800–3,120 ft²', levels: 'L54 – L55', view: 'Skyline', price: 'AED 11.5M', label: 'Residence 5401', desc: 'Two floors joined by a sculpted stair and a double-height living room.', img: imgCreek, floors: [54] },
    { type: 'Sky Penthouse', short: 'Penthouse', area: '410 m² + pool', areaFull: '410 m² · 4,413 ft²', levels: 'L56 – L58', view: 'Full skyline', price: 'On request', label: 'Residence 5801', desc: 'A private pool on the terrace and the whole Creek below.', img: imgPool, floors: [56, 57, 58] },
  ];
  const plan = '<svg class="sp-card__plan" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect x="1" y="1" width="98" height="98" rx="18"/><path d="M38 1 V99 M72 1 V62 M38 50 H99 M1 62 H38"/></svg>';
  const cards = types.map((t, i) => {
    const c = document.createElement('button');
    c.className = 'sp-card';
    c.setAttribute('aria-label', `${t.type}, ${t.area}`);
    c.innerHTML = `${plan}<p class="sp-card__name">${t.type}</p><p class="sp-card__area">${t.area}</p><div class="sp-card__photo"><img src="${t.img}" alt="" loading="lazy"/><p class="sp-card__name">${t.type}</p><p class="sp-card__area">${t.area} · ${t.price.startsWith('AED') ? 'from ' + t.price : t.price.toLowerCase()}</p></div>`;
    c.addEventListener('click', () => select(i, false, true));
    stage.appendChild(c);
    return c;
  });
  const filters = $('[data-sp-filters]', box);
  filters.innerHTML = ['All', ...types.map((t) => t.short)].map((f, i) => `<button class="pill" role="tab" data-f="${i - 1}">${f}</button>`).join('');
  const fBtns = $$('[data-f]', filters);
  fBtns.forEach((b) => b.addEventListener('click', () => select(Number(b.dataset.f) < 0 ? 2 : Number(b.dataset.f), Number(b.dataset.f) < 0, true)));
  const el = (k) => $(`[data-sp-${k}]`, box) || $(`[data-sp-${k}]`);
  const floorsBox = el('floors');
  let sel = 2;
  const place = (animate = true) => {
    const w = stage.clientWidth;
    const step = Math.min(stepMax, w * 0.2);
    cards.forEach((c, i) => {
      const k = i - sel, a = Math.abs(k);
      // minimal: only the selected card shows; neighbours slide out to the side as they fade
      const props = minimal
        ? { x: k * step * 0.7, y: 0, scale: a ? 0.9 : 1, autoAlpha: a ? 0 : 1, rotationY: -k * 8, zIndex: 10 - a }
        : { x: k * step, y: a * 26, scale: [1, 0.8, 0.62][a] ?? 0.5, opacity: [1, 0.62, 0.35][a] ?? 0, rotationY: -k * 10, zIndex: 10 - a };
      c.classList.toggle('is-on', k === 0);
      if (animate && !REDUCED) gsap.to(c, { ...props, duration: 0.8, ease: EASE }); else gsap.set(c, props);
    });
  };
  const panel = $('.spatial__panel', box) || $('.spatial__panel');
  const fill = () => {
    const t = types[sel];
    el('label').textContent = `Selected · ${t.label}`;
    el('type').textContent = t.type; el('desc').textContent = t.desc;
    el('area').textContent = t.areaFull; el('levels').textContent = t.levels; el('view').textContent = t.view; el('price').textContent = t.price;
    const mid = Math.floor((t.floors.length - 1) / 2);
    floorsBox.innerHTML = t.floors.map((f, i) => `<button class="pill${i === mid ? ' is-on' : ''}" aria-pressed="${i === mid}">${f}</button>`).join('');
    $$('button', floorsBox).forEach((b) => b.addEventListener('click', () => { $$('button', floorsBox).forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); }); }));
  };
  function select(i, all = false, user = false) {
    const prev = sel;
    sel = Math.max(0, Math.min(types.length - 1, i));
    if (user && onSelect) onSelect(sel);
    if (!user && prev === sel && !all) return;
    fBtns.forEach((b) => b.classList.toggle('is-on', all ? b.dataset.f === '-1' : Number(b.dataset.f) === sel));
    place();
    if (REDUCED) { fill(); return; }
    gsap.to(panel.children, { opacity: 0, y: -10, duration: 0.25, ease: EASE, stagger: 0.02, overwrite: true, onComplete: () => { fill(); gsap.to(panel.children, { opacity: 1, y: 0, duration: 0.55, ease: EASE, stagger: 0.05 }); } });
  }
  $('[data-sp-prev]', box).addEventListener('click', () => select(sel - 1, false, true));
  $('[data-sp-next]', box).addEventListener('click', () => select(sel + 1, false, true));
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') select(sel - 1, false, true); if (e.key === 'ArrowRight') select(sel + 1, false, true); });
  swipe(stage, (d) => select(sel + d, false, true));
  fill(); place(false);
  fBtns.forEach((b) => b.classList.toggle('is-on', Number(b.dataset.f) === sel));
  window.addEventListener('resize', () => place(false));
  if (!REDUCED) gsap.from(cards, { y: 80, opacity: 0, duration: 0.9, ease: EASE, stagger: 0.08, scrollTrigger: { trigger: box, start: 'top 75%', once: true }, onComplete: () => place(false) });
  return { select };
}

/* ---------- 05 · Card stack ---------- */
export function stack() {
  const box = $('[data-stack]');
  if (!box) return;
  const cards = $$('.stack__card', box);
  const cap = $('[data-stack-cap]', box), count = $('[data-stack-count]', box);
  const caps = ['06:40 · Sunrise on the Creek', '09:00 · Sky pool, L61', '13:00 · Lunch at home', '18:30 · Living room', '19:10 · Golden hour', '21:30 · Marina lights', '22:00 · The tower'];
  $$('.stack__card', box).forEach((c, i) => { if (c.dataset.cap) caps[i] = c.dataset.cap; }); // a page can caption its own photos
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
