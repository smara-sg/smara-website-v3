-- Expand paid collections and atomically grant all items in one verified Stripe order.
begin;
alter table public.filter_access drop constraint if exists filter_access_filter_slug_check;
alter table public.filter_access add constraint filter_access_filter_slug_check check (filter_slug in (
  'moonlit-mandala','mountain-mandala','waterfall-kingfisher','tropical-mandala-working',
  'rainforest-mandala','beach-doorway','mountain-mist','sun-and-sea','dancing-lights','snow-cones'
));
alter table public.stripe_purchases drop constraint if exists stripe_purchases_filter_slug_check;
alter table public.stripe_purchases add constraint stripe_purchases_filter_slug_check check (filter_slug in (
  'mountain-mandala','tropical-mandala-working','rainforest-mandala','beach-doorway',
  'mountain-mist','sun-and-sea','dancing-lights','snow-cones'
));
create table if not exists public.stripe_purchase_items (
  session_id text not null references public.stripe_purchases(session_id),
  filter_slug text not null check (filter_slug in ('mountain-mandala','tropical-mandala-working','rainforest-mandala','beach-doorway','mountain-mist','sun-and-sea','dancing-lights','snow-cones')),
  price_id text not null,
  amount_total bigint not null check (amount_total > 0),
  primary key(session_id,filter_slug)
);
alter table public.stripe_purchase_items enable row level security;
revoke all on public.stripe_purchase_items from public,anon,authenticated;
grant all on public.stripe_purchase_items to service_role;
insert into public.stripe_purchase_items(session_id,filter_slug,price_id,amount_total)
  select session_id,filter_slug,price_id,amount_total from public.stripe_purchases on conflict do nothing;

create or replace function public.record_smara_cart(p_session text,p_customer text,p_intent text,p_items jsonb,p_amount bigint,p_currency text)
returns void language plpgsql security definer set search_path = '' as $$
declare member_id uuid; item record; new_rows integer; blocked boolean;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'Invalid items'; end if;
  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 8 or p_currency not in ('sgd','usd') or p_amount is null or p_amount <= 0 then raise exception 'Invalid order'; end if;
  if exists(select 1 from jsonb_to_recordset(p_items) as x(filter_slug text,price_id text,amount_total bigint)
    where filter_slug is null or filter_slug not in ('mountain-mandala','tropical-mandala-working','rainforest-mandala','beach-doorway','mountain-mist','sun-and-sea','dancing-lights','snow-cones') or price_id is null or price_id not like 'price_%' or amount_total is null or amount_total <= 0)
    or (select count(distinct filter_slug) from jsonb_to_recordset(p_items) as x(filter_slug text)) <> jsonb_array_length(p_items)
    or (select sum(amount_total) from jsonb_to_recordset(p_items) as x(amount_total bigint)) <> p_amount then raise exception 'Invalid items'; end if;
  select user_id into member_id from public.stripe_customers where customer_id=p_customer;
  if member_id is null then raise exception 'Customer not mapped'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_intent,0));
  for item in select filter_slug from jsonb_to_recordset(p_items) as x(filter_slug text) order by filter_slug loop
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(member_id::text || ':' || item.filter_slug,1));
  end loop;
  select exists(select 1 from public.stripe_payment_blocks where payment_intent=p_intent) into blocked;
  insert into public.stripe_purchases(session_id,user_id,filter_slug,payment_intent,price_id,amount_total,currency,status)
    values(p_session,member_id,p_items->0->>'filter_slug',p_intent,p_items->0->>'price_id',p_amount,p_currency,case when blocked then 'blocked' else 'paid' end)
    on conflict(session_id) do nothing;
  get diagnostics new_rows = row_count;
  if new_rows = 0 then return; end if;
  for item in select * from jsonb_to_recordset(p_items) as x(filter_slug text,price_id text,amount_total bigint) order by filter_slug loop
    insert into public.stripe_purchase_items(session_id,filter_slug,price_id,amount_total) values(p_session,item.filter_slug,item.price_id,item.amount_total);
    if not blocked then
      insert into public.filter_access(user_id,filter_slug,source,purchase_reference)
        values(member_id,item.filter_slug,'stripe',p_session)
        on conflict(user_id,filter_slug) do update set source='stripe',purchase_reference=p_session,revoked_at=null,expires_at=null
        where public.filter_access.source <> 'welcome-gift';
    end if;
  end loop;
end;
$$;
-- Retain the legacy single-item RPC for already-issued checkout sessions.
create or replace function public.record_smara_purchase(p_session text,p_customer text,p_intent text,p_filter text,p_price text,p_amount bigint,p_currency text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.record_smara_cart(p_session,p_customer,p_intent,jsonb_build_array(jsonb_build_object('filter_slug',p_filter,'price_id',p_price,'amount_total',p_amount)),p_amount,p_currency);
end;
$$;
create or replace function public.block_smara_payment(p_intent text,p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare purchase record;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_intent,0));
  insert into public.stripe_payment_blocks(payment_intent,reason) values(p_intent,p_reason) on conflict do nothing;
  update public.stripe_purchases set status='blocked' where payment_intent=p_intent;
  for purchase in select p.user_id,i.filter_slug from public.stripe_purchases p join public.stripe_purchase_items i using(session_id) where p.payment_intent=p_intent order by i.filter_slug loop
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(purchase.user_id::text || ':' || purchase.filter_slug,1));
    update public.filter_access as access set revoked_at=now()
      where access.user_id=purchase.user_id and access.filter_slug=purchase.filter_slug and access.source='stripe'
      and not exists(select 1 from public.stripe_purchases p join public.stripe_purchase_items i using(session_id) where p.user_id=purchase.user_id and i.filter_slug=purchase.filter_slug and p.status='paid');
  end loop;
end;
$$;
revoke all on function public.record_smara_cart(text,text,text,jsonb,bigint,text) from public,anon,authenticated;
grant execute on function public.record_smara_cart(text,text,text,jsonb,bigint,text) to service_role;
revoke all on function public.record_smara_purchase(text,text,text,text,text,bigint,text) from public,anon,authenticated;
grant execute on function public.record_smara_purchase(text,text,text,text,text,bigint,text) to service_role;
revoke all on function public.block_smara_payment(text,text) from public,anon,authenticated;
grant execute on function public.block_smara_payment(text,text) to service_role;
commit;
