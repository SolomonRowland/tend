/* Table & Task: board meeting minutes.
   Only the account owner and the logins the owner lists as board members see the Board tab (the database enforces it).
   A meeting has attendance, an agenda, a motion and a vote per item, notes, an optional recording with the words
   typed out, and printable minutes. The next meeting approves the last one's minutes, which locks them.
   The rules it follows are from the Illinois General Not For Profit Corporation Act (805 ILCS 105), noted where used.
   This file uses the helpers in app.js (S, T, save, editRow, openSheet, ask, esc and so on). */

var BOARD_TITLES = ['President', 'Chair', 'Vice President', 'Secretary', 'Treasurer', 'Director'];
var MTG_KINDS = [['regular', 'Regular Meeting'], ['special', 'Special Meeting'], ['annual', 'Annual Meeting']];
var ATT = [['present', 'Here'], ['remote', 'Remote'], ['absent', 'Absent']];
var VOTES = [['yes', 'Yes'], ['no', 'No'], ['abstain', 'Abstain'], ['recused', 'Recused']];
IC.board = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11l2 2 4-4M9 17h6"/></svg>';
IC.mic2 = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>';
IC.lock = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>';

function isBoard() { return !!(S.acct && S.user && (S.acct.role === 'owner' || T('ed_board').some(function (b) { return b.user_id === S.user.id && b.active !== false; }))); }
function isOwner() { return !!(S.acct && S.acct.role === 'owner'); }
// the owner and admins choose the board members; only the owner unlocks approved minutes
function isAdmin() { return !!(S.acct && (S.acct.role === 'owner' || S.acct.role === 'admin')); }
function seats(all) { return T('ed_board').filter(function (b) { return all || b.active !== false; }).sort(function (a, b) { return (a.sort || 0) - (b.sort || 0) || String(a.name).localeCompare(b.name); }); }
function seatName(id) { var b = byId('ed_board', id); return b ? b.name : 'Former Director'; }
function seatByTitle(re) { var b = seats().find(function (x) { return re.test(x.title || ''); }); return b ? b.name : ''; }
function mtg() { return S.mtg ? byId('ed_meetings', S.mtg) : null; }
function mtgItems(id) { return T('ed_meeting_items').filter(function (i) { return i.meeting_id === id; }).sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); }); }
function mtgLocked(m) { return m.status === 'approved'; }
function majority(n) { return Math.floor(n / 2) + 1; }
// 108.15(a): a majority of the directors in office is a quorum unless the bylaws say otherwise, and never less than one third.
function quorumOf(m) { return (m && m.quorum) || +bylawRules().quorum || majority(seats().length); }
function attOf(m) { return m.attendance || {}; }
function hereIds(m) { var a = attOf(m); return seats(true).filter(function (b) { return a[b.id] === 'present' || a[b.id] === 'remote'; }).map(function (b) { return b.id; }); }
function clock(iso) { return iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : ''; }
function mmss(s) { s = Math.max(0, Math.round(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x; }
function mtgWhen(m) { return [m.on_date ? fmtDay(m.on_date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : 'No date yet', fmtTime(m.start_time)].filter(Boolean).join(' · '); }
function lastMeeting() { return T('ed_meetings').slice().sort(function (a, b) { return String(b.on_date || '').localeCompare(String(a.on_date || '')); })[0] || null; }
function mapLink(addr) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(addr); }
function mtgTag(m) { return m.status === 'approved' ? pill('Approved', 'tone-green') : m.status === 'adjourned' ? pill('Draft Minutes', 'tone-amber') : m.status === 'open' ? pill('In Session', 'tone-red') : m.on_date && m.on_date < TODAY ? pill('Not Held Yet', '') : pill('Scheduled', ''); }
// 108.15(b): the act of a majority of the directors present, with a quorum, is the act of the board. An abstention still
// counts as present. 108.60(c): a director with a conflict counts toward the quorum but not in the vote.
function tally(votes, m) {
  var ids = hereIds(m); if (!ids.length) ids = Object.keys(votes || {});
  var t = { yes: 0, no: 0, abstain: 0, recused: 0, blank: 0, of: 0 };
  ids.forEach(function (id) { var v = (votes || {})[id]; if (v) t[v]++; else t.blank++; });
  t.of = ids.length - t.recused; t.any = t.yes + t.no + t.abstain + t.recused > 0; t.need = majority(t.of); t.passed = t.yes >= t.need && t.of > 0;
  return t;
}
function tallyText(t) { return t.yes + ' yes, ' + t.no + ' no' + (t.abstain ? ', ' + t.abstain + ' abstained' : '') + (t.recused ? ', ' + t.recused + ' recused' : ''); }
function resultPill(i) { return i.result === 'passed' ? pill('Passed', 'tone-green') : i.result === 'failed' ? pill('Did Not Pass', 'tone-red') : i.result === 'tabled' ? pill('Tabled', 'tone-amber') : ''; }
function agendaTemplate(kind) {
  var pres = seatByTitle(/president|chair/i), sec = seatByTitle(/secretary/i), tre = seatByTitle(/treasurer/i);
  // [kind, title, led by, decision needed, purpose]
  var a = [['order', 'Call To Order And Opening Prayer', pres, false, 'Open the meeting and note the time'], ['roll', 'Roll Call, Quorum And Recording Consent', sec, false, 'Each director answers by name, and each says yes to being recorded'], ['conflict', 'Conflict Of Interest Check', pres, false, 'Let any director disclose a personal stake in today’s business'],
    ['minutes', 'Approve The Last Meeting’s Minutes', sec, true, 'Make the last meeting’s minutes the official record'], ['report', 'Financial Report', tre, false, 'Review income, spending and balances'], ['report', 'Ministry Reports', '', false, 'Hear what has happened since the last meeting']];
  if (kind === 'annual') a.push(['new', 'Elect Officers And Directors', pres, true, 'Fill the offices and board seats for the coming year'], ['new', 'Approve The Budget For The Year', tre, true, 'Set the spending plan for the year'], ['report', 'Annual Filings Check', sec, false, 'Confirm the yearly state and federal filings are done or scheduled']);
  if (kind === 'special') a = a.slice(0, 3).concat([['new', 'The Reason For This Special Meeting', pres, true, '']]);
  else a.push(['old', 'Old Business', '', false, 'Finish items carried over from earlier meetings'], ['new', 'New Business', '', false, 'Take up anything new']);
  a.push(['next', 'Next Meeting Date', '', false, 'Agree on when the board meets next'], ['adjourn', 'Closing Prayer And Adjournment', pres, false, '']);
  return a;
}
function needsDecision(i) { return !!(i.needs_decision || i.motion || (i.kind === 'minutes' && i.needs_decision == null)); }
function localIso(day, hm) { if (!day || !hm) return null; var d = new Date(day + 'T' + hm + ':00'); return isNaN(d) ? null : d.toISOString(); }
function hmOf(iso) { if (!iso) return ''; var d = new Date(iso); return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes(); }
function invitedIds(m) { var all = seats().map(function (b) { return b.id; }), inv = (m.invited || []).filter(function (id) { return all.indexOf(id) >= 0; }); return inv.length ? inv : all; }
function openFollowUps() { var out = []; T('ed_meeting_items').forEach(function (i) { if (i.follow_up && !i.follow_done) { var m = byId('ed_meetings', i.meeting_id); if (m && m.status !== 'scheduled') out.push({ i: i, m: m }); } }); return out.sort(function (a, b) { return String(a.i.due_on || '9999').localeCompare(String(b.i.due_on || '9999')); }); }
var ITEM_HINT = {
  roll: 'Mark who is here under Attendance. Business can only be done with a quorum.',
  conflict: 'Ask: does anyone have a personal or financial interest in anything we will decide? Write down who and what. They mark Recused on that vote.',
  minutes: 'Read the last meeting’s minutes, note any corrections here, then vote. A yes vote locks them.',
  report: 'Reports are usually received without a vote. Add a motion only if the board must decide something.',
  next: 'Write the date, time and place of the next meeting.',
  adjourn: 'Tap Adjourn at the top of the meeting when you close.'
};

/* ---------- the Board tab */
function viewBoard() {
  if (!isBoard()) return '<div class="empty card">The Board page is for board members. The account owner can add you.</div>';
  var ms = T('ed_meetings').slice().sort(function (a, b) { return String(b.on_date || '9999').localeCompare(String(a.on_date || '9999')); });
  var up = ms.filter(function (m) { return m.status === 'scheduled' || m.status === 'open'; }).reverse(), past = ms.filter(function (m) { return m.status === 'adjourned' || m.status === 'approved'; });
  boardSyncSoon();
  var ss = seats(), draft = past.filter(function (m) { return m.status === 'adjourned'; }).length;
  var mrow = function (m) { return row({ act: 'mtg-open', id: m.id, lead: m.on_date ? '<span class="datebox sm"><small>' + dt(m.on_date).toLocaleDateString('en-US', { month: 'short' }) + '</small><b>' + dt(m.on_date).getDate() + '</b></span>' : '<span class="avatar ic tone-red">' + IC.board + '</span>', title: esc(m.title), sub: esc([fmtTime(m.start_time), String(m.location || '').split(',')[0]].filter(Boolean).join(' · ') || 'Board meeting'), right: mtgTag(m) }); };
  var h = '<div class="stats three">' + stat('Directors', ss.length) + stat('Quorum', ss.length ? (+bylawRules().quorum || majority(ss.length)) : '–') + stat('To Approve', draft, draft > 0) + '</div>';
  h += schemaNote();
  var rl = rulesLine(), py = +bylawRules().per_year;
  h += '<div class="list bylawrow">' + row({ act: 'pol-go', id: 'x', lead: '<span class="avatar ic tone-red">' + IC.book + '</span>', title: 'From Your Bylaws', sub: rl ? esc(rl) + (py ? '<br>' + heldThisYear() + ' of ' + py + ' held in ' + TODAY.slice(0, 4) : '') : (isAdmin() ? 'Add your quorum, notice and meetings a year so the app follows them' : 'Not set yet') }) + '</div>';
  if (ss.length < 3) h += '<div class="nstat">' + IC.warn + '<span><b>Illinois needs at least three directors.</b> ' + (isAdmin() ? 'Tap Choose under Board Members before you schedule a meeting.' : 'The account owner adds board members.') + '</span></div>';
  h += secHead('Upcoming') + listBox(up.map(mrow), 'No meeting scheduled. Tap the plus at the top to schedule one from the template.');
  h += secHead('Past Meetings', '', past.length ? String(past.length) : '') + listBox(past.map(mrow), 'Minutes of past meetings will be kept here.');
  var fu = openFollowUps();
  if (fu.length) h += secHead('Follow-Ups', '', String(fu.length)) + listBox(fu.map(function (x) { var late = x.i.due_on && x.i.due_on < TODAY; return row({ act: 'fu-done', id: x.i.id, lead: '<span class="avatar ic ' + (late ? 'tone-red' : 'tone-amber') + '">' + IC.check + '</span>', title: esc(x.i.follow_up), sub: esc([x.i.owner, x.i.due_on ? (late ? 'Was due ' : 'Due ') + fmtDay(x.i.due_on, { month: 'short', day: 'numeric' }) : '', x.m.title].filter(Boolean).join(' · ')) }); }), '');
  h += secHead('Board Members', isAdmin() ? addBtn('Choose', 'seat-pick', '', 'ghost') : '', ss.length ? String(ss.length) : '') + listBox(seats(true).map(function (b) {
    var login = b.user_id && (S.acct.members || []).find(function (x) { return x.user_id === b.user_id; });
    return row({ act: isAdmin() ? 'seat-edit' : '', id: b.id, lead: '<span class="avatar tone-red">' + esc(initials(b.name)) + '</span>', title: esc(b.name), sub: esc([b.title, b.active === false ? 'No longer serving' : login ? 'Has a login' : 'No login'].join(' · ')) });
  }), isAdmin() ? 'Tap Choose and tick your directors from People. They stay here for every meeting.' : 'No board members listed yet.');
  h += '<div class="helpgrp"><div class="list">' + row({ act: 'board-guide', id: 'x', lead: '<span class="avatar ic tone-red">' + IC.book + '</span>', title: 'Illinois Board Meeting Basics', sub: 'What the law asks of a not-for-profit board, in plain words' }) + '</div></div>';
  return h;
}
function initials(n) { return String(n || '?').split(/\s+/).map(function (x) { return x[0] || ''; }).join('').slice(0, 2).toUpperCase(); }
function seatFields(b) {
  var cur = (b && b.user_id) || '', taken = T('ed_board').map(function (b) { return b.user_id; });
  var linked = !!(b && b.contact);
  return (linked ? [{ html: function () { return '<p class="lead" style="flex:1 1 100%;grid-column:1/-1;margin:0">The name comes from People. To take this person off the board, tap Choose on the Board page and untick them.</p>'; } }] : [{ k: 'name', label: 'Name', auto: true }].concat(b && b.id ? [{ k: 'link', label: 'Same Person As', type: 'select', opts: function () { return [['', 'Not linked to People']].concat(T('ed_people').filter(function (p) { return p.status !== 'previous'; }).sort(function (x, y) { return String(x.name).localeCompare(y.name); }).map(function (p) { return [p.id, p.name]; })); }, hint: 'This entry was typed by hand. Pick the matching contact and the two become one, with attendance and votes kept.' }] : [])).concat([{ k: 'title', label: 'Office', type: 'list', opts: BOARD_TITLES, def: 'Director', half: true },
    { k: 'user_id', label: 'Login', type: 'select', half: true, opts: function () { return [['', 'No login']].concat((S.acct.members || []).filter(function (x) { return x.user_id === cur || taken.indexOf(x.user_id) < 0; }).map(function (x) { return [x.user_id, x.name || x.email]; })); }, hint: 'A linked login can open the Board page. Others are listed for attendance and votes only.' },
    ], linked ? [] : [{ k: 'active', label: 'Currently Serving', type: 'check', def: true, hint: 'Turn this off when someone leaves the board, so old minutes keep their name.' }]);
}
/* The roster follows the Directory: every current contact whose type includes Board has a seat. Only the owner
   can change the roster, so the owner's app keeps the two in step whenever the Board tab is drawn. */
var BSYNC = { busy: false, off: false, force: {}, last: '' };
function boardPeople() { return T('ed_people').filter(function (p) { return (p.groups || []).indexOf('Board') >= 0 && p.status !== 'previous'; }); }
function seatUsed(id) { return T('ed_meetings').some(function (m) { return attOf(m)[id] || (m.invited || []).indexOf(id) >= 0; }) || T('ed_meeting_items').some(function (i) { return (i.votes || {})[id]; }); }
function nameBits(x) { return String(x || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(function (w) { return w && !/^(pastor|rev|dr|mr|mrs|ms|bro|sis|brother|sister|elder|deacon|minister|evangelist|apostle|bishop)$/.test(w); }); }
// "Anna" and "Anna Lee" are the same person when one name's words are all inside the other's
function sameName(a, b) { var x = nameBits(a), y = nameBits(b); if (!x.length || !y.length) return false; var sub = function (p, q) { return p.every(function (w) { return q.indexOf(w) >= 0; }); }; return sub(x, y) || sub(y, x); }
function boardDiff() {
  var all = T('ed_board'), want = boardPeople(), jobs = [], used = {}, n = all.length;
  var norm = function (x) { return String(x || '').trim().toLowerCase(); }, hand = function () { return all.filter(function (x) { return !x.contact && !used[x.id]; }); };
  // 1. pair each board person with a seat: already linked, then linked by hand, then the same name, then a close name
  var pairs = want.map(function (p) { return { p: p, ref: 'ed_people:' + p.id, linked: all.find(function (x) { return x.contact === 'ed_people:' + p.id; }), old: null }; });
  pairs.forEach(function (o) { var b = hand().find(function (x) { return BSYNC.force[x.id] === o.p.id; }); if (b) { o.old = b; used[b.id] = 1; } });
  pairs.forEach(function (o) { if (o.old) return; var b = hand().find(function (x) { return norm(x.name) === norm(o.p.name); }); if (b) { o.old = b; used[b.id] = 1; } });
  pairs.forEach(function (o) {
    if (o.old) return; var c = hand().filter(function (x) { return !BSYNC.force[x.id] && sameName(x.name, o.p.name); });
    if (c.length === 1 && pairs.filter(function (q) { return !q.old && sameName(c[0].name, q.p.name); }).length === 1) { o.old = c[0]; used[c[0].id] = 1; }
  });
  pairs.forEach(function (o) {
    var L = o.linked, M = o.old;
    if (L) used[L.id] = 1;
    if (L && M) jobs.push(['merge', M, L, o]);               // a hand-typed seat and a People seat for one person: fold into one
    else if (M) jobs.push(['save', Object.assign({}, M, { contact: o.ref, name: o.p.name, active: true })]);
    else if (!L) jobs.push(['save', { org_id: org().id, name: o.p.name, title: BOARD_TITLES.indexOf(o.p.title) >= 0 ? o.p.title : 'Director', user_id: null, active: true, sort: n++, contact: o.ref }]);
    else if (L.name !== o.p.name || L.active === false) jobs.push(['save', Object.assign({}, L, { name: o.p.name, active: true })]);
  });
  all.forEach(function (b) { if (!b.contact || used[b.id]) return; if (seatUsed(b.id)) { if (b.active !== false) jobs.push(['save', Object.assign({}, b, { active: false })]); } else jobs.push(['del', b]); });
  return jobs;
}
// Fold seat `gone` into seat `keep`: attendance, expected lists and votes move over, then `gone` is removed.
function seatMerge(keep, gone, o) {
  var mv = function (obj) { if (!obj || !(gone.id in obj)) return null; var c = Object.assign({}, obj); if (!(keep.id in c)) c[keep.id] = c[gone.id]; delete c[gone.id]; return c; }, p = Promise.resolve();
  T('ed_meetings').forEach(function (m) {
    var a = mv(m.attendance), inv = (m.invited || []).indexOf(gone.id) >= 0 ? (m.invited || []).map(function (x) { return x === gone.id ? keep.id : x; }).filter(function (x, i, arr) { return arr.indexOf(x) === i; }) : null;
    if (a || inv) p = p.then(function () { return DB.save('ed_meetings', Object.assign({}, m, a ? { attendance: a } : {}, inv ? { invited: inv } : {})).then(function (r) { put('ed_meetings', r); }); });
  });
  T('ed_meeting_items').forEach(function (i) { var v = mv(i.votes); if (v) p = p.then(function () { return DB.save('ed_meeting_items', Object.assign({}, i, { votes: v })).then(function (r) { put('ed_meeting_items', r); }); }); });
  return p.then(function () { return DB.remove('ed_board', gone.id); }).then(function () { drop('ed_board', gone.id); delete BSYNC.force[gone.id];
    return DB.save('ed_board', Object.assign({}, keep, { contact: o.ref, name: o.p.name, active: true, user_id: keep.user_id || gone.user_id || null, title: keep.title && keep.title !== 'Director' ? keep.title : gone.title || keep.title })); }).then(function (r) { put('ed_board', r); });
}
function boardSync() {
  if (!isAdmin() || BSYNC.busy || BSYNC.off) return Promise.resolve();
  var jobs = boardDiff(); if (!jobs.length) { BSYNC.last = ''; return Promise.resolve(); }
  // the same work twice in a row means the saves aren't sticking (the database is a version behind): stop, don't loop
  var sig = JSON.stringify(jobs.map(function (j) { return [j[0], j[1].id || j[1].contact]; }));
  if (sig === BSYNC.last) { BSYNC.off = true; S.schemaOld = true; render(); return Promise.resolve(); }
  BSYNC.last = sig; BSYNC.busy = true;
  return jobs.reduce(function (p, j) { return p.then(function () {
    // the older hand-typed seat is the one meetings point at, so it is kept and the newer one is folded in
    if (j[0] === 'merge') return seatMerge(j[1], j[2], j[3]);
    return j[0] === 'del' ? DB.remove('ed_board', j[1].id).then(function () { drop('ed_board', j[1].id); }) : DB.save('ed_board', j[1]).then(function (r) { put('ed_board', r); }); }); }, Promise.resolve())
    .then(function () { BSYNC.busy = false; render(); }, function (e) { BSYNC.busy = false; BSYNC.off = true; toast(errMsg(e)); });
}
function boardSyncSoon() { if (isAdmin() && !BSYNC.busy && !BSYNC.off && boardDiff().length) setTimeout(boardSync, 0); }
/* The cloud save drops a field the database doesn't have yet, so an old database fails quietly. This spots it:
   a saved row that is missing one of the newer columns means schema.sql hasn't been run since that version. */
function schemaBehind() {
  if (S.schemaOld) return true; if (DB.mode !== 'cloud') return false;
  var b = T('ed_board')[0], m = T('ed_meetings')[0], i = T('ed_meeting_items')[0];
  return !!((b && !('contact' in b)) || (m && !('rating' in m)) || (i && !('done_at' in i)));
}
function schemaNote() {
  if (!schemaBehind()) return '';
  return '<div class="nstat">' + IC.warn + '<span><b>Your database is a step behind the app.</b> ' + (isAdmin() ? 'Checkboxes, the wrap-up and board members from People won’t save until you run schema.sql again. <a href="https://github.com/SolomonRowland/table-and-task/blob/main/supabase/schema.sql" target="_blank" rel="noopener">Open schema.sql</a>, copy all of it, paste it into the Supabase SQL editor and tap Run. Then pull down to refresh.' : 'Ask the account owner to run the latest schema.sql. Until then some board features won’t save.') + '</span></div>';
}
function seatPick() {
  var on = {}; boardPeople().forEach(function (p) { on[p.id] = true; });
  openSheet(function () {
    var ppl = T('ed_people').filter(function (p) { return p.status !== 'previous' || S.sheet.on[p.id]; }).sort(function (a, b) { return String(a.name).localeCompare(b.name); }), n = ppl.filter(function (p) { return S.sheet.on[p.id]; }).length;
    return '<h3>Board Members</h3><p class="lead">Tick everyone who sits on the board. They come from People, and they stay on the Board page for every meeting.</p>' +
      (ppl.length ? '<div class="stbox pickbox">' + ppl.map(function (p) { return '<label class="cbx pickrow"><input type="checkbox" data-pick="' + p.id + '"' + (S.sheet.on[p.id] ? ' checked' : '') + '><span><b>' + esc(p.name) + '</b>' + (p.title ? '<small>' + esc(p.title) + '</small>' : '') + '</span></label>'; }).join('') + '</div>' : '<div class="empty">You have no people yet. Add them under People.</div>') +
      '<p class="small muted" id="pickn">' + plural(n, 'board member') + ' ticked. Illinois needs at least three.</p>' +
      '<div class="acts"><button class="btn ghost" data-a="seat-newp">New Person</button><span class="grow"></span><button class="btn plain" data-a="close">Cancel</button><button class="btn" data-save data-a="sheet-save">Save</button></div>';
  }, function () {
    var on = S.sheet.on, ch = T('ed_people').filter(function (p) { var has = (p.groups || []).indexOf('Board') >= 0 && p.status !== 'previous'; return !!on[p.id] !== has; });
    closeSheet();
    return busy(ch.reduce(function (pr, p) { return pr.then(function () {
      var g = (p.groups || []).filter(function (x) { return x !== 'Board'; }); if (on[p.id]) g.push('Board');
      return DB.save('ed_people', Object.assign({}, p, { groups: g, status: on[p.id] ? 'current' : p.status })).then(function (r) { put('ed_people', r); }); }); }, Promise.resolve()), ch.length ? 'Board updated' : '').then(function () { return boardSync(); }).then(render);
  }, { on: on, after: function (sh) { sh.querySelectorAll('[data-pick]').forEach(function (c) { c.onchange = function () { S.sheet.on[c.getAttribute('data-pick')] = c.checked; S.sheet.dirty = true; var n = sh.querySelectorAll('[data-pick]:checked').length, el = sh.querySelector('#pickn'); if (el) el.textContent = plural(n, 'board member') + ' ticked. Illinois needs at least three.'; }; }); } });
}
function editSeat(b) {
  editRow('ed_board', b, seatFields, { title: b ? (b.contact ? b.name : 'Board Member') : 'Add Board Member', del: b && b.contact ? false : undefined, base: { org_id: org().id, active: true, title: 'Director', sort: T('ed_board').length },
    prep: function (v) { v.org_id = org().id; if (!v.user_id) v.user_id = null; v.active = v.active !== false; S.seatLink = v.link || ''; delete v.link; return v; },
    after: function (r) {
      var pid = S.seatLink, p = pid && byId('ed_people', pid); S.seatLink = ''; if (!p || r.contact) return;
      BSYNC.force[r.id] = pid; BSYNC.off = false; BSYNC.last = '';
      var g = (p.groups || []).slice(); if (g.indexOf('Board') < 0) g.push('Board');
      busy(DB.save('ed_people', Object.assign({}, p, { groups: g, status: 'current' })).then(function (x) { put('ed_people', x); return boardSync(); }), 'Linked').then(render, function () {});
    },
    delMsg: b ? 'Remove ' + b.name + ' from the roster?' : '', delSub: 'Old minutes will show “Former Director” in place of the name. If they only left the board, turn off Currently Serving instead.' });
}
// "January 2027 Board Meeting". While the name is still that default, picking a date renames it to the date's month.
function mtgName(d) { return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) + ' Board Meeting'; }
document.addEventListener('change', function (e) {
  var t = e.target; if (!t || t.name !== 'on_date' || !t.value || !t.closest || !t.closest('#layer')) return;
  var n = document.querySelector('#layer [name="title"]'); if (n && /^[A-Z][a-z]+( \d{4})? Board Meeting$/.test(n.value.trim())) n.value = mtgName(new Date(t.value + 'T12:00:00'));
}, true);
function mtgFields(m) {
  var names = seats().map(function (b) { return b.name; }), n = seats().length;
  // one board member each; a name saved earlier that is no longer on the board stays in its own list so it isn't lost
  var pick = function (cur) { return [['', 'Choose A Board Member']].concat(names.concat(cur && names.indexOf(cur) < 0 ? [cur] : []).map(function (x) { return [x, x]; })); };
  return [{ k: 'title', label: 'Meeting Name', auto: true, def: function () { return mtgName(new Date(Date.now() + 7 * 864e5)); } },
    { k: 'kind', label: 'Meeting Type', type: 'select', opts: MTG_KINDS.map(function (k) { return [k[0], k[1].replace(' Meeting', '')]; }), hint: m && m.id ? '' : 'Each type starts with its own agenda.' },
    { k: 'on_date', label: 'Date', type: 'date', half: true, keep: true, ph: 'Choose a date' }, { k: 'start_time', label: 'Time', type: 'time', half: true, keep: true, ph: 'Choose a time', def: function () { return (lastMeeting() || {}).start_time || ''; } },
    { k: 'location', label: 'Address', ph: '123 Main Street, Springfield, IL 62704', def: function () { return (lastMeeting() || {}).location || org().address || ''; }, hint: 'The full street address, city, state and ZIP. It goes into the minutes and opens in Maps.' },
    { k: 'remote', label: 'Call Or Video Link', ph: 'For directors joining remotely', hint: 'Directors on a call where everyone can hear each other count as present.' },
    { k: 'chair', label: 'Chairman', type: 'select', opts: pick(m && m.chair), half: true, hint: 'Leads the meeting.', def: function () { return seatByTitle(/president|chair/i); } }, { k: 'secretary', label: 'Secretary', type: 'select', opts: pick(m && m.secretary), half: true, hint: 'Takes the minutes.', def: function () { return seatByTitle(/secretary/i); } },
    { k: 'quorum', label: 'Quorum', type: 'int', half: true, def: function () { return +bylawRules().quorum || (n ? majority(n) : ''); } },
    { k: 'notice', label: 'Notice Given', half: true, ph: bylawRules().notice_days ? (bylawRules().notice_how || 'Email') + ', ' + bylawRules().notice_days + ' days' : 'Email, 7 days' },
    { k: 'invited', label: 'Board Members Expected', type: 'multi', opts: function () { return seats().map(function (b) { return [b.id, b.name]; }); }, def: function () { return seats().map(function (b) { return b.id; }); }, hint: 'Every director should get notice. Untick only someone who has already said they can’t come.' },
    { k: 'guests', label: 'Others Attending', ph: 'Guests, staff, advisors' }].concat(m && (m.status === 'adjourned') ? [{ k: 't_start', label: 'Started At', type: 'time', half: true }, { k: 't_end', label: 'Ended At', type: 'time', half: true }] : []);
}
function mtgPrep(v) {
  v.org_id = org().id; v.quorum = Math.max(1, parseInt(v.quorum, 10) || majority(seats().length)); if (!v.on_date) return 'Pick a date.';
  if (!Array.isArray(v.invited)) v.invited = [];
  if ('t_start' in v) { v.called_at = localIso(v.on_date, v.t_start) || v.called_at || null; v.adjourned_at = localIso(v.on_date, v.t_end) || v.adjourned_at || null; }
  delete v.t_start; delete v.t_end; return v;
}
function newMeeting() {
  if (seats().length < 3) { toast(isAdmin() ? 'Choose at least three board members first.' : 'The owner or an admin needs to add the board members first.'); return; }
  editRow('ed_meetings', null, mtgFields, { title: 'Schedule A Board Meeting', sub: 'It starts with a standard agenda you can change.', saveLabel: 'Schedule',
    base: { org_id: org().id, kind: 'regular', status: 'scheduled', attendance: {}, transcript: [], marks: [] },
    prep: mtgPrep,
    after: function (m) {
      var rows = agendaTemplate(m.kind).map(function (x, i) { return { id: uuid(), org_id: m.org_id, meeting_id: m.id, sort: i, kind: x[0], title: x[1], presenter: x[2] || '', needs_decision: !!x[3], purpose: x[4] || '', details: '', notes: '', motion: '', moved_by: '', seconded_by: '', votes: {}, result: '', follow_up: '', owner: '', due_on: null, follow_done: false }; });
      Promise.all(rows.map(function (r) { return DB.save('ed_meeting_items', r).then(function (s) { put('ed_meeting_items', s); }); })).then(function () { render(); }, function (e) { toast(errMsg(e)); });
      S.mtg = m.id; window.scrollTo(0, 0);
      var nd = +bylawRules().notice_days, away = m.on_date ? Math.round((new Date(m.on_date + 'T12:00:00') - new Date(TODAY + 'T12:00:00')) / 864e5) : null;
      if (nd && away != null && away >= 0 && away < nd) setTimeout(function () { toast('Your bylaws ask for ' + plural(nd, 'day') + ' of notice. This meeting is ' + (away === 0 ? 'today' : 'in ' + plural(away, 'day')) + '.'); }, 900);
      if (m.on_date < TODAY) setTimeout(function () { pastSheet(m); }, 300); // a meeting that already happened: straight to its times and attendance
    } });
}

/* ---------- one meeting */
function viewMeeting() {
  var m = mtg(); if (!m) { S.mtg = null; return viewShell(); }
  var locked = mtgLocked(m), items = mtgItems(m.id), ss = seats(true).filter(function (b) { return b.active !== false || attOf(m)[b.id]; }), a = attOf(m), here = hereIds(m).length, q = quorumOf(m), hasQ = here >= q;
  var menu = '<button class="iconbtn" data-a="mtg-menu" aria-label="Meeting Options">' + IC.more + '</button>';
  var h = head(m.title, mtgWhen(m), '<button class="iconbtn" data-a="mtg-back" aria-label="Back To Board">' + IC.back + '</button>', (locked ? '' : plusBtn('Add Agenda Item', 'mi-new')) + srchBtn() + menu, (MTG_KINDS.find(function (k) { return k[0] === m.kind; }) || MTG_KINDS[0])[1]);
  var b = schemaNote();
  // where the meeting stands
  if (locked) b += '<div class="card mstat lockd"><span class="docic">' + IC.lock + '</span><div class="main"><b>Minutes Approved And Locked</b><span>' + esc('Approved ' + (m.approved_at ? new Date(m.approved_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '') + ((byId('ed_meetings', m.approved_in) || {}).title ? ' at the ' + byId('ed_meetings', m.approved_in).title : '') + '.') + '</span></div><button class="btn sm" data-a="mtg-doc">Read Minutes</button></div>';
  else if (m.status === 'scheduled') b += '<div class="card mstat"><div class="main"><b>' + (m.on_date && m.on_date < TODAY ? 'This Date Has Passed' : 'Ready When You Are') + '</b><span>' + (m.on_date && m.on_date < TODAY ? 'If the meeting was already held, enter its times and attendance by hand.' : 'Start stamps the date and time, asks who made it, and can begin the recording.') + esc(creatorOf(m)) + '</span></div><div class="mbtns">' + (m.on_date && m.on_date <= TODAY ? '<button class="btn sm ' + (m.on_date < TODAY ? '' : 'plain') + '" data-a="mtg-past">Enter As Past Meeting</button>' : '') + '<button class="btn sm' + (m.on_date && m.on_date < TODAY ? ' plain' : '') + '" data-a="mtg-start">Start Meeting</button></div></div>';
  else if (m.status === 'open') b += '<div class="card mstat live"><div class="main"><b><i class="livedot"></i> In Session Since ' + esc(clock(m.called_at)) + '</b><span>' + (hasQ ? 'Quorum is met. Votes count.' : 'No quorum yet: ' + here + ' of ' + q + ' needed. The board can talk but not decide.') + '</span></div><button class="btn sm ghost" data-a="mtg-adjourn">Adjourn</button></div>';
  else b += '<div class="card mstat"><div class="main"><b>Draft Minutes</b><span>' + (m.adjourned_at ? 'Adjourned at ' + esc(clock(m.adjourned_at)) + '. ' : '') + (m.rating ? '<b class="ratetag r-' + esc(m.rating) + '">' + esc(rateName(m.rating)) + '.</b> ' : '') + 'You can still tidy the notes. The board approves and locks them at the next meeting.</span></div><div class="mbtns"><button class="btn sm plain" data-a="mtg-wrap">Wrap-Up</button><button class="btn sm" data-a="mtg-doc">Read Minutes</button></div></div>';
  // last meeting's draft minutes, to review and lock inside this meeting
  var pd = !locked && m.status !== 'adjourned' ? prevDraft(m) : null, mi = pd && items.find(function (i) { return i.kind === 'minutes'; });
  if (pd) b += '<div class="card mstat prevm"><span class="docic">' + IC.list + '</span><div class="main"><b>Last Meeting’s Minutes</b><span>' + esc(pd.title + (pd.on_date ? ', ' + fmtDay(pd.on_date, { month: 'long', day: 'numeric' }) : '')) + '. Review them together, then vote. A yes vote locks them and makes the PDF.</span></div><div class="mbtns"><button class="btn sm plain" data-a="mtg-doc" data-id="' + pd.id + '">Review</button>' + (mi ? '<button class="btn sm" data-a="mi-open" data-id="' + mi.id + '">' + (mi.result ? 'See Vote' : 'Vote') + '</button>' : '') + '</div></div>';
  if (m.location || m.remote) b += '<div class="card whererow">' + (m.location ? '<a class="wherea" href="' + esc(mapLink(m.location)) + '" target="_blank" rel="noopener">' + IC.pin + '<span><b>' + esc(m.location) + '</b><small>Open In Maps</small></span></a>' : '') + (m.remote ? '<div class="wherea">' + IC.mic2 + '<span><b>Call Or Video</b><small>' + esc(m.remote) + '</small></span></div>' : '') + '</div>';
  // promises from earlier meetings, to go over under old business
  var efu = !locked && m.status !== 'adjourned' ? openFollowUps().filter(function (x) { return x.m.id !== m.id; }) : [];
  if (efu.length) b += secHead('Follow-Ups From Earlier Meetings', '', String(efu.length)) + listBox(efu.map(function (x) { var late = x.i.due_on && x.i.due_on < TODAY; return row({ act: 'fu-done', id: x.i.id, lead: '<span class="avatar ic ' + (late ? 'tone-red' : 'tone-amber') + '">' + IC.check + '</span>', title: esc(x.i.follow_up), sub: esc([x.i.owner, x.i.due_on ? (late ? 'Was due ' : 'Due ') + fmtDay(x.i.due_on, { month: 'short', day: 'numeric' }) : '', x.m.title].filter(Boolean).join(' · ')) }); }), '');
  // attendance
  b += secHead('Attendance', '', here + ' of ' + ss.length + ' · quorum ' + q) +
    '<div class="card attcard">' + (ss.length ? ss.map(function (s) {
      return '<div class="attrow"><div class="main"><b>' + esc(s.name) + '</b><span>' + esc(s.title || 'Director') + '</span></div><div class="seg3" role="group" aria-label="' + esc(s.name) + '">' + ATT.map(function (x) {
        return '<button type="button" data-a="mtg-att" data-id="' + s.id + '" data-v="' + x[0] + '" aria-pressed="' + (a[s.id] === x[0]) + '"' + (locked ? ' disabled' : '') + '>' + x[1] + '</button>'; }).join('') + '</div></div>';
    }).join('') : '<p class="small muted">No board members listed yet.</p>') +
    '<div class="qline ' + (hasQ ? 'ok' : 'no') + '">' + (hasQ ? IC.check + ' Quorum met' : IC.warn + ' ' + (q - here) + ' more needed for a quorum') + (m.guests ? '<span class="muted"> · Also here: ' + esc(m.guests) + '</span>' : '') + '</div></div>';
  // recording
  b += secHead('Recording') + recCard(m, locked);
  // agenda
  var n = 0;
  b += secHead('Agenda', '', String(items.length)) + listBox(items.map(function (i) {
    n++; var t = i.motion ? tally(i.votes, m) : null;
    return agRow({ id: i.id, done: i.done_at, locked: locked, title: n + '. ' + esc(i.title), right: resultPill(i) || (needsDecision(i) ? pill('Decision', 'tone-amber') : ''),
      sub: [i.done_at ? '<b class="agdone">Done ' + esc(clock(i.done_at)) + '</b>' : '', i.presenter ? esc(i.presenter) : '', i.motion ? 'Motion: ' + esc(i.motion.length > 70 ? i.motion.slice(0, 68) + '…' : i.motion) + (t && t.any ? ' <b>(' + t.yes + '–' + t.no + ')</b>' : '') : (i.purpose ? esc(i.purpose) : '')].filter(Boolean).join(' · '), notes: i.notes, form: 'agnote' });
  }), 'No agenda items. Tap the plus at the top to add one.');
  b += secHead('General Notes', locked || !m.notes ? '' : '<button class="btn sm ghost" data-a="mtg-notes">Edit</button>') + '<div class="card gnotes">' + (noteBox(m.notes, 'mtgnote', m.id, locked, 'Add a general note') || '') + (locked && !m.notes ? '<p class="small muted">No general notes.</p>' : '') + '</div>';
  b += '<div class="btnrow mfoot"><button class="btn sm plain" data-a="mtg-doc">' + IC.list + ' Minutes</button><button class="btn sm plain" data-a="mtg-pdf">' + IC.share + ' Share Minutes</button><button class="btn sm plain" data-a="mtg-agenda">' + IC.share + ' Share Agenda</button>' + '</div>';
  return h + '<main class="mtgpage">' + b + demoNote() + '</main>' + mainNav('board', '');
}
// An agenda row: a red checkbox on the left that crosses the item out, and the rest of the row opens it.
function noteLines(t) { return String(t || '').split(/\n+/).map(function (x) { return x.replace(/^\s*[-•*]\s*/, '').trim(); }).filter(Boolean); }
function bullets(t) { var l = noteLines(t); return l.length ? '<ul class="nbul">' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : ''; }
// notes as bullet points, with a box to add one more without opening anything
function noteBox(text, form, id, locked, ph) {
  return '<div class="agnotes">' + bullets(text) + (locked ? '' : '<form class="recnote agnote" data-form="recnote"><input class="inp" name="note" placeholder="' + esc(ph || 'Add a note') + '" autocomplete="off" aria-label="Add a note" maxlength="500"><button class="btn sm plain" type="submit" data-a="' + form + '" data-id="' + esc(id || 'x') + '">Add</button></form>') + '</div>';
}
function agRow(o) {
  return '<div class="agwrap">' + agRow0(o) + noteBox(o.notes, o.form, o.id, o.locked, 'Add a note for this item') + '</div>';
}
function agRow0(o) {
  return '<div class="row agrow' + (o.done ? ' done' : '') + '"><button type="button" class="agchk" data-a="mi-done" data-id="' + esc(o.id) + '" aria-pressed="' + !!o.done + '" aria-label="' + (o.done ? 'Mark not done' : 'Mark done') + '"' + (o.locked ? ' disabled' : '') + '><i>' + IC.check + '</i></button>' +
    '<button type="button" class="agmain" data-a="mi-open" data-id="' + esc(o.id) + '"><div class="main"><div class="t">' + o.title + '</div>' + (o.sub ? '<div class="s">' + o.sub + '</div>' : '') + '</div>' + (o.right || '') + '<span class="chev">' + IC.chev + '</span></button></div>';
}
var RATES = [['good', 'Went Well'], ['ok', 'It Was Okay'], ['poor', 'Not Good']];
function rateName(v) { return (RATES.find(function (r) { return r[0] === v; }) || [, ''])[1]; }
function wrapSeg() { var cur = S.sheet && S.sheet.rating; return '<div class="fld"><span class="lbl2">How Did The Meeting Go?</span><div class="seg3 rate3" role="group" aria-label="How did the meeting go">' + RATES.map(function (r) { return '<button type="button" data-a="wrap-rate" data-v="' + r[0] + '" aria-pressed="' + (cur === r[0]) + '">' + r[1] + '</button>'; }).join('') + '</div></div>'; }
function wrapSheet(m) {
  var items = mtgItems(m.id), done = items.filter(function (i) { return i.done_at; }).length, dec = items.filter(function (i) { return i.result === 'passed' || i.result === 'failed'; }).length, fu = items.filter(function (i) { return i.follow_up && !i.follow_done; }).length;
  editRow('ed_meetings', m, [{ html: wrapSeg }, { k: 'summary', label: 'Quick Summary', type: 'textarea', ph: 'A few lines on what the board got done and what comes next', hint: 'This goes at the top of the minutes. The rating above stays on this screen and is not printed.' }],
    { title: 'Meeting Wrap-Up', sub: [done + ' of ' + plural(items.length, 'agenda item') + ' checked off', plural(dec, 'vote') + ' taken', plural(fu, 'follow-up') + ' open'].join(' · ') + '. The board approves and locks these minutes at its next meeting.', del: false, saveLabel: 'Save', required: 'id',
      prep: function (v) { v.rating = S.sheet.rating || ''; return v; }, after: function () { render(); } });
  if (S.sheet) { S.sheet.rating = m.rating || ''; redrawSheet(); }
}
function creatorOf(m) { var u = m.created_by && (S.acct.members || []).find(function (x) { return x.user_id === m.created_by; }); return u ? ' Scheduled by ' + (u.name || u.email) + '.' : ''; }
function mtgSave(m, f, msg) { return save('ed_meetings', Object.assign({}, m, f), msg === undefined ? '' : msg).then(function (r) { render(); return r; }, function () {}); }
function editMeeting() { var m = mtg(), base = Object.assign({}, m, { invited: invitedIds(m) }); if (m.status === 'adjourned') { base.t_start = hmOf(m.called_at) || m.start_time || ''; base.t_end = hmOf(m.adjourned_at); } editRow('ed_meetings', base, mtgFields, { title: 'Meeting Details', prep: mtgPrep, del: false }); }

/* ---------- starting a meeting, and entering one that already happened
   Both ask who made it. Start stamps the date and time and can begin the recording in the same tap. */
function attBlock() {
  var a = S.sheet.att || {}, ss = seats(), here = ss.filter(function (b) { return a[b.id] === 'present' || a[b.id] === 'remote'; }).length, q = quorumOf(byId('ed_meetings', S.sheet.mid) || mtg()), ok = here >= q;
  return ss.map(function (s) { return '<div class="attrow"><div class="main"><b>' + esc(s.name) + '</b><span>' + esc(s.title || 'Director') + '</span></div><div class="seg3" role="group" aria-label="' + esc(s.name) + '">' + ATT.map(function (x) {
    return '<button type="button" data-a="st-att" data-id="' + s.id + '" data-v="' + x[0] + '" aria-pressed="' + (a[s.id] === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div></div>'; }).join('') +
    '<div class="qline ' + (ok ? 'ok' : 'no') + '">' + (ok ? IC.check + ' Quorum met: ' + here + ' of ' + ss.length + ' here' : IC.warn + ' ' + here + ' here. ' + (q - here) + ' more needed for a quorum, so the board can talk but not vote') + '</div>';
}
function attStart(m) { var a = Object.assign({}, attOf(m)), inv = invitedIds(m); seats().forEach(function (b) { if (!a[b.id] && inv.indexOf(b.id) < 0) a[b.id] = 'absent'; }); return a; }
function startSheet(m) {
  var now = new Date();
  openSheet(function () {
    return '<h3>Start The Meeting</h3><p class="lead">' + esc(now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + ' at ' + now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })) + '. The time goes into the minutes.</p>' +
      (recSupported() && !REC ? '<div class="fld"><label class="cbx"><input type="checkbox" id="strec"' + (S.sheet.rec !== false ? ' checked' : '') + '><span>Record this meeting. Everyone here has agreed to be recorded.</span></label><span class="hint">Ask before you tap Start, because Illinois law needs everyone’s yes first. Once it is recording, ask again so each yes is on the recording. Untick this if anyone objects.</span></div>' : '') +
      '<div class="fld" style="margin-top:14px"><span class="lbl2">Who Made It</span><div class="stbox" id="stbox">' + attBlock() + '</div><span class="hint">Tick names now, or start first and take roll call out loud on the recording. The same list is on the meeting screen.</span></div>' +
      '<div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Cancel</button><button class="btn" data-a="st-go">Start Meeting</button></div>';
  }, null, { att: attStart(m), mid: m.id });
}
function pastSheet(m) {
  var base = Object.assign({}, m, { t_start: hmOf(m.called_at) || m.start_time || '', t_end: hmOf(m.adjourned_at) });
  editRow('ed_meetings', base, [{ k: 'on_date', label: 'Date It Was Held', type: 'date' }, { k: 't_start', label: 'Started At', type: 'time', half: true }, { k: 't_end', label: 'Ended At', type: 'time', half: true },
    { html: function () { return '<div class="fld"><span class="lbl2">Who Made It</span><div class="stbox" id="stbox">' + attBlock() + '</div></div>'; } }],
    { title: 'Enter A Past Meeting', sub: 'Set when it was held and who was there. Then fill in the agenda, votes and notes, and import the audio if you have it.', saveLabel: 'Save', del: false, required: 'on_date',
      prep: function (v) { if (!v.t_start) return 'Fill in when it started.'; v.attendance = Object.assign({}, S.sheet.att); v.status = 'adjourned'; v.called_at = localIso(v.on_date, v.t_start); v.adjourned_at = localIso(v.on_date, v.t_end); delete v.t_start; delete v.t_end; return v; } });
  if (S.sheet) { S.sheet.att = attStart(m); S.sheet.mid = m.id; redrawSheet(); }
}

/* ---------- agenda items, motions and votes */
function itemFields(m, isNew, d) {
  var names = seats().map(function (b) { return b.name; }), here = hereIds(m), voters = (here.length ? here : seats().map(function (b) { return b.id; }));
  var hereNames = voters.map(seatName), dec = needsDecision(d || {});
  return [
    { html: function (d) { var hint = ITEM_HINT[d.kind], prev = d.kind === 'minutes' ? prevDraft(m) : null; return (hint ? '<p class="small muted fld ihint">' + esc(hint) + '</p>' : '') + (prev ? '<div class="fld"><button type="button" class="btn sm plain" data-a="mtg-doc" data-id="' + prev.id + '">' + IC.list + ' Read The ' + esc(prev.title) + ' Minutes</button></div>' : d.kind === 'minutes' ? '<p class="small muted fld">There are no draft minutes waiting to be approved.</p>' : ''); } },
    { k: 'title', label: 'Agenda Item', auto: isNew }, { k: 'purpose', label: 'Purpose', ph: 'Why this is on the agenda' },
    { k: 'details', label: 'Description', type: 'textarea', ph: 'Background the board should read before the meeting' },
    { k: 'presenter', label: 'Led By', type: 'list', opts: names },
    { k: 'needs_decision', label: 'A Decision Is Needed', type: 'check', hint: dec ? '' : 'Turn this on when the board has to vote. The motion and votes appear below.' },
    { html: function () { return '<div class="fld motionhead"><h4>At The Meeting</h4></div>'; } },
    { k: 'notes', label: 'Notes', type: 'textarea', ph: 'One point per line. Each line becomes a bullet.', hint: 'What was reported or discussed. Each line prints as a bullet point in the minutes.' }
  ].concat(dec ? [
    { k: 'motion', label: 'The Motion', type: 'textarea', ph: 'Approve the tent rental contract for $2,800.' },
    { k: 'moved_by', label: 'Moved By', type: 'list', opts: hereNames, half: true }, { k: 'seconded_by', label: 'Seconded By', type: 'list', opts: hereNames, half: true },
    { html: function () { return '<div class="fld votebox" id="votebox">' + voteBox(m, voters) + '</div>'; } },
    { k: 'tabled', label: 'Tabled (Put Off Without A Vote)', type: 'check', hint: 'Write why in the discussion notes.' }] : []).concat([
    { html: function () { return '<div class="fld motionhead"><h4>Follow-Up</h4><p class="small muted">Shows on the Board page until it’s done.</p></div>'; } },
    { k: 'follow_up', label: 'What Happens Next', ph: 'Sign the contract' },
    { k: 'owner', label: 'Who', type: 'list', opts: names, half: true }, { k: 'due_on', label: 'By When', type: 'date', half: true }]).concat(d && d.id && d.follow_up ? [{ k: 'follow_done', label: 'Follow-Up Is Done', type: 'check' }] : []);
}
function voteBox(m, voters) {
  var v = (S.sheet && S.sheet.votes) || {}, t = tally(v, m);
  return '<div class="votehead"><span class="lbl">Votes</span><button type="button" class="btn sm plain" data-a="vote-all">Everyone Voted Yes</button></div>' +
    voters.map(function (id) { return '<div class="voterow"><b>' + esc(seatName(id)) + '</b><div class="seg4" role="group" aria-label="' + esc(seatName(id)) + '">' + VOTES.map(function (x) {
      return '<button type="button" class="v-' + x[0] + '" data-a="vote" data-id="' + id + '" data-v="' + x[0] + '" aria-pressed="' + (v[id] === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div></div>'; }).join('') +
    '<div class="votesum ' + (t.any ? (t.passed ? 'ok' : 'no') : '') + '">' + (t.any ? (t.passed ? 'Passes' : 'Does not pass') + ': ' + tallyText(t) + '. Needs ' + t.need + ' of ' + t.of + '.' : 'Tap how each director voted.') + '</div>' +
    '<p class="small muted">A motion passes with a yes from more than half of the directors present. Abstaining still counts as present. A director with a personal stake marks Recused and isn’t counted.' + (hereIds(m).length ? '' : ' Mark attendance first so only the directors who are here are listed.') + '</p>';
}
function prevDraft(m) { return T('ed_meetings').filter(function (x) { return x.id !== m.id && x.status === 'adjourned' && String(x.on_date || '') <= String(m.on_date || '9999'); }).sort(function (a, b) { return String(b.on_date).localeCompare(String(a.on_date)); })[0] || null; }
function editItem(i) {
  var m = mtg(); if (!m) return;
  if (mtgLocked(m)) { openMinutes(m); return; }
  var base = i ? Object.assign({ tabled: i.result === 'tabled' }, i, { needs_decision: needsDecision(i) }) : { org_id: m.org_id, meeting_id: m.id, kind: 'new', sort: (mtgItems(m.id).slice(-1)[0] || { sort: 0 }).sort + 1, votes: {}, needs_decision: false };
  // a new item goes in before Next Meeting Date and Adjournment
  if (!i) { var tail = mtgItems(m.id).filter(function (x) { return x.kind === 'next' || x.kind === 'adjourn'; })[0]; if (tail) base.sort = tail.sort - 0.5; }
  editRow('ed_meeting_items', i ? base : null, function (d) { return itemFields(m, !i, d); }, { title: i ? 'Agenda Item' : 'Add Agenda Item', base: base, required: 'title',
    prep: function (v) {
      v.needs_decision = !!v.needs_decision; v.due_on = v.due_on || null; v.follow_done = !!(v.follow_done && v.follow_up);
      if (!v.needs_decision) { v.motion = ''; v.moved_by = ''; v.seconded_by = ''; v.votes = {}; v.tabled = false; S.sheet.votes = {}; }
      v.votes = Object.assign({}, S.sheet.votes || {}); var t = tally(v.votes, m);
      if (t.any && !v.motion) return 'Type the motion the board voted on.';
      v.result = v.tabled ? 'tabled' : v.motion && t.any ? (t.passed ? 'passed' : 'failed') : '';
      if (v.result && v.result !== 'tabled' && hereIds(m).length < quorumOf(m)) return 'There’s no quorum marked (' + hereIds(m).length + ' of ' + quorumOf(m) + '), so the board can’t vote yet. Mark attendance first.';
      if (v.result === 'passed' || v.result === 'failed') { if (!v.moved_by) return 'Who made the motion? Fill in Moved By.'; }
      if (v.result && !v.done_at && m.status === 'open') v.done_at = new Date().toISOString(); // a vote or tabling finishes the item
      delete v.tabled; return v;
    },
    after: function (r) {
      // sort values may be fractions after an insert: renumber so the order is whole numbers
      var all = mtgItems(m.id), dirty = all.filter(function (x, n) { return x.sort !== n; });
      all.forEach(function (x, n) { x.sort = n; }); dirty.forEach(function (x) { DB.save('ed_meeting_items', x).catch(function () {}); });
      if (r.kind === 'minutes' && r.result === 'passed') { var p = prevDraft(m); if (p) setTimeout(function () { ask('Lock the ' + p.title + ' minutes?', 'Approve And Lock', function () { return save('ed_meetings', Object.assign({}, p, { status: 'approved', approved_at: new Date().toISOString(), approved_in: m.id, approved_note: r.notes || '' }), 'Minutes approved and locked').then(function (pp) { render(); setTimeout(function () { ask('Share the approved minutes?', 'Share PDF', function () { sharePdf(byId('ed_meetings', p.id) || pp); }, 'The ' + p.title + ' minutes are locked. This makes the PDF with your logo, ready to text or email. You can also do it later from Past Meetings.'); }, 300); }); }, 'The board voted to approve them. After this they can’t be changed' + (isAdmin() ? ' unless you unlock them.' : '.')); }, 250); }
    } });
  if (S.sheet) { S.sheet.votes = Object.assign({}, (i && i.votes) || {}); S.sheet.voteM = m.id; redrawSheet(); }
}
function voteRedraw() { var m = byId('ed_meetings', S.sheet.voteM), box = document.getElementById('votebox'); if (!box || !m) return; var here = hereIds(m); box.innerHTML = voteBox(m, here.length ? here : seats().map(function (b) { return b.id; })); S.sheet.dirty = true; }

/* ---------- the minutes, written out */
function minutesHtml(m) {
  var o = org(), a = attOf(m), ss = seats(true), by = function (st) { return ss.filter(function (b) { return a[b.id] === st; }).map(function (b) { return b.name + (b.title && b.title !== 'Director' ? ' (' + b.title + ')' : ''); }); };
  var here = by('present'), rem = by('remote'), abs = ss.filter(function (b) { return b.active !== false && a[b.id] !== 'present' && a[b.id] !== 'remote'; }).map(function (b) { return b.name; });
  var kind = (MTG_KINDS.find(function (k) { return k[0] === m.kind; }) || MTG_KINDS[0])[1], n = 0, q = quorumOf(m), cnt = here.length + rem.length;
  var line = function (l, v) { return v ? '<p><b>' + l + ':</b> ' + esc(v) + '</p>' : ''; };
  var h = '<div class="printdoc minutes"><header class="phead">' + (o.logo ? '<img src="' + esc(o.logo) + '" alt="">' : '') + '<div><div class="pmin">' + esc(o.name || '') + '</div><h1>Minutes Of The ' + esc(kind) + ' Of The Board Of Directors</h1><div class="pmeta">' + esc(m.title) + '</div></div></header>' +
    (m.status === 'approved' ? '' : '<p class="mdraft">DRAFT · not yet approved by the board</p>') +
    line('Date', m.on_date ? fmtDay(m.on_date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : '') + line('Place', [m.location, m.remote ? 'and by call or video' : ''].filter(Boolean).join(' ')) +
    line('Called to order', [clock(m.called_at) || fmtTime(m.start_time), m.chair ? 'by ' + m.chair : ''].filter(Boolean).join(' ')) + line('Notice', m.notice) +
    line('Directors present', here.join(', ')) + line('Present by call or video', rem.join(', ')) + line('Directors absent', abs.join(', ')) + line('Also attending', m.guests) +
    '<p><b>Quorum:</b> ' + cnt + ' of ' + ss.filter(function (b) { return b.active !== false; }).length + ' directors were present. ' + (cnt >= q ? 'A quorum (' + q + ') was present.' : 'A quorum (' + q + ') was NOT present, so no action could be taken.') + '</p><hr>' + (m.summary ? '<section class="mitem"><h3>Summary</h3><p>' + esc(m.summary).replace(/\n/g, '<br>') + '</p></section>' : '');
  mtgItems(m.id).forEach(function (i) {
    n++; var t = tally(i.votes, m), names = function (k) { return Object.keys(i.votes || {}).filter(function (id) { return i.votes[id] === k; }).map(seatName).join(', '); };
    h += '<section class="mitem"><h3>' + n + '. ' + esc(i.title) + (i.presenter ? ' <small>' + esc(i.presenter) + '</small>' : '') + '</h3>' + (i.purpose ? '<p class="mpurp">' + esc(i.purpose) + '</p>' : '') + (i.details ? '<p>' + esc(i.details).replace(/\n/g, '<br>') + '</p>' : '') + (noteLines(i.notes).length > 1 ? bullets(i.notes) : i.notes ? '<p>' + esc(noteLines(i.notes)[0] || '') + '</p>' : '');
    if (i.motion) {
      h += '<p><b>Motion:</b> ' + esc(i.motion) + '</p>' + (i.moved_by ? '<p>Moved by ' + esc(i.moved_by) + (i.seconded_by ? ', seconded by ' + esc(i.seconded_by) : '') + '.</p>' : '');
      if (i.result === 'tabled') h += '<p><b>Tabled.</b> No vote was taken.</p>';
      else if (t.any) h += '<p><b>Vote:</b> ' + [names('yes') && 'Yes: ' + names('yes'), names('no') && 'No: ' + names('no'), names('abstain') && 'Abstained: ' + names('abstain'), names('recused') && 'Recused (did not vote): ' + names('recused')].filter(Boolean).map(esc).join('. ') + '.</p><p><b>' + (i.result === 'passed' ? 'The motion carried' : 'The motion failed') + ', ' + t.yes + ' to ' + t.no + '.</b></p>';
    }
    h += (i.follow_up ? '<p><b>Follow-up:</b> ' + esc([i.follow_up, i.owner, i.due_on ? 'by ' + fmtDay(i.due_on, { month: 'long', day: 'numeric' }) : ''].filter(Boolean).join(', ')) + '</p>' : '') + '</section>';
  });
  h += (m.notes ? '<section class="mitem"><h3>General Notes</h3>' + (noteLines(m.notes).length > 1 ? bullets(m.notes) : '<p>' + esc(noteLines(m.notes)[0] || '') + '</p>') + '</section>' : '') + '<hr>' + line('Adjourned', clock(m.adjourned_at)) +
    (m.audio_path ? '<p class="small">An audio recording of this meeting was made with the consent of everyone present and is kept with these minutes.</p>' : '') +
    (isSigned(m) ? '<div class="msign">Respectfully submitted,<div class="sigink">' + esc(m.signed_by) + '</div><div class="sigline"></div>' + esc(m.signed_by + (m.signed_title ? ', ' + m.signed_title : '')) + '<br><span class="sigmeta">Signed in Table &amp; Task on ' + esc(sigDate(m)) + '</span></div>'
      : '<p class="msign">Respectfully submitted,<br>' + esc(m.secretary || 'Secretary') + (m.secretary ? ', Secretary' : '') + '<br><span class="sigmeta">Not signed yet. A board member signs these minutes in the app.</span></p>') +
    (m.status === 'approved' ? '<p class="mappr"><b>' + (m.approved_in || !isSigned(m) ? 'Approved by the board on ' : 'Approved on ') + esc(new Date(m.approved_at || Date.now()).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })) + '</b>' + ((byId('ed_meetings', m.approved_in) || {}).title ? ' at the ' + esc(byId('ed_meetings', m.approved_in).title) : '') + '.' + (m.approved_note ? ' Corrections noted: ' + esc(m.approved_note) : '') + '</p>' : '<p class="mappr">Not yet approved.</p>') + '</div>';
  return h;
}
/* ---------- signing the minutes in the app
   Nobody prints and signs with a pen. A board member picks their name, confirms the date and signs; the name is shown
   in a signature typeface on the screen and in the PDF. Signing approves the minutes and locks them. */
var SIG_FONT = "'TT Signature'";
function isSigned(m) { return !!(m && m.signed_by); }
function canSign(m) { return !!m && (m.status === 'adjourned' || m.status === 'approved') && !isSigned(m) && (isBoard() || isAdmin()); }
function sigDate(m) { return m.signed_at ? fmtDay(String(m.signed_at).slice(0, 10), { month: 'long', day: 'numeric', year: 'numeric' }) : ''; }
function signSheet(m) {
  var ss = seats(), mine = ss.filter(function (b) { return b.user_id && S.user && b.user_id === S.user.id; })[0], sec = ss.filter(function (b) { return /secretary/i.test(b.title || '') || (m.secretary && b.name === m.secretary); })[0];
  var pick = (mine || sec || ss[0] || {}).id || '';
  openSheet(function () {
    var st = S.sheet.sg, who = ss.filter(function (b) { return b.id === st.who; })[0];
    return '<h3>Sign The Minutes</h3><p class="lead">' + esc(m.title) + '. Signing approves these minutes and locks them.</p>' +
      (ss.length ? '<label class="fld"><span>Who Is Signing</span><select class="inp" id="sg_who">' + ss.map(function (b) { return '<option value="' + esc(b.id) + '"' + (b.id === st.who ? ' selected' : '') + '>' + esc(b.name + (b.title ? ' · ' + b.title : '')) + '</option>'; }).join('') + '</select></label>' +
        '<label class="fld"><span>Date</span><input class="inp" type="date" id="sg_on" value="' + esc(st.on) + '" max="' + TODAY + '"></label>' +
        '<div class="sigbox"><span class="siglbl">Signature</span><div class="sigink" id="sg_ink">' + esc(who ? who.name : '') + '</div><div class="sigline"></div><div class="sigwho" id="sg_cap">' + esc(who ? who.name + (who.title ? ', ' + who.title : '') : '') + '</div></div>' +
        '<p class="small muted">Your name is written as your signature and saved with the minutes and the PDF. After this the minutes can’t be changed unless the owner unlocks them, which also removes the signature.</p>'
        : '<div class="empty card">Add your board members first. Only a board member can sign.</div>') +
      '<div class="acts"><button class="btn plain" data-a="close">Cancel</button><span class="grow"></span>' + (ss.length ? '<button class="btn" data-a="mtg-sign-go" data-id="' + m.id + '">Sign And Lock</button>' : '') + '</div>';
  }, null, { sg: { who: pick, on: TODAY }, after: function (sh) {
    var w = sh.querySelector('#sg_who'), d = sh.querySelector('#sg_on');
    if (w) w.onchange = function () { S.sheet.sg.who = w.value; var b = byId('ed_board', w.value) || {}; sh.querySelector('#sg_ink').textContent = b.name || ''; sh.querySelector('#sg_cap').textContent = (b.name || '') + (b.title ? ', ' + b.title : ''); };
    if (d) d.onchange = function () { S.sheet.sg.on = d.value; };
  } });
}
function signGo(m) {
  var st = S.sheet && S.sheet.sg, b = st && byId('ed_board', st.who);
  if (!b) { sheetErr('Choose who is signing.'); return; }
  if (!st.on) { sheetErr('Fill in the date.'); return; }
  if (st.on > TODAY) { sheetErr('The date can’t be in the future.'); return; }
  if (m.on_date && st.on < m.on_date) { sheetErr('The date can’t be before the meeting.'); return; }
  var f = { status: 'approved', approved_at: m.approved_at || new Date(st.on + 'T12:00:00').toISOString(), signed_by: b.name, signed_title: b.title || 'Director', signed_at: st.on };
  busy(DB.save('ed_meetings', Object.assign({}, m, f)), '').then(function (r) {
    if (!r.signed_by) { DB.save('ed_meetings', Object.assign({}, m)).then(function (x) { put('ed_meetings', x); }, function () {}); sheetErr('Signing needs a database update first. ' + (isOwner() ? 'Run the newest schema.sql in Supabase, then try again.' : 'Ask the account owner to run the newest schema.sql.')); return; }
    put('ed_meetings', r); closeSheet(); render(); toast('Signed and locked'); setTimeout(function () { openMinutes(r); }, 250);
  }, function () {});
}
// the signature as a picture for the PDF, drawn in the same typeface the screen uses
function sigPng(name) {
  if (!name) return Promise.resolve(null);
  var draw = function () { try { var c = document.createElement('canvas'), x = c.getContext('2d'), px = 96; x.font = px + 'px ' + SIG_FONT + ', cursive'; var w = Math.ceil(x.measureText(name).width) + 40; c.width = w; c.height = Math.ceil(px * 1.5); x = c.getContext('2d'); x.font = px + 'px ' + SIG_FONT + ', cursive'; x.fillStyle = '#16213a'; x.textBaseline = 'alphabetic'; x.fillText(name, 20, px * 1.02); return { data: c.toDataURL('image/png'), w: c.width, h: c.height }; } catch (e) { return null; } };
  return (document.fonts && document.fonts.load ? document.fonts.load('96px ' + SIG_FONT, name).then(draw, draw) : Promise.resolve(draw()));
}
function openMinutes(m) {
  openSheet(function () { var cur = byId('ed_meetings', m.id) || m, sign = canSign(cur); return '<h3>Minutes</h3><p class="lead">' + esc(cur.title) + (isSigned(cur) ? ' · signed and locked' : cur.status === 'approved' ? ' · approved and locked' : ' · draft') + '</p><div class="docprev">' + minutesHtml(cur) + '</div><div class="acts">' + (sign ? '' : '<button class="btn plain" data-a="mtg-print" data-id="' + cur.id + '">Print</button>') + '<span class="grow"></span><button class="btn plain" data-a="close">Done</button><button class="btn' + (sign ? ' plain' : '') + '" data-a="mtg-pdf" data-id="' + cur.id + '">Share PDF</button>' + (sign ? '<button class="btn" data-a="mtg-sign" data-id="' + cur.id + '">Sign</button>' : '') + '</div>'; }, null, { cls: 'docsheet' });
}

/* ---------- the minutes as a PDF file to share: logo at the top left, the same words as the minutes on screen */
function loadScript(src) { return new Promise(function (ok, no) { if (window.jspdf) return ok(); var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { no(new Error('The PDF maker didn’t load. Check your connection and try again.')); }; document.head.appendChild(s); }); }
// the logo (or the app's tent mark when the ministry has none) as a PNG the PDF can hold
function logoPng() {
  return new Promise(function (ok) {
    var src = org().logo || './icon-192.png', im = new Image(); if (!/^data:/.test(src)) im.crossOrigin = 'anonymous';
    im.onload = function () { try { var k = Math.min(1, 320 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok({ data: c.toDataURL('image/png'), w: c.width, h: c.height }); } catch (e) { ok(null); } };
    im.onerror = function () { ok(null); }; im.src = src;
  });
}
function pdfText(s) { return String(s == null ? '' : s).replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/\u00B7/g, '-').replace(/[^\x09\x0A\x20-\x7E\u00A1-\u00FF]/g, ''); }
function minutesPdf(m, logo, agenda, sig) {
  var doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'letter' }), W = 612, H = 792, L = 54, R = 558, y = 54, o = org();
  var a = attOf(m), ss = seats(true), by = function (st) { return ss.filter(function (b) { return a[b.id] === st; }).map(function (b) { return b.name + (b.title && b.title !== 'Director' ? ' (' + b.title + ')' : ''); }); };
  var here = by('present'), rem = by('remote'), abs = ss.filter(function (b) { return b.active !== false && a[b.id] !== 'present' && a[b.id] !== 'remote'; }).map(function (b) { return b.name; });
  var kind = (MTG_KINDS.find(function (k) { return k[0] === m.kind; }) || MTG_KINDS[0])[1], q = quorumOf(m), cnt = here.length + rem.length, inOffice = ss.filter(function (b) { return b.active !== false; }).length;
  var room = function (h) { if (y + h > H - 60) { doc.addPage(); y = 60; } };
  var pdfNotes = function (t) { var l = noteLines(t); if (l.length > 1) l.forEach(function (x) { para('-  ' + x, { indent: 22, gap: 1 }); }); else para(l[0] || '', { indent: 16 }); };
  var para = function (txt, opt) { opt = opt || {}; doc.setFont('helvetica', opt.bold ? 'bold' : opt.italic ? 'italic' : 'normal'); doc.setFontSize(opt.size || 10.5); doc.setTextColor.apply(doc, opt.color || [34, 34, 34]);
    var x = L + (opt.indent || 0), lines = doc.splitTextToSize(pdfText(txt), R - x), lh = (opt.size || 10.5) * 1.42; lines.forEach(function (ln) { room(lh); doc.text(ln, x, y + (opt.size || 10.5)); y += lh; }); y += opt.gap == null ? 3 : opt.gap; };
  // a bold label and its value on the same line, wrapping under the value
  var pair = function (label, val, indent) { if (!val) return; var x = L + (indent || 0); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); var lw = Math.max(indent ? 0 : 118, doc.getTextWidth(label + ':  '));
    doc.setFont('helvetica', 'normal'); var lines = doc.splitTextToSize(pdfText(val), R - x - lw), lh = 15; room(lh * Math.min(lines.length, 3));
    doc.setFont('helvetica', 'bold'); doc.setTextColor(34, 34, 34); doc.text(label + ':', x, y + 10.5); doc.setFont('helvetica', 'normal');
    lines.forEach(function (ln) { room(lh); doc.text(ln, x + lw, y + 10.5); y += lh; }); y += 2; };
  var rule = function (c, w) { doc.setDrawColor.apply(doc, c || [221, 221, 221]); doc.setLineWidth(w || 0.75); doc.line(L, y, R, y); };
  // header: logo top left, ministry and title beside it
  var lh0 = 0, tx = L;
  if (logo) { var k = Math.min(60 / logo.w, 60 / logo.h), lw0 = logo.w * k; lh0 = logo.h * k; try { doc.addImage(logo.data, 'PNG', L, y, lw0, lh0); tx = L + lw0 + 14; } catch (e) { lh0 = 0; } }
  var hy = y; doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(215, 19, 29); doc.text(pdfText(o.name || '').toUpperCase(), tx, hy + 9, { charSpace: 0.8 }); hy += 16;
  doc.setFont('times', 'bold'); doc.setFontSize(17); doc.setTextColor(17, 17, 17); doc.splitTextToSize((agenda ? 'Agenda: ' + kind + ' Of The Board Of Directors' : 'Minutes Of The ' + kind + ' Of The Board Of Directors'), R - tx).forEach(function (ln) { doc.text(ln, tx, hy + 15); hy += 20; });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(90, 90, 90); doc.text(pdfText(m.title), tx, hy + 11); hy += 16;
  y = Math.max(hy, y + lh0) + 10; rule([215, 19, 29], 2.2); y += 14;
  if (m.status !== 'approved' && !agenda) para('DRAFT - NOT YET APPROVED BY THE BOARD', { bold: true, size: 8.5, color: [215, 19, 29], gap: 6 });
  pair('Date', m.on_date ? fmtDay(m.on_date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) : '');
  pair('Place', [m.location, m.remote ? 'and by call or video' : ''].filter(Boolean).join(' '));
  if (agenda) { pair('Time', fmtTime(m.start_time)); pair('Call or video', m.remote); pair('Chairman', m.chair); pair('Secretary', m.secretary); pair('Expected', invitedIds(m).map(seatName).join(', ')); pair('Also attending', m.guests); pair('Quorum', q + ' directors are needed to do business.'); }
  else { pair('Called to order', [clock(m.called_at) || fmtTime(m.start_time), m.chair ? 'by ' + m.chair : ''].filter(Boolean).join(' '));
  pair('Notice', m.notice); pair('Directors present', here.join(', ')); pair('By call or video', rem.join(', ')); pair('Directors absent', abs.join(', ')); pair('Also attending', m.guests); }
  if (!agenda) pair('Quorum', cnt + ' of ' + inOffice + ' directors were present. ' + (cnt >= q ? 'A quorum (' + q + ') was present.' : 'A quorum (' + q + ') was NOT present, so no action could be taken.'));
  y += 6; rule(); y += 12;
  if (m.summary && !agenda) { para('Summary', { bold: true, size: 11.5, gap: 2 }); para(m.summary, { indent: 16 }); y += 8; }
  var n = 0;
  mtgItems(m.id).forEach(function (i) {
    n++; var t = tally(i.votes, m), names = function (k) { return Object.keys(i.votes || {}).filter(function (id) { return i.votes[id] === k; }).map(seatName).join(', '); };
    room(46); para(n + '.  ' + i.title + (i.presenter ? '   (' + i.presenter + ')' : ''), { bold: true, size: 11.5, color: [17, 17, 17], gap: 2 });
    if (i.purpose) para(i.purpose, { indent: 16, italic: true, color: [90, 90, 90] });
    if (i.details) para(i.details, { indent: 16 });
    if (agenda) { if (needsDecision(i)) para('Decision needed' + (i.motion ? ': ' + i.motion : ''), { indent: 16, bold: true, color: [178, 91, 0] }); y += 8; return; }
    if (i.notes) pdfNotes(i.notes);
    if (i.motion) {
      pair('Motion', i.motion, 16); if (i.moved_by) para('Moved by ' + i.moved_by + (i.seconded_by ? ', seconded by ' + i.seconded_by : '') + '.', { indent: 16 });
      if (i.result === 'tabled') para('Tabled. No vote was taken.', { indent: 16, bold: true });
      else if (t.any) { pair('Yes', names('yes'), 16); pair('No', names('no'), 16); pair('Abstained', names('abstain'), 16); pair('Recused (did not vote)', names('recused'), 16);
        para((i.result === 'passed' ? 'The motion carried, ' : 'The motion failed, ') + t.yes + ' to ' + t.no + '.', { indent: 16, bold: true, color: i.result === 'passed' ? [11, 122, 62] : [215, 19, 29] }); }
    }
    if (i.follow_up) pair('Follow-up', [i.follow_up, i.owner, i.due_on ? 'by ' + fmtDay(i.due_on, { month: 'long', day: 'numeric' }) : ''].filter(Boolean).join(', '), 16);
    y += 8;
  });
  if (agenda) return pdfFoot(doc, o, m, 'Agenda', L, R, H);
  if (m.notes) { room(40); para('General Notes', { bold: true, size: 11.5, gap: 2 }); pdfNotes(m.notes); y += 8; }
  room(150); rule(); y += 12; pair('Adjourned', clock(m.adjourned_at));
  if (m.audio_path) para('An audio recording of this meeting was made with the consent of everyone present and is kept with these minutes.', { size: 9, color: [100, 100, 100] });
  y += 14;
  if (isSigned(m)) {
    para('Respectfully submitted,', { gap: 4 });
    if (sig) { var sh = 46, sw = Math.min(260, sig.w * sh / sig.h); room(sh + 40); try { doc.addImage(sig.data, 'PNG', L - 6, y - 6, sw, sw * sig.h / sig.w); } catch (e) {} y += sh - 6; } else y += 22;
    doc.setDrawColor(60, 60, 60); doc.setLineWidth(0.75); doc.line(L, y, L + 220, y); y += 4;
    para(m.signed_by + (m.signed_title ? ', ' + m.signed_title : ''), { gap: 2 }); para('Signed in Table & Task on ' + sigDate(m), { size: 9, color: [100, 100, 100], gap: 12 });
  } else { para('Respectfully submitted,', { gap: 2 }); para((m.secretary || 'Secretary') + (m.secretary ? ', Secretary' : ''), { gap: 2 }); para('Not signed yet. A board member signs these minutes in the app.', { size: 9, color: [100, 100, 100], gap: 12 }); }
  if (m.status === 'approved') para((m.approved_in || !isSigned(m) ? 'Approved by the board on ' : 'Approved on ') + new Date(m.approved_at || Date.now()).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) + ((byId('ed_meetings', m.approved_in) || {}).title ? ' at the ' + byId('ed_meetings', m.approved_in).title : '') + '.' + (m.approved_note ? ' Corrections noted: ' + m.approved_note : ''), { bold: true });
  else para('Not yet approved.', { gap: 0 });
  return pdfFoot(doc, o, m, m.status === 'approved' ? 'Approved minutes' : 'Draft minutes', L, R, H);
}
function pdfFoot(doc, o, m, label, L, R, H) {
  var pages = doc.getNumberOfPages();
  for (var pg = 1; pg <= pages; pg++) { doc.setPage(pg); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(130, 130, 130); doc.setDrawColor(225, 225, 225); doc.setLineWidth(0.5); doc.line(L, H - 44, R, H - 44);
    doc.text(pdfText([o.name, m.title, label].filter(Boolean).join('  |  ')), L, H - 32); doc.text('Page ' + pg + ' of ' + pages, R, H - 32, { align: 'right' }); }
  return doc.output('blob');
}
function minutesFile(m, agenda) { return pdfText(m.title).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') + (agenda ? '-Agenda' : '-Minutes' + (m.status === 'approved' ? '' : '-DRAFT')) + '.pdf'; }
function sharePdf(m, agenda) {
  toast('Making the PDF…');
  return Promise.all([loadScript('./jspdf.js'), logoPng(), agenda ? null : sigPng(m.signed_by)]).then(function (r) {
    var name = minutesFile(m, agenda), file = new File([minutesPdf(m, r[1], agenda, r[2])], name, { type: 'application/pdf' });
    S.lastPdf = file;
    if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: m.title + (agenda ? ' Agenda' : ' Minutes') }).catch(function (e) { if (e && e.name === 'AbortError') return; downloadBlob(name, file); toast('PDF saved to this device'); });
    downloadBlob(name, file); toast('PDF saved. Find it in your downloads to send it.');
  }).catch(function (e) { toast(errMsg(e)); });
}

/* ---------- recording, with the words typed out as people talk
   The audio is recorded on this device and saved to a private folder only the board can open. Where the browser can
   turn speech into text (Chrome, Edge, and Safari on recent iPhones), the words are saved with the time they were said. */
var REC = null;

/* ---------- typing out the words, free, on the device itself
   A small speech model (Whisper tiny, English) runs in the browser, so no sound is sent anywhere and nothing is paid for.
   Its files ship with the app in vendor/speech (about 41 MB) and are fetched the first time a meeting is recorded; the
   browser keeps them after that. While recording, the microphone's sound is also gathered at the model's rate and handed
   to it about 25 seconds at a time, cut at a quiet moment so no word is split. */
var WH = { pipe: null, loading: null, RATE: 16000, ENGINE: 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js' };
function whWay() { try { return localStorage.getItem('ed.speech.way') || ''; } catch (e) { return ''; } }
function whLoad(say) {
  if (WH.pipe) return Promise.resolve(WH.pipe);
  if (!WH.loading) WH.loading = import(WH.ENGINE).then(function (T) {
    // in a helper thread where the phone allows it, so the app stays quick; in the page itself where that once failed
    var plain = whWay() === 'main';
    try { var w = T.env.backends && T.env.backends.onnx && T.env.backends.onnx.wasm; if (w) { if (plain) { w.proxy = false; w.numThreads = 1; } else w.proxy = true; } } catch (e) {}
    T.env.allowRemoteModels = false; T.env.allowLocalModels = true; T.env.localModelPath = new URL('./vendor/speech/', location.href).pathname;
    var sizes = {}, M = 'onnx-community/whisper-tiny.en';
    var opts = { progress_callback: function (p) { if (p && p.file && p.total) { sizes[p.file] = [p.loaded || 0, p.total]; var v = Object.keys(sizes).map(function (k) { return sizes[k]; }); if (say) say(v.reduce(function (x, y) { return x + y[0]; }, 0) / v.reduce(function (x, y) { return x + y[1]; }, 0)); } } };
    return Promise.all([T.AutoTokenizer.from_pretrained(M, opts), T.AutoProcessor.from_pretrained(M, opts), T.AutoModelForSpeechSeq2Seq.from_pretrained(M, Object.assign({ dtype: 'q8' }, opts))]).then(function (r) {
      var pipe = new T.AutomaticSpeechRecognitionPipeline({ task: 'automatic-speech-recognition', model: r[2], tokenizer: r[0], processor: r[1] });
      // a one-second warm-up proves the model really runs here. Where the helper thread never answers, the plain way is used next time.
      return Promise.race([pipe(new Float32Array(WH.RATE), { return_timestamps: true }), new Promise(function (ok, no) { setTimeout(function () { no(new Error('stalled')); }, 60000); })]).then(function () { WH.pipe = pipe; return pipe; },
        function (e) { if (!plain) try { localStorage.setItem('ed.speech.way', 'main'); } catch (x) {} throw e; });
    });
  }).catch(function (e) { WH.loading = null; throw e; });
  return WH.loading;
}
function whQuiet(pcm) { var s = 0, n = 0; for (var i = 0; i < pcm.length; i += 4) { s += pcm[i] * pcm[i]; n++; } return Math.sqrt(s / Math.max(1, n)) < 0.004; }
// where to cut near `at` samples: the quietest tenth of a second within two seconds either side
function whCut(pcm, at) { var R = WH.RATE, win = R / 10, from = Math.max(win, at - R * 2), to = Math.min(pcm.length - win, at + R * 2), best = at, low = Infinity; for (var i = from; i + win <= to; i += win / 2) { var s = 0; for (var j = i; j < i + win; j += 4) s += pcm[j] * pcm[j]; if (s < low) { low = s; best = i + win / 2; } } return Math.max(1, Math.min(pcm.length - 1, Math.round(best))); }
// things the model writes when it hears no words
var WH_NOISE = /^\s*([\[(].*[\])]|\*.*\*|you|thank you\.?|thanks for watching[.!]?|\.+|bye\.?)\s*$/i;
// the words in up to 30 seconds of sound, as lines { t: seconds from the start of the recording, s: text }
function whHear(pcm, t0) {
  if (whQuiet(pcm)) return Promise.resolve([]);
  return whLoad().then(function (p) { return p(pcm, { return_timestamps: true }); }).then(function (res) {
    var ch = (res.chunks || []).map(function (c) { return { t: Math.round(t0 + ((c.timestamp && c.timestamp[0]) || 0)), s: String(c.text || '').replace(/\s+/g, ' ').trim() }; });
    if (!ch.length && res.text) ch = [{ t: Math.round(t0), s: String(res.text).trim() }];
    return ch.filter(function (c) { return c.s && !WH_NOISE.test(c.s) && !/[\u266A-\u266C\u2669]/.test(c.s); });
  });
}
// the microphone's sound at the model's rate, gathered while the recorder runs
function whTap(stream) {
  var AC = window.AudioContext || window.webkitAudioContext; if (!AC || !REC) return;
  var ac; try { ac = new AC({ sampleRate: WH.RATE }); } catch (e) { try { ac = new AC(); } catch (x) { return; } }
  var src = ac.createMediaStreamSource(stream), node = ac.createScriptProcessor(4096, 1, 1), mute = ac.createGain(); mute.gain.value = 0;
  var step = ac.sampleRate / WH.RATE;
  REC.ac = ac; REC.buf = new Float32Array(WH.RATE * 32); REC.bufN = 0; REC.heard = 0; REC.q = []; REC.qDone = 0; REC.qAll = 0;
  node.onaudioprocess = function (e) {
    if (!REC || REC.state !== 'on' || REC.paused || REC.wh === 'off') return;
    var d = e.inputBuffer.getChannelData(0), m = Math.floor(d.length / step);
    for (var i = 0; i < m && REC.bufN < REC.buf.length; i++) { var a = Math.floor(i * step), b = Math.max(a + 1, Math.floor((i + 1) * step)), v = 0; for (var k = a; k < b; k++) v += d[k]; REC.buf[REC.bufN++] = v / (b - a); }
    if (REC.bufN >= WH.RATE * 27) whFlush(false);
  };
  src.connect(node); node.connect(mute); mute.connect(ac.destination);
  if (ac.state === 'suspended' && ac.resume) ac.resume().catch(function () {});
}
// hand the gathered sound to the model: all of it at the end, otherwise up to a quiet moment near 24 seconds
function whFlush(all) {
  if (!REC || !REC.buf || !REC.bufN) return;
  var n = all ? REC.bufN : whCut(REC.buf.subarray(0, REC.bufN), WH.RATE * 24), piece = REC.buf.slice(0, n);
  REC.buf.copyWithin(0, n, REC.bufN); REC.bufN -= n;
  var t0 = REC.heard / WH.RATE; REC.heard += n;
  if (piece.length < WH.RATE * 0.4) return;
  if (REC.q.length >= 60) { REC.whSkipped = true; return; } // a phone far too slow to keep up: the audio is still whole
  REC.q.push({ pcm: piece, t0: t0 }); REC.qAll++; whPump();
}
function whPump() {
  if (!REC || REC.qBusy || !REC.q.length || REC.wh !== 'on') { whDone(); return; }
  var me = REC, job = REC.q.shift(); REC.qBusy = true;
  whHear(job.pcm, job.t0).then(function (lines) { lines.forEach(function (l) { me.lines.push(l); }); me.lines.sort(function (a, b) { return a.t - b.t; }); }, function () {}).then(function () {
    me.qBusy = false; me.qDone++; if (REC !== me) return;
    var el = document.getElementById('recwords'); if (el) el.innerHTML = recWords(); if (REC.state === 'typing') { var c = document.getElementById('typing'); if (c) c.textContent = typingText(); }
    whPump();
  });
}
function recWords() { var l = REC && REC.lines.slice(-2); return l && l.length ? l.map(function (x) { return '<div><small>' + mmss(x.t) + '</small> ' + esc(x.s) + '</div>'; }).join('') : '<div class="muted">The words appear here a little after they’re said.</div>'; }
function typingText() { return 'Typing out the last of the words… ' + Math.min(REC.qDone, REC.qAll) + ' of ' + REC.qAll + ' parts. Keep the app open.'; }
// after the audio is saved: when the last piece has been typed out, the words are saved with the meeting
function whDone() {
  if (!REC || REC.state !== 'typing' || REC.qBusy || (REC.q.length && REC.wh === 'on')) return;
  var m = byId('ed_meetings', REC.mid), lines = REC.lines, marks = REC.marks; REC = null;
  if (!m) { render(); return; }
  DB.save('ed_meetings', Object.assign({}, m, { transcript: lines, marks: marks })).then(function (r) { put('ed_meetings', r); render(); toast('Recording and words saved'); }, function (e) { render(); toast(errMsg(e)); });
}
function whStart() {
  if (!REC.ac) { REC.wh = 'off'; recSpeech(); return; }
  REC.wh = 'loading'; REC.whPct = 0; var me = REC;
  whLoad(function (f) { if (REC === me) { me.whPct = f; var el = document.getElementById('whpct'); if (el) el.textContent = Math.round(f * 100) + '%'; } }).then(function () { if (REC !== me) return; me.wh = 'on'; if (me.state === 'on') render(); whPump(); },
    function () { if (REC !== me) return; me.wh = 'off'; me.q = []; if (me.state === 'on') recSpeech(); if (me.state === 'on') render(); else whDone(); });
}
// The words of a whole audio file. It is read a little at a time, so an hour-long recording never sits in memory at once:
// each stretch of about 25 seconds is decoded, handed to the speech model, and let go. `say(text)` reports progress and
// `part(lines)` is called as the lines build up. Returns { lines, secs }.
async function whFile(blob, say, part) {
  await whLoad(function (f) { say('Getting the speech tool (about 40 MB, the first time only)… ' + Math.round(f * 100) + '%'); });
  var R = WH.RATE, lines = [];
  try {
    var MB = await import(new URL('./vendor/mediabunny.min.mjs', location.href).href);
    var input = new MB.Input({ source: new MB.BlobSource(blob), formats: MB.ALL_FORMATS });
    try {
      var at = await input.getPrimaryAudioTrack(); if (!at || !(await at.canDecode())) throw new Error('cannot read this sound here');
      var dur = await input.computeDuration(), first = await at.getFirstTimestamp();
      var buf = new Float32Array(R * 34), g0 = 0, n = 0; // g0: where buf[0] sits in the whole recording, in samples
      var flush = async function (all) {
        var cut = all ? n : whCut(buf.subarray(0, n), R * 24), piece = buf.slice(0, cut), t0 = g0 / R;
        buf.copyWithin(0, cut, n); buf.fill(0, n - cut); g0 += cut; n -= cut;
        if (piece.length > R * 0.4) { lines = lines.concat(await whHear(piece, t0)); if (part) part(lines); }
        say('Typing out the words… ' + Math.min(99, Math.round(g0 / R / Math.max(1, dur) * 100)) + '% (' + mmss(g0 / R) + ' of ' + mmss(dur) + ')');
      };
      for await (var smp of new MB.AudioSampleSink(at).samples()) {
        var fr = smp.numberOfFrames, ch = smp.numberOfChannels, sr = smp.sampleRate, ts = smp.timestamp - first;
        if (!fr) { smp.close(); continue; }
        var mono = new Float32Array(fr), tmp = ch > 1 ? new Float32Array(fr) : null;
        smp.copyTo(mono, { planeIndex: 0, format: 'f32-planar' });
        for (var c = 1; c < ch; c++) { smp.copyTo(tmp, { planeIndex: c, format: 'f32-planar' }); for (var i = 0; i < fr; i++) mono[i] += tmp[i]; }
        smp.close();
        // each output sample is the average of the input samples that fall in it; it is placed by the sample's own time, so nothing drifts
        var step = sr / R, m = Math.floor(fr / step), at0 = Math.max(n, Math.round(ts * R) - g0);
        while (at0 + m > buf.length && n >= R * 26) { await flush(false); at0 = Math.max(n, Math.round(ts * R) - g0); }
        if (at0 + m > buf.length) { await flush(true); g0 = Math.max(g0, Math.round(ts * R)); at0 = 0; } // a long silent gap in the file
        for (var k = 0; k < m; k++) { var a = Math.floor(k * step), b = Math.max(a + 1, Math.floor((k + 1) * step)), v = 0; for (var j = a; j < b; j++) v += mono[j]; buf[at0 + k] = v / ((b - a) * ch); }
        n = at0 + m;
      }
      while (n > 0) await flush(n < R * 29);
      return { lines: lines, secs: Math.round(dur) };
    } finally { input.dispose(); }
  } catch (e) {
    // A file this reader can't open is decoded whole, the older way, which only suits shorter recordings.
    var OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, secs = await audioSecs(blob);
    if (!OC || blob.size > 60 * 1024 * 1024 || secs > 45 * 60) throw new Error('This device can’t read a recording this long. Open Table & Task on a computer with Chrome, Edge or Safari and import it there.');
    say('Opening the recording…');
    var ab = await blob.arrayBuffer(), dec = await new Promise(function (ok, no) { new OC(1, R, R).decodeAudioData(ab, ok, no); }), pcm = dec.getChannelData(0); lines = [];
    for (var p0 = 0; p0 < pcm.length;) {
      var p1 = pcm.length - p0 <= R * 29 ? pcm.length : p0 + whCut(pcm.subarray(p0, p0 + R * 28), R * 24);
      say('Typing out the words… ' + Math.round(p0 / pcm.length * 100) + '%'); lines = lines.concat(await whHear(pcm.slice(p0, p1), p0 / R)); if (part) part(lines); p0 = p1;
    }
    return { lines: lines, secs: Math.round(pcm.length / R) };
  }
}
function audioSecs(blob) { return new Promise(function (ok) { var a = new Audio(), u = URL.createObjectURL(blob), done = function (v) { URL.revokeObjectURL(u); ok(v); }; var t = setTimeout(function () { done(0); }, 8000); a.preload = 'metadata'; a.onloadedmetadata = function () { clearTimeout(t); done(isFinite(a.duration) ? Math.round(a.duration) : 0); }; a.onerror = function () { clearTimeout(t); done(0); }; a.src = u; }); }
// shared by "Type Out The Words" and "Import Audio": runs the job, shows progress in the Recording card, saves as it goes
function whJob(m, getBlob, first) {
  if (REC || S.whJob) { toast('Finish the recording or import that’s running first.'); return; }
  S.whJob = { mid: m.id, msg: 'Getting ready…' }; render();
  var lock = null; try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { lock = l; if (!S.whJob) l.release(); }, function () {}); } catch (e) {}
  var say = function (x) { if (!S.whJob) return; S.whJob.msg = x; var el = document.getElementById('whjob'); if (el) el.textContent = x; };
  var lastSave = 0, keep = function (lines) { if (Date.now() - lastSave < 60000) return; lastSave = Date.now(); var cur = byId('ed_meetings', m.id); if (cur) DB.save('ed_meetings', Object.assign({}, cur, { transcript: lines })).then(function (r) { put('ed_meetings', r); }, function () {}); };
  var end = function () { S.whJob = null; if (lock) try { lock.release(); } catch (e) {} };
  Promise.resolve().then(function () { return getBlob(say); }).then(function (blob) { return (first ? first(blob, say) : Promise.resolve()).then(function () { return whFile(blob, say, keep); }); })
    .then(function (r) { end(); var cur = byId('ed_meetings', m.id); if (!cur) return; return save('ed_meetings', Object.assign({}, cur, { transcript: r.lines, audio_secs: cur.audio_secs || r.secs }), r.lines.length ? 'Words typed out: ' + plural(r.lines.length, 'line') : 'No words were heard in this recording').then(render); })
    .catch(function (e) { window.WH_ERR = String(e && (e.stack || e.message || e)); end(); render(); var em = String((e && e.message) || ''), cur = byId('ed_meetings', m.id) || {}; toast(/This device can’t read/.test(em) ? em : cur.audio_path ? 'The words couldn’t be typed out here. The audio is still saved.' : 'That file couldn’t be read. Try an m4a, mp3 or wav file.'); });
}
function whFromSaved(m) { whJob(m, function (say) { say('Opening the recording…'); return DB.boardUrl(m.audio_path).then(function (u) { return fetch(u); }).then(function (r) { return r.blob(); }); }); }
// bring in a recording made elsewhere (a phone's voice memo of a past meeting): keep the audio with the meeting and type out its words
// The typed-out words (speech to text) are switched off: recordings keep the audio and the notes only.
var WORDS = false;
function importAudio(m, file) {
  var box = document.getElementById('recok'); if (!box || !box.checked) { toast('Tick the box first: everyone has to have agreed to be recorded.'); return; }
  if (!WORDS) {
    if (file.size > 50 * 1024 * 1024) { ask('This file is over 50 MB', 'OK', function () {}, 'That is more than the free storage takes for one file (' + Math.round(file.size / 1048576) + ' MB). Save a smaller copy, such as a voice memo shared at lower quality or an MP3, and import that.'); return; }
    var put1 = function () {
      var ext = (/\.([a-z0-9]{2,4})$/i.exec(file.name || '') || [, 'm4a'])[1].toLowerCase(), path = m.org_id + '/' + m.id + '-' + Date.now() + '.' + ext, old = m.audio_path;
      S.whJob = { mid: m.id, msg: 'Saving the audio with the meeting (' + Math.max(1, Math.round(file.size / 1048576)) + ' MB)…' }; render();
      Promise.all([DB.boardUpload(path, file), audioSecs(file)]).then(function (r) { var cur = byId('ed_meetings', m.id); return DB.save('ed_meetings', Object.assign({}, cur, { audio_path: path, audio_secs: r[1] || 0, transcript: [], record_consent: true })); })
        .then(function (r) { put('ed_meetings', r); if (old && old !== path) DB.boardRemove(old); S.whJob = null; render(); toast('Recording saved'); }, function (e) { S.whJob = null; render(); toast(errMsg(e)); });
    };
    if (m.audio_path) ask('Replace the recording?', 'Replace', put1, 'The imported audio replaces what is saved for this meeting.'); else put1();
    return;
  }
  var big = file.size > 50 * 1024 * 1024, go = function () {
    whJob(m, function () { return Promise.resolve(file); }, function (blob, say) {
      if (big) return Promise.resolve();
      say('Saving the audio with the meeting (' + Math.round(file.size / 1048576) + ' MB)…');
      var ext = (/\.([a-z0-9]{2,4})$/i.exec(file.name || '') || [, 'm4a'])[1].toLowerCase(), path = m.org_id + '/' + m.id + '-' + Date.now() + '.' + ext, old = m.audio_path;
      return Promise.all([DB.boardUpload(path, file), audioSecs(file)]).then(function (r) { var cur = byId('ed_meetings', m.id); return DB.save('ed_meetings', Object.assign({}, cur, { audio_path: path, audio_secs: r[1] || 0, transcript: [], marks: [], record_consent: true })); })
        .then(function (r) { put('ed_meetings', r); if (old && old !== path) DB.boardRemove(old); });
    });
  };
  if (big) ask('This file is over 50 MB', 'Type Out The Words', go, 'That is more than the free storage takes for one file, so the audio itself won’t be kept in the app. The words will still be typed out and saved. Keep your own copy of the audio.');
  else if (m.audio_path) ask('Replace the recording?', 'Replace', go, 'The imported audio and its words replace what is saved for this meeting.');
  else go();
}

function recSupported() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); }
function recSecs() { return REC ? REC.base + (REC.paused ? 0 : (Date.now() - REC.t0) / 1000) : 0; }
function recCard(m, locked) {
  var on = REC && REC.mid === m.id, other = REC && REC.mid !== m.id, marks = (on ? REC.marks : m.marks) || [];
  if (on && REC.state === 'typing') return '<div class="card reccard"><div class="rechead"><b>Audio Saved</b></div><p class="muted" id="typing">' + typingText() + '</p><div class="btnrow"><button class="btn sm plain" data-a="rec-skipwords">Skip The Rest</button></div></div>';
  if (S.whJob && S.whJob.mid === m.id) return '<div class="card reccard"><p class="muted" id="whjob">' + esc(S.whJob.msg) + '</p><p class="small muted">' + (WORDS ? 'Keep the app open and on screen. This runs on your device and is free. An hour of audio can take 10 to 30 minutes, and is quickest on a computer.' : 'Keep the app open until it finishes.') + '</p></div>';
  if (on && REC.state === 'saving') return '<div class="card reccard"><p class="muted">Saving the recording… keep the app open.</p></div>';
  if (on && REC.state === 'failed') return '<div class="card reccard"><div class="nstat">' + IC.warn + '<span><b>The recording didn’t upload.</b> It’s still on this device. Check your signal and try again, or save the file to this device.</span></div><div class="btnrow"><button class="btn sm" data-a="rec-retry">Try Again</button><button class="btn sm plain" data-a="rec-download">Save The File</button></div></div>';
  if (on) return '<div class="card reccard on"><div class="rechead"><i class="recdot' + (REC.paused ? ' paused' : '') + '"></i><b id="rectime">' + mmss(recSecs()) + '</b><span class="muted">' + (REC.paused ? 'Paused' : 'Recording') + '</span></div>' +
 (!WORDS ? '' : REC.wh === 'loading' ? '<p class="small muted">Getting the speech tool ready (about 40 MB, the first time only)… <b id="whpct">' + Math.round((REC.whPct || 0) * 100) + '%</b>. The recording has already started.</p>' : REC.wh === 'on' ? '<div class="recwords" id="recwords">' + recWords() + '</div>' : REC.sr ? '<p class="small muted">Typing out the words with this device’s own dictation.</p>' : '<p class="small muted">The words can’t be typed out on this device right now. The audio is still being saved.</p>') +
    '<form class="recnote" data-form="recnote"><input class="inp" name="note" placeholder="Type a note without stopping the recording" autocomplete="off" aria-label="Note"><button class="btn sm" type="submit" data-a="rec-note">Add</button></form>' +
    (marks.length ? '<div class="recmarks">' + marks.slice(-3).map(function (x) { return '<div><small>' + mmss(x.t) + '</small> ' + esc(x.s) + '</div>'; }).join('') + '</div>' : '') +
    '<div class="btnrow"><button class="btn sm plain" data-a="rec-pause">' + (REC.paused ? 'Resume' : 'Pause') + '</button><button class="btn sm" data-a="rec-stop">Stop And Save</button></div><p class="small muted">Keep the app open and on screen. Locking the phone stops the recording.</p></div>';
  var imp = '<label class="btn sm plain filebtn">Import Audio<input type="file" accept="audio/*,video/mp4,.m4a,.mp3,.wav,.aac,.ogg,.webm,.mp4" data-change="rec-import" hidden></label>';
  var hasW = WORDS && (m.transcript || []).length > 0;
  var saved = !m.audio_path && hasW ? '<div class="recsaved"><span class="docic">' + IC.list + '</span><div class="main"><b>Words Typed Out</b><span>' + plural(m.transcript.length, 'line') + ' · the audio is not kept in the app</span></div><button class="btn sm" data-a="rec-play">Read</button></div>' : m.audio_path ? '<div class="recsaved"><span class="docic">' + IC.mic2 + '</span><div class="main"><b>Recording Saved · ' + mmss(m.audio_secs || 0) + '</b><span>' + (hasW ? plural((m.transcript || []).length, 'line') + ' typed out' : 'Audio') + ((m.marks || []).length ? ' · ' + plural(m.marks.length, 'note') : '') + '</span></div><button class="btn sm" data-a="rec-play">' + (hasW ? 'Listen And Read' : 'Listen') + '</button></div>' + (WORDS && !(m.transcript || []).length && !locked && !REC ? '<div class="btnrow retype"><button class="btn sm plain" data-a="rec-type">Type Out The Words</button></div>' : '') : '';
  if (locked) return '<div class="card reccard">' + (saved || '<p class="small muted">This meeting wasn’t recorded.</p>') + '</div>';
  if (other) return '<div class="card reccard">' + saved + '<p class="small muted">Another meeting is being recorded right now.</p></div>';
  if (!recSupported()) return '<div class="card reccard">' + saved + '<label class="cbx recok"><input type="checkbox" id="recok"' + (m.record_consent ? ' checked' : '') + '><span>Everyone here agreed to be recorded</span></label><p class="small muted">This browser can’t record, but you can import a recording.</p><div class="btnrow">' + imp + '</div></div>';
  return '<div class="card reccard">' + saved + '<label class="cbx recok"><input type="checkbox" id="recok"' + (m.record_consent ? ' checked' : '') + '><span>Everyone here has agreed to be recorded</span></label>' +
    '<p class="small muted">Illinois law requires everyone’s consent to record a private meeting. Their agreement is written into the minutes.</p>' +
    '<div class="btnrow"><button class="btn sm" data-a="rec-start">' + IC.mic2 + ' ' + (m.audio_path ? 'Record Again' : 'Start Recording') + '</button>' + imp + '</div><p class="small muted">Import brings in a recording made somewhere else, like a voice memo of a past meeting.</p></div>';
}
function recStart(m, sure) {
  if (REC) return;
  var box = document.getElementById('recok'); if (!sure && (!box || !box.checked)) { toast('Tick the box first: everyone has to agree to be recorded.'); return; }
  var go = function () {
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (stream) {
      var mr; try { mr = new MediaRecorder(stream, { audioBitsPerSecond: 32000 }); } catch (e) { mr = new MediaRecorder(stream); }
      REC = { mid: m.id, mr: mr, stream: stream, chunks: [], t0: Date.now(), base: 0, paused: false, state: 'on', lines: [], marks: [], sr: null, q: [], qDone: 0, qAll: 0, type: mr.mimeType || 'audio/webm' };
      mr.ondataavailable = function (e) { if (e.data && e.data.size) REC.chunks.push(e.data); };
      mr.onstop = recFinish; mr.start(5000);
      if (WORDS) { whTap(stream); whStart(); } recLockOn();
      REC.tick = setInterval(function () { var el = document.getElementById('rectime'); if (el && REC) el.textContent = mmss(recSecs()); }, 1000);
      REC.keep = setInterval(recKeep, 45000);
      if (!sure && !m.record_consent) { var cur = byId('ed_meetings', m.id); if (cur) save('ed_meetings', Object.assign({}, cur, { record_consent: true }), '').catch(function () {}); }
      render();
    }, function () { toast('The microphone is blocked. Allow it for Table & Task in your phone’s or browser’s settings, then try again.'); });
  };
  if (m.audio_path && !sure) ask('Record again?', 'Record Again', go, 'The new recording replaces the one saved for this meeting.'); else go();
}
function recSpeech() {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR || !REC) return;
  var r; try { r = new SR(); } catch (e) { return; }
  r.continuous = true; r.interimResults = false; r.lang = 'en-US';
  r.onresult = function (e) { if (!REC) return; for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) { var s = e.results[i][0].transcript.trim(); if (s) REC.lines.push({ t: Math.max(0, Math.round(recSecs() - Math.min(8, s.split(' ').length / 2.5))), s: s.charAt(0).toUpperCase() + s.slice(1) }); } };
  r.onerror = function (e) { if (REC && /not-allowed|service-not-allowed|audio-capture/.test(e.error || '')) { REC.srOff = true; REC.sr = null; render(); } };
  r.onend = function () { if (REC && REC.state === 'on' && !REC.paused && !REC.srOff) setTimeout(function () { try { r.start(); } catch (e) {} }, 300); };
  try { r.start(); REC.sr = r; } catch (e) { REC.sr = null; }
}
function recLockOn() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { if (REC) REC.lock = l; else l.release(); }, function () {}); } catch (e) {} }
// every so often, save the words and notes so far, so a dead battery doesn't lose them
function recKeep() { if (!REC || REC.state !== 'on') return; var m = byId('ed_meetings', REC.mid); if (m) DB.save('ed_meetings', Object.assign({}, m, { transcript: REC.lines, marks: REC.marks })).then(function (r) { put('ed_meetings', r); }, function () {}); }
function recPause() {
  if (!REC || REC.state !== 'on') return;
  if (REC.paused) { try { REC.mr.resume(); } catch (e) {} if (REC.ac && REC.ac.state === 'suspended') REC.ac.resume().catch(function () {}); REC.paused = false; REC.t0 = Date.now(); if (REC.sr) try { REC.sr.start(); } catch (e) {} }
  else { REC.base = recSecs(); REC.paused = true; try { REC.mr.pause(); } catch (e) {} if (REC.sr) try { REC.sr.stop(); } catch (e) {} }
  render();
}
function recStop() { if (!REC || REC.state !== 'on') return; if (WORDS) whFlush(true); REC.base = recSecs(); REC.paused = true; REC.state = 'saving'; clearInterval(REC.tick); clearInterval(REC.keep); if (REC.sr) try { REC.sr.onend = null; REC.sr.stop(); } catch (e) {} if (REC.lock) try { REC.lock.release(); } catch (e) {} try { REC.mr.stop(); } catch (e) { recFinish(); } render(); }
function recFinish() {
  if (!REC) return; REC.stream.getTracks().forEach(function (t) { t.stop(); }); if (REC.ac) try { REC.ac.close(); } catch (e) {}
  REC.blob = new Blob(REC.chunks, { type: REC.type }); recUpload();
}
function recUpload() {
  var m = byId('ed_meetings', REC.mid); if (!m) { REC = null; return; }
  var ext = /mp4|aac|m4a/.test(REC.type) ? 'm4a' : /ogg/.test(REC.type) ? 'ogg' : 'webm', path = m.org_id + '/' + m.id + '-' + Date.now() + '.' + ext, old = m.audio_path;
  REC.state = 'saving'; render();
  DB.boardUpload(path, REC.blob).then(function () {
    return DB.save('ed_meetings', Object.assign({}, m, { audio_path: path, audio_secs: Math.round(REC.base), transcript: REC.lines, marks: REC.marks, record_consent: true }));
  }).then(function (r) { put('ed_meetings', r); if (old && old !== path) DB.boardRemove(old);
    if (REC.ac) { REC.state = 'typing'; REC.blob = null; render(); whDone(); return; } // the last words may still be on their way
    REC = null; render(); toast('Recording saved'); },
    function (e) { if (REC) REC.state = 'failed'; render(); toast(errMsg(e)); });
}
window.addEventListener('beforeunload', function (e) { if (REC || S.whJob) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('visibilitychange', function () { if (REC && REC.state === 'on' && document.visibilityState === 'visible' && !REC.lock) recLockOn(); });
function openPlayback(m) {
  var lines = (WORDS ? m.transcript || [] : []).map(function (x) { return { t: x.t, s: x.s, k: 'said' }; }).concat((m.marks || []).map(function (x) { return { t: x.t, s: x.s, k: 'note' }; })).sort(function (a, b) { return a.t - b.t; });
  openSheet(function () {
    return '<h3>Recording</h3><p class="lead">' + esc(m.title) + (m.audio_secs ? ' · ' + mmss(m.audio_secs) : '') + '</p>' + (m.audio_path ? '<div class="player"><audio id="mtgaudio" controls preload="metadata"></audio><p class="small muted" id="audiomsg">Loading the recording…</p></div>' : '') +
      '<div class="transcript">' + (lines.length ? lines.map(function (x) { return '<button type="button" class="tline ' + x.k + '" data-a="rec-seek" data-v="' + x.t + '"><small>' + mmss(x.t) + '</small><span>' + (x.k === 'note' ? '<b>Note</b> ' : '') + esc(x.s) + '</span></button>'; }).join('') : WORDS ? '<p class="muted">No words were typed out for this recording. You can still listen to it.</p>' : '') + '</div>' +
      (lines.length ? '<p class="small muted">' + (m.audio_path ? 'Tap any note to hear that moment. ' : '') + (WORDS ? 'The words are typed by a small speech tool on your device, so check anything important against the audio.' : '') + '</p>' : '') +
      '<div class="acts"><span class="grow"></span><button class="btn" data-a="close">Done</button></div>';
  }, null, { cls: 'playsheet', after: function (sh) {
    var au = sh.querySelector('#mtgaudio'), msg = sh.querySelector('#audiomsg'); if (!au || au.dataset.set) return; au.dataset.set = '1';
    DB.boardUrl(m.audio_path).then(function (u) { au.src = u; msg.hidden = true; }, function (e) { msg.textContent = errMsg(e); });
    au.addEventListener('timeupdate', function () { var t = au.currentTime, cur = null; sh.querySelectorAll('.tline').forEach(function (b) { b.classList.remove('now'); if (+b.getAttribute('data-v') <= t + 0.5) cur = b; }); if (cur) cur.classList.add('now'); });
  } });
}

/* ---------- Illinois basics, in plain words */
function boardGuide() {
  var li = [
    ['At least three directors', 'A board has three or more directors. (805 ILCS 105/108.10)'],
    ['Quorum', 'Business can be done only when enough directors are present. Unless your bylaws say otherwise that is more than half of the directors in office, and bylaws can never set it under one third. (108.15)'],
    ['How a motion passes', 'A yes from more than half of the directors present, with a quorum, unless your bylaws ask for more. (108.15)'],
    ['Call and video', 'Directors on a call or video where everyone can hear each other count as present, unless your bylaws forbid it. (108.15)'],
    ['No proxies', 'A director can’t send someone else to vote for them. (108.05)'],
    ['Notice', 'Meetings are held on the notice your bylaws set. A director who attends has waived notice, unless they came only to object. (108.25)'],
    ['Deciding without a meeting', 'Allowed only when every director approves in writing. (108.45)'],
    ['Conflicts of interest', 'A director with a personal stake tells the board, counts toward the quorum, and isn’t counted in that vote. (108.60)'],
    ['Why “no” votes are written down', 'A director who is present is treated as agreeing with what the board did unless their no vote or abstention is in the minutes. (108.65)'],
    ['Keep minutes', 'The corporation must keep minutes of its board meetings, and correct books and records. (107.75)'],
    ['Recording', 'Recording a private meeting needs the consent of everyone in it. (720 ILCS 5/14-2)'],
    ['Each year', 'File the annual report with the Illinois Secretary of State, and check whether Attorney General and IRS filings apply to your ministry. Put it on the annual meeting agenda.']];
  openSheet('<h3>Illinois Board Meeting Basics</h3><p class="lead">What the Illinois General Not For Profit Corporation Act asks of a board, and how this app follows it.</p><ol class="hsteps bguide">' + li.map(function (x) { return '<li><b>' + esc(x[0]) + '</b><p>' + esc(x[1]) + '</p></li>'; }).join('') + '</ol><p class="small muted">Your own bylaws can add to these rules, so read them alongside this list. This is a summary to help you stay organized, not legal advice; ask an Illinois attorney about anything that matters.</p><div class="acts"><span class="grow"></span><button class="btn" data-a="close">Done</button></div>', null, { cls: 'helpsheet' });
}

/* ---------- buttons */
Object.assign(A, {
  'mtg-open': function (t, id) { S.mtg = id; S.tab = 'board'; S.ev = null; render(); window.scrollTo(0, 0); },
  'mtg-back': function () { S.mtg = null; S.tab = 'board'; render(); window.scrollTo(0, 0); },
  'mtg-new': function () { newMeeting(); },
  'mtg-menu': function () { var m = mtg(), locked = mtgLocked(m);
    openSheet('<h3>' + esc(m.title) + '</h3><div class="list menu">' +
      (locked ? '' : row({ act: 'mtg-edit', id: m.id, title: 'Edit Meeting Details', sub: 'Name, date, place, quorum and notice' })) +
      row({ act: 'mtg-doc', id: m.id, title: 'Read Or Print The Minutes', sub: isSigned(m) ? 'Signed by ' + esc(m.signed_by) + ' and locked' : locked ? 'Approved and locked' : 'A draft until a board member signs them' }) +
      (canSign(m) ? row({ act: 'mtg-sign', id: m.id, title: 'Approve And Sign The Minutes', sub: 'Pick your name, confirm the date and sign. No printing' }) : '') +
      row({ act: 'mtg-pdf', id: m.id, title: 'Share The Minutes As A PDF', sub: 'A file with your logo that you can text or email' }) +
      (m.status === 'adjourned' ? row({ act: 'mtg-reopen', id: m.id, title: 'Reopen The Meeting', sub: 'Go back to In Session if you adjourned by mistake' }) : '') +
      (locked && isOwner() ? row({ act: 'mtg-unlock', id: m.id, title: 'Unlock To Correct', sub: 'Owner only. The minutes go back to draft' }) : '') +
      (!locked || isOwner() ? row({ act: 'mtg-del', id: m.id, title: '<span class="danger">Delete Meeting</span>' }) : '') +
      '</div><div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Done</button></div>'); },
  'mtg-edit': function () { editMeeting(); },
  'mtg-del': function () { var m = mtg(); if (REC && REC.mid === m.id) { toast('Stop the recording first.'); return; } ask('Delete “' + m.title + '” and its minutes?', 'Delete', function () { var p = m.audio_path; return remove('ed_meetings', m.id, 'Meeting deleted').then(function () { if (p) DB.boardRemove(p); S.mtg = null; render(); }); }, 'The agenda, votes, notes and recording are deleted for good.'); },
  'mtg-notes': function () { editRow('ed_meetings', mtg(), [{ k: 'notes', label: 'General Notes', type: 'textarea', auto: true, ph: 'One point per line. Anything that doesn’t belong to one agenda item.' }], { title: 'General Notes', del: false, required: 'title' }); },
  'agnote': function (t, id) { var f = t.closest('form'), inp = f && f.querySelector('input'), i = byId('ed_meeting_items', id), v = inp && inp.value.trim(); if (!i || !v || mtgLocked(mtg())) return; save('ed_meeting_items', Object.assign({}, i, { notes: (i.notes ? i.notes.replace(/\s+$/, '') + '\n' : '') + v }), '').then(function () { render(); var n = document.querySelector('.agnote [data-id="' + id + '"]'); n = n && n.closest('form').querySelector('input'); if (n) n.focus(); }, function () {}); },
  'mtgnote': function (t) { var f = t.closest('form'), inp = f && f.querySelector('input'), m = mtg(), v = inp && inp.value.trim(); if (!m || !v || mtgLocked(m)) return; mtgSave(m, { notes: (m.notes ? m.notes.replace(/\s+$/, '') + '\n' : '') + v }, '').then(function () { var n = document.querySelector('.gnotes input'); if (n) n.focus(); }); },
  'mtg-att': function (t, id) { var m = mtg(); if (!m || mtgLocked(m)) return; var a = Object.assign({}, attOf(m)), v = t.getAttribute('data-v'); if (a[id] === v) delete a[id]; else a[id] = v; m.attendance = a; render(); DB.save('ed_meetings', m).then(function (r) { put('ed_meetings', r); }, function (e) { toast(errMsg(e)); }); },
  'mtg-start': function () { startSheet(mtg()); },
  'mtg-past': function () { pastSheet(mtg()); },
  'mtg-agenda': function (t, id) { var m = byId('ed_meetings', id) || mtg(); if (m) sharePdf(m, true); },
  'st-att': function (t, id) { var a = S.sheet.att, v = t.getAttribute('data-v'); if (a[id] === v) delete a[id]; else a[id] = v; var bx = document.getElementById('stbox'); if (bx) bx.innerHTML = attBlock(); S.sheet.dirty = true; },
  'st-go': function () { var m = mtg(), bx = document.getElementById('strec'), rec = !!(bx && bx.checked), att = Object.assign({}, S.sheet.att); closeSheet();
    if (rec) recStart(m, true); // asked for in this same tap, so the microphone prompt shows right away
    mtgSave(m, Object.assign({ status: 'open', called_at: new Date().toISOString(), attendance: att }, rec ? { record_consent: true } : {}), 'Meeting started'); },
  'fu-done': function (t, id) { var i = byId('ed_meeting_items', id); if (!i) return; ask('Mark this follow-up done?', 'Mark Done', function () { return save('ed_meeting_items', Object.assign({}, i, { follow_done: true }), 'Done').then(render); }, i.follow_up); },
  'mtg-adjourn': function () { var m = mtg(), its = mtgItems(m.id), open = its.filter(function (i) { return !i.done_at && i.kind !== 'adjourn'; }).length, nov = its.filter(function (i) { return needsDecision(i) && !i.result; }).length; ask('Adjourn the meeting?', 'Adjourn', function () { if (REC && REC.mid === m.id && REC.state === 'on') recStop(); return mtgSave(m, { status: 'adjourned', adjourned_at: new Date().toISOString() }, 'Adjourned').then(function (r) { if (r) setTimeout(function () { wrapSheet(r); }, 250); }); }, [open ? plural(open, 'agenda item') + (open === 1 ? ' isn’t' : ' aren’t') + ' checked off.' : '', nov ? plural(nov, 'decision') + (nov === 1 ? ' has' : ' have') + ' no vote yet.' : '', 'The time is written into the minutes. You can still tidy the notes afterward.'].filter(Boolean).join(' ')); },
  'mtg-reopen': function () { closeSheet(); mtgSave(mtg(), { status: 'open', adjourned_at: null }, 'Back in session'); },
  'mtg-unlock': function () { var m = mtg(); ask('Unlock these approved minutes?', 'Unlock', function () { return mtgSave(m, Object.assign({ status: 'adjourned', approved_at: null, approved_in: null }, isSigned(m) ? { signed_by: '', signed_title: '', signed_at: null } : {}), 'Unlocked. They are a draft again.'); }, 'They go back to draft' + (isSigned(m) ? ', the signature is removed,' : '') + ' and a board member should sign them again.'); },
  'mtg-sign': function (t, id) { var m = byId('ed_meetings', id) || mtg(); if (m && canSign(m)) signSheet(m); },
  'mtg-sign-go': function (t, id) { var m = byId('ed_meetings', id); if (m) signGo(m); },
  'mtg-doc': function (t, id) { var m = (id && byId('ed_meetings', id)) || mtg(); if (m) openMinutes(m); },
  'mtg-print': function (t, id) { var m = byId('ed_meetings', id); if (window.ED_DEMO) { toast('Printing works in the app, not in this demo'); return; } printHtml(minutesHtml(m)); },
  'mtg-pdf': function (t, id) { var m = byId('ed_meetings', id) || mtg(); if (m) sharePdf(m); },
  'mi-new': function () { editItem(null); },
  'mi-done': function (t, id) { var i = byId('ed_meeting_items', id); if (!i || mtgLocked(mtg())) return; var at = i.done_at ? null : new Date().toISOString(); save('ed_meeting_items', Object.assign({}, i, { done_at: at }), '').then(function (r) { if (at && !r.done_at) { S.schemaOld = true; toast('The checkbox can’t save yet. Run schema.sql again first.'); } render(); }, function () {}); },
  'mtg-wrap': function () { wrapSheet(mtg()); },
  'wrap-rate': function (t) { var v = t.getAttribute('data-v'); S.sheet.rating = S.sheet.rating === v ? '' : v; S.sheet.dirty = true; document.querySelectorAll('#layer .rate3 button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === S.sheet.rating)); }); },
  'mi-open': function (t, id) { editItem(byId('ed_meeting_items', id)); },
  vote: function (t, id) { var v = t.getAttribute('data-v'), o = S.sheet.votes || (S.sheet.votes = {}); if (o[id] === v) delete o[id]; else o[id] = v; voteRedraw(); },
  'vote-all': function () { var m = byId('ed_meetings', S.sheet.voteM), here = hereIds(m); S.sheet.votes = {}; (here.length ? here : seats().map(function (b) { return b.id; })).forEach(function (id) { S.sheet.votes[id] = 'yes'; }); voteRedraw(); },
  'seat-new': function () { editSeat(null); },
  'seat-pick': function () { seatPick(); },
  'seat-newp': function () { closeSheet(); S.newGroups = ['Board']; editDir('ed_people', null, function () { boardSync(); }); S.newGroups = null; },
  'seat-edit': function (t, id) { editSeat(byId('ed_board', id)); },
  'board-guide': function () { boardGuide(); },
  'rec-start': function () { recStart(mtg()); },
  'rec-pause': function () { recPause(); },
  'rec-stop': function () { ask('Stop and save the recording?', 'Stop And Save', function () { recStop(); }); },
  'rec-note': function (t) { var f = t.closest('form'), i = f && f.querySelector('input'); if (!REC || !i || !i.value.trim()) return; REC.marks.push({ t: Math.round(recSecs()), s: i.value.trim().slice(0, 500) }); render(); var n = document.querySelector('.recnote input'); if (n) n.focus(); },
  'rec-retry': function () { if (REC && REC.blob) recUpload(); },
  'rec-download': function () { if (REC && REC.blob) downloadBlob('board-meeting-recording.' + (/mp4/.test(REC.type) ? 'm4a' : 'webm'), REC.blob); },
  'rec-type': function () { whFromSaved(mtg()); },
  'rec-skipwords': function () { if (REC && REC.state === 'typing') { REC.q = []; REC.wh = 'off'; REC.qBusy = false; whDone(); } },
  'rec-play': function () { openPlayback(mtg()); },
  'rec-seek': function (t) { var au = document.getElementById('mtgaudio'); if (au && au.src) { au.currentTime = +t.getAttribute('data-v') || 0; au.play().catch(function () {}); } }
});
document.addEventListener('change', function (e) { var t = e.target; if (!t) return;
  if (t.name === 'needs_decision' && S.sheet && S.sheet.reflow && t.closest('#layer .sheet')) { var sh = document.querySelector('#layer .sheet'), top = sh.scrollTop; S.sheet.reflow(); sh = document.querySelector('#layer .sheet'); if (sh) sh.scrollTop = top; return; }
  if (t.getAttribute && t.getAttribute('data-change') === 'pol-file') { var pf = t.files && t.files[0]; t.value = ''; if (pf) polImport(pf); return; }
  if (t.getAttribute && t.getAttribute('data-change') === 'rec-import') { var f = t.files && t.files[0], mm = mtg(); t.value = ''; if (f && mm) importAudio(mm, f); return; }
  if (t.id !== 'recok') return; var m = mtg(); if (!m) return; m.record_consent = t.checked; DB.save('ed_meetings', m).then(function (r) { put('ed_meetings', r); }, function () {}); });
document.addEventListener('submit', function (e) { if (e.target && e.target.getAttribute && e.target.getAttribute('data-form') === 'recnote') e.preventDefault(); }, true);


/* ---------- Policies And Bylaws (Settings, Ministry)
   Kept on the ministry record as one small document: org.policy = { rules: {...}, docs: [...] }.
   rules are the handful of bylaw numbers that govern board meetings, and the Board page and the schedule form read them.
   docs are the written policies, each started from an outline the ministry fills in. Everyone can read; the owner and admins edit. */
var POLICY_AREAS = [
  ['bylaws', 'Bylaws', 'How the ministry is governed: the board, officers, meetings and votes.',
    'ARTICLE 1. NAME AND PURPOSE\n- Legal name of the ministry\n- Purpose and mission\n\nARTICLE 2. BOARD OF DIRECTORS\n- Number of directors (Illinois needs at least three)\n- How directors are nominated and elected\n- Length of a term and how many terms\n- Filling a vacancy\n- Removing a director\n\nARTICLE 3. MEETINGS\n- How many regular meetings each year\n- Who may call a special meeting\n- Notice: how many days ahead and by what means\n- Quorum: how many directors must be present\n- Votes needed to pass a motion\n- Joining by phone or video\n- Acting without a meeting (written consent of all directors)\n\nARTICLE 4. OFFICERS\n- President or Chair: duties\n- Secretary: duties, keeps the minutes\n- Treasurer: duties, reports on the money\n- How officers are chosen and for how long\n\nARTICLE 5. MONEY\n- Fiscal year\n- Who may sign checks and contracts, and any dollar limit\n- How offerings are counted and deposited\n- Yearly budget and review\n\nARTICLE 6. CONFLICTS OF INTEREST\n- Directors disclose any personal stake and do not vote on it\n\nARTICLE 7. RECORDS\n- Minutes of every meeting, approved at the next one\n- Where records are kept and who may see them\n\nARTICLE 8. AMENDMENTS\n- How these bylaws are changed and the vote required\n\nARTICLE 9. DISSOLUTION\n- Where remaining assets go if the ministry closes'],
  ['conflict', 'Conflict Of Interest', 'What a director or leader does when they have a personal stake in a decision.',
    '1. PURPOSE\n- Protect the ministry when a decision could benefit a director, officer or their family\n\n2. WHO THIS COVERS\n- Directors, officers and key staff or volunteers\n\n3. WHAT COUNTS AS A CONFLICT\n- Ownership, employment or family ties to a vendor or other party\n- Gifts or favors from someone doing business with the ministry\n\n4. WHAT TO DO\n- Disclose it to the board before the discussion\n- Leave the room for the discussion and the vote\n- The minutes record the disclosure and who stepped out\n\n5. YEARLY STATEMENT\n- Each director signs a disclosure every year\n\n6. IF THE POLICY IS NOT FOLLOWED\n- How the board responds'],
  ['money', 'Financial Controls', 'How money is received, counted, spent and reported.',
    '1. OFFERINGS\n- Two unrelated people count every offering\n- Counts are written down and signed\n- Deposited within how many days, and by whom\n\n2. SPENDING\n- Who may approve a purchase, and up to what amount\n- What needs a board vote\n- Receipts required for every expense\n\n3. BANK ACCOUNTS\n- Who may sign checks\n- Someone other than the signer reviews the statement each month\n\n4. BUDGET AND REPORTS\n- Yearly budget approved by the board\n- Treasurer reports at each meeting\n\n5. DESIGNATED GIFTS\n- How gifts given for a specific purpose are tracked and used\n\n6. HONORARIUMS AND REIMBURSEMENTS\n- How speakers and volunteers are paid back'],
  ['safety', 'Child And Volunteer Safety', 'Background checks and safe practices for anyone serving.',
    '1. WHO NEEDS A BACKGROUND CHECK\n- Roles that work with children, youth or money\n- How often checks are renewed\n\n2. WORKING WITH CHILDREN\n- Two adults present at all times\n- Check-in and pick-up steps\n- No one-on-one contact out of sight\n\n3. REPORTING A CONCERN\n- Who to tell and how quickly\n- Illinois mandated reporting duties\n\n4. EVENT SAFETY\n- First aid, weather and emergency plan\n- Who is in charge on site\n\n5. TRAINING\n- What volunteers are taught before they serve'],
  ['whistle', 'Whistleblower', 'How someone can report a problem without fear of payback.',
    '1. PURPOSE\n- Anyone can report suspected wrongdoing in good faith\n\n2. HOW TO REPORT\n- Who receives a report, and a second person if the first is involved\n\n3. NO RETALIATION\n- No one is punished for an honest report\n\n4. HOW A REPORT IS HANDLED\n- Who looks into it and how the board is told\n\n5. CONFIDENTIALITY\n- Kept as private as the law allows'],
  ['records', 'Record Keeping', 'What records are kept, for how long, and where.',
    '1. PERMANENT RECORDS\n- Articles of incorporation, bylaws, board minutes, IRS determination letter\n\n2. FINANCIAL RECORDS\n- Bank statements, receipts and giving records: how many years\n\n3. PEOPLE RECORDS\n- Volunteer applications and background checks: how long, and who may see them\n\n4. WHERE RECORDS LIVE\n- Paper and digital locations, and who has access\n\n5. DESTROYING RECORDS\n- How and when, and never while a dispute or review is open'],
  ['other', 'Other Policy', 'Anything else your ministry wants written down.', '1. PURPOSE\n\n2. WHO THIS COVERS\n\n3. THE POLICY\n\n4. WHO IS RESPONSIBLE']];
function policyOf() { var p = (org() || {}).policy; p = p && typeof p === 'object' ? p : {}; return { rules: p.rules && typeof p.rules === 'object' ? p.rules : {}, docs: Array.isArray(p.docs) ? p.docs : [] }; }
function bylawRules() { return policyOf().rules; }
function policySave(p, msg) {
  var o = org();
  return busy(DB.updateOrg(o.id, { policy: p }), msg || 'Saved').then(function () { o.policy = p; }, function (e) {
    if (/policy/i.test(String(e && e.message)) && /column|schema cache/i.test(String(e && e.message))) toast('Run schema.sql again first. Policies need the newest database.'); throw e; });
}
function noticeText(r) { return r.notice_days ? plural(+r.notice_days, 'day') + ' notice' + (r.notice_how ? ' by ' + String(r.notice_how).toLowerCase() : '') : ''; }
function heldThisYear() { var y = TODAY.slice(0, 4); return T('ed_meetings').filter(function (m) { return (m.status === 'adjourned' || m.status === 'approved') && String(m.on_date || '').slice(0, 4) === y; }).length; }
function rulesLine() {
  var r = bylawRules(), out = [];
  if (r.quorum) out.push('Quorum ' + r.quorum); if (r.notice_days) out.push(noticeText(r)); if (r.per_year) out.push(plural(+r.per_year, 'meeting') + ' a year');
  return out.join(' · ');
}
function policySection() {
  var p = policyOf(), r = p.rules, can = isAdmin(), has = r.quorum || r.notice_days || r.per_year;
  var h = secHead('Board Meeting Rules', can ? '<button class="link" data-a="pol-rules">' + (has ? 'Edit' : 'Add') + '</button>' : '') + '<div class="card">' +
    (has ? kv([['Quorum', r.quorum ? r.quorum + ' directors' : ''], ['Notice', noticeText(r)], ['Regular Meetings', r.per_year ? r.per_year + ' a year' : '']]) : '<p class="muted">' + (can ? 'Add the numbers your bylaws set for board meetings.' : 'Not set yet. The owner or an admin can add them.') + '</p>') +
    '<p class="small muted">Taken from your bylaws. New board meetings start with this quorum, the app warns you when a meeting is scheduled with too little notice, and the Board page counts meetings held this year.</p></div>';
  h += secHead('Policies And Bylaws', can ? '<button class="link" data-a="pol-add">Add</button>' : '', p.docs.length ? String(p.docs.length) : '') +
    listBox(p.docs.map(function (d) { var a = POLICY_AREAS.find(function (x) { return x[0] === d.area; }) || POLICY_AREAS[POLICY_AREAS.length - 1];
      return row({ act: 'pol-open', id: d.id, lead: '<span class="avatar ic tone-red">' + IC.book + '</span>', title: esc(d.title || a[1]), sub: esc([a[1], d.at ? 'Updated ' + fmtDay(d.at.slice(0, 10), { month: 'short', day: 'numeric', year: 'numeric' }) : ''].filter(Boolean).join(' · ')) }); }),
      can ? 'Nothing written yet. Tap Add and start from an outline for bylaws, conflicts of interest, money, safety and more.' : 'No policies have been added yet.') +
    '<p class="small muted">The outlines are a starting list of headings to fill in with your own wording. They are not legal advice. Have an attorney review bylaws before the board adopts them.</p>';
  return h;
}
/* ---------- bring a policy or the bylaws in from a file
   Word (.docx), PDF and plain text. The words go into the Text box to check and save. The original file is kept in the
   board's private folder, so the owner and board members can open the signed copy later. */
var POL_MAX = 120000, POL_FILE_MAX = 10 * 1024 * 1024;
function inflateRaw(bytes) { return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(); }
// one file out of a zip, found through the list at the end of the zip (Word files are zips)
function zipEntry(buf, want) {
  var b = new Uint8Array(buf), dv = new DataView(buf), e = b.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) return Promise.reject(new Error('That file is not a Word document.'));
  var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true), dec = new TextDecoder();
  for (var i = 0; i < n && p + 46 <= b.length; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    var method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    var name = dec.decode(b.subarray(p + 46, p + 46 + nl));
    if (name === want) {
      var start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), data = b.subarray(start, start + csize);
      if (method === 0) return Promise.resolve(dec.decode(data));
      if (method !== 8 || !window.DecompressionStream) return Promise.reject(new Error('This browser can’t open Word files. Save the document as a PDF and import that.'));
      return inflateRaw(data).then(function (x) { return dec.decode(x); });
    }
    p += 46 + nl + xl + cl;
  }
  return Promise.reject(new Error('That file is not a Word document.'));
}
function xmlText(s) { return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (m, d) { return String.fromCharCode(+d); }).replace(/&amp;/g, '&'); }
function docxText(buf) {
  return zipEntry(buf, 'word/document.xml').then(function (xml) {
    var out = [], paras = xml.split(/<\/w:p>/);
    paras.forEach(function (p) {
      var line = '', re = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\/>|<w:br\s*\/>|<w:cr\/>/g, m;
      while ((m = re.exec(p))) line += m[1] != null ? xmlText(m[1]) : m[0].indexOf('tab') > 0 ? '\t' : '\n';
      var num = /<w:numPr>/.test(p) && line.trim() ? '• ' : '';
      out.push(num + line.replace(/[ \t]+$/g, ''));
    });
    return out.join('\n');
  });
}
function pdfLib() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = './vendor/pdf/pdf.min.js'; s.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf/pdf.worker.min.js'; ok(window.pdfjsLib); }; s.onerror = function () { no(new Error('The PDF reader didn’t load. Check your connection and try again.')); }; document.head.appendChild(s); });
}
function pdfFileText(buf) {
  return pdfLib().then(function (lib) { return lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise; }).then(function (pdf) {
    var pages = [], go = function (n) {
      if (n > pdf.numPages || n > 200) return pages.join('\n\n');
      return pdf.getPage(n).then(function (pg) { return pg.getTextContent(); }).then(function (tc) {
        var lines = [], cur = '', y = null;
        tc.items.forEach(function (it) { var iy = it.transform ? Math.round(it.transform[5]) : y; if (y !== null && Math.abs(iy - y) > 2 && cur) { lines.push(cur); cur = ''; } cur += it.str; if (it.hasEOL) { lines.push(cur); cur = ''; } y = iy; });
        if (cur) lines.push(cur);
        pages.push(lines.map(function (l) { return l.replace(/\s+$/, ''); }).join('\n')); return go(n + 1);
      });
    };
    return go(1);
  });
}
function tidyText(t) { return String(t || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); }
function fileText(file) {
  var nm = String(file.name || '').toLowerCase();
  return file.arrayBuffer().then(function (buf) {
    if (/\.docx$/.test(nm)) return docxText(buf);
    if (/\.pdf$/.test(nm) || file.type === 'application/pdf') return pdfFileText(buf);
    if (/\.doc$/.test(nm)) throw new Error('Older .doc files can’t be read. Open it in Word, save it as .docx or PDF, and import that.');
    if (/\.(txt|md|text)$/.test(nm) || /^text\//.test(file.type)) return new TextDecoder().decode(buf);
    throw new Error('Choose a Word (.docx), PDF or text file.');
  }).then(tidyText);
}
function polImport(file) {
  if (!S.sheet || !S.sheet.pol) return;
  if (file.size > POL_FILE_MAX) { sheetErr('That file is over 10 MB. Choose a smaller one.'); return; }
  sheetErr(''); toast('Reading ' + file.name + '…');
  fileText(file).then(function (text) {
    if (!S.sheet || !S.sheet.pol) return;
    var ta = $('#f_body'), ti = $('#f_title'), ar = $('#f_area'), stem = String(file.name).replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim();
    S.sheet.polFile = file; S.sheet.polDrop = false;
    if (ti && !ti.value.trim()) ti.value = stem.slice(0, 120);
    if (ar && /by-?laws?/i.test(stem)) ar.value = 'bylaws';
    if (!text) { polFileLine(); sheetErr('No words could be read from that file. It is probably a scan, which is pictures of the pages. The file will be kept with this policy when you save, and you can type or paste the text.'); return; }
    if (ta) { ta.value = text.slice(0, POL_MAX); ta.scrollTop = 0; }
    polFileLine();
    toast(text.length > POL_MAX ? 'Brought in the first ' + POL_MAX.toLocaleString() + ' characters. The rest was too long.' : 'Text brought in. Check it, then tap Save.');
  }, function (e) { sheetErr(errMsg(e)); });
}
function polFileBox(d) {
  return '<div class="fld polfile"><label class="btn sm plain filebtn">' + IC.share + ' Import From File<input type="file" accept=".docx,.pdf,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" data-change="pol-file" hidden></label>' +
    '<span class="hint">Word (.docx), PDF or text. The words fill the Text box below.</span><div id="polfileline">' + polFileHtml(d) + '</div></div>';
}
function polFileHtml(d) {
  var sh = S.sheet || {}, f = sh.polFile, old = !sh.polDrop && d && d.file;
  if (f) return '<div class="polfrow">' + IC.check + '<span><b>' + esc(f.name) + '</b>' + (isBoard() ? ' will be kept as the original when you save.' : ' was read. Only the owner or a board member can keep the original file, so only the text is saved.') + '</span></div>';
  if (old) return '<div class="polfrow">' + IC.check + '<span>Original file: <b>' + esc(old.name) + '</b></span>' + (isBoard() ? '<button type="button" class="link" data-a="pol-file-drop">Remove</button>' : '') + '</div>';
  return '';
}
function polFileLine() { var el = $('#polfileline'); if (el && S.sheet && S.sheet.pol) el.innerHTML = polFileHtml(S.sheet.pol); }
function polFilePath(id, name) { return org().id + '/policy/' + id + '.' + ((/\.([a-z0-9]{1,5})$/i.exec(name || '') || [0, 'bin'])[1]).toLowerCase(); }
function policyEdit(d, isNew) {
  var fields = [{ k: 'title', label: 'Title', auto: !isNew }, { k: 'area', label: 'Area', type: 'select', opts: POLICY_AREAS.map(function (a) { return [a[0], a[1]]; }), half: true }, { k: 'adopted', label: 'Adopted On', type: 'date', half: true, ph: 'Not adopted yet' }, { k: 'pfile', html: function () { return polFileBox(d); } }, { k: 'body', label: 'Text', type: 'textarea', hint: 'Keep the headings, then replace each line with your own wording.' }];
  openSheet(function () { return '<h3>' + (isNew ? 'New Policy' : 'Edit Policy') + '</h3><div class="polform">' + formBody(fields, d) + '</div>' + sheetFoot(!isNew); }, function () {
    var v = readForm(fields.filter(function (f) { return !f.html; }), {}); if (!String(v.title || '').trim()) { sheetErr('Please fill in Title.'); return; }
    var sh = S.sheet, nf = isBoard() ? sh.polFile : null, old = d.file || null, drop = sh.polDrop || !!nf;
    var p = policyOf(), row_ = { id: d.id, title: String(v.title).trim().slice(0, 120), area: v.area || 'other', adopted: v.adopted || '', body: String(v.body || '').slice(0, POL_MAX), at: new Date().toISOString() };
    if (old && !drop) row_.file = old;
    var up = nf ? DB.boardUpload(polFilePath(d.id, nf.name), nf).then(function (path) { row_.file = { path: path, name: String(nf.name).slice(0, 160), size: nf.size, type: nf.type || '' }; }, function () { toast('The text is saved, but the original file didn’t upload.'); }) : Promise.resolve();
    return up.then(function () {
      p.docs = p.docs.filter(function (x) { return x.id !== d.id; }).concat([row_]).sort(function (a, b) { return String(a.title).localeCompare(b.title); });
      return policySave(p);
    }).then(function () { if (old && drop && (!row_.file || row_.file.path !== old.path)) DB.boardRemove(old.path); closeSheet(); render(); }).catch(function () {});
  }, { pol: d, del: isNew ? null : function () { ask('Delete “' + d.title + '”?', 'Delete', function () { var p = policyOf(); p.docs = p.docs.filter(function (x) { return x.id !== d.id; }); return policySave(p, 'Deleted').then(function () { if (d.file && d.file.path) DB.boardRemove(d.file.path); closeSheet(); render(); }); }, 'This can’t be undone.'); } });
}
Object.assign(A, {
  'pol-rules': function () {
    var r = bylawRules(), n = seats().length, fields = [{ k: 'quorum', label: 'Quorum', type: 'int', half: true, ph: n ? String(majority(n)) : '' }, { k: 'per_year', label: 'Regular Meetings A Year', type: 'int', half: true, ph: '4' }, { k: 'notice_days', label: 'Days Of Notice', type: 'int', half: true, ph: '7' }, { k: 'notice_how', label: 'Notice Sent By', type: 'select', half: true, opts: ['Email', 'Text', 'Mail', 'Phone', 'Email Or Text'] }];
    openSheet(function () { return '<h3>Board Meeting Rules</h3><p class="lead">Copy these from your bylaws. Leave one empty if your bylaws don’t say.</p>' + formBody(fields, Object.assign({ notice_how: 'Email' }, r)) + sheetFoot(false); }, function () {
      var v = readForm(fields, {}), p = policyOf(), q = Math.max(0, Math.min(99, parseInt(v.quorum, 10) || 0));
      if (q && n && q < Math.ceil(n / 3)) { sheetErr('Illinois does not allow a quorum under a third of the directors. With ' + n + ' directors that is at least ' + Math.ceil(n / 3) + '.'); return; }
      p.rules = { quorum: q || null, per_year: Math.max(0, Math.min(52, parseInt(v.per_year, 10) || 0)) || null, notice_days: Math.max(0, Math.min(90, parseInt(v.notice_days, 10) || 0)) || null, notice_how: v.notice_how || 'Email' };
      return policySave(p).then(function () { closeSheet(); render(); }).catch(function () {});
    });
  },
  'pol-add': function () { openSheet(function () { return '<h3>Add A Policy</h3><p class="lead">Each one starts with an outline of headings to fill in. Already have it written? Pick the kind, then tap Import From File.</p><div class="list">' + POLICY_AREAS.map(function (a) { return row({ act: 'pol-new', id: a[0], lead: '<span class="avatar ic tone-red">' + IC.book + '</span>', title: a[1], sub: a[2] }); }).join('') + '</div><div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Cancel</button></div>'; }); },
  'pol-new': function (t, id) { var a = POLICY_AREAS.find(function (x) { return x[0] === id; }); closeSheet(); policyEdit({ id: uuid(), title: a[0] === 'other' ? '' : a[1] + (a[0] === 'bylaws' ? '' : ' Policy'), area: a[0], adopted: '', body: a[3] }, true); },
  'pol-open': function (t, id) {
    var d = policyOf().docs.find(function (x) { return x.id === id; }); if (!d) return;
    openSheet(function () { return '<h3>' + esc(d.title) + '</h3><p class="lead">' + esc(d.adopted ? 'Adopted ' + fmtDay(d.adopted, { month: 'long', day: 'numeric', year: 'numeric' }) : 'Draft · not adopted yet') + '</p>' + (d.file ? '<div class="polfrow open">' + IC.book + '<span>Original file: <b>' + esc(d.file.name) + '</b>' + (isBoard() ? '' : '<br><small>Only the owner and board members can open it.</small>') + '</span>' + (isBoard() ? '<button class="btn sm plain" data-a="pol-file-open" data-id="' + esc(d.id) + '">Open</button>' : '') + '</div>' : '') + '<div class="poltext">' + esc(d.body || 'Nothing written yet.') + '</div><div class="acts"><button class="btn ghost" data-a="copy" data-v="' + esc(d.body || '') + '">Copy Text</button><span class="grow"></span><button class="btn plain" data-a="close">Done</button>' + (isAdmin() ? '<button class="btn" data-a="pol-edit" data-id="' + esc(d.id) + '">Edit</button>' : '') + '</div>'; });
  },
  'pol-file-drop': function () { if (S.sheet && S.sheet.pol) { S.sheet.polDrop = true; S.sheet.polFile = null; polFileLine(); } },
  'pol-file-open': function (t, id) { var d = policyOf().docs.find(function (x) { return x.id === id; }); if (!d || !d.file) return; var w = window.ED_DEMO ? null : window.open('', '_blank'); DB.boardUrl(d.file.path).then(function (u) { if (w) w.location = u; else window.open(u, '_blank'); }, function (e) { if (w) w.close(); toast(errMsg(e)); }); },
  'pol-edit': function (t, id) { var d = policyOf().docs.find(function (x) { return x.id === id; }); if (d) { closeSheet(); policyEdit(d, false); } },
  'pol-go': function () { S.prevTab = S.tab; S.tab = 'settings'; S.setSec = 'policy'; render(); window.scrollTo(0, 0); }
});
