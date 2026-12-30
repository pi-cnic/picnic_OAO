-- ============================================================
-- 恋爱地图 Supabase 迁移（占位）
-- 真实邮箱绝不写入本文件/仓库。请在 Supabase 控制台 SQL Editor 手动执行：
--   insert into public.allowlist(email) values ('<邮箱A>'), ('<邮箱B>');
-- 只允许 allowlist 里的两个邮箱读写。
-- ============================================================

create extension if not exists "pgcrypto";

-- 允许名单（仅两人；RLS 拒绝直读，只经 security definer 函数访问）
create table if not exists public.allowlist (
  email text primary key
);
alter table public.allowlist enable row level security;
drop policy if exists "allowlist_deny" on public.allowlist;
create policy "allowlist_deny" on public.allowlist
  for all using (false);

-- 允许名单判定
create or replace function public.is_allowed()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.allowlist a
    where a.email = (auth.jwt() ->> 'email')
  );
$$;

-- 可选：邮箱 -> 昵称 映射（后续显示 picnic/OAO）
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text,
  created_at timestamptz not null default now()
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  trip_slug text not null,
  storage_path text not null default '',
  caption text not null default '',
  is_cover boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  trip_slug text not null,
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text
);

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  content text not null default '',
  author_nickname text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text
);

create table if not exists public.future_plans (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  destination text,
  note text,
  status text not null default '想去',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text
);

create table if not exists public.drawings (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  png_path text not null default '',
  stroke_json jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text
);

-- RLS：所有数据表只允许 allowlist 邮箱读写
alter table public.profiles enable row level security;
drop policy if exists "profiles_couple" on public.profiles;
create policy "profiles_couple" on public.profiles
  for all using (public.is_allowed()) with check (public.is_allowed());

alter table public.photos enable row level security;
drop policy if exists "photos_couple" on public.photos;
create policy "photos_couple" on public.photos
  for all using (public.is_allowed()) with check (public.is_allowed());

alter table public.notes enable row level security;
drop policy if exists "notes_couple" on public.notes;
create policy "notes_couple" on public.notes
  for all using (public.is_allowed()) with check (public.is_allowed());

alter table public.wishes enable row level security;
drop policy if exists "wishes_couple" on public.wishes;
create policy "wishes_couple" on public.wishes
  for all using (public.is_allowed()) with check (public.is_allowed());

alter table public.future_plans enable row level security;
drop policy if exists "future_plans_couple" on public.future_plans;
create policy "future_plans_couple" on public.future_plans
  for all using (public.is_allowed()) with check (public.is_allowed());

alter table public.drawings enable row level security;
drop policy if exists "drawings_couple" on public.drawings;
create policy "drawings_couple" on public.drawings
  for all using (public.is_allowed()) with check (public.is_allowed());

-- Storage：私有桶
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false), ('drawings', 'drawings', false)
on conflict (id) do nothing;

drop policy if exists "couple_objects" on storage.objects;
create policy "couple_objects" on storage.objects
  for all using (public.is_allowed()) with check (public.is_allowed());

-- Realtime（跨设备同步）
alter table public.photos replica identity full;
alter table public.notes replica identity full;
alter table public.wishes replica identity full;
alter table public.future_plans replica identity full;
alter table public.drawings replica identity full;

do $$
declare t text;
begin
  foreach t in array array['photos','notes','wishes','future_plans','drawings'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;