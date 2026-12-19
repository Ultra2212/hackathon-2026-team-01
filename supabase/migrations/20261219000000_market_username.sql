-- Reserve names without requiring a ranked answer. The unique lower(nickname)
-- index arbitrates simultaneous requests, including names outside the board.
create function public.set_market_username(player text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  saved text;
begin
  if actor is null or player is null or player !~ '^[A-Za-z0-9_]{3,16}$' then
    raise exception 'Invalid player or username';
  end if;
  insert into public.market_accounts(uid, nickname) values (actor, player)
    on conflict (uid) do update set nickname = excluded.nickname
    returning nickname into saved;
  return saved;
end;
$$;
revoke all on function public.set_market_username from public, anon;
grant execute on function public.set_market_username to authenticated;

-- A stale tab submitting an answer must not silently undo a newer rename.
create function public.keep_market_username() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.nickname is not null and new.challenge is distinct from old.challenge then
    new.nickname := old.nickname;
  end if;
  return new;
end;
$$;
create trigger keep_market_username before update on public.market_accounts
  for each row execute function public.keep_market_username();
