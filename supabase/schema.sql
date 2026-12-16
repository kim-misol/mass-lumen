-- 미사 루멘 성경·필사 테이블. Supabase 대시보드의 SQL Editor에서 한 번 실행한다.
-- 다른 앱과 같은 프로젝트를 써도 되도록 이름에 mass_를 붙이고, 지정한 사용자만 읽고 쓰게 한다.

create table if not exists public.mass_owner (
  user_id uuid primary key references auth.users on delete cascade
);

create table if not exists public.mass_verses (
  book text not null,
  chapter int not null check (chapter >= 1),
  verse int not null check (verse between 1 and 999),
  ko text,
  en text,
  written text,          -- 직접 쓴 날짜(YYYY-MM-DD). 가져온 번역본은 비어 있다.
  updated_at timestamptz not null default now(),
  primary key (book, chapter, verse)
);
create index if not exists mass_verses_written on public.mass_verses (written) where written <> '';

create table if not exists public.mass_marks (
  book text not null,
  chapter int not null,
  done boolean not null default false,
  primary key (book, chapter)
);

alter table public.mass_owner enable row level security;
alter table public.mass_verses enable row level security;
alter table public.mass_marks enable row level security;

drop policy if exists mass_owner_self on public.mass_owner;
create policy mass_owner_self on public.mass_owner for select to authenticated using (user_id = auth.uid());

drop policy if exists mass_verses_owner on public.mass_verses;
create policy mass_verses_owner on public.mass_verses for all to authenticated
  using (exists (select 1 from public.mass_owner o where o.user_id = auth.uid()))
  with check (exists (select 1 from public.mass_owner o where o.user_id = auth.uid()));

drop policy if exists mass_marks_owner on public.mass_marks;
create policy mass_marks_owner on public.mass_marks for all to authenticated
  using (exists (select 1 from public.mass_owner o where o.user_id = auth.uid()))
  with check (exists (select 1 from public.mass_owner o where o.user_id = auth.uid()));

-- 마지막 단계: 로그인할 사용자를 만든 뒤, 이메일을 바꿔서 따로 실행한다.
-- insert into public.mass_owner select id from auth.users where email = '내이메일';
