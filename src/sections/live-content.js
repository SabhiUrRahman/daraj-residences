// Live content for the one-pager. The page ships with its content written in the HTML,
// then reads the current values from the database (residences, prices, amenities) and keeps
// listening, so a change saved in the admin shows here without a reload. If the database
// cannot be reached, the page keeps what it shipped with.
import { SUPABASE_URL, SUPABASE_KEY } from '../lib/supabase-config.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let dbPromise;
const getDb = () => {
  if (!dbPromise) {
    dbPromise = SUPABASE_URL && SUPABASE_KEY
      ? import('@supabase/supabase-js').then(({ createClient }) => createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } }))
      : Promise.resolve(null);
  }
  return dbPromise;
};

const onRequest = (p) => /request/i.test(p);
const cardPrice = (r) => (r.status === 'sold_out' ? 'Sold out' : onRequest(r.price) ? 'on request' : `from ${r.price}`);
const scanPrice = (r) => (r.status === 'sold_out' ? 'Sold out' : r.price);
const spaced = (levels) => levels.replace(/\s*–\s*/, ' – ');
const put = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };

/* ---------- residences: cards, night scan, nav dropdown, menu, viewing form ---------- */
function applyResidences(rows, { zones, refreshScan }) {
  const list = [...rows].sort((a, b) => a.sort - b.sort);
  const cards = $$('.res .scan__types button');
  const options = $$('#viewing select[name="type"] option');
  list.forEach((r, i) => {
    if (zones[i]) Object.assign(zones[i], { type: r.name, beds: r.beds, area: r.area, view: r.view, price: scanPrice(r), zone: r.zone_text });

    const c = cards[i];
    if (c) {
      put($('.rc__text .mono', c), r.levels);
      put($('.rc__text b', c), r.name);
      put($('.rc__text small', c), r.area);
      put($('.rc__text em', c), cardPrice(r));
      c.classList.toggle('is-few', r.status === 'few_left');
      c.classList.toggle('is-sold', r.status === 'sold_out');
      let tag = $('.rc__status', c);
      if (r.status === 'few_left' && !tag) {
        tag = document.createElement('span');
        tag.className = 'rc__status';
        tag.textContent = 'Few left';
        $('.rc__text .mono', c).after(tag);
      } else if (r.status !== 'few_left' && tag) tag.remove();
    }

    $$(`[data-select="${i}"]`).forEach((a) => {
      if (a.classList.contains('dd__link')) {
        put($('.mono', a), spaced(r.levels));
        put($('[data-dd-label]', a), r.name);
        put($('.dd__price', a), cardPrice(r));
      } else if (a.firstChild) {
        // mobile menu row: "1 Bedroom<span class="menu__meta"> · from AED 2.4M</span>"
        if (a.firstChild.nodeType === 3) a.firstChild.textContent = r.name;
        put($('.menu__meta', a), ` · ${cardPrice(r)}`);
      }
    });
  });
  // the viewing form lists the types in its own order
  options.forEach((o) => {
    const r = list.find((x) => x.id === o.dataset.id);
    if (r) { o.textContent = r.name; o.value = r.name; }
  });
  refreshScan();
}

/* ---------- prices and dates around the page ---------- */
function applySite(s) {
  $$('[data-site="hero_price"]').forEach((el) => put(el, s.hero_price));
  $$('[data-site="badge"]').forEach((el) => put(el, s.badge));
  $$('[data-site="handover"]').forEach((el) => put(el, s.handover));
  $$('[data-site="payment_plan"]').forEach((el) => put(el, s.payment_plan));
  $$('[data-site="from_price"]').forEach((el) => {
    if (el.dataset.count !== undefined) {
      const n = s.from_price.match(/[0-9.]+/);
      if (n) el.dataset.count = n[0];
      if (el.dataset.counted) put(el, s.from_price); // the counter already ran; otherwise it counts to the new value
    } else put(el, s.from_price);
  });
  const parts = s.payment_plan.split('/').map((x) => parseInt(x, 10));
  if (parts.length === 3 && parts.every((x) => x >= 0)) {
    $$('.own__seg').forEach((seg, i) => {
      seg.style.setProperty('--w', parts[i]);
      put($('b', seg), `${parts[i]}%`);
    });
  }
}

/* ---------- amenities: list rows and the caption under the photo ---------- */
function applyAmenities(rows) {
  const imgs = $$('.amen__preview img');
  rows.forEach((a) => {
    const b = $(`[data-amen="${a.id}"]`);
    if (b) {
      put($('b', b), a.name);
      const lv = $$('.mono', b).pop();
      put(lv, a.level);
    }
    const im = imgs[a.id];
    if (im) {
      im.dataset.capTitle = a.name;
      im.dataset.capText = a.caption;
      if (im.classList.contains('is-on')) {
        put($('[data-amen-title]'), a.name);
        put($('[data-amen-text]'), a.caption);
      }
    }
  });
}

/* ---------- start: read once, then listen ---------- */
export async function startLive({ zones, refreshScan }) {
  const db = await getDb();
  if (!db) return;
  const cache = { residences: [], amenities: [] };
  const upsert = (arr, row) => { const i = arr.findIndex((x) => x.id === row.id); if (i < 0) arr.push(row); else arr[i] = row; };
  try {
    const [res, site, amen] = await Promise.all([
      db.from('residences').select('*').order('sort'),
      db.from('site').select('*').eq('id', 1).maybeSingle(),
      db.from('amenities').select('*').order('sort'),
    ]);
    if (res.data?.length) { cache.residences = res.data; applyResidences(cache.residences, { zones, refreshScan }); }
    if (site.data) applySite(site.data);
    if (amen.data?.length) { cache.amenities = amen.data; applyAmenities(cache.amenities); }
  } catch { return; }

  db.channel('daraj-content')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'residences' }, ({ new: row }) => {
      upsert(cache.residences, row);
      applyResidences(cache.residences, { zones, refreshScan });
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'site' }, ({ new: row }) => applySite(row))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'amenities' }, ({ new: row }) => {
      upsert(cache.amenities, row);
      applyAmenities(cache.amenities);
    })
    .subscribe();
}

/* ---------- requests from the viewing and brochure forms ---------- */
const clean = (v) => { const s = String(v ?? '').trim(); return s ? s : null; };

// Returns true when the request is stored, false when it is not.
export async function sendLead(form) {
  const db = await getDb();
  if (!db) return false;
  const fd = new FormData(form);
  if (clean(fd.get('company'))) return true; // a filled hidden field means a bot: pretend it worked, store nothing
  const row = { kind: form.dataset.request, name: clean(fd.get('name')), phone: clean(fd.get('phone')), email: clean(fd.get('email')), residence: clean(fd.get('type')) };
  try {
    const { error } = await db.from('leads').insert(row);
    return !error;
  } catch {
    return false;
  }
}
