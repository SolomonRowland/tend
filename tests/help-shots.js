// Retakes every Help Center picture (help/img/*.webp) from the built-in example data.
// Run with the test servers up (see run.sh): node tests/help-shots.js
// Needs python3 with Pillow to turn the screenshots into small .webp files.
const { chromium } = require('playwright');
const fs = require('fs');
const { execFileSync } = require('child_process');
const MOCK = fs.readFileSync(__dirname + '/mock-client.js', 'utf8');
const APP = 'http://localhost:8766/';
const OUT = __dirname + '/../help/img/';
const TMP = require('os').tmpdir() + '/tend-help-shots/';
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
const PROFILE = { first: 'Alex', last: 'Morgan', phone: '(555) 555-0142', email: 'alex@example.com', dob: '1990-06-14', remindDays: 7, alertHour: 9, cal: 'apple', prefsSet: true };
const made = [];
async function shot(p, name, clip) {
  await p.waitForTimeout(250);
  const file = TMP + name + '.png';
  if (clip && typeof clip === 'string') { const el = p.locator(clip).first(); await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: file }); }
  else await p.screenshot({ path: file, clip: clip || undefined });
  made.push(name);
}
async function box(p, sel) { return p.locator(sel).first().evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }); }
async function to(p, s, o) { await p.evaluate(([s, o]) => { go(s, o || {}, false); }, [s, o]); await p.waitForTimeout(150); }
async function scrollTo(p, sel, pad) { await p.evaluate(([sel, pad]) => { const el = document.querySelector(sel); const v = document.getElementById('view'); v.scrollTop += el.getBoundingClientRect().top - (pad || 90); }, [sel, pad]); }
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(MOCK);
  await ctx.addInitScript(pf => { if (!localStorage.getItem('tend.profile')) localStorage.setItem('tend.profile', JSON.stringify(pf)); localStorage.setItem('tend.mode', 'light'); localStorage.setItem('tend.swipeHint', '1'); }, PROFILE);
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('page error', e.message));
  await p.goto(APP); await p.waitForSelector('#authForm');
  await p.click('[data-act=auth-mode][data-m=up]'); await p.fill('#authEmail', 'help' + Date.now() + '@example.com'); await p.fill('#authPass', 'password123'); await p.evaluate(() => { const c = document.getElementById('authAgree'); if (c && !c.checked) c.click(); }); await p.click('#authForm button[type=submit]');
  await p.waitForSelector('#houseName'); await p.fill('#houseName', 'The Morgan Home'); await p.click('[data-act=house-create]');
  await p.waitForSelector('.welcome [data-act=example]'); await p.click('.welcome [data-act=example]'); await p.waitForSelector('.stats');
  await p.evaluate(() => { hideToast(); });
  // a registration renewal tied to the Pilot's plates, for the tie pictures
  await p.evaluate(() => {
    const car = db.items.find(b => b.type === 'Vehicle'); car.fields.plateExp = iso(addDays(today(), 20));
    let t = db.tasks.find(x => x.item === car.id && /registration/i.test(x.name));
    if (!t) { t = db.tasks.find(x => /registration/i.test(x.name)); if (t) t.item = car.id; }
    save(); window.__tieTask = t && t.id;
  });
  { const car0 = await p.evaluate(() => db.items.find(b => b.type === 'Vehicle').id); await to(p, 'item', { itemId: car0 }); await scrollTo(p, '.tielink', 260); const a = await box(p, '.tielink'); await shot(p, 'tie-item', { x: 0, y: a.y - 150, width: 390, height: 210 }); }
  await p.evaluate(() => { const t = db.tasks.find(x => x.id === window.__tieTask); if (t) t.tie = 'plateExp'; save(); });

  await to(p, 'home'); await shot(p, 'nav-home');
  { const a = await box(p, 'header.head'); await shot(p, 'nav-top', { x: 0, y: 0, width: 390, height: a.height - 34 }); }
  { const s = await box(p, '.stats'); await shot(p, 'home-stats', { x: 0, y: s.y - 12, width: 390, height: s.height + 24 }); }
  { const t = await box(p, '#tabs'); await shot(p, 'nav-tabs', { x: 0, y: t.y - 150, width: 390, height: t.height + 150 }); }
  // swipe: the first row part way to the right
  await to(p, 'list', { filter: 'all', cat: '', q: '' });
  await shot(p, 'list');
  { const a = await box(p, '.swipe'); await p.locator('.swipe .tick').first().click(); await p.waitForTimeout(350); await shot(p, 'done-tick', { x: 0, y: a.y - 40, width: 390, height: a.height * 2 + 70 }); await p.waitForTimeout(1600); await p.evaluate(() => hideToast()); }
  await to(p, 'list', { filter: 'all', cat: '', q: '' });
  await p.evaluate(() => { const s = document.querySelectorAll('.swipe')[1]; s.classList.add('right', 'armed'); s.querySelector('.row').style.transform = 'translateX(132px)'; });
  { const a = await box(p, '.swipe.right'); await shot(p, 'done-swipe', { x: 0, y: a.y - 70, width: 390, height: a.height + 140 }); }
  // the bills on Home
  await to(p, 'home'); await scrollTo(p, '.bar', 200); { const a = await box(p, '.bar'); await shot(p, 'bills', { x: 0, y: a.y - 120, width: 390, height: 180 }); }
  // search
  await p.evaluate(() => { openFind(); }); await p.fill('#fq', 'oil'); await p.evaluate(() => { document.activeElement.blur(); }); await shot(p, 'find');
  // a task and finishing it
  const tid = await p.evaluate(() => { const t = db.tasks.find(x => x.history.length >= 1 && x.active && !x.amount && x.contact) || db.tasks.find(x => x.history.length); return t.id; });
  await to(p, 'task', { taskId: tid }); await p.click('[data-act=complete-open]'); await p.fill('#doneNote', '$24 for a 2-pack at the hardware store'); await shot(p, 'done-sheet');
  await p.click('[data-act=complete-cancel]'); await scrollTo(p, '.section ~ .listcard', 180); { const a = await box(p, '.section:has(+ .listcard)'); await shot(p, 'done-hist', { x: 0, y: a.y - 10, width: 390, height: 230 }); }
  // the task form
  await to(p, 'list', { filter: 'all', cat: '', q: '' }); await p.click('[data-act=new-task]'); await p.fill('input[name=name]', 'Clean Dryer Vent'); await shot(p, 'add-top');
  await scrollTo(p, 'input[name=first]', 160); await shot(p, 'add-dates');
  await scrollTo(p, 'select[name=contact]', 120); await shot(p, 'add-more');
  const bid = await p.evaluate(() => db.tasks.find(x => x.amount).id);
  await to(p, 'edit-task', await p.evaluate(id => ({ form: Object.assign({}, db.tasks.find(x => x.id === id), { early: String(db.tasks.find(x => x.id === id).early) }) }), bid));
  await scrollTo(p, 'input[name=amount]', 200); await shot(p, 'bill-form');
  // calendar
  await p.evaluate(() => { const T = today(); go('calendar', { calY: T.getFullYear(), calM: T.getMonth(), calDay: iso(T) }); }); await shot(p, 'cal');
  // contacts and belongings
  await to(p, 'contacts', { cq: '' }); await shot(p, 'con-list');
  await to(p, 'contact', { conId: await p.evaluate(() => db.contacts.find(c => c.kind === 'business' || c.phone).id) }); await shot(p, 'con-detail');
  await to(p, 'items', { bq: '' }); await shot(p, 'item-list');
  const car = await p.evaluate(() => db.items.find(b => b.type === 'Vehicle').id);
  await to(p, 'item', { itemId: car }); await shot(p, 'item-vehicle');
  if (await p.evaluate(() => [...document.querySelectorAll('.section h2')].some(h => /History/.test(h.textContent)))) {
    await p.evaluate(() => { const h = [...document.querySelectorAll('.section h2')].find(h => /History/.test(h.textContent)); const v = document.getElementById('view'); v.scrollTop += h.getBoundingClientRect().top - 120; });
    await shot(p, 'item-hist');
  }
  const tied = await p.evaluate(() => (db.tasks.find(t => t.tie === 'plateExp') || {}).id);
  if (tied) { await to(p, 'task', { taskId: tied }); await p.click('[data-act=complete-open]'); await shot(p, 'tie-done'); await p.click('[data-act=complete-cancel]'); }
  // settings
  await to(p, 'settings'); await shot(p, 'settings');
  await p.evaluate(() => { N.checked = true; N.state = 'off'; N.msg = ''; });
  for (const [sec, name] of [['house', 'house'], ['remind', 'remind'], ['data', 'backup'], ['look', 'look'], ['about', 'about']]) { await to(p, 'set', { sec }); await shot(p, name); }
  await to(p, 'settings'); await p.click('[data-act=starter]'); await p.waitForTimeout(200); await shot(p, 'starter');
  await p.evaluate(() => { ui.st = null; ui.stack = []; go('home'); });
  // pull to refresh: the Tend logo and Release to update over the top of Home
  await p.evaluate(() => { hideToast(); const d = document.createElement('div'); d.id = 'pull'; d.className = 'on'; d.innerHTML = '<img class="pull-mark" src="apple-touch-icon.png" alt=""><span class="pull-text">Release to update</span>'; d.style.setProperty('--d', '80px'); d.style.setProperty('--grow', '1'); document.body.appendChild(d); document.getElementById('view').style.transform = 'translateY(60px)'; });
  await p.waitForTimeout(300);
  await shot(p, 'ptr', { x: 0, y: 0, width: 390, height: 420 });
  await ctx.close();
  // a computer
  const dk = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await dk.addInitScript(MOCK); await dk.addInitScript(pf => { if (!localStorage.getItem('tend.profile')) localStorage.setItem('tend.profile', JSON.stringify(pf)); localStorage.setItem('tend.mode', 'light'); }, PROFILE);
  const d = await dk.newPage();
  await d.goto(APP); await d.waitForSelector('#authForm');
  await d.click('[data-act=auth-mode][data-m=up]'); await d.fill('#authEmail', 'helpd' + Date.now() + '@example.com'); await d.fill('#authPass', 'password123'); await d.evaluate(() => { const c = document.getElementById('authAgree'); if (c && !c.checked) c.click(); }); await d.click('#authForm button[type=submit]');
  await d.waitForSelector('#houseName'); await d.fill('#houseName', 'The Morgan Home'); await d.click('[data-act=house-create]');
  await d.waitForSelector('.welcome [data-act=example]'); await d.click('.welcome [data-act=example]'); await d.waitForSelector('.stats'); await d.evaluate(() => hideToast());
  await shot(d, 'nav-desk');
  await b.close();
  // small .webp files: phone pictures 720 wide, the computer 1280
  execFileSync('python3', ['-c', `
import sys
from PIL import Image
tmp, out = sys.argv[1], sys.argv[2]
for n in sys.argv[3:]:
    im = Image.open(tmp + n + '.png').convert('RGB')
    w = 1280 if n == 'nav-desk' else 720
    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(out + n + '.webp', 'WEBP', quality=74, method=6)
`, TMP, OUT, ...made]);
  console.log('pictures', made.length, made.join(' '));
})();
