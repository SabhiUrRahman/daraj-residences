// Micro-interactions shared by every page: rolling button labels, arrow swaps,
// fill that grows from the side the cursor came in, magnetic pull, cursor label.
import { gsap } from 'gsap';

export const FINE = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const IN_OUT = (t) => (t < 0.5 ? 16 * t ** 5 : 1 - Math.pow(-2 * t + 2, 5) / 2);

// Go to an in-page target the way a link should: scroll there, put it in the address
// (so Back returns to where the reader was) and move keyboard focus to it, so the next
// Tab continues from the target instead of jumping back to the nav.
export function goTo(target, lenis, { hash, duration = 1.6, focus = true } = {}) {
  if (!target) return;
  if (hash && location.hash !== hash) history.pushState(null, '', hash);
  if (lenis) lenis.scrollTo(target, { duration, easing: IN_OUT });
  else target.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
  if (!focus) return;
  if (!target.hasAttribute('tabindex')) { target.setAttribute('tabindex', '-1'); target.dataset.anchorTarget = ''; }
  target.focus({ preventScroll: true });
}

const chars =(text, hidden) => {
  const row = document.createElement('span');
  row.className = 'btn__row';
  if (hidden) row.setAttribute('aria-hidden', 'true');
  [...text].forEach((c, i) => {
    const s = document.createElement('span');
    s.textContent = c;
    s.style.setProperty('--i', i);
    row.appendChild(s);
  });
  return row;
};

function doubleArrow(arr) {
  if (!arr || arr.dataset.ready) return;
  const t = arr.textContent.trim();
  arr.innerHTML = `<i>${t}</i><i aria-hidden="true">${t}</i>`;
  arr.dataset.ready = '1';
}

// Turn the label of every .btn into two rows of letters that roll on hover.
export function enhanceButtons(root = document) {
  root.querySelectorAll('.btn:not([data-ready])').forEach((btn) => {
    btn.dataset.ready = '1';
    const texts = [...btn.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
    if (texts.length) {
      const label = texts.map((n) => n.textContent).join('').trim();
      const roll = document.createElement('span');
      roll.className = 'btn__roll';
      roll.append(chars(label), chars(label, true));
      btn.insertBefore(roll, texts[0]);
      texts.forEach((n) => n.remove());
      if (!btn.getAttribute('aria-label') && btn.tagName !== 'INPUT') btn.setAttribute('aria-label', label);
    }
    doubleArrow(btn.querySelector('.arr'));
    // fill grows from the point where the cursor entered
    btn.addEventListener('pointerenter', (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--x', `${e.clientX - r.left}px`);
      btn.style.setProperty('--y', `${e.clientY - r.top}px`);
    });
    btn.addEventListener('pointerleave', (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--x', `${e.clientX - r.left}px`);
      btn.style.setProperty('--y', `${e.clientY - r.top}px`);
    });
  });
  // round prev / next buttons
  root.querySelectorAll('.spatial__arrow, .stack__arrow, [data-ibtn]').forEach((b) => {
    if (b.dataset.ready) return;
    b.dataset.ready = '1';
    b.classList.add('ibtn');
    const t = b.textContent.trim();
    b.style.setProperty('--d', t === '←' ? -1 : 1);
    b.innerHTML = `<span class="arr"><i>${t}</i><i aria-hidden="true">${t}</i></span>`;
  });
}

// Buttons lean towards the cursor (max 6 px), desktop only.
export function magnetic(root = document) {
  if (!FINE || REDUCED) return;
  root.querySelectorAll('.btn, .ibtn, [data-magnetic]').forEach((el) => {
    if (el.dataset.mag) return;
    el.dataset.mag = '1';
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      x(dx * 6); y(dy * 4);
    });
    el.addEventListener('pointerleave', () => { x(0); y(0); });
  });
}

// A small label follows the cursor over elements with data-cursor="View" etc.
export function cursorLabel() {
  if (!FINE || REDUCED) return;
  const c = document.createElement('div');
  c.className = 'cursor';
  c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  const x = gsap.quickTo(c, 'x', { duration: 0.45, ease: 'power3.out' });
  const y = gsap.quickTo(c, 'y', { duration: 0.45, ease: 'power3.out' });
  let on = null;
  window.addEventListener('pointermove', (e) => {
    x(e.clientX); y(e.clientY);
    const t = e.target.closest ? e.target.closest('[data-cursor]') : null;
    if (t !== on) {
      on = t;
      if (t) c.textContent = t.dataset.cursor;
      c.classList.toggle('is-on', !!t);
    }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { on = null; c.classList.remove('is-on'); });
}
