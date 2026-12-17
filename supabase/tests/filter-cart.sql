-- Owner verification only. All temporary members, orders and grants are rolled back.
begin;
insert into auth.users(id,email_confirmed_at) values ('b0000000-0000-0000-0000-000000000001',now()),('b0000000-0000-0000-0000-000000000002',now());
insert into public.stripe_customers values('b0000000-0000-0000-0000-000000000001','cus_cart_test');
select public.record_smara_cart('cs_cart_test','cus_cart_test','pi_cart_test','[{"filter_slug":"mountain-mandala","price_id":"price_mountain_test","amount_total":1000},{"filter_slug":"beach-doorway","price_id":"price_beach_test","amount_total":1200}]',2200,'sgd');
select public.record_smara_cart('cs_cart_test','cus_cart_test','pi_cart_test','[{"filter_slug":"mountain-mandala","price_id":"price_mountain_test","amount_total":1000},{"filter_slug":"beach-doorway","price_id":"price_beach_test","amount_total":1200}]',2200,'sgd');
do $$ begin
  if (select count(*) from public.stripe_purchase_items where session_id='cs_cart_test') <> 2 then raise exception 'Cart items missing or duplicated'; end if;
  if (select count(*) from public.filter_access where user_id='b0000000-0000-0000-0000-000000000001' and source='stripe' and revoked_at is null) <> 2 then raise exception 'Atomic grants missing'; end if;
  if has_table_privilege('authenticated','public.stripe_purchase_items','INSERT') or has_table_privilege('anon','public.stripe_purchase_items','SELECT') or has_function_privilege('authenticated','public.record_smara_cart(text,text,text,jsonb,bigint,text)','EXECUTE') then raise exception 'Cart privileges too broad'; end if;
end $$;
select public.block_smara_payment('pi_cart_test','refunded');
do $$ begin
  if exists(select 1 from public.filter_access where user_id='b0000000-0000-0000-0000-000000000001' and source='stripe' and revoked_at is null) then raise exception 'Refund did not revoke every item'; end if;
  if not exists(select 1 from public.filter_access where user_id='b0000000-0000-0000-0000-000000000001' and source='welcome-gift' and revoked_at is null) then raise exception 'Welcome gift revoked'; end if;
end $$;
select public.record_smara_cart('cs_cart_test','cus_cart_test','pi_cart_test','[{"filter_slug":"mountain-mandala","price_id":"price_mountain_test","amount_total":1000},{"filter_slug":"beach-doorway","price_id":"price_beach_test","amount_total":1200}]',2200,'sgd');
do $$ begin
  if exists(select 1 from public.filter_access where user_id='b0000000-0000-0000-0000-000000000001' and source='stripe' and revoked_at is null) then raise exception 'Replayed order restored revoked access'; end if;
end $$;
select public.block_smara_payment('pi_early_cart_test','disputed');
select public.record_smara_cart('cs_early_cart_test','cus_cart_test','pi_early_cart_test','[{"filter_slug":"dancing-lights","price_id":"price_dancing_test","amount_total":1000},{"filter_slug":"snow-cones","price_id":"price_snow_test","amount_total":1000}]',2000,'usd');
do $$ begin
  if exists(select 1 from public.filter_access where user_id='b0000000-0000-0000-0000-000000000001' and filter_slug in ('dancing-lights','snow-cones')) then raise exception 'Early dispute still granted access'; end if;
  begin
    perform public.record_smara_cart('cs_invalid','cus_cart_test','pi_invalid','[{"filter_slug":"waterfall-peace","price_id":"price_test","amount_total":1}]',1,'sgd');
    raise exception 'Hidden waterfall accepted';
  exception when raise_exception then if sqlerrm='Hidden waterfall accepted' then raise; end if; end;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','b0000000-0000-0000-0000-000000000002',true);
do $$ begin
  if exists(select 1 from public.filter_access where user_id='b0000000-0000-0000-0000-000000000001') then raise exception 'Cross-member grants leaked'; end if;
end $$;
reset role;
rollback;
select 'Passed: atomic multi-item orders, replay, refunds, early disputes, private gifts, RLS and restricted grants. All test data rolled back.' as result;
