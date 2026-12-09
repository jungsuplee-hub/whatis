# Teamcenter customer PoC — fidelity and verification record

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
