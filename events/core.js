/* Table & Task: the core. Small helpers, the words the app uses, the data it holds in memory, loading, routing and drawing the page. */
/* ================================================================ helpers */
function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.from((el || document).querySelectorAll(s)); }
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; }
function money(n) { n = num(n); return (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
function plural(n, w, ws) { return n + ' ' + (n === 1 ? w : (ws || w + 's')); }
function lget(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lset(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
function getPath(o, p) { return p.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
function setPath(o, p, v) { var ks = p.split('.'), last = ks.pop(); ks.reduce(function (a, k) { if (a[k] == null || typeof a[k] !== 'object') a[k] = {}; return a[k]; }, o)[last] = v; }
var TODAY = isoDay(new Date());
function dt(d) { return new Date(d + 'T12:00:00'); }
function fmtDay(d, opt) { if (!d) return ''; return dt(d).toLocaleDateString('en-US', opt || { weekday: 'short', month: 'short', day: 'numeric' }); }
function fmtLong(d) { return fmtDay(d, { weekday: 'long', month: 'long', day: 'numeric' }); }
function fmtRange(a, b) {
  if (!a) return 'No Date Yet';
  var A = dt(a), yr = A.getFullYear() !== new Date().getFullYear() ? ', ' + A.getFullYear() : '';
  if (!b || b === a) return fmtDay(a, { weekday: 'short', month: 'short', day: 'numeric' }) + yr;
  var B = dt(b);
  if (A.getMonth() === B.getMonth()) return A.toLocaleDateString('en-US', { month: 'short' }) + ' ' + A.getDate() + '–' + B.getDate() + yr;
  return fmtDay(a, { month: 'short', day: 'numeric' }) + ' – ' + fmtDay(b, { month: 'short', day: 'numeric' }) + yr;
}
function fmtTime(t) { if (!t) return ''; var m = /^(\d{1,2}):(\d{2})/.exec(t); if (!m) return t; var h = +m[1], ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + (m[2] === '00' ? '' : ':' + m[2]) + ' ' + ap; }
function countdown(ev) {
  if (!ev.starts_on) return '';
  var a = dayDiff(ev.starts_on, TODAY), b = dayDiff(ev.ends_on || ev.starts_on, TODAY);
  if (a > 1) return 'In ' + a + ' Days'; if (a === 1) return 'Tomorrow'; if (a <= 0 && b >= 0) return a === 0 && b === 0 ? 'Today' : 'Happening Now';
  return 'Finished';
}
function digits(p) { return String(p || '').replace(/[^0-9+]/g, ''); }
function webUrl(u) { u = String(u || '').trim(); if (!u) return ''; return /^https?:\/\//i.test(u) ? u : 'https://' + u.replace(/^[a-z]+:\/*/i, ''); }
function mapUrl(a) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(a); }
function errMsg(e) {
  var m = String((e && (e.message || e.error_description || e.msg)) || e || '');
  if (/created_by_fkey|user_id_fkey/i.test(m)) return 'This login no longer exists (it may have been deleted in Supabase). Tap Sign Out, then sign in or create the account again.';
  if (/invalid login credentials/i.test(m)) return 'That email and password don’t match. New here? Choose Create Account first.';
  if (/already registered|user_already_exists/i.test(m)) return 'That email already has an account. Sign in instead.';
  if (/password should be|weak password/i.test(m)) return 'Use a password with at least 8 characters.';
  if (/email not confirmed/i.test(m)) return 'Confirm your email first, then sign in.';
  if (/failed to fetch|network|load failed/i.test(m)) return 'Can’t connect right now. Check your connection and try again.';
  if (/column/i.test(m) && /schema cache/i.test(m)) return 'That didn’t save because the app and its database are out of step. Send a screenshot of this to whoever set up Table & Task. (' + m + ')';
  if (/does not exist|schema cache/i.test(m)) return 'The database needs an update before this will work. Whoever set up Table & Task can fix it by running the latest schema.sql in Supabase.';
  if (/duplicate key|unique/i.test(m)) return 'That’s already been added.';
  return m || 'Something went wrong. Try again.';
}
var IC = {
  back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  close: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  more: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  // the Table & Task mark: a table with eight seats around it
  logo: '<svg width="20" height="20" viewBox="0 0 120 120" fill="currentColor" aria-hidden="true"><circle cx="60" cy="60" r="22"/><circle cx="60.0" cy="18.0" r="7"/><circle cx="89.7" cy="30.3" r="7"/><circle cx="102.0" cy="60.0" r="7"/><circle cx="89.7" cy="89.7" r="7"/><circle cx="60.0" cy="102.0" r="7"/><circle cx="30.3" cy="89.7" r="7"/><circle cx="18.0" cy="60.0" r="7"/><circle cx="30.3" cy="30.3" r="7"/></svg>',
  tent: '<svg width="20" height="20" viewBox="100 80 312 316" fill="currentColor" aria-hidden="true"><path d="M252 84C262 128 300 164 398 180L388 190C390 250 396 316 404 390H390C378 318 364 254 354 214Q256 232 158 214C148 254 134 318 122 390H108C116 316 122 250 124 190L114 180C206 164 242 128 252 84Z"/><path d="M178 290H334L340 304H172Z"/><rect x="184" y="302" width="11" height="70" rx="5"/><rect x="317" y="302" width="11" height="70" rx="5"/><rect x="214" y="302" width="9" height="50" rx="4" opacity=".75"/><rect x="289" y="302" width="9" height="50" rx="4" opacity=".75"/></svg>',
  cal: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  book: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5v14z"/><path d="M4 19.5A2.5 2.5 0 006.5 22H20v-5"/></svg>',
  mic: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v4M8 22h8"/></svg>',
  user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  phone: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z"/></svg>',
  text: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>',
  mail: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/></svg>',
  pin: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>',
  web: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20"/></svg>',
  warn: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
  home: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg>',
  box: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/></svg>',
  down: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  users: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"/></svg>',
  list: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  store: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9M3 9h18M3 9v11h18V9M9 20v-6h6v6"/></svg>',
  food: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 2v9a2 2 0 002 2v9M5 2v6M9 2v6M17 2c-2 2-3 5-3 8h3v12"/></svg>',
  check2: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12.5l3 3 5-6"/></svg>',
  dollar: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>',
  heart: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 000-7.8z"/></svg>',
  share: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
  bell: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0"/></svg>',
  moon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>',
  search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>'
};

/* ================================================================ vocab */
var GROUPS = ['Team Member', 'Board', 'Worship', 'Speaker', 'Prayer Team', 'Volunteer', 'Guest'];
var TEAM_GROUPS = ['Team Member', 'Board', 'Worship', 'Prayer Team'];
// Every person or business is a contact, and every contact has one of these types, inside an event and out.
var CTYPES = [['team', 'Team', 'Team'], ['speaker', 'Speakers', 'Speaker'], ['volunteer', 'Volunteers', 'Volunteer'], ['guest', 'Guests', 'Guest'], ['vendor', 'Vendors', 'Vendor'], ['other', 'Other', 'Other']];
var CTYPE_HINT = { team: 'Leaders, staff, board, worship team, prayer team.', speaker: 'Preachers and guest speakers: ministry, bio, travel and honorarium.', volunteer: 'People who serve at your events.', guest: 'People who attend: RSVPs and connection cards.', vendor: 'Businesses you hire: tent, sound, food, printing.', other: 'Landowners, permit offices, partner churches, officials.' };
var CTYPE_TONE = { speaker: 'plum', team: 'red', volunteer: 'green', guest: 'blue', vendor: 'amber', other: 'slate' };
// The contact types as People shows them, in one flat list. Board, Team, Worship and Prayer Team are stored as a
// person's groups (and count as 'team' inside events); the rest are the types above.
var PTYPES = [['board', 'Board', 'Board', 'Directors and officers of the ministry.', 'red', 'board', 'Board'], ['team', 'Team', 'Team', 'Leaders and staff who run the ministry.', 'red', 'user', 'Team Member'], ['worship', 'Worship', 'Worship', 'Worship leaders, singers and musicians.', 'plum', 'mic', 'Worship'], ['prayer', 'Prayer', 'Prayer', 'Intercessors and altar counselors.', 'blue', 'user', 'Prayer Team'],
  ['speaker', 'Speakers', 'Speaker', 'Preachers and guest speakers: ministry, bio, travel and honorarium.', 'plum', 'mic', 'Speaker'], ['guest', 'Guests', 'Guest', 'People who attend: RSVPs and connection cards.', 'blue', 'home', 'Guest'], ['volunteer', 'Volunteers', 'Volunteer', 'People who serve at your events.', 'green', 'check', 'Volunteer'],
  ['vendor', 'Vendors', 'Vendor', 'Businesses you hire: tent, sound, food, printing.', 'amber', 'tent', ''], ['other', 'Other', 'Other', 'Landowners, permit offices, partner churches, officials.', 'slate', 'book', '']];
function ptypesOf(c) { if (c.t === 'ed_vendors') return ['vendor']; if (c.t !== 'ed_people') return ['other']; var g = c.r.groups || [], out = PTYPES.filter(function (p) { return p[6] && g.indexOf(p[6]) >= 0; }).map(function (p) { return p[0]; }); return out.length ? out : ['other']; }
function ptype(k) { return PTYPES.find(function (p) { return p[0] === k; }) || PTYPES[PTYPES.length - 1]; }
/* Two contacts can't share a phone number or an email address. keyPhone is the last 10 digits, so (555) 555-0100
   and +1 555 555 0100 are the same number. */
function keyPhone(p) { var d = String(p || '').replace(/\D/g, ''); return d.length >= 7 ? d.slice(-10) : ''; }
function keyEmail(e) { return String(e || '').trim().toLowerCase(); }
function dupOf(t, v) {
  var ph = keyPhone(v.phone), em = keyEmail(v.email), hit = null;
  allContacts().some(function (c) { if (c.t === t && c.r.id === v.id) return false; if (ph && keyPhone(c.phone) === ph) hit = { c: c, what: 'phone number' }; else if (em && keyEmail(c.email) === em) hit = { c: c, what: 'email address' }; return !!hit; });
  return hit;
}
// every contact that shares a phone or email with another one, as a set of "table:id"
/* Consent to contact lives on the contact: 'yes' (agreed), 'unasked' (not asked yet) or 'no' (declined). */
var CONSENT = [['unasked', 'Not Asked Yet'], ['yes', 'Agreed'], ['no', 'Declined']];
function consentOf(p, k) { var v = p && p['consent_' + k]; if (k === 'email' && p && p.no_email) return 'no'; return v === 'yes' || v === 'no' ? v : 'unasked'; }
function consentLabel(v) { return v === 'yes' ? 'Agreed' : v === 'no' ? 'Declined' : 'Not asked yet'; }
function consentText(p) {
  var e = consentOf(p, 'email'), t = consentOf(p, 'text'), when = p.consent_at ? new Date(p.consent_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  return 'Email: ' + consentLabel(e) + ' · Text: ' + consentLabel(t) + (when || p.consent_how ? ' (' + [p.consent_how, when].filter(Boolean).join(', ') + ')' : '');
}
// The other contacts that share this person's phone or email.
function dupsOf(r) {
  var ph = keyPhone(r.phone), em = keyEmail(r.email);
  return T('ed_people').filter(function (p) { return p.id !== r.id && ((ph && keyPhone(p.phone) === ph) || (em && keyEmail(p.email) === em)); });
}
function dupSet() {
  var by = {}, out = {};
  allContacts().forEach(function (c) { [keyPhone(c.phone) && 'p' + keyPhone(c.phone), keyEmail(c.email) && 'e' + keyEmail(c.email)].filter(Boolean).forEach(function (k) { (by[k] = by[k] || []).push(refOf(c)); }); });
  Object.keys(by).forEach(function (k) { if (by[k].length > 1) by[k].forEach(function (r) { out[r] = k; }); });
  return out;
}
function ctypeOne(k) { return (CTYPES.find(function (c) { return c[0] === k; }) || [, , 'Other'])[2]; }
function personTypes(p) {
  var g = p.groups || [], out = [];
  if (g.some(function (x) { return TEAM_GROUPS.indexOf(x) >= 0; })) out.push('team');
  if (g.indexOf('Speaker') >= 0) out.push('speaker');
  if (g.indexOf('Volunteer') >= 0) out.push('volunteer');
  if (g.indexOf('Guest') >= 0) out.push('guest');
  return out.length ? out : ['other'];
}
function allContacts() {
  return T('ed_people').map(function (r) { return { t: 'ed_people', r: r, name: r.name, types: personTypes(r), detail: [r.title, (r.info || {}).roles], phone: r.phone, email: r.email, status: r.status || 'current' }; })
    .concat(T('ed_vendors').map(function (r) { return { t: 'ed_vendors', r: r, name: r.name, types: ['vendor'], detail: [r.contact_name, r.category], phone: r.phone, email: r.email, status: 'current' }; }))
    .concat(T('ed_contacts').map(function (r) { return { t: 'ed_contacts', r: r, name: r.name, types: ['other'], detail: [r.role, r.organization], phone: r.phone, email: r.email, status: 'current' }; }))
    .sort(function (x, y) { return x.name.localeCompare(y.name); });
}
// A link to any contact, kept as "table:id" (ed_people, ed_vendors or ed_contacts).
function refOf(c) { return c.t + ':' + c.r.id; }
function refContact(ref) { if (!ref) return null; var i = ref.indexOf(':'), t = ref.slice(0, i), id = ref.slice(i + 1), r = byId(t, id); if (!r) return null; return allContacts().find(function (c) { return c.t === t && c.r.id === id; }) || null; }
// Picking a contact fills in the name, so print-outs and old rows still read right.
function refSync(v) { [['leader_ref', 'leader'], ['owner_ref', 'owner'], ['follow_up_ref', 'follow_up_by']].forEach(function (p) { if (p[0] in v) { var c = refContact(v[p[0]]); if (c) v[p[1]] = c.name; else if (!v[p[0]]) v[p[0]] = ''; } }); return v; }
// Who can take a task: team (staff, board, prayer team), volunteers, vendors and other contacts. Not guests, worship or speakers.
var TASK_GROUPS = ['Team Member', 'Board', 'Prayer Team', 'Volunteer'];
function taskEligible(c) { return c.t !== 'ed_people' || (c.r.groups || []).some(function (g) { return TASK_GROUPS.indexOf(g) >= 0; }) || !(c.r.groups || []).length; }
function refNames(refs) { return (refs || []).map(refContact).filter(Boolean).map(function (c) { return c.name; }); }
function splitNames(s) { return String(s || '').split(/\s*,\s*/).filter(Boolean); }
function taskPeople(t) { var n = refNames(t.assignee_refs); return n.concat(splitNames(t.owner).filter(function (x) { return n.indexOf(x) < 0; })); }
function refPill(ref) { var c = refContact(ref); return c ? pill(ctypeOne(c.types[0]), 'tone-' + CTYPE_TONE[c.types[0]]) : ''; }
// The one contact row: name on top, what they do and how to reach them underneath, type on the right.
function contactSub(detail, phone, email) { var d = detail.filter(Boolean), c = fmtPhone(phone) || email; return esc(d.join(' · ')) + (c ? (d.length ? ' · ' : '') + '<span class="nw">' + esc(c) + '</span>' : ''); }
function contactRow(c) {
  return row({ act: 'dir-open', id: c.r.id, t: c.t, lead: avatar(c.name, ptype(ptypesOf(c)[0])[4]), title: esc(c.name) + (c.status === 'previous' ? ' ' + pill('Previous') : ''), sub: contactSub(c.detail, c.phone, c.email), right: pill(ptype(ptypesOf(c)[0])[2], 'tone-' + ptype(ptypesOf(c)[0])[4]) });
}
var TITLES = ['Founder', 'President', 'Vice President', 'Pastor', 'Board Member', 'Treasurer', 'Secretary', 'Events Director', 'Worship Director', 'Worship Leader', 'Songwriter', 'Vocalist', 'Musician', 'Sound Engineer', 'Speaker', 'Guest Speaker', 'In-House Speaker', 'Evangelist', 'Prayer Director', 'Altar Counselor', 'Volunteer Coordinator', 'Volunteer'];
var VENDOR_CATS = ['Tent', 'Sound And Lights', 'Food', 'Restrooms', 'Rentals', 'Printing', 'Security', 'Power', 'Venue', 'Other'];
var GEAR_CATS = ['Sound', 'Power', 'Tables And Chairs', 'Tents', 'Stage', 'Parking', 'Ushers', 'Kids', 'Baptism', 'Hospitality', 'Other'];
var PAY = ['Not Paid', 'Deposit Paid', 'Paid In Full'];
var TEAMS = [['leader', 'Leadership'], ['team', 'Ministry Team'], ['speaker', 'Speakers'], ['worship', 'Worship Team'], ['volunteer', 'Volunteers']];
var CARD_TONE = { new: 'red', contacted: 'amber', connected: 'green' };
function cardStatusLabel(s) { return { new: 'New', contacted: 'Contacted', connected: 'Connected' }[s] || s; }
var DECISIONS = [['I gave my life to Jesus', 'Salvations'], ['I recommitted my life to Jesus', 'Recommitments'], ['I’d like someone to pray with me', 'Prayer'], ['I’m looking for a church home', 'Church Home'], ['I’d like to be baptized', 'Baptism'], ['I’d like to serve', 'Want To Serve']];
function decisionTiles(cards) {
  return '<div class="stats glance">' + DECISIONS.map(function (d) { var n = cards.filter(function (c) { return (c.responses || []).indexOf(d[0]) >= 0; }).length; return stat(d[1], n, d[1] === 'Salvations' && n > 0); }).join('') + '</div>';
}
var RESPONSES = ['I gave my life to Jesus', 'I recommitted my life to Jesus', 'I’d like someone to pray with me', 'I’m looking for a church home', 'I’d like to be baptized', 'I’d like to serve'];
var PHASES = [['planning', 'Planning'], ['prep', 'Prep'], ['setup', 'Setup'], ['during', 'During The Event'], ['teardown', 'Teardown'], ['followup', 'After The Event']];
var TASK_AREAS = ['Hospitality', 'Food', 'Stage', 'AV And Sound', 'Worship', 'Kids', 'Parking', 'Security', 'Prayer', 'Decor', 'Setup Crew', 'Admin'];
function phaseOf(t) { return PHASES.some(function (p) { return p[0] === t.phase; }) ? t.phase : 'planning'; }
function phaseLbl(k) { return (PHASES.find(function (p) { return p[0] === k; }) || [, 'Planning'])[1]; }
function taskAreas(list) {
  var seen = {}, out = [];
  TASK_AREAS.concat(list.map(function (t) { return t.area || ''; })).forEach(function (x) { if (x && !seen[x.toLowerCase()] && list.some(function (t) { return (t.area || '').toLowerCase() === x.toLowerCase(); })) { seen[x.toLowerCase()] = 1; out.push(x); } });
  return out;
}
// Groups tasks by segment or by area, optionally only one area ('-' means tasks with no area).
function taskGroups(by, area) {
  var all = evRows('ed_tasks').filter(function (t) { return !area || (area === '-' ? !t.area : (t.area || '').toLowerCase() === area.toLowerCase()); });
  var srt = function (x, y) { return PHASES.findIndex(function (p) { return p[0] === phaseOf(x); }) - PHASES.findIndex(function (p) { return p[0] === phaseOf(y); }) || String(x.due_on || '9').localeCompare(String(y.due_on || '9')) || x.sort - y.sort; };
  var keys = by === 'area' ? taskAreas(all).map(function (x) { return [x, x]; }).concat([['', 'No Area Yet']]) : PHASES;
  return { all: all, groups: keys.map(function (k) {
    return [k[1], all.filter(function (t) { return by === 'area' ? (t.area || '').toLowerCase() === k[0].toLowerCase() : phaseOf(t) === k[0]; }).sort(srt)];
  }).filter(function (g) { return g[1].length; }) };
}
function areaSelect(id, chg, cur) {
  var all = evRows('ed_tasks'), list = taskAreas(all), none = all.filter(function (t) { return !t.area; }).length;
  return '<label class="sr" for="' + id + '">Area</label><select class="inp sm" id="' + id + '" data-change="' + chg + '"><option value="">All Areas · ' + all.length + '</option>' +
    list.map(function (x) { return '<option value="' + esc(x) + '"' + (cur === x ? ' selected' : '') + '>' + esc(x) + ' · ' + all.filter(function (t) { return (t.area || '').toLowerCase() === x.toLowerCase(); }).length + '</option>'; }).join('') +
    (none && list.length ? '<option value="-"' + (cur === '-' ? ' selected' : '') + '>No Area · ' + none + '</option>' : '') + '</select>';
}
var TABS = [['overview', 'Overview'], ['calendar', 'Calendar'], ['people', 'People'], ['agenda', 'Agenda'], ['vendors', 'Vendors & Contacts'], ['equipment', 'Equipment'], ['food', 'Food'], ['tasks', 'Tasks'], ['money', 'Money'], ['followup', 'Follow-Up'], ['share', 'Share']];
var SECTIONS = [['calendar', 'Schedule'], ['agenda', 'Agenda'], ['people', 'Leadership And Team'], ['speakers', 'Speakers'], ['worship', 'Worship Team'], ['volunteers', 'Volunteers'], ['food', 'Meals'], ['guests', 'Guests And RSVPs'], ['vendors', 'Vendors And Contacts'], ['equipment', 'Equipment'], ['money', 'Money'], ['followup', 'Connection Cards'], ['prayer', 'Prayer']];
// Events saved before speakers, worship, volunteers and guests had their own switches follow the old People switch.
var LEGACY_SEC = { speakers: 'people', worship: 'people', volunteers: 'people', guests: '' };
function secOn(s, sec) {
  s = s || [];
  if (sec === 'overview' || sec === 'share' || sec === 'tasks' || !s.length || s.indexOf(sec) >= 0) return true;
  if (s.indexOf('v2') < 0 && sec in LEGACY_SEC) return !LEGACY_SEC[sec] || s.indexOf(LEGACY_SEC[sec]) >= 0;
  return false;
}
var PRESETS = {
  big: { label: 'Big Event', on: ['calendar', 'people', 'speakers', 'worship', 'volunteers', 'guests', 'vendors', 'equipment', 'food', 'tasks', 'money', 'followup', 'prayer'] },
  night: { label: 'Worship Or Prayer Night', on: ['calendar', 'people', 'worship', 'volunteers', 'guests', 'equipment', 'tasks', 'money', 'followup', 'prayer'] },
  meeting: { label: 'Meeting', on: ['calendar', 'people', 'agenda', 'tasks', 'food'] }
};

/* ================================================================ state + store */
var DB = null;
var S = {
  loading: true, user: null, acct: null, authMode: 'in', authMsg: '', busy: false,
  tab: 'home', dirTab: 'contacts', dirType: '', dirQ: '', dirGroup: '', dirStatus: 'current', dirCat: '', budgetYear: new Date().getFullYear(),
  db: {}, ev: null, evTab: 'overview', sub: {}, calDay: null,
  sheet: null, toast: '', pubMode: '', pubSlug: '', pub: null, mine: [], cardDone: false, pubErr: '', cardErr: ''
};
function org() { return S.acct && S.acct.org; }
function T(t) { return S.db[t] || (S.db[t] = []); }
function byId(t, id) { return T(t).find(function (r) { return r.id === id; }); }
function evRows(t, ev) { var id = (ev || S.ev || {}).id; return T(t).filter(function (r) { return r.event_id === id; }); }
function put(t, row) { var a = T(t), i = a.findIndex(function (r) { return r.id === row.id; }); if (i >= 0) a[i] = row; else a.push(row); snapSoon(); return row; }
function drop(t, id) { if (t === 'ed_people') T('ed_prayer').forEach(function (p) { if (p.person_id === id) p.person_id = null; }); drop0(t, id); }
function drop0(t, id) { (CASCADE[t] || []).forEach(function (c) { T(c[0]).filter(function (r) { return r[c[1]] === id; }).forEach(function (r) { drop(c[0], r.id); }); }); S.db[t] = T(t).filter(function (r) { return r.id !== id; }); }
/* Two people on the same record: before a change is sent, the app checks whether someone else saved that record
   since this phone loaded it. If so, their version is shown and nothing is overwritten. */
var SAVING = {}, OWN = {};  // saves in flight per record, and the newest time this phone itself saved each one
function freshCheck(t, row) {
  if (!DB || DB.mode !== 'cloud' || !row || !row.id || SAVING[row.id]) return Promise.resolve();
  var mine = byId(t, row.id); if (!mine || !mine.updated_at) return Promise.resolve();
  return DB.list(t, 'id', row.id).then(function (rr) { return rr && rr[0]; }, function () { return null; }).then(function (cur) {
    if (cur && cur.updated_at && cur.updated_at !== mine.updated_at && Date.parse(cur.updated_at) > Math.max(Date.parse(mine.updated_at), OWN[row.id] || 0)) {
      put(t, cur); if (S.ev && S.ev.id === cur.id) S.ev = cur; if (!S.sheet) setTimeout(render, 0);
      throw new Error('Someone else changed this while you had it open. Their changes are showing now. Check them, then make your change again.');
    }
  });
}
function saveTracked(t, row) {
  var chk = freshCheck(t, row), id = row && row.id; if (id) SAVING[id] = (SAVING[id] || 0) + 1;
  var done = function () { if (id) SAVING[id] = Math.max(0, (SAVING[id] || 1) - 1); };
  return chk.then(function () { return DB.save(t, row); }).then(function (r) { done(); if (r && r.id && r.updated_at) OWN[r.id] = Math.max(OWN[r.id] || 0, Date.parse(r.updated_at) || 0); return r; }, function (e) { done(); throw e; });
}
function save(t, row, msg) { return busy(saveTracked(t, row), msg === undefined ? 'Saved' : msg).then(function (r) { put(t, r); if (t === 'ed_people' && window.boardSync) setTimeout(boardSync, 0); return r; }); }
/* Delete with Undo: the row leaves the screen right away and a message with an Undo button shows for 5 seconds.
   The delete is sent when the time is up (or sooner, if something else is deleted or the app is closed), so Undo
   needs nothing from the server. Used for everyday rows; whole events and account changes still ask first. */
var UNDO = null;
function removeUndo(t, id, msg) {
  undoFlush();
  var snap = {}; Object.keys(S.db).forEach(function (k) { snap[k] = (S.db[k] || []).slice(); });
  var pr = T('ed_prayer').map(function (p) { return [p, p.person_id]; });
  drop(t, id); snapSoon();
  clearTimeout(toastT); S.toast = '';
  UNDO = { t: t, id: id, snap: snap, pr: pr, msg: msg || 'Deleted', timer: setTimeout(undoFlush, 5000) };
  buzz(); render();
  return Promise.resolve();
}
function undoBack(u) {
  Object.keys(u.snap).forEach(function (k) { var cur = T(k), ids = {}; cur.forEach(function (r) { ids[r.id] = 1; }); var back = u.snap[k].filter(function (r) { return !ids[r.id]; }); if (back.length) S.db[k] = cur.concat(back); });
  u.pr.forEach(function (x) { x[0].person_id = x[1]; }); snapSoon();
}
function undoFlush() {
  var u = UNDO; if (!u) return; UNDO = null; clearTimeout(u.timer); renderLayer();
  DB.remove(u.t, u.id).catch(function (e) { undoBack(u); render(); toast(errMsg(e)); });
}
function undoNow() { var u = UNDO; if (!u) return; UNDO = null; clearTimeout(u.timer); undoBack(u); render(); toast('Undone'); }
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') undoFlush(); });
window.addEventListener('pagehide', undoFlush);
/* Swipe left to delete, on phones. Start on the right part of a row and slide it left past the halfway point:
   a red Delete fills in behind it and, on letting go, the row is deleted with Undo in the message. A short slide,
   an up-and-down move or a slide that starts on the left puts the row back, so scrolling can't delete anything. */
var SWIPE_T = { 'edit-task': 'ed_tasks', 'edit-sched': 'ed_schedule', 'edit-agenda': 'ed_agenda', 'edit-setlist': 'ed_setlists', 'edit-signup': 'ed_signups', 'edit-offering': 'ed_offerings', 'edit-expense': 'ed_expenses', 'edit-card': 'ed_cards', 'edit-prayer': 'ed_prayer', 'edit-assign': 'ed_event_people', 'edit-assign-v': 'ed_event_vendors', 'edit-assign-c': 'ed_event_contacts', 'edit-assign-e': 'ed_event_equipment' };
(function swipeDelete() {
  if (!('ontouchstart' in window)) return;
  var W = null;
  function target(el) {
    var b = el.closest && el.closest('[data-a][data-id]'); if (!b || !SWIPE_T[b.getAttribute('data-a')]) return null;
    var r = b.closest('.row') || b; return r.closest('#app') ? { row: r, t: SWIPE_T[b.getAttribute('data-a')], id: b.getAttribute('data-id') } : null;
  }
  function paint(dx, anim) {
    var r = W.row, d = r.querySelector(':scope > .swdel');
    if (!d) { d = document.createElement('span'); d.className = 'swdel'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<span>Delete</span>'; r.appendChild(d); r.classList.add('swing'); }
    r.classList.toggle('swanim', !!anim); d.classList.toggle('arm', -dx >= W.far);
    r.style.transform = dx ? 'translateX(' + dx + 'px)' : ''; d.style.width = -dx + 'px';
  }
  function reset(anim) { if (!W) return; var r = W.row; paint(0, anim); setTimeout(function () { var d = r.querySelector(':scope > .swdel'); if (d) d.parentNode.removeChild(d); r.classList.remove('swing', 'swanim'); }, anim ? 220 : 0); }
  document.addEventListener('touchstart', function (e) {
    W = null; if (S.pubMode || !S.acct || S.sheet || e.touches.length > 1) return;
    var g = target(e.target); if (!g) return;
    var box = g.row.getBoundingClientRect(), x = e.touches[0].clientX;
    if (x < box.left + box.width * 0.4) return; // must start on the right side
    W = Object.assign(g, { x0: x, y0: e.touches[0].clientY, dx: 0, on: false, far: Math.max(120, box.width * 0.45) });
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!W) return; var dx = e.touches[0].clientX - W.x0, dy = e.touches[0].clientY - W.y0;
    if (!W.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { W = null; return; } if (dx < -12 && Math.abs(dx) > Math.abs(dy) * 1.5) W.on = true; else return; }
    W.dx = Math.min(0, dx); var armed = -W.dx >= W.far; if (armed !== W.armed) { W.armed = armed; if (armed) buzz(10); } paint(W.dx);
  }, { passive: true });
  function end() {
    if (!W) return; var w = W;
    if (!w.on) { W = null; return; }
    S.swiped = Date.now(); // the click that follows the touch must not open the row
    if (-w.dx >= w.far) { paint(-w.row.getBoundingClientRect().width, true); setTimeout(function () { W = null; removeUndo(w.t, w.id, 'Deleted'); }, 180); }
    else { reset(true); W = null; }
  }
  document.addEventListener('touchend', end, { passive: true });
  document.addEventListener('touchcancel', function () { if (W) { reset(true); W = null; } }, { passive: true });
})();
function remove(t, id, msg) { return busy(DB.remove(t, id), msg || 'Deleted').then(function () { drop(t, id); }); }
function on(sec, ev) { ev = ev || S.ev; return secOn(ev && ev.sections, sec); }
function memberNames() { return ((S.acct && S.acct.members) || []).map(function (m) { return m.name || m.email; }).filter(Boolean); }
function peopleNames() { var s = {}; memberNames().concat(T('ed_people').filter(function (p) { return p.status === 'current'; }).map(function (p) { return p.name; })).forEach(function (n) { s[n] = 1; }); return Object.keys(s).sort(); }
function events() { return T('ed_events').slice(); }

var toastT = 0;
function buzz(n) { try { if (navigator.vibrate) navigator.vibrate(n || 8); } catch (e) {} }
function toast(m) { S.toast = m; buzz(); renderLayer(); clearTimeout(toastT); toastT = setTimeout(function () { S.toast = ''; renderLayer(); }, 2600); }
function busy(p, okMsg) {
  S.busy = true; renderLayer();
  return Promise.resolve(p).then(function (v) { S.busy = false; if (okMsg) toast(okMsg); renderLayer(); return v; },
    function (e) { S.busy = false; if (S.sheet) { S.sheet.err = errMsg(e); refreshSheetErr(); } else toast(errMsg(e)); throw e; });
}

/* ================================================================ loading */
function boot() {
  var m = /[?&]join=([A-Za-z0-9]+)/.exec(location.search);
  if (m) { lset('ed.join', m[1]); try { history.replaceState(null, '', location.pathname); } catch (e) {} }
  if (/^#\/(e|c|v|r|k|u)\//.test(location.hash || '')) { route(); return; }
  // Coming back from Google: the session (or an error) arrives in the address. Read it, then tidy the address.
  var back = /^#(access_token|error)=/.test(location.hash || ''), recov = back && /type=recovery/.test(location.hash), berr = /error_description=([^&]+)/.exec(location.hash || '');
  if (berr) S.authMsg = decodeURIComponent(berr[1].replace(/\+/g, ' '));
  // Open at once from the copy kept on this device, then bring in anything new behind it.
  if (!back && warmSnap(lget('ed.snap.last'))) { route(); render(); }
  DB.user().then(function (u) { if (back) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} } if (S.warm && (!u || u.id !== S.user.id)) { S.warm = false; S.acct = null; S.db = {}; S.ev = null; S.mtg = null; S.tab = 'home'; S.loading = !!u; } S.user = u; if (!u) { S.loading = false; render(); return; } return loadAcct().then(function () { if (recov && S.acct) { toast('You’re signed in. Choose a new password.'); A['change-pw'](); } }); })
    .catch(function (e) { S.warm = false; if (useSnap(lget('ed.snap.last'))) { render(); return; } S.loading = false; S.authMsg = errMsg(e); render(); });
}
window.demoChanged = function () { if (S.acct && !S.sheet && !S.busy) { var evId = S.ev && S.ev.id; loadAll().then(function () { if (evId) S.ev = byId('ed_events', evId) || null; render(); }).catch(function () {}); } };
function loadAcct() {
  return DB.myOrg().then(function (a) {
    var warm = S.warm, evId = S.ev && S.ev.id;
    if (!a) { S.warm = false; S.acct = null; S.db = {}; S.ev = null; S.loading = false; render(); return; }
    S.acct = a;
    return loadAll().then(function () {
      S.loading = false; S.offline = 0; S.warm = false; saveSnap(); if (window.linkMe) linkMe();
      if (!warm) { route(); render(); return; }
      // the saved copy is already on screen: swap in the fresh data without moving the person or redrawing under a form
      if (evId) S.ev = byId('ed_events', evId) || null;
      var el = document.activeElement; if (!S.sheet && !(el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) render();
    });
  }).catch(function (e) { S.warm = false; if (useSnap()) { route(); render(); return; } S.loading = false; S.authMsg = errMsg(e); render(); });
}
/* Offline: after every load and change, the ministry's data is kept on this device. With no signal,
   the app opens from that copy (read-only until the connection is back) so event-day screens still work. */
function snapKey(uid) { return 'ed.snap.' + (uid || (S.user && S.user.id) || ''); }
function saveSnap() {
  if (!DB || DB.mode !== 'cloud' || !S.acct || !S.user) return;
  try { localStorage.setItem(snapKey(), JSON.stringify({ at: Date.now(), user: { id: S.user.id, email: S.user.email }, acct: S.acct, db: S.db })); localStorage.setItem('ed.snap.last', S.user.id); }
  catch (e) {
    // The device has no room for the copy. An old copy would show stale data offline, so it goes, and the person is told once.
    try { localStorage.removeItem(snapKey()); } catch (x) {}
    if (!S.snapWarned) { S.snapWarned = true; toast('This device has no room to keep an offline copy. Everything still works with a connection.'); }
  }
}
var snapT = 0;
function snapSoon() { clearTimeout(snapT); snapT = setTimeout(saveSnap, 1200); }
function useSnap(uid) {
  if (!DB || DB.mode !== 'cloud') return false;
  var s = null; try { s = JSON.parse(localStorage.getItem(snapKey(uid)) || 'null'); } catch (e) {}
  if (!s || !s.acct) return false;
  if (!S.user) S.user = s.user;
  S.acct = s.acct; S.db = s.db || {}; S.offline = s.at || 1; S.loading = false; return true;
}
// The same saved copy, used to open right away while the fresh data loads. Not marked offline, and skipped when it is over 30 days old.
function warmSnap(uid) {
  if (!DB || DB.mode !== 'cloud' || !uid) return false;
  var s = null; try { s = JSON.parse(localStorage.getItem(snapKey(uid)) || 'null'); } catch (e) {}
  if (!s || !s.acct || !s.user || !s.db || !Array.isArray(s.db.ed_events) || Date.now() - (s.at || 0) > 30 * 864e5) return false;
  S.user = s.user; S.acct = s.acct; S.db = s.db; S.offline = 0; S.loading = false; S.warm = true; return true;
}
function offlineBar() {
  if (!S.offline || S.pubMode) return '';
  var t = S.offline > 1 ? new Date(S.offline).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : '';
  return '<div class="offbar" role="status">' + IC.warn + '<span>No connection. ' + (t ? 'Showing what was saved ' + esc(t) + '. ' : '') + 'Changes won’t save until you’re back online.</span></div>';
}
window.addEventListener('offline', function () { if (S.acct && !S.offline) { S.offline = 1; render(); } });
window.addEventListener('online', function () { if (S.offline && S.user) { S.offline = 0; loadAcct(); } });
/* Every list is asked for at the same time and swapped in together, so a screen never shows half a load.
   If something was saved while the load was in the air, it loads once more so the save is not painted over. */
var DBW = 0;
function loadAll(again) {
  var oid = org().id, D = { ed_board: [], ed_meetings: [], ed_meeting_items: [] }, w0 = DBW; loadAutoSent();
  var soft = function (t) { return DB.list(t, 'org_id', oid).then(function (x) { D[t] = x; return true; }, function () { D[t] = []; return false; }); };
  var main = Promise.all([DB.list('ed_events', 'org_id', oid)].concat(DIR_TABLES.map(function (t) { return DB.list(t, 'org_id', oid); }))).then(function (r) {
    D.ed_events = r[0]; DIR_TABLES.forEach(function (t, i) { D[t] = r[i + 1]; });
    var ids = r[0].map(function (e) { return e.id; });
    return Promise.all(EVENT_TABLES.map(function (t) { return DB.listIn(t, 'event_id', ids); })).then(function (rr) { EVENT_TABLES.forEach(function (t, i) { D[t] = rr[i]; }); });
  });
  // board minutes: the database hands these rows only to the owner and the board members the owner listed
  var board = DB.list('ed_board', 'org_id', oid).then(function (b) {
    D.ed_board = b; var on = S.acct.role === 'owner' || (S.user && b.some(function (x) { return x.user_id === S.user.id && x.active !== false; }));
    if (!on) return;
    return Promise.all([DB.list('ed_meetings', 'org_id', oid), DB.list('ed_meeting_items', 'org_id', oid)]).then(function (x) { D.ed_meetings = x[0]; D.ed_meeting_items = x[1]; });
  }).catch(function () {});
  // mailings, the calendar, the to-do list and ministry offerings: an older database may lack one, which just leaves it empty
  return Promise.all([main, soft('ed_mailings'), soft('ed_cal'), soft('ed_todos'), soft('ed_gifts'), board, soft('ed_testimonies')]).then(function (r) {
    if (DBW !== w0 && !again) return loadAll(true);
    S.db = D; S.noTodos = !r[3] && DB.mode === 'cloud'; S.noGifts = !r[4] && DB.mode === 'cloud'; S.noTestimonies = !r[6] && DB.mode === 'cloud';
    if (r[2]) setTimeout(calSync, 1500);
  });
}
function refreshEvent() {
  if (!S.ev) return Promise.resolve();
  var id = S.ev.id;
  return Promise.all(EVENT_TABLES.map(function (t) { return DB.list(t, 'event_id', id); })).then(function (rr) {
    EVENT_TABLES.forEach(function (t, i) { S.db[t] = T(t).filter(function (r) { return r.event_id !== id; }).concat(rr[i]); });
    render();
  }).catch(function () {});
}

/* ================================================================ routing */
function route() {
  var un = /^#\/u\/([0-9a-f-]{36})/.exec(location.hash || '');
  if (un) { S.pubMode = 'u'; S.unsub = { id: un[1] }; render(); return DB.rpc('ed_unsubscribe', { p_rcpt: un[1] }).then(function (n) { S.unsub.done = true; S.unsub.org = n || ''; render(); }, function (e) { S.unsub.err = errMsg(e); render(); }); }
  var m = /^#\/(e|c|v|r|k|t)\/([a-z0-9-]+)/.exec(location.hash || '');
  var gm = m && /\/g\/([0-9a-f-]{36})/.exec(location.hash);
  if (gm) DB.rpc('ed_guest', { p_rcpt: gm[1] }).then(function (g) { if (g) S.guest = g; }, function () {});
  if (m) { S.pubMode = m[1]; S.pubSlug = m[2]; S.cardDone = false; render(); return loadPublic(); }
  if (S.pubMode && !window.ED_DEMO) { S.pubMode = ''; S.pub = null; }
  var w = /^#\/w\/([0-9a-f-]{36})/.exec(location.hash || '');
  if (w && S.acct && byId('ed_events', w[1])) openEvent(w[1], true);
  if (!S.loading) render();
}
window.addEventListener('hashchange', route);
function openEvent(id, fromRoute) {
  S.ev = byId('ed_events', id); S.evTab = 'overview'; S.sub = {}; S.calDay = null;
  render(); window.scrollTo(0, 0); refreshEvent();
}
function closeEvent() {
  S.ev = null;
  render(); window.scrollTo(0, 0);
}
/* The browser's Back button (and the Android back gesture) steps out one level inside the app instead of leaving it:
   an open form closes, then a meeting or a Settings section, then the event, then the tab goes back to Home.
   One extra history entry is kept while there is somewhere to step back to; Back on the Home screen leaves as usual. */
var HB = { armed: false, skip: 0 };
function navDeep() { return !!(S.acct && !S.loading && (S.sheet || S.mtg || S.ev || (S.tab && S.tab !== 'home') || (window.ED_DEMO && S.pubMode))); }
function navUrl() { return location.pathname + location.search + (S.ev && !window.ED_DEMO && !S.pubMode ? '#/w/' + S.ev.id : ''); }
function navUp() {
  if (S.sheet) { closeSheet(); return; }
  if (window.ED_DEMO && S.pubMode) { S.pubMode = ''; S.pub = null; if (S.pubFromEv) S.ev = byId('ed_events', S.pubFromEv) || null; return; }
  if (S.mtg) { S.mtg = null; return; }
  if (S.tab === 'settings') { if (S.setSec && !isDesk()) S.setSec = null; else { S.setSec = null; S.tab = S.prevTab && S.prevTab !== 'settings' ? S.prevTab : 'home'; } return; }
  if (S.ev) { S.ev = null; return; }
  S.tab = 'home';
}
function histSync() {
  if (!S.acct || (S.pubMode && !window.ED_DEMO)) return;
  try {
    var deep = navDeep();
    if (deep && !HB.armed) { history.pushState({ tt: 1 }, '', navUrl()); HB.armed = true; }
    else if (!deep && HB.armed && !HB.skip) { HB.armed = false; HB.skip = 1; history.back(); }
    else if (deep && HB.armed && !HB.skip && location.pathname + location.search + location.hash !== navUrl()) history.replaceState({ tt: 1 }, '', navUrl());
  } catch (e) {}
}
window.addEventListener('popstate', function (e) {
  if (HB.skip) { HB.skip = 0; HB.armed = false; histSync(); return; }
  if (e.state && e.state.tt) { HB.armed = true; return; }
  if (!HB.armed || !S.acct) return;
  HB.armed = false; navUp(); render(); window.scrollTo(0, 0);
});
function openPub(kind, slug) {
  S.pubFromEv = S.ev ? S.ev.id : null;
  if (window.ED_DEMO) { S.pubMode = kind; S.pubSlug = slug; S.cardDone = false; S.pub = null; render(); window.scrollTo(0, 0); loadPublic(); }
  else location.hash = '#/' + kind + '/' + slug;
}

/* ================================================================ render core */
/* ---------- desktop layout: same screens and features, arranged for a wide screen.
   On a computer (1100px and wider) each screen's sections ("Needs Attention", "Tasks"...) become blocks
   laid out side by side, long lists flow into two columns, and forms open as a panel on the right.
   Phones never run this, so the phone layout is untouched. Nothing here adds or removes a feature. */
var DESK = window.matchMedia ? window.matchMedia('(min-width: 1100px)') : null;
function isDesk() { return !!(DESK && DESK.matches); }
if (DESK) { var deskChange = function () { if (S.user || S.pubMode) render(); else document.body.classList.toggle('desk', isDesk()); }; if (DESK.addEventListener) DESK.addEventListener('change', deskChange); else if (DESK.addListener) DESK.addListener(deskChange); }
function deskLayout() {
  document.body.classList.toggle('desk', isDesk());
  if (!isDesk() || S.pubMode || !S.acct) return;
  var m = $('#app main'); if (!m) return;
  var kids = [].slice.call(m.children); if (kids.length < 2 || !kids.some(function (k) { return k.classList.contains('sec'); })) return;
  var blocks = [], cur = null;
  kids.forEach(function (k) {
    if (!cur || k.classList.contains('sec')) { cur = document.createElement('section'); cur.className = 'blk' + (k.classList.contains('sec') ? '' : ' lead'); blocks.push(cur); }
    cur.appendChild(k);
  });
  blocks.forEach(function (b) {
    var lists = [].slice.call(b.querySelectorAll(':scope > .list')), long = lists.some(function (l) { return l.children.length > 3; });
    var wide = b.classList.contains('lead') || long || b.querySelector('form, table, .toolbar, .search, input, select, textarea, .seg-tabs, .subtabs, .stats, .tvtable, .chips, .cal, .sharebar');
    if (wide) b.classList.add('wide');
    lists.forEach(function (l) { if (l.children.length > 3 && wide) l.classList.add('cols'); });
  });
  // Half-width blocks go in pairs; one left without a partner takes the full width, so nothing sits beside empty space.
  var run = [];
  blocks.concat([null]).forEach(function (b) {
    if (b && !b.classList.contains('wide')) { run.push(b); return; }
    if (run.length % 2) run[run.length - 1].classList.add('wide');
    run = [];
  });
  m.textContent = ''; blocks.forEach(function (b) { m.appendChild(b); }); m.classList.add('dgrid');
}
/* A long amount shrinks to fit its tile instead of being cut off. */
function fitStats() {
  $$('#app .stat .v').forEach(function (v) { var n = 0, fs = parseFloat(getComputedStyle(v).fontSize); while (v.scrollWidth > v.clientWidth + 1 && fs > 11 && n++ < 14) { fs -= 1; v.style.fontSize = fs + 'px'; } });
}
function render() {
  var h;
  if (S.tab === 'todo') S.tab = 'mine';
  if (S.acct && !canAdmin()) { if (S.tab === 'giving') S.tab = 'mine'; if (S.tab === 'directory' && S.dirTab === 'budget') S.dirTab = 'equipment'; if (S.ev && S.evTab === 'money') S.evTab = 'overview'; }
  if (S.pubMode) h = S.pubMode === 'u' ? viewUnsub() : S.pubMode === 'c' ? viewCard() : S.pubMode === 't' ? viewTestify() : S.pubMode === 'k' ? viewSelfCheckin() : viewPublic();
  else if (S.loading) h = '<div class="auth loading" role="status"><div class="logo">' + IC.logo + '</div><p class="muted">Loading your ministry…</p></div>';
  else if (!S.user) h = viewAuth();
  else if (!S.acct) h = viewSetup();
  else if (S.ev) h = viewWorkspace();
  else if (S.mtg && S.tab === 'board' && isBoard()) h = viewMeeting();
  else h = viewShell();
  var sideWas = $('#app .bottomnav'), sideTop = sideWas ? sideWas.scrollTop : 0, sideKind = sideWas && sideWas.querySelector('.navev') ? 1 : 0;
  $('#app').innerHTML = offlineBar() + h;
  // the sidebar keeps its place when a page is picked far down its list
  fitStats();
  histSync();
  var sideNow = $('#app .bottomnav'); if (sideNow && sideTop && (sideNow.querySelector('.navev') ? 1 : 0) === sideKind) sideNow.scrollTop = sideTop;
  if (S.formKeep) {
    var kf = $('#app form[data-form="' + S.formKeep.k + '"]'), kv = S.formKeep.v;
    if (!kf) S.formKeep = null;
    else Object.keys(kv).forEach(function (name) { kf.querySelectorAll('[name="' + name + '"]').forEach(function (el) {
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = [].concat(kv[name]).indexOf(el.value) >= 0; else if (!el.value && name !== 'code') el.value = kv[name]; }); });
  }
  document.body.classList.toggle('has-nav', !!(S.user && S.acct && !S.pubMode));
  document.body.classList.toggle('in-ev', !!(S.user && S.acct && S.ev && !S.pubMode));
  deskLayout();
  renderLayer();
  clearTimeout(S.badgeT); S.badgeT = setTimeout(setBadge, 800);
}
function renderLayer() {
  var layer = $('#layer'), sh = layer.querySelector('.sheet');
  if (S.sheet && sh && S.sheet.drawn) {
    sh.querySelectorAll('[data-save]').forEach(function (b) { b.disabled = S.busy; b.classList.toggle('saving', !!S.busy); });
  } else {
    layer.querySelectorAll('.scrim').forEach(function (x) { x.remove(); });
    if (S.sheet) {
      layer.insertAdjacentHTML('afterbegin', '<div class="scrim' + (S.sheet.cls ? ' ' + S.sheet.cls : '') + '" data-a="scrim"><div class="sheet' + (S.sheet.cls ? ' ' + S.sheet.cls : '') + '" role="dialog" aria-modal="true">' + sheetX() + S.sheet.html() + '<div class="err" hidden></div></div></div>');
      S.sheet.drawn = true; var dlg = layer.querySelector('.sheet'), f = layer.querySelector('[autofocus]'); dlg.tabIndex = -1; if (f && (window.innerWidth > 700 || S.sheet.focus)) f.focus(); else { try { dlg.focus({ preventScroll: true }); } catch (e) {} }
      if (S.sheet.after) S.sheet.after(layer.querySelector('.sheet'));
      refreshSheetErr();
    }
  }
  var dl = layer.querySelector('.sheet'), dh = dl && dl.querySelector('h3'); if (dh) dl.setAttribute('aria-label', dh.textContent);
  document.documentElement.classList.toggle('has-sheet', !!S.sheet);
  var appEl = $('#app'); if (appEl && 'inert' in appEl) appEl.inert = !!S.sheet; // screen readers and the Tab key stay inside the open form
  var t = layer.querySelector('.toast'), tmsg = UNDO ? UNDO.msg + 'Undo' : S.toast;
  if (t && t.textContent !== tmsg) { t.remove(); t = null; }
  if (UNDO && !t) layer.insertAdjacentHTML('beforeend', '<div class="toast" role="status"><span>' + esc(UNDO.msg) + '</span><button type="button" class="tundo" data-a="undo">Undo</button></div>');
  else if (S.toast && !t) layer.insertAdjacentHTML('beforeend', '<div class="toast" role="status">' + esc(S.toast) + '</div>');
  histSync();
}
function refreshSheetErr() { var e = $('#layer .sheet .err'); if (!e || !S.sheet) return; var was = e.hidden; e.hidden = !S.sheet.err; e.textContent = S.sheet.err || ''; if (S.sheet.err) { e.setAttribute('role', 'alert'); if (was && e.scrollIntoView) e.scrollIntoView({ block: 'nearest' }); } }
function openSheet(html, onSave, extra) { if (!S.sheet) sheetFrom = focusKey(document.activeElement); S.sheet = Object.assign({ html: typeof html === 'function' ? html : function () { return html; }, save: onSave, err: '' }, extra || {}); renderLayer(); }
var sheetFrom = '';
function focusKey(el) { if (!el || !el.getAttribute || !el.getAttribute('data-a') || el.closest('#layer')) return ''; return ['data-a', 'data-id', 'data-v', 'data-k'].map(function (k) { var v = el.getAttribute(k); return v == null ? '' : '[' + k + '="' + String(v).replace(/["\\]/g, '') + '"]'; }).join(''); }
function closeSheet() { S.sheet = null; renderLayer(); var k = sheetFrom; sheetFrom = ''; if (k) setTimeout(function () { if (S.sheet) return; var el = null; try { el = document.querySelector('#app ' + k); } catch (e) {} if (el && document.activeElement === document.body) { try { el.focus({ preventScroll: true }); } catch (e) {} } }, 60); }
function redrawSheet() { if (!S.sheet) return; var sh = $('#layer .sheet'); if (sh && S.sheet.drawn) { sh.innerHTML = sheetX() + S.sheet.html() + '<div class="err" role="alert" hidden></div>'; if (S.sheet.after) S.sheet.after(sh); refreshSheetErr(); } else { S.sheet.drawn = false; renderLayer(); } }
// Every form and pop-up has an X at the top right that closes it (search has Done beside the box instead).
function sheetX() { return S.sheet && S.sheet.cls === 'searchsheet' ? '' : '<div class="sheetxw"><button type="button" class="sheetx" data-a="close" aria-label="Close">' + IC.close + '</button></div>'; }
function sheetErr(m) { S.sheet.err = m; refreshSheetErr(); }
/* Money boxes: anything that isn't a plain amount of zero or more is refused with a message, instead of being saved as $0. */
/* Phone numbers are kept one way, (555) 555-0100, and an email has to look like an email.
   A number typed with a country code other than 1 (it starts with +) is left as typed. */
function fmtPhone(p) {
  var s = String(p || '').trim(); if (!s) return '';
  if (s.charAt(0) === '+' && !/^\+1/.test(s.replace(/[^+\d]/g, ''))) return s;
  var d = s.replace(/\D/g, ''); if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
  return d.length === 10 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : s;
}
function okPhone(p) { var s = String(p || '').trim(); if (!s) return true; if (s.charAt(0) === '+' && !/^\+1/.test(s.replace(/[^+\d]/g, ''))) return s.replace(/\D/g, '').length >= 8; return /^\(\d{3}\) \d{3}-\d{4}$/.test(fmtPhone(s)); }
function okEmail(e) { var s = String(e || '').trim(); return !s || (s.length <= 254 && /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(s) && s.indexOf('..') < 0); }
// the first phone or email box in a form that is filled in wrong, as a sentence to show; '' when all are fine
function badContact(root) {
  var out = ''; if (!root) return out;
  $$('input[type="tel"], input[type="email"]', root).forEach(function (el) {
    if (out || el.disabled || !el.value.trim()) return;
    var tel = el.type === 'tel', ok = tel ? okPhone(el.value) : okEmail(el.value); if (ok) return;
    var lab = el.id && root.querySelector('label[for="' + el.id + '"]'), name = lab ? lab.textContent.trim() : tel ? 'Phone' : 'Email';
    out = tel ? name + ' needs all 10 digits, like (555) 555-0100.' : name + ' doesn’t look like an email address. Check it, like name@example.com.';
  });
  return out;
}
// shape a phone number while it is typed, as long as the person is typing at the end of the box
function livePhone(el, ev) {
  if (ev && /^delete/.test(ev.inputType || '')) return;
  var v = el.value; if (v.charAt(0) === '+' || el.selectionStart !== v.length) return;
  var d = v.replace(/\D/g, ''); if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
  if (d.length > 10 || !d.length) return;
  var f = d.length < 4 ? d : d.length < 7 ? '(' + d.slice(0, 3) + ') ' + d.slice(3) : '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6);
  if (f !== v) el.value = f;
}
document.addEventListener('input', function (ev) { var t = ev.target; if (t && t.tagName === 'INPUT' && t.type === 'tel' && !t.hasAttribute('data-raw')) livePhone(t, ev); });
document.addEventListener('focusout', function (ev) { var t = ev.target; if (t && t.tagName === 'INPUT' && t.type === 'tel' && !t.hasAttribute('data-raw') && t.value) { var f = fmtPhone(t.value); if (f !== t.value) t.value = f; } });
function badMoney() {
  var out = '';
  $$('#layer .sheet input[inputmode="decimal"]').forEach(function (el) {
    var v = el.value.trim().replace(/^\$\s*/, ''); if (out || v === '') return;
    if (!/^(\d{1,3}(,\d{3})+|\d+)?(\.\d*)?$/.test(v) || !/\d/.test(v)) {
      var lab = el.id && document.querySelector('#layer label[for="' + el.id + '"]');
      out = (lab ? lab.textContent.trim() : 'The amount') + ' needs to be a dollar amount of 0 or more, like 125 or 125.50.';
      try { el.focus(); } catch (e) {}
    }
  });
  return out;
}
function ask(msg, yes, fn, sub) {
  openSheet('<h3>' + esc(msg) + '</h3>' + (sub ? '<p class="lead">' + esc(sub) + '</p>' : '') + '<div class="acts askacts"><button class="btn plain" data-a="close">Cancel</button><span class="grow"></span><button class="btn" data-save data-a="sheet-save">' + esc(yes) + '</button></div>',
    function () { S.sheet = null; renderLayer(); var p = fn(); if (p && p.catch) p.catch(function () {}); });
}

/* ---------- small building blocks */
function head(title, sub, left, right, eyebrow, titleAct) {
  var t = titleAct ? '<button class="htbtn" data-a="' + titleAct + '"><h1>' + esc(title) + '</h1>' + IC.down + '</button>' : '<h1>' + esc(title) + '</h1>';
  return '<header class="top"><div class="hrow">' + (left || '') + '<div class="htxt">' + (eyebrow ? '<div class="eyebrow">' + esc(eyebrow) + '</div>' : '') + t + '</div>' +
    '<div class="hact">' + (DB.mode === 'demo' ? '<span class="demo-flag">Demo</span>' : '') + (right || '') + '</div></div>' + (sub ? '<div class="hsub">' + esc(sub) + '</div>' : '') + '</header>';
}
function tabs(list, cur, act, cls) {
  return '<nav class="' + (cls || 'tabs') + '" role="tablist">' + list.map(function (t) {
    return '<button role="tab" aria-selected="' + (t[0] === cur) + '" data-a="' + act + '" data-v="' + t[0] + '">' + esc(t[1]) + '</button>';
  }).join('') + '</nav>';
}
function secHead(title, right, sub) { return '<div class="sec"><h2>' + esc(title) + (sub ? ' <small>' + esc(sub) + '</small>' : '') + '</h2>' + (right || '') + '</div>'; }
function addBtn(label, act, id, cls, pl) { return '<button class="btn sm addb ' + (cls || '') + '" data-a="' + act + '"' + (id ? ' data-id="' + esc(id) + '"' : '') + (pl ? ' data-pl="' + esc(pl) + '"' : '') + '>' + IC.plus + ' ' + esc(label) + '</button>'; }
function listBox(rows, empty) { return rows.length ? '<div class="list">' + rows.join('') + '</div>' : '<div class="empty card">' + empty + '</div>'; }
function row(o) {
  var tag = o.act ? 'button' : 'div';
  return '<' + tag + ' class="row' + (o.cls ? ' ' + o.cls : '') + '"' + (o.act ? ' data-a="' + o.act + '" data-id="' + esc(o.id) + '"' + (o.t ? ' data-t="' + esc(o.t) + '"' : '') : '') + '>' + (o.lead || '') +
    '<div class="main"><div class="t">' + o.title + '</div>' + (o.sub ? '<div class="s">' + o.sub + '</div>' : '') + '</div>' + (o.right || '') + (o.act ? '<span class="chev">' + IC.chev + '</span>' : '') + '</' + tag + '>';
}
function pill(text, kind) { return text ? '<span class="pill ' + (kind || '') + '">' + esc(text) + '</span>' : ''; }
function payPill(s, due) { var late = due && s !== 'Paid In Full' && due < TODAY; return pill(late ? 'Overdue' : s, s === 'Paid In Full' ? 'green' : late ? 'red' : s === 'Deposit Paid' ? 'amber' : ''); }
function stat(k, v, hl) { return '<div class="stat' + (hl ? ' hl' : '') + '"><div class="k">' + esc(k) + '</div><div class="v">' + v + '</div></div>'; }
function meter(a, b) { var p = b ? Math.min(100, Math.round(100 * a / b)) : 0; return '<div class="meter" role="img" aria-label="' + p + '% done"><i style="width:' + p + '%"></i></div>'; }
function ck(on, act, id, label) { return '<button class="ck' + (on ? ' on' : '') + '" data-a="' + act + '" data-id="' + esc(id) + '" aria-pressed="' + !!on + '" aria-label="' + esc(label || 'Done') + '">' + (on ? IC.check : '') + '</button>'; }
function actions(r) {
  var b = [];
  if (r.phone) { b.push('<a class="act" href="tel:' + esc(digits(r.phone)) + '">' + IC.phone + 'Call</a>'); b.push('<button class="act" data-a="text-from" data-v="' + esc(r.phone) + '" data-id="' + esc(r.name || '') + '">' + IC.text + 'Text</button>'); }
  if (r.email) b.push('<a class="act" href="mailto:' + esc(r.email) + '">' + IC.mail + 'Email</a>');
  if (r.address) b.push('<a class="act" href="' + esc(mapUrl(r.address)) + '" target="_blank" rel="noopener">' + IC.pin + 'Map</a>');
  if (r.website) b.push('<a class="act" href="' + esc(webUrl(r.website)) + '" target="_blank" rel="noopener">' + IC.web + 'Website</a>');
  return b.length ? '<div class="acts-row">' + b.join('') + '</div>' : '';
}
function infoList(pairs) {
  var p = pairs.filter(function (x) { return x[1] !== '' && x[1] != null; });
  return p.length ? '<dl class="info">' + p.map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + (x[2] ? x[1] : esc(x[1])) + '</dd>'; }).join('') + '</dl>' : '';
}
