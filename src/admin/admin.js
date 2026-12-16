// Daraj admin: sign in, read the requests from the site, edit residences, prices and amenities.
// Everything the browser may do is checked again by the database (row level security in
// supabase/schema.sql); this page only decides what to show.
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY } from '../lib/supabase-config.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v; // text only: nothing a visitor typed is ever read as HTML
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  kids.flat().forEach((k) => k != null && n.append(k));
  return n;
};

const db = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;
const state = { leads: [], residences: [], site: null, amenities: [], filter: 'all', view: 'leads', fresh: new Set() };
const VIEWS = {
  leads: ['Viewing and brochure requests', 'Leads'],
  residences: ['The five types on the site', 'Residences'],
  site: ['Prices and dates around the page', 'Site details'],
  amenities: ['Level 61 and the podium', 'Amenities'],
};

/* ---------- screens ---------- */
const show = (id) => ['signin', 'app', 'notadmin'].forEach((x) => { $(`#${x}`).hidden = x !== id; });

async function boot() {
  if (!db) { show('signin'); signinMsg('The admin is not connected to its database yet.'); return; }
  const { data: { session } } = await db.auth.getSession();
  await enter(session);
  db.auth.onAuthStateChange((event, s) => { if (event === 'SIGNED_OUT' || event === 'SIGNED_IN') enter(s); });
}

let entered = null;
async function enter(session) {
  if (!session) { entered = null; stopLive(); show('signin'); return; }
  if (entered === session.user.id) return;
  const { data, error } = await db.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle();
  if (error || !data) { show('notadmin'); return; }
  entered = session.user.id;
  $('#who').textContent = `Signed in as ${session.user.email}`;
  show('app');
  await loadAll();
  startLive();
  route();
}

/* ---------- sign in / out ---------- */
const signinMsg = (t) => { const m = $('#signin-msg'); m.textContent = t; m.hidden = !t; };
$('#signin-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.currentTarget, b = $('button', f);
  const email = f.email.value.trim(), password = f.password.value;
  if (!email || !password) { signinMsg('Enter your email and password.'); return; }
  b.disabled = true; b.textContent = 'Signing in…'; signinMsg('');
  const { error } = await db.auth.signInWithPassword({ email, password });
  b.disabled = false; b.textContent = 'Sign in';
  if (error) signinMsg('That email and password do not match a Daraj admin.');
  else f.password.value = '';
});
const signOut = () => db.auth.signOut();
$('#signout').addEventListener('click', signOut);
$('#signout2').addEventListener('click', signOut);

/* ---------- data ---------- */
async function loadAll() {
  const [l, r, s, a] = await Promise.all([
    db.from('leads').select('*').order('created_at', { ascending: false }).limit(200),
    db.from('residences').select('*').order('sort'),
    db.from('site').select('*').eq('id', 1).maybeSingle(),
    db.from('amenities').select('*').order('sort'),
  ]);
  state.leads = l.data || []; state.residences = r.data || []; state.site = s.data; state.amenities = a.data || [];
  updateCount();
}

let channel = null;
function startLive() {
  stopLive();
  setLive('connecting');
  channel = db.channel('daraj-admin')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'leads' }, ({ new: row }) => {
      if (state.leads.some((x) => x.id === row.id)) return;
      state.leads.unshift(row); state.fresh.add(row.id); updateCount();
      if (state.view === 'leads') renderLeads();
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'leads' }, ({ new: row }) => {
      const i = state.leads.findIndex((x) => x.id === row.id); if (i >= 0) state.leads[i] = row;
      updateCount(); if (state.view === 'leads') renderLeads();
    })
    .subscribe((status) => setLive(status === 'SUBSCRIBED' ? 'live' : status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED' ? 'off' : 'connecting'));
}
function stopLive() { if (channel) { db.removeChannel(channel); channel = null; } }
function setLive(s) {
  const p = $('#live'); p.dataset.state = s;
  $('span', p).textContent = s === 'live' ? 'Live: new requests appear as they come in' : s === 'off' ? 'Offline: reload to see new requests' : 'Connecting…';
}
function updateCount() {
  const n = state.leads.filter((x) => x.status === 'new').length, c = $('#new-count');
  c.textContent = n; c.hidden = !n;
}

/* ---------- routing ---------- */
function route() {
  if (!entered) return;
  const v = (location.hash || '#leads').slice(1);
  state.view = VIEWS[v] ? v : 'leads';
  document.querySelectorAll('.side__nav a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.view === state.view));
  if (a11yFocus) $('#main').focus({ preventScroll: true });
  $('#view-eyebrow').textContent = VIEWS[state.view][0];
  $('#view-title').textContent = VIEWS[state.view][1];
  ({ leads: renderLeads, residences: renderResidences, site: renderSite, amenities: renderAmenities })[state.view]();
}
let a11yFocus = false;
window.addEventListener('hashchange', () => { a11yFocus = true; route(); });

/* ---------- leads ---------- */
const when = (iso) => {
  const d = new Date(iso), now = new Date();
  const t = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (d >= day) return `Today ${t}`;
  if (d >= new Date(day - 864e5)) return `Yesterday ${t}`;
  return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} ${t}`;
};

function renderLeads() {
  const L = state.leads;
  const counts = { all: L.length, new: L.filter((x) => x.status === 'new').length, viewing: L.filter((x) => x.kind === 'viewing').length, brochure: L.filter((x) => x.kind === 'brochure').length };
  const shown = L.filter((x) => state.filter === 'all' || (state.filter === 'new' ? x.status === 'new' : x.kind === state.filter));
  const filters = el('div', { class: 'filters', role: 'group', 'aria-label': 'Show' },
    [['all', 'All'], ['new', 'New'], ['viewing', 'Viewings'], ['brochure', 'Brochures']].map(([k, n]) =>
      el('button', { class: 'chip', type: 'button', 'aria-pressed': String(state.filter === k), onclick: () => { state.filter = k; renderLeads(); } }, n, el('span', { text: String(counts[k]) }))));

  const head = el('tr', {}, ['Received', 'Name', 'Contact', 'Request', 'Residence', 'Status', ''].map((h) => el('th', { scope: 'col', class: 'mono', text: h })));
  const rows = shown.map((x) => {
    const isNew = x.status === 'new';
    const contact = x.phone || x.email || '—';
    const tr = el('tr', { class: state.fresh.has(x.id) ? 'is-fresh' : null },
      el('td', { class: 'mono', text: when(x.created_at) }),
      el('td', { class: 'strong', text: x.name || '—' }),
      el('td', {}, x.phone && x.email ? [el('span', { text: x.phone }), el('br'), el('span', { text: x.email })] : contact),
      el('td', { text: x.kind === 'viewing' ? 'Viewing' : 'Brochure' }),
      el('td', { text: x.residence || '—' }),
      el('td', {}, el('span', { class: `status ${isNew ? 'status--new' : ''}`, text: isNew ? 'New' : 'Contacted' })),
      el('td', { class: 'act' }, el('button', {
        class: `abtn ${isNew ? 'abtn--ink' : 'abtn--quiet'}`, type: 'button',
        onclick: (e) => setLeadStatus(x, isNew ? 'contacted' : 'new', e.currentTarget),
      }, isNew ? 'Mark contacted' : 'Mark new')));
    return tr;
  });
  const table = el('div', { class: 'tablewrap' }, el('table', { class: 'tbl' }, el('thead', {}, head), el('tbody', {}, rows)));
  const empty = shown.length ? null : el('p', { class: 'empty', text: L.length ? 'Nothing here with this filter.' : 'No requests yet. When someone books a viewing or asks for the brochure on the site, it shows up here.' });
  $('#view').replaceChildren(filters, table, empty || '');
  state.fresh.clear();
}

async function setLeadStatus(x, status, btn) {
  btn.disabled = true;
  const { error } = await db.from('leads').update({ status }).eq('id', x.id);
  if (error) { btn.disabled = false; btn.textContent = 'Try again'; return; }
  x.status = status; updateCount(); renderLeads();
}

/* ---------- shared form bits ---------- */
const input = (name, value, attrs = {}) => el('input', { class: 'inp', name, value: value ?? '', autocomplete: 'off', ...attrs });
const saveBtn = () => el('button', { class: 'abtn abtn--quiet', type: 'submit', disabled: true }, 'Saved');
const dirty = (form, btn) => form.addEventListener('input', () => { btn.disabled = false; btn.className = 'abtn abtn--ink'; btn.textContent = 'Save'; msg(form, ''); });
const msg = (form, text, bad) => { let m = $('.rowmsg', form); if (!m) { m = el('p', { class: 'rowmsg', role: 'status' }); form.append(m); } m.textContent = text; m.classList.toggle('is-bad', !!bad); };
const plainError = (error) => (/check constraint|violates/i.test(error.message) ? 'One of the values is not in the expected form.' : /permission|policy/i.test(error.message) ? 'This account cannot change the site.' : 'Could not save. Try again.');

async function save(form, btn, table, match, values) {
  btn.disabled = true; btn.textContent = 'Saving…';
  const { data, error } = await db.from(table).update(values).match(match).select().maybeSingle();
  if (error || !data) { btn.disabled = false; btn.textContent = 'Save'; msg(form, error ? plainError(error) : 'Not saved: this account cannot change the site.', true); return null; }
  btn.className = 'abtn abtn--quiet'; btn.textContent = 'Saved';
  return data;
}

/* ---------- residences ---------- */
const STATUSES = [['available', 'Available'], ['few_left', 'Few left'], ['sold_out', 'Sold out']];
function renderResidences() {
  const intro = el('p', { class: 'intro', text: 'Levels, area, price and availability feed the night scan, the type cards, the nav and the menu. Save a row and the site updates straight away.' });
  const head = el('div', { class: 'grid-row grid-row--head grid-res' }, ['Type', 'Levels', 'Area', 'From', 'Availability', ''].map((h) => el('span', { class: 'mono', text: h })));
  const rows = state.residences.map((r) => {
    const btn = saveBtn();
    const seg = el('fieldset', { class: 'seg' }, el('legend', { class: 'sr-only', text: `Availability of ${r.name}` }),
      STATUSES.map(([v, n]) => el('label', {}, el('input', { type: 'radio', name: 'status', value: v, checked: r.status === v }), el('span', { text: n }))));
    const form = el('form', { class: 'grid-row grid-res', 'aria-label': r.name },
      el('b', { class: 'rowname', text: r.name }),
      el('label', {}, el('span', { class: 'sr-only', text: 'Levels' }), input('levels', r.levels, { maxlength: 20, required: true })),
      el('label', {}, el('span', { class: 'sr-only', text: 'Area' }), input('area', r.area, { maxlength: 30, required: true })),
      el('label', {}, el('span', { class: 'sr-only', text: 'From' }), input('price', r.price, { maxlength: 20, required: true })),
      seg, el('div', { class: 'act' }, btn));
    dirty(form, btn);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const v = { levels: form.levels.value.trim(), area: form.area.value.trim(), price: form.price.value.trim(), status: form.status.value };
      if (!v.levels || !v.area || !v.price) { msg(form, 'Levels, area and price cannot be empty.', true); return; }
      const row = await save(form, btn, 'residences', { id: r.id }, v);
      if (row) Object.assign(r, row);
    });
    return form;
  });
  $('#view').replaceChildren(intro, el('div', { class: 'gridtable' }, head, rows));
}

/* ---------- site details ---------- */
function renderSite() {
  const s = state.site;
  if (!s) { $('#view').replaceChildren(el('p', { class: 'empty', text: 'No site details found.' })); return; }
  const btn = el('button', { class: 'abtn abtn--quiet', type: 'submit', disabled: true }, 'Saved');
  const field = (name, label, help, attrs) => el('label', { class: 'fld' }, el('span', { class: 'mono', text: label }), input(name, s[name], attrs), el('small', { text: help }));
  const stamp = el('span', { class: 'stamp', text: `Last saved ${when(s.updated_at)}` });
  const form = el('form', { class: 'siteform' },
    el('p', { class: 'intro', text: 'These show in the hero card, the Ownership section and the footer.' }),
    el('div', { class: 'fields' },
      field('hero_price', 'Hero price', 'Residence 3402 in the first screen', { maxlength: 24, required: true }),
      field('from_price', 'Starting price', 'Ownership tile and footer, in the form AED 2.4M', { pattern: 'AED [0-9]+(\\.[0-9])?M', required: true }),
      field('payment_plan', 'Payment plan', 'Booking / construction / handover in percent, like 20 / 40 / 40', { pattern: '[0-9]{1,2} / [0-9]{1,2} / [0-9]{1,2}', required: true }),
      field('handover', 'Handover', 'Ownership facts, plan and footer', { maxlength: 20, required: true }),
      field('badge', 'Photo badge', 'On the Ownership photo', { maxlength: 40, required: true })),
    el('div', { class: 'actions' }, btn, stamp));
  dirty(form, btn);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const v = Object.fromEntries(['hero_price', 'from_price', 'payment_plan', 'handover', 'badge'].map((k) => [k, form[k].value.trim()]));
    const row = await save(form, btn, 'site', { id: 1 }, v);
    if (row) { state.site = row; stamp.textContent = `Last saved ${when(row.updated_at)}`; }
  });
  $('#view').replaceChildren(form);
}

/* ---------- amenities ---------- */
function renderAmenities() {
  const intro = el('p', { class: 'intro', text: 'The list in the Amenities section and the caption under its photo.' });
  const head = el('div', { class: 'grid-row grid-row--head grid-amen' }, ['Name', 'Level', 'Caption', ''].map((h) => el('span', { class: 'mono', text: h })));
  const rows = state.amenities.map((a) => {
    const btn = saveBtn();
    const form = el('form', { class: 'grid-row grid-amen', 'aria-label': a.name },
      el('label', {}, el('span', { class: 'sr-only', text: 'Name' }), input('name', a.name, { maxlength: 40, required: true })),
      el('label', {}, el('span', { class: 'sr-only', text: 'Level' }), input('level', a.level, { maxlength: 6, required: true })),
      el('label', {}, el('span', { class: 'sr-only', text: 'Caption' }), input('caption', a.caption, { maxlength: 90, required: true })),
      el('div', { class: 'act' }, btn));
    dirty(form, btn);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = form.elements; // form.name would be the form's own name, not the field
      const v = { name: f.namedItem('name').value.trim(), level: f.namedItem('level').value.trim(), caption: f.namedItem('caption').value.trim() };
      if (!v.name || !v.level || !v.caption) { msg(form, 'Name, level and caption cannot be empty.', true); return; }
      const row = await save(form, btn, 'amenities', { id: a.id }, v);
      if (row) Object.assign(a, row);
    });
    return form;
  });
  $('#view').replaceChildren(intro, el('div', { class: 'gridtable' }, head, rows));
}

boot();
