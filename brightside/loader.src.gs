/* ☀️ BRIGHTSIDE BACKEND — paste ALL of this into Code.gs (replace what's there), then tap Save 💾.
   Then: Deploy → New deployment → ⚙ Web app → Execute as: Me → Who has access: Anyone → Deploy → Authorize.
   This short loader downloads the full Brightside backend from aleggies.github.io and keeps it up to date by itself,
   so you never have to paste code again. Your data stays in your own Google account. */
var PRESET_TOKEN = '__TOKEN__';
var BRIGHTSIDE_URL = 'https://aleggies.github.io/brightside/backend.js';

function doGet(e) { return bs_().doGet(e); }
function doPost(e) { return bs_().doPost(e); }
function syncAll() { return bs_().syncAll(); }
function setup() { return bs_().setup(); }

function bs_() {
  var g = globalThis;
  if (g.__bs) return g.__bs;
  var cache = CacheService.getScriptCache(), code = null;
  try { code = cache.get('bsCode'); } catch (x) {}
  if (!code) {
    var r = UrlFetchApp.fetch(BRIGHTSIDE_URL + '?h=' + Math.floor(Date.now() / 3600000), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('Could not download the Brightside backend (HTTP ' + r.getResponseCode() + ')');
    code = r.getContentText('UTF-8');
    try { cache.put('bsCode', code, 3600); } catch (x) {}
  }
  g.__bs = new Function('PRESET_TOKEN', code + '\nreturn { doGet: doGet, doPost: doPost, syncAll: syncAll, setup: setup };')(PRESET_TOKEN);
  return g.__bs;
}

// Never runs. It just lists the Google services Brightside uses, so Google asks your permission for them.
function permissions_() {
  CalendarApp.getAllCalendars(); MailApp.getRemainingDailyQuota(); ScriptApp.getProjectTriggers();
  PropertiesService.getScriptProperties(); LockService.getScriptLock(); CacheService.getScriptCache();
  UrlFetchApp.fetch('https://aleggies.github.io'); Session.getEffectiveUser().getEmail();
}
