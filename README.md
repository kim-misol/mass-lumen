# 미사 루멘 · Mass Lumen

> 미사를 밝혀주는 빛 — 성당이 처음인 사람도 앱만 보고 미사를 따라갈 수 있게.

## 기능
- 미사 따라가기: 순서, 자세, 내 응답, 이유. 주일/평일, 연습 모드, 보던 위치 저장
- 기도문 목록, 세례 교리 학습(요약·퀴즈), 글자 크기
- 성경 필사: 읽은 구절을 직접 써서 기기에 저장하고 책·장 차례로 다시 읽기, 백업
- 구절을 누르면 한글↔영어(WEBC), 길게 누르면 고치기. 본문과 필사는 Supabase에 저장

## 실행
```bash
npm install
npm run web
```

## 필사(Supabase) 설정
본문은 저장소에 없고 각자의 Supabase에 넣습니다.

1. Supabase 대시보드 SQL Editor에서 `supabase/schema.sql` 실행
2. Authentication → Users → Add user로 내 계정 만들기
3. SQL Editor에서 `insert into public.mass_owner select id from auth.users where email = '내이메일';` 실행
4. Table Editor → `mass_verses` → Import data from CSV로 본문 올리기 (열: book, chapter, verse, ko, en, written)
5. `env.example`을 `.env`로 복사해 Project URL과 anon(publishable) 키를 채운 뒤 다시 빌드·배포

## 콘텐츠 안내
저장소의 전례 문구는 모두 `(샘플)`이며 실제 전례문이 아닙니다. 전례문의 저작권은 한국천주교주교회의에 있고,
사용하려면 승인이 필요합니다. 교리 설명은 학습용 요약이며 본당의 예비신자 교리를 대신하지 않습니다.

## 웹에서 바로 쓰기
https://kim-misol.github.io/mass-lumen/ (설치 없이 열려요. 전례 문구는 공식 전례문과 대조하지 않았어요.)
