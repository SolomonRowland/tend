// Tent & Table: automatic texts and emails.
//
// Runs every 15 minutes from pg_cron (see ../../notify-schedule.sql). Each run, for every ministry:
//   right away   new sign-ups and connection cards, to members who turned those on
//   after 7 AM   tasks due, payments due in 3 days, events a week or a day away, the Monday summary,
//                and (if the ministry turned it on) reminders to tomorrow's volunteers and task assignees
// The app also calls it with a signed-in user's token: { action: 'status' }, { action: 'test' } or { action: 'pushkey' }.
//
// Phone notifications (Web Push) need no secrets: the first run makes a key pair and keeps it in the
// ed_push_keys table, which only the server can read. Each phone that turns them on is a row in ed_push.
//
// Secrets (supabase secrets set ...): RESEND_API_KEY, NOTIFY_FROM_EMAIL, TWILIO_ACCOUNT_SID,
// TWILIO_AUTH_TOKEN, TWILIO_FROM, APP_URL. Either service can be left out. The schedule's password lives in
// the ed_cron table (made by schema.sql); a CRON_SECRET secret still works too.
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { plan, testMessages, addDays, localNow } from './plan.js';
import { deliver, channels } from './send.js';
import webpush from 'npm:web-push@3.6.7';

const env = Deno.env.toObject();
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

async function rows(q: any) { const { data, error } = await q; if (error) throw new Error(error.message); return data || []; }

// The Web Push key pair: made once, then read from ed_push_keys. Phone notifications stay off if the table is missing.
let vapidPub = '';
async function vapid() {
  if (vapidPub) return vapidPub;
  try {
    let k = (await rows(db.from('ed_push_keys').select('public_key, private_key').eq('id', 1)))[0];
    if (!k) { const g = webpush.generateVAPIDKeys(); await db.from('ed_push_keys').upsert({ id: 1, public_key: g.publicKey, private_key: g.privateKey }, { onConflict: 'id', ignoreDuplicates: true }); k = (await rows(db.from('ed_push_keys').select('public_key, private_key').eq('id', 1)))[0]; }
    if (!k) return '';
    const subject = /^https:\/\//.test(env.APP_URL || '') ? env.APP_URL : 'https://solomonrowland.github.io/tent-and-table/';
    webpush.setVapidDetails(subject, k.public_key, k.private_key);
    vapidPub = k.public_key;
    env.__push = sendPush as any;
  } catch (_) { vapidPub = ''; }
  return vapidPub;
}
// One notice to every phone a login turned notifications on for. A phone that was reset or uninstalled is forgotten.
async function sendPush(m: any) {
  const body = String(m.text || '').replace(/\n\nhttps?:\/\/\S+\s*$/, '').trim();
  const payload = JSON.stringify({ title: m.subject || 'Tent & Table', body: body.length > 240 ? body.slice(0, 237) + '…' : body, tag: m.kind, url: './' });
  let ok = 0; const errs: string[] = [];
  for (const s of m.to.subs || []) {
    try { await webpush.sendNotification(s.sub, payload, { TTL: 60 * 60 * 12 }); ok++; }
    catch (e: any) { if (e && (e.statusCode === 404 || e.statusCode === 410)) await db.from('ed_push').delete().eq('endpoint', s.endpoint); else errs.push(String(e?.body || e?.message || e).slice(0, 120)); }
  }
  if (!ok && errs.length) throw new Error('Push: ' + errs[0]);
}
async function pushSubs(orgId: string) { try { return await rows(db.from('ed_push').select('endpoint, user_id, sub').eq('org_id', orgId)); } catch (_) { return []; } }

function logFor(orgId: string) {
  return {
    claim: async (row: any) => { const { data, error } = await db.from('ed_notify_log').upsert(row, { onConflict: 'org_id,key', ignoreDuplicates: true }).select('key'); if (error) throw new Error(error.message); return !!(data && data.length); },
    done: async (key: string, status: string, err: string) => { await db.from('ed_notify_log').update({ status, error: err }).eq('org_id', orgId).eq('key', key); },
  };
}

async function runOrg(org: any, now: Date) {
  const today = localNow(now, org.timezone).day, since = addDays(today, -14);
  const events = await rows(db.from('ed_events').select('*').eq('org_id', org.id).or(`ends_on.gte.${since},and(ends_on.is.null,starts_on.gte.${since}),starts_on.is.null`));
  const ids = events.map((e: any) => e.id);
  const ev = (t: string) => ids.length ? rows(db.from(t).select('*').in('event_id', ids)) : Promise.resolve([]);
  const [members, tasks, items, signups, cards, eventVendors, eventPeople, expenses, people, vendors, contacts, logged] = await Promise.all([
    rows(db.from('ed_members').select('user_id, email, name, phone, prefs').eq('org_id', org.id)),
    ev('ed_tasks'), ev('ed_items'), ev('ed_signups'), ev('ed_cards'), ev('ed_event_vendors'), ev('ed_event_people'), ev('ed_expenses'),
    rows(db.from('ed_people').select('id, name, phone, email').eq('org_id', org.id)),
    rows(db.from('ed_vendors').select('id, name, phone, email').eq('org_id', org.id)),
    rows(db.from('ed_contacts').select('id, name, phone, email').eq('org_id', org.id)),
    rows(db.from('ed_notify_log').select('key').eq('org_id', org.id).gte('created_at', new Date(now.getTime() - 10 * 864e5).toISOString())),
  ]);
  const subs = vapidPub ? await pushSubs(org.id) : [];
  members.forEach((m: any) => { m.push = subs.filter((s: any) => s.user_id === m.user_id); });
  const sent = new Set(logged.map((r: any) => r.key));
  const msgs = plan({ org, members, events, tasks, items, signups, cards, eventVendors, eventPeople, expenses, people, vendors, contacts, appUrl: env.APP_URL || '' }, now, sent)
    .filter((m) => !sent.has(m.key));
  return deliver(msgs, org, env, logFor(org.id), fetch);
}

let cronSecret = '';
async function isCron(req: Request) {
  const h = req.headers.get('x-cron-secret') || '';
  if (h.length < 16) return false;
  if (env.CRON_SECRET && h === env.CRON_SECRET) return true;
  if (!cronSecret) { const { data } = await db.from('ed_cron').select('secret').eq('id', 1).maybeSingle(); cronSecret = (data && data.secret) || ''; }
  return !!cronSecret && h === cronSecret;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  await vapid();
  const ch = channels(env);
  try {
    // The schedule: every ministry.
    if (await isCron(req)) {
      const now = new Date(), orgs = await rows(db.from('ed_orgs').select('id, name, email, timezone, auto_remind'));
      const out: any = {};
      for (const o of orgs) {
        try { out[o.id] = await runOrg(o, now); } catch (e) { out[o.id] = { error: String((e as Error).message || e) }; }
        await db.from('ed_orgs').update({ notify_seen_at: now.toISOString(), notify_channels: [ch.email ? 'email' : '', ch.text ? 'text' : '', ch.push ? 'push' : ''].filter(Boolean).join(',') }).eq('id', o.id);
      }
      return json({ ok: true, channels: ch, orgs: out });
    }
    // From the app: a signed-in member asks for the status, or a test message to themselves.
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: u } = await db.auth.getUser(token);
    if (!u || !u.user) return json({ error: 'Sign in first.' }, 401);
    const mem = (await rows(db.from('ed_members').select('org_id, user_id, email, name, phone').eq('user_id', u.user.id)))[0];
    if (!mem) return json({ error: 'No ministry for this login.' }, 403);
    const body = await req.json().catch(() => ({}));
    if (body.action === 'pushkey') return json({ ok: !!vapidPub, key: vapidPub, channels: ch });
    if (body.action === 'test') {
      const org = (await rows(db.from('ed_orgs').select('id, name, email').eq('id', mem.org_id)))[0];
      (mem as any).push = (await pushSubs(org.id)).filter((s: any) => s.user_id === mem.user_id);
      const r = await deliver(testMessages(mem, org), org, env, logFor(org.id), fetch);
      return json({ ok: r.failed === 0, channels: ch, ...r });
    }
    return json({ ok: true, channels: ch });
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
