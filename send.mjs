// Sends Sarah's Hub reminders. Runs on GitHub Actions every 15 minutes.
// Needs these repository secrets: FIREBASE_SERVICE_ACCOUNT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT
import admin from 'firebase-admin';
import webpush from 'web-push';

const WINDOW_MIN = 45; // send anything that came due in the last 45 minutes and hasn't been sent yet
const env = k => { const v = process.env[k]; if (!v) { console.error(`Missing secret ${k}`); process.exit(1); } return v.trim(); };

admin.initializeApp({ credential: admin.credential.cert(JSON.parse(env('FIREBASE_SERVICE_ACCOUNT'))) });
const db = admin.firestore();
webpush.setVapidDetails(env('VAPID_SUBJECT'), env('VAPID_PUBLIC_KEY'), env('VAPID_PRIVATE_KEY'));

/* ── time-zone helpers (no extra libraries) ── */
function parts(date, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' })
    .formatToParts(date).map(x => [x.type, x.value]));
  return p;
}
function offsetMs(date, tz) { const p = parts(date, tz); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(date.getTime() / 1000) * 1000; }
function zoned(ymd, hm, tz) { // local date + time in tz → epoch ms
  const [y, m, d] = ymd.split('-').map(Number), [h, mi] = (hm || '00:00').split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  let t = guess - offsetMs(new Date(guess), tz);
  t = guess - offsetMs(new Date(t), tz);
  return t;
}
const localDate = (ms, tz) => { const p = parts(new Date(ms), tz); return `${p.year}-${p.month}-${p.day}`; };
const localHM = (ms, tz) => { const p = parts(new Date(ms), tz); return `${p.hour}:${p.minute}`; };
const localDow = (ms, tz) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts(new Date(ms), tz).weekday);
const addDaysYMD = (ymd, n) => { const [y, m, d] = ymd.split('-').map(Number); const x = new Date(Date.UTC(y, m - 1, d + n)); return x.toISOString().slice(0, 10); };
const daysBetween = (a, b) => Math.round((Date.UTC(...b.split('-').map((v, i) => i === 1 ? v - 1 : +v)) - Date.UTC(...a.split('-').map((v, i) => i === 1 ? v - 1 : +v))) / 864e5);
const fmtTime = hm => { let [h, m] = hm.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return m ? `${h}:${String(m).padStart(2, '0')} ${ap}` : `${h} ${ap}`; };
const inQuiet = (hm, q) => { if (!q || !q.on || !q.start || !q.end || q.start === q.end) return false; return q.start < q.end ? (hm >= q.start && hm < q.end) : (hm >= q.start || hm < q.end); };

const DEFAULT_REM = { brief: { on: true, time: '07:30' }, before: { on: true, mins: 30 }, evening: { on: true, time: '20:00' }, weekly: { on: true, day: 0, time: '18:00' }, quiet: { on: true, start: '22:00', end: '06:00' } };

async function runForUser(userDoc) {
  const uid = userDoc.id, data = userDoc.data() || {}, s = data.settings || {};
  const tz = s.timezone || 'America/New_York';
  const R = {}; for (const k of Object.keys(DEFAULT_REM)) R[k] = { ...DEFAULT_REM[k], ...((s.reminders || {})[k] || {}) };
  const base = db.collection('users').doc(uid);
  const subsSnap = await base.collection('subs').get();
  if (subsSnap.empty) { console.log(`${uid}: no devices`); return; }

  const metaRef = base.collection('meta').doc('push');
  const meta = (await metaRef.get()).data() || {};
  const sent = meta.sent || {};
  const now = Date.now(), today = localDate(now, tz), yesterday = addDaysYMD(today, -1);
  const due = []; // {key, at, title, body, url, quietOk}

  const [tasksSnap, eventsSnap, daySnap] = await Promise.all([
    base.collection('tasks').get(), base.collection('events').get(), base.collection('days').doc(today).get()
  ]);
  const tasks = tasksSnap.docs.map(d => d.data());

  for (const day of [yesterday, today]) {
    if (R.brief.on) {
      const dueN = tasks.filter(t => t.status !== 'done' && t.date === day).length;
      const lateN = tasks.filter(t => t.status !== 'done' && t.date && t.date < day).length;
      const bits = [`${dueN} task${dueN === 1 ? '' : 's'} due today`];
      if (lateN) bits.push(`${lateN} overdue`);
      let cd = '';
      if (s.countdownDate) { const n = daysBetween(day, s.countdownDate); if (n > 0) cd = ` ${n} day${n === 1 ? '' : 's'} to ${s.countdownLabel || 'your countdown'}.`; else if (n === 0) cd = ` Today: ${s.countdownLabel || 'the big day'}. You've got this.`; }
      due.push({ key: `brief:${day}`, at: zoned(day, R.brief.time, tz), title: `Good morning, ${s.name || 'there'}`, body: bits.join(', ') + '.' + cd, url: './#today' });
    }
    if (R.evening.on && day === today) {
      const c = (daySnap.data() || {}).checkins || {};
      if (!['work', 'body', 'family', 'self', 'home', 'dreams'].every(k => c[k])) due.push({ key: `evening:${day}`, at: zoned(day, R.evening.time, tz), title: 'Evening check-in', body: 'How did today go? Rate Work, Body, Family, Self, Home and Dreams.', url: './#today' });
    }
    if (R.weekly.on && localDow(zoned(day, '12:00', tz), tz) === +R.weekly.day) {
      due.push({ key: `weekly:${day}`, at: zoned(day, R.weekly.time, tz), title: 'Weekly review is ready', body: 'Two minutes to look back and plan next week.', url: './#review' });
    }
  }
  // repeating events: work out which days they land on (yesterday through two days ahead covers every reminder offset)
  const dowOf = ymd => new Date(ymd + 'T12:00:00Z').getUTCDay();
  const occurs = (e, d) => {
    if (!e.repeat) return e.date === d;
    if (!e.date || d < e.date) return false;
    if (e.repeat === 'daily') return true;
    if (e.repeat === 'weekdays') return dowOf(d) >= 1 && dowOf(d) <= 5;
    if (e.repeat === 'weekly') return dowOf(d) === dowOf(e.date);
    return false;
  };
  const occs = [];
  for (const doc of eventsSnap.docs) {
    const e = doc.data();
    if (!e.repeat) { if (e.date >= yesterday) occs.push([doc, e]); continue; }
    for (let i = -1; i <= 2; i++) { const d = addDaysYMD(today, i); if (occurs(e, d) && !(e.doneOn || []).includes(d)) occs.push([doc, { ...e, date: d }]); }
  }
  for (const [doc, e] of occs) {
    if (!e.time) continue;
    const mins = e.remind === null || e.remind === undefined ? (R.before.on ? +R.before.mins : -1) : +e.remind;
    if (mins < 0) continue;
    const start = zoned(e.date, e.time, tz);
    if (start < now - 5 * 60000) continue; // already started
    const when = e.date === today ? `Today at ${fmtTime(e.time)}` : `${e.date} at ${fmtTime(e.time)}`;
    due.push({ key: `ev:${doc.id}:${e.date}:${e.time}:${mins}`, at: start - mins * 60000, title: mins === 0 ? `Starting now: ${e.title}` : `Coming up: ${e.title}`, body: when, url: './#week', quietOk: true });
  }
  if (data.testPushAt && (!meta.lastTest || data.testPushAt.toMillis() > meta.lastTest)) {
    due.push({ key: `test:${data.testPushAt.toMillis()}`, at: now, title: 'Reminders are working', body: "This is a test from Sarah's Hub.", url: './#me', quietOk: true, test: true });
  }

  const toSend = due.filter(d => !sent[d.key] && d.at <= now && now - d.at <= WINDOW_MIN * 60000)
    .filter(d => d.test || !inQuiet(localHM(d.at, tz), R.quiet));
  console.log(`${uid}: ${due.length} scheduled, ${toSend.length} to send now, ${subsSnap.size} device(s)`);

  for (const n of toSend) {
    const payload = JSON.stringify({ title: n.title, body: n.body, url: n.url, tag: n.key.split(':')[0] });
    for (const sd of subsSnap.docs) {
      const sub = sd.data();
      try { await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, payload, { TTL: 3600 }); }
      catch (err) {
        if (err.statusCode === 404 || err.statusCode === 410) { console.log(`removing expired device ${sd.id}`); await sd.ref.delete(); }
        else console.error(`push failed (${err.statusCode || ''}):`, err.body || err.message);
      }
    }
    sent[n.key] = now;
  }
  // keep the sent-list small: forget anything older than 3 days
  for (const [k, t] of Object.entries(sent)) if (now - t > 3 * 864e5) delete sent[k];
  const test = toSend.find(n => n.test);
  const upd = { sent, lastRun: now, lastTest: test ? data.testPushAt.toMillis() : (meta.lastTest || null) };
  await metaRef.set(upd, { merge: false });
}

const users = await db.collection('users').get();
for (const u of users.docs) { try { await runForUser(u); } catch (e) { console.error(`user ${u.id} failed:`, e); } }
console.log('done');
process.exit(0);
