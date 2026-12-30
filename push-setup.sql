-- 담이랑 채팅 푸시알림 구독 테이블
-- Supabase 대시보드 > SQL Editor에 붙여넣고 Run (1회)

create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  slot text not null check (slot in ('junhyeok', 'dami')),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

-- 자기 구독만 등록/조회/삭제할 수 있다 (발송은 Edge Function이 service role로 읽음)
drop policy if exists "push own select" on public.push_subscriptions;
create policy "push own select" on public.push_subscriptions
  for select to authenticated
  using (slot = split_part(auth.jwt() ->> 'email', '@', 1));

drop policy if exists "push own insert" on public.push_subscriptions;
create policy "push own insert" on public.push_subscriptions
  for insert to authenticated
  with check (slot = split_part(auth.jwt() ->> 'email', '@', 1));

drop policy if exists "push own update" on public.push_subscriptions;
create policy "push own update" on public.push_subscriptions
  for update to authenticated
  using (slot = split_part(auth.jwt() ->> 'email', '@', 1))
  with check (slot = split_part(auth.jwt() ->> 'email', '@', 1));

drop policy if exists "push own delete" on public.push_subscriptions;
create policy "push own delete" on public.push_subscriptions
  for delete to authenticated
  using (slot = split_part(auth.jwt() ->> 'email', '@', 1));
