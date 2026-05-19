
-- ============================================================
-- NONI WORLD SYSTEM v5 — COMPLETE SUPABASE SQL SETUP
-- انسخ الملف بالكامل داخل Supabase SQL Editor ثم اضغط Run
-- ينشئ: الجداول + الصلاحيات + الحسابات + التخزين + RPC Login
-- Demo Login:
--   admin / admin123
--   designer / designer123
-- ============================================================

create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";

-- ----------------------------
-- 1) APP USERS
-- ----------------------------
create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  display_name text not null,
  role text not null check (role in ('admin','designer')),
  password_hash text not null,
  reset_code text,
  reset_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------
-- 2) MASTER LOCKS
-- ----------------------------
create table if not exists public.master_locks (
  id uuid primary key default gen_random_uuid(),
  lock_key text unique not null,
  title text not null,
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------
-- 3) EPISODES
-- ----------------------------
create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  full_story text default '',
  cover_image_url text,
  status text not null default 'idea',
  sort_order int not null default 0,
  created_by uuid references public.app_users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------
-- 4) CHARACTERS
-- ----------------------------
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.episodes(id) on delete cascade,
  name text not null,
  description text default '',
  lock_rules text default '',
  reference_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------
-- 5) SCENES
-- ----------------------------
create table if not exists public.scenes (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.episodes(id) on delete cascade,
  scene_number int not null default 1,
  title text not null,
  description text default '',
  emotion text default 'happy',
  orb_color text default 'golden yellow',
  prompt text default '',
  negative_prompt text default '',
  image_url text,
  image_prompt_used text,
  status text not null default 'not_started',
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------
-- 6) PROMPTS
-- ----------------------------
create table if not exists public.prompts (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.episodes(id) on delete cascade,
  scene_id uuid references public.scenes(id) on delete cascade,
  prompt_type text not null default 'image',
  title text not null,
  content text not null default '',
  negative_prompt text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------
-- 7) TASKS
-- ----------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.episodes(id) on delete cascade,
  scene_id uuid references public.scenes(id) on delete set null,
  title text not null,
  description text default '',
  assigned_to text default '',
  status text not null default 'todo',
  priority text not null default 'medium',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------
-- 8) CONVERSATIONS
-- ----------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.episodes(id) on delete cascade,
  title text not null,
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------
-- 9) SOURCES / REFERENCES
-- ----------------------------
create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.episodes(id) on delete set null,
  title text not null,
  source_type text not null default 'reference',
  category text default 'general',
  file_url text,
  file_name text,
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------
-- 10) GENERATED IMAGES LOG
-- ----------------------------
create table if not exists public.generated_images (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.episodes(id) on delete cascade,
  scene_id uuid references public.scenes(id) on delete cascade,
  image_url text not null,
  prompt_used text not null,
  provider text not null default 'gemini',
  approved boolean default false,
  created_at timestamptz not null default now()
);

-- ----------------------------
-- 11) UPDATED_AT TRIGGER
-- ----------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_app_users_updated_at on public.app_users;
create trigger trg_app_users_updated_at before update on public.app_users for each row execute procedure public.set_updated_at();

drop trigger if exists trg_master_locks_updated_at on public.master_locks;
create trigger trg_master_locks_updated_at before update on public.master_locks for each row execute procedure public.set_updated_at();

drop trigger if exists trg_episodes_updated_at on public.episodes;
create trigger trg_episodes_updated_at before update on public.episodes for each row execute procedure public.set_updated_at();

drop trigger if exists trg_characters_updated_at on public.characters;
create trigger trg_characters_updated_at before update on public.characters for each row execute procedure public.set_updated_at();

drop trigger if exists trg_scenes_updated_at on public.scenes;
create trigger trg_scenes_updated_at before update on public.scenes for each row execute procedure public.set_updated_at();

drop trigger if exists trg_prompts_updated_at on public.prompts;
create trigger trg_prompts_updated_at before update on public.prompts for each row execute procedure public.set_updated_at();

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at before update on public.tasks for each row execute procedure public.set_updated_at();

drop trigger if exists trg_conversations_updated_at on public.conversations;
create trigger trg_conversations_updated_at before update on public.conversations for each row execute procedure public.set_updated_at();

drop trigger if exists trg_sources_updated_at on public.sources;
create trigger trg_sources_updated_at before update on public.sources for each row execute procedure public.set_updated_at();

-- ----------------------------
-- 12) LOGIN / PASSWORD RPC
-- ----------------------------
create or replace function public.app_login(p_username text, p_password text)
returns table(id uuid, username text, display_name text, role text)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select u.id, u.username, u.display_name, u.role
  from public.app_users u
  where lower(u.username) = lower(trim(p_username))
    and u.password_hash = crypt(p_password, u.password_hash)
  limit 1;
end;
$$;

create or replace function public.app_change_password(p_username text, p_old_password text, p_new_password text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare ok boolean;
begin
  select exists(
    select 1 from public.app_users u
    where lower(u.username)=lower(trim(p_username))
    and u.password_hash = crypt(p_old_password, u.password_hash)
  ) into ok;

  if ok then
    update public.app_users
    set password_hash = crypt(p_new_password, gen_salt('bf'))
    where lower(username)=lower(trim(p_username));
    return true;
  end if;

  return false;
end;
$$;

create or replace function public.app_set_reset_code(p_username text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare code text;
begin
  code := lpad((floor(random()*1000000))::int::text, 6, '0');
  update public.app_users
  set reset_code = code,
      reset_expires_at = now() + interval '15 minutes'
  where lower(username)=lower(trim(p_username));

  -- Demo mode: returns code directly. In production send by email/SMS.
  return code;
end;
$$;

create or replace function public.app_reset_password(p_username text, p_code text, p_new_password text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.app_users
  set password_hash = crypt(p_new_password, gen_salt('bf')),
      reset_code = null,
      reset_expires_at = null
  where lower(username)=lower(trim(p_username))
    and reset_code = p_code
    and reset_expires_at > now();

  return found;
end;
$$;

-- ----------------------------
-- 13) STORAGE BUCKETS
-- ----------------------------
insert into storage.buckets (id, name, public)
values 
  ('noni-generated', 'noni-generated', true),
  ('noni-sources', 'noni-sources', true)
on conflict (id) do nothing;

-- ----------------------------
-- 14) RLS
-- ملاحظة: لأن النظام Username/Password Custom وليس Supabase Auth JWT،
-- هذه السياسات تسمح للواجهة بالعمل عبر anon key.
-- للإنتاج الكامل: اربطها بـ Supabase Auth أو Edge Functions Security.
-- ----------------------------
alter table public.app_users enable row level security;
alter table public.master_locks enable row level security;
alter table public.episodes enable row level security;
alter table public.characters enable row level security;
alter table public.scenes enable row level security;
alter table public.prompts enable row level security;
alter table public.tasks enable row level security;
alter table public.conversations enable row level security;
alter table public.sources enable row level security;
alter table public.generated_images enable row level security;

drop policy if exists "app_users_rpc_only_read" on public.app_users;
create policy "app_users_rpc_only_read" on public.app_users for select using (false);

do $$
declare t text;
begin
  foreach t in array array['master_locks','episodes','characters','scenes','prompts','tasks','conversations','sources','generated_images']
  loop
    execute format('drop policy if exists "noni_public_select_%s" on public.%I', t, t);
    execute format('drop policy if exists "noni_public_insert_%s" on public.%I', t, t);
    execute format('drop policy if exists "noni_public_update_%s" on public.%I', t, t);
    execute format('drop policy if exists "noni_public_delete_%s" on public.%I', t, t);
    execute format('create policy "noni_public_select_%s" on public.%I for select using (true)', t, t);
    execute format('create policy "noni_public_insert_%s" on public.%I for insert with check (true)', t, t);
    execute format('create policy "noni_public_update_%s" on public.%I for update using (true) with check (true)', t, t);
    execute format('create policy "noni_public_delete_%s" on public.%I for delete using (true)', t, t);
  end loop;
end $$;

drop policy if exists "public read generated bucket" on storage.objects;
create policy "public read generated bucket" on storage.objects
for select using (bucket_id in ('noni-generated','noni-sources'));

drop policy if exists "public upload generated bucket" on storage.objects;
create policy "public upload generated bucket" on storage.objects
for insert with check (bucket_id in ('noni-generated','noni-sources'));

drop policy if exists "public update generated bucket" on storage.objects;
create policy "public update generated bucket" on storage.objects
for update using (bucket_id in ('noni-generated','noni-sources'));

drop policy if exists "public delete generated bucket" on storage.objects;
create policy "public delete generated bucket" on storage.objects
for delete using (bucket_id in ('noni-generated','noni-sources'));

-- ----------------------------
-- 15) SEED USERS
-- ----------------------------
insert into public.app_users (username, display_name, role, password_hash)
values
  ('admin', 'Noni Admin', 'admin', crypt('admin123', gen_salt('bf'))),
  ('designer', 'Noni Designer', 'designer', crypt('designer123', gen_salt('bf')))
on conflict (username) do update set
  display_name = excluded.display_name,
  role = excluded.role;

-- ----------------------------
-- 16) SEED MASTER LOCKS
-- ----------------------------
insert into public.master_locks(lock_key, title, content) values
('NONI_MASTER_CHARACTER_LOCK','Noni Master Character Lock', jsonb_build_object(
  'identity','Noni is a cyan-blue round fantasy child-friendly character.',
  'body','Round one-piece body/head silhouette, short arms, short legs, large glossy black eyes.',
  'fur','Very short fine fur, visible soft texture, not smooth plastic, not long fluffy fur.',
  'scale','Noni is larger than Moka, smaller than house door/windows/furniture.',
  'orb','Small floating glowing orb above the head, never touching the head, color changes by emotion.',
  'never_change', jsonb_build_array('shape','cyan-blue color','proportions','short fine fur','friendly face','orb position')
)),
('MOKA_MASTER_CHARACTER_LOCK','Moka Master Character Lock', jsonb_build_object(
  'identity','Moka is a small brown-and-white puppy.',
  'scale','Moka is smaller than Noni.',
  'collar','Cyan collar and small tag matching Noni world identity.',
  'never_change', jsonb_build_array('puppy proportions','brown and white colors','cyan collar','size smaller than Noni')
)),
('NONI_HOUSE_MASTER_LOCK','Noni House Master Lock', jsonb_build_object(
  'identity','Cozy rounded fantasy house above the clouds.',
  'details',jsonb_build_array('round door','rounded windows','soft curved roof','warm interior glow','small garden/path','cloud base'),
  'style','Premium 3D animated child-friendly design, pastel colors, soft lighting.'
)),
('NONI_WORLD_MASTER_LOCK','Noni World Master Lock', jsonb_build_object(
  'world','A magical city above clouds with floating islands, soft bridges, rounded homes, pastel sky, safe happy mood.',
  'rules',jsonb_build_array('always above clouds','no realistic cars','no dark horror look','no unrelated friends unless requested','keep child-safe mood')
)),
('ORB_EMOTION_COLOR_RULES','Orb Emotion Color Rules', jsonb_build_object(
  'happy','golden yellow',
  'excited','orange',
  'thinking','light blue',
  'sad','deep blue',
  'scared','purple',
  'danger','red',
  'surprised','bright white',
  'sleepy','soft blue',
  'curious','turquoise',
  'proud','strong gold',
  'confused','pink violet'
))
on conflict (lock_key) do update set
  title = excluded.title,
  content = excluded.content;

-- ----------------------------
-- 17) SEED FIRST EPISODE
-- ----------------------------
insert into public.episodes(title, description, full_story, status, sort_order)
values (
  'حلقة تجريبية — فقاعة نوني',
  'حلقة اختبارية لإدارة عالم نوني وتوليد المشاهد.',
  'نوني وموكا يكتشفان فقاعة مضيئة أمام بيت نوني فوق السحاب، ويحاولان فهم سبب ظهورها بطريقة لطيفة ومناسبة للأطفال.',
  'idea',
  1
)
on conflict do nothing;

-- Done
select 'NONI WORLD SQL SETUP DONE — Login: admin/admin123 or designer/designer123' as status;
