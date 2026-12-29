/* Table & Task: event actions (new, renew, copy), backups, restore, CSV and clipboard. */
/* ================================================================ event actions */
function editEvent(ev) {
  var base = ev ? Object.assign({}, ev, { sections: SECTIONS.map(function (s) { return s[0]; }).filter(function (k) { return secOn(ev.sections, k); }) }) : { is_open: true, sections: PRESETS.big.on.slice(), budget: 0, giving_link: org().giving_link || '' };
  S.sess = JSON.parse(JSON.stringify((ev && ev.sessions) || []));
  var oldIds = S.sess.map(function (x) { return x.id; }), autoWas = ev ? wizTime(ev) : '';
  editRow('ed_events', ev ? base : null, F.event, { title: ev ? 'Event Details' : 'New Event', base: ev ? null : base, del: false,
    prep: function (v) {
      sessRead(); var sc = sessClean(v); if (typeof sc === 'string') return sc; v.sessions = S.sess = sc;
      if (!v.time_label || (ev && v.time_label === autoWas)) v.time_label = wizTime(v);
      if (v.ends_on && v.starts_on && v.ends_on < v.starts_on) return 'The last day can’t be before the first day.';
      if (!v.ends_on) v.ends_on = v.starts_on || null;
      if (v.sections.length === SECTIONS.length) v.sections = [];
      else if (!v.sections.length) return 'Pick at least one thing this event uses.';
      else v.sections = v.sections.concat(['v2']);
      v.volunteer_goal = Math.max(0, Math.min(10000, v.volunteer_goal || 0));
      if (!ev) { v.org_id = org().id; v.slug = slugFor(v.title); }
      return v;
    }, after: function (r) {
      if (!ev) { openEvent(r.id); return; }
      S.ev = r;
      // A new session on an event that takes RSVPs gets its own RSVP, so guests can pick the sessions they can make.
      var att = evRows('ed_items', r).filter(function (i) { return i.kind === 'attend'; }), fresh = (r.sessions || []).filter(function (x) { return oldIds.indexOf(x.id) < 0; });
      if (!on('guests', r) || !att.length || !fresh.length) return;
      fresh.reduce(function (p, x, i) { return p.then(function () { return DB.save('ed_items', { event_id: r.id, kind: 'attend', title: x.title, on_date: x.on_date || r.starts_on, time_label: sessTime(x), start_time: x.start || null, end_time: x.end || null, needed: att[0].needed || 200, notes: '', sort: 50 + i }).then(function (row) { put('ed_items', row); }); }); }, Promise.resolve())
        .then(function () { toast(plural(fresh.length, 'RSVP') + ' added for the new ' + (fresh.length === 1 ? 'session' : 'sessions')); render(); }).catch(function () {});
    } });
}
/* New Event walkthrough: one question at a time, then it builds the event and its share pages. */
var WIZ_NEEDS = [
  ['guests', 'Will guests attend?', 'RSVPs with party size, seats and check-in, plus a guest QR code.'],
  ['volunteers', 'Do you need volunteers?', 'A volunteer goal, sign-up spots and a volunteer QR code.'],
  ['speakers', 'Will there be speakers?', 'Speaking dates, messages and honorariums.'],
  ['worship', 'Will there be a worship team?', 'Musicians, vocalists, sound and set lists.'],
  ['people', 'Is there a leadership or ministry team?', 'Leaders, altar counselors, prayer team, security, hosts.'],
  ['prayer', 'Will a prayer team cover this event?', 'Scripture, declarations, and the people and needs you’re interceding for.'],
  ['food', 'Will people bring meals?', 'Meal and dish sign-ups on the volunteer page.'],
  ['vendors', 'Will you hire vendors or work with outside contacts?', 'Costs, payments, who pays and when it’s due.'],
  ['equipment', 'Will you need equipment?', 'Tents, chairs, sound, and what gets loaded and returned.'],
  ['money', 'Will you track money?', 'Budget, payments, offerings and expenses.'],
  ['followup', 'Will you collect connection cards?', 'Guests fill them out on their phone.'],
  ['calendar', 'Do you need a schedule?', 'Setup, sound checks, rehearsals and services.'],
  ['agenda', 'Will there be an agenda or order of service?', 'Each segment and who leads it: opening prayer, worship, housekeeping, the message.']
];
var HEART_FIELDS = [
  { k: 'theme', label: 'Theme', ph: 'Let His Presence Fall', hint: 'A short line the whole team can remember.' },
  { k: 'purpose', label: 'Purpose', type: 'textarea', ph: 'The purpose of this event is to give God glory, to see the lost saved and the sick healed.', hint: 'Why you’re doing this. Shown to your team on the event Overview, not on public pages.' }];
var WIZ_STEPS = [
  { t: 'Name', q: 'What’s the event called?', f: [{ k: 'title', label: 'Event Name', auto: true, ph: 'Annual Tent Revival' }] },
  { t: 'When', q: 'When is it?', f: [{ k: 'starts_on', label: 'First Day', type: 'date', half: true }, { k: 'ends_on', label: 'Last Day', type: 'date', half: true, hint: 'Leave empty for one day.' }, { k: 'start_time', label: 'Starts', type: 'time', half: true }, { k: 'end_time', label: 'Ends', type: 'time', half: true }, { html: sessField }] },
  { t: 'Where', q: 'Where is it?', f: [{ k: 'place', label: 'Place', ph: 'Miller Field', auto: true }, { k: 'address', label: 'Address', ph: '1200 Mill Rd, Fairview, OH', hint: 'Used for directions on the share pages.' }] },
  { t: 'Needs', q: 'What will this event have?', needs: true },
  { t: 'Goals', q: 'Set your targets.', goals: true },
  { t: 'Share Page', q: 'What should people see when they scan the QR code?', f: [{ k: 'about', label: 'About This Event', type: 'textarea', ph: 'Four nights of worship, preaching and prayer under the big tent. Everyone is welcome.' }, { k: 'contact_line', label: 'Questions Contact', ph: 'Questions? Text Steve at (555) 555-0142' }, { k: 'is_open', label: 'Open sign-ups and RSVPs right away', type: 'check' }] },
  { t: 'Heart', q: 'What’s the heart of this event? (Optional)', f: HEART_FIELDS },
  { t: 'Review', q: 'Look it over.', review: true }
];
function goalFields() {
  var n = S.wiz.v.needs, f = [];
  if (n.volunteers) f.push({ k: 'volunteer_goal', label: 'Volunteers Needed', type: 'int', half: true, ph: '60', hint: 'Required. Tracked on the event and the volunteer page.' });
  if (n.guests) f.push({ k: 'seats', label: 'Seats Or Expected Guests', type: 'int', half: true, ph: '300', hint: n.volunteers ? 'Per day.' : 'Per day. Used for RSVPs.' });
  if (n.money) { f.push({ k: 'budget', label: 'Budget', type: 'money', half: true }); f.push({ k: 'giving_link', label: 'Online Giving Link', type: 'url', half: true, ph: 'https://…' }); }
  return f;
}
function wizFields() { var st = WIZ_STEPS[S.wiz.step]; return st.goals ? goalFields() : st.f || []; }
function newEventWizard() {
  S.sess = []; S.wiz = { step: 0, err: '', v: { is_open: true, giving_link: org().giving_link || '', needs: {} } };
  openSheet(wizHtml, wizCreate, { wizard: true });
}
function wizKeep() { var f = wizFields(); if (f.length && $('#layer .sheet')) { S.wiz.v = readForm(f, S.wiz.v); sessRead(); } }
function wizCheck() {
  var st = WIZ_STEPS[S.wiz.step], v = S.wiz.v;
  if (st.t === 'Name' && !String(v.title || '').trim()) return 'Give the event a name.';
  if (st.t === 'When') { if (!v.starts_on) return 'Pick the first day.'; if (v.ends_on && v.ends_on < v.starts_on) return 'The last day can’t be before the first day.'; var sc = sessClean(v); if (typeof sc === 'string') return sc; S.sess = sc; }
  if (st.needs) { var miss = WIZ_NEEDS.filter(function (n) { return v.needs[n[0]] == null; }); if (miss.length) return 'Answer yes or no for each one. ' + plural(miss.length, 'question') + ' left.'; if (!WIZ_NEEDS.some(function (n) { return v.needs[n[0]]; })) return 'Pick at least one thing this event will have.'; }
  if (st.goals && v.needs.volunteers && !(v.volunteer_goal > 0)) return 'How many volunteers do you need?';
  return '';
}
function wizMove(d) {
  wizKeep();
  if (d > 0) { var m = wizCheck(); if (m) { S.sheet.err = m; refreshSheetErr(); var e1 = $('#layer .sheet .err'); if (e1) e1.scrollIntoView({ block: 'nearest' }); return; } }
  var s = S.wiz.step + d;
  if (WIZ_STEPS[s] && WIZ_STEPS[s].goals && !goalFields().length) s += d;
  S.wiz.step = Math.max(0, Math.min(WIZ_STEPS.length - 1, s)); S.wiz.err = ''; S.sheet.err = ''; redrawSheet();
  var sh = $('#layer .sheet'); if (sh) sh.scrollTop = 0;
}
function wizTime(v) {
  var ss = v.sessions || (S.wiz && S.wiz.v === v ? S.sess : null) || [];
  if (ss.length > 1) return plural(ss.length, 'session');
  if (!v.start_time) return '';
  var t = fmtTime(v.start_time) + (v.end_time ? ' – ' + fmtTime(v.end_time) : '');
  return v.ends_on && v.ends_on > v.starts_on ? 'Nightly, ' + t : t;
}
function wizHtml() {
  var w = S.wiz, st = WIZ_STEPS[w.step], v = w.v, n = WIZ_STEPS.length, body = '';
  if (st.needs) {
    body = '<div class="wiz-presets"><span>Quick fill:</span>' + Object.keys(PRESETS).map(function (k) { return '<button type="button" class="chip" data-a="wiz-preset" data-v="' + k + '">' + esc(PRESETS[k].label) + '</button>'; }).join('') + '</div>' +
      '<div class="yn-list">' + WIZ_NEEDS.map(function (q) {
        var a = v.needs[q[0]];
        return '<div class="yn' + (a == null ? '' : a ? ' yes' : ' no') + '"><div class="main"><b>' + esc(q[1]) + '</b><span>' + esc(q[2]) + '</span></div><div class="yn-btns" role="group" aria-label="' + esc(q[1]) + '">' +
          '<button type="button" data-a="wiz-yn" data-id="' + q[0] + '" data-v="1" aria-pressed="' + (a === true) + '">Yes</button><button type="button" data-a="wiz-yn" data-id="' + q[0] + '" data-v="0" aria-pressed="' + (a === false) + '">No</button></div></div>';
      }).join('') + '</div>';
  } else if (st.review) {
    var yes = WIZ_NEEDS.filter(function (q) { return v.needs[q[0]]; }).map(function (q) { return (SECTIONS.find(function (s) { return s[0] === q[0]; }) || [, q[0]])[1]; });
    var line = function (step, k, val) { return '<button class="rv" data-a="wiz-go" data-v="' + step + '"><span class="k">' + esc(k) + '</span><span class="v">' + (val ? esc(val) : '<i>Not set</i>') + '</span><span class="e">Edit</span></button>'; };
    body = '<div class="review">' + line(0, 'Name', v.title) + line(1, 'When', [fmtRange(v.starts_on, v.ends_on || v.starts_on), wizTime(v)].filter(Boolean).join(' · ') + ((S.sess || []).length ? ': ' + S.sess.map(function (x) { return x.title; }).join(', ') : '')) + line(2, 'Where', [v.place, v.address].filter(Boolean).join(', ')) +
      line(3, 'Includes', yes.join(', ')) + (goalFields().length ? line(4, 'Goals', [v.needs.volunteers ? v.volunteer_goal + ' volunteers' : '', v.needs.guests && v.seats ? v.seats + ' seats a day' : '', v.needs.money && v.budget ? money(v.budget) + ' budget' : ''].filter(Boolean).join(' · ')) : '') +
      line(5, 'Share Page', v.about || v.contact_line ? [v.about, v.contact_line].filter(Boolean).join(' ') : '') + line(6, 'Heart', [v.theme, v.purpose].filter(Boolean).join(' · ')) + '</div>' +
      '<div class="card tip"><b>Ready To Share</b><p class="small muted">' + esc([v.needs.volunteers || v.needs.food ? 'A volunteer QR code' : '', v.needs.guests ? 'a guest RSVP QR code' : '', v.needs.followup ? 'a connection card QR code' : ''].filter(Boolean).join(', ').replace(/^a/, 'A') || 'Your event workspace') + ' will be set up with these details.' + (v.needs.volunteers ? ' Add specific spots like Parking or Greeters any time; until then people can sign up for the general volunteer team.' : '') + '</p></div>';
  } else body = formBody(wizFields(), v);
  var pct = Math.round(100 * (w.step + 1) / n);
  return '<h3>New Event</h3><div class="wiz-head"><div class="wiz-step">Step ' + (w.step + 1) + ' of ' + n + ' · ' + esc(st.t) + '</div><div class="wiz-bar"><i style="width:' + pct + '%"></i></div><div class="wiz-q">' + esc(st.q) + '</div></div>' + body +
    '<div class="acts">' + (w.step ? '<button class="btn plain" data-a="wiz-back">Back</button>' : '<button class="btn plain" data-a="close">Cancel</button>') + '<span class="grow"></span>' +
    (st.review ? '<button class="btn" data-a="sheet-save">Create Event</button>' : '<button class="btn" data-a="wiz-next">Next</button>') + '</div>';
}
function wizCreate() {
  var v = S.wiz.v, nd = v.needs;
  S.wiz.ids = S.wiz.ids || { ev: uuid(), slug: slugFor(v.title), items: [] };
  var ev = { id: S.wiz.ids.ev, org_id: org().id, title: String(v.title).trim(), slug: S.wiz.ids.slug, starts_on: v.starts_on, ends_on: v.ends_on || v.starts_on, start_time: v.start_time || null, end_time: v.end_time || null, sessions: S.sess || [], time_label: wizTime(v), place: v.place || '', address: v.address || '',
    about: v.about || '', contact_line: v.contact_line || '', theme: v.theme || '', purpose: v.purpose || '', giving_link: nd.money ? v.giving_link || '' : (org().giving_link || ''), budget: nd.money ? num(v.budget) : 0, is_open: v.is_open !== false,
    volunteer_goal: nd.volunteers ? Math.max(0, Math.min(10000, v.volunteer_goal || 0)) : 0, notes: '',
    sections: WIZ_NEEDS.filter(function (q) { return nd[q[0]]; }).map(function (q) { return q[0]; }).concat(['v2']) };
  return save('ed_events', ev, 'Event created').then(function (r) {
    var adds = [], days = [], d = r.starts_on, tl = r.time_label.replace(/^Nightly, /, '');
    while (d && d <= r.ends_on && days.length < 14) { days.push(d); d = addDays(d, 1); }
    if (nd.volunteers && r.volunteer_goal) adds.push({ event_id: r.id, kind: 'serve', title: 'Volunteer Team', on_date: null, time_label: '', needed: Math.min(5000, r.volunteer_goal), notes: 'Serve wherever you’re needed. The team will reach out with details.', sort: 0 });
    var ss = r.sessions || [], seats = Math.max(1, Math.min(5000, v.seats || 200));
    if (nd.guests && ss.length) ss.forEach(function (x, i) { adds.push({ event_id: r.id, kind: 'attend', title: x.title, on_date: x.on_date || r.starts_on, time_label: sessTime(x), start_time: x.start || null, end_time: x.end || null, needed: seats, notes: '', sort: 10 + i }); });
    else if (nd.guests) days.forEach(function (x, i) { adds.push({ event_id: r.id, kind: 'attend', title: days.length > 1 ? 'Night ' + (i + 1) : 'RSVP', on_date: x, time_label: tl, needed: Math.max(1, Math.min(5000, v.seats || 200)), notes: '', sort: 10 + i }); });
    adds.forEach(function (it, i) { it.id = S.wiz.ids.items[i] = S.wiz.ids.items[i] || uuid(); });
    return adds.reduce(function (p, it) { return p.then(function () { return DB.save('ed_items', it).then(function (row) { put('ed_items', row); }); }); }, Promise.resolve()).then(function () { closeSheet(); S.wiz = null; openEvent(r.id); });
  }).catch(function () {});
}
function eventMenu() {
  var e = S.ev;
  openSheet('<h3>' + esc(e.title) + '</h3><div class="list menu">' +
    row({ act: 'edit-event', id: e.id, title: 'Edit Details And Tabs', sub: 'Name, dates, place, budget and which tabs this event uses' }) +
    row({ act: 'renew-event', id: e.id, title: 'Start Next Year', sub: 'For an annual event: new dates, tasks and checklists reset, sign-ups cleared' }) +
    row({ act: 'copy-event', id: e.id, title: 'Duplicate As A New Event', sub: 'Use this event as a template for another one' }) +
    (window.ED_DEMO ? '' : row({ act: 'popout', id: e.id, title: 'Open In A New Window', sub: 'Keep the ministry view open beside it' })) +
    (canAdmin() ? row({ act: 'delete-event', id: e.id, title: '<span class="danger">Delete Event</span>' }) : '') +
    '</div><div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Done</button></div>');
}
function renewEvent() {
  var e = S.ev, len = e.starts_on && e.ends_on ? dayDiff(e.ends_on, e.starts_on) : 0;
  var nextStart = e.starts_on ? addDays(e.starts_on, 364) : TODAY;
  var fields = [
    { k: 'start', label: 'New First Day', type: 'date', half: true, def: nextStart }, { k: 'end', label: 'New Last Day', type: 'date', half: true, def: addDays(nextStart, len) },
    { k: 'clear_signups', label: 'Clear volunteer and meal sign-ups', type: 'check', def: true },
    { k: 'clear_volunteers', label: 'Remove assigned volunteers', type: 'check', def: true },
    { k: 'clear_speakers', label: 'Remove speakers (you’ll book new ones)', type: 'check', def: false },
    { k: 'clear_money', label: 'Clear offerings and expenses', type: 'check', def: true },
    { k: 'clear_setlists', label: 'Clear set lists', type: 'check', def: true },
    { k: 'clear_cards', label: 'Clear connection cards (finish follow-up first)', type: 'check', def: false }];
  openSheet(function () {
    return '<h3>Start Next Year</h3><p class="lead">Keeps your plan: the schedule, tasks, team, vendors, contacts and equipment list. Moves every date to the new year and resets tasks, equipment checks and vendor payments.</p>' + formBody(fields, {}) + sheetFoot(false, 'Start Next Year');
  }, function () {
    var v = readForm(fields, {}); if (!v.start) { sheetErr('Pick the new first day.'); return; }
    if (v.end && v.end < v.start) { sheetErr('The last day can’t be before the first day.'); return; }
    var opts = {}; ['clear_signups', 'clear_volunteers', 'clear_speakers', 'clear_money', 'clear_setlists', 'clear_cards'].forEach(function (k) { opts[k] = !!v[k]; });
    return busy(DB.rpc('ed_renew_event', { p_event: e.id, p_start: v.start, p_end: v.end || null, p_opts: opts }), 'Ready for ' + v.start.slice(0, 4)).then(function () { closeSheet(); return loadAll(); }).then(function () { S.ev = byId('ed_events', e.id); S.evTab = 'overview'; render(); }).catch(function () {});
  });
}
function copyEvent() {
  var e = S.ev, fields = [{ k: 'title', label: 'New Event Name', auto: true, def: e.title + ' (Copy)' }, { k: 'start', label: 'First Day', type: 'date', def: e.starts_on || TODAY }];
  openSheet(function () { return '<h3>Duplicate As A New Event</h3><p class="lead">Copies the schedule, tasks, agenda, team, vendors, contacts, equipment list and sign-up spots. Sign-ups, money and connection cards are not copied.</p>' + formBody(fields, {}) + sheetFoot(false, 'Duplicate'); },
    function () {
      var v = readForm(fields, {}); if (!v.title) { sheetErr('Give the new event a name.'); return; }
      return busy(DB.rpc('ed_copy_event', { p_event: e.id, p_title: v.title, p_start: v.start || null }), 'Event created').then(function (id) { closeSheet(); return loadAll().then(function () { openEvent(id); }); }).catch(function () {});
    });
}

/* ================================================================ CSV + clipboard */
function csv(rows) { return rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n'); }
var CRC_T = null;
function crc32(b) { if (!CRC_T) { CRC_T = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_T[n] = c >>> 0; } } var x = -1; for (var i = 0; i < b.length; i++) x = (x >>> 8) ^ CRC_T[(x ^ b[i]) & 255]; return (x ^ -1) >>> 0; }
// A plain (stored, uncompressed) .zip: opens on any phone or computer, no library needed.
function makeZip(files) {
  var enc = new TextEncoder(), parts = [], dir = [], off = 0, d = new Date(), dt0 = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)), dd0 = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate());
  var u16 = function (v) { return [v & 255, (v >>> 8) & 255]; }, u32 = function (v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; };
  files.forEach(function (f) {
    var name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
    var head = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(dt0), u16(dd0), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
    parts.push(new Uint8Array(head), name, data);
    dir.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(dt0), u16(dd0), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), name);
    off += head.length + name.length + data.length;
  });
  var dsize = dir.reduce(function (s, x) { return s + x.length; }, 0);
  return new Blob(parts.concat(dir, [new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(dsize), u32(off), u16(0)))]), { type: 'application/zip' });
}
function backupFiles() {
  var ev = {}; T('ed_events').forEach(function (e) { ev[e.id] = e; });
  var et = function (r) { return (ev[r.event_id] || {}).title || ''; }, ed = function (r) { return (ev[r.event_id] || {}).starts_on || ''; };
  var item = {}; T('ed_items').forEach(function (i) { item[i.id] = i; });
  var pname = function (t, id) { var r = byId(t, id); return r ? r.name : ''; };
  var sheet = function (name, head, rows) { return { name: name + '.csv', data: '﻿' + csv([head].concat(rows)) }; };
  var files = [
    sheet('contacts', ['Name', 'Type', 'Title Or Role', 'Organization', 'Phone', 'Email', 'Address', 'Groups', 'Status', 'Background Check Cleared', 'Background Check Expires', 'Notes'],
      T('ed_people').map(function (r) { return [r.name, personTypes(r).map(ctypeOne).join(', '), r.title, '', r.phone, r.email, r.address, (r.groups || []).join(', '), r.status === 'previous' ? 'Previous' : 'Current', r.bg_cleared_on || '', bgExpires(r), r.notes]; })
        .concat(T('ed_vendors').map(function (r) { return [r.name, 'Vendor', r.category, r.contact_name, r.phone, r.email, r.address, '', '', '', '', r.notes]; }))
        .concat(T('ed_contacts').map(function (r) { return [r.name, 'Other', r.role, r.organization, r.phone, r.email, r.address, '', '', '', '', r.notes]; }))),
    sheet('events', ['Event', 'Starts', 'Ends', 'Time', 'Place', 'Address', 'Theme', 'Budget', 'Volunteer Goal', 'About', 'Notes For Next Year'],
      T('ed_events').map(function (e) { return [e.title, e.starts_on, e.ends_on, e.time_label, e.place, e.address, e.theme || '', e.budget || '', e.volunteer_goal || '', e.about, e.debrief || '']; })),
    sheet('tasks', ['Event', 'Event Date', 'Task', 'Segment', 'Area', 'Due', 'Time', 'Assigned To', 'People Needed', 'Created By', 'Done', 'Notes'],
      T('ed_tasks').map(function (t) { return [et(t), ed(t), t.title, t.phase, t.area || '', t.due_on || '', t.due_time || '', t.owner || '', t.needed || 1, t.task_owner || '', t.done ? 'Yes' : '', t.notes]; })),
    sheet('sign-ups', ['Event', 'What', 'Kind', 'Date', 'Time', 'Name', 'Phone', 'Email', 'Note', 'Party', 'Checked In'],
      T('ed_signups').map(function (s) { var i = item[s.item_id] || {}; return [et(s), i.title, { serve: 'Volunteer', meal: 'Meal', attend: 'RSVP' }[i.kind] || i.kind, i.on_date || '', i.time_label || '', s.name, s.phone, s.email, s.note, s.party || 1, s.checked_in_at ? 'Yes' : '']; })),
    sheet('event-team', ['Event', 'Name', 'Team', 'Role', 'Days', 'Amount', 'Payment Status', 'Who Pays', 'Due'],
      T('ed_event_people').map(function (x) { return [et(x), pname('ed_people', x.person_id), teamLabel(x.team), x.role, x.days, x.amount || '', x.pay_status, x.payer, x.due_on || '']; })),
    sheet('money', ['Event', 'Kind', 'Who Or What', 'Amount', 'Paid', 'Status', 'Who Pays', 'Due', 'Notes'],
      T('ed_event_vendors').map(function (x) { return [et(x), 'Vendor', pname('ed_vendors', x.vendor_id) + (x.service ? ': ' + x.service : ''), x.cost, x.paid, x.pay_status, x.payer, x.due_on || '', x.notes]; })
        .concat(T('ed_event_people').filter(function (x) { return num(x.amount); }).map(function (x) { return [et(x), 'Speaker Or Team', pname('ed_people', x.person_id), x.amount, '', x.pay_status, x.payer, x.due_on || '', x.notes]; }))
        .concat(T('ed_expenses').map(function (x) { return [et(x), 'Expense', x.description, x.amount, '', x.pay_status, x.payer, x.due_on || '', x.notes]; }))),
    sheet('offerings', ['Event', 'Service', 'Date', 'Cash', 'Checks', 'Online', 'Other', 'Counted By', 'Deposited', 'Notes'],
      T('ed_offerings').map(function (o) { return [et(o), o.service, o.on_date || '', o.cash, o.checks, o.online, o.other, [o.counter1, o.counter2].filter(Boolean).join(' and '), o.deposited ? 'Yes' : '', o.notes]; })),
    sheet('connection-cards', ['Event', 'Name', 'Phone', 'Email', 'Responses', 'Prayer Request', 'Status', 'Follow Up By', 'Follow Up Date', 'Notes'],
      T('ed_cards').map(function (c) { return [et(c), c.name, c.phone, c.email, (c.responses || []).join('; '), c.prayer, c.status, c.follow_up_by, c.follow_up_on || '', c.notes]; })),
    sheet('prayer', ['Event', 'Kind', 'Title', 'Details', 'For', 'Follow Up', 'What God Did', 'Private'],
      T('ed_prayer').map(function (p) { return [et(p), { intercede: 'Prayer Need', declare: 'Declaration', verse: 'Scripture' }[p.kind] || p.kind, p.title, p.body, p.person_id ? pname('ed_people', p.person_id) : '', p.follow_up_on || '', p.answer, p.private ? 'Yes' : '']; })),
    sheet('schedule', ['Event', 'Date', 'Starts', 'Ends', 'What', 'Where', 'In Charge', 'Notes'],
      T('ed_schedule').map(function (s) { return [et(s), s.on_date, s.start_time, s.end_time, s.title, s.location, s.owner, s.notes]; })),
    sheet('agenda', ['Event', 'Day', 'Order', 'Time', 'Segment', 'Led By', 'Minutes', 'Notes'],
      T('ed_agenda').map(function (x) { var e = byId('ed_events', x.event_id); return [et(x), agDay(x, evDays(e)) || '', (x.sort || 0) + 1, x.start_time || '', x.title, x.leader, x.minutes, x.notes]; })),
    sheet('equipment', ['Item', 'Quantity', 'Category', 'Stored At', 'Condition', 'Notes'],
      T('ed_equipment').map(function (x) { return [x.name, x.quantity, x.category, x.location, x.condition, x.notes]; })),
    sheet('budget', ['Year', 'Line', 'Planned', 'Event', 'Notes'],
      T('ed_budget').map(function (b) { return [b.year, b.name, b.planned, b.event_id ? (ev[b.event_id] || {}).title || '' : '', b.notes]; }))
  ];
  var o = Object.assign({}, org()); delete o.logo;
  files.push({ name: 'full-backup.json', data: JSON.stringify({ app: 'Table & Task', made: new Date().toISOString(), ministry: o, tables: S.db }, null, 1) });
  files.push({ name: 'READ ME.txt', data: 'Table & Task backup of ' + (org().name || 'your ministry') + ', made ' + new Date().toLocaleString('en-US') + '.\r\n\r\nEach .csv file opens in Excel, Numbers or Google Sheets.\r\nfull-backup.json is a complete copy of every record, for restoring or moving to another system.\r\nKeep this file somewhere safe: it has names, phone numbers and prayer requests.\r\n' });
  return files;
}
/* Restore: reads full-backup.json out of a backup .zip this app made (or the .json itself) and saves every record in it again.
   Nothing is deleted; a record that still exists goes back to its backed-up values, and a deleted one comes back. */
var RESTORE_ORDER = ['ed_people', 'ed_vendors', 'ed_contacts', 'ed_equipment', 'ed_events', 'ed_budget', 'ed_event_people', 'ed_event_vendors', 'ed_event_contacts', 'ed_event_equipment',
  'ed_schedule', 'ed_tasks', 'ed_agenda', 'ed_setlists', 'ed_items', 'ed_signups', 'ed_offerings', 'ed_expenses', 'ed_cards', 'ed_prayer', 'ed_todos', 'ed_gifts', 'ed_board', 'ed_meetings', 'ed_meeting_items'];
function unzipOne(buf, want) {
  var b = new Uint8Array(buf), dv = new DataView(buf), i = 0, dec = new TextDecoder();
  while (i + 30 <= b.length && dv.getUint32(i, true) === 0x04034b50) {
    var method = dv.getUint16(i + 8, true), size = dv.getUint32(i + 18, true), nl = dv.getUint16(i + 26, true), xl = dv.getUint16(i + 28, true);
    var name = dec.decode(b.subarray(i + 30, i + 30 + nl)), start = i + 30 + nl + xl;
    if (name === want) return method === 0 ? dec.decode(b.subarray(start, start + size)) : null;
    i = start + size;
  }
  return null;
}
function restoreFile(file) {
  var rd = new FileReader();
  rd.onerror = function () { toast('That file could not be read'); };
  rd.onload = function () {
    var txt = null, bk = null;
    try { txt = /\.json$/i.test(file.name) ? new TextDecoder().decode(rd.result) : unzipOne(rd.result, 'full-backup.json'); bk = txt ? JSON.parse(txt) : null; } catch (e) { bk = null; }
    if (!bk || !bk.tables || typeof bk.tables !== 'object' || !/Table & Task|Moed Ready|Gather & Govern|Tent & Table/.test(String(bk.app || ''))) { toast('That is not a backup this app made'); return; }
    var n = RESTORE_ORDER.reduce(function (c, t) { return c + (Array.isArray(bk.tables[t]) ? bk.tables[t].length : 0); }, 0);
    var when = bk.made ? new Date(bk.made).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'an unknown date';
    var other = bk.ministry && bk.ministry.id && bk.ministry.id !== org().id;
    if (other) { ask('This backup is from another ministry', 'OK', function () {}, 'It was made for ' + (bk.ministry.name || 'a different ministry') + ', so it can’t be restored here.'); return; }
    ask('Restore the backup from ' + when + '?', 'Restore', function () { return restoreBackup(bk.tables); },
      plural(n, 'record') + ' will be put back the way they were then. Changes made to those records since the backup are replaced. Nothing is deleted.');
  };
  rd.readAsArrayBuffer(file);
}
function restoreBackup(tables) {
  var oid = org().id, jobs = [], okN = 0, badN = 0;
  RESTORE_ORDER.forEach(function (t) { (Array.isArray(tables[t]) ? tables[t] : []).forEach(function (r) { if (r && r.id) jobs.push([t, r]); }); });
  var step = function (i) {   // eight at a time, never mixing tables, so parents are in place before the rows that point at them
    if (i >= jobs.length) return Promise.resolve();
    var t = jobs[i][0], batch = []; while (batch.length < 8 && i + batch.length < jobs.length && jobs[i + batch.length][0] === t) batch.push(jobs[i + batch.length][1]);
    S.toast = 'Restoring ' + (i + 1) + ' of ' + jobs.length + '…'; renderLayer();
    return Promise.all(batch.map(function (r) { var row = Object.assign({}, r); if ('org_id' in row) row.org_id = oid; return DB.save(t, row).then(function () { okN++; }, function () { badN++; }); })).then(function () { return step(i + batch.length); });
  };
  S.busy = true; renderLayer();
  return step(0).then(function () { return DB.mode === 'cloud' ? loadAll() : null; })
    .catch(function () {}).then(function () {
      if (DB.mode !== 'cloud') RESTORE_ORDER.forEach(function (t) { (Array.isArray(tables[t]) ? tables[t] : []).forEach(function (r) { if (r && r.id) put(t, Object.assign({}, byId(t, r.id) || {}, r)); }); });
      S.busy = false; saveSnap(); render(); toast('Restored ' + plural(okN, 'record') + (badN ? '. ' + badN + ' could not be restored' : ''));
    });
}
function downloadBackup() {
  if (window.ED_DEMO) { toast('Downloads work in the installed app'); return; }
  var name = 'table-and-task-backup-' + TODAY + '.zip';
  downloadBlob(name, makeZip(backupFiles())); lset('ed.backup.at', String(Date.now())); render(); toast('Backup saved');
}
function downloadBlob(name, blob) {
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function download(name, text) {
  if (window.ED_DEMO) { toast('Downloads work in the installed app'); return; }
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function copyText(text, msg) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { toast(msg || 'Link copied'); }, function () { toast('Press and hold the text to copy it'); }); }
// The same three ways out for everything you can share: copy as text, send with the phone's share menu, print or save as a PDF.
function shareTools(kind, id, extra) {
  return '<div class="qr-tools">' + (extra || '') + '<button class="btn sm plain" data-a="out-copy" data-v="' + kind + '" data-id="' + id + '">' + IC.list + ' Copy Text</button>' +
    (navigator.share && !window.ED_DEMO ? '<button class="btn sm plain" data-a="out-share" data-v="' + kind + '" data-id="' + id + '">' + IC.share + ' Share</button>' : '') +
    '<button class="btn sm" data-a="out-print" data-v="' + kind + '" data-id="' + id + '">Print Or PDF</button></div>' +
    (window.ED_DEMO ? '<p class="small muted center" style="margin:8px 0 0">Printing, PDFs and the phone’s share menu work in the app, not in this demo.</p>' : '');
}
function inviteText(k) {
  var e = S.ev, o = org() || {};
  return [o.name ? o.name + ' · ' + e.title : e.title, [fmtRange(e.starts_on, e.ends_on), e.time_label].filter(Boolean).join(' · '), [e.place, e.address].filter(Boolean).join(', '), '', SHARE[k][2] + ':', pubUrl(k)].filter(function (x, i) { return x || i === 3; }).join('\n');
}
function posterHtml(k) {
  var url = pubUrl(k), o = org() || {};
  return (o.logo ? '<img class="plogo-big" src="' + esc(o.logo) + '" alt="">' : '') + '<p class="pmin">' + esc(o.name || '') + '</p><h1>' + esc(S.ev.title) + '</h1><p>' + esc(SHARE[k][2]) + '</p><div class="qrbig">' + qrSvg(url) + '</div><p class="url">' + esc(url) + '</p>';
}
function listOf(id) {
  if (id === 'me') { var me = myMember(); return { title: 'My List · ' + (me.name || ''), text: stuffText((me.name || 'My') + '’s list · ' + ((org() || {}).name || ''), stuffFor(myRefs(), myNames())) }; }
  var c = refContact(id) || { name: '' };
  return { title: c.name + '’s List', text: stuffText(c.name + '’s list · ' + ((org() || {}).name || ''), stuffFor([id], [c.name.toLowerCase()])) };
}
function outOf(kind, id) { if (kind === 'mine') { var l = listOf(id); l.html = '<div class="printdoc"><pre class="plist">' + esc(l.text) + '</pre></div>'; return l; } return kind === 'qr' ? { title: SHARE[id][0] + ' · ' + S.ev.title, text: inviteText(id) } : docBuild(id); }
