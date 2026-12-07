-- ============================================================================
-- SQL-СКРИПТ ДЛЯ SUPABASE (ЮБИЛЕЙ ТАНИ — 45 ЛЕТ)
-- Скопируйте весь этот текст, вставьте в SQL Editor в Supabase и нажмите RUN
-- ============================================================================

create table if not exists public.rsvp_guests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  attending boolean not null default true,
  company_type text not null default 'Один / одна',
  guests_count integer not null default 1 check (guests_count >= 0 and guests_count <= 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.rsvp_guests enable row level security;

drop policy if exists "Allow public insert" on public.rsvp_guests;
drop policy if exists "Allow public select" on public.rsvp_guests;
drop policy if exists "Allow public update" on public.rsvp_guests;
drop policy if exists "Allow public delete" on public.rsvp_guests;

-- Приём новых ответов и изменений открыт до конца дня 7 января 2027 (по Москве, UTC+3)
create policy "Allow public insert" on public.rsvp_guests
  for insert to anon
  with check (now() < timestamptz '2027-01-08 00:00:00+03');

create policy "Allow public select" on public.rsvp_guests
  for select to anon using (true);

create policy "Allow public update" on public.rsvp_guests
  for update to anon
  using (now() < timestamptz '2027-01-08 00:00:00+03')
  with check (now() < timestamptz '2027-01-08 00:00:00+03');

create policy "Allow public delete" on public.rsvp_guests
  for delete to anon using (true);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'rsvp_guests'
  ) then
    alter publication supabase_realtime add table public.rsvp_guests;
  end if;
end $$;
