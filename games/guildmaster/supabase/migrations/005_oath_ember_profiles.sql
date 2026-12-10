-- Six-character public identifiers and compatibility with previously shared IDs.
alter table public.oath_profiles add column if not exists legacy_code text;
create unique index if not exists oath_legacy_code_idx on public.oath_profiles(legacy_code) where legacy_code is not null;

create or replace function public.oath_make_player_code()
returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, 6)
$$;
revoke all on function public.oath_make_player_code() from public, anon, authenticated;

do $$
declare
  player record;
begin
  for player in select player_id, code from public.oath_profiles where char_length(code) > 6 loop
    loop
      begin
        update public.oath_profiles set legacy_code = player.code, code = public.oath_make_player_code()
        where player_id = player.player_id;
        exit;
      exception when unique_violation then null;
      end;
    end loop;
  end loop;
  if to_regprocedure('public.oath_social_v1(text,jsonb)') is null then
    alter function public.oath_social(text, jsonb) rename to oath_social_v1;
  end if;
end;
$$;
revoke all on function public.oath_social_v1(text, jsonb) from public, anon, authenticated;

create or replace function public.oath_social(action text, payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  player public.oath_profiles%rowtype;
  new_code text;
  new_name text := btrim(coalesce(payload->>'value', ''));
  result jsonb;
begin
  if caller is null then raise exception 'Sign in to use social features.'; end if;
  while not exists (select 1 from public.oath_profiles where player_id = caller) loop
    begin
      new_code := public.oath_make_player_code();
      insert into public.oath_profiles(player_id, code, name)
      values(caller, new_code, 'Adventurer ' || new_code) on conflict (player_id) do nothing;
    exception when unique_violation then null;
    end;
  end loop;
  if action = 'rename' then
    if char_length(new_name) not between 2 and 24 or new_name ~ '[[:cntrl:]]' then
      raise exception 'Use 2–24 characters for your display name.';
    end if;
    update public.oath_profiles set name = new_name where player_id = caller;
    action := 'status';
  end if;
  if action in ('invite', 'accept') then
    select code into new_code from public.oath_profiles
    where legacy_code = upper(btrim(payload->>'code')) or code = upper(btrim(payload->>'code'))
    limit 1;
    if new_code is not null then payload := jsonb_set(payload, '{code}', to_jsonb(new_code)); end if;
  end if;
  select * into player from public.oath_profiles where player_id = caller;
  result := public.oath_social_v1(action, payload);
  return jsonb_set(result, '{me}', result->'me' || jsonb_build_object('code', player.code, 'name', player.name));
end;
$$;
revoke all on function public.oath_social(text, jsonb) from public, anon;
grant execute on function public.oath_social(text, jsonb) to authenticated;

-- Only hashes are stored here. The plaintext code list is kept offline by the game owner.
create table if not exists public.oath_promo_codes (
  digest text primary key,
  reward jsonb not null,
  active boolean not null default true
);
create table if not exists public.oath_promo_redemptions (
  player_id uuid not null references auth.users(id) on delete cascade,
  digest text not null references public.oath_promo_codes(digest),
  token uuid not null,
  receipt uuid not null default gen_random_uuid(),
  primary key (player_id, digest)
);
create table if not exists public.oath_account_saves (
  player_id uuid primary key references auth.users(id) on delete cascade,
  progress jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.oath_promo_codes enable row level security;
alter table public.oath_promo_redemptions enable row level security;
alter table public.oath_account_saves enable row level security;
revoke all on public.oath_promo_codes, public.oath_promo_redemptions, public.oath_account_saves from public, anon, authenticated;

insert into public.oath_promo_codes(digest, reward) values
  ('c4c7bdbe9fa1b3b5337a6e9e31656bc4663f3171b9d8c94a370d11b97aed1150', '{"gold":10000}'::jsonb),
  ('8698ec39b632417bc47eb2a90f3ab3f714128e349b2899df75f24d61d78d93d3', '{"gems":100}'::jsonb),
  ('40489c12bd679807f790684261306724ebdd21b8d2099735d0daae2294d49034', '{"adventurer":"chief","shards":5}'::jsonb),
  ('464ab99a66c9bf8125c8af2b6dec3e55e7eeb0b45e03b999a4d71c19a2f948e6', '{"adventurer":"healer","shards":5}'::jsonb),
  ('cdff157539af276b96f47c224dafbeb2cde08e5431f73f6c9ef4bc4005d60dc4', '{"adventurer":"storm","shards":5}'::jsonb),
  ('2d878321ce1ab148b972fcc355abb8376f1eee061421dba43e519be7c821c74a', '{"adventurer":"paladin","shards":5}'::jsonb),
  ('c3fb52eba9127a02b262423df9b8265453bf0a0a9dc03befd7b51c1d8edd79cb', '{"adventurer":"stagking","shards":5}'::jsonb),
  ('f04faab19d428e692901fdb8054579a9075f261c4c074092ed755832b1cd6df0', '{"adventurer":"lich","shards":5}'::jsonb),
  ('4786ad356194413419b421e841a22ee0513fc273260d46701681cbb0a793f05e', '{"adventurer":"bear","shards":5}'::jsonb),
  ('1c17a76aec757c2566ad4b6ce27a282c2c5bc0d3872051e113c1de7f3e0dd746', '{"adventurer":"herald","shards":5}'::jsonb)
on conflict (digest) do nothing;

create or replace function public.oath_account(action text, payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  code_text text := upper(btrim(coalesce(payload->>'code', '')));
  code_digest text;
  requested_token uuid;
  claimed public.oath_promo_redemptions%rowtype;
  prize jsonb;
  snapshot jsonb;
  confirmed boolean;
begin
  if caller is null then raise exception 'Sign in first.'; end if;
  if action = 'promo' then
    if code_text !~ '^[A-Z0-9]{12,32}$' then raise exception 'Invalid promotion code.'; end if;
    requested_token := (payload->>'token')::uuid;
    code_digest := encode(sha256(convert_to(code_text, 'UTF8')), 'hex');
    select reward into prize from public.oath_promo_codes where digest = code_digest and active;
    if prize is null then raise exception 'Invalid promotion code.'; end if;
    insert into public.oath_promo_redemptions (player_id, digest, token)
    values (caller, code_digest, requested_token) on conflict (player_id, digest) do nothing;
    select * into claimed from public.oath_promo_redemptions where player_id = caller and digest = code_digest;
    if claimed.token <> requested_token then raise exception 'That code has already been redeemed.'; end if;
    return jsonb_build_object('receipt', claimed.receipt, 'reward', prize);
  end if;

  if action = 'reset' then
    delete from public.oath_account_saves where player_id = caller;
    update public.oath_arena_players set rating = 1000, updated_at = now(),
      roster = '{"ids":["guard","bow","rogue","priest","hunt","sentinel","sniper","raider"],"levels":{"guard":1,"bow":1,"rogue":1,"priest":1,"hunt":1,"sentinel":1,"sniper":1,"raider":1},"pet":null,"heroLevel":1}'::jsonb
    where player_id = caller;
    return jsonb_build_object('ok', true);
  end if;

  select not coalesce(is_anonymous, true) and email_confirmed_at is not null into confirmed
  from auth.users where id = caller;
  if not coalesce(confirmed, false) then raise exception 'Sign in with a verified email first.'; end if;
  case action
    when 'save' then
      snapshot := payload->'save';
      if jsonb_typeof(snapshot) is distinct from 'object' or pg_column_size(snapshot) > 524288 then
        raise exception 'Invalid save data.';
      end if;
      insert into public.oath_account_saves (player_id, progress) values (caller, snapshot)
      on conflict (player_id) do update set progress = excluded.progress, updated_at = now();
      return jsonb_build_object('ok', true);
    when 'load' then
      select progress into snapshot from public.oath_account_saves where player_id = caller;
      return jsonb_build_object('save', snapshot);
    else raise exception 'Unknown account action.';
  end case;
end;
$$;
revoke all on function public.oath_account(text, jsonb) from public, anon;
grant execute on function public.oath_account(text, jsonb) to authenticated;
