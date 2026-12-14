# 미사 루멘 (mass-lumen)

성당이 처음인 사람을 위한 미사 안내 + 세례 교리 학습 앱. 개인용. Expo(iOS·Android·웹), TypeScript strict, 서버 없음.

## 명령
- `npm run typecheck` · `npm run web` · `npm run ios` · `npm run android`
- 패키지 추가는 `npx expo install <이름>` (SDK 버전에 맞춤)

## 구조
- `App.tsx` 하단 탭 4개
- `src/screens/` 화면 · `src/content/` 문구 데이터 · `src/theme.ts` 색 · `src/storage.ts` 저장
- 기획: `docs/PRD.md` (기획 질문이 있을 때만 읽기)
- 할 일과 진행 상황: `plan.md` (작업을 마치면 체크 갱신)

## 규칙
- 공식 전례문·성경 본문·기도문 전문을 지어내거나 저장소에 넣지 않는다 (2026-12-15 총무부 불허). 예외는 사용자가 정한 성호경 한 줄. 그 밖에는 `(샘플)` 문구를 두고, 본문은 사용자가 기기에서 입력한다.
- 매일미사 사이트를 수집(스크래핑)하지 않는다. 말씀은 링크로 연다.
- 화면에 문구를 직접 쓰지 말고 `src/content/`에 둔다 (버튼 라벨은 예외).
- 누르는 영역은 44px 이상.

## 작업 방식 (토큰 절약)
- 필요한 파일만 읽는다. `node_modules`, `package-lock.json`은 읽지 않는다.
- 타입 검사는 편집 hook이 자동 실행하므로 매번 따로 돌리지 않는다.
