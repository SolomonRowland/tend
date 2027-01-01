/* Table & Task: wiring. Every tap, change and key press is handled here, and the app starts at the bottom.
   The screens live in core.js, forms.js, ministry.js, event.js, extras.js and actions.js, loaded before this file. */
/* ================================================================ event wiring */
document.addEventListener('click', function (ev) {
  var t = ev.target.closest('[data-a]'); if (!t) return;
  var a = t.getAttribute('data-a'), id = t.getAttribute('data-id');
  if (S.swiped && Date.now() - S.swiped < 450 && SWIPE_T[a]) { ev.preventDefault(); return; }
  if (a === 'scrim') { if (ev.target === t) { if (S.sheet && S.sheet.dirty) { toast('Tap Save, or Cancel to close without saving'); return; } closeSheet(); } return; } // a stray tap outside a half-filled form doesn't throw the typing away
  var fn = A[a]; if (!fn) return;
  if (t.tagName === 'A' && (t.getAttribute('href') || '#') === '#') ev.preventDefault();
  if (t.tagName === 'BUTTON' || t.getAttribute('href') === '#') ev.preventDefault();
  fn(t, id);
});
document.addEventListener('change', function (ev) {
  if (ev.target && ev.target.id === 'iv_who') inviteSync();
  var t = ev.target; if (t && t.name === 'groups' && S.sheet && S.sheet.reflow && t.closest('.typeline')) S.sheet.reflow();
});
document.addEventListener('input', function (ev) {
  if (S.sheet && S.sheet.save && ev.target.closest && ev.target.closest('#layer .sheet') && !ev.target.matches('[type=search]')) S.sheet.dirty = true;
  var k = ev.target.getAttribute('data-input');
  if (k === 'ci-q') { S.ciQ = ev.target.value; var cp = ev.target.selectionStart; render(); var ce = $('#ci_q'); if (ce) { ce.focus(); try { ce.setSelectionRange(cp, cp); } catch (e) {} } }
  if (k === 'dir-q') { S.dirQ = ev.target.value; var pos = ev.target.selectionStart; render(); var el = $('#dir_q'); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } }
  if (k === 'help-q') { var hq = ev.target.value.trim().toLowerCase(), anyH = false, root = ev.target.closest('main, .sheet') || document;
    $$('.helpgrp', root).forEach(function (g) { var vis = 0; $$('.helprow', g).forEach(function (r) { var hit = !hq || hq.split(/\s+/).every(function (w) { return r.getAttribute('data-name').indexOf(w) >= 0; }); r.hidden = !hit; if (hit) vis++; }); g.hidden = !vis && !!hq && !!g.querySelector('.helprow'); if (vis) anyH = true; });
    var hn = $('.hnone', root); if (hn) hn.hidden = !hq || anyH; }
  if (k === 'gsearch') { S.srchQ = ev.target.value; S.srchMore = {}; var gr = $('#gsres'); if (gr) { gr.innerHTML = srchResults(S.srchQ); gr.scrollTop = 0; } }
  if (k === 'pick-q') { var q = ev.target.value.toLowerCase(); $$('#layer .pickrow').forEach(function (r) { r.hidden = q && r.getAttribute('data-name').indexOf(q) < 0; });
    $$('#layer .cpick-g').forEach(function (g) { var n = g.nextElementSibling, any = false; while (n && n.classList.contains('pickrow')) { if (!n.hidden) any = true; n = n.nextElementSibling; } g.hidden = !any; }); }
});
function pickFoot() {
  var sh = $('#layer .sheet'); if (!sh || !sh.querySelector('.pickfoot')) return;
  var n = $$('.picklist input:checked:not(:disabled)', sh).length;
  sh.classList.toggle('picking', n > 0);
  var b = sh.querySelector('.pf-add'); if (b) b.textContent = n ? 'Add ' + n : 'Add';
}
document.addEventListener('change', function (ev) {
  if (ev.target.closest && ev.target.closest('.pickrow')) pickFoot();
  var t = ev.target, k = t.getAttribute('data-change'); if (!k) return;
  if (k === 'dir-type') { S.dirType = t.value; render(); }
  if (k === 'mine-ev') { S.mineEv = t.value; render(); }
  if (k === 'imp-as' && S.imp) { S.imp.as = t.value; renderLayer(); }
  if (k === 'mine-done') { S.mineDone = t.checked; render(); }
  if (k === 'import-file' && t.files && t.files[0]) importFile(t.files[0]);
  if (k === 'dir-status') { S.dirStatus = t.value; render(); }
  if (k === 'dir-cat') { S.dirCat = t.value; render(); }
  if (k === 'budget-year') { S.budgetYear = +t.value; render(); }
  if (k === 'give-year') { S.giveYear = +t.value; render(); }
  if (k === 'notify-channel') { var me = myMember(), p = prefs(); p.channel = t.value; me.prefs = p; render(); DB.updateMe(org().id, { prefs: p }).catch(function (e) { toast(errMsg(e)); }); }
  if (k === 'dir-team') { S.sub.dirTeam = t.value; render(); }
  if (k === 'task-area') { S.taskArea = t.value; render(); }
  if (k === 'doc-area') { S.taskArea = t.value; render(); redrawSheet(); }
  if (k === 'restore-file') { var rf = t.files && t.files[0]; t.value = ''; if (rf) restoreFile(rf); }
  if (k === 'logo-file') { var file = t.files && t.files[0]; t.value = ''; if (file) setLogo(file); }
  if (k === 'ci-day') { S.sub.ciDay = t.value; render(); }
  if (k === 'eq-flag') {
    var r = byId('ed_event_equipment', t.getAttribute('data-id')), f = t.getAttribute('data-k'), v = Object.assign({}, r); v[f] = t.checked;
    put('ed_event_equipment', v); render(); DB.save('ed_event_equipment', v).then(function (x) { put('ed_event_equipment', x); }, function (e) { put('ed_event_equipment', r); render(); toast(errMsg(e)); });
  }
});
function toggle(t, id, field, valFn) {
  var r = byId(t, id), v = Object.assign({}, r); v[field] = valFn ? valFn(r) : !r[field];
  put(t, v); render(); buzz(); DB.save(t, v).then(function (x) { put(t, x); }, function (e) { put(t, r); render(); toast(errMsg(e)); });
}
var A = {
  'search': function () { openSearch(); },
  'update-app': function () { updateApp(); },
  'ver-all': function () { S.verAll = true; render(); },
  'push-on': function () { pushOn(); },
  undo: function () { undoNow(); },
  'install-how': function () { if (S.bip) { var e = S.bip; S.bip = null; e.prompt(); (e.userChoice || Promise.resolve({})).then(function (c) { if (c.outcome === 'accepted') { lset('ed.install.hide', '1'); render(); } }); return; } helpLoad(function () { helpGuide('install'); }); },
  'install-hide': function () { lset('ed.install.hide', '1'); render(); toast('Hidden. The steps are in Settings, Help Center.'); },
  theme: function (t) { var v = t.getAttribute('data-v'); lset('ed.theme', v === 'light' ? null : v); applyTheme(); render(); },
  'push-off': function () { pushOff(); },
  'check-ver': function () { checkVer(); },
  'help-guide': function (t, id) { helpLoad(function () { helpGuide(id); }); },
  'srch-go': function (t, id) { srchGo(t.getAttribute('data-k'), id); },
  'srch-more': function (t) { S.srchMore[t.getAttribute('data-k')] = true; var gr = $('#gsres'); if (gr) { var y = gr.scrollTop; gr.innerHTML = srchResults(S.srchQ); gr.scrollTop = y; } },
  close: closeSheet,
  // One save at a time: a second tap while the first is still going is ignored, so nothing is ever created twice.
  'type-open': function () { if (!S.sheet) return; S.sheet.typeOpen = true; if (S.sheet.reflow) S.sheet.reflow(); },
  'auth-google': function () { if (S.busy) return; S.authMsg = ''; S.busy = true; render(); DB.signInGoogle().catch(function (e) { S.busy = false; S.authMsg = errMsg(e); render(); }); },
  'bible-fill': function () {
    var ref = $('#layer [name="title"]'), body = $('#layer [name="body"]'), tr = $('#bt_tr').value;
    S.sheet.err = ''; refreshSheetErr();
    busy(bibleFetch(ref.value, tr), '').then(function (v) { ref.value = v.ref + ' (' + v.abbr + ')'; body.value = v.text; }).catch(function (e) { sheetErr(e.message); });
  },
  'cal-open': function () { S.calStatus = ''; calSheet(); },
  'cal-on': function () { busy(DB.save('ed_cal', { org_id: org().id, user_id: S.user.id, refs: myRefs(), names: myNames(), base_url: location.origin + location.pathname }), 'Calendar link is on').then(function (r) { put('ed_cal', r); S.calStatus = ''; calSheet(); render(); }).catch(function () {}); },
  'cal-reset': function () { var c = calRow(); ask('Make a new calendar link?', 'Reset Link', function () { return DB.remove('ed_cal', c.id).then(function () { drop('ed_cal', c.id); return DB.save('ed_cal', { org_id: org().id, user_id: S.user.id, refs: myRefs(), names: myNames(), base_url: location.origin + location.pathname }); }).then(function (r) { put('ed_cal', r); toast('New link made. Subscribe again with it.'); S.calStatus = ''; calSheet(); render(); }); }, 'The old link stops working right away, so any calendar using it stops updating. Then add the new one to your calendar.'); },
  'cal-off': function () { var c = calRow(); ask('Turn off your calendar link?', 'Turn Off', function () { return remove('ed_cal', c.id, 'Calendar link turned off').then(function () { render(); }); }, 'Calendars using it stop updating. You can turn it on again anytime.'); },
  'cal-file': function () {
    var evs = events().filter(function (e) { return (e.ends_on || e.starts_on || '0') >= addDays(TODAY, -30); });
    var blob = new Blob([icsBuild(org().name + ' · Table & Task', evs, calMine())], { type: 'text/calendar' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = (org().name || 'events').replace(/[^A-Za-z0-9]+/g, '-').toLowerCase() + '-calendar.ics'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('Calendar file downloaded. Open it to add the events.');
  },
  'rec-edit': function () { if (!S.sheet) return; S.sheet.viewMode = false; redrawSheet(); var el = $('#layer .sheet'); if (el) el.scrollTop = 0; },
  'sheet-save': function () {
    var bad = badMoney() || badContact($('#layer .sheet')); if (bad) { sheetErr(bad); return; }
    var sh = S.sheet; if (!sh || !sh.save || sh.saving || S.busy) return;
    var p = sh.save(); if (!p || !p.then) return;
    var mark = function (on) { $$('#layer .sheet [data-a="sheet-save"]').forEach(function (b) { b.disabled = on; b.classList.toggle('saving', on); }); };
    sh.saving = true; mark(true);
    var done = function () { sh.saving = false; if (S.sheet === sh) mark(false); };
    p.then(done, done);
  },
  'sheet-del': function () { if (S.sheet && S.sheet.del) S.sheet.del(); },
  nav: function (t) { var v = t.getAttribute('data-v'); S.mtg = null; if (v === 'ministry') goMinistry(); else { S.tab = v; if (v === 'directory') { S.dirTab = 'contacts'; S.dirQ = ''; S.dirCat = ''; } } if (S.ev) { closeEvent(); return; } render(); window.scrollTo(0, 0); },
  'auth-via': function (t) { S.authVia = t.getAttribute('data-v'); S.authMsg = ''; S.otpPhone = ''; render(); },
  'otp-change': function () { S.otpPhone = ''; S.authMsg = ''; render(); },
  'otp-resend': function () { var ph = S.otpPhone; S.authMsg = ''; DB.sendCode(ph).then(function () { toast('Code sent again'); }, function (e) { S.authMsg = otpErr(e); render(); }); },
  'auth-mode': function (t) { var e = $('#a_email'), w = $('#a_pw'), keep = [e && e.value, w && w.value, w && w.type]; S.authMode = t.getAttribute('data-v'); S.authMsg = ''; render(); e = $('#a_email'); w = $('#a_pw'); if (e && keep[0]) e.value = keep[0]; if (w && keep[1]) { w.value = keep[1]; if (keep[2] === 'text') { var sb = w.parentNode.querySelector('[data-a="pw-show"]'); if (sb) A['pw-show'](sb); } } },
  'try-demo': function () { lset('ed.mode', 'demo'); location.reload(); },
  'leave-demo': function () { lset('ed.mode', null); location.href = location.pathname; },
  'reset-demo': function () { ask('Put the demo back to its starting data?', 'Reset Demo', function () { DB.reset(); S.ev = null; S.tab = 'home'; return loadAll().then(function () { render(); toast('Demo reset'); }); }); },
  signout: function () { try { localStorage.removeItem(snapKey()); localStorage.removeItem('ed.snap.last'); } catch (e) {} DB.signOut().catch(function () {}).then(function () { if (DB.mode === 'demo') { lset('ed.mode', null); location.href = location.pathname; return; } S.user = null; S.acct = null; S.db = {}; S.ev = null; render(); }); },
  // directory
  'gift-new': function () { closeSheet(); recordGift(); },
  'gift-edit': function (t, id) { var r = byId('ed_gifts', id); if (r) editRow('ed_gifts', r, [{ k: 'service', label: 'What Is It For', auto: true }].concat(F.offering.slice(1)), { title: 'Edit Offering', delMsg: 'Delete this offering?', prep: function (v) { v.on_date = v.on_date || null; return v; } }); },
  'give-qr': function () { var u = webUrl(org().giving_link); openSheet(function () { return '<h3>Give Online</h3><p class="lead">Point a phone camera at this code to open your giving page.</p><div class="qrbig-sheet">' + qrSvg(u) + '</div><div class="urlbox">' + esc(u) + '</div><div class="acts"><button class="btn ghost" data-a="copy" data-v="' + esc(u) + '">Copy Link</button><span class="grow"></span><button class="btn plain" data-a="close">Done</button></div>'; }); },
  'tour': function () { helpTour(); },
  'todo-new': function () { closeSheet(); editTodo(null); },
  'todo-edit': function (t, id) { var r = byId('ed_todos', id); if (r) editTodo(r); },
  'todo-all': function () { S.todoAll = true; render(); },
  'toggle-todo': function (t, id) { var r = byId('ed_todos', id); if (!r) return; var v = Object.assign({}, r, { done: !r.done, done_at: r.done ? null : new Date().toISOString() }); put('ed_todos', v); render(); buzz(); DB.save('ed_todos', v).then(function (x) { put('ed_todos', x); }, function (e) { put('ed_todos', r); render(); toast(errMsg(e)); }); },
  'min-tab': function (t) { S.mtg = null; goMinistry(t.getAttribute('data-v')); render(); window.scrollTo(0, 0); },
  'dir-tile': function (t) { S.dirType = t.getAttribute('data-v') || ''; render(); },
  'dir-dups': function () { S.dirType = 'dup'; S.dirQ = ''; render(); },
  'dir-tab': function (t) { S.dirTab = t.getAttribute('data-v'); S.dirQ = ''; S.dirCat = ''; render(); },
  'contact-new': function (t, id) { if (id) { newContact(id); return; } openSheet(function () {
    return '<h3>Add Contact</h3><p class="lead">What kind of contact is this?</p><div class="list">' + PTYPES.map(function (c) { return row({ act: 'contact-type', id: c[0], lead: '<span class="avatar ic tone-' + c[4] + '">' + (IC[c[5]] || IC.user) + '</span>', title: esc(c[2]), sub: esc(c[3]) }); }).join('') + '</div><div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Cancel</button></div>'; }); },
  'contact-type': function (t, id) { newContact(id); },
  'dir-open': function (t, id) { openDirRecord(t.getAttribute('data-t'), id); },
  'dir-add': function (t, id) { closeSheet(); editDir(id, null); },
  'quick-add': function () { openSheet(function () {
    var opts = [['new-event', '', 'Event', 'A revival, outreach, service or meeting to plan', IC.cal], ['contact-new', '', 'Contact', 'A team member, speaker, volunteer, guest or vendor', IC.user], ['todo-new', '', 'To-Do', 'Something to get done that isn’t part of an event', IC.check], ['gift-new', '', 'Offering', 'Record an offering for an event or for the ministry', IC.dollar], ['dir-add', 'ed_equipment', 'Equipment', 'Something the ministry owns', IC.box], ['dir-add', 'ed_budget', 'Budget Line', 'Money you plan to spend this year', IC.list]].concat(window.isBoard && isBoard() ? [['mtg-new', '', 'Board Meeting', 'Schedule a meeting with a standard agenda', IC.board || IC.book]] : []);
    return '<h3>Add</h3><p class="lead">What would you like to add?</p><div class="list">' + opts.map(function (o) { return row({ act: o[0], id: o[1] || 'x', lead: '<span class="avatar ic tone-red">' + o[4] + '</span>', title: o[2], sub: o[3] }); }).join('') + '</div><div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Cancel</button></div>'; }); },
  'dir-edit': function (t, id) { var tb = t.getAttribute('data-t'); editDir(tb, byId(tb, id)); },
  // events
  'new-event': function () { newEventWizard(); },
  'sess-add': function () { sessRead(); var v = S.sess, last = v[v.length - 1], d = $('#layer [name="starts_on"]'); v.push({ id: uuid(), title: '', on_date: (last && last.on_date) || (d && d.value) || '', start: '', end: '' }); $('#sess_box').innerHTML = sessBox(); var n = $$('#sess_box [data-sess="title"]'); if (n.length) n[n.length - 1].focus(); },
  'sess-del': function (t, id) { sessRead(); S.sess.splice(+id, 1); $('#sess_box').innerHTML = sessBox(); },
  'wiz-next': function () { wizMove(1); },
  'wiz-back': function () { wizMove(-1); },
  'wiz-yn': function (t, id) { wizKeep(); S.wiz.v.needs[id] = t.getAttribute('data-v') === '1'; S.wiz.err = ''; S.sheet.err = ''; redrawSheet(); },
  'wiz-preset': function (t) { wizKeep(); var p = PRESETS[t.getAttribute('data-v')]; WIZ_NEEDS.forEach(function (n) { S.wiz.v.needs[n[0]] = p.on.indexOf(n[0]) >= 0; }); S.wiz.err = ''; S.sheet.err = ''; redrawSheet(); },
  'wiz-go': function (t) { wizKeep(); S.wiz.step = +t.getAttribute('data-v'); S.wiz.err = ''; S.sheet.err = ''; redrawSheet(); },
  'set-goal': function () { editRow('ed_events', S.ev, [{ k: 'volunteer_goal', label: 'How Many Volunteers Do You Need?', type: 'int', auto: true, hint: 'Counts everyone on the volunteer team plus everyone who signs up for a spot.' }], { title: 'Volunteer Goal', del: false, prep: function (v) { v.volunteer_goal = Math.max(0, Math.min(10000, v.volunteer_goal || 0)); return v; }, after: function (r) { S.ev = r; } }); },
  'open-event': function (t, id) { closeSheet(); openEvent(id); },
  'close-event': function () { closeEvent(); },
  'home-jump': function (t) { var el = document.getElementById('home-' + t.getAttribute('data-v')); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  'ev-tab': function (t, id) { goArea(id || t.getAttribute('data-v')); render(); window.scrollTo(0, 0); if (S.evTab === 'people') refreshEvent(); },
  'sub-tab': function (t) { var k = t.getAttribute('data-k'), side = !!t.closest('.bottomnav'); S.sub[k] = t.getAttribute('data-v'); if (side && S.ev && k.indexOf('area_') === 0) S.evTab = k.slice(5); render(); if (side) { window.scrollTo(0, 0); if (S.evTab === 'people') refreshEvent(); } },
  'cal-day': function (t) { S.calDay = t.getAttribute('data-v'); render(); },
  'event-menu': eventMenu,
  'ev-plus': function () {
    var bs = $$('.ws main .addb'); if (!bs.length) return; if (bs.length === 1) { bs[0].click(); return; }
    openSheet(function () { return '<h3>Add</h3><p class="lead">What would you like to add?</p><div class="list">' + bs.map(function (b, i) { return row({ act: 'ev-plus-go', id: String(i), lead: '<span class="avatar ic tone-red">' + IC.plus + '</span>', title: b.getAttribute('data-pl') || b.textContent.trim() }); }).join('') + '</div><div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Cancel</button></div>'; });
  },
  'ev-plus-go': function (t, id) { closeSheet(); var b = $$('.ws main .addb')[+id]; if (b) b.click(); },
  'edit-event': function () { closeSheet(); editEvent(S.ev); },
  'renew-event': function () { closeSheet(); renewEvent(); },
  'copy-event': function () { closeSheet(); copyEvent(); },
  popout: function () { closeSheet(); window.open(location.pathname + location.search + '#/w/' + S.ev.id, '_blank', 'noopener'); },
  'delete-event': function () { var e = S.ev; ask('Delete “' + e.title + '” and everything in it?', 'Delete Event', function () { return remove('ed_events', e.id, 'Event deleted').then(closeEvent); }, 'This can’t be undone. The Directory is not affected.'); },
  preset: function (t) { var p = PRESETS[t.getAttribute('data-v')]; $$('#layer [name="sections"]').forEach(function (x) { x.checked = p.on.indexOf(x.value) >= 0; }); },
  // assignments
  'pick-people': function (t, id) { pick('ed_people', id); },
  pick: function (t, id) { pick(id); },
  'pick-clear': function () { $$('#layer .picklist input:checked:not(:disabled)').forEach(function (x) { x.checked = false; }); pickFoot(); },
  'pick-new': function (t, team) {
    var tb = t.getAttribute('data-t');
    S.newGroups = tb === 'ed_people' ? [{ leader: 'Team Member', team: 'Team Member', speaker: 'Speaker', worship: 'Worship', volunteer: 'Volunteer' }[team] || 'Team Member'] : null;
    editDir(tb, null, function (r) { DB.save(assignTable(tb), assignRow(tb, r.id, team || null, '')).then(function (x) { put(assignTable(tb), x); render(); toast('Saved to Contacts and added to this event'); }); });
    S.newGroups = null;
  },
  'edit-assign': function (t, id) { editAssign('ed_event_people', byId('ed_event_people', id)); },
  'edit-assign-v': function (t, id) { editAssign('ed_event_vendors', byId('ed_event_vendors', id)); },
  'edit-assign-c': function (t, id) { editAssign('ed_event_contacts', byId('ed_event_contacts', id)); },
  'edit-assign-e': function (t, id) { editAssign('ed_event_equipment', byId('ed_event_equipment', id)); },
  'eq-qty': function (t, id) {
    var r = byId('ed_event_equipment', id), g = byId('ed_equipment', r.equipment_id) || {}, q = num(r.quantity) + num(t.getAttribute('data-d'));
    if (q < 1) { ask('Take ' + g.name + ' off the list?', 'Remove', function () { return remove('ed_event_equipment', id, 'Removed').then(render); }); return; }
    if (q > num(g.quantity)) { toast('The ministry owns ' + num(g.quantity)); return; }
    toggle('ed_event_equipment', id, 'quantity', function () { return q; });
  },
  // plan
  'add-sched': function () { editRow('ed_schedule', null, F.schedule, { title: 'Add To Schedule', base: { event_id: S.ev.id, on_date: S.calDay } , prep: function (v) { if (!v.on_date) return 'Pick a date.'; return v; }, after: function (r) { S.calDay = r.on_date; } }); },
  'edit-sched': function (t, id) { editRow('ed_schedule', byId('ed_schedule', id), F.schedule, { title: 'Edit Schedule Item', prep: function (v) { if (!v.on_date) return 'Pick a date.'; return v; } }); },
  'add-task': function () { var ar = S.taskArea && S.taskArea !== '-' ? S.taskArea : ''; editRow('ed_tasks', null, F.task, { title: 'Add Task', base: { event_id: S.ev.id, phase: 'planning', area: ar, done: false, needed: 1, assignee_refs: [], owner_typed: '', sort: evRows('ed_tasks').length }, prep: taskPrep }); },
  'doc-by': function (t) { S.sub.taskby = t.getAttribute('data-v'); redrawSheet(); },
  'edit-task': function (t, id) { var r = byId('ed_tasks', id); if (!r) return; var n = refNames(r.assignee_refs); editRow('ed_tasks', Object.assign({}, r, { owner_typed: splitNames(r.owner).filter(function (x) { return n.indexOf(x) < 0; }).join(', ') }), F.task, { title: 'Edit Task', prep: taskPrep, top: function (b) { return b.task_owner ? '<p class="small muted tby">Created by ' + esc(b.task_owner) + (b.created_at ? ' on ' + esc(fmtDay(String(b.created_at).slice(0, 10), { month: 'short', day: 'numeric', year: 'numeric' })) : '') + '</p>' : ''; } }); },
  'toggle-task': function (t, id) { toggle('ed_tasks', id, 'done'); },
  'add-prayer': function (t, id) { editPrayer(id, null); },
  'edit-prayer': function (t, id) { var p = byId('ed_prayer', id); if (p) editPrayer(p.kind, p); },
  'open-prayer': function (t, id) { var p = byId('ed_prayer', id); if (!p) return; closeSheet(); openEvent(p.event_id); S.evTab = 'prayer'; S.sub.area_prayer = p.kind; render(); },
  'edit-heart': function () { editRow('ed_events', S.ev, HEART_FIELDS.map(function (f, i) { return Object.assign({}, f, { auto: i === 0 }); }), { title: 'The Heart Of This Event', sub: 'A theme and purpose for your team. Add scripture and declarations under Prayer.', del: false, required: 'id', after: function (r) { S.ev = r; } }); },
  'mine-tab': function (t) { S.mineTab = t.getAttribute('data-v'); render(); },
  'my-task': function (t, id) { var x = byId('ed_tasks', id); if (!x) return; openEvent(x.event_id); goArea('tasks'); render(); A['edit-task'](t, id); },
  'pick-me': function () { pickMe(); },
  reminders: function () { remindersSheet(); },
  'rem-sent': function (t, id) { lset('ed.rem.' + id, '1'); setTimeout(function () { if (S.sheet) redrawSheet(); render(); }, 300); },
  'rem-all': function (t, id) { id.split('|').forEach(function (k) { lset('ed.rem.' + k, '1'); }); setTimeout(function () { if (S.sheet) redrawSheet(); render(); }, 300); },
  'add-agenda': function () { var d = agendaDay(S.ev), rows = agendaRows(S.ev, d); editRow('ed_agenda', null, agendaFields, { title: 'Add Segment', base: { event_id: S.ev.id, on_date: d || null, done: false, leader_ref: '', sort: rows.length ? Math.max.apply(null, rows.map(function (r) { return num(r.sort); })) + 1 : 0 } }); },
  'ag-day': function (t) { S.sub.agDay = { ev: S.ev.id, d: t.getAttribute('data-v') }; render(); },
  'ag-copy': function (t) {
    var v = t.getAttribute('data-v'), to = agendaDay(S.ev), from = agendaRows(S.ev, v);
    busy(Promise.all(from.map(function (a) { return DB.save('ed_agenda', { id: uuid(), event_id: a.event_id, on_date: to, title: a.title, leader: a.leader, leader_ref: a.leader_ref || '', start_time: a.start_time || null, minutes: a.minutes, done: false, notes: '', sort: a.sort }); })), 'Agenda Copied').then(function (rows) { rows.forEach(function (r) { put('ed_agenda', r); }); render(); }).catch(function () {});
  },
  'edit-agenda': function (t, id) { editRow('ed_agenda', byId('ed_agenda', id), agendaFields, { title: 'Edit Segment' }); },
  'toggle-agenda': function (t, id) { toggle('ed_agenda', id, 'done'); },
  'edit-debrief': function () { var f = [{ k: 'debrief', label: 'What Worked, What Didn’t, What To Change', type: 'textarea', auto: true, ph: 'Start setup an hour earlier. Order more water. The greeter team was great.' }]; editRow('ed_events', S.ev, f, { title: 'Notes For Next Year', del: false, after: function (r) { S.ev = r; } }); },
  'edit-notes': function () { var f = [{ k: 'notes', label: 'Notes, Decisions And Next Steps', type: 'textarea', auto: true }]; editRow('ed_events', S.ev, f, { title: 'Meeting Notes', del: false, required: 'notes', after: function (r) { S.ev = r; } }); },
  'add-setlist': function () { editRow('ed_setlists', null, F.setlist, { title: 'Add Set List', base: { event_id: S.ev.id, on_date: S.ev.starts_on } }); },
  'edit-setlist': function (t, id) { editRow('ed_setlists', byId('ed_setlists', id), F.setlist, { title: 'Edit Set List' }); },
  // sign-ups
  'add-item': function (t, kind) { editRow('ed_items', null, itemFields(kind), { title: kind === 'meal' ? 'Add Meal' : kind === 'attend' ? 'Add A Service' : 'Add A Shift', base: { event_id: S.ev.id, kind: kind, needed: kind === 'attend' ? 200 : 1, on_date: S.ev.starts_on, sort: evRows('ed_items').length }, prep: function (v) { v.needed = Math.max(1, Math.min(5000, v.needed || 1)); if (v.kind === 'serve' && (v.start_time || v.end_time)) v.time_label = timeRange(v.start_time, v.end_time); return v; } }); },
  'edit-item': function (t, id) { var it = byId('ed_items', id); editRow('ed_items', it, itemFields(it.kind), { title: it.kind === 'meal' ? 'Edit Meal' : it.kind === 'attend' ? 'Edit Service' : 'Edit Shift', prep: function (v) { if (v.kind === 'serve' && (v.start_time || v.end_time)) v.time_label = timeRange(v.start_time, v.end_time); v.needed = Math.max(1, Math.min(5000, v.needed || 1)); return v; }, delMsg: 'Delete this spot?', delSub: signups(id).length ? 'The ' + plural(signups(id).length, 'person', 'people') + ' signed up will be removed too.' : '' }); },
  'add-signup': function (t, id) { var it = byId('ed_items', id); editRow('ed_signups', null, suFields(it), { title: it.kind === 'attend' ? 'Add An RSVP' : it.kind === 'meal' ? 'Add A Dish' : 'Add A Volunteer', sub: it.title + (it.on_date ? ' · ' + fmtDay(it.on_date) : ''), base: { event_id: S.ev.id, item_id: id, checked_in_at: null, note: '', party: 1 }, prep: function (v) { v.party = Math.max(1, Math.min(50, v.party || 1)); return v; }, saveLabel: 'Add' }); },
  'del-signup': function (t, id) { var s = byId('ed_signups', id); ask('Remove ' + s.name + ' from this spot?', 'Remove', function () { return remove('ed_signups', id, 'Removed').then(render); }); },
  'edit-signup': function (t, id) { var s = byId('ed_signups', id), it = s && byId('ed_items', s.item_id); if (!it) return; editRow('ed_signups', s, suFields(it), { title: it.kind === 'attend' ? 'RSVP' : 'Sign-Up', sub: it.title, del: false, view: true }); },
  'pay-signup': function (t, id) { toggle('ed_signups', id, 'paid'); },
  'checkin-ask': function (t, id) { checkinAsk(id); },
  walkup: function () { walkupSheet(); },
  'ci-step': function (t) { var el = $('#ci_party'); if (el) el.value = Math.max(1, Math.min(50, (parseInt(el.value, 10) || 1) + (+t.getAttribute('data-v')))); },
  checkin: function (t, id) { toggle('ed_signups', id, 'checked_in_at', function (r) { return r.checked_in_at ? null : new Date().toISOString(); }); },
  'vols-to-dir': function (t, kind) {
    kind = kind === 'attend' ? 'attend' : 'serve';
    var grp = kind === 'attend' ? 'Guest' : 'Volunteer';
    var serve = evRows('ed_items').filter(function (i) { return i.kind === kind; }).map(function (i) { return i.id; }), seen = {}, adds = [];
    evRows('ed_signups').filter(function (s) { return serve.indexOf(s.item_id) >= 0; }).forEach(function (s) {
      // already a contact (same phone, email or name), or the same person signed up twice: don't add again
      var keys = [digits(s.phone).slice(-10), String(s.email || '').trim().toLowerCase(), s.name.trim().toLowerCase()].filter(function (k) { return k && k.length >= 3; });
      if (personForSignup(s) || keys.some(function (k) { return seen[k]; })) return;
      keys.forEach(function (k) { seen[k] = 1; });
      adds.push({ org_id: org().id, name: s.name, title: kind === 'attend' ? '' : 'Volunteer', groups: [grp], status: 'current', phone: s.phone, email: s.email, address: '', notes: 'Signed up for ' + S.ev.title, consent_email: s.consent && s.email ? 'yes' : 'unasked', consent_text: s.consent && s.phone ? 'yes' : 'unasked' });
    });
    if (!adds.length) { toast('Everyone is already in Contacts'); return; }
    busy(Promise.all(adds.map(function (r) { return DB.save('ed_people', r); }))).then(function (rows) { rows.forEach(function (r) { put('ed_people', r); }); toast(plural(rows.length, kind === 'attend' ? 'guest' : 'volunteer') + ' saved to Contacts'); render(); }).catch(function () {});
  },
  // money
  'add-offering': function () { editRow('ed_offerings', null, F.offering, { title: 'Record Offering', base: { event_id: S.ev.id, on_date: S.ev.starts_on && S.ev.starts_on <= TODAY ? TODAY : S.ev.starts_on, deposited: false } }); },
  'edit-offering': function (t, id) { editRow('ed_offerings', byId('ed_offerings', id), F.offering, { title: 'Edit Offering' }); },
  'add-expense': function () { editRow('ed_expenses', null, F.expense, { title: 'Add Expense', base: { event_id: S.ev.id, pay_status: 'Not Paid' } }); },
  'edit-expense': function (t, id) { editRow('ed_expenses', byId('ed_expenses', id), F.expense, { title: 'Edit Expense' }); },
  // follow-up
  'add-card': function () { editRow('ed_cards', null, F.card, { title: 'Add A Connection Card', base: { event_id: S.ev.id, status: 'new', responses: [] } }); },
  'edit-card': function (t, id) { var c = byId('ed_cards', id); editRow('ed_cards', c, F.card, { title: 'Connection Card', top: function () { return actions(c); }, delMsg: 'Delete this card?' }); },
  'csv-cards': function () { download(S.ev.slug + '-connection-cards.csv', csv([['Name', 'Phone', 'Email', 'Responses', 'Prayer Request', 'Status', 'Follow-Up By', 'Notes', 'Date']].concat(evRows('ed_cards').map(function (c) { return [c.name, c.phone, c.email, (c.responses || []).join('; '), c.prayer, c.status, c.follow_up_by, c.notes, String(c.created_at || '').slice(0, 10)]; })))); },
  'csv-signups': function (t, kind) {
    var rows = [['Date', 'Spot', 'Name', 'Phone', 'Email', 'Note', 'Checked In', 'Party', 'Okay To Contact', 'Fee', 'Paid']];
    evRows('ed_items').filter(function (i) { return i.kind === kind; }).forEach(function (i) { signups(i.id).forEach(function (s) { rows.push([i.on_date, i.title, s.name, s.phone, s.email, s.note, s.checked_in_at ? 'Yes' : '', s.party || 1, s.consent ? 'Yes' : '', num(i.fee) > 0 ? num(i.fee) * (s.party || 1) : '', num(i.fee) > 0 ? (s.paid ? 'Yes' : 'No') : '']); }); });
    download(S.ev.slug + (kind === 'meal' ? '-food' : kind === 'attend' ? '-attending' : '-volunteers') + '.csv', csv(rows));
  },
  // share + public
  copy: function (t) { copyText(t.getAttribute('data-v')); },
  'open-pub': function (t, id) { closeSheet(); openPub(id, S.ev.slug); },
  'show-qr': function (t, id) { showQr(id); },
  doc: function (t, id) { openDoc(id); },
  'slot-open': function (t, id) { S.openSlots = S.openSlots || {}; S.openSlots[id] = !S.openSlots[id]; render(); },
  'ci-again': function () { S.ciDone = null; S.cardErr = ''; render(); },
  'pub-go': function (t, id) { openPub(id, S.pubSlug); },
  'leave-pub': function () { S.ciDone = null; if (/^#\/(e|c|v|r|k|t)\//.test(location.hash)) { try { history.pushState(null, '', location.pathname + location.search); } catch (e) {} } S.pubMode = ''; S.pub = null; S.cardDone = false; if (!S.user && !window.ED_DEMO) boot(); else if (S.pubFromEv && byId('ed_events', S.pubFromEv)) { var back = S.pubFromEv, tab = S.evTab, sub = S.sub; S.pubFromEv = null; openEvent(back); S.evTab = tab; S.sub = sub; render(); } else render(); },
  'out-copy': function (t, id) { copyText(outOf(t.getAttribute('data-v'), id).text, 'Copied. Paste it into a text or email.'); },
  'out-share': function (t, id) { var x = outOf(t.getAttribute('data-v'), id); try { navigator.share({ title: x.title, text: x.text }).catch(function () {}); } catch (er) { copyText(x.text, 'Copied'); } },
  'out-print': function (t, id) { if (window.ED_DEMO) { toast('Printing works in the app, not in this demo'); return; } if (t.getAttribute('data-v') === 'qr') A['print-qr'](t, id); else printHtml(outOf(t.getAttribute('data-v'), id).html); },
  'print-qr': function (t, id) {
    var d = document.createElement('div'); d.className = 'printonly';
    d.innerHTML = posterHtml(SHARE[id] ? id : 'v');
    document.body.appendChild(d); window.print(); setTimeout(function () { d.remove(); }, 800);
  },
  'pub-sign': function (t, id) {
    var it = S.pub.items.find(function (x) { return x.id === id; });
    var f = suFields(it, true), pre = {};
    try { pre = Object.assign({}, JSON.parse(lget('ed.guest') || '{}'), S.guest || {}); } catch (e) {}
    pre = { name: pre.name || '', phone: pre.phone || '', email: pre.email || '' };
    openSheet(function () { return '<h3>' + (it.kind === 'attend' ? 'RSVP' : 'Sign Up') + '</h3><p class="lead">' + esc(it.title + (it.on_date ? ' · ' + fmtLong(it.on_date) : '') + (it.time_label ? ' · ' + it.time_label : '')) + '</p>' + (feeLine(it) ? '<p class="feenote">' + esc(feeLine(it)) + '</p>' : '') + formBody(f, pre) + '<p class="small muted">Add a phone or email so the team can reach you' + (it.kind === 'attend' ? '. ' : ' and send you a reminder the day before. ') + (it.kind === 'attend' ? 'Your name is not shown to others.' : 'Only your first name is shown to others.') + '</p>' + sheetFoot(false, 'Sign Me Up'); },
      function () {
        var v = readForm(f, {});
        return busy(DB.rpc('ed_sign', { p_slug: S.pubSlug, p_item: id, p_name: v.name, p_phone: v.phone, p_email: v.email, p_note: v.note, p_party: it.kind === 'attend' ? Math.max(1, Math.min(50, v.party || 1)) : 1, p_consent: !!v.consent, p_answer: it.kind === 'attend' ? (v.answer || 'yes') : 'yes' })).then(function (tok) {
          lset('ed.guest', JSON.stringify({ name: v.name, phone: v.phone, email: v.email }));
          lset('ed.tok.' + S.pubSlug, JSON.stringify(S.mine.map(function (m) { return m.token; }).concat([tok]))); closeSheet(); toast(it.kind === 'attend' && v.answer === 'no' ? 'Thanks for letting us know.' : it.kind === 'attend' && v.answer === 'maybe' ? 'Got it. We hope you can make it!' : it.kind === 'attend' ? (feeLine(it, v.party) ? 'You’re on the list. ' + feeLine(it, v.party) : 'You’re on the list. See you there!') : 'You’re signed up. Thank you!'); return loadPublic();
        });
      });
  },
  'pub-unsign': function (t, tok) { ask('Cancel this sign-up?', 'Cancel Sign-Up', function () { return DB.rpc('ed_unsign', { p_token: tok }).then(function () { lset('ed.tok.' + S.pubSlug, JSON.stringify(S.mine.map(function (m) { return m.token; }).filter(function (x) { return x !== tok; }))); toast('Cancelled'); return loadPublic(); }, function (e) { toast(errMsg(e)); }); }); },
  'card-again': function () { S.cardDone = false; render(); },
  'tm-open': function (t, id) { tmSheet(id); },
  'tm-set': function (t, id) { var a = String(id).split(':'); tmSet(a[0], a[1]); },
  'tm-del': function (t, id) { var x = byId('ed_testimonies', id); if (!x) return; ask('Delete this testimony?', 'Delete', function () { return DB.remove('ed_testimonies', id).then(function () { drop('ed_testimonies', id); closeSheet(); render(); }); }); },
  // account
  'merge-people': function (t, id) { var p = id.split('|'); closeSheet(); mergePeople(p[0], p[1]); },
  'plan-up': function () { planUp(); }, 'plan-cancel': function () { planCancel(); },
  invite: function () { if (!canAdmin()) { toast('Only the owner or an admin can invite people'); return; } inviteSheet(); },
  'cancel-invite': function (t, id) { DB.cancelInvite(id).then(function () { S.acct.invites = S.acct.invites.filter(function (i) { return i.code !== id; }); render(); }); },
  'member-role': function (t, id) {
    var m = S.acct.members.find(function (x) { return x.user_id === id; }); if (!m) return;
    var owner = S.acct.role === 'owner', self = id === S.user.id, c = memContact(m), nm = memName(m);
    var canLevel = owner && m.role !== 'owner', canRemove = !self && m.role !== 'owner' && (owner || m.role === 'member');
    openSheet(function () {
      return '<h3>' + esc(nm) + '</h3><p class="lead">' + (m.role === 'owner' ? 'Owner. The owner cannot be removed or changed by anyone else.' : canLevel ? 'Their contact and access level.' : 'Their contact.') + '</p><div class="list">' +
        (c ? row({ act: 'member-contact', id: c.r.id, lead: avatar(c.name), title: 'Open Contact', sub: esc([c.email, fmtPhone(c.phone)].filter(Boolean).join(' · ') || 'Name, email, phone and notes live here') }) : self ? row({ act: 'pick-me', id: 'x', lead: '<span class="avatar ic tone-slate">' + IC.user + '</span>', title: 'Pick Your Contact', sub: 'Link this login to your record in People.' }) : row({ lead: '<span class="avatar ic tone-slate">' + IC.user + '</span>', title: 'No Contact Linked Yet', sub: 'It links on its own the next time they open the app.' })) +
        (canLevel ? [['admin', 'Admin', LEVELS[1][1]], ['member', 'Team', LEVELS[3][1]]].map(function (o) { return row({ act: 'member-set', id: id + '|' + o[0], lead: '<span class="avatar ic tone-' + (m.role === o[0] ? 'red' : 'slate') + '">' + (m.role === o[0] ? IC.check : IC.user) + '</span>', title: o[1] + (m.role === o[0] ? ' <span class="muted small">(Now)</span>' : ''), sub: o[2] }); }).join('') : '') +
        (canRemove ? row({ act: 'remove-member', id: id, lead: '<span class="avatar ic tone-slate">' + IC.close + '</span>', title: '<span class="danger">Remove From The Ministry</span>', sub: 'This login can no longer open your workspace. Their contact stays in People.' }) : '') +
        '</div>' + (canLevel ? '<p class="small muted">To put this person on the board, link their login to a board seat under Ministry, Board.</p>' : '') + '<div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Close</button></div>';
    });
  },
  'member-contact': function (t, id) { closeSheet(); var el = document.createElement('i'); el.setAttribute('data-t', 'ed_people'); A['dir-open'](el, id); },
  'member-set': function (t, id) {
    var p = id.split('|'), m = S.acct.members.find(function (x) { return x.user_id === p[0]; }); closeSheet(); if (!m || m.role === p[1]) return;
    busy(DB.rpc('ed_set_role', { oid: org().id, uid: p[0], p_role: p[1] }), p[1] === 'admin' ? 'Now an admin' : 'Now a team login').then(function () { m.role = p[1]; render(); }, function (e) { toast(/ed_set_role|schema cache|not find/i.test(String(e && e.message)) ? 'Run schema.sql again first. Admin is new in this version.' : errMsg(e)); });
  },
  'remove-member': function (t, id) { closeSheet(); var m = S.acct.members.find(function (x) { return x.user_id === id; }); ask('Remove ' + (m.name || m.email) + ' from the ministry?', 'Remove', function () { return busy(DB.rpc('ed_remove_member', { oid: org().id, uid: id }), 'Removed').then(function () { S.acct.members = S.acct.members.filter(function (x) { return x.user_id !== id; }); render(); }); }); },
  'delete-account': function () {
    if (DB.mode !== 'cloud') { toast('The demo has no account to delete'); return; }
    var owner = S.acct.role === 'owner', alone = (S.acct.members || []).length <= 1;
    if (owner && !alone) { ask('Remove the other logins first', 'OK', function () {}, 'You are the owner. Remove the other people in Team And Access, then delete your account. The ministry and everything in it is deleted with the last login.'); return; }
    confirmSheet('Please Confirm: Delete Your Account', 'This is the last step. Tap Delete My Account only if you are sure.',
      alone ? ['Your login is removed for good.', org().name + ' and everything in it is deleted too, because you are the only login.', 'This cannot be undone.'] : ['Your login is removed from ' + org().name + ' for good.', 'The ministry’s events and people stay for the others.', 'This cannot be undone.'],
      'Delete My Account', function () {
        return busy(DB.rpc('ed_delete_account', {}), '').then(function () { try { localStorage.removeItem(snapKey()); localStorage.removeItem('ed.snap.last'); } catch (e) {} return DB.signOut().catch(function () {}); })
          .then(function () { S.user = null; S.acct = null; S.db = {}; S.ev = null; S.authMsg = 'Your account was deleted.'; render(); });
      });
  },
  'leave-org': function () {
    if (S.acct.role === 'owner') { toast('The owner cannot leave. See Delete My Account.'); return; }
    if (DB.mode !== 'cloud') { toast('The demo has no ministry to leave'); return; }
    confirmSheet('Please Confirm: Leave ' + org().name, 'This is the last step. Tap Leave Ministry only if you are sure.',
      ['You lose access to its events, people, money and prayer requests right away.', 'Nothing is deleted. Your work stays for the rest of the team.', 'To come back you need a new invite from the owner or an admin.'],
      'Leave Ministry', function () { return busy(DB.rpc('ed_remove_member', { oid: org().id, uid: S.user.id })).then(function () { try { localStorage.removeItem(snapKey()); localStorage.removeItem('ed.snap.last'); } catch (e) {} S.acct = null; S.db = {}; S.ev = null; render(); }); });
  },
  'open-settings': function (t) { if (S.tab !== 'settings') S.prevTab = S.tab; S.tab = 'settings'; S.setSec = (t && t.getAttribute && t.getAttribute('data-v')) || null; closeSheet(); render(); window.scrollTo(0, 0); },
  'set-sec': function (t, id) { S.setSec = id; render(); if (!isDesk()) window.scrollTo(0, 0); },
  'set-back': function () { S.setSec = null; render(); window.scrollTo(0, 0); },
  'close-settings': function () { S.setSec = null; S.tab = S.prevTab || 'home'; render(); window.scrollTo(0, 0); },
  'open-event-tab': function (t, id) { openEvent(id); goArea(t.getAttribute('data-v') || 'overview'); render(); },
  'logo-remove': function () { var o = org(); ask('Remove the ministry logo?', 'Remove', function () { return busy(DB.updateOrg(o.id, { logo: '' }), 'Logo removed').then(function () { o.logo = ''; closeSheet(); render(); }); }); },
  // Texting someone: as yourself, or on behalf of the ministry (it opens your phone's Messages either way).
  'text-from': function (t, name) {
    var phone = t.getAttribute('data-v'), me = myMember(), o = org() || {}, first = String(name || '').trim().split(/\s+/)[0], mine = String(me.name || '').trim().split(/\s+/)[0];
    var asMin = 'Hi' + (first ? ' ' + first : '') + ', this is ' + (mine ? mine + ' with ' : '') + (o.name || 'our ministry') + '. ';
    openSheet('<h3>Text ' + esc(name || prettyPhone(phone)) + '</h3><p class="lead">Who is this text from?</p>' +
      '<div class="fromlist"><a class="fromopt" href="sms:' + esc(digits(phone)) + '"><b>From Me</b><span>' + esc(me.name || 'Just you') + ' · a personal text</span></a>' +
      '<a class="fromopt" href="' + esc(smsHref(phone, asMin)) + '"><b>From ' + esc(o.name || 'The Ministry') + '</b><span>Starts with “' + esc(asMin.trim()) + '”</span></a></div>' +
      '<p class="small muted">Both open Messages and send from your own phone number. Sending from a shared ministry number needs a texting service, which is turned off for now.</p>' +
      '<div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Done</button></div>');
  },
  'edit-org': function () { var o = org(); editProfile(F_ORG, o, 'Ministry Profile', function (v) { var f = {}; F_ORG.forEach(function (x) { f[x.k] = v[x.k] || ''; }); return DB.updateOrg(o.id, f).then(function () { Object.assign(o, f); }); }); },
  'edit-me': function () { var me = myMember(); editProfile(F_ME, me, 'My Profile', function (v) { return DB.updateMe(org().id, { name: v.name, phone: v.phone || '' }).then(function () { me.name = v.name; me.phone = v.phone || ''; }); }); },
  'change-email': function () { var f = [{ k: 'email', label: 'New Login Email', type: 'email', auto: true, hint: 'We’ll send a confirmation link to the new address. Your login changes once you click it.' }]; editProfile(f, {}, 'Change Login Email', function (v) { return DB.changeEmail(v.email).then(function () { if (DB.mode === 'demo') { S.user.email = v.email; myMember().email = v.email; } else toast('Check ' + v.email + ' for a confirmation link'); }); }); },
  'change-pw': function () { var f = [{ k: 'pw', label: 'New Password', auto: true, hint: 'At least 8 characters.' }]; openSheet(function () { return '<h3>Change Password</h3><div class="fgrid"><div class="fld"><label for="f_pw">New Password</label><div class="pwwrap"><input class="inp" id="f_pw" name="pw" type="password" minlength="8" autocomplete="new-password" autofocus><button type="button" class="pwshow" data-a="pw-show" aria-label="Show password" aria-pressed="false">Show</button></div><span class="hint">At least 8 characters.</span></div></div>' + sheetFoot(false); }, function () { var v = $('#layer #f_pw').value; if (v.length < 8) { sheetErr('Use at least 8 characters.'); return; } return busy(DB.changePassword(v), 'Password changed').then(closeSheet).catch(function () {}); }); },
  'pw-show': function (t) { var i = t.parentNode.querySelector('input'); if (!i) return; var show = i.type === 'password'; i.type = show ? 'text' : 'password'; t.textContent = show ? 'Hide' : 'Show'; t.setAttribute('aria-pressed', show ? 'true' : 'false'); t.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); i.focus(); },
  backup: function () { downloadBackup(); },
  'bg-add': function (t, id) { var s = T('ed_signups').find(function (x) { return x.id === id; }); if (!s) return; closeSheet(); editRow('ed_people', null, personFields, { title: 'Add ' + s.name + ' To Contacts', base: { org_id: org().id, name: s.name, phone: s.phone || '', email: s.email || '', groups: ['Volunteer'], status: 'current', title: '', address: '', notes: '' } }); },
  'auto-remind': function () { var o = org(), v = !o.auto_remind; o.auto_remind = v; render(); DB.updateOrg(o.id, { auto_remind: v }).then(function () { toast(v ? 'Automatic reminders on' : 'Automatic reminders off'); }, function (e) { o.auto_remind = !v; render(); toast(errMsg(e)); }); },
  'notify-test': function () { toast('Sending…'); DB.notify('test').then(function (r) { toast(r && r.sent ? 'Test sent. Check your ' + (r.sent > 1 ? 'email and phone' : 'messages') + '.' : (r && r.errors && r.errors[0]) || 'Nothing was sent. Add your email or phone under My Profile.'); }, function (e) { toast(errMsg(e)); }); },
  notify: function (t, k) { var me = myMember(), p = prefs(); p[k] = !p[k]; me.prefs = p; render(); DB.updateMe(org().id, { prefs: p }).catch(function (e) { toast(errMsg(e)); }); },
};

if (window.MAIL_ACTIONS) Object.assign(A, MAIL_ACTIONS);
document.addEventListener('submit', function (ev) {
  var f = ev.target, k = f.getAttribute('data-form'); if (!k) return; ev.preventDefault();
  if (S.busy) return; // already sending this form
  var v = {}; new FormData(f).forEach(function (val, key) { if (key === 'r') (v.r = v.r || []).push(val); else v[key] = String(val).trim(); });
  if (k !== 'auth-phone') { var badc = badContact(f); if (badc) { toast(badc); return; } if (v.phone) v.phone = fmtPhone(v.phone); }
  S.formKeep = { k: k, v: Object.assign({}, v) }; // so a redraw (an error, a busy state) never erases what someone typed
  if (k === 'auth') {
    S.authMsg = ''; S.busy = true; render();
    var p = S.authMode === 'reset' ? DB.resetPassword(v.email).then(function () { S.authMsg = 'Check your email for a reset link.'; S.authMode = 'in'; })
      : (S.authMode === 'up' ? DB.signUp(v.email, v.pw) : DB.signIn(v.email, v.pw)).then(function (u) { if (!u) { S.authMsg = 'Check your email to confirm your account, then sign in.'; S.authMode = 'in'; return; } savePassword(v.email, v.pw); S.user = u; S.loading = true; return loadAcct(); });
    p.catch(function (e) { S.authMsg = errMsg(e); }).then(function () { S.busy = false; render(); });
  } else if (k === 'auth-phone') {
    S.authMsg = '';
    if (!S.otpPhone) {
      var ph = e164(v.phone); if (!ph) { S.authMsg = 'Enter a 10-digit mobile number.'; render(); return; }
      S.busy = true; render();
      DB.sendCode(ph).then(function () { S.otpPhone = ph; }, function (e) { S.authMsg = otpErr(e); }).then(function () { S.busy = false; render(); });
    } else {
      var code = digits(v.code); if (code.length < 6) { S.authMsg = 'Enter the 6-digit code from the text.'; render(); return; }
      S.busy = true; render();
      DB.verifyCode(S.otpPhone, code).then(function (u) { S.user = u; S.otpPhone = ''; S.loading = true; return loadAcct(); }, function (e) { S.authMsg = otpErr(e); }).then(function () { S.busy = false; render(); });
    }
  } else if (k === 'create-org') {
    S.busy = true; f.querySelectorAll('button[type="submit"]').forEach(function (b) { b.disabled = true; b.classList.add('saving'); });
    DB.rpc('ed_create_org', { p_name: v.name, p_display: v.me }).then(function (oid) {
      // the two optional extras; if either can't be saved the account still opens and they can be added in Settings
      return Promise.all([v.phone && oid ? DB.updateMe(oid, { phone: v.phone }).catch(function () {}) : null, v.tax_id && oid ? DB.updateOrg(oid, { tax_id: v.tax_id }).catch(function () {}) : null]);
    }).then(loadAcct).catch(function (e) { S.authMsg = errMsg(e); }).then(function () { S.busy = false; render(); });
  } else if (k === 'join') {
    if (!v.code) { S.authMsg = 'Paste the code from your invite link.'; render(); return; }
    DB.rpc('ed_accept_invite', { p_code: v.code.replace(/^.*join=/, ''), p_display: v.me }).then(function () { lset('ed.join', null); return loadAcct(); }).catch(function (e) { S.authMsg = errMsg(e); render(); });
  } else if (k === 'selfci') {
    S.cardErr = '';
    if (digits(v.phone).replace(/^\+?1/, '').length < 7) { S.cardErr = 'Enter the phone number you signed up with.'; render(); return; }
    S.busy = true; render();
    DB.rpc('ed_checkin', { p_slug: S.pubSlug, p_phone: v.phone }).then(function (r) { S.busy = false; S.ciDone = r || []; render(); window.scrollTo(0, 0); }, function (e) { S.busy = false; S.cardErr = errMsg(e); render(); });
  } else if (k === 'testify') {
    S.cardErr = '';
    if (!String(v.body || '').trim()) { S.cardErr = 'Please write your testimony.'; render(); return; }
    if (v.share !== 'yes' && v.share !== 'no') { S.cardErr = 'Choose whether we may share your testimony.'; render(); return; }
    S.tmKeep = v; S.busy = true; render();
    DB.rpc('ed_testify', { p_slug: S.pubSlug, p_name: v.name || '', p_anonymous: !!v.anon, p_body: v.body, p_share: v.share === 'yes' }).then(function () { S.busy = false; S.tmKeep = null; S.cardDone = true; render(); window.scrollTo(0, 0); }, function (e) { S.busy = false; S.cardErr = /ed_testify|schema cache|does not exist/i.test(String(e && e.message)) ? 'This page is not ready yet. Please tell the person who sent you the link.' : errMsg(e); render(); });
  } else if (k === 'card') {
    S.cardErr = '';
    if (!v.phone && !v.email) { S.cardErr = 'Add a phone number or email so we can reach you.'; render(); return; }
    S.busy = true; render();
    DB.rpc('ed_connect', { p_slug: S.pubSlug, p_name: v.name, p_phone: v.phone, p_email: v.email, p_responses: v.r || [], p_prayer: v.prayer }).then(function () { S.busy = false; S.cardDone = true; render(); window.scrollTo(0, 0); }, function (e) { S.busy = false; S.cardErr = errMsg(e); render(); });
  }
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.sheet) closeSheet(); });
// Ctrl+K (Cmd+K on a Mac), or / when not typing, opens Search
document.addEventListener('keydown', function (e) {
  if (!S.acct || S.pubMode || S.sheet) return; var el = document.activeElement, typing = el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
  if (((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) || (e.key === '/' && !typing)) { e.preventDefault(); openSearch(); }
});
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Tab' || !S.sheet) return; var sh = $('#layer .sheet'); if (!sh) return;
  var f = sh.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled])'); if (!f.length) return;
  var first = f[0], last = f[f.length - 1], cur = document.activeElement;
  if (e.shiftKey && (cur === first || cur === sh)) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && cur === last) { e.preventDefault(); first.focus(); }
  else if (!sh.contains(cur)) { e.preventDefault(); first.focus(); }
});
var lastSync = Date.now();
function resync() {
  // Someone else may have changed things while this phone was asleep: reload quietly, but never under a form someone is filling in.
  if (!DB || DB.mode !== 'cloud' || !S.acct || S.offline || S.sheet || S.busy || S.pubMode || Date.now() - lastSync < 45000) return false;
  var el = document.activeElement; if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return false;
  lastSync = Date.now(); var evId = S.ev && S.ev.id;
  loadAll().then(function () { if (evId) S.ev = byId('ed_events', evId) || null; saveSnap(); if (!S.sheet) render(); }).catch(function () {});
  return true;
}
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && !resync() && S.ev) refreshEvent(); });
if (window.visualViewport) {
  var kbSet = function () { var v = window.visualViewport, kb = Math.round(window.innerHeight - v.height - v.offsetTop); document.documentElement.style.setProperty('--kb', (kb > 80 ? kb : 0) + 'px'); };
  window.visualViewport.addEventListener('resize', kbSet); window.visualViewport.addEventListener('scroll', kbSet);
}
document.addEventListener('focusin', function (e) {
  var el = e.target; if (!el || !el.closest || !el.closest('.sheet') || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
  setTimeout(function () { if (document.activeElement === el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 320);
});

(function start() {
  var DEMO = !!window.ED_DEMO || /[?&]demo\b/.test(location.search) || lget('ed.mode') === 'demo' || !window.supabase;
  DB = DEMO ? DemoDB() : CloudDB();
  ['save', 'remove', 'updateOrg', 'rpc'].forEach(function (k) { var f = DB[k]; if (typeof f === 'function') DB[k] = function () { DBW++; return f.apply(DB, arguments); }; });
  if (DB.mode === 'cloud') DB.sb.auth.onAuthStateChange(function (evt) { if (evt === 'SIGNED_OUT') { S.user = null; S.acct = null; render(); } });
  boot();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.ED_DEMO) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
