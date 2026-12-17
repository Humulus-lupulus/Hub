// Data layer. Uses Firebase (synced across devices) when config.js is filled in,
// otherwise keeps everything on this device so the app still works.
import { CONFIG } from './config.js';

const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const COLLS = ['tasks', 'events', 'projects', 'days', 'reviews', 'subs', 'grocery', 'dump'];

export const DEFAULT_SETTINGS = {
  name: 'Sarah',
  title: "Sarah's Hub",
  countdownLabel: 'Thesis defense',
  countdownDate: '2026-12-10',
  theme: 'sky',
  look: 'classic',
  bannerImage: '',
  hideAff: false,
  sections: [
    { key: 'today', on: true }, { key: 'next', on: true }, { key: 'dump', on: true }, { key: 'focus', on: true }, { key: 'calendar', on: true }, { key: 'todos', on: true }, { key: 'groceries', on: true },
    { key: 'checkins', on: true }, { key: 'mirror', on: true }, { key: 'projects', on: false }
  ],
  reminders: {
    brief: { on: true, time: '07:30' },
    before: { on: true, mins: 30 },
    evening: { on: true, time: '20:00' },
    weekly: { on: true, day: 0, time: '18:00' },
    quiet: { on: true, start: '22:00', end: '06:00' }
  },
  timezone: (Intl.DateTimeFormat().resolvedOptions().timeZone) || 'America/New_York',
  affirmations: [
    "I don't have to do it all today. I just have to do the next right thing.",
    'My work is careful, and careful work counts.',
    "I'm allowed to rest before I'm empty.",
    'I know this material better than I think I do.',
    'Progress, not perfection.'
  ]
};

export const SEED_PROJECTS = [
  { name: 'Thesis defense', tag: 'defense', color: '#c23a6c', status: 'Active', notes: 'Defense Dec 10.', order: 0 },
  { name: 'Phase 1 · 96-well screen', tag: 'phase1', color: '#4fb7c4', status: 'Active', notes: 'Methyl blue assay, both NRRL strains.', order: 1 },
  { name: 'Phase 2 · Tabletop fermentations', tag: 'phase2', color: '#8f7ee8', status: 'Not started', notes: '', order: 2 },
  { name: 'Phase 3 · 3 L bioreactor', tag: 'phase3', color: '#e8954a', status: 'Not started', notes: '', order: 3 }
];

export const isConfigured = () => {
  const k = CONFIG && CONFIG.firebase && CONFIG.firebase.apiKey;
  return !!k && !/PASTE/i.test(k);
};
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2));

export function mergeSettings(s) {
  const d = DEFAULT_SETTINGS, o = s || {};
  const r = Object.assign({}, d.reminders, o.reminders || {});
  for (const k of Object.keys(d.reminders)) r[k] = Object.assign({}, d.reminders[k], (o.reminders || {})[k] || {});
  let sections = Array.isArray(o.sections) ? o.sections.filter(x => d.sections.some(y => y.key === x.key)) : d.sections;
  // new sections land next to where they sit in the defaults, not at the very bottom
  d.sections.forEach((x, di) => {
    if (sections.some(y => y.key === x.key)) return;
    let at = sections.length;
    for (let j = di - 1; j >= 0; j--) { const p = sections.findIndex(y => y.key === d.sections[j].key); if (p >= 0) { at = p + 1; break; } }
    sections = sections.slice(0, at).concat([x], sections.slice(at));
  });
  return Object.assign({}, d, o, { reminders: r, sections, affirmations: Array.isArray(o.affirmations) ? o.affirmations : d.affirmations });
}

function emptyState() {
  return { settings: mergeSettings({}), tasks: [], events: [], projects: [], days: {}, reviews: {}, subs: [], grocery: [], dump: [], ready: false };
}

/* ───────────── device-only store ───────────── */
function localStore(onChange, onAuth) {
  const KEY = 'sarahs-hub-local-v1';
  let S = emptyState();
  try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw) S = Object.assign(S, raw); } catch (_) {}
  if (!S.seeded) { S.projects = SEED_PROJECTS.map(p => ({ id: uid(), ...p, updated: today() })); S.seeded = true; }
  S.settings = mergeSettings(S.settings); S.ready = true;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} onChange(S); };
  const arr = { tasks: 1, events: 1, projects: 1, subs: 1, grocery: 1, dump: 1 };
  const api = {
    mode: 'local', state: () => S, status: () => 'local',
    put(coll, obj) { const o = { ...obj, id: obj.id || uid() };
      if (arr[coll]) { const i = S[coll].findIndex(x => x.id === o.id); if (i >= 0) S[coll][i] = o; else S[coll].push(o); }
      else S[coll][o.id] = Object.assign({}, S[coll][o.id] || {}, o);
      save(); return o.id; },
    del(coll, id) { if (arr[coll]) S[coll] = S[coll].filter(x => x.id !== id); else delete S[coll][id]; save(); },
    patch(coll, id, data) { if (arr[coll]) { const x = S[coll].find(x => x.id === id); if (x) Object.assign(x, data); } else S[coll][id] = deepMerge(S[coll][id] || {}, data); save(); },
    setSettings(p) { S.settings = mergeSettings(deepMerge(S.settings, p)); save(); },
    replaceSettings(s) { S.settings = mergeSettings(s); save(); },
    async bulk(ops) { for (const [kind, coll, obj] of ops) { if (kind === 'put') api.put(coll, obj); } },
    requestTest() {},
    user: () => null, signIn() {}, signUp() {}, reset() {}, signOut() {}
  };
  setTimeout(() => { onAuth({ local: true }); onChange(S); }, 0);
  return api;
}

/* ───────────── Firebase store ───────────── */
async function firebaseStore(onChange, onAuth) {
  const [appM, authM, fs] = await Promise.all([
    import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js')
  ]);
  const app = appM.initializeApp(CONFIG.firebase);
  const auth = authM.getAuth(app);
  let db;
  try { db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
  catch (_) { db = fs.getFirestore(app); }

  let S = emptyState(), me = null, unsubs = [], pending = {}, seeded = false;
  let raf = 0; const changed = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; onChange(S); }); };
  const userRef = () => fs.doc(db, 'users', me.uid);
  const ref = (coll, id) => fs.doc(db, 'users', me.uid, coll, id);
  const fail = e => { console.error(e); window.dispatchEvent(new CustomEvent('hub-error', { detail: e && e.message || String(e) })); };
  const clean = o => { const r = {}; for (const [k, v] of Object.entries(o)) if (v !== undefined) r[k] = v; return r; };

  function listen() {
    unsubs.forEach(u => u()); unsubs = []; S = emptyState(); seeded = false;
    const opts = { includeMetadataChanges: true };
    unsubs.push(fs.onSnapshot(userRef(), opts, snap => {
      pending.user = snap.metadata.hasPendingWrites;
      if (!snap.exists()) {
        if (!snap.metadata.fromCache && !seeded) { seeded = true; seed(); }
        return;
      }
      const d = snap.data();
      S.settings = mergeSettings(d.settings); S.ready = true; S.lastTestAt = d.testPushAt || null;
      changed();
    }, fail));
    for (const c of COLLS) {
      unsubs.push(fs.onSnapshot(fs.collection(db, 'users', me.uid, c), opts, snap => {
        pending[c] = snap.metadata.hasPendingWrites;
        if (c === 'days' || c === 'reviews') { const m = {}; snap.forEach(d => { m[d.id] = d.data(); }); S[c] = m; }
        else S[c] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        changed();
      }, fail));
    }
  }
  async function seed() {
    try {
      const b = fs.writeBatch(db);
      b.set(userRef(), { settings: DEFAULT_SETTINGS, created: fs.serverTimestamp() }, { merge: true });
      for (const p of SEED_PROJECTS) b.set(ref('projects', uid()), { ...p, updated: today() });
      await b.commit();
    } catch (e) { fail(e); }
  }

  authM.onAuthStateChanged(auth, u => {
    me = u;
    if (!u) { unsubs.forEach(x => x()); unsubs = []; S = emptyState(); onAuth(null); return; }
    listen(); onAuth(u);
  });
  window.addEventListener('online', changed); window.addEventListener('offline', changed);

  const api = {
    mode: 'cloud', state: () => S,
    status: () => !navigator.onLine ? 'offline' : Object.values(pending).some(Boolean) ? 'saving' : 'synced',
    put(coll, obj) { const id = obj.id || uid(); const { id: _x, ...data } = obj; fs.setDoc(ref(coll, id), clean(data)).catch(fail); return id; },
    del(coll, id) { fs.deleteDoc(ref(coll, id)).catch(fail); },
    patch(coll, id, data) { fs.setDoc(ref(coll, id), data, { merge: true }).catch(fail); },
    setSettings(p) { fs.setDoc(userRef(), { settings: p }, { merge: true }).catch(fail); },
    replaceSettings(s) { fs.updateDoc(userRef(), { settings: s }).catch(fail); },
    async bulk(ops) {
      for (let i = 0; i < ops.length; i += 400) {
        const b = fs.writeBatch(db);
        for (const [kind, coll, obj] of ops.slice(i, i + 400)) {
          if (kind === 'put') { const id = obj.id || uid(); const { id: _x, ...data } = obj; b.set(ref(coll, id), clean(data), { merge: true }); }
        }
        await b.commit();
      }
    },
    requestTest() { fs.setDoc(userRef(), { testPushAt: fs.serverTimestamp() }, { merge: true }).catch(fail); },
    user: () => me,
    signIn: (e, p) => authM.signInWithEmailAndPassword(auth, e, p),
    signUp: (e, p) => authM.createUserWithEmailAndPassword(auth, e, p),
    reset: e => authM.sendPasswordResetEmail(auth, e),
    signOut: () => authM.signOut(auth)
  };
  return api;
}

export async function createStore(onChange, onAuth) {
  if (!isConfigured()) return localStore(onChange, onAuth);
  try { return await firebaseStore(onChange, onAuth); }
  catch (e) {
    console.error('Firebase failed to load', e);
    window.dispatchEvent(new CustomEvent('hub-error', { detail: "Couldn't reach the sync service. Check your connection." }));
    throw e;
  }
}

export function deepMerge(a, b) {
  const out = Array.isArray(a) ? a.slice() : Object.assign({}, a);
  for (const [k, v] of Object.entries(b || {})) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && a && typeof a[k] === 'object' && !Array.isArray(a[k]) ? deepMerge(a[k], v) : v;
  }
  return out;
}
function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
