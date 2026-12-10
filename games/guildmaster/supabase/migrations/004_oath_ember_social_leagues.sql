-- Oath & Ember social data uses the same authenticated identity as Arena.
create table if not exists public.oath_guilds (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 26),
  created_at timestamptz not null default now()
);
create unique index if not exists oath_guild_name_key on public.oath_guilds(lower(name));
create table if not exists public.oath_profiles (
  player_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique,
  name text not null,
  guild_id uuid references public.oath_guilds(id) on delete set null
);
create index if not exists oath_profiles_guild_idx on public.oath_profiles(guild_id);
create table if not exists public.oath_friends (
  sender uuid not null references public.oath_profiles(player_id) on delete cascade,
  recipient uuid not null references public.oath_profiles(player_id) on delete cascade,
  accepted boolean not null default false,
  primary key (sender, recipient),
  check (sender <> recipient)
);
create unique index if not exists oath_friend_pair_idx on public.oath_friends(least(sender, recipient), greatest(sender, recipient));
create table if not exists public.oath_messages (
  id bigint generated always as identity primary key,
  sender uuid not null references public.oath_profiles(player_id) on delete cascade,
  guild_id uuid references public.oath_guilds(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 220),
  sent_at timestamptz not null default now()
);
create index if not exists oath_messages_channel_idx on public.oath_messages(guild_id, sent_at desc, id desc);
create index if not exists oath_messages_sender_idx on public.oath_messages(sender, sent_at desc);

alter table public.oath_guilds enable row level security;
alter table public.oath_profiles enable row level security;
alter table public.oath_friends enable row level security;
alter table public.oath_messages enable row level security;
revoke all on public.oath_guilds, public.oath_profiles, public.oath_friends, public.oath_messages from public, anon, authenticated;

create or replace function public.oath_social(action text, payload jsonb default '{}'::jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  code_text text;
  active_guild uuid;
  target_guild uuid;
  target_player uuid;
  own_rating integer;
  value_text text := btrim(coalesce(payload->>'value', ''));
  channel_text text := payload->>'channel';
  result jsonb;
begin
  if caller is null then raise exception 'Sign in to use social features.'; end if;
  code_text := upper(left(replace(caller::text, '-', ''), 12));
  insert into public.oath_profiles (player_id, code, name)
  values (caller, code_text, 'Adventurer ' || right(code_text, 5)) on conflict (player_id) do nothing;
  select profiles.guild_id into active_guild from public.oath_profiles profiles where profiles.player_id = caller for update;
  select coalesce((select rating from public.oath_arena_players where player_id = caller), 1000) into own_rating;

  case action
    when 'status' then null;
    when 'guild' then
      if active_guild is not null then raise exception 'Leave your current guild first.'; end if;
      if char_length(value_text) not between 2 and 26 then raise exception 'Use 2–26 characters for your guild name.'; end if;
      insert into public.oath_guilds(name) values (value_text)
      on conflict (lower(name)) do nothing returning id into target_guild;
      if target_guild is null then raise exception 'That guild name is taken.'; end if;
      update public.oath_profiles set guild_id = target_guild where player_id = caller;
      active_guild := target_guild;
    when 'join' then
      if active_guild is not null then raise exception 'Leave your current guild first.'; end if;
      select id into target_guild from public.oath_guilds where id::text = payload->>'guild' for update;
      if target_guild is null then raise exception 'Guild not found.'; end if;
      update public.oath_profiles set guild_id = target_guild where player_id = caller;
      active_guild := target_guild;
    when 'leave' then
      if active_guild is not null then
        perform 1 from public.oath_guilds where id = active_guild for update;
        update public.oath_profiles set guild_id = null where player_id = caller;
        delete from public.oath_guilds where id = active_guild
          and not exists (select 1 from public.oath_profiles where guild_id = active_guild);
        active_guild := null;
      end if;
    when 'invite' then
      select player_id into target_player from public.oath_profiles where code = upper(btrim(payload->>'code'));
      if target_player is null or target_player = caller then raise exception 'Player ID not found.'; end if;
      insert into public.oath_friends (sender, recipient) values (caller, target_player) on conflict do nothing;
    when 'accept' then
      select player_id into target_player from public.oath_profiles where code = upper(btrim(payload->>'code'));
      update public.oath_friends set accepted = true where sender = target_player and recipient = caller;
      if not found then raise exception 'Friend request not found.'; end if;
    when 'message' then
      if channel_text is null or channel_text not in ('world', 'guild') then raise exception 'Choose a channel.'; end if;
      if channel_text = 'guild' and active_guild is null then raise exception 'Join a guild first.'; end if;
      if char_length(value_text) not between 1 and 220 then raise exception 'Use 1–220 characters per message.'; end if;
      if exists (select 1 from public.oath_messages where sender = caller and sent_at > now() - interval '3 seconds') then
        raise exception 'Wait a moment before sending another message.';
      end if;
      insert into public.oath_messages(sender, guild_id, body)
      values (caller, case when channel_text = 'guild' then active_guild else null end, value_text);
    else raise exception 'Unknown social action.';
  end case;

  with players as (
    select p.player_id, p.code, p.name, p.guild_id, coalesce(a.rating, 1000) as rating
    from public.oath_profiles p left join public.oath_arena_players a on a.player_id = p.player_id
  ), suggestions as (
    select p.code, p.name, p.rating from players p
    where p.player_id <> caller and abs(p.rating - own_rating) <= 250
      and not exists (select 1 from public.oath_friends f where (f.sender = caller and f.recipient = p.player_id)
        or (f.recipient = caller and f.sender = p.player_id))
    order by abs(p.rating - own_rating), p.code limit 8
  ), contacts as (
    select p.code, p.name, p.rating, f.accepted, f.recipient = caller as incoming
    from public.oath_friends f join players p
      on p.player_id = case when f.sender = caller then f.recipient else f.sender end
    where f.sender = caller or f.recipient = caller
  ), world as (
    select m.id, p.name, m.body, m.sent_at from public.oath_messages m join players p on p.player_id = m.sender
    where m.guild_id is null order by m.sent_at desc, m.id desc limit 30
  ), guild_chat as (
    select m.id, p.name, m.body, m.sent_at from public.oath_messages m join players p on p.player_id = m.sender
    where m.guild_id = active_guild order by m.sent_at desc, m.id desc limit 30
  ), public_guilds as (
    select g.id, g.name, count(p.player_id) as members from public.oath_guilds g
    left join players p on p.guild_id = g.id group by g.id, g.name order by g.name limit 20
  )
  select jsonb_build_object(
    'me', jsonb_build_object('code', code_text, 'rating', own_rating),
    'guild', (select jsonb_build_object('id', g.id, 'name', g.name, 'members',
      (select coalesce(jsonb_agg(jsonb_build_object('code', p.code, 'name', p.name, 'rating', p.rating) order by p.name), '[]'::jsonb)
       from players p where p.guild_id = g.id)) from public.oath_guilds g where g.id = active_guild),
    'guilds', (select coalesce(jsonb_agg(to_jsonb(g)), '[]'::jsonb) from public_guilds g),
    'suggestions', (select coalesce(jsonb_agg(to_jsonb(m)), '[]'::jsonb) from suggestions m),
    'friends', (select coalesce(jsonb_agg(to_jsonb(c) order by c.name), '[]'::jsonb) from contacts c where c.accepted),
    'requests', (select coalesce(jsonb_agg(to_jsonb(c) order by c.name), '[]'::jsonb) from contacts c where c.incoming and not c.accepted),
    'world_messages', (select coalesce(jsonb_agg(to_jsonb(m) order by m.sent_at, m.id), '[]'::jsonb) from world m),
    'guild_messages', (select coalesce(jsonb_agg(to_jsonb(m) order by m.sent_at, m.id), '[]'::jsonb) from guild_chat m)
  ) into result;
  return result;
end;
$$;

revoke all on function public.oath_social(text, jsonb) from public, anon;
grant execute on function public.oath_social(text, jsonb) to authenticated;

-- Update Arena validation for the expanded roster.
create or replace function public.oath_find_match(roster jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  current_rating integer;
  rival public.oath_arena_players%rowtype;
  new_match uuid;
  unit_id text;
  unit_level jsonb;
  seen text[] := array[]::text[];
begin
  if caller is null then raise exception 'Sign in to enter Arena.'; end if;
  if roster is null or pg_column_size(roster) > 2048 or
     jsonb_typeof(roster->'ids') is distinct from 'array' or
     jsonb_typeof(roster->'levels') is distinct from 'object' or
     not (roster ? 'pet') then
    raise exception 'Invalid party.';
  end if;
  if jsonb_array_length(roster->'ids') <> 8 or
     (roster->>'pet' is not null and roster->>'pet' not in ('fox','slime','hawk','hare','bear')) then
    raise exception 'Invalid party.';
  end if;
  for unit_id in select jsonb_array_elements_text(roster->'ids') loop
    if unit_id is null or unit_id not in (
      'guard','bow','rogue','priest','mage','thorn','elder','chief','frost','healer','hunt','blade',
      'viper','pyre','storm','sentinel','saint','sniper','raider','beacon',
      'apprentice','pilgrim','crusader','paladin','hunter','gnome','harpy','stagking',
      'bandit','berserker','minotaur','lich',
      'guardian','acolyte','goblin','boar','serpent','wisp','bear','herald'
    )
       or unit_id = any(seen) then raise exception 'Invalid adventurer.'; end if;
    unit_level := roster->'levels'->unit_id;
    if jsonb_typeof(unit_level) is distinct from 'number' or unit_level::text !~ '^[1-9][0-9]?$' then
      raise exception 'Invalid adventurer level.';
    end if;
    if unit_level::text::integer > 75 then raise exception 'Invalid adventurer level.'; end if;
    seen := array_append(seen, unit_id);
  end loop;

  insert into public.oath_arena_players as players (player_id, roster)
  values (caller, roster)
  on conflict (player_id) do update set roster = excluded.roster, updated_at = now()
  returning players.rating into current_rating;

  if exists (select 1 from public.oath_arena_matches where attacker = caller and created_at > now() - interval '5 seconds') then
    raise exception 'Wait a moment before searching again.';
  end if;

  select players.* into rival from public.oath_arena_players players
  where players.player_id <> caller and players.rating between current_rating - 250 and current_rating + 250
  order by abs(players.rating - current_rating), players.updated_at desc, players.player_id
  limit 1;
  if not found then return jsonb_build_object('rating', current_rating, 'opponent', null); end if;

  insert into public.oath_arena_matches (attacker, defender) values (caller, rival.player_id)
  returning id into new_match;
  return jsonb_build_object('rating', current_rating, 'opponent', rival.roster, 'opponent_rating', rival.rating, 'match', new_match);
end;
$$;
