create table if not exists public.tasks (
  id uuid primary key,
  title text not null,
  description text default '',
  due_date date not null,
  priority text check (priority in ('low', 'medium', 'high')) default 'medium',
  completed boolean default false,
  owner text not null,
  workspace text not null,
  image_url text,
  created_at timestamptz default now()
);

alter table public.tasks enable row level security;

drop policy if exists "Shared access to tasks" on public.tasks;
create policy "Shared access to tasks"
on public.tasks for all
to anon, authenticated
using (true)
with check (true);

alter publication supabase_realtime add table public.tasks;
