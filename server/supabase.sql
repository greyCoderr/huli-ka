-- Run in Supabase: SQL Editor > New query > paste > Run. Safe to run again after an update; nobody's scores are lost.
-- Players never touch the table directly; they can only call the two functions.
create extension if not exists pgcrypto with schema extensions;
create table if not exists public.riders (
  id uuid primary key, secret_hash text not null, name text not null,
  score bigint not null default 0, dist int not null default 0, multa bigint not null default 0, updated_at timestamptz not null default now()
);
alter table public.riders add column if not exists wins int not null default 0;
alter table public.riders add column if not exists races int not null default 0;
alter table public.riders enable row level security;
revoke all on public.riders from anon, authenticated;

drop function if exists public.submit_score(uuid, text, text, bigint, int, bigint);
drop function if exists public.top_scores(text);
create or replace function public.submit_score(p_id uuid, p_secret text, p_name text, p_score bigint, p_dist int, p_multa bigint, p_wins int default 0, p_races int default 0)
returns void language plpgsql security definer set search_path = '' as $$
declare h text := encode(extensions.digest(p_secret, 'sha256'), 'hex'); n text := left(trim(regexp_replace(p_name, '[<>&"'']', '', 'g')), 14);
begin
  if length(p_secret) < 16 or n = '' then raise exception 'bad player'; end if;
  -- rough sanity limits; they stop silly numbers, not a determined cheater
  if p_score < 0 or p_dist < 0 or p_dist > 200000 or p_score > (p_dist::bigint + 200) * 400 or p_multa < 0 or p_multa > 50000000
    or p_wins < 0 or p_races < p_wins or p_races > 200000 then raise exception 'bad score'; end if;
  insert into public.riders as r (id, secret_hash, name, score, dist, multa, wins, races) values (p_id, h, n, p_score, p_dist, p_multa, p_wins, p_races)
  on conflict (id) do update set name = excluded.name, score = greatest(r.score, excluded.score), dist = greatest(r.dist, excluded.dist), multa = greatest(r.multa, excluded.multa),
    wins = greatest(r.wins, excluded.wins), races = greatest(r.races, excluded.races), updated_at = now()
  where r.secret_hash = excluded.secret_hash;
end $$;

create or replace function public.top_scores(p_kind text)
returns table (me_id uuid, name text, score bigint, multa bigint, wins int, races int) language sql stable security definer set search_path = '' as $$
  -- 'score', 'multa' or 'wins'. Same number of wins: fewer races ranks higher.
  select id, name, score, multa, wins, races from public.riders where p_kind <> 'wins' or races > 0
  order by case p_kind when 'multa' then multa when 'wins' then wins else score end desc, case when p_kind = 'wins' then races else 0 end asc, updated_at asc limit 50
$$;
revoke all on function public.submit_score(uuid, text, text, bigint, int, bigint, int, int), public.top_scores(text) from public;
grant execute on function public.submit_score(uuid, text, text, bigint, int, bigint, int, int), public.top_scores(text) to anon, authenticated;
