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
- [x] 헤더바: Pn 로고(repo_logo.png), 프로젝트 영역(프로젝트 색, V-model 아이콘), 브레드크럼(경로 ▸ 아이콘 제목), CREATE..., SIEMENS 로고 — 실측 일치
- [x] 좌측 내비: ⚙▾/☆/(Copilot)/◂, 검색창, 아바타+My Polarion, 토픽(Home·Dashboard·Requirements·Design·Risks·Planning·Development·Testing·Maintenance), 구분선, Work Items, Documents & Pages, Expand(그 외) — 실제 아이콘 경로 DOM으로 확인해 일치
- [x] 톱니 패널(Logout/My Account/Manage Shortcuts/Administration/Help/View/Language + 하단 링크, 데모용 Switch User·Reset·Exit)
- [x] Create New... 대화상자(3열)
- [x] 글꼴 스택 전체 교체("Segoe UI", Selawik, "Open Sans", Arial)
- [x] 타입/상태/심각도/우선순위/결과 아이콘 = 실제 템플릿 아이콘 (assets.ts: typeIcon/enumIcon)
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

## 실제 스크린샷 기준 1:1 — 진행 중 (실서버 확보)
- 사용자가 실제 Polarion 2612 서버 제공 (2026-12-09): http://ec2-3-39-226-220.ap-northeast-2.compute.amazonaws.com/polarion
  계정 admin / admin (사용자: "데이터 없음, 공개돼도 됨"). 프로젝트 `HSLEE_TEST` (V-Model 데모 템플릿 문서 포함).
  **서버 설정은 변경하지 말고 보기만 할 것.**
- 캡처 방법: 원격에서 Playwright → `/tmp/pol/capture.mjs` (로그인 세션 `/tmp/pol/state.json`, 결과 `/tmp/pol/shots/*.jpg|json`).
  각 json = 화면 좌표별 elementFromPoint 계산 스타일(폰트/색/크기).
  로컬로 가져올 때: 파일을 묶어(tgz) download_file 1MB 청크 → 결과가 크면 로컬 `/tmp/claude-tool-results/...txt`(JSON)로 저장됨 → python으로 base64 디코드. (작은 파일은 인라인으로 와서 비효율 → 항상 묶어서)
- 실제 화면에서 확인한 차이(첫 캡처 기준):
  - 상단 바 높이 ~48px, 배경 #23233c 계열. 좌측 끝 "Pn" 정사각 로고, 그 오른쪽 **청록색 프로젝트 영역**(V 아이콘 + 프로젝트명 ▾, 폭≈사이드바 폭 246px).
    그 다음 흰색 굵은 브레드크럼 "Requirements ▶ [아이콘] Index", **CREATE…** 버튼(연청록 배경·테두리), 우측 끝 **SIEMENS** 흰 워드마크.
  - 사이드바 폭 ≈246px, 배경 #23233c. 맨 위 줄: 톱니▾, 별(즐겨찾기), 오른쪽 ◀(접기). 그 아래 흰 검색창 "Search".
    사용자 블록(회색 사각 아바타 + "System Administrator" / 굵게 "My Polarion").
    내비 항목은 **큰 라인 아이콘(~26px) + 14px 글자**: Home, Dashboard, Requirements, Design, Risks, Planning, Development, Testing, Maintenance
    (= V-Model 템플릿의 토픽), 구분선, Work Items, Documents & Pages(스페이스 트리: Default Space, Design, Development, Maintenance, Planning, Reports, Requirements…).
    선택 항목은 약간 밝은 배경(#464660 계열). 펼침 삼각형은 아이콘 왼쪽 바깥.
  - 문서 목록: 회색 툴바 버튼(+ New, ⚙▾, Reuse Documents, Branch Documents, Combine/Append Documents, Move/Rename Document, Delete, Export▾),
    표 헤더(Title, Name (ID), Revision, Author, Created, Updated By, Updated, Space Owner), 체크박스 열, 제목은 청록 링크+문서 아이콘, 하단 "8 items found".

## 실서버에서 확보한 자료 (원격 /tmp/pol — 재부팅 시 사라질 수 있음, 필요하면 capture*.mjs 재실행)
- `/tmp/pol/shots*/` 실제 화면 캡처(로그인, 홈, Work Items 표+하단 상세, WI 폼, LiveDoc, 문서목록, Create New 대화상자, 관리자, 톱니 메뉴 등)
- `/tmp/pol/img/` 실제 아이콘 419+개 (ria/images/topicIcons, icons/default/enums, actions, dle, sidebars, portal, logos …)
- `/tmp/pol/xml/*.xml`, `/tmp/pol/enums.json` 실제 V-Model 템플릿 열거형(상태/심각도/우선순위/결과/해결/타입 + 색 + iconURL)
  · 타입 아이콘: sysreq=type_purple_spec.png, systc=type_purple_testcase.png, swreq=type_blue_spec.png, swtc=type_blue_testcase.png,
    risk=type_risk.gif, release=type_work_package.png, workpackage=type_userstory.gif, task=type_task.gif, CR=type_changerequest.gif,
    issue=type_bug.gif, testcase=type_test.gif, unittestcase=type_unit_testcase.png  (실제엔 Release 타입도 있음)
  · req 상태: draft=req_status_draft, reviewed=req_status_reviewed, approved=req_status_approved, rejected=req_status_rejected
  · 일반 상태(status-enum): open=status_open, inprogress=build_WAITING.png, reopened=req_status_changes_needed, done=req_status_approved, verified=req_status_verified, rejected=req_status_rejected
  · 테스트케이스 상태: draft/active(req_status_reviewed)/inactive(testcase_failed)
  · 요구사항 severity: must_have=severity_blocker, should_have=severity_major, nice_to_have=severity_minor, will_not_have=severity_trivial
  · priority: highest/high/medium/low/lowest = priority_*.gif (값 90/70/50/30/10), 결과: testcase_passed/failed/blocked.gif
- 실측 스타일: 폰트 `"Segoe UI", Selawik, "Open Sans", Arial, sans-serif`; 헤더 48px, 브레드크럼 15px/600 흰색;
  내비 14px/400 흰색, 최상위 행 36px, 문서 트리 행 23~25px; 툴바 라벨 12px/700 #595959, 비활성 #c9d1d7;
  표 헤더 12px/700 #595959 배경 #f0f0ee, 셀 13px, 선택 행 #d1fff2; WI 제목영역 배경 #f3f3f0, 제목 20px/700; 페이지 H1 30px/700 #000028.
  색: 헤더/사이드바 #23233c, 내비 선택 #464660, 구분선 #7d7d95, 프로젝트 영역 = 프로젝트 색(기본 청록 #2a979a),
  관리자 모드 헤더/사이드바 #343432(선택 #686964, 로고칸 렌치/청록), 대화상자 캡션 #23233c, 패널 #f3f3f0.
- 톱니(⚙▾) 클릭 시 사이드바가 메뉴로 바뀜: Hide▴ / Logout, My Account, Manage Shortcuts, Administration, Help / View: Default▾, Default Language▾ /
  하단 Get Support, Getting Started, What's New, Blog…, Videos & Tutorials, Community, Download Extensions, About Polarion, Privacy Statement, 버전.
- 사이드바 내비(V-Model): Home, Dashboard, Requirements, Design, Risks, Planning, Development, Testing, Maintenance (토픽, 펼치면 해당 스페이스의 페이지/문서),
  ─ Work Items, Documents & Pages, 맨 아래 "▾ Expand"(나머지 토픽 표시).
- Create New 대화상자: 3열(Work Item / Document / Other), Cancel 버튼.

## NEXT (다음 할 일)
0. [완료] 공통 틀 1:1 (헤더·사이드바·톱니·Create New·폰트·아이콘). 데이터 버전 DB_VERSION=8 (스페이스를 실제 V-Model처럼 재배치)
1. [완료] Work Items 화면: 아이콘 툴바(빠른생성·+▾·⚙▾·Save/Cancel·쿼리상자·N found/Load all·표/트리/매트릭스·새로고침) + 실제 기본 열 + 하단 분할 폼. 공용 PTool/PSep(ui.tsx), .pd-tbar/.pd-ptable CSS
2. [완료] WI 폼: 보기모드+Edit(편집모드에서 Save/Cancel), 툴바 아이콘, 회색 제목영역(부모·Created/Updated), 3열 필드 격자(*필수 빨강), 섹션 바(실제 필드 아이콘), 상태 변경=편집모드의 Status 드롭다운(워크플로 액션)
3. [완료] 문서 목록(스페이스 Index): 툴바(+ New, ⚙▾, Reuse/Branch/Combine/Move/Delete, Export▾) + 표(Title, Name (ID), Revision, Author, Created, Updated By, Updated, Space Owner) + "N items found"
4. [완료] LiveDoc: 테두리 없는 dle 아이콘 툴바, 흰 캔버스+54px 회색 거터(블록별 link.png + 종류 아이콘 type_heading/toc/타입아이콘, 실제 dle_init iframe DOM 실측 x15/x35), 사이드패널 헤더(32px 아이콘·pinned/options/close.png). 실측 스크립트 /tmp/pol/probe_doc2.mjs
5. [완료] Home(Home.tsx ProjectHome): 실제 V-Model Home 페이지 1:1 — 템플릿 원형 이미지(img/home/*.png, 실제 page-attachment에서 받음), "Welcome to the <i>Drive Pilot</i> Project"(700 30px/50px #000028), 토픽 8개(링크 #007993 + 실제 문구), Project Overview/Activities 박스(700 23px, #f3f3f0, 44px), 활동 목록(아바타 50px, "N day(s) ago", Show more), Expand Tools. Dashboard 내비는 기존 위젯 페이지(page:home) 유지. 실측 스크립트 /tmp/pol/probe_home2.mjs
6. [완료] 관리자: 내비 #343432/선택 #686964, Return to Project·Global Administration·Help + 필터 + 실제 트리(라벨·30px/16px 아이콘·T/L 트리선, 실측 /tmp/pol/probe_admin2.mjs → /tmp/pol/admin_tree.txt). Global Administration 범위(License·Project Templates·AI Services(Copilot/MCP)·Configuration Properties). 데모 내용 없는 항목은 GenericAdmin. Project 폼 1:1(툴바 Edit/Save/Cancel/Delete/Unmark/Move + 우측 히스토리/이전/다음/새로고침, 오른쪽 정렬 라벨, Icon/Color, Description 섹션, 편집 시 Name/Lead/Description 저장)
7. [완료] 목록 화면 1:1: 공용 ListBar(ui.tsx: New·쿼리상자·검색·N found·우측·새로고침▾) + .pd-lt 표 + 하단 분할 상세 — Test Runs(Status/ID/Title/Type/Group ID/Author/Created↓/Finished On, Manage Templates), Plans(트리 Name/Status/Progress 막대/Due Date↑), Baselines(New·Compare·Show Comparison Reports, Head / Current 행, Actions, "N Baseline(s)" 푸터), Collections(Name/Author/Created↓/Updated/Closed On, 하단 "No Collection selected.")
8. [완료] Dashboard(Dashboard.tsx): 템플릿 Dashboard 페이지 1:1 — Current Release/Current Iteration(진행 중 플랜, 없으면 주황 경고 "There is no Release In Progress."), Issue / Change Requests Activity (1 year) 꺾은선(SVG) + 정보 박스 + "in Process" 차트. 브레드크럼 "Default Space ▸ Dashboard". 기존 위젯 대시보드는 Expand Tools ▸ Edit (Widget Editor) → route page/home sub=widgets
9. [완료] 프로젝트 선택기: 실제 드롭다운(Recent: 다른 프로젝트·Repository·현재 / Actions: Create New Project·Open Project or Project Group, 아이콘 projectlist/project_closed.gif 등) + "Open Project or Project Group" 대화상자(All/My Projects 탭, 필터, Default Repository 트리, 녹색 안내 박스, Cancel). 실측 /tmp/pol/probe_psel.mjs
10. [완료] LiveDoc 작업항목 표시 = 실제(굵은 "ID - Title" + 설명 + 오른쪽 필드줄 "심각도, 상태, ASIL, [Approvals], [Attachments]", 선택 시 민트 #d2fff3 + 녹색 바), 사이드바 = 실제 compact "Work Item Properties"(Fields: *Severity/*Status 드롭다운(워크플로), Links: Edit Links + 역할별 목록, Documents/Hyperlinks/Linked Revisions). 실측: /tmp/pol/capture6.mjs (HSLEE_TEST Software Requirement Specification의 HSA01-510)
11. [완료] (많이 쓰는 기능 우선) 새 작업항목 인라인 생성(NewWorkItemForm: Save▾/Cancel, "Title:", 편집 필드격자, PolarionRte 설명 편집기, Comments Title+편집기, Approvals/Linked Work Items 편집행) · 편집모드 설명=PolarionRte · 댓글 작성=Title+편집기 · 내비 검색 실시간 트리 필터(굵은 일치, Press ↵ 안내, 지우기) · 검색결과 페이지(Search 바, 결과 헤더 Results from/Show/Sort, 섹션 Work Items/Documents(Matching parts)/Pages/Plans/Test Runs/Collections/Attachments) · My Polarion(LiveReport: My Tasks and Defects, Documents Awaiting My Signature, Work Items Awaiting My Approval, Potential Change Impact, Links, Activities=Home과 공용 ActivityStream)
12. [완료] 템플릿 LiveReport 페이지(ReportPages.tsx, seed DB_VERSION=9): Requirements = System Requirement System Test Case Coverage / System Requirement Specification Approval Status / System Requirement Statistics, Design = Software Requirement Software Test Case Coverage / Software Requirement Specification Approval Status / Software Requirement Statistics / System Requirement Software Requirement Coverage. 실측 /tmp/pol/capture7.mjs (50~53). 다이얼로그 크롬(54px 캡션 ?·×, 버튼 왼쪽 정렬·주 버튼 먼저). 실제 Work Items 표는 우클릭 메뉴가 없음(우클릭=셀 편집) → 구현 안 함
13. [완료] 저장소 홈(route repohome: 프로젝트 선택기 ▸ Repository, "Default Repository" 헤더, 내비 Home/Documents & Pages/Work Items, 실제 이미지 img/repohome/*.png)
14. [완료] Work Items 보기 전환 = 실제(Table·Tree + ▾ 메뉴에 Matrix), 나머지 데모 전용 페이지(Traceability/Builds/Variants/Timesheet/Repository/Reports/Classic Wiki/관리 하위)의 제목·섹션 바를 2612 위키 스타일로 통일
15. [완료] 사용자 허락("없는건 니가 직접 만들어서") → 실서버 HSLEE_TEST에 샘플 생성 완료(2026-12-10):
   · SOAP 도우미 /tmp/pol/soap.py (Session/Tracker/TestManagement/Planning WebService), 생성 기록 /tmp/pol/created.json
   · Software Test Case HSA01-512~515(스텝 3/3/3/2, verifies HSA01-509/510/511, 상태 Active), Issue HSA01-516, Task HSA01-517~519
   · 테스트런 SVT-2026-12-01(Sprint 12: 512 Passed, 513 Failed→자동 결함 HSA01-520, 514 Passed, 515 대기), SVT-2026-11-01(Sprint 11: 4개 Passed), SVT-2026-12-02(Regression, 미실행)
     (실행은 포털에서만 가능: "Sign with Electronic Signature" 대화상자 Username→Next→Password→Sign. 자동화 /tmp/pol/tr5.mjs)
   · 플랜 Release_2027_1(진행 중) ▸ Iteration_2027_1_1(진행 중), Iteration_2027_1_2 / 컬렉션 "Release 2027.1 Specifications"(Design/Software Requirement Specification) / 베이스라인 "Sprint 12 Test Freeze"
   · 실측 캡처 /tmp/pol/shots5, /tmp/pol/shots6 (t01 테스트런 페이지, t10~t12·t20~t26 실행 화면, t52b 테스트런 Properties, t53/t61/t62 실행표·기록, t54 테스트케이스 WI, t55~t57 플랜, t58/t59 컬렉션·Enter Collection, t60 베이스라인, meas.json 스타일 실측)
   · [완료] 데모 1:1 재구성:
     - Testing.tsx: 목록(상태 셀 #c9def0+아이콘, Type 아이콘), 리포트 페이지(Properties·⚙ 툴바, h1 "ID - 제목 (템플릿)", Test Run Status 파이+96px 타일 5개, Test Run Signatures, Introduction/Goals/Test Environment, Problems Reported, 상태 버튼, 파란 패널 Execute Test·Export/Import Excel, Test Run Activities, Plan Scope),
       실행 화면(route sub "execution:필터": 헤더 Waiting/Executed/Passed/Failed/Blocked 필터, 쿼리줄, 문서 트리 표 Outline Number/ID/Title/Iteration/Test Result/Executed by/Executed/Duration/Defects, 하단 ☰·Next·Start → Save as Paused/Passed(타이머)·Cancel, 스텝 원형 번호+Actual Result 편집기+Step Verdict 3분할 버튼, 최종 Verdict 테두리 패널, Sign with Electronic Signature(Username→Next→Password→Sign, 아무 비밀번호 허용·전송 없음), 실패 시 "Failed: 제목" 결함 자동 생성, 다음 대기 케이스 자동 시작, 실행된 기록 = Test Case Verdict 바·Executed by·Correct▾),
       Properties(sub "properties": << Back/Edit/Save/Cancel, 2열 필드, Custom Fields 접기, Test Parameters, Comments, Attachments)
     - Planning.tsx: 목록(PlanIcon=fa-chart-column 주황/청록, Status 셀), 플랜 페이지(부모 링크, 큰 아이콘 제목+(마감일), 하위 이터레이션 링크, 용량 경고, 큰 회색 상태 문구, Working hours 차트·# of Items 누적 영역 차트, Open/In Progress/Done 상태 버튼(확인 대화상자), Open in Table/Set Capacity/Add Work Items/Prioritize, Release=Statistics·Issues for Release·Unplanned Issues·Definition of Done, Iteration=Plan 보드(열 머리 4개+전체폭 카드)·Issues Backlog, Activities)
     - Config.tsx: 컬렉션 목록·하단 상세(Edit/⚙(Close/Reopen)/Save/Cancel/Enter Collection, typeCollection32 제목, 섹션+연필), New/Edit 폼(*Name, Description 편집기, Documents/Pages/Test runs/Upstream 편집 행·tablePlus, Add from Collection, Link External Item), Enter Collection(store.inCollection → 내비 녹색 칩 ✕·Documents & Pages/Test Runs만), 베이스라인 이름=링크·Actions 빼기/연필
     - WorkItemForm: Test Steps 읽기 표(Step/Step Description/Expected Result), Test Records(Show: Last N, Test Result/Test Run/Defects/Duration/Executed by(seal)/Executed)
     - 데모 캡처: demoshots d70~d79(테스트런), d80~d83(플랜), d90~d94(컬렉션·베이스라인·테스트케이스)
주의: 다른 세션(Teamcenter 작업)이 같은 저장소에 push함 → 커밋은 /tmp/pol/commit.sh "메시지" 사용(소스만 커밋→pull --rebase→빌드→amend→push)
- 비교 방법: 원격 `/tmp/pol/demoshots.mjs <outdir> [shot,...]`로 데모 캡처 → tgz → download_file → 로컬 `/tmp/join.py`로 풀기 → Read로 실제 캡처와 비교
1. (스크린샷 수령 전) 좌측 내비 트리 + 헤더 툴바 정합부터 보강.
2. 스크린샷 수령 시 해당 화면 1:1 정합을 최우선으로.

## 커밋 로그 메모
- 654267a 데모 전면 재구성
- 1eb5e6c 로그인 화면 추가
