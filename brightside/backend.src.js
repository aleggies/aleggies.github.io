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
