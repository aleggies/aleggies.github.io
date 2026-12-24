/* ===================== BRIGHTSIDE GOOGLE BACKEND =====================
   Your own private helper that lives in YOUR Google account (nobody else's server).
   What it does:
     • Keeps the latest Brightspace sync so your phone can load it anywhere
     • Puts every due date / quiz / exam into a "Brightspace" Google Calendar with phone reminders
       (exams: 1 week, 2 days, 1 day and 2 hours before; everything else: 1 day and 3 hours before)
     • Emails you when something NEW shows up (new assignment, quiz, exam, discussion…)
     • Tells the app when you're free so it can suggest study times, and can add study blocks to your calendar
   SETUP (one time, ~3 minutes) — if you copied this from the Brightside app, your secret token is already filled in below:
     1. Save (💾).
     2. Deploy → New deployment → gear ⚙ → "Web app" → Execute as: Me → Who has access: Anyone → Deploy.
        Click Authorize access → pick your account → Advanced → Go to project (unsafe) → Allow. (It's your own script.)
     3. Copy the Web app URL and paste it into Brightside. The app finishes the setup by itself.
   Optional: paste your Brightspace calendar feed into ICS_URL (Brightspace → Calendar → Subscribe) so due dates update hourly.
   Your notification and email choices are made in the app (Settings → Notifications) — no need to edit anything here.
   "Anyone" only means the URL is reachable; every request must carry your secret token or it is refused.
   ===================================================================== */
var PRESET_TOKEN = (typeof PRESET_TOKEN === 'string' && PRESET_TOKEN) ? PRESET_TOKEN : ''; // set by the loader / the app
var SETTINGS = {
  ICS_URL: '',                              // optional Brightspace calendar feed link
  DEADLINE_CALENDAR: 'Brightspace',         // calendar that holds due dates (created for you)
  STUDY_CALENDAR: 'Study (Brightside)',     // calendar for study blocks (created for you)
  EXAM_REMINDERS_MIN: [10080, 2880, 1440, 120],
  OTHER_REMINDERS_MIN: [1440, 180],
  STUDY_REMINDER_MIN: 15,
  EMAIL_NEW_ITEMS: true,                    // email me when new Brightspace items appear
  EMAIL_NEW_GRADES: true,                   // email me when a new grade is posted (checked each time you sync)
  EMAIL_MORNING_DIGEST: false,              // email a short "today/tomorrow" list every morning
  EMAIL_WEEKLY_PREVIEW: true,               // Sunday evening: everything due in the coming week
  EMAIL_EXAM_COUNTDOWN: true,               // 3 days before each exam: a heads-up with your study blocks
  DIGEST_HOUR: 7,
  MAX_CREATES_PER_RUN: 60                   // Google limits how fast events can be created
};

var P = PropertiesService.getScriptProperties();
var BACKEND_VERSION = 4;

function tz_() { return Session.getScriptTimeZone() || 'America/New_York'; }
function conv_(y, mo, d, h, mi, s, tz) {
  function p(n) { return (n < 10 ? '0' : '') + n; }
  return Utilities.parseDate(y + '-' + p(mo) + '-' + p(d) + ' ' + p(h) + ':' + p(mi) + ':' + p(s), tz || tz_(), 'yyyy-MM-dd HH:mm:ss').getTime();
}

// ---------- storage (gzipped, chunked: script properties hold 9 KB per value) ----------
function putBig_(name, obj) {
  var b64 = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(obj), 'application/json')).getBytes());
  var CH = 8500, n = Math.ceil(b64.length / CH), props = {};
  for (var i = 0; i < n; i++) props[name + '_' + i] = b64.slice(i * CH, (i + 1) * CH);
  var old = +(P.getProperty(name + '_n') || 0);
  props[name + '_n'] = String(n);
  P.setProperties(props, false);
  for (var j = n; j < old; j++) P.deleteProperty(name + '_' + j);
}
function getBig_(name) {
  var n = +(P.getProperty(name + '_n') || 0); if (!n) return null;
  var s = ''; for (var i = 0; i < n; i++) s += P.getProperty(name + '_' + i) || '';
  try { return JSON.parse(Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(s), 'application/x-gzip')).getDataAsString()); } catch (e) { return null; }
}
function getJson_(k, def) { try { var v = P.getProperty(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
function setJson_(k, v) { P.setProperty(k, JSON.stringify(v)); }

// ---------- web endpoints ----------
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function token_() {
  var tok = P.getProperty('TOKEN');
  if (!tok && PRESET_TOKEN && PRESET_TOKEN.length >= 24) { P.setProperty('TOKEN', PRESET_TOKEN); tok = PRESET_TOKEN; }
  return tok;
}
function authed_(t) {
  var tok = token_(); if (!tok || !t) return false;
  t = String(t); if (t.length !== tok.length) return false;
  var d = 0; for (var i = 0; i < tok.length; i++) d |= tok.charCodeAt(i) ^ t.charCodeAt(i); // same time whatever the guess
  return d === 0;
}
function pruneDone_(dm) { var cut = Date.now() - 240 * 86400000; Object.keys(dm).forEach(function (k) { if (dm[k] < cut) delete dm[k]; }); return dm; }
// Creates the calendars and the hourly job the first time the app connects (so you never have to press Run).
function ensureSetup_() {
  if (P.getProperty('setupDone') === '2') return { already: true };
  cal_(SETTINGS.DEADLINE_CALENDAR, CalendarApp.Color.RED);
  cal_(SETTINGS.STUDY_CALENDAR, CalendarApp.Color.GREEN);
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'syncAll'; });
  if (!has) ScriptApp.newTrigger('syncAll').timeBased().everyHours(1).create();
  P.setProperty('setupDone', '2');
  return { created: true };
}
// Preferences chosen in the app. Anything missing falls back to SETTINGS above.
var DEFAULT_PREFS = {
  cal: { exam: [10080, 2880, 1440, 120], quiz: [1440, 180], assignment: [1440, 180], discussion: [1440, 180], task: [1440, 180], event: [60] },
  email: { newItems: true, newItemKinds: { exam: true, quiz: true, assignment: true, discussion: true, task: true, event: false }, newGrades: true, news: false, missing: true, examCountdown: true, weekly: true, digest: false, digestHour: 7 },
  muted: {}
};
function prefs_() {
  var p = getJson_('prefs', null) || {}, d = DEFAULT_PREFS;
  var out = { cal: {}, email: {}, muted: p.muted || {} };
  Object.keys(d.cal).forEach(function (k) { out.cal[k] = p.cal && Array.isArray(p.cal[k]) ? p.cal[k].slice(0, 5) : (k === 'exam' ? SETTINGS.EXAM_REMINDERS_MIN : k === 'event' ? d.cal.event : SETTINGS.OTHER_REMINDERS_MIN); });
  Object.keys(d.email).forEach(function (k) { out.email[k] = p.email && p.email[k] != null ? p.email[k] : d.email[k]; });
  if (!(p.email && p.email.newItems != null)) out.email.newItems = SETTINGS.EMAIL_NEW_ITEMS;
  if (!(p.email && p.email.newGrades != null)) out.email.newGrades = SETTINGS.EMAIL_NEW_GRADES;
  if (!(p.email && p.email.weekly != null)) out.email.weekly = SETTINGS.EMAIL_WEEKLY_PREVIEW;
  if (!(p.email && p.email.examCountdown != null)) out.email.examCountdown = SETTINGS.EMAIL_EXAM_COUNTDOWN;
  if (!(p.email && p.email.digest != null)) out.email.digest = SETTINGS.EMAIL_MORNING_DIGEST;
  return out;
}

function doGet(e) {
  var q = (e && e.parameter) || {};
  if (!authed_(q.t)) return out_({ ok: false, error: 'bad token' });
  try {
    var a = q.a || 'data';
    if (a === 'status') { var su = ensureSetup_(); if (su.created) { try { syncAll(); } catch (x) {} } return out_({ ok: true, version: BS.VERSION, backend: BACKEND_VERSION, tz: tz_(), email: Session.getEffectiveUser().getEmail(), setup: su, lastSync: getJson_('lastSync', null), snapshotAt: getJson_('snapMeta', {}).fetchedAt || null, hasIcs: !!icsUrl_(), triggers: ScriptApp.getProjectTriggers().length }); }
    if (a === 'ics') {
      var pr = prefs_(), items = allItems_().filter(function (i) { var t = BS.itemTime(i); return !i.done && !i.opensLater && t != null && t > Date.now() - 86400000; });
      var ics = BS.buildIcs(items, { name: 'Brightspace (Brightside)', examAlarms: pr.cal.exam, alarms: pr.cal.assignment });
      return ContentService.createTextOutput(ics).setMimeType(ContentService.MimeType.ICAL);
    }
    if (a === 'getBackup') return out_({ ok: true, backup: getBig_('appBackup') });
    if (a === 'testEmail') { MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: '☀️ Brightside test email', htmlBody: '<p>Emails from your Brightside backend work. 🎉</p><p style="color:#888;font-size:12px">You can choose which emails you get in Brightside → Settings → Notifications.</p>' }); return out_({ ok: true }); }
    if (a === 'data') return out_(dataPayload_(+q.days || 21));
    if (a === 'sync') { var r = syncAll(); return out_({ ok: true, calendar: r }); }
    if (a === 'addStudy') return out_(addStudy_(q.s, q.e, q.title, q.d, q.id));
    if (a === 'delStudy') return out_(delStudy_(q.id));
    if (a === 'done') { var dm = getJson_('done', {}); if (q.v === '0') delete dm[q.k]; else dm[q.k] = Date.now(); setJson_('done', pruneDone_(dm)); return out_({ ok: true }); }
    return out_({ ok: false, error: 'unknown action' });
  } catch (err) { return out_({ ok: false, error: String(err && err.message || err) }); }
}

function doPost(e) {
  var body;
  try { body = JSON.parse(e && e.parameter && e.parameter.payload ? e.parameter.payload : e.postData.contents); } catch (x) { return out_({ ok: false, error: 'bad json' }); }
  if (!authed_(body.t)) return out_({ ok: false, error: 'bad token' });
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out_({ ok: false, error: 'busy, try again' });
  try {
    if (body.a === 'snapshot' && body.data && body.data.app === 'brightside') {
      var prevSnap = getBig_('snap');
      // A late delivery (e.g. the slow fallback path) must not replace newer data.
      if (prevSnap && Date.parse(body.data.fetchedAt) < Date.parse(prevSnap.fetchedAt)) return out_({ ok: true, stale: true });
      if (!Array.isArray(body.data.courses)) return out_({ ok: false, error: 'bad json' });
      putBig_('snap', body.data);
      try { notifyGrades_(BS.gradeDiff(prevSnap, body.data).filter(function (g) { return !prefs_().muted[g.courseId]; })); } catch (e) { Logger.log('grade email: ' + e); }
      try { notifyNews_(prevSnap, body.data); } catch (e) { Logger.log('news email: ' + e); }
      try { notifyMissing_(prevSnap, body.data); } catch (e) { Logger.log('missing email: ' + e); }
      setJson_('snapMeta', { fetchedAt: body.data.fetchedAt, courses: (body.data.courses || []).length, items: (body.data.items || []).length });
      var cal = syncAll(true);
      return out_({ ok: true, calendar: cal });
    }
    if (body.a === 'backup' && body.state) { putBig_('appBackup', { at: new Date().toISOString(), state: body.state }); return out_({ ok: true }); }
    if (body.a === 'ics') {
      var u = String(body.url || '').trim();
      if (u && !/^https:\/\/[^\s]+\.ics(\?|$)|^https:\/\/[^\s]+\/feed/i.test(u)) return out_({ ok: false, error: 'That doesn\'t look like a calendar feed link' });
      if (u) P.setProperty('ICS_URL', u); else P.deleteProperty('ICS_URL');
      var res = u ? fetchIcs_() : null;
      if (res && res.error) return out_({ ok: false, error: 'Brightspace said ' + res.error + ' — copy the link again' });
      var c4 = syncAll(true);
      return out_({ ok: true, items: res ? res.items.length : 0, calendar: c4 });
    }
    if (body.a === 'prefs' && body.prefs) { setJson_('prefs', { cal: body.prefs.cal, email: body.prefs.email, muted: body.prefs.muted || {} }); var c3 = syncAll(true); return out_({ ok: true, calendar: c3 }); }
    if (body.a === 'custom' && Array.isArray(body.items)) { putBig_('custom', body.items.slice(0, 300)); var c2 = syncAll(true); return out_({ ok: true, calendar: c2 }); }
    if (body.a === 'done' && body.k) { var dm = getJson_('done', {}); if (body.v === 0) delete dm[body.k]; else dm[body.k] = Date.now(); setJson_('done', pruneDone_(dm)); return out_({ ok: true }); }
    return out_({ ok: false, error: 'unknown action' });
  } catch (err) { return out_({ ok: false, error: String(err && err.message || err) }); }
  finally { lock.releaseLock(); }
}

function dataPayload_(days) {
  var now = Date.now();
  return {
    ok: true, version: BS.VERSION, backend: BACKEND_VERSION, serverTime: new Date(now).toISOString(), tz: tz_(),
    snapshot: getBig_('snap'), ics: getBig_('ics'), done: getJson_('done', {}),
    busy: busy_(now, now + Math.min(days, 45) * 86400000), study: studyEvents_(now - 86400000, now + 45 * 86400000),
    lastSync: getJson_('lastSync', null)
  };
}

// ---------- calendars ----------
function cal_(name, color) {
  var c = CalendarApp.getCalendarsByName(name)[0];
  if (!c) { c = CalendarApp.createCalendar(name); try { c.setColor(color); } catch (e) {} }
  return c;
}
function busy_(from, to) {
  var skip = {}; var dl = CalendarApp.getCalendarsByName(SETTINGS.DEADLINE_CALENDAR)[0]; if (dl) skip[dl.getId()] = 1;
  var out = [];
  CalendarApp.getAllCalendars().forEach(function (c) {
    if (skip[c.getId()]) return;
    try { if (c.isHidden() || !c.isSelected()) return; } catch (e) {}
    c.getEvents(new Date(from), new Date(to)).forEach(function (ev) {
      if (ev.isAllDayEvent()) return;
      try { if (ev.getMyStatus && ev.getMyStatus() === CalendarApp.GuestStatus.NO) return; } catch (e) {}
      try { if (ev.getTransparency && String(ev.getTransparency()) === 'TRANSPARENT') return; } catch (e) {}
      out.push({ s: ev.getStartTime().toISOString(), e: ev.getEndTime().toISOString(), t: ev.getTitle().slice(0, 60), c: c.getName().slice(0, 30) });
    });
  });
  out.sort(function (a, b) { return a.s < b.s ? -1 : 1; });
  return out;
}
function studyEvents_(from, to) {
  var c = CalendarApp.getCalendarsByName(SETTINGS.STUDY_CALENDAR)[0]; if (!c) return [];
  return c.getEvents(new Date(from), new Date(to)).map(function (ev) { return { id: ev.getId(), planId: ev.getTag('planId') || '', s: ev.getStartTime().toISOString(), e: ev.getEndTime().toISOString(), t: ev.getTitle() }; });
}
function addStudy_(s, e, title, details, planId) {
  var st = new Date(s), en = new Date(e);
  if (!(st.getTime() > 0) || !(en > st)) return { ok: false, error: 'bad time' };
  var c = cal_(SETTINGS.STUDY_CALENDAR, CalendarApp.Color.GREEN);
  if (planId) { var dup = c.getEvents(st, en).filter(function (x) { return x.getTag('planId') === planId; })[0]; if (dup) return { ok: true, id: dup.getId(), existed: true }; }
  var ev = c.createEvent(String(title || 'Study').slice(0, 200), st, en, { description: String(details || '').slice(0, 2000) });
  ev.removeAllReminders(); ev.addPopupReminder(SETTINGS.STUDY_REMINDER_MIN);
  if (planId) ev.setTag('planId', String(planId).slice(0, 400));
  return { ok: true, id: ev.getId() };
}
function delStudy_(id) {
  var c = CalendarApp.getCalendarsByName(SETTINGS.STUDY_CALENDAR)[0]; if (!c) return { ok: false, error: 'no study calendar' };
  var ev = c.getEventById(id); if (!ev) return { ok: false, error: 'not found' };
  ev.deleteEvent(); return { ok: true };
}

// ---------- the hourly job ----------
function icsUrl_() { return SETTINGS.ICS_URL || P.getProperty('ICS_URL') || ''; }
function fetchIcs_() {
  if (!icsUrl_()) return null;
  try {
    var r = UrlFetchApp.fetch(icsUrl_(), { muteHttpExceptions: true, followRedirects: true });
    if (r.getResponseCode() !== 200) return { error: 'HTTP ' + r.getResponseCode(), fetchedAt: new Date().toISOString(), items: (getBig_('ics') || {}).items || [] };
    var items = BS.itemsFromIcs(BS.parseIcs(r.getContentText(), tz_(), conv_));
    var now = Date.now();
    items = items.filter(function (i) { var t = BS.itemTime(i); return t == null || (t > now - 14 * 86400000 && t < now + 200 * 86400000); });
    var res = { fetchedAt: new Date().toISOString(), items: items };
    putBig_('ics', res);
    return res;
  } catch (e) { return { error: String(e), items: [] }; }
}

function allItems_(icsRes) {
  var snap = getBig_('snap'), ics = icsRes || getBig_('ics');
  var items = BS.mergeItems([getBig_('custom') || [], (snap && snap.items) || [], (ics && ics.items) || []]);
  var done = getJson_('done', {});
  items.forEach(function (i) { if (done[i.key]) i.done = true; });
  return items;
}

function syncAll(skipIcs) {
  var ics = skipIcs ? null : fetchIcs_();
  var items = allItems_(ics);
  var cal = syncCalendar_(items);
  notifyNew_(items);
  maybeDigest_(items);
  try { maybeWeekly_(items); maybeExamCountdown_(items); } catch (e) { Logger.log('email: ' + e); }
  setJson_('lastSync', { at: new Date().toISOString(), created: cal.created, updated: cal.updated, deleted: cal.deleted, icsError: ics && ics.error || null });
  return cal;
}

function eventSpec_(it, pr) {
  var t = BS.itemTime(it); if (t == null) return null;
  var MIN = 60000, s, e;
  if (it.start && it.end && !/^bs:\d+:D2L/.test(it.key)) { s = Date.parse(it.start); e = Date.parse(it.end); }
  else if (it.kind === 'exam' && it.start && it.due && Date.parse(it.due) - Date.parse(it.start) <= 4 * 3600000 && Date.parse(it.due) > Date.parse(it.start)) { s = Date.parse(it.start); e = Date.parse(it.due); }
  else { s = t - (it.kind === 'exam' ? 60 : 30) * MIN; e = t; }
  if (!(e > s)) { s = t - 30 * MIN; e = t; }
  var k = BS.KINDS[it.kind] || BS.KINDS.event;
  var title = k.icon + ' ' + (it.course ? BS.shortCourse(it.course) + ' · ' : '') + it.title;
  var rem = pr && pr.muted[it.courseId] ? [] : ((pr && pr.cal[it.kind]) || (it.kind === 'exam' ? SETTINGS.EXAM_REMINDERS_MIN : (it.kind === 'event' ? [60] : SETTINGS.OTHER_REMINDERS_MIN)));
  var desc = k.label + (it.course ? ' — ' + it.course : '') + '\nDue: ' + Utilities.formatDate(new Date(t), tz_(), 'EEE MMM d, h:mm a') + (it.url ? '\n' + it.url : '') + '\n\nAdded by Brightside';
  var colors = { exam: '11', quiz: '6', assignment: '9', discussion: '3', task: '10', event: '8' }; // Google event color ids
  return { s: s, e: e, color: colors[it.kind] || '', exam: it.kind === 'exam' ? 1 : 0, title: title.slice(0, 250), rem: rem.slice(0, 5), desc: desc, hash: Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, [title, s, e, rem.join(','), desc].join('|'), Utilities.Charset.UTF_8)) };
}

function syncCalendar_(items) {
  var now = Date.now(), cal = cal_(SETTINGS.DEADLINE_CALENDAR, CalendarApp.Color.RED), pr = prefs_();
  var want = {};
  items.forEach(function (it) {
    var t = BS.itemTime(it);
    if (it.done || it.opensLater || t == null || t < now - 86400000 || t > now + 180 * 86400000) return;
    var sp = eventSpec_(it, pr); if (sp) want[String(it.key).slice(0, 200)] = sp;
  });
  var existing = {}, dupes = [];
  cal.getEvents(new Date(now - 3 * 86400000), new Date(now + 200 * 86400000)).forEach(function (ev) {
    var k = ev.getTag('bsKey'); if (!k) return;
    if (existing[k]) dupes.push(ev); else existing[k] = ev;
  });
  var created = 0, updated = 0, deleted = 0;
  dupes.forEach(function (ev) { try { ev.deleteEvent(); deleted++; } catch (e) {} });
  Object.keys(existing).forEach(function (k) {
    var ev = existing[k];
    if (!want[k] && ev.getEndTime().getTime() > now) { try { ev.deleteEvent(); deleted++; } catch (e) {} delete existing[k]; }
  });
  // exams first, then soonest, so the important ones are never stuck behind the creation limit
  Object.keys(want).sort(function (a, b) { return (want[b].exam - want[a].exam) || (want[a].e - want[b].e); }).forEach(function (k) {
    var sp = want[k], ev = existing[k];
    try {
      if (ev) {
        if (ev.getTag('bsHash') === sp.hash) return;
        ev.setTitle(sp.title); ev.setTime(new Date(sp.s), new Date(sp.e)); ev.setDescription(sp.desc);
        ev.removeAllReminders(); sp.rem.forEach(function (m) { ev.addPopupReminder(m); });
        ev.setTag('bsHash', sp.hash); updated++;
      } else {
        if (created >= SETTINGS.MAX_CREATES_PER_RUN) return;
        ev = cal.createEvent(sp.title, new Date(sp.s), new Date(sp.e), { description: sp.desc });
        ev.removeAllReminders(); sp.rem.forEach(function (m) { ev.addPopupReminder(m); });
        ev.setTag('bsKey', k); ev.setTag('bsHash', sp.hash); created++;
        try { if (sp.color) ev.setColor(sp.color); } catch (e) {}
        Utilities.sleep(120);
      }
    } catch (e) { Logger.log('calendar error for ' + k + ': ' + e); }
  });
  return { created: created, updated: updated, deleted: deleted };
}

function notifyNew_(items) {
  var seen = getBig_('seen'), now = Date.now(), first = !seen || !Object.keys(seen).length;
  seen = seen || {};
  var fresh = items.filter(function (i) { var t = BS.itemTime(i); return !seen[i.key] && !i.done && t != null && t > now; });
  items.forEach(function (i) { if (!seen[i.key]) seen[i.key] = now; });
  // forget very old keys so storage stays small
  Object.keys(seen).forEach(function (k) { if (seen[k] < now - 240 * 86400000) delete seen[k]; });
  putBig_('seen', seen);
  var pr = prefs_();
  fresh = fresh.filter(function (i) { return pr.email.newItemKinds[i.kind] !== false && !pr.muted[i.courseId]; });
  if (first || !fresh.length || !pr.email.newItems) return;
  fresh = BS.sortItems(fresh);
  var exams = fresh.filter(function (i) { return i.kind === 'exam'; }).length;
  var subject = '☀️ Brightside: ' + fresh.length + ' new item' + (fresh.length > 1 ? 's' : '') + (exams ? ' (' + exams + ' exam' + (exams > 1 ? 's' : '') + '!)' : '');
  mail_(subject, fresh, 'New on Brightspace');
}
function notifyGrades_(list) {
  if (!prefs_().email.newGrades || !list.length) return;
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var rows = list.slice(0, 30).map(function (g) {
    var score = g.num != null && g.den ? (Math.round(g.num * 100) / 100) + ' / ' + (Math.round(g.den * 100) / 100) : (g.display || '');
    return '<tr><td style="padding:6px 8px"><b>' + esc(g.name) + '</b><br><span style="color:#666">' + esc(g.course) + '</span></td><td style="padding:6px 8px;white-space:nowrap">' + esc(score) + (g.pct != null ? ' (' + Math.round(g.pct * 10) / 10 + '%)' : '') + (g.changed ? ' <i>updated</i>' : '') + '</td></tr>';
  }).join('');
  MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: '📊 Brightside: ' + list.length + ' new grade' + (list.length > 1 ? 's' : '') + ' posted', htmlBody: '<h3>New grades</h3><table style="font:14px sans-serif;border-collapse:collapse">' + rows + '</table><p style="color:#888;font-size:12px">From your Brightside backend.</p>' });
}
function notifyMissing_(oldSnap, newSnap) {
  var pr = prefs_(); if (!pr.email.missing || !oldSnap || !(oldSnap.courses || []).some(function (c) { return c.work; })) return;
  var now = Date.now(), before = {};
  BS.missingWork(oldSnap.courses || [], now).forEach(function (m) { before[m.key] = 1; });
  var fresh = BS.missingWork(newSnap.courses || [], now).filter(function (m) { return !before[m.key] && !pr.muted[m.courseId]; });
  if (!fresh.length) return;
  mail_('⚠️ Brightside: ' + fresh.length + ' assignment' + (fresh.length > 1 ? 's look' : ' looks') + ' missing', fresh.map(function (m) { return { title: m.title + (m.points ? ' (' + m.points + ' pts)' : ''), kind: 'assignment', course: m.course, due: m.due }; }), 'Nothing submitted on Brightspace for these — if you handed them in another way, check with your instructor');
}
function notifyNews_(oldSnap, newSnap) {
  var pr = prefs_(); if (!pr.email.news || !oldSnap) return;
  var seen = {}; (oldSnap.news || []).forEach(function (n) { seen[n.key] = 1; });
  var fresh = (newSnap.news || []).filter(function (n) { return !seen[n.key] && !pr.muted[n.courseId]; });
  if (!fresh.length) return;
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: '📣 Brightside: ' + fresh.length + ' new announcement' + (fresh.length > 1 ? 's' : ''),
    htmlBody: fresh.slice(0, 10).map(function (n) { return '<h3 style="margin:14px 0 2px">' + esc(n.title) + '</h3><div style="color:#666;font-size:13px">' + esc(n.course) + '</div><p style="white-space:pre-wrap">' + esc(String(n.body || '').slice(0, 800)) + '</p>'; }).join('') + '<p style="color:#888;font-size:12px">From your Brightside backend.</p>' });
}
function maybeDigest_(items) {
  var pr = prefs_(); if (!pr.email.digest) return;
  var now = new Date(), day = Utilities.formatDate(now, tz_(), 'yyyy-MM-dd'), hour = +Utilities.formatDate(now, tz_(), 'H');
  if (hour < (+pr.email.digestHour || SETTINGS.DIGEST_HOUR) || P.getProperty('digestDay') === day) return;
  P.setProperty('digestDay', day);
  var soon = BS.sortItems(items.filter(function (i) { var t = BS.itemTime(i); return !i.done && !pr.muted[i.courseId] && t != null && t > now.getTime() && t < now.getTime() + 2 * 86400000; }));
  if (soon.length) mail_('☀️ Brightside: ' + soon.length + ' due in the next 2 days', soon, 'Coming up');
}
function maybeWeekly_(items) {
  var pr = prefs_(); if (!pr.email.weekly) return;
  var now = new Date(), tz = tz_(), dow = Utilities.formatDate(now, tz, 'u'), hour = +Utilities.formatDate(now, tz, 'H'), wk = Utilities.formatDate(now, tz, 'yyyy-ww');
  if (dow !== '7' || hour < 17 || P.getProperty('weeklySent') === wk) return;
  P.setProperty('weeklySent', wk);
  var t0 = now.getTime(), list = BS.sortItems(items.filter(function (i) { var t = BS.itemTime(i); return !i.done && !i.opensLater && !pr.muted[i.courseId] && t != null && t > t0 && t < t0 + 7 * 86400000; }));
  var meta = getJson_('snapMeta', {}), age = meta.fetchedAt ? Math.floor((Date.now() - Date.parse(meta.fetchedAt)) / 86400000) : null;
  var dueCount = list.length;
  if (age != null && age >= 5) list.unshift({ title: 'Your grades were last synced ' + age + ' days ago — open Brightspace and tap Brightside Sync', kind: 'event', course: '', due: null });
  if (list.length) mail_('🗓️ Brightside: your week — ' + dueCount + ' due' + (list.some(function (i) { return i.kind === 'exam'; }) ? ', exams included' : ''), list, 'Coming up this week');
}
function maybeExamCountdown_(items) {
  var pr = prefs_(); if (!pr.email.examCountdown) return;
  var now = Date.now(), sent = getJson_('examSent', {}), changed = false;
  items.forEach(function (i) {
    var t = BS.itemTime(i);
    if (i.kind !== 'exam' || i.done || pr.muted[i.courseId] || t == null || t < now || t - now > 3 * 86400000 || sent[i.key]) return;
    sent[i.key] = now; changed = true;
    var c = CalendarApp.getCalendarsByName(SETTINGS.STUDY_CALENDAR)[0], blocks = c ? c.getEvents(new Date(now), new Date(t)).filter(function (e) { return e.getTitle().indexOf(i.title) >= 0; }) : [];
    var extra = blocks.length ? blocks.map(function (e) { return { title: e.getTitle().replace(/^📚\s*/, ''), kind: 'task', course: '', due: e.getStartTime().toISOString() }; }) : [];
    mail_('🎓 ' + i.title + ' is in ' + Math.max(1, Math.round((t - now) / 86400000)) + ' day(s)' + (i.course ? ' — ' + BS.shortCourse(i.course) : ''), [i].concat(extra), extra.length ? 'Exam + your study blocks' : 'Exam coming up (no study blocks on your calendar yet — open Brightside → Study)');
  });
  Object.keys(sent).forEach(function (k) { if (sent[k] < now - 60 * 86400000) { delete sent[k]; changed = true; } });
  if (changed) setJson_('examSent', sent);
}
function mail_(subject, list, heading) {
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var rows = list.slice(0, 40).map(function (i) {
    var k = BS.KINDS[i.kind] || BS.KINDS.event, t = BS.itemTime(i);
    return '<tr><td style="padding:6px 8px">' + k.icon + '</td><td style="padding:6px 8px"><b>' + esc(i.title) + '</b><br><span style="color:#666">' + esc(i.course) + '</span></td><td style="padding:6px 8px;white-space:nowrap">' + (t ? Utilities.formatDate(new Date(t), tz_(), 'EEE MMM d, h:mm a') : '') + '</td></tr>';
  }).join('');
  MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: subject, htmlBody: '<h3>' + esc(heading) + '</h3><table style="font:14px sans-serif;border-collapse:collapse">' + rows + '</table><p style="color:#888;font-size:12px">From your Brightside backend.</p>' });
}

// ---------- one-time setup ----------
function setup() {
  if (!token_()) P.setProperty('TOKEN', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8));
  P.deleteProperty('setupDone'); ensureSetup_();
  cal_(SETTINGS.DEADLINE_CALENDAR, CalendarApp.Color.RED);
  cal_(SETTINGS.STUDY_CALENDAR, CalendarApp.Color.GREEN);
  var r = syncAll();
  Logger.log('✅ Setup done. Calendar: ' + JSON.stringify(r));
  Logger.log('🔑 YOUR TOKEN (paste into Brightside → Settings): ' + P.getProperty('TOKEN'));
  Logger.log('Next: Deploy → New deployment → Web app → Execute as Me → Anyone → Deploy, then copy the Web app URL into Brightside.');
}
function showToken() { Logger.log(P.getProperty('TOKEN')); }
function newToken() { P.deleteProperty('TOKEN'); setup(); }

/* ===== Brightside shared logic (do not edit below) ===== */
/* Brightside core — pure logic shared by the phone app, the Brightspace sync button and the Google backend.
   No DOM, no network. Everything here is unit-tested (see tests). */
(function (root) {
  'use strict';
  var BS = {};
  var DAY = 86400000, HOUR = 3600000, MIN = 60000;

  // ---------- small helpers ----------
  function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : (typeof v === 'string' && v.trim() !== '' && isFinite(+v) ? +v : null); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function iso(d) { if (d == null || d === '') return null; var t = (d instanceof Date) ? d.getTime() : Date.parse(d); return isFinite(t) ? new Date(t).toISOString() : null; }
  BS.num = num; BS.clean = clean; BS.iso = iso;

  // Remove the "- Due" / "- Available" style suffixes Brightspace adds to calendar titles.
  var SUFFIX = /\s*[-–:]\s*(due|due date|availability ends|availability starts|available|availability|starts|start|ends|end|unlock(s)?|unlock (starts|ends)|end date|start date|closes|opens)\s*$/i;
  BS.stripSuffix = function (t) { t = clean(t); var prev; do { prev = t; t = t.replace(SUFFIX, ''); } while (t !== prev && t); return t || clean(prev); };
  BS.suffixRole = function (t) {
    var m = clean(t).match(SUFFIX); if (!m) return 'none';
    var w = m[1].toLowerCase();
    if (/^due/.test(w)) return 'due';
    if (/end|closes/.test(w)) return 'end';
    return 'start';
  };

  // ---------- classify an item ----------
  var EXAM_RE = /\b(exams?|midterms?|mid-term|prelims?|tests?|final exam|finals?)\b/i;
  var NOT_EXAM_RE = /\b(practice|review|study guide|guide|prep|sign[ -]?up|survey|extra credit|test run|retake request|corrections?|reflection|final (project|paper|essay|report|presentation|draft|portfolio))\b/i;
  BS.classify = function (title, hint) {
    var t = clean(title); hint = String(hint || '').toLowerCase();
    var examish = EXAM_RE.test(t) && !NOT_EXAM_RE.test(t);
    if (examish && (hint === 'quiz' || hint === 'event' || hint === '' || hint === 'other' || hint === 'exam')) return 'exam';
    if (hint === 'exam') return 'exam';
    if (hint === 'quiz') return 'quiz';
    if (hint === 'assignment' || hint === 'dropbox') return /\bquiz(zes)?\b/i.test(t) ? 'quiz' : 'assignment';
    if (hint === 'discussion') return 'discussion';
    if (hint === 'survey' || hint === 'checklist' || hint === 'selfassessment') return 'task';
    if (/\bquiz(zes)?\b/i.test(t)) return 'quiz';
    if (/\b(discussion|post|reply|forum)\b/i.test(t)) return 'discussion';
    if (/\b(assignment|homework|hw\d*|lab|paper|essay|project|report|worksheet|problem set|submission|draft|presentation)\b/i.test(t)) return 'assignment';
    return 'event';
  };
  // D2L content ActivityType -> hint
  BS.activityHint = function (a) {
    return ({ 3: 'assignment', 4: 'quiz', 5: 'discussion', 6: 'discussion', 10: 'checklist', 11: 'selfassessment', 12: 'survey' })[a] || '';
  };
  // D2L calendar AssociatedEntityType -> hint
  BS.entityHint = function (t) {
    t = String(t || '');
    if (/Dropbox/i.test(t)) return 'assignment';
    if (/Quiz/i.test(t)) return 'quiz';
    if (/Discussion/i.test(t)) return 'discussion';
    if (/Survey/i.test(t)) return 'survey';
    if (/Checklist/i.test(t)) return 'checklist';
    return '';
  };
  BS.KINDS = {
    exam: { label: 'Exam', icon: '🎓', color: '#ff3b30' },
    quiz: { label: 'Quiz', icon: '✏️', color: '#ff9500' },
    assignment: { label: 'Assignment', icon: '📄', color: '#007aff' },
    discussion: { label: 'Discussion', icon: '💬', color: '#5856d6' },
    task: { label: 'Task', icon: '☑️', color: '#34c759' },
    event: { label: 'Event', icon: '📅', color: '#8e8e93' }
  };

  // ---------- grades ----------
  BS.DEFAULT_SCALE = [ // UMaine-style letter cutoffs and quality points
    ['A', 93, 4.0], ['A-', 90, 3.67], ['B+', 87, 3.33], ['B', 83, 3.0], ['B-', 80, 2.67], ['C+', 77, 2.33],
    ['C', 73, 2.0], ['C-', 70, 1.67], ['D+', 67, 1.33], ['D', 63, 1.0], ['D-', 60, 0.67], ['F', 0, 0]
  ];
  BS.letterFor = function (pct, scale) {
    scale = scale || BS.DEFAULT_SCALE; if (pct == null || !isFinite(pct)) return null;
    for (var i = 0; i < scale.length; i++) if (pct >= scale[i][1] - 1e-9) return { letter: scale[i][0], points: scale[i][2] };
    var last = scale[scale.length - 1]; return { letter: last[0], points: last[2] };
  };
  BS.POINTS = { 'A+': 4.0, A: 4.0, 'A-': 3.67, 'B+': 3.33, B: 3.0, 'B-': 2.67, 'C+': 2.33, C: 2.0, 'C-': 1.67, 'D+': 1.33, D: 1.0, 'D-': 0.67, F: 0, E: 0 };
  BS.pointsForLetter = function (letter, scale) {
    scale = scale || BS.DEFAULT_SCALE; letter = clean(letter).toUpperCase();
    for (var i = 0; i < scale.length; i++) if (scale[i][0] === letter) return scale[i][2];
    return letter in BS.POINTS ? BS.POINTS[letter] : null;
  };

  // ---------- letter scales from a syllabus or a Brightspace grade scheme ----------
  var LETTER_ORDER = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F'];
  function finishScale(map) {
    // map: letter -> min %. Returns DEFAULT_SCALE-shaped array or null if it doesn't look like a real scale.
    var letters = LETTER_ORDER.filter(function (l) { return map[l] != null; });
    if (map.E != null && map.F == null) { map.F = map.E; letters.push('F'); }
    var nonF = letters.filter(function (l) { return l !== 'F'; });
    if (nonF.length < 3 || map.A == null && map['A-'] == null && map['A+'] == null) return null;
    var prev = Infinity;
    for (var i = 0; i < nonF.length; i++) { var v = map[nonF[i]]; if (!(v < prev) || v < 30 || v > 100) return null; prev = v; }
    var out = nonF.map(function (l) { return [l, round(map[l], 2), BS.POINTS[l]]; });
    out.push(['F', 0, 0]);
    return out;
  }
  BS.scaleFromScheme = function (ranges) {
    if (!ranges || !ranges.length) return null;
    var map = {}, ok = 0;
    ranges.forEach(function (r) {
      var sym = clean(r.Symbol).toUpperCase().replace(/\s+/g, '');
      if (/^[A-F][+-]?$/.test(sym) && num(r.PercentStart) != null) { map[sym] = num(r.PercentStart); ok++; }
    });
    return ok >= 3 ? finishScale(map) : null;
  };
  BS.parseGradeScale = function (text) {
    if (!text) return null;
    var t = String(text).replace(/[‒-―−]/g, '-').replace(/≥/g, '>=').replace(/ /g, ' ').replace(/[ \t]+/g, ' ');
    // look near a "grading scale" heading first, then the whole document
    var windows = [], re = /(grading scale|grade scale|letter grade|grading system|grade distribution|final grades? (will be|are) (assigned|determined)|grading policy|grading)/gi, m;
    while ((m = re.exec(t)) && windows.length < 8) windows.push(t.slice(Math.max(0, m.index - 200), m.index + 1800));
    windows.push(t);
    var L = '(A\\+|A-|A|B\\+|B-|B|C\\+|C-|C|D\\+|D-|D|F|E)';
    var N = '(\\d{1,4}(?:\\.\\d+)?)';
    var SEP = '\\s*%?\\s*(?:-|to|through|–)\\s*';
    var pats = [
      new RegExp('(?:^|[^A-Za-z])' + L + '(?![A-Za-z+])\\s*[:=|)]?\\s*\\(?' + N + SEP + N, 'g'),               // A 93-100
      new RegExp(N + SEP + N + '\\s*%?\\s*[:=|]?\\s*(?:=\\s*)?' + L + '(?![A-Za-z+-])', 'g'),                   // 93-100 A
      new RegExp('(?:^|[^A-Za-z])' + L + '(?![A-Za-z+])\\s*[:=|]?\\s*(?:>=|>|above|at least)?\\s*' + N + '\\s*%?\\s*(?:\\+|and above|and up|or (?:above|higher|more|better))', 'gi'), // A 93% and above
      new RegExp('(?:>=|at least)\\s*' + N + '\\s*%?\\s*[:=]?\\s*' + L + '(?![A-Za-z+-])', 'g'),                // >=93 A
      new RegExp('(?:^|[^A-Za-z])' + L + '(?![A-Za-z+])\\s*[:=]?\\s*(?:>=|>)\\s*' + N, 'g')                       // A >= 94
    ];
    var best = null;
    // letter-first (A 93-100) and number-first (93-100 A) layouts are read separately, because in tables each
    // can swallow its neighbour's numbers; the more complete valid reading wins.
    var groups = [[0, 2, 4], [1, 3]];
    windows.forEach(function (w) {
      groups.forEach(function (g) {
        var map = {}, maxTop = 0;
        function put(letter, lo, hi) {
          letter = letter.toUpperCase(); lo = +lo; hi = hi != null ? +hi : null;
          if (hi != null && hi < lo) { var x = lo; lo = hi; hi = x; }
          if (hi != null && hi > maxTop) maxTop = hi;
          if (letter === 'F' || letter === 'E') return;
          if (map[letter] == null) map[letter] = lo;
        }
        g.forEach(function (i) {
          var p = pats[i]; p.lastIndex = 0; var mm;
          while ((mm = p.exec(w))) {
            if (i === 0) put(mm[1], mm[2], mm[3]); else if (i === 1) put(mm[3], mm[1], mm[2]); else if (i === 2 || i === 4) put(mm[1], mm[2]); else put(mm[2], mm[1]);
          }
        });
        var vals = Object.keys(map).map(function (k) { return map[k]; });
        if (vals.length && Math.max.apply(null, vals) > 100) { // points-based (A 450-500 points)
          var top = maxTop > 100 ? maxTop : Math.max.apply(null, vals);
          Object.keys(map).forEach(function (k) { map[k] = map[k] / top * 100; });
        }
        var sc = finishScale(map);
        if (sc && (!best || sc.length > best.length || (sc.length === best.length && sc[0][1] > best[0][1]))) best = sc;
      });
    });
    return best;
  };
  BS.scaleLabel = function (scale) { return (scale || BS.DEFAULT_SCALE).filter(function (s) { return s[0] !== 'F'; }).map(function (s) { return s[0] + ' ' + s[1]; }).join(' · '); };
  function parsePct(s) { var m = String(s || '').match(/(-?\d+(?:\.\d+)?)\s*%/); return m ? +m[1] : null; }
  function parseFrac(s) { var m = String(s || '').match(/(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/); return m && +m[2] > 0 ? (+m[1] / +m[2]) * 100 : null; }
  BS.parsePct = parsePct;

  // Normalise one D2L GradeValue
  BS.normGradeValue = function (g) {
    if (!g) return null;
    var n = num(g.PointsNumerator), d = num(g.PointsDenominator), wn = num(g.WeightedNumerator), wd = num(g.WeightedDenominator);
    var pct = (n != null && d) ? n / d * 100 : (parsePct(g.DisplayedGrade) != null ? parsePct(g.DisplayedGrade) : parseFrac(g.DisplayedGrade));
    return {
      id: String(g.GradeObjectIdentifier != null ? g.GradeObjectIdentifier : ''), name: clean(g.GradeObjectName),
      type: num(g.GradeObjectType), num: n, den: d, wnum: wn, wden: wd, display: clean(g.DisplayedGrade), pct: pct != null ? round(pct, 2) : null,
      comment: clean(g.Comments && g.Comments.Text).slice(0, 400)
    };
  };
  function round(x, p) { var f = Math.pow(10, p || 0); return Math.round(x * f) / f; }
  BS.round = round;

  // D2L GradeObjectType: 1 Numeric, 2 PassFail, 3 SelectBox, 4 Text, 5 Calculated, 6 Formula, 7 FinalCalculated, 8 FinalAdjusted, 9 Category
  BS.isCategory = function (g) { return g && g.type === 9; };
  BS.isFinal = function (g) { return g && (g.type === 7 || g.type === 8); };
  BS.isLeaf = function (g) { return g && !BS.isCategory(g) && !BS.isFinal(g) && g.type !== 5 && g.type !== 6; };
  // ---------- course names, grade groups, grad-only and bonus items ----------
  // "SFR 408/SFR 509: Silviculture//Silviculture (2026 Fall)" -> {code:'SFR 408', title:'Silviculture', others:['509']}
  BS.prettyCourse = function (name) {
    var n = clean(name), code = BS.shortCourse(n), others = [];
    var rest = n.replace(/\((19|20)\d\d\s*(Spring|Summer|Fall|Winter|Autumn)[^)]*\)/i, '');
    var m = rest.match(/^([A-Z]{2,5}\s?\d{3}[A-Z]?(?:[:\-.]\d{3,5})?(?:\s*\/\s*[A-Z]{0,5}\s?\d{3}[A-Z]?)*)\s*[:\-–]?\s*(.*)$/);
    var title = m ? m[2] : rest;
    if (m) { var re2 = /\/\s*[A-Z]{0,5}\s?(\d{3}[A-Z]?)/g, mm2; while ((mm2 = re2.exec(m[1]))) others.push(mm2[1]); }
    title = title.replace(/^\d{3,5}\s*[-–:]\s*/, '').split('//')[0].replace(/\s+/g, ' ').trim();
    return { code: code, title: title || code, others: others };
  };
  BS.GROUPS = [['exams', 'Exams', '🎓'], ['quizzes', 'Quizzes', '✏️'], ['homework', 'Homework & projects', '📄'], ['labs', 'Labs', '🧪'], ['participation', 'Participation & discussions', '💬'], ['bonus', 'Extra credit', '⭐'], ['other', 'Other', '•']];
  BS.gradeGroup = function (name) {
    var t = clean(name).toLowerCase();
    if (/extra credit|bonus/.test(t)) return 'bonus';
    if (/\b(exam|midterm|prelim|final exam|test)\b/.test(t) && !/practice|review/.test(t)) return 'exams';
    if (/\bquiz/.test(t)) return 'quizzes';
    if (/\blab\b|\blab[\s_\d]|\blabs\b/.test(t) && !/report/.test(t)) return 'labs';
    if (/discussion|article|participation|attendance|survey|lecture|reflection|forum/.test(t)) return 'participation';
    if (/homework|\bhw\b|problem set|assignment|prescription|paper|project|report|essay|worksheet|map|exercise/.test(t)) return 'homework';
    return 'other';
  };
  BS.isBonus = function (g) { return /extra credit|bonus/i.test((g && (g.name || g.title)) || ''); };
  // Work meant only for the grad section of a cross-listed class (you're in the undergrad one).
  BS.isGradOnly = function (name, courseName) {
    var t = clean(name);
    if (/\bgrad(uate)?\s*(student|students|only|section)?\b/i.test(t) && !/undergrad/i.test(t)) return true;
    var pc = BS.prettyCourse(courseName || '');
    return pc.others.some(function (n) { return new RegExp('(^|[^0-9])' + n + '([^0-9]|$)').test(t); });
  };
  // Total course points stated in a syllabus ("Total Points available = 530", "100 points total", "3 at 20 points each … 1 at 40 points")
  BS.parseTotalPoints = function (text) {
    var t = String(text || '').replace(/\s+/g, ' ');
    var m = t.match(/total\s*(?:points?)?\s*(?:available|possible)?\s*[=:]\s*(\d{2,4})/i) || t.match(/(\d{2,4})\s*(?:total\s*points|points?\s*total)/i);
    if (m && +m[1] >= 20) return +m[1];
    var parts = [], re = /(\d{1,2})\s*(?:at|x|×)\s*(\d{1,3})\s*points?/gi, mm;
    while ((mm = re.exec(t))) parts.push(+mm[1] * +mm[2]);
    if (parts.length >= 2) { var sum = parts.reduce(function (a, b) { return a + b; }, 0); if (sum >= 40 && sum <= 2000) return sum; }
    return null;
  };

  // Work out a course percentage. final = normalised final-calculated grade or null; items = normalised grade values.
  BS.coursePercent = function (final, items, courseName) {
    if (final && final.pct != null) return { pct: round(final.pct, 2), source: 'brightspace', display: final.display };
    items = (items || []).filter(function (g) { return g && !BS.isFinal(g) && g.type !== 4 && g.type !== 2 && g.type !== 3 && g.type !== 5 && g.type !== 6 && !(courseName && BS.isGradOnly(g.name, courseName)); });
    var cats = items.filter(BS.isCategory);
    var leaf = items.filter(function (g) { return !BS.isCategory(g); });
    function sumW(list) { var a = 0, b = 0; list.forEach(function (g) { if (g.wnum != null && g.wden > 0) { a += g.wnum; b += g.wden; } }); return b > 0 ? a / b * 100 : null; }
    function sumP(list) { var a = 0, b = 0; list.forEach(function (g) { if (g.num != null && g.den > 0 && !g.gradOnly) { a += g.num; if (!BS.isBonus(g)) b += g.den; } }); return b > 0 ? a / b * 100 : null; }
    var p = sumW(leaf); if (p != null) return { pct: round(p, 2), source: 'weighted' };
    p = sumW(cats); if (p != null) return { pct: round(p, 2), source: 'weighted' };
    p = sumP(leaf); if (p != null) return { pct: round(p, 2), source: 'points' };
    return { pct: null, source: 'none' };
  };

  // GPA over courses: [{credits, pct|letter, include}]
  BS.gpa = function (courses, scale) {
    var qp = 0, cr = 0, used = [];
    (courses || []).forEach(function (c) {
      if (c.include === false) return;
      var credits = num(c.credits); if (!(credits > 0)) return;
      var sc = c.scale || scale, pts = c.letter ? BS.pointsForLetter(c.letter, sc) : null;
      if (pts == null && c.pct != null) { var l = BS.letterFor(c.pct, sc); pts = l && l.points; }
      if (pts == null) return;
      qp += pts * credits; cr += credits; used.push(c);
    });
    return { gpa: cr ? round(qp / cr, 2) : null, credits: cr, qualityPoints: qp, used: used.length };
  };
  BS.cumulativeGpa = function (termGpa, termCredits, priorGpa, priorCredits) {
    priorGpa = num(priorGpa); priorCredits = num(priorCredits);
    if (termGpa == null) return priorGpa;
    if (!(priorCredits > 0) || priorGpa == null) return termGpa;
    return round((termGpa * termCredits + priorGpa * priorCredits) / (termCredits + priorCredits), 2);
  };
  // Score needed on the remaining work to finish at `target` %, when `current` % is earned on `doneWeight` % of the course.
  BS.neededScore = function (current, target, remainingWeight) {
    current = num(current); target = num(target); remainingWeight = num(remainingWeight);
    if (current == null || target == null || !(remainingWeight > 0) || remainingWeight > 100) return null;
    var done = 100 - remainingWeight;
    return round((target * 100 - current * done) / remainingWeight, 1);
  };

  // ---------- items ----------
  // Merge item lists. Items: {key, courseId, course, title, kind, due, start, end, url, done, source, desc}
  BS.matchKey = function (it) {
    var t = BS.stripSuffix(it.title).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    var d = it.due || it.start || '';
    return t + '|' + (d ? d.slice(0, 10) : '');
  };
  BS.mergeItems = function (lists) {
    var byKey = {}, byMatch = {}, out = [];
    (lists || []).forEach(function (list) {
      (list || []).forEach(function (it) {
        if (!it || !it.title) return;
        var existing = byKey[it.key] || byMatch[BS.matchKey(it)];
        if (existing) {
          // keep first (higher priority) but fill gaps
          ['due', 'start', 'end', 'url', 'course', 'courseId', 'desc', 'work', 'points'].forEach(function (f) { if (!existing[f] && it[f]) existing[f] = it[f]; });
          if (it.done) existing.done = true;
          if (it.kind === 'exam' && existing.kind !== 'exam') existing.kind = 'exam';
          return;
        }
        var copy = {}; for (var k in it) copy[k] = it[k];
        out.push(copy); byKey[copy.key] = copy; byMatch[BS.matchKey(copy)] = copy;
      });
    });
    return out;
  };
  // For an exam given as an availability window (e.g. quiz open 9–11 AM), the exam happens when it opens.
  BS.itemTime = function (it) {
    var t = Date.parse(it.due || it.start || it.end || ''); if (!isFinite(t)) return null;
    if (it.kind === 'exam' && it.start) { var s = Date.parse(it.start); if (isFinite(s) && s < t && t - s <= 4 * HOUR) return s; }
    return t;
  };
  BS.sortItems = function (items) { return items.slice().sort(function (a, b) { var x = BS.itemTime(a), y = BS.itemTime(b); if (x == null) return 1; if (y == null) return -1; return x - y || String(a.title).localeCompare(b.title); }); };

  // Turn Brightspace calendar events (EventDataInfo) into items, collapsing Available/Due/End triples.
  BS.itemsFromCalendar = function (events, courseNames, base) {
    var groups = {}, order = [];
    (events || []).forEach(function (e) {
      if (!e || !e.Title) return;
      var ent = e.AssociatedEntity || {};
      var hasEnt = e.IsAssociatedWithEntity !== false && ent.AssociatedEntityId != null && ent.AssociatedEntityType;
      var gk = hasEnt ? (e.OrgUnitId + ':' + ent.AssociatedEntityType + ':' + ent.AssociatedEntityId) : ('ev:' + e.CalendarEventId);
      if (!groups[gk]) { groups[gk] = []; order.push(gk); }
      groups[gk].push(e);
    });
    var out = [];
    order.forEach(function (gk) {
      var evs = groups[gk];
      function role(e) {
        if (e.EventType === 6) return 'due'; if (e.EventType === 3 || e.EventType === 5) return 'end'; if (e.EventType === 2 || e.EventType === 4) return 'start';
        if (e.EventType === 1) return 'none';
        return BS.suffixRole(e.Title);
      }
      var pick = null, start = null, end = null;
      evs.forEach(function (e) { var r = role(e); if (r === 'due' && !pick) pick = e; if (r === 'start') start = e; if (r === 'end') end = e; });
      if (!pick) pick = end || evs.filter(function (e) { return role(e) === 'none'; })[0] || null;
      var onlyStart = !pick;
      if (!pick) pick = start || evs[0];
      var e0 = pick, ent = e0.AssociatedEntity || {};
      var hint = BS.entityHint(ent.AssociatedEntityType);
      var title = BS.stripSuffix(e0.Title);
      var allDay = !!e0.IsAllDayEvent;
      var when = iso(e0.EndDateTime) || iso(e0.StartDateTime);
      // A plain instructor event (no entity) has a real start; use start as the moment it happens.
      if (!hint) when = iso(e0.StartDateTime) || when;
      var kind = BS.classify(title, hint || 'event');
      var link = ent.Link || e0.CalendarEventViewUrl || '';
      if (link && base && link.charAt(0) === '/') link = base + link;
      out.push({
        key: 'bs:' + gk, courseId: String(e0.OrgUnitId || ''), course: (courseNames && courseNames[e0.OrgUnitId]) || clean(e0.OrgUnitName),
        title: title, kind: kind, due: onlyStart ? null : when, start: hint ? (start ? iso(start.StartDateTime) : null) : iso(e0.StartDateTime),
        end: hint ? null : iso(e0.EndDateTime), allDay: allDay, url: link, done: false, source: 'calendar',
        desc: clean(String(e0.Description || '').replace(/<[^>]*>/g, ' ')).slice(0, 500),
        opensLater: onlyStart || undefined
      });
    });
    return out;
  };

  // D2L content ScheduledItems -> items
  BS.itemsFromScheduled = function (list, courseNames, base) {
    return (list || []).map(function (s) {
      var hint = BS.activityHint(s.ActivityType);
      var kind = BS.classify(s.ItemName, hint || 'other');
      var ent = ({ assignment: 'D2L.LE.Dropbox.Dropbox', quiz: 'D2L.LE.Quizzing.Quiz', discussion: s.ActivityType === 5 ? 'D2L.LE.Discussions.DiscussionForum' : 'D2L.LE.Discussions.DiscussionTopic', survey: 'D2L.LE.Survey.Survey', checklist: 'D2L.LE.Checklist.ChecklistItem' })[hint];
      var url = s.ItemUrl || ''; if (url && base && url.charAt(0) === '/') url = base + url;
      return {
        key: ent ? ('bs:' + s.OrgUnitId + ':' + ent + ':' + s.ItemId) : ('bs:item:' + s.OrgUnitId + ':' + s.ItemId),
        courseId: String(s.OrgUnitId || ''), course: (courseNames && courseNames[s.OrgUnitId]) || '',
        title: clean(s.ItemName), kind: kind, due: iso(s.DueDate) || iso(s.EndDate), start: iso(s.StartDate), url: url,
        done: !!s.DateCompleted || !!s.IsExempt, source: 'content'
      };
    }).filter(function (i) { return i.title; });
  };

  // Quizzes (QuizReadData) -> items
  BS.itemsFromQuizzes = function (ou, list, courseName, base) {
    return (list || []).filter(function (q) { return q && q.IsActive !== false; }).map(function (q) {
      var title = clean(q.Name);
      return {
        key: 'bs:' + ou + ':D2L.LE.Quizzing.Quiz:' + q.QuizId, courseId: String(ou), course: courseName || '', title: title,
        kind: BS.classify(title, 'quiz'), due: iso(q.DueDate) || iso(q.EndDate), start: iso(q.StartDate),
        url: base ? base + '/d2l/lms/quizzing/user/quiz_summary.d2l?ou=' + ou + '&qi=' + q.QuizId : '', done: false, source: 'quiz'
      };
    }).filter(function (i) { return i.due || i.start; });
  };
  // Dropbox folders -> items
  BS.itemsFromDropbox = function (ou, list, courseName, base) {
    return (list || []).filter(function (f) { return f && !f.IsHidden; }).map(function (f) {
      var title = clean(f.Name);
      return {
        key: 'bs:' + ou + ':D2L.LE.Dropbox.Dropbox:' + f.Id, courseId: String(ou), course: courseName || '', title: title,
        kind: BS.classify(title, 'assignment'), due: iso(f.DueDate) || iso(f.Availability && f.Availability.EndDate), start: iso(f.Availability && f.Availability.StartDate),
        url: base ? base + '/d2l/lms/dropbox/user/folder_submit_files.d2l?ou=' + ou + '&db=' + f.Id : '', done: false, source: 'dropbox'
      };
    }).filter(function (i) { return i.due; });
  };

  // Mark items done when a matching grade has a score.
  BS.markGradedDone = function (items, courses) {
    var graded = {};
    (courses || []).forEach(function (c) { (c.grades || []).forEach(function (g) { if (g.num != null || (g.display && g.pct != null)) graded[c.id + '|' + g.name.toLowerCase()] = true; }); });
    (items || []).forEach(function (it) { if (graded[it.courseId + '|' + BS.stripSuffix(it.title).toLowerCase()]) { it.done = true; it.graded = true; } });
    return items;
  };

  // ---------- iCalendar ----------
  // tzToUtc(y,mo,d,h,mi,s,tzid) -> ms. Default uses Intl.
  function intlTzToUtc(y, mo, d, h, mi, s, tz) {
    var guess = Date.UTC(y, mo - 1, d, h, mi, s);
    try {
      for (var i = 0; i < 2; i++) {
        var f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
        var p = {}; f.formatToParts(new Date(guess)).forEach(function (x) { p[x.type] = +x.value; });
        var asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
        var off = asUtc - guess;
        guess = Date.UTC(y, mo - 1, d, h, mi, s) - off;
      }
      return guess;
    } catch (e) { return Date.UTC(y, mo - 1, d, h, mi, s); }
  }
  BS.tzToUtc = intlTzToUtc;
  function icsUnescape(s) { return String(s || '').replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1'); }
  BS.parseIcsDate = function (val, params, defTz, conv) {
    conv = conv || intlTzToUtc; params = params || {};
    var m = String(val || '').match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (!m[4]) return { ms: conv(y, mo, d, 23, 59, 0, params.TZID || defTz), allDay: true };
    var h = +m[4], mi = +m[5], s = +(m[6] || 0);
    if (m[7]) return { ms: Date.UTC(y, mo - 1, d, h, mi, s), allDay: false };
    return { ms: conv(y, mo, d, h, mi, s, params.TZID || defTz), allDay: false };
  };
  BS.parseIcs = function (text, defTz, conv) {
    var lines = String(text || '').replace(/\r\n|\r/g, '\n').replace(/\n[ \t]/g, '').split('\n');
    var events = [], cur = null;
    lines.forEach(function (line) {
      if (line === 'BEGIN:VEVENT') { cur = {}; return; }
      if (line === 'END:VEVENT') { if (cur) events.push(cur); cur = null; return; }
      if (!cur) return;
      var i = line.indexOf(':'); if (i < 0) return;
      var head = line.slice(0, i), value = line.slice(i + 1);
      var parts = head.split(';'), name = parts[0].toUpperCase(), params = {};
      parts.slice(1).forEach(function (p) { var j = p.indexOf('='); if (j > 0) params[p.slice(0, j).toUpperCase()] = p.slice(j + 1).replace(/^"|"$/g, ''); });
      if (name === 'DTSTART' || name === 'DTEND' || name === 'DUE') cur[name] = BS.parseIcsDate(value, params, defTz, conv);
      else if (!(name in cur)) cur[name] = icsUnescape(value);
    });
    return events;
  };
  // ICS events (from the Brightspace calendar feed) -> items
  BS.itemsFromIcs = function (events) {
    var groups = {}, order = [];
    (events || []).forEach(function (e) {
      if (!e.SUMMARY) return;
      var title = BS.stripSuffix(e.SUMMARY), course = clean(e.LOCATION || '');
      var gk = (course + '|' + title).toLowerCase();
      if (!groups[gk]) { groups[gk] = []; order.push(gk); }
      groups[gk].push(e);
    });
    var out = [];
    order.forEach(function (gk) {
      var evs = groups[gk], pick = null, startEv = null, endEv = null;
      evs.forEach(function (e) { var r = BS.suffixRole(e.SUMMARY); if (r === 'due' && !pick) pick = e; else if (r === 'end') endEv = e; else if (r === 'start') startEv = e; });
      if (!pick) pick = endEv || evs.filter(function (e) { return BS.suffixRole(e.SUMMARY) === 'none'; })[0] || null;
      var onlyStart = !pick; if (!pick) pick = startEv || evs[0];
      var e = pick, title = BS.stripSuffix(e.SUMMARY), plain = BS.suffixRole(e.SUMMARY) === 'none';
      var d = e.DTEND && !plain ? e.DTEND : e.DTSTART;
      var when = (BS.suffixRole(e.SUMMARY) === 'due' || BS.suffixRole(e.SUMMARY) === 'end') ? (e.DTSTART || e.DTEND) : (e.DTSTART || d);
      var kind = BS.classify(title, plain ? 'event' : '');
      out.push({
        key: 'ics:' + (e.UID || gk), courseId: '', course: clean(e.LOCATION || ''), title: title, kind: kind,
        due: onlyStart ? null : (when ? new Date(when.ms).toISOString() : null),
        start: plain && e.DTSTART ? new Date(e.DTSTART.ms).toISOString() : (startEv && startEv.DTSTART ? new Date(startEv.DTSTART.ms).toISOString() : null),
        end: plain && e.DTEND ? new Date(e.DTEND.ms).toISOString() : null,
        allDay: !!(when && when.allDay), url: e.URL || '', done: false, source: 'ics', desc: clean(e.DESCRIPTION || '').slice(0, 500), opensLater: onlyStart || undefined
      });
    });
    return out;
  };

  // Build an .ics file (with alarms) for export to Apple/Google Calendar.
  function icsDate(ms) { return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
  function icsEsc(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'); }
  function fold(line) { var out = '', i = 0; while (line.length - i > 74) { out += line.slice(i, i + 74) + '\r\n '; i += 74; } return out + line.slice(i); }
  BS.buildIcs = function (items, opts) {
    opts = opts || {}; var now = icsDate(opts.now || Date.now());
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Brightside//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsEsc(opts.name || 'Brightspace')];
    (items || []).forEach(function (it) {
      var t = Date.parse(it.due || it.start || ''); if (!isFinite(t)) return;
      var startMs = it.start && it.end ? Date.parse(it.start) : t - (it.kind === 'exam' && !it.end ? 60 : 30) * MIN;
      var endMs = it.start && it.end ? Date.parse(it.end) : t;
      if (!isFinite(startMs) || !isFinite(endMs) || endMs <= startMs) { startMs = t - 30 * MIN; endMs = t; }
      var label = (BS.KINDS[it.kind] || BS.KINDS.event).label;
      L.push('BEGIN:VEVENT', 'UID:' + icsEsc(String(it.key).replace(/[^\w.:-]/g, '_')) + '@brightside', 'DTSTAMP:' + now,
        'DTSTART:' + icsDate(startMs), 'DTEND:' + icsDate(endMs),
        fold('SUMMARY:' + icsEsc((it.kind === 'exam' ? '🎓 ' : '') + label + ': ' + it.title + (it.course ? ' (' + BS.shortCourse(it.course) + ')' : ''))),
        fold('DESCRIPTION:' + icsEsc((it.course || '') + (it.url ? '\n' + it.url : ''))));
      if (it.url) L.push(fold('URL:' + it.url));
      (it.kind === 'exam' ? (opts.examAlarms || [10080, 2880, 1440, 120]) : (opts.alarms || [1440, 180])).forEach(function (m) {
        L.push('BEGIN:VALARM', 'ACTION:DISPLAY', fold('DESCRIPTION:' + icsEsc(it.title)), 'TRIGGER:-PT' + m + 'M', 'END:VALARM');
      });
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.join('\r\n') + '\r\n';
  };
  BS.googleTemplateUrl = function (title, startMs, endMs, details) {
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(title) + '&dates=' + icsDate(startMs) + '/' + icsDate(endMs) + '&details=' + encodeURIComponent(details || '');
  };
  // "(2025 Fall)" style term in a course name -> estimated end of that term (ms), or null
  BS.termEnd = function (name) {
    var m = String(name || '').match(/\b(20\d\d)\s*(Spring|Summer|Fall|Winter|Autumn|May\s*Term|J-?Term)\b|\b(Spring|Summer|Fall|Winter|Autumn)\s*(20\d\d)\b/i);
    if (!m) return null;
    var y = +(m[1] || m[4]), season = (m[2] || m[3]).toLowerCase();
    var mo = /spring/.test(season) ? 5 : /summer/.test(season) ? 8 : /fall|autumn/.test(season) ? 12 : /winter|j-?term/.test(season) ? 1 : 6;
    var yr = /winter|j-?term/.test(season) && !m[1] ? y : y;
    return Date.UTC(yr, mo, 1);
  };
  BS.shortCourse = function (name) {
    name = clean(name); var m = name.match(/\b([A-Z]{2,5})\s?-?(\d{3}[A-Z]?)\b/);
    if (m) return m[1] + ' ' + m[2];
    return name.length > 24 ? name.slice(0, 22) + '…' : name;
  };

  // ---------- study planner ----------
  // Local-time day helpers that work with an explicit utc offset function (so tests can pin a zone).
  function localParts(ms, tz) {
    if (!tz) { var d = new Date(ms); return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), mi: d.getMinutes(), wd: d.getDay() }; }
    var f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    var p = {}; f.formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
    return { y: +p.year, m: +p.month, d: +p.day, h: (+p.hour) % 24, mi: +p.minute, wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday) };
  }
  function localToMs(y, m, d, h, mi, tz) { if (!tz) return new Date(y, m - 1, d, h, mi, 0, 0).getTime(); return intlTzToUtc(y, m, d, h, mi, 0, tz); }
  BS.localParts = localParts; BS.localToMs = localToMs;

  // Suggest study blocks in the days before each exam, avoiding busy times.
  // opts: {now, tz, dayStart:8, dayEnd:22, blockMin:60, minBlock:30, daysBefore:4, buffer:15, prefer:'afternoon'|'morning'|'evening'|'any', includeAssignments:false}
  BS.planStudy = function (items, busy, opts) {
    opts = opts || {}; var now = opts.now || Date.now(), tz = opts.tz || null;
    var dayStart = opts.dayStart != null ? opts.dayStart : 8, dayEnd = opts.dayEnd != null ? opts.dayEnd : 22;
    var blockLen = (opts.blockMin || 60) * MIN, minBlock = (opts.minBlock || 30) * MIN, daysBefore = opts.daysBefore || 4, buffer = (opts.buffer != null ? opts.buffer : 15) * MIN;
    var horizon = now + (opts.horizonDays || 21) * DAY;
    var taken = (busy || []).map(function (b) { return { s: Date.parse(b.s || b.start), e: Date.parse(b.e || b.end) }; }).filter(function (b) { return isFinite(b.s) && isFinite(b.e) && b.e > b.s; });
    // deadlines and exams themselves are busy moments too
    var targets = BS.sortItems((items || []).filter(function (it) {
      var t = BS.itemTime(it); if (t == null || it.done || t < now || t > horizon) return false;
      return it.kind === 'exam' || (opts.includeAssignments && (it.kind === 'assignment' || it.kind === 'quiz'));
    }));
    (items || []).forEach(function (it) { if (it.kind === 'exam' && it.start && it.end) { var s = Date.parse(it.start), e = Date.parse(it.end); if (isFinite(s) && isFinite(e) && e > s) taken.push({ s: s, e: e }); } });
    var plan = [], warnings = [];
    function overlaps(s, e) { for (var i = 0; i < taken.length; i++) if (s < taken[i].e + buffer && e > taken[i].s - buffer) return true; return false; }
    function prefScore(h) {
      var p = opts.prefer || 'afternoon';
      if (p === 'morning') return Math.abs(h - 9.5); if (p === 'evening') return Math.abs(h - 19); if (p === 'any') return 0; return Math.abs(h - 15);
    }
    function findSlots(dayY, dayM, dayD, count, limitMs, len) {
      var found = [];
      for (var c = 0; c < count; c++) {
        var best = null;
        for (var l = len; l >= minBlock && !best; l -= 15 * MIN) {
          for (var h = dayStart; h <= dayEnd; h += 0.25) {
            var hh = Math.floor(h), mm = Math.round((h - hh) * 60);
            var s = localToMs(dayY, dayM, dayD, hh, mm, tz), e = s + l;
            var endP = localParts(e - 1, tz);
            if (endP.h + endP.mi / 60 > dayEnd || endP.d !== dayD) continue;
            if (s < now + 30 * MIN || e > limitMs || overlaps(s, e)) continue;
            var sc = prefScore(h + l / HOUR / 2);
            if (!best || sc < best.sc) best = { s: s, e: e, sc: sc };
          }
        }
        if (!best) break;
        found.push(best); taken.push({ s: best.s, e: best.e });
      }
      return found;
    }
    targets.forEach(function (it) {
      var t = BS.itemTime(it), isExam = it.kind === 'exam';
      var limit = t - (isExam ? 60 : 30) * MIN;
      var ep = localParts(t, tz), nDays = isExam ? daysBefore : 1, got = 0, wanted = 0, missed = [];
      for (var k = nDays; k >= (isExam ? 0 : 1); k--) {
        var dayMs = localToMs(ep.y, ep.m, ep.d, 12, 0, tz) - k * DAY, dp = localParts(dayMs, tz);
        var count = k === 0 ? 1 : (isExam ? (k <= 2 ? 2 : 1) : 1);
        var len = k === 0 ? Math.min(blockLen, 45 * MIN) : blockLen;
        if (k === 0 && limit - localToMs(ep.y, ep.m, ep.d, dayStart, 0, tz) < minBlock + 30 * MIN) continue; // exam too early for a same-day review
        if (localToMs(dp.y, dp.m, dp.d, dayEnd, 0, tz) < now + 30 * MIN) continue; // day already over
        wanted += count;
        var slots = findSlots(dp.y, dp.m, dp.d, count, limit, len);
        got += slots.length;
        if (slots.length < count) missed.push(localToMs(dp.y, dp.m, dp.d, 12, 0, tz));
        slots.forEach(function (sl, idx) {
          plan.push({
            id: 'study:' + it.key + ':' + new Date(sl.s).toISOString(), itemKey: it.key, course: it.course, examTitle: it.title, kind: it.kind,
            start: new Date(sl.s).toISOString(), end: new Date(sl.e).toISOString(), daysOut: k,
            title: (isExam ? 'Study: ' : 'Work on: ') + it.title + (it.course ? ' · ' + BS.shortCourse(it.course) : ''),
            focus: isExam ? (k === 0 ? 'Quick review of key points' : k === 1 ? (idx ? 'Practice problems / self-test' : 'Full review of weak spots') : k === 2 ? (idx ? 'Practice questions' : 'Review notes & slides') : 'Skim material, list weak topics') : 'Get it done early'
          });
        });
      }
      if (wanted && got < wanted) warnings.push({ itemKey: it.key, title: it.title, course: it.course, got: got, wanted: wanted, days: missed });
    });
    plan.sort(function (a, b) { return Date.parse(a.start) - Date.parse(b.start); });
    return { blocks: plan, warnings: warnings };
  };

  // Free time per day (for display): returns [{day:'YYYY-MM-DD', freeMin}]
  BS.freeByDay = function (busy, opts) {
    opts = opts || {}; var now = opts.now || Date.now(), tz = opts.tz || null, days = opts.days || 7;
    var ds = opts.dayStart != null ? opts.dayStart : 8, de = opts.dayEnd != null ? opts.dayEnd : 22, out = [];
    var b = (busy || []).map(function (x) { return [Date.parse(x.s || x.start), Date.parse(x.e || x.end)]; }).filter(function (x) { return isFinite(x[0]) && isFinite(x[1]); });
    var p0 = localParts(now, tz);
    for (var i = 0; i < days; i++) {
      var mid = localToMs(p0.y, p0.m, p0.d, 12, 0, tz) + i * DAY, p = localParts(mid, tz);
      var s = Math.max(now, localToMs(p.y, p.m, p.d, ds, 0, tz)), e = localToMs(p.y, p.m, p.d, de, 0, tz);
      if (e <= s) { out.push({ day: p.y + '-' + pad(p.m) + '-' + pad(p.d), freeMin: 0 }); continue; }
      var segs = b.map(function (x) { return [Math.max(s, x[0]), Math.min(e, x[1])]; }).filter(function (x) { return x[1] > x[0]; }).sort(function (a, c) { return a[0] - c[0]; });
      var busyMs = 0, cur = s;
      segs.forEach(function (x) { var a = Math.max(cur, x[0]); if (x[1] > a) { busyMs += x[1] - a; cur = x[1]; } });
      out.push({ day: p.y + '-' + pad(p.m) + '-' + pad(p.d), freeMin: Math.round((e - s - busyMs) / MIN) });
    }
    return out;
  };
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // ---------- notifications ----------
  // Which reminders are due right now? thresholds in minutes before.
  BS.dueAlerts = function (items, now, sent, leads) {
    sent = sent || {}; var out = []; leads = leads || {};
    (items || []).forEach(function (it) {
      if (it.done) return; var t = BS.itemTime(it); if (t == null || t < now) return;
      if (leads.muted && leads.muted[it.courseId]) return;
      var th = (leads[it.kind] || (it.kind === 'exam' ? leads.exam || [7 * 1440, 3 * 1440, 1440, 180] : leads.other || [1440, 180])).slice().sort(function (a, b) { return b - a; });
      if (!th.length) return;
      for (var i = th.length - 1; i >= 0; i--) { // smallest window first
        var m = th[i];
        if (t - now <= m * MIN) { var id = it.key + '@' + m; if (!sent[id]) out.push({ id: id, item: it, minutes: m }); break; }
      }
    });
    return out;
  };

  // Grades that are new or changed between two snapshots
  BS.gradeDiff = function (oldSnap, newSnap) {
    if (!oldSnap || !newSnap) return [];
    var before = {}, out = [];
    (oldSnap.courses || []).forEach(function (c) { (c.grades || []).forEach(function (g) { before[c.id + '|' + g.id] = g; }); });
    (newSnap.courses || []).forEach(function (c) {
      (c.grades || []).forEach(function (g) {
        if (!BS.isLeaf(g)) return;
        var has = g.num != null || (g.display && g.pct != null);
        if (!has) return;
        var o = before[c.id + '|' + g.id];
        var oldHas = o && (o.num != null || (o.display && o.pct != null));
        if (!oldHas || o.num !== g.num || o.display !== g.display) out.push({ courseId: c.id, course: c.name, id: g.id, name: g.name, pct: g.pct, num: g.num, den: g.den, display: g.display, changed: !!oldHas, old: oldHas ? o.pct : null });
      });
    });
    return out;
  };
  // Busiest days: [{day:'YYYY-MM-DD', ms, count, exams}] for the next n days (local time)
  BS.workload = function (items, now, days) {
    var out = [], d0 = new Date(now); d0.setHours(0, 0, 0, 0);
    for (var i = 0; i < days; i++) { var d = new Date(d0); d.setDate(d0.getDate() + i); out.push({ ms: d.getTime(), count: 0, exams: 0 }); }
    (items || []).forEach(function (it) {
      if (it.done) return; var t = BS.itemTime(it); if (t == null) return;
      var dd = new Date(t); dd.setHours(0, 0, 0, 0);
      for (var j = 0; j < out.length; j++) if (out[j].ms === dd.getTime()) { out[j].count++; if (it.kind === 'exam') out[j].exams++; break; }
    });
    return out;
  };

  // ---------- assignment submission status ----------
  // folder: D2L DropboxFolder; entities: mysubmissions reply (array of EntityDropbox). Returns a compact record.
  BS.workRecord = function (ou, f, entities, now) {
    var subs = [], score = null, status = null;
    (entities || []).forEach(function (e) { subs = subs.concat(e.Submissions || []); if (e.Feedback && num(e.Feedback.Score) != null) score = num(e.Feedback.Score); if (e.Status != null) status = e.Status; });
    var due = iso(f.DueDate) || iso(f.Availability && f.Availability.EndDate), points = num(f.Assessment && f.Assessment.ScoreDenominator);
    var last = subs.map(function (x) { return iso(x.SubmissionDate); }).filter(Boolean).sort().pop() || null;
    var t = Date.parse(due || ''), past = isFinite(t) && t < now;
    var state = score != null ? (score === 0 && !subs.length ? 'missing' : 'graded') : subs.length ? 'awaiting' : past ? 'not' : 'open';
    return { id: String(f.Id), ou: String(ou), name: clean(f.Name), due: due, points: points, gradeItemId: f.GradeItemId != null ? String(f.GradeItemId) : null, state: state, score: score, submittedAt: last, files: subs.length };
  };
  BS.WORK_LABEL = { graded: 'Graded', awaiting: 'Submitted · awaiting grade', missing: 'Missing (0, nothing submitted)', not: 'Not submitted', open: 'Not submitted yet' };
  // Missing work worth flagging: zeros with nothing submitted, and past-due work with nothing submitted and no grade.
  BS.missingWork = function (courses, now) {
    var out = [];
    (courses || []).forEach(function (c) {
      (c.work || []).forEach(function (w) {
        var t = Date.parse(w.due || '');
        if ((w.state === 'missing' || w.state === 'not') && isFinite(t) && t < now - 12 * 3600000 && !BS.isGradOnly(w.name, c.name) && !(w.points != null && w.points <= 0.1)) out.push({ key: 'miss:' + c.id + ':' + w.id, courseId: c.id, course: c.name, title: w.name, due: w.due, points: w.points, state: w.state, url: c.host ? c.host + '/d2l/lms/dropbox/user/folder_submit_files.d2l?ou=' + c.id + '&db=' + w.id : '' });
      });
    });
    return out.sort(function (a, b) { return Date.parse(b.due) - Date.parse(a.due); });
  };
  // Points-graded classes: what's earned, what's still coming, and the projected % for given scores on the rest.
  // total: optional course total points (from the syllabus). guesses: {workId: expectedScore}
  BS.finishLine = function (course, total, guesses) {
    var leaf = (course.grades || []).filter(BS.isLeaf);
    var earned = 0, gradedPts = 0, byItem = {};
    leaf.forEach(function (g) { byItem[g.id] = g; if (BS.isGradOnly(g.name, course.name)) return; if (g.num != null && g.den > 0) { earned += g.num; if (!BS.isBonus(g)) gradedPts += g.den; } });
    var remaining = (course.work || []).filter(function (w) { var g = w.gradeItemId && byItem[w.gradeItemId]; return w.points > 0 && !(g && g.num != null) && w.score == null && !BS.isBonus(w) && !BS.isGradOnly(w.name, course.name); });
    var linked = {}; (course.work || []).forEach(function (w) { if (w.gradeItemId) linked[w.gradeItemId] = 1; });
    leaf.forEach(function (g) { if (g.num == null && !(g.display && g.pct != null) && g.den > 0 && !linked[g.id] && !BS.isBonus(g) && !BS.isGradOnly(g.name, course.name)) remaining.push({ id: 'g:' + g.id, name: g.name, points: g.den, due: null, state: 'open' }); });
    var remainingPts = remaining.reduce(function (a, w) { return a + w.points; }, 0);
    var possible = total > 0 ? total : gradedPts + remainingPts;
    if (!(possible > 0)) return null;
    var projected = earned, guessed = 0, avg = gradedPts > 0 ? earned / gradedPts : 0, atAvg = earned;
    remaining.forEach(function (w) { var gss = guesses && guesses[w.id]; atAvg += w.points * avg; if (gss != null && gss !== '') { guessed++; projected += Math.max(0, Math.min(w.points * 1.5, +gss)); } else projected += w.points * avg; });
    return { earned: round(earned, 2), gradedPts: round(gradedPts, 2), remaining: remaining, remainingPts: round(remainingPts, 2), possible: round(possible, 2),
      maxPct: round((earned + remainingPts) / possible * 100, 2), projectedPct: round(projected / possible * 100, 2), guessed: guessed, atAvgPct: round(atAvg / possible * 100, 2),
      currentPct: gradedPts > 0 ? round(earned / gradedPts * 100, 2) : null, unaccounted: round(Math.max(0, possible - gradedPts - remainingPts), 2) };
  };
  // Instructor events stamped at 12:00–12:05 AM (or 11:59 PM) with no due time are really "all day".
  BS.looksAllDay = function (ms) {
    if (ms == null) return false; var d = new Date(ms), h = d.getHours(), m = d.getMinutes();
    return (h === 0 && m <= 5) || (h === 23 && m >= 59);
  };

  BS.VERSION = '1.10.1';
  if (typeof module !== 'undefined' && module.exports) module.exports = BS;
  root.BS = BS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
