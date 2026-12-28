-- Scorekaart (TIPS): Postgres-schema voor Supabase met rollen en row level security
-- Rollen: admin (teams, spelers, toewijzingen), coach (eigen team: scores invullen),
--         tc = technische commissie (alleen lezen, voor toegewezen teams)
-- Uitvoeren in de Supabase SQL-editor. Gebruik een EU-regio (bijv. Frankfurt).

-- ========== Types ==========
create type app_rol as enum ('admin', 'coach', 'tc');
create type toegang_type as enum ('coach', 'tc');
create type meting as enum ('najaar', 'winterstop', 'einde_seizoen');

-- ========== Tabellen ==========
create table profielen (
  id uuid primary key references auth.users on delete cascade,
  naam text,
  rol app_rol not null default 'coach',   -- zonder toewijzing aan een team zie je niets
  aangemaakt timestamptz not null default now()
);

create table teams (
  id uuid primary key default gen_random_uuid(),
  naam text not null,                      -- bijv. JO10-2
  seizoen text not null,                   -- bijv. 2026/2027
  unique (naam, seizoen)
);

-- Koppeling gebruiker <-> team: coach of tc (een tc kan meerdere teams hebben)
create table team_toegang (
  user_id uuid not null references profielen on delete cascade,
  team_id uuid not null references teams on delete cascade,
  type toegang_type not null,
  primary key (user_id, team_id)
);

-- Dataminimalisatie: alleen voornaam en eventueel een initiaal, geen geboortedatum
create table spelers (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams on delete cascade,
  voornaam text not null,
  initiaal text,
  actief boolean not null default true
);

create table criteria (
  id smallint primary key,
  naam text not null,
  letter char(1) not null check (letter in ('T', 'I', 'P', 'S')),
  volgorde smallint not null
);

create table scores (
  speler_id uuid not null references spelers on delete cascade,
  meting meting not null,
  criterium_id smallint not null references criteria,
  score smallint not null check (score between 1 and 5),
  ingevoerd_door uuid not null default auth.uid() references profielen,
  bijgewerkt timestamptz not null default now(),
  primary key (speler_id, meting, criterium_id)
);

create table notities (
  speler_id uuid not null references spelers on delete cascade,
  meting meting not null,
  sterk_punt text,
  aandachtspunt text,
  ingevoerd_door uuid not null default auth.uid() references profielen,
  bijgewerkt timestamptz not null default now(),
  primary key (speler_id, meting)
);

insert into criteria (id, naam, letter, volgorde) values
  (1, 'Passen & aannemen', 'T', 1), (2, 'Dribbelen / 1-tegen-1', 'T', 2), (3, 'Schieten', 'T', 3),
  (4, 'Positiekeuze', 'I', 4), (5, 'Overzicht (kijken)', 'I', 5),
  (6, 'Inzet', 'P', 6), (7, 'Samenwerken', 'P', 7), (8, 'Omgaan met tegenslag', 'P', 8),
  (9, 'Startsnelheid', 'S', 9), (10, 'Snel beslissen & uitvoeren', 'S', 10);

-- ========== Hulpfuncties (security definer, om recursie in policies te voorkomen) ==========
create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profielen where id = auth.uid() and rol = 'admin')
$$;

create function mag_lezen(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() or exists (
    select 1 from team_toegang where user_id = auth.uid() and team_id = t)
$$;

create function mag_schrijven(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() or exists (
    select 1 from team_toegang where user_id = auth.uid() and team_id = t and type = 'coach')
$$;

create function speler_team(s uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select team_id from spelers where id = s
$$;

-- ========== Profiel automatisch aanmaken bij uitnodiging ==========
create function nieuw_profiel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profielen (id, naam)
  values (new.id, coalesce(new.raw_user_meta_data->>'naam', new.email));
  return new;
end $$;
create trigger bij_nieuwe_gebruiker after insert on auth.users
  for each row execute function nieuw_profiel();

-- bijgewerkt-tijdstip
create function raak_aan() returns trigger language plpgsql as $$
begin new.bijgewerkt = now(); return new; end $$;
create trigger scores_bijgewerkt before update on scores for each row execute function raak_aan();
create trigger notities_bijgewerkt before update on notities for each row execute function raak_aan();

-- ========== Row level security ==========
revoke all on all tables in schema public from anon;
alter table profielen enable row level security;
alter table teams enable row level security;
alter table team_toegang enable row level security;
alter table spelers enable row level security;
alter table criteria enable row level security;
alter table scores enable row level security;
alter table notities enable row level security;

-- profielen: eigen profiel lezen; alleen admin wijzigt (dus niemand kan zichzelf admin maken)
create policy profiel_lezen on profielen for select using (id = auth.uid() or is_admin());
create policy profiel_admin on profielen for all using (is_admin()) with check (is_admin());

-- teams en toegang
create policy teams_lezen on teams for select using (mag_lezen(id));
create policy teams_admin on teams for all using (is_admin()) with check (is_admin());
create policy toegang_lezen on team_toegang for select using (user_id = auth.uid() or is_admin());
create policy toegang_admin on team_toegang for all using (is_admin()) with check (is_admin());

-- spelers: team leest, alleen admin beheert
create policy spelers_lezen on spelers for select using (mag_lezen(team_id));
create policy spelers_admin on spelers for all using (is_admin()) with check (is_admin());

-- criteria: voor alle ingelogde gebruikers
create policy criteria_lezen on criteria for select to authenticated using (true);

-- scores: lezen (coach + tc + admin), schrijven (coach van dat team + admin)
create policy scores_lezen on scores for select using (mag_lezen(speler_team(speler_id)));
create policy scores_toevoegen on scores for insert
  with check (mag_schrijven(speler_team(speler_id)) and ingevoerd_door = auth.uid());
create policy scores_wijzigen on scores for update
  using (mag_schrijven(speler_team(speler_id)))
  with check (mag_schrijven(speler_team(speler_id)) and ingevoerd_door = auth.uid());
create policy scores_wissen on scores for delete using (mag_schrijven(speler_team(speler_id)));

-- notities: zelfde regels
create policy notities_lezen on notities for select using (mag_lezen(speler_team(speler_id)));
create policy notities_toevoegen on notities for insert
  with check (mag_schrijven(speler_team(speler_id)) and ingevoerd_door = auth.uid());
create policy notities_wijzigen on notities for update
  using (mag_schrijven(speler_team(speler_id)))
  with check (mag_schrijven(speler_team(speler_id)) and ingevoerd_door = auth.uid());
create policy notities_wissen on notities for delete using (mag_schrijven(speler_team(speler_id)));

-- ========== Eerste admin (handmatig, na je eerste inlog) ==========
-- update profielen set rol = 'admin' where id = '<jouw user-id uit Authentication > Users>';

-- ========== Testen vóór gebruik ==========
-- 1. Coach A ziet alleen spelers en scores van team A en kan geen speler toevoegen.
-- 2. Coach A kan niets schrijven of lezen in team B.
-- 3. Tc-gebruiker leest toegewezen teams, maar een insert op scores wordt geweigerd.
-- 4. Een coach die zijn eigen rol probeert te wijzigen (update profielen) wordt geweigerd.
