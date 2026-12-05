-- Tiến độ học của mỗi người dùng, lưu dạng JSON (cùng cấu trúc ProgressState ở client).
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_progress enable row level security;

create policy "Đọc tiến độ của chính mình" on public.user_progress
  for select using (auth.uid() = user_id);

create policy "Tạo tiến độ của chính mình" on public.user_progress
  for insert with check (auth.uid() = user_id);

create policy "Cập nhật tiến độ của chính mình" on public.user_progress
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Xoá tiến độ của chính mình" on public.user_progress
  for delete using (auth.uid() = user_id);
