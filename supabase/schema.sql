-- ============================================================
-- TaskFlow MVP — Supabase Database Schema
-- Run this SQL in your Supabase project's SQL Editor.
-- ============================================================

create extension if not exists "pgcrypto";

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 140),
  description text not null default '' check (char_length(description) <= 2000),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for fast filtering and sorting
create index if not exists idx_tasks_status on public.tasks (status);
create index if not exists idx_tasks_priority on public.tasks (priority);
create index if not exists idx_tasks_created_at on public.tasks (created_at desc);

-- Auto-update updated_at on row modifications
create or replace function public.set_tasks_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
before update on public.tasks
for each row
execute function public.set_tasks_updated_at();

-- Enable Row Level Security (RLS)
alter table public.tasks enable row level security;

-- Note for MVP development:
-- If your Next.js API routes use SUPABASE_SERVICE_ROLE_KEY (server-only),
-- they bypass RLS safely without opening the table to anonymous browser access.
-- Do NOT use permissive `using (true)` policies in production without authentication.
-- For quick initial testing with an anon key BEFORE adding Supabase Auth,
-- uncomment only in a private dev project:
--
-- create policy "dev_allow_all_tasks"
--   on public.tasks
--   for all
--   using (true)
--   with check (true);
