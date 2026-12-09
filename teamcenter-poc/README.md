# Teamcenter customer proof of concept

Independent, original browser-only PLM simulation using fictional data. This is not a Teamcenter server or licensed Active Workspace distribution.

## Run
Serve this directory with a static HTTP server and open index.html. No server API, credentials or external dependencies are needed. Local storage is isolated from the existing WHATIS Teamcenter training demo. Use User Settings > Reset Demo Data to restart a presentation.

## Features
Dashboard, tool launcher, object search/filter/saved searches and sorting, table/list/card views, folders, object create/edit/revision/save-as/copy/move/delete, favorites, simulated reservation, file attachments (1 MB per file, browser storage), relationships, Where Used, product-structure tree and occurrence quantities, revision-rule simulation, BOM baseline comparison, workflow/reassignment/approval/rejection, change requests/notices/problem reports and affected/solution items, projects, requirements, discussion, report and audit history, CSV/JSON export, local session settings, dark theme, illustrative assembly viewer.

## Reference and limitations
User-provided site.zip: frontend build metadata states Active Workspace 8.1.4 (build 2026-10-28); 193 declared states and seven workspace definitions. The supplied AWS URL returned HTTP 200 for the initial HTML. Authenticated screens were not compared. Theme palette and UI vocabulary informed an independent implementation; no proprietary bundles, icons, screenshots, credentials or customer data are distributed. The earlier WHATIS training demo is unchanged. Server-side SOA/REST, actual authorization, PLM persistence, multi-user concurrency, CAD/JT, advanced modules and full parity are not implemented. The viewer is an illustrative schematic, not a CAD viewer. Use only non-confidential synthetic data, including file attachments.

Browser test: 23 smoke-test assertions passed in Chromium (home, search, object create/edit/revise, favorites, workflow, BOM changes, change lifecycle, folder CRUD, attachment, discussion, viewer, reports, persistence, no uncaught page errors, mobile viewport). This is not comprehensive qualification testing.

## English administrator workspace update (2026-12-09)

- The original logged-in browser tab at `#/homeAdmin` was inspected read-only. A new isolated Chromium session reached the 2606 login screen; it could not authenticate. The supplied screenshot (1719 × 864) was used as the visual reference for the home grid, shell, administrator rail, recent cards, empty states, and report dashboard.
- The supplied ZIP's `assets/config/states.json` and `assets/config/workspace.json` were inspected. `TcActiveAdminWorkspace` defaults to `homeAdmin`; its declared routes include Query Builder, Access Manager, classification manager, allocation lists, organization, tasks, reports, and other administrator functions. Route declarations establish available screen names, not live screen appearance or server behavior.
- English full-viewport administrator home: Tasks, Recent, Changes and Report Dashboard; recent card/list toggle, panel maximize/restore, search, panel visibility preferences, browser fullscreen toggle, and administrator navigation. Original fictional dataset names and independently drawn icons are used instead of actual AWS records or vendor assets. Fresh sessions show empty tasks and changes. Reset Demo Data restores the fresh demo dataset; existing user data is preserved on upgrade.
- Query Builder: named queries, criteria, operators and default values, execution against local objects, CSV results.
- Access Manager: ordered Allow/Deny rules for group, role, object type, release status and operation, with a local first-match evaluator. This is not an authorization mechanism.
- Workflow Designer: process templates, ordered review steps, actual linkage to Submit to Workflow, next-step creation on approval, release only on final approval, rejection handling.
- Classification Manager: parent/child classes, inherited attributes, object assignment, local attribute values.
- Allocation Lists: named lists, group selection, member and object assignments.
- Browser smoke tests: 23 existing regression assertions and 27 new assertions passed. No uncaught browser errors were recorded. Native fullscreen entry and exit were tested; automatic browser fullscreen on page load is not available. The home layout was checked using a desktop screenshot and mobile viewport sizing.
- Remaining limitation: no authenticated navigation beyond the observed original home, so exact UI and behavior of each administrator subpage are unverified. Advanced live Teamcenter states and backend functionality are not all implemented. All new administrator functionality is an explicitly labeled local PoC, not the licensed software.

## Explorer and launcher update (2026-12-09)

The actual authenticated AWS browser tab was inspected read-only on its Explorer route. The observed structure included the four root rows (Favorites, Active Folders, Home, Projects), breadcrumb, horizontal command toolbar, right-side details with Overview/Audit Log and Contents, and the pinned-tool launcher. The new Explorer implementation uses those structural findings, independently drawn icons, and fictional folder names. Live page geometry and other authenticated subpages were not obtained; this is not a pixel-perfect or full-screen-by-screen comparison. The main browser tool is read-only and the separate remote Chromium session reaches the login page. No authentication bypass or proprietary frontend redistribution was attempted.

Implemented folder navigation, single selection/open, selection mode, card/table display, details maximization, audit log, local folder reservation, create/rename/delete, synthetic dataset upload, copy/cut/paste, pin data, launcher search, pinned tool order, all tools and restoring defaults. Dispatcher Console and Indexer/Search Administration require a live service and are explicitly unavailable; Table Configurator and Preferences link to simplified local settings. Existing user data is retained. Existing regression suite (23 checks), admin suite (27 checks), and new Explorer/Launcher suite (22 checks) passed in isolated Chromium tests; these are scoped checks rather than live Teamcenter parity tests.

## Canonical WHATIS route
The public entry is now `#siemens/teamcenter-demo/`. The old standalone entry redirects to it. The runtime is bundled into the lazy-loaded WHATIS route, with isolated full-viewport rendering and local storage preserved. The legacy training component remains in source. See `TEAMCENTER_DEMO_PROGRESS.md` for evidence coverage and remaining parity gaps. Polarion is used only as a quality benchmark, not as a Teamcenter screen reference.

## Expanded workspace sublocations
The canonical WHATIS route now includes local Dispatcher, Indexer, Table Configurator, Preferences, organization, advanced/saved search, scoped Inbox/Changes/Allocation Lists, reports, classification definitions, property groups, and process history. See the repository-level `TEAMCENTER_DEMO_PROGRESS.md` for behavior, reference coverage and test evidence. This supersedes the earlier note that these local administration tools were unavailable or placeholder-only. Actual licensed backend services and complete live UI parity remain outside the verified scope.
