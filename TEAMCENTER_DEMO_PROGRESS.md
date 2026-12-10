# Teamcenter customer PoC — fidelity and verification record

## ▶ 2026-12-10 실서버 기반 재구축 (현재 진행 중 — 이어서 할 때 여기부터 읽기)
요청: "실제 사이트(AW 2606)와 완전 동일하게, 가능한 모든 기능, UI 똑같이, Polarion처럼" / 데모 언어 = 영어 / 실서버 샘플 데이터 생성 허락됨.
- 실서버: http://ec2-43-201-77-124.ap-northeast-2.compute.amazonaws.com:3000/ (Active Workspace 2606). 로그인 계정은 사용자에게 받음(공개 저장소에 비밀번호를 쓰지 말 것). 원격 PC의 /tmp/tc/lib.mjs가 로그인·세션(/tmp/tc/state.json) 처리.
- site.zip(92 MB, Drive)은 커넥터 10 MB 제한으로 못 받음 → 실서버가 정적 자원(/static/css, /static/media, /assets/image, /assets/config/i18n.json 등)을 그대로 제공하므로 그것을 사용.
- 방식(Polarion과 동일): Playwright로 실서버 화면 캡처(/tmp/tc/shots, DOM은 /tmp/tc/dom/*.html) → 실제 AW CSS(1.5 MB)·SVG 아이콘을 그대로 쓰고, 실제 DOM의 클래스 구조를 그대로 내는 React 컴포넌트로 새로 작성 → iframe 안에 렌더(전역 CSS 격리) → demoshots로 비교 → 커밋.
- 새 소스: src/teamcenter-demo/ (React+TS). 이전 바닐라 구현(teamcenter-poc/, TeamcenterCustomerDemo.tsx)은 교체 대상.
- 커밋: /tmp/pol/commit.sh "메시지" (src·md만 커밋 → pull --rebase → 빌드 → amend → push). commit.sh는 git add 대상에 src/teamcenter-demo, public/tc-aw 등을 포함하도록 확인할 것.

### 진행 체크리스트
- [x] 로그인 성공(영어 UI), Home 캡처(c01): 헤더(Tc 로고·Teamcenter·Any Category/Search·No Active Change·연필/AI/채팅/알림/…/사용자·SIEMENS), 왼쪽 전역 명령 바(No previous location, Home, Explorer, Query Builder, Access Manager, Classification Manager, Assignment Lists, Workflow Designer, Launcher), 홈 4패널(Tasks, Recent, Changes, Report Dashboard)
- [ ] 나머지 화면 캡처 (Explorer, Query Builder, Access Manager, Classification, Assignment Lists, Workflow Designer, Launcher, 검색 결과, 객체 페이지, BOM, Inbox, 변경, 생성 패널, 워크플로 제출 …)
- [x] 샘플 데이터 생성(실서버, SOA/UI): 000050 Electric Drive Unit(Home 폴더) + EDU-1100 Motor Housing, EDU-1200 Stator Assembly, EDU-1300 Rotor Assembly, EDU-1310 Rotor Shaft, EDU-1320 Permanent Magnet Set, EDU-1400 Inverter Module, EDU-1500 Reduction Gearbox, EDU-1600 Cooling Jacket, STD-6206 Bearing 6206-2RS, STD-M825 Hex Bolt M8x25 (모두 Rev A). uid는 원격 /tmp/tc/sample-uids.json
  - 워크플로: 000050/A, EDU-1400/A → "TCM Release Process" 제출(Workflow-2008-06-Workflow/createInstance)
  - 변경: ProblemReport "Inverter overheating at sustained 150 kW", ChangeRequest "Improve inverter cooling path", ChangeNotice "Cooling jacket redesign for EDU-1000" (/tmp/tc/sample-changes.json)
  - BOM은 실서버에서 생성 불가: ACE의 Add Child/Edit Structure 명령이 모두 비활성(conditions.hasAuthorAccess = 라이선스 수준), SOA createOrUpdateRelativeStructure는 JSON 파싱 오류 → 데모 데이터에서만 BOM 구성(ACE 화면 구조는 실서버 캡처 그대로)
  - SOA 호출법: /tmp/tc/soa.mjs (페이지 컨텍스트 fetch + x-xsrf-token 헤더 복사, 헤더 state는 /tmp/tc/soa-header.json)
- 캡처 도구: /tmp/tc/lib.mjs(session/snap/idle/cmd), /tmp/tc/cond.py(DOM 축약 트리: `python3 cond.py dom/X.html 'css선택자' 깊이 반복수`), /tmp/tc/pk.sh(스크린샷 jpg 묶기)
- 빌드 자원: /tmp/tc/mkcss.py → src/teamcenter-demo/aw/aw.css(실제 AW CSS + media data URI), /tmp/tc/mkicons.py → aw/icons.ts(iconid→SVG), aw/images.ts(type 아이콘)
- [x] 새 앱 골격(iframe + AW CSS) → 로그인 → 홈 (실서버와 거의 동일 확인)
- [x] Explorer / Search(필터·상세) / 객체 페이지(Details·Content(BOM)·Relations, 아이템 탭 11종, 변경 탭 7종) / Add·Edit·Submit to Workflow·Revise·Save As·Add Child 패널 / Inbox(select-signoff-team → perform-signoffs → TCM Released 적용) / Access Manager / Classification / Assignment Lists / Workflow Designer / Query Builder / Launcher(All Tools) / 프로필·설정·알림·Discuss·Copilot — 실서버 스크린샷과 비교·보정 완료, 배포(0f9fed4 이후)
- [ ] 다음 후보: Copilot 대화 응답, Settings 팝업 항목 동작(테마), 검색 Saved/Advanced 실화면 캡처 반영, Query Builder 실화면(캡처 g50) 반영, 실서버 Inbox 화면(작업이 실서버 Tasks에 안 보임 — 서버 쪽 지연/설정 확인 필요)

### 코드 구조 (src/teamcenter-demo/)
- TeamcenterDemo.tsx: host 진입점. srcdoc iframe에 aw/aw.css 주입 후 React root 생성 (App.tsx의 lazy import 경로 ./teamcenter-demo/TeamcenterDemo)
- App.tsx(라우터·토스트·데모 표시) / nav.tsx(해시 #siemens/teamcenter-demo/<loc>?q, 뒤로가기 스택) / store.tsx(데이터 모델·seed·localStorage 'tc-aw2606-demo-v1')
- ui.tsx(Icon·Cmd·CmdBar·Popup·CmdMenu·Prop·Section·Tabs·Lov·Button…) / tpl.tsx(캡처 HTML 스니펫 렌더러) / cells.tsx(셀 리스트) / xrt.tsx(splm 테이블·섹션·요약 헤더)
- Shell.tsx(헤더·검색·세션 컨트롤·좌측 앱바·Launcher·Location 프레임) / Home.tsx / Login.tsx
- Views.tsx(Explorer·Search·ObjectPage·Content(BOM)·RelationsView·MainToolbar) / Summary.tsx(Details 패널·탭 본문·미리보기) / Panels.tsx(우측 명령 패널들) / Inbox.tsx / Admin.tsx
- aw/: aw.css·icons.ts·images.ts·tpl.ts·serverData.ts — 모두 /tmp/tc/mk*.py, gen_tpl.py로 재생성 (손으로 고치지 말 것)
- 검증: /tmp/tc/rb.sh step1,step2 (tsc → vite build → vite preview 4317 → /tmp/tc/demosteps.mjs 단계별 스크린샷 /tmp/tc/shots/z-*.png)


## Scope
Canonical route: `#siemens/teamcenter-demo/` (English, full viewport). The previous `/teamcenter-poc/` entry redirects to it. Runtime CSS and DOM are isolated in a bundled same-origin document; no separate navigation or live AWS dependency. The old training component is retained in source, not overwritten. All demo content is fictional and stored in the browser; no live credentials or customer files are requested or copied.

## Quality criteria
Use Teamcenter itself as the reference, not Polarion screen designs. Polarion is a benchmark for interaction completeness and visual fidelity: observed dimensions, fonts, icons, menus, dialog states, navigation, and coherent demo data. Verify the actual screenshot and behavior for each screen before marking parity. Local functional checks are not live parity checks.

## Reference coverage
| Screen | Actual evidence | Implementation status |
|---|---|---|
| Home (admin) | User-provided 1719×864 screenshot, observed home tab | Four-panel grid, header, navigation, cards, empty states and report blocks recreated with original icon artwork and synthetic records. Visual approximation, not pixel-identical. |
| Explorer | Authenticated tab's accessible content: four root rows, breadcrumb, commands, Overview/Audit Log and Contents | Structure and local operations implemented. Actual pixel measurements and interaction parity unverified. |
| Launcher | Authenticated Explorer tab's visible pinned tools and pinned data | Ordering, filter, All Tools and pinning implemented. Actual geometry unverified. |
| Search, object detail, documents, BOM, workflow, change management, reports, visualization | Archive state/workspace declarations and existing local simulation | Working local simulation; actual authenticated screen comparison not done. |
| Query Builder, Access Manager, Workflow Designer, Classification Manager, Allocation Lists | Archive declarations and observed tool names | Local management simulation; actual screen comparison not done. |
| Dispatcher, Indexer/Search Administration | Launcher tool names | Not implemented as actual backend services. |
| Table Configurator and Preferences | Launcher tool names | Simplified local settings, not full live modules. |

## Reference access limitation
The connected browser exposes only tab listing and read-only page context. An isolated remote Chromium session reached the original AWS login screen but did not authenticate. No attempt to bypass authentication or copy session secrets. To obtain complete screen evidence, use an authorized demo login in an isolated Playwright session or a browser-control connection with the user's explicit permission; inspect without modifying the original server. Do not place credentials in the public repo or customer demo.

## Regression and deployment
Build with `npm run build` and commit matching root `index.html` and `assets` along with the Teamcenter source. Do not overwrite concurrent Polarion work. Earlier local suites checked PLM, administrator and Explorer workflows (72 assertions). Integrated-route Chromium checks cover canonical entry, no WHATIS chrome, full viewport, Explorer/object deep links and reload, browser back, admin/BOM entry, return to guide, legacy redirect, mobile width, and no uncaught errors.

## Expanded administrator and PLM sublocations (2026-12-09)

Reopened the supplied archive and inspected the state/workspace declarations plus the compiled view-model metadata for `AwAdvancedSearch`, `AwSearchResults`, `AwSearchQueryBuilder`, `AwMyTasks`, `AwTeamTasks`, `AwOrganizationTree`, `showTableConfigs`, `AvailableTemplatesPage` and `processAssignMyPal`. The archive defines 193 states and seven workspaces; the Active Admin workspace lists 67 available pages, including technical states and sublocations. These names and component-layout declarations informed the following independent local implementations. This does not establish live pixel or feature parity.

| Area | Implemented local behavior |
|---|---|
| Dispatcher Requests | Submit synthetic request, process local object metadata, cancel/remove, CSV export |
| Indexer and Search Administration Dashboard | Build/clear local index, search indexed objects, coverage and rebuild history |
| Table Configurator | Named column configurations, add/remove/reorder columns, activate and apply to search result tables |
| Preferences | Default result mode, table density, recent item limit, reset |
| Organization | Groups with hierarchical parents, users, roles, memberships, base calendars and assigned calendars; referential integrity checks; active users available as workflow participants |
| Search | Advanced criteria, operators, AND/OR matching, saved search list and rerun, CSV export |
| Inbox | My Tasks, Team Tasks, Tasks to Track, Surrogate Tasks; surrogate assignment and approval |
| Changes | All, actionable, closed and dashboard sublocations |
| Reports | Report templates, filtered object aggregation, My Reports and CSV export |
| Classification | Classes, properties, Key LOV definitions, nodes and dashboard; typed/LOV-driven classification inputs |
| Allocation Lists | Personal, group and other allocation lists |
| Workflow Designer | Process History and export |
| Access Manager | Local property group definitions |
| Favorites | Recent Objects sublocation |

All records and processing remain local and fictional; Dispatcher does not perform real CAD/file conversions and the indexer is not the Teamcenter indexing service. Access rules are evaluated for demonstration, not used as an actual security boundary. Organization identifiers are intentionally stable to avoid orphaning existing object, task and allocation references. Browser-local data remains backward compatible. The public demo continues to use independently created icons and fictional objects.

Verification: 72 existing PLM/admin/Explorer checks, 13 canonical route checks, 13 additional administrator checks, and 33 new workspace sublocation checks passed (131 checks in total). These are functional Chromium checks, not 131 distinct original screens. The original authenticated Home and Explorer remain the only directly observed live layouts; no authenticated interactive comparison of all 193 declared states is possible with the read-only browser connection. Unimplemented specialized functionality includes production CAD/JT services, shape/semantic search, integration mapping, live permission enforcement, workflow server execution, and other specialized modules.

## Source-alignment follow-up (2026-12-09)

Rechecked the supplied `site.zip` state/workspace metadata and relevant view-model declarations. Corrected sublocation ordering in Search, Organization and Classification; added Inbox All Tasks and Favorites My Projects; linked saved Query Builder definitions to Advanced Search; added independent Explorer Single Pane, Left/Right and Top/Bottom choices and Select All/Deselect All. Classification retains the existing Classes default pending live confirmation. Seventeen new source-alignment Chromium assertions passed, along with 72 regression, 13 route and 33 workspace assertions. These validate the local implementation, not full live parity. The authenticated browser connector was unavailable during this follow-up; no new original live layout was observed. The 100% screen/behavior equivalence requirement remains unverified.
