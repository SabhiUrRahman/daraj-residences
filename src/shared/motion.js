// Shared motion system: Lenis smooth scroll, smooth anchors, scroll reveals,
// split-line headings, image reveals, counters, nav auto-hide.
// Timing follows the studio standard: hovers 300-500 ms (CSS), reveals 600-800 ms,
// stagger 100-150 ms, custom cubic-bezier curves only (no linear).
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import Lenis from 'lenis';
import { enhanceButtons, magnetic, cursorLabel, goTo } from './interact.js';
import { initNav } from './nav.js';

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);

export { gsap, ScrollTrigger, SplitText };
export const EASE = CustomEase.create('daraj', '0.22, 1, 0.36, 1');
export const EASE_IO = CustomEase.create('darajInOut', '0.65, 0, 0.35, 1');
export const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

document.documentElement.classList.add('js');

export function initLenis() {
  if (REDUCED) return null;
  const lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true, wheelMultiplier: 0.95 });
  lenis.on('scroll', ScrollTrigger.update);
  window.__lenis = lenis; // handy for QA from the console
  window.__st = ScrollTrigger;
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

const byHash = (id) => { try { return id && id.length > 1 ? document.querySelector(id) : null; } catch { return null; } };

// Smooth scroll for every in-page link (nav, footer, CTAs). One listener on the document,
// so links with their own handler (hero rooms, mobile menu) can take over first.
export function smoothAnchors(lenis) {
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href^="#"]');
    const id = a && a.getAttribute('href');
    const target = byHash(id);
    if (!target) return;
    e.preventDefault();
    goTo(target, lenis, { hash: id, focus: !target.contains(a) });
  });
  // opened with an address like /c/#residences: go there once the pinned scenes are measured
  const start = byHash(location.hash);
  if (start) {
    window.addEventListener('load', () => requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      if (lenis) lenis.scrollTo(start, { immediate: true, force: true }); else start.scrollIntoView();
    }), { once: true });
  }
}

// Nav hides on the way down and returns on the way up; active link follows the section;
// the nav colour follows what is under it (themeLine), the innermost region winning.
export function navBehaviour(nav, sections, { themeLine = '45%' } = {}) {
  if (!nav) return;
  let last = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      const y = self.scroll();
      nav.classList.toggle('is-hidden', y > 200 && y > last && !document.documentElement.classList.contains('menu-open') && !nav.classList.contains('dd-open'));
      nav.classList.toggle('is-solid', y > 120);
      last = y;
    },
  });
  // a link (or dropdown trigger) stays on while any of its sections is under the reading line
  const byLink = new Map();
  sections.forEach(({ el, link }) => {
    if (!el || !link) return;
    if (!byLink.has(link)) byLink.set(link, []);
    const list = byLink.get(link);
    list.push(ScrollTrigger.create({
      trigger: el, start: 'top 45%', end: 'bottom 45%',
      onToggle: () => link.classList.toggle('is-active', list.some((st) => st.isActive)),
    }));
  });
  const regions = [];
  const applyTheme = () => {
    const on = regions.filter((r) => r.st.isActive);
    if (!on.length) return;
    const r = on.reduce((a, b) => (b.st.start >= a.st.start ? b : a));
    nav.classList.toggle('nav--light', r.theme === 'light');
    nav.classList.toggle('nav--dark', r.theme === 'dark');
  };
  sections.forEach(({ el, theme }) => {
    if (!el || !theme) return;
    regions.push({ theme, st: ScrollTrigger.create({ trigger: el, start: `top ${themeLine}`, end: `bottom ${themeLine}`, onToggle: applyTheme }) });
  });
  // a page opened mid-way (reload, anchor) has triggers that were active before the lists were built
  const sync = () => {
    applyTheme();
    nav.classList.toggle('is-solid', window.scrollY > 120);
    byLink.forEach((list, link) => link.classList.toggle('is-active', list.some((st) => st.isActive)));
  };
  sync();
  ScrollTrigger.addEventListener('refresh', sync);
}

// Headings: split into lines and slide each line up out of a mask.
export function splitHeadings(root = document) {
  root.querySelectorAll('[data-split]').forEach((el) => {
    if (REDUCED) return;
    const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'line' });
    gsap.from(split.lines, {
      yPercent: 110, duration: 0.8, ease: EASE, stagger: 0.12,
      scrollTrigger: { trigger: el, start: 'top 86%', once: true },
    });
  });
}

// Generic content: fade + rise, staggered in batches as they enter.
export function reveals() {
  if (REDUCED) return;
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 90%', once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.75, ease: EASE, stagger: 0.12, overwrite: true }),
  });
}

// Images: open the frame (clip-path) while the photo settles from a gentle zoom.
export function imageReveals(root = document) {
  root.querySelectorAll('[data-reveal-img]').forEach((el) => {
    if (REDUCED) return;
    const img = el.querySelector('img');
    const cs = getComputedStyle(el);
    const r = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].join(' ');
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    tl.fromTo(el, { clipPath: `inset(10% 6% 10% 6% round ${r})` }, { clipPath: `inset(0% 0% 0% 0% round ${r})`, duration: 1.1, ease: EASE_IO, clearProps: 'clipPath' });
    if (img) tl.fromTo(img, { scale: 1.16 }, { scale: 1, duration: 1.4, ease: EASE }, 0);
  });
}

// Numbers count up once when they enter: data-count="248" data-suffix=" m" data-prefix="AED ".
export function counters(root = document) {
  root.querySelectorAll('[data-count]').forEach((el) => {
    // the target is read as the count runs, so a value that arrives later from the database still lands right
    const end = () => parseFloat(el.dataset.count);
    const dec = () => (el.dataset.count.split('.')[1] || '').length;
    const pre = el.dataset.prefix || '';
    const suf = el.dataset.suffix || '';
    const fmt = (v) => pre + v.toFixed(dec()).replace(/\B(?=(\d{3})+(?!\d))/g, el.dataset.sep || '') + suf;
    if (REDUCED) { el.textContent = fmt(end()); el.dataset.counted = '1'; return; }
    const o = { p: 0 };
    el.textContent = fmt(0);
    gsap.to(o, { p: 1, duration: 1.6, ease: EASE, onUpdate: () => (el.textContent = fmt(o.p * end())), onComplete: () => { el.dataset.counted = '1'; }, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
  });
}

// SVG line drawing (stroke-dashoffset), scrubbed or once.
export function drawLines(svg, { scrub = false, trigger, start = 'top 75%', end = 'bottom 60%', stagger = 0.01 } = {}) {
  if (!svg) return;
  const paths = svg.querySelectorAll('[data-draw]');
  paths.forEach((p) => {
    const len = p.getTotalLength ? p.getTotalLength() : 1000;
    p.style.strokeDasharray = `${len}`;
    p.style.strokeDashoffset = REDUCED ? '0' : `${len}`;
  });
  if (REDUCED) return;
  gsap.to(paths, {
    strokeDashoffset: 0, ease: scrub ? 'none' : EASE_IO, duration: scrub ? 1 : 1.6, stagger,
    scrollTrigger: { trigger: trigger || svg, start, end, scrub: scrub ? 0.6 : false, once: !scrub },
  });
}

export function setYear() {
  document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
}

// Glass forms. With `send` (the dynamic page) the request is stored first and the form says
// whether it worked; without it the form only shows its confirmation.
export function conceptForms(send) {
  document.querySelectorAll('form[data-concept]').forEach((f) => {
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (f.dataset.busy || f.dataset.sent) return;
      const b = f.querySelector('button[type="submit"]');
      const done = f.querySelector('[data-done]');
      let ok = true;
      if (send) {
        f.dataset.busy = '1';
        if (b) b.disabled = true;
        ok = await send(f);
        delete f.dataset.busy;
        if (b) b.disabled = false;
      }
      if (done) {
        if (!done.dataset.okText) done.dataset.okText = done.textContent;
        done.textContent = ok ? done.dataset.okText : (done.dataset.error || 'That did not go through. Please try again.');
        done.classList.toggle('is-error', !ok);
        done.hidden = false;
        gsap.fromTo(done, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, ease: EASE });
      }
      if (!ok) return;
      f.dataset.sent = '1';
      if (b && b.classList.contains('btn')) {
        delete b.dataset.ready;
        b.textContent = 'Request sent';
        enhanceButtons(f);
        b.disabled = true;
      } else if (b) {
        b.disabled = true;
      }
    });
  });
}

export function initCommon({ nav, sections = [], themeLine, send } = {}) {
  const lenis = initLenis();
  initNav(nav, lenis);
  enhanceButtons();
  magnetic();
  cursorLabel();
  smoothAnchors(lenis);
  navBehaviour(nav, sections, { themeLine });
  splitHeadings();
  reveals();
  imageReveals();
  counters();
  conceptForms(send);
  setYear();
  window.addEventListener('load', () => ScrollTrigger.refresh());
  return lenis;
}
