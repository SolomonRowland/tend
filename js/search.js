'use strict';
/* Tend: Search everything, the Settings menu, the Help Center and pull down to refresh. */

/* ---------- search: one box for the whole app ----------
   Type a task, a name, a phone number, a VIN or plate, or a word from a note. Every matching task,
   belonging, contact and help guide shows in one list, and a tap opens it. */
var FIND_MAX = 5;
function searchBtn() { return '<button class="iconbtn" data-act="find" aria-label="Search everything">' + ic('search', 20, 2.2) + '</button>'; }
/* the small row at the top of each tab: what's on this screen on the left, Search on the right */
function eyeRow(text) { return '<div class="headrow eyerow"><span class="eyebrow">' + text + '</span>' + searchBtn() + '</div>'; }
function findWords(q) { return String(q || '').toLowerCase().replace(/#/g, '').split(/\s+/).filter(Boolean); }
function findHay(parts) { return parts.filter(function (x) { return x != null && x !== ''; }).join(' ').toLowerCase(); }
function wordsIn(words, hay, phones) {
  return words.every(function (w) {
    if (hay.indexOf(w) >= 0) return true;
    var d = w.replace(/\D/g, ''); // phone numbers match however they're typed: 555-0100, (555) 0100, 5550100
    return !!phones && d.length >= 3 && /^[\d().+-]+$/.test(w) && phones.indexOf(d) >= 0;
  });
}
function taskHay(t) {
  var c = t.contact && db.contacts.find(function (x) { return x.id === t.contact; }), b = itemById(t.item);
  return findHay([t.name, t.cat, t.who, t.owner, t.notes, t.how, t.freq, (t.steps || []).map(function (s) { return s.t; }).join(' '), t.amount ? 'bill' : '', t.autopay ? 'autopay' : '', c && c.name, b && b.name]);
}
function itemHay(b) { return findHay([b.name, b.type, b.notes].concat(Object.keys(b.fields).map(function (k) { return b.fields[k]; }))); }
function conHay(c) { return findHay([c.name, c.role, c.askFor, c.email, c.street, c.city, c.state, c.zip, c.web, c.login, c.notes, c.hoursNote]); }
function conPhones(c) { return [c.phone, c.text, c.after].map(function (p) { return String(p || '').replace(/\D/g, ''); }).filter(Boolean).join(' '); }
function findGroups() {
  var words = findWords(ui.fq); if (!words.length) return [];
  // something whose name starts with the first word comes first; otherwise each list keeps its own order
  var lead = function (list, name) {
    return list.map(function (x, i) { return [x, i, String(name(x) || '').toLowerCase().indexOf(words[0]) === 0 ? 0 : 1]; })
      .sort(function (a, b) { return a[2] - b[2] || a[1] - b[1]; }).map(function (x) { return x[0]; });
  };
  var out = [];
  out.push(['tasks', 'Tasks', lead(rows().filter(function (r) { return wordsIn(words, taskHay(r.t)); }), function (r) { return r.t.name; }), function (r, i) { return taskRow(r, i % 2); }]);
  out.push(['items', 'Belongings', lead(db.items.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).filter(function (b) { return wordsIn(words, itemHay(b)); }), function (b) { return b.name; }), function (b, i) { return itemRow(b, i % 2); }]);
  out.push(['contacts', 'Contacts', lead(db.contacts.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).filter(function (c) { return wordsIn(words, conHay(c), conPhones(c)); }), function (c) { return c.name; }), conListRow]);
  out.push(['help', 'Help Guides', HELP_ORDER().filter(function (k) { return wordsIn(words, helpHay(k)); }), function (k) { return helpRow(k); }]);
  return out.filter(function (g) { return g[2].length; });
}
function findResults() {
  var q = String(ui.fq || '').trim();
  if (!q) return '<p class="note findnote">Type a task, a name, a phone number, a VIN or plate, or a word from a note. Everything that matches shows here.</p>';
  var groups = findGroups();
  if (!groups.length) return emptyBox('search', 'No Matches', 'Nothing matches “' + esc(q) + '”. Check the spelling or try fewer words.');
  return groups.map(function (g) {
    var all = (ui.fall || {})[g[0]] || g[2].length <= FIND_MAX + 1, list = all ? g[2] : g[2].slice(0, FIND_MAX);
    return '<div class="findg"><div class="section"><h2 style="font-size:17px">' + g[1] + '</h2><span class="findn">' + g[2].length + '</span></div>' +
      '<div class="' + (g[0] === 'help' ? 'listcard' : 'stack') + '">' + list.map(g[3]).join('') + '</div>' +
      (all ? '' : '<button class="link findall" data-act="find-all" data-k="' + g[0] + '">Show All ' + g[2].length + '</button>') + '</div>';
  }).join('');
}
function scrFind() {
  return '<header class="head findhead"><div class="headrow">' + backBtn() + '<span style="font-weight:700">Search</span><span style="width:72px"></span></div>' +
    searchBox('fq', ui.fq || '', 'Tasks, people, VIN, plate, notes', 'Search everything') + '</header>' +
    '<div id="results" class="findres">' + findResults() + '</div><div class="pad-b"></div>';
}
function openFind() {
  go('find', { fq: '', fall: {} }, true);
  var i = document.getElementById('fq'); if (i) i.focus({ preventScroll: true }); // in the same tap, so the iPhone keyboard comes up
}

/* ---------- Settings: a menu, and each section on its own page ---------- */
var SET_SECS = { house: 'Household and Sharing', remind: 'Reminders and Notifications', look: 'Appearance', data: 'Backup and Data', privacy: 'Privacy', about: 'About and Updates' };
function setRow(act, icon, title, sub, extra) {
  return '<button class="lrow setrow" data-act="' + act + '"' + (extra || '') + '><span class="seticon">' + ic(icon, 19) + '</span><span class="col"><span class="t">' + title + '</span>' +
    (sub ? '<span class="s">' + sub + '</span>' : '') + '</span>' + ic('next', 18, 2.2) + '</button>';
}
function scrSettings() {
  var pf = getProfile(), rp = remindPrefs(), lab = function (list, v) { var m = list.find(function (x) { return String(x[0]) === String(v); }); return m ? m[1] : ''; };
  var lb = db.lastBackup ? new Date(db.lastBackup) : null, th = THEMES.find(function (x) { return x[0] === curTheme(); }) || THEMES[0], md = MODES.find(function (x) { return x[0] === curMode(); });
  var h = '<header class="head" style="gap:10px"><div class="headrow">' + backBtn() + searchBtn() + '</div><h1>Settings</h1></header>';
  h += '<div class="section"><h2 style="font-size:15px" class="seth">You</h2></div><div class="listcard">' +
    setRow('edit-profile', 'user', 'Your Profile', esc([[pf.first, pf.last].filter(Boolean).join(' '), pf.phone].filter(Boolean).join(' · ') || 'Name, phone, email, birthday')) +
    (C.on && C.hid ? setRow('set-sec', 'people', 'Household and Sharing', esc(C.house || 'Your household') + ' · ' + C.members.length + (C.members.length === 1 ? ' person' : ' people'), ' data-sec="house"') : '') +
    setRow('set-sec', 'bell', 'Reminders and Notifications', esc('Ready ' + lab(REMIND_DAYS, rp.days).toLowerCase() + ' · ' + lab(CAL_APPS, rp.cal)) + (C.on && C.hid ? ' · Heads-up ' + (N.state === 'on' ? 'on' : 'off') : ''), ' data-sec="remind"') +
    setRow('set-sec', 'spark', 'Appearance', esc((md ? md[1] : '') + ' · ' + th[1]), ' data-sec="look"') + '</div>';
  h += '<div class="section"><h2 style="font-size:15px" class="seth">Your List</h2></div><div class="listcard">' +
    setRow('starter', 'plus', 'Suggested Tasks', 'Add tasks people often forget') +
    setRow('set-sec', 'save', 'Backup and Data', lb ? 'Last backup ' + esc(fmt(lb, true)) : 'No backup file saved yet', ' data-sec="data"') + '</div>';
  h += '<div class="section"><h2 style="font-size:15px" class="seth">Help</h2></div><div class="listcard">' +
    setRow('help', 'help', 'Help Center', 'Step-by-step guides with pictures') +
    (C.on && C.user ? setRow('set-sec', 'lock', 'Privacy', 'Privacy Policy, your data, delete your account', ' data-sec="privacy"') : '') +
    setRow('set-sec', 'info', 'About and Updates', 'Version ' + APP_VERSION + ' · Update App', ' data-sec="about"') + '</div>';
  if (C.on && C.hid) h += '<div class="stack" style="margin-top:18px"><button class="btn secondary" data-act="sign-out">Sign Out</button></div>';
  return h + '<div class="pad-b"></div>';
}
function scrSetSec() {
  var s = SET_SECS[ui.sec] ? ui.sec : 'about';
  var h = '<header class="head" style="gap:10px"><div class="headrow">' + backBtn() + '</div><h1>' + SET_SECS[s] + '</h1></header>';
  if (s === 'house') h += cloudSettings();
  if (s === 'remind') {
    var rp = remindPrefs(), lab = function (list, v) { var m = list.find(function (x) { return String(x[0]) === String(v); }); return m ? m[1] : ''; };
    h += '<div class="section"><h2 style="font-size:19px">Reminders</h2><button class="link" data-act="edit-prefs">Edit</button></div><div class="listcard">' +
      [['Ready Early', lab(REMIND_DAYS, rp.days)], ['Calendar App', lab(CAL_APPS, rp.cal)], ['Alert Time', rp.cal === 'google' ? 'Set in Google Calendar' : lab(ALERT_HOURS, rp.hour)]].map(function (x) {
        return '<div class="lrow"><span class="s">' + x[0] + '</span><span class="t" style="text-align:right">' + esc(x[1]) + '</span></div>';
      }).join('') + '</div><p class="note" style="text-align:left;padding:8px 20px 0">' + (C.on ? 'Ready Early is how far ahead a task shows as due. ' : 'Tend can’t send texts or notifications on its own. ') + 'On any task, tap Add to Calendar and your calendar alerts you at the time above.</p>';
    h += notifySettings();
  }
  if (s === 'look') {
    var ct = curTheme(), cm = curMode();
    h += '<div class="section"><h2 style="font-size:19px">Light or Dark</h2></div><div class="seg seg3" role="group" aria-label="Light or dark" style="margin:0 16px 10px">' + MODES.map(function (x) {
      return '<button data-act="mode" data-v="' + x[0] + '" aria-pressed="' + (cm === x[0]) + '">' + x[1] + '</button>';
    }).join('') + '</div>';
    h += '<div class="section"><h2 style="font-size:19px">Color Theme</h2></div><div class="themes" role="group" aria-label="Color Theme">' + THEMES.map(function (x) {
      return '<button class="themebtn" data-act="theme" data-t="' + x[0] + '" aria-pressed="' + (ct === x[0]) + '"><span class="sw"><i style="background:' + x[2] + '"></i><i style="background:' + x[3] + '"></i></span>' + x[1] + '</button>';
    }).join('') + '</div><p class="note" style="text-align:left;padding:8px 20px 0">Automatic follows your device’s light or dark setting. Tend Blue is the standard look. These only change this device.</p>';
  }
  if (s === 'privacy') {
    var ag = C.agreed && C.agreed.at ? new Date(C.agreed.at) : null;
    h += '<div class="section"><h2 style="font-size:19px">Privacy Policy</h2></div><div class="stack">' +
      '<div class="tip" style="margin:0">Tend has no ads or tracking and never sells your information. Your list is shared only with the people in your household.' +
      (ag && !isNaN(ag) ? ' You agreed to version ' + esc(C.agreed.version) + ' on ' + esc(fmt(ag, true)) + '.' : '') + '</div>' +
      '<a class="btn secondary" href="' + policyUrl() + '" target="_blank" rel="noopener">' + ic('lock', 18) + 'Read the Privacy Policy</a></div>';
    h += '<div class="section"><h2 style="font-size:19px">Your Data</h2></div><div class="stack">' +
      '<button class="btn secondary" data-act="backup">' + ic('save', 18) + 'Save a Copy of Your Data</button>' +
      '<p class="note" style="text-align:left;margin:0">The copy is a backup file with everything in your list. Keep it somewhere private: anyone with the file can read it.</p></div>';
    if (C.on && C.user) h += '<div class="section"><h2 style="font-size:19px">Delete Your Account</h2></div><div class="stack">' +
      '<p class="note" style="text-align:left;margin:0">Deletes your sign-in, your profile and your notifications for good.' + (C.hid ? (C.members.length > 1 ? ' ' + esc(C.house) + ' and its list stay with the others in it.' : ' Because you’re the only person in ' + esc(C.house) + ', its whole list and photos are deleted too.') : '') + '</p>' +
      '<button class="btn danger" data-act="account-del"' + (C.auth.busy ? ' disabled' : '') + '>' + (C.auth.busy ? '<i class="spin"></i>Deleting…' : 'Delete My Account') + '</button></div>';
  }
  if (s === 'data') {
    var lb = db.lastBackup ? new Date(db.lastBackup) : null;
    h += '<div class="section"><h2 style="font-size:19px">Backup</h2>' + (lb ? '<span style="font-size:13px;color:var(--muted);font-weight:600">Last saved ' + esc(fmt(lb, true)) + '</span>' : '') + '</div><div class="stack">' +
      '<div class="tip" style="margin:0">' + (C.on ? 'Your list is saved online and shared with your household. A backup file is still a good safety net. Save one' : 'Your list is saved on this device only. Save a backup file') + ' to iCloud Drive or Files about once a month, and before you change phones.</div>' +
      '<button class="btn primary" data-act="backup">' + ic('save', 20) + 'Save a Backup File</button>' +
      '<button class="btn secondary" data-act="restore">' + ic('upload', 18) + 'Restore from a Backup File</button></div>';
    h += '<div class="section"><h2 style="font-size:19px">Erase</h2></div><div class="stack">' +
      '<button class="btn danger' + (ui.armed === 'wipe' ? ' armed' : '') + '" data-act="wipe">' + (ui.armed === 'wipe' ? 'Tap Again to Erase Everything' : 'Erase All Data and Start Over') + '</button></div>';
    if (!C.on) h += '<div class="section"><h2 style="font-size:19px">Testing</h2></div><p class="note" style="text-align:left;padding:0 20px 8px">For trying Tend out. Each of these replaces your whole list.</p><div class="stack">' +
      '<button class="btn secondary" data-act="example"' + (ui.armed === 'example' ? ' style="background:var(--fill);color:#fff"' : '') + '>' + (ui.armed === 'example' ? 'Tap Again: Replaces Your Current List' : 'Load Example Data') + '</button></div>';
  }
  if (s === 'about') {
    h += '<div class="section"><h2 style="font-size:19px">Your List</h2></div><div class="listcard">' +
      [['Tasks', db.tasks.length], ['Contacts', db.contacts.length], ['Belongings', db.items.length]].map(function (x) { return '<div class="lrow"><span class="s">' + x[0] + '</span><span class="t">' + x[1] + '</span></div>'; }).join('') +
      '<div class="lrow"><span class="s">Saved on This Device</span><span class="t" style="color:' + (storageOk ? 'var(--green)' : 'var(--red)') + '">' + (storageOk ? 'Yes' : 'Problem: back up now') + '</span></div>' +
      (C.on && C.hid ? '<div class="lrow"><span class="s">Saved Online</span><span class="t">' + (C.online ? (pendingCount() ? 'Syncing…' : 'Yes, up to date') : 'Offline for now') + '</span></div>' : '') + '</div>';
    h += '<div class="section"><h2 style="font-size:19px">App Version</h2><span style="font-size:13px;color:var(--muted);font-weight:600">' + APP_VERSION + '</span></div><div class="stack">' +
      '<p class="note" style="text-align:left;padding:0 4px">Tend updates itself when you open it. To get the newest version right now, tap Update App' + (isStandalone() ? ', or pull down from the top of any screen.' : '.') + '</p>' +
      '<button class="btn secondary" data-act="update-app">' + ic('refresh', 18) + 'Update App</button></div>';
    if (location.protocol !== 'capacitor:') h += '<div class="section"><h2 style="font-size:19px">Put Tend on Your Home Screen</h2></div><div class="tip" style="margin:0 16px">' +
      '<strong>iPhone:</strong> in Safari, tap Share, then Add to Home Screen.<br><strong>Android:</strong> in Chrome, tap the ⋮ menu, then Add to Home screen or Install app.<br>It opens like an app, works with no signal, and can send a daily heads-up.</div>';
  }
  return h + '<div class="pad-b"></div>';
}
function inSettingsScreen() { return ['settings', 'set', 'profile', 'prefs', 'help', 'help-guide'].indexOf(ui.screen) >= 0; }

/* ---------- getting the newest version: Update App, and pull down to refresh ---------- */
var updating = false, RESUME = 'tend.resume';
/* Reload with the newest version, and come back to the same screen. quiet: the pull pill already says Updating… */
function updateApp(quiet) {
  if (updating) return true;
  if (!navigator.onLine) { showToast('You’re offline. Tend is showing what’s saved on this device.', null, true); return false; }
  updating = true; if (!quiet) showToast('Updating…');
  var done = function () {
    try { sessionStorage.setItem(RESUME, JSON.stringify({ screen: ui.screen, taskId: ui.taskId, conId: ui.conId, itemId: ui.itemId, sec: ui.sec, guide: ui.guide, dir: ui.dir })); } catch (e) {}
    location.reload();
  };
  var check = 'serviceWorker' in navigator ? navigator.serviceWorker.getRegistration().then(function (r) { return r && r.update(); }) : Promise.resolve();
  var least = new Promise(function (ok) { setTimeout(ok, 700); }), most = new Promise(function (ok) { setTimeout(ok, 4000); }); // long enough to read, never stuck
  Promise.race([Promise.all([check, least]), most]).catch(function () {}).then(done);
  return true;
}
/* after an update, open the screen they were on (lists and pages only; a half-filled form starts over) */
function resumeScreen() {
  var r = null; try { r = JSON.parse(sessionStorage.getItem(RESUME) || 'null'); sessionStorage.removeItem(RESUME); } catch (e) {}
  if (!r || PULL_OK.indexOf(r.screen) < 0 || !db) return;
  if (r.screen === 'task' && !db.tasks.some(function (t) { return t.id === r.taskId; })) return;
  if (r.screen === 'item' && !itemById(r.itemId)) return;
  if (r.screen === 'contact' && !db.contacts.some(function (c) { return c.id === r.conId; })) return;
  var deep = ['task', 'item', 'contact', 'set', 'help', 'help-guide'].indexOf(r.screen) >= 0;
  ui.stack = deep ? [{ screen: r.screen === 'set' || r.screen.indexOf('help') === 0 ? 'settings' : r.screen === 'task' ? 'list' : r.dir === 'items' ? 'items' : 'contacts' }] : [];
  ['taskId', 'conId', 'itemId', 'sec', 'guide', 'dir'].forEach(function (k) { if (r[k] != null) ui[k] = r[k]; });
  ui.screen = r.screen; render();
}
/* Pull down from the top of a screen to get the newest list and app, like Deadline: the Tend logo, then
   Pull to update, Release to update, Updating… Only in the Home Screen app: Safari has its own. */
var PULL_OK = ['home', 'list', 'calendar', 'contacts', 'items', 'item', 'contact', 'task', 'settings', 'set', 'help', 'help-guide'], PULL_AT = 70;
(function pullToRefresh() {
  if (!isStandalone() || !('ontouchstart' in window)) return;
  var pill = document.createElement('div'); pill.id = 'pull'; pill.setAttribute('aria-hidden', 'true');
  pill.innerHTML = '<img class="pull-mark" src="apple-touch-icon.png" alt=""><span class="pull-text"></span>';
  document.body.appendChild(pill);
  var text = pill.querySelector('.pull-text'), y0 = null, dist = 0, armed = false;
  function show(d, label) {
    pill.style.setProperty('--d', d + 'px'); pill.style.setProperty('--grow', .6 + .4 * Math.min(1, d / PULL_AT));
    pill.classList.toggle('on', d > 4); text.textContent = label;
  }
  function blocked(e) {
    return updating || view.scrollTop > 0 || PULL_OK.indexOf(ui.screen) < 0 || document.getElementById('modal').innerHTML || document.querySelector('.viewer, .hzoom') ||
      (e.target.closest && e.target.closest('input,textarea,select,.swipe'));
  }
  view.addEventListener('touchstart', function (e) { y0 = e.touches.length === 1 && !blocked(e) ? e.touches[0].clientY : null; dist = 0; armed = false; }, { passive: true });
  view.addEventListener('touchmove', function (e) {
    if (y0 === null) return;
    if (view.scrollTop > 0) { y0 = null; show(0, ''); return; }
    dist = Math.max(0, (e.touches[0].clientY - y0) * 0.5);
    if (dist >= PULL_AT && !armed) { armed = true; haptic(8); } else if (dist < PULL_AT) armed = false;
    show(Math.min(dist, PULL_AT + 20), dist >= PULL_AT ? 'Release to update' : 'Pull to update');
  }, { passive: true });
  view.addEventListener('touchend', function () {
    if (y0 === null) return; y0 = null;
    if (dist < PULL_AT) { show(0, ''); return; }
    pill.classList.add('busy'); show(PULL_AT, 'Updating…');
    if (!updateApp(true)) { pill.classList.remove('busy'); show(0, ''); }
  }, { passive: true });
  view.addEventListener('touchcancel', function () { y0 = null; show(0, ''); }, { passive: true });
})();
