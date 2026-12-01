-- Owner-only transaction test. No test data is retained.
begin;
insert into auth.users(id, email_confirmed_at) values
  ('b0000000-0000-0000-0000-000000000001',now()),
  ('b0000000-0000-0000-0000-000000000002',now());
set local role authenticated;
select set_config('request.jwt.claim.sub','b0000000-0000-0000-0000-000000000001',true);
insert into public.member_profiles(user_id,instagram_url) values ('b0000000-0000-0000-0000-000000000001','https://www.instagram.com/smaraonline/');
do $$ begin
  begin
    insert into public.member_profiles(user_id) values ('b0000000-0000-0000-0000-000000000002');
    raise exception 'Created another member profile';
  exception when insufficient_privilege then null; end;
  begin
    update public.member_profiles set instagram_url='https://evil.example/' where user_id='b0000000-0000-0000-0000-000000000001';
    raise exception 'Stored unsafe profile URL';
  exception when check_violation then null; end;
  if (select count(*) from public.member_profiles) <> 1 then raise exception 'Own profile unavailable'; end if;
end $$;
select set_config('request.jwt.claim.sub','b0000000-0000-0000-0000-000000000002',true);
do $$ begin
  if exists(select 1 from public.member_profiles) then raise exception 'Read another member profile'; end if;
end $$;
update public.member_profiles set instagram_url=null where user_id='b0000000-0000-0000-0000-000000000001';
delete from public.member_profiles where user_id='b0000000-0000-0000-0000-000000000001';
reset role;
do $$ begin
  if not exists(select 1 from public.member_profiles where user_id='b0000000-0000-0000-0000-000000000001' and instagram_url='https://www.instagram.com/smaraonline/') then raise exception 'Another member changed or deleted the profile'; end if;
  if has_table_privilege('anon','public.member_profiles','SELECT') then raise exception 'Anonymous profile access'; end if;
end $$;
rollback;
select 'Passed: private social profiles, member isolation, write restrictions and safe URLs. Test data rolled back.' as result;
