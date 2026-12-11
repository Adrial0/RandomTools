create or replace function public.oath_find_match(roster jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  best_league integer;
  required_slots integer;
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
  if jsonb_typeof(roster->'bestLeague') is distinct from 'number' or
     (roster->>'bestLeague') !~ '^([1-9]|[12][0-9]|30)$' then
    raise exception 'Refresh the game to update your Arena party.';
  end if;
  best_league := (roster->>'bestLeague')::integer;
  required_slots := case when best_league <= 25 then 8 when best_league <= 28 then 7 else 6 end;
  if jsonb_array_length(roster->'ids') <> required_slots or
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

  select rating into current_rating from public.oath_arena_players where player_id = caller for update;
  if required_slots < (case when current_rating >= 500 then 8 when current_rating >= 200 then 7 else 6 end) then
    return jsonb_build_object('rating_scale', 0, 'rating', current_rating, 'opponent', null);
  end if;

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
