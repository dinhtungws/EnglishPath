-- ============================================================================
-- EnglishPath — Supabase Postgres & Storage Schema (Production / Vercel Free)
-- Cách chạy: mở Supabase Dashboard -> SQL Editor -> New query -> dán toàn bộ -> Run
-- ============================================================================

-- 1. Tài khoản người dùng (đồng bộ từ Google OAuth + tên/avatar tuỳ chỉnh)
create table if not exists public.users (
  id text primary key,
  email text not null unique,
  name text not null,
  image text,
  google_image text,
  custom_name boolean not null default false,
  custom_image boolean not null default false,
  role text not null default 'user' check (role in ('user', 'admin')),
  disabled boolean not null default false,
  public_profile boolean not null default true,
  created_at timestamptz not null default now(),
  last_login_at timestamptz not null default now()
);

create index if not exists idx_users_last_login on public.users (last_login_at desc);

-- 2. Tiến độ học tập (XP, streak, heatmap, thẻ SRS, bài đã xong, điểm ngữ pháp)
create table if not exists public.user_progress (
  user_id text primary key references public.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 3. Nghĩa tiếng Việt cho từ điển do Admin chỉnh sửa / bổ sung
create table if not exists public.dictionary_overrides (
  key text primary key,
  vi text not null,
  updated_at timestamptz not null default now()
);

-- 4. Điểm Ranking PvP (Elo) của từng người dùng
create table if not exists public.pvp_stats (
  user_id text primary key references public.users(id) on delete cascade,
  rating integer not null default 1000,
  best_rating integer not null default 1000,
  wins integer not null default 0,
  losses integer not null default 0,
  draws integer not null default 0,
  win_streak integer not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists idx_pvp_stats_rating on public.pvp_stats (rating desc);

-- 5. Lịch sử trận PvP (khóa chính match_id đảm bảo KHÔNG BAO GIỜ cộng trùng Elo)
create table if not exists public.pvp_history (
  match_id text primary key,
  level text not null,
  player_a_id text not null,
  player_b_id text not null,
  winner_id text,
  end_reason text not null,
  delta_a integer not null,
  delta_b integer not null,
  finished_at timestamptz not null default now()
);

create index if not exists idx_pvp_history_finished on public.pvp_history (finished_at desc);

-- 6. Hàng chờ ghép trận PvP ngẫu nhiên (dùng chung giữa mọi serverless instance)
create table if not exists public.pvp_queue (
  user_id text primary key references public.users(id) on delete cascade,
  level text not null,
  rating integer not null default 1000,
  hero_id text not null default 'knight',
  name text not null,
  image text,
  joined_at timestamptz not null default now()
);

create index if not exists idx_pvp_queue_level on public.pvp_queue (level, rating);

-- 7. Trận đấu PvP 1v1 (có cột version để khóa lạc quan, tránh ghi đè khi 2 người bấm cùng lúc)
create table if not exists public.pvp_matches (
  id text primary key,
  room_code text unique,
  level text not null,
  status text not null check (status in ('waiting', 'countdown', 'active', 'finished')),
  player_a_id text not null,
  player_b_id text,
  state jsonb not null,
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_pvp_matches_players on public.pvp_matches (status, player_a_id, player_b_id);
create index if not exists idx_pvp_matches_updated on public.pvp_matches (updated_at desc);

-- ============================================================================
-- BẢO MẬT (Row Level Security): khóa hoàn toàn truy cập trực tiếp từ trình duyệt.
-- Chỉ Next.js server dùng SUPABASE_SERVICE_ROLE_KEY mới được đọc/ghi các bảng này.
-- ============================================================================
alter table public.users enable row level security;
alter table public.user_progress enable row level security;
alter table public.dictionary_overrides enable row level security;
alter table public.pvp_stats enable row level security;
alter table public.pvp_history enable row level security;
alter table public.pvp_queue enable row level security;
alter table public.pvp_matches enable row level security;

-- Cấp quyền đọc/ghi bảng trong schema public cho riêng service_role (giữ khóa tuyệt đối với anon/authenticated)
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- ============================================================================
-- STORAGE BUCKET cho ảnh Avatar tải lên (public read, server-only write)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  1572864,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read avatars" on storage.objects;
create policy "Public read avatars"
on storage.objects for select
using (bucket_id = 'avatars');
