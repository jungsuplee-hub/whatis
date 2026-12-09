# Teamcenter customer proof of concept

Independent, original browser-only PLM simulation using fictional data. This is not a Teamcenter server or licensed Active Workspace distribution.

## Run
Serve this directory with a static HTTP server and open index.html. No server API, credentials or external dependencies are needed. Local storage is isolated from the existing WHATIS Teamcenter training demo. Use User Settings > Reset Demo Data to restart a presentation.

## Features
Dashboard, tool launcher, object search/filter/saved searches and sorting, table/list/card views, folders, object create/edit/revision/save-as/copy/move/delete, favorites, simulated reservation, file attachments (1 MB per file, browser storage), relationships, Where Used, product-structure tree and occurrence quantities, revision-rule simulation, BOM baseline comparison, workflow/reassignment/approval/rejection, change requests/notices/problem reports and affected/solution items, projects, requirements, discussion, report and audit history, CSV/JSON export, local session settings, dark theme, illustrative assembly viewer.

## Reference and limitations
User-provided site.zip: frontend build metadata states Active Workspace 8.1.4 (build 2026-10-28); 193 declared states and seven workspace definitions. The supplied AWS URL returned HTTP 200 for the initial HTML. Authenticated screens were not compared. Theme palette and UI vocabulary informed an independent implementation; no proprietary bundles, icons, screenshots, credentials or customer data are distributed. The earlier WHATIS training demo is unchanged. Server-side SOA/REST, actual authorization, PLM persistence, multi-user concurrency, CAD/JT, advanced modules and full parity are not implemented. The viewer is an illustrative schematic, not a CAD viewer. Use only non-confidential synthetic data, including file attachments.

Browser test: 23 smoke-test assertions passed in Chromium (home, search, object create/edit/revise, favorites, workflow, BOM changes, change lifecycle, folder CRUD, attachment, discussion, viewer, reports, persistence, no uncaught page errors, mobile viewport). This is not comprehensive qualification testing.
