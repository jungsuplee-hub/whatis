import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MyPolarionPage, ProjectHome, RepoHome } from './Home'
import { DashboardPage } from './Dashboard'
import { TemplateReport } from './ReportPages'
import { useStore, useProjectItems, type Route, type View } from './store'
import { I, Avatar, TypeIcon, Dialog, Btn, relTime } from './ui'
import { TYPES, typeDef, stripHtml, type TypeId } from './model'
import { WorkItemsView, WorkItemPage } from './WorkItems'
import { CreateItemDialog } from './WorkItemForm'
import { DocumentsView, DocView, CreateDocDialog, ImportWordDialog } from './Documents'
import { TestRunsView, TestRunView, CreateRunDialog } from './Testing'
import { PlansView, PlanView, TimesheetView, CreatePlanDialog } from './Planning'
import { PagesView, PageView, TraceabilityView } from './Reports'
import { BaselinesView, CollectionsView, CollectionView, BuildsView, RepositoryView, VariantsView, WikiView, SearchView, CreateBaselineDialog } from './Config'
import { AdminView, ADMIN_LABELS } from './Admin'
import { CopilotPanel } from './Copilot'
import { NAV, SMALL, LOGO, PORTAL, docIcon, img } from './assets'

/** Navigation node of the left sidebar (Polarion "navigator"). icon = image URL or 'type:<id>' or 'folder'. */
interface NavNode { id: string; label: string; icon?: string; route?: Route; children?: NavNode[]; badge?: number | string }

const spaceLabel = (s?: string) => (!s || s === '_default' ? 'Default Space' : s)
const sameRoute = (a: Route, b: Route) => a.view === b.view && (a.id || '') === (b.id || '') && (a.sub || '') === (b.sub || '')
/** Route used to find the navigator node when no exact node exists (e.g. a single Work Item → Work Items). */
const parentRoute = (r: Route): Route | null => r.view === 'workitem' ? { view: 'workitems' } : r.view === 'testrun' ? { view: 'testruns' } : r.view === 'plan' ? { view: 'plans' } : r.view === 'collection' ? { view: 'collections' } : null

export function Shell() {
  const st = useStore()
  const { db, project, route, nav, me, baseline, setBaseline, copilotOpen, dialog, toasts } = st
  const [navOpen, setNavOpen] = useState(true)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ documents: true })
  const [more, setMore] = useState(false)
  const [navQ, setNavQ] = useState('')
  const [gear, setGear] = useState(false)
  const [selId, setSelId] = useState<string>('')
  const [searchOpen, setSearchOpen] = useState(false)
  const projectItems = useProjectItems()
  const admin = route.view === 'admin'

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true) }
      else if (!typing && e.key === '/') { e.preventDefault(); setSearchOpen(true) }
      else if (!typing && e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); st.openDialog(close => <CreateItemDialog onClose={close} />) }
    }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  })

  const view = db.settings.view
  const counts = (t: string) => projectItems.filter(w => w.type === t).length
  const tree = useMemo(() => {
    const spaceItems = (space: string): NavNode[] => [
      ...Object.values(db.docs).filter(d => d.project === project.id && d.space === space).map(d => ({ id: 'doc:' + d.id, label: d.title, icon: docIcon(d.docType), route: { view: 'doc', id: d.id } as Route })),
      ...Object.values(db.pages).filter(p => p.project === project.id && p.space === space && p.id !== 'home').map(p => ({ id: 'page:' + p.id, label: p.title, icon: SMALL.richpage, route: { view: 'page', id: p.id } as Route })),
    ].sort((a, b) => a.label.localeCompare(b.label))
    const index = (space: string, pre: string): NavNode => ({ id: pre + 'idx:' + space, label: 'Index', icon: SMALL.index, route: { view: 'documents', id: space } })
    const topic = (id: string, label: string, icon: string, space: string, extra: NavNode[] = []): NavNode => ({ id, label, icon, route: { view: 'documents', id: space }, children: [index(space, 't-'), ...extra, ...spaceItems(space)] })
    const sub = (id: string, label: string, icon: string, r: Route): NavNode => ({ id, label, icon, route: r })
    const spaces = Array.from(new Set([...Object.values(db.docs).filter(d => d.project === project.id).map(d => d.space), ...Object.values(db.pages).filter(p => p.project === project.id && p.id !== 'home').map(p => p.space)]))
      .sort((a, b) => (a === '_default' ? -1 : b === '_default' ? 1 : a.localeCompare(b)))
    const topics: NavNode[] = [
      { id: 'home', label: 'Home', icon: NAV.home, route: { view: 'home' } },
      { id: 'dashboard', label: 'Dashboard', icon: NAV.dashboard, route: { view: 'page', id: 'home' } },
      topic('t-req', 'Requirements', NAV.requirements, 'Requirements', [sub('t-trace', 'Traceability Matrix', SMALL.richpage, { view: 'traceability' })]),
      topic('t-design', 'Design', NAV.design, 'Design'),
      topic('t-risks', 'Risks', NAV.risks, 'Risks'),
      topic('t-plan', 'Planning', NAV.planning, 'Planning', [sub('t-plans', 'Plans and Releases', SMALL.richpage, { view: 'plans' })]),
      topic('t-dev', 'Development', NAV.development, 'Development', [sub('t-builds', 'Builds', SMALL.richpage, { view: 'builds' }), sub('t-repo', 'Development Environment', SMALL.richpage, { view: 'repository' })]),
      topic('t-test', 'Testing', NAV.testing, 'Testing', [sub('t-runs', 'Test Runs', SMALL.richpage, { view: 'testruns' })]),
      topic('t-maint', 'Maintenance', NAV.maintenance, 'Maintenance', [sub('t-bl', 'Baselines', SMALL.richpage, { view: 'baselines' })]),
    ]
    const lower: NavNode[] = [
      { id: 'workitems', label: 'Work Items', icon: NAV.workitems, route: { view: 'workitems' }, children: TYPES.filter(t => counts(t.id) > 0).map(t => ({ id: 'type:' + t.id, label: t.name, icon: 'type:' + t.id, route: { view: 'workitems', sub: 'type:' + t.id } as Route, badge: counts(t.id) })) },
      { id: 'documents', label: 'Documents & Pages', icon: NAV.documents, route: { view: 'documents' }, children: spaces.map(sp => ({ id: 'space:' + sp, label: spaceLabel(sp), icon: 'folder', route: { view: 'documents', id: sp } as Route, children: [index(sp, 'd-'), ...spaceItems(sp)] })) },
    ]
    const extras: NavNode[] = [
      { id: 'mypolarion', label: 'My Polarion', icon: NAV.users, route: { view: 'mypolarion' } },
      { id: 'traceability', label: 'Traceability', icon: NAV.traceability, route: { view: 'traceability' } },
      { id: 'plans', label: 'Plans', icon: NAV.plans, route: { view: 'plans' } },
      { id: 'testruns', label: 'Test Runs', icon: NAV.testruns, route: { view: 'testruns' }, badge: Object.values(db.runs).filter(r => r.project === project.id && ['open', 'inProgress'].includes(r.status)).length || undefined },
      { id: 'baselines', label: 'Baselines', icon: NAV.baselines, route: { view: 'baselines' } },
      { id: 'collections', label: 'Collections', icon: NAV.collections, route: { view: 'collections' } },
      { id: 'reports', label: 'Reports', icon: NAV.reports, route: { view: 'pages' } },
      { id: 'variants', label: 'Variants', icon: NAV.variants, route: { view: 'variants' } },
      { id: 'builds', label: 'Builds', icon: NAV.builds, route: { view: 'builds' } },
      { id: 'repository', label: 'Repository', icon: NAV.repository, route: { view: 'repository' } },
      { id: 'timesheet', label: 'Timesheet', icon: NAV.timesheet, route: { view: 'timesheet' } },
      { id: 'wiki', label: 'Classic Wiki', icon: NAV.wiki, route: { view: 'wiki' } },
    ]
    const hide = (n: NavNode) => (view === 'Tester' && ['t-design', 't-risks', 't-plan'].includes(n.id)) || (view === 'Reviewer' && ['t-dev', 't-maint', 't-plan'].includes(n.id))
    return { topics: topics.filter(n => !hide(n)), lower, extras }
  }, [db.docs, db.pages, db.runs, project.id, projectItems, view]) // eslint-disable-line react-hooks/exhaustive-deps

  // Which navigator node is selected: the clicked one if it still matches the route, otherwise the first match.
  const all = useMemo(() => {
    const out: { n: NavNode; path: string[] }[] = []
    const walk = (ns: NavNode[], path: string[]) => ns.forEach(n => { out.push({ n, path }); if (n.children) walk(n.children, [...path, n.id]) })
    walk([...tree.topics, ...tree.lower, ...tree.extras], [])
    return out
  }, [tree])
  const activeId = useMemo(() => {
    const m = all.filter(x => x.n.route && sameRoute(x.n.route, route))
    if (m.find(x => x.n.id === selId)) return selId
    const pick = m.find(x => !x.path.length || x.n.id.startsWith('doc:') || x.n.id.startsWith('page:') || x.n.id.startsWith('type:'))
    if (pick || m[0]) return (pick || m[0]).n.id
    const pr = parentRoute(route)
    return pr ? all.find(x => x.n.route && sameRoute(x.n.route, pr))?.n.id || '' : ''
  }, [all, route, selId])
  useEffect(() => {
    const hit = all.find(x => x.n.id === activeId)
    if (hit && hit.path.length) setExpanded(e => (hit.path.every(p => e[p]) ? e : { ...e, ...Object.fromEntries(hit.path.map(p => [p, true])) }))
    if (hit && tree.extras.some(n => n.id === hit.n.id)) setMore(true)
  }, [activeId]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (id: string) => setExpanded(e => ({ ...e, [id]: !e[id] }))
  const fq = navQ.trim().toLowerCase()
  const colNow = st.inCollection ? db.collections[st.inCollection] : undefined
  const T = colNow ? { topics: [] as NavNode[], lower: [{ id: 'c-docs', label: 'Documents & Pages', icon: NAV.documents, route: { view: 'collection', id: colNow.id } as Route }, { id: 'c-runs', label: 'Test Runs', icon: NAV.testruns, route: { view: 'testruns' } as Route }], extras: [] as NavNode[] } : route.view === 'repohome' ? { topics: [{ id: 'repohome', label: 'Home', icon: NAV.home, route: { view: 'repohome' } as Route }], lower: [{ id: 'r-docs', label: 'Documents & Pages', icon: NAV.documents, route: { view: 'documents' } as Route }, { id: 'r-wi', label: 'Work Items', icon: NAV.workitems, route: { view: 'workitems' } as Route }], extras: [] as NavNode[] } : tree
  const filt = (ns: NavNode[]): NavNode[] => !fq ? ns : ns.flatMap(n => {
    const hit = n.label.toLowerCase().includes(fq)
    const kids = n.children ? filt(n.children) : []
    const idx = hit && n.children ? n.children.filter(c => c.label === 'Index' && !kids.includes(c)) : []
    const ch = [...idx, ...kids]
    return hit || ch.length ? [{ ...n, children: ch.length ? ch : undefined }] : []
  })
  const hlNav = (label: string): ReactNode => { if (!fq) return label; const i = label.toLowerCase().indexOf(fq); if (i < 0) return label; return <>{label.slice(0, i)}<b>{label.slice(i, i + fq.length)}</b>{label.slice(i + fq.length)}</> }
  const navIcon = (n: NavNode, depth: number) => {
    if (!n.icon) return null
    if (n.icon.startsWith('type:')) return <TypeIcon t={n.icon.slice(5)} s={16} />
    if (n.icon === 'folder') return <img className="pd-nav-sic" src={SMALL.space} alt="" />
    return <img className={depth ? 'pd-nav-sic' : 'pd-nav-ic'} src={n.icon} alt="" />
  }
  const renderNode = (n: NavNode, depth: number): ReactNode => {
    const open = fq ? true : !!expanded[n.id]
    const has = !!n.children && n.children.length > 0
    return <li key={n.id}>
      <div className={'pd-nav-row' + (depth ? ' sub' : '') + (n.id === activeId || (n.id === 'repohome' && route.view === 'repohome') ? ' sel' : '')} style={depth ? { paddingLeft: 20 + (depth - 1) * 18 } : undefined}>
        {has ? <button type="button" className={'pd-nav-tw' + (open ? ' open' : '')} aria-label={open ? 'Collapse' : 'Expand'} onClick={() => toggle(n.id)} /> : <span className="pd-nav-tw" />}
        <button type="button" className="pd-nav-btn" onClick={() => { setSelId(n.id); if (n.route) nav(n.route); if (has && !open) toggle(n.id) }} title={n.label}>
          {navIcon(n, depth)}<span className="pd-nav-label">{hlNav(n.label)}</span>{n.badge !== undefined && <span className="pd-nav-badge">{n.badge}</span>}
        </button>
      </div>
      {has && open && <ul>{n.children!.map(c => renderNode(c, depth + 1))}</ul>}
    </li>
  }

  const crumb = useCrumb()

  return <div className={'pd-root' + (admin ? ' pd-admin-mode' : '') + (navOpen ? '' : ' pd-nav-collapsed') + (copilotOpen ? ' pd-copilot-open' : '')}>
    <header className="pd-header">
      {admin
        ? <button type="button" className="pd-logo pd-logo-admin" onClick={() => nav({ view: 'home' })} title="Return to Project" aria-label="Return to Project"><img src={img('ria/images/portal/administration.svg')} alt="" /></button>
        : <button type="button" className="pd-logo" onClick={() => nav({ view: 'home' })} title="Polarion" aria-label="Polarion home"><img src={LOGO.app} width={48} height={48} alt="Polarion" /></button>}
      <ProjectSelector />
      <div className="pd-crumb">
        {crumb.path && <><span className="pd-crumb-path">{crumb.path}</span><span className="pd-crumb-arr" aria-hidden="true" /></>}
        {crumb.icon && <span className={'pd-crumb-ic' + (crumb.big ? ' big' : '')}>{crumb.icon}</span>}
        <span className="pd-crumb-title">{crumb.title}</span>
      </div>
      {!admin && st.canEdit && <button type="button" className="pd-create" onClick={() => st.openDialog(close => <CreateNewDialog onClose={close} />)}>CREATE...</button>}
      <div className="pd-h-right"><img className="pd-siemens-logo" src={LOGO.siemens} alt="SIEMENS" /></div>
    </header>
    {baseline && <div className="pd-baseline-bar"><I n="baseline" /><span>Browsing baseline <b>{baseline.name}</b> · revision {baseline.rev} · {new Date(baseline.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} — all views show the project as it was at that point in time (read-only).</span><button type="button" onClick={() => setBaseline(null)}>Return to HEAD</button></div>}
    {me.license === 'Reviewer' && !baseline && <div className="pd-baseline-bar pd-reviewer-bar"><I n="eye" /><span>Logged in as <b>{me.name}</b> with a <b>Reviewer</b> license – read, comment, approve and sign.</span><button type="button" onClick={() => st.switchUser('amorgan')}>Switch back to Alex Morgan</button></div>}
    <div className="pd-body">
      {admin ? <AdminView navOpen={navOpen} setNavOpen={setNavOpen} /> : <>
        {navOpen ? <nav className="pd-nav" aria-label="Navigation">
          {gear ? <GearPanel onClose={() => setGear(false)} /> : <>
            <div className="pd-nav-top">
              <button type="button" className="pd-nav-gear" title="Settings" onClick={() => setGear(true)}><img src={PORTAL.settings} alt="Settings" /><span className="pd-caret-w" /></button>
              <button type="button" className="pd-nav-star" title="Add to Shortcuts" onClick={() => st.toast('"' + (crumb.title || 'Page') + '" was added to your Shortcuts.', 'info')}><img src={PORTAL.shortcut} alt="Add to Shortcuts" /></button>
              {db.settings.copilot && <button type="button" className={'pd-nav-ai' + (copilotOpen ? ' sel' : '')} title="Polarion Copilot" onClick={() => st.setCopilotOpen(!copilotOpen)}><img src={PORTAL.copilot} alt="Polarion Copilot" /></button>}
              <button type="button" className="pd-nav-hide" title="Hide Navigation" aria-label="Hide Navigation" onClick={() => setNavOpen(false)}><img src={PORTAL.minimize} alt="" /></button>
            </div>
            {colNow && <div className="pd-nav-col"><img src={img('ria/images/details/collection.png')} alt="" /><span>{colNow.name}</span><button type="button" title="Exit Collection" aria-label="Exit Collection" onClick={() => { st.setInCollection(null); nav({ view: 'collections' }) }}>✕</button></div>}
            <NavSearch q={navQ} setQ={setNavQ} onOpen={() => setSearchOpen(true)} />
            {!navQ && <button type="button" className="pd-nav-user" onClick={() => { setSelId('mypolarion'); nav({ view: 'mypolarion' }) }}>
              <span className="pd-nav-avatar"><img src={PORTAL.avatar} alt="" /></span>
              <span className="pd-nav-uname"><small>{me.name}</small><b>My Polarion</b></span>
            </button>}
            <div className="pd-nav-scroll">
              {T.topics.length > 0 && <><ul className="pd-nav-tree">{filt(T.topics).map(n => renderNode(n, 0))}</ul>
              <div className="pd-nav-sep" /></>}
              <ul className="pd-nav-tree">{filt(T.lower).map(n => renderNode(n, 0))}{(more || fq) && filt(T.extras).map(n => renderNode(n, 0))}</ul>
              {!fq && !colNow && <button type="button" className="pd-nav-more" onClick={() => setMore(!more)}><img src={more ? PORTAL.collapseMore : PORTAL.expandMore} alt="" />{more ? 'Collapse' : 'Expand'}</button>}
            </div>
          </>}
        </nav> : <nav className="pd-nav pd-nav-mini" aria-label="Navigation"><button type="button" className="pd-nav-show" title="Show Navigation" aria-label="Show Navigation" onClick={() => setNavOpen(true)} /></nav>}
        <main className="pd-main" id="pd-main"><Content /></main>
      </>}
      {copilotOpen && <CopilotPanel />}
    </div>
    {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
    {dialog}
    <div className="pd-toasts" aria-live="polite">{toasts.map(t => <div key={t.id} className={'pd-toast ' + t.kind}><I n={t.kind === 'warn' ? 'warn' : t.kind === 'info' ? 'info' : 'check'} />{t.text}</div>)}</div>
  </div>
}

function NavSearch({ q, setQ, onOpen }: { q: string; setQ: (s: string) => void; onOpen: () => void }) {
  const { nav, project } = useStore()
  return <>
    <div className={'pd-nav-search' + (q ? ' on' : '')}>
      <I n="search" s={14} />
      <input value={q} placeholder="Search" aria-label="Search" onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { if (q.trim()) nav({ view: 'search', id: q.trim() }); else onOpen() } if (e.key === 'Escape') setQ('') }} />
      {q && <button type="button" className="pd-nav-search-x" title="Clear" onClick={() => setQ('')}><img src={img('ria/images/search_combo_erase.png')} alt="Clear" /></button>}
    </div>
    {q && <div className="pd-nav-search-hint">Press <img src={img('ria/images/enterHint.png')} alt="Enter" /> to search in this project <img className="q" src={img('ria/images/searchHintIcon.png')} alt="" title={'Full-text search in ' + project.name + ' – Work Items, Documents, Pages, Test Runs and attachments'} /></div>}
  </>
}

/** Settings ("gear") panel – replaces the navigator content like in Polarion 2612. */
function GearPanel({ onClose }: { onClose: () => void }) {
  const st = useStore()
  const { db, me } = st
  const [viewOpen, setViewOpen] = useState(false)
  const [langOpen, setLangOpen] = useState(false)
  const [users, setUsers] = useState(false)
  const views = ['Default', 'Requirements Engineer', 'Tester', 'Reviewer']
  const ext = (what: string) => st.toast(what + ' opens on the Siemens website (not available in this demo).', 'info')
  const item = (icon: string, label: string, onClick: () => void) => <button type="button" className="pd-gear-item" onClick={onClick}><img src={icon} alt="" /><span>{label}</span></button>
  return <div className="pd-gear">
    <button type="button" className="pd-gear-hide" onClick={onClose}><img src={PORTAL.settings} alt="" />Hide<span className="pd-caret-w up" /></button>
    {item(PORTAL.logout, 'Logout', st.logout)}
    {item(PORTAL.account, 'My Account', () => st.openDialog(close => <AccountDialog onClose={close} />))}
    {item(PORTAL.manageShortcuts, 'Manage Shortcuts', () => st.openDialog(close => <ManageShortcutsDialog onClose={close} />))}
    {item(PORTAL.admin, 'Administration', () => { onClose(); st.nav({ view: 'admin' }) })}
    {item(PORTAL.help, 'Help', () => st.askCopilot('How do I create a baseline and compare it with the current state?', 'help'))}
    <div className="pd-gear-sep" />
    <button type="button" className="pd-gear-item" onClick={() => setViewOpen(!viewOpen)}><img src={PORTAL.view} alt="" /><span>View:&nbsp;&nbsp;{db.settings.view}</span><span className="pd-caret-w" /></button>
    {viewOpen && <div className="pd-gear-sub">{views.map(v => <button type="button" key={v} className={v === db.settings.view ? 'sel' : ''} onClick={() => { st.act(d => { d.settings.view = v }, 'Switched to the "' + v + '" view'); setViewOpen(false) }}>{v}</button>)}</div>}
    <button type="button" className="pd-gear-item" onClick={() => setLangOpen(!langOpen)}><img src={PORTAL.language} alt="" /><span>Default Language</span><span className="pd-caret-w" /></button>
    {langOpen && <div className="pd-gear-sub">{['Default Language', 'English', 'Deutsch', '日本語', '中文', 'Français'].map(l => <button type="button" key={l} className={l === 'Default Language' ? 'sel' : ''} onClick={() => { setLangOpen(false); if (l !== 'Default Language') st.toast('The demo is available in English only.', 'info') }}>{l}</button>)}</div>}
    <div className="pd-gear-foot">
      <button type="button" onClick={() => ext('Get Support')}>Get Support</button>
      <button type="button" onClick={() => ext('Getting Started')}>Getting Started</button>
      <hr />
      <button type="button" onClick={() => ext("What's New")}>What's New</button>
      <button type="button" onClick={() => ext('Blog with Latest News')}>Blog with Latest News</button>
      <button type="button" onClick={() => ext('Videos & Tutorials')}>Videos &amp; Tutorials</button>
      <button type="button" onClick={() => ext('Community')}>Community</button>
      <button type="button" onClick={() => ext('Download Extensions')}>Download Extensions</button>
      <hr />
      <button type="button" onClick={() => st.openDialog(close => <AboutDialog onClose={close} />)}>About Polarion</button>
      <button type="button" onClick={() => ext('Privacy Statement')}>Privacy Statement</button>
      <hr />
      <button type="button" onClick={() => setUsers(!users)}>Switch User (demo) {users ? '▴' : '▾'}</button>
      {users && db.users.filter(u => u.id !== me.id).map(u => <button type="button" key={u.id} className="pd-gear-user" onClick={() => st.switchUser(u.id)}><Avatar u={u} s={16} />{u.name} – {u.license}</button>)}
      <button type="button" onClick={() => { if (window.confirm('Reset all demo changes to the initial sample data?')) st.reset() }}>Reset Demo Data</button>
      <button type="button" onClick={st.onExit}>Exit Demo</button>
      <div className="pd-gear-ver">Siemens Digital Industry Software<br />Polarion<sup>®</sup> ALM<sup>™</sup> 2612<br />Build: 3.26.12 · interactive demo<br />© 2026 Polarion AG</div>
    </div>
  </div>
}

function ManageShortcutsDialog({ onClose }: { onClose: () => void }) {
  const { db, nav } = useStore()
  return <Dialog title="Manage Shortcuts" onClose={onClose} width={520} footer={<Btn kind="primary" onClick={onClose}>Close</Btn>}>
    {db.recent.length === 0 ? <p className="pd-muted">No shortcuts yet. Use the ☆ button in the navigator to add the current page.</p>
      : <table className="pd-kv"><tbody>{db.recent.map(r => <tr key={r.kind + r.id}><th>{r.kind === 'workitem' ? <TypeIcon t={db.items[r.id]?.type || 'task'} s={14} /> : null} {r.kind}</th><td><button type="button" className="pd-link" onClick={() => { onClose(); nav(r.kind === 'workitem' ? { view: 'workitem', id: r.id } : { view: r.kind as View, id: r.id }) }}>{r.title}</button></td></tr>)}</tbody></table>}
  </Dialog>
}

/** "Create New..." dialog opened by the CREATE... button in the header. */
function CreateNewDialog({ onClose }: { onClose: () => void }) {
  const st = useStore()
  const open = (render: (close: () => void) => ReactNode) => st.openDialog(render)
  const docKinds = ['System Requirement Specification', 'Software Requirement Specification', 'System Test Case Specification', 'Software Test Case Specification', 'Risk Specification', 'Validation and Verification Plan', 'Generic']
  const docIc = (k: string) => k.includes('Test') ? SMALL.docTest : k.includes('Risk') ? SMALL.docRisk : k.includes('Plan') ? SMALL.docTask : k === 'Generic' ? SMALL.docGeneric : SMALL.docSpec
  const space = (k: string) => k.startsWith('Software') ? 'Design' : k.startsWith('System') ? 'Requirements' : k.includes('Risk') ? 'Risks' : k.includes('Plan') ? 'Testing' : '_default'
  const row = (icon: ReactNode, label: string, onClick: () => void) => <button type="button" key={label} className="pd-cn-item" onClick={onClick} title={label}>{icon}<span>{label}</span></button>
  return <Dialog title="Create New..." onClose={onClose} width={800} footer={<button type="button" className="pd-cn-cancel" onClick={onClose}>Cancel</button>}>
    <div className="pd-cn">
      <div className="pd-cn-col"><h4>Work Item</h4>
        {TYPES.map(t => row(<TypeIcon t={t.id} s={16} />, t.name, () => open(close => <CreateItemDialog type={t.id as TypeId} onClose={close} />)))}
      </div>
      <div className="pd-cn-col"><h4>Document</h4>
        {row(<img src={img('ria/images/documents/typeMsWord16.svg')} alt="" />, 'Word Import', () => open(close => <ImportWordDialog onClose={close} />))}
        {row(<img src={img('ria/images/dle/operations/actionExport16.svg')} alt="" />, 'ReqIF Export', () => { onClose(); st.toast('Open a Document and use Export ▸ ReqIF to export it.', 'info') })}
        {row(<img src={img('ria/images/dle/operations/actionImport16.svg')} alt="" />, 'ReqIF Import', () => open(close => <ImportWordDialog onClose={close} />))}
        <div className="pd-cn-sep" />
        {docKinds.map(k => row(<img src={docIc(k)} alt="" />, k, () => open(close => <CreateDocDialog space={space(k)} onClose={close} />)))}
      </div>
      <div className="pd-cn-col"><h4>Other</h4>
        {row(<img src={SMALL.richpage} alt="" />, 'LiveReport Page', () => { onClose(); st.nav({ view: 'pages' }); st.toast('Use "New Page" in Reports to create a LiveReport page.', 'info') })}
        {row(<img src={SMALL.richpage} alt="" />, 'Info Page', () => { onClose(); st.nav({ view: 'pages' }) })}
        {row(<span className="pd-cn-folder" />, 'Space', () => { onClose(); st.toast('Spaces are created from Documents & Pages ▸ New Space.', 'info') })}
        <div className="pd-cn-sep" />
        {row(<img src={img('ria/images/topicIconsSmallDark/plans.svg')} alt="" />, 'Plan', () => open(close => <CreatePlanDialog onClose={close} />))}
        {row(<img src={img('ria/images/topicIconsSmallDark/testruns.svg')} alt="" />, 'Test Run', () => open(close => <CreateRunDialog onClose={close} />))}
        {row(<img src={img('ria/images/topicIconsSmallDark/collectionsTopic.svg')} alt="" />, 'Collection', () => { onClose(); st.nav({ view: 'collections' }) })}
        {row(<img src={img('ria/images/actions/baseline.png')} alt="" />, 'Baseline', () => open(close => <CreateBaselineDialog onClose={close} />))}
      </div>
    </div>
  </Dialog>
}

function Content() {
  const { route, db } = useStore()
  switch (route.view) {
    case 'home': return <ProjectHome />
    case 'repohome': return <RepoHome />
    case 'mypolarion': return <MyPolarionPage />
    case 'workitems': return <WorkItemsView />
    case 'workitem': return <WorkItemPage id={route.id || ''} />
    case 'documents': return <DocumentsView />
    case 'doc': return <DocView id={route.id || ''} />
    case 'pages': return <PagesView />
    case 'page': return route.id === 'home' && route.sub !== 'widgets' ? <DashboardPage /> : db.pages[route.id || '']?.tmpl ? <TemplateReport page={db.pages[route.id || '']} /> : <PageView id={route.id || ''} />
    case 'plans': return <PlansView />
    case 'plan': return <PlanView id={route.id || ''} />
    case 'testruns': return <TestRunsView />
    case 'testrun': return <TestRunView id={route.id || ''} sub={route.sub} />
    case 'collections': return <CollectionsView />
    case 'collection': return <CollectionView id={route.id || ''} />
    case 'baselines': return <BaselinesView />
    case 'builds': return <BuildsView />
    case 'repository': return <RepositoryView />
    case 'timesheet': return <TimesheetView />
    case 'wiki': return <WikiView />
    case 'variants': return <VariantsView />
    case 'search': return <SearchView />
    case 'traceability': return <TraceabilityView />
    default: return <PageView id="home" />
  }
}

/** Header breadcrumb: "[path ▸] [icon] title" like Polarion 2612. */
function useCrumb(): { path?: string; title?: string; icon?: ReactNode; big?: boolean } {
  const { route, db, items } = useStore()
  const r = route
  const big = (src: string, title: string, path?: string) => ({ path, title, icon: <img src={src} alt="" />, big: true })
  const small = (src: string, title?: string, path?: string) => ({ path, title, icon: <img src={src} alt="" /> })
  switch (r.view) {
    case 'home': return big(NAV.home, 'Home')
    case 'mypolarion': return big(img('ria/images/topicIcons/users.svg'), 'My Polarion')
    case 'repohome': return big(NAV.home, 'Home')
    case 'workitems': return r.sub?.startsWith('type:') ? { path: 'Work Items', title: typeDef(r.sub.slice(5)).name, icon: <TypeIcon t={r.sub.slice(5)} s={16} /> } : big(NAV.workitems, 'Work Items')
    case 'workitem': { const w = items[r.id || '']; return { title: w ? `${w.id} - ${w.title}` : r.id, icon: w ? <TypeIcon t={w.type} s={16} /> : undefined } }
    case 'documents': return r.id ? small(SMALL.index, 'Index', spaceLabel(r.id)) : big(NAV.documents, 'Documents & Pages')
    case 'doc': { const d = db.docs[r.id || '']; return small(docIcon(d?.docType), d?.title, spaceLabel(d?.space)) }
    case 'page': { const p = db.pages[r.id || '']; return r.id === 'home' ? small(SMALL.richpage, 'Dashboard', 'Default Space') : small(SMALL.richpage, p?.title, spaceLabel(p?.space)) }
    case 'pages': return big(NAV.reports, 'Reports')
    case 'plans': return big(NAV.plans, 'Plans')
    case 'plan': return small(img('ria/images/topicIconsSmallDark/plans.svg'), db.plans[r.id || '']?.name, 'Plans')
    case 'testruns': return big(NAV.testruns, 'Test Runs')
    case 'testrun': return small(img('ria/images/topicIconsSmallDark/testruns.svg'), db.runs[r.id || ''] ? `${r.id} - ${db.runs[r.id || ''].title}` : r.id, 'Test Runs')
    case 'collections': return big(NAV.collections, 'Collections')
    case 'collection': return small(img('ria/images/topicIconsSmallDark/collectionsTopic.svg'), db.collections[r.id || '']?.name, 'Collections')
    case 'baselines': return big(NAV.baselines, 'Baselines')
    case 'builds': return big(NAV.builds, 'Builds')
    case 'repository': return big(NAV.repository, 'Repository')
    case 'timesheet': return big(NAV.timesheet, 'Timesheet')
    case 'wiki': return big(NAV.wiki, 'Classic Wiki')
    case 'variants': return big(NAV.variants, 'Variants')
    case 'search': return big(NAV.search, 'Search')
    case 'traceability': { const t = r.sub || r.id || 'matrix'; return big(NAV.traceability, ({ matrix: 'Traceability Matrix', chain: 'Traceability Table Plus', impact: 'Impact Analysis', suspect: 'Suspect Links' } as Record<string, string>)[t] || 'Traceability Matrix') }
    case 'admin': return { title: ADMIN_LABELS[r.id || 'overview'] || 'Project', icon: <span className="pd-crumb-folder" />, big: true }
    default: return {}
  }
}

export function PolarionMark() {
  return <img src={LOGO.app} width={40} height={40} alt="Polarion" />
}

function ProjectSelector() {
  const st = useStore()
  const { db, project, nav } = st
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  const openDlg = () => { setOpen(false); st.openDialog(close => <OpenProjectDialog onClose={close} />) }
  const recent = [...db.projects.filter(p => p.id !== project.id), project]
  return <div className="pd-psel" ref={ref}>
    {st.route.view === 'repohome' ? <button type="button" className="pd-psel-btn repo" onClick={() => setOpen(!open)} aria-expanded={open} title="Default Repository"><b>Default Repository</b><span className="pd-caret-w" /></button> : <button type="button" className="pd-psel-btn" style={{ background: project.color }} onClick={() => setOpen(!open)} aria-expanded={open} title={project.group.join(' / ') + ' / ' + project.name}>
      <img className="pd-psel-vm" src={NAV.vmodel} alt="" />
      <b>{project.name}</b>
      <span className="pd-caret-w" />
    </button>}
    {open && <div className="pd-psel-pop pd-pp">
      <div className="pd-pp-h"><i>Recent</i><span /></div>
      {recent.slice(0, -1).map(p => <button type="button" key={p.id} className="pd-pp-i" onClick={() => { setOpen(false); nav({ view: 'home' }, p.id) }}><img src={img('ria/images/projectlist/project_closed.gif')} alt="" />{p.name}</button>)}
      <button type="button" className="pd-pp-i" onClick={() => { setOpen(false); nav({ view: 'repohome' }) }}><img src={img('ria/images/repository_persp.gif')} alt="" />Repository</button>
      <button type="button" className="pd-pp-i" onClick={() => { setOpen(false); nav({ view: 'home' }) }}><img src={img('ria/images/projectlist/project_closed.gif')} alt="" />{project.name}</button>
      <div className="pd-pp-h"><i>Actions</i><span /></div>
      <button type="button" className="pd-pp-i act" onClick={() => { setOpen(false); st.toast('The New Project wizard (template, location, ID) is not available in this demo', 'info') }}><img src={img('ria/images/control/new_project.gif')} alt="" />Create New Project</button>
      <button type="button" className="pd-pp-i act" onClick={openDlg}><img src={img('ria/images/openProject.png')} alt="" />Open Project or Project Group</button>
    </div>}
  </div>
}

function OpenProjectDialog({ onClose }: { onClose: () => void }) {
  const st = useStore()
  const { db, project, nav, me } = st
  const [tab, setTab] = useState<'all' | 'my'>('all')
  const [q, setQ] = useState('')
  const [shut, setShut] = useState<Record<string, boolean>>({})
  const ps = db.projects.filter(p => (tab === 'all' || p.lead === me.id || p.id === project.id) && (!q || p.name.toLowerCase().includes(q.toLowerCase())))
  const groups: Record<string, typeof ps> = {}
  ps.forEach(p => { const g = p.group.join(' / '); (groups[g] = groups[g] || []).push(p) })
  const go = (id: string) => { onClose(); nav({ view: 'home' }, id) }
  return <Dialog title="Open Project or Project Group" onClose={onClose} width={575} footer={<button type="button" className="pd-op-cancel" onClick={onClose}>Cancel</button>}>
    <div className="pd-op">
      <div className="pd-op-l">
        <div className="pd-op-tabs"><b>Show:</b><button type="button" className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>All Projects</button><button type="button" className={tab === 'my' ? 'on' : ''} onClick={() => setTab('my')}>My Projects</button></div>
        <div className="pd-op-tree">
          <div className="pd-op-filter"><img src={img('ria/images/filter.png')} alt="" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Type filter text" aria-label="Filter projects" /></div>
          <div className="pd-op-n"><img src={img('ria/images/repository_persp.gif')} alt="" /><span>Default Repository</span></div>
          {Object.entries(groups).map(([g, list]) => <div key={g}>
            <div className="pd-op-n l1"><button type="button" className="pd-op-tw" onClick={() => setShut(s => ({ ...s, [g]: !s[g] }))}>{shut[g] ? '▸' : '▾'}</button><span className="pd-op-folder" /><span>{g}</span></div>
            {!shut[g] && list.map(p => <button type="button" key={p.id} className={'pd-op-n l2' + (p.id === project.id ? ' sel' : '')} onClick={() => go(p.id)}><img src={img('ria/images/projectlist/project_closed.gif')} alt="" /><span>{p.name}</span></button>)}
          </div>)}
        </div>
      </div>
      <div className="pd-op-r">
        <div className="pd-op-hint"><b>You can open the scope of the information you want to work with:</b><div><img src={img('ria/images/projectlist/project_closed.gif')} alt="" />Project</div><div><span className="pd-op-folder" />Project Group</div><div><img src={img('ria/images/repository_persp.gif')} alt="" />SVN Repository</div></div>
        <div className="pd-op-act"><b>Actions</b><button type="button" onClick={() => st.toast('The New Project wizard is not available in this demo', 'info')}><img src={img('ria/images/control/new_project.gif')} alt="" />Create New Project</button></div>
      </div>
    </div>
  </Dialog>
}

function AccountDialog({ onClose }: { onClose: () => void }) {
  const { me } = useStore()
  return <Dialog title="My Account" icon="me" onClose={onClose} footer={<Btn kind="primary" onClick={onClose}>Close</Btn>} width={520}>
    <div className="pd-account"><Avatar u={me} s={56} /><div><h3>{me.name}</h3><div className="pd-muted">{me.role} · {me.email}</div></div></div>
    <table className="pd-kv"><tbody>
      <tr><th>User ID</th><td>{me.id}</td></tr><tr><th>License</th><td>Polarion {me.license}{me.license !== 'Reviewer' ? ' (named)' : ''}</td></tr>
      <tr><th>Global roles</th><td>{me.admin ? 'admin, user' : 'user'}</td></tr><tr><th>Project roles (Drive Pilot)</th><td>{me.admin ? 'project_admin, project_assignable' : 'project_assignable'}</td></tr>
      <tr><th>Language / Date format</th><td>English (United States) · MMM d, yyyy</td></tr><tr><th>Notifications</th><td>E-mail on assignment, comments and approvals</td></tr>
      <tr><th>Copilot license</th><td>Polarion Copilot (named user)</td></tr>
    </tbody></table>
  </Dialog>
}
function AboutDialog({ onClose }: { onClose: () => void }) {
  return <Dialog title="About Polarion" icon="info" onClose={onClose} width={480} footer={<Btn kind="primary" onClick={onClose}>Close</Btn>}>
    <div className="pd-about"><PolarionMark /><div><h3>Polarion ALM 2612</h3><div className="pd-muted">Interactive product demonstration with fictitious sample data.</div></div></div>
    <table className="pd-kv"><tbody><tr><th>Version</th><td>2612 (3.26.12)</td></tr><tr><th>Server</th><td>polarion.drivepilot.example (demo)</td></tr><tr><th>Repository</th><td>Subversion · revision HEAD</td></tr><tr><th>Licenses</th><td>ALM, REQ, QA, PRO, Reviewer, Copilot, VARIANTS</td></tr></tbody></table>
  </Dialog>
}

function SearchOverlay({ onClose }: { onClose: () => void }) {
  const { db, project, nav } = useStore()
  const [q, setQ] = useState('')
  const t = q.trim().toLowerCase()
  const wi = t ? Object.values(db.items).filter(w => (w.id + ' ' + w.title + ' ' + stripHtml(w.description)).toLowerCase().includes(t)).slice(0, 8) : []
  const docs = t ? Object.values(db.docs).filter(d => d.title.toLowerCase().includes(t)).slice(0, 4) : []
  const runs = t ? Object.values(db.runs).filter(r => (r.id + ' ' + r.title).toLowerCase().includes(t)).slice(0, 3) : []
  const go = () => { onClose(); nav({ view: 'search', id: q }) }
  return <div className="pd-glass pd-search-glass" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="pd-search-pop" onKeyDown={e => { if (e.key === 'Escape') onClose() }}>
      <div className="pd-search-in"><I n="search" s={20} /><input autoFocus value={q} placeholder={`Search Work Items, Documents, Pages and Test Runs in ${project.name} and other projects…`} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') go(); if (e.key === 'Escape') onClose() }} /><kbd>Enter</kbd></div>
      {!t && <div className="pd-search-hint">Try <button type="button" onClick={() => setQ('torque')}>torque</button> <button type="button" onClick={() => setQ('pedestrian')}>pedestrian</button> <button type="button" onClick={() => setQ('DP-8')}>DP-8</button> <button type="button" onClick={() => setQ('Euro NCAP')}>Euro NCAP</button></div>}
      {wi.length > 0 && <div className="pd-search-grp"><div className="pd-search-gh">Work Items</div>{wi.map(w => <button type="button" key={w.id} onClick={() => { onClose(); nav({ view: 'workitem', id: w.id }, w.project) }}><TypeIcon t={w.type} s={15} /><b>{w.id}</b><span>{w.title}</span><small>{db.projects.find(p => p.id === w.project)?.name}</small></button>)}</div>}
      {docs.length > 0 && <div className="pd-search-grp"><div className="pd-search-gh">Documents</div>{docs.map(d => <button type="button" key={d.id} onClick={() => { onClose(); nav({ view: 'doc', id: d.id }, d.project) }}><I n="doc" /><span>{d.title}</span><small>{d.space}</small></button>)}</div>}
      {runs.length > 0 && <div className="pd-search-grp"><div className="pd-search-gh">Test Runs</div>{runs.map(r => <button type="button" key={r.id} onClick={() => { onClose(); nav({ view: 'testrun', id: r.id }) }}><I n="test" /><b>{r.id}</b><span>{r.title}</span><small>{relTime(r.created)}</small></button>)}</div>}
      {t && <button type="button" className="pd-search-all" onClick={go}>Show all results for “{q}” <I n="right" s={12} /></button>}
    </div>
  </div>
}
