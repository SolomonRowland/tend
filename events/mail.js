/* Table & Task: designed emails for an event (invite, photo story, letter, reminder, thank-you).
   The logo comes from the ministry profile; the date, place and words come from the event.
   mailHtml() builds the email; the rest is the screen for writing, previewing and sending one.
   Real sending goes through the ed-mail function (see supabase/EMAIL.md); the demo only pretends. */
var MAIL_TPL = [
  ['invite', 'Invitation', 'A classic invite with your logo, the details and a big button.'],
  ['photo', 'Photo Story', 'Leads with a large photo, then your heart for this year.'],
  ['letter', 'Personal Letter', 'Reads like a note from your ministry. Simple and warm.'],
  ['reminder', 'Reminder', 'Big date up top. For the week before.'],
  ['thanks', 'Thank You', 'For after the event: thanks, photos and what’s next.'],
  ['savedate', 'Save The Date', 'One big date and one line. For the first announcement.'],
  ['volunteer', 'Volunteer Call', 'Lists the spots still open with a sign-up button.'],
  ['week', 'Event Week', 'The schedule day by day, plus what to know before coming.'],
  ['confirm', 'You’re Registered', 'A confirmation for people who signed up, with a link to change it.'],
  ['update', 'Ministry Update', 'A newsletter from the ministry. Leaves out the event details.'],
  ['custom', 'Build Your Own', 'Your own layout: choose the parts and their order, and add a collage of up to six photos.']
];
/* The look of an email: logo on or off, a heading font, a fill color (bands and buttons) and a text color.
   Fonts are ones every mail app already has, because an email cannot load its own. */
var MAIL_PARTS = [['headline', 'Headline'], ['message', 'Message'], ['collage', 'Photo Collage'], ['details', 'Date And Place'], ['note', 'Closing Note'], ['button', 'Buttons']];
var MAIL_COLLAGE = [['grid', 'Even Grid'], ['hero', 'One Large, Rest Below'], ['side', 'One Large, Rest Beside'], ['stack', 'One Per Row']];
var MAIL_TOPS = [['band', 'Color Band With Logo'], ['plain', 'Logo On White'], ['none', 'No Top']];
function mailMaxPhotos(m) { return m && MAIL_PRO[m.template] ? MAIL_PRO[m.template].photos.length : m && m.template === 'custom' ? 6 : 3; }
// The order of the parts in a Build Your Own email. A part that is switched off keeps its place with a dash in front.
function mailParts(f) {
  var out = [], seen = {};
  ((f || {}).parts || []).forEach(function (p) { var k = String(p).replace(/^-/, ''); if (!seen[k] && MAIL_PARTS.some(function (x) { return x[0] === k; })) { seen[k] = 1; out.push([k, String(p).charAt(0) !== '-']); } });
  MAIL_PARTS.forEach(function (x) { if (!seen[x[0]]) out.push([x[0], x[0] !== 'note']); });
  return out;
}
function mailPartsSave(f, list) { f.parts = list.map(function (p) { return (p[1] ? '' : '-') + p[0]; }); }
/* Where each photo sits in the collage, on a canvas 1072 wide: [x, y, w, h] for each photo, and the total height. */
function mailCollageRects(layout, n) {
  var W = 1072, g = 12, out = [], y = 0;
  var row = function (k, ratio) { var w = (W - g * (k - 1)) / k, h = Math.round(w * ratio); for (var i = 0; i < k; i++) out.push([Math.round(i * (w + g)), y, Math.round(w), h]); y += h + g; };
  var rows = function (k) { ({ 0: [], 1: [1], 2: [2], 3: [3], 4: [2, 2], 5: [2, 3], 6: [3, 3] }[k] || []).forEach(function (c) { row(c, c === 1 ? 0.6 : c === 2 ? 0.75 : 0.9); }); };
  n = Math.max(0, Math.min(6, n));
  if (layout === 'stack') { for (var i = 0; i < n; i++) row(1, 0.62); }
  else if (layout === 'hero' && n > 1) { row(1, 0.6); rows(n - 1); }
  else if (layout === 'side' && n > 2) {
    var k = n === 4 ? 3 : 2, bw = Math.round((W - g) * 0.64), sw = W - g - bw, H = Math.round(bw * 0.86), sh = (H - g * (k - 1)) / k;
    out.push([0, 0, bw, H]); for (var j = 0; j < k; j++) out.push([bw + g, Math.round(j * (sh + g)), sw, Math.round(sh)]);
    y = H + g; rows(n - 1 - k);
  } else rows(n);
  return { w: W, h: Math.max(1, y - g), rects: out };
}
function mailCollageKey(m) { return (m.fields.collage || 'grid') + '|' + (m.fields.photos || []).join('|'); }
// Email programs can't be trusted to crop photos, so the collage is drawn once as a single picture.
function mailCollage(m) {
  var ph = (m.fields.photos || []).slice(0, 6), key = mailCollageKey(m);
  if (m.template !== 'custom' || !ph.length) { return Promise.resolve(''); }
  if (S.mailCol && S.mailCol.key === key) return Promise.resolve(S.mailCol.data);
  return Promise.all(ph.map(function (u) { return new Promise(function (ok, no) { var im = new Image(); if (!/^data:/.test(u)) im.crossOrigin = 'anonymous'; im.onload = function () { ok(im); }; im.onerror = function () { no(new Error('photo')); }; im.src = u; }); })).then(function (ims) {
    var L = mailCollageRects(m.fields.collage || 'grid', ims.length), c = document.createElement('canvas'); c.width = L.w; c.height = L.h;
    var x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, L.w, L.h);
    var rr = function (a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
    L.rects.forEach(function (r, i) {
      var im = ims[i], s = Math.max(r[2] / im.width, r[3] / im.height), sw = r[2] / s, sh = r[3] / s;
      x.save(); rr(r[0], r[1], r[2], r[3], 18); x.clip(); x.drawImage(im, (im.width - sw) / 2, (im.height - sh) * 0.4, sw, sh, r[0], r[1], r[2], r[3]); x.restore();
    });
    var data = c.toDataURL('image/jpeg', 0.86); S.mailCol = { key: key, data: data, h: L.h }; return data;
  }).catch(function () { S.mailCol = { key: key, data: '' }; return ''; });
}
function mailCollageNow(m) { return S.mailCol && S.mailCol.key === mailCollageKey(m) ? S.mailCol.data : ''; }
var MAIL_FONTS = [['classic', 'Classic', 'Georgia,Times New Roman,serif'], ['modern', 'Modern', '-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif'], ['elegant', 'Elegant', 'Palatino Linotype,Book Antiqua,Palatino,Georgia,serif'], ['friendly', 'Friendly', 'Trebuchet MS,Verdana,Arial,sans-serif'], ['strong', 'Strong', 'Arial Black,Arial,Helvetica,sans-serif']];
function mailHex(v, def) { return /^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v) : def; }
function mailLum(hex) { var c = [1, 3, 5].map(function (i) { var x = parseInt(hex.substr(i, 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function mailContrast(a, b) { var x = mailLum(a), y = mailLum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function mailOn(hex) { return mailContrast(hex, '#ffffff') >= mailContrast(hex, '#121417') ? '#ffffff' : '#121417'; }
function mailMix(hex, k) { return '#' + [1, 3, 5].map(function (i) { var x = Math.round(parseInt(hex.substr(i, 2), 16) * (1 - k) + 255 * k); return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
function mailStyle(st) { st = st || {}; return { logo: st.logo !== false, font: MAIL_FONTS.some(function (f) { return f[0] === st.font; }) ? st.font : 'classic', fill: mailHex(st.fill, MAIL_RED), text: mailHex(st.text, MAIL_INK) }; }
// Words that would be hard to read get flagged before the email goes out.
function mailStyleWarn(st) {
  st = mailStyle(st);
  if (mailContrast(st.text, '#ffffff') < 4.5) return 'The text color is too light to read on a white page. Pick a darker one.';
  return '';
}
var MAIL_LINKS = [['r', 'RSVP page'], ['v', 'Volunteer sign-up'], ['e', 'Event page (RSVP and volunteer)'], ['t', 'Share a testimony page'], ['give', 'Online giving link']];
var MAIL_RED = '#D7131D', MAIL_INK = '#121417', MAIL_MUTED = '#5E6570';

function mailEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function mailParas(s, style) { return String(s || '').split(/\n\s*\n|\n/).map(function (p) { return p.trim(); }).filter(Boolean).map(function (p) { return '<p style="margin:0 0 14px;' + style + '">' + mailEsc(p) + '</p>'; }).join(''); }

/* d: { org:{name,logo,address,email,phone,website}, ev:{title,when,time,where,address,start}, headline, message, button, url, photos:[url] }
   Left in for the sender to fill per person: {{first_name}}, {{guest}} (added to links), {{unsub_url}}. */
function mailHtml(tpl, d) {
  var o = d.org || {}, e = d.ev || {}, ph = (d.photos || []).filter(Boolean).slice(0, tpl === 'custom' || MAIL_PRO[tpl] ? 6 : 3);
  var st = mailStyle(d.style), acc = st.fill, ink = st.text, onAcc = mailOn(acc), onInk = mailOn(ink), tint = mailMix(acc, 0.93), accText = mailContrast(acc, '#ffffff') >= 3 ? acc : ink, soft = mailMix(acc, onAcc === '#ffffff' ? 0.8 : 0.0), bodyCol = d.style && d.style.text ? ink : '#2B3037';
  if (onAcc !== '#ffffff') soft = ink;
  var sans = 'font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;', serif = 'font-family:' + MAIL_FONTS.find(function (f) { return f[0] === st.font; })[2] + ';';
  var logo = function (h, light, band) { if (!st.logo) return light ? '<span style="' + serif + 'font-size:20px;font-weight:bold;color:' + (band || onAcc) + '">' + mailEsc(o.name) + '</span>' : ''; return o.logo ? '<img src="' + mailEsc(o.logo) + '" alt="' + mailEsc(o.name) + '" height="' + h + '" style="height:' + h + 'px;width:auto;max-width:220px;border:0;display:inline-block;border-radius:8px">' : '<span style="' + serif + 'font-size:22px;font-weight:bold;color:' + (light ? (band || onAcc) : ink) + '">' + mailEsc(o.name) + '</span>'; };
  var btn1 = function (dark) { return d.button && d.url ? '<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:8px auto 4px"><tr><td align="center" bgcolor="' + (dark ? ink : acc) + '" style="border-radius:999px"><a href="' + mailEsc(d.url) + '" style="display:inline-block;padding:14px 34px;' + sans + 'font-size:16px;font-weight:bold;color:' + (dark ? onInk : onAcc) + ';text-decoration:none;border-radius:999px">' + mailEsc(d.button) + '</a></td></tr></table>' : ''; };
  var btn2 = function () { return d.button2 && d.url2 ? '<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:10px auto 4px"><tr><td align="center" style="border-radius:999px;border:2px solid ' + accText + '"><a href="' + mailEsc(d.url2) + '" style="display:inline-block;padding:11px 30px;' + sans + 'font-size:15px;font-weight:bold;color:' + accText + ';text-decoration:none;border-radius:999px">' + mailEsc(d.button2) + '</a></td></tr></table>' : ''; };
  var qrs = function () {
    var q = (d.qrs || []).filter(function (x) { return x && x.img; }).slice(0, 2); if (!q.length) return '';
    return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:18px auto 0"><tr>' + q.map(function (x) {
      return '<td align="center" valign="top" style="padding:0 8px"><img src="' + mailEsc(x.img) + '" alt="QR code: ' + mailEsc(x.label) + '" width="96" height="96" style="width:96px;height:96px;display:block;border:1px solid #E7E2DC;background:#ffffff;padding:5px;border-radius:10px"><div style="' + sans + 'font-size:12px;line-height:1.4;color:' + MAIL_MUTED + ';margin-top:6px;max-width:108px">' + mailEsc(x.label) + '</div></td>';
    }).join('') + '</tr></table>';
  };
  // Two buttons sit left and right, each with its own QR code under it.
  var btn = function (dark) {
    if (!(d.button && d.url && d.button2 && d.url2)) return btn1(dark) + btn2() + qrs();
    var q = (d.qrs || []).filter(function (x) { return x && x.img; }), two = q.length === 2;
    var qr = function (x) { return '<img src="' + mailEsc(x.img) + '" alt="QR code: ' + mailEsc(x.label) + '" width="96" height="96" style="width:96px;height:96px;display:block;margin:14px auto 0;border:1px solid #E7E2DC;background:#ffffff;padding:5px;border-radius:10px"><div style="' + sans + 'font-size:12px;line-height:1.4;color:' + MAIL_MUTED + ';margin-top:6px;text-align:center">' + mailEsc(x.label) + '</div>'; };
    var cell = function (label, url, solid) {
      return '<td width="48%" align="center" valign="middle" height="48" ' + (solid ? 'bgcolor="' + (dark ? ink : acc) + '" style="border-radius:14px;border:2px solid ' + (dark ? ink : acc) + '"' : 'style="border-radius:14px;border:2px solid ' + accText + '"') + '><a href="' + mailEsc(url) + '" style="display:block;padding:10px 8px;' + sans + 'font-size:15px;line-height:1.25;font-weight:bold;color:' + (solid ? (dark ? onInk : onAcc) : accText) + ';text-decoration:none">' + mailEsc(label) + '</a></td>';
    };
    var gap = '<td width="4%" style="font-size:0;line-height:0">&nbsp;</td>';
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 4px;border-collapse:separate"><tr>' + cell(d.button, d.url, true) + gap + cell(d.button2, d.url2, false) + '</tr>' +
      (two ? '<tr><td align="center" valign="top">' + qr(q[0]) + '</td>' + gap + '<td align="center" valign="top">' + qr(q[1]) + '</td></tr>' : '') + '</table>' + (two ? '' : qrs());
  };
  var list = function (title, rows) { return rows && rows.length ? '<div style="' + sans + 'font-size:11px;font-weight:bold;letter-spacing:1.2px;text-transform:uppercase;color:' + accText + ';margin:4px 0 8px">' + mailEsc(title) + '</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px">' + rows.map(function (r) { return '<tr><td style="padding:10px 14px;border:1px solid #E7E2DC;border-radius:10px;' + sans + 'font-size:15px;line-height:1.4;color:' + ink + '"><b>' + mailEsc(r[0]) + '</b>' + (r[1] ? '<br><span style="font-size:13px;color:' + MAIL_MUTED + '">' + mailEsc(r[1]) + '</span>' : '') + '</td></tr><tr><td style="height:6px;line-height:6px;font-size:0">&nbsp;</td></tr>'; }).join('') + '</table>' : ''; };
  var bigDate = function (bg) { var dt = e.start ? new Date(e.start + 'T12:00:00') : null; return dt ? '<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td align="center" bgcolor="' + (bg || '#ffffff') + '" style="border-radius:14px;padding:10px 22px"><div style="' + sans + 'font-size:13px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:' + accText + '">' + dt.toLocaleDateString('en-US', { month: 'short' }) + '</div><div style="' + serif + 'font-size:42px;line-height:1;font-weight:bold;color:' + ink + '">' + dt.getDate() + '</div></td></tr></table>' : ''; };
  var details = function () {
    var r = [['When', [e.when, e.time].filter(Boolean).join(' · ')], ['Sessions', (e.sessions || []).slice(0, 12).join('\n')], ['Where', [e.where, e.address].filter(Boolean).join(', ')]].filter(function (x) { return x[1]; });
    return r.length ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' + tint + ';border-radius:12px;margin:6px 0 20px">' + r.map(function (x, i) {
      return '<tr><td style="padding:' + (i ? '0' : '14px') + ' 18px ' + (i === r.length - 1 ? '14px' : '10px') + ';' + sans + 'font-size:15px;line-height:1.45;color:' + ink + '"><span style="display:block;font-size:11px;font-weight:bold;letter-spacing:1.2px;text-transform:uppercase;color:' + accText + '">' + x[0] + '</span>' + mailEsc(x[1]).replace(/\n/g, '<br>') + '</td></tr>';
    }).join('') + '</table>' : '';
  };
  var img = function (u, w) { return '<img src="' + mailEsc(u) + '" alt="" width="' + w + '" style="width:100%;max-width:' + w + 'px;height:auto;display:block;border:0;border-radius:10px">'; };
  var photoRow = function (list) {
    if (!list.length) return '';
    if (list.length === 1) return '<div style="margin:4px 0 20px">' + img(list[0], 536) + '</div>';
    var w = Math.floor((536 - 8 * (list.length - 1)) / list.length);
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px"><tr>' + list.map(function (u, i) { return '<td width="' + Math.round(100 / list.length) + '%" valign="top" style="padding-' + (i ? 'left' : 'right') + ':' + (i && i < list.length - 1 ? '4px;padding-right:4px' : '4px') + '">' + img(u, w) + '</td>'; }).join('') + '</tr></table>';
  };
  // Testimonies the sender ticked, as quotes.
  var tms = function () {
    var l = (d.testimonies || []).filter(function (x) { return x && x.body; }); if (!l.length) return '';
    return '<div style="' + sans + 'font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:' + accText + ';text-align:center;margin:6px 0 12px">' + (l.length > 1 ? 'Testimonies' : 'A Testimony') + '</div>' + l.map(function (x) {
      return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px"><tr><td width="4" bgcolor="' + acc + '" style="width:4px;background:' + acc + ';font-size:0;line-height:0">&nbsp;</td><td bgcolor="' + tint + '" style="background:' + tint + ';padding:14px 16px">' +
        '<div style="' + serif + 'font-size:16px;line-height:1.55;font-style:italic;color:' + ink + '">“' + mailEsc(x.body).replace(/\n+/g, '<br>') + '”</div><div style="' + sans + 'font-size:13px;font-weight:bold;color:' + MAIL_MUTED + ';margin-top:8px">' + mailEsc(x.name || 'Anonymous') + '</div></td></tr></table>'; }).join('') + '<div style="height:8px;line-height:8px;font-size:0">&nbsp;</div>';
  };
  var body = 'font-size:16px;line-height:1.6;color:' + bodyCol + ';' + sans, h1 = function (color, size) { return '<h1 style="margin:0 0 12px;' + serif + 'font-size:' + (size || 30) + 'px;line-height:1.2;font-weight:bold;color:' + (color || ink) + '">' + mailEsc(d.headline || e.title) + '</h1>'; };
  var eyebrow = function (t, color) { return '<div style="' + sans + 'font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:' + (color || accText) + ';margin:0 0 8px">' + mailEsc(t) + '</div>'; };
  var top = '', inner = '', bare = false;
  if (tpl === 'photo') {
    top = '<tr><td align="center" style="padding:22px 32px 16px">' + logo(48) + '</td></tr>' + (ph[0] ? '<tr><td><img src="' + mailEsc(ph[0]) + '" alt="" width="600" style="width:100%;max-width:600px;height:auto;display:block;border:0"></td></tr>' : '');
    inner = eyebrow(o.name) + h1() + mailParas(d.message, body) + photoRow(ph.slice(1)) + details() + btn();
  } else if (tpl === 'letter') {
    top = '<tr><td style="padding:30px 32px 0">' + logo(44) + '</td></tr>';
    inner = '<p style="margin:0 0 14px;' + serif + 'font-size:18px;line-height:1.6;color:' + ink + '">Dear {{first_name}},</p>' + mailParas(d.message, serif + 'font-size:17px;line-height:1.7;color:' + bodyCol) +
      '<p style="margin:0 0 20px;' + serif + 'font-size:17px;line-height:1.6;color:' + ink + '">With love,<br><b>' + mailEsc(o.name) + '</b></p>' + '<div style="border-top:1px solid #E7E2DC;margin:0 0 18px"></div>' +
      '<div style="' + serif + 'font-size:20px;font-weight:bold;color:' + ink + ';margin:0 0 10px">' + mailEsc(d.headline || e.title) + '</div>' + details() + photoRow(ph) + btn(true);
  } else if (tpl === 'reminder') {
    top = '<tr><td align="center" bgcolor="' + acc + '" style="padding:26px 32px 28px;background:' + acc + '">' + logo(44, true) + '<div style="' + sans + 'font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:' + soft + ';margin:16px 0 10px">It’s Almost Here</div>' +
      bigDate() + '</td></tr>';
    inner = h1() + details() + mailParas(d.message, body) + photoRow(ph) + btn();
  } else if (tpl === 'thanks') {
    top = '<tr><td align="center" bgcolor="' + ink + '" style="padding:30px 32px;background:' + ink + '">' + logo(44, true, onInk) + '<div style="' + serif + 'font-size:34px;font-weight:bold;color:' + onInk + ';margin:16px 0 0">Thank You</div></td></tr>';
    inner = eyebrow(e.title) + '<div style="' + serif + 'font-size:24px;line-height:1.25;font-weight:bold;color:' + ink + ';margin:0 0 12px">' + mailEsc(d.headline || 'Look what God did') + '</div>' + mailParas(d.message, body) + photoRow(ph) + btn();
  } else if (tpl === 'savedate') {
    top = '<tr><td align="center" bgcolor="' + acc + '" style="padding:30px 32px 34px;background:' + acc + '">' + logo(44, true) + '<div style="' + sans + 'font-size:12px;font-weight:bold;letter-spacing:3px;text-transform:uppercase;color:' + soft + ';margin:18px 0 12px">Save The Date</div>' + bigDate() +
      '<div style="' + serif + 'font-size:30px;line-height:1.2;font-weight:bold;color:' + onAcc + ';margin:16px 0 0">' + mailEsc(d.headline || e.title) + '</div>' + (e.when ? '<div style="' + sans + 'font-size:15px;color:' + onAcc + ';margin:8px 0 0">' + mailEsc([e.when, e.where].filter(Boolean).join(' · ')) + '</div>' : '') + '</td></tr>';
    inner = '<div style="text-align:center">' + mailParas(d.message, body) + '</div>' + photoRow(ph) + btn();
  } else if (tpl === 'volunteer') {
    top = '<tr><td align="center" bgcolor="' + ink + '" style="padding:28px 32px;background:' + ink + '">' + logo(44, true, onInk) + '<div style="' + sans + 'font-size:12px;font-weight:bold;letter-spacing:3px;text-transform:uppercase;color:' + onInk + ';opacity:.8;margin:16px 0 6px">We Need You</div><div style="' + serif + 'font-size:30px;line-height:1.2;font-weight:bold;color:' + onInk + '">' + mailEsc(d.headline || 'Serve With Us') + '</div></td></tr>';
    inner = eyebrow(e.title) + mailParas(d.message, body) + list('Spots Still Open', (e.shifts || []).slice(0, 8)) + details() + photoRow(ph) + btn();
  } else if (tpl === 'week') {
    top = '<tr><td bgcolor="' + acc + '" style="padding:22px 32px;background:' + acc + '"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td valign="middle">' + logo(40, true) + '<div style="' + sans + 'font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:' + soft + ';margin:12px 0 4px">This Week</div><div style="' + serif + 'font-size:26px;line-height:1.2;font-weight:bold;color:' + onAcc + '">' + mailEsc(d.headline || e.title) + '</div></td><td width="96" valign="middle" align="right">' + bigDate() + '</td></tr></table></td></tr>';
    inner = list('The Schedule', (e.days || []).slice(0, 10)) + (!(e.days || []).length ? details() : '') + '<div style="' + serif + 'font-size:20px;font-weight:bold;color:' + ink + ';margin:0 0 10px">What To Know</div>' + mailParas(d.message, body) +
      ([e.where, e.address].filter(Boolean).length ? '<p style="margin:0 0 18px;' + body + '"><b>Where:</b> ' + mailEsc([e.where, e.address].filter(Boolean).join(', ')) + '</p>' : '') + photoRow(ph) + btn();
  } else if (tpl === 'confirm') {
    top = '<tr><td align="center" style="padding:30px 32px 0">' + logo(44) + '<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:18px auto 0"><tr><td align="center" width="56" height="56" bgcolor="' + acc + '" style="border-radius:28px;' + sans + 'font-size:30px;line-height:56px;font-weight:bold;color:' + onAcc + '">&#10003;</td></tr></table></td></tr>';
    inner = '<div style="text-align:center">' + eyebrow('You’re Registered') + h1(null, 28) + '</div><p style="margin:0 0 14px;' + body + '">Hi {{first_name}},</p>' + mailParas(d.message, body) + details() + photoRow(ph) + btn();
  } else if (tpl === 'update') {
    top = '<tr><td style="padding:26px 32px 18px;border-bottom:4px solid ' + acc + '"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td valign="middle">' + (logo(44) || '<span style="' + serif + 'font-size:22px;font-weight:bold;color:' + ink + '">' + mailEsc(o.name) + '</span>') + '</td><td valign="middle" align="right" style="' + sans + 'font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:' + accText + '">' + mailEsc(d.month || '') + '</td></tr></table></td></tr>';
    inner = h1(null, 30) + (ph[0] ? '<div style="margin:4px 0 20px">' + img(ph[0], 536) + '</div>' : '') + mailParas(d.message, body) + photoRow(ph.slice(1)) + btn();
  } else if (MAIL_PRO[tpl]) {
    bare = true;
    top = mailPro(tpl, d, { sans: sans, serif: serif, acc: acc, ink: ink, onAcc: onAcc, onInk: onInk, tint: tint, accText: accText, bodyCol: bodyCol, blush: mailMix(acc, 0.66), details: function () { return tms() + details(); }, btn: btn,
      logoImg: function (h) { return st.logo && o.logo ? logo(h) : ''; }, logoBand: function (h) { return logo(h, true) || '<span style="' + serif + 'font-size:22px;font-weight:bold;color:' + onAcc + '">' + mailEsc(o.name) + '</span>'; } });
  } else if (tpl === 'custom') {
    var lg = logo(52) || '<span style="' + serif + 'font-size:22px;font-weight:bold;color:' + ink + '">' + mailEsc(o.name) + '</span>';
    top = d.top === 'none' ? '' : d.top === 'plain' ? '<tr><td align="center" style="padding:26px 32px 0">' + lg + '</td></tr>' : '<tr><td align="center" bgcolor="' + acc + '" style="padding:26px 32px;background:' + acc + '">' + logo(52, true) + '</td></tr>';
    var part = {
      headline: function () { return d.headline ? '<div style="text-align:center">' + h1(null, 30) + '</div>' : ''; },
      message: function () { return mailParas(d.message, body); },
      collage: function () { return !ph.length ? '' : d.collage ? '<div style="margin:4px 0 20px"><img src="' + mailEsc(d.collage) + '" alt="Photos" width="536" style="width:100%;max-width:536px;height:auto;display:block;border:0"></div>' : ph.map(function (u) { return '<div style="margin:4px 0 10px">' + img(u, 536) + '</div>'; }).join('') + '<div style="height:10px;line-height:10px;font-size:0">&nbsp;</div>'; },
      details: function () { return details(); },
      note: function () { return d.note ? mailParas(d.note, body) : ''; },
      button: function () { var b = btn(); return b ? '<div style="margin:0 0 18px">' + b + '</div>' : ''; }
    };
    inner = (d.parts || []).filter(function (p) { return p[1] && part[p[0]]; }).map(function (p) { return part[p[0]](); }).join('');
  } else {
    top = '<tr><td align="center" bgcolor="' + acc + '" style="padding:26px 32px;background:' + acc + '">' + logo(52, true) + '</td></tr>';
    inner = '<div style="text-align:center">' + eyebrow('You’re Invited') + h1(null, 32) + '</div>' + details() + mailParas(d.message, body) + photoRow(ph) + btn();
  }
  var foot = [o.name, o.address].filter(Boolean).map(mailEsc).join(' · ') + '<br>' + [o.phone, o.email, o.website].filter(Boolean).map(mailEsc).join(' · ');
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + mailEsc(d.subject || d.headline || e.title) + '</title></head>' +
    '<body style="margin:0;padding:0;background:#F5F3F0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F5F3F0" style="background:#F5F3F0"><tr><td align="center" style="padding:24px 12px">' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden">' + top +
    (bare ? '' : '<tr><td style="padding:28px 32px 30px">' + inner + '</td></tr>' + (tms() ? '<tr><td style="padding:0 32px 22px">' + tms() + '</td></tr>' : '')) + '</table>' +
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px"><tr><td align="center" style="padding:18px 24px;' + sans + 'font-size:12px;line-height:1.6;color:' + MAIL_MUTED + '">' + foot +
    '<br>You’re getting this because you’re in our contacts. <a href="{{unsub_url}}" style="color:' + MAIL_MUTED + ';text-decoration:underline">Unsubscribe</a></td></tr></table>' +
    '</td></tr></table></body></html>';
}

/* ---------------------------------------------------------------- what goes in, from the event */
function mailShifts(e) {
  try { return evRows('ed_items', e).filter(function (i) { return i.kind === 'serve' && i.needed - taken(i) > 0; }).sort(function (x, y) { return String(x.on_date || '').localeCompare(String(y.on_date || '')); }).map(function (i) { var n = i.needed - taken(i); return [i.title, [i.on_date ? fmtDay(i.on_date) : '', i.time_label, n + (n === 1 ? ' spot open' : ' spots open')].filter(Boolean).join(' · ')]; }); } catch (er) { return []; }
}
function mailDays(e) {
  var ss = (e.sessions || []).map(function (x) { return [x.title, sessWhen(x)]; });
  if (ss.length) return ss;
  try { return evRows('ed_items', e).filter(function (i) { return i.kind === 'attend'; }).sort(function (x, y) { return String(x.on_date || '').localeCompare(String(y.on_date || '')); }).map(function (i) { return [i.title, [i.on_date ? fmtLong(i.on_date) : '', i.time_label].filter(Boolean).join(' · ')]; }); } catch (er) { return []; }
}
function mailEvData(e) {
  return { shifts: mailShifts(e), days: mailDays(e), title: e.title, when: fmtRange(e.starts_on, e.ends_on), time: e.time_label || '', sessions: (e.sessions || []).map(function (x) { return x.title + ': ' + sessWhen(x); }), where: e.place || '', address: e.address || '', start: e.starts_on || '' };
}
function mailLink(e, k) {
  if (k === 'give') return e.giving_link || (org() || {}).giving_link || '';
  return location.href.split('#')[0].split('?')[0] + (DB.mode === 'demo' && !window.ED_DEMO ? '?demo' : '') + '#/' + k + '/' + e.slug + '{{guest}}';
}
function mailDefaults(tpl, e) {
  var heart = [e.theme ? '“' + e.theme + '”' : '', e.purpose, !e.purpose ? e.about : ''].filter(Boolean).join('\n\n');
  var when = fmtRange(e.starts_on, e.ends_on);
  var D = {
    invite: { subject: 'You’re invited: ' + e.title, headline: e.title, message: heart || 'We would love to have you with us. Come as you are, and bring someone with you.', button: 'RSVP', link: 'r' },
    photo: { subject: e.title + ' is coming' + (when ? ' ' + when : ''), headline: e.theme || e.title, message: (e.theme ? [e.purpose, !e.purpose ? e.about : ''].filter(Boolean).join('\n\n') : heart) || 'Here is our heart for this year, and a look back at what God did last time.', button: 'Save My Seat', link: 'r' },
    letter: { subject: 'A note about ' + e.title, headline: e.title, message: heart || 'We wanted to write to you personally and invite you to be part of this.', button: 'Let Us Know You’re Coming', link: 'r' },
    reminder: { subject: 'Almost here: ' + e.title, headline: e.title, message: 'We’re getting close, and we can’t wait to see you. Bring a friend, and come expecting.', button: 'RSVP Or Update', link: 'r' },
    savedate: { subject: 'Save the date: ' + e.title, headline: e.title, message: 'Mark your calendar. More details are on the way, and we would love for you to be there.', button: 'Let Us Know You’re Coming', link: 'r' },
    volunteer: { subject: 'Will you serve at ' + e.title + '?', headline: 'Serve With Us', message: 'It takes many hands to make this happen, and there is a place for you. Pick a spot that fits, and we will take care of the rest.', button: 'Sign Up To Serve', link: 'v' },
    week: { subject: 'This week: ' + e.title, headline: e.title, message: 'Here is the plan for the week. Come a little early to park and find a seat, bring a friend, and come expecting.', button: 'RSVP Or Update', link: 'r' },
    confirm: { subject: 'You’re registered for ' + e.title, headline: e.title, message: 'Thank you for registering. We are glad you are coming. Here are the details so you have them in one place.', button: 'Change My RSVP', link: 'r' },
    update: { subject: 'An update from ' + ((org() || {}).name || 'our ministry'), headline: 'What God Has Been Doing', message: 'Here is what has been happening, what is coming up, and how you can pray with us.', button: 'See What’s Coming', link: 'e' },
    thanks: { subject: 'Thank you from ' + ((org() || {}).name || 'all of us'), headline: 'Look what God did', message: 'Thank you for being part of ' + e.title + '. We are so grateful for everyone who came, served, gave and prayed.', button: 'Give', link: 'give' }
  };
  return D[tpl] || D.invite;
}

/* ---------------------------------------------------------------- who gets it */
// Everyone who can get a group email: contacts with an email who haven't opted out, plus this event's
// sign-ups who said it's okay to contact them. One row per email address, each with the labels it can be picked by.
function mailPool(e) {
  var seen = {}, list = [];
  var add = function (name, email, phone, tags, src, ask) {
    var em = String(email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { if (src && name) list.push({ email: '', src: src, name: name, phone: phone || '', tags: tags.filter(Boolean) }); return; }
    var r = seen[em]; if (!r) { r = seen[em] = { email: em, name: name || em, phone: phone || '', tags: [], ask: ask }; list.push(r); } else if (ask === 'yes') r.ask = 'yes';
    tags.forEach(function (t) { if (t && r.tags.indexOf(t) < 0) r.tags.push(t); });
  };
  var declined = 0; T('ed_people').forEach(function (p) { if (p.status === 'previous') return; if (consentOf(p, 'email') === 'no') { if (p.email) declined++; return; } add(p.name, p.email, p.phone, (p.groups || []).length ? p.groups : ['Contact'], 'ed_people:' + p.id, consentOf(p, 'email')); });
  T('ed_vendors').forEach(function (v) { add(v.contact_name || v.name, v.email, v.phone, ['Vendor'], 'ed_vendors:' + v.id); });
  T('ed_contacts').forEach(function (c) { add(c.name, c.email, c.phone, ['Other'], 'ed_contacts:' + c.id); });
  if (e) {
    var its = evRows('ed_items', e).map(function (i) { return i.id; });
    evRows('ed_signups', e).forEach(function (s) { var sp = s.person_id && byId('ed_people', s.person_id); if (sp && consentOf(sp, 'email') === 'no') return; if (its.indexOf(s.item_id) >= 0 && s.consent) add(s.name, s.email, s.phone, ['Signed Up For This Event'], '', 'yes'); });
  }
  list.sort(function (x, y) { return x.name.localeCompare(y.name); });
  var out = list.filter(function (r) { return r.email; }); out.missing = list.filter(function (r) { return !r.email; }); out.declined = declined;
  return out;
}
// Invites go to volunteers and guests. Team, board, speakers, worship, vendors and other contacts stay out of the list until asked for.
var MAIL_CORE = ['Volunteer', 'Guest', 'Signed Up For This Event'];
function mailCore(r) { return r.tags.some(function (t) { return MAIL_CORE.indexOf(t) >= 0; }); }
function mailShown(list) { return S.mailWide ? list : list.filter(mailCore); }
function mailTags(pool) { var c = {}; pool.forEach(function (r) { r.tags.forEach(function (t) { c[t] = (c[t] || 0) + 1; }); }); return Object.keys(c).sort().map(function (t) { return [t, c[t]]; }); }
// Who is picked is kept as a set of emails while editing (S.mailSel) and saved compactly with the draft.
function mailSelLoad(m, pool) {
  var f = m.fields || {}, sel = {};
  if (f.to === 'all') pool.forEach(function (r) { sel[r.email] = 1; });
  else if (Array.isArray(f.to)) f.to.forEach(function (x) { sel[x] = 1; });
  else if (Array.isArray(f.not)) { var no = {}; f.not.forEach(function (x) { no[x] = 1; }); pool.forEach(function (r) { if (!no[r.email]) sel[r.email] = 1; }); }
  return sel;
}
function mailSelSave(m, pool) {
  var sel = S.mailSel || {}, on = pool.filter(function (r) { return sel[r.email]; }).map(function (r) { return r.email; }), off = pool.filter(function (r) { return !sel[r.email]; }).map(function (r) { return r.email; });
  delete m.fields.to; delete m.fields.not;
  if (pool.length && !off.length) m.fields.to = 'all'; else if (off.length < on.length) m.fields.not = off; else m.fields.to = on;
  m.audience = on.length + ' picked';
}
// Who agreed to hear from the ministry: declined contacts are never listed; ones not asked yet are counted so the sender knows.
function mailConsentNote(pool, picked) {
  var un = picked.filter(function (r) { return r.ask && r.ask !== 'yes'; }).length, dec = pool.declined || 0;
  if (!un && !dec) return '';
  return '<div class="nstat consentnote" id="ml_consent">' + IC.warn + '<span>' + (un ? '<b>' + un + ' of the ' + picked.length + ' picked ' + (un === 1 ? 'has' : 'have') + ' not been asked</b> whether they want emails. They still get this one. ' : '') + (dec ? plural(dec, 'contact') + ' who declined or unsubscribed ' + (dec === 1 ? 'is' : 'are') + ' left out.' : '') + '</span></div>';
}
function mailPicked(pool) { var sel = S.mailSel || {}; return pool.filter(function (r) { return sel[r.email]; }); }

/* ---------------------------------------------------------------- the screen */
function mailList(e) {
  var ms = T('ed_mailings').filter(function (m) { return m.event_id === e.id; }).sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); });
  return secHead('Email', '<button class="btn sm" data-a="mail-new">' + IC.plus + ' New Email</button>') +
    '<p class="small muted" style="margin:0 0 10px">Send a designed email to your contacts: an invite, a reminder or a thank-you. It uses your ministry logo and this event’s details.</p>' +
    (ms.length ? '<div class="list">' + ms.map(function (m) {
      var st = (m.fields || {}).stats || {}, name = (MAIL_TPL.find(function (t) { return t[0] === m.template; }) || [, 'Email'])[1];
      return row({ act: 'mail-open', id: m.id, lead: '<span class="docic">' + IC.mail + '</span>', title: esc(m.subject || name), sub: esc(name + ' · ' + (m.status === 'sent' ? 'Sent to ' + plural(st.sent || 0, 'person', 'people') + (m.sent_at ? ' on ' + fmtDay(m.sent_at.slice(0, 10)) : '') : m.status === 'sending' ? 'Sending… tap to finish' : 'Draft')), right: m.status === 'sent' ? pill('Sent', 'green') : m.status === 'sending' ? pill('Sending', 'amber') : pill('Draft') });
    }).join('') + '</div>' : '<div class="empty card">No emails yet. Start with an invitation.</div>');
}
function mailRead() {
  var m = S.mail, root = document.querySelector('#layer .sheet'); if (!m || !root || !root.querySelector('#ml_subject')) return;
  m.subject = root.querySelector('#ml_subject').value.trim(); m.fields.headline = root.querySelector('#ml_headline').value.trim();
  m.fields.message = root.querySelector('#ml_message').value.trim(); m.fields.button = root.querySelector('#ml_button').value.trim();
  m.fields.link = root.querySelector('#ml_link').value;
  var g = function (id) { return root.querySelector(id); };
  if (g('#ml_top')) { m.fields.top = g('#ml_top').value; m.fields.collage = g('#ml_collage').value; m.fields.note = g('#ml_note').value.trim(); }
  if (root.querySelector('[data-tm]')) m.fields.tms = Array.prototype.slice.call(root.querySelectorAll('[data-tm]:checked')).map(function (x) { return x.getAttribute('data-tm'); }).slice(0, 6);
  if (g('#ml_button2')) { m.fields.button2 = g('#ml_button2').value.trim(); m.fields.link2 = g('#ml_link2').value; m.fields.qr = g('#ml_qr').checked; }
  if (MAIL_PRO[m.template] && root.querySelector('[data-sec-t],[data-sec-x]')) { m.fields.secs = mailSecs(m).map(function (sc, i) { var a = root.querySelector('[data-sec-t="' + i + '"]'), b = root.querySelector('[data-sec-x="' + i + '"]'); return { t: a ? a.value.trim() : sc.t, x: b ? b.value.trim() : sc.x }; }); }
  if (g('#ml_font')) { var def = mailStyle((MAIL_PRO[m.template] || {}).look || {}); var st = { logo: g('#ml_logo').checked, font: g('#ml_font').value, fill: mailHex(g('#ml_fill').value, def.fill), text: mailHex(g('#ml_text').value, def.text) };
    var out = {}; if (!st.logo) out.logo = false; if (st.font !== def.font) out.font = st.font; if (st.fill.toLowerCase() !== def.fill.toLowerCase()) out.fill = st.fill; if (st.text.toLowerCase() !== def.text.toLowerCase()) out.text = st.text; m.fields.style = out; }
}
// A QR code as a picture. The preview uses it as is; before sending it is put where an email can load it.
function mailQrData(text) { try { var q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createDataURL(6, 2); } catch (er) { return ''; } }
function mailQrs(m, e, forSend) {
  if (!m.fields.qr) return [];
  var names = { r: 'Scan to RSVP', v: 'Scan to volunteer', e: 'Scan for the event page', t: 'Scan to share a testimony', give: 'Scan to give' };
  return [m.fields.button ? m.fields.link || 'r' : '', m.fields.button2 ? m.fields.link2 : ''].filter(function (k, i, a) { return k && a.indexOf(k) === i; }).map(function (k) {
    var url = mailLink(e, k).replace(/\{\{guest\}\}/g, ''); if (!url) return null;
    return { label: names[k] || 'Scan to open', img: forSend ? ((m._qr || {})[k] || '') : mailQrData(url) };
  }).filter(Boolean);
}
function mailData(m, forSend) {
  var e = byId('ed_events', m.event_id) || S.ev, o = org() || {};
  return { org: { name: o.name, logo: forSend && m._logo ? m._logo : o.logo, address: o.address, email: o.email, phone: o.phone, website: o.website }, ev: mailEvData(e),
    subject: m.subject, headline: m.fields.headline, message: m.fields.message, button: m.fields.button, url: mailLink(e, m.fields.link || 'r'), photos: m.fields.photos || [],
    button2: m.fields.link2 && m.fields.link2 !== (m.fields.link || 'r') ? m.fields.button2 || '' : '', url2: m.fields.link2 && m.fields.link2 !== (m.fields.link || 'r') ? mailLink(e, m.fields.link2) : '', qrs: mailQrs(m, e, forSend), style: mailLook(m), testimonies: mailTms(m), secs: mailSecs(m), art: MAIL_PRO[m.template] ? (forSend && m._art ? m._art : mailArtNow(m) || {}) : {}, parts: mailParts(m.fields), top: m.fields.top || 'band', note: m.fields.note || '', collage: m.template === 'custom' ? (forSend && m._collage ? m._collage : mailCollageNow(m)) : '', month: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) };
}
function mailTms(m) { var ids = m.fields.tms || []; return ids.map(function (id) { return byId('ed_testimonies', id); }).filter(function (x) { return x && x.share === 'yes' && x.status === 'approved'; }).map(function (x) { return { name: tmName(x), body: x.body }; }); }
function mailPreviewHtml(m) {
  var me = myMember(), first = String(me.name || 'Friend').split(' ')[0];
  return mailHtml(m.template, mailData(m)).replace(/\{\{first_name\}\}/g, mailEsc(first)).replace(/\{\{guest\}\}/g, '').replace(/\{\{unsub_url\}\}/g, '#');
}
function mailSheet() {
  var m = S.mail, e = byId('ed_events', m.event_id) || S.ev, pool = mailPool(e), picked = mailPicked(pool), sent = m.status === 'sent';
  if (S.mailView === 'preview') {
    return '<h3>Preview</h3><p class="lead">This is what people will see. Subject: <b>' + esc(m.subject) + '</b></p><iframe class="mailframe" title="Email preview" sandbox="" srcdoc="' + esc(mailPreviewHtml(m)) + '"></iframe>' +
      '<div class="acts"><span class="grow"></span><button class="btn plain" data-a="mail-view" data-id="edit">Back To Editing</button></div>';
  }
  if (S.mailView === 'pick') {
    var sel = S.mailSel || {}, vis = mailShown(pool), miss = mailShown(pool.missing), rest = pool.length + pool.missing.length - vis.length - miss.length;
    var tags = mailTags(vis).filter(function (t) { return S.mailWide || MAIL_CORE.indexOf(t[0]) >= 0; }), visOn = vis.filter(function (r) { return sel[r.email]; }).length, allOn = vis.length && visOn === vis.length;
    var tagOf = function (r) { return '<span class="mp-tag">' + esc(r.tags[0] || '') + (r.tags.length > 1 ? ' +' + (r.tags.length - 1) : '') + '</span>'; };
    return '<h3>Send To</h3><p class="lead">' + (S.mailWide ? 'Showing all your contacts.' : 'Showing volunteers and guests.') + ' Tap names one at a time, or use the buttons to pick a whole group. <b id="ml_count">' + picked.length + ' picked</b></p>' +
      mailConsentNote(pool, picked) +
      '<div class="pickchips"><button class="chip' + (allOn ? ' on' : '') + '" data-a="mail-pick-all" aria-pressed="' + !!allOn + '">' + (S.mailWide ? 'Everyone' : 'All Listed') + ' · ' + vis.length + '</button>' + tags.map(function (t) {
        var g = vis.filter(function (r) { return r.tags.indexOf(t[0]) >= 0; }), on = g.every(function (r) { return sel[r.email]; });
        return '<button class="chip' + (on ? ' on' : '') + '" data-a="mail-pick-tag" data-id="' + esc(t[0]) + '" aria-pressed="' + on + '">' + esc(t[0]) + ' · ' + t[1] + '</button>';
      }).join('') + (picked.length ? '<button class="chip clear" data-a="mail-pick-none">Clear All</button>' : '') + '</div>' +
      (vis.length + miss.length > 8 ? '<input class="inp" type="search" id="ml_q" placeholder="Search names or emails" aria-label="Search names or emails" autocomplete="off">' : '') +
      (vis.length ? '<div class="mailpick" role="group" aria-label="Contacts">' + vis.map(function (r) {
        return '<label class="mprow" data-q="' + esc((r.name + ' ' + r.email + ' ' + r.tags.join(' ')).toLowerCase()) + '"><input type="checkbox" data-mail-pick="' + esc(r.email) + '"' + (sel[r.email] ? ' checked' : '') + '><span class="mp-main"><b>' + esc(r.name) + '</b><span>' + esc(r.email) + '</span></span>' + tagOf(r) + '</label>';
      }).join('') + '</div>' : '<div class="empty card">' + (S.mailWide ? 'No contacts with an email address yet.' : 'No volunteers or guests with an email address yet.') + '</div>') +
      (miss.length ? '<div class="grouplbl">No Email Yet · ' + miss.length + '</div><p class="small muted">These contacts can’t get an email until they have an address. Type one in and it’s saved to the contact.</p><div class="mailpick" role="group" aria-label="Contacts with no email">' + miss.map(function (r) {
        return '<div class="mprow noem" data-q="' + esc((r.name + ' ' + r.tags.join(' ')).toLowerCase()) + '"><span class="mp-main"><b>' + esc(r.name) + '</b><input class="inp mp-add" type="email" inputmode="email" autocomplete="off" autocapitalize="off" placeholder="Add email" aria-label="Email for ' + esc(r.name) + '" data-mail-addem="' + esc(r.src) + '"></span>' + tagOf(r) + '</div>';
      }).join('') + '</div>' : '') +
      '<p class="small muted" id="ml_none" hidden>No one matches that search.</p>' +
      (S.mailWide ? '<button type="button" class="btn ghost block" data-a="mail-wide">Show Only Volunteers And Guests</button>' : rest > 0 ? '<button type="button" class="btn ghost block" data-a="mail-wide">Show Team, Board, Speakers And Others · ' + rest + '</button>' : '') +
      '<p class="small muted">Anyone who unsubscribed or didn’t agree to be contacted is left off.</p>' +
      '<div class="acts"><span class="grow"></span><button class="btn" data-a="mail-view" data-id="edit">Done</button></div>';
  }
  if (S.mailView === 'confirm') {
    return '<h3>Send to ' + esc(plural(picked.length, 'person', 'people')) + '?</h3><p class="lead">' + esc(picked.slice(0, 4).map(function (r) { return r.name; }).join(', ') + (picked.length > 4 ? ' and ' + (picked.length - 4) + ' more' : '')) + '. Each person gets their own copy with their own RSVP link and an unsubscribe link. Once it’s sent it can’t be pulled back.</p>' +
      '<div class="acts"><span class="grow"></span><button class="btn plain" data-a="mail-view" data-id="edit">Go Back</button><button class="btn" data-save data-a="mail-go">Send Now</button></div>';
  }
  if (sent) {
    var st = (m.fields || {}).stats || {};
    return '<h3>' + esc(m.subject) + '</h3><p class="lead">Sent' + (m.sent_at ? ' ' + esc(fmtDay(m.sent_at.slice(0, 10))) : '') + '</p><div class="stats three"><div class="stat"><div class="v">' + (st.sent || 0) + '</div><div class="k">Sent</div></div><div class="stat"><div class="v">' + (st.failed || 0) + '</div><div class="k">Failed</div></div><div class="stat"><div class="v">' + (st.skipped || 0) + '</div><div class="k">Unsubscribed</div></div></div>' +
      '<div class="acts"><button class="btn ghost" data-a="mail-del">Delete</button><span class="grow"></span><button class="btn plain" data-a="mail-view" data-id="preview">See The Email</button><button class="btn" data-a="close">Done</button></div>';
  }
  var ph = m.fields.photos || [];
  return '<h3>' + (m.id ? 'Edit Email' : 'New Email') + '</h3><p class="lead">' + esc(e.title) + '. The logo, date and place fill in on their own.</p>' +
    '<div class="fgrid"><fieldset class="fld"><legend>Design</legend>' + [['Simple', function (t) { return !MAIL_PRO[t[0]]; }], ['Designed, With Photo Layouts', function (t) { return !!MAIL_PRO[t[0]]; }]].map(function (grp) { return '<div class="tplgroup">' + grp[0] + '</div><div class="tplpick">' + MAIL_TPL.filter(grp[1]).map(function (t) {
      var pl = (MAIL_PRO[t[0]] || {}).look; if (pl) { var ps = mailStyle(pl); return '<button type="button" class="tpl' + (m.template === t[0] ? ' on' : '') + '" data-a="mail-tpl" data-id="' + t[0] + '" aria-pressed="' + (m.template === t[0]) + '"><span class="tpl-art pro p-' + t[0] + '" style="--pa:' + ps.fill + ';--pi:' + ps.text + '"><i></i><i></i><i></i></span><b>' + esc(t[1]) + '</b></button>'; }
      return '<button type="button" class="tpl' + (m.template === t[0] ? ' on' : '') + '" data-a="mail-tpl" data-id="' + t[0] + '" aria-pressed="' + (m.template === t[0]) + '"><span class="tpl-art t-' + t[0] + '"><i></i><i></i><i></i></span><b>' + esc(t[1]) + '</b></button>';
    }).join('') + '</div>'; }).join('') + '<span class="hint">' + esc((MAIL_TPL.find(function (t) { return t[0] === m.template; }) || [])[2] || '') + '</span></fieldset>' +
    '<div class="fld"><label for="ml_subject">Subject Line</label><input class="inp" id="ml_subject" maxlength="150" value="' + esc(m.subject) + '"></div>' +
    '<div class="fld"><label for="ml_headline">Headline</label><input class="inp" id="ml_headline" maxlength="120" value="' + esc(m.fields.headline) + '"></div>' +
    '<div class="fld"' + ((MAIL_PRO[m.template] || {}).noMsg ? ' hidden' : '') + '><label for="ml_message">Message</label><textarea class="inp" id="ml_message" rows="6" maxlength="4000">' + esc(m.fields.message) + '</textarea><div class="bt-row mailverse"><input class="inp" id="ml_vref" placeholder="Add a verse: John 3:16" aria-label="Verse to add" autocomplete="off">' + bibleSelect('ml_vtr') + '<button type="button" class="btn sm ghost" data-a="mail-verse">Add</button></div><span class="hint">Your heart for this event. It starts with what you wrote in the event’s theme and purpose.</span></div>' +
    (MAIL_PRO[m.template] ? '<fieldset class="fld"><legend>Sections</legend><div class="mailsecs">' + mailSecs(m).map(function (sc, i) { return '<div class="msec"><span class="msec-l">' + esc(sc.l) + '</span>' + (sc.hasT ? '<input class="inp" data-sec-t="' + i + '" maxlength="80" value="' + esc(sc.t) + '" aria-label="' + esc(sc.l) + ' title" placeholder="Title">' : '') + (sc.hasX ? '<textarea class="inp" data-sec-x="' + i + '" rows="2" maxlength="600" aria-label="' + esc(sc.l) + ' text" placeholder="A sentence or two">' + esc(sc.x) + '</textarea>' : '') + '</div>'; }).join('') + '</div><span class="hint">Label each section in your own words. Clear a box to leave that piece out.</span></fieldset>' : '') +
    '<div class="fld half"><label for="ml_button">Button Says</label><input class="inp" id="ml_button" maxlength="40" value="' + esc(m.fields.button) + '"></div>' +
    '<div class="fld half"><label for="ml_link">Button Opens</label><select class="inp" id="ml_link">' + MAIL_LINKS.map(function (l) { return '<option value="' + l[0] + '"' + ((m.fields.link || 'r') === l[0] ? ' selected' : '') + '>' + esc(l[1]) + '</option>'; }).join('') + '</select></div>' +
    '<div class="fld half"><label for="ml_button2">Second Button Says</label><input class="inp" id="ml_button2" maxlength="40" value="' + esc(m.fields.button2 || '') + '" placeholder="Sign Up To Serve"></div>' +
    '<div class="fld half"><label for="ml_link2">Second Button Opens</label><select class="inp" id="ml_link2"><option value="">No Second Button</option>' + MAIL_LINKS.map(function (l) { return '<option value="' + l[0] + '"' + (m.fields.link2 === l[0] ? ' selected' : '') + '>' + esc(l[1]) + '</option>'; }).join('') + '</select></div>' +
    '<div class="fld"><label class="cbx"><input type="checkbox" id="ml_qr"' + (m.fields.qr ? ' checked' : '') + '><span>Add A QR Code For Each Button</span></label><span class="hint">Good for an email that gets printed or shown on a screen. People scan it to open the same page.</span></div>' +
    (m.template === 'custom' ? '<fieldset class="fld"><legend>Parts And Their Order</legend><div class="mailparts">' + mailParts(m.fields).map(function (p, i, a) { var nm = MAIL_PARTS.find(function (x) { return x[0] === p[0]; })[1];
      return '<div class="mpart' + (p[1] ? ' on' : '') + '"><button type="button" class="mpart-t" data-a="mail-part" data-id="' + p[0] + '" role="switch" aria-checked="' + p[1] + '"><span class="box" aria-hidden="true">' + (p[1] ? IC.check : '') + '</span><b>' + nm + '</b></button><button type="button" class="mpart-m up" data-a="mail-part-mv" data-id="' + p[0] + ':-1" aria-label="Move ' + nm + ' up"' + (i ? '' : ' disabled') + '>' + IC.down + '</button><button type="button" class="mpart-m" data-a="mail-part-mv" data-id="' + p[0] + ':1" aria-label="Move ' + nm + ' down"' + (i < a.length - 1 ? '' : ' disabled') + '>' + IC.down + '</button></div>'; }).join('') + '</div><span class="hint">Tick the parts you want. The arrows change the order they appear in.</span></fieldset>' +
      '<div class="fld"><label for="ml_note">Closing Note</label><textarea class="inp" id="ml_note" rows="3" maxlength="2000" placeholder="A last word, a verse, or how to reach you.">' + esc(m.fields.note || '') + '</textarea></div>' +
      '<div class="fld half"><label for="ml_top">Top Of The Email</label><select class="inp" id="ml_top" data-mail-redraw>' + MAIL_TOPS.map(function (l) { return '<option value="' + l[0] + '"' + ((m.fields.top || 'band') === l[0] ? ' selected' : '') + '>' + l[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="fld half"><label for="ml_collage">Collage Arrangement</label><select class="inp" id="ml_collage" data-mail-redraw>' + MAIL_COLLAGE.map(function (l) { return '<option value="' + l[0] + '"' + ((m.fields.collage || 'grid') === l[0] ? ' selected' : '') + '>' + l[1] + '</option>'; }).join('') + '</select></div>' : '') +
    (function () { var st = mailStyle(mailLook(m)), warn = mailStyleWarn(mailLook(m)); return '<fieldset class="fld maillook"><legend>Look</legend><div class="lookgrid">' +
      '<label class="cbx"><input type="checkbox" id="ml_logo"' + (st.logo ? ' checked' : '') + '><span>Show Our Logo</span></label>' +
      '<div><label for="ml_font">Heading Font</label><select class="inp" id="ml_font">' + MAIL_FONTS.map(function (f) { return '<option value="' + f[0] + '"' + (st.font === f[0] ? ' selected' : '') + '>' + f[1] + '</option>'; }).join('') + '</select></div>' +
      '<div><label for="ml_fill">Fill Color</label><input class="inp colorinp" type="color" id="ml_fill" value="' + esc(st.fill) + '"></div>' +
      '<div><label for="ml_text">Text Color</label><input class="inp colorinp" type="color" id="ml_text" value="' + esc(st.text) + '"></div></div>' +
      (warn ? '<p class="mailnote" role="status">' + esc(warn) + '</p>' : '') +
      '<span class="hint">Fill is the color of the top band and the buttons. Words on it turn light or dark on their own so they stay readable. <button type="button" class="link inline" data-a="mail-look-reset">Back To Our Colors</button></span></fieldset>'; })() +
    '<fieldset class="fld"' + (mailMaxPhotos(m) ? '' : ' hidden') + '><legend>Photos (' + (MAIL_PRO[m.template] ? ph.slice(0, mailMaxPhotos(m)).length + ' Of ' + mailMaxPhotos(m) + ' Needed' : 'Up To ' + mailMaxPhotos(m)) + ')</legend><div class="mailphotos">' + ph.slice(0, mailMaxPhotos(m)).map(function (u, i) { return '<span class="mph"><img src="' + esc(u) + '" alt="Photo ' + (i + 1) + '"><button type="button" class="mph-x" data-a="mail-photo-x" data-id="' + i + '" aria-label="Remove photo ' + (i + 1) + '">' + IC.close + '</button></span>'; }).join('') +
      (ph.length < mailMaxPhotos(m) ? '<label class="mph add">' + IC.plus + '<span>Add</span><input type="file" accept="image/*" data-mail-photo hidden></label>' : '') + '</div>' + (m.template === 'custom' && mailCollageNow(m) ? '<img class="collageprev" src="' + mailCollageNow(m) + '" alt="How the collage will look">' : '') + '<span class="hint">' + (MAIL_PRO[m.template] ? 'In this order: ' + MAIL_PRO[m.template].photos.join(', ').toLowerCase() + '. Each photo is cropped to fit its place.' : m.template === 'custom' ? 'Up to six photos, arranged as one collage. The first photo is the large one.' : 'Last year’s photos work well. The first one is the large photo in Photo Story.') + '</span></fieldset>' +
    (function () { var l = tmReady(), on = m.fields.tms || []; return '<fieldset class="fld"><legend>Testimonies To Include</legend>' + (l.length ? '<div class="multi one tmpick">' + l.slice(0, 30).map(function (x) { return '<label class="cbx"><input type="checkbox" data-tm="' + x.id + '"' + (on.indexOf(x.id) >= 0 ? ' checked' : '') + '><span><b>' + esc(tmName(x)) + '</b><br><span class="small muted">' + esc(x.body.length > 90 ? x.body.slice(0, 90).trim() + '…' : x.body) + '</span></span></label>'; }).join('') + '</div><span class="hint">Tick up to six. Only approved testimonies from people who said yes to sharing are listed.</span>' : '<span class="hint">None yet. Approved testimonies show up here. To gather them, set a button to open “Share a testimony page”.</span>') + '</fieldset>'; })() +
    '<div class="fld"><label>Send To</label><button type="button" class="sendto" data-a="mail-view" data-id="pick"><span class="st-main"><b>' + (picked.length ? esc(plural(picked.length, 'person', 'people')) : 'Choose who gets this') + '</b><span>' + (picked.length ? esc(picked.slice(0, 3).map(function (r) { return r.name; }).join(', ') + (picked.length > 3 ? ' and ' + (picked.length - 3) + ' more' : '')) : 'Pick one person, a few, a whole group, or everyone.') + '</span></span>' + IC.down + '</button></div></div>' +
    (S.mailNote ? '<p class="mailnote" role="status">' + esc(S.mailNote) + '</p>' : '') +
    '<div class="acts mailacts">' + (m.id ? '<button class="btn ghost" data-a="mail-del">Delete</button>' : '') + '<span class="grow"></span><button class="btn plain" data-a="mail-view" data-id="preview">Preview</button><button class="btn plain" data-a="mail-test">Send Me A Test</button><button class="btn" data-save data-a="mail-send">Send…</button></div>' +
    '<p class="small muted" style="margin-top:8px"><button class="link inline" data-a="mail-save">Save as a draft</button> to finish later.</p>';
}
function mailOpen(m) { S.mail = m; S.mailView = m.status === 'sent' ? 'sent' : 'edit'; S.mailNote = ''; var pool0 = mailPool(byId('ed_events', m.event_id) || S.ev); S.mailSel = mailSelLoad(m, pool0); S.mailWide = pool0.some(function (r) { return S.mailSel[r.email] && !mailCore(r); }); openSheet(mailSheet, null); mailCollageDraw(); }
function mailCollageDraw() {
  var m = S.mail, pr = null; if (!m) return Promise.resolve();
  if (MAIL_PRO[m.template]) pr = mailArtNow(m) ? null : mailArt(m);
  else if (m.template === 'custom' && (m.fields.photos || []).length && !mailCollageNow(m)) pr = mailCollage(m);
  return pr ? pr.then(function () { if (S.mail === m && S.sheet) redrawSheet(); }) : Promise.resolve();
}
function mailNew(tpl) {
  var e = S.ev, d = mailDefaults(tpl || 'invite', e);
  return { id: null, org_id: org().id, event_id: e.id, template: tpl || 'invite', subject: d.subject, fields: { headline: d.headline, message: d.message, button: d.button, link: d.link, photos: [], to: [] }, audience: '', status: 'draft' };
}
function mailRow(m, extra) {
  mailSelSave(m, mailPool(byId('ed_events', m.event_id) || S.ev));
  var r = { org_id: m.org_id, event_id: m.event_id, template: m.template, subject: m.subject, fields: Object.assign({}, m.fields), audience: m.audience, status: m.status || 'draft', created_by: myMember().name || '' };
  if (m.id) r.id = m.id;
  return Object.assign(r, extra || {});
}
function mailCheck(m) {
  if (!m.subject) return 'Add a subject line.';
  if (mailStyleWarn(mailLook(m))) return mailStyleWarn(mailLook(m));
  var P = MAIL_PRO[m.template], have = (m.fields.photos || []).length;
  if (P && have < P.photos.length) return 'This design needs ' + plural(P.photos.length, 'photo', 'photos') + '. Add ' + (P.photos.length - have) + ' more, or pick a design with fewer.';
  if (!m.fields.message && !(P && P.noMsg)) return 'Write a short message.';
  if (m.fields.button && (m.fields.link === 'give') && !mailLink(byId('ed_events', m.event_id) || S.ev, 'give')) return 'Add an online giving link to the event or ministry profile, or pick a different page for the button.';
  return '';
}
function mailSaveDraft(quiet) {
  var m = S.mail;
  return DB.save('ed_mailings', mailRow(m)).then(function (r) { put('ed_mailings', r); m.id = r.id; if (!quiet) toast('Draft saved'); return r; });
}
// Emails can't show pictures that live inside the app, so the logo (and photos) are put where an email can load them.
function mailHosted(m) { return mailHostLogo(m).then(function () { return mailHostQr(m); }).then(function () { return mailHostCollage(m); }).then(function () { return mailHostArt(m); }); }
function mailHostCollage(m) {
  m._collage = ''; if (m.template !== 'custom' || !(m.fields.photos || []).length || !mailParts(m.fields).some(function (p) { return p[0] === 'collage' && p[1]; })) return Promise.resolve();
  var key = mailCollageKey(m);
  return mailCollage(m).then(function (data) {
    if (!data) return; if (DB.mode !== 'cloud') { m._collage = data; return; }
    if (S.mailColUrl && S.mailColUrl.key === key) { m._collage = S.mailColUrl.url; return; }
    return fetch(data).then(function (r) { return r.blob(); }).then(function (b) { return DB.upload(org().id + '/collage-' + uuid() + '.jpg', b); }).then(function (u) { S.mailColUrl = { key: key, url: u }; m._collage = u; });
  });
}
function mailHostQr(m) {
  m._qr = {}; if (!m.fields.qr) return Promise.resolve();
  var e = byId('ed_events', m.event_id) || S.ev, ks = [m.fields.button ? m.fields.link || 'r' : '', m.fields.button2 ? m.fields.link2 : ''].filter(function (k, i, a) { return k && a.indexOf(k) === i; });
  return ks.reduce(function (p, k) {
    return p.then(function () {
      var url = mailLink(e, k).replace(/\{\{guest\}\}/g, ''), data = url && mailQrData(url); if (!data) return;
      if (DB.mode !== 'cloud') { m._qr[k] = data; return; }
      return fetch(data).then(function (r) { return r.blob(); }).then(function (b) { return DB.upload(org().id + '/qr-' + (e.slug || e.id) + '-' + k + '.gif', b); }).then(function (u) { m._qr[k] = u; });
    });
  }, Promise.resolve());
}
function mailHostLogo(m) {
  var o = org() || {};
  if (DB.mode !== 'cloud' || !o.logo || !/^data:/.test(o.logo)) { m._logo = o.logo || ''; return Promise.resolve(); }
  if (S.mailLogo && S.mailLogo.src === o.logo) { m._logo = S.mailLogo.url; return Promise.resolve(); }
  return fetch(o.logo).then(function (r) { return r.blob(); }).then(function (b) { return DB.upload(o.id + '/logo-' + o.logo.length + '.' + (/jpeg/.test(b.type) ? 'jpg' : 'png'), b); }).then(function (url) { S.mailLogo = { src: o.logo, url: url }; m._logo = url; });
}
function mailFinal(m) { return mailHtml(m.template, mailData(m, true)); }
function mailBase() { return location.href.split('#')[0].split('?')[0]; }
function mailErr(e) { var t = String((e && e.message) || e || ''); return /non-2xx|not found|Failed to send a request|FunctionsFetchError|FunctionsHttpError/i.test(t) ? 'Email sending isn’t turned on yet. Your draft is saved. Whoever set up Table & Task can turn it on (see EMAIL.md).' : errMsg(e); }
function mailBusy(on, note) { S.busy = !!on; if (note !== undefined) S.mailNote = note; redrawSheet(); renderLayer(); }

var MAIL_ACTIONS = {
  'mail-look-reset': function () { mailRead(); S.mail.fields.style = {}; redrawSheet(); },
  'mail-new': function () { mailOpen(mailNew('invite')); },
  'mail-open': function (t, id) { var m = byId('ed_mailings', id); if (m) mailOpen(JSON.parse(JSON.stringify(Object.assign({ fields: {} }, m)))); },
  'mail-tpl': function (t, id) {
    mailRead(); var m = S.mail, e = byId('ed_events', m.event_id) || S.ev, was = mailDefaults(m.template, e), now = mailDefaults(id, e);
    // keep anything the person rewrote; swap only the words that were still the starting text
    if (m.subject === was.subject) m.subject = now.subject;
    ['headline', 'message', 'button', 'link'].forEach(function (k) { if (m.fields[k] === was[k]) m.fields[k] = now[k]; });
    if (m.template !== id) delete m.fields.secs;
    m.template = id; redrawSheet(); mailCollageDraw();
  },
  'mail-view': function (t, id) { mailRead(); S.mailView = id === 'edit' && S.mail.status === 'sent' ? 'sent' : id; S.sheet.err = ''; redrawSheet(); mailCollageDraw(); },
  'mail-pick-all': function () { var pool = mailShown(mailPool(byId('ed_events', S.mail.event_id) || S.ev)), all = pool.every(function (r) { return S.mailSel[r.email]; }); pool.forEach(function (r) { if (all) delete S.mailSel[r.email]; else S.mailSel[r.email] = 1; }); redrawSheet(); },
  'mail-wide': function () { S.mailWide = !S.mailWide; redrawSheet(); },
  'mail-verse': function () {
    var r = $('#ml_vref'), msg = $('#ml_message'); S.sheet.err = ''; refreshSheetErr();
    busy(bibleFetch(r.value, $('#ml_vtr').value), '').then(function (v) { msg.value = (msg.value.trim() ? msg.value.trim() + '\n\n' : '') + '“' + v.text + '”\n— ' + v.ref + ' (' + v.abbr + ')'; r.value = ''; mailRead(); }).catch(function (e) { sheetErr(e.message); });
  },
  'mail-pick-none': function () { S.mailSel = {}; redrawSheet(); },
  'mail-pick-tag': function (t, tag) {
    var g = mailShown(mailPool(byId('ed_events', S.mail.event_id) || S.ev)).filter(function (r) { return r.tags.indexOf(tag) >= 0; }), on = g.every(function (r) { return S.mailSel[r.email]; });
    g.forEach(function (r) { if (on) delete S.mailSel[r.email]; else S.mailSel[r.email] = 1; }); redrawSheet();
  },
  'mail-photo-x': function (t, id) { mailRead(); S.mail.fields.photos.splice(+id, 1); redrawSheet(); mailCollageDraw(); },
  'mail-part': function (t, id) { mailRead(); var l = mailParts(S.mail.fields); l.forEach(function (p) { if (p[0] === id) p[1] = !p[1]; }); mailPartsSave(S.mail.fields, l); redrawSheet(); },
  'mail-part-mv': function (t, id) { mailRead(); var a = String(id).split(':'), l = mailParts(S.mail.fields), i = l.findIndex(function (p) { return p[0] === a[0]; }), j = i + (+a[1]); if (i < 0 || j < 0 || j >= l.length) return; var x = l[i]; l[i] = l[j]; l[j] = x; mailPartsSave(S.mail.fields, l); redrawSheet(); },
  'mail-save': function () { mailRead(); busy(mailSaveDraft(true), 'Draft saved').then(function () { render(); }).catch(function () {}); },
  'mail-del': function () {
    var m = S.mail; if (!m.id) { closeSheet(); return; }
    ask('Delete this email?', 'Delete', function () { return remove('ed_mailings', m.id).then(function () { render(); }); }, m.status === 'sent' ? 'It has already gone out; this only removes it from your list.' : '');
  },
  'mail-test': function () {
    mailRead(); var m = S.mail, bad = mailCheck(m); if (bad) { sheetErr(bad); return; }
    sheetErr(''); mailBusy(true, 'Sending a test to you…');
    mailHosted(m).then(function () { return DB.save('ed_mailings', mailRow(m, { html: mailFinal(m), base_url: mailBase() })); }).then(function (r) { put('ed_mailings', r); m.id = r.id; return DB.mail('test', { mailing_id: r.id }); })
      .then(function (r) { mailBusy(false, 'Test sent to ' + ((r && r.to) || 'your email') + '. Check your inbox (and spam the first time).'); render(); }, function (e) { mailBusy(false, ''); sheetErr(mailErr(e)); render(); });
  },
  'mail-send': function () {
    mailRead(); var m = S.mail, bad = mailCheck(m); if (bad) { sheetErr(bad); return; }
    if (!mailPicked(mailPool(byId('ed_events', m.event_id) || S.ev)).length) { sheetErr('Choose who gets this email first. Tap Send To.'); return; }
    S.mailView = 'confirm'; S.sheet.err = ''; redrawSheet();
  },
  'mail-go': function () {
    var m = S.mail, e = byId('ed_events', m.event_id) || S.ev, list = mailPicked(mailPool(e)), total = list.length;
    S.mailView = 'edit'; mailBusy(true, 'Getting ready…');
    mailHosted(m).then(function () { return DB.save('ed_mailings', mailRow(m, { html: mailFinal(m), base_url: mailBase(), status: 'sending' })); })
      .then(function (r) { put('ed_mailings', r); m.id = r.id; m.status = 'sending'; return DB.mailQueue(r.id, org().id, list); })
      .then(function () {
        var loop = function () {
          return DB.mail('send', { mailing_id: m.id }).then(function (r) {
            if (r && r.error) throw new Error(r.error);
            if (r && r.left > 0) { mailBusy(true, 'Sending… ' + (total - r.left) + ' of ' + total); return loop(); }
          });
        };
        return loop();
      })
      .then(function () { return DB.list('ed_mailings', 'id', m.id); })
      .then(function (rows) { var done = rows[0] || m; put('ed_mailings', done); S.mail = JSON.parse(JSON.stringify(done)); S.mailView = 'sent'; mailBusy(false, ''); toast('Sent to ' + plural(total0(done), 'person', 'people')); render(); },
        function (err) { mailBusy(false, ''); sheetErr(mailErr(err) + (m.status === 'sending' ? ' Nobody gets it twice: tap Send again to pick up where it stopped.' : '')); render(); });
  }
};
function total0(m) { return (((m || {}).fields || {}).stats || {}).sent || 0; }

document.addEventListener('change', function (ev) { var t = ev.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-mail-redraw') || !S.mail) return; mailRead(); redrawSheet(); mailCollageDraw(); });
// Adding a photo: shrink it on the phone first, then (when signed in) put it where an email can load it.
document.addEventListener('change', function (ev) {
  var t = ev.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-mail-photo') || !t.files || !t.files[0] || !S.mail) return;
  var file = t.files[0]; if (!/^image\//.test(file.type)) { toast('Pick an image file.'); return; }
  mailRead();
  var rd = new FileReader();
  rd.onload = function () {
    var img = new Image();
    img.onload = function () {
      var max = 1200, s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      var done = function (url) { S.mail.fields.photos = (S.mail.fields.photos || []).concat([url]).slice(0, mailMaxPhotos(S.mail)); mailBusy(false, ''); mailCollageDraw(); };
      if (DB.mode !== 'cloud') { done(c.toDataURL('image/jpeg', 0.8)); return; }
      mailBusy(true, 'Adding photo…');
      c.toBlob(function (b) { DB.upload(org().id + '/' + uuid() + '.jpg', b).then(done, function (e) { mailBusy(false, ''); sheetErr(/row-level security|policy|bucket/i.test(String(e && e.message)) ? 'That photo didn’t save because the database needs its newest setup. Run schema.sql again, then add the photo once more. Any photo is allowed.' : 'That photo didn’t upload. ' + errMsg(e)); }); }, 'image/jpeg', 0.82);
    };
    img.onerror = function () { toast('That image couldn’t be read.'); };
    img.src = rd.result;
  };
  rd.readAsDataURL(file);
});

/* ---------------------------------------------------------------- the unsubscribe page (the link at the bottom of every email) */
function viewUnsub() {
  var u = S.unsub || {};
  return '<main class="auth"><div class="logo">' + IC.logo + '</div>' + (u.err ? '<h1>Something Went Wrong</h1><p class="lead">' + esc(u.err) + '</p>' : u.done ? '<h1>You’re Unsubscribed</h1><p class="lead">' + esc(u.org ? u.org + ' won’t send you' : 'You won’t get') + ' any more group emails. If this was a mistake, just let them know and they can add you back.</p>' : '<p class="muted">One moment…</p>') + '</main>';
}

// The people picker: ticking a name updates the count right away; typing in the search box narrows the list without losing your place.
document.addEventListener('change', function (ev) {
  var t = ev.target; if (!t || !t.getAttribute || !t.hasAttribute('data-mail-pick') || !S.mail) return;
  var em = t.getAttribute('data-mail-pick'); if (t.checked) S.mailSel[em] = 1; else delete S.mailSel[em];
  var c = document.getElementById('ml_count'), n = Object.keys(S.mailSel).length; if (c) c.textContent = n + ' picked';
});
// Typing an email beside a contact who has none saves it to that contact and moves them into the list, already ticked.
document.addEventListener('change', function (ev) {
  var t = ev.target; if (!t || !t.getAttribute || !t.hasAttribute('data-mail-addem') || !S.mail) return;
  var em = t.value.trim().toLowerCase(), src = t.getAttribute('data-mail-addem').split(':'), rec = byId(src[0], src[1]);
  if (!em || !rec) return;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { sheetErr('That email doesn’t look right. Check it and try again.'); return; }
  S.sheet.err = '';
  save(src[0], Object.assign({}, rec, { email: em }), 'Email saved').then(function () { S.mailSel[em] = 1; redrawSheet(); }).catch(function () {});
});
document.addEventListener('input', function (ev) {
  var t = ev.target; if (!t || t.id !== 'ml_q') return;
  var q = t.value.trim().toLowerCase(), shown = 0;
  document.querySelectorAll('#layer .mprow').forEach(function (r) { var ok = !q || r.getAttribute('data-q').indexOf(q) >= 0; r.hidden = !ok; if (ok) shown++; });
  var none = document.getElementById('ml_none'); if (none) none.hidden = shown > 0;
});

/* ---------------------------------------------------------------- designed layouts
   Magazine-style emails. Each one names the photos it needs and the sections you label.
   Photos are drawn once with their color blocks and frames, because mail apps cannot layer or crop. */
var MAIL_PRO = {
  spotlight: { name: 'Spotlight', note: 'A tall photo up top, a wide photo, two cards and a side feature. Needs 5 photos.', look: { fill: '#F2B632', text: '#2B2B2B', font: 'modern' },
    photos: ['Top photo', 'Wide photo', 'Left card', 'Right card', 'Side photo'],
    secs: function () { return [['Under The Wide Photo', null, 'Every night is open to everyone. Come early, bring someone with you, and stay as long as you like.'], ['Section Heading', 'What To Expect', null], ['Left Card', 'Worship', 'Live worship every night, led by our team.'], ['Right Card', 'The Word', 'Clear, simple preaching about Jesus.'], ['Side Feature', 'Serve With Us', 'It takes many hands. There is a place for you on the team.']]; } },
  bold: { noMsg: true, name: 'Bold Blocks', note: 'Big type and strong color bands, with three numbered points. Needs 3 photos.', look: { fill: '#E8674A', text: '#161C52', font: 'strong' },
    photos: ['Top photo', 'Left photo', 'Right photo'],
    secs: function () { return [['Dark Band', 'You Are Invited', 'Whatever your story is, there is a seat for you. Come and see what God will do.'], ['Color Band', 'Come As You Are', null], ['Left Photo', 'Worship', 'Voices lifted together, every night.'], ['Right Photo', 'Prayer', 'A team ready to pray with you.'], ['Point 1', 'Free To Attend', null], ['Point 2', 'Bring A Friend', null], ['Point 3', 'All Ages Welcome', null]]; } },
  framed: { noMsg: true, name: 'Fresh Frame', note: 'A framed photo, ruled headings and three numbered steps. Needs 4 photos.', look: { fill: '#5FDB4B', text: '#111111', font: 'modern' },
    photos: ['Framed photo', 'Step 1 photo', 'Step 2 photo', 'Step 3 photo'],
    secs: function () { return [['First Heading', 'Join Us', 'We are gathering again, and we would love for you to be part of it.'], ['Second Heading', 'How It Works', 'Three simple steps, and we will take care of the rest.'], ['Step 1', 'Come', 'Show up just as you are.'], ['Step 2', 'Connect', 'Meet people who care.'], ['Step 3', 'Serve', 'Find your place on the team.']]; } },
  editorial: { noMsg: true, name: 'Editorial', note: 'Soft color blocks, serif headings and three numbered photos. Needs 4 photos.', look: { fill: '#C4806A', text: '#22324D', font: 'elegant' },
    photos: ['Main photo', 'Photo 01', 'Photo 02', 'Photo 03'],
    secs: function (e) { return [['Beside The Photo', 'Save Your Seat', 'We are making room for you. Let us know you are coming so we can be ready.'], ['Middle Section', 'This Year', 'A few moments from last time, and a glimpse of what is ahead.'], ['Line 1', e.time || 'Every Night', null], ['Line 2', e.where || 'One Place', null], ['Line 3', 'Bring A Friend', null], ['Bottom Block', 'We Saved You A Seat', 'Questions before you come? Just reply to this email.']]; } },
  announce: { name: 'Clean Announcement', note: 'No photos. Your logo, a large headline and three numbered points.', look: {},
    photos: [],
    secs: function () { return [['Point 1', 'Come', 'Doors open early. Find a seat and settle in.'], ['Point 2', 'Bring', 'A friend, a neighbor, your whole family.'], ['Point 3', 'Expect', 'Worship, the Word and prayer.'], ['Closing Line', 'We cannot wait to see you.', null]]; } },
  gallery: { name: 'Gallery', note: 'Six photos in a mosaic with color blocks, then your message. Needs 6 photos.', look: { fill: '#0F6B6B', text: '#14202B', font: 'modern' },
    photos: ['Large photo', 'Top right', 'Middle left', 'Middle center', 'Middle right', 'Bottom wide'],
    secs: function () { return [['Section', 'Moments From Last Time', 'These are the faces and the moments that keep us coming back.'], ['Closing Line', 'See you there.', null]]; } }
};
Object.keys(MAIL_PRO).forEach(function (k) { MAIL_TPL.push([k, MAIL_PRO[k].name, MAIL_PRO[k].note]); });
function mailLook(m) { return Object.assign({}, (MAIL_PRO[m.template] || {}).look || {}, m.fields.style || {}); }
// The sections of a designed email: what the person typed, over the starting words.
function mailSecs(m) {
  var P = MAIL_PRO[m.template]; if (!P) return [];
  var e = mailEvData(byId('ed_events', m.event_id) || S.ev), saved = m.fields.secs || [];
  return P.secs(e).map(function (s, i) { var v = saved[i] || {}; return { l: s[0], hasT: s[1] !== null, hasX: s[2] !== null, t: v.t !== undefined ? v.t : s[1] || '', x: v.x !== undefined ? v.x : s[2] || '' }; });
}
/* What gets drawn for each design: [id, width, height, draw(x, P, T, C)].
   P(i, x, y, w, h) places photo i cropped to fill; T writes spaced capitals; C holds the colors. */
var MAIL_ART = {
  spotlight: function () { return [
    ['hero', 1200, 620, function (x, P, T, C) { x.fillStyle = C.gray; x.fillRect(0, 0, 1200, 620); P(0, 520, 0, 680, 620); x.fillStyle = C.acc; x.fillRect(90, 214, 96, 10); T(C.kicker, 90, 300, 44, '#ffffff', 10, 400); x.fillStyle = '#ffffff'; x.fillRect(150, 530, 900, 90); }],
    ['wide', 1088, 640, function (x, P) { P(1, 0, 0, 1088, 640); }],
    ['c1', 520, 520, function (x, P) { P(2, 0, 0, 520, 520); }],
    ['c2', 520, 520, function (x, P) { P(3, 0, 0, 520, 520); }],
    ['side', 520, 400, function (x, P) { P(4, 0, 0, 520, 400); }]]; },
  bold: function () { return [
    ['hero', 1200, 620, function (x, P, T, C) { x.fillStyle = C.acc; x.fillRect(0, 80, 1200, 540); P(0, 44, 0, 1112, 576); }],
    ['p1', 520, 620, function (x, P) { P(1, 0, 0, 520, 620); }],
    ['p2', 520, 620, function (x, P) { P(2, 0, 0, 520, 620); }]]; },
  framed: function () { return [
    ['main', 1200, 800, function (x, P, T, C) {
      var dots = function (a, b) { x.fillStyle = C.acc; for (var i = 0; i < 6; i++) for (var j = 0; j < 6; j++) { x.beginPath(); x.arc(a + i * 26, b + j * 26, 5, 0, 7); x.fill(); } };
      dots(120, 40); dots(960, 640);
      x.fillStyle = C.acc; x.fillRect(220, 50, 760, 700); P(0, 254, 84, 692, 632);
      var tag = function (t, y) { if (!t) return; x.font = 'bold 26px Helvetica, Arial, sans-serif'; var w = Math.min(560, t.length * 26 + 56); x.fillStyle = C.ink; x.fillRect(130, y, w, 52); T(t, 158, y + 35, 24, C.onInk, 6, w - 40, 1); };
      tag(C.kicker, 560); tag(C.place, 624); }],
    ['s1', 360, 440, function (x, P) { P(1, 0, 0, 360, 440); }],
    ['s2', 360, 440, function (x, P) { P(2, 0, 0, 360, 440); }],
    ['s3', 360, 440, function (x, P) { P(3, 0, 0, 360, 440); }]]; },
  editorial: function () { return [
    ['hero', 600, 700, function (x, P, T, C) { x.fillStyle = C.blush; x.fillRect(0, 150, 600, 550); P(0, 56, 0, 488, 620); x.fillStyle = C.acc; x.fillRect(560, 40, 40, 150); }],
    ['trio', 1200, 480, function (x, P, T, C) { x.fillStyle = C.blush; x.fillRect(0, 250, 1200, 230); [0, 1, 2].forEach(function (i) { var a = 56 + i * 370; P(i + 1, a, 0, 348, 420); x.font = '300 84px Georgia, serif'; x.fillStyle = '#ffffff'; x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 12; x.fillText('0' + (i + 1), a + 18, 400); x.shadowBlur = 0; }); }]]; },
  announce: function () { return []; },
  gallery: function () { return [
    ['mosaic', 1200, 1040, function (x, P, T, C) { P(0, 0, 0, 700, 420); x.fillStyle = C.acc; x.fillRect(714, 0, 486, 130); P(1, 714, 144, 486, 276); P(2, 0, 434, 390, 300); P(3, 404, 434, 390, 300); P(4, 808, 434, 392, 300); x.fillStyle = C.ink; x.fillRect(0, 748, 300, 292); P(5, 314, 748, 886, 292); }]]; }
};
function mailArtColors(m) {
  var st = mailStyle(mailLook(m)), e = mailEvData(byId('ed_events', m.event_id) || S.ev);
  return { acc: st.fill, ink: st.text, onInk: mailOn(st.text), gray: mailMix(st.text, 0.66), blush: mailMix(st.fill, 0.66), ph: mailMix(st.text, 0.86), kicker: String(e.when || '').toUpperCase(), place: String(e.where || '').toUpperCase() };
}
function mailArtKey(m) { var C = mailArtColors(m); return [m.template, C.acc, C.ink, C.kicker, C.place].concat((m.fields.photos || []).slice(0, 6)).join('|'); }
function mailArtNow(m) { return S.mailArt && S.mailArt.key === mailArtKey(m) ? S.mailArt.map : null; }
function mailArt(m) {
  var spec = (MAIL_ART[m.template] || function () { return []; })(), key = mailArtKey(m), C = mailArtColors(m), ph = (m.fields.photos || []).slice(0, 6);
  if (S.mailArt && S.mailArt.key === key) return Promise.resolve(S.mailArt.map);
  return Promise.all(ph.map(function (u) { return new Promise(function (ok) { var im = new Image(); if (!/^data:/.test(u)) im.crossOrigin = 'anonymous'; im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = u; }); })).then(function (ims) {
    var map = {};
    spec.forEach(function (a) {
      var c = document.createElement('canvas'); c.width = a[1]; c.height = a[2]; var x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, a[1], a[2]);
      var P = function (i, rx, ry, rw, rh) {
        var im = ims[i];
        if (!im) { x.fillStyle = C.ph; x.fillRect(rx, ry, rw, rh); x.fillStyle = mailMix(C.ink, 0.45); x.font = 'bold ' + Math.round(Math.min(rw, rh) / 9) + 'px Helvetica, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Photo ' + (i + 1), rx + rw / 2, ry + rh / 2); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; return; }
        var s = Math.max(rw / im.width, rh / im.height), sw = rw / s, sh = rh / s; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) * 0.35, sw, sh, rx, ry, rw, rh);
      };
      var T = function (t, tx, ty, size, color, gap, maxW, lines) {
        if (!t) return; x.font = 'bold ' + size + 'px Helvetica, Arial, sans-serif'; x.fillStyle = color; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
        var wd = function (s) { var w = 0; for (var i = 0; i < s.length; i++) w += x.measureText(s[i]).width + gap; return w; };
        var out = [], cur = ''; String(t).split(' ').forEach(function (w) { var nx = cur ? cur + ' ' + w : w; if (cur && wd(nx) > maxW) { out.push(cur); cur = w; } else cur = nx; }); if (cur) out.push(cur);
        out.slice(0, lines || 3).forEach(function (ln, k) { var px = tx; for (var i = 0; i < ln.length; i++) { if (px - tx > maxW) break; x.fillText(ln[i], px, ty + k * size * 1.5); px += x.measureText(ln[i]).width + gap; } });
      };
      a[3](x, P, T, C);
      try { map[a[0]] = c.toDataURL('image/jpeg', 0.86); } catch (er) { map[a[0]] = ''; }
    });
    S.mailArt = { key: key, map: map }; return map;
  });
}
function mailHostArt(m) {
  m._art = null; if (!MAIL_PRO[m.template]) return Promise.resolve();
  var key = mailArtKey(m);
  return mailArt(m).then(function (map) {
    if (DB.mode !== 'cloud') { m._art = map; return; }
    if (S.mailArtUrl && S.mailArtUrl.key === key) { m._art = S.mailArtUrl.map; return; }
    var out = {};
    return Object.keys(map).reduce(function (p, id) { return p.then(function () { if (!map[id]) return; return fetch(map[id]).then(function (r) { return r.blob(); }).then(function (b) { return DB.upload(org().id + '/art-' + uuid() + '.jpg', b); }).then(function (u) { out[id] = u; }); }); }, Promise.resolve()).then(function () { S.mailArtUrl = { key: key, map: out }; m._art = out; });
  });
}
// The rows of a designed email. K carries the colors, fonts and shared pieces from mailHtml.
function mailPro(tpl, d, K) {
  var o = d.org || {}, e = d.ev || {}, s = d.secs || [], acc = K.acc, ink = K.ink, onAcc = K.onAcc, onInk = K.onInk, muted = '#5E6570', E = mailEsc;
  var S_ = function (i) { return s[i] || { t: '', x: '' }; };
  var W = function (html, pad, bg, extra) { return '<tr><td' + (bg ? ' bgcolor="' + bg + '"' : '') + ' style="padding:' + pad + (bg ? ';background:' + bg : '') + (extra || '') + '">' + html + '</td></tr>'; };
  var A = function (id, alt) { var u = (d.art || {})[id]; return u ? '<img src="' + E(u) + '" alt="' + E(alt || '') + '" width="600" style="width:100%;height:auto;display:block;border:0">' : ''; };
  var cap = function (t, px, col, ls, al, mb) { return t ? '<div style="' + K.sans + 'font-size:' + px + 'px;line-height:1.3;font-weight:bold;letter-spacing:' + ls + 'px;text-transform:uppercase;color:' + col + ';text-align:' + (al || 'center') + ';margin:0 0 ' + (mb === undefined ? 8 : mb) + 'px">' + E(t) + '</div>' : ''; };
  var ser = function (t, px, col, al, extra) { return t ? '<div style="' + K.serif + 'font-size:' + px + 'px;line-height:1.2;color:' + col + ';text-align:' + (al || 'center') + ';margin:0 0 10px;' + (extra || 'font-weight:bold') + '">' + E(t) + '</div>' : ''; };
  var p = function (t, col, al, px) { return String(t || '').split(/\n\s*\n|\n/).map(function (q) { return q.trim(); }).filter(Boolean).map(function (q) { return '<p style="margin:0 0 12px;' + K.sans + 'font-size:' + (px || 15) + 'px;line-height:1.6;color:' + (col || muted) + ';text-align:' + (al || 'center') + '">' + E(q) + '</p>'; }).join(''); };
  var cols = function (cells, gap, valign) { var n = cells.length, g = gap === undefined ? 14 : gap; return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' + cells.map(function (c, i) { var gp = g >= 18 ? 4 : 3, cw = Math.floor((100 - gp * (n - 1)) / n * 10) / 10; return (i ? '<td width="' + gp + '%" style="width:' + gp + '%;font-size:0;line-height:0">&nbsp;</td>' : '') + '<td width="' + cw + '%" valign="' + (valign || 'top') + '" style="width:' + cw + '%">' + c + '</td>'; }).join('') + '</tr></table>'; };
  var brand = function (col, h) { return K.logoImg(h || 40) || cap(o.name, 13, col, 3, 'center', 0); };
  var num = function (n, bg, fg, ring) { return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 8px"><tr><td align="center" valign="middle" width="38" height="38" ' + (bg ? 'bgcolor="' + bg + '" ' : '') + 'style="width:38px;height:38px;border-radius:19px;' + (ring ? 'border:2px solid ' + ring + ';' : '') + K.sans + 'font-size:17px;font-weight:bold;color:' + fg + '">' + n + '</td></tr></table>'; };
  var ruled = function (t) { var ln = '<td style="border-top:2px solid ' + ink + ';font-size:0;line-height:0" width="22%">&nbsp;</td>'; return t ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px"><tr>' + ln + '<td align="center" style="padding:0 10px;' + K.sans + 'font-size:20px;letter-spacing:4px;text-transform:uppercase;color:' + ink + '">' + E(t) + '</td>' + ln + '</tr></table>' : ''; };
  var full = function (id, alt) { var a = A(id, alt); return a ? '<tr><td style="padding:0;font-size:0;line-height:0">' + a + '</td></tr>' : ''; };
  var act = function (pad, dark) { var x = K.details() + K.btn(dark); return x ? W(x, pad || '8px 28px 28px') : ''; };
  var head = d.headline || e.title, r = '';
  if (tpl === 'spotlight') {
    r = W(brand(onAcc), '16px 24px', acc, ';text-align:center') + full('hero', e.when) +
      W(cap(head, 26, ink, 7, 'center', 14) + p(d.message), '8px 28px 6px') + W(A('wide'), '8px 28px 18px') + (S_(0).x ? W(p(S_(0).x), '0 28px 4px') : '') +
      (S_(1).t ? W('<div style="' + K.sans + 'font-size:22px;font-weight:bold;font-style:italic;letter-spacing:3px;text-transform:uppercase;color:' + ink + ';text-align:center">' + E(S_(1).t) + '</div>', '16px 28px 16px') : '') +
      W(cols([2, 3].map(function (i) { return A(i === 2 ? 'c1' : 'c2') + '<div style="background:#F3F3F3;padding:14px 10px 6px">' + cap(S_(i).t, 14, ink, 2) + p(S_(i).x, muted, 'center', 13) + '</div>'; })), '0 28px 26px') +
      W(cols(['<div style="padding-top:6px">' + cap(S_(4).t, 15, ink, 4, 'right', 10) + p(S_(4).x, muted, 'right', 13) + '</div>', A('side')]), '0 28px 24px') + act() +
      W(cap(o.name, 12, onInk, 3, 'center', 0), '22px 24px', ink);
  } else if (tpl === 'bold') {
    r = W('<div style="' + K.serif + 'font-size:38px;line-height:1.05;font-weight:bold;text-transform:uppercase;color:' + K.accText + '">' + E(head) + '</div>' + cap(e.when, 18, ink, 1, 'left', 0), '28px 28px 18px') + full('hero') +
      W(cap(S_(0).t, 24, onInk, 1, 'center', 10) + p(S_(0).x, onInk), '26px 30px 16px', ink) + (S_(1).t ? W(cap(S_(1).t, 19, onAcc, 1, 'center', 0), '16px 24px', acc) : '') +
      W(cols([2, 3].map(function (i) { return A(i === 2 ? 'p1' : 'p2') + '<div style="padding:12px 2px 0">' + cap(S_(i).t, 14, ink, 1) + p(S_(i).x, muted, 'center', 13) + '</div>'; }), 20), '26px 30px 8px') +
      W('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' + [4, 5, 6].map(function (i, k) { return (k ? '<td width="3%" style="font-size:0">&nbsp;</td>' : '') + '<td width="31%" valign="top" bgcolor="' + acc + '" style="padding:16px 6px 12px;background:' + acc + '">' + num(k + 1, '', onAcc, onAcc) + cap(S_(i).t, 12, onAcc, 1, 'center', 0) + '</td>'; }).join('') + '</tr></table>', '8px 30px 22px') + act() +
      W('&nbsp;', '0', ink, ';height:12px;line-height:12px;font-size:0');
  } else if (tpl === 'framed') {
    r = W(brand(onAcc), '14px 24px', acc, ';text-align:center') + W(ruled(S_(0).t) + p(S_(0).x, muted, 'center', 14), '28px 28px 8px') + full('main', [e.when, e.where].filter(Boolean).join(', ')) +
      W(ruled(S_(1).t) + p(S_(1).x, muted, 'center', 14), '14px 28px 8px') +
      W(cols([2, 3, 4].map(function (i, k) { return num(k + 1, acc, onAcc) + A('s' + (k + 1)) + '<div style="padding:10px 0 0">' + cap(S_(i).t, 12, ink, 2, 'center', 4) + p(S_(i).x, muted, 'center', 12) + '</div>'; }), 12), '6px 24px 12px') + act('8px 28px 22px', true) +
      W('<div style="border-top:5px dotted ' + acc + ';font-size:0;line-height:0">&nbsp;</div>', '0 28px 26px');
  } else if (tpl === 'editorial') {
    var lite = 'font-weight:normal;letter-spacing:1.5px;text-transform:uppercase';
    r = W(cap(o.name, 11, onInk, 3, 'center', 0), '11px 24px', ink) + W(ser(head, 28, ink, 'center', lite) + '<div style="' + K.sans + 'font-size:13px;color:' + ink + ';text-align:center"><span style="border-bottom:1px solid ' + ink + ';padding-bottom:2px">' + E([e.when, e.time].filter(Boolean).join(' · ')) + '</span></div>', '28px 28px 22px') +
      W(cols([A('hero'), ser(S_(0).t, 25, ink, 'left', 'font-weight:normal') + p(S_(0).x, muted, 'left', 13)], 18, 'middle'), '0 28px 10px') +
      W(ser(S_(1).t, 17, ink, 'center', lite) + p(S_(1).x, muted, 'center', 13), '24px 34px 12px') + full('trio') +
      W([2, 3, 4].map(function (i) { return S_(i).t ? '<div style="padding:16px 8px;border-bottom:3px solid ' + K.blush + ';' + K.serif + 'font-size:14px;letter-spacing:2px;text-transform:uppercase;color:' + muted + ';text-align:center">' + E(S_(i).t) + '</div>' : ''; }).join(''), '4px 0 0') + act('24px 28px 26px') +
      W(ser(S_(5).t, 25, onInk, 'center', lite) + p(S_(5).x, onInk, 'center', 14), '30px 32px 20px', ink);
  } else if (tpl === 'announce') {
    r = W(K.logoBand(64), '34px 32px', acc, ';text-align:center') +
      W(cap(e.when, 13, K.accText, 3, 'center', 12) + ser(head, 36, ink) + '<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:14px auto 18px"><tr><td width="64" height="4" bgcolor="' + acc + '" style="font-size:0;line-height:0">&nbsp;</td></tr></table>' + p(d.message, K.bodyCol, 'center', 16), '34px 34px 12px') +
      W(cols([0, 1, 2].map(function (i) { return num(i + 1, acc, onAcc) + cap(S_(i).t, 13, ink, 2, 'center', 6) + p(S_(i).x, muted, 'center', 13); }), 12), '24px 22px 12px', K.tint) + act('24px 28px 28px') +
      (S_(3).t ? W(ser(S_(3).t, 20, onInk, 'center', 'font-weight:bold;margin:0'), '26px 32px 16px', ink) : '');
  } else {
    r = W(brand(ink, 44), '22px 24px', '', ';text-align:center') + full('mosaic', 'Photos') +
      W(cap(e.when, 12, K.accText, 3, 'center', 12) + ser(head, 30, ink) + p(d.message), '30px 34px 4px') + W(cap(S_(0).t, 14, ink, 3, 'center', 10) + p(S_(0).x, muted, 'center', 14), '14px 34px 4px') + act() +
      (S_(1).t ? W(cap(S_(1).t, 13, onInk, 2, 'center', 0), '22px 24px', ink) : '');
  }
  return r;
}
