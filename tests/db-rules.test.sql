-- Checks the household privacy rules in schema.sql. Fails loudly on the first broken rule.
\set ON_ERROR_STOP 1
insert into auth.users values
  ('11111111-1111-1111-1111-111111111111', 'sol@x.com'),
  ('22222222-2222-2222-2222-222222222222', 'kelly@x.com'),
  ('33333333-3333-3333-3333-333333333333', 'stranger@x.com'),
  ('44444444-4444-4444-4444-444444444444', 'own@x.com'),
  ('55555555-5555-5555-5555-555555555555', 'mem@x.com');
create or replace function public.t_as(uid text, email text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', uid, false), set_config('request.jwt.claims', json_build_object('sub', uid, 'email', email)::text, false); $$;
create or replace function public.t_expect(ok boolean, what text) returns void language plpgsql as $$
begin if not coalesce(ok, false) then raise exception 'RULE BROKEN: %', what; end if; raise notice 'ok: %', what; end $$;
create or replace function public.t_fails(q text) returns boolean language plpgsql as $$
begin execute q; return false; exception when others then return true; end $$;
grant execute on function public.t_as(text, text), public.t_expect(boolean, text), public.t_fails(text) to authenticated, anon;
set client_min_messages = notice;
set role authenticated;
do $$
declare hid uuid; hid2 uuid; code text; n int;
begin
  perform t_as('11111111-1111-1111-1111-111111111111', 'sol@x.com');
  perform t_expect(t_fails('select create_household(''Rowland Home'', ''Solomon'')'), 'no household before agreeing to the privacy policy');
  perform t_expect(my_agreement() is null, 'no agreement on record yet');
  perform t_expect(t_fails('select agree_to_policy(''0.9'', ''web'', ''1'')'), 'agreeing to an old policy version is refused');
  perform t_expect(t_fails('insert into policy_agreements (user_id, version) values (auth.uid(), ''1.0'')'), 'agreements are only recorded by the server');
  perform t_expect(agree_to_policy('1.0', 'sign-up · web', '24') is not null, 'agreement recorded');
  perform t_expect((my_agreement() ->> 'version') = '1.0', 'agreement shows its version');
  hid := create_household('Rowland Home', 'Solomon');
  perform t_expect(create_household('Again', 'Solomon') = hid, 'one household per person');
  insert into records (household_id, kind, id, data) values (hid, 'task', 't1', '{"name":"Rotate tires"}');
  code := create_invite(hid);
  perform t_expect(length(code) >= 10, 'invite codes are long');

  perform t_as('22222222-2222-2222-2222-222222222222', 'kelly@x.com');
  select count(*) into n from records; perform t_expect(n = 0, 'outsider sees no records');
  perform t_expect(t_fails(format('insert into records (household_id, kind, id, data) values (%L, ''task'', ''x'', ''{}'')', hid)), 'outsider cannot write');
  perform t_expect(t_fails(format('select create_invite(%L)', hid)), 'outsider cannot invite');
  perform t_expect(t_fails(format('select accept_invite(%L, ''Kelly'')', code)), 'no joining before agreeing to the privacy policy');
  perform agree_to_policy('1.0', 'sign-up · web', '24');
  perform t_expect(t_fails('select accept_invite(''wrongcode'', ''Kelly'')'), 'bad code refused');
  perform t_expect(accept_invite(code, 'Kelly') = hid, 'invite joins the household');
  perform t_expect(t_fails(format('select accept_invite(%L, ''Kelly'')', code)), 'invite works only once');
  select count(*) into n from records; perform t_expect(n = 1, 'member sees records');
  update records set data = '{"name":"Rotate tires","x":1}' where id = 't1';
  perform t_expect((select updated_by from records where id = 't1') = auth.uid(), 'server stamps who changed it');
  perform t_expect(t_fails('update members set role = ''owner'' where user_id = auth.uid()'), 'member cannot make themself owner');
  perform t_expect(t_fails(format('select remove_member(%L, ''11111111-1111-1111-1111-111111111111'')', hid)), 'member cannot remove the owner');
  perform t_expect(t_fails('delete from records'), 'nobody hard-deletes records');
  update households set name = 'Mine now' where id = hid;
  perform t_expect((select name from households where id = hid) = 'Rowland Home', 'only the owner renames the household');
  perform t_expect(t_fails(format('insert into records (household_id, kind, id, data) values (%L, ''task'', ''big'', (select jsonb_build_object(''n'', string_agg(md5(i::text), '''')) from generate_series(1, 20000) i))', hid)), 'an oversized save is refused');
  insert into records (household_id, kind, id, data) values (hid, 'task', 'ok2', jsonb_build_object('notes', repeat('a', 5000)));
  perform t_expect(true, 'a normal long note still saves');

  perform t_as('33333333-3333-3333-3333-333333333333', 'stranger@x.com');
  select count(*) into n from records; perform t_expect(n = 0, 'stranger sees no records');
  select count(*) into n from members; perform t_expect(n = 0, 'stranger sees no members');
  select count(*) into n from households; perform t_expect(n = 0, 'stranger sees no households');
  perform agree_to_policy('1.0', 'sign-up · web', '24');
  hid2 := create_household('Other', 'Stranger');
  perform t_expect(t_fails(format('insert into records (household_id, kind, id, data) values (%L, ''task'', ''y'', ''{}'')', hid)), 'cannot write into another household');

  perform t_as('11111111-1111-1111-1111-111111111111', 'sol@x.com');
  insert into storage.objects (bucket_id, name) values ('photos', hid || '/t1/a.jpg');
  perform t_expect(t_fails(format('insert into storage.objects (bucket_id, name) values (''photos'', %L)', hid2 || '/t1/b.jpg')), 'cannot add a photo to another household');
  perform t_expect(t_fails('insert into storage.objects (bucket_id, name) values (''photos'', ''not-a-household/t1/c.jpg'')'), 'odd photo paths refused');
  perform t_as('22222222-2222-2222-2222-222222222222', 'kelly@x.com');
  select count(*) into n from storage.objects; perform t_expect(n = 1, 'member sees household photos');
  perform t_as('33333333-3333-3333-3333-333333333333', 'stranger@x.com');
  select count(*) into n from storage.objects; perform t_expect(n = 0, 'stranger sees no photos');
  delete from storage.objects; 
  perform t_as('11111111-1111-1111-1111-111111111111', 'sol@x.com');
  select count(*) into n from storage.objects; perform t_expect(n = 1, 'stranger cannot delete photos');
  perform save_push_sub('https://web.push.apple.com/sol', hid, 'k', 'a', 8, 'America/Chicago');
  perform t_expect((select user_id from push_subs where endpoint = 'https://web.push.apple.com/sol') = auth.uid(), 'phone saved for you');
  perform t_expect(t_fails(format('select save_push_sub(''https://web.push.apple.com/x'', %L, ''k'', ''a'', 8, ''UTC'')', hid2)), 'cannot sign a phone up for another household');
  perform t_expect(t_fails('insert into push_subs (endpoint, user_id, household_id, p256dh, auth) values (''https://web.push.apple.com/y'', ''22222222-2222-2222-2222-222222222222'', ''' || hid || ''', ''k'', ''a'')'), 'cannot add a phone for someone else');
  perform t_expect(t_fails('update push_subs set user_id = ''22222222-2222-2222-2222-222222222222'''), 'cannot hand your phone to someone else');
  perform t_expect(t_fails(format('select save_push_sub(''http://push/z'', %L, ''k'', ''a'', 8, ''UTC'')', hid)), 'odd phone addresses refused');
  perform t_expect(t_fails(format('select save_push_sub(''https://evil.example.net/x'', %L, ''k'', ''a'', 8, ''UTC'')', hid)), 'only real push services');
  update push_subs set hour = 19 where endpoint = 'https://web.push.apple.com/sol';
  perform t_expect((select hour from push_subs where endpoint = 'https://web.push.apple.com/sol') = 19, 'you can change your hour');
  perform t_expect(t_fails('select cron_secret from push_config'), 'phones cannot read the hourly job''s secret');
  perform t_expect(t_fails('select private_key from push_config'), 'phones cannot read the sending key');
  perform t_expect(push_public_key() is null, 'public key empty until the function makes it');
  perform t_as('22222222-2222-2222-2222-222222222222', 'kelly@x.com');
  select count(*) into n from push_subs; perform t_expect(n = 0, 'you only see your own phones');
  -- Solomon signed out without turning it off, and Kelly signs in on the same phone
  perform save_push_sub('https://web.push.apple.com/sol', hid, 'k2', 'a2', 7, 'America/Chicago');
  select count(*) into n from push_subs; perform t_expect(n = 1, 'the next person on a phone takes it over');
  perform t_as('11111111-1111-1111-1111-111111111111', 'sol@x.com');
  perform t_expect(t_fails(format('select remove_member(%L, ''11111111-1111-1111-1111-111111111111'')', hid)), 'owner cannot leave while others remain');
  perform remove_member(hid, '22222222-2222-2222-2222-222222222222');
  perform t_as('22222222-2222-2222-2222-222222222222', 'kelly@x.com');
  select count(*) into n from records; perform t_expect(n = 0, 'removed member loses access');

  -- deleting an account
  perform t_as('44444444-4444-4444-4444-444444444444', 'own@x.com');
  perform agree_to_policy('1.0', 'sign-up · web', '24');
  hid := create_household('Delete Test', 'Own');
  insert into records (household_id, kind, id, data) values (hid, 'task', 'd1', '{"name":"Shared task"}');
  code := create_invite(hid);
  perform t_as('55555555-5555-5555-5555-555555555555', 'mem@x.com');
  perform agree_to_policy('1.0', 'sign-up · web', '24');
  perform accept_invite(code, 'Mem');
  perform t_as('44444444-4444-4444-4444-444444444444', 'own@x.com');
  perform delete_my_account();
  perform t_as('55555555-5555-5555-5555-555555555555', 'mem@x.com');
  perform t_expect((select role from members where household_id = hid and user_id = auth.uid()) = 'owner', 'when the owner deletes their account, the next person becomes owner');
  select count(*) into n from members where household_id = hid; perform t_expect(n = 1, 'the deleted person is gone from the household');
  select count(*) into n from records where household_id = hid; perform t_expect(n = 1, 'the household keeps its list for the others');
  perform delete_my_account();
  select count(*) into n from households; perform t_expect(n = 0, 'the last person deleting their account deletes the household');
  perform t_as('', '');
end $$;
reset role;
do $$ declare n int; begin
  select count(*) into n from auth.users where id in ('44444444-4444-4444-4444-444444444444', '55555555-5555-5555-5555-555555555555'); perform t_expect(n = 0, 'deleted accounts are gone from sign-in');
  select count(*) into n from policy_agreements where user_id in ('44444444-4444-4444-4444-444444444444', '55555555-5555-5555-5555-555555555555'); perform t_expect(n = 0, 'their agreement records go with them');
  select count(*) into n from records where id = 'd1'; perform t_expect(n = 0, 'an emptied household''s list is deleted');
  perform t_expect((select count(*) from policy_agreements where user_id = '11111111-1111-1111-1111-111111111111') = 1, 'the others keep their agreement records');
end $$;
set role authenticated;
do $$ begin
  perform t_as('', '');
  perform t_expect(t_fails('select delete_my_account()'), 'deleting needs a sign-in');
end $$;
reset role;
set role anon;
do $$ begin perform t_expect(t_fails('select count(*) from records'), 'signed-out visitors see nothing'); end $$;
reset role;
-- clean up so the browser tests start empty
truncate public.records, public.invites, public.members, public.households, public.policy_agreements cascade;
delete from storage.objects;
delete from auth.users;
