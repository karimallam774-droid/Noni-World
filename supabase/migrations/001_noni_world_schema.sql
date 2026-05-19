create table if not exists noni_profiles (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  password_hash text,
  role text not null check (role in ('admin','designer')),
  display_name text,
  created_at timestamptz default now()
);
create table if not exists noni_episodes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  full_story text,
  status text default 'فكرة',
  cover_image_url text,
  created_at timestamptz default now()
);
create table if not exists noni_scenes (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references noni_episodes(id) on delete cascade,
  scene_number int,
  title text,
  emotion text,
  description text,
  prompt text,
  negative_prompt text,
  image_url text,
  status text default 'لم يبدأ',
  notes text,
  created_at timestamptz default now()
);
create table if not exists noni_sources (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references noni_episodes(id) on delete set null,
  file_name text,
  file_url text,
  source_type text,
  created_at timestamptz default now()
);
create table if not exists noni_tasks (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references noni_episodes(id) on delete cascade,
  scene_id uuid references noni_scenes(id) on delete cascade,
  title text,
  status text default 'لم يبدأ',
  notes text,
  created_at timestamptz default now()
);
alter table noni_profiles enable row level security;
alter table noni_episodes enable row level security;
alter table noni_scenes enable row level security;
alter table noni_sources enable row level security;
alter table noni_tasks enable row level security;
create policy if not exists "anon read episodes" on noni_episodes for select using (true);
create policy if not exists "anon read scenes" on noni_scenes for select using (true);
create policy if not exists "anon read sources" on noni_sources for select using (true);
create policy if not exists "anon read tasks" on noni_tasks for select using (true);
