-- Retain legacy documents for operator reconciliation only. Both USING and
-- WITH CHECK matter here: an update must not move a row across collections.
create policy verified_only on public.docs as restrictive for all to authenticated
  using (collection not in ('ah','pay','players'))
  with check (collection not in ('ah','pay','players'));

create table public.market_accounts (
  uid uuid primary key references auth.users on delete cascade,
  coins bigint not null default 100 check (coins >= 0),
  stock jsonb not null default '{"apple":2,"iron":1}',
  version bigint not null default 0,
  nickname text check (nickname ~ '^[a-zA-Z0-9_]{3,16}$'),
  week integer, pts integer not null default 0, lw integer, lwpts integer not null default 0,
  scored_at timestamptz, previous_scored_at timestamptz,
  daily_count int not null default 0,
  challenge uuid not null default gen_random_uuid(),
  a int not null default (2+floor(random()*11)),
  b int not null default (2+floor(random()*11))
);
create unique index market_names on public.market_accounts(lower(nickname));
create table public.market_listings (
  lid uuid primary key default gen_random_uuid(),
  seller uuid not null references public.market_accounts on delete cascade,
  item text not null check (item in ('apple','iron','gem')),
  qty int not null check (qty between 1 and 64),
  price int not null check (price between 1 and 99999)
);
create index market_seller on public.market_listings(seller);
alter table public.market_accounts enable row level security;
alter table public.market_listings enable row level security;
revoke all on public.market_accounts, public.market_listings from public, anon, authenticated;

-- All mutations and their returned snapshot share one transaction.
create function public.playground_market(
  action text default 'view', listing uuid default null, product text default null,
  amount integer default null, cost integer default null, expected bigint default null,
  player text default null, question uuid default null, answer integer default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  acct public.market_accounts;
  sale public.market_listings;
  wk integer := floor((extract(epoch from now()) / 86400 + 3) / 7);
begin
  if actor is null then raise exception 'Sign in required'; end if;
  insert into public.market_accounts(uid) values(actor) on conflict do nothing;
  if action in ('buy','cancel') then
    select * into strict sale from public.market_listings where lid=listing for update;
    if (actor=sale.seller) <> (action='cancel') then raise exception 'Invalid owner'; end if;
    -- Stable order for simultaneous purchases from each other.
    perform uid from public.market_accounts where uid in (actor,sale.seller) order by uid for update;
    if action='buy' then
      update public.market_accounts set coins=coins-sale.price where uid=actor and coins>=sale.price;
      if not found then raise exception 'Insufficient funds'; end if;
      update public.market_accounts set coins=coins+sale.price, version=version+1 where uid=sale.seller;
    end if;
    update public.market_accounts set version=version+1,
      stock=jsonb_set(stock,array[sale.item],to_jsonb(coalesce((stock->>sale.item)::int,0)+sale.qty))
      where uid=actor;
    delete from public.market_listings where lid=sale.lid;
  elsif action='list' then
    select * into strict acct from public.market_accounts where uid=actor for update;
    if expected is distinct from acct.version or amount is null or amount<1
       or coalesce((acct.stock->>product)::int,0)<amount then raise exception 'Check inventory'; end if;
    if (select count(*) from public.market_listings where seller=actor)>=5 then raise exception 'Listing limit'; end if;
    update public.market_accounts set version=version+1,
      stock=jsonb_set(stock,array[product],to_jsonb((stock->>product)::int-amount)) where uid=actor;
    insert into public.market_listings(seller,item,qty,price) values(actor,product,amount,cost);
  elsif action='score' then
    select * into strict acct from public.market_accounts where uid=actor for update;
    if question is distinct from acct.challenge or answer is distinct from acct.a*acct.b
       or player is null or acct.scored_at > now()-interval '10 seconds'
       then raise exception 'Check answer, challenge or cooldown'; end if;
    if (acct.scored_at at time zone 'UTC')::date = (now() at time zone 'UTC')::date
       and acct.daily_count >= 100 then raise exception 'Daily limit reached'; end if;
    update public.market_accounts set nickname=player,
      daily_count=case when (scored_at at time zone 'UTC')::date = (now() at time zone 'UTC')::date
        then daily_count+1 else 1 end,
      previous_scored_at=case when week=wk then previous_scored_at else scored_at end,
      lw=case when week=wk then lw else week end,
      lwpts=case when week=wk then lwpts else pts end,
      pts=case when week=wk then pts+10 else 10 end, week=wk, scored_at=now(),
      challenge=gen_random_uuid(), a=2+floor(random()*11), b=2+floor(random()*11),
      coins=coins+5, stock=jsonb_set(stock,'{gem}',to_jsonb(coalesce((stock->>'gem')::int,0)+1)),
      version=version+1 where uid=actor;
  elsif action is distinct from 'view' then raise exception 'Unknown action';
  end if;

  select * into strict acct from public.market_accounts where uid=actor;
  return to_jsonb(acct) || jsonb_build_object(
    'listings',coalesce((select jsonb_agg(l) from public.market_listings l),'[]'),
    'players',coalesce((select jsonb_agg(jsonb_build_object('id',uid,'name',nickname,
      'week',week,'pts',pts,'lw',lw,'lwpts',lwpts,'t',extract(epoch from scored_at)*1000,
      'lt',extract(epoch from previous_scored_at)*1000) order by uid)
      from public.market_accounts where week>=wk-1),'[]'));
end;
$$;
revoke all on function public.playground_market from public, anon;
grant execute on function public.playground_market to authenticated;
