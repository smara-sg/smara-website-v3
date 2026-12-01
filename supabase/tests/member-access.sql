-- Owner-only verification. All temporary users and grants are rolled back.
begin;
insert into auth.users(id, email_confirmed_at) values
  ('a0000000-0000-0000-0000-000000000001', now()),
  ('a0000000-0000-0000-0000-000000000002', null);
do $$ begin
  if (select count(*) from public.filter_access where user_id='a0000000-0000-0000-0000-000000000001' and source='welcome-gift') <> 1 then raise exception 'Confirmed member gift missing'; end if;
  if exists(select 1 from public.filter_access where user_id='a0000000-0000-0000-0000-000000000002') then raise exception 'Unconfirmed gift granted'; end if;
  if has_table_privilege('authenticated','public.filter_access','INSERT') or has_table_privilege('authenticated','public.filter_access','UPDATE') or has_table_privilege('anon','public.filter_access','SELECT') then raise exception 'Grant privileges too broad'; end if;
  if has_function_privilege('authenticated','public.record_smara_purchase(text,text,text,text,text,bigint,text)','EXECUTE') then raise exception 'Public billing RPC'; end if;
end $$;
insert into public.stripe_customers values ('a0000000-0000-0000-0000-000000000001','cus_smara_transaction_test');
select public.record_smara_purchase('cs_smara_test','cus_smara_transaction_test','pi_smara_test','mountain-mandala','price_smara_test',1000,'sgd');
select public.record_smara_purchase('cs_smara_test','cus_smara_transaction_test','pi_smara_test','mountain-mandala','price_smara_test',1000,'sgd');
do $$ begin
  if (select count(*) from public.stripe_purchases where session_id='cs_smara_test') <> 1 then raise exception 'Duplicate payment'; end if;
  if not exists(select 1 from public.filter_access where user_id='a0000000-0000-0000-0000-000000000001' and filter_slug='mountain-mandala' and revoked_at is null) then raise exception 'Purchase grant missing'; end if;
end $$;
update public.filter_access set revoked_at=now() where user_id='a0000000-0000-0000-0000-000000000001' and filter_slug='mountain-mandala';
select public.record_smara_purchase('cs_smara_test','cus_smara_transaction_test','pi_smara_test','mountain-mandala','price_smara_test',1000,'sgd');
do $$ begin
  if exists(select 1 from public.filter_access where user_id='a0000000-0000-0000-0000-000000000001' and filter_slug='mountain-mandala' and revoked_at is null) then raise exception 'Replay restored revoked access'; end if;
end $$;
select public.block_smara_payment('pi_smara_before','refunded');
select public.record_smara_purchase('cs_smara_before','cus_smara_transaction_test','pi_smara_before','mountain-mandala','price_smara_test',1000,'sgd');
do $$ begin
  if (select status from public.stripe_purchases where session_id='cs_smara_before') <> 'blocked' then raise exception 'Refund ordering failed'; end if;
  if exists(select 1 from public.filter_access where user_id='a0000000-0000-0000-0000-000000000001' and filter_slug='moonlit-mandala' and revoked_at is not null) then raise exception 'Gift revoked by refund'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000002', true);
do $$ begin
  if exists(select 1 from public.filter_access) then raise exception 'Cross-member access leaked'; end if;
end $$;
reset role;
rollback;
select 'Passed: welcome gift, private grants, purchase replay, refunds, and member isolation; all test data rolled back.' as result;
