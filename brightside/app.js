/* Brightside app. Data lives only on this phone (localStorage) and in your own Google backend. */
(function () {
  'use strict';
  var BS = window.BS;
  var APP_VERSION = '1.10.1';
  var CHANGELOG = [
    ['1.10.1', ['Pasting a sync into the app now also sends it to your Google script, so calendar and emails update even from an old sync bookmark']],
    ['1.10.0', ['Changes for Google are never silently lost: failed sends are retried with backoff, and a banner tells you if something is stuck',
      'The sync button stops with a clear “signed out” message instead of sending blank data when Brightspace has logged you out',
      'Tapping a notification opens the right tab, even if Brightside is already open',
      'Undo after marking something done now puts it back exactly as it was',
      'Backup files no longer contain your secret Google key; restoring keeps your Google connection',
      'Better with VoiceOver and keyboards: labelled buttons, sheets that trap focus and close with Escape',
      'Steadier storage: saves before iOS closes the app, recovers when storage is full, and tidies old data',
      'Friendlier error messages, and a log of app errors in Settings → Troubleshooting']],
    ['1.9.0', ['Grades are easier to read: each class shows Exams, Quizzes, Homework, Labs and Participation separately, and a class opens to scores grouped by type',
      'Cleaner class names (“Silviculture · SFR 408” instead of the long Brightspace title)',
      'More accurate grades: extra credit no longer raises the total possible, and grad-section-only work (e.g. “Grad student projects”, “-sfr544”) isn\'t counted against you',
      'Finish line uses your syllabus total automatically and no longer assumes 0 on work that isn\'t graded yet',
      'Finals from your Google Calendar (like “FINAL – SFR 408”) show up as exams',
      'Sync bookmark is much more reliable: it remembers your Google link, double-checks that Google got the data, and has a backup way to send it',
      'Today\'s all-day events no longer show as past due; tidier rows everywhere']],
    ['1.8.1', ['Security: the app now only talks to your own Google backend, and blocks any script that isn\'t part of Brightside',
      'Links you open from Brightside no longer tell other sites where you came from']],
    ['1.8.0', ['Submission status on assignments: Submitted · awaiting grade, Graded, or Missing',
      '“Missing work?” on Home — past-due work with nothing uploaded — with alerts and an optional email',
      'Finish-line calculator for points-graded classes: what\'s left, best possible grade, and your grade if you score X',
      'Email your instructor or TA in one tap (subject filled in) from any class, assignment or missing item',
      'Quick links to each class\'s Content, Grades, Assignments, Discussions, News and Classlist',
      'Classes where you\'re not a student (TA, instructor) are left out of your GPA automatically',
      'All-day events (like “12/14: Final Exam”) show as all day instead of 12:01 AM',
      'Finals list on the Study tab with your current grade and what you need',
      'A nudge when your grades haven\'t been synced in 4+ days (and a line in the Sunday email)',
      'Sync is sturdier: it retries when Brightspace hiccups']],
    ['1.7.3', ['Fixed: grade categories (like “Assignments” totals) were counted as if they were assignments, which threw off class percentages',
      'Old courses from past terms (e.g. “2025 Fall”) no longer show up',
      'Quizzes turned in through the assignment dropbox now show as quizzes',
      'The sync bookmark explains what went wrong if it runs on the wrong page']],
    ['1.7.2', ['Google setup is much easier: the code you paste is now ~30 lines, and your backend updates itself automatically from now on']],
    ['1.7.1', ['If connecting to Google says “Load failed”, Brightside now shows exactly why and how to fix it']],
    ['1.7.0', ['Your settings, notes, goals, exam prep and own items back up to your Google account automatically — set up a new phone and restore in one tap',
      'Subscribe to your deadlines in the iPhone Calendar app for native iPhone alerts',
      'Troubleshooting page with sync status and a copyable report',
      'The sync button now shows new grades right on Brightspace when it finishes',
      'Opens faster (the syllabus reader loads only when you need it)']],
    ['1.6.0', ['Customize Home: show, hide and reorder every section',
      'Light / Dark / Automatic theme and 7 accent colors',
      'Focus timer (⏱ on Study, or ▶ Focus on any study block) — finishing one ticks off the block',
      'Week in review: what you finished, grades posted, study and focus time, what\'s next',
      'Swipe a to-do right to tick it off, left for a 3-hour reminder']],
    ['1.5.0', ['GPA planner: pick the grade you expect in each class and see your term and cumulative GPA',
      'Goal grade per class, with exactly what you need on the rest to hit it',
      '“What if” scores on ungraded assignments show your projected grade',
      'Semester progress bar on Home (week X of Y, days left)',
      'Export all your grades as a spreadsheet (CSV)',
      'Fixed: a sheet could open twice behind itself after editing a field']],
    ['1.4.0', ['Exam prep page for every exam: countdown, a checklist you can edit, and your study blocks',
      '“Remind me” on any item: in 1 hour, 3 hours, tonight, tomorrow morning or the day before',
      'Notification inbox (🔔 on Home) with everything Brightside alerted you about',
      'Changes you make offline are kept and sent to Google when you\'re back online',
      'Tells you when your Google backend code has an update']],
    ['1.3.0', ['Notifications & emails: pick exactly which alerts you get — per type (exam, quiz, assignment…), per class, and how far ahead — for phone alerts, Google Calendar reminders and email',
      'New: announcement alerts and emails, quiet hours, test notification and test email buttons',
      'Much easier Google setup: the copied code already has your password, no “Run setup” step, paste one link and you\'re done',
      'Paste your Brightspace calendar feed link right in the app (no code editing)',
      'Guided setup checklist, and a sample-data mode to look around first',
      'Calendar events are colored by type']],
    ['1.2.0', ['“Today” on Home: your classes and shifts, study blocks and anything due today, in order',
      'Study: “Other time” moves a suggestion somewhere else; tick off study blocks you did and see progress per exam',
      'Each class has its own color across the app',
      'Share your grades and GPA from the Grades tab',
      'Pick when you get alerts (1 week, 3 days, 1 day, 3 hours… before)',
      'Offline notice; a stale-grades reminder you can tap to open Brightspace',
      'Better VoiceOver labels and keyboard support; calmer animations if Reduce Motion is on',
      'Google backend: Sunday evening “your week” email and a heads-up 3 days before each exam (update the backend code to get these)']],
    ['1.1.0', ['Letter grades now follow each class\'s syllabus: the sync button finds the syllabus in Brightspace (PDF, Word or page) and reads its grading scale. You can also upload a syllabus, paste its text, or type the scale yourself',
      'GPA uses each class\'s own scale (and Brightspace\'s letter when it shows one)',
      'New grades: shown on Home and emailed to you by the Google backend when they\'re posted',
      'Add your own exams and to-dos (things announced in class); they go to Google Calendar too',
      'Grade categories, best/worst possible final grade, and a grade trend line for each class',
      'Notes on any item, search in To-Do, and a 2-week workload chart',
      '“Past due — done?” section, Undo after ticking something off, pull down to refresh',
      'App icon badge with how many things are due in the next day',
      'Faster: data is worked out once per screen instead of over and over']],
    ['1.0.0', ['First version: Home, To-Do, Grades with estimated GPA, Study planner and Settings',
      'Brightspace sync button (reads grades, due dates, quizzes, exams, discussions and announcements)',
      'Optional Google backend: puts deadlines in Google Calendar with reminders, emails new items, finds free time for studying',
      'Exam and due-date alerts, .ics export, backups']]
  ];
  var KEY = 'brightside.v1', MIN = 60000, HOUR = 3600000, DAY = 86400000;
  var BACKEND_EXPECTED = 4;
  var APP_URL = location.origin + location.pathname.replace(/[^/]*$/, '');

  // ---------- state ----------
  var PLURAL = { exam: 'Exams', quiz: 'Quizzes', assignment: 'Assignments', discussion: 'Discussions', task: 'Tasks', event: 'Events' };
  var KIND_KEYS = ['exam', 'quiz', 'assignment', 'discussion', 'task', 'event'];
  function defaultPrefs() {
    return {
      app: { exam: [10080, 4320, 1440, 180], quiz: [1440, 180], assignment: [1440, 180], discussion: [1440, 180], task: [1440], event: [60] },
      cal: { exam: [10080, 2880, 1440, 120], quiz: [1440, 180], assignment: [1440, 180], discussion: [1440, 180], task: [1440, 180], event: [60] },
      email: { newItems: true, newItemKinds: { exam: true, quiz: true, assignment: true, discussion: true, task: true, event: false }, newGrades: true, news: false, missing: true, examCountdown: true, weekly: true, digest: false, digestHour: 7 },
      appGrades: true, appNews: true, appMissing: true, appStale: true, quiet: { on: false, from: 22, to: 7 }, muted: {}
    };
  }
  function defaults() {
    return {
      v: 1, settings: {
        backendUrl: '', token: '', credits: {}, hidden: {}, names: {}, letter: {}, priorGpa: '', priorCredits: '',
        study: { dayStart: 8, dayEnd: 22, blockMin: 60, daysBefore: 4, prefer: 'afternoon', includeAssignments: false },
        notify: false, homeDays: 7, scales: {}, kindOverride: {},
        prefs: defaultPrefs(), totals: {}, gpaInclude: {}, homeOrder: [], homeHidden: {}, theme: 'auto', accent: ''
      },
      studyDone: {}, doneAt: {}, focusLog: [], timer: null, goals: {}, whatif: {}, planLetters: {}, snooze: {}, outbox: [], prep: {}, notifLog: [], notifSeen: 0,
      custom: [], gradeNews: [], finishGuess: {}, gradeHistory: {}, notes: {}, dismissed: {},
      snapshot: null, ics: null, busy: [], studyEvents: [], remoteDone: {}, done: {}, added: {}, sentAlerts: {},
      lastFetch: 0, lastFetchError: '', lastVersionSeen: '', backendInfo: null
    };
  }
  function load() {
    var raw = null; try { raw = localStorage.getItem(KEY); } catch (e) {}
    var s = defaults();
    if (raw) { try { var o = JSON.parse(raw); merge(s, o); } catch (e) { try { var b = JSON.parse(localStorage.getItem(KEY + '.bak') || 'null'); if (b) merge(s, b); } catch (e2) {} } }
    return s;
  }
  function merge(dst, src) {
    if (!src || typeof src !== 'object' || Array.isArray(src)) return dst;
    for (var k in src) {
      if (!Object.prototype.hasOwnProperty.call(src, k) || k === '__proto__' || k === 'constructor') continue;
      var d = dst[k], v = src[k], dObj = d && typeof d === 'object' && !Array.isArray(d);
      if (dObj && v && typeof v === 'object' && !Array.isArray(v)) merge(d, v);
      else if (dObj && (v === null || typeof v !== 'object' || Array.isArray(v))) continue;   // keep the default rather than a wrong-shaped value
      else if (Array.isArray(d) && !Array.isArray(v)) continue;
      else dst[k] = v;
    }
    return dst;
  }
  var S = load();
  if (S.snapshot && !cleanSnapshot(S.snapshot)) S.snapshot = null;
  if (S.realSnapshot && !cleanSnapshot(S.realSnapshot)) S.realSnapshot = null;
  (function migrate() {
    var st = S.settings;
    if (st.leads) { st.prefs.app.exam = st.leads.exam || st.prefs.app.exam; ['quiz', 'assignment', 'discussion'].forEach(function (k) { st.prefs.app[k] = (st.leads.other || st.prefs.app[k]).slice(); }); delete st.leads; }
    var d = defaultPrefs();
    ['appMissing', 'appStale'].forEach(function (k) { if (st.prefs[k] == null) st.prefs[k] = true; });
    if (st.prefs.email && st.prefs.email.missing == null) st.prefs.email.missing = true;
    ['app', 'cal'].forEach(function (g) { KIND_KEYS.forEach(function (k) { if (!Array.isArray(st.prefs[g][k])) st.prefs[g][k] = d[g][k]; }); });
  })();
  var saveTimer = null, rev = 0, memo = {};
  window.addEventListener('storage', function (e) {
    if (e.key !== KEY || !e.newValue || saveTimer) return;
    try { var o = JSON.parse(e.newValue); S = merge(defaults(), o); rev++; memo = {}; applyTheme(); if (!sheetEl) render(); } catch (x) {}
  });
  function save() {
    rev++; memo = {};
    clearTimeout(saveTimer);
    saveTimer = setTimeout(writeNow, 150);
    scheduleBackup();
  }
  function writeNow() {
    clearTimeout(saveTimer); saveTimer = null;
    var json;
    try { json = JSON.stringify(S); } catch (e) { logError('save: ' + e.message); return false; }
    try {
      var prev = localStorage.getItem(KEY); if (prev) localStorage.setItem(KEY + '.bak', prev);
      localStorage.setItem(KEY, json); return true;
    } catch (e) {
      // Storage full: the backup copy and old logs are the first things to go, never your data.
      try {
        localStorage.removeItem(KEY + '.bak');
        if (!S.demo) S.realSnapshot = null; S.notifLog = (S.notifLog || []).slice(0, 15); S.errLog = []; json = JSON.stringify(S);
        localStorage.setItem(KEY, json); return true;
      } catch (e2) { toast('⚠️ Could not save — phone storage is full', 4000); return false; }
    }
  }
  window.addEventListener('pagehide', function () { if (saveTimer) writeNow(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && saveTimer) writeNow(); });
  var backupT = null;
  var BACKUP_KEYS = ['custom', 'done', 'doneAt', 'notes', 'prep', 'goals', 'whatif', 'studyDone', 'added', 'focusLog', 'gradeHistory', 'snooze', 'kindOverride'];
  function backupState() {
    var o = { settings: JSON.parse(JSON.stringify(S.settings)) }; delete o.settings.backendUrl; delete o.settings.token; delete o.settings.pendingToken;
    BACKUP_KEYS.forEach(function (k) { if (S[k] != null) o[k] = S[k]; });
    return o;
  }
  function scheduleBackup() {
    if (!S.settings || !S.settings.backendUrl || S.demo) return;
    clearTimeout(backupT);
    backupT = setTimeout(function () { if (backendReady() && (!S.backendInfo || (S.backendInfo.backend || 1) >= 4)) { S.lastBackupAt = Date.now(); queue('backup', { state: backupState() }, 'backup'); } }, 20000);
  }
  function restoreFromGoogle(auto) {
    return api({ a: 'getBackup' }).then(function (j) {
      var b = j.backup; if (!b || !b.state) { if (!auto) toast('No backup in Google yet'); return false; }
      return new Promise(function (resolve) {
        openSheet('<h3>Restore from Google?</h3><div class="muted">Found your Brightside settings saved ' + h(ago(b.at)) + ' — notification choices, your own items, notes, goals, exam prep, study history and grade scales.</div><button class="btn" style="margin-top:16px" data-x="yes">Restore</button><button class="btn sec" data-x="no">Not now</button>', function (sh) {
          $('[data-x="yes"]', sh).addEventListener('click', function () {
            var st = b.state, keep = { backendUrl: S.settings.backendUrl, token: S.settings.token };
            merge(S.settings, st.settings || {}); S.settings.backendUrl = keep.backendUrl; S.settings.token = keep.token;
            BACKUP_KEYS.forEach(function (k) { if (st[k] != null) S[k] = st[k]; });
            save(); applyTheme(); closeSheet(); render(); toast('Restored ✓'); resolve(true);
          });
          $('[data-x="no"]', sh).addEventListener('click', function () { closeSheet(); resolve(false); });
        });
      });
    }).catch(function (e) { if (!auto) toast('⚠️ ' + e.message); return false; });
  }

  // ---------- helpers ----------
  function logError(msg) {
    try { S.errLog = [{ at: Date.now(), m: String(msg).slice(0, 300) }].concat(S.errLog || []).slice(0, 20); if (!saveTimer) saveTimer = setTimeout(writeNow, 400); } catch (x) {}
  }
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var toastT;
  function toast(msg, ms, action, fn) {
    var t = $('#toast'); t.textContent = msg;
    if (action) { var b = document.createElement('button'); b.textContent = action; b.style.cssText = 'margin-left:12px;color:var(--accent);font-weight:700'; b.onclick = function () { t.classList.remove('show'); fn(); }; t.appendChild(b); }
    t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, ms || 2400);
  }
  function fmtTime(ms) { return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  function fmtDay(ms) { return new Date(ms).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }); }
  function isAllDay(it) { return !!(it.allDay || (!it.due && it.start && BS.looksAllDay(Date.parse(it.start)))); }
  function whenFull(it) { var t = BS.itemTime(it); if (!t) return 'No date'; return isAllDay(it) ? new Date(t).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }) + ' · all day' : fmtFull(t); }
  function fmtFull(ms) { return new Date(ms).toLocaleString([], { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  function startOfDay(ms) { var d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function dayLabel(ms) {
    var d0 = startOfDay(Date.now()), d = startOfDay(ms), diff = Math.round((d - d0) / DAY);
    if (diff === 0) return 'Today'; if (diff === 1) return 'Tomorrow'; if (diff === -1) return 'Yesterday';
    if (diff > 1 && diff < 7) return new Date(ms).toLocaleDateString([], { weekday: 'long' });
    return fmtDay(ms);
  }
  function rel(ms) {
    var d = ms - Date.now(), a = Math.abs(d), past = d < 0, s;
    if (a < MIN) return past ? 'just now' : 'now';
    if (Math.round(a / MIN) < 60) s = Math.max(1, Math.round(a / MIN)) + ' min';
    else if (a < DAY) s = Math.round(a / HOUR) + ' hr';
    else s = Math.round(a / DAY) + ' day' + (Math.round(a / DAY) === 1 ? '' : 's');
    return past ? s + ' ago' : 'in ' + s;
  }
  function ago(iso) { var t = Date.parse(iso || ''); return isFinite(t) ? rel(t) : 'never'; }
  function letterColor(l) { l = (l || '').charAt(0); return { A: 'var(--green)', B: 'var(--accent)', C: 'var(--orange)', D: 'var(--red)', F: 'var(--red)' }[l] || 'var(--sub)'; }
  var PALETTE = ['#007aff', '#34c759', '#ff9500', '#af52de', '#ff2d55', '#30b0c7', '#a2845e', '#5856d6', '#ffcc00', '#64d2ff'];
  function courseColor(id) {
    if (!id) return 'var(--sub)';
    var cs = (S.snapshot && S.snapshot.courses) || [], i = -1;
    for (var k = 0; k < cs.length; k++) if (cs[k].id === id) { i = k; break; }
    if (i < 0) { i = 0; for (var j = 0; j < String(id).length; j++) i = (i * 31 + String(id).charCodeAt(j)) >>> 0; }
    return PALETTE[i % PALETTE.length];
  }
  function kindOf(k) { return BS.KINDS[k] || BS.KINDS.event; }
  function standalone() { return window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches); }

  // ---------- derived data ----------
  function allItems() {
    if (memo.items && memo.rev === rev) return memo.items;
    var snap = S.snapshot, ics = S.ics, ov = S.settings.kindOverride || {};
    var mine = (S.custom || []).map(function (c) { var o = {}; for (var k in c) o[k] = c[k]; o.custom = true; return o; });
    var items = BS.mergeItems([mine, (snap && snap.items) || [], (ics && ics.items) || []]);
    var codes = ((snap && snap.courses) || []).map(function (c) { return { id: c.id, code: BS.shortCourse(c.name), name: c.name }; });
    (S.busy || []).forEach(function (b) {
      if (!/\b(final|exam|midterm|prelim)\b/i.test(b.t || '') || /review|study|grading|proctor/i.test(b.t)) return;
      var s0 = Date.parse(b.s), e0 = Date.parse(b.e); if (!isFinite(s0)) return;
      var cc = codes.filter(function (c) { return new RegExp('\\b' + c.code.replace(' ', '\\s?') + '\\b', 'i').test(b.t); })[0];
      var dup = items.some(function (i) { return i.kind === 'exam' && cc && i.courseId === cc.id && Math.abs((BS.itemTime(i) || 0) - s0) < 36 * HOUR; });
      if (!dup) items.push({ key: 'gcal:' + s0 + ':' + (b.t || '').slice(0, 40), courseId: cc ? cc.id : '', course: cc ? cc.name : '', title: b.t, kind: 'exam', due: b.s, start: b.s, end: b.e, source: 'gcal', desc: 'From your Google Calendar' });
    });
    var courses = (snap && snap.courses) || [];
    var byId = {}; courses.forEach(function (c) { byId[c.id] = c; });
    items.forEach(function (i) {
      if (S.done[i.key] === true || S.remoteDone[i.key]) i.done = true;
      if (S.done[i.key] === false) i.done = false; // user un-checked
      if (i.courseId && S.settings.hidden[i.courseId]) i.hiddenCourse = true;
      if (i.courseId && S.settings.names[i.courseId]) i.course = S.settings.names[i.courseId];
      if (ov[i.key]) { i._origKind = i.kind; i.kind = ov[i.key]; }
    });
    memo.rev = rev;
    return (memo.items = BS.sortItems(items.filter(function (i) { return !i.hiddenCourse; })));
  }
  // Which letter scale a class uses: your own edit > the syllabus > Brightspace's grade scheme > UMaine default
  function courseScale(c) {
    var man = S.settings.scales && S.settings.scales[c.id];
    if (man && man.length) return { scale: man, source: 'custom', label: 'Your scale' };
    if (c.scale && c.scale.length) return { scale: c.scale, source: c.scaleSource || 'syllabus', label: c.scaleSource === 'scheme' ? 'Brightspace grade scheme' + (c.scaleName ? ' “' + c.scaleName + '”' : '') : 'From syllabus' + (c.syllabus && c.syllabus.title ? ' “' + c.syllabus.title + '”' : '') };
    return { scale: BS.DEFAULT_SCALE, source: 'default', label: 'UMaine standard (syllabus scale not found)' };
  }
  function courseList() {
    if (memo.courses && memo.rev === rev) return memo.courses;
    var snap = S.snapshot; if (!snap || !snap.courses) return [];
    memo.rev = rev;
    return (memo.courses = snap.courses.map(function (c) {
      var st = S.settings, disp = (c.final && c.final.display || '').trim(), pc = BS.prettyCourse(c.name), nick = st.names[c.id];
      var bsLetter = /^[A-F][+-]?$/i.test(disp) ? disp.toUpperCase() : null;
      // recompute from the raw scores so fixes (extra credit, grad-only items) apply without a new sync
      var cp = c.pctSource === 'brightspace' || !(c.grades || []).length ? { pct: c.pct, source: c.pctSource } : BS.coursePercent(c.final, c.grades || [], c.name);
      if (cp.pct == null && c.pct != null) cp = { pct: c.pct, source: c.pctSource };
      var sc = courseScale(c), lf = BS.letterFor(cp.pct, sc.scale);
      var letter = st.letter[c.id] || bsLetter || (lf && lf.letter) || null;
      return {
        id: c.id, raw: c, name: nick || pc.title, fullName: c.name, code: pc.code, short: pc.code,
        pct: cp.pct, source: cp.source, letter: letter, letterFrom: st.letter[c.id] ? 'you' : bsLetter ? 'brightspace' : 'scale',
        scale: sc.scale, scaleSource: sc.source, scaleLabel: sc.label,
        credits: st.credits[c.id] != null && st.credits[c.id] !== '' ? +st.credits[c.id] : 3,
        hidden: !!st.hidden[c.id], grades: c.grades || [], work: c.work || [], role: c.role || null,
        notStudent: !!(c.role && !/learner|student/i.test(c.role) && !(st.gpaInclude || {})[c.id])
      };
    }));
  }
  // Scores grouped by type (Exams, Quizzes, Homework…), each with its own average
  function gradeGroups(c) {
    var byKey = {}, order = BS.GROUPS.map(function (g) { return g[0]; });
    c.grades.filter(BS.isLeaf).forEach(function (g) {
      var grad = BS.isGradOnly(g.name, c.fullName || c.name), k = grad ? 'grad' : BS.gradeGroup(g.name);
      var G = byKey[k] || (byKey[k] = { key: k, items: [], earned: 0, possible: 0 });
      G.items.push(g);
      if (g.num != null && g.den > 0) { G.earned += g.num; if (k !== 'bonus') G.possible += g.den; }
    });
    var list = order.concat(['grad']).filter(function (k) { return byKey[k]; }).map(function (k) {
      var G = byKey[k], meta = BS.GROUPS.filter(function (x) { return x[0] === k; })[0] || ['grad', 'Grad section only (not counted)', '🎓'];
      G.label = meta[1]; G.icon = meta[2]; G.pct = G.possible > 0 ? G.earned / G.possible * 100 : null;
      G.graded = G.items.filter(function (g) { return g.num != null || (g.display && g.pct != null); }).length;
      return G;
    });
    return list;
  }
  function courseTotal(c) { return +(S.settings.totals[c.id] || c.raw.syllabusTotal || 0); }
  function gpaInfo() {
    var cs = courseList().filter(function (c) { return !c.hidden && !c.notStudent && (c.pct != null || S.settings.letter[c.id]); });
    var g = BS.gpa(cs.map(function (c) { return { credits: c.credits, pct: c.pct, scale: c.scale, letter: c.letterFrom !== 'scale' ? c.letter : null }; }));
    g.cumulative = BS.cumulativeGpa(g.gpa, g.credits, S.settings.priorGpa, S.settings.priorCredits);
    return g;
  }

  // ---------- network: Google backend ----------
  var fetching = false;
  // Called whenever a newer Brightspace snapshot arrives (from Google or a paste)
  function cleanSnapshot(snap) {
    if (!snap || typeof snap !== 'object' || !Array.isArray(snap.courses)) return null;
    snap.courses = snap.courses.filter(function (c) { return c && c.id != null; });
    snap.courses.forEach(function (c) { if (!Array.isArray(c.grades)) c.grades = []; if (typeof c.name !== 'string') c.name = String(c.name || 'Class'); });
    snap.items = (Array.isArray(snap.items) ? snap.items : []).filter(function (i) { return i && i.key && typeof i.title === 'string'; });
    snap.news = (Array.isArray(snap.news) ? snap.news : []).filter(function (n) { return n && n.key; });
    if (!isFinite(Date.parse(snap.fetchedAt))) snap.fetchedAt = new Date().toISOString();
    return snap;
  }
  function acceptSnapshot(snap) {
    snap = cleanSnapshot(snap); if (!snap) { logError('Ignored a sync with no class list'); return false; }
    if (S.demo) { S.snapshot = S.realSnapshot || null; S.realSnapshot = null; S.demo = false; toast('Real data arrived — sample data turned off'); }
    var old = S.snapshot;
    if (old && Date.parse(snap.fetchedAt) < Date.parse(old.fetchedAt || 0)) return false;
    var fresh = BS.gradeDiff(old, snap), now = Date.now();
    if (old && fresh.length) {
      fresh.forEach(function (g) { g.at = now; });
      S.gradeNews = fresh.concat(S.gradeNews || []).filter(function (g) { return now - g.at < 30 * DAY; }).slice(0, 60);
      var shown = fresh.filter(function (g) { return !S.settings.prefs.muted[g.courseId]; });
      if (S.settings.prefs.appGrades && shown.length) setTimeout(function () { notify('📊 ' + (shown.length === 1 ? 'New grade: ' + shown[0].name : shown.length + ' new grades posted'), shown.slice(0, 3).map(function (g) { return BS.shortCourse(g.course) + ' — ' + (g.num != null && g.den ? BS.round(g.num, 2) + '/' + BS.round(g.den, 2) : g.display); }).join('\n'), 'grades-' + now); }, 600);
    }
    if (old && S.settings.prefs.appMissing) {
      var before = {}; BS.missingWork((old.courses || []).map(function (c) { return c; }), now).forEach(function (m) { before[m.key] = 1; });
      var newMiss = BS.missingWork(snap.courses || [], now).filter(function (m) { return !before[m.key] && !S.settings.prefs.muted[m.courseId]; });
      if (newMiss.length && (old.courses || []).some(function (c) { return c.work; })) setTimeout(function () { notify('⚠️ ' + (newMiss.length === 1 ? 'Missing: ' + newMiss[0].title : newMiss.length + ' assignments look missing'), newMiss.slice(0, 3).map(function (m) { return BS.shortCourse(m.course) + ' — ' + m.title; }).join('\n'), 'miss-' + now); }, 1800);
    }
    if (old && S.settings.prefs.appNews) {
      var seenN = {}; (old.news || []).forEach(function (n) { seenN[n.key] = 1; });
      var freshN = (snap.news || []).filter(function (n) { return !seenN[n.key] && !S.settings.prefs.muted[n.courseId]; });
      if (freshN.length) setTimeout(function () { notify('📣 ' + (freshN.length === 1 ? freshN[0].title : freshN.length + ' new announcements'), freshN.length === 1 ? BS.shortCourse(freshN[0].course) + ' — ' + String(freshN[0].body || '').slice(0, 120) : freshN.slice(0, 3).map(function (n) { return n.title; }).join(', '), 'news-' + now); }, 1200);
    }
    var t = Date.parse(snap.fetchedAt) || now;
    (snap.courses || []).forEach(function (c) {
      if (c.pct == null) return;
      var hst = S.gradeHistory[c.id] || (S.gradeHistory[c.id] = []), last = hst[hst.length - 1];
      if (last && startOfDay(last[0]) === startOfDay(t)) hst[hst.length - 1] = [t, c.pct];
      else if (!last || last[1] !== c.pct || t - last[0] > 3 * DAY) hst.push([t, c.pct]);
      if (hst.length > 80) hst.splice(0, hst.length - 80);
    });
    S.snapshot = snap; return true;
  }
  // ---------- sample data (to look around before setup) ----------
  function sampleSnapshot() {
    var now = Date.now(), D = DAY;
    function at(d, hr, mi) { var x = new Date(now + d * D); x.setHours(hr, mi || 0, 0, 0); return x.toISOString(); }
    var C = [['s1', 'SFR 408 Silviculture', 'SFR408', 88.4], ['s2', 'SFR 407 Forest Ecology', 'SFR407', 93.1], ['s3', 'GIS 300 GIS Systems I', 'GIS300', 81.2], ['s4', 'SFR 410 Forest Resource Economics', 'SFR410', 76.5]];
    var courses = C.map(function (c, i) {
      return { id: c[0], name: c[1], code: c[2], pct: c[3], start: new Date(now - 100 * D).toISOString(), end: new Date(now + 9 * D).toISOString(), pctSource: i === 0 ? 'brightspace' : 'weighted', final: i === 0 ? { pct: c[3], display: c[3] + ' %' } : null,
        scale: i === 1 ? [['A', 90, 4], ['B', 80, 3], ['C', 70, 2], ['D', 60, 1], ['F', 0, 0]] : null, scaleSource: i === 1 ? 'syllabus' : null, syllabus: i === 1 ? { title: 'Syllabus (sample)' } : null,
        grades: [{ id: c[0] + 'g1', name: 'Exam 1', type: 1, num: Math.round(c[3] - 3), den: 100, wnum: (c[3] - 3) * 0.25, wden: 25, display: '', pct: c[3] - 3 },
          { id: c[0] + 'g2', name: 'Labs / homework', type: 1, num: Math.round(c[3] + 4) / 10, den: 10, wnum: (c[3] + 4) * 0.2, wden: 20, display: '', pct: c[3] + 4 },
          { id: c[0] + 'g3', name: 'Quizzes', type: 1, num: null, den: 50, wnum: null, wden: 15, display: '', pct: null }] };
    });
    var it = [
      ['s3', 'Lab 9: Raster analysis', 'assignment', at(0, 23, 59)], ['s1', 'Stand development reflection', 'assignment', at(1, 23, 59)], ['s2', 'Discussion 12: Disturbance regimes', 'discussion', at(2, 21, 0)],
      ['s4', 'Quiz 8', 'quiz', at(3, 23, 0)], ['s1', 'Final Exam', 'exam', at(4, 9, 0)], ['s2', 'Final Exam — Forest Ecology', 'exam', at(7, 13, 0)], ['s3', 'Final project map', 'assignment', at(6, 17, 0)], ['s4', 'Problem set 6', 'assignment', at(-1, 23, 59)]
    ].map(function (x, i) { return { key: 'demo:' + i, courseId: x[0], course: C.filter(function (c) { return c[0] === x[0]; })[0][1], title: x[1], kind: x[2], due: x[3], start: x[2] === 'exam' ? x[3] : null, end: x[2] === 'exam' ? new Date(Date.parse(x[3]) + 2 * HOUR).toISOString() : null, done: false, source: 'demo' }; });
    return { v: 1, app: 'brightside', demo: true, host: 'https://courses.maine.edu', fetchedAt: new Date(now - 2 * HOUR).toISOString(), user: { first: 'there' }, courses: courses, items: it,
      news: [{ key: 'demo:n1', courseId: 's1', course: C[0][1], title: 'Final exam room change (sample)', date: new Date(now - D).toISOString(), body: 'This is sample data so you can look around. Real announcements show up here after you sync.', url: 'https://courses.maine.edu' }] };
  }
  function toggleDemo() {
    if (S.demo) { S.snapshot = S.realSnapshot || null; S.realSnapshot = null; S.demo = false; toast('Sample data off'); }
    else { S.realSnapshot = S.snapshot; S.snapshot = sampleSnapshot(); S.demo = true; toast('Showing sample data — your real data is safe'); }
    save(); render();
  }
  function backendReady() { return !!(S.settings.backendUrl && S.settings.token); }
  function api(params, timeoutMs) {
    var u = S.settings.backendUrl + (S.settings.backendUrl.indexOf('?') < 0 ? '?' : '&') + 't=' + encodeURIComponent(S.settings.token);
    Object.keys(params).forEach(function (k) { if (params[k] != null) u += '&' + k + '=' + encodeURIComponent(params[k]); });
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, timeoutMs || 30000);
    return fetch(u, { redirect: 'follow', signal: ctl && ctl.signal }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (t) {
      var j; try { j = JSON.parse(t); } catch (e) { throw new Error(/<html/i.test(t) ? 'Backend returned a web page — is the deployment set to "Anyone"?' : 'Bad reply from backend'); }
      if (!j.ok) throw new Error(j.error === 'bad token' ? 'Wrong token' : (j.error || 'Backend error'));
      return j;
    }).finally(function () { clearTimeout(timer); });
  }
  function refresh(manual) {
    if (!backendReady()) { if (manual) toast('Set up the Google backend in Settings, or paste a sync.'); return Promise.resolve(); }
    if (fetching) return Promise.resolve();
    if (typeof navigator.onLine === 'boolean' && !navigator.onLine) { if (manual) toast('📴 You\'re offline — showing saved data'); return Promise.resolve(); }
    fetching = true; renderSyncChip(true);
    return api({ a: 'data', days: 21 }).then(function (j) {
      // Only take Google's copy if it is newer than what's here (e.g. a pasted sync can be newer).
      if (j.snapshot && (!S.snapshot || S.demo || !(Date.parse(j.snapshot.fetchedAt) <= Date.parse(S.snapshot.fetchedAt)))) acceptSnapshot(j.snapshot);
      if (j.ics) S.ics = j.ics;
      S.busy = j.busy || []; S.studyEvents = j.study || []; S.remoteDone = j.done || {};
      S.lastFetch = Date.now(); S.lastFetchError = ''; S.backendInfo = Object.assign(S.backendInfo || {}, { tz: j.tz, lastSync: j.lastSync, version: j.version, backend: j.backend || 1 });
      flushOutbox();
      save(); if (manual) toast('Up to date ✓');
      checkAlerts(); updateBadge();
    }).catch(function (e) {
      S.lastFetchError = netMsg(e); save();
      if (manual) toast('⚠️ ' + S.lastFetchError, 3500);
    }).finally(function () { fetching = false; render(); });
  }
  // Changes for Google go through a small outbox so nothing is lost when you're offline.
  function post(kind, body) {
    if (!backendReady()) return Promise.resolve(null);
    body.t = S.settings.token; body.a = kind;
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 45000);
    return fetch(S.settings.backendUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctl && ctl.signal })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text().then(function (t) {
          // Google sometimes answers with an HTML error page; that is a failure, not a success.
          try { return JSON.parse(t); } catch (e) { var err = new Error(/<html/i.test(t) ? 'Google returned a web page instead of data' : 'Bad reply from Google'); throw err; }
        });
      })
      .then(function (j) {
        if (j && j.ok === false) { var e = new Error(j.error === 'bad token' ? 'Wrong token' : (j.error || 'Backend error')); e.permanent = j.error === 'bad token' || j.error === 'unknown action' || j.error === 'bad json'; throw e; }
        return j;
      }).finally(function () { clearTimeout(timer); });
  }
  function queue(kind, body, replaceKey) {
    S.outbox = (S.outbox || []).filter(function (x) { return !(replaceKey && x.rk === replaceKey); });
    S.outbox.push({ kind: kind, body: body, rk: replaceKey || null, at: Date.now() });
    if (S.outbox.length > 200) S.outbox.splice(0, S.outbox.length - 200);
    save(); flushOutbox();
  }
  var flushing = false;
  function flushOutbox() {
    if (flushing || !backendReady() || !(S.outbox || []).length || (typeof navigator.onLine === 'boolean' && !navigator.onLine)) return;
    flushing = true;
    var job = S.outbox[0];
    post(job.kind, JSON.parse(JSON.stringify(job.body))).then(function () {
      if (S.outbox[0] === job) S.outbox.shift(); else S.outbox = S.outbox.filter(function (x) { return x !== job; });
      outboxFails = 0; S.outboxError = ''; save(); flushing = false; if (S.outbox.length) setTimeout(flushOutbox, 300); else render();
    }).catch(function (e) {
      flushing = false; S.outboxError = netMsg(e);
      if (e && e.permanent && e.message !== 'Wrong token') { S.outbox = S.outbox.filter(function (x) { return x !== job; }); logError('Google refused a change (' + job.kind + '): ' + e.message); save(); setTimeout(flushOutbox, 300); return; }
      save();
      if (e && e.message === 'Wrong token') return; // retrying cannot help; shown in Settings/Troubleshooting until reconnected
      outboxFails++; clearTimeout(outboxT);
      outboxT = setTimeout(flushOutbox, Math.min(10 * MIN, 5000 * Math.pow(2, outboxFails - 1)));
    });
  }
  var outboxFails = 0, outboxT = null;
  function netMsg(e) {
    var m = (e && e.message) || String(e || 'Error');
    if (e && e.name === 'AbortError') return 'Timed out — Google took too long';
    if (typeof navigator.onLine === 'boolean' && !navigator.onLine) return 'You\'re offline';
    if (/^(Load failed|Failed to fetch|NetworkError)/i.test(m)) return 'Couldn\'t reach Google (network)';
    if (/^HTTP 5\d\d/.test(m)) return 'Google had a hiccup (' + m + ') — try again shortly';
    return m;
  }
  function pendingCount() { return (S.outbox || []).filter(function (x) { return x.kind !== 'backup'; }).length; }
  function pushCustom() { queue('custom', { items: S.custom }, 'custom'); }
  function setDoneRemote(key, v) { if (backendReady()) queue('done', { k: key, v: v ? 1 : 0 }, 'done:' + key); }

  // ---------- import from clipboard ----------
  function decodeSync(text) {
    try { return decodeSyncInner(text); } catch (e) { return Promise.reject(new Error('That sync text looks cut off or damaged. Run the sync button again and copy it fresh.')); }
  }
  function decodeSyncInner(text) {
    text = String(text || '').trim();
    if (text.indexOf('BSJ:') === 0) return Promise.resolve(JSON.parse(text.slice(4)));
    if (text.charAt(0) === '{') return Promise.resolve(JSON.parse(text));
    if (text.indexOf('BS1:') !== 0) return Promise.reject(new Error('That isn\'t Brightside sync data. Run the sync button on Brightspace and tap Copy first.'));
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('This browser can\'t unpack the data. Update iOS.'));
    var bin = atob(text.slice(4)), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text().then(JSON.parse).catch(function () { throw new Error('That sync text looks cut off or damaged. Run the sync button again and copy it fresh.'); });
  }
  function importSnapshot(text) {
    return decodeSync(text).then(function (snap) {
      if (!snap || snap.app !== 'brightside' || !Array.isArray(snap.courses)) throw new Error('Data not recognised');
      var older = S.snapshot && Date.parse(snap.fetchedAt) < Date.parse(S.snapshot.fetchedAt);
      if (acceptSnapshot(snap) === false) throw new Error(older ? 'That sync is older than what Brightside already has' : 'Data not recognised');
      // Pass it on to your Google script too, so email alerts and Google Calendar get the new data
      // even when the sync bookmark itself couldn't reach Google.
      if (backendReady()) queue('snapshot', { data: snap }, 'snapshot');
      save(); checkAlerts(); render();
      toast('Imported ' + snap.courses.length + ' courses ✓' + (backendReady() ? ' · sending to Google' : ''));
      return true;
    });
  }

  // ---------- notifications ----------
  function checkExtraAlerts() {
    var P = S.settings.prefs, now = Date.now();
    if (S.snapshot && !S.demo && P.appStale && now - Date.parse(S.snapshot.fetchedAt) > 4 * DAY && now - (S.staleNudgeAt || 0) > 4 * DAY && !inQuiet()) {
      S.staleNudgeAt = now; save();
      notify('🔄 Your grades are ' + Math.floor((now - Date.parse(S.snapshot.fetchedAt)) / DAY) + ' days old', 'Open Brightspace and tap Brightside Sync to refresh.', 'stale-' + now);
    }
  }
  function checkAlerts() {
    try { checkExtraAlerts(); } catch (e) {}
    var P = S.settings.prefs, leads = { muted: P.muted }, nowS = Date.now(); KIND_KEYS.forEach(function (k) { leads[k] = P.app[k]; });
    // snoozed reminders that are due now
    Object.keys(S.snooze || {}).forEach(function (k) {
      if (S.snooze[k] > nowS || inQuiet()) return;
      delete S.snooze[k]; var it = findItem(k); save();
      if (it && !it.done) notify('⏰ Reminder: ' + it.title, (it.course ? BS.shortCourse(it.course) + ' · ' : '') + 'due ' + rel(BS.itemTime(it)), 'snooze-' + k, true);
    });
    var alerts = BS.dueAlerts(allItems(), Date.now(), S.sentAlerts, leads);
    if (!alerts.length) return;
    alerts.forEach(function (a) { S.sentAlerts[a.id] = Date.now(); });
    // prune old
    Object.keys(S.sentAlerts).forEach(function (k) { if (S.sentAlerts[k] < Date.now() - 60 * DAY) delete S.sentAlerts[k]; });
    save();
    if (inQuiet()) { alerts.forEach(function (a) { delete S.sentAlerts[a.id]; }); save(); return; } // try again after quiet hours
    if (alerts.length > 3) { notify('🔔 ' + alerts.length + ' things due soon', alerts.slice(0, 4).map(function (a) { return a.item.title; }).join(', '), 'batch'); return; }
    alerts.forEach(function (a) {
      var it = a.item, t = BS.itemTime(it);
      notify((it.kind === 'exam' ? '🎓 Exam ' : kindOf(it.kind).icon + ' Due ') + rel(t), it.title + (it.course ? ' · ' + BS.shortCourse(it.course) : '') + '\n' + fmtFull(t), a.id);
    });
  }

  // ---------- appearance ----------
  var ACCENTS = [['', 'Blue'], ['#5856d6', 'Indigo'], ['#af52de', 'Purple'], ['#ff2d55', 'Pink'], ['#ff9500', 'Orange'], ['#34c759', 'Green'], ['#30b0c7', 'Teal']];
  function applyTheme() {
    var r = document.documentElement, t = S.settings.theme || 'auto';
    if (t === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', t);
    if (S.settings.accent) r.style.setProperty('--accent', S.settings.accent); else r.style.removeProperty('--accent');
    var dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    $$('meta[name=theme-color]').forEach(function (m) { m.setAttribute('content', dark ? '#000000' : '#f2f2f7'); m.removeAttribute('media'); });
  }
  applyTheme();
  if (window.matchMedia) try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) {}

  // ---------- routing ----------
  var tab = (location.hash.replace('#', '').split('?')[0]) || 'home';
  var VALID = { home: 1, todo: 1, grades: 1, study: 1, settings: 1 };
  if (!VALID[tab]) tab = 'home';
  var ui = { todoFilter: 'upcoming', showDone: false, openCourse: null };
  function go(t) { tab = t; history.replaceState(null, '', '#' + t); render(); window.scrollTo(0, 0); }
  $$('#tabs button').forEach(function (b) { b.addEventListener('click', function () { go(b.dataset.tab); }); });
  function routeTo(hash) {
    var t = String(hash || '').replace('#', '').split('?')[0];
    if (VALID[t] && t !== tab) { closeSheet(true); tab = t; render(); window.scrollTo(0, 0); }
  }
  window.addEventListener('hashchange', function () { routeTo(location.hash); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.type === 'nav') routeTo(e.data.hash); });

  function render() {
    $$('#tabs button').forEach(function (b) { var on = b.dataset.tab === tab; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    var html = ({ home: viewHome, todo: viewTodo, grades: viewGrades, study: viewStudy, settings: viewSettings })[tab]();
    $('#app').innerHTML = html;
    bind();
  }

  // ---------- shared fragments ----------
  function syncChip(spinning) {
    var snapAt = S.snapshot && Date.parse(S.snapshot.fetchedAt), cls = 'none', txt = 'Not synced';
    if (snapAt) { var age = Date.now() - snapAt; cls = age > 2 * DAY ? 'old' : ''; txt = 'Brightspace ' + rel(snapAt); }
    if (spinning) txt = '<span class="spin">⟳</span> Refreshing…';
    return '<button class="syncchip tap" data-act="syncmenu" id="syncchip"><span class="dot ' + cls + '"></span>' + txt + '</button>';
  }
  function renderSyncChip(sp) { var c = $('#syncchip'); if (c) c.outerHTML = syncChip(sp); var n = $('#syncchip'); if (n) n.addEventListener('click', syncMenu); }
  function itemRow(it, opts) {
    opts = opts || {}; var k = kindOf(it.kind), t = BS.itemTime(it), soon = t && !it.done && t - Date.now() < DAY && t > Date.now();
    var ad = isAllDay(it), when = t ? (opts.noDay ? (ad ? 'All day' : fmtTime(t)) : dayLabel(t) + (ad ? ' · all day' : ', ' + fmtTime(t))) : 'No date';
    var overdue = t && t < Date.now() && !it.done;
    return '<div class="row tap' + (it.done ? ' done' : '') + '" data-item="' + h(it.key) + '" role="button" tabindex="0" aria-label="' + h(kindOf(it.kind).label + ': ' + it.title + (t ? ', ' + (it.done ? 'done' : 'due ' + fmtFull(t)) : '')) + '">' +
      '<button class="check' + (it.done ? ' on' : '') + '" data-check="' + h(it.key) + '" aria-pressed="' + (it.done ? 'true' : 'false') + '" aria-label="' + h((it.done ? 'Mark not done: ' : 'Mark done: ') + it.title) + '">' + (it.done ? '✓' : '') + '</button>' +
      '<div class="kicon" style="background:color-mix(in srgb,' + k.color + ' 16%,transparent)">' + k.icon + '</div>' +
      '<div class="grow"><div class="ttl ell b" style="font-weight:600">' + h(it.title) + '</div>' +
      '<div class="small muted ell">' + (it.course ? '<span class="cdot" style="background:' + courseColor(it.courseId) + '"></span>' : '') + (it.custom ? '✍️ ' : '') + (S.notes[it.key] ? '📝 ' : '') + h(it.course ? BS.shortCourse(it.course) + ' · ' : '') + h(when) + '</div></div>' +
      (it.kind === 'exam' ? '<span class="pill red">Exam</span>' : it.work === 'awaiting' ? '<span class="pill green">Submitted</span>' : (it.work === 'missing' || it.work === 'not') && overdue ? '<span class="pill red">Missing?</span>' : soon ? '<span class="pill orange">' + h(rel(t).replace('in ', '')) + '</span>' : overdue ? '<span class="pill red">Late</span>' : '') +
      '</div>';
  }
  function noData() {
    return '<div class="card pad"><div style="font-size:40px">☀️</div><div class="b" style="font-size:20px;margin:6px 0">Connect Brightspace</div>' +
      '<div class="muted" style="margin-bottom:14px">Brightside reads your grades, due dates and exams from Brightspace. Setup takes about 5 minutes and you only do it once.</div>' +
      '<button class="btn" data-act="setup">Start setup</button><button class="btn sec" data-act="demo">Look around with sample data</button><button class="btn sec" data-act="paste">I already copied a sync</button></div>';
  }

  // ---------- HOME ----------
  function viewHome() {
    var hr = new Date().getHours(), greet = hr < 5 ? 'Up late' : hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    var name = S.snapshot && S.snapshot.user && S.snapshot.user.first;
    var out = '<div class="top"><div><div class="sub">' + h(new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })) + '</div><h1>' + h(greet + (name ? ', ' + name : '')) + '</h1></div>' +
      '<div style="display:flex;gap:8px"><button class="iconbtn tap" data-act="inbox" aria-label="Notifications" style="position:relative">🔔' + (unread() ? '<span style="position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;border-radius:9px;background:var(--red);color:#fff;font-size:11px;font-weight:700;display:grid;place-items:center;padding:0 4px">' + Math.min(99, unread()) + '</span>' : '') + '</button><button class="iconbtn tap" data-act="refresh" aria-label="Refresh">⟳</button></div></div>';
    if (S.timer) out += '<button class="banner info tap" style="width:100%;text-align:left" data-act="focus"><span>⏱</span><div><b>Focus: ' + (S.timer.paused != null ? 'paused' : fmtClock(timerLeft()) + ' left') + '</b>' + (S.timer.label ? ' · ' + h(S.timer.label) : '') + '</div></button>';
    out += '<div style="margin:-4px 0 14px">' + syncChip(fetching) + (pendingCount() ? ' <span class="syncchip">⏳ ' + pendingCount() + ' change' + (pendingCount() > 1 ? 's' : '') + ' waiting for Google</span>' : '') + '</div>';
    if (backendReady() && S.backendInfo && S.backendInfo.backend && S.backendInfo.backend < BACKEND_EXPECTED) out += '<a href="#" class="banner tap" style="color:inherit" data-act="backend"><span>⬆️</span><div><b>Update your Google backend</b> to get the newest features (notification choices, announcement emails…). Takes 1 minute — tap.</div></a>';
    if (S.demo) out += '<div class="banner info"><span>🧪</span><div style="flex:1">You\'re looking at <b>sample data</b>. <a href="#" data-act="setup">Set up</a> to see your real classes.</div><button class="small b" style="color:var(--accent)" data-act="demo">Turn off</button></div>';
    if (typeof navigator.onLine === 'boolean' && !navigator.onLine) out += '<div class="banner info"><span>📴</span><div>You\'re offline — showing what was saved.</div></div>';
    else if (backendReady() && (S.lastFetchError === 'Wrong token' || S.outboxError === 'Wrong token')) out += '<div class="banner"><span>🔑</span><div><b>Google won\'t accept this phone\'s key.</b> Your script was probably replaced. Open Settings → Google backend to reconnect — nothing on this phone is lost.</div></div>';
    else if (pendingCount() && (S.outbox[0] || {}).at < Date.now() - HOUR && S.outboxError) out += '<div class="banner"><span>⏳</span><div style="flex:1"><b>' + pendingCount() + ' change' + (pendingCount() > 1 ? 's haven\'t' : ' hasn\'t') + ' reached Google yet</b><div class="small muted">' + h(S.outboxError) + '</div></div><button class="pill blue tap" data-act="retrysend">Retry</button></div>';
    else if (S.lastFetchError && backendReady()) out += '<div class="banner"><span>⚠️</span><div>Google backend: ' + h(S.lastFetchError) + '. Showing saved data.</div></div>';
    if (!S.snapshot && !S.ics) return out + noData();
    if (S.snapshot && !S.demo && Date.now() - Date.parse(S.snapshot.fetchedAt) > 20 * HOUR && Date.now() - Date.parse(S.snapshot.fetchedAt) <= 3 * DAY) out += '<div class="banner info"><span>🔄</span><div style="flex:1">Grades last synced ' + h(ago(S.snapshot.fetchedAt)) + '. Open Brightspace and tap your <b>Brightside Sync</b> bookmark. <a href="#" data-act="bookmarklet">Bookmark not working?</a></div></div>';
    if (S.snapshot && Date.now() - Date.parse(S.snapshot.fetchedAt) > 3 * DAY) out += '<a class="banner info tap" style="color:inherit" href="' + h(safeUrl((S.snapshot.host || 'https://courses.maine.edu') + '/d2l/home')) + '" target="_blank" rel="noopener"><span>ℹ️</span><div>Grades were last synced ' + h(ago(S.snapshot.fetchedAt)) + '. <b>Tap to open Brightspace</b>, then use your <b>Brightside Sync</b> bookmark.</div></a>';
    var items = allItems(), now = Date.now(), sec = {};
    var exams = items.filter(function (i) { var t = BS.itemTime(i); return i.kind === 'exam' && !i.done && t && t > now; });
    if (exams.length) {
      var e = exams[0], t = BS.itemTime(e), days = Math.floor((t - now) / DAY), hrs = Math.floor((t - now) / HOUR);
      sec.exam = '<div class="card hero tap' + (days > 7 ? ' calm' : '') + '" data-item="' + h(e.key) + '"><div class="lbl">Next exam' + (exams.length > 1 ? ' · ' + exams.length + ' coming up' : '') + '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px"><div style="min-width:0"><div class="big">' + h(e.title) + '</div><div style="opacity:.9">' + h(e.course ? BS.shortCourse(e.course) + ' · ' : '') + h(whenFull(e)) + '</div></div>' +
        '<div style="text-align:right;flex:none"><div class="cd">' + (days >= 1 ? days : hrs) + '</div><div style="opacity:.9;font-size:13px">' + (days >= 1 ? (days === 1 ? 'day' : 'days') : (hrs === 1 ? 'hour' : 'hours')) + '</div></div></div>' +
        '<div class="btns"><button data-act="gostudy">📚 Study plan</button><button data-prep="' + h(e.key) + '">✅ Prep' + (S.prep[e.key] ? ' ' + S.prep[e.key].items.filter(function (x) { return x.d; }).length + '/' + S.prep[e.key].items.length : '') + '</button>' + (exams[1] ? '<button data-act="goexams">All exams</button>' : '') + '</div></div>';
    }
    var sem = semester();
    if (sem) sec.semester = '<div class="card pad" style="padding:12px 16px"><div style="display:flex;justify-content:space-between;font-size:14px"><span class="b">Week ' + Math.min(sem.week, sem.weeks) + ' of ' + sem.weeks + '</span><span class="muted">' + (sem.daysLeft ? sem.daysLeft + ' day' + (sem.daysLeft === 1 ? '' : 's') + ' left in the term' : 'Term wrapping up') + '</span></div><div class="bar" style="height:8px"><i style="width:' + Math.round(sem.frac * 100) + '%;background:linear-gradient(90deg,var(--accent),var(--purple))"></i></div></div>';
    sec.today = todayCard(items);
    var g = gpaInfo();
    if (g.gpa != null) {
      var frac = Math.min(1, g.gpa / 4), C = 2 * Math.PI * 36;
      sec.gpa = '<div class="card gpa tap" data-act="gogrades"><div class="ring"><svg width="84" height="84"><circle cx="42" cy="42" r="36" stroke="var(--card2)" stroke-width="9" fill="none"/><circle cx="42" cy="42" r="36" stroke="' + (g.gpa >= 3.5 ? 'var(--green)' : g.gpa >= 3 ? 'var(--accent)' : g.gpa >= 2 ? 'var(--orange)' : 'var(--red)') + '" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="' + (C * frac).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg><b>' + g.gpa.toFixed(2) + '</b></div>' +
        '<div class="grow"><div class="b" style="font-size:18px">Estimated term GPA</div><div class="muted small">' + g.used + ' class' + (g.used === 1 ? '' : 'es') + ' · ' + g.credits + ' credits' + (g.cumulative != null && g.cumulative !== g.gpa ? ' · cumulative ≈ ' + g.cumulative.toFixed(2) : '') + '</div><div class="muted tiny" style="margin-top:4px">Based on current Brightspace grades</div></div><span class="chev">›</span></div>';
    }
    var gnews = (S.gradeNews || []).filter(function (g) { return now - g.at < 3 * DAY && !S.dismissed['g:' + g.courseId + ':' + g.id + ':' + g.at]; });
    if (gnews.length) sec.grades = '<div class="h2">New grades <button data-act="dismissgrades">Clear</button></div><div class="card">' + gnews.slice(0, 5).map(function (g) {
      var col = letterColor((BS.letterFor(g.pct) || {}).letter);
      return '<div class="row tap" data-course="' + h(g.courseId) + '"><div class="kicon" style="background:color-mix(in srgb,' + col + ' 16%,transparent)">📊</div><div class="grow"><div class="b ell">' + h(g.name) + '</div><div class="small muted ell">' + h(BS.shortCourse(g.course)) + (g.changed ? ' · updated' : '') + ' · ' + h(rel(g.at)) + '</div></div><div class="b" style="color:' + col + '">' + (g.num != null && g.den ? BS.round(g.num, 2) + '/' + BS.round(g.den, 2) : h(g.display)) + '</div></div>';
    }).join('') + '</div>';
    var miss = missingList();
    if (miss.length) sec.missing = '<div class="h2">Missing work? <button data-act="dismissmissing">Hide</button></div><div class="card">' + miss.slice(0, 6).map(function (m) {
      return '<div class="row tap" data-miss="' + h(m.key) + '"><div class="kicon" style="background:color-mix(in srgb,var(--red) 14%,transparent)">⚠️</div><div class="grow"><div class="b ell">' + h(m.title) + '</div><div class="small muted ell"><span class="cdot" style="background:' + courseColor(m.courseId) + '"></span>' + h(BS.shortCourse(m.course)) + ' · ' + h(new Date(Date.parse(m.due)).toLocaleDateString([], { month: 'short', day: 'numeric' })) + (m.points ? ' · ' + m.points + ' pts' : '') + '</div></div><span class="pill red">' + (m.state === 'missing' ? '0 pts' : 'Not in') + '</span></div>';
    }).join('') + '</div><div class="tiny muted" style="margin:-8px 6px 6px">Nothing was uploaded for these on Brightspace. If you handed them in another way, ask your instructor (tap one to email).</div>';
    var late = items.filter(function (i) { var t = BS.itemTime(i); return !i.done && t && !(isAllDay(i) && startOfDay(t) === startOfDay(now)) && t < now - 30 * MIN && t > now - 7 * DAY && i.kind !== 'event' && !S.dismissed['late:' + i.key]; });
    if (late.length) sec.late = '<div class="h2">Past due — done? <button data-act="dismisslate">Hide</button></div><div class="card">' + late.slice(0, 5).map(function (i) { return itemRow(i); }).join('') + '</div><div class="tiny muted" style="margin:-8px 6px 6px">Brightspace doesn\'t always mark things as submitted. Tick them off so they stop showing.</div>';
    var horizon = now + (S.settings.homeDays || 7) * DAY;
    var due = items.filter(function (i) { var t = BS.itemTime(i); return !i.done && t && t > now - 12 * HOUR && t < horizon; });
    sec.todo = '<div class="h2">To-do this week <a href="#todo" data-act="gotodo">See all</a></div>';
    if (due.length) sec.todo += '<div class="card">' + due.slice(0, 8).map(function (i) { return itemRow(i); }).join('') + (due.length > 8 ? '<div class="row plain tap" data-act="gotodo"><div class="grow muted">+' + (due.length - 8) + ' more</div><span class="chev">›</span></div>' : '') + '</div>';
    else sec.todo += '<div class="card empty"><div class="e">🎉</div>Nothing due in the next ' + (S.settings.homeDays || 7) + ' days.</div>';
    var cs = courseList().filter(function (c) { return !c.hidden; });
    if (cs.length) {
      sec.classes = '<div class="h2">Classes <a href="#grades" data-act="gogrades">Grades</a></div><div class="grid">' + cs.map(function (c) {
        var col = letterColor(c.letter), nxt = items.filter(function (i) { var t = BS.itemTime(i); return i.courseId === c.id && !i.done && t && t > now; })[0];
        return '<button class="tile tap" data-course="' + h(c.id) + '" aria-label="' + h(c.name + ', ' + (c.pct != null ? BS.round(c.pct, 1) + ' percent, ' + c.letter : 'no grade yet')) + '"><div class="code ell" style="width:100%"><span class="cdot" style="background:' + courseColor(c.id) + '"></span>' + h(c.short) + '</div>' +
          '<div><span class="pct" style="color:' + col + '">' + (c.pct != null ? Math.floor(c.pct) + '%' : '—') + '</span>' + (c.letter && c.pct != null ? '<span class="let" style="color:' + col + '">' + h(c.letter) + '</span>' : '') +
          '<div class="bar"><i style="width:' + Math.max(0, Math.min(100, c.pct || 0)) + '%;background:' + col + '"></i></div></div>' +
          '<div class="tiny muted ell" style="width:100%">' + (nxt ? 'Next: ' + h(nxt.title) : 'Nothing upcoming') + '</div></button>';
      }).join('') + '</div>';
    }
    var news = ((S.snapshot && S.snapshot.news) || []).filter(function (n) { return !S.settings.hidden[n.courseId]; }).slice(0, 4);
    if (news.length) sec.news = '<div class="h2">Announcements</div><div class="card">' + news.map(function (n, idx) {
      return '<div class="row plain tap" data-news="' + idx + '"><div class="grow"><div class="b ell">' + h(n.title) + '</div><div class="small muted ell">' + h(BS.shortCourse(n.course)) + (n.date ? ' · ' + h(ago(n.date)) : '') + '</div></div><span class="chev">›</span></div>';
    }).join('') + '</div>';
    homeOrder().forEach(function (k) { if (!S.settings.homeHidden[k] && sec[k]) out += sec[k]; });
    return out + '<div class="center" style="margin:18px 0 6px;display:flex;gap:18px;justify-content:center"><button class="small muted tap" data-act="review">📈 Week in review</button><button class="small muted tap" data-act="homeedit">✏️ Customize Home</button></div>';
  }

  var HOME_SECTIONS = [['missing', '⚠️ Missing work'], ['exam', '🎓 Next exam'], ['semester', '📆 Semester progress'], ['today', '🕒 Today'], ['gpa', '📊 GPA'], ['grades', '🆕 New grades'], ['late', '⏰ Past due'], ['todo', '✅ To-do this week'], ['classes', '🏫 Classes'], ['news', '📣 Announcements']];
  function homeOrder() {
    var o = (S.settings.homeOrder || []).filter(function (k) { return HOME_SECTIONS.some(function (x) { return x[0] === k; }); });
    HOME_SECTIONS.forEach(function (x) { if (o.indexOf(x[0]) < 0) o.push(x[0]); });
    return o;
  }
  function homeEditSheet() {
    var order = homeOrder(), names = {}; HOME_SECTIONS.forEach(function (x) { names[x[0]] = x[1]; });
    var html = '<h3>Customize Home</h3><div class="muted small">Turn sections on or off and move them up or down.</div><div class="card" style="margin-top:12px">' +
      order.map(function (k, i) { return '<div class="row plain"><div class="grow b">' + names[k] + '</div><button class="pill tap" data-mv="' + i + ':-1" aria-label="Move up"' + (i ? '' : ' disabled style="opacity:.3"') + '>▲</button><button class="pill tap" data-mv="' + i + ':1" aria-label="Move down"' + (i < order.length - 1 ? '' : ' disabled style="opacity:.3"') + '>▼</button><label class="switch"><input type="checkbox" data-hs="' + k + '"' + (S.settings.homeHidden[k] ? '' : ' checked') + '><i></i></label></div>'; }).join('') +
      '</div><button class="btn sec" data-x="reset">Reset to default</button>';
    openSheet(html, function (sh) {
      $$('[data-mv]', sh).forEach(function (b) { b.addEventListener('click', function () { var p = b.dataset.mv.split(':'), i = +p[0], j = i + +p[1]; if (j < 0 || j >= order.length) return; var x = order[i]; order[i] = order[j]; order[j] = x; S.settings.homeOrder = order; save(); render(); homeEditSheet(); }); });
      $$('[data-hs]', sh).forEach(function (el) { el.addEventListener('change', function () { if (el.checked) delete S.settings.homeHidden[el.dataset.hs]; else S.settings.homeHidden[el.dataset.hs] = true; save(); render(); }); });
      $('[data-x="reset"]', sh).addEventListener('click', function () { S.settings.homeOrder = []; S.settings.homeHidden = {}; save(); render(); homeEditSheet(); });
    });
  }

  function todayCard(items) {
    var now = Date.now(), end = startOfDay(now) + DAY, rows = [];
    (S.busy || []).forEach(function (b) { var s = Date.parse(b.s), e = Date.parse(b.e); if (e > now && s < end) rows.push({ s: s, e: e, t: b.t || 'Busy', c: b.c, type: 'busy' }); });
    (S.studyEvents || []).forEach(function (b) { var s = Date.parse(b.s), e = Date.parse(b.e); if (e > now && s < end && !rows.some(function (r) { return r.s === s && r.t === b.t; })) rows.push({ s: s, e: e, t: b.t, type: 'study' }); });
    items.forEach(function (i) { var t = BS.itemTime(i); if (!i.done && t && t > now && t < end) rows.push({ s: t, t: i.title, sub: BS.shortCourse(i.course || ''), type: i.kind === 'exam' ? 'exam' : 'due', key: i.key }); });
    if (!rows.length) return '';
    rows.sort(function (a, b) { return a.s - b.s; });
    var icon = { busy: '🗓️', study: '📚', exam: '🎓', due: '⏰' };
    return '<div class="h2">Today</div><div class="card" style="padding:6px 0">' + rows.slice(0, 8).map(function (r) {
      var now2 = r.s <= now && r.e > now;
      return '<div class="row plain' + (r.key ? ' tap" data-item="' + h(r.key) : '') + '" style="min-height:44px;padding:8px 16px"><div style="width:62px;flex:none;font-size:14px;font-weight:600;color:' + (now2 ? 'var(--green)' : 'var(--sub)') + '">' + (now2 ? 'Now' : h(fmtTime(r.s))) + '</div><div class="grow"><div class="ell" style="font-weight:' + (r.type === 'busy' ? 400 : 600) + '">' + icon[r.type] + ' ' + h(r.t) + '</div>' + (r.e ? '<div class="tiny muted">until ' + h(fmtTime(r.e)) + (r.c ? ' · ' + h(r.c) : '') + '</div>' : r.sub ? '<div class="tiny muted">' + (r.type === 'exam' ? 'Exam · ' : 'Due · ') + h(r.sub) + '</div>' : '') + '</div></div>';
    }).join('') + '</div>';
  }

  // ---------- TO-DO ----------
  function viewTodo() {
    var out = '<div class="top"><div><h1>To-Do</h1></div><div style="display:flex;gap:8px"><button class="iconbtn tap" data-act="exportics" aria-label="Export to calendar">📅</button><button class="iconbtn tap" data-act="additem" aria-label="Add your own item" style="font-size:24px;color:var(--accent)">＋</button></div></div>';
    if (!S.snapshot && !S.ics && !(S.custom || []).length) return out + noData();
    var f = ui.todoFilter, now = Date.now(), q = (ui.q || '').toLowerCase().trim();
    var wl = BS.workload(allItems(), now, 14), maxc = Math.max.apply(null, wl.map(function (d) { return d.count; }).concat([1]));
    out += '<div class="card" style="padding:12px 12px 8px"><div class="tiny muted b" style="margin:0 2px 6px">NEXT 2 WEEKS</div><div style="display:flex;align-items:flex-end;gap:4px;height:54px">' + wl.map(function (d) {
      var hgt = d.count ? 8 + d.count / maxc * 40 : 3;
      return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:3px" title="' + h(fmtDay(d.ms)) + ': ' + d.count + '"><div style="font-size:10px;color:var(--sub);height:12px">' + (d.count || '') + '</div><div style="width:100%;max-width:18px;height:' + hgt + 'px;border-radius:4px;background:' + (d.exams ? 'var(--red)' : d.count >= 3 ? 'var(--orange)' : d.count ? 'var(--accent)' : 'var(--card2)') + '"></div></div>';
    }).join('') + '</div><div style="display:flex;gap:4px;margin-top:4px">' + wl.map(function (d, i) { return '<div style="flex:1;text-align:center;font-size:10px;color:' + (i === 0 ? 'var(--accent)' : 'var(--sub)') + ';font-weight:' + (i === 0 ? 700 : 500) + '">' + h(new Date(d.ms).toLocaleDateString([], { weekday: 'narrow' })) + '</div>'; }).join('') + '</div></div>';
    out += '<div class="field" style="padding:0 0 10px"><input id="todoSearch" type="search" placeholder="🔍 Search assignments, classes…" value="' + h(ui.q || '') + '" autocomplete="off"></div>';
    var filters = [['upcoming', 'Upcoming'], ['exam', 'Exams'], ['assignment', 'Assignments'], ['quiz', 'Quizzes'], ['discussion', 'Discussions'], ['past', 'Past']];
    out += '<div class="seg">' + filters.map(function (x) { return '<button data-filter="' + x[0] + '" class="' + (f === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    var items = allItems().filter(function (i) {
      var t = BS.itemTime(i);
      if (q && (i.title + ' ' + (i.course || '') + ' ' + (S.notes[i.key] || '')).toLowerCase().indexOf(q) < 0) return false;
      if (f === 'past') return t && t < now - 12 * HOUR;
      if (!t || t < now - 12 * HOUR) return false;
      if (!ui.showDone && i.done) return false;
      if (f === 'upcoming') return true;
      if (f === 'assignment') return i.kind === 'assignment' || i.kind === 'task';
      return i.kind === f;
    });
    if (f === 'past') items.reverse();
    var total = items.length, limit = ui.todoLimit || 120; items = items.slice(0, limit);
    var notime = f === 'upcoming' ? allItems().filter(function (i) { return BS.itemTime(i) == null && !i.done && i.kind !== 'event'; }) : [];
    if (!items.length && !notime.length) out += '<div class="card empty"><div class="e">' + (f === 'exam' ? '🎓' : '✨') + '</div>' + (f === 'past' ? 'Nothing in the past two weeks.' : 'All clear here.') + '</div>';
    var lastDay = null, buf = '';
    items.forEach(function (i) {
      var t = BS.itemTime(i), d = startOfDay(t);
      if (d !== lastDay) { if (buf) out += buf + '</div>'; out += '<div class="dayhdr">' + h(dayLabel(t)) + (Math.abs(d - startOfDay(now)) > 6 * DAY ? '' : ' · ' + h(fmtDay(t).split(', ').pop())) + '</div>'; buf = '<div class="card">'; lastDay = d; }
      buf += itemRow(i, { noDay: true });
    });
    if (buf) out += buf + '</div>';
    if (total > limit) out += '<button class="btn sec" data-act="more">Show more (' + (total - limit) + ' left)</button>';
    if (notime.length) out += '<div class="dayhdr">No due date</div><div class="card">' + notime.map(function (i) { return itemRow(i); }).join('') + '</div>';
    if (f !== 'past') out += '<div style="margin:16px 4px" class="small"><label style="display:flex;align-items:center;gap:10px"><span class="switch"><input type="checkbox" data-act="showdone"' + (ui.showDone ? ' checked' : '') + '><i></i></span> Show completed</label></div>';
    return out;
  }

  // ---------- GRADES ----------
  function viewGrades() {
    var out = '<div class="top"><div><h1>Grades</h1></div><div style="display:flex;gap:8px"><button class="iconbtn tap" data-act="sharegrades" aria-label="Share grades">⇪</button><button class="iconbtn tap" data-act="refresh" aria-label="Refresh">⟳</button></div></div>';
    if (!S.snapshot) return out + noData();
    var g = gpaInfo();
    out += '<div class="card pad"><div style="display:flex;justify-content:space-between;align-items:center"><div><div class="muted small b">ESTIMATED TERM GPA</div><div style="font-size:44px;font-weight:800;letter-spacing:-1px">' + (g.gpa != null ? g.gpa.toFixed(2) : '—') + '</div></div>' +
      '<div style="text-align:right"><div class="muted small">' + g.credits + ' credits</div>' + (g.cumulative != null && S.settings.priorCredits ? '<div class="b">Cumulative ≈ ' + g.cumulative.toFixed(2) + '</div>' : '<button class="small" style="color:var(--accent)" data-act="gpaset">Add past GPA</button>') + '</div></div>' +
      '<div class="muted tiny" style="margin-top:6px">Each class uses its syllabus scale when found (otherwise UMaine\'s A = 93+, A- = 90…). Tap a class for details, goals and what-ifs.</div>' +
      '<div class="inl" style="margin-top:12px"><button class="btn sec" style="padding:10px;font-size:15px" data-act="gpaplan">🧮 GPA planner</button><button class="btn sec" style="padding:10px;font-size:15px;margin-top:0" data-act="csv">⬇️ Export CSV</button></div></div>';
    var cs = courseList();
    cs.forEach(function (c) {
      var col = letterColor(c.letter), groups = gradeGroups(c).filter(function (G) { return G.key !== 'grad' && G.key !== 'bonus' && G.pct != null; }), gs = goalStatus(c);
      out += '<div class="card tap gcard" data-course="' + h(c.id) + '"' + (c.hidden ? ' style="opacity:.55"' : '') + '>' +
        '<div class="gtop"><div class="gname"><div class="gcode"><span class="cdot" style="background:' + courseColor(c.id) + '"></span>' + h(c.short) + ' · ' + c.credits + ' cr' + (c.hidden ? ' · hidden' : '') + '</div><div class="gtitle">' + h(c.name) + '</div></div>' +
        '<div class="gscore" style="color:' + col + '"><div class="gpct">' + (c.pct != null ? BS.round(c.pct, 1) + '%' : '—') + '</div><div class="glet">' + h(c.pct != null || c.letterFrom !== 'scale' ? c.letter || '' : '') + '</div></div></div>' +
        '<div class="bar" style="margin:8px 0 0"><i style="width:' + Math.max(0, Math.min(100, c.pct || 0)) + '%;background:' + col + '"></i></div>' +
        (groups.length ? '<div class="gchips">' + groups.map(function (G) { var gc = letterColor((BS.letterFor(G.pct, c.scale) || {}).letter); return '<span class="gchip"><span>' + G.icon + ' ' + h(G.label.split(' ')[0]) + '</span><b style="color:' + gc + '">' + Math.round(G.pct) + '%</b></span>'; }).join('') + '</div>' : '<div class="tiny muted" style="margin-top:8px">' + (c.pct != null ? 'Overall grade from Brightspace — no item scores posted' : 'No grades posted yet') + '</div>') +
        (c.notStudent ? '<div class="tiny muted" style="margin-top:6px">Not counted in GPA (' + h(c.role) + ')</div>' : '') +
        (gs ? '<div class="tiny" style="margin-top:6px;color:' + (gs.on ? 'var(--green)' : 'var(--orange)') + '">🎯 ' + h(gs.goal) + ' — ' + h(gs.text) + '</div>' : '') +
        '</div>';
    });
    if (!cs.length) out += '<div class="card empty">No courses in the last sync.</div>';
    return out;
  }

  // ---------- STUDY ----------
  function studyPlan() {
    if (memo.plan && memo.rev === rev) return memo.plan;
    var st = S.settings.study;
    // skipped suggestions count as busy so the planner finds a different time
    var skipped = Object.keys(S.dismissed || {}).filter(function (k) { return k.indexOf('skip:') === 0; }).map(function (k) { var p = k.split('|'); return { s: p[1], e: p[2] }; });
    var added = S.studyEvents.map(function (e) { return { s: e.s, e: e.e }; });
    memo.rev = rev;
    return (memo.plan = BS.planStudy(allItems(), S.busy.concat(added, skipped), {
      dayStart: +st.dayStart, dayEnd: +st.dayEnd, blockMin: +st.blockMin, daysBefore: +st.daysBefore, prefer: st.prefer, includeAssignments: !!st.includeAssignments
    }));
  }
  function viewStudy() {
    var out = '<div class="top"><div><h1>Study</h1><div class="sub">Suggested times before your exams</div></div><div style="display:flex;gap:8px"><button class="iconbtn tap" data-act="focus" aria-label="Focus timer">⏱</button><button class="iconbtn tap" data-act="studyset" aria-label="Study settings">⚙︎</button></div></div>';
    if (!S.snapshot && !S.ics) return out + noData();
    if (!backendReady()) out += '<div class="banner info"><span>💡</span><div>Connect the Google backend in Settings so suggestions skip your classes, work shifts and other events. Right now it only knows your study hours (' + hr12(S.settings.study.dayStart) + '–' + hr12(S.settings.study.dayEnd) + ').</div></div>';
    var plan = studyPlan(), now = Date.now();
    var exams = allItems().filter(function (i) { var t = BS.itemTime(i); return i.kind === 'exam' && !i.done && t && t > now; });
    if (!exams.length) out += '<div class="card empty"><div class="e">🎓</div>No upcoming exams found.<div class="small" style="margin-top:6px">Exams are spotted from quiz and calendar names (Exam, Midterm, Final, Test). Mark anything else as an exam from its detail page.</div></div>';
    else {
      out += '<div class="h2">Upcoming exams</div><div class="card">' + exams.slice(0, 8).map(function (e) {
        var n = plan.blocks.filter(function (b) { return b.itemKey === e.key; }).length, added = plan.blocks.filter(function (b) { return b.itemKey === e.key && S.added[b.id]; }).length, studied = plan.blocks.filter(function (b) { return b.itemKey === e.key && S.studyDone[b.id]; }).length;
        return '<div class="row tap" data-item="' + h(e.key) + '"><div class="kicon" style="background:color-mix(in srgb,var(--red) 16%,transparent)">🎓</div><div class="grow"><div class="b ell">' + h(e.title) + '</div><div class="small muted ell">' + h(e.course ? BS.shortCourse(e.course) + ' · ' : '') + h(fmtDay(BS.itemTime(e))) + ' · ' + h(rel(BS.itemTime(e))) + '</div></div><span class="pill ' + (added ? 'green' : 'blue') + '">' + (studied ? studied + '/' + n + ' studied' : added ? added + '/' + n + ' added' : n + ' blocks') + '</span></div>';
      }).join('') + '</div>';
    }
    var finals = allItems().filter(function (i) { var t = BS.itemTime(i); return i.kind === 'exam' && !i.done && t && t > now && t < now + 21 * DAY && /final/i.test(i.title); });
    if (finals.length) {
      var clist = courseList();
      out += '<div class="h2">Finals</div><div class="card">' + finals.map(function (e) {
        var c = clist.filter(function (x) { return x.id === e.courseId; })[0], line = '';
        if (c && c.pct != null) {
          var cur = BS.letterFor(c.pct, c.scale) || {}, idx = c.scale.map(function (x) { return x[0]; }).indexOf(cur.letter), next = idx > 0 ? c.scale[idx - 1] : null;
          var fl = (c.source === 'points') ? BS.finishLine(Object.assign({}, c, { name: c.fullName }), courseTotal(c), {}) : null, rg = gradeRange(c);
          if (fl && fl.unaccounted > 0) fl.maxPct = BS.round(fl.maxPct + fl.unaccounted / fl.possible * 100, 2);
          line = 'Now ' + BS.round(c.pct, 1) + '% ' + (cur.letter || '');
          if (fl) line += ' · best possible ' + fl.maxPct + '% ' + ((BS.letterFor(fl.maxPct, c.scale) || {}).letter || '');
          else if (rg && next) { var nd = BS.neededScore(c.pct, next[1], 100 - rg.done); if (nd != null) line += ' · ' + (nd <= 100 ? 'need ' + Math.max(0, nd) + '% on the rest for ' + next[0] : next[0] + ' out of reach'); }
        }
        return '<div class="row tap" data-item="' + h(e.key) + '"><span class="cdot" style="background:' + courseColor(e.courseId) + '"></span><div class="grow"><div class="b ell">' + h(e.title) + '</div><div class="small muted ell">' + h(BS.shortCourse(e.course || '')) + ' · ' + h(isAllDay(e) ? fmtDay(BS.itemTime(e)) : fmtDay(BS.itemTime(e)) + ', ' + fmtTime(BS.itemTime(e))) + '</div>' + (line ? '<div class="tiny" style="color:var(--accent)">' + h(line) + '</div>' : '') + '</div><span class="pill red">' + h(rel(BS.itemTime(e)).replace('in ', '')) + '</span></div>';
      }).join('') + '</div>';
    }
    plan.warnings.forEach(function (w) { out += '<div class="banner"><span>⏰</span><div>Only found ' + w.got + ' of ' + w.wanted + ' study blocks for <b>' + h(w.title) + '</b>' + (w.days.length ? ' — ' + w.days.map(function (d) { return fmtDay(d); }).join(', ') + ' look full' : '') + '. Try widening your study hours.</div></div>'; });
    if (plan.blocks.length) {
      var notAdded = plan.blocks.filter(function (b) { return !S.added[b.id]; });
      out += '<div class="h2">Suggested blocks ' + (notAdded.length ? '<button data-act="addall">Add all (' + notAdded.length + ')</button>' : '') + '</div>';
      var last = null, buf = '';
      plan.blocks.forEach(function (b) {
        var s = Date.parse(b.start), e = Date.parse(b.end), d = startOfDay(s);
        if (d !== last) { if (buf) out += buf + '</div>'; out += '<div class="dayhdr">' + h(dayLabel(s)) + (dayLabel(s) === fmtDay(s) ? '' : ' · ' + h(fmtDay(s))) + '</div>'; buf = '<div class="card">'; last = d; }
        var isAdded = !!S.added[b.id];
        buf += '<div class="row plain"><div class="grow"><div class="b">' + h(fmtTime(s)) + ' – ' + h(fmtTime(e)) + ' <span class="muted small">(' + Math.round((e - s) / MIN) + ' min)</span></div><div class="small ell">' + h(b.examTitle) + (b.course ? ' · ' + h(BS.shortCourse(b.course)) : '') + '</div><div class="tiny muted">' + h(b.focus) + (b.daysOut ? ' · ' + b.daysOut + ' day' + (b.daysOut > 1 ? 's' : '') + ' before' : ' · exam day') + '</div></div>' +
          '<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end;flex:none"><button class="pill ' + (isAdded ? 'green' : 'blue') + ' tap" style="padding:7px 12px;font-size:14px" data-addblock="' + h(b.id) + '" aria-label="' + (isAdded ? 'Remove from calendar' : 'Add to calendar') + '">' + (isAdded ? '✓ Added' : '+ Calendar') + '</button>' +
          '<button class="pill tap" data-focus="' + h(b.id) + '">▶ Focus</button>' +
          (isAdded ? (Date.parse(b.start) < Date.now() ? '<button class="pill tap' + (S.studyDone[b.id] ? ' green' : '') + '" data-studydone="' + h(b.id) + '">' + (S.studyDone[b.id] ? '✓ Studied' : 'Did it?') + '</button>' : '') : '<button class="pill tap" data-skip="' + h(b.id) + '" aria-label="Find another time">↻ Other time</button>') + '</div></div>';
      });
      if (buf) out += buf + '</div>';
    }
    if (backendReady() && S.busy) {
      var free = BS.freeByDay(S.busy.concat(S.studyEvents.map(function (e) { return { s: e.s, e: e.e }; })), { dayStart: +S.settings.study.dayStart, dayEnd: +S.settings.study.dayEnd, days: 7 });
      var span = (S.settings.study.dayEnd - S.settings.study.dayStart) * 60;
      out += '<div class="h2">Free time this week</div><div class="card" style="padding:8px 0">' + free.map(function (f) {
        var d = new Date(f.day + 'T12:00:00');
        return '<div class="freebar"><span class="d">' + h(d.toLocaleDateString([], { weekday: 'short' })) + '</span><span class="t"><i style="width:' + Math.max(0, Math.min(100, f.freeMin / span * 100)) + '%"></i></span><span class="v">' + (f.freeMin >= 60 ? (f.freeMin / 60).toFixed(1) + ' h' : f.freeMin + ' m') + '</span></div>';
      }).join('') + '</div>';
    }
    return out;
  }

  // ---------- SETTINGS ----------
  function viewSettings() {
    var st = S.settings, out = '<div class="top"><div><h1>Settings</h1></div></div>';
    out += '<div class="h2">Connect</div><div class="card">' +
      rowBtn('🧭', 'Setup guide', 'Step by step, about 5 minutes', 'setup') +
      rowBtn('🔖', 'Brightspace sync button', 'Copy the bookmark that pulls your data', 'bookmarklet') +
      rowBtn('📋', 'Paste a sync', 'If you used “Copy for Brightside”', 'paste') +
      rowBtn('☁️', 'Google backend', backendReady() ? 'Connected' + (S.lastFetch ? ' · checked ' + rel(S.lastFetch) : '') + (S.lastFetchError ? ' · ⚠️ ' + S.lastFetchError : '') : 'Not connected — calendar, reminders, free time', 'backend') +
      '</div>';
    out += '<div class="h2">Calendar & alerts</div><div class="card">' +
      rowBtn('📅', 'Export deadlines (.ics)', 'Adds everything to Apple or Google Calendar with alerts', 'exportics') +
      rowBtn('🔔', 'Notifications & emails', 'Choose which alerts, calendar reminders and emails you get', 'notifs') +
      '<div class="row plain"><div class="grow"><div class="b">In-app alerts</div><div class="small muted">While Brightside is open or reopened. For alerts when it’s closed, use the Google backend (calendar reminders + email).</div></div><label class="switch"><input type="checkbox" data-act="notify"' + (st.notify ? ' checked' : '') + '><i></i></label></div>' +
      '</div>';
    out += '<div class="h2">Grades</div><div class="card">' +
      '<div class="field"><label>Past cumulative GPA (before this term)</label><div class="inl"><input inputmode="decimal" placeholder="e.g. 3.40" data-set="priorGpa" value="' + h(st.priorGpa) + '"><input inputmode="numeric" placeholder="credits earned" data-set="priorCredits" value="' + h(st.priorCredits) + '"></div></div>' +
      '<div class="field"><label>Home screen shows to-dos for the next</label><select data-set="homeDays">' + [3, 7, 14].map(function (d) { return '<option value="' + d + '"' + (+st.homeDays === d ? ' selected' : '') + '>' + d + ' days</option>'; }).join('') + '</select></div>' +
      '</div>';
    out += '<div class="h2">Appearance</div><div class="card"><div class="field"><label>Theme</label><div class="seg" style="margin:0">' + [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']].map(function (x) { return '<button data-theme-set="' + x[0] + '" class="' + ((st.theme || 'auto') === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label>Accent color</label><div style="display:flex;gap:10px;flex-wrap:wrap">' + ACCENTS.map(function (x) { return '<button class="swatch' + ((st.accent || '') === x[0] ? ' on' : '') + '" style="background:' + (x[0] || '#007aff') + '" data-accent="' + x[0] + '" aria-label="' + x[1] + '"></button>'; }).join('') + '</div></div>' +
      rowBtn('🏠', 'Customize Home', 'Show, hide and reorder sections', 'homeedit') + '</div>';
    out += '<div class="h2">Your data</div><div class="card">' +
      rowBtn('💾', 'Back up', 'Save settings & data to a file', 'backup') +
      rowBtn('📥', 'Restore backup', 'From a Brightside backup file', 'restore') +
      rowBtn('📝', 'What’s new', 'Version ' + APP_VERSION, 'changelog') +
      rowBtn('🩺', 'Troubleshooting', 'Sync status, errors, storage — copy a report', 'diag') +
      rowBtn('🧹', 'Erase everything on this phone', 'Your Brightspace and Google data are untouched', 'reset', true) +
      '</div><input type="file" id="restoreFile" accept="application/json,.json" style="display:none">';
    out += '<div class="muted tiny center" style="margin:20px 0">Brightside ' + APP_VERSION + ' · data stays on this phone and in your own Google account.<br>Not affiliated with D2L or the University of Maine.</div>';
    return out;
  }
  function rowBtn(icon, title, sub, act, danger) {
    return '<div class="row tap" data-act="' + act + '"><div class="kicon" style="background:var(--card2)">' + icon + '</div><div class="grow"><div class="b"' + (danger ? ' style="color:var(--red)"' : '') + '>' + h(title) + '</div><div class="small muted">' + h(sub) + '</div></div><span class="chev">›</span></div>';
  }

  // ---------- sheets ----------
  var sheetEl = null, opening = false;
  function openSheet(html, onBind) {
    // Swapping sheets removes a focused input, which can fire one more 'change' that would open a second sheet. Ignore that.
    if (opening) return null;
    opening = true;
    try { return openSheetInner(html, onBind); } finally { opening = false; }
  }
  function openSheetInner(html, onBind) {
    closeSheet(true);
    $$('.sheet,.sheetbg').forEach(function (n) { n.remove(); });
    var bg = document.createElement('div'); bg.className = 'sheetbg';
    var sh = document.createElement('div'); sh.className = 'sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.tabIndex = -1;
    sh.innerHTML = '<div class="grab" aria-hidden="true"></div><button class="close" data-close aria-label="Close">✕</button>' + html;
    var hd = sh.querySelector('h3'); if (hd) { hd.id = 'sheet-title'; sh.setAttribute('aria-labelledby', 'sheet-title'); hd.tabIndex = -1; }
    if (!sheetOpener) sheetOpener = document.activeElement;
    document.documentElement.classList.add('sheet-lock');
    document.body.appendChild(bg); document.body.appendChild(sh);
    sheetEl = { bg: bg, sh: sh };
    requestAnimationFrame(function () { bg.classList.add('open'); sh.classList.add('open'); });
    bg.addEventListener('click', function () { closeSheet(); });
    $$('[data-close]', sh).forEach(function (b) { b.addEventListener('click', function () { closeSheet(); }); });
    // swipe down to close
    var y0 = null;
    sh.addEventListener('touchstart', function (e) { y0 = sh.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
    sh.addEventListener('touchmove', function (e) { if (y0 != null) { var dy = e.touches[0].clientY - y0; if (dy > 0) sh.style.transform = 'translateY(' + dy + 'px)'; } }, { passive: true });
    sh.addEventListener('touchend', function (e) { if (y0 != null) { var dy = (e.changedTouches[0].clientY - y0); sh.style.transform = ''; if (dy > 110) closeSheet(); } y0 = null; });
    if (onBind) onBind(sh);
    $$('[data-act]:not(button):not(a):not(input):not(select):not(textarea)', sh).forEach(makeKeyable);
    setTimeout(function () { if (sheetEl && sheetEl.sh === sh && !sh.contains(document.activeElement)) { try { (hd || sh).focus({ preventScroll: true }); } catch (x) {} } }, 60);
    return sh;
  }
  var sheetOpener = null;
  document.addEventListener('keydown', function (e) {
    if (!sheetEl) return;
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
    if (e.key === 'Tab') {
      var f = $$('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex="0"]', sheetEl.sh).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return; var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !sheetEl.sh.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  function makeKeyable(el) {
    if (el.hasAttribute('data-keyable')) return; el.setAttribute('data-keyable', '');
    if (!el.hasAttribute('role')) el.setAttribute('role', 'button');
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
  }
  // One listener for every tappable row: Enter/Space acts like a tap.
  document.addEventListener('keydown', function (e) {
    var el = e.target; if ((e.key === 'Enter' || e.key === ' ') && el && el.hasAttribute && el.hasAttribute('data-keyable')) { e.preventDefault(); el.click(); }
  });
  function closeSheet(instant) {
    if (!sheetEl) return; var s = sheetEl; sheetEl = null;
    if (instant) { s.bg.remove(); s.sh.remove(); if (!opening) releaseSheet(); return; }
    releaseSheet();
    s.bg.classList.remove('open'); s.sh.classList.remove('open');
    setTimeout(function () { s.bg.remove(); s.sh.remove(); }, 320);
  }

  function releaseSheet() {
    document.documentElement.classList.remove('sheet-lock');
    var o = sheetOpener; sheetOpener = null;
    if (o && o.focus && document.contains(o)) { try { o.focus({ preventScroll: true }); } catch (x) {} }
  }
  function rawCourse(id) { var cs = (S.snapshot && S.snapshot.courses) || []; for (var i = 0; i < cs.length; i++) if (cs[i].id === id) return cs[i]; return null; }
  function staffButtons(courseId, about) {
    var c = rawCourse(courseId); if (!c || !(c.staff || []).length) return '';
    var subj = BS.shortCourse(c.name) + (about ? ' — ' + about : '');
    return '<div class="dayhdr">Ask about it</div><div class="card">' + c.staff.filter(function (p) { return p.email; }).map(function (p) {
      return '<a class="row plain tap" style="color:inherit" href="mailto:' + encodeURIComponent(p.email).replace(/%40/g, '@') + '?subject=' + encodeURIComponent(subj) + '"><div class="kicon" style="background:var(--card2)">✉️</div><div class="grow"><div class="b">' + h(p.name.split(',').reverse().join(' ').trim()) + '</div><div class="small muted">' + h(p.role) + ' · ' + h(p.email) + '</div></div><span class="chev">›</span></a>';
    }).join('') + '</div>';
  }
  function missingList() {
    if (!S.snapshot) return [];
    var cs = (S.snapshot.courses || []).filter(function (c) { return !S.settings.hidden[c.id]; }).map(function (c) { var o = {}; for (var k in c) o[k] = c[k]; o.host = o.host || S.snapshot.host; return o; });
    return BS.missingWork(cs, Date.now()).filter(function (m) { return !S.dismissed[m.key]; });
  }
  function findItem(key) { var all = allItems(); for (var i = 0; i < all.length; i++) if (all[i].key === key) return all[i]; return null; }
  function itemSheet(key) {
    var it = findItem(key); if (!it) return;
    var k = kindOf(it.kind), t = BS.itemTime(it);
    var html = '<div class="pill" style="background:color-mix(in srgb,' + k.color + ' 16%,transparent);color:' + k.color + '">' + k.icon + ' ' + h(k.label) + '</div>' +
      '<h3>' + h(it.title) + '</h3><div class="muted">' + h(it.course || '') + '</div>' +
      '<div class="card pad" style="margin-top:14px"><div class="b">' + h(whenFull(it)) + '</div><div class="muted small">' + (t ? (it.opensLater ? 'Opens ' : t > Date.now() ? 'Due ' : 'Was due ') + h(rel(t)) : '') + (it.start && it.kind !== 'event' ? ' · opens ' + h(fmtDay(Date.parse(it.start))) : '') + '</div>' +
      (it.graded ? '<div class="small" style="color:var(--green);margin-top:6px">✓ Graded</div>' : '') +
      (it.work ? '<div class="small" style="margin-top:6px;color:' + (it.work === 'awaiting' || it.work === 'graded' ? 'var(--green)' : it.work === 'open' ? 'var(--sub)' : 'var(--red)') + '">' + (it.work === 'awaiting' || it.work === 'graded' ? '✓ ' : '• ') + h(BS.WORK_LABEL[it.work] || '') + (it.points ? ' · worth ' + it.points + ' pts' : '') + '</div>' : '') + '</div>' +
      staffButtons(it.courseId, it.title) +
      (it.desc ? '<div class="card pad news small">' + h(it.desc) + '</div>' : '') +
      '<div class="card"><div class="field"><label>My notes</label><textarea id="itNote" style="font:15px -apple-system,system-ui,sans-serif;min-height:70px" placeholder="Chapters to review, what to bring…">' + h(S.notes[it.key] || '') + '</textarea></div></div>' +
      (t && t > Date.now() && !it.done ? '<div class="dayhdr">Remind me</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">' + snoozeOpts(t).map(function (o) { return '<button class="pill tap' + (S.snooze[it.key] && Math.abs(S.snooze[it.key] - o[0]) < 3 * MIN ? ' blue' : '') + '" style="padding:8px 12px;font-size:14px" data-snooze="' + o[0] + '">' + o[1] + '</button>'; }).join('') + (S.snooze[it.key] ? '<span class="small muted" style="align-self:center">⏰ ' + h(fmtFull(S.snooze[it.key])) + '</span>' : '') + '</div>' : '') +
      (it.kind === 'exam' && t && t > Date.now() ? '<button class="btn green" data-x="prep">🎓 Exam prep</button>' : '') +
      '<button class="btn" data-x="done">' + (it.done ? 'Mark as not done' : '✓ Mark as done') + '</button>' +
      (it.url ? '<a class="btn sec" href="' + h(safeUrl(it.url)) + '" target="_blank" rel="noopener">Open in Brightspace</a>' : '') +
      (t ? '<a class="btn sec" target="_blank" rel="noopener" href="' + h(BS.googleTemplateUrl(k.icon + ' ' + it.title + (it.course ? ' (' + BS.shortCourse(it.course) + ')' : ''), t - 30 * MIN, t, (it.course || '') + '\n' + (it.url || ''))) + '">Add to Google Calendar</a>' : '') +
      (it.custom ? '<button class="btn sec" data-x="edit">Edit</button><button class="btn danger" data-x="del">Delete</button>' : '<button class="btn sec" data-x="kind">' + (it.kind === 'exam' ? 'Not an exam' : 'This is an exam') + '</button>');
    openSheet(html, function (sh) {
      $$('[data-snooze]', sh).forEach(function (b) { b.addEventListener('click', function () { var v = +b.dataset.snooze; if (S.snooze[it.key] && Math.abs(S.snooze[it.key] - v) < 3 * MIN) { delete S.snooze[it.key]; toast('Reminder removed'); } else { S.snooze[it.key] = v; toast('I\'ll remind you ' + rel(v) + ' (open Brightside then)', 3500); } save(); itemSheet(it.key); }); });
      var pb = $('[data-x="prep"]', sh); if (pb) pb.addEventListener('click', function () { prepSheet(it.key); });
      $('#itNote', sh).addEventListener('change', function (e) { var v = e.target.value.trim(); if (v) S.notes[it.key] = v.slice(0, 2000); else delete S.notes[it.key]; save(); render(); });
      if (it.custom) {
        $('[data-x="edit"]', sh).addEventListener('click', function () { addItemSheet(it); });
        $('[data-x="del"]', sh).addEventListener('click', function () {
          var removed = S.custom.filter(function (c) { return c.key === it.key; })[0];
          S.custom = S.custom.filter(function (c) { return c.key !== it.key; }); save(); pushCustom(); closeSheet(); render();
          toast('Deleted', 4000, 'Undo', function () { S.custom.push(removed); save(); pushCustom(); render(); });
        });
        return;
      }
      $('[data-x="done"]', sh).addEventListener('click', function () { toggleDone(it.key, !it.done); closeSheet(); });
      var kb = $('[data-x="kind"]', sh); if (kb) kb.addEventListener('click', function () {
        S.settings.kindOverride = S.settings.kindOverride || {}; S.settings.kindOverride[it.key] = it.kind === 'exam' ? (it._origKind && it._origKind !== 'exam' ? it._origKind : 'assignment') : 'exam';
        save(); closeSheet(); render(); toast('Updated');
      });
    });
  }
  function snoozeOpts(due) {
    var now = Date.now(), out = [[now + HOUR, 'In 1 hour'], [now + 3 * HOUR, 'In 3 hours']];
    var tonight = new Date(); tonight.setHours(20, 0, 0, 0); if (tonight.getTime() > now + 30 * MIN) out.push([tonight.getTime(), 'Tonight 8 PM']);
    var tm = new Date(); tm.setDate(tm.getDate() + 1); tm.setHours(9, 0, 0, 0); out.push([tm.getTime(), 'Tomorrow 9 AM']);
    if (due - DAY > now + 3 * HOUR) out.push([due - DAY, 'Day before']);
    return out.filter(function (o) { return o[0] < due; });
  }
  function safeUrl(u) { return /^https:\/\//i.test(u) ? u : '#'; }
  function toggleDone(key, v, quiet) {
    var prev = { has: Object.prototype.hasOwnProperty.call(S.done, key), v: S.done[key], at: S.doneAt[key], remote: S.remoteDone[key] };
    S.done[key] = v; if (!v && S.remoteDone[key]) delete S.remoteDone[key];
    if (v) S.doneAt[key] = Date.now(); else delete S.doneAt[key];
    save(); setDoneRemote(key, v); render(); updateBadge();
    if (v && !quiet) toast('Done ✓', 4000, 'Undo', function () {
      // Put things back exactly as they were, so Brightspace can still mark it done later.
      if (prev.has) S.done[key] = prev.v; else delete S.done[key];
      if (prev.at) S.doneAt[key] = prev.at; else delete S.doneAt[key];
      if (prev.remote) S.remoteDone[key] = prev.remote;
      save(); setDoneRemote(key, !!(prev.v || prev.remote)); render(); updateBadge();
    });
  }

  var extractP = null;
  function needExtract() {
    if (BS.fileToText) return Promise.resolve();
    return extractP || (extractP = new Promise(function (res, rej) { var sc = document.createElement('script'); sc.src = 'extract.js'; sc.onload = res; sc.onerror = function () { extractP = null; rej(new Error('Could not load the file reader (offline?)')); }; document.head.appendChild(sc); }));
  }
  function scaleChips(scale) {
    return '<div style="display:flex;flex-wrap:wrap;gap:6px">' + scale.filter(function (x) { return x[0] !== 'F'; }).map(function (x) {
      return '<span class="pill" style="background:color-mix(in srgb,' + letterColor(x[0]) + ' 14%,transparent);color:' + letterColor(x[0]) + '">' + h(x[0]) + ' ≥ ' + BS.round(x[1], 2) + '</span>';
    }).join('') + '</div>';
  }
  function gradeRange(c) {
    var leaf = c.grades.filter(BS.isLeaf);
    if (!leaf.some(function (g) { return g.wden > 0; }) || c.pct == null) return null;
    var done = leaf.reduce(function (a, g) { return a + (g.wnum != null && g.wden > 0 ? g.wden : 0); }, 0);
    if (!(done > 0) || done >= 99.5) return null;
    var earned = c.pct * done / 100;
    return { done: BS.round(done, 1), min: BS.round(earned, 1), max: BS.round(earned + (100 - done), 1) };
  }
  // Course % if the what-if scores you typed come true (weighted courses only)
  function projected(c) {
    var wi = S.whatif[c.id] || {}, leaf = c.grades.filter(BS.isLeaf);
    if (!leaf.some(function (g) { return g.wden > 0; }) || c.pct == null) return null;
    var num = 0, den = 0, used = 0;
    leaf.forEach(function (g) {
      if (!(g.wden > 0)) return;
      if (g.wnum != null) { num += g.wnum; den += g.wden; }
      else if (wi[g.id] != null && wi[g.id] !== '') { num += g.wden * (+wi[g.id]) / 100; den += g.wden; used++; }
    });
    return used && den > 0 ? { pct: BS.round(num / den * 100, 2), used: used } : null;
  }
  function goalStatus(c) {
    var g = S.goals[c.id]; if (!g || c.pct == null) return null;
    var row = c.scale.filter(function (x) { return x[0] === g; })[0]; if (!row) return null;
    var range = gradeRange(c), target = row[1];
    if (!range) return { goal: g, target: target, on: c.pct >= target, text: c.pct >= target ? 'on track' : BS.round(target - c.pct, 1) + '% below' };
    var need = BS.neededScore(c.pct, target, 100 - range.done);
    if (need <= 0) return { goal: g, on: true, text: 'locked in 🎉' };
    if (need > 100) return { goal: g, on: false, text: 'out of reach (needs ' + need + '%)' };
    return { goal: g, on: c.pct >= target, text: 'need ' + need + '% on the rest' };
  }
  function semester() {
    var cs = (S.snapshot && S.snapshot.courses) || [], st = [], en = [];
    cs.forEach(function (c) { var a = Date.parse(c.start || ''), b = Date.parse(c.end || ''); if (isFinite(a)) st.push(a); if (isFinite(b)) en.push(b); });
    if (!st.length || !en.length) return null;
    st.sort(); en.sort();
    var a = st[Math.floor(st.length / 2)], b = en[Math.floor(en.length / 2)], now = Date.now();
    if (!(b > a) || now < a - 7 * DAY || now > b + 7 * DAY) return null;
    var frac = Math.max(0, Math.min(1, (now - a) / (b - a)));
    return { frac: frac, week: Math.max(1, Math.ceil((now - a) / (7 * DAY))), weeks: Math.ceil((b - a) / (7 * DAY)), daysLeft: Math.max(0, Math.ceil((b - now) / DAY)), end: b };
  }
  function gpaPlanSheet() {
    var cs = courseList().filter(function (c) { return !c.hidden && c.credits > 0; });
    function calc() {
      var list = cs.map(function (c) { return { credits: c.credits, letter: S.planLetters[c.id] || c.letter, pct: c.pct, scale: c.scale }; });
      var g = BS.gpa(list); return { term: g.gpa, cum: BS.cumulativeGpa(g.gpa, g.credits, S.settings.priorGpa, S.settings.priorCredits), credits: g.credits };
    }
    var r = calc(), now0 = gpaInfo();
    var html = '<h3>GPA planner</h3><div class="muted small">Pick the grade you expect in each class to see where your GPA lands.</div>' +
      '<div class="card pad" style="display:flex;justify-content:space-around;text-align:center;margin-top:12px"><div><div class="muted small">Term GPA</div><div id="gpT" style="font-size:36px;font-weight:800">' + (r.term != null ? r.term.toFixed(2) : '—') + '</div><div class="tiny muted">now ' + (now0.gpa != null ? now0.gpa.toFixed(2) : '—') + '</div></div>' +
      '<div><div class="muted small">Cumulative</div><div id="gpC" style="font-size:36px;font-weight:800">' + (r.cum != null && S.settings.priorCredits ? r.cum.toFixed(2) : '—') + '</div><div class="tiny muted">' + (S.settings.priorCredits ? S.settings.priorCredits + ' past credits' : 'add past GPA in Settings') + '</div></div></div><div class="card">' +
      cs.map(function (c) { var cur = S.planLetters[c.id] || c.letter || ''; return '<div class="row plain"><span class="cdot" style="background:' + courseColor(c.id) + '"></span><div class="grow"><div class="b ell">' + h(c.short) + '</div><div class="tiny muted">now ' + (c.pct != null ? BS.round(c.pct, 1) + '% ' : '') + h(c.letter || '—') + ' · ' + c.credits + ' cr</div></div><select data-pl="' + h(c.id) + '" style="padding:8px 10px;border-radius:10px;border:0;background:var(--card2);font-size:16px">' + BS.DEFAULT_SCALE.map(function (x) { return '<option' + (cur === x[0] ? ' selected' : '') + '>' + x[0] + '</option>'; }).join('') + '</select></div>'; }).join('') +
      '</div><button class="btn sec" data-x="reset">Reset to current grades</button>';
    openSheet(html, function (sh) {
      $$('[data-pl]', sh).forEach(function (el) { el.addEventListener('change', function () { S.planLetters[el.dataset.pl] = el.value; save(); var r2 = calc(); $('#gpT', sh).textContent = r2.term != null ? r2.term.toFixed(2) : '—'; $('#gpC', sh).textContent = r2.cum != null && S.settings.priorCredits ? r2.cum.toFixed(2) : '—'; }); });
      $('[data-x="reset"]', sh).addEventListener('click', function () { S.planLetters = {}; save(); gpaPlanSheet(); });
    });
  }
  function exportCsv() {
    var rows = [['Class', 'Item', 'Score', 'Out of', 'Percent', 'Weight %', 'Comment']];
    courseList().filter(function (c) { return !c.hidden; }).forEach(function (c) {
      rows.push([c.short + ' ' + c.name, 'COURSE TOTAL', '', '', c.pct != null ? c.pct : '', '', (c.letter || '') + ' (' + c.scaleLabel + ')']);
      c.grades.filter(function (g) { return !BS.isFinal(g); }).forEach(function (g) { rows.push([c.short + ' ' + c.name, (BS.isCategory(g) ? '[Category] ' : '') + g.name, g.num != null ? g.num : g.display, g.den != null ? g.den : '', g.pct != null ? g.pct : '', g.wden || '', g.comment || '']); });
    });
    var csv = rows.map(function (r) { return r.map(function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n');
    shareFile('grades-' + new Date().toISOString().slice(0, 10) + '.csv', csv, 'text/csv');
  }

  function courseSheet(id) {
    var c = courseList().filter(function (x) { return x.id === id; })[0]; if (!c) return;
    var col = letterColor(c.letter), st = S.settings;
    var leaf = c.grades.filter(BS.isLeaf);
    var cats = c.grades.filter(BS.isCategory);
    var range = gradeRange(c);
    var items = allItems().filter(function (i) { return i.courseId === id && !i.done && BS.itemTime(i) > Date.now(); }).slice(0, 5);
    var hist = (S.gradeHistory[id] || []);
    var html = '<div class="muted small b"><span class="cdot" style="background:' + courseColor(c.id) + '"></span>' + h(c.short) + ' · ' + c.credits + ' credits</div><h3>' + h(c.name) + '</h3>' +
      '<div class="card pad"><div style="display:flex;align-items:center;justify-content:space-between"><div><div style="font-size:40px;font-weight:800;color:' + col + '">' + (c.pct != null ? BS.round(c.pct, 2) + '%' : '—') + '</div><div class="muted small">' + (c.source === 'brightspace' ? 'Calculated by Brightspace' : c.source === 'none' ? 'No grades yet' : 'Estimated from graded items') + '</div></div><div style="text-align:right"><div style="font-size:40px;font-weight:800;color:' + col + '">' + h(c.letter || '') + '</div><div class="tiny muted">' + (c.letterFrom === 'you' ? 'set by you' : c.letterFrom === 'brightspace' ? 'from Brightspace' : c.scaleSource === 'default' ? 'UMaine scale' : 'class scale') + '</div></div></div>' +
      (hist.length > 1 ? sparkline(hist) : '') +
      (function () { var pj = projected(c); return pj ? '<div class="small" style="margin-top:8px;color:var(--accent)">With your what-if scores (' + pj.used + '): <b>' + pj.pct + '% ' + h((BS.letterFor(pj.pct, c.scale) || {}).letter || '') + '</b></div>' : ''; })() +
      (function () { var gs = goalStatus(c); return gs ? '<div class="small" style="margin-top:6px">🎯 Goal ' + h(gs.goal) + ': <b style="color:' + (gs.on ? 'var(--green)' : 'var(--orange)') + '">' + h(gs.text) + '</b></div>' : ''; })() +
      (range ? '<div class="small" style="margin-top:8px">So far ' + range.done + '% of the grade is graded. Final range: <b>' + range.min + '%</b> (zeros on the rest) to <b>' + range.max + '%</b> (perfect on the rest).</div>' : '') + '</div>';
    html += '<div class="dayhdr">Letter scale</div><div class="card pad"><div class="small muted" style="margin-bottom:8px">' + h(c.scaleLabel) + '</div>' + scaleChips(c.scale) +
      (c.raw.syllabus && c.raw.syllabus.noScale && c.scaleSource === 'default' ? '<div class="tiny muted" style="margin-top:8px">Found “' + h(c.raw.syllabus.title) + '” but couldn\'t read a scale from it' + (c.raw.syllabus.error ? ' (' + h(c.raw.syllabus.error) + ')' : '') + '.</div>' : '') +
      '<div class="inl" style="margin-top:12px"><button class="btn sec" style="padding:10px;font-size:15px" data-x="syl">📄 Syllabus file</button><button class="btn sec" style="padding:10px;font-size:15px;margin-top:0" data-x="paste">📋 Paste text</button></div>' +
      '<button class="btn sec" style="padding:10px;font-size:15px" data-x="edit">✏️ Edit scale</button>' +
      (st.scales[id] ? '<button class="btn danger" style="padding:10px;font-size:15px" data-x="reset">Use ' + (c.raw.scale ? 'syllabus' : 'UMaine') + ' scale again</button>' : '') +
      (c.raw.syllabus && c.raw.syllabus.url ? '<a class="btn sec" style="padding:10px;font-size:15px" target="_blank" rel="noopener" href="' + h(safeUrl(c.raw.syllabus.url)) + '">Open syllabus in Brightspace</a>' : '') +
      '<input type="file" id="sylFile" accept=".pdf,.docx,.txt,.html,.htm,application/pdf" style="display:none"></div>';
    var hostB = (S.snapshot.host || 'https://courses.maine.edu');
    html += '<div style="display:flex;gap:8px;overflow-x:auto;margin:12px 0 2px;scrollbar-width:none">' + [['📚 Content', '/d2l/le/content/' + id + '/Home'], ['📊 Grades', '/d2l/lms/grades/my_grades/main.d2l?ou=' + id], ['📄 Assignments', '/d2l/lms/dropbox/user/folders_list.d2l?ou=' + id], ['💬 Discussions', '/d2l/le/' + id + '/discussions/List'], ['📣 News', '/d2l/lms/news/main.d2l?ou=' + id], ['👥 Classlist', '/d2l/lms/classlist/classlist.d2l?ou=' + id]].map(function (l) { return '<a class="pill tap" style="padding:8px 12px;font-size:14px;flex:none" target="_blank" rel="noopener" href="' + h(safeUrl(hostB + l[1])) + '">' + l[0] + '</a>'; }).join('') + '</div>';
    if (c.notStudent) html += '<div class="banner info" style="margin-top:10px"><span>ℹ️</span><div>You\'re listed as <b>' + h(c.role) + '</b> here, so this class isn\'t counted in your GPA. <a href="#" id="gpaInc">Count it anyway</a></div></div>';
    var fl = (c.source === 'points' || c.source === 'none') ? BS.finishLine(Object.assign({}, c, { name: c.fullName }), courseTotal(c), S.finishGuess[id] || {}) : null;
    if (fl && fl.unaccounted > 0) { var avgP = fl.currentPct != null ? fl.currentPct / 100 : 0; fl.projectedPct = BS.round(fl.projectedPct + fl.unaccounted * avgP / fl.possible * 100, 2); fl.maxPct = BS.round(fl.maxPct + fl.unaccounted / fl.possible * 100, 2); }
    if (fl && (fl.remaining.length || courseTotal(c))) {
      html += '<div class="dayhdr">Finish line (points class)</div><div class="card"><div class="pad" style="padding-bottom:4px"><div style="display:flex;justify-content:space-between;gap:10px"><div><div class="small muted">Earned so far</div><div class="b" style="font-size:20px">' + fl.earned + ' / ' + fl.gradedPts + '</div></div><div style="text-align:right"><div class="small muted">' + (fl.guessed ? 'With your guesses' : 'If you keep this average') + '</div><div class="b" style="font-size:20px;color:' + letterColor((BS.letterFor(fl.projectedPct, c.scale) || {}).letter) + '">' + fl.projectedPct + '% ' + h((BS.letterFor(fl.projectedPct, c.scale) || {}).letter || '') + '</div></div></div>' +
        '<div class="small" style="margin-top:6px">Best possible: <b>' + fl.maxPct + '% ' + h((BS.letterFor(fl.maxPct, c.scale) || {}).letter || '') + '</b> (full marks on everything left) out of ' + fl.possible + ' total points.</div></div>' +
        fl.remaining.map(function (w) { var gv = (S.finishGuess[id] || {})[w.id]; return '<div class="row plain"><div class="grow"><div class="ell">' + h(w.name) + '</div><div class="tiny muted">' + (w.state === 'awaiting' ? 'submitted · awaiting grade · ' : '') + 'out of ' + w.points + (w.due ? ' · due ' + h(fmtDay(Date.parse(w.due))) : '') + '</div></div><input data-fg="' + h(w.id) + '" inputmode="decimal" placeholder="score" value="' + h(gv != null ? gv : '') + '" style="width:80px;padding:7px 9px;border-radius:9px;border:0;background:var(--card2);text-align:right;font-size:15px"><span class="small muted" style="width:34px">/' + w.points + '</span></div>'; }).join('') +
        '<div class="field"><label>Total course points' + (c.raw.syllabusTotal && !S.settings.totals[id] ? ' (found in your syllabus: ' + c.raw.syllabusTotal + ')' : '') + '</label><input id="flTotal" inputmode="decimal" placeholder="' + fl.possible + '" value="' + h(S.settings.totals[id] || '') + '"></div>' +
        (fl.unaccounted > 0 ? '<div class="tiny muted" style="padding:0 16px 12px">' + fl.unaccounted + ' points of the total aren\'t on Brightspace yet (like a final exam). The projection assumes your current average on them; “Best possible” assumes full marks.</div>' : '') + '</div>';
    }
    if ((c.raw.staff || []).length) html += staffButtons(id, '');
    if (items.length) html += '<div class="dayhdr">Coming up</div><div class="card">' + items.map(function (i) { return itemRow(i); }).join('') + '</div>';
    var groups = gradeGroups(c);
    html += '<div class="dayhdr">Scores by type</div>' + (groups.length ? groups.map(function (G) {
      var gc = letterColor((BS.letterFor(G.pct, c.scale) || {}).letter);
      return '<div class="card"><div class="ghead"><span class="gicon">' + G.icon + '</span><div class="grow"><div class="b">' + h(G.label) + '</div><div class="tiny muted">' + G.graded + ' graded' + (G.possible > 0 ? ' · ' + BS.round(G.earned, 2) + ' / ' + BS.round(G.possible, 2) + ' pts' : '') + '</div></div>' +
        (G.pct != null && G.key !== 'grad' ? '<div class="gavg" style="color:' + gc + '">' + BS.round(G.pct, 1) + '%</div>' : '') + '</div>' +
        G.items.map(function (g) {
          var p = g.pct, isNew = S.gradeNews.some(function (n) { return n.courseId === id && n.id === g.id && Date.now() - n.at < 7 * DAY; });
          var ungraded = g.num == null && !(g.display && g.pct != null);
          var score = g.num != null && g.den ? BS.round(g.num, 2) + '/' + BS.round(g.den, 2) : (ungraded ? '—' : h(g.display || '—'));
          return '<div class="gitem"><div class="grow"><div class="gname2">' + (isNew ? '<span class="pill blue" style="margin-right:6px">New</span>' : '') + h(g.name) + '</div>' + (g.comment ? '<div class="tiny muted ell">💬 ' + h(g.comment) + '</div>' : '') + '</div>' +
            (ungraded && g.wden > 0 ? '<input data-wi="' + h(g.id) + '" inputmode="decimal" placeholder="what if %" value="' + h((S.whatif[id] || {})[g.id] != null ? S.whatif[id][g.id] : '') + '" style="width:86px;padding:6px 8px;border-radius:9px;border:0;background:var(--card2);text-align:right;font-size:15px">' :
              '<div class="gscore2"><div class="b">' + score + '</div>' + (p != null ? '<div class="tiny" style="color:' + letterColor((BS.letterFor(p, c.scale) || {}).letter) + '">' + BS.round(p, 1) + '%</div>' : (ungraded ? '<div class="tiny muted">not graded</div>' : '')) + '</div>') + '</div>';
        }).join('') + '</div>';
    }).join('') : '<div class="card empty small">Nothing graded yet.</div>');
    html += '<div class="dayhdr">What do I need?</div><div class="card"><div class="field"><div class="inl"><div><label>Target grade</label><select id="wTarget">' + c.scale.filter(function (x) { return x[0] !== 'F'; }).map(function (x) { return '<option value="' + x[1] + '"' + (x[0] === 'B' || x[0] === 'A' && c.scale.length < 6 ? ' selected' : '') + '>' + x[0] + ' (' + BS.round(x[1], 2) + '%)</option>'; }).join('') + '</select></div><div><label>% of grade still left</label><input id="wLeft" inputmode="decimal" value="' + (range ? BS.round(100 - range.done, 1) : '') + '" placeholder="e.g. 25"></div></div></div><div class="pad" id="wOut" style="padding-top:0"></div></div>';
    html += '<div class="dayhdr">Settings for this class</div><div class="card"><div class="field"><div class="inl"><div><label>Credits</label><input id="cCred" inputmode="decimal" value="' + h(st.credits[id] != null ? st.credits[id] : 3) + '"></div><div><label>Letter override</label><select id="cLet"><option value="">Auto (' + h((BS.letterFor(c.pct, c.scale) || {}).letter || '—') + ')</option>' + BS.DEFAULT_SCALE.map(function (x) { return '<option' + (st.letter[id] === x[0] ? ' selected' : '') + '>' + x[0] + '</option>'; }).join('') + '<option value="P"' + (st.letter[id] === 'P' ? ' selected' : '') + '>Pass (no GPA)</option></select></div></div></div>' +
      '<div class="field"><label>🎯 Goal grade</label><select id="cGoal"><option value="">No goal</option>' + c.scale.filter(function (x) { return x[0] !== 'F'; }).map(function (x) { return '<option' + (S.goals[id] === x[0] ? ' selected' : '') + '>' + x[0] + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>Nickname</label><input id="cName" value="' + h(st.names[id] || '') + '" placeholder="' + h(c.raw.name) + '"></div>' +
      '<div class="row plain"><div class="grow">Hide this class (old course, club, sandbox…)</div><label class="switch"><input type="checkbox" id="cHide"' + (st.hidden[id] ? ' checked' : '') + '><i></i></label></div></div>' +
      '<a class="btn sec" target="_blank" rel="noopener" href="' + h(safeUrl((S.snapshot.host || 'https://courses.maine.edu') + '/d2l/lms/grades/my_grades/main.d2l?ou=' + encodeURIComponent(id))) + '">Open grades in Brightspace</a>';
    openSheet(html, function (sh) {
      function calc() {
        var need = BS.neededScore(c.pct, +$('#wTarget', sh).value, +$('#wLeft', sh).value), o = $('#wOut', sh);
        if (c.pct == null) { o.innerHTML = '<span class="muted small">No current grade to work from yet.</span>'; return; }
        if (need == null) { o.innerHTML = '<span class="muted small">Enter how much of the grade is still to come (for example, a final worth 25%).</span>'; return; }
        o.innerHTML = need <= 0 ? '<b style="color:var(--green)">You\'ve already locked it in 🎉</b>' : need > 100 ? '<b style="color:var(--red)">You\'d need ' + need + '% — not reachable without extra credit.</b>' : 'You need about <b>' + need + '%</b> on the rest of the class.';
      }
      $('#wTarget', sh).addEventListener('change', calc); $('#wLeft', sh).addEventListener('input', calc); calc();
      function reopen() { closeSheet(true); render(); courseSheet(id); }
      function setScale(sc, how) { if (!sc) { toast('⚠️ Couldn\'t find a letter scale in that ' + how + '. Try “Edit scale”.', 4500); return; } S.settings.scales[id] = sc; save(); toast('Scale saved: ' + BS.scaleLabel(sc).split(' · ').slice(0, 3).join(' · ') + '…', 3500); reopen(); }
      $('[data-x="syl"]', sh).addEventListener('click', function () { $('#sylFile', sh).click(); });
      $('#sylFile', sh).addEventListener('change', function (e) {
        var f = e.target.files[0]; if (!f) return; toast('Reading ' + f.name + '…', 6000);
        needExtract().then(function () { return f.arrayBuffer(); }).then(function (buf) { return BS.fileToText(buf, f.type, f.name); }).then(function (text) { setScale(BS.parseGradeScale(text), 'file'); }).catch(function (err) { toast('⚠️ ' + err.message, 4500); });
      });
      $('[data-x="paste"]', sh).addEventListener('click', function () {
        openSheet('<h3>Paste syllabus text</h3><div class="muted small">Copy the grading section (or the whole syllabus) and paste it here.</div><div class="field" style="padding:12px 0"><textarea id="sylTxt" style="min-height:200px" placeholder="A 93-100&#10;A- 90-92…"></textarea></div><button class="btn" id="sylGo">Find the scale</button>', function (s2) {
          $('#sylGo', s2).addEventListener('click', function () { setScale(BS.parseGradeScale($('#sylTxt', s2).value), 'text'); });
        });
      });
      $('[data-x="edit"]', sh).addEventListener('click', function () { scaleEditor(id, c.scale); });
      var rs = $('[data-x="reset"]', sh); if (rs) rs.addEventListener('click', function () { delete S.settings.scales[id]; save(); reopen(); });
      $$('[data-fg]', sh).forEach(function (el) { el.addEventListener('change', function () { var m = S.finishGuess[id] || (S.finishGuess[id] = {}), v = el.value.trim(); if (v === '' || !isFinite(+v)) delete m[el.dataset.fg]; else m[el.dataset.fg] = +v; save(); var y = sh.scrollTop; courseSheet(id); requestAnimationFrame(function () { if (sheetEl) sheetEl.sh.scrollTop = y; }); }); });
      var ft = $('#flTotal', sh); if (ft) ft.addEventListener('change', function () { var v = parseFloat(ft.value); if (v > 0) S.settings.totals[id] = v; else delete S.settings.totals[id]; save(); var y = sh.scrollTop; courseSheet(id); requestAnimationFrame(function () { if (sheetEl) sheetEl.sh.scrollTop = y; }); });
      var gi = $('#gpaInc', sh); if (gi) gi.addEventListener('click', function (e) { e.preventDefault(); S.settings.gpaInclude[id] = true; save(); render(); courseSheet(id); });
      $('#cGoal', sh).addEventListener('change', function (e) { if (e.target.value) S.goals[id] = e.target.value; else delete S.goals[id]; save(); render(); courseSheet(id); });
      $$('[data-wi]', sh).forEach(function (el) { el.addEventListener('change', function () { var v = el.value.trim(), m = S.whatif[id] || (S.whatif[id] = {}); if (v === '' || !isFinite(+v)) delete m[el.dataset.wi]; else m[el.dataset.wi] = Math.max(0, Math.min(150, +v)); save(); var y = sh.scrollTop; courseSheet(id); requestAnimationFrame(function () { if (sheetEl) sheetEl.sh.scrollTop = y; }); }); });
      $('#cCred', sh).addEventListener('change', function (e) { var v = parseFloat(e.target.value); S.settings.credits[id] = isFinite(v) && v >= 0 ? v : 3; save(); render(); });
      $('#cLet', sh).addEventListener('change', function (e) { var v = e.target.value; if (v === 'P') { S.settings.letter[id] = 'P'; S.settings.credits[id] = 0; } else if (v) S.settings.letter[id] = v; else delete S.settings.letter[id]; save(); render(); });
      $('#cName', sh).addEventListener('change', function (e) { var v = e.target.value.trim(); if (v) S.settings.names[id] = v; else delete S.settings.names[id]; save(); render(); });
      $('#cHide', sh).addEventListener('change', function (e) { if (e.target.checked) S.settings.hidden[id] = true; else delete S.settings.hidden[id]; save(); render(); });
    });
  }
  function scaleEditor(id, current) {
    var cur = {}; current.forEach(function (x) { cur[x[0]] = x[1]; });
    var letters = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-'];
    var html = '<h3>Letter scale</h3><div class="muted small">Minimum % for each letter, as written in the syllabus. Leave a box empty if the class doesn\'t use that letter (e.g. no plus/minus).</div><div class="card" style="margin-top:12px">' +
      letters.map(function (l) { return '<div class="row plain" style="min-height:48px"><div class="grow b" style="color:' + letterColor(l) + '">' + l + '</div><input data-l="' + l + '" inputmode="decimal" value="' + (cur[l] != null ? cur[l] : '') + '" style="width:90px;padding:8px 10px;border-radius:10px;border:0;background:var(--card2);text-align:right">&nbsp;%</div>'; }).join('') +
      '</div><div class="inl"><button class="btn sec" id="sePM">Fill UMaine +/-</button><button class="btn sec" id="seNoPM" style="margin-top:0">Fill 90/80/70/60</button></div><button class="btn" id="seSave">Save</button>';
    openSheet(html, function (sh) {
      function fill(map) { $$('[data-l]', sh).forEach(function (i) { i.value = map[i.dataset.l] != null ? map[i.dataset.l] : ''; }); }
      $('#sePM', sh).addEventListener('click', function () { var m = {}; BS.DEFAULT_SCALE.forEach(function (x) { m[x[0]] = x[1]; }); fill(m); });
      $('#seNoPM', sh).addEventListener('click', function () { fill({ A: 90, B: 80, C: 70, D: 60 }); });
      $('#seSave', sh).addEventListener('click', function () {
        var map = {}; $$('[data-l]', sh).forEach(function (i) { var v = parseFloat(i.value); if (isFinite(v)) map[i.dataset.l] = v; });
        var lst = letters.filter(function (l) { return map[l] != null; }), prev = Infinity;
        for (var k = 0; k < lst.length; k++) { if (!(map[lst[k]] < prev)) { toast('⚠️ Each letter needs a lower cutoff than the one above it', 4000); return; } prev = map[lst[k]]; }
        if (lst.length < 2) { toast('⚠️ Enter at least two letters'); return; }
        S.settings.scales[id] = lst.map(function (l) { return [l, map[l], BS.POINTS[l]]; }).concat([['F', 0, 0]]);
        save(); closeSheet(true); render(); courseSheet(id); toast('Scale saved ✓');
      });
    });
  }
  function sparkline(hist) {
    var pts = hist.slice(-20), W = 300, H = 44, min = Math.min.apply(null, pts.map(function (p) { return p[1]; })), max = Math.max.apply(null, pts.map(function (p) { return p[1]; }));
    if (max - min < 2) { min -= 1; max += 1; }
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + (pts.length > 1 ? i / (pts.length - 1) * W : 0).toFixed(1) + ' ' + (H - 4 - (p[1] - min) / (max - min) * (H - 8)).toFixed(1); }).join(' ');
    var delta = BS.round(pts[pts.length - 1][1] - pts[0][1], 1);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="width:100%;height:44px;margin-top:8px"><path d="' + d + '" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><div class="tiny muted">Trend since ' + h(fmtDay(pts[0][0])) + ': ' + (delta >= 0 ? '+' : '') + delta + '%</div>';
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function localInput(ms) { var d = new Date(ms); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function addItemSheet(existing) {
    var e = existing || {}, cs = courseList().filter(function (c) { return !c.hidden; });
    var t0 = BS.itemTime(e) || (function () { var d = new Date(Date.now() + DAY); d.setHours(23, 59, 0, 0); return d.getTime(); })();
    var html = '<h3>' + (existing ? 'Edit item' : 'Add your own') + '</h3><div class="muted small">For things that aren\'t in Brightspace — an exam announced in class, a paper copy assignment, a study group.</div><div class="card" style="margin-top:12px">' +
      '<div class="field"><label>Title</label><input id="aiT" value="' + h(e.title || '') + '" placeholder="e.g. Exam 3 (in class)"></div>' +
      '<div class="field"><div class="inl"><div><label>Type</label><select id="aiK">' + ['exam', 'quiz', 'assignment', 'discussion', 'task', 'event'].map(function (k) { return '<option value="' + k + '"' + ((e.kind || 'exam') === k ? ' selected' : '') + '>' + BS.KINDS[k].icon + ' ' + BS.KINDS[k].label + '</option>'; }).join('') + '</select></div>' +
      '<div><label>Class</label><select id="aiC"><option value="">None</option>' + cs.map(function (c) { return '<option value="' + h(c.id) + '"' + (e.courseId === c.id ? ' selected' : '') + '>' + h(c.short) + '</option>'; }).join('') + '</select></div></div></div>' +
      '<div class="field"><label>When (due date or exam start)</label><input id="aiD" type="datetime-local" value="' + localInput(t0) + '"></div>' +
      '<div class="field"><label>Length (exams/events, optional)</label><select id="aiL">' + [0, 50, 75, 90, 120, 180].map(function (m) { var cur = e.start && e.end ? Math.round((Date.parse(e.end) - Date.parse(e.start)) / MIN) : 0; return '<option value="' + m + '"' + (cur === m ? ' selected' : '') + '>' + (m ? m + ' min' : '—') + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>Details</label><textarea id="aiN" style="font:15px -apple-system,system-ui,sans-serif;min-height:60px">' + h(e.desc || '') + '</textarea></div></div>' +
      '<button class="btn" id="aiSave">' + (existing ? 'Save' : 'Add') + '</button>';
    openSheet(html, function (sh) {
      $('#aiT', sh).focus();
      $('#aiSave', sh).addEventListener('click', function () {
        var title = $('#aiT', sh).value.trim(), when = Date.parse($('#aiD', sh).value), len = +$('#aiL', sh).value, cid = $('#aiC', sh).value;
        if (!title) { toast('⚠️ Give it a title'); return; }
        if (!isFinite(when)) { toast('⚠️ Pick a date and time'); return; }
        var c = cs.filter(function (x) { return x.id === cid; })[0];
        var item = { key: e.key || ('me:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), title: title.slice(0, 200), kind: $('#aiK', sh).value, courseId: cid, course: c ? c.raw.name : '',
          due: new Date(when).toISOString(), start: len ? new Date(when).toISOString() : null, end: len ? new Date(when + len * MIN).toISOString() : null, desc: $('#aiN', sh).value.trim().slice(0, 2000), done: false, source: 'you' };
        S.custom = (S.custom || []).filter(function (x) { return x.key !== item.key; }).concat([item]);
        save(); pushCustom(); closeSheet(); render(); updateBadge();
        toast(existing ? 'Saved ✓' : 'Added ✓' + (backendReady() ? ' — going to your calendar too' : ''));
      });
    });
  }

  var PREP_DEFAULT = ['Find out the room, time & what to bring', 'List the topics / chapters covered', 'Review notes and slides', 'Redo homework & quiz problems', 'Do a practice exam or self-test', 'Ask the professor/TA about anything unclear', 'Make a one-page summary sheet', 'Sleep 7+ hours the night before'];
  function prepSheet(key) {
    var it = findItem(key); if (!it) return;
    var p = S.prep[key] || (S.prep[key] = { items: PREP_DEFAULT.map(function (t) { return { t: t, d: false }; }) });
    var t = BS.itemTime(it), left = t - Date.now(), d = Math.floor(left / DAY), hr = Math.floor((left % DAY) / HOUR);
    var blocks = studyPlan().blocks.filter(function (b) { return b.itemKey === key; });
    var done = p.items.filter(function (x) { return x.d; }).length;
    var html = '<div class="pill red">🎓 Exam prep</div><h3>' + h(it.title) + '</h3><div class="muted">' + h(it.course || '') + '</div>' +
      '<div class="card hero" style="margin-top:12px"><div class="lbl">Time left</div><div class="cd">' + (d > 0 ? d + 'd ' : '') + hr + 'h</div><div style="opacity:.9;margin-top:4px">' + h(whenFull(it)) + '</div></div>' +
      '<div class="dayhdr">Checklist · ' + done + '/' + p.items.length + '</div><div class="bar" style="margin:0 4px 8px"><i style="width:' + (p.items.length ? done / p.items.length * 100 : 0) + '%;background:var(--green)"></i></div><div class="card">' +
      p.items.map(function (x, i) { return '<div class="row plain' + (x.d ? ' done' : '') + '"><button class="check' + (x.d ? ' on' : '') + '" data-pi="' + i + '" aria-label="' + h(x.t) + '">' + (x.d ? '✓' : '') + '</button><div class="grow ttl">' + h(x.t) + '</div><button class="muted" data-pdel="' + i + '" aria-label="Remove">✕</button></div>'; }).join('') +
      '<div class="row plain"><input id="pNew" placeholder="Add your own…" style="flex:1;padding:9px 12px;border-radius:10px;border:0;background:var(--card2)"><button class="pill blue tap" style="padding:8px 12px" id="pAdd">Add</button></div></div>' +
      '<div class="dayhdr">Study blocks</div><div class="card">' + (blocks.length ? blocks.map(function (b) { var s0 = Date.parse(b.start); return '<div class="row plain"><div class="grow"><div class="b">' + h(dayLabel(s0)) + ', ' + h(fmtTime(s0)) + '</div><div class="small muted">' + h(b.focus) + '</div></div><span class="pill ' + (S.studyDone[b.id] ? 'green">✓ Studied' : S.added[b.id] ? 'blue">On calendar' : '">Suggested') + '</span></div>'; }).join('') : '<div class="empty small">No study time found — check Study settings.</div>') + '</div>' +
      '<button class="btn sec" data-x="study">Open Study planner</button>';
    openSheet(html, function (sh) {
      function again() { save(); render(); prepSheet(key); }
      $$('[data-pi]', sh).forEach(function (b) { b.addEventListener('click', function () { var x = p.items[+b.dataset.pi]; x.d = !x.d; if (x.d && p.items.every(function (y) { return y.d; })) toast('Fully prepped 🎉 Good luck!', 3500); again(); }); });
      $$('[data-pdel]', sh).forEach(function (b) { b.addEventListener('click', function () { p.items.splice(+b.dataset.pdel, 1); again(); }); });
      function add() { var v = $('#pNew', sh).value.trim(); if (v) { p.items.push({ t: v.slice(0, 200), d: false }); again(); } }
      $('#pAdd', sh).addEventListener('click', add); $('#pNew', sh).addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
      $('[data-x="study"]', sh).addEventListener('click', function () { closeSheet(); go('study'); });
    });
  }

  function missingSheet(key) {
    var m = missingList().filter(function (x) { return x.key === key; })[0]; if (!m) return;
    openSheet('<div class="pill red">⚠️ ' + (m.state === 'missing' ? 'Graded 0 · nothing submitted' : 'Past due · nothing submitted') + '</div><h3>' + h(m.title) + '</h3><div class="muted">' + h(m.course) + '</div>' +
      '<div class="card pad" style="margin-top:12px"><div>Was due <b>' + h(fmtFull(Date.parse(m.due))) + '</b></div>' + (m.points ? '<div class="small muted">Worth ' + m.points + ' points</div>' : '') +
      '<div class="small" style="margin-top:8px">Brightspace has no upload from you for this. If you turned it in on paper, by email, or with your group, it may just need to be entered — worth asking.</div></div>' +
      staffButtons(m.courseId, m.title) +
      (m.url ? '<a class="btn sec" target="_blank" rel="noopener" href="' + h(safeUrl(m.url)) + '">Open in Brightspace</a>' : '') +
      '<button class="btn sec" data-x="hide">It\'s sorted — hide this</button>', function (sh) {
      $('[data-x="hide"]', sh).addEventListener('click', function () { S.dismissed[key] = Date.now(); save(); closeSheet(); render(); });
    });
  }

  function newsSheet(idx) {
    var news = ((S.snapshot && S.snapshot.news) || []).filter(function (n) { return !S.settings.hidden[n.courseId]; });
    var n = news[idx]; if (!n) return;
    openSheet('<div class="muted small b">' + h(n.course) + '</div><h3>' + h(n.title) + '</h3><div class="muted small">' + (n.date ? h(fmtFull(Date.parse(n.date))) : '') + '</div><div class="card pad news" style="margin-top:12px">' + h(n.body || '(no text)') + '</div><a class="btn sec" target="_blank" rel="noopener" href="' + h(safeUrl(n.url)) + '">Open in Brightspace</a>');
  }

  function syncMenu() {
    var html = '<h3>Sync</h3><div class="card pad small">' +
      '<div>Brightspace data: <b>' + (S.snapshot ? h(ago(S.snapshot.fetchedAt)) : 'never') + '</b></div>' +
      (S.ics ? '<div>Calendar feed: <b>' + h(ago(S.ics.fetchedAt)) + '</b> (' + (S.ics.items || []).length + ' items)</div>' : '') +
      '<div>Google backend: <b>' + (backendReady() ? (S.lastFetch ? 'checked ' + h(rel(S.lastFetch)) : 'not checked yet') : 'not set up') + '</b></div>' +
      (S.backendInfo && S.backendInfo.lastSync ? '<div>Google Calendar sync: <b>' + h(ago(S.backendInfo.lastSync.at)) + '</b></div>' : '') +
      (S.snapshot && S.snapshot.errors && S.snapshot.errors.length ? '<div class="muted tiny" style="margin-top:6px">Skipped (not available to students): ' + h(S.snapshot.errors.slice(0, 6).join('; ')) + '</div>' : '') +
      '</div><div class="muted small" style="margin:0 4px 12px">Grades only update when you tap the <b>Brightside Sync</b> bookmark on Brightspace (Brightspace needs you logged in). Due dates can also update hourly through the calendar feed.</div>' +
      (backendReady() ? '<button class="btn" data-x="pull">Refresh from Google now</button><button class="btn sec" data-x="srv">Re-sync Google Calendar now</button>' : '') +
      '<a class="btn sec" href="' + h(safeUrl(((S.snapshot && S.snapshot.host) || 'https://courses.maine.edu') + '/d2l/home')) + '" target="_blank" rel="noopener">Open Brightspace</a><button class="btn sec" data-x="paste">Paste a sync</button>';
    openSheet(html, function (sh) {
      var p = $('[data-x="pull"]', sh); if (p) p.addEventListener('click', function () { closeSheet(); refresh(true); });
      var s = $('[data-x="srv"]', sh); if (s) s.addEventListener('click', function () { s.textContent = 'Syncing…'; api({ a: 'sync' }, 90000).then(function (r) { toast('Calendar: ' + r.calendar.created + ' added, ' + r.calendar.updated + ' updated'); closeSheet(); refresh(); }).catch(function (e) { toast('⚠️ ' + e.message); s.textContent = 'Re-sync Google Calendar now'; }); });
      $('[data-x="paste"]', sh).addEventListener('click', pasteSheet);
    });
  }

  function pasteSheet() {
    var html = '<h3>Paste a sync</h3><div class="muted small">On Brightspace, tap your <b>Brightside Sync</b> bookmark, then <b>Copy for Brightside app</b>. Then come back here.</div>' +
      '<button class="btn" style="margin-top:14px" data-x="clip">Paste from clipboard</button>' +
      '<div class="field" style="padding:12px 0 0"><label>…or paste it here</label><textarea id="pasteBox" placeholder="BS1:…"></textarea></div><button class="btn sec" data-x="box">Import</button>';
    openSheet(html, function (sh) {
      function done() { closeSheet(); go('home'); }
      function fail(e) { toast('⚠️ ' + (e && e.message || e), 4000); }
      $('[data-x="clip"]', sh).addEventListener('click', function () {
        if (!navigator.clipboard || !navigator.clipboard.readText) { fail('Clipboard not available — paste into the box instead.'); return; }
        navigator.clipboard.readText().then(importSnapshot).then(done).catch(fail);
      });
      $('[data-x="box"]', sh).addEventListener('click', function () { importSnapshot($('#pasteBox', sh).value).then(done).catch(fail); });
    });
  }

  // ---------- bookmarklet ----------
  var bmCache = null;
  function getBookmarklet() {
    var cfg = { app: APP_URL };
    if (backendReady()) { cfg.u = S.settings.backendUrl; cfg.t = S.settings.token; }
    var cfgJs = 'window.__BS_CFG=' + JSON.stringify(cfg) + ';';
    var loader = 'javascript:(function(){' + cfgJs + 'var s=document.createElement("script");s.src="' + APP_URL + 'bookmarklet.min.js?"+Date.now();s.onerror=function(){alert("Brightspace blocked the loader. In Brightside → Settings → Brightspace sync button, use the Full version instead.")};document.body.appendChild(s)})();';
    var full = (bmCache ? Promise.resolve(bmCache) : fetch('bookmarklet.min.js', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { bmCache = t; return t; }))
      .then(function (code) { return 'javascript:' + encodeBm(cfgJs + code); });
    return { loader: loader.replace(/%/g, '%25').replace(/#/g, '%23'), full: full };
  }
  function encodeBm(code) { return code.replace(/%/g, '%25').replace(/#/g, '%23').replace(/\n/g, ' '); }
  function copyText(txt, label) {
    var ok = function () { toast((label || 'Copied') + ' ✓'); };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(ok).catch(function () { fallbackCopy(txt); ok(); });
    fallbackCopy(txt); ok(); return Promise.resolve();
  }
  function fallbackCopy(txt) { var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); }

  function bookmarkletSheet() {
    var bm = getBookmarklet();
    var html = '<h3>Brightspace sync button</h3><div class="muted small">A bookmark you tap while you\'re on Brightspace. It reads your grades and due dates using your own login' + (backendReady() ? ' and sends them straight to your Google backend.' : ' and copies them for this app. (Set up the Google backend first if you want it to send automatically — then copy this again.)') + '</div>' +
      '<div class="dayhdr">On iPhone (Safari)</div><div class="card pad"><ol class="steps">' +
      '<li>Tap <b>Copy sync button</b> below.</li><li>In Safari, open any page, tap the <b>Share</b> button → <b>Add Bookmark</b>, name it <b>Brightside Sync</b>, Save.</li>' +
      '<li>Open Bookmarks, tap <b>Edit</b>, tap <b>Brightside Sync</b>, clear the address and paste. Done.</li>' +
      '<li>To sync: go to <b>courses.maine.edu</b>, log in, open Bookmarks and tap <b>Brightside Sync</b>.</li></ol></div>' +
      '<button class="btn" data-x="loader">Copy sync button</button>' +
      '<div class="dayhdr">On a Mac or PC</div><div class="card pad small">Drag this to your bookmarks bar: <a id="bmDrag" href="#" style="display:inline-block;padding:6px 12px;border-radius:10px;background:var(--accent);color:#fff;font-weight:600;margin:4px 0">☀️ Brightside Sync</a><br>Then click it on Brightspace. It works great from a laptop too — your phone gets the data through Google.</div>' +
      '<div class="dayhdr">If it doesn\'t run</div><div class="card pad small">Some school sites block loading code from another site. The full version has everything inside the bookmark (it\'s long, but works the same).<button class="btn sec" style="margin-top:10px" data-x="full">Copy full version</button></div>';
    openSheet(html, function (sh) {
      $('#bmDrag', sh).setAttribute('href', bm.loader);
      $('#bmDrag', sh).addEventListener('click', function (e) { e.preventDefault(); toast('Drag it to your bookmarks bar'); });
      $('[data-x="loader"]', sh).addEventListener('click', function () { copyText(bm.loader, 'Sync button copied'); S.bookmarkCopied = Date.now(); save(); });
      var fb = $('[data-x="full"]', sh);
      fb.addEventListener('click', function () {
        // iOS needs the clipboard write inside the tap, so use cached text when possible
        if (bmCache) { copyText('javascript:' + encodeBm('window.__BS_CFG=' + JSON.stringify(backendReady() ? { app: APP_URL, u: S.settings.backendUrl, t: S.settings.token } : { app: APP_URL }) + ';' + bmCache), 'Full version copied'); return; }
        bm.full.then(function (t) { return copyText(t, 'Full version copied'); }).catch(function (e) { toast('⚠️ ' + e.message); });
      });
      bm.full.catch(function () {});
    });
  }

  function newToken() {
    var a = new Uint8Array(24); (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  var backendCode = null;
  function loadBackendCode() { return backendCode ? Promise.resolve(backendCode) : fetch('loader.gs', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }).then(function (t) { backendCode = t; return t; }); }
  function personalCode(code) {
    if (!S.settings.pendingToken) { S.settings.pendingToken = S.settings.token || newToken(); save(); }
    return code.replace('__TOKEN__', S.settings.pendingToken);
  }
  function connectBackend(url, tok, btn) {
    var old = { u: S.settings.backendUrl, t: S.settings.token };
    S.settings.backendUrl = url; S.settings.token = tok;
    if (btn) { btn.textContent = 'Connecting… (first time takes ~20 s)'; btn.disabled = true; }
    return api({ a: 'status' }, 90000).then(function (j) {
      S.backendInfo = { tz: j.tz, email: j.email, version: j.version, backend: j.backend, hasIcs: j.hasIcs, lastSync: j.lastSync }; S.connectedAt = Date.now();
      S.settings.pendingToken = ''; save();
      pushPrefs(); if ((S.custom || []).length) pushCustom();
      toast('Connected to ' + (j.email || 'Google') + ' ✓', 3500);
      refresh();
      return j;
    }).catch(function (err) {
      S.settings.backendUrl = old.u; S.settings.token = old.t; save();
      if (btn) { btn.textContent = 'Connect'; btn.disabled = false; }
      var m = err.name === 'AbortError' ? 'Timed out — try again' : err.message;
      if (/Wrong token/.test(m)) m = 'Token doesn\'t match. Copy the backend code again from this screen, paste it over everything in Apps Script, then Deploy → Manage deployments → ✏️ → Version: New version → Deploy.';
      if (/web page/.test(m)) m = 'Google showed a sign-in page instead. In Deploy settings, “Who has access” must be “Anyone” (not “Anyone with Google account”). If your school account doesn\'t offer “Anyone”, use a personal Gmail.';
      if (err.name === 'TypeError' || /load failed|failed to fetch|networkerror/i.test(m)) { loadFailedSheet(url, tok); throw err; }
      toast('⚠️ ' + m, 8000); throw err;
    });
  }
  function backendSheet() {
    var st = S.settings, connected = backendReady();
    var html = '<h3>Google backend</h3><div class="muted small">Your own free helper inside your Google account. It puts every deadline in Google Calendar with reminders that ring on your phone, sends the emails you choose, finds your free time for studying, and keeps your latest sync so the app can load it anywhere.</div>';
    if (connected) {
      var bi = S.backendInfo || {};
      html += '<div class="card pad" style="margin-top:14px"><div class="b">✅ Connected' + (bi.email ? ' to ' + h(bi.email) : '') + '</div><div class="small muted">' + (bi.lastSync ? 'Calendar last synced ' + h(ago(bi.lastSync.at)) : 'Waiting for first calendar sync') + (bi.backend && bi.backend < 3 ? ' · <b style="color:var(--orange)">update available</b>' : '') + '</div></div>' +
        '<div class="dayhdr">Hourly due-date updates (optional)</div><div class="card"><div class="field"><label>Brightspace calendar feed link</label><input id="icsUrl" placeholder="https://courses.maine.edu/d2l/le/calendar/feed/…" autocapitalize="off" autocorrect="off" spellcheck="false" value=""></div><div class="small muted" style="padding:0 16px 12px">In Brightspace: <b>Calendar</b> → <b>Subscribe</b> (or the ⚙ menu) → copy the link. ' + (bi.hasIcs ? '<b>A feed is already connected.</b>' : '') + '</div><div style="padding:0 16px 14px"><button class="btn sec" id="icsSave">' + (bi.hasIcs ? 'Replace feed' : 'Save feed') + '</button></div></div>' +
        '<div class="dayhdr">iPhone Calendar (optional)</div><div class="card pad small">Subscribe in the iPhone Calendar app to get <b>native iPhone alerts</b> for every deadline (uses your Calendar reminder choices). Not needed if you already see the Google “Brightspace” calendar on your phone.<button class="btn sec" style="margin-top:10px" data-x="webcal">📅 Subscribe on this iPhone</button></div>' +
        '<button class="btn sec" data-x="restore">Restore settings from Google</button><button class="btn sec" data-x="upd">Update backend code</button><button class="btn danger" data-x="disc">Disconnect</button>';
    } else {
      html += '<div class="card pad" style="margin-top:14px"><ol class="steps">' +
        '<li><b>Copy the code.</b> It\'s short (about 30 lines) and already has your private password in it.<button class="btn" style="margin-top:8px" data-x="copy">1 · Copy backend code</button></li>' +
        '<li><b>Open Apps Script</b> with your personal Gmail.<a class="btn sec" style="margin-top:8px" href="https://script.new" target="_blank" rel="noopener">2 · Open script.new</a><div class="tiny muted" style="margin-top:6px">On iPhone: tap <b>aA</b> in Safari\'s address bar → <b>Request Desktop Website</b> first, or the editor won\'t paste properly.</div></li>' +
        '<li>Delete the sample <code>function myFunction…</code>, <b>paste</b>, and tap <b>Save</b> 💾. Check: the first line should read <code>/* ☀️ BRIGHTSIDE BACKEND</code>.</li>' +
        '<li><b>Deploy</b> → <b>New deployment</b> → ⚙ → <b>Web app</b>. Execute as <b>Me</b>, Who has access <b>Anyone</b> → <b>Deploy</b>.</li>' +
        '<li><b>Authorize access</b> → your account → <b>Advanced</b> → <b>Go to project (unsafe)</b> → <b>Allow</b>. (Google says “unsafe” for any personal script.)</li>' +
        '<li>Copy the <b>Web app URL</b> and paste it here:</li></ol>' +
        '<div class="field" style="padding:0"><input id="bUrl" placeholder="https://script.google.com/macros/s/…/exec" autocapitalize="off" autocorrect="off" spellcheck="false" value="' + h(st.backendUrl) + '"></div>' +
        '<button class="btn" style="margin-top:10px" data-x="connect">Connect</button></div>' +
        '<details style="margin:6px 4px"><summary class="small muted">Already have a backend with a different token?</summary><div class="field" style="padding:8px 0"><input id="bTok" placeholder="token from the Apps Script log" autocapitalize="off" autocorrect="off" spellcheck="false" value="' + h(st.token || '') + '"></div></details>' +
        '<div class="muted tiny" style="margin:12px 4px">If your @maine.edu account won\'t allow “Anyone”, do this with a personal Gmail. Your token is like a password; it only lives on this phone, in the bookmark and in your script.</div>';
    }
    openSheet(html, function (sh) {
      var cp = $('[data-x="copy"]', sh), upd = $('[data-x="upd"]', sh);
      loadBackendCode().catch(function () {});
      function doCopy(btn) {
        if (backendCode) { copyText(personalCode(backendCode), 'Backend code copied'); if (btn) btn.textContent = '✓ Copied — now step 2'; return; }
        loadBackendCode().then(function (c) { return copyText(personalCode(c), 'Backend code copied'); }).catch(function (e) { toast('⚠️ ' + e.message); });
      }
      if (cp) cp.addEventListener('click', function () { doCopy(cp); });
      if (upd) upd.addEventListener('click', function () {
        if (backendCode) copyText(backendCode.replace('__TOKEN__', S.settings.token), 'Code copied');
        openSheet('<h3>Update the backend</h3><div class="card pad"><ol class="steps"><li>The new code is copied.</li><li>Open your Brightside project at <a href="https://script.google.com/home" target="_blank" rel="noopener">script.google.com</a>, select all, paste, Save.</li><li><b>Deploy → Manage deployments → ✏️ → Version: New version → Deploy.</b> The URL stays the same.</li></ol></div><button class="btn" data-close>Done</button>');
      });
      var cn = $('[data-x="connect"]', sh);
      if (cn) cn.addEventListener('click', function () {
        var url = $('#bUrl', sh).value.trim(), tokIn = ($('#bTok', sh) && $('#bTok', sh).value.trim()) || '';
        if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(url)) { toast('⚠️ Paste the Web app URL — it starts with https://script.google.com/', 4000); return; }
        if (!/\/exec(\?|$)/.test(url)) { toast('⚠️ Use the Web app URL that ends in /exec (not the editor link)', 4500); return; }
        if (/\/a\/macros\//.test(url) && !S.schoolWarned) { S.schoolWarned = 1; save(); openSheet('<h3>That\'s a school-account script</h3><div class="muted">Links with <code>/a/macros/…</code> belong to a school Google account (like @maine.edu). Schools usually block outside apps from reaching them, which shows up as “Load failed” or “unable to open the file”.</div><div class="card pad" style="margin-top:12px"><b>Fix:</b> redo the setup with a <b>personal Gmail</b>. Open script.new in a private tab, sign in with Gmail, paste the code, deploy with access set to <b>Anyone</b>, and use that link. Your school calendar still works: add the personal Gmail calendar to your phone, or share the “Brightspace” calendar with your school account.</div><button class="btn sec" data-close>OK</button>'); return; }
        var tok = tokIn || S.settings.pendingToken;
        if (!tok) { toast('⚠️ Tap “Copy backend code” first (it makes your password)'); return; }
        connectBackend(url, tok, cn).then(function (j) {
        closeSheet(true); render();
        var fresh = !(S.custom || []).length && !Object.keys(S.notes || {}).length && !Object.keys(S.goals || {}).length;
        if (fresh && (j.backend || 1) >= 4) restoreFromGoogle(true).then(function (r) { if (!r) nextStepAfterBackend(); }); else nextStepAfterBackend();
      }).catch(function () {});
      });
      var ic = $('#icsSave', sh);
      if (ic) ic.addEventListener('click', function () {
        var u = $('#icsUrl', sh).value.trim(); if (!u) { toast('Paste the feed link first'); return; }
        ic.textContent = 'Checking…';
        fetch(S.settings.backendUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ t: S.settings.token, a: 'ics', url: u }) }).then(function (r) { return r.json(); })
          .then(function (j) { if (!j.ok) throw new Error(j.error); S.backendInfo = S.backendInfo || {}; S.backendInfo.hasIcs = true; save(); toast('Feed connected ✓ ' + j.items + ' items found', 3500); closeSheet(); refresh(); })
          .catch(function (e) { ic.textContent = 'Save feed'; toast('⚠️ ' + e.message, 4500); });
      });
      var wc = $('[data-x="webcal"]', sh); if (wc) wc.addEventListener('click', function () { location.href = S.settings.backendUrl.replace(/^https:/, 'webcal:') + '?t=' + encodeURIComponent(S.settings.token) + '&a=ics'; });
      var rs = $('[data-x="restore"]', sh); if (rs) rs.addEventListener('click', function () { restoreFromGoogle(false); });
      var d = $('[data-x="disc"]', sh); if (d) d.addEventListener('click', function () { if (!confirm('Disconnect the Google backend from this phone? (Your script keeps running; delete it at script.google.com if you want it gone.)')) return; S.settings.backendUrl = ''; S.settings.token = ''; S.busy = []; S.studyEvents = []; save(); closeSheet(); render(); });
    });
  }
  // "Load failed" = Google answered with a page the app isn't allowed to read. Opening the link shows which page it is.
  function loadFailedSheet(url, tok) {
    var test = url + (url.indexOf('?') < 0 ? '?' : '&') + 't=' + encodeURIComponent(tok) + '&a=status';
    var html = '<h3>Google blocked the connection</h3><div class="muted">Your script is reachable, but Google showed it a page instead of answering. Tap the button below: it opens the same link in Safari so you can see that page.</div>' +
      '<a class="btn" style="margin-top:14px" href="' + h(test) + '" target="_blank" rel="noopener">Open test link</a>' +
      '<div class="dayhdr">What you might see → what to do</div><div class="card">' +
      [['A Google <b>sign-in page</b>, or “You need access”', 'In Apps Script: <b>Deploy → Manage deployments → ✏️</b>. Set <b>Execute as: Me</b> and <b>Who has access: Anyone</b> (not “Anyone with Google account”, not “University of Maine System”) → <b>Deploy</b>. If “Anyone” isn\'t in the list, your school account blocks it. Redo setup with a personal Gmail; it\'s the same steps.'],
       ['“<b>Authorization is required</b>”', 'In the Apps Script editor, pick <b>setup</b> in the function menu → <b>Run</b> → <b>Review permissions</b> → your account → <b>Advanced</b> → <b>Go to project</b> → <b>Allow</b>. Then try Connect again.'],
       ['“Script function not found: <b>doGet</b>”', 'The code didn\'t make it into the project before deploying (common with the iPhone editor). Tap <b>aA → Request Desktop Website</b>, open your project, paste the code again and check that the first line reads <code>/* ☀️ BRIGHTSIDE BACKEND</code>. Tap <b>Save 💾</b>, then <b>Deploy → New deployment</b> and use the new link.'],
       ['<code>{"ok":false,"error":"bad token"}</code>', 'The script has a different password. Tap <b>Copy backend code</b> again, paste over everything in the editor, Save, then deploy a <b>New version</b>.'],
       ['<code>{"ok":true, …}</code>', 'It works from Safari. Go back and tap <b>Connect</b> again. If it still fails, turn off any VPN or content blocker for script.google.com and try once more.']]
        .map(function (r) { return '<div class="row plain" style="display:block"><div class="b small" style="margin-bottom:3px">' + r[0] + '</div><div class="small muted">' + r[1] + '</div></div>'; }).join('') +
      '</div><div class="tiny muted" style="margin:10px 4px">The URL must be the <b>Web app</b> URL ending in <code>/exec</code>. After any change in Apps Script, deploy a <b>New version</b>. Changes don\'t apply to the old one.</div>' +
      '<button class="btn sec" data-x="retry">Try Connect again</button><button class="btn sec" data-x="back">Back to setup steps</button>';
    openSheet(html, function (sh) {
      $('[data-x="retry"]', sh).addEventListener('click', function (e) { connectBackend(url, tok, e.target).then(function () { closeSheet(true); render(); nextStepAfterBackend(); }).catch(function () {}); });
      $('[data-x="back"]', sh).addEventListener('click', function () { S.settings.backendUrl = ''; backendSheet(); setTimeout(function () { var i = $('#bUrl'); if (i) i.value = url; }, 50); });
    });
  }
  function nextStepAfterBackend() {
    openSheet('<div style="font-size:44px;margin-top:6px">🎉</div><h3>Google is connected</h3><div class="muted">Calendars “Brightspace” and “Study (Brightside)” were created in your Google account and an hourly update is running.</div>' +
      '<div class="card pad" style="margin-top:14px"><b>Next:</b> add the Brightspace sync button. It now sends straight to Google, so syncing from your laptop or phone both work.</div>' +
      '<button class="btn" data-x="bm">Set up the sync button</button><button class="btn sec" data-x="nt">Choose notifications & emails</button>', function (sh) {
      $('[data-x="bm"]', sh).addEventListener('click', bookmarkletSheet);
      $('[data-x="nt"]', sh).addEventListener('click', function () { notifSheet('cal'); });
    });
  }

  function setupSheet() {
    var steps = [
      { done: standalone(), title: 'Add Brightside to your Home Screen', sub: standalone() ? 'Done — you\'re in the Home Screen app.' : 'In Safari: tap Share (□↑) → Add to Home Screen → Add. Then open Brightside from your Home Screen and continue there (Safari and the Home Screen app keep separate data).', go: standalone() ? null : 'a2hs' },
      { done: backendReady(), title: 'Connect Google (recommended)', sub: 'Calendar + reminders that ring any time, emails, free-time study planning. ~3 minutes.', go: 'backend' },
      { done: !!S.bookmarkCopied || !!S.snapshot, title: 'Add the Brightspace sync button', sub: 'A Safari bookmark that reads your grades and due dates with your own login.', go: 'bookmarklet' },
      { done: !!S.snapshot, title: 'Run it on courses.maine.edu', sub: S.snapshot ? 'Last sync ' + ago(S.snapshot.fetchedAt) + '.' : 'Log in, open Bookmarks, tap “Brightside Sync”.', go: 'brightspace' },
      { done: !!(S.settings.notify || (backendReady() && S.prefsSyncedAt)), title: 'Pick your notifications', sub: 'Phone alerts, calendar reminders and emails — per type, per class.', go: 'notifs' }
    ];
    var n = steps.filter(function (x) { return x.done; }).length;
    var html = '<h3>Setup</h3><div class="muted small">' + n + ' of ' + steps.length + ' done</div><div class="bar" style="height:8px;margin:8px 0 14px"><i style="width:' + (n / steps.length * 100) + '%;background:var(--green)"></i></div><div class="card">' +
      steps.map(function (x, i) { return '<div class="row tap" data-go="' + (x.go || '') + '"><div class="kicon" style="background:' + (x.done ? 'var(--green)' : 'var(--card2)') + ';color:#fff;font-weight:700">' + (x.done ? '✓' : '<span style="color:var(--sub)">' + (i + 1) + '</span>') + '</div><div class="grow"><div class="b">' + h(x.title) + '</div><div class="small muted">' + h(x.sub) + '</div></div>' + (x.go ? '<span class="chev">›</span>' : '') + '</div>'; }).join('') +
      '</div><div class="muted small" style="margin:6px 4px 14px">Skipping Google? The sync button can copy data straight into the app instead — you just won\'t get calendar reminders, emails or busy-time-aware study plans.</div>' +
      '<button class="btn sec" data-x="demo">' + (S.demo ? 'Turn off sample data' : 'Look around with sample data first') + '</button>';
    openSheet(html, function (sh) {
      $$('[data-go]', sh).forEach(function (r) { r.addEventListener('click', function () {
        var g = r.dataset.go;
        if (g === 'backend') backendSheet(); else if (g === 'bookmarklet') bookmarkletSheet(); else if (g === 'notifs') notifSheet();
        else if (g === 'brightspace') window.open('https://courses.maine.edu/d2l/home', '_blank');
        else if (g === 'a2hs') openSheet('<h3>Add to Home Screen</h3><div class="card pad"><ol class="steps"><li>Open <b>aleggies.github.io/brightside</b> in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (square with an arrow).</li><li>Scroll and tap <b>Add to Home Screen</b> → <b>Add</b>.</li><li>Open <b>Brightside</b> from your Home Screen and do the rest of setup there.</li></ol></div><button class="btn" data-x="cp">Copy the link</button><button class="btn sec" data-close>OK</button>', function (s3) { $('[data-x="cp"]', s3).addEventListener('click', function () { copyText(APP_URL, 'Link copied'); }); });
      }); });
      $('[data-x="demo"]', sh).addEventListener('click', function () { toggleDemo(); closeSheet(); });
    });
  }

  function studySettingsSheet() {
    var st = S.settings.study;
    function opt(v, cur, label) { return '<option value="' + v + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + label + '</option>'; }
    var hours = []; for (var i = 5; i <= 24; i++) hours.push(i);
    function hl(x) { return x === 24 ? 'midnight' : x === 12 ? 'noon' : (x % 12) + (x < 12 ? ' AM' : ' PM'); }
    var html = '<h3>Study settings</h3><div class="card">' +
      '<div class="field"><div class="inl"><div><label>Earliest</label><select id="sDS">' + hours.slice(0, -1).map(function (x) { return opt(x, st.dayStart, hl(x)); }).join('') + '</select></div><div><label>Latest</label><select id="sDE">' + hours.slice(1).map(function (x) { return opt(x, st.dayEnd, hl(x)); }).join('') + '</select></div></div></div>' +
      '<div class="field"><div class="inl"><div><label>Block length</label><select id="sBL">' + [30, 45, 60, 90, 120].map(function (x) { return opt(x, st.blockMin, x + ' min'); }).join('') + '</select></div><div><label>Start studying</label><select id="sDB">' + [2, 3, 4, 5, 7].map(function (x) { return opt(x, st.daysBefore, x + ' days before'); }).join('') + '</select></div></div></div>' +
      '<div class="field"><label>I prefer to study</label><select id="sPF">' + opt('morning', st.prefer, 'Mornings') + opt('afternoon', st.prefer, 'Afternoons') + opt('evening', st.prefer, 'Evenings') + opt('any', st.prefer, 'Whenever (earliest free)') + '</select></div>' +
      '<div class="row plain"><div class="grow">Also plan time for assignments & quizzes</div><label class="switch"><input type="checkbox" id="sIA"' + (st.includeAssignments ? ' checked' : '') + '><i></i></label></div></div>' +
      '<button class="btn" data-close>Done</button>';
    openSheet(html, function (sh) {
      function upd() {
        var ds = +$('#sDS', sh).value, de = +$('#sDE', sh).value; if (de <= ds) { de = Math.min(24, ds + 2); $('#sDE', sh).value = de; }
        S.settings.study = { dayStart: ds, dayEnd: de, blockMin: +$('#sBL', sh).value, daysBefore: +$('#sDB', sh).value, prefer: $('#sPF', sh).value, includeAssignments: $('#sIA', sh).checked };
        save(); render();
      }
      $$('select,input', sh).forEach(function (x) { x.addEventListener('change', upd); });
    });
  }

  var LEADS = [[10080, '1 wk'], [4320, '3 days'], [2880, '2 days'], [1440, '1 day'], [720, '12 hr'], [360, '6 hr'], [180, '3 hr'], [120, '2 hr'], [60, '1 hr'], [30, '30 min']];
  var pushPrefsT = null;
  function pushPrefs() {
    clearTimeout(pushPrefsT);
    pushPrefsT = setTimeout(function () {
      if (!backendReady()) return;
      var P = S.settings.prefs;
      queue('prefs', { prefs: { cal: P.cal, email: P.email, muted: P.muted } }, 'prefs'); S.prefsSyncedAt = Date.now(); S.prefsDirty = false; save();
    }, 1200);
  }
  function chipRow(group, kind) {
    var arr = S.settings.prefs[group][kind] || [];
    return '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">' + LEADS.map(function (x) {
      var on = arr.indexOf(x[0]) >= 0;
      return '<button class="pill tap' + (on ? ' blue' : '') + '" style="padding:6px 10px;font-size:13px" data-chip="' + group + ':' + kind + ':' + x[0] + '" aria-pressed="' + on + '">' + x[1] + '</button>';
    }).join('') + '</div>';
  }
  function sw(id, on, label, sub) {
    return '<div class="row plain"><div class="grow"><div class="b">' + label + '</div>' + (sub ? '<div class="small muted">' + sub + '</div>' : '') + '</div><label class="switch"><input type="checkbox" data-pref="' + id + '"' + (on ? ' checked' : '') + '><i></i></label></div>';
  }
  function notifSheet(section) {
    var P = S.settings.prefs, E = P.email, tabSel = section || ui.notifTab || 'phone';
    ui.notifTab = tabSel;
    var kinds = KIND_KEYS.map(function (k) { return [k, BS.KINDS[k]]; });
    var html = '<h3>Notifications & emails</h3><div class="seg" style="margin-top:8px">' + [['phone', '📱 Phone'], ['cal', '📅 Calendar'], ['email', '✉️ Email'], ['classes', '🔕 Classes']].map(function (x) { return '<button data-ntab="' + x[0] + '" class="' + (tabSel === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (tabSel === 'phone') {
      html += '<div class="muted small" style="margin:0 4px 10px">Alerts from the Brightside app itself. Tap the times you want; tap again to turn one off. None selected = no alerts for that type.</div>' +
        '<div class="card">' + sw('notify', S.settings.notify, 'Allow phone notifications', 'iPhone shows these while Brightside is open or reopened (Apple limits web apps). For alerts any time, also turn on Calendar reminders or Email.') + '</div>' +
        '<div class="card">' + kinds.map(function (k) { return '<div class="field"><label>' + k[1].icon + ' ' + PLURAL[k[0]] + '</label>' + chipRow('app', k[0]) + '</div>'; }).join('') + '</div>' +
        '<div class="card">' + sw('appGrades', P.appGrades, '📊 New grades', 'When a sync brings in a new or changed grade') + sw('appMissing', P.appMissing, '⚠️ Missing work', 'When a sync finds past-due work with nothing submitted') + sw('appStale', P.appStale, '🔄 Grades getting old', 'A nudge when you haven\'t synced in 4+ days') + sw('appNews', P.appNews, '📣 New announcements', '') + '</div>' +
        '<div class="card">' + sw('quietOn', P.quiet.on, '🌙 Quiet hours', 'No phone alerts during these hours (they\'ll show when quiet hours end)') +
        '<div class="field"><div class="inl"><div><label>From</label><select data-quiet="from">' + hoursOpts(P.quiet.from) + '</select></div><div><label>Until</label><select data-quiet="to">' + hoursOpts(P.quiet.to) + '</select></div></div></div></div>' +
        '<button class="btn sec" data-x="testn">Send a test notification</button>';
    } else if (tabSel === 'cal') {
      html += '<div class="muted small" style="margin:0 4px 10px">Reminders on the events your Google backend puts in the <b>Brightspace</b> calendar. These ring on your phone any time, even with Brightside closed (Google Calendar app or iPhone Calendar with your Google account). Up to 5 per type.</div>' +
        (backendReady() ? '' : '<div class="banner"><span>☁️</span><div>Needs the Google backend. Your choices are saved and will apply once it\'s connected.</div></div>') +
        '<div class="card">' + kinds.map(function (k) { return '<div class="field"><label>' + k[1].icon + ' ' + PLURAL[k[0]] + '</label>' + chipRow('cal', k[0]) + '</div>'; }).join('') + '</div>';
    } else if (tabSel === 'email') {
      html += '<div class="muted small" style="margin:0 4px 10px">Emails your Google backend sends to ' + h(S.backendInfo && S.backendInfo.email || 'your Google account') + '.</div>' +
        (backendReady() ? '' : '<div class="banner"><span>☁️</span><div>Needs the Google backend. Your choices are saved and will apply once it\'s connected.</div></div>') +
        '<div class="card">' + sw('e.newItems', E.newItems, '🆕 New items posted', 'When a new assignment, quiz, exam… appears on Brightspace') +
        '<div class="field"><label>Which kinds</label><div style="display:flex;flex-wrap:wrap;gap:6px">' + kinds.map(function (k) { var on = E.newItemKinds[k[0]] !== false; return '<button class="pill tap' + (on ? ' blue' : '') + '" style="padding:6px 10px;font-size:13px" data-ekind="' + k[0] + '" aria-pressed="' + on + '">' + k[1].icon + ' ' + k[1].label + '</button>'; }).join('') + '</div></div></div>' +
        '<div class="card">' + sw('e.newGrades', E.newGrades, '📊 New grades', 'Checked every time you run the sync button') + sw('e.missing', E.missing, '⚠️ Missing work', 'When a sync finds past-due work with nothing submitted') + sw('e.news', E.news, '📣 New announcements', '') + sw('e.examCountdown', E.examCountdown, '🎓 Exam heads-up', '3 days before each exam, with your study blocks') + sw('e.weekly', E.weekly, '🗓️ Weekly preview', 'Sunday evening: everything due in the coming week') +
        sw('e.digest', E.digest, '☀️ Morning digest', 'Each morning: what\'s due today and tomorrow') +
        '<div class="field"><label>Morning digest time</label><select data-pref="e.digestHour">' + hoursOpts(E.digestHour) + '</select></div></div>' +
        (backendReady() ? '<button class="btn sec" data-x="teste">Send a test email</button>' : '');
    } else {
      var cs = courseList();
      html += '<div class="muted small" style="margin:0 4px 10px">Mute a class to stop all alerts, reminders and emails for it (its deadlines still show in the app and calendar).</div><div class="card">' +
        (cs.length ? cs.map(function (c) { return '<div class="row plain"><span class="cdot" style="background:' + courseColor(c.id) + '"></span><div class="grow ell">' + h(c.name) + '</div><label class="switch" aria-label="Alerts for ' + h(c.short) + '"><input type="checkbox" data-mute="' + h(c.id) + '"' + (P.muted[c.id] ? '' : ' checked') + '><i></i></label></div>'; }).join('') : '<div class="empty small">Sync Brightspace first to see your classes.</div>') + '</div>';
    }
    html += '<div class="tiny muted center" style="margin-top:10px">' + (backendReady() ? (S.prefsDirty ? '⚠️ Not yet sent to Google — will retry' : 'Saved · synced to your Google backend') : 'Saved on this phone') + '</div>';
    openSheet(html, function (sh) {
      $$('[data-ntab]', sh).forEach(function (b) { b.addEventListener('click', function () { notifSheet(b.dataset.ntab); }); });
      $$('[data-chip]', sh).forEach(function (b) { b.addEventListener('click', function () {
        var p = b.dataset.chip.split(':'), arr = P[p[0]][p[1]].slice(), m = +p[2], i = arr.indexOf(m);
        if (i >= 0) arr.splice(i, 1); else { if (p[0] === 'cal' && arr.length >= 5) { toast('Google allows up to 5 reminders'); return; } arr.push(m); }
        arr.sort(function (a, b) { return b - a; }); P[p[0]][p[1]] = arr; save(); if (p[0] === 'cal') pushPrefs();
        b.classList.toggle('blue', i < 0); b.setAttribute('aria-pressed', String(i < 0));
      }); });
      $$('[data-ekind]', sh).forEach(function (b) { b.addEventListener('click', function () { var k = b.dataset.ekind, on = E.newItemKinds[k] === false; E.newItemKinds[k] = on; b.classList.toggle('blue', on); save(); pushPrefs(); }); });
      $$('[data-pref]', sh).forEach(function (el) { el.addEventListener('change', function () {
        var k = el.dataset.pref, v = el.type === 'checkbox' ? el.checked : +el.value;
        if (k === 'notify') {
          if (v && 'Notification' in window) Notification.requestPermission().then(function (pm) { S.settings.notify = pm === 'granted'; if (pm !== 'granted') { el.checked = false; toast('iPhone said no — allow it in Settings → Notifications → Brightside (only works from the Home Screen app)', 5000); } save(); });
          else if (v) { el.checked = false; toast('Notifications need Brightside opened from your Home Screen', 4500); }
          else { S.settings.notify = false; save(); }
          return;
        }
        if (k === 'quietOn') P.quiet.on = v; else if (k.indexOf('e.') === 0) { E[k.slice(2)] = v; pushPrefs(); } else P[k] = v;
        save();
      }); });
      $$('[data-quiet]', sh).forEach(function (el) { el.addEventListener('change', function () { P.quiet[el.dataset.quiet] = +el.value; save(); }); });
      $$('[data-mute]', sh).forEach(function (el) { el.addEventListener('change', function () { if (el.checked) delete P.muted[el.dataset.mute]; else P.muted[el.dataset.mute] = true; save(); pushPrefs(); }); });
      var tn = $('[data-x="testn"]', sh); if (tn) tn.addEventListener('click', function () { notify('☀️ Brightside test', 'Notifications work. You\'ll get alerts like this before things are due.', 'test-' + Date.now(), true); });
      var te = $('[data-x="teste"]', sh); if (te) te.addEventListener('click', function () { te.textContent = 'Sending…'; api({ a: 'testEmail' }).then(function () { toast('Test email sent ✓ — check your inbox'); te.textContent = 'Send a test email'; }).catch(function (e) { toast('⚠️ ' + e.message); te.textContent = 'Send a test email'; }); });
    });
  }
  function hr12(x) { x = +x; return x === 0 || x === 24 ? '12 AM' : x === 12 ? 'noon' : (x % 12) + (x < 12 ? ' AM' : ' PM'); }
  function hoursOpts(cur) { var o = ''; for (var i = 0; i < 24; i++) o += '<option value="' + i + '"' + (+cur === i ? ' selected' : '') + '>' + (i === 0 ? '12 AM' : i === 12 ? 'Noon' : (i % 12) + (i < 12 ? ' AM' : ' PM')) + '</option>'; return o; }
  function inQuiet(now) { var q = S.settings.prefs.quiet; if (!q || !q.on) return false; var hr = new Date(now || Date.now()).getHours(); return q.from > q.to ? (hr >= q.from || hr < q.to) : (hr >= q.from && hr < q.to); }
  // One place that shows a notification (system notification if allowed, otherwise an in-app banner)
  function notify(title, body, tag, force) {
    logNotif(title, body);
    if (!force && inQuiet()) return false;
    if (S.settings.notify && 'Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
      var dest = /^📊/.test(title) ? '#grades' : /^(📣|☀️|🔄)/.test(title) ? '#home' : /^⏱/.test(title) ? '#study' : '#todo';
      navigator.serviceWorker.ready.then(function (reg) { return reg.showNotification(title, { body: body, tag: tag, icon: 'icon-192.png', badge: 'icon-192.png', data: { hash: dest } }); }).catch(function () { toast(title + ' — ' + body, 4500); });
      return true;
    }
    toast(title + (body ? ' — ' + body.split('\n')[0] : ''), 4500); return true;
  }
  function logNotif(title, body) { S.notifLog = [{ at: Date.now(), t: title, b: body }].concat(S.notifLog || []).slice(0, 50); save(); }

  // ---------- focus timer ----------
  var tick = null;
  function timerLeft() { var T = S.timer; if (!T) return 0; return T.paused != null ? T.paused : Math.max(0, T.end - Date.now()); }
  function finishTimer(silent) {
    var T = S.timer; if (!T) return;
    S.focusLog = [{ at: Date.now(), min: T.min, label: T.label || '' }].concat(S.focusLog || []).slice(0, 300);
    if (T.blockId) S.studyDone[T.blockId] = Date.now();
    S.timer = null; save();
    if (!silent) notify('⏱ Focus session done', (T.label ? T.label + ' · ' : '') + T.min + ' min — take a 5 minute break', 'focus-' + Date.now(), true);
  }
  function focusSheet(opt) {
    clearInterval(tick);
    var T = S.timer;
    if (T && T.paused == null && T.end <= Date.now()) { finishTimer(); T = null; }
    var mins = (opt && opt.min) || 25;
    var html = '<h3>Focus</h3><div class="muted small">' + (T ? h(T.label || 'Focus session') : opt && opt.label ? 'Studying for ' + h(opt.label) : 'Phone down, one thing at a time.') + '</div>' +
      '<div class="timer" id="tmr">' + fmtClock(T ? timerLeft() : mins * MIN) + '</div>' +
      (T ? '<div class="inl"><button class="btn" id="tPause">' + (T.paused != null ? '▶ Resume' : '⏸ Pause') + '</button><button class="btn sec" id="tStop" style="margin-top:0">Stop</button></div><button class="btn green" id="tDone">✓ Done early</button>'
        : '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:12px">' + [15, 25, 45, 50, 60, 90].map(function (m) { return '<button class="pill tap' + (m === mins ? ' blue' : '') + '" style="padding:8px 14px;font-size:15px" data-min="' + m + '">' + m + ' min</button>'; }).join('') + '</div><button class="btn" id="tStart">▶ Start</button>') +
      '<div class="dayhdr">This week</div><div class="card pad"><b>' + focusMinutes(7) + ' min</b> focused in the last 7 days · ' + (S.focusLog || []).filter(function (f) { return Date.now() - f.at < 7 * DAY; }).length + ' sessions</div>' +
      '<div class="tiny muted center">The timer keeps running if you leave the app; Brightside tells you when it\'s done next time you open it.</div>';
    openSheet(html, function (sh) {
      var pick = mins;
      $$('[data-min]', sh).forEach(function (b) { b.addEventListener('click', function () { pick = +b.dataset.min; $$('[data-min]', sh).forEach(function (x) { x.classList.toggle('blue', x === b); }); $('#tmr', sh).textContent = fmtClock(pick * MIN); }); });
      var st = $('#tStart', sh); if (st) st.addEventListener('click', function () { S.timer = { end: Date.now() + pick * MIN, min: pick, label: opt && opt.label || '', blockId: opt && opt.blockId || null, paused: null }; save(); focusSheet(); render(); });
      var pz = $('#tPause', sh); if (pz) pz.addEventListener('click', function () { var T2 = S.timer; if (T2.paused != null) { T2.end = Date.now() + T2.paused; T2.paused = null; } else T2.paused = timerLeft(); save(); focusSheet(); });
      var sp = $('#tStop', sh); if (sp) sp.addEventListener('click', function () { S.timer = null; save(); focusSheet(); render(); });
      var dn = $('#tDone', sh); if (dn) dn.addEventListener('click', function () { var T2 = S.timer; T2.min = Math.max(1, Math.round((T2.min * MIN - timerLeft()) / MIN)); finishTimer(true); toast('Logged ' + T2.min + ' min 💪'); focusSheet(); render(); });
      if (S.timer && S.timer.paused == null) tick = setInterval(function () {
        var el = $('#tmr', sh); if (!el || !document.body.contains(el)) { clearInterval(tick); return; }
        var left = timerLeft(); el.textContent = fmtClock(left);
        if (left <= 0) { clearInterval(tick); finishTimer(); focusSheet(); render(); }
      }, 500);
    });
  }
  function fmtClock(ms) { var t = Math.ceil(ms / 1000), m = Math.floor(t / 60), s2 = t % 60; return m + ':' + (s2 < 10 ? '0' : '') + s2; }
  function focusMinutes(days) { return (S.focusLog || []).filter(function (f) { return Date.now() - f.at < days * DAY; }).reduce(function (a, f) { return a + f.min; }, 0); }

  // ---------- week in review ----------
  function reviewSheet() {
    var now = Date.now(), wk = now - 7 * DAY, items = allItems();
    var doneList = Object.keys(S.doneAt || {}).filter(function (k) { return S.doneAt[k] > wk; }).map(findItem).filter(Boolean);
    var grades = (S.gradeNews || []).filter(function (g) { return g.at > wk; });
    var studied = Object.keys(S.studyDone || {}).filter(function (k) { return S.studyDone[k] > wk; }).length;
    var next = items.filter(function (i) { var t = BS.itemTime(i); return !i.done && t && t > now && t < now + 7 * DAY; });
    var examsNext = next.filter(function (i) { return i.kind === 'exam'; });
    function stat(n, l) { return '<div style="flex:1;text-align:center"><div style="font-size:30px;font-weight:800">' + n + '</div><div class="tiny muted">' + l + '</div></div>'; }
    var html = '<h3>Week in review</h3><div class="muted small">' + h(fmtDay(wk)) + ' – ' + h(fmtDay(now)) + '</div>' +
      '<div class="card pad" style="display:flex;margin-top:12px">' + stat(doneList.length, 'ticked off') + stat(grades.length, 'grades posted') + stat(studied, 'study blocks') + stat(focusMinutes(7), 'focus min') + '</div>' +
      (doneList.length ? '<div class="dayhdr">Done ✓</div><div class="card">' + doneList.slice(0, 12).map(function (i) { return itemRow(i); }).join('') + '</div>' : '') +
      (grades.length ? '<div class="dayhdr">Grades</div><div class="card">' + grades.map(function (g) { return '<div class="row plain"><div class="grow"><div class="b ell">' + h(g.name) + '</div><div class="small muted">' + h(BS.shortCourse(g.course)) + '</div></div><b>' + (g.pct != null ? BS.round(g.pct, 1) + '%' : h(g.display)) + '</b></div>'; }).join('') + '</div>' : '') +
      '<div class="dayhdr">Next 7 days</div><div class="card pad">' + next.length + ' things due' + (examsNext.length ? ', including <b>' + examsNext.length + ' exam' + (examsNext.length > 1 ? 's' : '') + '</b> (' + examsNext.map(function (e) { return h(e.title); }).join(', ') + ')' : '') + '.</div>' +
      '<button class="btn" data-x="todo">Plan the week</button>';
    openSheet(html, function (sh) { $('[data-x="todo"]', sh).addEventListener('click', function () { closeSheet(); go('todo'); }); });
  }

  function diagSheet() {
    var size = 0; try { size = (localStorage.getItem(KEY) || '').length; } catch (e) {}
    var sn = S.snapshot, bi = S.backendInfo || {};
    var lines = [
      ['App version', APP_VERSION + (standalone() ? ' (Home Screen app)' : ' (in browser)')],
      ['Brightspace sync', sn ? ago(sn.fetchedAt) + ' · ' + (sn.courses || []).length + ' classes · ' + (sn.items || []).length + ' items' + (sn.demo ? ' (sample)' : '') : 'never'],
      ['Syllabus scales', sn ? (sn.courses || []).map(function (c) { return BS.shortCourse(c.name) + ': ' + (S.settings.scales[c.id] ? 'yours' : c.scaleSource || 'default'); }).join(', ') : '—'],
      ['Google backend', backendReady() ? 'connected' + (bi.email ? ' (' + bi.email + ')' : '') + ' · code v' + (bi.backend || '?') + (bi.backend < BACKEND_EXPECTED ? ' — update available' : '') : 'not connected'],
      ['Last Google check', S.lastFetch ? rel(S.lastFetch) + (S.lastFetchError ? ' — ' + S.lastFetchError : ' — OK') : 'never'],
      ['Calendar sync', bi.lastSync ? ago(bi.lastSync.at) + (bi.lastSync.icsError ? ' · feed error: ' + bi.lastSync.icsError : '') : '—'],
      ['Calendar feed', bi.hasIcs ? 'connected' : 'not set'],
      ['Waiting to send', (S.outbox || []).length + ' change(s)'],
      ['Backup to Google', S.lastBackupAt ? rel(S.lastBackupAt) : 'not yet'],
      ['Notifications', 'Notification' in window ? Notification.permission + (S.settings.notify ? ', on' : ', off') : 'not supported here'],
      ['Storage used', Math.round(size / 1024) + ' KB'],
      ['Sending problem', S.outboxError || 'none'],
      ['Recent app errors', (S.errLog || []).length ? (S.errLog || []).slice(0, 5).map(function (x) { return rel(x.at) + ': ' + x.m; }).join(' | ') : 'none']
    ];
    var errs = (sn && sn.errors) || [];
    var report = lines.map(function (l) { return l[0] + ': ' + l[1]; }).join('\n') + (errs.length ? '\nSync notes: ' + errs.join('; ') : '');
    openSheet('<h3>Troubleshooting</h3><div class="card">' + lines.map(function (l) { return '<div class="row plain" style="min-height:44px"><div class="grow small muted">' + h(l[0]) + '</div><div class="small" style="text-align:right;max-width:62%">' + h(l[1]) + '</div></div>'; }).join('') + '</div>' +
      (errs.length ? '<div class="dayhdr">Last sync notes</div><div class="card pad tiny muted">' + errs.map(h).join('<br>') + '<div style="margin-top:6px">“HTTP 403” lines are normal: some tools are teacher-only.</div></div>' : '') +
      '<button class="btn" data-x="copy">Copy report</button>' + ((S.outbox || []).length ? '<button class="btn sec" data-x="flush">Retry sending now</button>' : '') + (backendReady() ? '<button class="btn sec" data-x="ping">Test Google connection</button>' : ''), function (sh) {
      $('[data-x="copy"]', sh).addEventListener('click', function () { copyText(report, 'Report copied'); });
      var f = $('[data-x="flush"]', sh); if (f) f.addEventListener('click', function () { flushing = false; flushOutbox(); toast('Retrying…'); });
      var pn = $('[data-x="ping"]', sh); if (pn) pn.addEventListener('click', function () { var t0 = Date.now(); pn.textContent = 'Testing…'; api({ a: 'status' }, 60000).then(function (j) { S.backendInfo = Object.assign(S.backendInfo || {}, { backend: j.backend, email: j.email, hasIcs: j.hasIcs, lastSync: j.lastSync }); save(); toast('Google OK in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s ✓'); diagSheet(); }).catch(function (e) { toast('⚠️ ' + e.message, 5000); pn.textContent = 'Test Google connection'; }); });
    });
  }

  function unread() { return (S.notifLog || []).filter(function (n) { return n.at > (S.notifSeen || 0); }).length; }
  function inboxSheet() {
    var list = S.notifLog || [];
    var html = '<h3>Notifications</h3><div class="muted small">Everything Brightside alerted you about recently.</div><div class="card" style="margin-top:12px">' +
      (list.length ? list.map(function (n) { return '<div class="row plain"><div class="grow"><div class="b' + (n.at > (S.notifSeen || 0) ? '' : '" style="font-weight:500') + '">' + h(n.t) + '</div>' + (n.b ? '<div class="small muted" style="white-space:pre-wrap">' + h(n.b) + '</div>' : '') + '<div class="tiny muted">' + h(rel(n.at)) + '</div></div></div>'; }).join('') : '<div class="empty small">Nothing yet.</div>') +
      '</div><button class="btn sec" data-x="settings">Notification settings</button>' + (list.length ? '<button class="btn danger" data-x="clear">Clear all</button>' : '');
    S.notifSeen = Date.now(); save();
    openSheet(html, function (sh) {
      $('[data-x="settings"]', sh).addEventListener('click', function () { notifSheet(); });
      var c = $('[data-x="clear"]', sh); if (c) c.addEventListener('click', function () { S.notifLog = []; save(); closeSheet(); render(); });
    });
    render();
  }
  function changelogSheet() {
    openSheet('<h3>What’s new</h3>' + CHANGELOG.map(function (c) { return '<div class="dayhdr">Version ' + h(c[0]) + '</div><div class="card pad"><ul style="margin:0;padding-left:20px">' + c[1].map(function (x) { return '<li style="margin:4px 0">' + h(x) + '</li>'; }).join('') + '</ul></div>'; }).join('') + '<button class="btn" data-close>Nice</button>');
  }

  // ---------- actions ----------
  function addBlock(id) {
    var plan = studyPlan(), b = plan.blocks.filter(function (x) { return x.id === id; })[0];
    if (!b) return Promise.resolve();
    if (S.added[id]) {
      var ev = S.added[id];
      if (backendReady() && ev && ev !== 'link') return api({ a: 'delStudy', id: ev }).then(function () { delete S.added[id]; save(); render(); toast('Removed from calendar'); refresh(); }).catch(function (e) { toast('⚠️ ' + e.message); });
      delete S.added[id]; save(); render(); return Promise.resolve();
    }
    if (!backendReady()) {
      window.open(BS.googleTemplateUrl('📚 ' + b.title, Date.parse(b.start), Date.parse(b.end), b.focus), '_blank');
      S.added[id] = 'link'; save(); render(); return Promise.resolve();
    }
    return api({ a: 'addStudy', s: b.start, e: b.end, title: '📚 ' + b.title, d: b.focus + '\nPlanned by Brightside', id: id }).then(function (r) { S.added[id] = r.id; save(); render(); });
  }
  function addAll() {
    var list = studyPlan().blocks.filter(function (b) { return !S.added[b.id]; });
    if (!list.length) return;
    if (!backendReady()) { exportBlocksIcs(list); return; }
    toast('Adding ' + list.length + ' blocks…', 8000);
    var p = Promise.resolve(), n = 0;
    list.forEach(function (b) { p = p.then(function () { return addBlock(b.id).then(function () { n++; }); }); });
    p.then(function () { toast('Added ' + n + ' study blocks ✓'); refresh(); }).catch(function (e) { toast('⚠️ ' + e.message); });
  }
  function shareFile(name, text, mime) {
    var file = null; try { file = new File([text], name, { type: mime }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: name }).catch(function () {});
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function exportIcs() {
    var items = allItems().filter(function (i) { var t = BS.itemTime(i); return !i.done && !i.opensLater && t && t > Date.now(); });
    if (!items.length) { toast('Nothing upcoming to export'); return; }
    shareFile('brightspace-deadlines.ics', BS.buildIcs(items, { name: 'Brightspace' }), 'text/calendar');
  }
  function exportBlocksIcs(list) {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Brightside//EN'];
    function d(x) { return new Date(x).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
    list.forEach(function (b) { L.push('BEGIN:VEVENT', 'UID:' + b.id.replace(/[^\w.:-]/g, '_') + '@brightside', 'DTSTAMP:' + d(Date.now()), 'DTSTART:' + d(b.start), 'DTEND:' + d(b.end), 'SUMMARY:📚 ' + b.title.replace(/[,;\\]/g, ' '), 'DESCRIPTION:' + b.focus.replace(/[,;\\]/g, ' '), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Study time', 'TRIGGER:-PT15M', 'END:VALARM', 'END:VEVENT'); S.added[b.id] = 'link'; });
    L.push('END:VCALENDAR'); save(); render();
    shareFile('study-plan.ics', L.join('\r\n'), 'text/calendar');
  }
  function shareGrades() {
    var g = gpaInfo(), lines = courseList().filter(function (c) { return !c.hidden; }).map(function (c) { return c.short + ': ' + (c.pct != null ? BS.round(c.pct, 1) + '% ' + (c.letter || '') : 'no grade yet'); });
    var text = 'My grades (' + new Date().toLocaleDateString() + ')\n' + lines.join('\n') + (g.gpa != null ? '\nEstimated term GPA: ' + g.gpa.toFixed(2) : '');
    if (navigator.share) navigator.share({ title: 'My grades', text: text }).catch(function () {}); else copyText(text, 'Grades copied');
  }
  function backup() {
    // The file can end up in Files, iCloud or a chat, so it never carries the secret token for your Google script.
    var st = JSON.parse(JSON.stringify(S)); if (st.demo) { st.snapshot = st.realSnapshot || null; st.demo = false; } delete st.realSnapshot; delete st.errLog; st.outbox = [];
    if (st.settings) { delete st.settings.token; delete st.settings.pendingToken; delete st.settings.backendUrl; }
    shareFile('brightside-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ brightsideBackup: 1, at: new Date().toISOString(), state: st }), 'application/json');
  }
  function restore(file) {
    if (file.size > 20 * 1024 * 1024) { toast('⚠️ That file is too big to be a Brightside backup'); return; }
    var r = new FileReader();
    r.onerror = function () { toast('⚠️ Could not read that file'); };
    r.onload = function () {
      var o; try { o = JSON.parse(r.result); } catch (e) { toast('⚠️ That isn\'t a Brightside backup file'); return; }
      if (!o || !o.brightsideBackup || !o.state || typeof o.state !== 'object') { toast('⚠️ That isn\'t a Brightside backup file'); return; }
      if (!confirm('Replace what\'s on this phone with the backup from ' + (o.at ? new Date(o.at).toLocaleDateString() : 'that file') + '? Your Google connection stays as it is.')) return;
      var keep = { backendUrl: S.settings.backendUrl, token: S.settings.token };
      var ns = merge(defaults(), o.state);
      if (keep.backendUrl) { ns.settings.backendUrl = keep.backendUrl; ns.settings.token = keep.token; }
      if (ns.snapshot && !cleanSnapshot(ns.snapshot)) ns.snapshot = null;
      S = ns; rev++; memo = {}; save(); applyTheme(); render(); toast('Restored ✓');
      if (backendReady()) refresh();
    };
    r.readAsText(file);
  }

  var searchT = null;
  // ---------- event binding ----------
  function bind() {
    var app = $('#app');
    $$('[data-item]', app).forEach(function (el) { el.addEventListener('click', function (e) { if (e.target.closest('[data-check]') || el.dataset.swiped) return; itemSheet(el.dataset.item); }); });
    $$('[data-check]', app).forEach(function (el) { el.addEventListener('click', function (e) { e.stopPropagation(); var it = findItem(el.dataset.check); if (it) toggleDone(it.key, !it.done); }); });
    $$('[data-course]', app).forEach(function (el) { el.addEventListener('click', function () { courseSheet(el.dataset.course); }); });
    $$('[data-news]', app).forEach(function (el) { el.addEventListener('click', function () { newsSheet(+el.dataset.news); }); });
    $$('[data-filter]', app).forEach(function (el) { el.addEventListener('click', function () { ui.todoFilter = el.dataset.filter; ui.todoLimit = 0; render(); }); });
    $$('[data-miss]', app).forEach(function (el) { el.addEventListener('click', function () { missingSheet(el.dataset.miss); }); });
    $$('[data-prep]', app).forEach(function (el) { el.addEventListener('click', function (e) { e.stopPropagation(); prepSheet(el.dataset.prep); }); });
    $$('[data-skip]', app).forEach(function (el) { el.addEventListener('click', function () { var b = studyPlan().blocks.filter(function (x) { return x.id === el.dataset.skip; })[0]; if (!b) return; S.dismissed['skip:|' + b.start + '|' + b.end] = Date.now(); save(); render(); toast('Moved to another time', 4000, 'Undo', function () { delete S.dismissed['skip:|' + b.start + '|' + b.end]; save(); render(); }); }); });
    $$('[data-studydone]', app).forEach(function (el) { el.addEventListener('click', function () { var id = el.dataset.studydone; if (S.studyDone[id]) delete S.studyDone[id]; else { S.studyDone[id] = Date.now(); toast('Nice work 💪'); } save(); render(); }); });
    $$('[data-focus]', app).forEach(function (el) { el.addEventListener('click', function () { var b = studyPlan().blocks.filter(function (x) { return x.id === el.dataset.focus; })[0]; focusSheet(b ? { label: b.examTitle, blockId: b.id, min: Math.round((Date.parse(b.end) - Date.parse(b.start)) / MIN) } : null); }); });
    $$('.row[data-item]', app).forEach(function (el) {
      var x0 = null, y0 = null, dx = 0, lock = null;
      el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; lock = null; el.style.transition = 'none'; }, { passive: true });
      el.addEventListener('touchmove', function (e) {
        if (x0 == null) return; var mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
        if (lock == null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) lock = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
        if (lock !== 'x') return; dx = Math.max(-120, Math.min(120, mx)); el.style.transform = 'translateX(' + dx + 'px)';
        el.classList.toggle('swipe-done', dx > 70); el.classList.toggle('swipe-snooze', dx < -70);
      }, { passive: true });
      el.addEventListener('touchend', function () {
        el.style.transition = 'transform .2s'; el.style.transform = ''; el.classList.remove('swipe-done', 'swipe-snooze');
        if (lock === 'x') {
          el.dataset.swiped = '1'; setTimeout(function () { delete el.dataset.swiped; }, 350);
          var it = findItem(el.dataset.item);
          if (it && dx > 70) toggleDone(it.key, !it.done);
          else if (it && dx < -70) { S.snooze[it.key] = Date.now() + 3 * HOUR; save(); toast('⏰ Reminder in 3 hours', 3000, 'Undo', function () { delete S.snooze[it.key]; save(); }); }
        }
        x0 = null; lock = null;
      });
    });
    $$('[data-act]:not(button):not(a):not(input):not(select):not(textarea),[data-course]:not(button),[data-news]:not(button),[data-miss]:not(button)', app).forEach(makeKeyable);
    $$('.row[role=button]', app).forEach(function (el) { el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } }); });
    $$('[data-addblock]', app).forEach(function (el) { el.addEventListener('click', function () { el.textContent = '…'; addBlock(el.dataset.addblock).catch(function (e) { toast('⚠️ ' + e.message); render(); }); }); });
    $$('[data-theme-set]', app).forEach(function (b) { b.addEventListener('click', function () { S.settings.theme = b.dataset.themeSet; save(); applyTheme(); render(); }); });
    $$('[data-accent]', app).forEach(function (b) { b.addEventListener('click', function () { S.settings.accent = b.dataset.accent; save(); applyTheme(); render(); }); });
    $$('[data-set]', app).forEach(function (el) { el.addEventListener('change', function () { S.settings[el.dataset.set] = el.value.trim(); save(); }); });
    $$('[data-act]', app).forEach(function (el) {
      var act = el.dataset.act, evt = el.tagName === 'INPUT' ? 'change' : 'click';
      el.addEventListener(evt, function (e) {
        if (el.tagName === 'A') e.preventDefault();
        switch (act) {
          case 'refresh': refresh(true); break;
          case 'retrysend': outboxFails = 0; clearTimeout(outboxT); flushing = false; flushOutbox(); toast('Retrying…'); break;
          case 'syncmenu': syncMenu(); break;
          case 'setup': setupSheet(); break;
          case 'paste': pasteSheet(); break;
          case 'bookmarklet': bookmarkletSheet(); break;
          case 'backend': backendSheet(); break;
          case 'gotodo': go('todo'); break;
          case 'gogrades': go('grades'); break;
          case 'gostudy': e.stopPropagation(); go('study'); break;
          case 'goexams': e.stopPropagation(); ui.todoFilter = 'exam'; go('todo'); break;
          case 'exportics': exportIcs(); break;
          case 'additem': addItemSheet(); break;
          case 'more': ui.todoLimit = (ui.todoLimit || 120) + 200; render(); break;
          case 'sharegrades': shareGrades(); break;
          case 'notifs': notifSheet(); break;
          case 'gpaplan': gpaPlanSheet(); break;
          case 'csv': exportCsv(); break;
          case 'demo': toggleDemo(); break;
          case 'inbox': inboxSheet(); break;
          case 'homeedit': homeEditSheet(); break;
          case 'focus': focusSheet(); break;
          case 'review': reviewSheet(); break;
          case 'diag': diagSheet(); break;
          case 'dismissmissing': missingList().forEach(function (m) { S.dismissed[m.key] = Date.now(); }); save(); render(); break;
          case 'dismissgrades': (S.gradeNews || []).forEach(function (g) { S.dismissed['g:' + g.courseId + ':' + g.id + ':' + g.at] = Date.now(); }); save(); render(); break;
          case 'dismisslate': allItems().forEach(function (i) { var t = BS.itemTime(i); if (t && t < Date.now()) S.dismissed['late:' + i.key] = Date.now(); }); save(); render(); break;
          case 'showdone': ui.showDone = el.checked; render(); break;
          case 'studyset': studySettingsSheet(); break;
          case 'addall': addAll(); break;
          case 'gpaset': go('settings'); break;
          case 'changelog': changelogSheet(); break;
          case 'backup': backup(); break;
          case 'restore': $('#restoreFile').click(); break;
          case 'reset': if (confirm('Erase all Brightside data on this phone? (Make a backup first if unsure.)')) { clearTimeout(saveTimer); saveTimer = null; clearTimeout(backupT); clearTimeout(outboxT); try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '.bak'); } catch (x) {} S = defaults(); rev++; memo = {}; closeSheet(true); applyTheme(); updateBadge(); render(); toast('Erased'); } break;
          case 'notify':
            if (el.checked && 'Notification' in window) {
              Notification.requestPermission().then(function (p) { S.settings.notify = p === 'granted'; if (p !== 'granted') toast('Notifications not allowed — alerts will show inside the app'); save(); render(); });
            } else { S.settings.notify = el.checked; save(); }
            break;
        }
      });
    });
    var rf = $('#restoreFile'); if (rf) rf.addEventListener('change', function () { var f = rf.files[0]; rf.value = ''; if (f) restore(f); });
    var ts = $('#todoSearch'); if (ts) {
      ts.addEventListener('input', function () {
        ui.q = ts.value; clearTimeout(searchT);
        searchT = setTimeout(function () {
          var cur = $('#todoSearch'), pos = cur ? cur.selectionStart : null; render();
          var n = $('#todoSearch'); if (n) { n.focus(); try { if (pos != null) n.setSelectionRange(pos, pos); } catch (e) {} }
        }, 160);
      });
    }
  }


  function updateBadge() {
    if (!('setAppBadge' in navigator)) return;
    var now = Date.now(), n = allItems().filter(function (i) { var t = BS.itemTime(i); return !i.done && t && t > now && t - now < (i.kind === 'exam' ? 2 * DAY : DAY); }).length;
    try { (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(function () {}); } catch (e) {}
  }
  // pull down at the top of Home / To-Do / Grades to refresh
  (function () {
    var y0 = null, pulled = 0, ind = document.createElement('div');
    ind.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 6px);transform:translate(-50%,-60px);transition:transform .2s;z-index:30;background:var(--card);border-radius:20px;padding:6px 14px;font-size:14px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,.15)';
    ind.textContent = '⟳ Pull to refresh'; document.body.appendChild(ind);
    window.addEventListener('touchstart', function (e) { y0 = (window.scrollY <= 0 && !sheetEl && tab !== 'settings') ? e.touches[0].clientY : null; pulled = 0; }, { passive: true });
    window.addEventListener('touchmove', function (e) { if (y0 == null) return; pulled = e.touches[0].clientY - y0; if (pulled > 20) { ind.style.transform = 'translate(-50%,' + Math.min(0, -60 + pulled * 0.6) + 'px)'; ind.textContent = pulled > 90 ? '↻ Release to refresh' : '⟳ Pull to refresh'; } }, { passive: true });
    window.addEventListener('touchend', function () { if (y0 != null && pulled > 90) { refresh(true); } ind.style.transform = 'translate(-50%,-60px)'; y0 = null; pulled = 0; }, { passive: true });
  })();

  function housekeeping() {
    var old = Date.now() - 240 * DAY;
    Object.keys(S.doneAt || {}).forEach(function (k) { if (S.doneAt[k] < old) { delete S.doneAt[k]; delete S.done[k]; } });
    S.gradeNews = (S.gradeNews || []).filter(function (g) { return g && Date.now() - (g.at || 0) < 30 * DAY; });
    if (!S.demo && S.realSnapshot) S.realSnapshot = null;
    if (Array.isArray(S.outbox) && S.outbox.length) S.outbox = S.outbox.filter(function (x) { return x && x.kind && Date.now() - (x.at || 0) < 30 * DAY; });
  }
  // ---------- start ----------
  function start() {
    Object.keys(S.dismissed || {}).forEach(function (k) { if (S.dismissed[k] < Date.now() - 45 * DAY) delete S.dismissed[k]; });
    housekeeping();
    render();
    if (location.hash === '#paste') { history.replaceState(null, '', '#home'); pasteSheet(); }
    if (location.hash === '#synced') { history.replaceState(null, '', '#home'); }
    if (S.lastVersionSeen && S.lastVersionSeen !== APP_VERSION) changelogSheet();
    S.lastVersionSeen = APP_VERSION; save();
    if (S.timer && S.timer.paused == null && S.timer.end <= Date.now()) finishTimer();
    checkAlerts(); updateBadge();
    if (backendReady()) refresh();
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      if (S.timer && S.timer.paused == null && S.timer.end <= Date.now()) { finishTimer(); render(); }
      if (backendReady() && (S.outbox || []).length) { outboxFails = 0; flushOutbox(); }
      if (backendReady() && Date.now() - S.lastFetch > 5 * MIN) refresh(); else { checkAlerts(); if (!sheetEl) render(); }
    });
    setInterval(function () { if (document.visibilityState === 'visible') { if (backendReady() && Date.now() - S.lastFetch > 15 * MIN) refresh(); else checkAlerts(); } }, 60000);
    window.addEventListener('online', function () { render(); if (backendReady()) { outboxFails = 0; clearTimeout(outboxT); flushOutbox(); refresh(); } });
    window.addEventListener('offline', render);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  var lastErrToast = 0;
  window.addEventListener('error', function (e) {
    if (!e || !e.message || e.message === 'Script error.' || /ResizeObserver/.test(e.message)) return;
    logError(e.message + (e.filename ? ' @' + String(e.filename).split('/').pop() + ':' + e.lineno : ''));
    if (Date.now() - lastErrToast > 15000) { lastErrToast = Date.now(); try { toast('⚠️ Something went wrong — details in Settings → Troubleshooting', 4000); } catch (x) {} }
  });
  window.addEventListener('unhandledrejection', function (e) { var r = e && e.reason; if (r && r.name === 'AbortError') return; logError('promise: ' + ((r && r.message) || String(r))); });
  start();
})();
