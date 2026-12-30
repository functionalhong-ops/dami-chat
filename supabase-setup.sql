-- 담이랑 채팅 Supabase 1회 설정
-- Supabase 대시보드 > SQL Editor에 이 파일 내용을 붙여넣고 Run 하면 끝.
-- (운동 루틴과 같은 프로젝트 bplxpdwdcuwqhnlaveda 에 실행)

-- 1) 메시지 테이블
create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  sender text not null check (sender in ('junhyeok', 'dami')),
  kind text not null check (kind in ('text', 'photo', 'video')),
  body text,
  media_path text,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  deleted_at timestamptz
);

alter table public.chat_messages enable row level security;

-- 두 사람 계정만 읽고 쓸 수 있다
drop policy if exists "chat two people select" on public.chat_messages;
create policy "chat two people select" on public.chat_messages
  for select to authenticated
  using ((auth.jwt() ->> 'email') in ('junhyeok@dami-chat.app', 'dami@dami-chat.app'));

drop policy if exists "chat two people insert" on public.chat_messages;
create policy "chat two people insert" on public.chat_messages
  for insert to authenticated
  with check (
    (auth.jwt() ->> 'email') in ('junhyeok@dami-chat.app', 'dami@dami-chat.app')
    and sender = split_part(auth.jwt() ->> 'email', '@', 1)
  );

drop policy if exists "chat two people update" on public.chat_messages;
create policy "chat two people update" on public.chat_messages
  for update to authenticated
  using ((auth.jwt() ->> 'email') in ('junhyeok@dami-chat.app', 'dami@dami-chat.app'))
  with check ((auth.jwt() ->> 'email') in ('junhyeok@dami-chat.app', 'dami@dami-chat.app'));

-- 2) 실시간 구독 켜기
do $$
begin
  alter publication supabase_realtime add table public.chat_messages;
exception when duplicate_object then null;
end $$;

-- 3) 사진·동영상 버킷 (비공개, 서명 URL로만 열람)
insert into storage.buckets (id, name, public)
values ('chat-media', 'chat-media', false)
on conflict (id) do nothing;

drop policy if exists "chat media select" on storage.objects;
create policy "chat media select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-media'
    and (auth.jwt() ->> 'email') in ('junhyeok@dami-chat.app', 'dami@dami-chat.app')
  );

drop policy if exists "chat media insert" on storage.objects;
create policy "chat media insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-media'
    and (auth.jwt() ->> 'email') in ('junhyeok@dami-chat.app', 'dami@dami-chat.app')
  );
