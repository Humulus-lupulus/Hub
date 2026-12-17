import { createStore, isConfigured, uid, mergeSettings } from './store.js';
import { CONFIG } from './config.js';

/* ═════════════ basics ═════════════ */
const $root = document.getElementById('root');
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const TODAY = () => iso(today0());
const monday = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return addDays(x, -((x.getDay() + 6) % 7)); };
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYNAME = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONFULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const between = (a, b) => Math.round((pISO(b) - pISO(a)) / 864e5);
const nowHM = () => { const n = new Date(); return pad(n.getHours()) + ':' + pad(n.getMinutes()); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = t => { if (!t) return ''; let [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return m ? `${h}:${pad(m)}${ap}` : `${h}${ap}`; };
const fmtDay = s => { const n = between(TODAY(), s), d = pISO(s);
  if (n === 0) return 'Today'; if (n === 1) return 'Tomorrow'; if (n === -1) return 'Yesterday';
  if (n > 1 && n < 7) return DOW[d.getDay()];
  return `${DOW[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`; };
const wide = () => matchMedia('(min-width: 900px)').matches;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const ic = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = {
  home: ic('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'),
  cal: ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  folder: ic('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
  review: ic('<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'),
  user: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'),
  mic: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>'),
  bell: ic('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>'),
  check: ic('<path d="M5 12l5 5 9-10"/>'),
  left: ic('<path d="M15 6l-6 6 6 6"/>'), right: ic('<path d="M9 6l6 6-6 6"/>'),
  up: ic('<path d="M6 15l6-6 6 6"/>'), down: ic('<path d="M6 9l6 6 6-6"/>'),
  x: ic('<path d="M6 6l12 12M18 6L6 18"/>'),
  day: ic('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  week: ic('<path d="M4 12h12M11 6l6 6-6 6M20 5v14"/>'),
  image: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 8"/>'),
  work: ic('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2"/>'),
  body: ic('<path d="M3 12h4l2-4 4 8 2-4h6"/>'),
  family: ic('<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5M15 15c3 0 6 1.5 6 5"/>'),
  self: ic('<path d="M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>'),
  cart: ic('<circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/><path d="M2.5 4H5l2.3 10.8a2 2 0 0 0 2 1.6h7.1a2 2 0 0 0 2-1.6L20.5 8H6"/>'),
  clock: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  dinner: ic('<path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M17 3c-2 0-3 2.5-3 6s1 4 3 4v8"/>'),
  flask: ic('<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7 15h10"/>'),
  dreams: ic('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>')
};
const CATS = {
  family: ['Family', I.family, '#d9487a'], dinner: ["What's for dinner", I.dinner, '#e0892f'], lab: ['Lab', I.flask, '#2a9aa8'],
  work: ['Work', I.work, '#4f6fd6'], appt: ['Appointments', I.cal, '#8a74e0'], errand: ['Errands', I.cart, '#3fa772'],
  home: ['Home', I.home, '#b07a3c'], me: ['Me', I.self, '#c25fb5']
};
const CAT_WORDS = {
  dinner: /\b(dinner|supper|crock ?pot|leftovers|meal)\b/i,
  family: /\b(pick ?up|drop ?off|school|daycare|audrey|alice|kids?|twins|mandy|practice|bus|recital|party)\b/i,
  lab: /\b(lab|plates?|media|lyophilizer|bioreactor|autoclave|defen[cs]e|thesis|chris|seminar|yeast|culture)\b/i,
  work: /\b(paralegal|court|client|filing|deposition|attorney|law ?office|work)\b/i,
  appt: /\b(dentist|doctor|dr\.?|appointment|appt|vet|haircut)\b/i,
  errand: /\b(store|grocer\w*|pharmacy|target|walmart|costco|gas|post office|bank|return)\b/i,
  home: /\b(laundry|dishes|clean|trash|bills?|yard)\b/i };
const guessCat = t => { for (const [k, re] of Object.entries(CAT_WORDS)) if (re.test(t)) return k; return ''; };
const catOf = e => CATS[e.cat] || null;
const catDot = e => { const c = catOf(e); return c ? `<span class="cdot" style="--c:${c[2]}" title="${c[0]}">${c[1]}</span>` : ''; };
const MOODS = [['work', 'Work', I.work], ['body', 'Body', I.body], ['family', 'Family', I.family], ['self', 'Self', I.self], ['home', 'Home', I.home], ['dreams', 'Dreams', I.dreams]];
const RATE = ['not yet', 'rough', 'okay', 'good', 'great'];
const STATUS = { todo: 'Not started', doing: 'In progress', done: 'Done' };
const THEMES = {
  sky: ['#78cfe6', '#a8e2f1', '#fff5dc', '#f7c4da', '#a99cf0'],
  sunset: ['#f7a58f', '#fbc9a0', '#fff1d6', '#f4b6cf', '#9b8ae6'],
  mint: ['#8edbc6', '#bfeedd', '#fbf8e6', '#c9e6f7', '#9fb7f0'],
  lavender: ['#b7a8f2', '#d8cdf7', '#fff4ec', '#f9cddd', '#8ec6ea'],
  dusk: ['#3a2e4a', '#6b4b63', '#c48469', '#e9ae78', '#f4d29e'],
  forest: ['#7da469', '#b7d199', '#f4edd3', '#e7c38d', '#c88b5c'],
  bright: ['#ff4f8b', '#ff9f43', '#ffe14d', '#3ddc97', '#4d7cff'],
  library: ['#2a201a', '#55402f', '#8a6845', '#b8925a', '#dcc59c'],
  ocean: ['#1f6f9b', '#3fa3c8', '#a9e0ea', '#f3efe3', '#f5c79b']
};
// Looks change the colors and fonts of the whole hub. [name, blurb, banner, bg, card, accent, ink, google fonts]
const LOOKS = {
  classic: ['Classic', 'Clean and bright', 'sky', '#f5f6f7', '#ffffff', '#4fb7c4', '#22262d', ''],
  pastel: ['Soft pastel', 'Lavender and pink', 'lavender', '#f9f5ff', '#fffdfe', '#a88be6', '#2f2742', 'Fraunces:opsz,wght@9..144,400;9..144,600&family=Nunito:wght@400;500;600;700'],
  cozy: ['Cozy dark', 'Warm, easy at night', 'dusk', '#1b1922', '#2a2733', '#f0a86a', '#f2ede6', ''],
  forest: ['Nature', 'Moss, paper, sunrise', 'forest', '#f2f0e6', '#fbfaf3', '#5e9a59', '#23301f', 'Fraunces:opsz,wght@9..144,400;9..144,600'],
  bold: ['Bold and bright', 'Loud colors, big type', 'bright', '#fff8ec', '#ffffff', '#ff4f8b', '#151318', 'DM+Serif+Display&family=DM+Sans:wght@400;500;600;700'],
  academia: ['Dark academia', 'Old library, candlelight', 'library', '#1d1814', '#2a221c', '#b8925a', '#eee3d0', 'Cormorant+Garamond:wght@500;600;700&family=EB+Garamond:wght@400;500;600'],
  ocean: ['Ocean', 'Calm blues and sand', 'ocean', '#eef5f9', '#fbfdfe', '#2b8fc4', '#10283a', '']
};
const fontsLoaded = new Set();
function loadFonts(spec) {
  if (!spec || fontsLoaded.has(spec)) return; fontsLoaded.add(spec);
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${spec}&display=swap`; document.head.appendChild(l);
}
function applyLook() {
  const k = LOOKS[st().look] ? st().look : 'classic', L = LOOKS[k], h = document.documentElement;
  if (h.dataset.look !== k) { if (k === 'classic') delete h.dataset.look; else h.dataset.look = k; }
  loadFonts(L[7]);
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = L[3];
}
const SECTION_NAMES = { today: 'Today and countdown', next: 'Next up', calendar: 'Month calendar', dump: 'Brain dump', focus: 'Focus timer', todos: 'To-dos', groceries: 'Groceries', checkins: 'Check-ins', mirror: 'Mirror time', projects: 'Projects' };
const REPEAT = { '': "Doesn't repeat", daily: 'Every day', weekdays: 'Weekdays (Mon–Fri)', weekly: 'Every week' };
const COLORS = ['#4fb7c4', '#c23a6c', '#8f7ee8', '#e8954a', '#3fa772', '#5b8def', '#7c828b'];
const TABS = [['today', 'Today', I.home, 'Dashboard'], ['week', 'Week', I.cal, 'Planner'], ['shop', 'Shop', I.cart, 'Groceries'], ['projects', 'Projects', I.folder, 'Projects'], ['review', 'Review', I.review, 'Weekly review'], ['me', 'Me', I.user, 'Me']];

/* ═════════════ state ═════════════ */
let store = null, S = null;
const U = {
  tab: 'today', weekOff: 0, monOff: 0, selDay: null, todo: 'today', pf: 'all', affIdx: Math.floor(Math.random() * 50),
  modal: null, armed: null, user: undefined, authMode: 'in', authErr: '', authBusy: false, dirty: false,
  push: { state: 'unknown' }, listening: false, importOpen: false, agCat: '', agStart: null, agEnd: 60, agScroll: null, agFocus: null
};
const fromHash = () => { const h = location.hash.slice(1); if (TABS.some(t => t[0] === h) || h === 'agenda') U.tab = h; };
fromHash();

let toastT;
function toast(m) { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
window.addEventListener('hub-error', e => toast(/permission/i.test(e.detail) ? 'Not allowed: check your Firestore rules' : "Couldn't save just now"));

/* ═════════════ helpers over data ═════════════ */
const st = () => S.settings;
const projects = () => S.projects.slice().sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name));
const proj = id => S.projects.find(p => p.id === id);
const isLate = t => t.status !== 'done' && t.date && t.date < TODAY();
const overdue = () => S.tasks.filter(isLate);
function occursOn(e, d) {
  if (!e.repeat) return e.date === d;
  if (!e.date || d < e.date) return false;
  const dow = pISO(d).getDay();
  if (e.repeat === 'daily') return true;
  if (e.repeat === 'weekdays') return dow >= 1 && dow <= 5;
  if (e.repeat === 'weekly') return dow === pISO(e.date).getDay();
  return false;
}
const doneOn = (e, d) => (e.doneOn || []).includes(d);
const eventsOn = d => S.events.filter(e => occursOn(e, d)).map(e => e.date === d ? e : { ...e, date: d })
  .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
const tasksOn = d => S.tasks.filter(t => t.date === d);
const dayDoc = d => S.days[d] || {};
const countdown = () => st().countdownDate ? between(TODAY(), st().countdownDate) : null;
function bannerBg() {
  const s = st();
  if (s.theme === 'photo' && s.bannerImage) return `background-image:url('${s.bannerImage}')`;
  const c = THEMES[s.theme] || THEMES.sky;
  return `background-image:linear-gradient(100deg,${c[0]},${c[1]} 28%,${c[2]} 50%,${c[3]} 72%,${c[4]})`;
}
// The next few things coming up, soonest first. Timed items today come before all-day ones.
function upcoming(n) {
  const now = nowHM(), td = today0(), out = [];
  for (let i = 0; i < 60 && out.length < n; i++) {
    const d = iso(addDays(td, i));
    let L = eventsOn(d).filter(e => !doneOn(e, d) && (i > 0 || !e.time || (e.end || e.time) >= now));
    if (i === 0) L = L.filter(e => e.time).concat(L.filter(e => !e.time));
    out.push(...L);
  }
  return out.slice(0, n);
}
const nextUp = () => upcoming(1)[0];
const minsUntil = e => { if (!e.time) return null; const [h, m] = e.time.split(':').map(Number), n = new Date();
  return Math.round((pISO(e.date).setHours(h, m, 0, 0) - n.getTime()) / 60000); };
function whenLabel(e) {
  const t = TODAY();
  if (e.date === t && e.time) {
    const mins = minsUntil(e);
    if (mins <= 0) return 'now';
    if (mins < 60) return `in ${mins} min`;
    return `in ${Math.floor(mins / 60)}h${mins % 60 ? ' ' + (mins % 60) + 'm' : ''}`;
  }
  const n = between(t, e.date); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;
}

/* quick-add parser: dates, times, #tags */
function parseQuick(text) {
  let notes = '', repeat = '', guessed = false;
  const cut = text.indexOf('//'); if (cut >= 0) { notes = text.slice(cut + 2).trim(); text = text.slice(0, cut); }
  let t = ' ' + text + ' ', date = null, time = null, project = null; const td = today0();
  const DOW3 = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  t = t.replace(/\s(?:every\s?day|daily)(?=\s)/i, () => { repeat = 'daily'; return ' '; });
  if (!repeat) t = t.replace(/\s(?:every\s)?weekdays?(?=\s)/i, () => { repeat = 'weekdays'; return ' '; });
  if (!repeat) t = t.replace(/\s(?:every\s)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues|tue|wed|thurs|thur|thu|fri|sat)s?(?=\s)/i, (m, w) => {
    if (!/every/i.test(m) && !/days?$/i.test(m.trim())) return m; // plain "fri" is a date, handled below
    repeat = 'weekly'; date = iso(addDays(td, (DOW3.indexOf(w.slice(0, 3).toLowerCase()) - td.getDay() + 7) % 7)); return ' '; });
  if (!repeat) t = t.replace(/\s(?:every\sweek|weekly)(?=\s)/i, () => { repeat = 'weekly'; return ' '; });
  // "in 20 min", "in 2 hours", "in an hour"
  t = t.replace(/\sin\s(an?|\d{1,3})\s?(m|min|mins|minutes?|h|hr|hrs|hours?)(?=\s)/i, (m, n, u) => {
    const k = /^an?$/i.test(n) ? 1 : +n, mins = /^h/i.test(u) ? k * 60 : k, x = new Date(Date.now() + mins * 60000);
    time = pad(x.getHours()) + ':' + pad(x.getMinutes()); date = iso(x); return ' '; });
  if (!time) t = t.replace(/\s(?:at\s)?noon(?=\s)/i, () => { time = '12:00'; return ' '; });
  t = t.replace(/\s#([\w-]+)/g, (m, tag) => { const p = S.projects.find(p => (p.tag || '').toLowerCase() === tag.toLowerCase()); if (p) { project = p.id; return ' '; } return m; });
  t = t.replace(/\s(?:at\s)?(\d{1,2})(?::(\d{2}))?\s?(am|pm)(?=\s)/i, (m, h, mi, ap) => { h = +h % 12; if (ap.toLowerCase() === 'pm') h += 12; time = pad(h) + ':' + (mi || '00'); return ' '; });
  // no am/pm: 1–6 means afternoon, 7–11 means morning, 13–23 is a 24-hour time
  const guess = (h, mi, lead0) => { h = +h; if (!lead0 && h >= 1 && h <= 6) h += 12; guessed = !lead0 && h >= 7 && h <= 11; return pad(h) + ':' + mi; };
  if (!time) t = t.replace(/\s(?:at\s)?([01]?\d|2[0-3]):([0-5]\d)(?=\s)/, (m, h, mi) => { time = guess(h, mi, h.length === 2 && h[0] === '0'); return ' '; });
  // "at 1245", "at 245" (no colon)
  if (!time) t = t.replace(/\s(?:at|@)\s?(\d{1,2})([0-5]\d)\s?(am|pm)?(?=\s)/i, (m, h, mi, ap) => {
    if (+h > 23) return m;
    if (ap) { let hh = +h % 12; if (ap.toLowerCase() === 'pm') hh += 12; time = pad(hh) + ':' + mi; } else time = guess(h, mi, h.length === 2 && h[0] === '0');
    return ' '; });
  if (!time) t = t.replace(/\sat\s(1[0-2]|[1-9])(?=\s)/i, (m, h) => { time = guess(h, '00', false); return ' '; });
  t = t.replace(/\s(today|tonight|tomorrow|tmrw|tmr)(?=\s)/i, (m, w) => { date = iso(/^to(d|n)/i.test(w) ? td : addDays(td, 1)); return ' '; });
  if (!date) t = t.replace(/\s(?:on\s|next\s)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues|tue|wed|thurs|thur|thu|fri|sat)(?=\s)/i, (m, w) => {
    const idx = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(w.slice(0, 3).toLowerCase()); date = iso(addDays(td, (idx - td.getDay() + 7) % 7)); return ' '; });
  if (!date) t = t.replace(/\s(?:on\s)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s(\d{1,2})(?=\s)/i, (m, mo, d) => {
    let x = new Date(td.getFullYear(), MON.map(s => s.toLowerCase()).indexOf(mo.toLowerCase()), +d); if (x < td) x.setFullYear(x.getFullYear() + 1); date = iso(x); return ' '; });
  if (!date) t = t.replace(/\s(?:on\s)?(\d{1,2})\/(\d{1,2})(?=\s)/, (m, mo, d) => {
    let x = new Date(td.getFullYear(), +mo - 1, +d); if (x < td) x.setFullYear(x.getFullYear() + 1); date = iso(x); return ' '; });
  // "at 9" typed at 3pm today most likely means 9 tonight
  if (time && guessed && (!date || date === iso(td)) && time < nowHM()) time = pad(+time.slice(0, 2) + 12) + time.slice(2);
  return { title: t.replace(/\s+/g, ' ').trim(), date, time, project, notes, repeat };
}

/* ═════════════ rendering ═════════════ */
function busy() { const a = document.activeElement; return a && $root.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); }
function requestRender() { if (busy()) { U.dirty = true; return; } render(); }
$root.addEventListener('focusout', () => setTimeout(() => { if (U.dirty && !busy()) { U.dirty = false; render(); } }, 0));

function render() {
  U.dirty = false;
  if (U.user === undefined || (U.user && !S?.ready)) { $root.innerHTML = `<div class="boot"><span class="dot"></span>Loading your hub…</div>`; return; }
  if (U.user === null) { $root.innerHTML = authView(); return; }
  document.title = st().title;
  applyLook();
  const views = { agenda: agendaView, today: todayView, week: weekView, shop: shopView, projects: projectsView, review: reviewView, me: meView };
  $root.innerHTML = `<div class="app"><div class="wrap">${header()}${views[U.tab]()}</div>${bnav()}</div>${modal()}`;
  syncBadge();
  if (U.agScroll) { const el = document.getElementById('ag-' + U.agScroll); U.agScroll = null; if (el) el.scrollIntoView({ block: 'start' }); }
  if (U.refocus) { const el = document.getElementById(U.refocus); U.refocus = null; if (el) el.focus(); }
  if (U.modal && !U.modal.focused) { U.modal.focused = true; const i = $root.querySelector('.modal input:not([type=hidden]), .modal textarea'); if (i && wide()) i.focus(); }
}
function syncBadge() {
  const el = document.getElementById('sync'); if (!el || !store) return;
  const s = store.status();
  el.className = 'sync ' + s;
  el.innerHTML = '<b></b>' + ({ synced: 'Synced', saving: 'Saving…', offline: 'Offline · saved on this device', local: 'This device only' }[s] || '');
}

function header() {
  return `<header class="top">
    <div class="logo"><i></i>${esc(st().title)}</div>
    <nav class="tabs" aria-label="Sections">${TABS.map(([k, , , wl]) => `<button class="${U.tab === k ? 'on' : ''}" data-a="tab" data-k="${k}">${wl}</button>`).join('')}</nav>
    <div id="sync" class="sync"></div>
    <button class="round" data-a="tab" data-k="me" aria-label="Reminders and settings">${I.bell}${U.push.state === 'on' ? '' : '<span class="badge"></span>'}</button>
  </header>
  ${store.mode === 'local' ? `<div class="localbar">Setup isn't finished, so everything is saved on this device only. Follow the setup guide to turn on sync and reminders.</div>` : ''}`;
}
function bnav() {
  return `<nav class="bnav" aria-label="Main">${TABS.map(([k, l, icon]) => `<button class="${U.tab === k ? 'on' : ''}" data-a="tab" data-k="${k}">${icon}${l}</button>`).join('')}</nav>`;
}

/* ─── auth ─── */
function authView() {
  const m = U.authMode;
  return `<div class="auth"><form class="box" data-f="auth">
    <div class="banner" style="${bannerBg()}"></div>
    <h1>${m === 'up' ? 'Create your account' : m === 'reset' ? 'Reset password' : 'Welcome back'}</h1>
    <p>${m === 'up' ? 'One account keeps your phone and laptop in sync.' : m === 'reset' ? "We'll email you a link to set a new password." : "Sign in to your hub."}</p>
    <div class="field"><label for="em">Email</label><input id="em" name="email" type="email" autocomplete="email" required></div>
    ${m !== 'reset' ? `<div class="field"><label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="${m === 'up' ? 'new-password' : 'current-password'}" minlength="6" required></div>` : ''}
    ${U.authErr ? `<div class="err">${esc(U.authErr)}</div>` : ''}
    <button class="btn pri" style="width:100%" ${U.authBusy ? 'disabled' : ''}>${m === 'up' ? 'Create account' : m === 'reset' ? 'Send reset link' : 'Sign in'}</button>
    <div class="alt">
      ${m === 'in' ? `<button type="button" class="link" data-a="authmode" data-k="up">Create account</button><button type="button" class="link" data-a="authmode" data-k="reset">Forgot password?</button>`
      : `<button type="button" class="link" data-a="authmode" data-k="in">Back to sign in</button>`}
    </div>
  </form></div>`;
}

/* ─── sections ─── */
function secToday() {
  const t = TODAY(), d = today0(), cd = countdown();
  const due = S.tasks.filter(x => x.date === t && x.status !== 'done').length, od = overdue().length;
  return `<div class="card today">
    <div class="row1"><div class="dayname">${DAYNAME[d.getDay()]}</div><div class="dateline">${MON[d.getMonth()]} ${d.getDate()}</div></div>
    <div class="stats">
      <div><b>${due}</b><small>Due today</small></div>
      <div><b class="${od ? 'red' : ''}">${od}</b><small>Overdue</small></div>
      <div title="${esc(st().countdownLabel)}"><b>${cd === null ? '–' : cd < 0 ? '✓' : cd}</b><small>${cd !== null && cd >= 0 ? 'Days to ' : ''}${esc(st().countdownLabel || 'Countdown')}</small></div>
    </div></div>`;
}
function cdClass(e) { const m = minsUntil(e); return m === null || e.date !== TODAY() ? '' : m <= 0 ? 'now' : m <= 15 ? 'soon' : ''; }
function secNext() {
  const [e, then] = upcoming(2);
  if (!e) return `<div class="card next"><div style="flex:1"><div class="lbl">Next up</div><div class="sub" style="margin-top:3px">Nothing scheduled. Type a time in the box below, like <i>2pm leave for pickup</i>.</div></div></div>`;
  const when = `${e.date === TODAY() ? '' : fmtDay(e.date) + ' · '}${e.time ? fmtTime(e.time) + (e.end ? ' – ' + fmtTime(e.end) : '') : 'All day'}${e.repeat ? ' · ' + REPEAT[e.repeat].toLowerCase().replace(/ \(.*\)/, '') : ''}`;
  const cc = catOf(e);
  return `<div class="card next big ${cdClass(e)}" id="nextcard" ${cc ? `style="--c:${cc[2]}"` : ''}>
    <button class="nb" data-a="editEv" data-id="${e.id}">
      <div class="lbl">${cc ? `<span class="cdot" style="--c:${cc[2]}">${cc[1]}</span>${esc(cc[0])} · ` : ''}Next up</div>
      <div class="cd" data-cd="${e.date}|${e.time || ''}">${whenLabel(e)}</div>
      <div class="ttl">${esc(e.title)}</div>
      <div class="sub">${when}</div>
      ${e.notes ? `<div class="nnotes">${esc(e.notes)}</div>` : ''}
      ${then ? `<div class="then">Then: ${then.time && then.date === TODAY() ? fmtTime(then.time) : then.date === TODAY() ? 'today' : fmtDay(then.date) + (then.time ? ' ' + fmtTime(then.time) : '')} · ${esc(then.title)}</div>` : ''}
    </button>
    <button class="btn sm nd" data-a="evDone" data-id="${e.id}" data-d="${e.date}" aria-label="Done with ${esc(e.title)}">${I.check}Done</button>
  </div>`;
}
// keep the countdown ticking without redrawing the whole screen (so typing isn't interrupted)
setInterval(() => {
  const el = document.querySelector('#nextcard .cd'); if (!el || !S) return;
  const [d, time] = el.dataset.cd.split('|'), e = { date: d, time };
  if (time && d === TODAY() && minsUntil(e) < -1 && !U.modal && !busy()) { render(); return; } // it's passed: move on to the next one
  el.textContent = whenLabel(e);
  const card = document.getElementById('nextcard'); card.classList.remove('now', 'soon'); const c = cdClass(e); if (c) card.classList.add(c);
}, 15000);
function secQuick() {
  const sr = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
  return `<div><form class="quick" data-f="quick">
    <label for="qa" class="sr">Add a task</label>
    <input id="qa" name="q" autocomplete="off" enterkeyhint="done" placeholder="2pm leave for pickup · draft slides fri">
    <span class="kbd">⌘K</span>
    ${sr ? `<button type="button" class="mic ${U.listening ? 'on' : ''}" data-a="mic" aria-label="Dictate">${I.mic}</button>` : ''}
    <button class="go" aria-label="Add">${I.plus}</button>
  </form>
  <div class="hint">Add a time (<code>2pm</code>, <code>at 2:45</code>, <code>in 20 min</code>) to put it on the countdown. <code>// note</code> adds a note, <code>every weekday</code> repeats it. <span class="wide-only">Use <code>fri</code> or <code>dec 3</code> for a date and <code>#tag</code> for a project.</span></div></div>`;
}
function secDump() {
  const L = (S.dump || []).slice().sort((a, b) => (b.created || '').localeCompare(a.created || ''));
  return `<section class="card flush" id="dump">
    <div class="h"><span class="t">Brain dump</span><span class="s">no times, just get it out</span></div>
    <form class="quick dumpq" data-f="dump"><label for="dq" class="sr">Brain dump</label>
      <input id="dq" name="d" autocomplete="off" enterkeyhint="done" placeholder="Whatever's on your mind…">
      <button class="go" aria-label="Save note">${I.plus}</button></form>
    <div class="list">${L.length ? L.map(x => `<div class="task dumprow">
      <button class="body" data-a="dumpMove" data-id="${x.id}"><span class="tt">${esc(x.text)}</span></button>
      <span class="acts"><button class="mvbtn" data-a="dumpMove" data-id="${x.id}" aria-label="Move to…" title="Move to…">${I.right}Move</button><button data-a="dumpDel" data-id="${x.id}" aria-label="Delete" title="Delete">${U.armed === 'd' + x.id ? '<b style="color:var(--pink);font-size:11px">Del?</b>' : I.x}</button></span>
    </div>`).join('') : '<div class="empty">Empty. Nice.</div>'}</div>
  </section>`;
}
/* ─── focus timer: work, break, repeat. Kept by clock time so it survives reloads ─── */
const FZ_KEY = 'hub-focus-v1';
const FZ_PRESETS = [[15, 5], [25, 5], [45, 10], [60, 15]];
const FZ = (() => { let z = {}; try { z = JSON.parse(localStorage.getItem(FZ_KEY)) || {}; } catch (_) {}
  return Object.assign({ work: 25, brk: 5, phase: 'idle', endAt: 0, left: 0, what: '', day: '', done: 0, sound: true }, z); })();
function fzSave() { try { localStorage.setItem(FZ_KEY, JSON.stringify(FZ)); } catch (_) {} }
function fzToday() { if (FZ.day !== TODAY()) { FZ.day = TODAY(); FZ.done = 0; } }
const fzLen = ph => (ph === 'break' ? FZ.brk : FZ.work) * 60000;
const fzLeft = () => FZ.phase === 'idle' ? fzLen('work') : FZ.endAt ? Math.max(0, FZ.endAt - Date.now()) : FZ.left;
const fzRunning = () => (FZ.phase === 'work' || FZ.phase === 'break') && !!FZ.endAt;
const mmss = ms => { const t = Math.ceil(ms / 1000), m = Math.floor(t / 60), x = t % 60; return m + ':' + pad(x); };
let fzAudio = null, fzLock = null;
function fzBeep(times) {
  if (!FZ.sound) return;
  try { fzAudio = fzAudio || new (window.AudioContext || window.webkitAudioContext)(); const a = fzAudio;
    for (let i = 0; i < times; i++) { const o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + i * 0.35;
      o.frequency.value = i % 2 ? 660 : 880; o.connect(g); g.connect(a.destination);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
      o.start(t0); o.stop(t0 + 0.32); } } catch (_) {}
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (_) {}
}
async function fzWake(on) {
  try { if (on && !fzLock && navigator.wakeLock) { fzLock = await navigator.wakeLock.request('screen'); fzLock.addEventListener('release', () => { fzLock = null; }); }
    if (!on && fzLock) { await fzLock.release(); fzLock = null; } } catch (_) {}
}
function fzNotify(title, body) {
  try { if (document.visibilityState === 'visible' || !('Notification' in window) || Notification.permission !== 'granted') return;
    navigator.serviceWorker && navigator.serviceWorker.ready.then(r => r.showNotification(title, { body, icon: './icon-192.png', badge: './badge-96.png', tag: 'hub-focus' })); } catch (_) {}
}
function fzStart(ph) { fzToday(); FZ.phase = ph; FZ.endAt = Date.now() + fzLen(ph); FZ.left = 0; fzSave(); fzWake(true); }
function fzAdvance() { // called when a phase hits zero
  if (FZ.phase === 'work') { fzToday(); FZ.done++; fzStart('break'); fzBeep(3); fzNotify('Break time', `Nice work. Take ${FZ.brk} min.`); toast(`Break time · ${FZ.brk} min`); }
  else if (FZ.phase === 'break') { fzStart('work'); fzBeep(2); fzNotify('Back to it', `${FZ.work} min${FZ.what ? ' on ' + FZ.what : ''}.`); toast(`Back to it · ${FZ.work} min`); }
}
function secFocus() {
  fzToday();
  const ph = FZ.phase, left = fzLeft(), total = ph === 'break' ? fzLen('break') : fzLen('work'), pct = Math.max(0, Math.min(1, 1 - left / total));
  const R0 = 54, C = 2 * Math.PI * R0;
  const label = ph === 'work' ? 'Focus' : ph === 'break' ? 'Break' : 'Ready';
  const running = fzRunning(), paused = (ph === 'work' || ph === 'break') && !FZ.endAt;
  return `<section class="card focus ${ph}" id="focus">
    <div class="h"><span class="t">Focus timer</span><span class="s">${FZ.done ? `${FZ.done} done today` : 'work a bit, then rest'}</span></div>
    <div class="fzbody">
      <div class="fzring" role="timer" aria-live="off">
        <svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="${R0}" class="trk"/>
          <circle cx="64" cy="64" r="${R0}" class="arc" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - pct)).toFixed(1)}" data-c="${C.toFixed(1)}"/></svg>
        <div class="fzc"><small>${label}${paused ? ' · paused' : ''}</small><b id="fzt">${mmss(left)}</b>${FZ.what && ph !== 'idle' ? `<em>${esc(FZ.what)}</em>` : ''}</div>
      </div>
      <div class="fzside">
        ${ph === 'idle' ? `
          <div class="fzpre" role="group" aria-label="Work and break length">${FZ_PRESETS.map(([w, b]) => `<button class="${FZ.work === w && FZ.brk === b ? 'on' : ''}" data-a="fzPre" data-k="${w}-${b}"><b>${w}</b><small>${b} break</small></button>`).join('')}</div>
          <div class="fzadj"><span>Work</span><button class="round sm" data-a="fzAdj" data-k="work:-5" aria-label="Less work time">−</button><b>${FZ.work} min</b><button class="round sm" data-a="fzAdj" data-k="work:5" aria-label="More work time">+</button></div>
          <div class="fzadj"><span>Break</span><button class="round sm" data-a="fzAdj" data-k="brk:-1" aria-label="Shorter break">−</button><b>${FZ.brk} min</b><button class="round sm" data-a="fzAdj" data-k="brk:1" aria-label="Longer break">+</button></div>
          <form data-f="fzwhat" class="fzwhat"><label for="fzw" class="sr">Working on</label><input id="fzw" name="w" autocomplete="off" placeholder="What are you working on? (optional)" value="${esc(FZ.what)}"></form>
          <button class="btn pri fzgo" data-a="fzGo">Start ${FZ.work} min</button>`
        : `<div class="fzbtns">
            ${running ? `<button class="btn pri" data-a="fzPause">Pause</button>` : `<button class="btn pri" data-a="fzResume">Resume</button>`}
            <button class="btn" data-a="fzSkip">${ph === 'work' ? 'Break now' : 'Skip break'}</button>
            <button class="btn" data-a="fzAdd">+5 min</button>
            <button class="btn" data-a="fzStop">Stop</button></div>
          <div class="fznext">${ph === 'work' ? `Then a ${FZ.brk} min break` : `Then ${FZ.work} min of focus`}</div>`}
        <label class="fzsnd"><input type="checkbox" data-a="fzSound" ${FZ.sound ? 'checked' : ''}> Sound when time's up</label>
      </div>
    </div>
  </section>`;
}
// tick once a second: update just the numbers, and move to the next phase when time runs out
setInterval(() => {
  if (!fzRunning()) { if (document.title !== "Sarah's Hub" && /^\d+:\d\d /.test(document.title)) document.title = "Sarah's Hub"; return; }
  if (fzLeft() <= 0) { fzAdvance(); if (!U.modal && !busy()) render(); return; }
  const left = fzLeft(), t = document.getElementById('fzt');
  document.title = `${mmss(left)} ${FZ.phase === 'work' ? 'focus' : 'break'} · Sarah's Hub`;
  if (t) { t.textContent = mmss(left); const arc = document.querySelector('#focus .arc'); if (arc) { const C = +arc.dataset.c; arc.setAttribute('stroke-dashoffset', (C * (left / fzLen(FZ.phase))).toFixed(1)); } }
}, 1000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && fzRunning()) { fzWake(true); if (fzLeft() <= 0) { fzAdvance(); render(); } } });

function taskRow(x) {
  const p = proj(x.project), late = isLate(x), done = x.status === 'done';
  return `<div class="task ${done ? 'done' : ''}">
    <button class="chk ${done ? 'on' : ''}" data-a="toggle" data-id="${x.id}" aria-label="${done ? 'Mark not done' : 'Mark done'}">${done ? I.check : ''}</button>
    <button class="body" data-a="editTask" data-id="${x.id}"><span class="tt">${esc(x.title)}</span>
      <span class="meta">${p ? `<span style="color:${p.color};font-weight:600">${esc(p.name)}</span>` : ''}${x.date ? `<span class="${late ? 'late' : 'muted'}">${fmtDay(x.date)}${late ? ' · overdue' : ''}</span>` : ''}${x.status === 'doing' ? '<span class="st doing">In progress</span>' : ''}</span></button>
    <span class="acts">${!done ? `<button data-a="push" data-id="${x.id}" data-k="1" aria-label="Move to next day" title="Move a day">${I.day}</button><button class="hide-xs" data-a="push" data-id="${x.id}" data-k="7" aria-label="Move a week" title="Move a week">${I.week}</button>` : ''}<button data-a="delTask" data-id="${x.id}" aria-label="Delete" title="Delete">${U.armed === x.id ? '<b style="color:var(--pink);font-size:12px">Del?</b>' : I.x}</button></span>
  </div>`;
}
function secTodos() {
  const t = TODAY(), tm = iso(addDays(today0(), 1));
  const F = {
    today: x => x.date === t || isLate(x),
    tomorrow: x => x.date === tm,
    upcoming: x => x.status !== 'done' && (!x.date || x.date > tm),
    overdue: isLate,
    done: x => x.status === 'done'
  };
  let list = S.tasks.filter(F[U.todo] || F.today);
  const counts = {}; list.forEach(x => { counts[x.project || 'misc'] = (counts[x.project || 'misc'] || 0) + 1; });
  if (U.pf !== 'all') list = list.filter(x => (x.project || 'misc') === U.pf);
  if (U.todo === 'done') list.sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '')), list = list.slice(0, 50);
  else list.sort((a, b) => (a.status === 'done') - (b.status === 'done') || (a.date || '9999').localeCompare(b.date || '9999'));
  const od = overdue().length;
  const chipsHtml = Object.keys(counts).length > 1 ? `<div class="chips"><button class="chip ${U.pf === 'all' ? 'on' : ''}" data-a="pf" data-k="all">All<i>${Object.values(counts).reduce((a, b) => a + b, 0)}</i></button>
    ${projects().filter(p => counts[p.id]).map(p => `<button class="chip ${U.pf === p.id ? 'on' : ''}" data-a="pf" data-k="${p.id}">${esc(p.name)}<i>${counts[p.id]}</i></button>`).join('')}
    ${counts.misc ? `<button class="chip ${U.pf === 'misc' ? 'on' : ''}" data-a="pf" data-k="misc">No project<i>${counts.misc}</i></button>` : ''}</div>` : '';
  const segs = [['today', 'Today'], ['tomorrow', 'Tomorrow'], ['upcoming', 'Upcoming'], ['done', 'Done']];
  return `<section class="card flush" id="todos">
    <div class="h"><span class="t">To-dos</span><div class="r">${od ? `<button class="link red" data-a="moveAll">${od} overdue · Move to today</button>` : `<button class="link" data-a="newTask">+ Task</button>`}</div></div>
    <div class="seg" style="padding:6px 10px 8px;border-bottom:1px solid var(--line)">${segs.map(([k, l]) => `<button class="${U.todo === k ? 'on' : ''}" data-a="todo" data-k="${k}">${l}</button>`).join('')}</div>
    ${chipsHtml}
    <div class="list">${list.length ? list.map(taskRow).join('') : `<div class="empty">${U.todo === 'today' ? 'Nothing due today.' : 'Nothing here.'}</div>`}</div>
  </section>`;
}
function secCheckins(grid2) {
  const c = dayDoc(TODAY()).checkins || {}, n = MOODS.filter(([k]) => c[k]).length;
  return `<section class="card"><div class="h"><span class="t">How you're doing</span><div class="r"><span class="s">${n} of 6</span></div></div>
    <div class="moods ${grid2 ? 'grid2' : ''}">${MOODS.map(([k, l, icon]) => { const r = c[k] || 0;
      return `<button class="mood ${r ? 'on' : ''} ${r === 1 ? 'r1' : ''}" data-a="mood" data-k="${k}" aria-label="${l}: ${RATE[r]}"><span class="ic">${icon}</span><span>${l}<small>${RATE[r]}</small></span></button>`; }).join('')}</div></section>`;
}
function secMirror() {
  const A = st().affirmations || [], done = !!dayDoc(TODAY()).mirror;
  let body;
  if (!A.length) body = `<div class="aff muted" style="font-size:14px">No affirmations yet. Add some in <button class="link" data-a="tab" data-k="me">Me</button>.</div>`;
  else if (st().hideAff) body = `<div class="aff"><div class="muted" style="font-size:13.5px">${A.length} affirmations, hidden in showcase mode.</div><div class="nav"><button class="btn sm ${done ? 'soft' : 'pri'}" data-a="mirror">${I.check}${done ? 'Done for today' : 'Done'}</button></div></div>`;
  else { const i = ((U.affIdx % A.length) + A.length) % A.length;
    body = `<div class="aff"><q>${esc(A[i])}</q>
      <div class="nav"><button class="round" data-a="aff" data-k="-1" aria-label="Previous">${I.left}</button><span>${i + 1} / ${A.length}</span><button class="round" data-a="aff" data-k="1" aria-label="Next">${I.right}</button></div>
      <div class="nav"><button class="btn sm ${done ? 'soft' : 'pri'}" data-a="mirror">${I.check}${done ? 'Done for today' : 'Done'}</button></div></div>`; }
  return `<section class="card"><div class="h"><span class="t">Mirror time</span><span class="s">one breath each, eyes on you.</span></div>${body}</section>`;
}
function projStats(p) { const ts = S.tasks.filter(x => x.project === p.id), dn = ts.filter(x => x.status === 'done').length; return { ts, dn, pct: ts.length ? Math.round(dn / ts.length * 100) : 0 }; }
function secProjects() {
  const P = projects().filter(p => p.status !== 'Done');
  return `<section class="card"><div class="h"><span class="t">Projects</span><div class="r"><button class="link" data-a="tab" data-k="projects">See all</button></div></div>
    <div class="prog">${P.length ? P.map(p => { const s = projStats(p);
      return `<div><div class="nm"><span style="font-weight:500">${esc(p.name)}</span><span class="muted" style="font-size:12.5px">${s.ts.length ? `${s.dn} of ${s.ts.length}` : esc(p.status)}</span></div><div class="bar"><i style="width:${Math.max(s.pct, s.ts.length ? 4 : 0)}%;background:${p.color}"></i></div></div>`; }).join('') : '<div class="muted">No active projects.</div>'}</div></section>`;
}
function secHeads() {
  const t = TODAY(), stale = S.projects.filter(p => p.status !== 'Done' && between(p.updated || t, t) >= 7).length, od = overdue().length;
  return `<section class="card"><div class="lbl" style="margin-bottom:6px">Heads up</div>
    <div class="setrow" style="min-height:44px"><b class="serif" style="font-size:24px;min-width:26px">${stale}</b><span class="tx" style="font-size:13.5px;flex:1 1 auto">project${stale === 1 ? '' : 's'} need${stale === 1 ? 's' : ''} an update</span><button class="link" data-a="tab" data-k="projects">Review</button></div>
    <div class="setrow" style="min-height:44px"><b class="serif" style="font-size:24px;min-width:26px;${od ? 'color:var(--pink)' : ''}">${od}</b><span class="tx" style="font-size:13.5px;flex:1 1 auto">overdue task${od === 1 ? '' : 's'}</span>${od ? `<button class="link" data-a="moveAll">Move to today</button>` : ''}</div></section>`;
}
function weekGrid(start, opts) {
  const t = TODAY(), now = nowHM(); let html = '';
  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i), k = iso(d);
    const evs = eventsOn(k).map(e => `<button class="ev ${k < t || (k === t && e.time && (e.end || e.time) < now) ? 'past' : ''}" data-a="editEv" data-id="${e.id}" style="${catOf(e) ? `border-left:3px solid ${catOf(e)[2]}` : ''}">${e.time ? `<b>${fmtTime(e.time)}</b>` : ''}${esc(e.title)}</button>`).join('');
    const tks = tasksOn(k).map(x => `<button class="ev task ${x.status === 'done' ? 'done' : ''}" data-a="editTask" data-id="${x.id}">${esc(x.title)}</button>`).join('');
    html += `<div class="day ${k === t ? 'today' : ''}" style="${opts.tall ? 'min-height:240px' : ''}"><div class="dh">${DOW[d.getDay()]} <b>${d.getDate()}</b><button data-a="${opts.addTask ? 'newTask' : 'newEv'}" data-d="${k}" aria-label="Add on ${DAYNAME[d.getDay()]}">${I.plus}</button></div>${evs}${tks}</div>`;
  }
  return `<div class="week">${html}</div>`;
}
function weekLabel(off, start) { return off === 0 ? 'This week' : off === 1 ? 'Next week' : off === -1 ? 'Last week' : `Week of ${MON[start.getMonth()]} ${start.getDate()}`; }
function secCalendar() {
  const start = addDays(monday(new Date()), U.weekOff * 7);
  return `<section class="panel"><div class="h"><span class="t"><span>Calendar</span></span><span class="s">${weekLabel(U.weekOff, start).toLowerCase()}</span>
    <div class="r">${U.weekOff ? `<button class="link" data-a="wk" data-k="0">Today</button>` : ''}<button class="round" data-a="wk" data-k="-1" aria-label="Previous week">${I.left}</button><button class="round" data-a="wk" data-k="1" aria-label="Next week">${I.right}</button></div></div>
    ${weekGrid(start, {})}</section>`;
}

/* ─── today ─── */
function todayView() {
  const on = k => (st().sections.find(s => s.key === k) || {}).on;
  const banner = `<div class="banner" style="${bannerBg()}"></div>`;
  if (wide()) {
    return `${banner}<div class="dash">
      <aside class="side">${on('today') ? secToday() : ''}${on('next') ? secNext() : ''}${on('calendar') ? secMonth() : ''}${on('checkins') ? secCheckins(true) : ''}${on('groceries') ? secGroceries() : ''}${secHeads()}</aside>
      <div class="mainc">${secQuick()}${on('dump') ? secDump() : ''}${on('focus') ? secFocus() : ''}${secCalendar()}${on('mirror') ? secMirror() : ''}
        ${on('todos') && on('projects') ? `<div class="duo">${secTodos()}${secProjects()}</div>` : on('todos') ? secTodos() : on('projects') ? secProjects() : ''}</div></div>`;
  }
  const map = { today: secToday, next: secNext, calendar: secMonth, dump: secDump, focus: secFocus, todos: secTodos, groceries: secGroceries, checkins: () => secCheckins(false), mirror: secMirror, projects: secProjects };
  const parts = []; let quickPlaced = false;
  for (const s of st().sections) {
    if (!s.on) continue;
    if (!quickPlaced && s.key !== 'today' && s.key !== 'next') { parts.push(secQuick()); quickPlaced = true; }
    parts.push(map[s.key]());
  }
  if (!quickPlaced) parts.push(secQuick());
  return `${banner}<div class="stack">${parts.join('')}</div>`;
}

/* ─── week ─── */
function weekView() {
  const start = addDays(monday(new Date()), U.weekOff * 7);
  const nav = `<div class="r">${U.weekOff ? `<button class="link" data-a="wk" data-k="0">This week</button>` : ''}<button class="round" data-a="wk" data-k="-1" aria-label="Previous week">${I.left}</button><button class="round" data-a="wk" data-k="1" aria-label="Next week">${I.right}</button></div>`;
  if (wide()) {
    const someday = S.tasks.filter(x => !x.date && x.status !== 'done');
    return `<div class="stack"><section class="panel"><div class="h"><span class="t"><span>Planner</span></span><span class="s">${MON[start.getMonth()]} ${start.getDate()} – ${MON[addDays(start, 6).getMonth()]} ${addDays(start, 6).getDate()}</span>${nav}</div>
      ${weekGrid(start, { tall: true, addTask: true })}
      <div class="hint">Press + on a day to add a task. Click anything to edit or reschedule it. Add events from the quick-add bar with a time, or <button class="link" data-a="newEv">add an event</button>.</div></section>
      <section class="panel"><div class="h"><span class="t"><span>Someday</span></span><span class="s">tasks with no date</span><div class="r"><button class="link" data-a="newTask">+ Task</button></div></div>
      <div class="card flush"><div class="list">${someday.length ? someday.map(taskRow).join('') : '<div class="empty">No undated tasks.</div>'}</div></div></section></div>`;
  }
  const t = TODAY();
  let sel = U.selDay; const startIso = iso(start), endIso = iso(addDays(start, 6));
  if (!sel || sel < startIso || sel > endIso) sel = (t >= startIso && t <= endIso) ? t : startIso;
  U.selDay = sel;
  let strip = '';
  for (let i = 0; i < 7; i++) { const d = addDays(start, i), k = iso(d), has = eventsOn(k).length || tasksOn(k).some(x => x.status !== 'done');
    strip += `<button class="${k === sel ? 'on' : ''} ${has ? 'has' : ''} ${k === t ? 'today' : ''}" data-a="selDay" data-k="${k}" aria-label="${DAYNAME[d.getDay()]} ${MON[d.getMonth()]} ${d.getDate()}"><span>${DOW[d.getDay()].toUpperCase()}</span><b>${d.getDate()}</b><i></i></button>`; }
  const evs = eventsOn(sel), tks = tasksOn(sel);
  const items = evs.map(e => `<button class="it" data-a="editEv" data-id="${e.id}"><span class="tm">${e.time ? fmtTime(e.time) : 'All day'}</span><span class="bd ${doneOn(e, sel) ? 'done' : ''}" style="${catOf(e) ? 'border-left-color:' + catOf(e)[2] : ''}"><b>${catDot(e)}${esc(e.title)}</b><small>${e.repeat ? REPEAT[e.repeat].replace(/ \(.*\)/, '') : 'Event'}${e.end ? ' · until ' + fmtTime(e.end) : ''}${doneOn(e, sel) ? ' · done' : ''}</small>${e.notes ? `<small class="nnote">${esc(e.notes)}</small>` : ''}</span></button>`)
    .concat(tks.map(x => { const p = proj(x.project); return `<button class="it ${x.status === 'done' ? 'done' : ''}" data-a="editTask" data-id="${x.id}"><span class="tm">Task</span><span class="bd" style="border-left-color:${p ? p.color : '#c9ced4'}"><b>${esc(x.title)}</b><small>${p ? esc(p.name) : 'No project'}${x.status === 'done' ? ' · done' : ''}</small></span></button>`; }));
  const sd = pISO(sel);
  return `<div class="stack">
    <div class="wkhead"><div><h1>${weekLabel(U.weekOff, start)}</h1><div class="muted" style="font-size:13px">${MON[start.getMonth()]} ${start.getDate()} – ${MON[addDays(start, 6).getMonth()]} ${addDays(start, 6).getDate()}</div></div>${nav}</div>
    <div class="strip">${strip}</div>
    <section class="card agenda" style="padding:6px 14px">${items.length ? items.join('') : `<div class="empty">Nothing on ${DAYNAME[sd.getDay()]}.</div>`}
      <div style="display:flex;gap:8px;padding:8px 0"><button class="btn sm" data-a="newTask" data-d="${sel}">${I.plus}Task</button><button class="btn sm" data-a="newEv" data-d="${sel}">${I.plus}Event</button></div></section>
    ${secProjects()}</div>`;
}



/* ─── agenda: every day in a list ─── */
function openAgenda(day) {
  U.tab = 'agenda'; U.monOff = 0; U.armed = null; U.agFocus = day;
  U.agStart = day < TODAY() ? day : TODAY(); U.agEnd = Math.max(60, between(U.agStart, day) + 30); U.agScroll = day === U.agStart ? null : day; if (!U.agScroll) window.scrollTo(0, 0);
  try { history.replaceState(null, '', '#agenda'); } catch (_) {}
  render();
}
function agendaView() {
  const t = TODAY(); if (!U.agStart) U.agStart = t;
  const start = pISO(U.agStart); let html = '', shown = 0;
  for (let i = 0; i < U.agEnd; i++) {
    const d = addDays(start, i), k = iso(d), evs = eventsOn(k).filter(e => !U.agCat || e.cat === U.agCat), tks = U.agCat ? [] : tasksOn(k);
    const late = k === t && !U.agCat ? overdue() : [];
    if (!evs.length && !tks.length && !late.length && k !== t && k !== U.agFocus) continue;
    shown++;
    const now = nowHM();
    const items = evs.map(e => { const done = doneOn(e, k), past = k < t || (k === t && e.time && (e.end || e.time) < now);
        return `<button class="it ${done || past ? 'done' : ''}" data-a="editEv" data-id="${e.id}"><span class="tm">${e.time ? fmtTime(e.time) : 'All day'}</span>
          <span class="bd" style="${catOf(e) ? 'border-left-color:' + catOf(e)[2] : ''}"><b>${catDot(e)}${esc(e.title)}</b><small>${e.end ? 'until ' + fmtTime(e.end) : ''}${e.repeat ? (e.end ? ' · ' : '') + REPEAT[e.repeat].replace(/ \(.*\)/, '') : ''}${done ? ' · done' : ''}</small>${e.notes ? `<small class="nnote">${esc(e.notes)}</small>` : ''}</span></button>`; })
      .concat(tks.concat(late).map(x => { const p = proj(x.project); return `<button class="it ${x.status === 'done' ? 'done' : ''}" data-a="editTask" data-id="${x.id}"><span class="tm">${isLate(x) ? '<span style="color:var(--pink)">Overdue</span>' : 'To-do'}</span>
          <span class="bd" style="border-left-color:${p ? p.color : '#c9ced4'}"><b>${esc(x.title)}</b>${p ? `<small>${esc(p.name)}</small>` : ''}</span></button>`; }));
    const rel = between(t, k), relTxt = rel === 0 ? 'Today' : rel === 1 ? 'Tomorrow' : rel === -1 ? 'Yesterday' : rel > 1 && rel < 7 ? '' : '';
    html += `<section class="agday ${k === t ? 'today' : ''} ${k < t ? 'pastday' : ''}" id="ag-${k}">
      <div class="agh"><div class="agd"><b>${d.getDate()}</b><span>${DOW[d.getDay()]}</span></div>
        <div class="agt">${relTxt ? `<b>${relTxt}</b> · ` : ''}${DAYNAME[d.getDay()]}, ${MONFULL[d.getMonth()]} ${d.getDate()}</div>
        <button class="round sm" data-a="newEv" data-d="${k}" data-c="${U.agCat}" aria-label="Add on ${DAYNAME[d.getDay()]} ${MON[d.getMonth()]} ${d.getDate()}">${I.plus}</button></div>
      <div class="agenda">${items.length ? items.join('') : '<div class="empty" style="padding:10px 0;text-align:left">Nothing planned.</div>'}</div></section>`;
  }
  const endD = addDays(start, U.agEnd - 1);
  return `<div class="stack narrow">
    <div class="wkhead"><div><h1>${U.agCat ? esc(CATS[U.agCat][0]) : 'Agenda'}</h1><div class="muted" style="font-size:13px">${MON[start.getMonth()]} ${start.getDate()} – ${MON[endD.getMonth()]} ${endD.getDate()}, ${endD.getFullYear()}</div></div>
      <div class="r" style="display:flex;gap:6px"><button class="btn sm" data-a="agToday">Today</button><button class="btn sm" data-a="tab" data-k="today">Close</button></div></div>
    <div class="calchips" role="tablist" aria-label="Which calendar">${[['', 'Everything', I.cal, '#22262d']].concat(Object.entries(CATS).map(([k, c]) => [k, ...c])).map(([k, l, icon, col]) => {
      const n = k ? S.events.filter(e => e.cat === k).length : 0;
      return `<button role="tab" aria-selected="${U.agCat === k}" class="${U.agCat === k ? 'on' : ''}" style="--c:${col}" data-a="agCat" data-k="${k}"><span>${icon}</span>${esc(l)}${k && n ? `<i>${n}</i>` : ''}</button>`; }).join('')}</div>
    <button class="btn sm" style="align-self:flex-start" data-a="agLess" data-k="${U.agStart}">Show earlier</button>
    <div class="card" style="padding:4px 14px">${html}</div>
    <button class="btn" data-a="agMore">Show 2 more months</button>
  </div>`;
}

/* ─── month calendar ─── */
function secMonth() {
  const td = today0(), base = new Date(td.getFullYear(), td.getMonth() + U.monOff, 1), t = TODAY();
  const start = monday(base), cells = [];
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i), k = iso(d), onDay = tasksOn(k);
    cells.push({ k, n: d.getDate(), out: d.getMonth() !== base.getMonth(), today: k === t,
      evs: eventsOn(k).length, tks: onDay.filter(x => x.status !== 'done').length, late: onDay.some(isLate) });
  }
  while (cells.length > 35 && cells.slice(35).every(c => c.out)) cells.length = 35;
  return `<section class="card">
    <div class="h"><span class="t">Calendar</span><span class="s">${MONFULL[base.getMonth()]} ${base.getFullYear()}</span>
      <div class="r"><button class="btn sm" data-a="agenda">Agenda</button>${U.monOff ? `<button class="link" data-a="mon" data-k="0">Today</button>` : ''}<button class="round" data-a="mon" data-k="-1" aria-label="Previous month">${I.left}</button><button class="round" data-a="mon" data-k="1" aria-label="Next month">${I.right}</button></div></div>
    <div class="mhead">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<span>${x}</span>`).join('')}</div>
    <div class="mgrid">${cells.map(c => `<button class="mday ${c.out ? 'out' : ''} ${c.today ? 'now' : ''}" data-a="monDay" data-k="${c.k}" aria-label="${fmtDay(c.k)}${c.evs ? `, ${c.evs} event${c.evs === 1 ? '' : 's'}` : ''}${c.tks ? `, ${c.tks} task${c.tks === 1 ? '' : 's'}` : ''}">
      <b>${c.n}</b><span class="dots">${c.evs ? '<span class="d e"></span>' : ''}${c.tks ? `<span class="d ${c.late ? 'l' : 't'}"></span>` : ''}</span></button>`).join('')}</div>
    <div class="mkey"><span><span class="d e"></span>Event</span><span><span class="d t"></span>Task</span><span><span class="d l"></span>Overdue</span></div>
  </section>`;
}

/* ─── groceries ─── */
function groceryRow(x) {
  return `<div class="task ${x.done ? 'done' : ''}">
    <button class="chk ${x.done ? 'on' : ''}" data-a="gtoggle" data-id="${x.id}" aria-label="${x.done ? 'Put back on the list' : 'Check off'}">${x.done ? I.check : ''}</button>
    <button class="body" data-a="gtoggle" data-id="${x.id}"><span class="tt">${esc(x.name)}</span></button>
    <span class="acts"><button data-a="gdel" data-id="${x.id}" aria-label="Remove">${U.armed === 'g' + x.id ? '<b style="color:var(--pink);font-size:11px">Del?</b>' : I.x}</button></span>
  </div>`;
}
function shopForm() {
  const sr = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
  return `<form class="quick" data-f="shop">
    <label for="gq" class="sr">Add an item</label>
    <input id="gq" name="g" autocomplete="off" enterkeyhint="done" placeholder="Add an item\u2026 milk, bread, eggs">
    ${sr ? `<button type="button" class="mic ${U.listening ? 'on' : ''}" data-a="micShop" aria-label="Dictate">${I.mic}</button>` : ''}
    <button class="go" aria-label="Add">${I.plus}</button></form>`;
}
function shopView() {
  const items = (S.grocery || []).slice().sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || (a.created || '').localeCompare(b.created || ''));
  const open = items.filter(x => !x.done).length, got = items.length - open;
  return `<div class="stack narrow">
    <div class="wkhead"><div><h1 class="serif" style="font-size:30px;margin:0;font-weight:400">Groceries</h1>
      <div class="muted" style="font-size:13px">${open} to get${got ? ` \u00b7 ${got} in the cart` : ''}</div></div>
      ${got ? `<button class="btn sm ${U.armed === 'shop' ? 'warn' : ''}" data-a="clearShop">${U.armed === 'shop' ? 'Tap again to clear' : 'Clear checked'}</button>` : ''}</div>
    ${shopForm()}
    <div class="hint">Add several at once by separating them with commas.</div>
    <section class="card flush"><div class="list">${items.length ? items.map(groceryRow).join('') : '<div class="empty">Nothing on the list yet.</div>'}</div></section>
  </div>`;
}
function secGroceries() {
  const open = (S.grocery || []).filter(x => !x.done).sort((a, b) => (a.created || '').localeCompare(b.created || ''));
  const shown = open.slice(0, 5);
  return `<section class="card flush">
    <div class="h"><span class="t">Groceries</span><div class="r"><button class="link" data-a="tab" data-k="shop">${open.length ? 'Open list' : '+ Add'}</button></div></div>
    ${shown.length ? `<div class="list">${shown.map(groceryRow).join('')}</div>${open.length > 5 ? `<div class="empty" style="padding:10px 12px"><button class="link" data-a="tab" data-k="shop">+ ${open.length - 5} more</button></div>` : ''}`
      : '<div class="empty">Nothing on the list.</div>'}
  </section>`;
}

/* ─── projects ─── */
function projectsView() {
  const t = TODAY();
  const cards = projects().map(p => { const s = projStats(p), age = between(p.updated || t, t);
    const open = s.ts.filter(x => x.status !== 'done').sort((a, b) => (a.date || '9').localeCompare(b.date || '9')).slice(0, 4);
    return `<div class="card pcard"><div class="nm"><span class="dot" style="background:${p.color}"></span><span style="flex:1;min-width:0">${esc(p.name)}</span><button class="link" data-a="editProj" data-id="${p.id}">Edit</button></div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="tag" style="background:${p.color}22;color:${p.color}">#${esc(p.tag)}</span>
        <label class="sr" for="ps-${p.id}">Status</label><select class="sm" id="ps-${p.id}" data-c="pstatus" data-id="${p.id}">${['Not started', 'Active', 'Waiting', 'Done'].map(x => `<option ${p.status === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
        <span class="muted" style="font-size:12.5px;margin-left:auto">${s.dn} of ${s.ts.length} tasks</span></div>
      <div class="bar"><i style="width:${s.pct}%;background:${p.color}"></i></div>
      ${open.length ? `<ul class="mini">${open.map(x => `<li>${esc(x.title)}${x.date ? ` <span class="muted">· ${fmtDay(x.date)}</span>` : ''}</li>`).join('')}</ul>` : '<div class="muted" style="font-size:13px">No open tasks.</div>'}
      <label class="sr" for="pn-${p.id}">Notes</label><textarea class="note" id="pn-${p.id}" data-c="pnotes" data-id="${p.id}" placeholder="Status notes…">${esc(p.notes || '')}</textarea>
      <div style="display:flex;align-items:center;gap:8px"><span style="font-size:12.5px;color:${age >= 7 && p.status !== 'Done' ? 'var(--pink)' : 'var(--muted)'}">Updated ${age <= 0 ? 'today' : age === 1 ? 'yesterday' : age + ' days ago'}</span>
        <button class="btn sm" style="margin-left:auto" data-a="touch" data-id="${p.id}">Mark updated</button></div></div>`; }).join('');
  return `<div class="stack"><div class="h" style="margin:0"><span class="t">Projects</span><span class="s">flagged after 7 days without an update</span><div class="r"><button class="btn pri sm" data-a="newProj">${I.plus}Project</button></div></div>
    <div class="pgrid">${cards || '<div class="card empty">No projects yet.</div>'}</div></div>`;
}

/* ─── review ─── */
function reviewView() {
  const start = addDays(monday(new Date()), U.weekOff * 7), k = iso(start), end = iso(addDays(start, 6)), R = S.reviews[k] || {};
  const doneN = S.tasks.filter(x => x.status === 'done' && x.doneAt && x.doneAt >= k && x.doneAt <= end).length;
  let mirrorN = 0, ciN = 0; for (let i = 0; i < 7; i++) { const d = dayDoc(iso(addDays(start, i))); if (d.mirror) mirrorN++; if (d.checkins && Object.values(d.checkins).some(Boolean)) ciN++; }
  const left = S.tasks.filter(x => x.status !== 'done' && x.date && x.date >= k && x.date <= end);
  const f = (key, label, ph) => `<div class="field"><label for="rv-${key}">${label}</label><textarea id="rv-${key}" data-c="rv" data-w="${k}" data-k="${key}" rows="4" placeholder="${ph}">${esc(R[key] || '')}</textarea></div>`;
  return `<div class="stack narrow"><div class="wkhead"><div><h1 class="serif" style="font-size:30px;margin:0;font-weight:400">Weekly review</h1><div class="muted" style="font-size:13px">${MON[start.getMonth()]} ${start.getDate()} – ${MON[pISO(end).getMonth()]} ${pISO(end).getDate()}</div></div>
    <div class="r" style="display:flex;gap:6px;align-items:center">${U.weekOff ? `<button class="link" data-a="wk" data-k="0">This week</button>` : ''}<button class="round" data-a="wk" data-k="-1" aria-label="Previous week">${I.left}</button><button class="round" data-a="wk" data-k="1" aria-label="Next week">${I.right}</button></div></div>
    <div class="rv-stats"><div class="card"><b>${doneN}</b><small>Tasks done</small></div><div class="card"><b>${ciN}/7</b><small>Days checked in</small></div><div class="card"><b>${mirrorN}/7</b><small>Mirror time</small></div></div>
    <div class="card">${f('wins', 'Wins', 'What went well, big or small?')}${f('slipped', 'What slipped / what I learned', 'No judgment, just notes.')}${f('focus', 'Focus for next week', 'The 1–3 things that matter most.')}</div>
    <section class="card flush"><div class="h"><span class="t">Carry over</span>${left.length ? `<div class="r"><button class="link" data-a="carry" data-w="${iso(addDays(start, 7))}" data-s="${k}">Move all to next Monday</button></div>` : ''}</div>
      <div class="list" style="margin-top:8px">${left.length ? left.map(taskRow).join('') : '<div class="empty">Nothing left over.</div>'}</div></section></div>`;
}

/* ─── me ─── */
function sw(path, on, label) { return `<button class="switch" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${esc(label)}" data-a="sw" data-k="${path}"></button>`; }
function pushCard() {
  const P = U.push, cloud = store.mode === 'cloud', keyOk = CONFIG.vapidPublicKey && !/PASTE/.test(CONFIG.vapidPublicKey);
  let body;
  if (!cloud || !keyOk) body = `<div class="notice warn">Reminders turn on once setup is finished (Firebase and the reminder key). See the setup guide.</div>`;
  else if (isIOS() && !standalone()) body = `<div class="notice warn">On iPhone, notifications only work from the installed app. In Safari tap Share → <b>Add to Home Screen</b>, then open Hub from your home screen and come back here.</div>`;
  else if (P.state === 'unsupported') body = `<div class="notice warn">This browser can't receive notifications.</div>`;
  else if (P.state === 'denied') body = `<div class="notice warn">Notifications are blocked for this app. Turn them on in your device settings (iPhone: Settings → Notifications → Hub), then reopen the app.</div>`;
  else if (P.state === 'on') body = `<div class="notice">Reminders are on for this device.</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-a="testPush">Send a test</button><button class="btn sm" data-a="pushOff">Turn off on this device</button></div>`;
  else body = `<p class="muted" style="margin:0 0 10px;font-size:13.5px">Turn on reminders separately on each device you want them on.</p><button class="btn pri" data-a="pushOn">${I.bell}Turn on reminders here</button>`;
  return `<section class="card"><div class="h"><span class="t">This device</span><div class="r"><span class="s">${S.subs.length} device${S.subs.length === 1 ? '' : 's'} getting reminders</span></div></div>${body}</section>`;
}
function meView() {
  const s = st(), R = s.reminders;
  const timeIn = (path, v, label) => `<label class="sr" for="t-${path}">${label}</label><input type="time" id="t-${path}" data-c="set" data-k="${path}" value="${esc(v)}">`;
  const themes = Object.keys(THEMES).map(k => `<button class="${s.theme === k ? 'on' : ''}" data-a="theme" data-k="${k}"><span style="background-image:linear-gradient(110deg,${THEMES[k][0]},${THEMES[k][2]} 50%,${THEMES[k][3]} 75%,${THEMES[k][4]})"></span>${k[0].toUpperCase() + k.slice(1)}</button>`).join('')
    + `<button class="ph ${s.theme === 'photo' ? 'on' : ''}" data-a="photo"><span style="${s.bannerImage ? `background-image:url('${s.bannerImage}');border:0` : ''}">${s.bannerImage ? '' : I.image}</span>Photo</button>`;
  const secs = s.sections.map((x, i) => `<div class="secrow ${x.on ? '' : 'off'}"><span>${SECTION_NAMES[x.key]}</span><span class="acts"><button data-a="secMove" data-k="${i}" data-d="-1" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>${I.up}</button><button data-a="secMove" data-k="${i}" data-d="1" aria-label="Move down" ${i === s.sections.length - 1 ? 'disabled' : ''}>${I.down}</button></span>${sw('sections.' + i, x.on, 'Show ' + SECTION_NAMES[x.key])}</div>`).join('');
  const u = store.user && store.user();
  return `<div class="stack narrow">
    <h1 class="serif" style="font-size:32px;margin:0;font-weight:400">Make it yours</h1>
    ${pushCard()}
    <section class="card"><div class="h"><span class="t">Reminders</span></div>
      <div class="setrow"><div class="tx"><b>Morning brief</b><small>What's due, what's overdue, and your countdown</small></div><span class="ctl">${timeIn('reminders.brief.time', R.brief.time, 'Morning brief time')}${sw('reminders.brief.on', R.brief.on, 'Morning brief')}</span></div>
      <div class="setrow"><div class="tx"><b>Before events</b><small>Default for events with a time</small></div><span class="ctl"><label class="sr" for="bm">Minutes before</label><select id="bm" data-c="set" data-k="reminders.before.mins" data-num="1">${[[0, 'At start'], [5, '5 min'], [10, '10 min'], [15, '15 min'], [30, '30 min'], [60, '1 hour'], [120, '2 hours']].map(([v, l]) => `<option value="${v}" ${+R.before.mins === v ? 'selected' : ''}>${l}</option>`).join('')}</select>${sw('reminders.before.on', R.before.on, 'Event reminders')}</span></div>
      <div class="setrow"><div class="tx"><b>Evening check-in</b><small>Only if you haven't rated your day yet</small></div><span class="ctl">${timeIn('reminders.evening.time', R.evening.time, 'Evening check-in time')}${sw('reminders.evening.on', R.evening.on, 'Evening check-in')}</span></div>
      <div class="setrow"><div class="tx"><b>Weekly review</b><small><label for="wd" class="sr">Day</label><select id="wd" data-c="set" data-k="reminders.weekly.day" data-num="1" style="margin-top:4px">${DAYNAME.map((d, i) => `<option value="${i}" ${+R.weekly.day === i ? 'selected' : ''}>${d}s</option>`).join('')}</select></small></div><span class="ctl">${timeIn('reminders.weekly.time', R.weekly.time, 'Weekly review time')}${sw('reminders.weekly.on', R.weekly.on, 'Weekly review')}</span></div>
      <div class="setrow"><div class="tx"><b>Quiet hours</b><small>No reminders between these times</small></div><span class="ctl">${timeIn('reminders.quiet.start', R.quiet.start, 'Quiet hours start')}${timeIn('reminders.quiet.end', R.quiet.end, 'Quiet hours end')}${sw('reminders.quiet.on', R.quiet.on, 'Quiet hours')}</span></div>
      <div class="hint" style="margin:6px 0 0">Times are in ${esc(s.timezone)}. Reminders may arrive up to about 15 minutes late.</div>
    </section>
    <section class="card"><div class="h"><span class="t">Look</span><span class="s">changes the whole hub</span></div>
      <div class="looks">${Object.entries(LOOKS).map(([k, L]) => `<button class="${(s.look || 'classic') === k ? 'on' : ''}" data-a="look" data-k="${k}" aria-pressed="${(s.look || 'classic') === k}">
        <span class="pv" style="background:${L[3]}"><i style="background-image:linear-gradient(100deg,${THEMES[L[2]].join(',')})"></i>
          <u style="background:${L[4]};color:${L[6]}"><s style="background:${L[5]}"></s>Aa</u></span>
        <span class="nm"><b>${L[0]}</b><small>${L[1]}</small></span></button>`).join('')}</div></section>
    <section class="card"><div class="h"><span class="t">Banner</span></div><div class="themes">${themes}</div><input type="file" id="photoIn" accept="image/*" class="sr" tabindex="-1"></section>
    <section class="card"><div class="h"><span class="t">Today screen</span><span class="s">order applies on your phone</span></div>${secs}</section>
    <section class="card"><div class="h"><span class="t">You</span></div>
      <div class="two"><div class="field"><label for="s-name">Your name</label><input id="s-name" data-c="set" data-k="name" value="${esc(s.name)}"></div><div class="field"><label for="s-title">App title</label><input id="s-title" data-c="set" data-k="title" value="${esc(s.title)}"></div></div>
      <div class="two"><div class="field"><label for="s-cl">Countdown label</label><input id="s-cl" data-c="set" data-k="countdownLabel" value="${esc(s.countdownLabel)}"></div><div class="field"><label for="s-cd">Countdown date</label><input id="s-cd" type="date" data-c="set" data-k="countdownDate" value="${esc(s.countdownDate)}"></div></div>
    </section>
    <section class="card"><div class="h"><span class="t">Affirmations</span><div class="r">${sw('hideAff', s.hideAff, 'Hide affirmations on Today')}<span class="s">Hide</span></div></div>
      ${(s.affirmations || []).map((a, i) => `<div class="secrow"><span>${esc(a)}</span><span class="acts"><button data-a="delAff" data-k="${i}" aria-label="Delete affirmation">${U.armed === 'aff' + i ? '<b style="color:var(--pink);font-size:11px">Del?</b>' : I.x}</button></span></div>`).join('')}
      <form class="quick" data-f="aff" style="margin-top:10px"><label for="affIn" class="sr">New affirmation</label><input id="affIn" name="a" placeholder="Add an affirmation…"><button class="go" aria-label="Add">${I.plus}</button></form></section>
    <section class="card"><div class="h"><span class="t">Your data</span></div>
      ${U.importOpen ? `<form data-f="import"><div class="field"><label for="imp">Paste the backup from your old hub (Me → Copy backup)</label><textarea id="imp" name="json" rows="5" required></textarea></div><div style="display:flex;gap:8px"><button class="btn pri sm">Import</button><button type="button" class="btn sm" data-a="importToggle">Cancel</button></div></form>`
      : `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-a="importToggle">Import from old hub</button><button class="btn sm" data-a="export">Copy backup</button></div>`}
    </section>
    ${u ? `<section class="card"><div class="setrow" style="border:0"><div class="tx"><b>Signed in</b><small>${esc(u.email || '')}</small></div><button class="btn sm" data-a="signOut">Sign out</button></div></section>` : ''}
  </div>`;
}

/* ─── modal ─── */
function modal() {
  const m = U.modal; if (!m) return '';
  const del = m.id ? `<button type="button" class="btn warn" data-a="mdel">${U.armed === 'm' ? 'Tap again to delete' : 'Delete'}</button>` : '';
  const foot = `<div class="foot">${del}<button type="button" class="btn" data-a="close">Cancel</button><button class="btn pri">Save</button></div>`;
  let inner = '';
  if (m.kind === 'task') { const x = m.id ? S.tasks.find(t => t.id === m.id) || {} : { title: '', date: m.date ?? TODAY(), project: '', status: 'todo' };
    inner = `<h3>${m.id ? 'Edit task' : 'New task'}</h3>
      <div class="field"><label for="m-t">Task</label><input id="m-t" name="title" value="${esc(x.title)}" required></div>
      <div class="two"><div class="field"><label for="m-d">Date</label><input id="m-d" type="date" name="date" value="${esc(x.date || '')}"></div>
      <div class="field"><label for="m-s">Status</label><select id="m-s" name="status">${Object.entries(STATUS).map(([k, l]) => `<option value="${k}" ${x.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
      <div class="field"><label for="m-p">Project</label><select id="m-p" name="project"><option value="">No project</option>${projects().map(p => `<option value="${p.id}" ${x.project === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>${foot}`; }
  if (m.kind === 'event') { const e = m.id ? S.events.find(v => v.id === m.id) || {} : { title: m.title || '', date: m.date || TODAY(), time: '', end: '', remind: null, notes: m.notes || '', repeat: '', cat: m.cat || guessCat(m.title || '') };
    const rem = e.remind === undefined || e.remind === null ? 'def' : String(e.remind);
    inner = `<h3>${m.id ? 'Edit event' : 'New event'}</h3>
      <div class="field"><label for="m-t">Event</label><input id="m-t" name="title" value="${esc(e.title)}" required></div>
      <div class="field"><span class="lbl">Type</span><div class="catpick">${[['', 'None', I.x, '#9aa0a8']].concat(Object.entries(CATS).map(([k, c]) => [k, ...c])).map(([k, l, icon, col]) =>
        `<label style="--c:${col}"><input type="radio" name="cat" value="${k}" ${(e.cat || '') === k ? 'checked' : ''}><span>${icon}</span><small>${l}</small></label>`).join('')}</div></div>
      <div class="field"><label for="m-d">Date</label><input id="m-d" type="date" name="date" value="${esc(e.date)}" required></div>
      <div class="two"><div class="field"><label for="m-s">Starts (blank = all day)</label><input id="m-s" type="time" name="time" value="${esc(e.time || '')}"></div><div class="field"><label for="m-e">Ends</label><input id="m-e" type="time" name="end" value="${esc(e.end || '')}"></div></div>
      <div class="field"><label for="m-r">Reminder</label><select id="m-r" name="remind">${[['def', `Default (${st().reminders.before.mins ? st().reminders.before.mins + ' min before' : 'at start'})`], ['-1', 'None'], ['0', 'At start'], ['10', '10 min before'], ['30', '30 min before'], ['60', '1 hour before'], ['1440', '1 day before']].map(([v, l]) => `<option value="${v}" ${rem === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label for="m-rp">Repeat${e.repeat ? ' (changes apply to every one)' : ''}</label><select id="m-rp" name="repeat">${Object.entries(REPEAT).map(([v, l]) => `<option value="${v}" ${(e.repeat || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label for="m-nt">Notes</label><textarea id="m-nt" name="notes" rows="3" placeholder="Bring the permission slip, park on the side…">${esc(e.notes || '')}</textarea></div>${foot}`; }
  if (m.kind === 'proj') { const p = m.id ? proj(m.id) || {} : { name: '', tag: '', color: COLORS[S.projects.length % COLORS.length] };
    inner = `<h3>${m.id ? 'Edit project' : 'New project'}</h3>
      <div class="field"><label for="m-n">Name</label><input id="m-n" name="name" value="${esc(p.name)}" required></div>
      <div class="field"><label for="m-g">Tag for quick-add (no spaces)</label><input id="m-g" name="tag" value="${esc(p.tag)}" pattern="[A-Za-z0-9_\\-]+" required></div>
      <div class="field"><span class="lbl">Color</span><div style="display:flex;gap:8px;flex-wrap:wrap">${COLORS.map(c => `<label style="display:inline-flex"><input type="radio" name="color" value="${c}" ${p.color === c ? 'checked' : ''} class="sr"><span data-a="pickColor" data-k="${c}" style="width:36px;height:36px;border-radius:50%;background:${c};outline:${p.color === c ? '2px solid #22262d' : 'none'};outline-offset:2px;cursor:pointer"></span></label>`).join('')}</div></div>${foot}`; }
  if (m.kind === 'move') { const x = (S.dump || []).find(v => v.id === m.id); if (!x) { U.modal = null; return ''; }
    const opt = (k, l, icon, col, sub) => `<button type="button" class="mvopt" style="--c:${col}" data-a="dmv" data-k="${k}"><span>${icon}</span><b>${l}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
    inner = `<h3>Move it to…</h3><p class="muted" style="margin:-4px 0 12px;font-size:14px">“${esc(x.text)}”</p>
      <div class="lbl" style="margin-bottom:6px">Lists</div>
      <div class="mvgrid">${opt('grocery', 'Groceries', I.cart, '#3fa772')}${opt('today', 'To-do today', I.check, '#22262d')}${opt('tomorrow', 'To-do tomorrow', I.day, '#454b55')}${opt('someday', 'To-do someday', I.review, '#7c828b', 'no date')}</div>
      <div class="lbl" style="margin:14px 0 6px">Calendars (you pick the day and time next)</div>
      <div class="mvgrid">${Object.entries(CATS).map(([k, c]) => opt('cal:' + k, c[0], c[1], c[2])).join('')}${opt('cal:', 'No calendar', I.cal, '#9aa0a8')}</div>
      <div class="foot" style="margin-top:14px"><button type="button" class="btn" data-a="close">Cancel</button></div>`; }
  if (m.kind === 'mood') { const name = MOODS.find(x => x[0] === m.key)[1], cur = (dayDoc(TODAY()).checkins || {})[m.key] || 0;
    inner = `<h3>How's ${name.toLowerCase()} today?</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      ${[4, 3, 2, 1].map(r => `<button type="button" class="btn ${cur === r ? 'dark' : ''}" style="min-height:52px" data-a="rate" data-k="${r}">${RATE[r][0].toUpperCase() + RATE[r].slice(1)}</button>`).join('')}</div>
      <div class="foot" style="margin-top:12px">${cur ? `<button type="button" class="btn warn" data-a="rate" data-k="0">Clear</button>` : ''}<button type="button" class="btn" data-a="close">Close</button></div>`; }
  return `<div class="scrim" data-a="scrim"><form class="modal" data-f="modal" role="dialog" aria-modal="true">${inner}</form></div>`;
}

/* ═════════════ actions ═════════════ */
const setPath = (path, value) => { const o = {}; let cur = o; const ks = path.split('.'); ks.forEach((k, i) => { if (i === ks.length - 1) cur[k] = value; else cur = cur[k] = {}; }); return o; };
function getPath(obj, path) { return path.split('.').reduce((o, k) => o == null ? o : o[k], obj); }
function putTask(t) { store.put('tasks', t); }
function goTab(k) { U.tab = k; U.weekOff = 0; U.monOff = 0; U.armed = null; try { history.replaceState(null, '', '#' + k); } catch (_) {} window.scrollTo(0, 0); render(); }

$root.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const a = b.dataset.a, id = b.dataset.id, k = b.dataset.k;
  if (a === 'scrim') { if (e.target === b) { U.modal = null; U.armed = null; render(); } return; }
  if (!['delTask', 'mdel', 'delAff', 'gdel', 'clearShop', 'dumpDel'].includes(a)) U.armed = null;
  const T = id && S && S.tasks.find(t => t.id === id);
  switch (a) {
    case 'tab': goTab(k); break;
    case 'authmode': U.authMode = k; U.authErr = ''; render(); break;
    case 'mon': U.monOff = k === '0' ? 0 : U.monOff + (+k); render(); break;
    case 'monDay': openAgenda(k); break;
    case 'agenda': openAgenda(TODAY()); break;
    case 'agMore': U.agEnd += 60; render(); break;
    case 'agLess': U.agStart = iso(addDays(pISO(U.agStart), -30)); U.agScroll = k; render(); break;
    case 'agToday': openAgenda(TODAY()); break;
    case 'agCat': U.agCat = k; render(); break;
    case 'wk': U.weekOff = k === '0' ? 0 : U.weekOff + (+k); U.selDay = null; render(); break;
    case 'selDay': U.selDay = k; render(); break;
    case 'todo': U.todo = k; U.pf = 'all'; render(); break;
    case 'pf': U.pf = k; render(); break;
    case 'aff': U.affIdx += +k; render(); break;
    case 'mirror': store.patch('days', TODAY(), { mirror: !dayDoc(TODAY()).mirror }); break;
    case 'mood': U.modal = { kind: 'mood', key: k }; render(); break;
    case 'rate': store.patch('days', TODAY(), { checkins: { [U.modal.key]: +k } }); U.modal = null; render(); break;
    case 'toggle': if (T) { const done = T.status !== 'done'; putTask({ ...T, status: done ? 'done' : 'todo', doneAt: done ? TODAY() : null }); } break;
    case 'push': if (T) { const base = T.date && T.date > TODAY() ? pISO(T.date) : today0(); const d = iso(addDays(base, +k)); putTask({ ...T, date: d }); toast('Moved to ' + fmtDay(d)); } break;
    case 'delTask': if (U.armed === id) { store.del('tasks', id); U.armed = null; } else { U.armed = id; render(); } break;
    case 'moveAll': { const L = overdue(); L.forEach(t => putTask({ ...t, date: TODAY() })); U.todo = 'today'; toast(`Moved ${L.length} to today`); break; }
    case 'carry': { const w = b.dataset.w, s0 = b.dataset.s; let n = 0; S.tasks.forEach(t => { if (t.status !== 'done' && t.date && t.date >= s0 && t.date < w) { putTask({ ...t, date: w }); n++; } }); toast(`Moved ${n} to next Monday`); break; }
    case 'newTask': U.modal = { kind: 'task', date: b.dataset.d ?? (U.todo === 'tomorrow' ? iso(addDays(today0(), 1)) : U.todo === 'upcoming' ? '' : TODAY()) }; render(); break;
    case 'editTask': U.modal = { kind: 'task', id }; render(); break;
    case 'newEv': U.modal = { kind: 'event', date: b.dataset.d, cat: b.dataset.c || '' }; render(); break;
    case 'editEv': U.modal = { kind: 'event', id }; render(); break;
    case 'newProj': U.modal = { kind: 'proj' }; render(); break;
    case 'editProj': U.modal = { kind: 'proj', id }; render(); break;
    case 'pickColor': { const f = b.closest('form'); f.querySelectorAll('[data-a=pickColor]').forEach(s => s.style.outline = 'none'); b.style.outline = '2px solid #22262d'; const r = f.querySelector(`input[value="${k}"]`); if (r) r.checked = true; break; }
    case 'touch': { const p = proj(id); if (p) { store.patch('projects', id, { updated: TODAY() }); toast('Marked updated'); } break; }
    case 'close': U.modal = null; U.armed = null; render(); break;
    case 'mdel': if (U.armed !== 'm') { U.armed = 'm'; render(); break; }
      { const m = U.modal;
        if (m.kind === 'task') store.del('tasks', m.id);
        if (m.kind === 'event') store.del('events', m.id);
        if (m.kind === 'proj') { store.del('projects', m.id); S.tasks.filter(t => t.project === m.id).forEach(t => putTask({ ...t, project: '' })); }
        U.modal = null; U.armed = null; render(); } break;
    case 'sw': { const cur = getPath(st(), k);
      if (k.startsWith('sections.')) { const i = +k.split('.')[1]; const secs = st().sections.map((x, j) => j === i ? { ...x, on: !x.on } : x); store.setSettings({ sections: secs }); }
      else store.setSettings(setPath(k, !cur)); break; }
    case 'secMove': { const i = +k, j = i + (+b.dataset.d), secs = st().sections.slice(); if (j < 0 || j >= secs.length) break; [secs[i], secs[j]] = [secs[j], secs[i]]; store.setSettings({ sections: secs }); break; }
    case 'theme': store.setSettings({ theme: k }); break;
    case 'look': store.setSettings(st().theme === 'photo' ? { look: k } : { look: k, theme: LOOKS[k][2] }); break;
    case 'photo': document.getElementById('photoIn').click(); break;
    case 'delAff': if (U.armed === 'aff' + k) { const A = st().affirmations.slice(); A.splice(+k, 1); store.setSettings({ affirmations: A }); U.armed = null; } else { U.armed = 'aff' + k; render(); } break;
    case 'importToggle': U.importOpen = !U.importOpen; render(); break;
    case 'gtoggle': { const g = (S.grocery || []).find(x => x.id === id); if (g) store.patch('grocery', id, { done: !g.done }); break; }
    case 'gdel': if (U.armed === 'g' + id) { store.del('grocery', id); U.armed = null; } else { U.armed = 'g' + id; render(); } break;
    case 'clearShop': { if (U.armed !== 'shop') { U.armed = 'shop'; render(); break; }
      const done = (S.grocery || []).filter(x => x.done); done.forEach(x => store.del('grocery', x.id)); U.armed = null; toast(`Cleared ${done.length}`); break; }
    case 'export': navigator.clipboard.writeText(JSON.stringify({ app: 'sarahs-hub', exported: new Date().toISOString(), settings: st(), tasks: S.tasks, events: S.events, projects: S.projects, days: S.days, reviews: S.reviews }, null, 2)).then(() => toast('Backup copied'), () => toast("Couldn't copy here")); break;
    case 'signOut': store.signOut(); break;
    case 'pushOn': enablePush(); break;
    case 'pushOff': disablePush(); break;
    case 'testPush': testPush(); break;
    case 'evDone': { const ev = S.events.find(x => x.id === id); if (!ev) break; const d = b.dataset.d;
      store.patch('events', id, { doneOn: (ev.doneOn || []).filter(x => x >= iso(addDays(today0(), -30))).concat([d]) });
      toast(`Nice. ${ev.title} is done`); break; }
    case 'fzPre': { const [w, b2] = k.split('-').map(Number); FZ.work = w; FZ.brk = b2; fzSave(); render(); break; }
    case 'fzAdj': { const [f, n] = k.split(':'); FZ[f] = f === 'work' ? Math.min(120, Math.max(5, FZ[f] + +n)) : Math.min(30, Math.max(1, FZ[f] + +n)); fzSave(); render(); break; }
    case 'fzGo': { const w = document.getElementById('fzw'); if (w) FZ.what = w.value.trim(); fzBeep(0); fzStart('work'); render(); break; }
    case 'fzPause': FZ.left = fzLeft(); FZ.endAt = 0; fzSave(); fzWake(false); render(); break;
    case 'fzResume': FZ.endAt = Date.now() + FZ.left; FZ.left = 0; fzSave(); fzWake(true); render(); break;
    case 'fzSkip': if (FZ.phase === 'work') fzToday(), FZ.done++; fzStart(FZ.phase === 'work' ? 'break' : 'work'); render(); break;
    case 'fzAdd': if (FZ.endAt) FZ.endAt += 300000; else FZ.left += 300000; fzSave(); render(); break;
    case 'fzStop': FZ.phase = 'idle'; FZ.endAt = 0; FZ.left = 0; fzSave(); fzWake(false); document.title = "Sarah's Hub"; render(); break;
    case 'fzSound': FZ.sound = b.checked; fzSave(); break;
    case 'dumpMove': U.modal = { kind: 'move', id }; render(); break;
    case 'dmv': { const dm = U.modal, x = dm && (S.dump || []).find(v => v.id === dm.id); if (!x) break;
      if (k.startsWith('cal:')) { const c = k.slice(4); U.modal = { kind: 'event', title: x.text, date: TODAY(), cat: c, fromDump: x.id }; render(); break; }
      if (k === 'grocery') { store.put('grocery', { name: x.text, done: false, created: new Date().toISOString() }); toast('Moved to groceries'); }
      else { const d = k === 'today' ? TODAY() : k === 'tomorrow' ? iso(addDays(today0(), 1)) : '';
        store.put('tasks', { title: x.text, date: d, project: '', status: 'todo', created: new Date().toISOString() }); toast(d ? `Moved to to-dos · ${fmtDay(d)}` : 'Moved to to-dos · someday'); }
      store.del('dump', x.id); U.modal = null; render(); break; }
    case 'dumpTime': { const x = (S.dump || []).find(v => v.id === id); if (x) { U.modal = { kind: 'event', title: x.text, date: TODAY(), fromDump: id }; render(); } break; }
    case 'dumpDel': if (U.armed === 'd' + id) { store.del('dump', id); U.armed = null; } else { U.armed = 'd' + id; render(); } break;
    case 'mic': dictate('qa'); break;
    case 'micShop': dictate('gq'); break;
  }
});

$root.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, fd = new FormData(f), kind = f.dataset.f;
  if (kind === 'auth') {
    U.authBusy = true; U.authErr = ''; render();
    const email = fd.get('email'), pw = fd.get('password');
    try {
      if (U.authMode === 'in') await store.signIn(email, pw);
      else if (U.authMode === 'up') await store.signUp(email, pw);
      else { await store.reset(email); U.authMode = 'in'; toast('Check your email for a reset link'); }
    } catch (err) {
      const c = err && err.code || '';
      U.authErr = /invalid-credential|wrong-password|user-not-found/.test(c) ? 'That email and password don\'t match.' : /email-already/.test(c) ? 'That email already has an account. Sign in instead.' : /weak-password/.test(c) ? 'Use at least 6 characters.' : /network/.test(c) ? 'No connection. Try again when you\'re online.' : /operation-not-allowed/.test(c) ? 'Email sign-in isn\'t turned on in Firebase yet (see setup guide).' : 'Something went wrong. Try again.';
    }
    U.authBusy = false; render(); return;
  }
  if (kind === 'quick') {
    const q = (fd.get('q') || '').trim(); if (!q) return;
    const r = parseQuick(q); if (!r.title) { toast('Add a few words for the task'); return; }
    f.reset();
    const gc = guessCat(r.title + ' ' + r.notes);
    if (r.time || r.repeat || gc === 'dinner') { const d = r.date || TODAY();
      store.put('events', { title: r.title, date: d, time: r.time || '', end: '', remind: null, notes: r.notes, repeat: r.repeat, cat: gc, doneOn: [] });
      toast(`Added · ${r.repeat ? REPEAT[r.repeat].replace(/ \(.*\)/, '').toLowerCase() : fmtDay(d)}${r.time ? ' ' + fmtTime(r.time) : ''}`); }
    else { const d = r.date ?? (U.todo === 'tomorrow' ? iso(addDays(today0(), 1)) : U.todo === 'upcoming' ? '' : TODAY());
      store.put('tasks', { title: r.title + (r.notes ? ' (' + r.notes + ')' : ''), date: d, project: r.project || '', status: 'todo', created: new Date().toISOString() }); toast(d ? `Added for ${fmtDay(d)}` : 'Added'); }
    render(); return;
  }
  if (kind === 'modal') {
    const m = U.modal;
    if (m.kind === 'task') { const prev = m.id ? S.tasks.find(t => t.id === m.id) || {} : {}; const status = fd.get('status');
      putTask({ ...prev, id: m.id || undefined, title: fd.get('title').trim(), date: fd.get('date') || '', project: fd.get('project') || '', status,
        doneAt: status === 'done' ? (prev.doneAt || TODAY()) : null, created: prev.created || new Date().toISOString() }); }
    if (m.kind === 'event') { const r = fd.get('remind');
      const prev = m.id ? S.events.find(v => v.id === m.id) || {} : {};
      store.put('events', { ...prev, id: m.id || undefined, title: fd.get('title').trim(), date: fd.get('date'), time: fd.get('time') || '', end: fd.get('end') || '', remind: r === 'def' ? null : +r,
        notes: (fd.get('notes') || '').trim(), repeat: fd.get('repeat') || '', cat: fd.get('cat') || '', doneOn: prev.doneOn || [] });
      if (m.fromDump) store.del('dump', m.fromDump); }
    if (m.kind === 'proj') { const prev = m.id ? proj(m.id) || {} : {};
      store.put('projects', { ...prev, id: m.id || undefined, name: fd.get('name').trim(), tag: fd.get('tag').trim().replace(/\s+/g, '-'), color: fd.get('color') || prev.color || COLORS[0],
        status: prev.status || 'Active', notes: prev.notes || '', updated: TODAY(), order: prev.order ?? S.projects.length }); }
    U.modal = null; U.armed = null; render(); return;
  }
  if (kind === 'shop') {
    const raw = (fd.get('g') || '').trim(); if (!raw) return;
    const names = raw.split(',').map(x => x.trim()).filter(Boolean).slice(0, 40);
    const now = new Date().toISOString();
    f.reset(); U.refocus = 'gq';
    names.forEach((n, i) => store.put('grocery', { name: n, done: false, created: now + '-' + String(i).padStart(2, '0') }));
    render();
    toast(names.length === 1 ? 'Added' : `Added ${names.length} items`);
    return;
  }
  if (kind === 'fzwhat') { FZ.what = (fd.get('w') || '').trim(); document.activeElement && document.activeElement.blur(); fzStart('work'); render(); return; }
  if (kind === 'dump') { const d = (fd.get('d') || '').trim(); if (!d) return; f.reset(); U.refocus = 'dq';
    store.put('dump', { text: d, created: new Date().toISOString() }); render(); return; }
  if (kind === 'aff') { const a = (fd.get('a') || '').trim(); if (!a) return; f.reset(); store.setSettings({ affirmations: (st().affirmations || []).concat([a]) }); render(); return; }
  if (kind === 'import') { await importBackup(fd.get('json')); return; }
});

$root.addEventListener('change', e => {
  const el = e.target, c = el.dataset.c;
  if (el.id === 'photoIn' && el.files && el.files[0]) { setPhoto(el.files[0]); el.value = ''; return; }
  if (c === 'set') { let v = el.value; if (el.dataset.num) v = +v; if (el.type === 'time' && !v) return; store.setSettings(setPath(el.dataset.k, v)); }
  if (c === 'pstatus') store.patch('projects', el.dataset.id, { status: el.value, updated: TODAY() });
  if (c === 'pnotes') { const p = proj(el.dataset.id); if (p && (p.notes || '') !== el.value) store.patch('projects', el.dataset.id, { notes: el.value, updated: TODAY() }); }
  if (c === 'rv') { const R = S.reviews[el.dataset.w] || {}; if ((R[el.dataset.k] || '') !== el.value) store.patch('reviews', el.dataset.w, { [el.dataset.k]: el.value }); }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && U.modal) { U.modal = null; U.armed = null; render(); }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && U.user) { e.preventDefault(); if (U.tab !== 'today') goTab('today'); setTimeout(() => document.getElementById('qa')?.focus(), 20); }
});
window.addEventListener('hashchange', () => { const before = U.tab; fromHash(); if (before !== U.tab) render(); });
matchMedia('(min-width: 900px)').addEventListener('change', () => render());
setInterval(() => { if (!U.modal && !busy() && U.user) render(); }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && U.user && !busy()) render(); });

/* ═════════════ photo banner ═════════════ */
function setPhoto(file) {
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const W = 1400, H = 360, c = document.createElement('canvas'); c.width = W; c.height = H;
    const s = Math.max(W / img.width, H / img.height), w = img.width * s, h = img.height * s;
    c.getContext('2d').drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    let q = 0.82, data = c.toDataURL('image/jpeg', q);
    while (data.length > 600000 && q > 0.4) { q -= 0.1; data = c.toDataURL('image/jpeg', q); }
    URL.revokeObjectURL(url); store.setSettings({ bannerImage: data, theme: 'photo' }); toast('Banner updated');
  };
  img.onerror = () => toast("Couldn't read that image");
  img.src = url;
}

/* ═════════════ dictation ═════════════ */
let rec = null;
function dictate(target) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
  if (U.listening && rec) { rec.stop(); return; }
  rec = new SR(); rec.lang = 'en-US'; rec.interimResults = false;
  rec.onresult = ev => { const t = ev.results[0][0].transcript; const qa = document.getElementById(target || 'qa'); if (qa) { qa.value = (qa.value ? qa.value + ' ' : '') + t; qa.focus(); } };
  rec.onend = () => { U.listening = false; const b = $root.querySelector('[data-a=mic],[data-a=micShop]'); if (b) b.classList.remove('on'); };
  rec.onerror = () => toast("Couldn't hear that. Try again, or use your keyboard's mic.");
  U.listening = true; $root.querySelector('[data-a=mic],[data-a=micShop]')?.classList.add('on'); rec.start();
}

/* ═════════════ push notifications ═════════════ */
const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4); const b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function hashId(s) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.from(new Uint8Array(h)).slice(0, 16).map(x => x.toString(16).padStart(2, '0')).join(''); }
function deviceName() { const ua = navigator.userAgent; return /iphone/i.test(ua) ? 'iPhone' : /ipad/i.test(ua) ? 'iPad' : /android/i.test(ua) ? 'Android' : /mac/i.test(ua) ? 'Mac' : /windows/i.test(ua) ? 'Windows PC' : 'Browser'; }
async function checkPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { U.push.state = 'unsupported'; return; }
  if (Notification.permission === 'denied') { U.push.state = 'denied'; return; }
  try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); U.push.state = sub && Notification.permission === 'granted' ? 'on' : 'off'; }
  catch (_) { U.push.state = 'off'; }
}
async function enablePush() {
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { U.push.state = perm === 'denied' ? 'denied' : 'off'; render(); return; }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(CONFIG.vapidPublicKey) });
    const j = sub.toJSON();
    store.put('subs', { id: await hashId(j.endpoint), endpoint: j.endpoint, keys: j.keys, device: deviceName(), created: new Date().toISOString() });
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (tz && tz !== st().timezone) store.setSettings({ timezone: tz });
    U.push.state = 'on'; toast('Reminders are on for this device'); render();
  } catch (err) { console.error(err); toast("Couldn't turn on reminders. Check the setup guide."); }
}
async function disablePush() {
  try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription();
    if (sub) { store.del('subs', await hashId(sub.endpoint)); await sub.unsubscribe(); } } catch (_) {}
  U.push.state = 'off'; toast('Reminders off for this device'); render();
}
async function testPush() {
  store.requestTest();
  try { const reg = await navigator.serviceWorker.ready; reg.showNotification('Preview: this is how reminders look', { body: 'A real test from the reminder service will follow within about 15 minutes.', icon: 'icon-192.png', badge: 'badge-96.png' }); } catch (_) {}
  toast('Test requested');
}

/* ═════════════ import from the first hub ═════════════ */
async function importBackup(text) {
  let d; try { d = JSON.parse(text); } catch (_) { toast("That doesn't look like a backup"); return; }
  const ops = [], pmap = {};
  for (const p of d.projects || []) {
    const existing = S.projects.find(x => (x.tag || '').toLowerCase() === (p.tag || '').toLowerCase());
    if (existing) { pmap[p.id] = existing.id; continue; }
    const id = uid(); pmap[p.id] = id;
    ops.push(['put', 'projects', { id, name: p.name, tag: p.tag, color: p.color || COLORS[0], status: p.status || 'Active', notes: p.notes || '', updated: p.updated || TODAY(), order: S.projects.length + ops.length }]);
  }
  const seen = new Set(S.tasks.map(t => t.title + '|' + (t.date || '')));
  for (const t of d.tasks || []) { if (seen.has(t.title + '|' + (t.date || ''))) continue;
    ops.push(['put', 'tasks', { title: t.title, date: t.date || '', project: pmap[t.project] || (S.projects.some(p => p.id === t.project) ? t.project : ''), status: t.status || 'todo', doneAt: t.doneAt || null, created: new Date().toISOString() }]); }
  const seenE = new Set(S.events.map(e => e.title + '|' + e.date));
  for (const e of d.events || []) { if (seenE.has(e.title + '|' + e.date)) continue; ops.push(['put', 'events', { title: e.title, date: e.date, time: e.time || '', end: e.end || '', remind: e.remind ?? null }]); }
  const days = {};
  for (const [date, c] of Object.entries(d.checkins || {})) days[date] = { ...(days[date] || {}), checkins: c };
  for (const [date, v] of Object.entries(d.mirror || {})) if (v) days[date] = { ...(days[date] || {}), mirror: true };
  for (const [date, v] of Object.entries(d.days || {})) days[date] = { ...(days[date] || {}), ...v };
  for (const [date, v] of Object.entries(days)) ops.push(['put', 'days', { id: date, ...v }]);
  for (const [w, v] of Object.entries(d.reviews || {})) ops.push(['put', 'reviews', { id: w, ...v }]);
  try {
    await store.bulk(ops);
    const s = d.settings || {}, patch = {};
    for (const k of ['name', 'title', 'countdownLabel', 'countdownDate']) if (s[k]) patch[k] = s[k];
    if (Array.isArray(d.affirmations) && d.affirmations.length) patch.affirmations = d.affirmations;
    else if (Array.isArray(s.affirmations) && s.affirmations.length) patch.affirmations = s.affirmations;
    if (s.hideAff !== undefined) patch.hideAff = !!s.hideAff;
    if (Object.keys(patch).length) store.setSettings(patch);
    U.importOpen = false; toast(`Imported ${ops.length} items`); render();
  } catch (err) { console.error(err); toast('Import failed. Try again when online.'); }
}

/* ═════════════ boot ═════════════ */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW', err));
(async () => {
  try {
    store = await createStore(state => { S = state; requestRender(); }, u => { U.user = u; if (u) checkPush().then(() => requestRender()); requestRender(); });
    S = store.state();
  } catch (err) {
    $root.innerHTML = `<div class="boot" style="padding:24px;text-align:center">Couldn't start the app. Check your connection and reopen it.</div>`;
  }
})();
