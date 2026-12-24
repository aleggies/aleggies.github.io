/* Brightside sync — runs on Brightspace (courses.maine.edu) while you are logged in.
   Reads your courses, grades, due dates, quizzes, calendar and announcements through Brightspace's own API
   (same as the Brightspace app does), then sends them to your private Google backend and/or copies them for the Brightside app.
   Nothing is sent anywhere else. Needs core.js bundled in front of it. */
(function () {
  'use strict';
  var BS = (typeof globalThis !== 'undefined' ? globalThis : window).BS;
  var CFG = window.__BS_CFG || {};
  // Remember the Google link on this site, so an older bookmark (copied before Google was connected) still works.
  try {
    if (CFG.u && CFG.t) localStorage.setItem('brightside.cfg', JSON.stringify({ u: CFG.u, t: CFG.t, app: CFG.app }));
    else { var saved = JSON.parse(localStorage.getItem('brightside.cfg') || 'null'); if (saved && saved.u && saved.t) { CFG.u = saved.u; CFG.t = saved.t; CFG.app = CFG.app || saved.app; CFG.fromSaved = true; } }
  } catch (e) {}
  var APP = CFG.app || 'https://aleggies.github.io/brightside/';
  var base = location.origin;
  if (!/\/d2l\//.test(location.pathname) && !/courses\.maine\.edu|brightspace|d2l/i.test(location.host)) {
    var where = location.host ? location.host : 'a blank new tab';
    var login = /login|sso|auth|idp|microsoftonline|okta|duo/i.test(location.host + location.pathname);
    var msg = login
      ? 'You\'re on the login page (' + where + '). Log in to Brightspace first, wait for your Brightspace homepage, then tap Brightside Sync again.'
      : 'Brightside Sync ran on ' + where + ', not on Brightspace.\n\nOn iPhone: open your Brightspace page, then tap the address bar (or the Bookmarks button) and tap Brightside Sync from there. Opening Bookmarks from a NEW tab makes it run on that empty tab.\n\nOpen Brightspace in this tab now?';
    if (login) alert(msg); else if (confirm(msg)) location.href = 'https://courses.maine.edu/d2l/home';
    return;
  }
  if (window.__bsRunning) return; window.__bsRunning = true;

  // ---------- overlay UI ----------
  var host = document.createElement('div');
  host.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center;font:16px -apple-system,system-ui,sans-serif';
  var card = document.createElement('div');
  card.style.cssText = 'background:#fff;color:#111;width:100%;max-width:480px;border-radius:22px 22px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));box-shadow:0 -8px 40px rgba(0,0,0,.25);max-height:85vh;overflow:auto';
  host.appendChild(card); document.body.appendChild(host);
  function close() { host.remove(); window.__bsRunning = false; }
  function el(tag, css, text) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  var title = el('div', 'font-weight:700;font-size:20px;margin-bottom:4px', '☀️ Brightside sync');
  var status = el('div', 'color:#555;font-size:15px;min-height:22px', 'Starting…');
  var bar = el('div', 'height:6px;background:#eee;border-radius:3px;margin:12px 0;overflow:hidden');
  var fill = el('div', 'height:100%;width:3%;background:#007aff;transition:width .2s'); bar.appendChild(fill);
  var body = el('div');
  card.appendChild(title); card.appendChild(status); card.appendChild(bar); card.appendChild(body);
  function setStatus(t, p) { status.textContent = t; if (p != null) fill.style.width = Math.max(3, Math.min(100, p)) + '%'; }
  function button(text, primary, onclick) {
    var b = el('button', 'display:block;width:100%;margin-top:10px;padding:14px;border-radius:14px;border:0;font:600 17px -apple-system,system-ui,sans-serif;' + (primary ? 'background:#007aff;color:#fff' : 'background:#f0f0f5;color:#007aff'), text);
    b.onclick = onclick; return b;
  }

  // ---------- API helpers ----------
  var errors = [], authFails = 0;
  var SIGNED_OUT = 'Brightspace has signed you out. Log in again on this page (wait for your Brightspace homepage), then tap Brightside Sync again.';
  function get(path, tries) {
    tries = tries || 0;
    return fetch(base + path, { credentials: 'include', headers: { Accept: 'application/json' } }).then(function (r) {
      if ((r.status === 429 || r.status >= 500) && tries < 2) return new Promise(function (res) { setTimeout(res, 600 * (tries + 1)); }).then(function () { return get(path, tries + 1); });
      if (r.status === 401 || r.status === 403) { if (r.status === 401) authFails++; var e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
      if (!r.ok) { var e2 = new Error('HTTP ' + r.status); e2.status = r.status; throw e2; }
      return r.json();
    });
  }
  function soft(path, label) { return get(path).catch(function (e) { if (e.status !== 404) errors.push(label + ': ' + e.message); return null; }); }
  function paged(path, label, max) { // ObjectListPage {Next, Objects}
    var all = [], n = 0;
    function step(p) {
      return soft(p, label).then(function (r) {
        if (!r) return all;
        if (Array.isArray(r)) return all.concat(r);
        all = all.concat(r.Objects || r.Items || []);
        n++;
        if (r.Next && n < (max || 20)) { var nx = r.Next.replace(/^https?:\/\/[^/]+/, ''); return step(nx); }
        if (r.PagingInfo && r.PagingInfo.HasMoreItems && n < (max || 20)) return step(path + (path.indexOf('?') < 0 ? '?' : '&') + 'bookmark=' + encodeURIComponent(r.PagingInfo.Bookmark));
        return all;
      });
    }
    return step(path);
  }
  function pool(list, size, fn) {
    var i = 0, out = new Array(list.length);
    function worker() { if (i >= list.length) return Promise.resolve(); var k = i++; return Promise.resolve(fn(list[k], k)).then(function (r) { out[k] = r; return worker(); }); }
    var ws = []; for (var j = 0; j < Math.min(size, list.length); j++) ws.push(worker());
    return Promise.all(ws).then(function () { return out; });
  }


  // ---------- per-class letter scale: syllabus first, then the Brightspace grade scheme ----------
  var SYL = /syllabus|course (outline|information|info|overview)|course policies/i;
  function getFile(path) {
    return fetch(base + path, { credentials: 'include' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      var ct = r.headers.get('content-type') || '';
      return r.arrayBuffer().then(function (buf) { if (buf.byteLength > 15e6) throw new Error('file too big'); return { buf: buf, ct: ct }; });
    });
  }
  function tryText(text, title, url, c) {
    var tot = BS.parseTotalPoints(text); if (tot && !c.syllabusTotal) c.syllabusTotal = tot;
    var sc = BS.parseGradeScale(text);
    if (sc) { c.scale = sc; c.scaleSource = 'syllabus'; c.syllabus = { title: title, url: url }; return true; }
    if (!c.syllabus) c.syllabus = { title: title, url: url, noScale: true };
    return false;
  }
  function findScale(c) {
    var ou = c.id, cands = [];
    function walk(mods, inSyl) {
      (mods || []).forEach(function (m) {
        var s = inSyl || SYL.test(m.Title || '');
        (m.Topics || []).forEach(function (t) { if ((s || SYL.test(t.Title || '')) && t.TopicId != null) cands.push({ id: t.TopicId, title: BS.clean(t.Title), score: SYL.test(t.Title || '') ? 2 : 1 }); });
        walk(m.Modules, s);
      });
    }
    return soft('/d2l/api/le/' + LE + '/' + ou + '/content/toc', 'contents ' + c.code).then(function (toc) {
      walk(toc && toc.Modules, false);
      cands.sort(function (a, b) { return b.score - a.score; });
      cands = cands.slice(0, 4);
      var p = Promise.resolve(false);
      cands.forEach(function (t) {
        p = p.then(function (found) {
          if (found) return true;
          return getFile('/d2l/api/le/' + LE + '/' + ou + '/content/topics/' + t.id + '/file').then(function (f) { return BS.fileToText(f.buf, f.ct, t.title); })
            .then(function (text) { return tryText(text, t.title, base + '/d2l/le/content/' + ou + '/viewContent/' + t.id + '/View', c); })
            .catch(function (e) { if (!c.syllabus) c.syllabus = { title: t.title, url: base + '/d2l/le/content/' + ou + '/viewContent/' + t.id + '/View', noScale: true, error: e.message }; return false; });
        });
      });
      return p;
    }).then(function (found) {
      if (found) return true;
      return soft('/d2l/api/le/' + LE + '/' + ou + '/overview', 'overview ' + c.code).then(function (ov) {
        if (!ov) return false;
        if (ov.Description && tryText(BS.htmlToText(ov.Description.Html || ov.Description.Text || ''), 'Course overview', base + '/d2l/le/content/' + ou + '/overview', c)) return true;
        if (!ov.HasAttachment) return false;
        return getFile('/d2l/api/le/' + LE + '/' + ou + '/overview/attachment').then(function (f) { return BS.fileToText(f.buf, f.ct, ''); })
          .then(function (text) { return tryText(text, 'Course overview attachment', base + '/d2l/le/content/' + ou + '/overview', c); }).catch(function () { return false; });
      });
    }).then(function (found) {
      if (found) return true;
      return soft('/d2l/api/le/' + LE + '/' + ou + '/grades/schemes/', 'grade scheme ' + c.code).then(function (list) {
        var schemes = (list || []).map(function (s) { return { name: s.Name || '', scale: BS.scaleFromScheme(s.Ranges) }; }).filter(function (s) { return s.scale; });
        var pick = schemes.filter(function (s) { return !/default|percent/i.test(s.name); })[0] || schemes[0];
        if (pick) { c.scale = pick.scale; c.scaleSource = 'scheme'; c.scaleName = pick.name; }
        return !!pick;
      });
    });
  }

  var now = Date.now(), DAY = 86400000;
  var LE = '1.74', LP = '1.43', snap = { v: 1, app: 'brightside', host: base, fetchedAt: new Date().toISOString(), courses: [], items: [], news: [], user: null };

  setStatus('Checking Brightspace…', 5);
  soft('/d2l/api/versions/', 'versions').then(function (v) {
    (v || []).forEach(function (p) { if (p.ProductCode === 'le' && p.LatestVersion) LE = p.LatestVersion; if (p.ProductCode === 'lp' && p.LatestVersion) LP = p.LatestVersion; });
    return soft('/d2l/api/lp/' + LP + '/users/whoami', 'whoami');
  }).then(function (me) {
    if (me) snap.user = { first: me.FirstName || '', last: me.LastName || '' };
    setStatus('Finding your courses…', 10);
    return paged('/d2l/api/lp/' + LP + '/enrollments/myenrollments/?orgUnitTypeId=3&isActive=true', 'enrollments');
  }).then(function (enr) {
    if (!enr || !enr.length) throw new Error(authFails ? SIGNED_OUT : (errors.join('; ') || 'No courses found. Are you logged in to Brightspace?'));
    var courses = enr.filter(function (e) {
      var a = e.Access || {}; if (a.CanAccess === false || a.IsActive === false) return false;
      var end = Date.parse(a.EndDate || ''), start = Date.parse(a.StartDate || '');
      if (isFinite(end) && end < now - 21 * DAY) return false;
      if (isFinite(start) && start > now + 45 * DAY) return false;
      var te = BS.termEnd(e.OrgUnit && e.OrgUnit.Name);
      if (te != null && te < now - 30 * DAY) return false; // an old term, e.g. 2025 Fall
      return true;
    }).map(function (e) {
      return { id: String(e.OrgUnit.Id), name: BS.clean(e.OrgUnit.Name), code: BS.clean(e.OrgUnit.Code), start: (e.Access || {}).StartDate || null, end: (e.Access || {}).EndDate || null, lastAccessed: (e.Access || {}).LastAccessed || null, role: (e.Access || {}).ClasslistRoleName || null, host: base };
    });
    snap.courses = courses;
    var names = {}; courses.forEach(function (c) { names[c.id] = c.name; });
    var ids = courses.map(function (c) { return c.id; });
    var done = 0;
    setStatus('Reading grades & due dates for ' + courses.length + ' courses…', 15);
    var perCourse = pool(courses, 4, function (c) {
      var ou = c.id;
      return Promise.all([
        soft('/d2l/api/le/' + LE + '/' + ou + '/grades/final/values/myGradeValue', 'final grade ' + c.code),
        soft('/d2l/api/le/' + LE + '/' + ou + '/grades/values/myGradeValues/', 'grades ' + c.code),
        paged('/d2l/api/le/' + LE + '/' + ou + '/quizzes/', 'quizzes ' + c.code, 5),
        soft('/d2l/api/le/' + LE + '/' + ou + '/dropbox/folders/', 'assignments ' + c.code),
        soft('/d2l/api/le/' + LE + '/' + ou + '/news/', 'news ' + c.code),
        soft('/d2l/api/le/' + LE + '/' + ou + '/classlist/', 'class list ' + c.code)
      ]).then(function (r) {
        c.staff = (r[5] || []).filter(function (u) { return u && /instructor|professor|teacher|teaching assistant|^ta$|grader/i.test(u.ClasslistRoleDisplayName || ''); })
          .slice(0, 6).map(function (u) { return { name: BS.clean(u.DisplayName), email: BS.clean(u.Email || ''), role: BS.clean(u.ClasslistRoleDisplayName) }; });
        var folders = (r[3] || []).filter(function (f) { return f && !f.IsHidden; });
        return pool(folders, 4, function (f) {
          return soft('/d2l/api/le/' + LE + '/' + ou + '/dropbox/folders/' + f.Id + '/submissions/mysubmissions/', 'submissions ' + c.code).then(function (ents) { return BS.workRecord(ou, f, ents, now); });
        }).then(function (work) { c.work = work; return r; });
      }).then(function (r) {
        var final = BS.normGradeValue(r[0]);
        c.grades = (r[1] || []).map(BS.normGradeValue).filter(Boolean);
        c.final = final && (final.pct != null || final.display) ? final : null;
        var cp = BS.coursePercent(c.final, c.grades, c.name); c.pct = cp.pct; c.pctSource = cp.source;
        c._quiz = BS.itemsFromQuizzes(ou, r[2] || [], c.name, base);
        c._drop = BS.itemsFromDropbox(ou, r[3] || [], c.name, base);
        var wmap = {}; (c.work || []).forEach(function (w) { wmap[w.id] = w; });
        c._drop.forEach(function (it) { var w = wmap[it.key.split(':').pop()]; if (w) { it.work = w.state; if (w.state === 'awaiting' || w.state === 'graded') it.done = true; it.points = w.points; } });
        (r[4] || []).filter(function (n) { return n && n.IsPublished !== false; }).slice(0, 8).forEach(function (n) {
          var d = BS.iso(n.StartDate) || BS.iso(n.CreatedDate);
          if (d && Date.parse(d) < now - 45 * DAY) return;
          snap.news.push({ key: 'news:' + ou + ':' + n.Id, courseId: ou, course: c.name, title: BS.clean(n.Title), date: d, body: BS.clean((n.Body && (n.Body.Text || String(n.Body.Html || '').replace(/<[^>]*>/g, ' '))) || '').slice(0, 1200), url: base + '/d2l/lms/news/main.d2l?ou=' + ou });
        });
        return findScale(c).catch(function (e) { errors.push('syllabus ' + c.code + ': ' + e.message); });
      }).then(function () {
        done++; setStatus('Read ' + done + ' of ' + courses.length + ' courses…', 15 + 55 * done / courses.length);
      });
    });
    var start = new Date(now - 14 * DAY).toISOString(), end = new Date(now + 150 * DAY).toISOString();
    var csv = ids.slice(0, 100).join(',');
    var cal = ids.length ? paged('/d2l/api/le/' + LE + '/calendar/events/myEvents/?orgUnitIdsCSV=' + csv + '&startDateTime=' + start + '&endDateTime=' + end, 'calendar', 30) : Promise.resolve([]);
    var due = ids.length ? paged('/d2l/api/le/' + LE + '/content/myItems/?orgUnitIdsCSV=' + csv + '&startDateTime=' + start + '&endDateTime=' + end, 'to-do items', 30) : Promise.resolve([]);
    return Promise.all([perCourse, cal, due]).then(function (r) {
      setStatus('Putting it together…', 80);
      var calItems = BS.itemsFromCalendar(r[1] || [], names, base);
      var conItems = BS.itemsFromScheduled(r[2] || [], names, base);
      var q = [], d = []; courses.forEach(function (c) { q = q.concat(c._quiz || []); d = d.concat(c._drop || []); delete c._quiz; delete c._drop; });
      // content items know completion, so they win; calendar has the most event types.
      var items = BS.mergeItems([conItems, d, q, calItems]);
      BS.markGradedDone(items, courses);
      snap.items = items.filter(function (i) { var t = BS.itemTime(i); return t == null || t > now - 14 * DAY; });
      snap.news.sort(function (a, b) { return Date.parse(b.date || 0) - Date.parse(a.date || 0); });
      snap.errors = errors.slice(0, 30);
      // Signed out part-way through: sending this would replace good grades with blanks.
      if (authFails >= Math.max(2, snap.courses.length)) throw new Error(SIGNED_OUT);
      return deliver();
    });
  }).catch(function (e) {
    setStatus('', 100); fill.style.background = '#ff3b30';
    body.appendChild(el('div', 'color:#c00;margin:8px 0;font-size:15px', 'Sync failed: ' + (e && e.message || e)));
    body.appendChild(el('div', 'color:#666;font-size:13px', 'Make sure you are logged in to Brightspace on this page, then try again.'));
    body.appendChild(button('Close', false, close));
  });

  // ---------- delivery ----------
  function gzipB64(text) {
    if (typeof CompressionStream === 'undefined') return Promise.resolve('BSJ:' + text);
    var stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Response(stream).arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf), s = '', CH = 0x8000;
      for (var i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
      return 'BS1:' + btoa(s);
    });
  }
  function deliver() {
    var json = JSON.stringify(snap);
    var upcoming = snap.items.filter(function (i) { var t = BS.itemTime(i); return !i.done && t != null && t > now; }).length;
    var exams = snap.items.filter(function (i) { var t = BS.itemTime(i); return i.kind === 'exam' && !i.done && t != null && t > now; }).length;
    var graded = snap.courses.filter(function (c) { return c.pct != null; }).length;
    var summary = el('div', 'background:#f4f6fb;border-radius:14px;padding:12px 14px;margin:6px 0 4px;font-size:15px;line-height:1.5');
    summary.textContent = snap.courses.length + ' courses · ' + graded + ' with grades · ' + upcoming + ' upcoming items · ' + exams + ' exams';
    body.appendChild(summary);
    try {
      var prev = JSON.parse(localStorage.getItem('brightside.lastGrades') || 'null');
      var fresh = prev ? BS.gradeDiff(prev, snap) : [];
      localStorage.setItem('brightside.lastGrades', JSON.stringify({ courses: snap.courses.map(function (c) { return { id: c.id, name: c.name, grades: (c.grades || []).map(function (g) { return { id: g.id, name: g.name, type: g.type, num: g.num, display: g.display, pct: g.pct }; }) }; }) }));
      if (fresh.length) {
        var box = el('div', 'background:#eaf7ee;border-radius:14px;padding:10px 14px;margin:6px 0;font-size:14px;line-height:1.45');
        box.appendChild(el('div', 'font-weight:700;margin-bottom:2px', '📊 New since your last sync'));
        fresh.slice(0, 6).forEach(function (g) { box.appendChild(el('div', '', BS.shortCourse(g.course) + ' — ' + g.name + ': ' + (g.num != null && g.den ? BS.round(g.num, 2) + '/' + BS.round(g.den, 2) : g.display) + (g.pct != null ? ' (' + BS.round(g.pct, 1) + '%)' : ''))); });
        if (fresh.length > 6) box.appendChild(el('div', 'color:#555', '+' + (fresh.length - 6) + ' more'));
        body.appendChild(box);
      }
    } catch (e) {}
    if (errors.length) body.appendChild(el('div', 'color:#8a6d00;font-size:12px;margin:4px 0', 'Some parts were not available to students (' + errors.length + '). That\'s normal; the rest synced.'));
    var cloudLine = el('div', 'font-size:15px;margin:8px 0');
    body.appendChild(cloudLine);
    var copyBtn = button('Copy for Brightside app', !CFG.u, function () {
      gzipB64(json).then(function (txt) { return navigator.clipboard.writeText(txt); }).then(function () {
        copyBtn.textContent = 'Copied ✓ — open Brightside, it will import'; copyBtn.style.background = '#34c759'; copyBtn.style.color = '#fff';
      }).catch(function (e) { copyBtn.textContent = 'Copy failed: ' + e.message; });
    });
    body.appendChild(copyBtn);
    var open = button('Open Brightside', false, function () { location.href = APP + (CFG.u ? '#synced' : '#paste'); });
    body.appendChild(open);
    body.appendChild(button('Close', false, close));
    if (!CFG.u) {
      setStatus('Not linked to Google yet', 100); fill.style.background = '#ff9500';
      cloudLine.innerHTML = '';
      var warn = el('div', 'background:#fff4e5;border-radius:14px;padding:12px 14px;font-size:15px;line-height:1.45');
      warn.appendChild(el('div', 'font-weight:700;margin-bottom:4px', '⚠️ This bookmark doesn\'t know your Google backend'));
      warn.appendChild(el('div', '', 'It was probably copied before you connected Google. Fix it once: in Brightside go to Settings → Brightspace sync button → Copy sync button, then edit this bookmark and paste over its address. For now, tap “Copy for Brightside app” and open Brightside — it will offer to import.'));
      cloudLine.appendChild(warn);
      return;
    }
    setStatus('Sending to your Google backend…', 90);
    var payload = JSON.stringify({ t: CFG.t, a: 'snapshot', data: snap });
    function ok(r, how) {
      setStatus('Synced ✓', 100); fill.style.background = '#34c759';
      cloudLine.textContent = '☁️ Saved to your Google backend' + (r && r.calendar ? ' · Calendar: ' + r.calendar.created + ' added, ' + r.calendar.updated + ' updated' : '') + (how ? ' (' + how + ')' : '') + '. Pull down in Brightside to see it.';
    }
    function confirmArrived() { // ask Google which sync it has; true if it's this one
      return fetch(CFG.u + (CFG.u.indexOf('?') < 0 ? '?' : '&') + 't=' + encodeURIComponent(CFG.t) + '&a=status').then(function (r) { return r.json(); })
        .then(function (j) { return !!(j && j.ok && j.snapshotAt === snap.fetchedAt); }).catch(function () { return false; });
    }
    function formFallback(reason) {
      // Last resort: a normal form post in a new tab (no browser security rules can block that). Google shows {"ok":true} there.
      setStatus('One more step…', 95); fill.style.background = '#ff9500';
      cloudLine.innerHTML = '';
      cloudLine.appendChild(el('div', 'font-size:14px;margin-bottom:6px', 'Your browser blocked the direct send (' + reason + '). Tap below — a Google tab opens and saves it; you can close that tab when it says "ok":true.'));
      var f = document.createElement('form'); f.method = 'POST'; f.action = CFG.u; f.target = '_blank'; f.style.display = 'none';
      var i = document.createElement('input'); i.type = 'hidden'; i.name = 'payload'; i.value = payload; f.appendChild(i); document.body.appendChild(f);
      var b = button('Send to Google', true, function () { f.submit(); b.textContent = 'Sent — check the new tab ✓'; b.style.background = '#34c759'; setTimeout(function () { confirmArrived().then(function (yes) { if (yes) ok(null, 'via new tab'); }); }, 6000); });
      cloudLine.appendChild(b);
    }
    return fetch(CFG.u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: payload, redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (r && r.error === 'bad token') throw Object.assign(new Error('bad token'), { fatal: true });
        if (!r || !r.ok) throw new Error(r && r.error || 'backend error');
        ok(r);
      })
      .catch(function (e) {
        if (e.fatal) { setStatus('Wrong password for your Google backend', 100); fill.style.background = '#ff3b30'; cloudLine.textContent = 'Copy the sync button again in Brightside (Settings → Brightspace sync button) and replace this bookmark.'; return; }
        // Reply unreadable? Send blind, then ask Google whether it arrived.
        return fetch(CFG.u, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: payload })
          .catch(function () {})
          .then(function () { setStatus('Checking with Google…', 95); return new Promise(function (res) { setTimeout(res, 2500); }); })
          .then(confirmArrived)
          .then(function (yes) { if (yes) ok(null, 'confirmed'); else formFallback(e.message); });
      });
  }
})();
