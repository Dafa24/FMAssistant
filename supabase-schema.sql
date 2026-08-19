-- =============================================
-- FM Assistant - Supabase SQL Schema
-- Jalankan di Supabase Dashboard > SQL Editor
-- =============================================

-- 1. Squads
create table if not exists public.squads (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  formation text,
  tactic_style text,
  mentality text,
  team_instructions jsonb default '{}',
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- 2. Players
create table if not exists public.players (
  id uuid default gen_random_uuid() primary key,
  squad_id uuid references public.squads(id) on delete cascade not null,
  name text not null,
  position text,
  other_positions text[] default '{}',
  age integer,
  nationality text,
  club text,
  value text,
  wage text,
  rating numeric(4,1),
  attributes jsonb default '{}',
  created_at timestamptz default now() not null
);

-- 3. Screenshots
create table if not exists public.screenshots (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  squad_id uuid references public.squads(id) on delete set null,
  storage_url text not null,
  type text not null check (type in ('tactic', 'player', 'squad')),
  extracted_data jsonb default '{}',
  created_at timestamptz default now() not null
);

-- 4. Messages (chat history)
create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  squad_id uuid references public.squads(id) on delete set null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz default now() not null
);

-- =============================================
-- Row Level Security (RLS)
-- =============================================

alter table public.squads enable row level security;
alter table public.players enable row level security;
alter table public.screenshots enable row level security;
alter table public.messages enable row level security;

-- Squads: user hanya bisa akses miliknya sendiri
create policy "squads_owner" on public.squads
  for all using (auth.uid() = user_id);

-- Players: user hanya bisa akses player di squads miliknya
create policy "players_owner" on public.players
  for all using (
    exists (
      select 1 from public.squads
      where squads.id = players.squad_id
      and squads.user_id = auth.uid()
    )
  );

-- Screenshots: user hanya bisa akses miliknya sendiri
create policy "screenshots_owner" on public.screenshots
  for all using (auth.uid() = user_id);

-- Messages: user hanya bisa akses miliknya sendiri
create policy "messages_owner" on public.messages
  for all using (auth.uid() = user_id);

-- =============================================
-- Storage bucket untuk screenshot uploads
-- =============================================

insert into storage.buckets (id, name, public)
values ('screenshots', 'screenshots', false)
on conflict do nothing;

create policy "screenshots_upload" on storage.objects
  for insert with check (
    bucket_id = 'screenshots' and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "screenshots_read" on storage.objects
  for select using (
    bucket_id = 'screenshots' and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "screenshots_delete" on storage.objects
  for delete using (
    bucket_id = 'screenshots' and auth.uid()::text = (storage.foldername(name))[1]
  );
