/* Table & Task: the event workspace. Overview, Plan, Contacts, Prayer, Money, Share And Print. */
/* ================================================================ event workspace */
var AREAS = [['overview', 'Overview'], ['plan', 'Plan'], ['people', 'Contacts'], ['prayer', 'Prayer'], ['money', 'Money']];
var AREA_SUBS = {
  plan: [['tasks', 'Tasks', 'tasks'], ['schedule', 'Schedule', 'sched'], ['setlists', 'Set Lists', 'worship'], ['equipment', 'Equipment', 'equipment']],
  people: [['team', 'Team', 'team'], ['volunteers', 'Volunteers', 'vols'], ['guests', 'Guests', 'gst'], ['vendors', 'Vendors', 'vendors'], ['contacts', 'Other', 'vendors']],
  prayer: [['intercede', 'Intercession', 'prayer'], ['declare', 'Declarations', 'prayer'], ['verse', 'Scripture', 'prayer']]
};
var GUEST_SUBS = { attending: 1, checkin: 1, followup: 1 };
var JUMP = { calendar: ['plan', 'schedule'], tasks: ['plan', 'tasks'], agenda: ['plan', 'schedule'], setlists: ['plan', 'setlists'], equipment: ['plan', 'equipment'], people: ['people', 'team'], team: ['people', 'team'], vendors: ['people', 'vendors'], contacts: ['people', 'contacts'], food: ['people', 'volunteers'], signups: ['people', 'volunteers'], volunteers: ['people', 'volunteers'], guests: ['people', 'guests'], attending: ['people', 'guests'], checkin: ['people', 'guests'], followup: ['people', 'guests'], share: ['people', 'guests'], money: ['money'], payments: ['money'], prayer: ['prayer', 'intercede'], intercede: ['prayer', 'intercede'], declare: ['prayer', 'declare'], verse: ['prayer', 'verse'] };
function subLabel(x) { return x[0] === 'volunteers' && !on('volunteers') ? 'Meals' : x[1]; }
function subOn(x) { var k = x[2]; return k === 'always' ? true : k === 'vols' ? (on('volunteers') || on('food')) : k === 'team' ? (on('people') || on('speakers') || on('worship')) : k === 'gst' ? (on('guests') || on('followup')) : k === 'sched' ? (on('calendar') || on('agenda')) : on(k); }
function areaSubs(k) { return (AREA_SUBS[k] || []).filter(subOn).map(function (x) { return [x[0], subLabel(x), x[2]]; }); }
function areaOn(k) { return k === 'overview' || (k === 'money' ? on('money') && canAdmin() : areaSubs(k).length > 0); }
function goArea(key) {
  if (key === 'sharepage') { S.evTab = 'share'; return; }
  if (AREAS.some(function (x) { return x[0] === key; })) { S.evTab = key; return; }
  var j = JUMP[key] || ['overview']; S.evTab = j[0];
  if (j[1]) S.sub['area_' + j[0]] = j[1];
  if (key === 'money' || key === 'payments') S.sub.money = 'payments';
  if (key === 'food') S.sub.signkind = 'meal';
  if (key === 'signups' || key === 'volunteers') S.sub.signkind = 'serve';
  if (GUEST_SUBS[key]) S.sub.guestsub = key === 'checkin' && !on('guests') ? 'attending' : key;
  if (key === 'checkin' && !on('guests')) { S.evTab = 'people'; S.sub.area_people = 'volunteers'; S.sub.signkind = 'checkin'; }
}
function hidden(fn) { S.hideSub = true; try { return fn(); } finally { S.hideSub = false; } }
function viewWorkspace() {
  var e = S.ev = byId('ed_events', S.ev.id) || S.ev;
  var areas = AREAS.filter(function (x) { return areaOn(x[0]); });
  if (S.evTab !== 'share' && !areas.some(function (x) { return x[0] === S.evTab; })) S.evTab = 'overview';
  var menu = srchBtn() + '<button class="iconbtn' + (S.evTab === 'share' ? ' on' : '') + '" data-a="ev-tab" data-id="sharepage" aria-label="Share And Print">' + IC.share + '</button><button class="iconbtn" data-a="event-menu" aria-label="Event Menu">' + IC.more + '</button>';
  var h = head(e.title, [fmtRange(e.starts_on, e.ends_on), e.time_label, e.place].filter(Boolean).join(' · '), '<button class="iconbtn" data-a="close-event" aria-label="Back To Events">' + IC.back + '</button>', menu, org().name);
  var desk = isDesk();
  if (!desk) h = h.replace(/<\/header>$/, tabs(areas, S.evTab, 'ev-tab', 'areabar') + '</header>');
  var body;
  if (S.evTab === 'share') body = sharePage(e);
  else if (S.evTab === 'overview') body = wsOverview(e);
  else if (S.evTab === 'money') body = wsMoney(e);
  else {
    var subs = areaSubs(S.evTab), key = 'area_' + S.evTab, cur = S.sub[key];
    if (!subs.some(function (x) { return x[0] === cur; })) cur = S.sub[key] = subs[0][0];
    body = (subs.length > 1 && !desk ? tabs(subs, cur, 'sub-tab" data-k="' + key, 'subtabs') : '') + areaView(S.evTab, cur, e);
  }
  // the white plus in the header stands in for the page's own add buttons, which are hidden inside an event
  if (body.indexOf('btn sm addb') >= 0) h = h.replace('<button class="iconbtn" data-a="search"', plusBtn('Add', 'ev-plus') + '<button class="iconbtn" data-a="search"');
  return '<div class="ws">' + h + '<main>' + body + '</main></div>' + mainNav('events', 'deskonly');
}
function areaView(area, sub, e) {
  if (sub === 'schedule') return wsSchedule(e);
  if (sub === 'tasks') return wsTasks(e);
  if (sub === 'agenda') return wsAgenda(e);
  if (sub === 'setlists') return setlistsView();
  if (sub === 'team') return dirPeople(e);
  if (sub === 'guests') return guestsView(e);
  if (sub === 'vendors' || sub === 'contacts') { S.sub.vendors = sub; return hidden(function () { return wsVendors(e); }); }
  if (sub === 'equipment') return wsEquipment(e);
  if (sub === 'volunteers') return volunteersView(e);
  if (area === 'prayer') return prayerView(e, sub);
  return '';
}
function guestsView(e) {
  var kinds = [];
  if (on('guests')) kinds.push(['attending', 'Attending'], ['checkin', 'Check-In']);
  if (on('followup')) kinds.push(['followup', 'Follow-Up']);
  kinds.push(['testimonies', 'Testimonies']);
  var st = subTabs('guestsub', kinds, kinds[0][0]);
  var top = kinds.length > 1 ? st.html.replace('class="subtabs"', 'class="subtabs mini' + (kinds.length > 3 ? ' wide' : '') + '"') : '';
  if (st.cur === 'checkin') return top + checkinView(e);
  if (st.cur === 'followup') return top + wsFollowup(e);
  if (st.cur === 'testimonies') return top + wsTestimonies(e);
  return top + attendingView(e);
}
function volunteersView(e) {
  var kinds = [];
  if (on('volunteers')) kinds.push(['serve', 'Volunteers']);
  if (on('food')) kinds.push(['meal', 'Meals']);
  if (on('volunteers') && !on('guests')) kinds.push(['checkin', 'Check-In']);
  var st = subTabs('signkind', kinds, 'serve');
  var top = kinds.length > 1 ? st.html.replace('class="subtabs"', 'class="subtabs mini"') : '';
  if (st.cur === 'checkin') return top + checkinView(e);
  if (st.cur === 'meal') return top + shareBar('v') + wsFood(e);
  var av = assigned('volunteer');
  return top + shareBar('v') + goalCard(e) + secHead('Volunteer Team', addBtn('Add Volunteer', 'pick-people', 'volunteer'), av.length ? String(av.length) : '') +
    listBox(av.map(function (x) { return personRow(x); }), 'Volunteers you place yourself, from your contacts.') +
    signupBlock('serve', 'Volunteer Shifts', 'Add Shift');
}
function volCount() { return assigned('volunteer').length + evRows('ed_signups').filter(function (s) { var i = byId('ed_items', s.item_id); return i && i.kind === 'serve'; }).length; }
function goalCard(e) {
  var g = num(e.volunteer_goal), n = volCount();
  if (!g) return '<button class="goal empty-goal" data-a="set-goal"><b>Set A Volunteer Goal</b><span>How many volunteers do you need? We’ll track it here and on the sign-up page.</span></button>';
  var short = Math.max(0, g - n), pct = Math.min(100, Math.round(100 * n / g));
  return '<button class="goal' + (short ? '' : ' met') + '" data-a="set-goal"><div class="g-top"><div><div class="g-k">Volunteer Goal</div><div class="g-v"><b>' + n + '</b> of ' + g + '</div></div><div class="g-side">' + (short ? '<b>' + short + '</b> still needed' : 'Goal met') + '</div></div><div class="cd-bar"><i style="width:' + pct + '%"></i></div></button>';
}
function attendingView(e) {
  var its = evRows('ed_items').filter(function (i) { return i.kind === 'attend'; }), yes = 0, maybe = 0, no = 0;
  its.forEach(function (i) { signups(i.id).forEach(function (s) { var a = ansOf(s), n = s.party || 1; if (a === 'yes') yes += n; else if (a === 'maybe') maybe += n; else no += 1; }); });
  return shareBar('r') + (its.length ? '<div class="stats three">' + stat('Coming', yes, true) + stat('Maybe', maybe) + stat('Not Coming', no) + '</div>' : '') +
    signupBlock('attend', 'Who’s Coming', 'Add Service') +
    (its.length ? '' : '<p class="small muted">Add each service or night people can RSVP for, with how many seats you have. Guests RSVP with the link above.</p>');
}
/* Front door check-in. A greeter types a name or phone number, confirms how many came, and taps Check In.
   Someone who is not on the list is added as a walk-up, and lands on their one contact like any other sign-up. */
function checkinView(e) {
  var its0 = evRows('ed_items').filter(function (i) { return i.kind === 'attend' || i.kind === 'serve'; }), days = [];
  its0.forEach(function (i) { var d = i.on_date || ''; if (days.indexOf(d) < 0) days.push(d); }); days.sort();
  if (!days.length) return '<div class="empty card">Add RSVP services under Guests, or volunteer spots under Volunteers, then check people in here.</div>';
  var day = S.sub.ciDay != null && days.indexOf(S.sub.ciDay) >= 0 ? S.sub.ciDay : (days.indexOf(TODAY) >= 0 ? TODAY : days.find(function (d) { return d >= TODAY; }) || days[0]);
  S.sub.ciDay = day;
  var its = its0.filter(function (i) { return (i.on_date || '') === day; }), all = 0, here = 0, q = String(S.ciQ || '').toLowerCase().trim(), qd = q.replace(/\D/g, ''), shown = 0;
  var hit = function (s) { return !q || s.name.toLowerCase().indexOf(q) >= 0 || (qd.length >= 3 && String(s.phone || '').replace(/\D/g, '').indexOf(qd) >= 0) || String(s.email || '').toLowerCase().indexOf(q) >= 0; };
  function block(kind, label) {
    var list = its.filter(function (i) { return i.kind === kind; }); if (!list.length) return '';
    var out = list.map(function (i) {
      var su = signups(i.id).slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
      su.forEach(function (s) { var n = kind === 'attend' ? (s.party || 1) : 1; if (kind !== 'attend' || ansOf(s) === 'yes' || s.checked_in_at) all += n; if (s.checked_in_at) here += n; });
      var vis = su.filter(hit); shown += vis.length; if (q && !vis.length) return '';
      return '<div class="grouplbl">' + esc(i.title) + '</div>' + listBox(vis.map(function (s) {
        var att = kind === 'attend', a = ansOf(s);
        return '<div class="row">' + ck(!!s.checked_in_at, att && !s.checked_in_at ? 'checkin-ask' : 'checkin', s.id, 'Checked in') + '<button class="main" data-a="' + (att ? 'checkin-ask' : 'checkin') + '" data-id="' + s.id + '"><div class="t">' + esc(s.name) + (att && a !== 'yes' && !s.checked_in_at ? ' ' + pill(a === 'maybe' ? 'Maybe' : 'Said No', a === 'maybe' ? 'amber' : '') : '') + '</div><div class="s">' + esc([att ? 'Party of ' + (s.party || 1) : '', fmtPhone(s.phone) || s.email].filter(Boolean).join(' · ')) + '</div></button>' + (att && num(i.fee) > 0 && !s.paid ? '<button class="link" data-a="pay-signup" data-id="' + s.id + '">Owes ' + money(num(i.fee) * (s.party || 1)) + '</button>' : '') + (s.checked_in_at ? pill('Here', 'green') : '') + '</div>';
      }), 'No one yet.');
    }).join('');
    return out ? secHead(label) + out : '';
  }
  var body = block('attend', 'Guests') + block('serve', 'Volunteers'), canWalk = its.some(function (i) { return i.kind === 'attend'; });
  return '<div class="toolbar ci-tools"><label class="search">' + IC.search + '<input id="ci_q" type="search" placeholder="Name or phone number" value="' + esc(S.ciQ || '') + '" data-input="ci-q" aria-label="Find someone" autocomplete="off"></label>' +
    '<div class="filters"><label class="sr" for="ci_day">Day</label><select class="inp sm" id="ci_day" data-change="ci-day">' + days.map(function (d) { return '<option value="' + d + '"' + (d === day ? ' selected' : '') + '>' + esc(d ? fmtLong(d) : 'No Date') + '</option>'; }).join('') + '</select>' +
    (canWalk ? '<button class="btn sm" data-a="walkup">' + IC.plus + ' Add Walk-Up</button>' : '') + '</div></div>' +
    '<div class="stats">' + stat('Expected', all) + stat('Checked In', here, true) + stat('Not Here Yet', Math.max(0, all - here)) + '</div>' +
    (q && !shown ? '<div class="empty card">No one matches “' + esc(S.ciQ) + '”.' + (canWalk ? ' <button class="link" data-a="walkup">Add them as a walk-up</button>' : '') + '</div>' : body);
}
// Confirm how many actually came, then check the party in.
function checkinAsk(id) {
  var s = byId('ed_signups', id); if (!s) return;
  if (s.checked_in_at) { toast(s.name + ' is already checked in. Tap the check mark to undo.'); return; }
  var it = byId('ed_items', s.item_id), said = s.party || 1;
  openSheet(function () {
    return '<h3>' + esc(s.name) + '</h3><p class="lead">' + esc([it ? it.title : '', ansOf(s) === 'maybe' ? 'Answered maybe' : ansOf(s) === 'no' ? 'Answered no' : '', fmtPhone(s.phone)].filter(Boolean).join(' · ')) + '</p>' +
      '<div class="fgrid"><div class="fld full"><label for="ci_party">How Many Are Here?</label><div class="partyrow"><button type="button" class="btn plain" data-a="ci-step" data-v="-1" aria-label="One fewer">−</button><input class="inp" id="ci_party" type="number" inputmode="numeric" min="1" max="50" value="' + said + '"><button type="button" class="btn plain" data-a="ci-step" data-v="1" aria-label="One more">+</button></div><span class="hint">They said ' + said + ' when they signed up. Change it if that is different today.</span></div></div>' +
      '<div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Cancel</button><button class="btn" data-save data-a="sheet-save">Check In</button></div>';
  }, function () {
    var n = Math.max(1, Math.min(50, parseInt($('#ci_party').value, 10) || 1)), v = Object.assign({}, s, { party: n, checked_in_at: new Date().toISOString() });
    return busy(DB.save('ed_signups', v), s.name + ' checked in').then(function (x) { put('ed_signups', x && x.id ? x : v); S.ciQ = ''; closeSheet(); render(); buzz(); });
  });
}
function walkupSheet() {
  var day = S.sub.ciDay || '', its = evRows('ed_items').filter(function (i) { return i.kind === 'attend' && (i.on_date || '') === day; }); if (!its.length) return;
  var q = String(S.ciQ || '').trim(), isNum = /^[\d\s().+-]{7,}$/.test(q);
  openSheet(function () {
    return '<h3>Add A Walk-Up</h3><p class="lead">For someone who is here and not on the list. They are checked in right away.</p><div class="fgrid">' +
      (its.length > 1 ? '<div class="fld full"><label for="wu_item">Service</label><select class="inp" id="wu_item">' + its.map(function (i) { return '<option value="' + i.id + '">' + esc(i.title + (i.time_label ? ' · ' + i.time_label : '')) + '</option>'; }).join('') + '</select></div>' : '') +
      '<div class="fld full"><label for="wu_name">Name</label><input class="inp" id="wu_name" maxlength="80" autocomplete="off" value="' + esc(isNum ? '' : q) + '"></div>' +
      '<div class="fld"><label for="wu_phone">Phone</label><input class="inp" id="wu_phone" type="tel" maxlength="20" autocomplete="off" value="' + esc(isNum ? fmtPhone(q) : '') + '" placeholder="(555) 555-0100"></div>' +
      '<div class="fld"><label for="wu_party">How Many Are Here?</label><input class="inp" id="wu_party" type="number" inputmode="numeric" min="1" max="50" value="1"></div>' +
      '<div class="fld full"><label for="wu_email">Email <span class="muted">(optional)</span></label><input class="inp" id="wu_email" type="email" maxlength="120" autocomplete="off"></div>' +
      '<div class="fld full"><label class="cbx"><input type="checkbox" id="wu_ok"><span>They would like to hear about future events</span></label><span class="hint">Ask first. Leave it unticked if they say no or you did not ask.</span></div>' +
      '</div>' + sheetFoot(false, 'Check In');
  }, function () {
    var name = $('#wu_name').value.trim(), it = its.length > 1 ? byId('ed_items', $('#wu_item').value) : its[0];
    if (!name) { sheetErr('Add their name.'); return; }
    var v = { event_id: S.ev.id, item_id: it.id, name: name, phone: fmtPhone($('#wu_phone').value), email: $('#wu_email').value.trim().toLowerCase(), note: 'Walk-up', party: Math.max(1, Math.min(50, parseInt($('#wu_party').value, 10) || 1)), consent: $('#wu_ok').checked, answer: 'yes', checked_in_at: new Date().toISOString() };
    return busy(DB.save('ed_signups', v), name + ' checked in').then(function (x) { put('ed_signups', x); S.ciQ = ''; closeSheet(); render(); buzz(); if (DB.mode === 'cloud' && (v.phone || v.email)) DB.list('ed_people', 'org_id', org().id).then(function (p) { S.db.ed_people = p; }, function () {}); });
  });
}
function setlistsView() {
  var sets = evRows('ed_setlists').sort(function (a, b) { return String(a.on_date || '').localeCompare(String(b.on_date || '')); });
  return secHead('Set Lists', addBtn('Add Set List', 'add-setlist')) + (sets.length ? sets.map(function (s) {
    return '<button class="card setlist" data-a="edit-setlist" data-id="' + s.id + '"><div class="sl-head"><b>' + esc(s.title || 'Set List') + '</b><span class="muted small">' + esc([s.on_date ? fmtDay(s.on_date) : '', s.rehearsal].filter(Boolean).join(' · ')) + '</span></div><ol>' + String(s.songs || '').split('\n').filter(Boolean).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></button>';
  }).join('') : '<div class="empty">No set lists yet.</div>');
}
var DIR_TEAMS = [['leader', 'Leadership', 'Who is leading this event?'], ['team', 'Ministry Team', 'Altar counselors, prayer team, security, host…'], ['speaker', 'Speakers', 'Guest and in-house speakers.'], ['worship', 'Worship Team', 'Musicians, vocalists and sound.']];
var TEAM_SEC = { leader: 'people', team: 'people', speaker: 'speakers', worship: 'worship', volunteer: 'volunteers' };
function dirPeople(e) {
  var f = S.sub.dirTeam || 'all', total = evRows('ed_event_people').filter(function (x) { return x.team !== 'volunteer'; }).length;
  var h = '<div class="toolbar"><label class="sr" for="dt_team">Team</label><select class="inp sm" id="dt_team" data-change="dir-team"><option value="all">All Team · ' + total + '</option>' + DIR_TEAMS.filter(function (t) { return on(TEAM_SEC[t[0]]); }).map(function (t) { return '<option value="' + t[0] + '"' + (f === t[0] ? ' selected' : '') + '>' + t[1] + ' · ' + assigned(t[0]).length + '</option>'; }).join('') + '</select></div>';
  DIR_TEAMS.filter(function (t) { return (f === 'all' || f === t[0]) && on(TEAM_SEC[t[0]]); }).forEach(function (t) {
    var list = assigned(t[0]);
    if (t[0] === 'speaker') list.sort(function (a, b) { return String((a.a.details || {}).date || '9').localeCompare(String((b.a.details || {}).date || '9')); });
    h += secHead(t[1], addBtn('Add', 'pick-people', t[0], '', 'Add To ' + t[1]), list.length ? String(list.length) : '') + listBox(list.map(function (x) {
      if (t[0] !== 'speaker') return personRow(x);
      var d = x.a.details || {};
      return personRow(x, esc([d.date ? fmtDay(d.date) : '', d.time, d.topic ? '“' + d.topic + '”' : ''].filter(Boolean).join(' · ')) + (num(x.a.amount) ? '<br>Honorarium ' + money(x.a.amount) + ' · ' + esc(x.a.pay_status) : ''), '',
        pill(d.status || 'Confirmed', (d.status || 'Confirmed') === 'Confirmed' ? 'green' : d.status === 'Declined' ? '' : 'amber'));
    }), t[2]);
  });
  return h;
}
function subTabs(key, list, def) { var cur = S.sub[key] || def; if (!list.some(function (x) { return x[0] === cur; })) cur = list[0][0]; S.sub[key] = cur; return { cur: cur, html: S.hideSub ? '' : tabs(list, cur, 'sub-tab" data-k="' + key, 'subtabs') }; }

/* ---------- prayer: intercession, declarations, scripture. Nothing here is checked off; it stays until you remove it. */
var PRAYER_KIND = { intercede: ['Prayer Need', 'Add Need'], declare: ['Declaration', 'Add Declaration'], verse: ['Scripture', 'Add Scripture'] };
function prayers(kind, ev) { return evRows('ed_prayer', ev).filter(function (p) { return p.kind === kind; }).sort(function (a, b) { return (a.sort || 0) - (b.sort || 0) || String(a.created_at || '').localeCompare(String(b.created_at || '')); }); }
function prayFor(p) { return p.person_id ? byId('ed_people', p.person_id) : null; }
function followDue(p) { return p.kind === 'intercede' && !p.answer && p.follow_up_on && p.follow_up_on <= TODAY; }
function prayerBar() {
  return '<button class="card praybar" data-a="doc" data-id="prayer"><span class="docic">' + IC.book + '</span><span class="main"><b>Prayer Guide</b><span>Theme, scripture, declarations and needs on one page. Copy, share or print it for the prayer team, or send it as a recap.</span></span><span class="chev">' + IC.chev + '</span></button>';
}
function clip(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; }
function prayerRow(p) {
  var who = prayFor(p), due = followDue(p);
  var sub = [who ? 'For ' + who.name : '', clip(p.answer ? 'What God did: ' + p.answer : p.body, 90), !p.answer && p.follow_up_on ? 'Follow up ' + fmtDay(p.follow_up_on, { month: 'short', day: 'numeric' }) : ''].filter(Boolean).join(' · ');
  return row({ act: 'edit-prayer', id: p.id, lead: who ? avatar(who.name, 'blue') : '<span class="prayic' + (p.answer ? ' done' : '') + '">' + (p.answer ? IC.check : IC.heart) + '</span>', title: esc(p.title), sub: esc(sub),
    right: p.answer ? pill('Answered', 'green') : due ? pill('Follow Up', 'amber') : p.private ? pill('Private', 'tone-slate') : '' });
}
function prayerView(e, kind) {
  var list = prayers(kind), lab = PRAYER_KIND[kind];
  if (kind === 'intercede') {
    var open = list.filter(function (p) { return !p.answer; }).sort(function (a, b) { return (followDue(b) ? 1 : 0) - (followDue(a) ? 1 : 0); }), done = list.filter(function (p) { return p.answer; });
    return prayerBar() + secHead('Interceding For', addBtn(lab[1], 'add-prayer', kind), open.length ? String(open.length) : '') +
      listBox(open.map(prayerRow), 'Healing, salvations, the weather, the people you meet. Add anything the prayer team should carry. Nothing here gets checked off; it stays until you remove it.') +
      (done.length ? secHead('What God Did', '', String(done.length)) + listBox(done.map(prayerRow), '') : '') +
      '<p class="small muted pray-tip">Link a need to someone in your contacts and set a follow-up date. When the day comes, it shows under Needs Attention so you can check in and hear what the Lord did.</p>';
  }
  if (kind === 'declare') return prayerBar() + secHead('Declarations', addBtn(lab[1], 'add-prayer', kind), list.length ? String(list.length) : '') +
    (list.length ? '<div class="decl-list">' + list.map(function (p, i) { return '<button class="card decl" data-a="edit-prayer" data-id="' + p.id + '"><span class="decl-n">' + (i + 1) + '</span><span class="decl-t">' + esc(p.title) + '</span></button>'; }).join('') + '</div>'
      : '<div class="empty card">What you’re declaring over this event. “The truth will come out.” “The presence of the Lord will fill this place.”</div>');
  return prayerBar() + secHead('Scripture', addBtn(lab[1], 'add-prayer', kind), list.length ? String(list.length) : '') +
    (list.length ? list.map(function (p) { return '<button class="card verse" data-a="edit-prayer" data-id="' + p.id + '">' + (p.body ? '<span class="verse-t">' + esc(p.body) + '</span>' : '') + '<span class="verse-r">' + esc(p.title) + '</span></button>'; }).join('')
      : '<div class="empty card">The verses this event stands on. Add the reference and the words, so the team can read them together.</div>');
}
/* ---------------------------------------------------------------- Bible verses
   From bible-api.com: free, no account, public-domain translations only (NIV, ESV and NLT are licensed, so they aren't offered). */
var BIBLE_TR = [['kjv', 'KJV · King James Version'], ['web', 'WEB · World English Bible'], ['bsb', 'BSB · Berean Standard Bible'], ['asv', 'ASV · American Standard Version'],
  ['bbe', 'BBE · Bible in Basic English'], ['oeb-us', 'OEB · Open English Bible'], ['darby', 'Darby Translation'], ['dra', 'DRA · Douay-Rheims'], ['rv1909', 'RV 1909 · Reina-Valera (Español)']];
function bibleTr() { var t = lget('ed.bible'); return BIBLE_TR.some(function (x) { return x[0] === t; }) ? t : 'kjv'; }
function bibleAbbr(t) { return (BIBLE_TR.find(function (x) { return x[0] === t; }) || [t, t.toUpperCase()])[1].split(' · ')[0]; }
function bibleSelect(id) { return '<select class="inp" id="' + id + '" aria-label="Translation">' + BIBLE_TR.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === bibleTr() ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>'; }
function bibleFetch(ref, tr) {
  ref = String(ref || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (!/\d/.test(ref)) return Promise.reject(new Error('Type a reference first, like John 3:16 or Psalm 23:1-3.'));
  lset('ed.bible', tr);
  return fetch('https://bible-api.com/' + encodeURIComponent(ref).replace(/%20/g, '+').replace(/%3A/gi, ':') + '?translation=' + encodeURIComponent(tr))
    .then(function (r) { if (r.status === 429) throw new Error('Too many look-ups in a row. Wait half a minute and try again.'); return r.json(); }, function () { throw new Error('Can’t reach the Bible service right now. Check your connection.'); })
    .then(function (j) {
      if (!j || j.error || !j.verses || !j.verses.length) throw new Error('We couldn’t find that verse. Try a reference like John 3:16 or Psalm 23:1-3.');
      var many = j.verses.length > 1, text = j.verses.map(function (v) { return (many ? v.verse + ' ' : '') + String(v.text).replace(/\s+/g, ' ').trim(); }).join(' ');
      return { ref: j.reference, text: text, abbr: bibleAbbr(tr) };
    });
}
function bibleTool() {
  return '<div class="fld bibletool"><label for="bt_tr">Look It Up (Optional)</label><div class="bt-row">' + bibleSelect('bt_tr') + '<button type="button" class="btn sm ghost" data-a="bible-fill">Look Up</button></div>' +
    '<span class="hint">Type the reference above, pick a translation, and the verse fills in.</span></div>';
}

/* ---------------------------------------------------------------- calendar
   A private link the phone's calendar subscribes to (served by the ed-cal function), plus a one-time file download. */
function calRow() { return (T('ed_cal') || []).find(function (c) { return S.user && c.user_id === S.user.id; }) || null; }
function calFeedUrl(c) { return c && DB.fnUrl ? DB.fnUrl('ed-cal') + '?t=' + c.token : ''; }
function calSync() {
  // keeps "my tasks" in the feed pointed at the right contact
  var c = calRow(); if (!c || DB.mode !== 'cloud') return;
  var refs = myRefs(), names = myNames(), base = location.origin + location.pathname;
  if (JSON.stringify([c.refs, c.names, c.base_url]) === JSON.stringify([refs, names, base])) return;
  DB.save('ed_cal', Object.assign({}, c, { refs: refs, names: names, base_url: base })).then(function (r) { put('ed_cal', r); }, function () {});
}
function icsEsc(s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1'); }
function icsFold(line) { var out = '', l = line; while (l.length > 73) { out += l.slice(0, 73) + '\r\n '; l = l.slice(73); } return out + l; }
function icsDay(d) { return String(d).replace(/-/g, ''); }
function icsTime(d, t) { var m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return icsDay(d) + 'T' + (m ? ('0' + m[1]).slice(-2) + m[2] : '0000') + '00'; }
// The same rules as the ed-cal function: sessions if the event has them, otherwise each day at the event's times, otherwise all-day.
function icsBuild(calName, evs, extra) {
  var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Table & Task//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsEsc(calName), 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
  var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  var add = function (uid, title, d, st, et, loc, desc) {
    if (!d) return;
    L.push('BEGIN:VEVENT', 'UID:' + uid + '@tent-and-table', 'DTSTAMP:' + stamp, 'SUMMARY:' + icsEsc(title));
    if (st) { L.push('DTSTART:' + icsTime(d, st)); L.push('DTEND:' + (et && et > st ? icsTime(d, et) : icsTime(d, st).replace(/T(\d\d)/, function (m, h) { return 'T' + ('0' + Math.min(23, +h + 1)).slice(-2); }))); }
    else { L.push('DTSTART;VALUE=DATE:' + icsDay(d), 'DTEND;VALUE=DATE:' + icsDay(addDays(typeof et === 'string' && /^\d{4}-/.test(et) ? et : d, 1))); }
    if (loc) L.push('LOCATION:' + icsEsc(loc)); if (desc) L.push('DESCRIPTION:' + icsEsc(desc)); L.push('END:VEVENT');
  };
  evs.forEach(function (e) {
    var loc = [e.place, e.address].filter(Boolean).join(', '), ss = e.sessions || [];
    if (!e.starts_on) return;
    if (ss.length) ss.forEach(function (x) { add('s-' + e.id + '-' + x.id, e.title + ': ' + x.title, x.on_date || e.starts_on, x.start, x.end, loc, e.about); });
    else if (e.start_time) { for (var d = e.starts_on, n = 0; d <= (e.ends_on || e.starts_on) && n < 31; d = addDays(d, 1), n++) add('e-' + e.id + '-' + d, e.title, d, e.start_time, e.end_time, loc, e.about); }
    else add('e-' + e.id, e.title, e.starts_on, null, e.ends_on || e.starts_on, loc, e.about);
  });
  (extra || []).forEach(function (x) { add(x.uid, x.title, x.d, x.st, x.et, x.loc, x.desc); });
  L.push('END:VCALENDAR');
  return L.map(icsFold).join('\r\n') + '\r\n';
}
function calMine() {
  var s = stuffFor(myRefs(), myNames()), out = [];
  s.tasks.forEach(function (x) { if (!x.t.done && x.t.due_on) out.push({ uid: 't-' + x.t.id, title: 'Task: ' + x.t.title + ' (' + x.e.title + ')', d: x.t.due_on, desc: x.t.notes }); });
  s.lead.forEach(function (x) { if (x.kind === 'sched') out.push({ uid: 'c-' + x.x.id, title: x.x.title + ' (' + x.e.title + ')', d: x.x.on_date, st: x.x.start_time, et: x.x.end_time, loc: x.x.location, desc: x.x.notes }); });
  return out;
}

function prayerFields(kind) {
  if (kind === 'declare') return [{ k: 'title', label: 'Declaration', type: 'textarea', auto: true, ph: 'The truth will come out, and the Lord will reveal Himself.' }];
  if (kind === 'verse') return [{ k: 'title', label: 'Reference', auto: true, ph: 'Psalm 22:3' }, { html: bibleTool }, { k: 'body', label: 'Verse', type: 'textarea', ph: 'Yet you are holy, enthroned on the praises of Israel.' }];
  return [{ k: 'title', label: 'What We’re Praying For', auto: true, ph: 'Healing for her back' },
    { k: 'person_id', label: 'For (Optional)', type: 'select', opts: function () { return [['', 'No one in particular']].concat(T('ed_people').filter(function (p) { return p.status !== 'previous'; }).sort(function (x, y) { return x.name.localeCompare(y.name); }).map(function (p) { return [p.id, p.name]; })); }, hint: 'Pick someone from your contacts. Add them in Contacts first if they’re new.' },
    { k: 'body', label: 'Details', type: 'textarea', ph: 'What they asked for, and anything the team should know.' },
    { k: 'follow_up_on', label: 'Follow Up On', type: 'date', half: true, hint: 'We’ll remind you on the Overview.' },
    { k: 'private', label: 'Keep Private', type: 'check', half: true, hint: 'Leave it off the shared Prayer Guide.' },
    { k: 'answer', label: 'What God Did', type: 'textarea', ph: 'She called Tuesday. The pain is gone.', hint: 'Add this when you hear back. It moves to What God Did.' }];
}
function editPrayer(kind, rec) {
  var lab = PRAYER_KIND[kind];
  editRow('ed_prayer', rec, prayerFields(kind), { title: rec ? 'Edit ' + lab[0] : lab[1].replace('Add', 'Add A'), base: { event_id: S.ev.id, kind: kind, body: '', answer: '', private: false, person_id: null, follow_up_on: null, sort: prayers(kind).length },
    prep: function (v) { if (!v.person_id) v.person_id = null; return v; }, delMsg: 'Remove this ' + lab[0].toLowerCase() + '?' });
}
var WX = {}, US_STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', DC: 'District of Columbia' };
function wxPlace(e) {
  var p = String(e.address || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  if (!p.length) return null;
  var last = p[p.length - 1], st = (/\b([A-Z]{2})\b/.exec(last) || [])[1] || '', city = p.length >= 3 ? p[p.length - 2] : p.length === 2 ? (/\d/.test(p[0]) ? (st ? '' : p[1]) : p[0]) : '';
  if (!city && p.length === 2 && st) city = /\d/.test(p[0]) ? '' : p[0];
  if (!city) return null;
  return { city: city.replace(/\d+/g, '').trim(), state: US_STATES[st] || '' };
}
function wxWord(c) { return c === 0 ? 'Clear' : c <= 2 ? 'Partly Cloudy' : c === 3 ? 'Cloudy' : c <= 48 ? 'Fog' : c <= 57 ? 'Drizzle' : c <= 67 ? 'Rain' : c <= 77 ? 'Snow' : c <= 82 ? 'Showers' : c <= 86 ? 'Snow Showers' : 'Storms'; }
function wxLoad(e) {
  var pl = wxPlace(e), from = e.starts_on > TODAY ? e.starts_on : TODAY, to = (e.ends_on || e.starts_on) < addDays(TODAY, 15) ? (e.ends_on || e.starts_on) : addDays(TODAY, 15), key = 'ed.wx.' + e.id + '.' + from + '.' + to;
  if (!pl || !window.fetch) { WX[e.id] = null; return; }
  try { var c = JSON.parse(lget(key) || 'null'); if (c && Date.now() - c.at < 3 * 3600e3) { WX[e.id] = c.v; return; } } catch (er) {}
  WX[e.id] = 'loading';
  fetch('https://geocoding-api.open-meteo.com/v1/search?count=10&language=en&format=json&countryCode=US&name=' + encodeURIComponent(pl.city)).then(function (r) { return r.json(); }).then(function (g) {
    var hit = (g.results || []).find(function (x) { return !pl.state || x.admin1 === pl.state; }); if (!hit) throw new Error('place');
    return fetch('https://api.open-meteo.com/v1/forecast?latitude=' + hit.latitude + '&longitude=' + hit.longitude + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&temperature_unit=fahrenheit&timezone=auto&start_date=' + from + '&end_date=' + to)
      .then(function (r) { return r.json(); }).then(function (f) {
        var dd = f.daily || {}, v = { place: hit.name + (pl.state ? ', ' + Object.keys(US_STATES).find(function (k) { return US_STATES[k] === pl.state; }) : ''), days: (dd.time || []).map(function (t, i) { return { d: t, c: dd.weather_code[i], hi: Math.round(dd.temperature_2m_max[i]), lo: Math.round(dd.temperature_2m_min[i]), p: dd.precipitation_probability_max ? dd.precipitation_probability_max[i] : null }; }) };
        WX[e.id] = v; lset(key, JSON.stringify({ at: Date.now(), v: v })); render();
      });
  }).catch(function () { WX[e.id] = null; });
}
function weatherCard(e) {
  var end = e.ends_on || e.starts_on;
  if (!e.starts_on || end < TODAY || dayDiff(e.starts_on, TODAY) > 14 || !e.address) return '';
  if (!(e.id in WX)) wxLoad(e);
  var w = WX[e.id]; if (!w || w === 'loading' || !w.days.length) return '';
  return '<div class="card wx"><div class="wx-k">Weather · ' + esc(w.place) + '</div><div class="wx-days">' + w.days.slice(0, 5).map(function (d) {
    var wet = d.p != null && d.p >= 40;
    return '<div class="wx-day' + (wet ? ' wet' : '') + '"><b>' + esc(dt(d.d).toLocaleDateString('en-US', { weekday: 'short' }) + ' ' + dt(d.d).getDate()) + '</b><span class="wx-t">' + d.hi + '° <small>' + d.lo + '°</small></span><span class="wx-w">' + esc(wxWord(d.c)) + '</span>' + (d.p != null ? '<span class="wx-p">' + d.p + '% rain</span>' : '') + '</div>';
  }).join('') + '</div></div>';
}
function heartCard(e) {
  var vs = prayers('verse'), ds = prayers('declare'), needs = prayers('intercede').filter(function (p) { return !p.answer; });
  var has = e.theme || e.purpose || vs.length || ds.length;
  if (!has && !on('prayer')) return '';
  if (!has) return '<button class="card heart empty-heart" data-a="edit-heart"><span class="heart-k">The Heart Of It</span><b>Add a theme, purpose and scripture</b><span class="small muted">A small reminder of why you’re doing this, right here for the whole team.</span></button>';
  var v = vs[0];
  return '<div class="card heart"><div class="heart-top"><span class="heart-k">The Heart Of It</span><button class="link" data-a="edit-heart">Edit</button></div>' +
    (e.theme ? '<div class="heart-theme">' + esc(e.theme) + '</div>' : '') + (e.purpose ? '<p class="heart-p">' + esc(e.purpose) + '</p>' : '') +
    (v ? '<blockquote class="heart-v">' + (v.body ? esc(clip(v.body, 170)) : '') + '<cite>' + esc(v.title) + '</cite></blockquote>' : '') +
    (on('prayer') && (vs.length || ds.length || needs.length) ? '<button class="heart-foot" data-a="ev-tab" data-id="prayer">' + esc([ds.length ? plural(ds.length, 'Declaration') : '', vs.length > 1 ? plural(vs.length, 'Verse') : '', needs.length ? plural(needs.length, 'Prayer Need') : ''].filter(Boolean).join(' · ') || 'Open Prayer') + IC.chev + '</button>' : '') + '</div>';
}

/* ---------- overview */
function attention(e) {
  var out = [], soon = addDays(TODAY, 14), started = e.starts_on && e.starts_on <= TODAY, ended = (e.ends_on || e.starts_on) && (e.ends_on || e.starts_on) < TODAY;
  if (on('volunteers') && !ended) { var bgn = {}; evRows('ed_items').filter(function (i) { return i.kind === 'serve' && i.needs_check && (i.on_date || e.starts_on || TODAY) >= TODAY; }).forEach(function (i) { bgGaps(i).forEach(function (g) { bgn[g.s.name] = 1; }); }); var bgl = Object.keys(bgn); if (bgl.length) out.push(['red', bgl.length === 1 ? '1 Volunteer Needs A Background Check' : bgl.length + ' Volunteers Need A Background Check', 'On a check-required shift: ' + bgl.slice(0, 4).join(', ') + (bgl.length > 4 ? '…' : ''), 'volunteers']); }
  if (on('tasks')) { var late = evRows('ed_tasks').filter(function (t) { return !t.done && t.due_on && t.due_on < TODAY; }); if (late.length) out.push(['red', plural(late.length, 'Task') + ' Overdue', late.slice(0, 3).map(function (t) { return t.title; }).join(', '), 'tasks']); }
  if (canAdmin() && (on('money') || on('vendors') || on('speakers') || on('people'))) {
    var pays = payables(e), od = pays.filter(function (p) { return p.owed > 0 && p.due && p.due < TODAY; }), ds = pays.filter(function (p) { return p.owed > 0 && p.due && p.due >= TODAY && p.due <= soon; });
    if (od.length) out.push(['red', plural(od.length, 'Payment') + ' Overdue', od.map(function (p) { return p.name + ' ' + money(p.owed); }).join(', '), 'money']);
    if (ds.length) out.push(['amber', plural(ds.length, 'Payment') + ' Due In The Next 2 Weeks', ds.map(function (p) { return p.name + ' ' + money(p.owed) + ' by ' + fmtDay(p.due, { month: 'short', day: 'numeric' }); }).join(', '), 'money']);
  }
  if (on('vendors')) { var q = evRows('ed_event_vendors').filter(function (v) { return v.status === 'Quoted'; }); if (q.length) out.push(['amber', plural(q.length, 'Vendor') + ' Not Booked Yet', q.map(function (v) { return (byId('ed_vendors', v.vendor_id) || {}).name; }).join(', '), 'vendors']); }
  if (on('volunteers') && num(e.volunteer_goal) && volCount() < num(e.volunteer_goal)) out.push([num(e.volunteer_goal) - volCount() > num(e.volunteer_goal) / 4 ? 'red' : 'amber', (num(e.volunteer_goal) - volCount()) + ' Volunteers Short Of Your Goal', volCount() + ' of ' + num(e.volunteer_goal) + ' so far. Share the volunteer link.', 'volunteers']);
  if (!ended) { var tr = evRows('ed_event_people').filter(function (p) { return travelGaps(p).length; });
    if (tr.length) out.push(['amber', plural(tr.length, 'Guest') + ' Still ' + (tr.length === 1 ? 'Needs' : 'Need') + ' Travel Or A Place To Stay', tr.map(function (p) { return ((byId('ed_people', p.person_id) || {}).name || 'Someone') + ': ' + travelGaps(p).join(', ').toLowerCase(); }).join(' · '), 'people']); }
  if (on('speakers') || on('volunteers')) {
    var sp = evRows('ed_event_people').filter(function (p) { return p.team === 'speaker' && (p.details || {}).status === 'Invited'; });
    if (sp.length && on('speakers')) out.push(['amber', plural(sp.length, 'Speaker') + ' Not Confirmed', sp.map(function (p) { return (byId('ed_people', p.person_id) || {}).name; }).join(', '), 'people']);
    var open = evRows('ed_items').filter(function (i) { return i.kind === 'serve'; }).reduce(function (s, i) { return s + Math.max(0, i.needed - signups(i.id).length); }, 0);
    if (open && on('volunteers') && !(num(e.volunteer_goal) && volCount() < num(e.volunteer_goal))) out.push(['amber', plural(open, 'Volunteer Spot') + ' Still Open', 'Share the sign-up link.', 'volunteers']);
  }
  if (on('food')) { var mo = evRows('ed_items').filter(function (i) { return i.kind === 'meal'; }).reduce(function (s, i) { return s + Math.max(0, i.needed - signups(i.id).length); }, 0); if (mo) out.push(['amber', plural(mo, 'Meal Spot') + ' Still Open', '', 'food']); }
  if (on('equipment')) {
    var eq = evRows('ed_event_equipment'), cf = eq.filter(function (a) { return conflict(a); });
    if (cf.length) out.push(['red', plural(cf.length, 'Equipment Item') + ' Double-Booked', cf.map(function (a) { return (byId('ed_equipment', a.equipment_id) || {}).name; }).join(', '), 'equipment']);
    var bad = eq.filter(function (a) { var g = byId('ed_equipment', a.equipment_id); return g && g.condition !== 'Good'; });
    if (bad.length) out.push(['amber', plural(bad.length, 'Item') + ' Needs Repair Or Is Missing', bad.map(function (a) { return byId('ed_equipment', a.equipment_id).name; }).join(', '), 'equipment']);
    if (ended) { var nr = eq.filter(function (a) { return !a.returned; }); if (nr.length) out.push(['amber', plural(nr.length, 'Item') + ' Not Returned', '', 'equipment']); }
    else if (e.starts_on && dayDiff(e.starts_on, TODAY) <= 2) { var nl = eq.filter(function (a) { return !a.loaded; }); if (nl.length) out.push(['amber', plural(nl.length, 'Item') + ' Not Loaded', '', 'equipment']); }
  }
  if (on('followup')) { var nc = evRows('ed_cards').filter(function (c) { return c.status === 'new'; }); if (nc.length) out.push(['red', plural(nc.length, 'New Connection Card') + ' To Follow Up', nc.map(function (c) { return c.name; }).join(', '), 'followup']); }
  if (on('prayer')) { var pf = evRows('ed_prayer').filter(followDue); if (pf.length) out.push(['amber', plural(pf.length, 'Prayer Follow-Up') + ' Due', pf.map(function (p) { var w = prayFor(p); return (w ? w.name + ': ' : '') + p.title; }).join(', '), 'intercede']); }
  return out;
}
function wsOverview(e) {
  var cd = countdown(e), att = attention(e), m = eventMoney(e);
  var up = [];
  if (on('calendar')) evRows('ed_schedule').filter(function (s) { return s.on_date > TODAY || (s.on_date === TODAY && !todayCard(e)); }).forEach(function (s) { up.push({ d: s.on_date, t: s.start_time || '', title: s.title, sub: [fmtTime(s.start_time), s.location].filter(Boolean).join(' · '), tab: 'calendar' }); });
  if (on('tasks')) evRows('ed_tasks').filter(function (t) { return !t.done && t.due_on && t.due_on >= TODAY; }).forEach(function (t) { up.push({ d: t.due_on, t: 'zz', title: t.title, sub: 'Task' + (t.owner ? ' · ' + t.owner : ''), tab: 'tasks' }); });
  up.sort(function (a, b) { return (a.d + a.t).localeCompare(b.d + b.t); });
  var days = e.starts_on ? Math.round((dt(e.starts_on) - dt(TODAY)) / 864e5) : null, ts = evRows('ed_tasks'), td = ts.filter(function (t) { return t.done; }).length, pct = ts.length ? Math.round(100 * td / ts.length) : 0;
  var g = [];
  function tile(k, v, jump, hl) { g.push('<button class="stat' + (hl ? ' hl' : '') + '" data-a="ev-tab" data-id="' + jump + '"><div class="v">' + v + '</div><div class="k">' + esc(k) + '</div></button>'); }
  if (on('volunteers')) tile(num(e.volunteer_goal) ? 'Volunteer Goal' : 'Volunteers', num(e.volunteer_goal) ? volCount() + '/' + num(e.volunteer_goal) : volCount(), 'volunteers', num(e.volunteer_goal) > volCount());
  if (on('guests') && fill('attend').need) tile('Coming', fill('attend').have, 'attending');
  if (on('food') && fill('meal').need) { var ml = fill('meal'); tile('Meals', ml.have + '/' + ml.need, 'food'); }
  if (on('equipment')) { var eq = evRows('ed_event_equipment'); if (eq.length) tile('Loaded', eq.filter(function (x) { return x.loaded; }).length + '/' + eq.length, 'equipment'); }
  if (on('vendors')) { var ow = payables(e).filter(function (p) { return p.t === 'v'; }).reduce(function (s, p) { return s + p.owed; }, 0); tile('Vendors Owed', money(ow), 'vendors', ow > 0); }
  if (on('money') && canAdmin()) { tile('Committed', money(m.committed), 'money', m.budget && m.committed > m.budget); tile('Given', money(m.given), 'money'); }
  if (on('agenda')) tile('Agenda', evRows('ed_agenda').length, 'agenda');
  if (on('followup')) { var nc = evRows('ed_cards').filter(function (c) { return c.status === 'new'; }).length; tile('New Cards', nc, 'followup', nc > 0); }
  // fill out to a full row of three: open tasks, the team, then the schedule
  var fillers = [['Tasks Left', ts.length - td, 'tasks'], ['Team', evRows('ed_event_people').filter(function (x) { return x.team !== 'volunteer'; }).length, 'team'], ['On The Schedule', evRows('ed_schedule').length, 'calendar']];
  while (g.length % 3 && fillers.length) { var f0 = fillers.shift(); tile(f0[0], f0[1], f0[2]); }
  if (g.length > 6) g = g.slice(0, 6);
  if (g.length % 3) g = g.slice(0, g.length - g.length % 3);
  return '<div class="countdown"><div class="cd-num">' + (days != null && days > 1 ? '<b>' + days + '</b><span>Days<br>To Go</span>' : '<b class="word">' + esc(cd || 'Not Scheduled') + '</b>') + '</div>' +
      '<div class="cd-side">' + (ts.length ? '<div class="cd-k">Tasks</div><div class="cd-v">' + td + ' of ' + ts.length + ' done</div><div class="cd-bar"><i style="width:' + pct + '%"></i></div>' : '<div class="cd-k">' + esc(fmtRange(e.starts_on, e.ends_on)) + '</div>' + ((e.starts_on || '9') > TODAY ? '<button class="cd-v link" data-a="ev-tab" data-id="tasks">Add the first task</button>' : '')) +
      (e.address ? '<a class="cd-link" href="' + esc(mapUrl(e.address)) + '" target="_blank" rel="noopener">' + IC.pin + ' Directions</a>' : '') + '</div></div>' +
    todayCard(e) + weatherCard(e) + sessCard(e) + heartCard(e) +
    (g.length ? secHead('At A Glance') + '<div class="stats glance">' + g.slice(0, 6).join('') + '</div>' : '') +
    secHead('Needs Attention', '', att.length ? String(att.length) : '') +
    (att.length ? '<div class="list">' + att.map(function (a) { return row({ act: 'ev-tab', id: a[3], cls: 'flag ' + a[0], title: esc(a[1]), sub: esc(a[2]) }); }).join('') + '</div>'
      : '<div class="empty good">' + IC.check + ' Nothing needs attention right now.</div>') +
    debriefCard(e) + (up.length ? secHead('Coming Up') + listBox(up.slice(0, 5).map(function (u) { return row({ act: 'ev-tab', id: u.tab, lead: '<span class="datebox sm"><small>' + dt(u.d).toLocaleDateString('en-US', { month: 'short' }) + '</small><b>' + dt(u.d).getDate() + '</b></span>', title: esc(u.title), sub: esc(u.sub) }); }), '') : '');
}
function todayCard(e) {
  if (!e.starts_on || TODAY < e.starts_on || TODAY > (e.ends_on || e.starts_on)) return '';
  var sch = evRows('ed_schedule').filter(function (s) { return s.on_date === TODAY; }).sort(function (x, y) { return String(x.start_time || '').localeCompare(String(y.start_time || '')); });
  var ci = on('guests') || on('volunteers');
  return '<div class="card today"><div class="today-k">' + IC.cal + ' Today · ' + esc(fmtLong(TODAY)) + '</div>' +
    (sch.length ? '<ol class="today-list">' + sch.map(function (s) { return '<li><b>' + esc(fmtTime(s.start_time) || 'Any Time') + '</b><span>' + esc(s.title) + (s.location ? ' · ' + esc(s.location) : '') + '</span></li>'; }).join('') + '</ol>'
      : '<p class="small muted" style="margin:6px 0 0">' + (on('calendar') ? 'Nothing on today’s schedule.' : 'It’s event day.') + '</p>') +
    '<div class="btnrow">' + (ci ? '<button class="btn sm" data-a="ev-tab" data-id="checkin">Check People In</button><button class="btn sm plain" data-a="show-qr" data-id="k">Check-In QR</button>' : '') + (on('calendar') ? '<button class="btn sm plain" data-a="doc" data-id="schedule">Run Of Show</button>' : '') + '<button class="btn sm plain" data-a="doc" data-id="contacts">Phone List</button></div></div>';
}
function debriefCard(e) {
  var over = e.starts_on && (e.ends_on || e.starts_on) < TODAY;
  return (over ? '<button class="card praybar recapbar" data-a="doc" data-id="recap"><span class="docic">' + IC.list + '</span><span class="main"><b>Event Recap</b><span>Attendance, volunteers, decisions, money and answered prayer on one page. Share it with the board.</span></span><span class="chev">' + IC.chev + '</span></button>' : '') + debriefCard0(e, over);
}
function debriefCard0(e, over) {
  if (!over && !e.debrief) return '';
  return secHead(over ? 'Notes For Next Year' : 'Notes From Last Time', '<button class="link" data-a="edit-debrief">' + (e.debrief ? 'Edit' : 'Add Notes') + '</button>') +
    '<div class="card notes">' + (e.debrief ? esc(e.debrief) : '<span class="muted">What worked, what didn’t, what to change. These stay with the event when you choose Start Next Year.</span>') + '</div>';
}
function signups(itemId) { return T('ed_signups').filter(function (s) { return s.item_id === itemId; }); }
function taken(i) { return signups(i.id).reduce(function (n, s) { return n + (i.kind === 'attend' ? (ansOf(s) === 'yes' ? (s.party || 1) : 0) : 1); }, 0); }
function fill(kind) { var need = 0, have = 0; evRows('ed_items').filter(function (i) { return i.kind === kind; }).forEach(function (i) { need += i.needed; have += Math.min(i.needed, taken(i)); }); return { need: need, have: have }; }

/* ---------- calendar */
function eventDays(e) {
  var s = {};
  if (e.starts_on) { var n = e.ends_on ? dayDiff(e.ends_on, e.starts_on) : 0; for (var i = 0; i <= Math.min(n, 60); i++) s[addDays(e.starts_on, i)] = 1; }
  evRows('ed_schedule').forEach(function (r) { if (r.on_date) s[r.on_date] = 1; });
  evRows('ed_items').forEach(function (r) { if (r.on_date) s[r.on_date] = 1; });
  return Object.keys(s).sort();
}
// Schedule and Agenda share one page: pick a day, see what is happening that day, then the agenda for it.
function wsSchedule(e) {
  if (!on('agenda')) return wsCalendar(e);
  if (!on('calendar') || !eventDays(e).length) return wsAgenda(e);
  return wsCalendar(e, function (d) {
    var days = evDays(e);
    if (days.length > 1 && days.indexOf(d) < 0) return secHead('Agenda') + '<div class="card empty">The agenda covers the event days, ' + esc(fmtDay(days[0])) + ' to ' + esc(fmtDay(days[days.length - 1])) + '. Pick one of those days above.</div>';
    if (days.length > 1) S.sub.agDay = { ev: e.id, d: d };
    return wsAgenda(e, true);
  });
}
function wsCalendar(e, mid) {
  var days = eventDays(e);
  var tasksDue = evRows('ed_tasks').filter(function (t) { return t.due_on && days.indexOf(t.due_on) < 0 && t.due_on >= TODAY && !t.done; });
  if (!days.length) return '<div class="card empty">Give this event its dates to build its calendar. <button class="link" data-a="edit-event">Set Dates</button></div>';
  var cur = S.calDay && days.indexOf(S.calDay) >= 0 ? S.calDay : (days.indexOf(TODAY) >= 0 ? TODAY : days.find(function (d) { return d >= TODAY; }) || days[0]);
  S.calDay = cur;
  var strip = '<div class="daystrip" role="tablist">' + days.map(function (d) {
    var x = dt(d), busy = evRows('ed_schedule').some(function (s) { return s.on_date === d; });
    return '<button role="tab" aria-selected="' + (d === cur) + '" data-a="cal-day" data-v="' + d + '"><small>' + x.toLocaleDateString('en-US', { weekday: 'short' }) + '</small><b>' + x.getDate() + '</b><small>' + x.toLocaleDateString('en-US', { month: 'short' }) + '</small>' + (busy ? '<i></i>' : '') + '</button>';
  }).join('') + '</div>';
  var sched = evRows('ed_schedule').filter(function (s) { return s.on_date === cur; }).sort(function (a, b) { return String(a.start_time || '').localeCompare(String(b.start_time || '')); });
  var tasks = evRows('ed_tasks').filter(function (t) { return t.due_on === cur; });
  var its = evRows('ed_items').filter(function (i) { return i.on_date === cur; });
  var sets = evRows('ed_setlists').filter(function (s) { return s.on_date === cur; });
  var sp = evRows('ed_event_people').filter(function (p) { return p.team === 'speaker' && (p.details || {}).date === cur; });
  return strip + secHead(fmtLong(cur), addBtn('Add To Schedule', 'add-sched')) +
    listBox(sched.map(function (s) { return row({ act: 'edit-sched', id: s.id, lead: '<span class="time">' + esc(fmtTime(s.start_time) || 'All Day') + (s.end_time ? '<small>' + esc(fmtTime(s.end_time)) + '</small>' : '') + '</span>', title: esc(s.title), sub: esc([s.location, refContact(s.owner_ref) ? refContact(s.owner_ref).name : s.owner].filter(Boolean).join(' · ')), right: refPill(s.owner_ref) }); }), 'Nothing scheduled this day.') +
    (sp.length ? '<div class="grouplbl">Speaking</div>' + listBox(sp.map(function (p) { var pr = byId('ed_people', p.person_id) || {}; return row({ act: 'edit-assign', id: p.id, lead: avatar(pr.name), title: esc(pr.name), sub: esc([p.details.time, p.details.topic].filter(Boolean).join(' · ')) }); }), '') : '') +
    (mid ? mid(cur) + ((tasks.length || its.length || sets.length) ? secHead('Also On ' + fmtDay(cur)) : '') : '') +
    (tasks.length ? '<div class="grouplbl">Tasks Due</div>' + listBox(tasks.map(taskRow), '') : '') +
    (its.length ? '<div class="grouplbl">Sign-Up Spots</div>' + listBox(its.map(function (i) { var n = signups(i.id).length; return row({ act: 'edit-item', id: i.id, title: esc(i.title), sub: esc([i.time_label, i.kind === 'meal' ? 'Food' : 'Volunteers'].filter(Boolean).join(' · ')), right: pill(n + ' / ' + i.needed, n >= i.needed ? 'green' : 'amber') }); }), '') : '') +
    (sets.length ? '<div class="grouplbl">Set Lists</div>' + listBox(sets.map(function (s) { return row({ act: 'edit-setlist', id: s.id, title: esc(s.title || 'Set List'), sub: esc(String(s.songs || '').split('\n').filter(Boolean).join(' · ')) }); }), '') : '') +
    (tasksDue.length ? '<p class="small muted" style="margin-top:16px">' + plural(tasksDue.length, 'more task') + (tasksDue.length === 1 ? ' falls' : ' fall') + ' before the event. See Tasks.</p>' : '');
}

/* ---------- people */
function assigned(team) { return evRows('ed_event_people').filter(function (a) { return a.team === team; }).map(function (a) { return { a: a, p: byId('ed_people', a.person_id) || { name: '(Removed)' } }; }).sort(function (x, y) { return x.p.name.localeCompare(y.p.name); }); }
function personRow(x, extraSub, right, pills) { var pl = (pills || '') + travelPills(x.a); return row({ act: 'edit-assign', id: x.a.id, lead: avatar(x.p.name, x.a.team === 'volunteer' ? 'green' : 'red'), title: esc(x.p.name), sub: contactSub([x.a.role || x.p.title, x.a.days], x.p.phone, x.p.email) + (extraSub ? '<br>' + extraSub : '') + (pl ? '<span class="pills">' + pl + '</span>' : ''), right: right || '' }); }
function signupBlock(kind, title, addLabel) {
  var list = evRows('ed_items').filter(function (i) { return i.kind === kind; }).sort(function (a, b) { return String(a.on_date || '').localeCompare(String(b.on_date || '')) || a.sort - b.sort; });
  var f = fill(kind), groups = [];
  list.forEach(function (i) { var g = groups.find(function (x) { return x.d === (i.on_date || ''); }); if (!g) groups.push(g = { d: i.on_date || '', items: [] }); g.items.push(i); });
  var att = kind === 'attend';
  return secHead(title, addBtn(addLabel, 'add-item', kind, 'ghost'), att ? '' : f.have + ' of ' + f.need + ' filled') +
    '<div class="btnrow"><button class="btn sm plain" data-a="csv-signups" data-id="' + kind + '">Download List</button></div>' +
    (groups.length ? groups.map(function (g) {
      return '<div class="grouplbl">' + esc(g.d ? fmtLong(g.d) : 'Any Day') + '</div>' + g.items.map(function (i) {
        var su = signups(i.id), tk = taken(i), open = i.needed - tk, gaps = bgGaps(i);
        return '<div class="card slotcard"><div class="slot-head"><div class="main"><b>' + esc(i.title) + '</b>' + (i.needs_check ? ' ' + pill('Check Required', gaps.length ? 'red' : 'green') : '') + (i.time_label || i.notes ? '<div class="small muted">' + esc([i.time_label, i.notes].filter(Boolean).join(' · ')) + '</div>' : '') + '</div>' +
          pill(att ? tk + ' Coming' : tk + ' / ' + i.needed, att ? (open > 0 ? 'green' : 'amber') : open > 0 ? 'amber' : 'green') + '<button class="link" data-a="edit-item" data-id="' + i.id + '">Edit</button></div>' + meter(Math.min(tk, i.needed), i.needed) +
          (gaps.length ? '<div class="bgwarn">' + IC.warn + '<span><b>Not cleared:</b> ' + gaps.map(function (g) { return '<button class="link inline" data-a="' + (g.p ? 'dir-edit" data-t="ed_people" data-id="' + g.p.id : 'bg-add" data-id="' + g.s.id) + '">' + esc(g.s.name) + '</button> (' + esc(g.why) + ')'; }).join(', ') + '</span></div>' : '') +
          (su.length && (S.openSlots || {})[i.id] ? '<div class="list inner">' + su.map(function (s) {
            var owes = att && num(i.fee) > 0, inDir = personForSignup(s);
            return '<div class="row"><button class="main" data-a="edit-signup" data-id="' + s.id + '"><div class="t">' + esc(s.name) + (att && ansOf(s) !== 'yes' ? ' ' + pill(ansOf(s) === 'maybe' ? 'Maybe' : 'Not Coming', ansOf(s) === 'maybe' ? 'amber' : '') : '') + (s.checked_in_at ? ' ' + pill('Here', 'green') : '') + (owes ? ' ' + pill(s.paid ? 'Paid' : 'Owes ' + money(num(i.fee) * (s.party || 1)), s.paid ? 'green' : 'amber') : '') + '</div><div class="s">' + esc([att && (s.party || 1) > 1 ? 'Party of ' + s.party : '', s.phone, s.email, s.note, inDir ? 'In Contacts' : '', s.consent ? 'Okay to contact' : ''].filter(Boolean).join(' · ')) + '</div></button>' +
              (owes && !s.paid ? '<button class="link" data-a="pay-signup" data-id="' + s.id + '">Mark Paid</button>' : '') + (s.phone ? '<button class="link" data-a="text-from" data-v="' + esc(s.phone) + '" data-id="' + esc(s.name) + '">Text</button>' : '') + '<button class="link quiet" data-a="del-signup" data-id="' + s.id + '">Remove</button></div>';
          }).join('') + '</div>' : '') + '<div class="slot-foot">' + (su.length ? '<button class="btn sm plain" data-a="slot-open" data-id="' + i.id + '">' + ((S.openSlots || {})[i.id] ? 'Hide Names' : 'Show ' + plural(su.length, att ? 'RSVP' : 'Name')) + '</button>' : '') + (open > 0 ? '<button class="btn sm ghost" data-a="add-signup" data-id="' + i.id + '">' + IC.plus + (att ? ' Add RSVP' : i.kind === 'meal' ? ' Add Dish' : ' Add Volunteer') + '</button>' : '') + '</div>' + '</div>';
      }).join('');
    }).join('') : '<div class="empty card">Nothing for people to sign up for yet.</div>') +
    (kind === 'serve' || kind === 'attend' ? '<div class="card tip"><b>Keep Your ' + (kind === 'serve' ? 'Volunteers' : 'Guests') + '</b><p class="small muted">Save everyone who ' + (kind === 'serve' ? 'signed up' : 'RSVP’d') + ' to Contacts as ' + (kind === 'serve' ? 'volunteers' : 'guests') + ', so you can invite them next time.</p><button class="btn sm ghost" data-a="vols-to-dir" data-id="' + kind + '">Save To Contacts</button></div>' : '');
}

/* ---------- agenda */
// A multi-day event has an agenda for each day. Segments saved before days existed (no date) belong to the first day,
// and any that fall outside the event's dates after the dates change go to the nearest day.
function evDays(e) { var out = []; if (!e || !e.starts_on) return out; for (var d = e.starts_on, n = 0; d <= (e.ends_on || e.starts_on) && n < 62; d = addDays(d, 1), n++) out.push(d); return out; }
function agDay(a, days) { if (days.length < 2) return days[0] || ''; var d = a.on_date || days[0]; return d < days[0] ? days[0] : d > days[days.length - 1] ? days[days.length - 1] : d; }
function agendaDay(e) {
  var days = evDays(e); if (days.length < 2) return days[0] || '';
  var d = S.sub.agDay && S.sub.agDay.ev === e.id && days.indexOf(S.sub.agDay.d) >= 0 ? S.sub.agDay.d : (days.indexOf(TODAY) >= 0 ? TODAY : days[0]);
  S.sub.agDay = { ev: e.id, d: d }; return d;
}
function agendaRows(e, day) { var days = evDays(e); return evRows('ed_agenda', e).filter(function (a) { return days.length < 2 || agDay(a, days) === day; }).sort(function (a, b) { return a.sort - b.sort || String(a.start_time || '').localeCompare(String(b.start_time || '')); }); }
function dayName(d, days) { return 'Day ' + (days.indexOf(d) + 1); }
function wsAgenda(e, noStrip) {
  var days = evDays(e), multi = days.length > 1, day = agendaDay(e), list = agendaRows(e, day), mins = list.reduce(function (s, a) { return s + num(a.minutes); }, 0);
  var strip = multi ? '<nav class="daytabs" role="tablist" aria-label="Day">' + days.map(function (d) {
    var n = agendaRows(e, d).length;
    return '<button role="tab" aria-selected="' + (d === day) + '" data-a="ag-day" data-v="' + d + '"><b>' + dayName(d, days) + (n ? ' <i>' + n + '</i>' : '') + '</b><span>' + esc(fmtDay(d)) + '</span></button>';
  }).join('') + '</nav>' : '';
  var prev = multi && !list.length ? days.slice(0, days.indexOf(day)).reverse().find(function (d) { return agendaRows(e, d).length; }) : null;
  var empty = multi ? 'Nothing planned for ' + esc(dayName(day, days)) + ' yet. Add each part of the day and who leads it.' : 'No segments yet. Opening prayer, worship, housekeeping, the message: add each part and who leads it.';
  return (noStrip ? '' : strip) + secHead(multi ? dayName(day, days) + ' Agenda' : 'Agenda', addBtn('Add Segment', 'add-agenda'), [multi ? fmtDay(day) : '', mins ? 'About ' + mins + ' Minutes' : ''].filter(Boolean).join(' · ')) +
    listBox(list.map(function (a, i) {
      var who = refContact(a.leader_ref), name = who ? who.name : a.leader;
      return '<div class="row">' + ck(a.done, 'toggle-agenda', a.id, 'Done') + '<button class="main" data-a="edit-agenda" data-id="' + a.id + '"><div class="t' + (a.done ? ' done' : '') + '">' + (i + 1) + '. ' + esc(a.title) + '</div><div class="s">' + esc([a.start_time ? fmtTime(a.start_time) : '', name, a.minutes ? a.minutes + ' Min' : ''].filter(Boolean).join(' · ')) + (a.notes ? '<br>' + esc(a.notes) : '') + '</div></button>' + refPill(a.leader_ref) + '</div>';
    }), empty) +
    (prev ? '<div class="card tip"><b>Same Plan As ' + esc(dayName(prev, days)) + '?</b><p class="small muted">Copy ' + esc(dayName(prev, days)) + '’s ' + plural(agendaRows(e, prev).length, 'segment') + ' to ' + esc(dayName(day, days)) + ', then change what’s different.</p><button class="btn sm ghost" data-a="ag-copy" data-v="' + prev + '">Copy ' + esc(dayName(prev, days)) + '’s Agenda</button></div>' : '') +
    secHead('Meeting Notes', '<button class="link" data-a="edit-notes">' + (e.notes ? 'Edit' : 'Add Notes') + '</button>') +
    '<div class="card notes">' + (e.notes ? esc(e.notes) : '<span class="muted">Decisions, prayer needs and next steps.</span>') + '</div>';
}

// the segment form gets a Day picker when the event runs more than one day, so a segment can move to another day
function agendaFields(rec) {
  var days = evDays(S.ev); if (days.length < 2) return F.agenda;
  var f = F.agenda.slice(); f.splice(1, 0, { k: 'on_date', label: 'Day', type: 'select', opts: days.map(function (d) { return [d, dayName(d, days) + ' · ' + fmtDay(d)]; }) });
  return f;
}
/* ---------- vendors & contacts */
function wsVendors(e) {
  var vs = evRows('ed_event_vendors').map(function (a) { return { a: a, v: byId('ed_vendors', a.vendor_id) || { name: '(Removed)' } }; }).sort(function (x, y) { return x.v.name.localeCompare(y.v.name); });
  var cs = evRows('ed_event_contacts').map(function (a) { return { a: a, c: byId('ed_contacts', a.contact_id) || { name: '(Removed)' } }; }).sort(function (x, y) { return x.c.name.localeCompare(y.c.name); });
  var st = subTabs('vendors', [['vendors', 'Vendors', vs.length], ['contacts', 'Contacts', cs.length]], 'vendors');
  if (st.cur === 'contacts') return st.html + secHead('Other Contacts', addBtn('Add Contact', 'pick', 'ed_contacts'), cs.length ? String(cs.length) : '') +
    listBox(cs.map(function (x) { return row({ act: 'edit-assign-c', id: x.a.id, lead: avatar(x.c.name, 'slate'), title: esc(x.c.name), sub: contactSub([x.a.role || x.c.role, x.c.organization], x.c.phone, x.c.email) }); }), 'Landowner, permit office, fire inspector… add who you’ll need to reach.');
  var live = vs.filter(function (x) { return x.a.status !== 'Cancelled'; }), cost = live.reduce(function (s, x) { return s + num(x.a.cost); }, 0), paid = live.reduce(function (s, x) { return s + (x.a.pay_status === 'Paid In Full' ? num(x.a.cost) : num(x.a.paid)); }, 0);
  return st.html + '<div class="stats three">' + stat('Total Cost', money(cost)) + stat('Paid', money(paid)) + stat('Still Owed', money(cost - paid), cost - paid > 0) + '</div>' +
    secHead('Vendors', addBtn('Add Vendor', 'pick', 'ed_vendors'), vs.length ? String(vs.length) : '') +
    listBox(vs.map(function (x) {
      var a = x.a, owed = a.pay_status === 'Paid In Full' ? 0 : Math.max(0, num(a.cost) - num(a.paid));
      return row({ act: 'edit-assign-v', id: a.id, lead: avatar(x.v.name, 'amber'), title: esc(x.v.name),
        sub: contactSub([x.v.contact_name], x.v.phone, x.v.email) + (a.service ? '<br><span class="clip">' + esc(a.service) + '</span>' : '') + (owed ? '<br>' + money(owed) + ' owed' + (a.payer ? ' · ' + esc(a.payer) + ' pays' : '') + (a.due_on ? ' · due ' + fmtDay(a.due_on, { month: 'short', day: 'numeric' }) : '') : '') +
          '<span class="pills">' + pill(a.status, a.status === 'Booked' ? 'green' : a.status === 'Quoted' ? 'amber' : '') + (num(a.cost) ? payPill(a.pay_status, a.due_on) : '') + '</span>',
        right: num(a.cost) ? '<b class="amt">' + money(a.cost) + '</b>' : '' });
    }), 'Add the vendors working this event: tent, sound, restrooms, food trucks.');
}

/* ---------- equipment */
function overlaps(a, b) { if (!a.starts_on || !b.starts_on) return false; return a.starts_on <= (b.ends_on || b.starts_on) && b.starts_on <= (a.ends_on || a.starts_on); }
function conflict(asg) {
  var g = byId('ed_equipment', asg.equipment_id), me = byId('ed_events', asg.event_id); if (!g || !me) return null;
  var others = T('ed_event_equipment').filter(function (x) { return x.equipment_id === g.id && x.event_id !== me.id; }).map(function (x) { return { x: x, e: byId('ed_events', x.event_id) }; }).filter(function (o) { return o.e && overlaps(o.e, me); });
  var total = num(asg.quantity) + others.reduce(function (s, o) { return s + num(o.x.quantity); }, 0);
  return total > num(g.quantity) ? { total: total, owned: num(g.quantity), events: others.map(function (o) { return o.e.title; }) } : null;
}
function wsEquipment(e) {
  var list = evRows('ed_event_equipment').map(function (a) { return { a: a, g: byId('ed_equipment', a.equipment_id) || { name: '(Removed)', quantity: 0 } }; })
    .sort(function (x, y) { return String(x.g.category).localeCompare(String(y.g.category)) || x.g.name.localeCompare(y.g.name); });
  var loaded = list.filter(function (x) { return x.a.loaded; }).length, ret = list.filter(function (x) { return x.a.returned; }).length;
  var pct = T('ed_equipment').length ? Math.round(100 * list.length / T('ed_equipment').length) : 0;
  return '<div class="stats three">' + stat('Items', list.length) + stat('Loaded', loaded + ' / ' + list.length) + stat('Returned', ret + ' / ' + list.length, loaded && ret < list.length && (e.ends_on || e.starts_on || '9') < TODAY) + '</div>' +
    secHead('Equipment', addBtn('Add Equipment', 'pick', 'ed_equipment')) +
    (list.length ? '<div class="list">' + list.map(function (x) {
      var c = conflict(x.a), g = x.g;
      return '<div class="row eqrow"><div class="main"><button class="t linklike" data-a="edit-assign-e" data-id="' + x.a.id + '">' + esc(g.name) + '</button><div class="s">' + esc([g.category, g.location].filter(Boolean).join(' · ')) + (g.condition && g.condition !== 'Good' ? ' · <span class="danger">' + esc(g.condition) + '</span>' : '') +
        (c ? '<br><span class="danger">' + IC.warn + ' Needs ' + c.total + ', ministry owns ' + c.owned + ' (also at ' + esc(c.events.join(', ')) + ')</span>' : '') + '</div>' +
        '<div class="eqchecks"><label class="cbx sm"><input type="checkbox" data-change="eq-flag" data-k="loaded" data-id="' + x.a.id + '"' + (x.a.loaded ? ' checked' : '') + '><span>Loaded</span></label><label class="cbx sm"><input type="checkbox" data-change="eq-flag" data-k="returned" data-id="' + x.a.id + '"' + (x.a.returned ? ' checked' : '') + '><span>Returned</span></label></div></div>' +
        '<div class="stepper"><button data-a="eq-qty" data-id="' + x.a.id + '" data-d="-1" aria-label="Fewer">−</button><b>' + num(x.a.quantity) + '</b><button data-a="eq-qty" data-id="' + x.a.id + '" data-d="1" aria-label="More">+</button><small>of ' + num(g.quantity) + '</small></div></div>';
    }).join('') + '</div>' : '<div class="empty card">Pick what this event needs from the ministry’s inventory.</div>');
}

/* ---------- food */
function wsFood(e) {
  var fv = evRows('ed_event_vendors').map(function (a) { return { a: a, v: byId('ed_vendors', a.vendor_id) || {} }; }).filter(function (x) { return /food|cater/i.test(x.v.category || ''); });
  return signupBlock('meal', 'Meal Sign-Ups', 'Add Meal') +
    (on('vendors') || fv.length ? secHead('Food Vendors', on('vendors') ? '<button class="link" data-a="ev-tab" data-id="vendors">Vendors</button>' : '') + listBox(fv.map(function (x) { return row({ act: 'edit-assign-v', id: x.a.id, title: esc(x.v.name), sub: esc([x.a.service, x.a.arrival].filter(Boolean).join(' · ')), right: pill(x.a.status, x.a.status === 'Booked' ? 'green' : 'amber') }); }), 'No food trucks or caterers booked.') : '');
}

/* ---------- tasks */
function taskPrep(v) {
  v.assignee_refs = (v.assignee_refs || []).filter(function (r) { return refContact(r); });
  v.needed = Math.max(1, Math.min(100, parseInt(v.needed, 10) || 1));
  var n = refNames(v.assignee_refs); v.owner = n.concat(splitNames(v.owner_typed).filter(function (x) { return n.indexOf(x) < 0; })).join(', ').slice(0, 300);
  if (!v.task_owner) { var me = myMember(); v.task_owner = String(me.name || me.email || '').slice(0, 120); }
  v.owner_typed = undefined; return JSON.parse(JSON.stringify(v));
}
function taskNeed(t) {
  var ppl = taskPeople(t), need = Math.max(1, t.needed || 1), short = need - ppl.length;
  if (t.done || short <= 0) return '';
  return ppl.length ? short + ' more needed' : need > 1 ? need + ' people needed' : 'No one assigned';
}
function taskRow(t, by) {
  var late = !t.done && t.due_on && t.due_on < TODAY, tag = by === 'area' ? phaseLbl(phaseOf(t)) : t.area;
  return '<div class="row">' + ck(t.done, 'toggle-task', t.id) + '<button class="main" data-a="edit-task" data-id="' + t.id + '"><div class="t' + (t.done ? ' done' : '') + '">' + esc(t.title) + '</div><div class="s">' + (tag ? '<span class="ttag">' + esc(tag) + '</span>' : '') +
    (t.due_on ? '<span class="' + (late ? 'danger' : '') + '">' + (late ? 'Overdue · ' : '') + esc(fmtDay(t.due_on) + (t.due_time ? ', ' + t.due_time : '')) + '</span>' : '') + esc(taskPeople(t).length ? (t.due_on ? ' · ' : '') + taskPeople(t).join(', ') : '') + (taskNeed(t) ? '<span class="need">' + (t.due_on || taskPeople(t).length ? ' · ' : '') + esc(taskNeed(t)) + '</span>' : '') + '</div></button></div>';
}
function wsTasks(e) {
  var every = evRows('ed_tasks'), done = every.filter(function (t) { return t.done; }).length;
  var st = subTabs('taskby', [['phase', 'By Segment'], ['area', 'By Area']], 'phase'), by = st.cur;
  if (S.taskArea && !taskAreas(every).concat(['-']).some(function (x) { return x.toLowerCase() === S.taskArea.toLowerCase(); })) S.taskArea = '';
  var g = taskGroups(by, S.taskArea);
  var wk7 = addDays(TODAY, 7);
  return '<div class="stats">' + stat('Done', done + ' / ' + every.length) + stat('Overdue', every.filter(function (t) { return !t.done && t.due_on && t.due_on < TODAY; }).length, true) + stat('This Week', every.filter(function (t) { return !t.done && t.due_on && t.due_on >= TODAY && t.due_on <= wk7; }).length) + '</div>' + meter(done, every.length) +
    '<div class="btnrow" style="margin-top:14px">' + addBtn('Add Task', 'add-task') + (every.length ? '<button class="btn sm plain" data-a="doc" data-id="tasks">' + IC.list + ' Print Or Share</button>' : '') + '</div>' +
    (every.length ? '<div class="taskbar">' + st.html.replace('class="subtabs"', 'class="subtabs mini"') + areaSelect('tk_area', 'task-area', S.taskArea) + '</div>' : '') +
    g.groups.map(function (x) {
      return secHead(x[0], '', x[1].filter(function (t) { return t.done; }).length + ' of ' + x[1].length + ' done') + listBox(x[1].map(function (t) { return taskRow(t, by); }), '');
    }).join('') + (every.length ? '' : '<div class="empty card" style="margin-top:12px"><b>No tasks yet.</b><br>Add what has to happen before, during and after: prep, setup, food, teardown. Give each one a segment and an area so you can print one list per team.</div>');
}

/* ---------- money */
function payables(e) {
  var out = [];
  evRows('ed_event_vendors', e).filter(function (a) { return a.status !== 'Cancelled' && num(a.cost) > 0; }).forEach(function (a) { var v = byId('ed_vendors', a.vendor_id) || {}; out.push({ t: 'v', id: a.id, name: v.name, what: a.service || 'Vendor', amount: num(a.cost), owed: a.pay_status === 'Paid In Full' ? 0 : Math.max(0, num(a.cost) - num(a.paid)), status: a.pay_status, payer: a.payer, due: a.due_on }); });
  evRows('ed_event_people', e).filter(function (a) { return num(a.amount) > 0; }).forEach(function (a) { var p = byId('ed_people', a.person_id) || {}; out.push({ t: 'p', id: a.id, name: p.name, what: a.team === 'speaker' ? 'Honorarium' : 'Stipend', amount: num(a.amount), owed: a.pay_status === 'Paid In Full' ? 0 : num(a.amount), status: a.pay_status, payer: a.payer, due: a.due_on }); });
  evRows('ed_expenses', e).forEach(function (x) { out.push({ t: 'x', id: x.id, name: x.description, what: x.category || 'Expense', amount: num(x.amount), owed: x.pay_status === 'Paid In Full' ? 0 : num(x.amount), status: x.pay_status, payer: x.payer, due: x.due_on }); });
  return out;
}
function payRow(p) {
  var act = { v: 'edit-assign-v', p: 'edit-assign', x: 'edit-expense' }[p.t];
  return row({ act: act, id: p.id, title: esc(p.name), sub: esc([p.what, p.payer ? p.payer + ' Pays' : 'No One Assigned To Pay', p.due && p.owed ? 'Due ' + fmtDay(p.due, { month: 'short', day: 'numeric' }) : ''].filter(Boolean).join(' · ')),
    right: '<span class="amt">' + money(p.amount) + (p.owed && p.owed !== p.amount ? '<small>' + money(p.owed) + ' Owed</small>' : '') + payPill(p.status, p.due) + '</span>' });
}
function wsMoney(e) {
  var m = eventMoney(e), st = subTabs('money', [['summary', 'Summary'], ['payments', 'Payments'], ['offerings', 'Offerings', evRows('ed_offerings').length], ['expenses', 'Expenses', evRows('ed_expenses').length]], 'summary');
  var h = st.html;
  if (st.cur === 'summary') {
    var pays = payables(e), cats = {};
    pays.forEach(function (p) { var k = { v: 'Vendors', p: 'Speakers And Stipends', x: 'Expenses' }[p.t]; cats[k] = (cats[k] || 0) + p.amount; });
    return h + '<div class="stats">' + stat('Budget', m.budget ? money(m.budget) : '—') + stat('Committed', money(m.committed), m.budget && m.committed > m.budget) + stat('Paid', money(m.paid)) + stat('Still Owed', money(m.owed), m.owed > 0) + stat('Given', money(m.given)) + stat(m.given - m.committed >= 0 ? 'Above Costs' : 'Short Of Costs', m.given || m.committed ? money(Math.abs(m.given - m.committed)) : '—', m.given - m.committed < 0) + '</div>' +
      (m.budget ? '<div class="grouplbl">Budget Used</div>' + meter(m.committed, m.budget) : '<p class="small muted">Set a budget for this event in its details to track it here.</p>') +
      secHead('Where It Goes') + listBox(Object.keys(cats).map(function (k) { return row({ title: esc(k), right: '<span class="amt">' + money(cats[k]) + '</span>' }); }), 'No costs yet.') +
      (on('money') && e.giving_link ? '<p class="small muted">The public page shows a Give Online button that opens your giving link.</p>' : '');
  }
  if (st.cur === 'payments') {
    var p = payables(e).sort(function (a, b) { return (b.owed > 0) - (a.owed > 0) || String(a.due || '9').localeCompare(String(b.due || '9')); });
    return h + '<p class="lead">Everything this event owes, with who is responsible for paying it. Tap one to update its status.</p>' +
      secHead('Still Owed', '', money(p.reduce(function (s, x) { return s + x.owed; }, 0))) + listBox(p.filter(function (x) { return x.owed > 0; }).map(payRow), 'Everything is paid.') +
      secHead('Paid In Full') + listBox(p.filter(function (x) { return x.owed <= 0; }).map(payRow), 'Nothing paid yet.');
  }
  if (st.cur === 'offerings') {
    var off = evRows('ed_offerings').sort(function (a, b) { return String(a.on_date || '').localeCompare(String(b.on_date || '')); });
    var nd = off.filter(function (o) { return !o.deposited; }).length;
    return h + '<div class="stats">' + stat('Total Given', money(m.given), true) + stat('Offerings', evRows('ed_offerings').length) + stat('Not Deposited', nd, nd > 0) + '</div>' + secHead('Offerings', addBtn('Record Offering', 'add-offering')) +
      listBox(off.map(function (o) {
        var t = num(o.cash) + num(o.checks) + num(o.online) + num(o.other);
        return row({ act: 'edit-offering', id: o.id, title: esc(o.service || 'Offering') + (o.on_date ? ' <span class="muted small">' + esc(fmtDay(o.on_date)) + '</span>' : ''), sub: 'Cash ' + money(o.cash) + ' · Checks ' + money(o.checks) + ' · Online ' + money(o.online) + (o.counter1 ? '<br>Counted By ' + esc([o.counter1, o.counter2].filter(Boolean).join(' And ')) : ''),
          right: '<span class="amt">' + money(t) + '</span>' + pill(o.deposited ? 'Deposited' : 'Not Deposited', o.deposited ? 'green' : 'amber') });
      }), 'Record each service’s offering after two people count it.');
  }
  var ex = evRows('ed_expenses');
  return h + secHead('Expenses', addBtn('Add Expense', 'add-expense'), money(ex.reduce(function (s, x) { return s + num(x.amount); }, 0))) +
    listBox(ex.map(function (x) { return payRow({ t: 'x', id: x.id, name: x.description, what: x.category || 'Expense', amount: num(x.amount), owed: x.pay_status === 'Paid In Full' ? 0 : num(x.amount), status: x.pay_status, payer: x.payer, due: x.due_on }); }), 'Supplies, permits, water and ice. Vendor and speaker costs are tracked on their own tabs.');
}

/* ---------- follow-up */
function wsFollowup(e) {
  var all = evRows('ed_cards').sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
  var c = function (s) { return all.filter(function (x) { return x.status === s; }).length; };
  var st = subTabs('followup', [['new', 'New', c('new')], ['contacted', 'Contacted', c('contacted')], ['connected', 'Connected', c('connected')], ['all', 'All', all.length]], 'new');
  var open = all.filter(function (x) { return x.status !== 'connected'; }), unassigned = open.filter(function (x) { return !x.follow_up_ref && !x.follow_up_by; }).length, late = open.filter(function (x) { return x.follow_up_on && x.follow_up_on < TODAY; }).length;
  var top = all.length ? secHead('Decisions', '', plural(all.length, 'Card')) + decisionTiles(all) + (unassigned || late ? '<div class="err soft">' + esc([unassigned ? plural(unassigned, 'card') + ' with no one assigned' : '', late ? late + ' past their follow-up date' : ''].filter(Boolean).join(' · ')) + '</div>' : '') : '';
  var list = st.cur === 'all' ? all : all.filter(function (x) { return x.status === st.cur; });
  return shareBar('c') + top + st.html + '<div class="btnrow">' + addBtn('Add A Card', 'add-card') + '<button class="btn sm plain" data-a="csv-cards">Download List</button></div>' +
    listBox(list.map(function (x) {
      return row({ act: 'edit-card', id: x.id, lead: avatar(x.name), title: esc(x.name), sub: (x.responses || []).map(function (r) { return '<span class="tag">' + esc(r) + '</span>'; }).join(' ') + (x.prayer ? '<br>Prayer: ' + esc(x.prayer) : '') + '<br>' + (x.follow_up_by ? 'Follow-Up By ' + esc(x.follow_up_by) : '<span class="danger">No One Assigned</span>'),
        right: pill(x.status[0].toUpperCase() + x.status.slice(1), { new: 'red', contacted: 'amber', connected: 'green' }[x.status]) });
    }), st.cur === 'new' ? 'No new cards. You’re caught up.' : 'Nothing here.');
}

/* ---------- testimonies */
function tmName(x) { return x.anonymous || !x.name ? 'Anonymous' : x.name; }
function tmRows(e) { return T('ed_testimonies').filter(function (x) { return x.event_id === (e || S.ev).id; }).sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); }); }
// Testimonies that can go in an email: the person said yes, and someone here approved it. Any event in the ministry counts.
function tmReady() { return T('ed_testimonies').filter(function (x) { return x.share === 'yes' && x.status === 'approved'; }).sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); }); }
function wsTestimonies(e) {
  var all = tmRows(e), c = function (s) { return all.filter(function (x) { return x.status === s; }).length; };
  var st = subTabs('tmsub', [['new', 'New', c('new')], ['approved', 'Approved', c('approved')], ['hidden', 'Hidden', c('hidden')], ['all', 'All', all.length]], 'new');
  var list = st.cur === 'all' ? all : all.filter(function (x) { return x.status === st.cur; });
  return (S.noTestimonies ? '<div class="err soft">Testimonies need the newest database setup. Run schema.sql again to turn them on.</div>' : '') + shareBar('t') + st.html +
    listBox(list.map(function (x) {
      return row({ act: 'tm-open', id: x.id, lead: avatar(tmName(x)), title: esc(tmName(x)), sub: esc(x.body.length > 120 ? x.body.slice(0, 120).trim() + '…' : x.body) + '<br>' + (x.share === 'yes' ? '<span class="tag">Okay To Share</span>' : '<span class="tag">Keep Private</span>'),
        right: pill({ new: 'New', approved: 'Approved', hidden: 'Hidden' }[x.status], { new: 'red', approved: 'green', hidden: 'amber' }[x.status]) });
    }), st.cur === 'new' ? 'No new testimonies. Share the link above in an email or a text to invite them.' : 'Nothing here.');
}
function tmSheet(id) {
  var x = byId('ed_testimonies', id); if (!x) return;
  openSheet(function () {
    var y = byId('ed_testimonies', id) || x;
    return '<h3>' + esc(tmName(y)) + '</h3><p class="lead">' + esc(fmtDay(String(y.created_at || '').slice(0, 10))) + ' · ' + (y.share === 'yes' ? 'Said yes to sharing' : 'Asked to keep this with the team') + '</p>' +
      '<div class="card tmbody">' + esc(y.body).replace(/\n/g, '<br>') + '</div>' +
      (y.share === 'yes' ? '<p class="small muted">' + (y.status === 'approved' ? 'Approved. You can tick it in any email to include it.' : 'Approve it to make it available in your emails.') + '</p>' : '<p class="small muted">This one was shared in confidence, so it cannot be added to an email.</p>') +
      '<div class="acts"><button class="btn ghost" data-a="tm-del" data-id="' + y.id + '">Delete</button><span class="grow"></span>' +
      (y.status !== 'hidden' ? '<button class="btn plain" data-a="tm-set" data-id="' + y.id + ':hidden">Hide</button>' : '<button class="btn plain" data-a="tm-set" data-id="' + y.id + ':new">Unhide</button>') +
      (y.share === 'yes' && y.status !== 'approved' ? '<button class="btn" data-a="tm-set" data-id="' + y.id + ':approved">Approve</button>' : '<button class="btn" data-a="close">Done</button>') + '</div>';
  }, null);
}
function tmSet(id, status) {
  var x = byId('ed_testimonies', id); if (!x) return;
  if (status === 'approved' && x.share !== 'yes') { toast('This one was shared in confidence'); return; }
  var nx = Object.assign({}, x, { status: status });
  busy(DB.save('ed_testimonies', nx), { approved: 'Approved', hidden: 'Hidden', new: 'Back in New' }[status]).then(function (r) { put('ed_testimonies', r && r.id ? r : nx); closeSheet(); render(); }, function () {});
}
/* ---------- share */
function pubUrl(kind) { var base = location.href.split('#')[0].split('?')[0]; return base + (DB.mode === 'demo' && !window.ED_DEMO ? '?demo' : '') + '#/' + kind + '/' + S.ev.slug; }
function qrSvg(text) { try { var q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) { return ''; } }
var SHARE = { t: ['Share A Testimony', 'People tell what God did, with their name or anonymously.', 'Scan To Share Your Testimony'], k: ['Self Check-In', 'Volunteers and guests check themselves in with the phone number they signed up with.', 'Scan To Check In'], v: ['Volunteer Sign-Up', 'People pick a spot to serve or a dish to bring.', 'Scan To Serve Or Bring Food'], r: ['Guest RSVP', 'Guests let you know they’re coming and how many.', 'Scan To RSVP'], c: ['Connection Card', 'Guests fill it out on their phone during the altar call or after service.', 'Scan To Fill Out A Connection Card'] };
function shareBar(k) {
  var url = pubUrl(k);
  return '<div class="sharebar"><button class="sb-qr" data-a="show-qr" data-id="' + k + '" aria-label="Show QR Code">' + qrSvg(url) + '</button><div class="main"><b>' + esc(SHARE[k][0]) + '</b><span>' + (S.ev.is_open ? 'No account needed.' : 'Sign-ups are closed.') + '</span></div>' +
    '<div class="sb-acts"><button class="btn sm plain" data-a="copy" data-v="' + esc(url) + '">Copy</button><button class="btn sm plain" data-a="show-qr" data-id="' + k + '">QR</button></div></div>';
}
/* ---------- share and print */
var DOCS = [
  ['summary', 'Event Summary', 'Dates, place, the team and key phone numbers on one page.', 'always'],
  ['tasks', 'Task List', 'Setup to teardown, by segment or by area. Print all of it or one team’s list, like Food or Stage.', 'tasks'],
  ['schedule', 'Run Of Show', 'The schedule day by day.', 'calendar'],
  ['agenda', 'Agenda', 'Each segment in order, with the time and who leads it.', 'agenda'],
  ['volunteers', 'Volunteer Roster', 'Each spot with who signed up and their phone numbers.', 'volunteers'],
  ['meals', 'Meal Sign-Ups', 'Who is bringing what, by day.', 'food'],
  ['guests', 'Guest List', 'RSVPs by day with party size, and a box for check-in.', 'guests'],
  ['contacts', 'Contact Sheet', 'Team, speakers, worship, vendors and contacts with phone numbers.', 'always'],
  ['equipment', 'Equipment Checklist', 'Items and counts, with Loaded and Returned boxes.', 'equipment'],
  ['payments', 'Payments Owed', 'What is still owed, to whom, who pays and when.', 'money'],
  ['recap', 'Event Recap', 'One page for the board and for next year: attendance, volunteers, decisions, money, tasks, answered prayer and notes.', 'always'],
  ['prayer', 'Prayer Guide', 'Theme, scripture, declarations, what you’re interceding for and what God did. Private needs are left off.', 'prayer']
];
function docOn(d) { return d[3] === 'always' || (d[3] === 'money' ? canAdmin() && (on('money') || on('vendors')) : on(d[3])); }
function sharePage(e) {
  var links = [];
  if (on('volunteers') || on('food')) links.push('v');
  if (on('guests')) links.push('r');
  if (on('followup')) links.push('c');
  if (on('volunteers') || on('guests')) links.push('k');
  return '<div class="share-intro"><h2>Share And Print</h2><p class="small muted">Send a link, show a QR code, or print a sheet. Printing lets you save as a PDF to text or email.</p></div>' +
    (links.length ? secHead('Links And QR Codes') + links.map(shareBar).join('') : '') +
    mailList(e) +
    secHead('Printable Sheets') + '<div class="list">' + DOCS.filter(docOn).map(function (d) {
      return row({ act: 'doc', id: d[0], lead: '<span class="docic">' + IC.list + '</span>', title: esc(d[1]), sub: esc(d[2]) });
    }).join('') + '</div>' +
    (e.is_open ? '' : '<div class="err" style="margin-top:12px">Sign-ups and RSVPs are closed for this event. Open them again in the event details.</div>');
}
function teamLabel(k) { return (TEAMS.find(function (x) { return x[0] === k; }) || [, k])[1]; }
function docBuild(k) {
  var e = S.ev, o = org() || {}, H = [], T2 = [], title = (DOCS.find(function (d) { return d[0] === k; }) || [, 'Sheet'])[1];
  var dayLbl = function (d) { return d ? fmtLong(d) : 'Any Day'; };
  var box = '<span class="pbox"></span>';
  function table(cols, rows) { return '<table><thead><tr>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; }
  function h2(t) { H.push('<h2>' + esc(t) + '</h2>'); T2.push('', t.toUpperCase()); }
  function none(t) { H.push('<p class="none">' + esc(t) + '</p>'); T2.push(t); }
  if (k === 'summary') {
    H.push('<dl>' + [['When', [fmtRange(e.starts_on, e.ends_on), e.time_label].filter(Boolean).join(' · ')], ['Where', [e.place, e.address].filter(Boolean).join(', ')], ['Contact', e.contact_line]].filter(function (x) { return x[1]; }).map(function (x) { T2.push(x[0] + ': ' + x[1]); return '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>');
    if (e.about) { H.push('<p>' + esc(e.about) + '</p>'); T2.push('', e.about); }
    var lead = evRows('ed_event_people').filter(function (a) { return a.team !== 'volunteer'; }).map(function (a) { return { a: a, p: byId('ed_people', a.person_id) || { name: '' } }; }).sort(function (x, y) { return TEAMS.findIndex(function (t) { return t[0] === x.a.team; }) - TEAMS.findIndex(function (t) { return t[0] === y.a.team; }) || x.p.name.localeCompare(y.p.name); });
    if (lead.length) { h2('Team'); H.push(table(['Name', 'Team', 'Role', 'Phone'], lead.map(function (x) { T2.push(x.p.name + ' · ' + teamLabel(x.a.team) + (x.p.phone ? ' · ' + x.p.phone : '')); return [esc(x.p.name), esc(teamLabel(x.a.team)), esc(x.a.role || x.p.title || ''), esc(x.p.phone || '')]; }))); }
    var stats = [];
    if (on('volunteers') && num(e.volunteer_goal)) stats.push(['Volunteers', volCount() + ' of ' + num(e.volunteer_goal)]);
    if (on('guests') && fill('attend').need) stats.push(['RSVPs', fill('attend').have + ' coming']);
    if (on('tasks')) { var ts = evRows('ed_tasks'); stats.push(['Tasks', ts.filter(function (t) { return t.done; }).length + ' of ' + ts.length + ' done']); }
    if (stats.length) { h2('Status'); H.push('<dl>' + stats.map(function (s) { T2.push(s[0] + ': ' + s[1]); return '<dt>' + s[0] + '</dt><dd>' + esc(s[1]) + '</dd>'; }).join('') + '</dl>'); }
  }
  if (k === 'tasks') {
    var tby = S.sub.taskby === 'area' ? 'area' : 'phase', tg = taskGroups(tby, S.taskArea), all = tg.all;
    if (S.taskArea) title += ' · ' + (S.taskArea === '-' ? 'No Area' : S.taskArea);
    tg.groups.forEach(function (gr) {
      var list = gr[1]; h2(gr[0]);
      var mid = tby === 'area' || !S.taskArea, cols = ['', 'Task'].concat(mid ? [tby === 'area' ? 'When' : 'Area'] : [], ['Who', 'Due']);
      H.push(table(cols, list.map(function (t) { T2.push((t.done ? '[x] ' : '[ ] ') + t.title + (tby !== 'area' && t.area ? ' · ' + t.area : '') + (t.owner ? ' · ' + t.owner : '') + (t.due_on ? ' · ' + fmtDay(t.due_on) : '')); return [t.done ? '<span class="pbox on">✓</span>' : box, '<span class="' + (t.done ? 'done' : '') + '">' + esc(t.title) + '</span>' + (t.notes ? '<div class="sm">' + esc(t.notes) + '</div>' : ''), ].concat(mid ? [esc(tby === 'area' ? phaseLbl(phaseOf(t)) : t.area || '')] : [], [esc(t.owner || ''), esc([t.due_on ? fmtDay(t.due_on) : '', t.due_time].filter(Boolean).join(' '))]); })));
    });
    if (!all.length) none(S.taskArea ? 'No tasks in this area.' : 'No tasks yet.');
  }
  if (k === 'schedule') {
    var sch = evRows('ed_schedule').sort(function (x, y) { return String(x.on_date || '').localeCompare(String(y.on_date || '')) || String(x.start_time || '').localeCompare(String(y.start_time || '')); }), day = null, rows = [];
    sch.forEach(function (s) { if (s.on_date !== day) { if (rows.length) H.push(table(['Time', 'What', 'Where', 'Who'], rows)); rows = []; day = s.on_date; h2(dayLbl(day)); } T2.push([fmtTime(s.start_time), s.title, s.location, s.owner].filter(Boolean).join(' · ')); rows.push([esc([fmtTime(s.start_time), s.end_time ? '– ' + fmtTime(s.end_time) : ''].filter(Boolean).join(' ')), esc(s.title) + (s.notes ? '<div class="sm">' + esc(s.notes) + '</div>' : ''), esc(s.location || ''), esc(s.owner || '')]); });
    if (rows.length) H.push(table(['Time', 'What', 'Where', 'Who'], rows));
    if (!sch.length) none('Nothing on the schedule yet.');
  }
  if (k === 'volunteers' || k === 'meals' || k === 'guests') {
    var kind = { volunteers: 'serve', meals: 'meal', guests: 'attend' }[k], its = evRows('ed_items').filter(function (i) { return i.kind === kind; }).sort(function (x, y) { return String(x.on_date || '').localeCompare(String(y.on_date || '')) || x.sort - y.sort; });
    if (k === 'volunteers' && assigned('volunteer').length) { h2('Volunteer Team'); H.push(table(['Name', 'Role', 'Phone'], assigned('volunteer').map(function (x) { T2.push(x.p.name + (x.p.phone ? ' · ' + x.p.phone : '')); return [esc(x.p.name), esc(x.a.role || x.p.title || ''), esc(x.p.phone || '')]; }))); }
    its.forEach(function (i) {
      var su = signups(i.id).slice().sort(function (x, y) { return x.name.localeCompare(y.name); });
      h2(i.title + ' · ' + dayLbl(i.on_date) + (i.time_label ? ' · ' + i.time_label : '') + ' · ' + (kind === 'attend' ? taken(i) + ' coming' : su.length + ' of ' + i.needed));
      if (!su.length) { none('No one yet.'); return; }
      H.push(table(kind === 'attend' ? ['', 'Name', 'Party', 'Phone'] : kind === 'meal' ? ['Name', 'Bringing', 'Phone'] : ['', 'Name', 'Phone', 'Note'], su.map(function (s) {
        T2.push(s.name + (kind === 'attend' ? ' (' + (s.party || 1) + ')' : '') + (kind === 'meal' && s.note ? ' · ' + s.note : '') + (s.phone ? ' · ' + s.phone : ''));
        return kind === 'attend' ? [s.checked_in_at ? '<span class="pbox on">✓</span>' : box, esc(s.name), String(s.party || 1), esc(s.phone || '')] : kind === 'meal' ? [esc(s.name), esc(s.note || ''), esc(s.phone || '')] : [s.checked_in_at ? '<span class="pbox on">✓</span>' : box, esc(s.name), esc(s.phone || ''), esc(s.note || '')];
      })));
    });
    if (!its.length && !(k === 'volunteers' && assigned('volunteer').length)) none('Nothing to list yet.');
  }
  if (k === 'contacts') {
    var groups = [];
    TEAMS.filter(function (t) { return t[0] !== 'volunteer'; }).forEach(function (t) { var l = assigned(t[0]); if (l.length) groups.push([t[1], l.map(function (x) { return [x.p.name, x.a.role || x.p.title || '', x.p.phone || '', x.p.email || '']; })]); });
    var vs = evRows('ed_event_vendors').map(function (a) { var v = byId('ed_vendors', a.vendor_id) || {}; return [v.name || '', [a.service, v.contact_name].filter(Boolean).join(' · '), v.phone || '', v.email || '']; });
    if (vs.length) groups.push(['Vendors', vs]);
    var cs = evRows('ed_event_contacts').map(function (a) { var c = byId('ed_contacts', a.contact_id) || {}; return [c.name || '', [c.role, c.organization].filter(Boolean).join(' · '), c.phone || '', c.email || '']; });
    if (cs.length) groups.push(['Contacts', cs]);
    groups.forEach(function (g) { h2(g[0]); H.push(table(['Name', 'Role', 'Phone', 'Email'], g[1].map(function (r) { T2.push(r.filter(Boolean).join(' · ')); return r.map(esc); }))); });
    if (!groups.length) none('No one is on this event yet.');
  }
  if (k === 'equipment') {
    var eq = evRows('ed_event_equipment').map(function (a) { return { a: a, g: byId('ed_equipment', a.equipment_id) || { name: '' } }; }).sort(function (x, y) { return String(x.g.category || '').localeCompare(String(y.g.category || '')) || x.g.name.localeCompare(y.g.name); });
    if (eq.length) H.push(table(['Loaded', 'Returned', 'Item', 'Qty', 'Stored At'], eq.map(function (x) { T2.push((x.a.loaded ? '[x] ' : '[ ] ') + x.g.name + ' × ' + num(x.a.quantity)); return [x.a.loaded ? '<span class="pbox on">✓</span>' : box, x.a.returned ? '<span class="pbox on">✓</span>' : box, esc(x.g.name) + (x.g.condition && x.g.condition !== 'Good' ? ' <b>(' + esc(x.g.condition) + ')</b>' : ''), String(num(x.a.quantity)), esc(x.g.location || '')]; })));
    else none('No equipment on this event yet.');
  }
  if (k === 'payments') {
    var ps = payables(e).filter(function (p) { return p.owed > 0; }).sort(function (x, y) { return String(x.due || '9').localeCompare(String(y.due || '9')); });
    if (ps.length) { H.push(table(['To', 'For', 'Owed', 'Who Pays', 'Due'], ps.map(function (p) { T2.push(p.name + ' · ' + money(p.owed) + (p.payer ? ' · ' + p.payer : '') + (p.due ? ' · due ' + fmtDay(p.due) : '')); return [esc(p.name || ''), esc(p.what || ''), money(p.owed), esc(p.payer || ''), p.due ? esc(fmtDay(p.due)) : '']; }))); H.push('<p class="total">Total owed: ' + money(ps.reduce(function (s, p) { return s + p.owed; }, 0)) + '</p>'); }
    else none('Nothing is owed right now.');
  }
  if (k === 'recap') {
    var dl = function (pairs) { pairs = pairs.filter(function (p) { return p[1] !== '' && p[1] != null && p[1] !== 0 && p[1] !== '0'; }); if (!pairs.length) { if (/^<h2>/.test(H[H.length - 1])) { H.pop(); T2.splice(-2); } return; } H.push('<dl>' + pairs.map(function (p) { T2.push(p[0] + ': ' + p[1]); return '<dt>' + esc(p[0]) + '</dt><dd>' + esc(String(p[1])) + '</dd>'; }).join('') + '</dl>'); };
    if (e.theme) { H.push('<p><b>' + esc(e.theme) + '</b></p>'); T2.push('', e.theme); }
    var att = evRows('ed_items').filter(function (i) { return i.kind === 'attend'; }), rs = [].concat.apply([], att.map(function (i) { return signups(i.id); }));
    var srv = evRows('ed_items').filter(function (i) { return i.kind === 'serve'; }), vs = [].concat.apply([], srv.map(function (i) { return signups(i.id); }));
    if (on('guests') || on('volunteers')) { h2('People'); dl([
      on('guests') && rs.length ? ['RSVPs', rs.reduce(function (s, x) { return s + (x.party || 1); }, 0) + ' people (' + plural(rs.length, 'RSVP') + ')'] : ['', ''],
      on('guests') ? ['Guests Checked In', rs.filter(function (x) { return x.checked_in_at; }).reduce(function (s, x) { return s + (x.party || 1); }, 0)] : ['', ''],
      on('volunteers') ? ['Volunteers', volCount() + (num(e.volunteer_goal) ? ' of a goal of ' + num(e.volunteer_goal) : '')] : ['', ''],
      on('volunteers') && vs.length ? ['Volunteers Checked In', vs.filter(function (x) { return x.checked_in_at; }).length + ' of ' + vs.length + ' who signed up'] : ['', ''],
      ['Team', evRows('ed_event_people').filter(function (x) { return x.team !== 'volunteer'; }).length]]); }
    var cards = evRows('ed_cards');
    if (on('followup')) { h2('Connection Cards'); dl([['Cards', cards.length]].concat(DECISIONS.map(function (d) { var n = cards.filter(function (c) { return (c.responses || []).indexOf(d[0]) >= 0; }).length; return [d[1], n || '']; }), [['Followed Up', cards.filter(function (c) { return c.status !== 'new'; }).length + ' of ' + cards.length]])); }
    if (on('money') || on('vendors')) { var mm = eventMoney(e); h2('Money'); dl([['Budget', mm.budget ? money(mm.budget) : ''], ['Committed', money(mm.committed)], ['Paid', money(mm.paid)], ['Still Owed', mm.owed ? money(mm.owed) : ''], ['Given', mm.given ? money(mm.given) : '']]); }
    var tks = evRows('ed_tasks'); if (tks.length) { h2('Tasks'); dl([['Done', tks.filter(function (t) { return t.done; }).length + ' of ' + tks.length], ['Still Open', tks.filter(function (t) { return !t.done; }).map(function (t) { return t.title; }).slice(0, 8).join(', ')]]); }
    var ans = evRows('ed_prayer').filter(function (p) { return p.kind === 'intercede' && p.answer && !p.private; });
    if (ans.length) { h2('What God Did'); H.push('<ul>' + ans.map(function (p) { var w = prayFor(p); T2.push('• ' + (w ? w.name + ': ' : '') + p.title + ': ' + p.answer); return '<li><b>' + esc((w ? w.name + ': ' : '') + p.title) + '</b><br>' + esc(p.answer) + '</li>'; }).join('') + '</ul>'); }
    if (e.debrief) { h2('Notes For Next Year'); H.push('<p>' + esc(e.debrief) + '</p>'); T2.push(e.debrief); }
  }
  if (k === 'agenda') {
    var agDays = evDays(e), agList = agDays.length > 1 ? agDays : [agDays[0] || ''], anyAg = false;
    agList.forEach(function (d) {
      var ag = agendaRows(e, d); if (!ag.length) return; anyAg = true;
      if (agDays.length > 1) h2(dayName(d, agDays) + ' · ' + fmtLong(d));
      H.push(table(['#', 'Time', 'Segment', 'Led By', 'Min'], ag.map(function (x, i) { var w = refContact(x.leader_ref), nm = w ? w.name : x.leader || ''; T2.push((i + 1) + '. ' + [x.start_time ? fmtTime(x.start_time) : '', x.title, nm, x.minutes ? x.minutes + ' min' : ''].filter(Boolean).join(' · ')); return [String(i + 1), esc(x.start_time ? fmtTime(x.start_time) : ''), esc(x.title) + (x.notes ? '<br><small>' + esc(x.notes) + '</small>' : ''), esc(nm), x.minutes ? String(x.minutes) : '']; })));
    });
    if (!anyAg) none('No segments yet.');
  }
  if (k === 'prayer') {
    if (e.theme || e.purpose) { H.push('<div class="ptheme">' + (e.theme ? '<b>' + esc(e.theme) + '</b>' : '') + (e.purpose ? '<p>' + esc(e.purpose) + '</p>' : '') + '</div>'); T2.push('', e.theme || '', e.purpose || ''); }
    var pv = prayers('verse'), pd = prayers('declare'), pi = prayers('intercede').filter(function (p) { return !p.private; });
    var lineFor = function (p) { var w = prayFor(p); return (w ? w.name + ': ' : '') + p.title; };
    if (pv.length) { h2('Scripture'); pv.forEach(function (p) { H.push('<blockquote>' + (p.body ? '<p>' + esc(p.body) + '</p>' : '') + '<cite>' + esc(p.title) + '</cite></blockquote>'); T2.push((p.body ? '“' + p.body + '” ' : '') + p.title); }); }
    if (pd.length) { h2('We Declare'); H.push('<ol>' + pd.map(function (p, i) { T2.push((i + 1) + '. ' + p.title); return '<li>' + esc(p.title) + '</li>'; }).join('') + '</ol>'); }
    var po = pi.filter(function (p) { return !p.answer; }), pa = pi.filter(function (p) { return p.answer; });
    if (po.length) { h2('Interceding For'); H.push('<ul>' + po.map(function (p) { T2.push('• ' + lineFor(p) + (p.body ? ' (' + p.body + ')' : '')); return '<li><b>' + esc(lineFor(p)) + '</b>' + (p.body ? '<br>' + esc(p.body) : '') + '</li>'; }).join('') + '</ul>'); }
    if (pa.length) { h2('What God Did'); H.push('<ul>' + pa.map(function (p) { T2.push('• ' + lineFor(p) + ': ' + p.answer); return '<li><b>' + esc(lineFor(p)) + '</b><br>' + esc(p.answer) + '</li>'; }).join('') + '</ul>'); }
    if (!pv.length && !pd.length && !pi.length && !e.theme && !e.purpose) none('Nothing added yet.');
  }
  var headHtml = '<header class="phead">' + (o.logo ? '<img src="' + esc(o.logo) + '" alt="">' : '') + '<div><div class="pmin">' + esc(o.name || '') + '</div><h1>' + esc(e.title) + '</h1><div class="pmeta">' + esc(title + ' · ' + [fmtRange(e.starts_on, e.ends_on), e.place].filter(Boolean).join(' · ')) + '</div></div></header>';
  var text = [e.title + ' · ' + title, [fmtRange(e.starts_on, e.ends_on), e.time_label, e.place].filter(Boolean).join(' · ')].concat(T2).join('\n');
  return { title: title, html: '<div class="printdoc">' + headHtml + H.join('') + '<footer>Printed ' + esc(fmtLong(TODAY)) + ' · Table & Task</footer></div>', text: text };
}
function openDoc(k) {
  var d = docBuild(k);
  openSheet(function () {
    var opts = k === 'tasks' && evRows('ed_tasks').length ? '<div class="docopts">' + tabs([['phase', 'By Segment'], ['area', 'By Area']], S.sub.taskby === 'area' ? 'area' : 'phase', 'doc-by', 'subtabs mini') + areaSelect('dk_area', 'doc-area', S.taskArea) + '</div>' : '';
    d = docBuild(k);
    return '<h3>' + esc(d.title) + '</h3>' + opts + '<div class="docprev">' + d.html + '</div>' +
      shareTools('doc', k) + '<div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Done</button></div>';
  });
}
function printHtml(html) { var d = document.createElement('div'); d.className = 'printonly'; d.innerHTML = html; document.body.appendChild(d); window.print(); setTimeout(function () { d.remove(); }, 800); }
function showQr(k) {
  var url = pubUrl(k);
  openSheet(function () {
    return '<h3>' + esc(SHARE[k][0]) + '</h3><p class="lead">' + esc(SHARE[k][1]) + ' Text the link, post it, or print the QR code for the tent and tables.</p><div class="qrbig-sheet">' + qrSvg(url) + '</div><div class="urlbox">' + esc(url) + '</div>' +
      shareTools('qr', k, '<button class="btn sm plain" data-a="copy" data-v="' + esc(url) + '">Copy Link</button><button class="btn sm plain" data-a="open-pub" data-id="' + k + '">Open Page</button>') + '<div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Done</button></div>';
  });
}
