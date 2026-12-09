import { useMemo, useState } from 'react'
import { useStore } from './store'
import type { Route } from './store'
import { ACT, PORTAL, img } from './assets'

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
  const { db, project, items, nav } = st
  const [q, setQ] = useState('')
  const [n, setN] = useState(12)
  const [tools, setTools] = useState(false)
  const [open, setOpen] = useState<Record<number, boolean>>({})
  const acts = useMemo(() => db.history.filter(h => h.project === project.id).slice().reverse(), [db.history, project.id])
  const shown = acts.filter(h => !q || (h.text + ' ' + h.target + ' ' + st.user(h.user).name).toLowerCase().includes(q.toLowerCase())).slice(0, n)
  const go = (t: string) => { if (items[t]) nav({ view: 'workitem', id: t }); else if (db.docs[t]) nav({ view: 'doc', id: t }); else if (db.pages[t]) nav({ view: 'page', id: t }) }
  const label = (t: string) => items[t] ? t + ' - ' + items[t].title : db.docs[t] ? db.docs[t].title : db.pages[t] ? db.pages[t].title : t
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
        {acts.length > n && !q && <button type="button" className="pd-home-more pd-home-older" onClick={() => setN(n + 12)}>Show older activities</button>}
      </aside>
    </div>
  </div>
}
