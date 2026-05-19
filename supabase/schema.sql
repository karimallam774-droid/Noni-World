create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'designer' check (role in ('admin','designer')),
  created_at timestamptz default now()
);

create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  full_story text,
  cover text,
  status text default 'idea',
  created_by uuid references auth.users(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.scenes (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.episodes(id) on delete cascade,
  scene_number int not null,
  title text,
  description text,
  emotion text default 'happy',
  prompt text,
  negative_prompt text,
  image_url text,
  status text default 'not_started',
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.episodes(id) on delete cascade,
  name text not null,
  description text,
  locked_reference text,
  notes text,
  created_at timestamptz default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.episodes(id) on delete cascade,
  scene_id uuid references public.scenes(id) on delete set null,
  title text not null,
  assigned_to uuid references auth.users(id),
  status text default 'todo',
  notes text,
  created_at timestamptz default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.episodes(id) on delete cascade,
  title text,
  content text,
  created_at timestamptz default now()
);

create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.episodes(id) on delete set null,
  name text not null,
  type text default 'reference',
  url text not null,
  tag text,
  created_at timestamptz default now()
);

create table if not exists public.master_locks (
  key text primary key,
  content text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;
alter table public.episodes enable row level security;
alter table public.scenes enable row level security;
alter table public.characters enable row level security;
alter table public.tasks enable row level security;
alter table public.conversations enable row level security;
alter table public.sources enable row level security;
alter table public.master_locks enable row level security;

create or replace function public.current_role()
returns text language sql security definer stable as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'designer');
$$;

create policy "read all for authenticated" on public.episodes for select to authenticated using (true);
create policy "admin write episodes" on public.episodes for all to authenticated using (public.current_role()='admin') with check (public.current_role()='admin');

create policy "read scenes" on public.scenes for select to authenticated using (true);
create policy "admin write scenes" on public.scenes for all to authenticated using (public.current_role()='admin') with check (public.current_role()='admin');
create policy "designer update generated images" on public.scenes for update to authenticated using (public.current_role() in ('admin','designer')) with check (public.current_role() in ('admin','designer'));

create policy "read characters" on public.characters for select to authenticated using (true);
create policy "admin write characters" on public.characters for all to authenticated using (public.current_role()='admin') with check (public.current_role()='admin');

create policy "read tasks" on public.tasks for select to authenticated using (true);
create policy "admin write tasks" on public.tasks for all to authenticated using (public.current_role()='admin') with check (public.current_role()='admin');
create policy "designer update tasks" on public.tasks for update to authenticated using (public.current_role() in ('admin','designer')) with check (public.current_role() in ('admin','designer'));

create policy "read conversations" on public.conversations for select to authenticated using (true);
create policy "admin write conversations" on public.conversations for all to authenticated using (public.current_role()='admin') with check (public.current_role()='admin');

create policy "read sources" on public.sources for select to authenticated using (true);
create policy "admin write sources" on public.sources for all to authenticated using (public.current_role()='admin') with check (public.current_role()='admin');

create policy "read locks" on public.master_locks for select to authenticated using (true);
create policy "admin write locks" on public.master_locks for all to authenticated using (public.current_role()='admin') with check (public.current_role()='admin');

insert into public.master_locks(key, content) values
('noni','NONI MASTER CHARACTER LOCK: cyan-blue round character, visible short fine fur, floating emotional orb, exact proportions locked, no redesign.'),
('moka','MOKA MASTER CHARACTER LOCK: small brown-and-white puppy, cyan collar, 60-75 percent of Noni height, no redesign.'),
('house','NONI HOUSE MASTER LOCK: layered cloud house above clouds, rounded pastel forms, warm windows, sign بيت نوني, scale locked.'),
('world','NONI WORLD MASTER LOCK: floating cloud world, pastel 3D, sign عالم نوني, rainbow bridge, waterfall, hot air balloon.'),
('style','VISUAL STYLE MASTER LOCK: child-safe pastel 3D, rounded, warm cinematic light, no scary or harsh elements.')
on conflict (key) do nothing;
