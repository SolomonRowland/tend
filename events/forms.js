/* Table & Task: forms. How a form is drawn, read and checked, and the field lists for every kind of record. */
/* ================================================================ forms */
/* field: {k, label, type, opts, ph, half, hint, def, auto}
   types: text tel email url date time int money textarea select list check multi */
function optsOf(f) { var o = typeof f.opts === 'function' ? f.opts() : (f.opts || []); return o.map(function (x) { return Array.isArray(x) ? x : [x, x]; }); }
function fieldHtml(f, data) {
  var id = 'f_' + f.k.replace(/\./g, '_'), v = getPath(data || {}, f.k); if (v == null || v === '') v = f.def != null && !(data && data.id) ? (typeof f.def === 'function' ? f.def() : f.def) : (v == null ? '' : v);
  var cls = 'fld' + (f.w ? ' w' + f.w : f.half ? ' half' + (f.keep ? ' keep' : '') : ''), lab = '<label for="' + id + '">' + esc(f.label) + '</label>', hint = f.hint ? '<span class="hint">' + esc(f.hint) + '</span>' : '', inp;
  if (f.type === 'check') return '<div class="' + cls + '"><label class="cbx"><input type="checkbox" id="' + id + '" name="' + f.k + '"' + (v ? ' checked' : '') + '><span>' + esc(f.label) + '</span></label>' + hint + '</div>';
  if (f.type === 'multi') {
    var vals = Array.isArray(v) ? v : [];
    return '<fieldset class="' + cls + '"><legend>' + esc(f.label) + '</legend><div class="multi' + (f.one ? ' one' : '') + '">' + optsOf(f).map(function (o, i) {
      return '<label class="cbx"><input type="checkbox" id="' + id + '_' + i + '" name="' + f.k + '" value="' + esc(o[0]) + '"' + (vals.indexOf(o[0]) >= 0 ? ' checked' : '') + '><span title="' + esc(o[1]) + '">' + esc(o[1]) + '</span></label>';
    }).join('') + '</div>' + hint + '</fieldset>';
  }
  if (f.type === 'contact') {
    var cs = allContacts().filter(function (x) { return x.status !== 'previous' || refOf(x) === v; });
    inp = '<select class="inp" id="' + id + '" name="' + f.k + '"><option value="">' + esc(f.none || 'Not linked to a contact') + '</option>' + CTYPES.map(function (c) {
      var g = cs.filter(function (x) { return x.types[0] === c[0]; });
      return g.length ? '<optgroup label="' + esc(c[1]) + '">' + g.map(function (x) { return '<option value="' + esc(refOf(x)) + '"' + (refOf(x) === v ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</optgroup>' : '';
    }).join('') + '</select>';
    return '<div class="' + cls + '">' + lab + inp + hint + '</div>';
  }
  if (f.type === 'contacts') {
    var sel = Array.isArray(v) ? v : [], pool = allContacts().filter(function (x) { var on0 = sel.indexOf(refOf(x)) >= 0; return on0 || ((f.filter ? f.filter(x) : true) && x.status !== 'previous'); });
    return '<fieldset class="' + cls + '"><legend>' + esc(f.label) + '</legend>' + (pool.length > 8 ? '<input class="inp sm pickq" type="search" placeholder="Search contacts" data-input="pick-q" aria-label="Search contacts">' : '') +
      '<div class="cpick">' + CTYPES.map(function (c) {
        var g = pool.filter(function (x) { return x.types[0] === c[0]; }); if (!g.length) return '';
        return '<div class="cpick-g">' + esc(c[1]) + '</div>' + g.map(function (x) { var r = refOf(x); return '<label class="cbx pickrow" data-name="' + esc(x.name.toLowerCase()) + '"><input type="checkbox" name="' + f.k + '" value="' + esc(r) + '"' + (sel.indexOf(r) >= 0 ? ' checked' : '') + '><span>' + esc(x.name) + '</span></label>'; }).join('');
      }).join('') + (pool.length ? '' : '<p class="small muted">No contacts yet.</p>') + '</div>' + hint + '</fieldset>';
  }
  if (f.type === 'textarea') inp = '<textarea class="inp" id="' + id + '" name="' + f.k + '" placeholder="' + esc(f.ph || '') + '">' + esc(v) + '</textarea>';
  else if (f.type === 'select') inp = '<select class="inp" id="' + id + '" name="' + f.k + '">' + optsOf(f).map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
  else if (f.type === 'list') inp = '<input class="inp" id="' + id + '" name="' + f.k + '" list="dl_' + id + '" value="' + esc(v) + '" placeholder="' + esc(f.ph || '') + '" autocomplete="off"' + (f.auto ? ' autofocus' : '') + '><datalist id="dl_' + id + '">' + optsOf(f).map(function (o) { return '<option value="' + esc(o[0]) + '">'; }).join('') + '</datalist>';
  else {
    var type = { tel: 'tel', email: 'email', url: 'url', date: 'date', time: 'time' }[f.type] || 'text';
    var mode = f.type === 'money' ? ' inputmode="decimal"' : f.type === 'int' ? ' inputmode="numeric"' : '';
    // an empty date or time box is blank on an iPhone, so it carries its own hint until something is picked
    var dt = type === 'date' || type === 'time' ? ' data-dt="' + esc(f.ph || (type === 'date' ? 'Choose a date' : 'Choose a time')) + '"' + (v === '' || v == null ? ' data-empty="1"' : '') : '';
    inp = '<input class="inp" id="' + id + '" name="' + f.k + '" type="' + type + '"' + mode + dt + ' value="' + esc(f.type === 'money' && v !== '' ? num(v) : v) + '" placeholder="' + esc(f.ph || (f.type === 'money' ? '$0' : '')) + '"' + (f.auto ? ' autofocus' : '') + '>';
  }
  return '<div class="' + cls + '">' + lab + inp + hint + '</div>';
}
// Background checks: cleared on a date, good for 2 years unless an expiry date is set.
var BG_YEARS = 2;
function bgExpires(p) { return p && p.bg_cleared_on ? (p.bg_expires_on || (+p.bg_cleared_on.slice(0, 4) + BG_YEARS) + p.bg_cleared_on.slice(4)) : ''; }
function bgStatus(p) { if (!p || !p.bg_cleared_on) return 'none'; var x = bgExpires(p); return x < TODAY ? 'expired' : x <= addDays(TODAY, 30) ? 'expiring' : 'ok'; }
function bgText(p) { var s = bgStatus(p), x = bgExpires(p); return s === 'none' ? 'None on file' : s === 'expired' ? 'Expired ' + fmtDay(x, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Cleared ' + fmtDay(p.bg_cleared_on, { month: 'short', day: 'numeric', year: 'numeric' }) + ' · good until ' + fmtDay(x, { month: 'short', day: 'numeric', year: 'numeric' }); }
// The contact a sign-up belongs to: same phone, or the same name.
function personForSignup(s) {
  var ph = digits(s.phone).slice(-10), em = String(s.email || '').trim().toLowerCase(), n = String(s.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return T('ed_people').find(function (p) { return ph && ph.length >= 7 && digits(p.phone).slice(-10) === ph; }) ||
    T('ed_people').find(function (p) { return em && String(p.email || '').trim().toLowerCase() === em; }) ||
    T('ed_people').find(function (p) { return p.name.trim().toLowerCase().replace(/\s+/g, ' ') === n; }) || null;
}
// The fields on an RSVP or sign-up. Guests see the consent box; the team also sees "paid" when there's a fee.
var RSVP_ANS = [['yes', 'Yes'], ['maybe', 'Maybe'], ['no', 'No']];
function ansOf(s) { return s && (s.answer === 'maybe' || s.answer === 'no') ? s.answer : 'yes'; }
function suFields(it, pub) {
  var f = it.kind === 'attend' ? F.rsvp.slice() : F.signup.map(function (x) { return pub && x.k === 'note' ? Object.assign({}, x, { label: it.kind === 'meal' ? 'What Are You Bringing?' : 'Anything We Should Know?' }) : x; });
  if (it.kind === 'attend') f.splice(1, 0, { k: 'answer', label: pub ? 'Will You Be There?' : 'Answer', type: 'select', opts: RSVP_ANS, half: true, def: 'yes', viewDef: 'Yes' });
  f.push({ k: 'consent', type: 'check', label: pub ? 'It’s okay to contact me about this and future events' : 'Okay to contact about future events' });
  if (!pub && it.kind === 'attend' && num(it.fee) > 0) f.push({ k: 'paid', type: 'check', label: 'Registration fee paid (' + money(num(it.fee)) + ' each)' });
  return f;
}
function feeLine(it, party) { var fee = num(it.fee); if (!(fee > 0) || it.kind !== 'attend') return ''; var n = Math.max(1, party || 1); return 'Registration is ' + money(fee) + ' per person' + (n > 1 ? ' (' + money(fee * n) + ' for ' + n + ')' : '') + '. Pay at check-in.'; }
// Who on a check-required shift isn't cleared (or will have expired by the shift).
function bgGaps(i) {
  if (!i.needs_check) return [];
  var day = i.on_date || (S.ev && S.ev.starts_on) || TODAY;
  return signups(i.id).map(function (s) { var p = personForSignup(s), x = bgExpires(p); return { s: s, p: p, why: !p ? 'not in Contacts' : !p.bg_cleared_on ? 'no check on file' : x < day ? 'expired ' + fmtDay(x, { month: 'short', day: 'numeric' }) : '' }; }).filter(function (g) { return g.why; });
}
function shiftWhen(i) { return i.time_label || ''; }
function timeRange(s, e) { if (!s) return ''; var a = fmtTime(s), b = fmtTime(e); if (!b) return a; if (a.slice(-2) === b.slice(-2)) a = a.slice(0, -3); return a + '–' + b; }
var F_SHIFT = [
  { k: 'title', label: 'Role Or Team', auto: true, ph: 'Parking' }, { k: 'on_date', label: 'Date', type: 'date', w: 6 }, { k: 'start_time', label: 'Starts', type: 'time', w: 3 }, { k: 'end_time', label: 'Ends', type: 'time', w: 3 },
  { k: 'needed', label: 'People Needed', type: 'int', half: true, def: 1 }, { k: 'needs_check', label: 'Background check required (kids, youth)', type: 'check' }, { k: 'notes', label: 'Details For People Signing Up', type: 'textarea', ph: 'Wear a bright shirt. Meet at the welcome tent.' }];
function itemFields(kind) {
  if (kind === 'serve') return F_SHIFT;
  if (kind !== 'attend') return F.item;
  return [{ k: 'title', label: 'Service Or Night', auto: true, ph: 'Night 1 Service' }, { k: 'on_date', label: 'Date', type: 'date', half: true }, { k: 'time_label', label: 'Time', half: true, ph: '7 PM' },
    { k: 'needed', label: 'Seats Available', type: 'int', half: true, def: 200 }, { k: 'fee', label: 'Registration Fee', type: 'money', half: true, hint: 'Per person. Leave at 0 when it’s free.' }, { k: 'notes', label: 'Details For Guests', type: 'textarea', ph: 'Doors open at 6:30 PM.' }];
}
function formBody(fields, data) { return '<div class="fgrid">' + fields.map(function (f) { return f.html ? f.html(data) : f.drawn ? '' : fieldHtml(f, data); }).join('') + '</div>'; }
function readForm(fields, base) {
  var out = JSON.parse(JSON.stringify(base || {})), root = $('#layer .sheet');
  fields.forEach(function (f) {
    if (f.html) return;
    var v;
    if (f.type === 'multi' || f.type === 'contacts') v = $$('[name="' + f.k + '"]:checked', root).map(function (x) { return x.value; });
    else { var el = root.querySelector('[name="' + f.k + '"]'); if (!el) return; v = f.type === 'check' ? el.checked : el.value.trim(); }
    if (f.type === 'money') v = v === '' ? 0 : Math.round(Math.max(0, num(v)) * 100) / 100;
    if (f.type === 'int') v = v === '' ? null : Math.round(num(v));
    if (f.type === 'tel') v = fmtPhone(v);
    if ((f.type === 'date' || f.type === 'time') && v === '') v = null;
    setPath(out, f.k, v);
  });
  return out;
}
function sheetFoot(del, saveLabel) {
  return '<div class="acts">' + (del ? '<button class="btn ghost" data-a="sheet-del">Delete</button>' : '') + '<span class="grow"></span><button class="btn plain" data-a="close">Cancel</button><button class="btn" data-save data-a="sheet-save">' + esc(saveLabel || 'Save') + '</button></div>';
}
/* A saved record opens as a short summary of what's filled in; Edit shows every field. */
function fieldShow(f, data) {
  var v = getPath(data || {}, f.k);
  if (f.type === 'check') return v ? '✓' : '';
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return f.viewDef || '';
  if (f.type === 'money') return num(v) ? money(num(v)) : '';
  if (f.type === 'date') return fmtLong(v);
  if (f.type === 'time') return fmtTime(v);
  if (f.type === 'select') { var o = optsOf(f).find(function (x) { return String(x[0]) === String(v); }); return o ? String(o[1]) : String(v); }
  if (f.type === 'multi') return v.join(', ');
  if (f.type === 'contact') { var c = refContact(v); return c ? c.name : ''; }
  if (f.type === 'contacts') return refNames(v).join(', ');
  return String(v);
}
function recView(fields, data, skip) {
  var rows = [], checks = [];
  fields.forEach(function (f) {
    if (f.html) { if (f.view) { var h = f.view(data); if (h) rows.push(h); } return; }
    if (f.drawn || f.noView || f.k === skip) return;
    var t = fieldShow(f, data); if (!t) return;
    if (f.type === 'check') checks.push(f.label); else rows.push('<div class="rv-row"><dt>' + esc(f.label) + '</dt><dd>' + esc(t).replace(/\n/g, '<br>') + '</dd></div>');
  });
  if (checks.length) rows.push('<div class="rv-row"><dt>Checked</dt><dd>' + checks.map(function (c) { return '<span class="rv-check">' + esc(c) + '</span>'; }).join('') + '</dd></div>');
  return rows.length ? '<dl class="recview">' + rows.join('') + '</dl>' : '<div class="empty card">Nothing filled in yet. Tap Edit to add details.</div>';
}

/* Edit any row with a field list. opts: title, sub, top (html above the form), required, prep(row) -> row, after(saved), view (open saved records as a summary) */
function editRow(t, rec, fields, opts) {
  opts = opts || {};
  var base = rec || opts.base || {}, newId = rec ? null : uuid(), canView = !!(rec && opts.view), fieldFn = typeof fields === 'function' ? fields : null;
  if (fieldFn) fields = fieldFn(base);
  openSheet(function () {
    var head = '<h3>' + esc(opts.title || (rec ? 'Edit' : 'Add')) + '</h3>' + (opts.sub ? '<p class="lead">' + esc(opts.sub) + '</p>' : '') + (opts.top ? opts.top(base) : '');
    if (S.sheet && S.sheet.viewMode) return head + recView(fields, base, opts.viewSkip) + '<div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Done</button><button class="btn" data-a="rec-edit">Edit</button></div>';
    return head + formBody(fields, base) + sheetFoot(!!rec && opts.del !== false, opts.saveLabel);
  }, function () {
    if (S.sheet.viewMode) return;
    var v = readForm(fields, base);
    var req = opts.required || fields[0].k;
    if (!String(getPath(v, req) == null ? '' : getPath(v, req)).trim()) { sheetErr('Please fill in ' + (fields.find(function (f) { return f.k === req; }) || {}).label + '.'); return; }
    refSync(v);
    if (opts.prep) { var m = opts.prep(v); if (typeof m === 'string') { sheetErr(m); return; } if (m) v = m; }
    if (newId && !v.id) v.id = newId;
    var sh = S.sheet;
    return save(opts.tableFor ? opts.tableFor(v) : t, v).then(function (r) {
      // a saved record goes back to its summary, now showing what was just filled in
      if (canView && !opts.after && S.sheet === sh) { rec = base = r; sh.viewMode = true; redrawSheet(); render(); var el = $('#layer .sheet'); if (el) el.scrollTop = 0; return; }
      closeSheet(); if (opts.after) opts.after(r); render();
    }).catch(function () {});
  }, { viewMode: canView, reflow: fieldFn ? function () { base = readForm(fields, base); fields = fieldFn(base); redrawSheet(); } : null, del: rec ? function () { var nm = rec.title || rec.name || ''; ask(opts.delMsg || (nm ? 'Delete “' + nm + '”?' : 'Delete this?'), 'Delete', function () { return remove(t, rec.id).then(function () { render(); }); }, opts.delSub || 'This can’t be undone.'); } : null, after: opts.afterDraw });
}

/* ================================================================ sessions (an event can have several gatherings, each with its own times) */
function sessBox() {
  return (S.sess || []).map(function (x, i) {
    return '<div class="sessrow" data-sid="' + esc(x.id || '') + '"><div class="sess-top"><input class="inp" data-sess="title" maxlength="80" placeholder="Session name, like Friday Night" aria-label="Session ' + (i + 1) + ' name" value="' + esc(x.title || '') + '"><button type="button" class="sess-x" data-a="sess-del" data-id="' + i + '" aria-label="Remove session ' + (i + 1) + '">×</button></div>' +
      '<div class="sess-when"><label>Day<input class="inp" type="date" data-sess="on_date" value="' + esc(x.on_date || '') + '"></label><label>Starts<input class="inp" type="time" data-sess="start" value="' + esc(x.start || '') + '"></label><label>Ends<input class="inp" type="time" data-sess="end" value="' + esc(x.end || '') + '"></label></div></div>';
  }).join('') + '<button type="button" class="btn ghost block" data-a="sess-add">' + ((S.sess || []).length ? 'Add Another Session' : 'Add Session') + '</button>';
}
function sessField() { return '<div class="fld"><label>Sessions (Optional)</label><span class="hint">For an event with more than one gathering, like Friday night, then Saturday morning, afternoon and night. Each one gets its own start and end time.</span><div id="sess_box">' + sessBox() + '</div></div>'; }
function sessRead() {
  var box = $('#sess_box'); if (!box) return;
  S.sess = $$('.sessrow', box).map(function (r) { var g = function (k) { return r.querySelector('[data-sess="' + k + '"]').value.trim(); }; return { id: r.getAttribute('data-sid') || uuid(), title: g('title'), on_date: g('on_date'), start: g('start'), end: g('end') }; });
}
// Returns the tidy list, or a sentence saying what to fix.
function sessClean(v) {
  var list = (S.sess || []).filter(function (x) { return x.title || x.on_date || x.start || x.end; }), bad = '';
  list = list.map(function (x, i) {
    var d = x.on_date || v.starts_on || '';
    if (d && v.starts_on && (d < v.starts_on || d > (v.ends_on || v.starts_on))) bad = 'Session ' + (i + 1) + ' is on a day outside the event dates.';
    return { id: x.id || uuid(), title: (x.title || '').slice(0, 80), on_date: d, start: x.start || '', end: x.end || '' };
  });
  if (bad) return bad;
  if (list.length > 40) return 'That’s a lot of sessions. Keep it to 40 or fewer.';
  list.sort(function (a, b) { return (a.on_date + (a.start || '99')).localeCompare(b.on_date + (b.start || '99')); });
  list.forEach(function (x, i) { if (!x.title) x.title = 'Session ' + (i + 1); });
  return list;
}
function sessTime(x) { return x.start ? fmtTime(x.start) + (x.end ? ' – ' + fmtTime(x.end) : '') : ''; }
function sessWhen(x) { return [x.on_date ? fmtDay(x.on_date) : '', sessTime(x)].filter(Boolean).join(' · '); }
function sessList(list) { return '<div class="sesslist">' + list.map(function (x) { return '<div class="sessline"><b>' + esc(x.title) + '</b><span>' + esc(sessWhen(x)) + '</span></div>'; }).join('') + '</div>'; }
function sessCard(e) { var l = e.sessions || []; return l.length ? '<div class="card sesscard"><div class="heart-k">' + esc(plural(l.length, 'Session')) + '</div>' + sessList(l) + '</div>' : ''; }
// Travel and stay for someone coming in for the event: what they still need that isn't booked yet.
var TRAVEL = [['car', 'Vehicle', 'Vehicle needed', 'Vehicle secured'], ['hotel', 'Hotel', 'Hotel needed', 'Hotel booked'], ['flight', 'Flight', 'Flight needed', 'Flight booked'], ['pickup', 'Airport Pickup', 'Airport pickup needed', 'Driver arranged'], ['meals', 'Meals', 'Meals needed', 'Meals arranged']];
function travelGaps(a) { var d = (a && a.details) || {}; return TRAVEL.filter(function (t) { return d[t[0] + '_need'] && !d[t[0] + '_ok']; }).map(function (t) { return t[1]; }); }
function travelSet(a) { var d = (a && a.details) || {}; return TRAVEL.filter(function (t) { return d[t[0] + '_need'] && d[t[0] + '_ok']; }).map(function (t) { return t[1]; }); }
function travelPills(a) { return travelGaps(a).map(function (x) { return pill('Needs ' + x, 'red'); }).concat(travelSet(a).map(function (x) { return pill(x + ' Set', 'green'); })).join(''); }
// Travel and stay as one compact table: a row per item with Needed and Done side by side.
function travelView(data) {
  var d = (data && data.details) || {}, l = TRAVEL.filter(function (t) { return d[t[0] + '_need']; });
  return l.length ? '<div class="rv-row"><dt>Travel And Stay</dt><dd>' + l.map(function (t) { return pill(t[1] + (d[t[0] + '_ok'] ? ' · Done' : ' · Needed'), d[t[0] + '_ok'] ? 'green' : 'red'); }).join(' ') + '</dd></div>' : '';
}
function travelTable(data) {
  var d = (data && data.details) || {}, box = function (k, lbl, t) { return '<label class="tv-box"><input type="checkbox" name="details.' + k + '"' + (d[k] ? ' checked' : '') + ' aria-label="' + esc(lbl + ': ' + t) + '"><span>' + esc(t) + '</span></label>'; };
  return '<div class="fld"><label>Travel And Stay</label><span class="hint">Tick what they need, then tick Done once it’s taken care of.</span><div class="tvtable">' + TRAVEL.map(function (t) {
    return '<div class="tvrow"><b>' + esc(t[1]) + '</b>' + box(t[0] + '_need', t[1], 'Needed') + box(t[0] + '_ok', t[1], 'Done') + '</div>';
  }).join('') + '</div></div>';
}

/* ================================================================ contact fields by type */
var SHIRTS = [['', 'Not set'], 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'].map(function (x) { return Array.isArray(x) ? x : [x, x]; });
var TYPE_PICK = [['Board', 'Board'], ['Team Member', 'Team'], ['Worship', 'Worship'], ['Prayer Team', 'Prayer'], ['Speaker', 'Speaker'], ['Guest', 'Guest'], ['Volunteer', 'Volunteer']];
function groupLabel(g) { return (TYPE_PICK.find(function (x) { return x[0] === g; }) || [g, g])[1]; }
// The type sits at the top as one line. Change opens the checkboxes, and ticking one rebuilds the form for that type.
function typeBlock(data) {
  var g = (data && data.groups) || [], open = S.sheet && S.sheet.typeOpen, team = g.some(function (x) { return TEAM_GROUPS.indexOf(x) >= 0; });
  var box = function (o) { return '<label class="cbx"><input type="checkbox" name="groups" value="' + esc(o[0]) + '"' + (g.indexOf(o[0]) >= 0 ? ' checked' : '') + '><span title="' + esc(o[1]) + '">' + esc(o[1]) + '</span></label>'; };
  if (!open && g.length) return '<div class="fld typeline"><label>Contact Type</label><div class="tl-row"><span class="tl-v">' + esc(TYPE_PICK.filter(function (o) { return g.indexOf(o[0]) >= 0; }).map(function (o) { return o[1]; }).join(' · ')) + '</span><button type="button" class="link" data-a="type-open">Change</button></div>' +
    g.map(function (x) { return '<input type="checkbox" name="groups" value="' + esc(x) + '" checked hidden>'; }).join('') + '</div>';
  return '<div class="fld typeline open"><label>Contact Type</label><span class="hint">Pick all that fit. The form below changes to match.</span><div class="multi">' + TYPE_PICK.map(box).join('') + '</div></div>';
}
function typeView(data) { var g = (data && data.groups) || []; return g.length ? '<div class="rv-row"><dt>Contact Type</dt><dd>' + esc(TYPE_PICK.filter(function (o) { return g.indexOf(o[0]) >= 0; }).map(function (o) { return o[1]; }).join(', ')) + '</dd></div>' : ''; }
function personFields(data) {
  var g = (data && data.groups) || [], has = function (x) { return g.indexOf(x) >= 0; }, team = g.some(function (x) { return TEAM_GROUPS.indexOf(x) >= 0; });
  var spk = has('Speaker'), vol = has('Volunteer'), gst = has('Guest');
  var f = [{ k: 'name', label: 'Name', auto: true }, { html: typeBlock, view: typeView }, { k: 'groups', label: 'Contact Type', type: 'multi', opts: GROUPS, drawn: true }];
  if (team || spk) f.push({ k: 'title', label: 'Title', type: 'list', opts: TITLES, half: true, ph: spk && !team ? 'Evangelist' : has('Board') ? 'Treasurer' : 'Worship Director' });
  if (team) f.push({ k: 'info.roles', label: 'Roles', half: true, ph: has('Worship') ? 'Keys, vocals' : has('Board') ? 'Finance, building' : 'Setup, sound, hosting', hint: 'What they do, separated by commas.' });
  f.push({ k: 'status', label: 'Status', type: 'select', opts: [['current', 'Current'], ['previous', 'Previous']], half: true });
  f.push({ k: 'phone', label: 'Phone', type: 'tel', half: true }, { k: 'email', label: 'Email', type: 'email', half: true });
  f.push({ k: 'consent_email', label: 'Okay To Email', type: 'select', opts: CONSENT, half: true, viewDef: 'Not Asked Yet' }, { k: 'consent_text', label: 'Okay To Text', type: 'select', opts: CONSENT, half: true, viewDef: 'Not Asked Yet', hint: 'Whether this person agreed to hear about future events.' });
  if (spk) f.push({ html: function () { return '<div class="fsec">Speaker</div>'; } },
    { k: 'info.ministry', label: 'Ministry Or Church', half: true, ph: 'Fire & Grace Ministries' }, { k: 'info.website', label: 'Website', type: 'url', half: true, ph: 'example.com' },
    { k: 'info.home', label: 'Home City Or Airport', half: true, ph: 'Tulsa, OK (TUL)' }, { k: 'info.fee', label: 'Usual Honorarium', type: 'money', half: true },
    { k: 'info.booking', label: 'Booking Contact', ph: 'Assistant’s name and phone' },
    { k: 'info.travel_with', label: 'Usually Travels With', half: true, ph: 'Spouse, armor bearer' }, { k: 'info.diet', label: 'Food Needs Or Allergies', half: true, ph: 'No shellfish' },
    { k: 'info.bio', label: 'Short Bio', type: 'textarea', ph: 'A few lines for flyers and introductions.' });
  if (vol) f.push({ html: function () { return '<div class="fsec">Volunteer</div>'; } },
    { k: 'info.serve', label: 'Likes To Serve', half: true, ph: 'Parking, kids, greeting' }, { k: 'info.shirt', label: 'Shirt Size', type: 'select', opts: SHIRTS, half: true },
    { k: 'info.avail', label: 'Usually Available', half: true, ph: 'Weekends, evenings' }, { k: 'info.emergency', label: 'Emergency Contact', half: true, ph: 'Name and phone' });
  if (team || vol) f.push({ k: 'bg_cleared_on', label: 'Background Check Cleared', type: 'date', half: true }, { k: 'bg_expires_on', label: 'Check Expires', type: 'date', half: true, hint: 'Leave blank and it’s good for 2 years.' });
  if (gst) f.push({ html: function () { return '<div class="fsec">Guest</div>'; } },
    { k: 'info.church', label: 'Church Home', half: true, ph: 'None yet' }, { k: 'info.heard', label: 'How They Heard About Us', half: true, ph: 'A friend, Facebook' },
    { k: 'info.household', label: 'Household', ph: 'Spouse Anna, kids Ava (8) and Leo (5)' });
  if (spk || vol || gst) f.push({ html: function () { return '<div class="fsec">Contact Details</div>'; } });
  f.push({ k: 'address', label: 'Address' }, { k: 'notes', label: 'Notes', type: 'textarea', ph: spk ? 'Anything else to remember' : vol ? 'Skills, allergies, anything else' : 'Anything else to remember' });
  return f;
}

/* ================================================================ field sets */
var F = {
  vendor: [
    { k: 'name', label: 'Business Name', auto: true }, { k: 'category', label: 'Category', type: 'list', opts: VENDOR_CATS, half: true }, { k: 'contact_name', label: 'Contact Person', half: true, ph: 'Who you talk to' },
    { k: 'phone', label: 'Phone', type: 'tel', half: true }, { k: 'email', label: 'Email', type: 'email', half: true },
    { k: 'website', label: 'Website', type: 'url', ph: 'example.com' }, { k: 'address', label: 'Address' }, { k: 'notes', label: 'Notes', type: 'textarea', ph: 'Pricing, what to ask for next time…' }],
  contact: [
    { k: 'name', label: 'Name', auto: true }, { k: 'organization', label: 'Organization', half: true }, { k: 'role', label: 'Role', half: true, ph: 'Landowner, Permit Office…' },
    { k: 'phone', label: 'Phone', type: 'tel', half: true }, { k: 'email', label: 'Email', type: 'email', half: true },
    { k: 'website', label: 'Website', type: 'url' }, { k: 'address', label: 'Address' }, { k: 'notes', label: 'Notes', type: 'textarea' }],
  equipment: [
    { k: 'name', label: 'Item', auto: true }, { k: 'quantity', label: 'Quantity Owned', type: 'int', half: true, def: 1 }, { k: 'category', label: 'Category', type: 'list', opts: GEAR_CATS, half: true },
    { k: 'location', label: 'Stored At', half: true }, { k: 'condition', label: 'Condition', type: 'select', opts: ['Good', 'Needs Repair', 'Missing', 'Retired'], half: true }, { k: 'notes', label: 'Notes', type: 'textarea' }],
  budget: [
    { k: 'name', label: 'Budget Line', auto: true, ph: 'Annual Tent Revival' }, { k: 'planned', label: 'Planned Amount', type: 'money', half: true }, { k: 'year', label: 'Year', type: 'int', half: true, def: function () { return S.budgetYear; } },
    { k: 'event_id', label: 'Event (Optional)', type: 'select', opts: function () { return [['', 'None']].concat(events().map(function (e) { return [e.id, e.title]; })); } },
    { k: 'notes', label: 'Notes', type: 'textarea' }],
  event: [
    { k: 'title', label: 'Event Name', auto: true, ph: 'Annual Tent Revival' },
    { html: function () { return '<div class="fsec">When</div>'; } },
    { k: 'starts_on', label: 'First Day', type: 'date', half: true }, { k: 'ends_on', label: 'Last Day', type: 'date', half: true, hint: 'Leave empty for a one-day event.' },
    { k: 'start_time', label: 'Starts', type: 'time', half: true }, { k: 'end_time', label: 'Ends', type: 'time', half: true },
    { html: sessField },
    { k: 'time_label', label: 'Time Wording (Optional)', ph: 'Nightly at 7 PM', hint: 'What people see next to the date. Leave it blank to use the start and end times.' },
    { html: function () { return '<div class="fsec">Where</div>'; } }, { k: 'place', label: 'Place', half: true, ph: 'Miller Field' }, { k: 'address', label: 'Address', half: true },
    { html: function () { return '<div class="fsec">Public Page</div>'; } },
    { k: 'about', label: 'About This Event', type: 'textarea', hint: 'Shown on the public sign-up page.' },
    { k: 'contact_line', label: 'Public Contact Line', ph: 'Questions? Text Steve at (555) 555-0142' },
    { k: 'is_open', label: 'Public Sign-Ups Are Open', type: 'check', def: true },
    { html: function () { return '<div class="fsec">The Heart Of It</div>'; } },
    { k: 'theme', label: 'Theme', ph: 'Let His Presence Fall' }, { k: 'purpose', label: 'Purpose', type: 'textarea', ph: 'The purpose of this event is to give God glory…', hint: 'The heart behind the event. Your team sees it on the Overview.' },
    { html: function () { return '<div class="fsec">Money And Goals</div>'; } },
    { k: 'budget', label: 'Budget', type: 'money', half: true }, { k: 'volunteer_goal', label: 'Volunteer Goal', type: 'int', half: true, ph: 'How many in all' },
    { k: 'giving_link', label: 'Online Giving Link', type: 'url', ph: 'https://…' },
    { html: function () { return '<div class="fsec">Tabs</div>'; } },
    { html: function () { return '<div class="fld"><label>Start From A Preset</label><div class="seg wrap">' + Object.keys(PRESETS).map(function (k) { return '<button type="button" data-a="preset" data-v="' + k + '">' + esc(PRESETS[k].label) + '</button>'; }).join('') + '</div></div>'; } },
    { k: 'sections', label: 'What This Event Uses', type: 'multi', opts: SECTIONS, hint: 'Overview, Tasks and Share are always there.' }],
  schedule: [
    { k: 'title', label: 'What', auto: true, ph: 'Sound Check' }, { k: 'on_date', label: 'Date', type: 'date', half: true },
    { k: 'location', label: 'Location', half: true }, { k: 'start_time', label: 'Starts', type: 'time', half: true }, { k: 'end_time', label: 'Ends', type: 'time', half: true },
    { k: 'owner_ref', label: 'Who’s In Charge', type: 'contact', hint: 'Anyone in your contacts: team, volunteers, guests, vendors or other.' },
    { k: 'owner', label: 'Or Type A Name', type: 'list', opts: function () { return peopleNames(); }, ph: 'Not in contacts? Type it here.' }, { k: 'notes', label: 'Notes', type: 'textarea' }],
  task: [
    { k: 'title', label: 'Task', auto: true, ph: 'Book portable restrooms' }, 
    { k: 'phase', label: 'Segment', type: 'select', opts: PHASES, half: true }, { k: 'area', label: 'Area', type: 'list', opts: function () { return taskAreas(evRows('ed_tasks')).concat(TASK_AREAS).filter(function (x, i, l) { return l.indexOf(x) === i; }).map(function (x) { return [x, x]; }); }, half: true, ph: 'Food, Stage, AV…' },
    { k: 'due_on', label: 'Due Date', type: 'date', w: 6 }, { k: 'due_time', label: 'Time', w: 3, ph: '10 AM' },
    { k: 'needed', label: 'People', type: 'select', opts: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20].map(function (n) { return [n, String(n)]; }), def: 1, w: 3 },
    { k: 'assignee_refs', label: 'Assigned To', type: 'contacts', filter: taskEligible, hint: 'Pick as many as you need: team members, board, prayer team, volunteers, vendors or other contacts.' },
    { k: 'owner_typed', label: 'Or Type A Name', ph: 'Not in contacts? Type names, separated by commas.' },
    { k: 'done', label: 'Done', type: 'check' }, { k: 'notes', label: 'Notes', type: 'textarea' }],
  agenda: [
    { k: 'title', label: 'Segment', auto: true, ph: 'Opening Prayer', hint: 'Call it anything: Worship, Housekeeping, The Message, Lunch Updates.' },
    { k: 'start_time', label: 'Time', type: 'time', half: true }, { k: 'minutes', label: 'Minutes', type: 'int', half: true },
    { k: 'leader_ref', label: 'Led By', type: 'contact', hint: 'Anyone in your contacts: team, volunteers, guests, vendors or other.' },
    { k: 'leader', label: 'Or Type A Name', type: 'list', opts: function () { return peopleNames(); }, ph: 'Not in contacts? Type it here.' },
    { k: 'done', label: 'Done', type: 'check' }, { k: 'notes', label: 'Notes', type: 'textarea', ph: 'What to cover, reminders, decisions.' }],
  setlist: [
    { k: 'title', label: 'Name', auto: true, ph: 'Night 1' }, { k: 'on_date', label: 'Date', type: 'date', half: true }, { k: 'rehearsal', label: 'Rehearsal', half: true, ph: '5:30 PM Sound Check' },
    { k: 'songs', label: 'Songs, One Per Line', type: 'textarea' }],
  item: [
    { k: 'title', label: 'What', auto: true, ph: 'Parking Team' }, { k: 'on_date', label: 'Date', type: 'date', half: true }, { k: 'time_label', label: 'Time', half: true, ph: '6 PM' },
    { k: 'needed', label: 'How Many Needed', type: 'int', half: true, def: 1 }, { k: 'notes', label: 'Details For People Signing Up', type: 'textarea' }],
  signup: [{ k: 'name', label: 'Name', auto: true }, { k: 'phone', label: 'Phone', type: 'tel', half: true }, { k: 'email', label: 'Email', type: 'email', half: true }, { k: 'note', label: 'Note' }],
  rsvp: [{ k: 'name', label: 'Name', auto: true }, { k: 'party', label: 'How Many Coming', type: 'int', half: true, def: 1, hint: 'Including you.' }, { k: 'phone', label: 'Phone', type: 'tel', half: true }, { k: 'email', label: 'Email', type: 'email' }, { k: 'note', label: 'Anything We Should Know?' }],
  offering: [
    { k: 'service', label: 'Service', auto: true, ph: 'Night 1' }, { k: 'on_date', label: 'Date', type: 'date' }, { k: 'cash', label: 'Cash', type: 'money', half: true }, { k: 'checks', label: 'Checks', type: 'money', half: true }, { k: 'online', label: 'Online Or Card', type: 'money', half: true }, { k: 'other', label: 'Other', type: 'money', half: true },
    { k: 'counter1', label: 'Counted By', type: 'list', opts: function () { return peopleNames(); }, half: true }, { k: 'counter2', label: 'Second Counter', type: 'list', opts: function () { return peopleNames(); }, half: true, hint: 'Two people count every offering.' }, { k: 'deposited', label: 'Deposited at the bank', type: 'check' },
    { k: 'notes', label: 'Notes', type: 'textarea' }],
  expense: [
    { k: 'description', label: 'What For', auto: true, ph: 'Water and ice' }, { k: 'category', label: 'Category', type: 'list', opts: ['Food', 'Hospitality', 'Permits', 'Printing', 'Supplies', 'Travel', 'Other'], half: true }, { k: 'amount', label: 'Amount', type: 'money', half: true },
    { k: 'pay_status', label: 'Payment Status', type: 'select', opts: PAY, half: true }, { k: 'due_on', label: 'Due Date', type: 'date', half: true },
    { k: 'payer', label: 'Who Pays It', type: 'list', opts: function () { return peopleNames(); } }, { k: 'notes', label: 'Notes', type: 'textarea' }],
  card: [
    { k: 'name', label: 'Name', auto: true }, { k: 'phone', label: 'Phone', type: 'tel', half: true }, { k: 'email', label: 'Email', type: 'email', half: true },
    { k: 'status', label: 'Status', type: 'select', opts: [['new', 'New'], ['contacted', 'Contacted'], ['connected', 'Connected']], half: true },
    { k: 'follow_up_on', label: 'Follow Up By (Date)', type: 'date', half: true },
    { k: 'follow_up_ref', label: 'Who Follows Up', type: 'contact', none: 'Pick from contacts', hint: 'It shows in their My Stuff.' },
    { k: 'follow_up_by', label: 'Or Type A Name', type: 'list', opts: function () { return peopleNames(); }, ph: 'Not in contacts? Type it here.' },
    { k: 'responses', label: 'Responses', type: 'multi', opts: RESPONSES, one: true }, { k: 'prayer', label: 'Prayer Request', type: 'textarea' }, { k: 'notes', label: 'Follow-Up Notes', type: 'textarea' }]
};
var F_ASSIGN = {
  person: function (team) {
    var f = [{ k: 'team', label: 'Team', type: 'select', opts: TEAMS, half: true }, { k: 'role', label: 'Role At This Event', type: 'list', opts: TITLES, half: true }, { k: 'days', label: 'Days Serving', ph: 'All Nights' }];
    if (team === 'speaker') f = f.concat([
      { k: 'details.status', label: 'Status', type: 'select', opts: ['Confirmed', 'Invited', 'Declined'], viewDef: 'Confirmed', half: true }, { k: 'details.date', label: 'Speaking Date', type: 'date', half: true },
      { k: 'details.time', label: 'Time', half: true, ph: '7:30 PM' }, { k: 'details.topic', label: 'Message', half: true }]);
    if (team === 'speaker' || team === 'worship') f = f.concat([{ html: travelTable, view: travelView }]
      .concat(TRAVEL.reduce(function (l, t) { return l.concat([{ k: 'details.' + t[0] + '_need', label: t[2], type: 'check', drawn: true }, { k: 'details.' + t[0] + '_ok', label: t[3], type: 'check', drawn: true }]); }, []))
      .concat([{ k: 'details.arrive', label: 'Arrives', half: true, ph: 'Fri 2 PM, O’Hare' }, { k: 'details.depart', label: 'Leaves', half: true, ph: 'Sun 11 AM' },
        { k: 'details.travel', label: 'Travel Details', ph: 'Flight number, rental car, mileage, who’s driving' }, { k: 'details.lodging', label: 'Hotel Details', ph: 'Hotel name, confirmation number, nights' },
        { k: 'details.party', label: 'Traveling With', half: true, ph: 'Spouse, 2 band members' }, { k: 'details.diet', label: 'Food Needs Or Allergies', half: true, ph: 'Gluten free' },
        { k: 'details.needs', label: 'Other Needs', ph: 'Green room, product table, wheelchair access, parking pass' }]));
    return f.concat([
      { k: 'amount', label: team === 'speaker' ? 'Honorarium' : 'Stipend Or Fee', type: 'money', half: true }, { k: 'pay_status', label: 'Payment Status', type: 'select', opts: PAY, half: true },
      { k: 'payer', label: 'Who Pays It', type: 'list', opts: function () { return peopleNames(); }, half: true }, { k: 'due_on', label: 'Payment Due', type: 'date', half: true },
      { k: 'notes', label: 'Notes', type: 'textarea' }]);
  },
  vendor: [
    { k: 'service', label: 'What They’re Providing', ph: '60x120 Tent, Sides, Chairs' }, { k: 'status', label: 'Booking', type: 'select', opts: ['Quoted', 'Booked', 'Cancelled'], half: true },
    { k: 'arrival', label: 'Delivery Or Arrival', half: true }, { k: 'cost', label: 'Total Cost', type: 'money', half: true }, { k: 'paid', label: 'Paid So Far', type: 'money', half: true },
    { k: 'pay_status', label: 'Payment Status', type: 'select', opts: PAY, half: true }, { k: 'due_on', label: 'Next Payment Due', type: 'date', half: true },
    { k: 'payer', label: 'Who Pays It', type: 'list', opts: function () { return peopleNames(); } }, { k: 'notes', label: 'Notes', type: 'textarea' }],
  contact: [{ k: 'role', label: 'Role For This Event', ph: 'Landowner, Tent Permit…' }, { k: 'notes', label: 'Notes', type: 'textarea' }],
  equipment: [{ k: 'quantity', label: 'How Many', type: 'int', half: true }, { k: 'loaded', label: 'Loaded', type: 'check', half: true }, { k: 'returned', label: 'Returned', type: 'check', half: true }, { k: 'notes', label: 'Notes', type: 'textarea' }]
};
