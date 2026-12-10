-- Rebase Oath & Ember ratings and keep existing league thresholds relative to the starting rating.
begin;
lock table public.oath_arena_matches, public.oath_arena_players in access exclusive mode;
alter table public.oath_arena_players alter column rating set default 0;
update public.oath_arena_players set rating = greatest(0, rating - 1000);
update public.oath_arena_matches set rating_after = greatest(0, rating_after - 1000) where rating_after is not null;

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
      'guard', 'bow', 'rogue', 'priest', 'mage', 'thorn', 'elder', 'chief', 'frost',
      'healer', 'hunt', 'blade', 'viper', 'pyre', 'storm', 'sentinel', 'saint', 'sniper',
      'raider', 'beacon', 'apprentice', 'pilgrim', 'crusader', 'paladin', 'hunter', 'gnome', 'harpy',
      'stagking', 'bandit', 'berserker', 'minotaur', 'lich', 'guardian', 'acolyte', 'goblin', 'boar',
      'serpent', 'wisp', 'bear', 'herald', 'lookout', 'pollen', 'lurker', 'ram', 'poacher',
      'captain', 'ashhound', 'packleader', 'mossling', 'meadowhare', 'shieldmarshal', 'groveharpy', 'dreadguard', 'spellhawk',
      'bloodreaver', 'trailmarksman', 'fieldmarksman', 'veteranmarksman', 'crownmarksman', 'mote', 'glimmersprite', 'skysprite', 'embernovice',
      'emberwarden', 'suntemplar'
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
  if not found then return jsonb_build_object('rating_scale', 0, 'rating', current_rating, 'opponent', null); end if;

  insert into public.oath_arena_matches (attacker, defender) values (caller, rival.player_id)
  returning id into new_match;
  return jsonb_build_object('rating_scale', 0, 'rating', current_rating, 'opponent', rival.roster, 'opponent_rating', rival.rating, 'match', new_match);
end;
$$;

create or replace function public.oath_finish_match(match_id uuid, outcome text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  played public.oath_arena_matches%rowtype;
  attacker_rating integer;
  defender_rating integer;
  defender_change integer;
  change integer;
  actual numeric;
begin
  if caller is null or outcome is null or outcome not in ('victory', 'defeat', 'draw') then
    raise exception 'Invalid arena result.';
  end if;
  select * into played from public.oath_arena_matches
  where id = match_id and attacker = caller for update;
  if not found then raise exception 'Match not found.'; end if;
  if played.outcome is not null then
    return jsonb_build_object('rating_scale', 0, 'rating', played.rating_after, 'change', played.rating_change);
  end if;
  if played.created_at < now() - interval '2 hours' then raise exception 'Match expired.'; end if;

  perform 1 from public.oath_arena_players
    where player_id in (played.attacker, played.defender) order by player_id for update;
  select rating into attacker_rating from public.oath_arena_players where player_id = played.attacker;
  select rating into defender_rating from public.oath_arena_players where player_id = played.defender;
  actual := case outcome when 'victory' then 1 when 'draw' then 0.5 else 0 end;
  change := round((case when outcome = 'victory' then 48 else 24 end) * (actual - 1 / (1 + power(10::numeric, (defender_rating - attacker_rating) / 400::numeric))));
  change := greatest(-attacker_rating, change);
  defender_change := greatest(-defender_rating, -change);
  update public.oath_arena_players set rating = rating + change where player_id = played.attacker;
  update public.oath_arena_players set rating = rating + defender_change where player_id = played.defender;
  update public.oath_arena_matches as matches
    set outcome = oath_finish_match.outcome, rating_after = attacker_rating + change, rating_change = change
    where matches.id = match_id;
  return jsonb_build_object('rating_scale', 0, 'rating', attacker_rating + change, 'change', change);
end;
$$;

-- Carry forward the prior social and account behavior with the new rating baseline.
do $$
declare
  source text;
begin
  source := pg_get_functiondef('public.oath_social_v1(text,jsonb)'::regprocedure);
  if position('coalesce(a.rating, 1000)' in source) = 0 or
     position('), 1000) into own_rating;' in source) = 0 then
    raise exception 'Unexpected social rating defaults.';
  end if;
  execute replace(replace(source, 'coalesce(a.rating, 1000)', 'coalesce(a.rating, 0)'),
    '), 1000) into own_rating;', '), 0) into own_rating;');

  source := pg_get_functiondef('public.oath_social(text,jsonb)'::regprocedure);
  if position('return jsonb_set(result,' in source) = 0 then
    raise exception 'Unexpected social response.';
  end if;
  execute replace(source, 'return jsonb_set(result,', 'return jsonb_set(result || ''{"rating_scale":0}''::jsonb,');

  source := pg_get_functiondef('public.oath_account(text,jsonb)'::regprocedure);
  if position('set rating = 1000,' in source) = 0 then
    raise exception 'Unexpected account reset rating.';
  end if;
  execute replace(source, 'set rating = 1000,', 'set rating = 0,');
end;
$$;

commit;
