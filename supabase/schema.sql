-- =====================================================================
-- משחק הזיכרון והמשימות — סכמת Supabase (Postgres + Realtime)
-- הריצו קובץ זה ב-SQL Editor של פרויקט ה-Supabase שלכם.
-- =====================================================================

-- 1. הגדרות משחק גלובליות (תקרת שלב פתוח למנחה)
create table if not exists public.game_config (
  id text primary key default 'default',
  max_unlocked_stage integer not null default 1 check (max_unlocked_stage >= 1 and max_unlocked_stage <= 10),
  updated_at timestamptz not null default now()
);

insert into public.game_config (id, max_unlocked_stage)
values ('default', 1)
on conflict (id) do nothing;

-- 2. שחקנים ולוחות זיכרון אישיים
create table if not exists public.players (
  id text primary key,
  name text not null,
  room_code text,
  round_number integer not null default 1,
  current_stage integer not null default 1,
  override_stage integer,
  matched_pairs integer not null default 0,
  status text not null default 'task_pending'
    check (status in (
      'task_pending',
      'cards_ready',
      'needs_host',
      'completed',
      'bonus_tasks_only',
      'free_match'
    )),
  board_json jsonb not null default '[]'::jsonb,
  completed_stages jsonb not null default '[]'::jsonb,
  last_proof_summary text,
  last_event_note text,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_players_last_seen on public.players (last_seen_at desc);
create index if not exists idx_players_status on public.players (status);

-- 3. הפעלת RLS פתוח למשחק מסיבה (חוויה קלה לפני אבטחה, בהתאם ל-PLAN.md)
alter table public.game_config enable row level security;
alter table public.players enable row level security;

drop policy if exists "game_config_all" on public.game_config;
create policy "game_config_all"
  on public.game_config
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "players_all" on public.players;
create policy "players_all"
  on public.players
  for all
  to anon, authenticated
  using (true)
  with check (true);

-- 4. הפעלת Supabase Realtime לשתי הטבלאות
alter table public.game_config replica identity full;
alter table public.players replica identity full;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'game_config'
  ) then
    alter publication supabase_realtime add table public.game_config;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'players'
  ) then
    alter publication supabase_realtime add table public.players;
  end if;
end $$;
