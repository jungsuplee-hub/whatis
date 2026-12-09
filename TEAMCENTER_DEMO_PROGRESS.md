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
