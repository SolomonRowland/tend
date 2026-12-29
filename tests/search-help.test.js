// Search everything, the Settings sections, the Help Center and its pictures, and Update App.
const { chromium } = require('playwright');
const fs = require('fs');
const MOCK = fs.readFileSync(__dirname + '/mock-client.js', 'utf8');
const APP = 'http://localhost:8766/';
let ok = 0, bad = 0;
function check(name, cond, extra) { if (cond) { ok++; console.log('PASS', name); } else { bad++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra)); } }
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [w, h] of [[390, 800], [1280, 800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 500, hasTouch: w < 500 });
    await ctx.addInitScript(MOCK);
    await ctx.addInitScript(() => { if (!localStorage.getItem('tend.profile')) localStorage.setItem('tend.profile', JSON.stringify({ first: 'Solomon', last: 'Lee', phone: '(555) 555-0100', email: 'a@b.com', dob: '1990-01-01', remindDays: 7, alertHour: 9, cal: 'apple', prefsSet: true })); });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(w + ': ' + e.message));
    await p.goto(APP); await p.waitForSelector('#authForm');
    await p.click('[data-act=auth-mode][data-m=up]'); await p.fill('#authEmail', 'find' + w + '-' + Date.now() + '@x.com'); await p.fill('#authPass', 'password123'); await p.evaluate(() => { const c = document.getElementById('authAgree'); if (c && !c.checked) c.click(); }); await p.click('#authForm button[type=submit]');
    await p.waitForSelector('#houseName'); await p.click('[data-act=house-create]');
    await p.waitForSelector('.welcome [data-act=example]'); await p.click('.welcome [data-act=example]'); await p.waitForSelector('.stats');
    const tag = w < 500 ? 'phone: ' : 'computer: ';
    // the search button is on every tab
    for (const [s, o] of [['home', {}], ['list', { filter: 'all', cat: '', q: '' }], ['calendar', {}], ['contacts', { cq: '' }], ['items', { bq: '' }]]) {
      await p.evaluate(([s, o]) => go(s, o), [s, o]);
      check(tag + 'search button on ' + s, await p.locator('#view [data-act=find]').count() === 1);
    }
    await p.evaluate(() => go('home')); await p.click('#view [data-act=find]');
    check(tag + 'search opens with the box focused', await p.evaluate(() => ui.screen === 'find' && document.activeElement && document.activeElement.id === 'fq'));
    const vin = await p.evaluate(() => { const c = db.items.find(b => b.fields.vin); return c && c.fields.vin; });
    await p.fill('#fq', vin.slice(-6).toLowerCase());
    check(tag + 'a VIN finds its vehicle', await p.evaluate(() => /Belongings/.test(document.getElementById('results').innerText) && !!document.querySelector('#results [data-act=item]')));
    const ph = await p.evaluate(() => db.contacts.find(c => c.phone).phone.replace(/\D/g, '').slice(-4));
    await p.fill('#fq', ph);
    check(tag + 'a phone number finds its contact', await p.locator('#results [data-act=contact]').count() >= 1);
    await p.fill('#fq', 'oil change');
    check(tag + 'two words both have to match', await p.evaluate(() => { const ids = [...document.querySelectorAll('#results [data-act=task]')].map(x => x.getAttribute('data-id')); const all = db.tasks.filter(t => /oil/.test(taskHay(t)) && /change/.test(taskHay(t))).length; return ids.length >= 1 && ids.every(id => { const h = taskHay(db.tasks.find(t => t.id === id)); return h.includes('oil') && h.includes('change'); }) && document.querySelector('#results .findn').textContent == all; }));
    await p.fill('#fq', 'filter');
    const more = await p.locator('[data-act=find-all]').count();
    if (more) { const n0 = await p.locator('#results .findg').first().locator('[data-act=task]').count(); await p.locator('[data-act=find-all]').first().click(); check(tag + 'Show All shows the rest', await p.locator('#results .findg').first().locator('[data-act=task]').count() > n0); }
    await p.fill('#fq', 'snooze');
    check(tag + 'search finds help guides', await p.locator('#results [data-act=help-guide]').count() >= 1);
    await p.locator('#results [data-act=help-guide]').first().click();
    check(tag + 'a help result opens the guide', await p.evaluate(() => ui.screen === 'help-guide'));
    await p.click('[data-act=back]');
    check(tag + 'Back returns to the search', await p.evaluate(() => ui.screen === 'find' && document.getElementById('fq').value === 'snooze'));
    await p.fill('#fq', 'zzzqqq');
    check(tag + 'no matches says so', /No Matches/.test(await p.textContent('#results')));
    // settings: a menu of sections
    await p.evaluate(() => go('settings'));
    const secs = await p.evaluate(() => [...document.querySelectorAll('[data-act=set-sec]')].map(x => x.getAttribute('data-sec')));
    check(tag + 'settings lists its sections', ['house', 'remind', 'look', 'data', 'about'].every(x => secs.includes(x)), secs);
    for (const s of secs) {
      await p.click('[data-act=set-sec][data-sec=' + s + ']');
      const t = await p.evaluate(() => ({ s: ui.screen, h: document.querySelector('.head h1').textContent, bad: /undefined|NaN/.test(view.innerText) }));
      check(tag + 'section ' + s + ' opens on its own page', t.s === 'set' && !t.bad, t);
      await p.click('[data-act=back]');
    }
    await p.click('[data-act=set-sec][data-sec=look]'); await p.click('[data-act=mode][data-v=dark]');
    check(tag + 'appearance changes stay on its page', await p.evaluate(() => ui.screen === 'set' && document.documentElement.getAttribute('data-mode') === 'dark'));
    await p.click('[data-act=mode][data-v=light]'); await p.click('[data-act=back]');
    await p.click('[data-act=set-sec][data-sec=remind]'); await p.click('[data-act=edit-prefs]'); await p.click('[data-act=save-prefs]');
    check(tag + 'saving reminders goes back to its section', await p.evaluate(() => ui.screen === 'set' && ui.sec === 'remind'));
    // help center
    await p.evaluate(() => go('settings')); await p.click('[data-act=help]');
    const n = await p.locator('[data-act=help-guide]').count();
    check(tag + 'help center lists every guide', n === await p.evaluate(() => HELP_ORDER().length), n);
    await p.fill('#hq', 'vin');
    check(tag + 'help search narrows the list', await p.locator('[data-act=help-guide]').count() < n && await p.locator('[data-act=help-guide]').count() > 0);
    const broken = await p.evaluate(async () => {
      const out = []; for (const k of HELP_ORDER()) { const g = HELP.guides[k]; (g.see || []).forEach(x => { if (!HELP.guides[x]) out.push(k + ' sees ' + x); }); for (const s of g.steps) if (s[2]) { const r = await fetch(helpImg(s[2])); if (!r.ok) out.push(s[2]); } }
      return out;
    });
    check(tag + 'every guide picture and link exists', !broken.length, broken);
    await p.evaluate(() => go('help-guide', { guide: 'items' }, true));
    await p.locator('.himg').first().click();
    check(tag + 'a picture opens full size', await p.locator('.hzoom').count() === 1);
    await p.keyboard.press('Escape');
    check(tag + 'Escape closes it', await p.locator('.hzoom').count() === 0);
    await ctx.close();
  }
  console.log('errors', errs); console.log(ok, 'passed', bad, 'failed');
  await b.close(); process.exit(bad || errs.length ? 1 : 0);
})();
