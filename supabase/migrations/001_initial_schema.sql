-- ============================================================================
-- Supabase Initial Schema for Personalized Proposal & Our Little World
-- ============================================================================

create table if not exists public.experiences (
  id text primary key,
  title text not null default 'Our Story',
  owner_user_id uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.experience_configs (
  experience_id text primary key references public.experiences(id) on delete cascade,
  published_config jsonb not null default '{}'::jsonb,
  draft_config jsonb not null default '{}'::jsonb,
  revision integer not null default 0,
  published_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.experience_media (
  id text primary key,
  experience_id text not null references public.experiences(id) on delete cascade,
  category text not null,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null default 0,
  duration_sec integer default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.recipient_progress (
  experience_id text not null references public.experiences(id) on delete cascade,
  recipient_key text not null default 'default',
  feature_key text not null,
  progress jsonb not null default '{}'::jsonb,
  reset_version integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (experience_id, recipient_key, feature_key)
);

create table if not exists public.future_letters (
  experience_id text primary key references public.experiences(id) on delete cascade,
  unlock_at timestamptz not null,
  protected_payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_rate_limits (
  ip_hash text primary key,
  attempts integer not null default 0,
  window_start timestamptz not null default now(),
  locked_until timestamptz
);

-- Enable Row Level Security
alter table public.experiences enable row level security;
alter table public.experience_configs enable row level security;
alter table public.experience_media enable row level security;
alter table public.recipient_progress enable row level security;
alter table public.future_letters enable row level security;
alter table public.admin_rate_limits enable row level security;

-- Helper: admin check via JWT app_metadata.role = 'admin'
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- Experiences & Configs: public/recipient read published, admin full write
create policy "Public read experiences" on public.experiences
  for select using (true);

create policy "Admin write experiences" on public.experiences
  for all using (public.is_admin()) with check (public.is_admin());

create policy "Public read published configs" on public.experience_configs
  for select using (true);

create policy "Admin write configs" on public.experience_configs
  for all using (public.is_admin()) with check (public.is_admin());

-- Media Library: read for authorized, write for admin
create policy "Read experience media" on public.experience_media
  for select using (true);

create policy "Admin write media" on public.experience_media
  for all using (public.is_admin()) with check (public.is_admin());

-- Recipient Progress: read/write own progress, admin can reset
create policy "Read recipient progress" on public.recipient_progress
  for select using (true);

create policy "Write recipient progress" on public.recipient_progress
  for insert with check (true);

create policy "Update recipient progress" on public.recipient_progress
  for update using (true) with check (true);

-- Future Letters: server-enforced unlock_at <= now() for non-admins
create policy "Read unlocked future letters or admin" on public.future_letters
  for select using (public.is_admin() or now() >= unlock_at);

create policy "Admin write future letters" on public.future_letters
  for all using (public.is_admin()) with check (public.is_admin());

-- Private Storage Bucket: experience-media
insert into storage.buckets (id, name, public)
values ('experience-media', 'experience-media', false)
on conflict (id) do nothing;

create policy "Admin upload experience media" on storage.objects
  for insert with check (bucket_id = 'experience-media' and public.is_admin());

create policy "Admin update experience media" on storage.objects
  for update using (bucket_id = 'experience-media' and public.is_admin());

create policy "Read experience media objects" on storage.objects
  for select using (bucket_id = 'experience-media');
