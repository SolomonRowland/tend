/* Table & Task: sign-in, first-time setup and the ministry-level screens (Home, My Stuff, Events, People, Ministry, Settings). */
/* ================================================================ auth + setup */
// Sign in with a texted code needs Supabase phone sign-in turned on with Twilio (a paid service).
// Off for now: people sign in with email and a password. Set to true once phone sign-in is set up.
var TEXT_SIGNIN = false;
// Turn on once Google is set up in Supabase (Authentication, Sign In / Providers, Google).
var GOOGLE_SIGNIN = false;
// Ask the phone or browser to remember this login, where it offers that (Chrome and Android). iPhones offer to
// save on their own when the sign-in form is sent, which is why the form has real email and password fields.
function savePassword(email, pw) {
  try { if (window.PasswordCredential && navigator.credentials && navigator.credentials.store) navigator.credentials.store(new window.PasswordCredential({ id: email, password: pw, name: email })).catch(function () {}); } catch (e) {}
}
function viewAuth() {
  var up = S.authMode === 'up', reset = S.authMode === 'reset';
  var intro = '<div class="auth signin"><div class="logo">' + IC.logo + '</div><h1>Table & Task</h1>' +
    '<p class="lead">Plan your ministry\u2019s events in one place: schedule, volunteers, vendors and budget.</p>';
  var demo = '<div class="scrip"><p class="q">\u201CTo make ready a people prepared for the Lord.\u201D</p><p class="r">Luke 1:17</p></div></div>';
  // Default: sign in (or create an account) with a code texted to your phone. No password to remember.
  if (TEXT_SIGNIN && S.authVia !== 'email') {
    var sent = S.otpPhone;
    return intro + '<form data-form="auth-phone" class="fgrid">' +
      (sent ? '<div class="fld"><p class="small" style="margin:0">We texted a 6-digit code to <b>' + esc(prettyPhone(S.otpPhone)) + '</b>.</p></div><div class="fld"><label for="a_code">Code</label><input class="inp otp" id="a_code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="8" required autofocus></div>'
        : '<div class="fld"><label for="a_phone">Your Mobile Number</label><input class="inp" id="a_phone" name="phone" type="tel" data-raw inputmode="tel" autocomplete="tel" placeholder="(555) 555-0123" required autofocus></div>') +
      '<div class="fld"><button class="btn block' + (S.busy ? ' saving' : '') + '" type="submit"' + (S.busy ? ' disabled' : '') + '>' + (sent ? 'Sign In' : 'Text Me A Code') + '</button></div></form>' +
      (sent ? '<p class="small muted"><a href="#" data-a="otp-resend">Send it again</a> · <a href="#" data-a="otp-change">Use a different number</a></p>' : '<p class="small muted">New or returning, it’s the same: we text you a code and you’re in. Message and data rates may apply.</p>') +
      (S.authMsg ? '<div class="err" role="alert">' + esc(S.authMsg) + '</div>' : '') +
      '<p class="small muted" style="margin-top:16px"><a href="#" data-a="auth-via" data-v="email">Use email and a password instead</a></p>' + demo;
  }
  return intro +
    (GOOGLE_SIGNIN && !reset ? '<button class="btn plain block gbtn" data-a="auth-google"' + (S.busy ? ' disabled' : '') + '><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>Continue With Google</button><div class="ordiv"><span>or use email</span></div>' : '') +
    '<form data-form="auth" class="fgrid" method="post" action="#">' +
    '<div class="fld"><label for="a_email">Email</label><input class="inp" id="a_email" name="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" inputmode="email" enterkeyhint="next" required></div>' +
    (reset ? '' : '<div class="fld"><label for="a_pw">Password</label><div class="pwwrap"><input class="inp" id="a_pw" name="pw" type="password" autocomplete="' + (up ? 'new-password' : 'current-password') + '" minlength="8" enterkeyhint="go" required>' + '<button type="button" class="pwshow" data-a="pw-show" aria-label="Show password" aria-pressed="false">Show</button></div>' + (up ? '<span class="hint">At least 8 characters.</span>' : '') + '</div>') +
    (reset ? '' : '<div class="fld"><div class="authmode" role="tablist" aria-label="Create an account or sign in"><button type="button" role="tab" data-a="auth-mode" data-v="up" aria-selected="' + up + '">Create Account</button><button type="button" role="tab" data-a="auth-mode" data-v="in" aria-selected="' + !up + '">Sign In</button></div></div>') +
    '<div class="fld"><button class="btn block' + (S.busy ? ' saving' : '') + '" type="submit"' + (S.busy ? ' disabled' : '') + '>' + (reset ? 'Send Reset Link' : up ? 'Create My Account' : 'Sign In') + '</button></div></form>' +
    (up ? '<p class="small muted">Each login belongs to one ministry. If you serve with two ministries, use a different email for each.</p>' : '') +
    (up ? '<p class="small muted">By creating an account you agree to the <a href="https://tableandtask.com/terms.html" target="_blank" rel="noopener">Terms</a> and the <a href="https://tableandtask.com/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</p>' : '') +
    (S.authMsg ? '<div class="err" role="alert">' + esc(S.authMsg) + '</div>' : '') +
    (reset ? '' : '<p class="small muted" style="margin-top:14px">On a shared computer, sign out when you finish.</p>') +
    '<p class="small muted" style="margin-top:16px">' + (reset ? '<a href="#" data-a="auth-mode" data-v="in">Back To Sign In</a>' : up ? '' : '<a href="#" data-a="auth-mode" data-v="reset">Forgot Password</a>') + '</p>' + (TEXT_SIGNIN ? '<p class="small muted"><a href="#" data-a="auth-via" data-v="phone">Sign in with a text code instead</a></p>' : '') +
    demo;
}
function e164(p) { var s = String(p || '').trim(), d = s.replace(/[^0-9]/g, ''); if (s.charAt(0) === '+' && d.length >= 8) return '+' + d; if (d.length === 10) return '+1' + d; if (d.length === 11 && d.charAt(0) === '1') return '+' + d; return ''; }
function prettyPhone(p) { var d = digits(p); if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1); return d.length === 10 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : String(p || ''); }
function otpErr(e) {
  var m = String((e && e.message) || e || '');
  if (/provider|phone.*(disabled|not enabled)|sms.*(disabled|not)/i.test(m)) return 'Text sign-in isn’t turned on for this app yet. Use email for now.';
  if (/expired|invalid|token/i.test(m)) return 'That code didn’t work or has expired. Tap “Send it again” for a new one.';
  if (/rate|seconds|too many/i.test(m)) return 'Please wait a minute before asking for another code.';
  return errMsg(e);
}
function viewSetup() {
  return head('Table & Task', '', '', '<button class="link" data-a="signout">Sign Out</button>') + '<main>' +
    '<h1>Set Up Your Ministry</h1><p class="lead">This login will belong to one ministry. Start a new ministry account, or join one with an invite link.</p>' +
    '<div class="card"><h2>Start A Ministry</h2><form data-form="create-org" class="fgrid">' +
    '<div class="fld"><label for="o_name">Ministry Name</label><input class="inp" id="o_name" name="name" placeholder="Grace Fellowship" required></div>' +
    '<div class="fld"><label for="o_me">Your Name</label><input class="inp" id="o_me" name="me" autocomplete="name" required></div>' +
    '<div class="fld half"><label for="o_phone">Your Mobile Phone</label><input class="inp" id="o_phone" name="phone" type="tel" inputmode="tel" autocomplete="tel"><span class="hint">Optional. Shown to your team.</span></div>' +
    '<div class="fld half"><label for="o_tax">Ministry Tax ID (EIN)</label><input class="inp" id="o_tax" name="tax_id" placeholder="12-3456789"><span class="hint">Optional.</span></div>' +
    '<div class="fld"><button class="btn block" type="submit">Start The Account</button></div></form></div>' +
    '<div class="card"><h2>Join A Ministry</h2><form data-form="join" class="fgrid">' +
    '<div class="fld"><label for="j_code">Invite Code</label><input class="inp" id="j_code" name="code" value="' + esc(lget('ed.join') || '') + '" placeholder="From the invite link"></div>' +
    '<div class="fld"><label for="j_me">Your Name</label><input class="inp" id="j_me" name="me" required></div>' +
    '<div class="fld"><button class="btn ghost block" type="submit">Join</button></div></form></div>' +
    (S.authMsg ? '<div class="err" role="alert">' + esc(S.authMsg) + '</div>' : '') + '</main>';
}

/* ================================================================ ministry shell */
function viewShell() {
  if (S.tab === 'settings') return viewSettings();
  if (S.tab === 'board' && !isBoard()) S.tab = 'home';
  if (S.tab === 'ministry') goMinistry();
  if (window.boardSyncSoon) boardSyncSoon(); // keep the board roster in step with the Board contact type, wherever the owner is
  var nk = navKey(S.tab), mk = minKey();
  var body = S.tab === 'directory' ? viewDirectory() : S.tab === 'events' ? viewEvents() : S.tab === 'mine' ? viewMine() : S.tab === 'board' ? viewBoard() : S.tab === 'todo' ? viewTodos() : S.tab === 'giving' ? viewGiving() : viewHome();
  var bar = isDesk() ? '' : nk === 'home' ? tabs([['home', 'Overview'], ['mine', 'My Stuff']], S.tab === 'mine' ? 'mine' : 'home', 'nav', 'areabar') : nk === 'ministry' ? tabs(minTabs(), mk, 'min-tab', 'areabar') : '';
  var me = myMember(), hr = new Date().getHours();
  var title = S.tab === 'home' ? (hr < 12 ? 'Good Morning' : hr < 17 ? 'Good Afternoon' : 'Good Evening') : { events: 'Events', directory: nk === 'ministry' ? 'Ministry' : 'People', mine: 'My Stuff', board: 'Ministry', todo: 'Ministry', giving: 'Ministry' }[S.tab];
  if (isDesk() && nk === 'ministry') title = (minTabs().filter(function (t) { return t[0] === mk; })[0] || [0, title])[1];
  var sub = S.tab === 'home' ? [me.name ? me.name.split(' ')[0] : '', new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })].filter(Boolean).join(' · ') : S.tab === 'mine' ? 'Everything on your plate, across every event' : S.tab === 'board' ? 'Board meetings · board members only' : S.tab === 'todo' ? 'Work that isn’t part of an event' : S.tab === 'giving' ? 'Offerings from events and to the ministry' : nk === 'ministry' ? (S.dirTab === 'equipment' ? 'What your ministry owns' : 'What your ministry plans to spend') : S.tab === 'directory' ? 'Everyone your ministry works with' : '';
  return shellHead(bar, title, sub, logoMark(),
      plusFor() + srchBtn() + '<button class="iconbtn" data-a="open-settings" aria-label="Settings">' + IC.gear + '</button>', org().name) +
    '<main>' + body + demoNote() + '</main>' +
    mainNav(S.tab, '');
}
// The white plus at the top right adds whatever belongs to the tab or sub-tab you are on.
function plusBtn(label, act, id) { return '<button class="btn sm newev" data-a="' + act + '"' + (id ? ' data-id="' + esc(id) + '"' : '') + ' aria-label="' + esc(label) + '">' + IC.plus + '<span> ' + esc(label) + '</span></button>'; }
function plusFor() {
  if (S.tab === 'events') return plusBtn('New Event', 'new-event');
  if (S.tab === 'board') return plusBtn('Schedule Meeting', 'mtg-new');
  if (S.tab === 'todo') return plusBtn('Add To-Do', 'todo-new');
  if (S.tab === 'giving') return plusBtn('Record Offering', 'gift-new');
  if (S.tab === 'directory') { var ty = S.dirType || ''; return S.dirTab === 'equipment' ? plusBtn('Add Equipment', 'dir-add', 'ed_equipment') : S.dirTab === 'budget' ? plusBtn('Add Line', 'dir-add', 'ed_budget') : plusBtn('Add Contact', 'contact-new', ty === 'dup' ? '' : ty); }
  return plusBtn('Add', 'quick-add');
}
function shellHead(bar) { var h = head.apply(null, [].slice.call(arguments, 1)); return bar ? h.replace(/<\/header>$/, bar + '</header>') : h; }
/* Four main places. Home holds Overview and My Stuff; People is the contacts; Ministry holds Board (board members
   only), Budget and Equipment. Inside, S.tab keeps its older values (mine, board, directory + S.dirTab). */
function navKey(tab) { return tab === 'mine' ? 'home' : tab === 'board' || tab === 'todo' || tab === 'giving' || tab === 'ministry' || (tab === 'directory' && S.dirTab !== 'contacts') ? 'ministry' : tab; }
function minKey() { return S.tab === 'board' ? 'board' : S.tab === 'todo' ? 'todo' : S.tab === 'giving' ? 'giving' : S.dirTab; }
// To-dos live under Home > My Stuff, so Ministry has no To-Do tab.
function minTabs() { return (isBoard() ? [['board', 'Board']] : []).concat(canAdmin() ? [['giving', 'Giving'], ['budget', 'Budget']] : [], [['equipment', 'Equipment']]); }
function goMinistry(k) {
  k = k || S.minTab || 'board'; if (k === 'todo' || !minTabs().some(function (t) { return t[0] === k; })) k = minTabs()[0][0];
  S.minTab = k; if (k === 'board') S.tab = 'board'; else if (k === 'giving') S.tab = 'giving'; else { S.tab = 'directory'; S.dirTab = k; S.dirQ = ''; S.dirCat = ''; }
}
// The four main places. On a phone it is the bottom bar (hidden inside an event, which has its own back button);
// on a wide screen it is a sidebar that stays put inside events too.
function mainNav(cur, cls) {
  var desk = isDesk(), nk = navKey(cur), inEv = desk && !!S.ev && cls === 'deskonly';
  function kid(c, act, attrs, label, on) { return '<button class="' + c + '" data-a="' + act + '" ' + attrs + (on ? ' aria-current="page"' : '') + '><span>' + esc(label) + '</span></button>'; }
  // On a wide screen every tab and sub-tab is listed here, so the page itself has no tab bars.
  function kids(k) {
    if (!desk) return '';
    if (k === 'events' && inEv) {
      var e = S.ev;
      return '<div class="navev">' + esc(e.title) + '</div>' + AREAS.filter(function (a) { return areaOn(a[0]); }).map(function (a) {
        var subs = a[0] === 'overview' || a[0] === 'money' ? [] : areaSubs(a[0]), here = S.evTab === a[0];
        if (!subs.length) return kid('sub solo', 'ev-tab', 'data-v="' + a[0] + '"', a[1], here);
        var curSub = S.sub['area_' + a[0]]; if (!subs.some(function (x) { return x[0] === curSub; })) curSub = subs[0][0];
        return kid('grp', 'ev-tab', 'data-v="' + a[0] + '"', a[1], false) + subs.map(function (x) { return kid('sub', 'sub-tab', 'data-k="area_' + a[0] + '" data-v="' + x[0] + '"', x[1], here && curSub === x[0]); }).join('');
      }).join('') + kid('sub last', 'ev-tab', 'data-id="sharepage"', 'Share And Print', S.evTab === 'share');
    }
    if (inEv) return '';
    if (k === 'home') return kid('sub', 'nav', 'data-v="home"', 'Overview', S.tab === 'home') + kid('sub', 'nav', 'data-v="mine"', 'My Stuff', S.tab === 'mine');
    if (k === 'ministry') return minTabs().map(function (t) { return kid('sub', 'min-tab', 'data-v="' + t[0] + '"', t[1], nk === 'ministry' && minKey() === t[0]); }).join('');
    return '';
  }
  return '<nav class="bottomnav' + (cls ? ' ' + cls : '') + '" aria-label="Main"><div class="navbrand">' + logoMark() + '<b>' + esc(org().name) + '</b></div>' + [['home', 'Home', IC.home], ['events', 'Events', IC.cal], ['directory', 'People', IC.user], ['ministry', 'Ministry', IC.book]].map(function (t) {
    var k = kids(t[0]), on = nk === t[0];
    return '<button data-a="nav" data-v="' + t[0] + '"' + (on && k ? ' class="open"' : on ? ' aria-current="page"' : '') + '>' + t[2] + '<span>' + t[1] + '</span></button>' + k;
  }).join('') + '</nav>';
}
function demoNote() { return DB.mode === 'demo' ? '<p class="small muted demo-note">This is a demo ministry kept in your browser. <a href="#" data-a="reset-demo">Reset The Demo</a>' + (window.supabase && !window.ED_DEMO ? ' · <a href="#" data-a="leave-demo">Leave The Demo</a>' : '') + '</p>' : ''; }
function myMember() { return ((S.acct && S.acct.members) || []).find(function (m) { return S.user && m.user_id === S.user.id; }) || {}; }

function logoMark(cls) { var o = org() || {}; return o.logo ? '<span class="brandmark logo ' + (cls || '') + '" aria-hidden="true"><img src="' + esc(o.logo) + '" alt=""></span>' : '<span class="brandmark ' + (cls || '') + '" aria-hidden="true">' + IC.logo + '</span>'; }
function viewEvents() {
  var all = events(), up = [], past = [];
  all.forEach(function (e) { ((e.ends_on || e.starts_on || '9999') >= TODAY ? up : past).push(e); });
  up.sort(function (a, b) { return String(a.starts_on || '9').localeCompare(String(b.starts_on || '9')); });
  past.sort(function (a, b) { return String(b.starts_on).localeCompare(String(a.starts_on)); });
  function evRow(e) {
    var d = e.starts_on ? dt(e.starts_on) : null, cd = countdown(e);
    return '<button class="row" data-a="open-event" data-id="' + e.id + '"><span class="datebox">' + (d ? '<small>' + d.toLocaleDateString('en-US', { month: 'short' }) + '</small><b>' + d.getDate() + '</b>' : '<small>TBD</small>') + '</span>' +
      '<div class="main"><div class="t">' + esc(e.title) + '</div><div class="s">' + esc([fmtRange(e.starts_on, e.ends_on), e.time_label, e.place].filter(Boolean).join(' · ')) + '</div></div>' +
      (cd && cd !== 'Finished' ? pill(cd, cd === 'Today' || cd === 'Happening Now' ? 'red' : '') : '') + '<span class="chev">' + IC.chev + '</span></button>';
  }
  return secHead('Upcoming', '', plural(up.length, 'event')) + listBox(up.map(evRow), 'No upcoming events. Tap New Event to plan one, starting with your big annual event.') +
    (past.length ? secHead('Past', '', plural(past.length, 'event')) + listBox(past.map(evRow), '') : '') +
    '<p class="small muted" style="margin-top:18px">For an annual event, open last year’s event and choose <b>Start Next Year</b> from its menu. It keeps your plan and resets the dates, tasks and sign-ups.</p>';
}

/* ---------------------------------------------------------------- directory */
var DIRTABS = [['contacts', 'Contacts'], ['equipment', 'Equipment'], ['budget', 'Budget']];
function usedIn(t, id) {
  var map = { ed_people: ['ed_event_people', 'person_id'], ed_vendors: ['ed_event_vendors', 'vendor_id'], ed_contacts: ['ed_event_contacts', 'contact_id'], ed_equipment: ['ed_event_equipment', 'equipment_id'] }[t];
  if (!map) return [];
  return T(map[0]).filter(function (a) { return a[map[1]] === id; }).map(function (a) { return { a: a, e: byId('ed_events', a.event_id) }; }).filter(function (x) { return x.e; });
}
function okContact(c) { return c.t === 'ed_people' && (consentOf(c.r, 'email') === 'yes' || consentOf(c.r, 'text') === 'yes'); }
function viewDirectory() {
  var t = S.dirTab, h = '';
  if (t === 'budget') return h + viewBudget();
  var q = S.dirQ.toLowerCase();
  var tool = '<div class="toolbar"><label class="search">' + IC.search + '<input id="dir_q" type="search" placeholder="Search ' + esc(DIRTABS.find(function (d) { return d[0] === t; })[1]) + '" value="' + esc(S.dirQ) + '" data-input="dir-q" aria-label="Search"></label>';
  function match(r, keys) { return !q || keys.some(function (k) { return String(r[k] || '').toLowerCase().indexOf(q) >= 0; }); }
  if (t === 'contacts') {
    var every = allContacts().filter(function (c) { return S.dirStatus === 'all' || c.status === S.dirStatus; }), ty = S.dirType || '';
    var dups = dupSet(), ndup = every.filter(function (c) { return dups[refOf(c)]; }).length;
    if (ty === 'dup' && !ndup) ty = S.dirType = '';
    if (ty && ty !== 'dup' && ty !== 'ok' && !PTYPES.some(function (p) { return p[0] === ty; })) ty = S.dirType = '';
    var list = every.filter(function (c) {
      return (!ty || (ty === 'dup' ? !!dups[refOf(c)] : ty === 'ok' ? okContact(c) : ptypesOf(c).indexOf(ty) >= 0)) &&
        match(c.r, ['name', 'title', 'phone', 'email', 'contact_name', 'category', 'role', 'organization']);
    });
    var cnt = function (k) { return every.filter(function (c) { return ptypesOf(c).indexOf(k) >= 0; }).length; };
    tool += '<div class="filters"><select class="inp sm" data-change="dir-type" aria-label="Type"><option value="">All Contacts</option>' + PTYPES.map(function (c) {
      return '<option value="' + c[0] + '"' + (ty === c[0] ? ' selected' : '') + '>' + c[1] + '</option>';
    }).join('') + (ndup ? '<option value="dup"' + (ty === 'dup' ? ' selected' : '') + '>Duplicates</option>' : '') + '<option value="ok"' + (ty === 'ok' ? ' selected' : '') + '>Okay To Contact</option></select>' +
      '<select class="inp sm" data-change="dir-status" aria-label="Status">' + [['current', 'Current'], ['previous', 'Previous'], ['all', 'Current And Previous']].map(function (o) { return '<option value="' + o[0] + '"' + (S.dirStatus === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div></div>';
    if (ty === 'dup') list.sort(function (a, b) { return String(dups[refOf(a)]).localeCompare(String(dups[refOf(b)])) || a.name.localeCompare(b.name); });
    if (ndup) tool += '<div class="nstat dupnote">' + IC.warn + '<span><b>' + plural(ndup, 'contact') + ' share a phone number or email.</b> ' + (ty === 'dup' ? 'Matching ones are listed together. Open one to merge them into a single contact.' : 'They may be the same person entered twice. <button type="button" class="link" data-a="dir-dups">Show Them</button>') + '</span></div>';
    var tile = function (k, v, n, cls) { return '<button class="stat ' + cls + (ty === v ? ' on' : '') + '" data-a="dir-tile" data-v="' + v + '" aria-pressed="' + (ty === v) + '"><div class="v">' + n + '</div><div class="k">' + k + '</div></button>'; };
    var tiles = '<div class="stats">' + tile('All Contacts', '', every.length, 'c-ink') + tile('Volunteers', 'volunteer', cnt('volunteer'), 'c-green') + tile('Okay To Contact', 'ok', every.filter(okContact).length, 'c-amber') + '</div>';
    return h + tiles + tool + secHead(plural(list.length, 'Contact'), '<span class="hbtns"><label class="btn sm plain filebtn">Import<input type="file" accept=".csv,.vcf,.txt,text/csv,text/vcard" data-change="import-file" hidden></label>' + '</span>') +
      listBox(list.map(contactRow), q || ty ? 'No contacts match.' : 'Add your team, volunteers, guests, vendors and everyone else here once, then add them to any event.');
  }
  // equipment
  var gear = T('ed_equipment').filter(function (g) { return (!S.dirCat || g.category === S.dirCat) && match(g, ['name', 'category', 'location']); });
  var gcats = {}; T('ed_equipment').forEach(function (g) { if (g.category) gcats[g.category] = 1; });
  tool += '<select class="inp sm" data-change="dir-cat" aria-label="Category"><option value="">All Categories</option>' + Object.keys(gcats).sort().map(function (c) { return '<option' + (S.dirCat === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div>';
  var groups = {}; gear.forEach(function (g) { (groups[g.category || 'Other'] = groups[g.category || 'Other'] || []).push(g); });
  var total = T('ed_equipment').reduce(function (s, g) { return s + num(g.quantity); }, 0), repair = T('ed_equipment').filter(function (g) { return g.condition !== 'Good'; }).length;
  return h + tool + '<div class="stats">' + stat('Items', T('ed_equipment').length) + stat('Pieces Owned', total) + stat('Need Attention', repair, repair > 0) + '</div>' +
    secHead('Equipment') +
    (gear.length ? Object.keys(groups).sort().map(function (c) {
      return '<div class="grouplbl">' + esc(c) + '</div>' + listBox(groups[c].sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (g) {
        return row({ act: 'dir-open', id: g.id, t: 'ed_equipment', title: esc(g.name), sub: esc('Stored At ' + (g.location || '—')) + (g.condition !== 'Good' ? ' · <span class="danger">' + esc(g.condition) + '</span>' : ''), right: '<span class="qty">' + num(g.quantity) + '</span>' });
      }), '');
    }).join('') : '<div class="empty card">Everything the ministry owns: sound gear, tables, cones, offering buckets. Each event picks from this list.</div>');
}
function avatar(n, tone) { var i = String(n || '?').replace(/^(pastor|rev\.?|evangelist|dr\.?)\s+/i, '').replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase() || '?'; return '<span class="avatar' + (tone ? ' tone-' + tone : '') + '" aria-hidden="true">' + esc(i) + '</span>'; }

function eventMoney(e) {
  var id = e.id, vend = T('ed_event_vendors').filter(function (r) { return r.event_id === id && r.status !== 'Cancelled'; }), ppl = T('ed_event_people').filter(function (r) { return r.event_id === id && num(r.amount) > 0; }), exp = T('ed_expenses').filter(function (r) { return r.event_id === id; });
  var committed = vend.reduce(function (s, r) { return s + num(r.cost); }, 0) + ppl.reduce(function (s, r) { return s + num(r.amount); }, 0) + exp.reduce(function (s, r) { return s + num(r.amount); }, 0);
  var paid = vend.reduce(function (s, r) { return s + (r.pay_status === 'Paid In Full' ? num(r.cost) : Math.min(num(r.paid), num(r.cost))); }, 0) + ppl.filter(function (r) { return r.pay_status === 'Paid In Full'; }).reduce(function (s, r) { return s + num(r.amount); }, 0) + exp.filter(function (r) { return r.pay_status === 'Paid In Full'; }).reduce(function (s, r) { return s + num(r.amount); }, 0);
  var given = T('ed_offerings').filter(function (r) { return r.event_id === id; }).reduce(function (s, r) { return s + num(r.cash) + num(r.checks) + num(r.online) + num(r.other); }, 0);
  return { budget: num(e.budget), committed: committed, paid: paid, owed: committed - paid, given: given };
}
function viewBudget() {
  var y = S.budgetYear, years = {}; years[y] = 1; years[new Date().getFullYear()] = 1;
  T('ed_budget').forEach(function (b) { years[b.year] = 1; }); events().forEach(function (e) { if (e.starts_on) years[+e.starts_on.slice(0, 4)] = 1; });
  var lines = T('ed_budget').filter(function (b) { return +b.year === +y; }), planned = lines.reduce(function (s, b) { return s + num(b.planned); }, 0);
  var evs = events().filter(function (e) { return e.starts_on && +e.starts_on.slice(0, 4) === +y; }).sort(function (a, b) { return a.starts_on.localeCompare(b.starts_on); });
  var tot = { committed: 0, paid: 0, given: 0 }; var per = evs.map(function (e) { var m = eventMoney(e); tot.committed += m.committed; tot.paid += m.paid; tot.given += m.given; return { e: e, m: m }; });
  return '<div class="toolbar"><label class="sr" for="b_year">Year</label><select class="inp sm" id="b_year" data-change="budget-year">' + Object.keys(years).sort().map(function (x) { return '<option' + (+x === +y ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>' +
    '<div class="stats">' + stat('Planned', money(planned)) + stat('Committed', money(tot.committed)) + stat(planned - tot.committed >= 0 ? 'Left To Commit' : 'Over Plan', money(Math.abs(planned - tot.committed)), planned - tot.committed < 0) + '</div>' +
    secHead('Budget Lines') +
    listBox(lines.map(function (b) { var e = b.event_id && byId('ed_events', b.event_id); return row({ act: 'dir-edit', id: b.id, t: 'ed_budget', title: esc(b.name), sub: esc([e ? 'For ' + e.title : '', b.notes].filter(Boolean).join(' · ')), right: '<span class="amt">' + money(b.planned) + '</span>' }); }),
      'Add what you plan to spend this year, by event or category.') +
    secHead('Events In ' + y, '', 'Given ' + money(tot.given)) +
    listBox(per.map(function (x) {
      return row({ act: 'open-event', id: x.e.id, title: esc(x.e.title), sub: [['Budget', x.m.budget], ['Committed', x.m.committed], ['Paid', x.m.paid], ['Given', x.m.given]].filter(function (p) { return p[1]; }).map(function (p) { return p[0] + ' ' + money(p[1]); }).join(' · ') || 'No money tracked yet',
        right: x.m.budget && x.m.committed > x.m.budget ? pill('Over Budget', 'red') : '' });
    }), 'No events dated in ' + y + '.');
}
function openDirRecord(t, id) {
  var r = byId(t, id); if (!r) return;
  var used = usedIn(t, id), sub = '', info = [];
  if (t === 'ed_people') { sub = [ptypesOf({ t: t, r: r }).map(function (k) { return ptype(k)[2]; }).join(', '), r.title, r.status === 'previous' ? 'Previous' : ''].filter(Boolean).join(' · '); info = [['Contact Type', TYPE_PICK.filter(function (o) { return (r.groups || []).indexOf(o[0]) >= 0; }).map(function (o) { return o[1]; }).join(', ')], ['Roles', (r.info || {}).roles], ['Phone', r.phone], ['Email', r.email], ['Okay To Contact', consentText(r)], ['Background Check', r.bg_cleared_on || personTypes(r).indexOf('volunteer') >= 0 ? bgText(r) : ''], ['Address', r.address], ['Notes', r.notes]]; }
  if (t === 'ed_vendors') { sub = ['Vendor', r.category].filter(Boolean).join(' · '); info = [['Contact', r.contact_name], ['Phone', r.phone], ['Email', r.email], ['Website', r.website], ['Address', r.address], ['Notes', r.notes]]; }
  if (t === 'ed_contacts') { sub = ['Other', r.role, r.organization].filter(Boolean).join(' · '); info = [['Phone', r.phone], ['Email', r.email], ['Website', r.website], ['Address', r.address], ['Notes', r.notes]]; }
  if (t === 'ed_equipment') {
    sub = r.category; info = [['Quantity Owned', String(num(r.quantity))], ['Stored At', r.location], ['Condition', r.condition], ['Notes', r.notes]];
  }
  openSheet(function () {
    return '<div class="sheethead">' + (t !== 'ed_equipment' ? avatar(r.name) : '') + '<div><h3>' + esc(r.name) + '</h3>' + (sub ? '<p class="lead">' + esc(sub) + '</p>' : '') + '</div></div>' + actions(r) + infoList(info) +
      (t === 'ed_people' ? mergeNote(r) : '') + prayingFor(t, id) + theirList(t, r) + '<h4>Events</h4>' + (used.length ? '<div class="list">' + used.map(function (u) {
        return row({ act: 'open-event', id: u.e.id, title: esc(u.e.title), sub: esc([fmtRange(u.e.starts_on, u.e.ends_on), u.a.role || u.a.service || (u.a.quantity ? 'Bringing ' + u.a.quantity : '')].filter(Boolean).join(' · ')) });
      }).join('') + '</div>' : '<p class="small muted">Not used in any event yet.</p>') +
      '<div class="acts"><button class="btn ghost" data-a="sheet-del">Delete</button><span class="grow"></span><button class="btn plain" data-a="close">Done</button><button class="btn" data-a="dir-edit" data-id="' + r.id + '" data-t="' + t + '">Edit</button></div>';
  }, null, { del: function () { ask('Delete ' + r.name + '?', 'Delete', function () { return remove(t, r.id).then(render); }, used.length ? 'It will also be removed from ' + plural(used.length, 'event') + '.' : ''); } });
}
// Two contacts with the same phone or email are one person: offer to merge them into this one.
function mergeNote(r) {
  var d = dupsOf(r); if (!d.length) return '';
  return '<div class="nstat dupnote mergenote">' + IC.warn + '<span><b>' + esc(d.map(function (p) { return p.name; }).join(', ')) + '</b> ' + (d.length > 1 ? 'share' : 'shares') + ' a phone number or email with this contact.</span></div>' +
    '<div class="list">' + d.map(function (p) { return row({ act: 'merge-people', id: r.id + '|' + p.id, lead: avatar(p.name), title: 'Merge ' + esc(p.name) + ' Into This Contact', sub: esc([fmtPhone(p.phone), p.email].filter(Boolean).join(' · ')) }); }).join('') + '</div>';
}
function mergePeople(keepId, dropId) {
  var k = byId('ed_people', keepId), d = byId('ed_people', dropId); if (!k || !d) return;
  openSheet('<h3>Merge Into One Contact?</h3><p class="lead">' + esc(d.name) + ' is merged into ' + esc(k.name) + '.</p><ul class="planloss">' +
    ['Every event, task, sign-up, prayer request and login tied to ' + esc(d.name) + ' moves to ' + esc(k.name) + '.', esc(k.name) + ' keeps its own name, phone and email. Blanks are filled in from ' + esc(d.name) + '.', 'If either one declined to be contacted, the merged contact stays declined.', 'The extra record is removed. This cannot be undone.'].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
    '<div class="acts askacts"><button class="btn plain" data-a="close">Cancel</button><span class="grow"></span><button class="btn" data-save data-a="sheet-save">Merge</button></div>',
    function () {
      S.sheet = null; renderLayer();
      return busy(DB.rpc('ed_merge_people', { oid: org().id, p_keep: keepId, p_drop: dropId }), 'Merged into ' + k.name).then(function () { return loadAll(); }).then(function () { render(); openDirRecord('ed_people', keepId); },
        function (e) { toast(/ed_merge_people|schema cache|not find/i.test(String(e && e.message)) ? 'Run schema.sql again first. Merging contacts is new in this version.' : errMsg(e)); });
    });
}
function theirList(t, r) {
  if (t === 'ed_equipment') return '';
  var ref = t + ':' + r.id, st = stuffFor([ref], [String(r.name || '').toLowerCase()]), open = st.tasks.filter(function (x) { return !x.t.done; });
  if (!open.length && !st.lead.length) return '';
  var txt = listOf(ref).text;
  return '<h4>Assigned To ' + esc(firstName(r.name)) + '</h4><div class="list">' + open.slice(0, 6).map(myTaskRow).join('') + st.lead.slice(0, 4).map(function (x) {
      return row({ title: esc(x.x.title), sub: esc([x.e.title, x.d ? fmtDay(x.d) : '', fmtTime(x.k)].filter(Boolean).join(' · ')), lead: '<span class="time">Lead</span>' }); }).join('') + '</div>' +
    (open.length > 6 ? '<p class="small muted">' + (open.length - 6) + ' more tasks.</p>' : '') +
    '<div class="btnrow">' + (r.phone ? '<a class="btn sm" href="' + esc(smsHref(r.phone, txt)) + '">' + IC.text + ' Text Their List</a>' : '') + (r.email ? '<a class="btn sm plain" href="' + esc(mailHref(r.email, 'Your list · ' + ((org() || {}).name || ''), txt)) + '">' + IC.mail + ' Email It</a>' : '') + '<button class="btn sm plain" data-a="copy" data-v="' + esc(txt) + '">Copy</button></div>';
}
function prayingFor(t, id) {
  if (t !== 'ed_people') return '';
  var ps = T('ed_prayer').filter(function (p) { return p.person_id === id; }).map(function (p) { return { p: p, e: byId('ed_events', p.event_id) }; }).filter(function (x) { return x.e; });
  if (!ps.length) return '';
  return '<h4>Praying For</h4><div class="list">' + ps.map(function (x) {
    return row({ act: 'open-prayer', id: x.p.id, lead: '<span class="prayic' + (x.p.answer ? ' done' : '') + '">' + (x.p.answer ? IC.check : IC.heart) + '</span>', title: esc(x.p.title), sub: esc([x.e.title, x.p.answer ? 'What God did: ' + x.p.answer : x.p.follow_up_on ? 'Follow up ' + fmtDay(x.p.follow_up_on, { month: 'short', day: 'numeric' }) : ''].filter(Boolean).join(' · ')), right: x.p.answer ? pill('Answered', 'green') : followDue(x.p) ? pill('Follow Up', 'amber') : '' });
  }).join('') + '</div>';
}
function parseCSV(text) {
  var rows = [], row = [], f = '', q = false, i, c;
  text = String(text || '').replace(/^﻿/, '');
  for (i = 0; i < text.length; i++) {
    c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',' || c === ';' || c === '\t') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(function (r) { return r.some(function (x) { return String(x).trim(); }); });
}
var IMP_COLS = { name: /^(full ?name|name|contact|contact name|display name)$/, first: /^(first|first ?name|given ?name)$/, last: /^(last|last ?name|surname|family ?name)$/,
  phone: /^(phone|mobile|cell|cell ?phone|mobile ?phone|phone ?number|primary ?phone|phone 1 - value|telephone)$/, email: /^(email|e-mail|email ?address|e-mail 1 - value|email 1 - value)$/,
  title: /^(title|role|job ?title|position)$/, organization: /^(organization|organisation|company|business|org|organization 1 - name)$/, address: /^(address|street|mailing ?address|home ?address)$/,
  notes: /^(notes?|comments?)$/, type: /^(type|contact ?type|group|category|kind)$/ };
function rowsFromCSV(text) {
  var rows = parseCSV(text); if (rows.length < 2) return [];
  var head = rows[0].map(function (h) { return String(h).trim().toLowerCase(); }), map = {};
  Object.keys(IMP_COLS).forEach(function (k) { var i = head.findIndex(function (h) { return IMP_COLS[k].test(h); }); if (i >= 0) map[k] = i; });
  if (map.name == null && map.first == null && map.organization == null) return null;
  return rows.slice(1).map(function (r) {
    var g = function (k) { return map[k] != null ? String(r[map[k]] || '').trim() : ''; };
    return { name: g('name') || [g('first'), g('last')].filter(Boolean).join(' ') || g('organization'), phone: g('phone'), email: g('email'), title: g('title'), organization: g('organization'), address: g('address'), notes: g('notes'), type: g('type') };
  }).filter(function (x) { return x.name; });
}
function rowsFromVCF(text) {
  var out = [];
  String(text || '').replace(/\r\n[ \t]/g, '').split(/BEGIN:VCARD/i).slice(1).forEach(function (card) {
    var get = function (k) { var m = new RegExp('^' + k + '(?:;[^:\n]*)?:(.*)$', 'im').exec(card); return m ? m[1].replace(/\\,/g, ',').replace(/\\;/g, ';').trim() : ''; };
    var n = get('N').split(';'), name = get('FN') || [n[1], n[0]].filter(Boolean).join(' ');
    var adr = get('ADR').split(';').filter(Boolean).join(', ');
    if (name) out.push({ name: name, phone: get('TEL'), email: get('EMAIL'), title: get('TITLE'), organization: get('ORG').split(';')[0], address: adr, notes: get('NOTE'), type: '' });
  });
  return out;
}
function typeOf(s) { s = String(s || '').toLowerCase(); return /vendor|business|supplier/.test(s) ? 'vendor' : /volunteer/.test(s) ? 'volunteer' : /guest|visitor|attend/.test(s) ? 'guest' : /speaker|preacher|evangelist/.test(s) ? 'speaker' : /team|staff|board|leader|worship|prayer/.test(s) ? 'team' : /other|partner|official/.test(s) ? 'other' : ''; }
function importFile(file) {
  var rd = new FileReader();
  rd.onload = function () {
    var txt = String(rd.result || ''), rows = /BEGIN:VCARD/i.test(txt) ? rowsFromVCF(txt) : rowsFromCSV(txt);
    if (rows === null) { toast('Couldn’t find a Name column. Add a header row with Name, Phone and Email.'); return; }
    if (!rows.length) { toast('No contacts found in that file.'); return; }
    S.imp = { rows: rows.slice(0, 1000), as: rows.some(function (r) { return typeOf(r.type); }) ? 'file' : 'volunteer' };
    importSheet();
  };
  rd.onerror = function () { toast('That file couldn’t be read.'); };
  rd.readAsText(file);
}
function impDup(r) { var p = digits(r.phone).slice(-10), e = String(r.email || '').toLowerCase(), n = r.name.toLowerCase(); return allContacts().some(function (c) { return c.name.toLowerCase() === n && (!p || digits(c.phone).slice(-10) === p || (e && String(c.email || '').toLowerCase() === e) || (!c.phone && !c.email)); }); }
function importSheet() {
  openSheet(function () {
    var im = S.imp, fresh = im.rows.filter(function (r) { return !impDup(r); }), dup = im.rows.length - fresh.length, hasType = im.rows.some(function (r) { return typeOf(r.type); });
    return '<h3>Import Contacts</h3><p class="lead">Found ' + plural(im.rows.length, 'contact') + (dup ? '. ' + dup + ' already in your contacts will be skipped' : '') + '.</p>' +
      '<div class="fgrid"><div class="fld"><label for="imp_as">Add Them As</label><select class="inp" id="imp_as" data-change="imp-as">' + (hasType ? '<option value="file"' + (im.as === 'file' ? ' selected' : '') + '>Use the Type column in the file</option>' : '') +
      CTYPES.map(function (c) { return '<option value="' + c[0] + '"' + (im.as === c[0] ? ' selected' : '') + '>' + esc(c[1]) + '</option>'; }).join('') + '</select><span class="hint">You can change anyone’s type later.</span></div></div>' +
      '<div class="list imp-prev">' + fresh.slice(0, 8).map(function (r) { var ty = im.as === 'file' ? typeOf(r.type) || 'other' : im.as; return row({ lead: avatar(r.name, CTYPE_TONE[ty]), title: esc(r.name), sub: contactSub([r.title, r.organization], r.phone, r.email), right: pill(ctypeOne(ty), 'tone-' + CTYPE_TONE[ty]) }); }).join('') + '</div>' +
      (fresh.length > 8 ? '<p class="small muted">And ' + (fresh.length - 8) + ' more.</p>' : '') +
      '<p class="small muted">Spreadsheets need a header row (Name, Phone, Email; Title, Organization, Address, Notes and Type are optional). From a phone, export contacts as a .vcf file.</p>' +
      '<div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Cancel</button><button class="btn" data-a="sheet-save"' + (fresh.length ? '' : ' disabled') + '>Import ' + fresh.length + '</button></div>';
  }, function () {
    var im = S.imp, fresh = im.rows.filter(function (r) { return !impDup(r); }), oid = org().id, n = 0;
    var rowFor = function (r) {
      var ty = im.as === 'file' ? typeOf(r.type) || 'other' : im.as, base = { org_id: oid, phone: fmtPhone(r.phone).slice(0, 40), email: r.email.slice(0, 120), address: r.address.slice(0, 300), notes: r.notes.slice(0, 2000) };
      if (ty === 'vendor') return ['ed_vendors', Object.assign(base, { name: (r.organization || r.name).slice(0, 120), contact_name: r.organization ? r.name.slice(0, 80) : '', category: '', website: '' })];
      if (ty === 'other') return ['ed_contacts', Object.assign(base, { name: r.name.slice(0, 120), organization: r.organization.slice(0, 120), role: r.title.slice(0, 80), website: '' })];
      return ['ed_people', Object.assign(base, { name: r.name.slice(0, 120), title: r.title.slice(0, 80), status: 'current', groups: [{ team: 'Team Member', speaker: 'Speaker', volunteer: 'Volunteer', guest: 'Guest' }[ty]] })];
    };
    return busy(fresh.reduce(function (p, r) { var x = rowFor(r); return p.then(function () { return DB.save(x[0], x[1]).then(function (saved) { put(x[0], saved); n++; }); }); }, Promise.resolve()), '').then(function () { closeSheet(); S.imp = null; toast('Imported ' + plural(n, 'contact')); render(); }).catch(function () { render(); });
  });
}
function newTitle(g) { g = g || []; return g.indexOf('Speaker') >= 0 ? 'Speaker' : g.indexOf('Volunteer') >= 0 ? 'Volunteer' : g.indexOf('Guest') >= 0 ? 'Guest' : g.length ? ((TYPE_PICK.find(function (o) { return g.indexOf(o[0]) >= 0; }) || [, 'Team'])[1] + ' Contact') : 'Contact'; }
function newContact(type, after) {
  S.newGroups = { board: ['Board'], team: ['Team Member'], worship: ['Worship'], prayer: ['Prayer Team'], speaker: ['Speaker'], volunteer: ['Volunteer'], guest: ['Guest'] }[type] || [];
  editDir(type === 'vendor' ? 'ed_vendors' : type === 'other' ? 'ed_contacts' : 'ed_people', null, after);
  S.newGroups = null;
}
var DIRFORM = { ed_people: ['person', 'Contact'], ed_vendors: ['vendor', 'Vendor'], ed_contacts: ['contact', 'Contact'], ed_equipment: ['equipment', 'Equipment'], ed_budget: ['budget', 'Budget Line'] };
function editDir(t, rec, after) {
  var d = DIRFORM[t];
  editRow(t, rec, t === 'ed_people' ? personFields : F[d[0]], { title: rec ? rec.name || d[1] : 'Add ' + (t === 'ed_people' ? newTitle(S.newGroups) : d[1]), view: /^ed_(people|vendors|contacts)$/.test(t), viewSkip: 'name', top: rec && t !== 'ed_equipment' && t !== 'ed_budget' ? function (b) { return S.sheet && S.sheet.viewMode ? actions(b) : ''; } : null, base: rec ? null : t === 'ed_people' ? { org_id: org().id, status: 'current', groups: S.newGroups || [] } : { org_id: org().id },
    prep: function (v) {
      v.org_id = org().id; if (t === 'ed_budget' && !v.event_id) v.event_id = null; if (t === 'ed_equipment') v.quantity = Math.max(0, v.quantity || 0);
      if (/^ed_(people|vendors|contacts)$/.test(t)) { var d = dupOf(t, v); if (d) return d.c.name + ' already has this ' + d.what + '. Open that contact, or change the ' + d.what + ' here. Two contacts can’t share one.'; }
      return v;
    },
    after: after, delMsg: t === 'ed_equipment' ? 'Delete this from your equipment?' : t === 'ed_budget' ? 'Delete this budget line?' : 'Delete this contact?', delSub: rec && usedIn(t, rec.id).length ? 'It will also be removed from every event that uses it.' : '' });
}

/* ---------------------------------------------------------------- ministry to-do list
   Things to get done that don't belong to one event. Anyone in the ministry can add, assign and check them off.
   An assigned to-do shows in that person's My Stuff. */
var TODO_FIELDS = [{ k: 'title', label: 'To-Do', auto: true, ph: 'Renew the insurance policy' }, { k: 'due_on', label: 'Due Date', type: 'date', half: true },
  { k: 'assignee_refs', label: 'Assigned To', type: 'contacts', filter: taskEligible, hint: 'Pick as many as you need. It shows in their My Stuff.' },
  { k: 'owner_typed', label: 'Or Type A Name', ph: 'Not in contacts? Type names, separated by commas.' },
  { k: 'done', label: 'Done', type: 'check' }, { k: 'notes', label: 'Notes', type: 'textarea' }];
function todoPrep(v) {
  v.org_id = org().id; v.assignee_refs = (v.assignee_refs || []).filter(function (r) { return refContact(r); }); v.due_on = v.due_on || null;
  var n = refNames(v.assignee_refs); v.owner = n.concat(splitNames(v.owner_typed).filter(function (x) { return n.indexOf(x) < 0; })).join(', ').slice(0, 300);
  v.done = !!v.done; v.done_at = v.done ? v.done_at || new Date().toISOString() : null; delete v.owner_typed; return v;
}
function editTodo(r) {
  if (S.noTodos) { toast('Run schema.sql again first. The to-do list needs the newest database.'); return; }
  var n = r ? refNames(r.assignee_refs) : [];
  editRow('ed_todos', r ? Object.assign({}, r, { owner_typed: splitNames(r.owner).filter(function (x) { return n.indexOf(x) < 0; }).join(', ') }) : null, TODO_FIELDS, { title: r ? 'To-Do' : 'Add To-Do', base: { org_id: org().id, done: false, assignee_refs: [], owner_typed: '', notes: '' }, prep: todoPrep, delMsg: 'Delete this to-do?' });
}
function todoRow(t) {
  var late = !t.done && t.due_on && t.due_on < TODAY;
  return '<div class="row">' + ck(t.done, 'toggle-todo', t.id) + '<button class="main" data-a="todo-edit" data-id="' + t.id + '"><div class="t' + (t.done ? ' done' : '') + '">' + esc(t.title) + '</div><div class="s">' + [t.due_on ? '<span class="' + (late ? 'need' : '') + '">' + (late ? 'Was due ' : 'Due ') + esc(fmtDay(t.due_on, { month: 'short', day: 'numeric' })) + '</span>' : '', t.owner ? esc(t.owner) : '<span class="muted">Not assigned</span>'].filter(Boolean).join(' · ') + '</div></button></div>';
}
function todoSort(a, b) { return String(a.due_on || '9999').localeCompare(String(b.due_on || '9999')) || String(a.title).localeCompare(b.title); }
function viewTodos() {
  var all = T('ed_todos'), open = all.filter(function (t) { return !t.done; }).sort(todoSort), done = all.filter(function (t) { return t.done; }).sort(function (a, b) { return String(b.done_at || '').localeCompare(String(a.done_at || '')); });
  var late = open.filter(function (t) { return t.due_on && t.due_on < TODAY; }).length;
  var h = '<div class="stats three">' + stat('Open', open.length) + stat('Overdue', late, late > 0) + stat('Done', done.length) + '</div>';
  if (S.noTodos) h += '<div class="nstat">' + IC.warn + '<span><b>The to-do list needs a database update.</b> ' + (S.acct.role === 'owner' ? 'Run the newest schema.sql in the Supabase SQL editor, then pull down to refresh.' : 'Ask the account owner to run the newest schema.sql.') + '</span></div>';
  h += secHead('To Do', '', open.length ? String(open.length) : '') + listBox(open.map(todoRow), 'Nothing on the list. Tap the plus at the top to add a to-do.');
  if (done.length) h += secHead('Done', '', String(done.length)) + listBox(done.slice(0, S.todoAll ? 500 : 5).map(todoRow), '') + (done.length > 5 && !S.todoAll ? '<div class="btnrow"><button class="btn sm plain" data-a="todo-all">Show All ' + done.length + '</button></div>' : '');
  return h;
}
// The whole ministry to-do list, shown on My Stuff: yours first, then everyone else's, then a way to see what is done.
function todoBlock() {
  var mine = myTodos(), all = T('ed_todos'), open = all.filter(function (t) { return !t.done; }).sort(todoSort), done = all.filter(function (t) { return t.done; }).sort(function (a, b) { return String(b.done_at || '').localeCompare(String(a.done_at || '')); });
  var rest = open.filter(function (t) { return mine.indexOf(t) < 0; });
  var h = secHead('Ministry To-Dos', addBtn('Add To-Do', 'todo-new'), open.length ? String(open.length) : '');
  if (S.noTodos) h += '<div class="nstat">' + IC.warn + '<span><b>The to-do list needs a database update.</b> ' + (S.acct.role === 'owner' ? 'Run the newest schema.sql in the Supabase SQL editor, then pull down to refresh.' : 'Ask the account owner to run the newest schema.sql.') + '</span></div>';
  if (!open.length) h += '<div class="empty card">Nothing on the list. Add things to get done that are not part of an event, like renewing the insurance.</div>';
  if (mine.length) h += (rest.length ? '<div class="grouplbl">Mine · ' + mine.length + '</div>' : '') + '<div class="list">' + mine.map(todoRow).join('') + '</div>';
  if (rest.length) h += (mine.length ? '<div class="grouplbl">Everyone Else · ' + rest.length + '</div>' : '') + '<div class="list">' + rest.map(todoRow).join('') + '</div>';
  if (done.length) h += S.todoAll ? '<div class="grouplbl">Done · ' + done.length + '</div><div class="list">' + done.slice(0, 500).map(todoRow).join('') + '</div>' : '<div class="btnrow"><button class="btn sm plain" data-a="todo-all">Show Done · ' + done.length + '</button></div>';
  return h;
}
function myTodos() { var refs = myRefs(), names = myNames(); return T('ed_todos').filter(function (t) { return !t.done && ((t.assignee_refs || []).some(function (r) { return refs.indexOf(r) >= 0; }) || hasName(t.owner, names)); }).sort(todoSort); }

/* ---------------------------------------------------------------- giving
   One place for every offering: the ones recorded inside an event (ed_offerings) and the ones given to the
   ministry outside any event (ed_gifts). The ministry's online giving link sits at the top to copy or show as a QR code. */
function offTotal(o) { return num(o.cash) + num(o.checks) + num(o.online) + num(o.other); }
function offRow(o, ev) {
  return row({ act: ev ? 'edit-offering' : 'gift-edit', id: o.id, title: esc(o.service || 'Offering'),
    sub: esc([o.on_date ? fmtDay(o.on_date) : '', ev ? ev.title : 'Ministry, no event'].filter(Boolean).join(' · ')) + '<br>Cash ' + money(o.cash) + ' · Checks ' + money(o.checks) + ' · Online ' + money(o.online) + (num(o.other) ? ' · Other ' + money(o.other) : ''),
    right: '<span class="offr"><span class="amt">' + money(offTotal(o)) + '</span>' + pill(o.deposited ? 'Deposited' : 'Not Deposited', o.deposited ? 'green' : 'amber') + '</span>' });
}
function allOfferings() {
  return T('ed_offerings').map(function (o) { return { o: o, ev: byId('ed_events', o.event_id) || { title: 'Event' } }; }).concat(T('ed_gifts').map(function (o) { return { o: o, ev: null }; }))
    .sort(function (a, b) { return String(b.o.on_date || '').localeCompare(String(a.o.on_date || '')); });
}
function viewGiving() {
  var o = org(), all = allOfferings(), years = {}, cy = +TODAY.slice(0, 4); years[cy] = 1;
  all.forEach(function (x) { if (x.o.on_date) years[+x.o.on_date.slice(0, 4)] = 1; });
  var ys = Object.keys(years).map(Number).sort(function (a, b) { return b - a; }), y = ys.indexOf(+S.giveYear) >= 0 ? +S.giveYear : cy;
  var list = all.filter(function (x) { return x.o.on_date ? +x.o.on_date.slice(0, 4) === y : y === cy; });
  var total = list.reduce(function (n, x) { return n + offTotal(x.o); }, 0), nd = list.filter(function (x) { return !x.o.deposited; }), ndAmt = nd.reduce(function (n, x) { return n + offTotal(x.o); }, 0);
  var min = list.filter(function (x) { return !x.ev; }).reduce(function (n, x) { return n + offTotal(x.o); }, 0);
  var h = '<div class="stats three">' + stat('Given In ' + y, money(total), true) + stat('To The Ministry', money(min)) + stat('Not Deposited', money(ndAmt), ndAmt > 0) + '</div>';
  if (S.noGifts) h += '<div class="nstat">' + IC.warn + '<span><b>Ministry offerings need a database update.</b> ' + (canAdmin() ? 'Run the newest schema.sql in the Supabase SQL editor, then pull down to refresh.' : 'Ask the owner to run the newest schema.sql.') + ' Event offerings still work.</span></div>';
  var url = o.giving_link ? webUrl(o.giving_link) : '';
  h += secHead('Online Giving Link', canAdmin() ? '<button class="link" data-a="edit-org">' + (url ? 'Change' : 'Add') + '</button>' : '') + '<div class="card givecard">' + (url
    ? '<div class="urlbox">' + esc(url) + '</div><div class="btnrow"><a class="btn sm" href="' + esc(url) + '" target="_blank" rel="noopener">Open</a><button class="btn sm ghost" data-a="copy" data-v="' + esc(url) + '">Copy Link</button><button class="btn sm ghost" data-a="give-qr">Show QR Code</button></div><p class="small muted">Share this link or put the QR code on a screen or a card. New events start with it, and each event’s public page shows a Give Online button.</p>'
    : '<p class="muted">No giving link yet. ' + (canAdmin() ? 'Tap Add and paste the link to your online giving page, such as Tithe.ly, Givelify, PayPal or Zelle.' : 'The owner or an admin can add one in the Ministry Profile.') + '</p>') + '</div>';
  h += secHead('Offerings', ys.length > 1 ? '<select class="inp yearsel" data-change="give-year" aria-label="Year">' + ys.map(function (v) { return '<option' + (v === y ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select>' : '', list.length ? String(list.length) : '') +
    listBox(list.map(function (x) { return offRow(x.o, x.ev); }), 'No offerings recorded for ' + y + '. Tap the plus at the top after two people count it.');
  return h;
}
function recordGift() {
  var evs = events().slice().sort(function (a, b) { return String(b.starts_on || '').localeCompare(String(a.starts_on || '')); });
  var fields = [{ k: 'service', label: 'What Is It For', auto: true, ph: 'Sunday Offering, Building Fund, Year-End Gift' }, { k: 'event_id', label: 'Event', type: 'select', opts: [['', 'No event · given to the ministry']].concat(evs.map(function (e) { return [e.id, e.title + (e.starts_on ? ' · ' + fmtDay(e.starts_on, { month: 'short', day: 'numeric', year: 'numeric' }) : '')]; })), hint: 'Pick an event to count it toward that event’s money.' }].concat(F.offering.slice(1));
  editRow('ed_gifts', null, fields, { title: 'Record Offering', base: { event_id: '', on_date: TODAY, deposited: false },
    prep: function (v) { if (v.event_id) delete v.org_id; else { if (S.noGifts) return 'Run schema.sql again first, or pick an event. Ministry offerings need the newest database.'; delete v.event_id; v.org_id = org().id; } v.on_date = v.on_date || null; return v; },
    tableFor: function (v) { return v.event_id ? 'ed_offerings' : 'ed_gifts'; } });
}
function canAdmin() { return !!(S.acct && (S.acct.role === 'owner' || S.acct.role === 'admin')); }

/* ---------------------------------------------------------------- home */
function upcomingEvents() { return events().filter(function (e) { return (e.ends_on || e.starts_on || '9999') >= TODAY; }).sort(function (a, b) { return String(a.starts_on || '9').localeCompare(String(b.starts_on || '9')); }); }
function withEvent(e, fn) { var keep = S.ev; S.ev = e; try { return fn(); } finally { S.ev = keep; } }
function viewHome() {
  var up = upcomingEvents(), next = up[0], wk = addDays(TODAY, 7);
  var att = [], week = [], late = 0, dueWk = 0, volNeed = 0, cards = 0;
  events().forEach(function (e) {
    var isUp = up.indexOf(e) >= 0;
    withEvent(e, function () {
      if (isUp) attention(e).forEach(function (x) { att.push({ e: e, x: x }); });
      cards += evRows('ed_cards').filter(function (c) { return c.status === 'new'; }).length;
      if (!isUp) return;
      late += evRows('ed_tasks').filter(function (t) { return !t.done && t.due_on && t.due_on < TODAY; }).length;
      dueWk += evRows('ed_tasks').filter(function (t) { return !t.done && t.due_on && t.due_on <= wk; }).length;
      if (on('volunteers') && num(e.volunteer_goal)) volNeed += Math.max(0, num(e.volunteer_goal) - volCount());
      if (on('calendar')) evRows('ed_schedule').filter(function (s) { return s.on_date >= TODAY && s.on_date <= wk; }).forEach(function (s) { week.push({ d: s.on_date, k: s.start_time || '', title: s.title, sub: [fmtTime(s.start_time), e.title].filter(Boolean).join(' · '), e: e, tab: 'calendar' }); });
      if (on('tasks')) evRows('ed_tasks').filter(function (t) { return !t.done && t.due_on && t.due_on >= TODAY && t.due_on <= wk; }).forEach(function (t) { week.push({ d: t.due_on, k: 'zz', title: t.title, sub: ['Task', t.owner, e.title].filter(Boolean).join(' · '), e: e, tab: 'tasks' }); });
    });
  });
  // board members also see their board meetings in the week ahead
  if (window.isBoard && isBoard()) T('ed_meetings').filter(function (m) { return (m.status === 'scheduled' || m.status === 'open') && m.on_date && m.on_date >= TODAY && m.on_date <= wk; }).forEach(function (m) { week.push({ d: m.on_date, k: m.start_time || '', title: m.title, sub: [fmtTime(m.start_time), 'Board meeting'].filter(Boolean).join(' · '), m: m }); });
  week.sort(function (a, b) { return (a.d + a.k).localeCompare(b.d + b.k); });
  att.sort(function (a, b) { return (a.x[0] === 'red' ? 0 : 1) - (b.x[0] === 'red' ? 0 : 1); });
  var h = '';
  h += '<div class="stats three">' +
    '<button class="stat c-green" data-a="nav" data-v="events"><div class="v">' + up.length + '</div><div class="k">Upcoming Events</div></button>' +
    '<button class="stat ' + (late ? 'c-red' : 'c-ink') + '" data-a="home-jump" data-v="week"><div class="v">' + dueWk + '</div><div class="k">Tasks This Week' + (late ? ' · ' + late + ' Late' : '') + '</div></button>' +
    '<button class="stat ' + (volNeed ? 'c-amber' : 'c-ink') + '" data-a="home-jump" data-v="att"><div class="v">' + volNeed + '</div><div class="k">Volunteers Needed</div></button></div>';
  var mr = myRefs(), my = stuffFor(mr, myNames()), myOpen = my.tasks.filter(function (x) { return !x.t.done; }), myLate = myOpen.filter(function (x) { return x.t.due_on && x.t.due_on < TODAY; }).length, remLeft = reminders().filter(function (r) { return !remSent(r.key); }).length;
  var myBits = [plural(myOpen.length, 'open task'), myLate ? myLate + ' overdue' : '', my.lead.length ? plural(my.lead.length, 'segment') + ' to lead' : '', my.cards.length ? plural(my.cards.length, 'card') + ' to follow up' : '', myTodos().length ? plural(myTodos().length, 'ministry to-do') : '', myBoardFollowUps().length ? plural(myBoardFollowUps().length, 'board follow-up') : '', remLeft ? plural(remLeft, 'reminder') + ' to send' : ''].filter(Boolean);
  h += '<button class="card remcard mycard" data-a="nav" data-v="mine"><span class="docic">' + IC.user + '</span><span class="main"><b>My Stuff</b><span>' + esc(myBits.join(' · ')) + '</span></span><span class="chev">' + IC.chev + '</span></button>';
  var bkAt = +lget('ed.backup.at') || 0;
  if (S.acct.role === 'owner' && DB.mode === 'cloud' && T('ed_events').length && Date.now() - bkAt > 30 * 864e5)
    h += '<button class="card remcard" data-a="open-settings" data-v="backup"><span class="docic">' + IC.box + '</span><span class="main"><b>Time For A Backup</b><span>' + (bkAt ? 'It’s been over a month since this device saved a copy.' : 'Save a copy of your ministry’s contacts, events and sign-ups.') + ' It takes one tap.</span></span><span class="chev">' + IC.chev + '</span></button>';
  if (installCardOn()) h += '<div class="card remcard instcard"><button class="instmain" data-a="install-how"><span class="docic">' + IC.home + '</span><span class="main"><b>Add It To Your Home Screen</b><span>Opens like an app, works with no signal, and ' + (isIOS() ? 'is needed for phone notifications on iPhone.' : 'can show phone notifications.') + '</span></span><span class="chev">' + IC.chev + '</span></button><button class="instx" data-a="install-hide" aria-label="Hide this">' + IC.close + '</button></div>';
  h += secHead('Next Up');
  if (next) {
    var days = next.starts_on ? dayDiff(next.starts_on, TODAY) : null, ts = evRows('ed_tasks', next), td = ts.filter(function (t) { return t.done; }).length;
    h += '<button class="countdown cdbtn" data-a="open-event" data-id="' + next.id + '"><div class="cd-num">' + (days != null && days > 1 ? '<b>' + days + '</b><span>Days<br>To Go</span>' : '<b class="word">' + esc(countdown(next)) + '</b>') + '</div>' +
      '<div class="cd-side"><div class="cd-k">Next Up</div><div class="cd-title">' + esc(next.title) + '</div><div class="cd-sub">' + esc(fmtRange(next.starts_on, next.ends_on)) + '</div>' + (ts.length ? '<div class="cd-bar"><i style="width:' + Math.round(100 * td / ts.length) + '%"></i></div>' : '') + '</div></button>';
  } else h += '<div class="card empty">No upcoming events. ' + addBtn('Plan An Event', 'new-event') + '</div>';
  h += '<div id="home-att"></div>' + secHead('Needs Attention', '', att.length ? String(att.length) : '') + (att.length ? '<div class="list">' + att.slice(0, 8).map(function (a) {
    return '<button class="row flag ' + a.x[0] + '" data-a="open-event-tab" data-id="' + a.e.id + '" data-v="' + a.x[3] + '"><div class="main"><div class="t">' + esc(a.x[1]) + '</div><div class="s">' + esc(a.e.title) + (a.x[2] ? ' · ' + esc(a.x[2]) : '') + '</div></div><span class="chev">' + IC.chev + '</span></button>';
  }).join('') + '</div>' + (att.length > 8 ? '<p class="small muted">' + (att.length - 8) + ' more. Open an event to see all of its items.</p>' : '') : '<div class="empty good">' + IC.check + ' Everything is on track.</div>');
  h += '<div id="home-week"></div>' + secHead('This Week') + listBox(week.slice(0, 8).map(function (w) {
    return '<button class="row" ' + (w.m ? 'data-a="mtg-open" data-id="' + w.m.id + '"' : 'data-a="open-event-tab" data-id="' + w.e.id + '" data-v="' + w.tab + '"') + '><span class="datebox sm"><small>' + dt(w.d).toLocaleDateString('en-US', { weekday: 'short' }) + '</small><b>' + dt(w.d).getDate() + '</b></span><div class="main"><div class="t">' + esc(w.title) + '</div><div class="s">' + esc(w.sub) + '</div></div><span class="chev">' + IC.chev + '</span></button>';
  }), 'Nothing scheduled in the next 7 days.');

  return h;
}

/* ---------------------------------------------------------------- my stuff
   Everything assigned to one person across every event: tasks, agenda segments and schedule items
   they lead, teams they serve on, and connection cards they follow up. "Me" is the login's own
   contact (picked in My Stuff, or matched by email, phone or name). */
var TOMORROW = addDays(TODAY, 1);
function myRefs() {
  var me = myMember(), p = me.prefs || {}, out = [];
  if (p.contact_ref && refContact(p.contact_ref)) out.push(p.contact_ref);
  if (p.contact_ref === 'none') return out;
  var em = String(me.email || (S.user && S.user.email) || '').toLowerCase(), ph = digits(me.phone).replace(/^\+?1/, ''), nm = String(me.name || '').toLowerCase();
  allContacts().forEach(function (c) {
    var r = refOf(c); if (out.indexOf(r) >= 0 || (p.contact_ref && p.contact_ref !== r && out.length)) return;
    if ((em && String(c.email || '').toLowerCase() === em) || (ph.length >= 7 && digits(c.phone).replace(/^\+?1/, '') === ph) || (nm && c.name.toLowerCase() === nm)) out.push(r);
  });
  return out;
}
// What the board asked me to do: open follow-ups from board meetings with my name on them (board members only).
function myBoardFollowUps() { if (!(window.isBoard && isBoard())) return []; var names = myNames(); return openFollowUps().filter(function (x) { return hasName(x.i.owner, names); }); }
function myNames() { var me = myMember(), n = refNames(myRefs()); if (me.name) n.push(me.name); return n.map(function (x) { return x.toLowerCase(); }); }
function hasName(text, names) { return splitNames(text).some(function (x) { return names.indexOf(x.toLowerCase()) >= 0; }); }
function stuffFor(refs, names, created) {
  var out = { tasks: [], lead: [], serve: [], cards: [] }, evs = {};
  events().forEach(function (e) { evs[e.id] = e; });
  T('ed_tasks').forEach(function (t) {
    var e = evs[t.event_id]; if (!e) return;
    var mine = created ? names.indexOf(String(t.task_owner || '').toLowerCase()) >= 0 : ((t.assignee_refs || []).some(function (r) { return refs.indexOf(r) >= 0; }) || hasName(t.owner, names));
    if (mine) out.tasks.push({ t: t, e: e });
  });
  if (created) return out;
  T('ed_agenda').forEach(function (x) { var e = evs[x.event_id]; if (e && (e.ends_on || e.starts_on || '9') >= TODAY && (refs.indexOf(x.leader_ref) >= 0 || hasName(x.leader, names))) out.lead.push({ kind: 'agenda', x: x, e: e, d: agDay(x, evDays(e)) || '', k: x.start_time || '' }); });
  T('ed_schedule').forEach(function (x) { var e = evs[x.event_id]; if (e && (x.on_date || '9') >= TODAY && (refs.indexOf(x.owner_ref) >= 0 || hasName(x.owner, names))) out.lead.push({ kind: 'sched', x: x, e: e, d: x.on_date || '', k: x.start_time || '' }); });
  out.lead.sort(function (a, b) { return (a.d + a.k).localeCompare(b.d + b.k); });
  T('ed_event_people').forEach(function (x) { var e = evs[x.event_id]; if (e && (e.ends_on || e.starts_on || '9') >= TODAY && refs.indexOf('ed_people:' + x.person_id) >= 0) out.serve.push({ x: x, e: e }); });
  out.serve.sort(function (a, b) { return String(a.e.starts_on || '9').localeCompare(String(b.e.starts_on || '9')); });
  T('ed_cards').forEach(function (x) { var e = evs[x.event_id]; if (e && x.status !== 'connected' && (refs.indexOf(x.follow_up_ref) >= 0 || hasName(x.follow_up_by, names))) out.cards.push({ x: x, e: e }); });
  return out;
}
function whenGroup(t) { if (!t.due_on) return 'none'; if (t.due_on < TODAY) return 'late'; if (t.due_on === TODAY) return 'today'; if (t.due_on <= addDays(TODAY, 7)) return 'week'; return 'later'; }
var WHEN = [['late', 'Overdue'], ['today', 'Today'], ['week', 'This Week'], ['later', 'Coming Up'], ['none', 'No Due Date']];
function myTaskRow(x) {
  var t = x.t, late = !t.done && t.due_on && t.due_on < TODAY;
  return '<div class="row">' + ck(t.done, 'toggle-task', t.id) + '<button class="main" data-a="my-task" data-id="' + t.id + '"><div class="t' + (t.done ? ' done' : '') + '">' + esc(t.title) + '</div><div class="s"><span class="evtag">' + esc(x.e.title) + '</span>' +
    (t.due_on ? '<span class="' + (late ? 'danger' : '') + '">' + esc(fmtDay(t.due_on, { month: 'short', day: 'numeric' }) + (t.due_time ? ', ' + t.due_time : '')) + '</span>' : '') + (taskNeed(t) ? '<span class="need"> · ' + esc(taskNeed(t)) + '</span>' : '') + '</div></button></div>';
}
function stuffText(title, st) {
  var L = [title];
  var open = st.tasks.filter(function (x) { return !x.t.done; }).sort(function (a, b) { return String(a.t.due_on || '9').localeCompare(String(b.t.due_on || '9')); });
  if (open.length) { L.push('', 'TASKS'); open.forEach(function (x) { L.push('[ ] ' + x.t.title + ' · ' + x.e.title + (x.t.due_on ? ' · due ' + fmtDay(x.t.due_on) + (x.t.due_time ? ', ' + x.t.due_time : '') : '')); }); }
  if (st.lead.length) { L.push('', 'LEADING'); st.lead.forEach(function (x) { L.push(x.x.title + ' · ' + x.e.title + ' · ' + [x.d ? fmtDay(x.d) : '', fmtTime(x.k)].filter(Boolean).join(', ')); }); }
  if (st.serve.length) { L.push('', 'SERVING ON'); st.serve.forEach(function (x) { L.push(x.e.title + ' · ' + teamLabel(x.x.team) + (x.x.role ? ' (' + x.x.role + ')' : '') + (x.e.starts_on ? ' · ' + fmtRange(x.e.starts_on, x.e.ends_on) : '')); }); }
  if (st.cards.length) { L.push('', 'FOLLOW UP WITH'); st.cards.forEach(function (x) { L.push(x.x.name + (x.x.phone ? ' · ' + x.x.phone : '') + ' · ' + x.e.title); }); }
  if (L.length === 1) L.push('Nothing assigned right now.');
  return L.join('\n');
}
function viewMine() {
  var refs = myRefs(), names = myNames(), created = S.mineTab === 'created', st = stuffFor(refs, names, created), ev = S.mineEv || '';
  var tasks = st.tasks.filter(function (x) { return (!ev || x.e.id === ev) && (S.mineDone || !x.t.done); });
  var open = st.tasks.filter(function (x) { return !x.t.done; });
  var h = tabs([['assigned', 'Assigned To Me'], ['created', 'Created By Me']], created ? 'created' : 'assigned', 'mine-tab', 'seg-tabs');
  if (!refs.length && !created) h += '<div class="card tip"><b>Which Contact Is You?</b><p class="small muted">Pick yourself from your contacts so tasks, agenda segments and teams assigned to you show up here.</p><button class="btn sm" data-a="pick-me">Choose Me</button></div>';
  h += '<div class="stats three">' + stat('Overdue', open.filter(function (x) { return whenGroup(x.t) === 'late'; }).length, true) + stat('This Week', open.filter(function (x) { var g = whenGroup(x.t); return g === 'today' || g === 'week'; }).length) + stat('Open Tasks', open.length) + '</div>';
  if (!created) { var rem = reminders(); h += '<button class="card remcard" data-a="reminders"><span class="docic">' + IC.text + '</span><span class="main"><b>Reminders To Send' + (rem.length ? ' · ' + rem.filter(function (r) { return !remSent(r.key); }).length : '') + '</b><span>' + (rem.length ? (autoReminding() ? 'Sent automatically each morning at 7. Tap to see who gets one, or send one yourself.' : 'Volunteers serving tomorrow and tasks due soon. Text or email each one in a tap.') : 'Nothing to send today. Volunteers serving tomorrow and tasks coming due will show up here.') + '</span></span><span class="chev">' + IC.chev + '</span></button>'; }
  // the big picture: each event with what's mine in it
  var byEv = {};
  st.tasks.concat(st.lead, st.serve, st.cards).forEach(function (x) { (byEv[x.e.id] = byEv[x.e.id] || { e: x.e, t: 0, l: 0, s: 0, c: 0 }); });
  open.forEach(function (x) { byEv[x.e.id].t++; }); st.lead.forEach(function (x) { byEv[x.e.id].l++; }); st.serve.forEach(function (x) { byEv[x.e.id].s++; }); st.cards.forEach(function (x) { byEv[x.e.id].c++; });
  var evl = Object.keys(byEv).map(function (k) { return byEv[k]; }).filter(function (x) { return (x.e.ends_on || x.e.starts_on || '9') >= TODAY || x.t; }).sort(function (a, b) { return String(a.e.starts_on || '9').localeCompare(String(b.e.starts_on || '9')); });
  if (evl.length) h += secHead('By Event') + '<div class="list">' + evl.map(function (x) {
    var d = x.e.starts_on ? dt(x.e.starts_on) : null;
    return row({ act: 'open-event', id: x.e.id, lead: '<span class="datebox sm">' + (d ? '<small>' + d.toLocaleDateString('en-US', { month: 'short' }) + '</small><b>' + d.getDate() + '</b>' : '<small>TBD</small>') + '</span>', title: esc(x.e.title),
      sub: esc([x.t ? plural(x.t, 'task') : '', x.l ? plural(x.l, 'segment') + ' to lead' : '', x.s ? 'Serving' : '', x.c ? plural(x.c, 'card') + ' to follow up' : ''].filter(Boolean).join(' · ') || 'All done'), right: '' });
  }).join('') + '</div>';
  var evs = evl.map(function (x) { return x.e; });
  h += secHead(created ? 'Tasks I Created' : 'My Tasks', '', String(tasks.filter(function (x) { return !x.t.done; }).length)) +
    '<div class="toolbar"><select class="inp sm" data-change="mine-ev" aria-label="Event"><option value="">All Events</option>' + evs.map(function (e) { return '<option value="' + e.id + '"' + (ev === e.id ? ' selected' : '') + '>' + esc(e.title) + '</option>'; }).join('') + '</select>' +
    '<label class="cbx inline"><input type="checkbox" data-change="mine-done"' + (S.mineDone ? ' checked' : '') + '><span>Show Done</span></label></div>';
  var any = false;
  WHEN.forEach(function (w) {
    var g = tasks.filter(function (x) { return x.t.done ? w[0] === 'none' && false : whenGroup(x.t) === w[0]; }).sort(function (a, b) { return String(a.t.due_on || '').localeCompare(String(b.t.due_on || '')); });
    if (!g.length) return; any = true;
    h += '<div class="grouplbl' + (w[0] === 'late' ? ' danger' : '') + '">' + w[1] + ' · ' + g.length + '</div><div class="list">' + g.map(myTaskRow).join('') + '</div>';
  });
  var dn = S.mineDone ? tasks.filter(function (x) { return x.t.done; }) : [];
  if (dn.length) { any = true; h += '<div class="grouplbl">Done · ' + dn.length + '</div><div class="list">' + dn.map(myTaskRow).join('') + '</div>'; }
  if (!any) h += '<div class="empty card">' + (created ? 'Tasks you add to any event show up here.' : refs.length ? 'No open tasks. You’re all caught up.' : 'Choose your contact above to see what’s assigned to you.') + '</div>';
  if (!created) {
    if (st.lead.length) h += secHead('Leading', '', String(st.lead.length)) + '<div class="list">' + st.lead.map(function (x) {
      return row({ act: 'open-event-tab', id: x.e.id, t: '', lead: x.d ? '<span class="datebox sm"><small>' + dt(x.d).toLocaleDateString('en-US', { weekday: 'short' }) + '</small><b>' + dt(x.d).getDate() + '</b></span>' : '', title: esc(x.x.title), sub: esc([fmtTime(x.k), x.e.title, x.kind === 'agenda' ? 'Agenda' : 'Schedule'].filter(Boolean).join(' · ')) }).replace('data-a="open-event-tab"', 'data-a="open-event-tab" data-v="' + (x.kind === 'agenda' ? 'agenda' : 'calendar') + '"');
    }).join('') + '</div>';
    var byEv = []; st.serve.forEach(function (x) { var g = byEv.find(function (y) { return y.e === x.e; }); if (!g) byEv.push(g = { e: x.e, roles: [] }); var r = x.x.role || teamLabel(x.x.team); if (r && g.roles.indexOf(r) < 0) g.roles.push(r); });
    if (byEv.length) h += secHead('Serving On', '', String(byEv.length)) + '<div class="list">' + byEv.map(function (g) {
      return row({ act: 'open-event', id: g.e.id, title: esc(g.e.title), sub: esc([g.roles.join(', '), fmtRange(g.e.starts_on, g.e.ends_on)].filter(Boolean).join(' · ')) });
    }).join('') + '</div>';
    if (st.cards.length) h += secHead('Follow Up With', '', String(st.cards.length)) + '<div class="list">' + st.cards.map(function (x) {
      return row({ act: 'open-event-tab', id: x.e.id, lead: avatar(x.x.name), title: esc(x.x.name), sub: esc([x.e.title, x.x.phone || x.x.email, (x.x.responses || [])[0]].filter(Boolean).join(' · ')), right: pill(cardStatusLabel(x.x.status), CARD_TONE[x.x.status]) }).replace('data-a="open-event-tab"', 'data-a="open-event-tab" data-v="followup"');
    }).join('') + '</div>';
    h += todoBlock();
    var bfu = myBoardFollowUps();
    if (bfu.length) h += secHead('Board Follow-Ups', '', String(bfu.length)) + '<div class="list">' + bfu.map(function (x) { var late = x.i.due_on && x.i.due_on < TODAY;
      return row({ act: 'fu-done', id: x.i.id, lead: '<span class="avatar ic ' + (late ? 'tone-red' : 'tone-amber') + '">' + IC.check + '</span>', title: esc(x.i.follow_up), sub: esc([x.i.due_on ? (late ? 'Was due ' : 'Due ') + fmtDay(x.i.due_on, { month: 'short', day: 'numeric' }) : '', x.m.title].filter(Boolean).join(' · ')) }); }).join('') + '</div>';
    h += secHead('Send Or Print My List') + shareTools('mine', 'me');
  }
  return h;
}
/* ---------- reminders: who should hear from you, ready to text or email in a tap */
function remSent(key) { return !!lget('ed.rem.' + key) || !!(S.autoSent && S.autoSent[key]); }
// Automatic sending is "live" when the ed-notify function has checked in within the last two hours.
function notifyLive() { var o = org() || {}; return !!(o.notify_seen_at && Date.now() - Date.parse(o.notify_seen_at) < 2 * 3600e3); }
function notifyChannels() { return String((org() || {}).notify_channels || '').split(',').filter(Boolean); }
function autoReminding() { return !!((org() || {}).auto_remind && notifyLive()); }
function loadAutoSent() {
  if (!DB.notifyLog || !org()) return;
  DB.notifyLog(org().id).then(function (rows) { var m = {}; (rows || []).forEach(function (r) { if (r.status === 'sent') m[r.key.replace(/^rem:/, '')] = 1; }); S.autoSent = m; if (S.tab === 'mine' || S.sheet) { render(); } }, function () {});
}
function firstName(n) { return String(n || '').replace(/^(pastor|rev\.?|evangelist|dr\.?)\s+/i, '').split(' ')[0]; }
function reminders() {
  var o = org() || {}, sig = o.name ? ' – ' + o.name : '', out = [];
  events().forEach(function (e) {
    withEvent(e, function () {
      var days = eventDays(e);
      if (on('volunteers') || on('food')) evRows('ed_items').filter(function (i) { return (i.kind === 'serve' || i.kind === 'meal') && (i.on_date === TOMORROW || (!i.on_date && e.starts_on === TOMORROW)); }).forEach(function (i) {
        var when = shiftWhen(i);
        signups(i.id).filter(function (s) { return s.phone || s.email; }).forEach(function (s) {
          out.push({ key: TODAY + ':s:' + s.id, kind: 'shift', name: s.name, phone: s.phone, email: s.email, e: e, why: i.title + (when ? ' · ' + when : ''),
            subject: 'Tomorrow: ' + i.title + ' at ' + e.title,
            msg: 'Hi ' + firstName(s.name) + ', a reminder that you’re ' + (i.kind === 'meal' ? 'bringing ' + i.title : 'serving on ' + i.title) + ' at ' + e.title + ' tomorrow' + (when ? ', ' + when : '') + (e.place ? ' at ' + e.place : '') + '. Thank you!' + sig });
        });
      });
      if (on('volunteers') && e.starts_on === TOMORROW) assigned('volunteer').filter(function (x) { return x.p.phone || x.p.email; }).forEach(function (x) {
        out.push({ key: TODAY + ':v:' + x.a.id, kind: 'shift', name: x.p.name, phone: x.p.phone, email: x.p.email, e: e, why: 'Volunteer team' + (x.a.role ? ' · ' + x.a.role : ''), subject: 'Tomorrow: ' + e.title,
          msg: 'Hi ' + firstName(x.p.name) + ', a reminder that you’re serving at ' + e.title + ' tomorrow' + (e.time_label ? ', ' + e.time_label : '') + (e.place ? ' at ' + e.place : '') + '. Thank you!' + sig });
      });
      evRows('ed_tasks').filter(function (t) { return !t.done && t.due_on && t.due_on >= TODAY && t.due_on <= TOMORROW; }).forEach(function (t) {
        (t.assignee_refs || []).map(refContact).filter(function (c) { return c && (c.phone || c.email); }).forEach(function (c) {
          var dl = t.due_on === TODAY ? 'today' : 'tomorrow';
          out.push({ key: TODAY + ':t:' + t.id + ':' + c.r.id, kind: 'task', name: c.name, phone: c.phone, email: c.email, e: e, why: t.title + ' · due ' + dl, subject: 'Due ' + dl + ': ' + t.title,
            msg: 'Hi ' + firstName(c.name) + ', a reminder that “' + t.title + '” for ' + e.title + ' is due ' + dl + (t.due_time ? ' by ' + t.due_time : '') + '. Thank you!' + sig });
        });
      });
    });
  });
  return out;
}
function smsHref(phone, body) { return 'sms:' + digits(phone) + '?&body=' + encodeURIComponent(body); }
function mailHref(to, subject, body, bcc) { return 'mailto:' + encodeURIComponent(to || '') + '?' + (bcc ? 'bcc=' + encodeURIComponent(bcc) + '&' : '') + 'subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body); }
function remindersSheet() {
  openSheet(function () {
    var list = reminders(), left = list.filter(function (r) { return !remSent(r.key); }).length;
    var block = function (kind, title) {
      var g = list.filter(function (r) { return r.kind === kind; }); if (!g.length) return '';
      var mails = g.filter(function (r) { return r.email; }).map(function (r) { return r.email; });
      return '<h4>' + esc(title) + ' · ' + g.length + '</h4>' + (kind === 'shift' && mails.length > 1 ? '<p class="small"><a class="link" href="' + esc(mailHref('', 'Tomorrow at ' + g[0].e.title, 'Hi everyone, a reminder that you’re serving tomorrow. Thank you!' + ((org() || {}).name ? ' – ' + org().name : ''), mails.join(','))) + '" data-a="rem-all" data-id="' + esc(g.map(function (r) { return r.email ? r.key : ''; }).filter(Boolean).join('|')) + '">Email all ' + mails.length + ' at once (BCC)</a></p>' : '') +
        '<div class="list">' + g.map(function (r) {
          var sent = remSent(r.key);
          return '<div class="row rem' + (sent ? ' sent' : '') + '">' + avatar(r.name, sent ? 'green' : '') + '<div class="main"><div class="t">' + esc(r.name) + (sent ? ' ' + pill('Sent', 'green') : '') + '</div><div class="s">' + esc(r.why + ' · ' + r.e.title) + '</div>' +
            '<div class="rem-acts">' + (r.phone ? '<a class="btn sm" href="' + esc(smsHref(r.phone, r.msg)) + '" data-a="rem-sent" data-id="' + esc(r.key) + '">' + IC.text + ' Text</a>' : '') + (r.email ? '<a class="btn sm plain" href="' + esc(mailHref(r.email, r.subject, r.msg)) + '" data-a="rem-sent" data-id="' + esc(r.key) + '">' + IC.mail + ' Email</a>' : '') +
            '<button class="btn sm plain" data-a="copy" data-v="' + esc(r.msg) + '">Copy</button></div></div></div>';
        }).join('') + '</div>';
    };
    return '<h3>Reminders To Send</h3><p class="lead">' + (!list.length ? 'Nothing to send right now.' : autoReminding() ? (list.length - left) + ' of ' + list.length + ' sent. The rest go out automatically at 7 AM, or send one yourself now.' : left + ' of ' + list.length + ' still to send. Each opens a text or email with the message written for you.') + '</p>' +
      block('shift', 'Serving Tomorrow') + block('task', 'Tasks Due Soon') +
      (list.length ? '' : '<p class="small muted">Volunteers who signed up for tomorrow, and contacts with tasks due today or tomorrow, show up here with a ready-to-send message.</p>') +
      '<p class="small muted" style="margin-top:14px">' + (autoReminding() ? 'Automatic reminders are on: tomorrow’s volunteers and anyone with a task due get a text or email at 7 AM. The buttons send one from your own phone or email.' : 'Messages go from your own phone or email.' + ((org() || {}).auto_remind ? ' Automatic reminders are switched on but aren’t running yet. See Settings > Notifications.' : ' To send these automatically every morning, turn on Automatic Reminders in Settings > Notifications.')) + '</p>' +
      '<div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Done</button></div>';
  });
}
function pickMe() {
  var cur = (myMember().prefs || {}).contact_ref || '';
  openSheet(function () {
    var cs = allContacts().filter(function (c) { return c.t === 'ed_people' && c.status !== 'previous'; });
    return '<h3>Which Contact Is You?</h3><p class="lead">Tasks, segments and teams assigned to this contact show up in your My Stuff.</p><div class="fgrid"><div class="fld"><label for="me_ref">You</label><select class="inp" id="me_ref"><option value="">Match me by email, phone or name</option>' +
      cs.map(function (c) { var r = refOf(c); return '<option value="' + esc(r) + '"' + (cur === r ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select><span class="hint">Not listed? Add yourself under People first.</span></div></div>' + sheetFoot(false);
  }, function () {
    var me = myMember(), p = Object.assign({}, me.prefs || {}, { contact_ref: $('#me_ref').value });
    return busy(DB.updateMe(org().id, { prefs: p }), 'Saved').then(function () { me.prefs = p; closeSheet(); render(); }).catch(function () {});
  });
}

/* ---------------------------------------------------------------- settings */
var NOTIFY = [['weekly', 'Weekly Summary', 'Every Monday: what’s coming up, what’s overdue and what’s owed.'], ['tasks', 'My Tasks', 'A reminder the day before a task assigned to you is due.'], ['payments', 'Payments Due', 'Three days before a payment you’re responsible for is due.'], ['signups', 'New Sign-Ups', 'When someone signs up to serve or bring food.'], ['cards', 'New Connection Cards', 'When a guest fills out a connection card.'], ['events', 'Event Reminders', 'One week and one day before each event starts.']];
var NOTIFY_DEF = { weekly: true, tasks: true, payments: true, signups: false, cards: true, events: true, channel: 'email' };
function prefs() { return Object.assign({}, NOTIFY_DEF, myMember().prefs || {}); }
function sw(on, act, id, label) { return '<button class="switch" role="switch" aria-checked="' + !!on + '" aria-label="' + esc(label) + '" data-a="' + act + '" data-id="' + esc(id) + '"><i></i></button>'; }
function kv(pairs) {
  return '<div class="kv">' + pairs.map(function (p) { return '<div><span>' + esc(p[0]) + '</span><b>' + (p[1] ? esc(p[1]) : '<em class="muted">Not Set</em>') + '</b></div>'; }).join('') + '</div>';
}
function settingsBody(sec) {
  var a = S.acct, o = a.org, owner = a.role === 'owner', me = myMember(), p = prefs();
  var h = '';
  if (sec === 'ministry') h += secHead('Ministry Profile', (owner || a.role === 'admin') ? '<button class="link" data-a="edit-org">Edit</button>' : '') +
    '<div class="card profile"><div class="sheethead">' + logoMark('big') + '<div><h3>' + esc(o.name) + '</h3><p class="lead">' + esc(o.about || ((owner || a.role === 'admin') ? 'Add a short description of your ministry.' : '')) + '</p></div></div>' +
    ((owner || a.role === 'admin') ? '<div class="logo-row"><label class="btn sm plain filebtn">' + (o.logo ? 'Change Logo' : 'Upload Logo') + '<input type="file" accept="image/*" data-change="logo-file" hidden></label>' + (o.logo ? '<button class="btn sm plain" data-a="logo-remove">Remove</button>' : '') + '<span class="small muted">Shown on your share pages, printed sheets and QR posters.</span></div>' : '') +
    kv([['Phone', o.phone], ['Email', o.email], ['Website', o.website], ['Address', o.address], ['Online Giving', o.giving_link], ['Time Zone', (TIMEZONES.find(function (z) { return z[0] === (o.timezone || 'America/Chicago'); }) || [, o.timezone])[1]]]) +
    actions({ phone: o.phone, email: o.email, website: o.website, address: o.address }) + '</div>' +
    ((owner || a.role === 'admin') ? '' : '<p class="small muted">Only the owner or an admin can change the ministry profile.</p>');
  if (sec === 'me') h += secHead('My Profile', '<button class="link" data-a="edit-me">Edit</button>') +
    '<div class="card"><div class="sheethead">' + avatar(me.name || S.user.email) + '<div><h3>' + esc(me.name || 'Add Your Name') + '</h3><p class="lead">' + (owner ? 'Owner' : a.role === 'admin' ? 'Admin' : 'Team') + '</p></div></div>' +
    kv(S.user.phone && !S.user.email ? [['Phone', me.phone || prettyPhone(S.user.phone)], ['Signs In With', 'A text code to ' + prettyPhone(S.user.phone)]] : [['Phone', me.phone], ['Login Email', S.user.email || me.email]]) +
    (S.user.phone && !S.user.email ? '<p class="small muted">To change your sign-in number, sign out and sign in with the new number, then ask the account owner to invite it.</p>' : '<div class="btnrow"><button class="btn sm ghost" data-a="change-email">Change Login Email</button><button class="btn sm ghost" data-a="change-pw">Change Password</button></div>') + '</div>';
  var live = notifyLive(), chs = notifyChannels(), chLbl = chs.filter(function (c) { return c !== 'push'; }).map(function (c) { return c === 'text' ? 'texts' : 'emails'; }).join(' and ');
  if (!canAdmin() && (sec === 'team' || sec === 'backup')) return secHead('Ministry Settings') + '<div class="card"><p class="muted">Only the owner or an admin can open this. It holds who has access and a full copy of the ministry’s data.</p></div>';
  if (sec === 'policy') h += policySection();
  if (sec === 'team') h += accessSection(a, owner);
  if (sec === 'calendar') h += calSection();
  if (sec === 'look') h += lookSection();
  if (sec === 'notify') h += pushCard() + secHead('Texts And Emails') + '<div class="card">' + (live
    ? '<div class="nstat on">' + IC.check + '<span><b>Automatic ' + esc(chLbl || 'notices') + ' are on.</b> They go out as things happen and each morning at 7.</span></div>' + '<div class="btnrow"><button class="btn sm ghost" data-a="notify-test">Send Me A Test</button></div>'
    : '<div class="nstat"><span><b>Automatic texts and emails aren’t on yet.</b> ' + (owner ? 'They need a sending service connected to your account (about 20 minutes, one time). The steps are in the setup guide.' : 'Your account owner can turn them on.') + ' Your choices below are saved for then. Until then, <button class="link inline" data-a="nav" data-v="mine">My Stuff</button> has reminders you can send in a tap.</span></div>') +
    (owner ? '<div class="swlist"><div class="swrow"><div class="main"><b>Automatic Reminders</b><span>For the whole ministry: the day before, text or email everyone serving or bringing food, and anyone with a task due.</span></div>' + sw(o.auto_remind, 'auto-remind', 'auto', 'Automatic Reminders') + '</div></div><h4 class="nsub">Just For You</h4>' : '') +
    '<div class="fld"><label for="n_ch">Send Them By</label><select class="inp" id="n_ch" data-change="notify-channel">' + [['email', 'Email'], ['text', 'Text Message'], ['both', 'Email And Text']].map(function (c) { return '<option value="' + c[0] + '"' + (p.channel === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select></div>' +
    '<div class="swlist">' + NOTIFY.map(function (n) { return '<div class="swrow"><div class="main"><b>' + esc(n[1]) + '</b><span>' + esc(n[2]) + '</span></div>' + sw(p[n[0]], 'notify', n[0], n[1]) + '</div>'; }).join('') + '</div>' +
    ((p.channel !== 'email') && !me.phone ? '<p class="small danger">Add your phone number under My Profile to get texts.</p>' : '') +
    (live && p.channel !== 'email' && chs.indexOf('text') < 0 ? '<p class="small danger">Texting isn’t set up for your ministry yet, so these come by email only.</p>' : '') + '</div>';
  var lastBk = +lget('ed.backup.at') || 0;
  if (sec === 'backup') h += secHead('Back Up Your Data') + '<div class="card"><p class="small muted notenote">Download everything as spreadsheets (contacts, events, tasks, sign-ups, money, connection cards, prayer and more) plus a full copy, in one .zip file. Keep it somewhere safe; it has names, phone numbers and prayer requests.</p>' +
    '<div class="btnrow"><button class="btn sm" data-a="backup">Download A Backup</button><span class="small muted">' + (lastBk ? 'Last backup from this device: ' + esc(new Date(lastBk).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })) : 'No backup from this device yet.') + '</span></div></div>' +
      (S.acct.role === 'owner' ? '<div class="card"><b>Restore From A Backup</b><p class="small muted notenote">Pick a backup .zip this app made. Every record in it is put back the way it was that day, including ones deleted since. Records added after the backup stay as they are.</p>' +
        '<div class="btnrow"><label class="btn sm plain filebtn">Choose Backup File<input type="file" accept=".zip,.json,application/zip,application/json" data-change="restore-file" hidden></label></div></div>' : '');
  if (sec === 'plan') h += planSection();
  if (sec === 'leave') h += leaveSection();
  if (sec === 'help') h += helpSection();
  if (sec === 'version') h += versionSection();
  return h;
}
// Settings is a short menu; each part opens on its own page (side by side with the menu on a computer).
var SETSECS = [
  ['Profile', [['me', 'My Profile', 'user'], ['notify', 'Notifications', 'bell'], ['calendar', 'Calendar', 'cal'], ['look', 'Appearance', 'moon']]],
  ['Ministry', [['ministry', 'Ministry Profile', 'logo'], ['policy', 'Policies And Bylaws', 'book'], ['team', 'Team And Access', 'users'], ['backup', 'Back Up Your Data', 'box'], ['plan', 'Subscription', 'heart']]],
  ['Help', [['help', 'Help Center', 'book']]],
  ['App', [['version', 'Version History', 'list']]]];
/* Settings > Subscription. Shows the two plans side by side. Nothing is sold or limited yet: during testing every
   ministry has everything, and this screen says so. PLANS is the one place the plan names, prices and lists live. */
var PLANS = [
  { key: 'free', name: 'Free', price: '$0', per: 'always', lead: 'For one event at a time.',
    has: ['One active event at a time', '3 logins', 'Every event tab: Plan, Contacts, Prayer and Money', 'Volunteer sign-up, RSVP, connection card and check-in pages', 'Printable sheets and QR codes', 'Help Center'] },
  { key: 'ministry', name: 'Ministry', price: '$12', per: 'a month', alt: 'or $99 a year', lead: 'For a ministry that runs events all year.', best: true,
    has: ['Everything in Free', 'Unlimited events', '10 logins with access levels', 'Ministry area: Board, Giving, Budget and Equipment', 'Seventeen email designs, six of them magazine-style photo layouts', 'Backups and Restore From A Backup'] }
];
// Leaving and deleting sit on their own page: read what each means, tap the button, then confirm once more.
function leaveSection() {
  var a = S.acct, owner = a.role === 'owner', alone = (a.members || []).length <= 1, on = esc(org().name || 'this ministry');
  var li = function (xs) { return '<ul class="planloss">' + xs.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; };
  return secHead('Leave Or Delete Account') +
    '<p class="small muted secnote">Nothing on this page happens with one tap. Each button asks you to confirm first.</p>' +
    '<div class="card leavecard"><h4>Leave This Ministry</h4>' + li(owner ?
      ['You are the owner of ' + on + ', and a ministry always needs its owner.', 'To step away, delete your account below once the other logins are removed, or write to hello@tableandtask.com to hand the ministry to someone else.'] :
      ['You lose access to ' + on + ': its events, people, money and prayer requests.', 'Nothing is deleted. Everything you added stays for the rest of the team, and your contact stays in People.', 'Your login still exists. You can start your own ministry with it, or join again with a new invite from the owner or an admin.']) +
      (owner ? '' : '<button class="btn plain leavebtn" data-a="leave-org">Leave This Ministry</button>') + '</div>' +
    '<div class="card leavecard"><h4>Delete My Account</h4>' + li(owner && !alone ?
      ['You are the owner and other people still have logins here. Remove them in Team And Access first.', 'After that, deleting your account also deletes ' + on + ' and everything in it.'] :
      alone ? ['Your login is removed for good.', 'You are the only login, so ' + on + ' and everything in it is deleted too: events, contacts, giving, minutes and files.', 'This cannot be undone. Download a backup first if you want a copy.'] :
      ['Your login is removed for good. You would need a new invite and a new sign-up to come back.', 'The ministry’s events and people stay for the others.', 'This cannot be undone.']) +
      (owner && !alone ? '<button class="btn plain leavebtn" data-a="set-sec" data-id="team">Open Team And Access</button>' : '<button class="btn plain leavebtn" data-a="delete-account">Delete My Account</button>') + '</div>';
}
function confirmSheet(title, lead, points, yes, fn) {
  openSheet('<h3>' + esc(title) + '</h3><p class="lead">' + esc(lead) + '</p><ul class="planloss">' + points.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
    '<div class="acts askacts"><button class="btn plain" data-a="close">Cancel</button><span class="grow"></span><button class="btn danger" data-save data-a="sheet-save">' + esc(yes) + '</button></div>',
    function () { S.sheet = null; renderLayer(); var p = fn(); if (p && p.catch) p.catch(function () {}); });
}
function planNow() { return org() && org().plan === 'free' ? 'free' : 'ministry'; }
function planSection() {
  var cur = planNow(), owner = isOwner();
  return secHead('Subscription') +
    '<div class="card plannote"><b>' + (cur === 'free' ? 'You are on the Free plan.' : 'You are on the Ministry plan, free during testing.') + '</b><p class="small muted">Table & Task is not charging anyone yet, so nothing on this screen bills you. ' + (cur === 'free' ? 'While testing, every feature stays turned on so nothing gets in your way.' : 'Every feature below is turned on for ' + esc(org().name || 'your ministry') + '.') + '</p></div>' +
    '<div class="plans">' + PLANS.map(function (p) {
      var mine = p.key === cur, btn = '';
      if (mine) btn = '<span class="planbtn now">' + IC.check + ' Your Plan</span>';
      else if (!owner) btn = '<span class="planbtn note">Only the owner can change the plan</span>';
      else if (p.key === 'ministry') btn = '<button class="btn planbtn" data-a="plan-up">Upgrade</button>';
      return '<div class="plan' + (mine ? ' best' : '') + '">' + (mine ? '<span class="plantag">Current Plan</span>' : '') +
        '<div class="planname">' + esc(p.name) + '</div>' +
        '<div class="planprice"><b>' + esc(p.price) + '</b><span>' + esc(p.per) + '</span></div>' +
        '<div class="planalt">' + esc(p.alt || '\u00a0') + '</div>' +
        '<p class="planlead">' + esc(p.lead) + '</p>' +
        '<ul class="planlist">' + p.has.map(function (x, i) { return '<li' + (p.key === 'ministry' && i === 0 ? ' class="all"' : '') + '>' + IC.check + '<span>' + esc(x) + '</span></li>'; }).join('') + '</ul>' + btn + '</div>';
    }).join('') + '</div>' +
    (cur === 'ministry' && owner ? '<div class="plancancel"><button class="btn plain" data-a="plan-cancel">Cancel Subscription</button><p class="small muted">One tap and one confirmation. No phone call, no email, no survey.</p></div>' : '') +
    '<p class="small muted secnote">Prices are planned and may change before plans go on sale. Questions: <a href="mailto:hello@tableandtask.com">hello@tableandtask.com</a></p>';
}
// What moving to Free means for this ministry, in its own numbers. Nothing is deleted.
function planLoss() {
  var act = events().filter(function (e) { return (e.ends_on || e.starts_on || '9') >= TODAY && e.status !== 'archived'; }).length, mem = (S.acct.members || []).length, out = [];
  out.push(act > 1 ? 'You have ' + act + ' active events. Free keeps one open. You pick which one, and the other ' + (act - 1) + ' are set aside until you upgrade again.' : 'Free keeps one active event open at a time.');
  out.push(mem > 3 ? 'You have ' + mem + ' logins. Free allows 3, so ' + (mem - 3) + ' would lose access until you upgrade again.' : 'Free allows 3 logins.');
  out.push('The Ministry area (Board, Giving, Budget and Equipment), designed emails and backups are turned off.');
  out.push('Nothing is deleted. Your events, contacts, minutes and records are kept, and they come back the moment you upgrade.');
  return out;
}
function planSet(plan, msg) {
  return busy(DB.updateOrg(org().id, { plan: plan }), msg).then(function () { org().plan = plan; saveSnap(); render(); }, function (e) { toast(/plan|schema cache|column/i.test(String(e && e.message)) ? 'Run schema.sql again first. Changing plans is new in this version.' : errMsg(e)); });
}
function planCancel() {
  if (!isOwner()) { toast('Only the owner can change the plan'); return; }
  openSheet('<h3>Cancel Your Subscription?</h3><p class="lead">You would move to the Free plan. Here is what changes.</p><ul class="planloss">' + planLoss().map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p class="small muted">Plans are not on sale yet, so you are not being charged and there is nothing to refund. During testing every feature stays on either way.</p>' +
    '<div class="acts askacts"><button class="btn plain" data-a="close">Keep My Plan</button><span class="grow"></span><button class="btn danger" data-save data-a="sheet-save">Yes, Cancel</button></div>',
    function () { S.sheet = null; renderLayer(); return planSet('free', 'Subscription canceled. You are on Free.'); });
}
function planUp() {
  if (!isOwner()) { toast('Only the owner can change the plan'); return; }
  openSheet('<h3>Upgrade To Ministry?</h3><p class="lead">Unlimited events, 10 logins, the Ministry area, designed emails and backups.</p><p class="small muted">$12 a month or $99 a year once plans go on sale. Today it is free and nothing is charged. You can cancel any time from this same screen.</p>' +
    '<div class="acts askacts"><button class="btn plain" data-a="close">Not Now</button><span class="grow"></span><button class="btn" data-save data-a="sheet-save">Upgrade</button></div>',
    function () { S.sheet = null; renderLayer(); return planSet('ministry', 'You are on the Ministry plan'); });
}
function setSub(k) {
  var a = S.acct, o = a.org, me = myMember(), p = prefs(), lastBk = +lget('ed.backup.at') || 0;
  if (k === 'me') return esc([me.name || 'Add your name', a.role === 'owner' ? 'Owner' : a.role === 'admin' ? 'Admin' : 'Team'].join(' · '));
  if (k === 'notify') return (pushOnHere() ? 'On for this phone · ' : '') + (notifyLive() ? (pushOnHere() ? '' : 'On · ') + 'by ' + ({ email: 'email', text: 'text', both: 'email and text' }[p.channel] || 'email') : (pushOnHere() ? 'emails not set up yet' : 'Not turned on yet'));
  if (k === 'look') return { light: 'Light', dark: 'Dark', auto: 'Matches your phone' }[themePref()];
  if (k === 'calendar') return calRow() ? 'Your calendar link is on' : 'Put your events in your phone’s calendar';
  if (k === 'ministry') return esc(o.name);
  if (k === 'policy') { var pd = policyOf().docs.length; return pd ? plural(pd, 'policy', 'policies') + ' · board meeting rules' : 'Bylaws, policies and board meeting rules'; }
  if (k === 'team') return (a.members.length === 1 ? '1 person' : a.members.length + ' people') + ' · invites and roles';
  if (k === 'backup') return lastBk ? 'Last backup ' + esc(new Date(lastBk).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })) : 'No backup from this device yet';
  if (k === 'plan') return (planNow() === 'free' ? 'Free plan' : 'Ministry plan') + ' · upgrade or cancel';
  if (k === 'help') return 'How-to guides with pictures';
  if (k === 'version') return esc(APP_VER) + ' · update the app and see what changed';
  return '';
}
function settingsMenu(cur) {
  var a = S.acct;
  return SETSECS.map(function (g) { return canAdmin() || g[0] !== 'Ministry' ? g : [g[0], g[1].filter(function (x) { return x[0] === 'ministry' || x[0] === 'policy'; })]; }).map(function (g) {
    return '<div class="setgrp"><h4 class="setgh">' + esc(g[0]) + '</h4><div class="list">' + g[1].map(function (x) {
      return row({ act: 'set-sec', id: x[0], cls: cur === x[0] ? 'on' : '', lead: '<span class="avatar ic tone-red">' + IC[x[2]] + '</span>', title: esc(x[1]), sub: setSub(x[0]) });
    }).join('') + '</div></div>';
  }).join('') +
  '<div class="setgrp"><h4 class="setgh">Account</h4><div class="list">' +
    (DB.mode === 'demo' ? row({ act: 'reset-demo', id: 'x', lead: '<span class="avatar ic tone-slate">' + IC.box + '</span>', title: 'Reset The Demo', sub: 'Put the sample ministry back the way it started' }) : '') +
    row({ act: 'signout', id: 'x', lead: '<span class="avatar ic tone-slate">' + IC.back + '</span>', title: 'Sign Out', sub: esc(S.user.email || '') }) +
    row({ act: 'set-sec', id: 'leave', cls: cur === 'leave' ? 'on' : '', lead: '<span class="avatar ic tone-slate">' + IC.user + '</span>', title: 'Leave Or Delete Account', sub: 'See what each one means before anything happens' }) + '</div></div>' +
  '<p class="small muted center setfoot">Table & Task · ' + esc(APP_VER) + '<br><a href="https://tableandtask.com/privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="https://tableandtask.com/terms.html" target="_blank" rel="noopener">Terms</a> · <a href="mailto:hello@tableandtask.com">hello@tableandtask.com</a></p>';
}
function viewSettings() {
  var o = S.acct.org, desk = isDesk(), sec = S.setSec || (desk ? 'me' : '');
  var label = sec ? (SETSECS.reduce(function (m, g) { return m.concat(g[1]); }, []).find(function (x) { return x[0] === sec; }) || [, 'Settings'])[1] : 'Settings';
  var back = '<button class="iconbtn" data-a="' + (sec && !desk ? 'set-back' : 'close-settings') + '" aria-label="Back">' + IC.back + '</button>';
  var h = head('Settings', '', back, srchBtn(), o.name);
  if (desk) h += '<main class="settings setsplit"><nav class="setnav" aria-label="Settings">' + settingsMenu(sec) + '</nav><div class="setpane">' + settingsBody(sec) + '</div></main>';
  else if (sec) h += '<main class="settings">' + settingsBody(sec) + '</main>';
  else h += '<main class="settings">' + settingsMenu('') + '</main>';
  return h + mainNav('settings', 'deskonly');
}
var TIMEZONES = [['America/New_York', 'Eastern'], ['America/Chicago', 'Central'], ['America/Denver', 'Mountain'], ['America/Phoenix', 'Arizona'], ['America/Los_Angeles', 'Pacific'], ['America/Anchorage', 'Alaska'], ['Pacific/Honolulu', 'Hawaii']];
var F_ORG = [
  { k: 'name', label: 'Ministry Name', auto: true }, { k: 'about', label: 'About The Ministry', type: 'textarea', ph: 'Who you are and what you do.' },
  { k: 'phone', label: 'Ministry Phone', type: 'tel', half: true }, { k: 'email', label: 'Ministry Email', type: 'email', half: true },
  { k: 'website', label: 'Website', type: 'url', ph: 'yourministry.org' }, { k: 'address', label: 'Mailing Address' },
  { k: 'tax_id', label: 'Tax ID Number (EIN)', ph: '12-3456789', hint: 'If you have one. Handy for donation receipts and vendor paperwork. Only your team sees it.' },
  { k: 'giving_link', label: 'Online Giving Link', type: 'url', hint: 'New events start with this link.', half: true }, { k: 'timezone', label: 'Time Zone', type: 'select', opts: TIMEZONES, half: true }];
var F_ME = [{ k: 'name', label: 'Your Name', auto: true }, { k: 'phone', label: 'Mobile Phone', type: 'tel', hint: 'Used for text reminders and shown to your team.' }];
function setLogo(file) {
  if (!/^image\//.test(file.type)) { toast('Pick an image file.'); return; }
  var rd = new FileReader();
  rd.onload = function () {
    var img = new Image();
    img.onload = function () {
      var max = 320, s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      var url = c.toDataURL('image/png'); if (url.length > 300000) url = c.toDataURL('image/jpeg', 0.85);
      var o = org(); busy(DB.updateOrg(o.id, { logo: url }), 'Logo saved').then(function () { o.logo = url; render(); }).catch(function () {});
    };
    img.onerror = function () { toast('That image couldn’t be read.'); };
    img.src = rd.result;
  };
  rd.readAsDataURL(file);
}
function editProfile(fields, base, title, fn) {
  openSheet(function () { return '<h3>' + esc(title) + '</h3>' + formBody(fields, base) + sheetFoot(false); }, function () {
    var v = readForm(fields, {}); if (!v[fields[0].k]) { sheetErr('Please fill in ' + fields[0].label + '.'); return; }
    return busy(fn(v), 'Saved').then(function () { closeSheet(); render(); }).catch(function () {});
  });
}
// Everyone and everything that can see this ministry's information, in one place.
/* Access is four plain levels. Owner, Admin and Team are the login's level; Board is added by a seat on the board.
   Contact types (Worship, Prayer, Speaker and so on) are labels only. */
var LEVELS = [['Owner', 'One per ministry. Everything, plus setting access levels, removing admins and unlocking approved minutes.', 'home', 'red'],
  ['Admin', 'Everything a team login can do, plus money (giving, offerings, expenses and budget), deleting events, inviting and removing people, renaming the ministry and choosing board members.', 'gear', 'red'],
  ['Board', 'What their own level allows, plus the Board tab: meetings, votes, recordings and minutes. Not ministry settings, access levels or backups. Set on the invite, or by linking a login to a board seat.', 'board', 'plum'],
  ['Team', 'Every login is on the Team: events, people, to-dos and equipment. No giving, budget or event money, no deleting events, and no board minutes, ministry settings or backups.', 'users', 'green']];
// One record per person: a login shows its contact's name, email and phone, and a tap opens that contact.
function memContact(m) { var r = m && m.prefs && m.prefs.contact_ref; return r && r !== 'none' ? refContact(r) : null; }
function memName(m) { var c = memContact(m); return (c && c.name) || m.name || m.email || 'Team Login'; }
function inviteWho(i) { var c = i.person_id ? refContact('ed_people:' + i.person_id) : null; return (c && c.name) || i.person_name || 'New Person'; }
function inviteLevel(i) { return (i.role === 'admin' ? 'Admin' : 'Team') + (i.board ? ' · Board' : ''); }
function accessSection(a, owner) {
  var openEv = events().filter(function (e) { return e.is_open && (e.ends_on || e.starts_on || '9') >= TODAY; }), cal = calRow();
  var admin = owner || a.role === 'admin', bd = function (m) { return T('ed_board').some(function (b) { return b.user_id === m.user_id && b.active !== false; }); };
  var h = secHead('Who Can See Your Workspace', admin && a.members.length < 10 ? addBtn('Invite', 'invite') : '', a.members.length + ' of 10') +
    '<p class="small muted secnote">Only these logins can open your events, contacts, money and prayer requests. Each login is one contact in People, so a name, email or phone changed there shows here too.' + (admin ? ' Tap a name for its contact' + (owner ? ' and access level.' : '.') : '') + '</p>' +
    '<div class="list">' + a.members.map(function (m) {
      var self = m.user_id === S.user.id, c = memContact(m), since = m.joined_at ? 'Joined ' + new Date(m.joined_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
      var nm = memName(m), em = (c && c.email) || m.email, ph = (c && c.phone) || m.phone;
      return row({ act: admin ? 'member-role' : '', id: m.user_id, lead: avatar(nm), title: esc(nm) + (self ? ' <span class="muted small">(You)</span>' : ''), sub: esc([em, fmtPhone(ph), since].filter(Boolean).join(' · ')) + '<span class="pills">' + pill(m.role === 'owner' ? 'Owner' : m.role === 'admin' ? 'Admin' : 'Team', m.role === 'member' ? '' : 'red') + (bd(m) ? pill('Board', '') : '') + '</span>' });
    }).join('') + '</div>' +
    (a.invites.length ? '<div class="grouplbl">Invites Not Used Yet · ' + a.invites.length + '</div><p class="small muted">Each link works once, for the person and access shown. Cancel any you didn’t mean to send.</p><div class="list">' + a.invites.map(function (i) {
      return '<div class="row invrow"><div class="main"><div class="t">' + esc(inviteWho(i)) + ' <span class="pills">' + pill(i.role === 'admin' ? 'Admin' : 'Team', i.role === 'admin' ? 'red' : '') + (i.board ? pill('Board', '') : '') + '</span></div><div class="urlbox">' + esc(inviteUrl(i.code)) + '</div></div><button class="link" data-a="copy" data-v="' + esc(inviteUrl(i.code)) + '">Copy</button>' + (admin ? '<button class="link" data-a="cancel-invite" data-id="' + esc(i.code) + '">Cancel</button>' : '') + '</div>';
    }).join('') + '</div>' : '') +
    '<div class="grouplbl">Access Levels</div><div class="list levels">' + LEVELS.map(function (l) { return row({ lead: '<span class="avatar ic tone-' + l[3] + '">' + IC[l[2]] + '</span>', title: l[0], sub: l[1] }); }).join('') + '</div>' +
    '<p class="small muted">Worship, Prayer, Speaker, Volunteer, Guest, Vendor and Other are labels on a contact. They sort your People list and give no access. A contact only gets in with a login listed above.</p>' +
    '<div class="grouplbl">Public Links</div><div class="list">' +
    row({ lead: '<span class="avatar ic tone-blue">' + IC.share + '</span>', title: openEv.length ? plural(openEv.length, 'event') + ' taking sign-ups' : 'No events taking sign-ups', sub: 'Anyone with a share link or QR code sees the event’s name, date, place and description, and the first names of volunteers. Never your contacts, money or prayer requests.' + (openEv.length ? ' ' + esc(openEv.slice(0, 3).map(function (e) { return e.title; }).join(', ')) + (openEv.length > 3 ? ' and more.' : '.') : '') }) +
    (cal ? row({ act: 'cal-open', id: 'x', lead: '<span class="avatar ic tone-green">' + IC.cal + '</span>', title: 'Your calendar link', sub: 'Anyone with this link sees your event dates and your tasks. Reset it from Calendar if it was shared by mistake.' }) : '') +
    '</div><p class="small muted">Each login belongs to one ministry. Someone who serves with another ministry signs up there with a different email.</p>';
  return h;
}
function calSection() {
  return secHead('Calendar') + '<div class="list">' + row({ act: 'cal-open', id: 'x', lead: '<span class="avatar ic tone-red">' + IC.cal + '</span>', title: calRow() ? 'Your Calendar Link Is On' : 'Add Events To Your Phone’s Calendar', sub: 'Every event and session, plus your tasks and the schedule items you lead. Updates on its own.' }) + '</div>';
}
function calSheet() {
  var c = calRow(), url = calFeedUrl(c), web = url.replace(/^https?:/, 'webcal:');
  openSheet(function () {
    var st = S.calStatus;
    return '<h3>Calendar</h3><p class="lead">Subscribe once and your phone’s calendar shows every event and session, your tasks and the schedule items you lead. Changes here show up there on their own, usually within an hour.</p>' +
      (c && !url ? '<div class="card tip"><b>Not in the demo</b><p class="small muted">The demo can’t make a real calendar link. Download the file below to see how it looks.</p></div>' : '') +
      (c && url ? '<a class="btn block" href="' + esc(web) + '">Add To My Calendar</a>' +
        '<div class="fld" style="margin-top:12px"><label>Your Private Link</label><div class="urlbox">' + esc(url) + '</div><div class="btnrow"><button class="btn sm plain" data-a="copy" data-v="' + esc(url) + '">Copy Link</button><button class="btn sm plain" data-a="cal-reset">Reset Link</button><button class="btn sm plain" data-a="cal-off">Turn Off</button></div>' +
        '<span class="hint">Google Calendar: Other calendars, then + and From URL, and paste the link. Keep it private: anyone with it can see your event dates and tasks.</span></div>' +
        (st === 'bad' ? '<div class="card tip"><b>One-time setup needed</b><p class="small muted">The calendar link needs the ed-cal function in Supabase. The steps are in supabase/CALENDAR.md in your repository.</p></div>' : st === 'ok' ? '<p class="small" style="color:var(--green)">✓ Your link is working.</p>' : '')
        : c ? '' : '<button class="btn block" data-a="cal-on">Turn On My Calendar Link</button>') +
      '<div class="grouplbl">Or Download A File</div><p class="small muted">A one-time copy of every upcoming event and your tasks. It won’t update; download again after changes.</p><button class="btn sm ghost" data-a="cal-file">Download Calendar File</button>' +
      '<div class="acts"><span class="grow"></span><button class="btn plain" data-a="close">Done</button></div>';
  });
  if (c && url && !S.calStatus) fetch(url, { method: 'GET' }).then(function (r) { S.calStatus = r.ok ? 'ok' : 'bad'; }, function () { S.calStatus = 'bad'; }).then(function () { if (S.sheet) redrawSheet(); });
}
/* Invite: the owner or an admin picks the person and their access. The person who joins never picks it.
   The person is a contact first (an existing one, or a new one checked against email and phone), so there is one record. */
function inviteSheet() {
  var taken = {}; (S.acct.members || []).forEach(function (m) { var r = m.prefs && m.prefs.contact_ref; if (r) taken[r] = 1; });
  (S.acct.invites || []).forEach(function (i) { if (i.person_id) taken['ed_people:' + i.person_id] = 1; });
  var cs = allContacts().filter(function (c) { return c.t === 'ed_people' && c.status !== 'previous' && !taken[refOf(c)]; }).sort(function (x, y) { return x.name.localeCompare(y.name); });
  openSheet(function () {
    return '<h3>Invite Someone</h3><p class="lead">You choose who it is for and what they can do. The link works once, for that person only.</p><div class="fgrid">' +
      '<div class="fld full"><label for="iv_who">Who</label><select class="inp" id="iv_who"><option value="">Someone New</option>' + cs.map(function (c) { return '<option value="' + esc(c.r.id) + '">' + esc(c.name) + '</option>'; }).join('') + '</select><span class="hint">Pick a contact you already have, or add someone new below.</span></div>' +
      '<div class="fld full ivnew"><label for="iv_name">Name</label><input class="inp" id="iv_name" maxlength="120" autocomplete="off" placeholder="First and last name"></div>' +
      '<div class="fld ivnew"><label for="iv_email">Email</label><input class="inp" id="iv_email" type="email" maxlength="120" autocomplete="off" placeholder="name@example.com"></div>' +
      '<div class="fld ivnew"><label for="iv_phone">Phone</label><input class="inp" id="iv_phone" type="tel" maxlength="20" autocomplete="off" placeholder="(555) 555-0100"></div>' +
      '<div class="fld full"><label for="iv_role">Access</label><select class="inp" id="iv_role"><option value="member">Team: events, people, to-dos and equipment</option><option value="admin">Admin: everything, including money and inviting people</option></select></div>' +
      '<div class="fld full"><label class="cbx"><input type="checkbox" id="iv_board"><span>Also A Board Member</span></label><span class="hint">Adds the Board tab: meetings, votes and minutes. They get a board seat when they join.</span></div>' +
      '</div>' + sheetFoot(false, 'Create Invite');
  }, function () {
    var pid = $('#iv_who').value, role = $('#iv_role').value, board = $('#iv_board').checked, mk;
    if (pid) mk = Promise.resolve(pid);
    else {
      var v = { name: $('#iv_name').value.trim(), email: $('#iv_email').value.trim(), phone: fmtPhone($('#iv_phone').value) };
      if (!v.name) return sheetErr('Add their name, or pick a contact.');
      if (!v.email && !v.phone) return sheetErr('Add an email or a phone number, so there is only one record of them.');
      if (badContact($('#layer .sheet'))) return;
      var d = dupOf('ed_people', v);
      if (d && d.c.t === 'ed_people') { if (taken[refOf(d.c)]) return sheetErr(d.c.name + ' has the same ' + d.what + ' and already has a login or an invite.'); mk = Promise.resolve(d.c.r.id); }
      else mk = DB.save('ed_people', { org_id: org().id, name: v.name, title: '', groups: [board ? 'Board' : 'Team Member'], status: 'current', phone: v.phone, email: v.email, address: '', notes: '' }).then(function (r) { T('ed_people').push(r); return r.id; });
    }
    return mk.then(function (id) {
      return DB.rpc('ed_create_invite', { oid: org().id, p_role: role, p_person: id, p_board: board }).then(function (code) {
        var c = refContact('ed_people:' + id), inv = { code: code, org_id: org().id, role: role, board: board, person_id: id, person_name: c ? c.name : '' };
        S.acct.invites.push(inv); closeSheet(); render(); inviteDone(inv);
      });
    }).catch(function (e) { sheetErr(/ed_create_invite|schema cache|not find|p_role/i.test(String(e && e.message)) ? 'Run schema.sql again first. Invites with a role are new in this version.' : errMsg(e)); });
  });
  setTimeout(inviteSync, 0);
}
function inviteSync() { var w = $('#iv_who'); if (!w) return; [].forEach.call(document.querySelectorAll('#layer .ivnew'), function (el) { el.hidden = !!w.value; }); }
function inviteDone(i) {
  var url = inviteUrl(i.code), c = i.person_id ? refContact('ed_people:' + i.person_id) : null, first = inviteWho(i).split(' ')[0];
  var text = 'Hi ' + first + ', here is your link to join ' + org().name + ' on Table & Task. It works once and is only for you: ' + url;
  openSheet(function () {
    return '<h3>Invite Ready</h3><p class="lead">Send this link to ' + esc(inviteWho(i)) + '. They join as ' + esc(inviteLevel(i)) + '. It works once and lasts 7 days.</p><div class="urlbox">' + esc(url) + '</div>' +
      '<div class="acts invacts"><button class="btn plain" data-a="close">Done</button><span class="grow"></span>' +
      (c && c.email ? '<a class="btn plain" href="mailto:' + esc(c.email) + '?subject=' + encodeURIComponent('Your invite to ' + org().name) + '&body=' + encodeURIComponent(text) + '">Email</a>' : '') +
      (c && c.phone ? '<a class="btn plain" href="sms:' + esc(digits(c.phone)) + '?&body=' + encodeURIComponent(text) + '">Text</a>' : '') +
      '<button class="btn" data-a="copy" data-v="' + esc(url) + '">Copy Link</button></div>';
  });
}
// The login you are signed in with is one contact too. Linked once: by email or phone, else a new contact.
function linkMe() {
  var me = myMember(), p = me.prefs || {}; if (!me.user_id || !org() || p.contact_ref === 'none' || window.ED_DEMO) return;
  if (p.contact_ref && refContact(p.contact_ref)) return;
  if (linkMe.busy) return; linkMe.busy = 1;
  var em = keyEmail(me.email || (S.user && S.user.email)), ph = keyPhone(me.phone), hit = null;
  allContacts().some(function (c) { if (c.t === 'ed_people' && ((em && keyEmail(c.email) === em) || (ph && keyPhone(c.phone) === ph))) hit = c.r; return !!hit; });
  var nm = String(me.name || '').trim();
  if (!hit && nm) allContacts().some(function (c) { if (c.t === 'ed_people' && c.name.toLowerCase() === nm.toLowerCase()) hit = c.r; return !!hit; });
  var mk = hit ? Promise.resolve(hit) : (nm || em) ? DB.save('ed_people', { org_id: org().id, name: nm || em.split('@')[0], title: '', groups: ['Team Member'], status: 'current', phone: fmtPhone(me.phone || ''), email: me.email || (S.user && S.user.email) || '', address: '', notes: '' }).then(function (r) { T('ed_people').push(r); return r; }) : null;
  if (!mk) { linkMe.busy = 0; return; }
  mk.then(function (r) { var np = Object.assign({}, p, { contact_ref: 'ed_people:' + r.id }); return DB.updateMe(org().id, { prefs: np }).then(function () { me.prefs = np; linkMe.busy = 0; if (S.tab === 'settings' && !S.sheet) render(); }); }).catch(function () { linkMe.busy = 0; });
}
function inviteUrl(code) { return location.origin + location.pathname + '?join=' + code; }
