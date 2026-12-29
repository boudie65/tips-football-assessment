-- Scorecard (TIPS): Postgres schema for Supabase with roles and row level security
-- Roles: admin (teams, players, assignments)
--        coach (own team: enter scores and notes)
--        tc    (technical committee: read-only, for assigned teams)
-- Run in the Supabase SQL editor. Use an EU region (e.g. Frankfurt).

-- ========== Types ==========
create type app_role as enum ('admin', 'coach', 'tc');
create type access_type as enum ('coach', 'tc');
create type period as enum ('autumn', 'winter_break', 'end_of_season');

-- ========== Tables ==========
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  role app_role not null default 'coach',  -- without a team assignment a user sees nothing
  created_at timestamptz not null default now()
);

create table teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,                      -- e.g. U10-2
  season text not null,                    -- e.g. 2026/2027
  unique (name, season)
);

-- Link between user and team: coach or tc (a tc user can have several teams)
create table team_access (
  user_id uuid not null references profiles on delete cascade,
  team_id uuid not null references teams on delete cascade,
  type access_type not null,
  primary key (user_id, team_id)
);

-- Data minimisation: first name and an optional initial only, no date of birth
create table players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams on delete cascade,
  first_name text not null,
  initial text,
  active boolean not null default true
);

-- Criteria carry a stable key; the app translates the label per language
create table criteria (
  id smallint primary key,
  key text not null unique,
  letter char(1) not null check (letter in ('T', 'I', 'P', 'S')),  -- Technique, Insight, Personality, Speed
  sort_order smallint not null
);

create table scores (
  player_id uuid not null references players on delete cascade,
  period period not null,
  criterion_id smallint not null references criteria,
  score smallint not null check (score between 1 and 5),
  entered_by uuid not null default auth.uid() references profiles,
  updated_at timestamptz not null default now(),
  primary key (player_id, period, criterion_id)
);

create table notes (
  player_id uuid not null references players on delete cascade,
  period period not null,
  strength text,
  focus_point text,
  entered_by uuid not null default auth.uid() references profiles,
  updated_at timestamptz not null default now(),
  primary key (player_id, period)
);

insert into criteria (id, key, letter, sort_order) values
  (1, 'passing_receiving', 'T', 1), (2, 'dribbling', 'T', 2), (3, 'shooting', 'T', 3),
  (4, 'positioning', 'I', 4), (5, 'awareness', 'I', 5),
  (6, 'effort', 'P', 6), (7, 'teamwork', 'P', 7), (8, 'resilience', 'P', 8),
  (9, 'start_speed', 'S', 9), (10, 'quick_decisions', 'S', 10);

-- ========== Helper functions (security definer, avoids recursion in policies) ==========
create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

create function can_read_team(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() or exists (
    select 1 from team_access where user_id = auth.uid() and team_id = t)
$$;

create function can_write_team(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() or exists (
    select 1 from team_access where user_id = auth.uid() and team_id = t and type = 'coach')
$$;

create function player_team(p uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select team_id from players where id = p
$$;

-- ========== Create a profile automatically when a user is invited ==========
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', new.email));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger scores_touch before update on scores for each row execute function touch_updated_at();
create trigger notes_touch before update on notes for each row execute function touch_updated_at();

-- ========== Row level security ==========
revoke all on all tables in schema public from anon;
alter table profiles enable row level security;
alter table teams enable row level security;
alter table team_access enable row level security;
alter table players enable row level security;
alter table criteria enable row level security;
alter table scores enable row level security;
alter table notes enable row level security;

-- profiles: read your own; only an admin changes profiles (nobody can make themselves admin)
create policy profiles_read on profiles for select using (id = auth.uid() or is_admin());
create policy profiles_admin on profiles for all using (is_admin()) with check (is_admin());

-- teams and access
create policy teams_read on teams for select using (can_read_team(id));
create policy teams_admin on teams for all using (is_admin()) with check (is_admin());
create policy access_read on team_access for select using (user_id = auth.uid() or is_admin());
create policy access_admin on team_access for all using (is_admin()) with check (is_admin());

-- players: the team reads, only an admin manages
create policy players_read on players for select using (can_read_team(team_id));
create policy players_admin on players for all using (is_admin()) with check (is_admin());

-- criteria: any signed-in user
create policy criteria_read on criteria for select to authenticated using (true);

-- scores: read (coach + tc + admin), write (coach of that team + admin)
create policy scores_read on scores for select using (can_read_team(player_team(player_id)));
create policy scores_insert on scores for insert
  with check (can_write_team(player_team(player_id)) and entered_by = auth.uid());
create policy scores_update on scores for update
  using (can_write_team(player_team(player_id)))
  with check (can_write_team(player_team(player_id)) and entered_by = auth.uid());
create policy scores_delete on scores for delete using (can_write_team(player_team(player_id)));

-- notes: same rules
create policy notes_read on notes for select using (can_read_team(player_team(player_id)));
create policy notes_insert on notes for insert
  with check (can_write_team(player_team(player_id)) and entered_by = auth.uid());
create policy notes_update on notes for update
  using (can_write_team(player_team(player_id)))
  with check (can_write_team(player_team(player_id)) and entered_by = auth.uid());
create policy notes_delete on notes for delete using (can_write_team(player_team(player_id)));

-- ========== First admin (manual, after your first sign-in) ==========
-- update profiles set role = 'admin' where id = '<your user id from Authentication > Users>';

-- ========== Test before going live ==========
-- 1. Coach A sees only the players and scores of team A and cannot add a player.
-- 2. Coach A can neither read nor write anything in team B.
-- 3. A tc user reads the assigned teams, but an insert into scores is rejected.
-- 4. A coach who tries to change their own role (update profiles) is rejected.
