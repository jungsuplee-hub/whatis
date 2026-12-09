import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useStore, useProjectItems, type Route, type View } from './store'
import { I, Avatar, Menu, TypeIcon, Dialog, Btn, relTime, type MenuItem } from './ui'
import { TYPES, typeDef, stripHtml, type TypeId } from './model'
import { WorkItemsView, WorkItemPage } from './WorkItems'
import { CreateItemDialog } from './WorkItemForm'
import { DocumentsView, DocView, CreateDocDialog } from './Documents'
import { TestRunsView, TestRunView, CreateRunDialog } from './Testing'
import { PlansView, PlanView, TimesheetView, CreatePlanDialog } from './Planning'
import { MyPolarion, PagesView, PageView, TraceabilityView } from './Reports'
import { BaselinesView, CollectionsView, CollectionView, BuildsView, RepositoryView, VariantsView, WikiView, SearchView, CreateBaselineDialog } from './Config'
import { AdminView, ADMIN_LABELS } from './Admin'
import { CopilotPanel } from './Copilot'

interface NavNode { id: string; label: string; icon: string; route?: Route; children?: NavNode[]; badge?: number | string }

export function Shell() {
  const st = useStore()
  const { db, project, route, nav, me, baseline, setBaseline, copilotOpen, setCopilotOpen, dialog, toasts } = st
  const [navOpen, setNavOpen] = useState(true)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ documents: true, workitems: false, plans: false })
  const [searchOpen, setSearchOpen] = useState(false)
  const projectItems = useProjectItems()
  const admin = route.view === 'admin'
  useEffect(() => {
    const sp = route.view === 'doc' ? db.docs[route.id || '']?.space : route.view === 'page' ? db.pages[route.id || '']?.space : undefined
    if (sp) setExpanded(e => (e['space:' + sp] && e.documents ? e : { ...e, documents: true, ['space:' + sp]: true }))
    if (route.view === 'plan') setExpanded(e => (e.plans ? e : { ...e, plans: true }))
  }, [route.view, route.id]) // eslint-disable-line react-hooks/exhaustive-deps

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

  const docsBySpace = useMemo(() => {
    const m: Record<string, { id: string; title: string; page?: boolean }[]> = {}
    Object.values(db.docs).filter(d => d.project === project.id).forEach(d => { (m[d.space] = m[d.space] || []).push({ id: d.id, title: d.title }) })
    Object.values(db.pages).filter(p => p.project === project.id && p.id !== 'home').forEach(p => { (m[p.space] = m[p.space] || []).push({ id: p.id, title: p.title, page: true }) })
    return m
  }, [db.docs, db.pages, project.id])

  const view = db.settings.view
  const show = (id: string) => {
    if (view === 'Requirements Engineer') return ['home', 'documents', 'workitems', 'traceability', 'baselines', 'collections', 'reports', 'variants'].includes(id)
    if (view === 'Tester') return ['home', 'documents', 'workitems', 'testruns', 'builds', 'reports', 'traceability'].includes(id)
    if (view === 'Reviewer') return ['home', 'documents', 'workitems', 'reports', 'mypolarion'].includes(id)
    return true
  }
  const counts = (t: string) => projectItems.filter(w => w.type === t).length
  const allNodes: NavNode[] = [
    { id: 'home', label: 'Home', icon: 'home', route: { view: 'home' } },
    { id: 'mypolarion', label: 'My Polarion', icon: 'me', route: { view: 'mypolarion' } },
    { id: 'documents', label: 'Documents & Pages', icon: 'doc', route: { view: 'documents' }, children: Object.entries(docsBySpace).sort(([a], [b]) => (a === '_default' ? -1 : b === '_default' ? 1 : a.localeCompare(b))).map(([space, ds]) => ({ id: 'space:' + space, label: space === '_default' ? 'Default Space' : space, icon: 'folder', route: { view: 'documents', id: space }, children: ds.map(d => ({ id: (d.page ? 'page:' : 'doc:') + d.id, label: d.title, icon: d.page ? 'page' : 'doc', route: d.page ? { view: 'page', id: d.id } : { view: 'doc', id: d.id } })) })) },
    { id: 'workitems', label: 'Work Items', icon: 'items', route: { view: 'workitems' }, children: TYPES.filter(t => counts(t.id) > 0).map(t => ({ id: 'type:' + t.id, label: t.name, icon: 'type:' + t.id, route: { view: 'workitems', sub: 'type:' + t.id }, badge: counts(t.id) })) },
    { id: 'traceability', label: 'Traceability', icon: 'matrix', route: { view: 'traceability' } },
    { id: 'plans', label: 'Plans', icon: 'plan', route: { view: 'plans' }, children: Object.values(db.plans).filter(p => p.project === project.id && !p.parent).map(p => ({ id: 'plan:' + p.id, label: p.name, icon: 'plan', route: { view: 'plan', id: p.id }, children: Object.values(db.plans).filter(c => c.parent === p.id).map(c => ({ id: 'plan:' + c.id, label: c.name, icon: 'calendar', route: { view: 'plan', id: c.id } })) })) },
    { id: 'testruns', label: 'Test Runs', icon: 'test', route: { view: 'testruns' }, badge: Object.values(db.runs).filter(r => r.project === project.id && ['open', 'inProgress'].includes(r.status)).length || undefined },
    { id: 'collections', label: 'Collections', icon: 'collection', route: { view: 'collections' } },
    { id: 'baselines', label: 'Baselines', icon: 'baseline', route: { view: 'baselines' } },
    { id: 'reports', label: 'Reports', icon: 'chart', route: { view: 'pages' } },
    { id: 'variants', label: 'Variants', icon: 'variants', route: { view: 'variants' } },
    { id: 'builds', label: 'Builds', icon: 'build', route: { view: 'builds' } },
    { id: 'repository', label: 'Repository', icon: 'repo', route: { view: 'repository' } },
    { id: 'timesheet', label: 'Timesheet', icon: 'clock', route: { view: 'timesheet' } },
    { id: 'wiki', label: 'Classic Wiki', icon: 'wiki', route: { view: 'wiki' } },
  ]
  const tree = allNodes.filter(n => show(n.id))

  const isActive = (n: NavNode) => {
    if (!n.route) return false
    const r = n.route
    if (n.id.startsWith('type:')) return route.view === 'workitems' && route.sub === r.sub
    if (n.id === 'workitems') return (route.view === 'workitems' && !route.sub) || route.view === 'workitem'
    if (n.id === 'documents') return route.view === 'documents' && !route.id
    if (n.id === 'reports') return route.view === 'pages'
    if (n.id === 'plans') return route.view === 'plans'
    if (n.id === 'testruns') return route.view === 'testruns' || route.view === 'testrun'
    if (n.id === 'collections') return route.view === 'collections' || route.view === 'collection'
    return r.view === route.view && (r.id || '') === (route.id || '')
  }
  const renderNode = (n: NavNode, depth: number): ReactNode => {
    const open = expanded[n.id]
    return <li key={n.id}>
      <div className={'pd-nav-row' + (isActive(n) ? ' sel' : '')} style={{ paddingLeft: 10 + depth * 16 }}>
        {n.children && n.children.length > 0 ? <button type="button" className="pd-nav-tw" aria-label={open ? 'Collapse' : 'Expand'} onClick={() => setExpanded(e => ({ ...e, [n.id]: !open }))}><I n={open ? 'down' : 'right'} s={12} /></button> : <span className="pd-nav-tw" />}
        <button type="button" className="pd-nav-btn" onClick={() => { if (n.route) nav(n.route); if (n.children && !open && depth === 0) setExpanded(e => ({ ...e, [n.id]: true })) }} title={n.label}>
          {n.icon.startsWith('type:') ? <TypeIcon t={n.icon.slice(5)} s={15} /> : <I n={n.icon} s={depth ? 15 : 17} />}
          <span className="pd-nav-label">{n.label}</span>{n.badge !== undefined && <span className="pd-nav-badge">{n.badge}</span>}
        </button>
      </div>
      {n.children && open && <ul>{n.children.map(c => renderNode(c, depth + 1))}</ul>}
    </li>
  }

  const crumb = useCrumb()
  const createItems: MenuItem[] = [
    { label: 'Work Item', header: true },
    ...TYPES.filter(t => !['unittestcase'].includes(t.id)).map(t => ({ label: t.name, icon: <TypeIcon t={t.id} s={14} />, onClick: () => st.openDialog(close => <CreateItemDialog type={t.id as TypeId} onClose={close} />) })),
    { label: '', sep: true },
    { label: 'Document', icon: 'doc', onClick: () => st.openDialog(close => <CreateDocDialog onClose={close} />) },
    { label: 'Test Run', icon: 'test', onClick: () => st.openDialog(close => <CreateRunDialog onClose={close} />) },
    { label: 'Plan', icon: 'plan', onClick: () => st.openDialog(close => <CreatePlanDialog onClose={close} />) },
    { label: 'Baseline', icon: 'baseline', onClick: () => st.openDialog(close => <CreateBaselineDialog onClose={close} />) },
  ]

  return <div className={'pd-root' + (admin ? ' pd-admin-mode' : '') + (navOpen ? '' : ' pd-nav-collapsed') + (copilotOpen ? ' pd-copilot-open' : '')}>
    <header className="pd-header">
      <div className="pd-h-left">
        <button type="button" className="pd-logo" onClick={() => nav({ view: 'home' })} title="Polarion – project home" aria-label="Polarion home"><PolarionMark /></button>
        <ProjectSelector />
      </div>
      <div className="pd-crumb">
        {crumb.path && <span className="pd-crumb-path">{crumb.path}</span>}
        {crumb.title && <span className="pd-crumb-title">{crumb.icon}{crumb.title}</span>}
        {crumb.copy && <button type="button" className="pd-crumb-copy" title="Copy link" onClick={() => { try { navigator.clipboard.writeText(window.location.href) } catch { /* clipboard blocked */ } st.toast('Link copied to clipboard') }}><I n="link" /></button>}
      </div>
      {!admin && st.canEdit && <Menu width={230} items={createItems} trigger={(_o, t) => <button type="button" className="pd-create" onClick={t}><I n="plus" s={14} />Create<I n="down" s={12} /></button>} />}
      <div className="pd-h-right">
        <button type="button" className="pd-hbtn" title="Search (Ctrl+K)" aria-label="Search" onClick={() => setSearchOpen(true)}><I n="search" s={18} /></button>
        <Menu align="right" width={320} items={() => db.recent.length ? db.recent.map(r => ({ label: r.title, icon: r.kind === 'workitem' ? <TypeIcon t={db.items[r.id]?.type || 'task'} s={14} /> : r.kind, onClick: () => nav(r.kind === 'workitem' ? { view: 'workitem', id: r.id } : { view: r.kind as View, id: r.id }) })) : [{ label: 'No recently opened objects', disabled: true }]}
          trigger={(_o, t) => <button type="button" className="pd-hbtn" title="Recently opened" aria-label="Recently opened" onClick={t}><I n="history" s={18} /></button>} />
        <span className="pd-siemens" aria-label="Siemens">SIEMENS</span>
        {db.settings.copilot && <button type="button" className={'pd-ai-entry' + (copilotOpen ? ' sel' : '')} title="Polarion Copilot" aria-label="Polarion Copilot" onClick={() => setCopilotOpen(!copilotOpen)}><I n="ai" s={20} /></button>}
        <UserMenu />
      </div>
    </header>
    {baseline && <div className="pd-baseline-bar"><I n="baseline" /><span>Browsing baseline <b>{baseline.name}</b> · revision {baseline.rev} · {new Date(baseline.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} — all views show the project as it was at that point in time (read-only).</span><button type="button" onClick={() => setBaseline(null)}>Return to HEAD</button></div>}
    {me.license === 'Reviewer' && !baseline && <div className="pd-baseline-bar pd-reviewer-bar"><I n="eye" /><span>Logged in as <b>{me.name}</b> with a <b>Reviewer</b> license – read, comment, approve and sign.</span><button type="button" onClick={() => st.switchUser('amorgan')}>Switch back to Alex Morgan</button></div>}
    <div className="pd-body">
      {admin ? <AdminView navOpen={navOpen} setNavOpen={setNavOpen} /> : <>
        <nav className="pd-nav" aria-label="Navigation">
          <div className="pd-nav-scroll"><ul className="pd-nav-tree">{tree.map(n => renderNode(n, 0))}</ul></div>
          <div className="pd-nav-foot">
            <div className="pd-nav-sep" />
            <div className={'pd-nav-row'}><span className="pd-nav-tw" /><button type="button" className="pd-nav-btn" onClick={() => nav({ view: 'admin' })}><I n="admin" s={17} /><span className="pd-nav-label">Administration</span></button></div>
            <button type="button" className="pd-nav-collapse" onClick={() => setNavOpen(!navOpen)}><I n={navOpen ? 'collapse' : 'expand'} s={14} /><span>{navOpen ? 'COLLAPSE' : ''}</span></button>
          </div>
        </nav>
        <main className="pd-main" id="pd-main"><Content /></main>
      </>}
      {copilotOpen && <CopilotPanel />}
    </div>
    {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
    {dialog}
    <div className="pd-toasts" aria-live="polite">{toasts.map(t => <div key={t.id} className={'pd-toast ' + t.kind}><I n={t.kind === 'warn' ? 'warn' : t.kind === 'info' ? 'info' : 'check'} />{t.text}</div>)}</div>
  </div>
}

function Content() {
  const { route } = useStore()
  switch (route.view) {
    case 'home': return <PageView id="home" />
    case 'mypolarion': return <MyPolarion />
    case 'workitems': return <WorkItemsView />
    case 'workitem': return <WorkItemPage id={route.id || ''} />
    case 'documents': return <DocumentsView />
    case 'doc': return <DocView id={route.id || ''} />
    case 'pages': return <PagesView />
    case 'page': return <PageView id={route.id || ''} />
    case 'plans': return <PlansView />
    case 'plan': return <PlanView id={route.id || ''} />
    case 'testruns': return <TestRunsView />
    case 'testrun': return <TestRunView id={route.id || ''} />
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

function useCrumb(): { path?: string; title?: string; icon?: ReactNode; copy?: boolean } {
  const { route, db, items } = useStore()
  const r = route
  switch (r.view) {
    case 'home': return { path: 'Home', title: 'Project Dashboard' }
    case 'mypolarion': return { title: 'My Polarion' }
    case 'workitems': return { path: 'Work Items', title: r.sub?.startsWith('type:') ? typeDef(r.sub.slice(5)).name : 'All Work Items' }
    case 'workitem': { const w = items[r.id || '']; return { path: 'Work Items', title: w ? `${w.id} - ${w.title}` : r.id, icon: w ? <TypeIcon t={w.type} s={16} /> : undefined, copy: true } }
    case 'documents': return { path: 'Documents & Pages', title: r.id ? (r.id === '_default' ? 'Default Space' : r.id) : 'All Spaces' }
    case 'doc': { const d = db.docs[r.id || '']; return { path: 'Documents & Pages / ' + (d?.space === '_default' ? 'Default Space' : d?.space || ''), title: d?.title, icon: <I n="doc" s={16} />, copy: true } }
    case 'page': { const p = db.pages[r.id || '']; return { path: 'Documents & Pages / ' + (p?.space === '_default' ? 'Default Space' : p?.space || ''), title: p?.title, icon: <I n="page" s={16} />, copy: true } }
    case 'pages': return { path: 'Reports', title: 'LiveReport Pages' }
    case 'plans': return { path: 'Plans', title: 'All Plans' }
    case 'plan': return { path: 'Plans', title: db.plans[r.id || '']?.name, icon: <I n="plan" s={16} />, copy: true }
    case 'testruns': return { path: 'Test Runs', title: 'All Test Runs' }
    case 'testrun': return { path: 'Test Runs', title: db.runs[r.id || ''] ? `${r.id} - ${db.runs[r.id || ''].title}` : r.id, icon: <I n="test" s={16} />, copy: true }
    case 'collections': return { path: 'Collections', title: 'All Collections' }
    case 'collection': return { path: 'Collections', title: db.collections[r.id || '']?.name, icon: <I n="collection" s={16} /> }
    case 'baselines': return { path: 'Baselines', title: 'Project Baselines' }
    case 'builds': return { path: 'Builds', title: 'Builds' }
    case 'repository': return { path: 'Repository', title: 'Revisions & Merge Requests' }
    case 'timesheet': return { path: 'Timesheet', title: 'My Work Reports' }
    case 'wiki': return { path: 'Classic Wiki', title: 'Drive Pilot Wiki' }
    case 'variants': return { path: 'Variants', title: 'Feature Model & Variants' }
    case 'search': return { path: 'Search', title: 'Site Search' }
    case 'traceability': { const t = r.sub || r.id || 'matrix'; return { path: 'Traceability', title: ({ matrix: 'Traceability Matrix', chain: 'Traceability Table Plus', impact: 'Impact Analysis', suspect: 'Suspect Links' } as Record<string, string>)[t] || 'Traceability Matrix' } }
    case 'admin': return { path: 'Administration', title: ADMIN_LABELS[r.id || 'overview'] || 'Project Administration' }
    default: return {}
  }
}

export function PolarionMark() {
  return <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><defs><linearGradient id="pdlg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#00FFB9" /><stop offset="1" stopColor="#00C1CC" /></linearGradient></defs><path d="M14 2.5 24 8.3v11.4L14 25.5 4 19.7V8.3z" fill="none" stroke="url(#pdlg)" strokeWidth="2.2" strokeLinejoin="round" /><path d="M10.5 19.5V8.8h4.4a3.4 3.4 0 0 1 0 6.8h-4.4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

function ProjectSelector() {
  const { db, project, nav } = useStore()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  const groups: Record<string, typeof db.projects> = {}
  db.projects.filter(p => p.name.toLowerCase().includes(q.toLowerCase())).forEach(p => { const g = p.group.join(' / '); (groups[g] = groups[g] || []).push(p) })
  return <div className="pd-psel" ref={ref}>
    <button type="button" className="pd-psel-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
      <span className="pd-proj-ic" style={{ background: project.color }}>{project.prefix}</span>
      <span className="pd-psel-txt"><small>{project.group.join(' / ')}</small><b>{project.name}</b></span>
      <I n="down" s={12} />
    </button>
    {open && <div className="pd-psel-pop">
      <div className="pd-psel-search"><I n="search" /><input autoFocus placeholder="Filter projects" value={q} onChange={e => setQ(e.target.value)} /></div>
      <div className="pd-psel-tree">
        <div className="pd-psel-root"><I n="globe" />Repository</div>
        {Object.entries(groups).map(([g, ps]) => <div key={g} className="pd-psel-group"><div className="pd-psel-gname"><I n="folder" />{g}</div>
          {ps.map(p => <button type="button" key={p.id} className={'pd-psel-item' + (p.id === project.id ? ' sel' : '')} onClick={() => { setOpen(false); nav({ view: 'home' }, p.id) }}><span className="pd-proj-ic sm" style={{ background: p.color }}>{p.prefix}</span><span><b>{p.name}</b><small>{p.description}</small></span></button>)}
        </div>)}
      </div>
    </div>}
  </div>
}

function UserMenu() {
  const st = useStore()
  const { me, db } = st
  const views = ['Default', 'Requirements Engineer', 'Tester', 'Reviewer']
  return <Menu align="right" width={260} items={() => [
    { label: me.name + ' · ' + me.role, header: true },
    { label: 'My Polarion', icon: 'me', onClick: () => st.nav({ view: 'mypolarion' }) },
    { label: 'My Account & Settings', icon: 'admin', onClick: () => st.openDialog(close => <AccountDialog onClose={close} />) },
    { label: 'View: ' + db.settings.view, header: true },
    ...views.map(v => ({ label: v, checked: db.settings.view === v, onClick: () => st.act(d => { d.settings.view = v }, 'Switched to the "' + v + '" view') })),
    { label: 'Log in as (demo)', header: true },
    ...db.users.filter(u => u.id !== me.id).slice(0, 7).map(u => ({ label: `${u.name} – ${u.license}`, icon: <Avatar u={u} s={16} />, onClick: () => st.switchUser(u.id) })),
    { label: '', sep: true },
    { label: 'Keyboard Shortcuts', icon: 'key', onClick: () => st.openDialog(close => <ShortcutsDialog onClose={close} />) },
    { label: 'Help – Ask the Help Assistant', icon: 'help', onClick: () => st.askCopilot('How do I create a baseline and compare it with the current state?', 'help') },
    { label: 'About Polarion', icon: 'info', onClick: () => st.openDialog(close => <AboutDialog onClose={close} />) },
    { label: 'Reset demo data', icon: 'refresh', onClick: () => { if (window.confirm('Reset all demo changes to the initial sample data?')) st.reset() } },
    { label: '', sep: true },
    { label: 'Log Out', icon: 'logout', onClick: st.logout },
    { label: 'Exit demo', icon: 'close', onClick: st.onExit },
  ]} trigger={(_o, t) => <button type="button" className="pd-userbtn" onClick={t} aria-label="User menu"><Avatar u={me} s={30} /></button>} />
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
function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const rows = [['Ctrl + K  or  /', 'Open site search'], ['Alt + N', 'Create a new Work Item'], ['Ctrl + S', 'Save the open Work Item or Document'], ['Esc', 'Close dialog / menu'], ['↑ / ↓', 'Move selection in Work Item tables'], ['Enter', 'Open the selected Work Item'], ['Ctrl + Enter', 'Post a comment']]
  return <Dialog title="Keyboard Shortcuts" icon="key" onClose={onClose} width={460} footer={<Btn kind="primary" onClick={onClose}>Close</Btn>}>
    <table className="pd-kv">{<tbody>{rows.map(r => <tr key={r[0]}><th><kbd>{r[0]}</kbd></th><td>{r[1]}</td></tr>)}</tbody>}</table>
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
