/* Table & Task: pickers, appearance, phone notifications, the Help Center and version history, search and the public pages. */
/* ================================================================ pickers */
function pick(t, team) {
  var cfg = {
    ed_people: { title: 'Add ' + (TEAMS.find(function (x) { return x[0] === team; }) || [, 'People'])[1], list: T('ed_people').filter(function (p) { return p.status === 'current' && pickFits(p, team); }), has: function (r) { return evRows('ed_event_people').some(function (a) { return a.person_id === r.id && a.team === team; }); }, sub: function (r) { return [r.title, (r.groups || []).join(', ')].filter(Boolean).join(' · '); }, newLabel: 'New Contact' },
    ed_vendors: { title: 'Add Vendor', list: T('ed_vendors'), has: function (r) { return evRows('ed_event_vendors').some(function (a) { return a.vendor_id === r.id; }); }, sub: function (r) { return [r.category, r.contact_name].filter(Boolean).join(' · '); }, newLabel: 'New Vendor' },
    ed_contacts: { title: 'Add Contact', list: T('ed_contacts'), has: function (r) { return evRows('ed_event_contacts').some(function (a) { return a.contact_id === r.id; }); }, sub: function (r) { return [r.role, r.organization].filter(Boolean).join(' · '); }, newLabel: 'New Contact' },
    ed_equipment: { title: 'Add Equipment', list: T('ed_equipment').filter(function (g) { return g.condition !== 'Retired'; }), has: function (r) { return evRows('ed_event_equipment').some(function (a) { return a.equipment_id === r.id; }); }, sub: function (r) { return [r.category, 'Own ' + num(r.quantity), r.condition !== 'Good' ? r.condition : ''].filter(Boolean).join(' · '); }, newLabel: 'New Item' }
  }[t];
  var groupHint = { leader: 'Team Member', team: 'Prayer Team', speaker: 'Speaker', worship: 'Worship', volunteer: 'Volunteer' }[team];
  var list = cfg.list.slice().sort(function (a, b) {
    var ga = t === 'ed_people' && (a.groups || []).indexOf(groupHint) >= 0 ? 0 : 1, gb = t === 'ed_people' && (b.groups || []).indexOf(groupHint) >= 0 ? 0 : 1;
    return (cfg.has(a) ? 1 : 0) - (cfg.has(b) ? 1 : 0) || ga - gb || a.name.localeCompare(b.name);
  });
  openSheet(function () {
    return '<h3>' + esc(cfg.title) + '</h3><p class="lead">' + (t === 'ed_equipment' ? 'From your equipment, under Ministry.' : 'From your contacts. ' + (t === 'ed_people' ? (PICK_ONLY[team] ? 'Showing ' + PICK_ONLY[team][1] + ' only.' : esc(groupHint) + ' contacts are listed first.') : '')) + '</p>' +
      '<label class="search block">' + IC.search + '<input type="search" placeholder="Search" data-input="pick-q" aria-label="Search" autofocus></label>' +
      (t === 'ed_people' ? '<div class="fgrid pick-only"><div class="fld"><label for="pk_role">Role At This Event</label><input class="inp" id="pk_role" list="pk_roles" placeholder="Optional"><datalist id="pk_roles">' + TITLES.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist></div></div>' : '') +
      '<div class="picklist">' + list.map(function (r) {
        var has = cfg.has(r);
        return '<label class="pickrow' + (has ? ' has' : '') + '" data-name="' + esc((r.name + ' ' + cfg.sub(r)).toLowerCase()) + '"><input type="checkbox" value="' + r.id + '"' + (has ? ' disabled checked' : '') + '>' + (t !== 'ed_equipment' ? avatar(r.name) : '') + '<span class="main"><span class="t">' + esc(r.name) + '</span><span class="s">' + esc(has ? 'Already Added' : cfg.sub(r)) + '</span></span></label>';
      }).join('') + (list.length ? '' : '<p class="muted small">' + (t === 'ed_people' && PICK_ONLY[team] ? 'No ' + PICK_ONLY[team][1] + ' in your contacts yet. Add one below, or give a contact that type under People.' : 'Nothing here yet. Add one below.') + '</p>') + '</div>' +
      '<div class="acts pickfoot"><button class="btn ghost pf-new" data-a="pick-new" data-t="' + t + '" data-id="' + esc(team || '') + '">' + IC.plus + ' ' + esc(cfg.newLabel) + '</button><button class="btn plain pf-clear" data-a="pick-clear">Clear</button><span class="grow"></span><button class="btn plain" data-a="close">Cancel</button><button class="btn pf-add" data-save data-a="sheet-save">Add</button></div>';
  }, function () {
    var root = $('#layer .sheet'), ids = $$('.picklist input:checked:not(:disabled)', root).map(function (x) { return x.value; });
    if (!ids.length) { sheetErr('Pick at least one.'); return; }
    var role = (root.querySelector('#pk_role') || {}).value || '';
    return busy(Promise.all(ids.map(function (id) { return DB.save(assignTable(t), assignRow(t, id, team, role)); })), 'Added To This Event').then(function (rows) {
      rows.forEach(function (r) { put(assignTable(t), r); }); closeSheet(); render();
    }).catch(function () {});
  });
}
// Speakers only lists speakers, Worship only the worship team, Ministry Team every team member.
var PICK_ONLY = { speaker: ['speaker', 'speakers'], worship: ['worship', 'worship team members'], team: ['team', 'team members'] };
function pickFits(p, team) {
  var k = (PICK_ONLY[team] || [])[0]; if (!k) return true;
  return k === 'worship' ? (p.groups || []).indexOf('Worship') >= 0 : personTypes(p).indexOf(k) >= 0;
}
function assignTable(t) { return { ed_people: 'ed_event_people', ed_vendors: 'ed_event_vendors', ed_contacts: 'ed_event_contacts', ed_equipment: 'ed_event_equipment' }[t]; }
function assignRow(t, id, team, role) {
  var e = S.ev.id;
  if (t === 'ed_people') { var p = byId('ed_people', id) || {}; return { event_id: e, person_id: id, team: team, role: role || (team === 'speaker' ? (p.title || 'Speaker') : team === 'worship' ? ((p.info || {}).roles || p.title || '') : p.title || ''), days: '', details: team === 'speaker' || team === 'worship' ? Object.assign(team === 'speaker' ? { status: 'Invited' } : {}, (p.info || {}).diet ? { diet: p.info.diet } : {}, (p.info || {}).travel_with ? { party: p.info.travel_with } : {}) : {}, amount: team === 'speaker' ? num((p.info || {}).fee) : 0, pay_status: 'Not Paid', payer: '', due_on: null, notes: '' }; }
  if (t === 'ed_vendors') return { event_id: e, vendor_id: id, service: '', status: 'Quoted', arrival: '', cost: 0, paid: 0, pay_status: 'Not Paid', payer: '', due_on: null, notes: '' };
  if (t === 'ed_contacts') { var c = byId('ed_contacts', id) || {}; return { event_id: e, contact_id: id, role: c.role || '', notes: '' }; }
  return { event_id: e, equipment_id: id, quantity: 1, loaded: false, returned: false, notes: '' };
}
function assignTop(dirTable, id) {
  return function () {
    var r = byId(dirTable, id) || {};
    return '<div class="sheethead">' + (dirTable !== 'ed_equipment' ? avatar(r.name) : '') + '<div><b>' + esc(r.name) + '</b><div class="small muted">' + esc(r.title || r.category || r.role || '') + '</div></div><button class="link" data-a="dir-edit" data-t="' + dirTable + '" data-id="' + id + '">' + (dirTable === 'ed_equipment' ? 'Edit Equipment' : 'Edit In People') + '</button></div>' + actions(r);
  };
}
function editAssign(t, a) {
  var cfg = {
    ed_event_people: [F_ASSIGN.person(a.team), 'ed_people', a.person_id, 'Remove from this event?'],
    ed_event_vendors: [F_ASSIGN.vendor, 'ed_vendors', a.vendor_id, 'Remove this vendor from the event?'],
    ed_event_contacts: [F_ASSIGN.contact, 'ed_contacts', a.contact_id, 'Remove this contact from the event?'],
    ed_event_equipment: [F_ASSIGN.equipment, 'ed_equipment', a.equipment_id, 'Take this off the equipment list?']
  }[t];
  var src = byId(cfg[1], cfg[2]) || {}, team = t === 'ed_event_people' ? (TEAMS.find(function (x) { return x[0] === a.team; }) || [, 'Team'])[1] : '';
  editRow(t, a, cfg[0], { title: { ed_event_people: team, ed_event_vendors: 'Vendor For This Event', ed_event_contacts: 'Contact For This Event', ed_event_equipment: 'Equipment For This Event' }[t] || 'This Event', top: assignTop(cfg[1], cfg[2]), required: cfg[0][0].k, view: t !== 'ed_event_equipment', delMsg: cfg[3], prep: function (v) {
    if (t === 'ed_event_vendors' && v.pay_status === 'Paid In Full') v.paid = v.cost;
    if (t === 'ed_event_equipment') { v.quantity = Math.max(1, v.quantity || 1); }
    return v;
  } });
  // the team of a person can change; the required check uses the first field
}

/* ================================================================ appearance: light, dark, or match the phone
   index.html sets data-theme before the page draws, so there is no white flash. Light is the default. */
function themePref() { var t = lget('ed.theme'); return t === 'dark' || t === 'auto' ? t : 'light'; }
function applyTheme() { var t = themePref(); if (t === 'light') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t); themeBar(); }
// The browser's own top bar matches the white (or dark) banner.
function themeBar() { try { var m = document.querySelector('meta[name="theme-color"]'), c = getComputedStyle(document.documentElement).getPropertyValue('--card').trim(); if (m && c) m.setAttribute('content', c); } catch (e) {} }
themeBar(); try { matchMedia('(prefers-color-scheme:dark)').addEventListener('change', themeBar); } catch (e) {}
function lookSection() {
  var cur = themePref();
  return secHead('Appearance') + '<div class="card"><h3>Theme</h3><p class="small muted">Dark is easier on the eyes at night services and in dim rooms. Automatic follows your phone’s own light or dark setting.</p>' +
    '<div class="seg-tabs looktabs" role="tablist" aria-label="Theme">' + [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Automatic']].map(function (x) { return '<button type="button" role="tab" data-a="theme" data-v="' + x[0] + '" aria-selected="' + (cur === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    '<p class="small muted">This is saved on this ' + (isPhoneish() ? 'phone' : 'device') + ' only.</p></div>';
}
/* The Home Screen card: phones in the browser get a nudge to add the app (Android can install in one tap). */
function installCardOn() { return isPhoneish() && !isStandalone() && !S.pubMode && lget('ed.install.hide') !== '1'; }
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); S.bip = e; });
window.addEventListener('appinstalled', function () { S.bip = null; lset('ed.install.hide', '1'); render(); });
/* ================================================================ phone notifications (Web Push)
   Each phone turns them on for itself in Settings > Notifications. The ed-notify function on Supabase sends
   the same notices as the emails and texts (new sign-ups and cards, tasks due, events coming up) as pop-ups. */
var PUSH = { state: '' };
function pushReady() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)); }
function isStandalone() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
function pushOnHere() { return pushReady() && Notification.permission === 'granted' && lget('ed.push.ep') && lget('ed.push.off') !== '1'; }
function b64uBytes(s) { var p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), out = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) out[i] = b.charCodeAt(i); return out; }
function pushCard() {
  var on = pushOnHere(), denied = pushReady() && Notification.permission === 'denied', iosFirst = isIOS() && !isStandalone();
  var body;
  if (DB.mode === 'demo') body = '<p class="small muted">Phone notifications work once you sign in to your own ministry. The demo can’t send them.</p>';
  else if (iosFirst) body = '<p class="small muted">On iPhone, notifications only work from the Home Screen app.</p><ol class="steps small"><li>In Safari, tap the Share button (the square with the arrow).</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open Table & Task from your Home Screen and come back here.</li></ol>';
  else if (!pushReady()) body = '<p class="small muted">This browser can’t show notifications. Try Chrome, Edge or Safari, or the Home Screen app.</p>';
  else if (on) body = '<div class="nstat on">' + IC.check + '<span><b>On for this ' + (isPhoneish() ? 'phone' : 'device') + '.</b> You’ll get a pop-up for the same notices you chose below.</span></div><div class="btnrow"><button class="btn sm ghost" data-a="notify-test">Send Me A Test</button><button class="btn sm plain" data-a="push-off">Turn Off</button></div>';
  else if (denied) body = '<p class="small muted">Notifications are blocked for Table & Task. Turn them on in your ' + (isIOS() ? 'iPhone’s Settings, under Notifications' : 'browser’s site settings') + ', then come back and tap Turn On.</p><div class="btnrow"><button class="btn sm" data-a="push-on">Turn On</button></div>';
  else body = '<p class="small muted">Get a pop-up on this ' + (isPhoneish() ? 'phone' : 'device') + ' for new sign-ups and connection cards, tasks due and events coming up, the same notices you choose below.</p><div class="btnrow"><button class="btn sm" data-a="push-on">Turn On</button></div>';
  return secHead('Notifications') + '<div class="card pushcard"><h3>' + IC.bell + ' Phone Notifications</h3>' + body + (PUSH.state ? '<p class="small ' + (PUSH.bad ? 'danger' : 'muted') + '">' + esc(PUSH.state) + '</p>' : '') + '</div>';
}
function isPhoneish() { return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent); }
function pushOn() {
  PUSH.state = ''; PUSH.bad = false;
  if (!pushReady()) { toast(isIOS() ? 'Add the app to your Home Screen first, then open it from there.' : 'This browser can’t show notifications.'); return; }
  var done = function (msg, bad) { PUSH.state = msg; PUSH.bad = !!bad; render(); };
  Notification.requestPermission().then(function (perm) {
    if (perm !== 'granted') return done('Notifications weren’t allowed. You can allow them in your phone’s Settings, then tap Turn On again.', true);
    return DB.notify('pushkey').then(function (r) {
      if (!r || !r.key) throw new Error('Phone notifications aren’t set up on the server yet. The account owner can follow the setup steps in the Help Center (Settings, Team And Backups).');
      return navigator.serviceWorker.ready.then(function (reg) {
        return reg.pushManager.getSubscription().then(function (old) {
          // a key change (new server keys) needs a fresh subscription
          if (old && old.options && old.options.applicationServerKey) { var a = new Uint8Array(old.options.applicationServerKey), b = b64uBytes(r.key); if (a.length !== b.length || a.some(function (x, i) { return x !== b[i]; })) return old.unsubscribe().then(function () { return null; }); }
          return old;
        }).then(function (old) { return old || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uBytes(r.key) }); });
      });
    }).then(function (sub) {
      var prev = lget('ed.push.ep'), j = sub.toJSON();
      return (prev && prev !== sub.endpoint ? DB.pushDrop(prev).catch(function () {}) : Promise.resolve()).then(function () {
        return DB.pushSave({ endpoint: sub.endpoint, user_id: S.user.id, org_id: org().id, sub: { endpoint: j.endpoint, keys: j.keys }, ua: navigator.userAgent.slice(0, 200), updated_at: new Date().toISOString() });
      }).then(function () { lset('ed.push.ep', sub.endpoint); lset('ed.push.off', ''); done('Done. Sending a test now; it should pop up in a few seconds.'); return DB.notify('test').catch(function () {}); });
    });
  }).catch(function (e) { done(errMsg(e), true); });
}
function pushOff() {
  var ep = lget('ed.push.ep'); lset('ed.push.off', '1'); lset('ed.push.ep', '');
  var stop = navigator.serviceWorker ? navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (s) { return s && s.unsubscribe(); }) : Promise.resolve();
  Promise.all([ep ? DB.pushDrop(ep) : null, stop]).catch(function () {}).then(function () { PUSH.state = 'Notifications are off for this ' + (isPhoneish() ? 'phone' : 'device') + '.'; PUSH.bad = false; render(); });
}
// The app icon shows how many of your tasks are open (on phones and computers that support badges).
function setBadge() {
  if (!('setAppBadge' in navigator) || !S.acct || S.pubMode) return;
  try { var n = stuffFor(myRefs(), myNames()).tasks.filter(function (x) { return !x.t.done; }).length; (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(function () {}); } catch (e) {}
}

/* ================================================================ help center, app version, pull down to refresh */
// The version number matches the cache name in sw.js; raise both together with each release.
// The build number counts up by one each release and matches the cache name in sw.js. People see it as 7.9, 8.0, 8.1.
var APP_BUILD = 122, APP_VER = 'Version ' + verNum(APP_BUILD);
function verNum(n) { return (n / 10).toFixed(1); }
document.addEventListener('input', function (e) { var t = e.target; if (t && t.getAttribute && t.getAttribute('data-dt')) { if (t.value) t.removeAttribute('data-empty'); else t.setAttribute('data-empty', '1'); } }, true);
var CHANGES = [
  ['2027-01-01', ['Schedule and Agenda are one tab now. Under Plan, tap Schedule, pick a day, and see what is happening that day with its agenda right below', 'The Home tab is titled Home, like every other tab', 'The Help Center opens with a search box. Type what you need help with and it looks inside every step of every guide, not just the titles', 'New guides: Designed Emails, Testimonies and Check-In At The Door', 'Testimonies: a public page where people share what God did, with their name or anonymously, and say whether it may be shared. Find it under Contacts, Guests, Testimonies. Run schema.sql again first', 'Approve a testimony, then tick it in any email to include it. An email button or QR code can also open the testimony page', 'Fixed: adding a photo to an email could be refused by the database. Run schema.sql again to apply the fix', 'The app no longer zooms: not by pinching, not by double tapping, and not when you tap into a box to type', 'Six designed email layouts: Spotlight, Bold Blocks, Fresh Frame, Editorial, Clean Announcement and Gallery. Each has its own colors, which you can change under Look', 'A designed layout tells you how many photos it needs, crops each one to fit its place, and draws the color blocks and frames around them', 'Designed layouts have sections you title and fill in yourself. Clear a box to leave that piece out', 'When an email has two buttons, they now sit left and right, each with its own QR code under it', 'A new email design, Build Your Own: tick the parts you want, put them in your own order, and choose how the top looks', 'Build Your Own takes up to six photos and arranges them as one collage, four ways: an even grid, one large with the rest below, one large with the rest beside, or one per row', 'Five new email designs: Save The Date, Volunteer Call, Event Week, You’re Registered and Ministry Update, for ten in all', 'Every email has a Look: show or hide your logo, pick a heading font, a fill color and a text color. Words on the fill turn light or dark on their own, and a text color too light to read is stopped before sending', 'Emails can carry a second button and a QR code for each button, such as RSVP and volunteer sign-up side by side', 'RSVP now asks Will You Be There: Yes, Maybe or No. Guests shows Coming, Maybe and Not Coming, and only a Yes holds a seat. Needs the newest schema.sql', 'Front door check-in: type a name or phone number, confirm how many came, and tap Check In', 'Add Walk-Up checks in someone who is not on the list, with a box for whether they want to hear about future events, and puts them on one contact', 'One record per person: a sign-up, RSVP or connection card is attached to the contact with the same phone or email, and a new contact is made only when there is none. Needs the newest schema.sql', 'Consent to contact on every contact: Okay To Email and Okay To Text, each Agreed, Not Asked Yet or Declined, with the date and how it was given', 'Sending an email counts who has not been asked yet and leaves out anyone who declined or unsubscribed', 'Merge two contacts that share a phone or email into one, keeping their events, tasks and sign-ups', 'People opens with three tiles you can tap: All Contacts, Volunteers and Okay To Contact', 'The contact type filter on People shows just the type names, without counts', 'New look at the top: a white banner holds the logo, page name, add, search and settings, with a red band below it that runs behind the first tiles', 'Invites now carry the access you choose: the owner or an admin picks the person, Admin or Team, and whether they are a board member, and the link works once for that person. Needs the newest schema.sql', 'One record per person: every login is tied to its contact in People, matched by email or phone, so Team And Access and People show the same name, email and phone', 'Phone numbers are saved as (555) 555-0100 everywhere, and an email that is not a real address is refused', 'Subscription has an Upgrade button on Free and a Cancel Subscription button on the Ministry plan, with one confirmation that says what changes', 'Leave This Ministry and Delete My Account moved onto their own page that explains each one and asks you to confirm', 'Settings lists Profile first, and Update App now lives inside Version History', 'The app opens much faster: it shows the copy saved on your device right away and brings in anything new behind it']],
  ['2026-12-31', ['Policies And Bylaws: Import From File brings in a Word, PDF or text document, and keeps the original file for the owner and board to open', 'Board minutes are signed in the app: pick your name, confirm the date and tap Sign And Lock. The signature shows on the minutes and the PDF, so nobody prints and signs with a pen', 'Ministry has fewer tabs: the To-Do list moved to Home, My Stuff, under Ministry To-Dos, where you can add, check off and see everyone’s to-dos', 'Help Center has See It In Action, a one-minute video of what the app does', 'Board meetings: Minutes, Share Minutes and Share Agenda sit in one row at the same size']],
  ['2026-12-29', ['Help Center pictures were retaken so they match the app as it looks now, and the browser tab reads Table & Task: Event Planner', 'Settings has a Subscription page that shows the Free and Ministry plans side by side. Everything stays free during testing', 'Privacy Policy and Terms are linked from the sign-up screen and the bottom of Settings', 'Money is for the owner and admins: team logins no longer see giving, budget or an event’s Money area, and only the owner or an admin can delete an event. Needs the newest schema.sql', 'Delete My Account in Settings, and Restore From A Backup for the owner', 'The Back button and the Android back gesture now step out one level (close a form, then the event, then back to Home) instead of leaving the app', 'If someone else changed a record while you had it open, the app shows their version instead of overwriting it', 'Money boxes now refuse anything that isn’t an amount, and round to cents', 'Dark mode: red text is lighter and easier to read. Long amounts shrink to fit their tile. A phone held sideways keeps more room for the page', 'Public sign-ups are limited to 60 a minute per event, like connection cards', 'Table & Task now lives at app.tableandtask.com, and the website is tableandtask.com', 'Table & Task has a new web address. Links inside the app now point to it']],
  ['2026-12-28', ['Moed Ready is now Table & Task. Same app, same data, new name', 'On a computer, every tab and sub-tab is now listed in the left sidebar: Home, Ministry, and each part of an event', 'The Quick Tour video now lives on the Moed Ready website instead of the Help Center', 'The sample ministry in the demo and the Help Center pictures uses made-up names and places only', 'Every picture in the Help Center is new and shows the app as it looks today', 'The sign-in page is simpler: the name, one line on what it is for, and the Scripture behind the name', 'The app has a new address that matches its name. The old link no longer works, so add it to your Home Screen again from the new one', 'The app is now called Moed Ready. Moed is the Hebrew word for an appointed gathering. Your data and sign-in are the same', 'The table in the middle of the app icon is bigger, so it reads as a table with seats around it']],
  ['2026-12-27', ['Settings has Policies And Bylaws: start bylaws or a policy from an outline and keep them in one place', 'Board Meeting Rules from your bylaws (quorum, notice, meetings a year) now fill in new board meetings and show on the Board page', 'Tick boxes in forms are all one size, with a long name shortened to fit on one line', 'Scheduling a board meeting: Chairman and Secretary are dropdowns of your board members, filled in from their titles', 'Schedule A Board Meeting: Date and Time sit side by side, Kind is now Meeting Type, and the buttons at the bottom have room on iPhone', 'Empty date and time boxes say Choose a date or Choose a time', 'A new board meeting is named for its month and year, like January 2027 Board Meeting', 'On iPhone, pop-up pages start a little lower so the title is clear of the blur at the top', 'Ministry has a Giving page: your online giving link with a QR code, and every offering in one list', 'Record an offering for an event or for the ministry itself, from the plus on the Giving page', 'Team And Access and Back Up Your Data are now for the owner and admins only. Board members see everything else', 'Tent & Table is now Gather & Govern, with a new icon: a table with seats around it. Your data and sign-in are the same', 'Settings is laid out in clear groups: Ministry, Profile, Help, App and Account, with Update App right on the first page', 'Version numbers now read like 7.9, and Version History shows which versions each set of changes came in', 'Ministry has a To-Do list for work that isn’t part of an event. Assign a to-do and it shows in that person’s My Stuff', 'Inside an event, the white plus at the top adds to whatever page you are on', 'Each board agenda item shows its notes as bullet points, with a box to add one. General Notes has its own section', 'Board recordings keep the audio and your notes. The typed-out words are turned off', 'The Prayer Team contact type is now Prayer', 'Two contacts can no longer share a phone number or an email. Saving one that matches tells you who already has it', 'People flags contacts that already share a phone or email, with Duplicates in the type list', 'Giving a contact the Board type puts them on the Board page right away, and taking it off removes them', 'Contact types are one simple list: Board, Team, Worship, Prayer Team, Speaker, Guest, Volunteer, Vendor and Other', 'Board, Team, Worship and Prayer Team contacts have a Title and a Roles field, like Worship Director with keys and vocals', 'The contact type Team Member is now just Team', 'Board follow-ups with your name on them show in My Stuff, and board meetings in the next 7 days show on Home under This Week', 'The white plus at the top right is on every tab. It adds what belongs to the page you are on: an event, a contact, a budget line, equipment, a board meeting or an agenda item', 'The plus, search and settings buttons are a little bigger', 'Duplicate board members are folded into one when a hand-typed name matches a contact. A hand-typed entry also has Same Person As to link it yourself', 'A board meeting takes a full address, shown on the meeting with Open In Maps', 'The meeting screen lists follow-ups still open from earlier meetings', 'Recording a vote checks the agenda item off, and Adjourn tells you what is still unchecked', 'The Board page warns you when the database needs schema.sql run again', 'Four tabs now: Home, Events, People and Ministry', 'My Stuff is inside Home. Tap My Stuff at the top of Home', 'People is your contacts. Budget, Equipment and Board moved under Ministry', 'Board agenda items have a red checkbox. Ticking one crosses it out and stamps the time; unticking clears it', 'Adjourning a meeting opens a short wrap-up: how it went and a quick summary for the top of the minutes', 'A new meeting shows last meeting’s minutes to review. A yes vote locks them and offers the PDF', 'Start Meeting asks for recording consent first, and roll call can be taken out loud once it is recording', 'On iPhone, the strip behind the clock and battery is red, so the banner runs to the top of the screen', 'On iPhone, the top of every screen now sits lower so the title and buttons are clear of the blurred band', 'Board members now come from your Directory. On the Board tab, tap Choose and tick your directors, or set a contact’s type to Board', 'A contact marked Board shows on the Board tab on its own, with the name kept in step', 'Scheduling a meeting lists every board member, already ticked, so you only untick who can’t come']],
  ['2026-12-26', ['Import Audio on a board meeting brings in a recording made elsewhere, even an hour long, and types out its words', 'Enter a past board meeting: pick a past date, then set its start and end times and who was there by hand', 'Start Meeting stamps the date and time, asks who made it, and starts the recording in one step', 'Each agenda item has a purpose, a description and a switch for whether a decision is needed. The motion and votes show only when it is', 'Share Agenda makes a PDF to send before the meeting. Follow-ups with a person and a date show on the Board tab until they’re done', 'Board recordings now type out the words with a free speech tool that runs on your own phone or computer, the same one Round Reel uses. Nothing is sent anywhere and nothing is paid for', 'A recording with no words has a Type Out The Words button', 'Share PDF on board minutes makes a file with your logo at the top left', 'Board: a new tab for board members only, with meetings, attendance, motions, votes and minutes. The account owner lists the board members there', 'Schedule a board meeting and it starts with a standard agenda. Mark who is here and the app checks for a quorum', 'Record each director’s vote as Yes, No, Abstain or Recused, or tap Everyone Voted Yes', 'Record the meeting, type notes while it records, then listen back and read the words', 'Approving the last meeting’s minutes at the next meeting locks them', 'Illinois Board Meeting Basics: a plain summary of what the law asks of a not-for-profit board']],
  ['2026-12-20', ['On iPhone, the top of each screen starts a little lower so the title and buttons are no longer blurred', 'Every form and pop-up has an X at the top right, and closes with Done, Cancel or Save at the bottom', 'Every Delete asks first, with Cancel on the left and Delete on the right. Sliding a row left on a phone still deletes with Undo', 'A stray tap outside a half-filled form no longer throws away what you typed', 'Messages like Saved show at the top while a form is open, so they never cover its buttons']],
  ['2026-12-15', ['Dark mode: Settings, Appearance. Pick Light, Dark or Automatic', 'Deleting a task, sign-up or other row shows Undo for a few seconds instead of asking first', 'On a phone, slide a row to the left to delete it', 'Home shows how to add the app to your Home Screen, if you haven’t yet', 'Phone notifications: turn them on in Settings, Notifications, and get a pop-up for new sign-ups and cards, tasks due and events coming up', 'The app icon shows how many of your tasks are still open', 'Pull down to update now shows the Moed Ready logo with Updating and three dots, and so does Update App']],
  ['2026-12-12', ['Search at the top right of every screen finds events, contacts, vendors, equipment, tasks, agenda, schedule, sign-ups, connection cards, prayer and set lists. On a computer, press Ctrl+K or / to open it', 'Settings is a short menu now, with each part on its own page. On a computer the menu stays on the left', 'Help Center: step-by-step guides with pictures for every part of the app, with its own search', 'App Version page with Update App and this list of changes', 'Pull down from the top of the Home Screen app to refresh', 'A reminder on Home when the ministry hasn’t been backed up in a month']],
  ['2026-11-26', ['Each day of a multi-day event has its own agenda, with Copy Day 1’s Agenda for the next night', 'Adding Speakers lists only speakers, Worship Team only the worship team, and Ministry Team every team member']],
  ['2026-11-25', ['Sign in screen: Create Account and Sign In side by side, Show Password, and your phone can save the login', 'A desktop layout: a sidebar, cards side by side, and forms in a panel on the right', 'Cards and tiles never touch or overlap']]];
var CHG_VERS = { '2027-01-01': [109, 122], '2026-12-31': [106, 108], '2026-12-29': [100, 105], '2026-12-28': [85, 99], '2026-12-27': [67, 84], '2026-12-26': [64, 66] }; // first and last build that went out on a date, where known. Add a row with each new date.
function versionSection() {
  var v = S.verCheck || {};
  return secHead('This Version') + '<div class="card vercard"><div class="sheethead"><span class="avatar ic tone-red">' + IC.check + '</span><div><h3>' + esc(APP_VER) + '</h3><p class="lead">Table & Task</p></div></div><p class="small muted">' +
    (v.busy ? 'Checking for a newer version…' : v.newer ? '<b>A newer version is ready.</b> Tap Update App.' : v.done ? 'You have the newest version.' : 'Tap Update App to get the newest version.') + '</p>' +
    '<div class="btnrow"><button class="btn sm" data-a="update-app">Update App</button><button class="btn sm ghost" data-a="check-ver">Check For Updates</button></div>' +
    '<p class="small muted">In the Home Screen app you can also pull down from the top of any page to refresh.</p></div>' +
    secHead('Version History') + CHANGES.slice(0, S.verAll ? 99 : 2).map(function (c) { var vn = CHG_VERS[c[0]], lab = vn ? (vn[0] === vn[1] ? 'Version ' + verNum(vn[0]) : 'Versions ' + verNum(vn[0]) + ' to ' + verNum(vn[1])) : '';
      return '<div class="card chg"><h3>' + esc(lab || fmtDay(c[0], { month: 'long', day: 'numeric', year: 'numeric' })) + '</h3>' + (lab ? '<p class="small muted chgd">' + esc(fmtDay(c[0], { month: 'long', day: 'numeric', year: 'numeric' })) + '</p>' : '') + '<ul>' + c[1].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; }).join('') + (!S.verAll && CHANGES.length > 2 ? '<div class="btnrow"><button class="btn sm plain" data-a="ver-all">Show Older Versions</button></div>' : '');
}
function checkVer() {
  S.verCheck = { busy: true }; render();
  fetch('sw.js?check=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
    var n = +((/tent-table-v(\d+)/.exec(t) || [])[1] || 0), mine = APP_BUILD;
    S.verCheck = { done: true, newer: n > mine }; render();
  }).catch(function () { S.verCheck = null; render(); toast('Couldn’t check right now. Try again when you have a signal.'); });
}
// The updating banner: the app logo with "Updating" and three dots, the same for pull down and the Update App button.
var PTR = null;
function ptrShow(d, state) {
  if (!PTR) { PTR = document.createElement('div'); PTR.className = 'ptr'; PTR.setAttribute('role', 'status'); PTR.innerHTML = '<img src="icon-192.png" alt="" width="28" height="28"><span class="ptrt"></span><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>'; document.body.appendChild(PTR); }
  PTR.querySelector('.ptrt').textContent = state === 'go' ? 'Updating' : state === 'ready' ? 'Let go to update' : 'Pull to update';
  PTR.classList.toggle('go', state === 'go'); PTR.classList.toggle('ready', state === 'ready');
  PTR.style.transform = 'translate(-50%,' + (Math.min(d, 70) - 60) + 'px)'; PTR.style.opacity = Math.min(1, d / 50);
}
function ptrHide() { if (PTR) { PTR.parentNode.removeChild(PTR); PTR = null; } }
function updateApp() {
  if (navigator.onLine === false) { ptrHide(); toast('No connection. Try again when you have a signal.'); return; }
  ptrShow(70, 'go');
  var reg = navigator.serviceWorker && navigator.serviceWorker.getRegistration ? navigator.serviceWorker.getRegistration() : Promise.resolve(null);
  var min = new Promise(function (ok) { setTimeout(ok, 900); }); // long enough to read
  // The app opens from the copy on this device, so wait for a new version to finish installing before reloading into it.
  var ready = reg.then(function (r) { return r && r.update().then(function () {
    var w = r.installing || r.waiting; if (!w) return;
    return new Promise(function (ok) { var done = function () { if (w.state === 'activated' || w.state === 'redundant') ok(); }; w.addEventListener('statechange', done); done(); });
  }); }).catch(function () {});
  Promise.all([min, Promise.race([ready, new Promise(function (ok) { setTimeout(ok, 20000); })])]).then(function () { location.reload(); });
}
// Pull down from the top of the page to update: only in the Home Screen app, since the browser already does this itself.
(function pullToRefresh() {
  var standalone = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  if (!standalone || !('ontouchstart' in window)) return;
  var y0 = null, pull = 0;
  document.addEventListener('touchstart', function (e) { y0 = window.scrollY <= 0 && !S.sheet && !(e.target.closest && e.target.closest('input,textarea,select,.scrim')) ? e.touches[0].clientY : null; pull = 0; }, { passive: true });
  document.addEventListener('touchmove', function (e) { if (y0 === null) return; pull = (e.touches[0].clientY - y0) * 0.5; if (pull > 5 && window.scrollY <= 0) ptrShow(pull, pull > 80 ? 'ready' : 'pull'); else ptrHide(); }, { passive: true });
  document.addEventListener('touchend', function () { if (y0 === null) return; y0 = null; if (pull > 80) updateApp(); else ptrHide(); }, { passive: true });
})();
// Help Center: how-to guides with pictures. The words and pictures load the first time it opens, from help/, so the app stays small.
function helpLoad(then) {
  if (window.ED_HELP) return then();
  if (S.helpLoading) return; S.helpLoading = true;
  var sc = document.createElement('script'); sc.src = 'help/guides.js?v=' + encodeURIComponent(APP_VER);
  sc.onload = function () { S.helpLoading = false; then(); };
  sc.onerror = function () { S.helpLoading = false; sc.parentNode.removeChild(sc); toast('Couldn’t load the guides. Check the connection and try again.'); };
  document.head.appendChild(sc);
}
function helpRow(k, g) { return '<button class="row helprow" data-a="help-guide" data-id="' + k + '" data-name="' + esc((g.t + ' ' + g.s + ' ' + (g.keys || '')).toLowerCase()) + '"><span class="avatar ic tone-red">' + (IC[g.ic] || IC.book) + '</span><div class="main"><div class="t">' + esc(g.t) + '</div><div class="s">' + esc(g.s) + '</div></div><span class="chev">' + IC.chev + '</span></button>'; }
function helpSection() {
  if (!window.ED_HELP) { setTimeout(function () { helpLoad(function () { if (S.tab === 'settings' && S.setSec === 'help') render(); }); }, 0); return secHead('Help Center') + '<div class="card"><p class="muted">Loading the guides…</p></div>'; }
  var H = window.ED_HELP;
  return secHead('Help Center') + '<label class="search block helpsearch">' + IC.search + '<input type="search" placeholder="What do you need help with?" data-input="help-q" aria-label="Search the Help Center" autocomplete="off" value="' + esc(S.helpQ || '') + '"></label><div class="helpres" id="helpres">' + helpResults(S.helpQ || '') + '</div><div class="helpall"' + (S.helpQ ? ' hidden' : '') + '><p class="small muted helpintro">Step-by-step guides with pictures. New here? Start with <button class="link inline" data-a="help-guide" data-id="first">Plan Your First Event</button>.</p>' +
    '<div class="list helptour"><button class="row" data-a="tour"><span class="avatar ic tone-red"><svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg></span><div class="main"><div class="t">See It In Action</div><div class="s">A one-minute look at what the app does. No sound.</div></div><span class="chev">' + IC.chev + '</span></button></div>' +
    H.groups.map(function (g) { return '<div class="helpgrp"><h4 class="setgh">' + esc(g.t) + '</h4><div class="list">' + g.ids.filter(function (k) { return H.guides[k]; }).map(function (k) { return helpRow(k, H.guides[k]); }).join('') + '</div></div>'; }).join('') +
    '</div>';
}
// Search across every guide: its title, its summary, and the words inside each step and tip.
function helpResults(q) {
  var H = window.ED_HELP, ws = String(q || '').toLowerCase().split(/\s+/).filter(Boolean); if (!H || !ws.length) return '';
  var plain = function (x) { return String(x || '').replace(/<[^>]+>/g, ''); }, has = function (t) { t = t.toLowerCase(); return ws.every(function (w) { return t.indexOf(w) >= 0; }); };
  var out = [];
  Object.keys(H.guides).forEach(function (k) {
    var g = H.guides[k], head = g.t + ' ' + g.s + ' ' + (g.keys || ''), hit = null, score = 0;
    if (has(g.t)) score = 3; else if (has(head)) score = 2;
    (g.steps || []).some(function (st) { if (has(st[0] + ' ' + plain(st[1]))) { hit = [st[0], plain(st[1])]; return true; } return false; });
    if (!hit) (g.tips || []).some(function (tp) { if (has(plain(tp))) { hit = ['Tip', plain(tp)]; return true; } return false; });
    if (!score && hit) score = 1;
    if (!score && has(head + ' ' + plain(g.intro) + ' ' + (g.steps || []).map(function (st) { return st[0] + ' ' + plain(st[1]); }).join(' '))) score = 0.5;
    if (score) out.push({ k: k, g: g, hit: hit, score: score });
  });
  out.sort(function (a, b) { return b.score - a.score; });
  if (!out.length) return '<p class="small muted">Nothing matches that. Try one shorter word, like photo, RSVP or invite.</p>';
  return '<p class="small muted helpcount">' + plural(out.length, 'guide') + ' found</p><div class="list">' + out.map(function (r) {
    var sub = r.hit ? '<b>' + esc(r.hit[0]) + ':</b> ' + esc(r.hit[1].length > 110 ? r.hit[1].slice(0, 110).trim() + '…' : r.hit[1]) : esc(r.g.s);
    return '<button class="row helprow" data-a="help-guide" data-id="' + r.k + '"><span class="avatar ic tone-red">' + (IC[r.g.ic] || IC.book) + '</span><div class="main"><div class="t">' + esc(r.g.t) + '</div><div class="s">' + sub + '</div></div><span class="chev">' + IC.chev + '</span></button>'; }).join('') + '</div>';
}
// The one-minute silent loop from the website. It streams from tableandtask.com, so it needs a connection.
var TOUR_SRC = 'https://tableandtask.com/loop.mp4', TOUR_POSTER = 'https://tableandtask.com/loop-poster.jpg';
function helpTour() {
  openSheet(function () {
    return '<h3>See It In Action</h3><p class="lead">A one-minute look at the big pieces: the heart of the event, tasks, contacts, volunteers, QR codes, email, texts and prayer. It has no sound and repeats.</p>' +
      '<div class="tourvid"><video src="' + TOUR_SRC + '" poster="' + TOUR_POSTER + '" autoplay muted loop playsinline controls preload="metadata"></video></div>' +
      (navigator.onLine === false ? '<p class="small muted">You are offline, so the video cannot load right now.</p>' : '') +
      '<div class="actions"><button class="btn plain" data-a="close">Done</button></div>';
  });
}
function helpGuide(k) {
  var H = window.ED_HELP, g = H && H.guides[k]; if (!g) return;
  openSheet(function () {
    return '<h3>' + esc(g.t) + '</h3><p class="lead">' + esc(g.intro || g.s) + '</p>' +
      '<ol class="hsteps">' + g.steps.map(function (st) {
        return '<li><b>' + esc(st[0]) + '</b><p>' + st[1] + '</p>' + (st[2] ? '<img class="hshot" src="help/img/' + esc(st[2]) + '.webp" alt="' + esc(st[0]) + '" loading="lazy">' : '') + '</li>';
      }).join('') + '</ol>' +
      ((g.tips || []).length ? '<div class="card tip"><b>Tips</b><ul>' + g.tips.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>' : '') +
      ((g.see || []).filter(function (x) { return H.guides[x]; }).length ? '<h4 class="setgh">Related Guides</h4><div class="list">' + g.see.filter(function (x) { return H.guides[x]; }).map(function (x) { return helpRow(x, H.guides[x]); }).join('') + '</div>' : '') +
      '<div class="acts"><span class="grow"></span><button class="btn" data-a="close">Done</button></div>';
  }, null, { cls: 'helpsheet' });
  var sh = $('#layer .sheet'); if (sh) sh.scrollTop = 0;
}

/* ================================================================ search (the magnifying glass at the top right of every screen)
   One box finds anything in the ministry: events, contacts, vendors, equipment, and inside events the tasks, agenda,
   schedule, sign-ups, connection cards, prayer and set lists. Tapping a result opens it right where it lives. */
var SRCH_GROUPS = [['event', 'Events'], ['person', 'Contacts'], ['vendor', 'Vendors'], ['contact', 'Other Contacts'], ['equip', 'Equipment'], ['task', 'Tasks'], ['agenda', 'Agenda'], ['sched', 'Schedule'], ['signup', 'Sign-Ups And RSVPs'], ['card', 'Connection Cards'], ['prayer', 'Prayer'], ['setlist', 'Set Lists']];
function srchIndex() {
  var out = [], evs = {};
  T('ed_events').forEach(function (e) { evs[e.id] = e; });
  function add(k, r, title, sub, hay, extra) { out.push(Object.assign({ k: k, id: r.id, title: title || '', sub: sub || '', hay: (title + ' ' + hay.filter(Boolean).join(' ')).toLowerCase(), digits: hay.concat(title).join(' ').replace(/\D/g, '') }, extra || {})); }
  T('ed_events').forEach(function (e) { add('event', e, e.title, [fmtRange(e.starts_on, e.ends_on), e.place].filter(Boolean).join(' · '), [e.place, e.address, e.theme, e.time_label, e.about]); });
  T('ed_people').forEach(function (p) { add('person', p, p.name, [ctypeOne(personTypes(p)[0]), p.title, p.status === 'previous' ? 'Previous' : '', prettyPhone(p.phone) || p.email].filter(Boolean).join(' · '), [p.phone, p.email, p.title, (p.groups || []).join(' '), p.address, p.notes]); });
  T('ed_vendors').forEach(function (v) { add('vendor', v, v.name, [v.category, v.contact_name, prettyPhone(v.phone)].filter(Boolean).join(' · '), [v.category, v.contact_name, v.phone, v.email, v.notes]); });
  T('ed_contacts').forEach(function (c) { add('contact', c, c.name, [c.role, c.organization, prettyPhone(c.phone)].filter(Boolean).join(' · '), [c.role, c.organization, c.phone, c.email, c.notes]); });
  T('ed_equipment').forEach(function (g) { add('equip', g, g.name, [g.category, g.location ? 'Stored At ' + g.location : '', 'Own ' + num(g.quantity)].filter(Boolean).join(' · '), [g.category, g.location, g.notes]); });
  function ev(r) { return evs[r.event_id]; }
  function inEv(k, t, titleOf, subOf, hayOf) { T(t).forEach(function (r) { var e = ev(r); if (!e) return; add(k, r, titleOf(r), [subOf(r), e.title].filter(Boolean).join(' · '), hayOf(r).concat([e.title]), { ev: e.id }); }); }
  inEv('task', 'ed_tasks', function (r) { return r.title; }, function (r) { return [r.done ? 'Done' : r.due_on ? 'Due ' + fmtDay(r.due_on) : '', r.owner].filter(Boolean).join(' · '); }, function (r) { return [r.owner, r.task_owner, r.area, r.notes]; });
  inEv('agenda', 'ed_agenda', function (r) { return r.title; }, function (r) { var who = refContact(r.leader_ref); return [r.on_date ? fmtDay(r.on_date) : '', r.start_time ? fmtTime(r.start_time) : '', who ? who.name : r.leader].filter(Boolean).join(' · '); }, function (r) { var who = refContact(r.leader_ref); return [r.leader, who && who.name, r.notes]; });
  inEv('sched', 'ed_schedule', function (r) { return r.title; }, function (r) { return [r.on_date ? fmtDay(r.on_date) : '', r.start_time ? fmtTime(r.start_time) : '', r.location].filter(Boolean).join(' · '); }, function (r) { return [r.location, r.owner, r.notes]; });
  inEv('signup', 'ed_signups', function (r) { return r.name; }, function (r) { var it = byId('ed_items', r.item_id); return [it && it.title, prettyPhone(r.phone) || r.email].filter(Boolean).join(' · '); }, function (r) { var it = byId('ed_items', r.item_id); return [r.phone, r.email, r.note, it && it.title]; });
  inEv('card', 'ed_cards', function (r) { return r.name; }, function (r) { return [prettyPhone(r.phone) || r.email, r.status === 'new' ? 'New' : ''].filter(Boolean).join(' · '); }, function (r) { return [r.phone, r.email, r.prayer, r.notes, (r.responses || []).join(' ')]; });
  inEv('prayer', 'ed_prayer', function (r) { return r.title; }, function (r) { return { verse: 'Scripture', declare: 'Declaration', intercede: 'Prayer Need' }[r.kind] || ''; }, function (r) { return [r.body, r.answer]; });
  inEv('setlist', 'ed_setlists', function (r) { return r.title || 'Set List'; }, function (r) { return r.on_date ? fmtDay(r.on_date) : ''; }, function (r) { return [r.songs, r.rehearsal]; });
  return out;
}
function srchFind(q) {
  q = String(q || '').trim().toLowerCase(); if (!q) return [];
  var words = q.split(/\s+/), dq = q.replace(/\D/g, ''), idx = S.srchIdx || (S.srchIdx = srchIndex());
  return idx.filter(function (x) { return words.every(function (w) { return x.hay.indexOf(w) >= 0; }) || (dq.length >= 3 && dq.length >= q.replace(/[\s()+.-]/g, '').length && x.digits.indexOf(dq) >= 0); })
    .sort(function (a, b) { var at = a.title.toLowerCase().indexOf(q) === 0 ? 0 : 1, bt = b.title.toLowerCase().indexOf(q) === 0 ? 0 : 1; return at - bt || a.title.localeCompare(b.title); });
}
function srchResults(q) {
  if (!String(q || '').trim()) return '<div class="srchhint"><p><b>Find anything in your ministry.</b></p><p class="small muted">Type a name, phone number, event, task, song or place. Results show as you type.</p></div>';
  var hits = srchFind(q);
  if (!hits.length) return '<div class="srchhint"><p><b>Nothing matches “' + esc(String(q).trim()) + '”.</b></p><p class="small muted">Try fewer letters, or just a first name.</p></div>';
  var more = S.srchMore || {};
  return SRCH_GROUPS.map(function (g) {
    var list = hits.filter(function (x) { return x.k === g[0]; }); if (!list.length) return '';
    var show = more[g[0]] ? list : list.slice(0, 6);
    return '<section class="srchgrp"><div class="srchgh"><h4>' + esc(g[1]) + '</h4><span>' + list.length + '</span></div><div class="list">' + show.map(function (x) {
      return '<button class="row" data-a="srch-go" data-k="' + x.k + '" data-id="' + x.id + '"><div class="main"><div class="t">' + esc(x.title) + '</div>' + (x.sub ? '<div class="s">' + esc(x.sub) + '</div>' : '') + '</div><span class="chev">' + IC.chev + '</span></button>';
    }).join('') + '</div>' + (list.length > show.length ? '<button class="link srchmore" data-a="srch-more" data-k="' + g[0] + '">Show All ' + list.length + '</button>' : '') + '</section>';
  }).join('');
}
function openSearch() {
  S.srchIdx = null; S.srchMore = {}; var q0 = S.srchQ || '';
  openSheet(function () {
    return '<h3 class="sr">Search</h3><div class="srchbar"><label class="search block">' + IC.search + '<input type="search" id="gsq" value="' + esc(q0) + '" placeholder="Search everything" data-input="gsearch" aria-label="Search everything" enterkeyhint="search" autocomplete="off" autofocus></label><button class="btn plain" data-a="close">Done</button></div>' +
      '<div class="srchres" id="gsres">' + srchResults(S.srchQ || '') + '</div>';
  }, null, { cls: 'searchsheet', focus: true });
}
function srchBtn() { return '<button class="iconbtn" data-a="search" aria-label="Search">' + IC.search + '</button>'; }
var SRCH_GO = { task: ['tasks', 'edit-task'], agenda: ['agenda', 'edit-agenda'], sched: ['calendar', 'edit-sched'], card: ['followup', 'edit-card'], prayer: ['prayer', 'edit-prayer'], setlist: ['setlists', 'edit-setlist'] };
function srchGo(k, id) {
  var dirT = { person: 'ed_people', vendor: 'ed_vendors', contact: 'ed_contacts', equip: 'ed_equipment' }[k];
  closeSheet();
  if (k === 'event') { openEvent(id); return; }
  if (dirT) { openDirRecord(dirT, id); return; }
  var t = { task: 'ed_tasks', agenda: 'ed_agenda', sched: 'ed_schedule', signup: 'ed_signups', card: 'ed_cards', prayer: 'ed_prayer', setlist: 'ed_setlists' }[k], r = byId(t, id); if (!r) return;
  if (!S.ev || S.ev.id !== r.event_id) openEvent(r.event_id);
  var go = SRCH_GO[k];
  if (k === 'signup') { var it = byId('ed_items', r.item_id) || {}; go = [it.kind === 'attend' ? 'guests' : it.kind === 'meal' ? 'food' : 'volunteers', 'edit-signup']; }
  if (k === 'agenda' && r.on_date) { S.sub.agDay = { ev: r.event_id, d: r.on_date }; S.calDay = r.on_date; }
  goArea(go[0]); render(); window.scrollTo(0, 0);
  if (A[go[1]]) A[go[1]](null, id);
}

/* ================================================================ public pages */
function loadPublic() {
  S.pubErr = '';
  return DB.rpc('ed_public', { p_slug: S.pubSlug }).then(function (p) {
    S.pub = p; if (!p) { S.pubErr = 'This event link isn’t working. Check with the person who sent it.'; render(); return; }
    var toks = []; try { toks = JSON.parse(lget('ed.tok.' + S.pubSlug) || '[]'); } catch (e) {}
    return (toks.length ? DB.rpc('ed_mine', { p_tokens: toks }) : Promise.resolve([])).then(function (m) { S.mine = m || []; lset('ed.tok.' + S.pubSlug, JSON.stringify(S.mine.map(function (x) { return x.token; }))); render(); });
  }).catch(function (e) { S.pubErr = errMsg(e); render(); });
}
function pubOn(k) { return secOn(S.pub.event.sections, k); }
function calUrl(e) {
  if (!e.starts_on) return '';
  var d = function (s) { return String(s).replace(/-/g, ''); };
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.title) + '&dates=' + d(e.starts_on) + '/' + d(addDays(e.ends_on || e.starts_on, 1)) +
    '&details=' + encodeURIComponent([e.time_label, e.about].filter(Boolean).join('\n\n')) + '&location=' + encodeURIComponent([e.place, e.address].filter(Boolean).join(', '));
}
function pubHero(extra) {
  var e = S.pub.event;
  return '<div class="phero"><div class="in"><div class="eyebrow">' + (e.logo ? '<img class="plogo" src="' + esc(e.logo) + '" alt="">' : '') + esc(e.ministry || 'You’re Invited') + '</div><h1>' + esc(e.title) + '</h1><div class="meta">' +
    esc([fmtRange(e.starts_on, e.ends_on), e.time_label].filter(Boolean).join(' · ')) + (e.place || e.address ? '<br>' + esc([e.place, e.address].filter(Boolean).join(', ')) : '') + '</div>' + ((e.sessions || []).length ? sessList(e.sessions) : '') + (extra || '') + '</div></div>';
}
function pubGoal(e) {
  var g = num(e.volunteer_goal), n = Math.min(g, num(e.volunteer_count)), pct = Math.round(100 * n / g);
  return '<div class="card pgoal"><div class="g-top"><div><div class="g-k">Volunteers</div><div class="g-v"><b>' + n + '</b> of ' + g + ' signed up</div></div><div class="g-side">' + (g - n > 0 ? 'We need <b>' + (g - n) + '</b> more' : 'Thank you!') + '</div></div><div class="cd-bar"><i style="width:' + pct + '%"></i></div></div>';
}
function backLink() { return S.user || window.ED_DEMO ? '<p class="center"><a href="#" data-a="leave-pub" class="small">Back To Table & Task</a></p>' : ''; }
function viewPublic() {
  if (S.pubErr) return '<main class="auth"><div class="logo">' + IC.logo + '</div><h1>Not Found</h1><p class="lead">' + esc(S.pubErr) + '</p>' + backLink() + '</main>';
  if (!S.pub) return '<main class="auth"><p class="muted">Loading…</p></main>';
  var e = S.pub.event, its = S.pub.items.filter(function (i) { var md = S.pubMode; if (md === 'v' && i.kind === 'attend') return false; if (md === 'r' && i.kind !== 'attend') return false; return pubOn(i.kind === 'meal' ? 'food' : i.kind === 'attend' ? 'guests' : 'volunteers'); }), mineIds = S.mine.map(function (m) { return m.item_id; });
  function section(kind, title, lead) {
    var list = its.filter(function (i) { return i.kind === kind; }); if (!list.length) return '';
    var html = '', day = null;
    list.forEach(function (i) {
      if ((i.on_date || '') !== day) { day = i.on_date || ''; html += '<div class="grouplbl">' + esc(day ? fmtLong(day) : 'Any Day') + '</div>'; }
      var tk = i.taken != null ? i.taken : i.names.length, left = i.needed - tk, mine = mineIds.indexOf(i.id) >= 0, att = kind === 'attend';
      html += '<div class="slot' + (left <= 0 && !mine ? ' full' : '') + '"><div class="main"><div class="t">' + esc(i.title) + '</div><div class="s">' + esc([i.time_label, att && num(i.fee) > 0 ? money(num(i.fee)) + ' per person' : '', pubCheckNote(i), i.notes].filter(Boolean).join(' · ')) + (i.time_label || i.notes || i.needs_check || (att && num(i.fee) > 0) ? '<br>' : '') +
        (att ? (left > 0 ? (left <= 25 ? '<b class="red">' + plural(left, 'Seat') + ' Left</b>' : 'Seats available') : 'Full') : (left > 0 ? '<b class="red">' + plural(left, 'Spot') + ' Left</b>' : 'Full') + (i.names.length ? ' · ' + esc(i.names.join(', ')) : '')) + '</div></div>' +
        (mine ? pill(att ? 'You’re Coming' : 'You’re In', 'green') : left > 0 && e.is_open ? '<button class="btn sm" data-a="pub-sign" data-id="' + i.id + '">' + (att ? 'RSVP' : 'Sign Up') + '</button>' : '') + '</div>';
    });
    return secHead(title) + '<p class="lead small">' + esc(lead) + '</p>' + html;
  }
  var mine = S.mine.length ? '<div class="card mine"><b>You’re Signed Up For</b>' + S.mine.map(function (m) {
    var i = S.pub.items.find(function (x) { return x.id === m.item_id; }) || {};
    return '<div class="mine-row"><span>' + esc(i.title || 'A Spot') + (i.on_date ? ' <span class="muted small">' + esc(fmtDay(i.on_date)) + '</span>' : '') + '</span><button class="link" data-a="pub-unsign" data-id="' + esc(m.token) + '">Cancel</button></div>';
  }).join('') + '</div>' : '';
  return '<main class="pub">' + pubHero((e.about ? '<p class="about">' + esc(e.about) + '</p>' : '') + (e.contact_line ? '<p class="small muted">' + esc(e.contact_line) + '</p>' : '') +
      '<div class="btnrow">' + (e.giving_link && pubOn('money') ? '<a class="btn" href="' + esc(webUrl(e.giving_link)) + '" target="_blank" rel="noopener">Give Online</a>' : '') + (pubOn('followup') ? '<button class="btn ghost" data-a="pub-go" data-id="c">Connection Card</button>' : '') + (e.address ? '<a class="btn ghost" href="' + esc(mapUrl(e.address)) + '" target="_blank" rel="noopener">Directions</a>' : '') + (calUrl(e) ? '<a class="btn ghost" href="' + esc(calUrl(e)) + '" target="_blank" rel="noopener">Add To Calendar</a>' : '') + '</div>') +
    mine + (e.is_open ? '' : '<div class="err" role="alert">Sign-ups for this event are closed.</div>') +
    (S.pubMode !== 'r' && e.volunteer_goal && pubOn('volunteers') ? pubGoal(e) : '') + section('attend', 'Attend', 'Let us know you’re coming so we can save you a seat.') + section('serve', 'Serve', 'Pick a spot. The team will reach out with details.') + section('meal', 'Bring Food', 'Sign up to bring a meal or dish for the team.') +
    (!its.length ? '<div class="empty card">Nothing to sign up for yet. Check back soon.</div>' : '') + backLink() + '</main>';
}
function pubCheckNote(i) { return i.needs_check ? 'Background check required' : ''; }
function viewSelfCheckin() {
  if (S.pubErr) return viewPublic();
  if (!S.pub) return '<main class="auth"><p class="muted">Loading…</p></main>';
  var done = S.ciDone;
  if (done) return '<main class="pub">' + pubHero() + '<div class="card thanks"><span class="okmark">' + IC.check + '</span><h2>You’re Checked In</h2><p class="lead">' + esc(done.map(function (d) { return d.name + ' · ' + d.title; }).join('\n')) + '</p><p class="small muted">Thank you for being here.</p><button class="btn ghost" data-a="ci-again">Check In Someone Else</button></div>' + backLink() + '</main>';
  return '<main class="pub">' + pubHero('<p class="lead">Welcome! Check yourself in with the phone number you used to sign up or RSVP.</p>') +
    '<form data-form="selfci" class="fgrid"><div class="fld"><label for="ci_phone">Your Phone Number</label><input class="inp" id="ci_phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="(555) 555-0123"></div>' +
    '<div class="fld"><button class="btn block' + (S.busy ? ' saving' : '') + '" type="submit"' + (S.busy ? ' disabled' : '') + '>Check Me In</button></div></form>' +
    (S.cardErr ? '<div class="err" role="alert">' + esc(S.cardErr) + '</div>' : '') + backLink() + '</main>';
}
// The public page where someone shares a testimony. A name is optional, and they choose whether it may be shared.
function viewTestify() {
  if (S.pubErr) return viewPublic();
  if (!S.pub) return '<main class="auth"><p class="muted">Loading…</p></main>';
  var k = S.tmKeep || {};
  if (S.cardDone) return '<main class="pub">' + pubHero() + '<div class="card thanks"><span class="okmark">' + IC.check + '</span><h2>Thank You For Sharing</h2><p class="lead">Your story matters. We are giving thanks with you.</p><button class="btn ghost sm" data-a="card-again">Share Another</button></div>' + backLink() + '</main>';
  return '<main class="pub">' + pubHero('<p class="lead">What has God done? Tell us in your own words. Your story may be just what someone else needs to hear.</p>') +
    '<form data-form="testify" class="fgrid">' +
    '<div class="fld"><label for="t_body">Your Testimony</label><textarea class="inp" id="t_body" name="body" rows="7" maxlength="4000" required>' + esc(k.body || '') + '</textarea></div>' +
    '<div class="fld"><label for="t_name">Your Name (Optional)</label><input class="inp" id="t_name" name="name" autocomplete="name" maxlength="80" value="' + esc(k.name || '') + '"></div>' +
    '<div class="fld"><label class="cbx"><input type="checkbox" id="t_anon" name="anon" value="1"' + (k.anon ? ' checked' : '') + '><span>Keep My Name Private (Anonymous)</span></label></div>' +
    '<fieldset class="fld"><legend>May We Share This To Encourage Others?</legend><div class="multi one">' +
      '<label class="cbx"><input type="radio" id="t_sy" name="share" value="yes"' + (k.share === 'yes' ? ' checked' : '') + '><span>Yes, You May Share It</span></label>' +
      '<label class="cbx"><input type="radio" id="t_sn" name="share" value="no"' + (k.share === 'no' ? ' checked' : '') + '><span>No, Keep It With The Team</span></label></div>' +
      '<span class="hint">If you say yes, it may be included in an email or read aloud. If you kept your name private, it is shared as Anonymous.</span></fieldset>' +
    '<div class="fld"><button class="btn block' + (S.busy ? ' saving' : '') + '" type="submit"' + (S.busy ? ' disabled' : '') + '>Send My Testimony</button></div></form>' +
    (S.cardErr ? '<div class="err" role="alert">' + esc(S.cardErr) + '</div>' : '') + backLink() + '</main>';
}
function viewCard() {
  if (S.pubErr) return viewPublic();
  if (!S.pub) return '<main class="auth"><p class="muted">Loading…</p></main>';
  var e = S.pub.event;
  if (S.cardDone) return '<main class="pub">' + pubHero() + '<div class="card thanks"><span class="okmark">' + IC.check + '</span><h2>Thank You!</h2><p class="lead">Someone from our team will reach out soon. We’re glad you came.</p><button class="btn ghost sm" data-a="card-again">Fill Out Another Card</button></div>' + backLink() + '</main>';
  return '<main class="pub">' + pubHero('<p class="lead">We’re so glad you’re here. Fill this out and someone will follow up with you.</p>') +
    '<form data-form="card" class="fgrid">' +
    '<div class="fld"><label for="c_name">Your Name</label><input class="inp" id="c_name" name="name" autocomplete="name" required></div>' +
    '<div class="fld half"><label for="c_phone">Phone</label><input class="inp" id="c_phone" name="phone" type="tel" autocomplete="tel"></div>' +
    '<div class="fld half"><label for="c_email">Email</label><input class="inp" id="c_email" name="email" type="email" autocomplete="email"></div>' +
    '<fieldset class="fld"><legend>Today…</legend><div class="multi one">' + RESPONSES.map(function (r, i) { return '<label class="cbx"><input type="checkbox" id="c_r' + i + '" name="r" value="' + esc(r) + '"><span>' + esc(r) + '</span></label>'; }).join('') + '</div></fieldset>' +
    '<div class="fld"><label for="c_pr">How Can We Pray For You?</label><textarea class="inp" id="c_pr" name="prayer"></textarea></div>' +
    '<div class="fld"><button class="btn block' + (S.busy ? ' saving' : '') + '" type="submit"' + (S.busy ? ' disabled' : '') + '>Send My Card</button></div></form>' +
    (S.cardErr ? '<div class="err" role="alert">' + esc(S.cardErr) + '</div>' : '') +
    (pubOn('volunteers') || pubOn('food') ? '<p><a href="#" data-a="pub-go" data-id="v" class="small">Want to serve or bring food? Sign up here.</a></p>' : '') + backLink() + '</main>';
}

// The app stays at one size: no pinch, no double-tap zoom, no trackpad pinch.
['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) { document.addEventListener(n, function (ev) { ev.preventDefault(); }, { passive: false }); });
document.addEventListener('touchmove', function (ev) { if (ev.touches && ev.touches.length > 1) ev.preventDefault(); }, { passive: false });
document.addEventListener('wheel', function (ev) { if (ev.ctrlKey) ev.preventDefault(); }, { passive: false });
