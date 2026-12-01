create table public.stripe_customers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  customer_id text unique not null
);
create table public.stripe_purchases (
  session_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  filter_slug text not null check (filter_slug = 'mountain-mandala'),
  payment_intent text unique not null,
  price_id text not null,
  amount_total bigint not null check (amount_total > 0),
  currency text not null,
  status text not null check (status in ('paid','blocked')),
  created_at timestamptz not null default now()
);
create table public.stripe_payment_blocks (
  payment_intent text primary key,
  reason text not null,
  created_at timestamptz not null default now()
);
alter table public.stripe_customers enable row level security;
alter table public.stripe_purchases enable row level security;
alter table public.stripe_payment_blocks enable row level security;
revoke all on public.stripe_customers, public.stripe_purchases, public.stripe_payment_blocks from anon, authenticated;
grant all on public.stripe_customers, public.stripe_purchases, public.stripe_payment_blocks to service_role;
grant all on public.filter_access to service_role;

create function public.record_smara_purchase(p_session text, p_customer text, p_intent text, p_filter text, p_price text, p_amount bigint, p_currency text)
returns void language plpgsql security definer set search_path = '' as $$
declare member_id uuid; new_rows integer; blocked boolean;
begin
  if p_filter <> 'mountain-mandala' then raise exception 'Unknown product'; end if;
  select user_id into member_id from public.stripe_customers where customer_id = p_customer;
  if member_id is null then raise exception 'Customer not mapped'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_intent, 0));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(member_id::text || ':' || p_filter, 1));
  select exists(select 1 from public.stripe_payment_blocks where payment_intent = p_intent) into blocked;
  insert into public.stripe_purchases(session_id,user_id,filter_slug,payment_intent,price_id,amount_total,currency,status)
    values(p_session,member_id,p_filter,p_intent,p_price,p_amount,p_currency,case when blocked then 'blocked' else 'paid' end)
    on conflict(session_id) do nothing;
  get diagnostics new_rows = row_count;
  if new_rows > 0 and not blocked then
    insert into public.filter_access(user_id,filter_slug,source,purchase_reference)
      values(member_id,p_filter,'stripe',p_session)
      on conflict(user_id,filter_slug) do update set source='stripe', purchase_reference=p_session, revoked_at=null, expires_at=null
      where public.filter_access.source <> 'welcome-gift';
  end if;
end;
$$;
create function public.block_smara_payment(p_intent text, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare purchase record;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_intent, 0));
  insert into public.stripe_payment_blocks(payment_intent,reason) values(p_intent,p_reason) on conflict do nothing;
  for purchase in select user_id,filter_slug from public.stripe_purchases where payment_intent=p_intent loop
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(purchase.user_id::text || ':' || purchase.filter_slug, 1));
    update public.stripe_purchases set status='blocked' where payment_intent=p_intent;
    update public.filter_access as access set revoked_at=now()
      where access.user_id=purchase.user_id and access.filter_slug=purchase.filter_slug and access.source='stripe'
      and not exists(select 1 from public.stripe_purchases as other where other.user_id=purchase.user_id and other.filter_slug=purchase.filter_slug and other.status='paid');
  end loop;
end;
$$;
revoke all on function public.record_smara_purchase(text,text,text,text,text,bigint,text) from public,anon,authenticated;
revoke all on function public.block_smara_payment(text,text) from public,anon,authenticated;
grant execute on function public.record_smara_purchase(text,text,text,text,text,bigint,text) to service_role;
grant execute on function public.block_smara_payment(text,text) to service_role;
