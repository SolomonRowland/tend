// The Privacy Policy agreement (sign-up, existing accounts, the server check), Settings › Privacy,
// Delete My Account, photos removed with an erase, and Social Security cards keeping only the last 4 digits.
const { chromium } = require('playwright');
const fs = require('fs');
const { Pool } = require('pg');
const MOCK = fs.readFileSync(__dirname + '/mock-client.js', 'utf8');
const APP = 'http://localhost:8766/';
const pg = new Pool({ host: process.env.PGHOST || '127.0.0.1', user: process.env.PGUSER || 'postgres', password: process.env.PGPASSWORD || 'pg', database: process.env.PGDATABASE || 'tendtest' });
const one = async (sql, args) => (await pg.query(sql, args || [])).rows[0];
let ok = 0, bad = 0;
function check(name, cond, extra) { if (cond) { ok++; console.log('PASS', name); } else { bad++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); } }
const PROFILE = { first: 'Pat', last: 'Lee', phone: '(555) 555-0100', email: 'pat@x.com', dob: '1990-01-01', remindDays: 7, alertHour: 9, cal: 'apple', prefsSet: true };
async function phone(b) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  await ctx.addInitScript(MOCK);
  await ctx.addInitScript(pf => { if (!localStorage.getItem('tend.profile')) localStorage.setItem('tend.profile', JSON.stringify(pf)); localStorage.setItem('tend.swipeHint', '1'); }, PROFILE);
  return ctx.newPage();
}
(async () => {
  const b = await chromium.launch(); const errs = [];
  const stamp = Date.now(), em = 'priv' + stamp + '@x.com';

  // ---- sign-up needs the box ticked ----
  const p = await phone(b); p.on('pageerror', e => errs.push(e.message));
  await p.goto(APP); await p.waitForSelector('#authForm');
  check('signing in shows a link to the Privacy Policy', await p.evaluate(() => [...document.querySelectorAll('.welcome a')].some(a => /privacy\/$/.test(a.href) && a.target === '_blank')));
  check('signing in has no agreement box', await p.locator('#authAgree').count() === 0);
  await p.click('[data-act=auth-mode][data-m=up]');
  check('creating an account shows an unticked agreement box', await p.evaluate(() => { const c = document.getElementById('authAgree'); return !!c && !c.checked; }));
  check('the box links to the Privacy Policy', await p.evaluate(() => /privacy\/$/.test(document.querySelector('.agree a').href)));
  check('Create Account is off until the box is ticked', await p.locator('#authForm button[type=submit]').isDisabled());
  await p.fill('#authEmail', em); await p.fill('#authPass', 'password123');
  await p.click('#authAgree');
  check('ticking the box turns Create Account on', !(await p.locator('#authForm button[type=submit]').isDisabled()));
  await p.click('[data-act=auth-mode][data-m=in]'); await p.click('[data-act=auth-mode][data-m=up]');
  check('switching back keeps the tick', await p.evaluate(() => document.getElementById('authAgree').checked));
  await p.click('#authForm button[type=submit]');
  await p.waitForSelector('#houseName');
  const ag = await one("select a.version, a.via, a.app_version from public.policy_agreements a join auth.users u on u.id = a.user_id where u.email = $1", [em]);
  check('the agreement is recorded with its version, where and app version', ag && ag.version === '1.0' && /sign-up/.test(ag.via) && ag.app_version === await p.evaluate(() => APP_VERSION), ag);
  await p.fill('#houseName', 'Lee Home'); await p.click('[data-act=house-create]');
  await p.waitForSelector('.welcome [data-act=example]'); await p.click('.welcome [data-act=example]'); await p.waitForSelector('.stats');
  check('after agreeing, a household is made and filled', await p.evaluate(() => db.tasks.length > 10));

  // ---- Settings › Privacy ----
  await p.evaluate(() => go('settings', {}, false));
  check('Settings has a Privacy row', await p.locator('[data-act=set-sec][data-sec=privacy]').count() === 1);
  await p.click('[data-act=set-sec][data-sec=privacy]');
  const ptxt = await p.evaluate(() => document.getElementById('view').innerText);
  check('Privacy shows the version agreed to and when', /You agreed to version 1\.0 on/.test(ptxt), ptxt.slice(0, 300));
  check('Privacy links to the policy', await p.evaluate(() => /privacy\/$/.test(document.querySelector('#view a.btn').href)));
  check('Privacy offers a copy of your data and account deletion', /Save a Copy of Your Data/.test(ptxt) && /Delete My Account/.test(ptxt));
  check('the policy page is there and readable', await (async () => { const q = await p.context().newPage(); const r = await q.goto(APP + 'privacy/'); const t = await q.evaluate(() => document.body.innerText); await q.close(); return r.ok() && /Tend Privacy Policy/.test(t) && /Delete My Account/.test(t) && /Version 1\.0/.test(t); })());

  // ---- Social Security cards keep only the last 4 digits ----
  await p.evaluate(() => go('edit-item', { form: { type: 'Document', name: '', f_kind: 'Social Security card' } }, false));
  check('a Social Security card asks for the last 4 digits only', await p.evaluate(() => { const i = document.querySelector('input[name=f_number]'); return i && i.maxLength === 4 && /Last 4 Digits/.test(i.closest('label').innerText); }));
  await p.evaluate(() => { ui.form.f_number = '123-45-6789'; document.querySelector('input[name=f_number]').removeAttribute('maxlength'); document.querySelector('input[name=f_number]').value = '123-45-6789'; document.querySelector('input[name=f_holder]').value = 'Pat'; });
  await p.click('[data-act=save-item]'); await p.waitForTimeout(200);
  check('saving keeps only the last 4 digits', await p.evaluate(() => { const d = db.items.find(x => x.type === 'Document' && x.fields.kind === 'Social Security card'); return d && d.fields.number === '6789'; }));
  check('an SSN already saved in full is cut to the last 4 on load', await p.evaluate(() => { const d = normalize({ items: [{ id: 'b1', type: 'Document', name: 'SSN', fields: { kind: 'Social Security card', number: '987654321' } }, { id: 'b2', type: 'Document', name: 'Passport', fields: { kind: 'Passport', number: 'X1234567' } }] }); return d.items[0].fields.number === '4321' && d.items[1].fields.number === 'X1234567'; }));
  await p.evaluate(() => go('edit-item', { form: { type: 'Document', name: '', f_kind: 'Passport' } }, false));
  check('other documents keep their full number', await p.evaluate(() => { const i = document.querySelector('input[name=f_number]'); return i && i.maxLength < 0 && /Number/.test(i.closest('label').innerText); }));
  await p.evaluate(() => back());

  // ---- Erase removes the household's photos ----
  const hid = await p.evaluate(() => C.hid);
  await p.evaluate(async h => {
    const t = db.tasks[0], it = db.items[0];
    for (const [o, n] of [[t, 'a'], [it, 'b']]) { const path = h + '/' + o.id + '/' + n + '.jpg'; await C.sb.storage.from('photos').upload(path, new Blob(['x'], { type: 'image/jpeg' })); o.photos = [{ p: path, at: iso(today()), by: 'Pat' }]; }
    save();
  }, hid);
  check('two photos stored', (await one('select count(*)::int as n from storage.objects where name like $1', [hid + '/%'])).n === 2);
  await p.evaluate(() => go('set', { sec: 'data' }, false));
  await p.click('[data-act=wipe]'); await p.click('[data-act=confirm-ok]'); await p.waitForTimeout(800);
  check('Erase All Data removes the household’s photos', (await one('select count(*)::int as n from storage.objects where name like $1', [hid + '/%'])).n === 0);

  // ---- an existing account that never agreed (from before the policy) ----
  await pg.query('delete from public.policy_agreements where user_id = (select id from auth.users where email = $1)', [em]);
  const q = await phone(b); q.on('pageerror', e => errs.push(e.message));
  await q.goto(APP); await q.waitForSelector('#authForm');
  await q.fill('#authEmail', em); await q.fill('#authPass', 'password123'); await q.click('#authForm button[type=submit]');
  await q.waitForSelector('#agreeBox');
  check('an existing account is asked to agree before seeing its list', await q.evaluate(() => /Privacy Policy/.test(document.querySelector('.welcome h1').innerText) && !document.querySelector('.stats')));
  check('Continue is off until the box is ticked', await q.locator('[data-act=policy-agree]').isDisabled());
  // the server refuses changes until they agree, whatever the app does
  const refused = await q.evaluate(async () => { const r = await C.sb.from('records').upsert([{ household_id: C.hid, kind: 'task', id: 'sneak', data: { name: 'x' }, deleted: false }]); return !!r.error; });
  check('the server refuses list changes before agreeing', refused);
  await q.click('#agreeBox'); await q.click('[data-act=policy-agree]');
  await q.waitForSelector('.stats, .welcome [data-act=example]');
  check('after agreeing, the household opens', await q.evaluate(() => !!C.hid && C.agreed && C.agreed.version === '1.0'));
  const ag2 = await one("select via from public.policy_agreements a join auth.users u on u.id = a.user_id where u.email = $1", [em]);
  check('that agreement is recorded too', ag2 && /first sign-in/.test(ag2.via), ag2);

  // ---- Delete My Account (the only person, so the household goes too) ----
  await q.evaluate(async h => { const t = db.tasks[0] || (db.tasks.push({ id: 'tz', name: 'Z', cat: 'Home', freq: 'Yearly', history: [], active: true }), db.tasks[0]); const path = h + '/' + t.id + '/c.jpg'; await C.sb.storage.from('photos').upload(path, new Blob(['x'], { type: 'image/jpeg' })); t.photos = [{ p: path }]; save(); }, hid);
  await q.evaluate(() => go('set', { sec: 'privacy' }, false));
  check('deleting warns that the whole household goes when you’re its only person', await q.evaluate(() => /only person in Lee Home/.test(document.getElementById('view').innerText)));
  await q.click('[data-act=account-del]');
  check('Delete My Account asks first', await q.evaluate(() => /Delete Your Account\?/.test(document.getElementById('modal').innerText) && /whole list/.test(document.getElementById('modal').innerText)));
  await q.click('[data-act=confirm-ok]');
  await q.waitForSelector('#authForm');
  check('after deleting, Tend shows that the account was deleted', await q.evaluate(() => /Your account was deleted/.test(document.body.innerText)));
  check('the sign-in is gone', !(await one('select id from auth.users where email = $1', [em])));
  check('the household and its list are gone', (await one('select count(*)::int as n from public.households where id = $1', [hid])).n === 0 && (await one('select count(*)::int as n from public.records where household_id = $1', [hid])).n === 0);
  check('its photos are gone', (await one('select count(*)::int as n from storage.objects where name like $1', [hid + '/%'])).n === 0);
  check('the phone keeps no copy of the list or profile', await q.evaluate(() => !Object.keys(localStorage).some(k => /^tend\.data\.h\./.test(k)) && !localStorage.getItem('tend.profile')));
  await q.fill('#authEmail', em); await q.click('[data-act=auth-mode][data-m=in]'); await q.fill('#authPass', 'password123'); await q.click('#authForm button[type=submit]'); await q.waitForTimeout(500);
  check('the deleted account can’t sign in', await q.evaluate(() => !C.user && /don’t match/.test(document.body.innerText)));

  check('no page errors', errs.length === 0, errs);
  console.log(ok + ' passed ' + bad + ' failed');
  await b.close(); await pg.end(); process.exit(bad ? 1 : 0);
})().catch(async e => { console.error(e); process.exit(1); });
