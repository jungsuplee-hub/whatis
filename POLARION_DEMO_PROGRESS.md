# Polarion 2612 데모 — 진행 기록 (resume log)

> 이 파일은 작업이 중간에 끊겨도 다음 세션에서 그대로 이어가기 위한 기록이다.
> **새 세션 시작 시: 이 파일을 먼저 읽고 "다음 할 일(NEXT)"부터 이어서 진행한다.**

## 목표 (현재 작업)
사용자(Siemens 직원, 고객 데모용) 요청:
"로그인부터 모든 버튼·기능·UI를 실제 Polarion 2612와 동일하게. 실제인지 데모인지 헷갈릴 정도로."
사용자가 고른 초점 (2026-12-09):
1. **전 영역 UI 일괄 보강** — 헤더/내비/툴바/우클릭 메뉴/아이콘/간격 등 모든 화면 디테일.
2. **실제 스크린샷 기준 1:1** — 사용자가 실제 Polarion 2612 캡처를 주면 픽셀 단위로 맞춘다. (아직 캡처 미수령)

## 환경 / 배포 방법 (중요)
- 라이브: https://jungsuplee-hub.github.io/whatis/#siemens/polarion-demo
- GitHub repo: `jungsuplee-hub/whatis` (GitHub Pages, repo 루트에서 서빙)
- 작업 위치: 원격 서버 `jungsuppc` (user `ljs1092`), 경로 `~/whatis`, 접근은 `cokacremote` MCP 툴.
- Node: nvm v24.20.0. Playwright: `~/hogangnono-automation/node_modules/playwright` (createRequire로 로드).
- 빌드: `cd ~/whatis && npm run build`  → `tsc -b && vite build && node scripts/sync-pages.mjs`
  (sync-pages가 dist/assets + index.html 을 repo 루트로 복사. **strict TS**: noUnusedLocals/Parameters.)
- CI: "Verify WHATIS static site" 가 빌드 산출물 일치 검사(`git diff --exit-code -- index.html assets/ favicon.svg`). 그래서 **반드시 재빌드 후 src + index.html + assets 를 함께 커밋**.
- 미리보기 검증: `npx vite preview --port <p> --strictPort` + Playwright 헤드리스. (포트 겹치지 않게)
- 배포 커밋 순서:
  1) `npm run build`
  2) `git add -A src index.html assets favicon.svg`
  3) `git commit` (메시지 끝에 Co-Authored-By / Claude-Session 유지)
  4) `git push origin main`
  5) 라이브에서 새 `assets/PolarionUserDemo-*.js` 해시 반영 확인 + Actions success 확인.
- 절대 건드리지 말 것: 원격 홈의 비밀파일 `pat.txt`, `hatoken.txt` 등.

## 코드 구조 (데모)
- 진입: `src/PolarionUserDemo.tsx` → `<StoreProvider onExit><Shell/></StoreProvider>`
- `src/polarion-demo/`:
  - `model.ts` 타입·enum·LINK_ROLES·워크플로우·쿼리엔진(runQuery)
  - `seed.ts` 샘플 데이터(Drive Pilot/platform/bms/evcharger, 사용자 8명, ME=amorgan)
  - `ops.ts` 뮤테이션  · `store.tsx` 컨텍스트/라우팅/로그인게이트  · `ui.tsx` 공통 UI + 아이콘세트 `I`
  - `Shell.tsx` 헤더/내비/브레드크럼/Create/검색/유저메뉴/라우터
  - `WorkItems.tsx` `WorkItemForm.tsx` `Documents.tsx` `Testing.tsx` `Planning.tsx` `Reports.tsx` `Config.tsx` `Admin.tsx` `Copilot.tsx`
  - `Login.tsx` 로그인 화면  · `polarion-demo.css` 전체 스타일(클래스 접두사 `pd-`)

## 디자인 토큰 (Siemens iX, polarion_Chrome.css 기준)
- 헤더/내비 바탕 `#23233c`, 선택 `#464660`, hover `#333353`, 잉크 `#000028`
- primary `#007993`, 선택/hover 연한 `#d1fff2`, 행 hover `#ebf7f8`, 패널/표 헤더 `#f3f3f0`
- Create 버튼 `#ccf5f5`/`#00cccc`, 다이얼로그 캡션 `#23233c` 48px, 사이드패널 헤더 42px

## 완료됨 (DONE)
- [x] 2612 데모 전면 재구성(실제 템플릿 타입/상태/링크롤/워크플로우, 자동차 Drive Pilot). commit 654267a
- [x] 이전 2606 데모 삭제 + 백업: git tag `backup/polarion-demo-2606`, `~/backups/whatis-polarion-demo-2606-*`
- [x] 실제 제품형 로그인 화면(세션 게이트, 샘플멤버 1클릭, Log Out). commit 1eb5e6c

## 전 영역 UI 일괄 보강 — 체크리스트 (status: TODO/DOING/DONE)
- [ ] 헤더바: 로고/프로젝트 셀렉터/글로벌 툴바/검색/유저메뉴 정렬·높이·색
- [ ] 좌측 내비 트리: 아이콘·그룹핑·들여쓰기·hover/선택·접기
- [ ] 브레드크럼
- [ ] 뷰별 상단 툴바(버튼/구분선/아이콘)
- [ ] 테이블: 헤더/행 hover·선택/상태 pill/타입 아이콘/그리드라인/인라인편집
- [ ] 버튼류: primary/secondary/아이콘/툴바 버튼 일관화
- [ ] 우클릭 컨텍스트 메뉴
- [ ] 다이얼로그 크롬: 캡션바/버튼/푸터
- [ ] 사이드패널 헤더 높이·색
- [ ] 아이콘 세트(16px 라인) 정합성
- [ ] 간격/패딩 토큰 통일
- [ ] 툴팁(title)
- [x] 로그인 화면

## 실제 스크린샷 기준 1:1 — 대기 중
- 사용자에게 실제 Polarion 2612 화면 캡처 요청함(가장 중요한 화면부터). 수령 시 화면별로 픽셀 정합.
- 수령한 캡처/대응 화면 기록:
  - (없음)

## NEXT (다음 할 일)
1. (스크린샷 수령 전) 좌측 내비 트리 + 헤더 툴바 정합부터 보강.
2. 스크린샷 수령 시 해당 화면 1:1 정합을 최우선으로.

## 커밋 로그 메모
- 654267a 데모 전면 재구성
- 1eb5e6c 로그인 화면 추가
