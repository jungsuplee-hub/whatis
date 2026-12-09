import { useMemo, useState } from 'react'
import { useStore } from './store'
import type { Route } from './store'
import { ACT, PORTAL, docIcon, enumIcon, img } from './assets'
import type { HistEntry, WorkItem } from './model'
import { Severity, TypeIcon } from './ui'

// Project Home, 1:1 with the V-Model template "Home" page of Polarion 2612
// (Welcome heading, topic list with round icons, Project Overview and Activities boxes).
const TOPICS: { key: string; title: string; route: Route; bullets: string[] }[] = [
  { key: 'dashboard', title: 'Dashboard', route: { view: 'page', id: 'home' }, bullets: ['See a high-level overview of the current status of all activities.'] },
  { key: 'requirements', title: 'Requirements', route: { view: 'documents', id: 'Requirements' }, bullets: ['Refine the Project Scope into System Requirement Specifications.', 'Prepare System Test Specification documents and manage System Verifications.', 'Learn how to create System Requirements.'] },
  { key: 'design', title: 'Design', route: { view: 'documents', id: 'Design' }, bullets: ['Cover System Requirements with Software Requirements in the Software Requirement Specifications.', 'Cover Software Requirements with Software Test Cases in the Software Test Case Specifications.', 'Manage Software Verifications.', 'Learn how to design Software Requirements.'] },
  { key: 'risks', title: 'Risks', route: { view: 'documents', id: 'Risks' }, bullets: ['Use Failure Modes and Effects Analysis to specify all possible risks.', 'Assess the consequences of failures in the Risk Specification document.', 'Learn how to perform an FMEA Analysis.'] },
  { key: 'planning', title: 'Planning', route: { view: 'plans' }, bullets: ['Manage unplanned items to plan future Releases.', 'Review ongoing and completed Releases.', 'Display Release statistics.', 'Learn how to plan a Release.'] },
  { key: 'development', title: 'Development', route: { view: 'documents', id: 'Development' }, bullets: ['Manage unplanned items to plan future Iterations.', 'Review ongoing and completed Iterations.', 'Display Iterations and their statistics for the current Release.', 'Describe the Development Environment.', 'Learn how to plan an Iteration.'] },
  { key: 'testing', title: 'Testing', route: { view: 'testruns' }, bullets: ['Manage Test Specifications.', 'Display the Test Case Coverage and review Tests statistics.', 'Learn how to properly test your work.'] },
  { key: 'maintenance', title: 'Maintenance', route: { view: 'documents', id: 'Maintenance' }, bullets: ['Manage Issue and Change Request Backlogs.', 'Review Issue, Test and Change Request statistics.', 'Learn how to maintain the development.'] },
]

const VERB: Record<string, string> = { create: 'Created', change: 'Updated', link: 'Linked', unlink: 'Unlinked', comment: 'Commented', workflow: 'Updated', approval: 'Approval', doc: 'Updated', run: 'Executed', plan: 'Updated', baseline: 'Created Baseline', attach: 'Attached', sign: 'Signed' }

function ago(iso: string) {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (m < 60) return m + ' minute(s) ago'
  const h = Math.round(m / 60); if (h < 24) return h + ' hour(s) ago'
  const d = Math.round(h / 24); if (d < 7) return d + ' day(s) ago'
  const w = Math.round(d / 7); if (w < 5) return w + ' week(s) ago'
  return Math.round(d / 30) + ' month(s) ago'
}

export function ProjectHome() {
  const st = useStore()
  const { project, nav } = st
  const [tools, setTools] = useState(false)
  const lead = st.user(project.lead).name
  return <div className="pd-home">
    <div className="pd-home-tools">
      <button type="button" className="pd-home-exp" onClick={() => setTools(!tools)}>{tools ? 'Collapse Tools' : 'Expand Tools'}</button>
      {tools && <div className="pd-home-toolbar">
        <button type="button" onClick={() => st.toast('Home is a Classic Wiki page – open it from Documents & Pages ▸ Default Space to edit', 'info')}><img src={ACT('edit.gif')} alt="" />Edit</button>
        <button type="button" onClick={() => window.print()}><img src={img('ria/images/dle/operations/actionPdfExport16.svg')} alt="" />Export to PDF</button>
        <button type="button" onClick={() => { void navigator.clipboard?.writeText(location.href); st.toast('Link copied to clipboard', 'info') }}><img src={img('ria/images/linking/link.png')} alt="" />Copy Link</button>
      </div>}
    </div>
    <h1 className="pd-home-h1">Welcome to the <i>{project.name}</i> Project</h1>
    <div className="pd-home-cols">
      <div className="pd-home-main">
        <div className="pd-home-hero"><img src={img('home/home.png')} alt="" /><p>{project.description}</p></div>
        {TOPICS.map(t => <div key={t.key} className="pd-home-topic">
          <button type="button" className="pd-home-ic" onClick={() => nav(t.route)}><img src={img('home/' + t.key + '.png')} alt="" /></button>
          <div><button type="button" className="pd-home-link" onClick={() => nav(t.route)}>{t.title}</button><ul>{t.bullets.map(b => <li key={b}>{b}</li>)}</ul></div>
        </div>)}
      </div>
      <aside className="pd-home-side">
        <h2>Project Overview</h2>
        <div className="pd-home-ov">
          <div><b>Lead:</b> {lead}</div>
          <div><b>Start/Finish:</b> 2026-05-04 / 2027-09-30</div>
          <div><b>Active:</b> yes</div>
        </div>
        <h2>Activities</h2>
        <ActivityStream />
      </aside>
    </div>
  </div>
}

export function ActivityStream({ match, size = 12 }: { match?: (h: HistEntry) => boolean; size?: number } = {}) {
  const st = useStore()
  const { db, project, items, nav } = st
  const [q, setQ] = useState('')
  const [n, setN] = useState(size)
  const [open, setOpen] = useState<Record<number, boolean>>({})
  const acts = useMemo(() => db.history.filter(h => h.project === project.id && (!match || match(h))).slice().reverse(), [db.history, project.id, match])
  const shown = acts.filter(h => !q || (h.text + ' ' + h.target + ' ' + st.user(h.user).name).toLowerCase().includes(q.toLowerCase())).slice(0, n)
  const go = (t: string) => { if (items[t]) nav({ view: 'workitem', id: t }); else if (db.docs[t]) nav({ view: 'doc', id: t }); else if (db.pages[t]) nav({ view: 'page', id: t }); else if (db.runs[t]) nav({ view: 'testrun', id: t }); else if (db.plans[t]) nav({ view: 'plan', id: t }) }
  const label = (t: string) => items[t] ? t + ' - ' + items[t].title : db.docs[t] ? db.docs[t].title : db.pages[t] ? db.pages[t].title : db.runs[t] ? t + ' - ' + db.runs[t].title : db.plans[t] ? db.plans[t].name : t
  return <>
        <div className="pd-home-search"><span><img src={img('ria/images/control/search_box.png')} alt="" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search" aria-label="Search activities" /></span><button type="button" title="Refresh" onClick={() => { setQ(''); setN(12) }}><img src={ACT('refreshActivity.png')} alt="" /></button></div>
        {shown.map(h => <div key={h.rev} className="pd-home-act">
          <img className="av" src={PORTAL.avatar} alt="" />
          <div className="bd">
            <div><button type="button" className="pd-home-u" onClick={() => nav({ view: 'mypolarion' })}>{st.user(h.user).name}</button><span className="pd-home-ago"> - {ago(h.date)}</span></div>
            <div className="pd-home-what"><b>{VERB[h.kind] || 'Updated'}</b> <button type="button" className="pd-home-t" onClick={() => go(h.target)}>{label(h.target)}</button></div>
            {open[h.rev] && <div className="pd-home-more-t">{h.text}{h.field ? <> · <b>{h.field}</b>{h.from ? ': ' + h.from : ''}{h.to ? ' → ' + h.to : ''}</> : null}</div>}
            <button type="button" className="pd-home-more" onClick={() => setOpen(o => ({ ...o, [h.rev]: !o[h.rev] }))}>... {open[h.rev] ? 'Show less' : 'Show more'}</button>
          </div>
        </div>)}
        {shown.length === 0 && <div className="pd-home-none">No activities found.</div>}
        {acts.length > n && !q && <button type="button" className="pd-home-more pd-home-older" onClick={() => setN(n + size)}>Show older activities</button>}
  </>
}

const OPEN_LIKE = (s: string) => !['done', 'verified', 'rejected', 'approved', 'closed', 'resolved'].includes(s)
export function MyPolarionPage() {
  const st = useStore()
  const { db, me, items, nav, links } = st
  const [tools, setTools] = useState(false)
  const mine = Object.values(items).filter(w => w.assignee.includes(me.id) && OPEN_LIKE(w.status) && ['task', 'issue', 'workpackage', 'changerequest'].includes(w.type))
  const signs = Object.values(db.docs).filter(d => d.signatures.some(s => s.user === me.id && s.status === 'waiting'))
  const appr = Object.values(items).filter(w => w.approvals.some(a => a.user === me.id && a.status === 'waiting'))
  const impact = Object.values(items).filter(w => w.assignee.includes(me.id) && links.some(l => l.from === w.id && l.suspect))
  const pname = (p: string) => db.projects.find(x => x.id === p)?.name || p
  const prio = (p: string) => <span className="pd-mp-prio"><img src={enumIcon(p, 'priority')} alt="" />{p.charAt(0).toUpperCase() + p.slice(1)}</span>
  const idl = (w: WorkItem) => <span className="pd-mp-id"><TypeIcon t={w.type} s={16} /><button type="button" className="pd-sr-lk" onClick={() => nav({ view: 'workitem', id: w.id }, w.project)}>{w.id}</button></span>
  const foot = (n: number) => <div className="pd-mp-foot"><span>{n} items found</span><img src={img('ria/images/actions/actions.png')} alt="" title="Open in table" /></div>
  return <div className="pd-home pd-mp">
    <div className="pd-home-tools">
      <button type="button" className="pd-home-exp" onClick={() => setTools(!tools)}>{tools ? 'Collapse Tools' : 'Expand Tools'}</button>
      {tools && <div className="pd-home-toolbar"><button type="button" onClick={() => st.toast('My Polarion is a LiveReport page – edit it to add or configure widgets', 'info')}><img src={ACT('edit.gif')} alt="" />Edit</button><button type="button" onClick={() => window.print()}><img src={img('ria/images/dle/operations/actionPdfExport16.svg')} alt="" />Export to PDF</button></div>}
    </div>
    <h1 className="pd-home-h1">My Polarion</h1>
    <p className="pd-mp-welcome">Welcome <b>{me.name}</b>! This is your personal Polarion home page. It's a LiveReport type page that you can customize using visual "widgets" to show the information of greatest interest to you.</p>
    <div className="pd-home-cols pd-mp-cols">
      <div className="pd-home-main">
        <h2 className="pd-dash-h2">My Tasks and Defects</h2>
        <p className="pd-mp-desc">By default the table below shows items from all your projects that are assigned to you and not yet resolved. To include more item types, or restrict the list to items of particular interest right now, edit this page, select the table widget, and modify the query in the widget's parameters (visible in the Parameters sidebar when the widget is selected in Edit mode).</p>
        <table className="pd-mp-t"><thead><tr><th style={{ width: 160 }}>ID</th><th>Title</th><th style={{ width: 200 }}>Severity</th></tr></thead><tbody>{mine.map(w => <tr key={w.id}><td>{idl(w)}</td><td>{w.title}</td><td><Severity type={w.type} s={w.severity} /></td></tr>)}</tbody></table>
        {foot(mine.length)}
        <h2 className="pd-dash-h2">Documents Awaiting My Signature</h2>
        <table className="pd-mp-t"><thead><tr><th>Document</th><th style={{ width: 300 }}>Project / Space</th><th style={{ width: 140 }}>Sign</th></tr></thead><tbody>{signs.map(d => <tr key={d.id}><td><span className="pd-mp-id"><img src={docIcon(d.docType)} alt="" /><button type="button" className="pd-sr-lk" onClick={() => nav({ view: 'doc', id: d.id }, d.project)}>{d.title}</button></span></td><td>{pname(d.project)} / {d.space === '_default' ? 'Default Space' : d.space}</td><td><button type="button" className="pd-sr-lk" onClick={() => nav({ view: 'doc', id: d.id }, d.project)}>Sign…</button></td></tr>)}</tbody></table>
        <h2 className="pd-dash-h2">Work Items Awaiting My Approval</h2>
        <p className="pd-mp-desc">This table shows Work Items that are waiting for your approval.</p>
        <table className="pd-mp-t"><thead><tr><th style={{ width: 160 }}>ID</th><th>Title</th><th style={{ width: 200 }}>Priority</th><th style={{ width: 200 }}>Project</th></tr></thead><tbody>{appr.map(w => <tr key={w.id}><td>{idl(w)}</td><td>{w.title}</td><td>{prio(w.priority)}</td><td>{pname(w.project)}</td></tr>)}</tbody></table>
        {foot(appr.length)}
        <h2 className="pd-dash-h2">Potential Change Impact</h2>
        <p className="pd-mp-desc">This table shows Work Items assigned to you, which contain outgoing links marked as "suspect". If a linked item changes, you should be sure to review your assigned item for possible impact.</p>
        <table className="pd-mp-t"><thead><tr><th style={{ width: 160 }}>ID</th><th>Title</th><th style={{ width: 200 }}>Priority</th><th style={{ width: 200 }}>Project</th></tr></thead><tbody>{impact.map(w => <tr key={w.id}><td>{idl(w)}</td><td>{w.title}</td><td>{prio(w.priority)}</td><td>{pname(w.project)}</td></tr>)}</tbody></table>
        {foot(impact.length)}
      </div>
      <aside className="pd-home-side">
        <h2>Links</h2>
        <p className="pd-mp-desc">You can add your own links here ...</p>
        <ul className="pd-mp-links"><li><button type="button" className="pd-sr-lk" onClick={() => st.toast('My Account: ' + me.name + ' · ' + me.email, 'info')}>My Account</button></li><li><button type="button" className="pd-sr-lk" onClick={() => st.toast('Polarion Help: docs.sw.siemens.com › Polarion', 'info')}>Help</button></li></ul>
        <h2>Activities</h2>
        <ActivityStream />
      </aside>
    </div>
  </div>
}

// Repository ("Default Repository") home page of a fresh Polarion 2612 installation.
export function RepoHome() {
  const st = useStore()
  const [tools, setTools] = useState(false)
  const R = (f: string) => img('repohome/' + f)
  const pic = (f: string, w: number, alt: string, onClick?: () => void) => onClick ? <button type="button" className="pd-repo-pic" onClick={onClick} title={alt}><img src={R(f)} alt={alt} style={{ width: w }} /></button> : <img src={R(f)} alt={alt} style={{ width: w }} />
  const video = (t: string) => st.toast('Tutorial video "' + t + '" opens on the Siemens support site', 'info')
  return <div className="pd-home pd-repo">
    <div className="pd-home-tools">
      <button type="button" className="pd-home-exp" onClick={() => setTools(!tools)}>{tools ? 'Collapse Tools' : 'Expand Tools'}</button>
      {tools && <div className="pd-home-toolbar"><button type="button" onClick={() => st.toast('The repository home is a Classic Wiki page in the Default Space of the repository', 'info')}><img src={ACT('edit.gif')} alt="" />Edit</button></div>}
    </div>
    <h1 className="pd-home-h1">Start writing your content here</h1>
    <div className="pd-repo-tip"><b>GETTING STARTED TIP</b><span>Administrators/Managers of a new Polarion ALM installation: you can replace this content, and any content on this page with your own to make it the wiki portal for your organization.</span></div>
    <p className="pd-repo-q">Can't wait to start playing with Polarion ALM? How deep do you want to go?</p>
    <table className="pd-repo-grid"><tbody>
      <tr><td>{pic('TimeIsShort.png', 266, 'Time is short: Show me a fully functional project.')}</td><td>{pic('ProjectDrivePilot.png', 140, 'Open Drive Pilot project', () => st.nav({ view: 'home' }, 'drivepilot'))}</td><td>{pic('ProjectElibrary.png', 159, 'Open E-Library project', () => st.toast('The E-Library sample project (Agile template) is not installed in this demo repository', 'info'))}</td><td /></tr>
      <tr><td>{pic('IveGotTime.png', 266, "I've got time: Toss me in deep end now!")}</td><td>{pic('CreateNewProject.png', 140, 'Create New Project', () => st.toast('The New Project wizard is not available in this demo', 'info'))}</td><td /><td /></tr>
      <tr className="sep"><td colSpan={4}><span /></td></tr>
      <tr><td>{pic('TutorialVideos.png', 266, 'Tutorial Videos: Show me how it works.')}</td><td>{pic('VideoPortal.png', 140, 'Polarion Portal: Introduction', () => video('Polarion Portal: Introduction'))}</td><td>{pic('VideoLiveDocs.png', 140, 'Polarion LiveDoc Documents', () => video('Polarion LiveDoc Documents'))}</td><td>{pic('WatchAll.png', 140, 'Watch All Videos', () => video('All Videos'))}</td></tr>
    </tbody></table>
    <div className="pd-repo-ext"><b>Polarion Extension Portal</b><span>Easily extend the out-of-box functionality of Polarion solutions.</span><span>Custom-configured project templates, connectivity with popular IDEs, information import/export...</span><span>you'll find all of these and more on the <b className="l">Polarion Extension Portal</b>.</span></div>
  </div>
}
