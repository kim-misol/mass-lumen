# 미사 루멘 (mass-lumen)

성당이 처음인 사람을 위한 미사 안내 + 세례 교리 학습 앱. 개인용. Expo(iOS·Android·웹), TypeScript strict, 자체 서버 없음(성경 본문과 필사는 Supabase에 두고 읽는다).

## 명령
- `npm run typecheck` · `npm run web` · `npm run ios` · `npm run android`
- 패키지 추가는 `npx expo install <이름>` (SDK 버전에 맞춤)

## 구조
- `App.tsx` 하단 탭 5개
- `src/screens/` 화면 · `src/content/` 문구 데이터 · `src/theme.ts` 색 · `src/storage.ts` 설정 저장 · `src/copyStore.ts` 성경·필사 읽고 쓰기(Supabase) · `supabase/schema.sql` 표와 접근 규칙
- 기획: `docs/PRD.md` (기획 질문이 있을 때만 읽기)
- 할 일과 진행 상황: `plan.md` (작업을 마치면 체크 갱신)

## 규칙
- 공식 전례문·성경 본문·기도문 전문을 지어내지 않는다. 그 밖에는 `(샘플)` 문구를 둔다.
- 화면에 문구를 직접 쓰지 말고 `src/content/`에 둔다 (버튼 라벨은 예외).
- 누르는 영역은 44px 이상.

## 작업 방식 (토큰 절약)
- 필요한 파일만 읽는다. `node_modules`, `package-lock.json`은 읽지 않는다.
- 타입 검사는 편집 hook이 자동 실행하므로 매번 따로 돌리지 않는다.
