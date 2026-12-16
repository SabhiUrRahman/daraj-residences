// Nav: sliding hover highlight, morphing desktop dropdowns, full-screen mobile menu.
import { gsap } from 'gsap';
import { FINE, goTo } from './interact.js';

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const D = (s) => (REDUCED ? 0 : s);

export function initNav(nav, lenis) {
  if (!nav) return;
  highlight(nav);
  dropdowns(nav);
  mobileMenu(nav, lenis);
}

/* one pill slides under the hovered link */
function highlight(nav) {
  const links = nav.querySelector('.nav__links');
  if (!links || !FINE) return;
  const hl = document.createElement('span');
  hl.className = 'nav__hl';
  links.prepend(hl);
  links.classList.add('has-hl');
  let shown = false;
  links.querySelectorAll(':scope > a, .nav__trigger').forEach((a) => a.addEventListener('pointerenter', () => {
    const r = a.getBoundingClientRect(), p = links.getBoundingClientRect();
    const to = { x: r.left - p.left, width: r.width, opacity: 1, duration: D(0.45), ease: 'daraj' };
    if (!shown) { gsap.set(hl, { x: to.x, width: to.width }); shown = true; }
    gsap.to(hl, to);
  }));
  links.addEventListener('pointerleave', () => { shown = false; gsap.to(hl, { opacity: 0, duration: D(0.3), ease: 'daraj' }); });
}

/* desktop dropdowns: the panel morphs between menus instead of closing and reopening */
function dropdowns(nav) {
  const panel = nav.querySelector('[data-dd-panel]');
  if (!panel) return;
  const items = [...nav.querySelectorAll('[data-dd]')];
  const order = items.map((i) => i.dataset.dd);
  const contents = {};
  panel.querySelectorAll('[data-dd-content]').forEach((c) => { contents[c.dataset.ddContent] = c; });
  const trig = (k) => nav.querySelector(`[data-dd="${k}"] .nav__trigger`);
  let cur = null, tOpen = 0, tClose = 0;

  function place(k) {
    const c = contents[k];
    const w = c.offsetWidth, h = c.offsetHeight;
    const tr = trig(k).getBoundingClientRect(), nr = nav.getBoundingClientRect();
    let x = tr.left + tr.width / 2 - w / 2 - nr.left;
    x = Math.max(16 - nr.left, Math.min(x, window.innerWidth - nr.left - w - 16));
    return { width: w, height: h, x };
  }
  function open(k) {
    clearTimeout(tClose);
    if (cur === k) return;
    const prev = cur ? contents[cur] : null, c = contents[k];
    if (panel.hidden) { panel.hidden = false; gsap.set(Object.values(contents), { autoAlpha: 0 }); }
    const box = place(k);
    items.forEach((i) => i.querySelector('.nav__trigger').setAttribute('aria-expanded', String(i.dataset.dd === k)));
    Object.values(contents).forEach((x) => x.setAttribute('aria-hidden', String(x !== c)));
    nav.classList.add('dd-open');
    if (!prev) {
      gsap.killTweensOf(panel);
      gsap.set(panel, { width: box.width, height: box.height, x: box.x });
      gsap.fromTo(panel, { autoAlpha: 0, y: -10, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: D(0.5), ease: 'daraj' });
      gsap.set(c, { autoAlpha: 1, x: 0 });
      gsap.fromTo(c.querySelectorAll('[data-dd-item]'), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: D(0.6), ease: 'daraj', stagger: 0.1, delay: D(0.05) });
    } else {
      const dir = order.indexOf(k) > order.indexOf(cur) ? 1 : -1;
      gsap.to(panel, { ...box, duration: D(0.5), ease: 'darajInOut' });
      gsap.to(prev, { autoAlpha: 0, x: -40 * dir, duration: D(0.3), ease: 'daraj' });
      gsap.fromTo(c, { autoAlpha: 0, x: 40 * dir }, { autoAlpha: 1, x: 0, duration: D(0.5), ease: 'daraj', delay: D(0.08) });
      gsap.fromTo(c.querySelectorAll('[data-dd-item]'), { opacity: 0 }, { opacity: 1, duration: D(0.5), ease: 'daraj', stagger: 0.06, delay: D(0.1) });
    }
    cur = k;
  }
  function close(fast) {
    clearTimeout(tOpen);
    if (!cur) return;
    cur = null;
    items.forEach((i) => i.querySelector('.nav__trigger').setAttribute('aria-expanded', 'false'));
    nav.classList.remove('dd-open');
    gsap.to(panel, { autoAlpha: 0, y: -8, scale: 0.97, duration: D(fast ? 0.2 : 0.3), ease: 'daraj', onComplete: () => { if (!cur) panel.hidden = true; } });
  }

  items.forEach((it) => {
    const k = it.dataset.dd, btn = it.querySelector('.nav__trigger');
    it.addEventListener('pointerenter', () => {
      if (!FINE) return;
      clearTimeout(tClose); clearTimeout(tOpen);
      tOpen = setTimeout(() => open(k), cur ? 40 : 120); // hover intent
    });
    it.addEventListener('pointerleave', () => { if (!FINE) return; clearTimeout(tOpen); tClose = setTimeout(close, 250); });
    btn.addEventListener('click', () => (cur === k ? close(true) : open(k)));
    btn.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown') return;
      e.preventDefault(); open(k);
      setTimeout(() => contents[k].querySelector('a')?.focus(), 60);
    });
  });
  panel.addEventListener('pointerenter', () => clearTimeout(tClose));
  panel.addEventListener('pointerleave', () => { if (FINE) tClose = setTimeout(close, 250); });
  panel.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    if (a.dataset.select !== undefined) document.dispatchEvent(new CustomEvent('daraj:select', { detail: Number(a.dataset.select) }));
    close(true);
  });
  panel.addEventListener('keydown', (e) => {
    if (!cur || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const links = [...contents[cur].querySelectorAll('a')];
    const i = links.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    links[(i + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length].focus();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cur) { const t = trig(cur); close(true); t.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (cur && !nav.contains(e.target)) close(true); });
  window.addEventListener('scroll', () => { if (cur && nav.classList.contains('is-hidden')) close(true); }, { passive: true });
  window.addEventListener('resize', () => close(true));

  // residence rows swap the preview image
  panel.querySelectorAll('[data-dd-preview]').forEach((box) => {
    const imgs = [...box.querySelectorAll('img')];
    box.closest('[data-dd-content]').querySelectorAll('[data-pv]').forEach((a) => {
      const show = () => imgs.forEach((im, i) => im.classList.toggle('is-on', i === Number(a.dataset.pv)));
      a.addEventListener('pointerenter', show);
      a.addEventListener('focus', show);
    });
  });
}

/* full-screen menu for tablets and phones, built from the desktop nav */
function mobileMenu(nav, lenis) {
  const links = nav.querySelector('.nav__links');
  if (!links) return;
  const root = document.documentElement;
  const burger = document.createElement('button');
  burger.className = 'nav__burger';
  burger.setAttribute('aria-label', 'Open menu');
  burger.setAttribute('aria-expanded', 'false');
  burger.setAttribute('aria-controls', 'site-menu');
  burger.innerHTML = '<i></i><i></i>';
  nav.appendChild(burger);

  const menu = document.createElement('div');
  menu.className = 'menu';
  menu.id = 'site-menu';
  menu.hidden = true;
  menu.setAttribute('role', 'dialog');
  menu.setAttribute('aria-modal', 'true');
  menu.setAttribute('aria-label', 'Menu');
  let n = 0, list = '';
  const num = () => `<span class="mono">${String(++n).padStart(2, '0')}</span>`;
  [...links.children].forEach((el) => {
    if (el.matches('a')) {
      list += `<a class="menu__link" data-mi href="${el.getAttribute('href')}">${num()}${el.textContent.trim()}</a>`;
    } else if (el.matches('[data-dd]')) {
      const k = el.dataset.dd;
      const label = el.querySelector('[data-dd-name]')?.textContent.trim() || el.textContent.trim();
      const sub = [...nav.querySelectorAll(`[data-dd-content="${k}"] a`)].map((a) => {
        const t = (a.querySelector('[data-dd-label]') || a).textContent.trim();
        const sel = a.dataset.select !== undefined ? ` data-select="${a.dataset.select}"` : '';
        const price = a.querySelector('.dd__price')?.textContent.trim();
        return `<a href="${a.getAttribute('href')}"${sel}>${t}${price ? `<span class="menu__meta"> · ${price}</span>` : ''}</a>`;
      }).join('');
      list += `<div class="menu__group" data-mi><button class="menu__link" aria-expanded="false">${num()}${label}<span class="menu__plus" aria-hidden="true"></span></button><div class="menu__sub" hidden>${sub}</div></div>`;
    }
  });
  const cta = nav.querySelector('.nav__cta, .btn');
  const ctaHref = cta ? cta.getAttribute('href') : '#crown';
  // second button: the brochure when the page has one (there is no sales WhatsApp number in the concept)
  const second = document.getElementById('brochure') ? '<a class="btn btn--ghost" href="#brochure">Get the brochure</a>' : `<a class="btn btn--ghost" href="${ctaHref}">WhatsApp us</a>`;
  menu.innerHTML = `<nav class="menu__list" aria-label="Menu">${list}</nav>
    <div class="menu__foot" data-mi><a class="btn btn--ice" href="${ctaHref}">Book a viewing <span class="arr">→</span></a>${second}<p class="mono">Al Jaddaf Waterfront · Dubai</p></div>`;
  document.body.appendChild(menu);

  let isOpen = false;
  const origin = () => { const r = burger.getBoundingClientRect(); return `${r.left + r.width / 2}px ${r.top + r.height / 2}px`; };
  const big = () => `${Math.hypot(window.innerWidth, window.innerHeight)}px`;
  function open() {
    isOpen = true;
    menu.hidden = false;
    root.classList.add('menu-open');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Close menu');
    if (lenis) lenis.stop();
    const o = origin();
    gsap.fromTo(menu, { clipPath: `circle(0px at ${o})` }, { clipPath: `circle(${big()} at ${o})`, duration: D(0.8), ease: 'darajInOut' });
    gsap.fromTo(menu.querySelectorAll('[data-mi]'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: D(0.7), ease: 'daraj', stagger: 0.1, delay: D(0.25) });
    setTimeout(() => menu.querySelector('.menu__link')?.focus({ preventScroll: true }), REDUCED ? 0 : 400);
  }
  function close(after) {
    if (!isOpen) return;
    isOpen = false;
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Open menu');
    const o = origin();
    gsap.to(menu, {
      clipPath: `circle(0px at ${o})`, duration: D(0.6), ease: 'darajInOut',
      onComplete: () => {
        menu.hidden = true;
        root.classList.remove('menu-open');
        if (lenis) lenis.start();
        if (typeof after === 'function') after(); else burger.focus({ preventScroll: true });
      },
    });
  }
  burger.addEventListener('click', () => (isOpen ? close() : open()));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen) close(); });
  menu.querySelectorAll('.menu__group > button').forEach((b) => b.addEventListener('click', () => {
    const sub = b.nextElementSibling, on = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(on));
    if (on) {
      sub.hidden = false;
      gsap.fromTo(sub, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: D(0.5), ease: 'daraj' });
    } else {
      gsap.to(sub, { height: 0, opacity: 0, duration: D(0.35), ease: 'daraj', onComplete: () => { sub.hidden = true; } });
    }
  }));
  menu.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    const target = document.querySelector(a.getAttribute('href'));
    const sel = a.dataset.select;
    close(() => {
      if (sel !== undefined) document.dispatchEvent(new CustomEvent('daraj:select', { detail: Number(sel) }));
      if (target) goTo(target, lenis, { hash: a.getAttribute('href'), duration: 1.4 });
    });
  });
  // keep focus inside the open menu
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...menu.querySelectorAll('a, button')].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); burger.focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); burger.focus(); }
  });
  window.matchMedia('(min-width: 1025px)').addEventListener('change', (m) => { if (m.matches && isOpen) close(); });
}
