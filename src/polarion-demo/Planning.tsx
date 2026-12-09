import { useMemo, useState } from 'react'
import { useStore } from './store'
import { GEN_STATUS, actionsFor, isReq, statusOpt, type HistEntry, type Plan, type WorkItem } from './model'
import * as ops from './ops'
import { Avatar, Btn, Dialog, Field, I, ListBar, PTool, Severity, Status, Tabs, TypeIcon } from './ui'
import { ACT, PORTAL, enumIcon, img, typeIcon } from './assets'
import { ItemRef } from './WorkItemForm'
import { CreateRunDialog, PlanIcon } from './Testing'
import { ActivityStream } from './Home'

const TODAY = '2026-12-09'
const doneLike = (w: WorkItem) => ['done', 'verified', 'approved', 'rejected'].includes(w.status)
export function planStats(p: Plan, items: Record<string, WorkItem>) {
  const ws = p.items.map(i => items[i]).filter(Boolean)
  const done = ws.filter(doneLike).length
  const est = ws.reduce((a, w) => a + (w.estimate || 0), 0), rem = ws.reduce((a, w) => a + (doneLike(w) ? 0 : (w.remaining ?? w.estimate ?? 0)), 0)
  return { total: ws.length, done, pct: ws.length ? Math.round((done / ws.length) * 100) : 0, est, rem, ws }
}

const PLAN_STATUS: Record<Plan['status'], string> = { notstarted: 'Open', inprogress: 'In Progress', done: 'Done' }
const PLAN_ICON: Record<Plan['status'], string> = { notstarted: 'req_status_draft.gif', inprogress: 'build_WAITING.png', done: 'req_status_approved.gif' }
const E = (f: string) => img('icons/default/enums/' + f)
const ITEM_STATES = [
  { id: 'rejected', name: 'Rejected', c: '#7F8C8D' }, { id: 'verified', name: 'Verified', c: '#BDC3C7' },
  { id: 'implemented', name: 'Implemented', c: '#2ECC71' }, { id: 'changesneeded', name: 'Change Implementation', c: '#F1C40F' },
  { id: 'inprogress', name: 'In Progress', c: '#3498DB' }, { id: 'accepted', name: 'Accepted', c: '#8E44AD' },
  { id: 'reviewed', name: 'Reviewed', c: '#9B59B6' }, { id: 'draft', name: 'Draft', c: '#2980B9' },
]
const stateOf = (w: WorkItem) => ({ open: 'draft', draft: 'draft', active: 'reviewed', inprogress: 'inprogress', reopened: 'inprogress', done: 'implemented', approved: 'accepted', verified: 'verified', rejected: 'rejected', reviewed: 'reviewed', accepted: 'accepted', implemented: 'implemented', changesneeded: 'changesneeded' } as Record<string, string>)[w.status] || 'draft'
const dayMs = 86400000
const tickLabel = (t: number, long: boolean) => { const d = new Date(t); return long ? d.toLocaleDateString('en-US', { month: 'short' }) + " '" + String(d.getFullYear()).slice(2) : d.getDate() + '. ' + d.toLocaleDateString('en-US', { month: 'short' }) }

export function PlansView() {
  const st = useStore()
  const { db, project, items, canEdit } = st
  const [q, setQ] = useState('')
  const [sel, setSel] = useState('')
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const plans = Object.values(db.plans).filter(p => p.project === project.id)
  const match = (p: Plan) => !q || (p.name + ' ' + p.id + ' ' + p.status).toLowerCase().includes(q.toLowerCase())
  const roots = plans.filter(p => !p.parent).sort((a, b) => a.due.localeCompare(b.due))
  const rows = roots.flatMap(p => [{ p, d: 0 }, ...((open[p.id] ?? true) ? plans.filter(c => c.parent === p.id).sort((a, b) => a.due.localeCompare(b.due)).map(c => ({ p: c, d: 1 })) : [])]).filter(r => match(r.p))
  return <div className="pd-lview">
    <ListBar newIcon={img('ria/images/topicIconsSmall/plans.svg')} canNew={canEdit} onNew={() => st.openDialog(close => <CreatePlanDialog onClose={close} />)} q={q} setQ={setQ} count={rows.length} />
    <div className="pd-split">
      <div className="pd-split-a" style={{ height: sel ? '46%' : '100%' }}>
        <table className="pd-ptable pd-lt"><thead><tr><th className="cb"><input type="checkbox" aria-label="Select all" /></th><th style={{ width: 300 }}>Name</th><th style={{ width: 80 }}>Status</th><th style={{ width: 210 }}>Progress</th><th style={{ width: 120 }}>Due Date<img className="pd-sorti" src={img('ria/images/treetable/ascending.gif')} alt="" /></th><th /></tr></thead>
          <tbody>{rows.map(({ p, d }) => { const s = planStats(p, items); const kids = plans.some(c => c.parent === p.id); return <tr key={p.id} className={sel === p.id ? 'sel' : ''} onClick={() => setSel(p.id)} onDoubleClick={() => st.nav({ view: 'plan', id: p.id })}>
            <td className="cb"><input type="checkbox" aria-label={'Select ' + p.name} checked={sel === p.id} onChange={() => setSel(sel === p.id ? '' : p.id)} onClick={e => e.stopPropagation()} /></td>
            <td><span className="pd-lt-tree" style={{ paddingLeft: d * 18 }}>{kids ? <button type="button" className="pd-lt-exp" onClick={e => { e.stopPropagation(); setOpen(o => ({ ...o, [p.id]: !(o[p.id] ?? true) })) }}><img src={img('ria/images/tree/' + ((open[p.id] ?? true) ? 'T-.gif' : 'T+.gif'))} alt="" /></button> : <span className="pd-lt-exp" />}<span className="pd-pl-name"><PlanIcon release={p.template === 'release'} />{p.name} ({p.due.slice(0, 10)})</span></span></td>
            <td className="pd-tr-stcell"><span className="pd-tr-st"><img src={E(PLAN_ICON[p.status])} alt="" />{PLAN_STATUS[p.status]}</span></td>
            <td>{s.est > 0 && <span className="pd-lt-prog"><span><i style={{ width: s.pct + '%' }} /></span>{s.pct}%</span>}</td>
            <td>{p.due.slice(0, 10)}</td><td />
          </tr> })}</tbody></table>
      </div>
      {sel && db.plans[sel] && <><div className="pd-splitter" /><div className="pd-split-b pd-tr-pane"><PlanReport id={sel} /></div></>}
    </div>
  </div>
}

export function PlanView({ id }: { id: string }) {
  const { db } = useStore()
  if (!db.plans[id]) return <div className="pd-page"><div className="pd-empty"><b>Plan not found</b></div></div>
  return <div className="pd-tr-pane pd-tr-full"><PlanReport id={id} /></div>
}

function PlanReport({ id }: { id: string }) {
  const st = useStore()
  const { db, items, nav, canEdit } = st
  const p = db.plans[id]
  const match = useMemo(() => (h: HistEntry) => h.target === id || (p ? p.items.includes(h.target) : false), [id, p])
  if (!p) return null
  const s = planStats(p, items)
  const rel = p.template === 'release'
  const parent = p.parent ? db.plans[p.parent] : undefined
  const kids = Object.values(db.plans).filter(c => c.parent === p.id).sort((a, b) => a.due.localeCompare(b.due))
  const setStatus = (to: Plan['status']) => {
    if (to === p.status) return
    if (!canEdit) { st.toast(st.readOnlyReason, 'warn'); return }
    st.openDialog(close => <Dialog title="Change Plan status." onClose={close} width={440} footer={<><Btn kind="primary" onClick={() => { st.act(d => { d.plans[id].status = to; ops.hist(d, { user: d.me, target: id, kind: 'plan', text: `changed status of plan ${p.name} to ${PLAN_STATUS[to]}`, project: p.project }) }, 'Plan status: ' + PLAN_STATUS[to]); close() }}>Save</Btn><Btn onClick={close}>Cancel</Btn></>}><p>Do you want to change the status of the Plan?</p></Dialog>)
  }
  const issues = Object.values(items).filter(w => w.project === p.project && w.type === 'issue' && !doneLike(w))
  const unplanned = issues.filter(w => !w.plannedIn.length)
  const big = p.status === 'notstarted' ? 'Plan not started' : p.status === 'done' ? 'Plan finished' : s.est ? `${s.rem}h of ${s.est}h remaining` : 'Planned Work Items not estimated'
  return <>
    <div className="pd-tbar pd-tr-tbar">
      <PTool icon={img('wiki/skins/sidecar/testRunProperties.png')} label="Properties" onClick={() => st.openDialog(close => <PlanPropsDialog p={p} onClose={close} />)} />
      <PTool icon={ACT('cog.png')} arrow title="Actions" onClick={() => st.openDialog(close => <CreateRunDialog onClose={close} plan={p.id} />)} />
      <span className="pd-flex" />
      <PTool icon={img('ria/images/control/history.png')} title="Show History" onClick={() => st.toast(db.history.filter(h => h.target === id).length + ' revisions of ' + p.name, 'info')} />
      <PTool icon={ACT('refreshBtn.png')} arrow title="Refresh" onClick={() => st.toast('Refreshed', 'info')} />
    </div>
    <div className="pd-tr-page">
      {parent && <button type="button" className="pd-pl-parent" onClick={() => nav({ view: 'plan', id: parent.id })}><PlanIcon release={parent.template === 'release'} size={13} />{parent.name} ({parent.due.slice(0, 10)})</button>}
      <div className="pd-pl-title">
        {parent && <img className="pd-pl-up" src={img('ria/images/arrow_up.gif')} alt="" />}
        <PlanIcon release={rel} size={32} /><b>{p.name}</b><span>&nbsp;({p.due.slice(0, 10)})</span>
      </div>
      {kids.length > 0 && <div className="pd-pl-kids"><img className="pd-pl-up" src={img('ria/images/arrow_up.gif')} alt="" />{kids.map(k => <button type="button" key={k.id} onClick={() => nav({ view: 'plan', id: k.id })}><PlanIcon size={13} />{k.name} ({k.due.slice(0, 10)})</button>)}{canEdit && <button type="button" className="add" title="Create a new child Plan" onClick={() => st.openDialog(close => <CreatePlanDialog onClose={close} />)}>✚</button>}</div>}
      <div className="pd-pl-rule" />
      {p.status === 'inprogress' && !p.capacity && <div className="pd-pl-warn"><img src={img('ria/images/icon-indicatorValidationWarning16.png')} alt="" />Plan is <img src={E('build_WAITING.png')} alt="" />In Progress but Capacity is not filled in yet.</div>}
      <div className="pd-pl-big">{big}</div>
      {p.status === 'notstarted' && rel && s.total === 0 && <div className="pd-pl-warn small"><img src={img('ria/images/icon-indicatorValidationWarning16.png')} alt="" />Please add some Work Items to the Plan.</div>}
      <div className="pd-pl-top">
        <div className="pd-pl-chart"><WorkChart p={p} /></div>
        <div className="pd-pl-chart"><ItemsChart p={p} /></div>
        <div className="pd-pl-blue">
          <div className="pd-pl-sbtns">{(['notstarted', 'inprogress', 'done'] as const).map((k, i) => <button type="button" key={k} className={(p.status === k ? 'on' : '') + (i === 0 ? ' first' : i === 2 ? ' last' : '')} onClick={() => setStatus(k)}><span className={k === 'inprogress' && p.status !== k ? 'sm' : ''}>{PLAN_STATUS[k]}</span><small>{p.status === k && k === 'inprogress' ? '' : ''}</small></button>)}</div>
          <div className="pd-pl-links">
            <button type="button" onClick={() => nav({ view: 'workitems', q: 'plannedIn:' + p.id })}><img src={img('icons/default/actions/openInTable.png')} alt="" />Open in Table</button>
            <button type="button" onClick={() => st.openDialog(close => <CapacityDialog p={p} onClose={close} />)}><img src={img('ria/images/control/history.png')} alt="" />Set Capacity</button>
            {rel && <button type="button" onClick={() => st.toast('Create a Work Item of type "Release" and link it to ' + p.name, 'info')}><img src={E('type_work_package.png')} alt="" />Create Release Work Item for this Release Plan</button>}
            <button type="button" disabled={!canEdit} onClick={() => st.openDialog(close => <AddToPlanDialog plan={p} onClose={close} />)}><span className="plus">✚</span>Add Work Items to the Plan</button>
            <button type="button" onClick={() => st.openDialog(close => <PrioritizeDialog p={p} onClose={close} />)}><img src={img('icons/default/actions/prioritizePlan.png')} alt="" />Prioritize Planned Items</button>
          </div>
        </div>
      </div>
      <div className="pd-tr-cols pd-pl-cols">
        <div className="pd-tr-main">
          {rel && <><h2 className="pd-tr-h2">Statistics</h2>
            <div className="pd-pl-stats">
              <div className="pie">{s.total ? <StatPie ws={s.ws} /> : <span>No data to display</span>}</div>
              <div className="cnt"><div><b>{s.total}</b> Planned Work Items</div>{ITEM_STATES.slice().reverse().map(o => <div key={o.id}><b>{s.ws.filter(w => stateOf(w) === o.id).length}</b><i style={{ background: o.c }} />{o.name}</div>)}</div>
              <div className="dates"><div><span>Start Date:</span><b>{p.start}</b></div><div><span>End Date:</span><b>{p.due}</b></div><div><span>Remaining Work:</span><b>{s.rem}h</b></div><div><span>Work Done:</span><b>{s.est - s.rem}h ({s.est ? Math.round(((s.est - s.rem) / s.est) * 100) : 0} %)</b></div><div><span>Ideal Progress:</span><b>{idealPct(p)}%</b></div><div><span>Total Work:</span><b>{s.est}h</b></div></div>
            </div></>}
          <h2 className="pd-tr-h2">Plan</h2>
          <PlanBoard p={p} ws={s.ws} />
          {rel ? <>
            <h2 className="pd-tr-h2">Issues</h2>
            <h3 className="pd-pl-h3">Issues for Release</h3>
            <div className="pd-pl-info"><img src={img('ria/images/portlet/info.png')} alt="" />Info: Issues that should be fixed in Release. Issues are not calculated in the Release Plan estimate. To plan the Issue, just set a Target Version field.</div>
            <IssueTable ws={issues.filter(w => w.plannedIn.includes(p.id))} />
            <h3 className="pd-pl-h3">Unplanned Issues</h3>
            <IssueTable ws={unplanned} version />
            <h2 className="pd-tr-h2">Definition of Done</h2>
            <div className="pd-pl-warn small"><img src={img('ria/images/icon-indicatorValidationWarning16.png')} alt="" />Create a Release Work Item for this Release Plan in order to enable the Definition of Done.</div>
          </> : <><h2 className="pd-tr-h2">Issues Backlog</h2><IssueTable ws={unplanned} /></>}
        </div>
        <aside className="pd-tr-side pd-pl-side">
          <h2 className="pd-tr-h2">Activities</h2>
          <ActivityStream match={match} size={8} />
        </aside>
      </div>
    </div>
  </>
}

const idealPct = (p: Plan) => { const a = new Date(p.start).getTime(), b = new Date(p.due).getTime(), t = new Date(TODAY).getTime(); return Math.max(0, Math.min(100, Math.round(((t - a) / Math.max(1, b - a)) * 100))) }

function IssueTable({ ws, version }: { ws: WorkItem[]; version?: boolean }) {
  const { nav } = useStore()
  return <><table className="pd-pl-it"><thead><tr><th style={{ width: 90 }}>ID</th><th>Title</th><th style={{ width: 95 }}>Status</th><th style={{ width: 75 }}>Severity</th><th style={{ width: 60 }}>Priority</th>{version && <th style={{ width: 120 }}>Occurred in Version</th>}</tr></thead>
    <tbody>{ws.map(w => <tr key={w.id}><td><button type="button" className="pd-tr-a" onClick={() => nav({ view: 'workitem', id: w.id })}><img src={typeIcon(w.type)} alt="" />{w.id}</button></td><td>{w.title}</td><td className="st"><Status type={w.type} s={w.status} /></td><td className="sev"><Severity type={w.type} s={w.severity} /></td><td><img src={E('priority_medium.gif')} alt="" /> 50.0</td>{version && <td>- - enter build id - -</td>}</tr>)}</tbody></table>
    <div className="pd-pl-found">{ws.length} items found <img src={ACT('openInNewTable.png')} alt="" /><img src={img('ria/images/portlet/info.png')} alt="" /></div></>
}

function PlanBoard({ p, ws }: { p: Plan; ws: WorkItem[] }) {
  const { nav, items, links } = useStore()
  const rel = p.template === 'release'
  const cols = rel ? ['Planned', 'Accepted', 'In Process', 'Implemented', 'Resolved'] : ['Open', 'In Progress', 'Done', 'Resolved']
  const top = rel ? [] : ws.filter(w => !isReq(w.type))
  const kids = (w: WorkItem) => links.filter(l => l.to === w.id && (l.role === 'parent' || l.role === 'implements')).map(l => items[l.from]).filter(Boolean)
  const colOf = (k: WorkItem) => rel ? (k.status === 'done' ? 3 : k.status === 'inprogress' ? 2 : k.status === 'approved' || k.status === 'accepted' ? 1 : 0) : (k.status === 'inprogress' || k.status === 'reopened' ? 1 : k.status === 'done' ? 2 : k.status === 'verified' ? 3 : 0)
  const all = top.flatMap(kids)
  return <div className="pd-pl-board">
    <div className="pd-pl-bcols">{cols.map((c, i) => <div key={c}><button type="button">{all.filter(k => colOf(k) === i).length} {c}</button></div>)}</div>
    <div className="pd-pl-bbody">
      <div className="pd-pl-bgrid">{cols.map(c => <div key={c} />)}</div>
      {top.length === 0 && <div className="pd-pl-none">No Work Items found that matched the board's configuration</div>}
      {top.map(w => { const done = doneLike(w); return <div key={w.id} className="pd-pl-card">
        <img className="st" src={enumIcon(w.status, 'status') || E('status_open.gif')} alt="" title={statusOpt(w.type, w.status).name} />
        <button type="button" className={done ? 'done' : ''} onClick={() => nav({ view: 'workitem', id: w.id })}><img src={typeIcon(w.type)} alt="" /><b>{w.id}</b> - {w.title}</button>
        {w.assignee[0] && <img className="av" src={PORTAL.avatar} alt="" title={w.assignee.join(', ')} />}
      </div> })}
    </div>
  </div>
}

function axisTicks(a: number, b: number, long: boolean) {
  const out: number[] = []
  if (long) { const d = new Date(a); d.setDate(1); d.setMonth(d.getMonth() + 1); while (d.getTime() <= b) { out.push(d.getTime()); d.setMonth(d.getMonth() + 1) } }
  else { const d = new Date(a); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); while (d.getTime() <= b) { out.push(d.getTime()); d.setDate(d.getDate() + 7) } }
  return out
}

/** Left chart: working hours burn-down (Iteration) / work done burn-up (Release), Highcharts look. */
function WorkChart({ p }: { p: Plan }) {
  const { items } = useStore()
  const s = planStats(p, items)
  const rel = p.template === 'release'
  const W = 430, H = 290, L = 46, R = 10, T = 20, B = 80
  const a = new Date(p.start).getTime(), b = new Date(p.due).getTime(), now = Math.min(new Date(TODAY).getTime(), b)
  const long = b - a > 60 * dayMs
  const x = (t: number) => L + ((t - a) / Math.max(1, b - a)) * (W - L - R)
  const max = Math.max(s.est, 1)
  const y = (v: number) => s.est ? T + (1 - v / max) * (H - T - B) : T + (H - T - B) / 2
  const ticks = axisTicks(a, b, long)
  const pts: [number, number][] = []
  const n = Math.max(1, Math.round((now - a) / dayMs))
  for (let i = 0; i <= n && now >= a; i++) { const t = a + (i / n) * (now - a); const f = i / n; const v = rel ? (s.est - s.rem) * Math.pow(f, 1.1) : s.est - (s.est - s.rem) * Math.pow(f, 1.2); pts.push([x(t), y(Math.max(0, v))]) }
  const legend = rel ? [['Ideal Work Done', '#2F9BD7'], ['Work Done', '#4FC1B1'], ['Relative Progress', '#A6D785'], ['Total Work', '#9AA0A6']] : [['Ideal Work To Do', '#2F9BD7'], ['Work To Do', '#4FC1B1'], ['Relative Progress', '#A6D785']]
  return <svg className="pd-pl-svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Working hours chart">
    <text x={14} y={T + (H - T - B) / 2} transform={`rotate(-90 14 ${T + (H - T - B) / 2})`} className="ax" textAnchor="middle">Working hours</text>
    {(s.est ? [0, 0.25, 0.5, 0.75, 1] : [0.5]).map(f => <g key={f}><text x={L - 8} y={(s.est ? y(max * f) : y(0)) + 4} className="tk" textAnchor="end">{s.est ? Math.round(max * f) : 0}</text></g>)}
    <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="#ccd6eb" />
    {ticks.map(t => <g key={t}><line x1={x(t)} x2={x(t)} y1={H - B} y2={H - B + 6} stroke="#ccd6eb" /><text x={x(t)} y={H - B + 18} className="tk" textAnchor="middle">{tickLabel(t, long)}</text></g>)}
    <line x1={x(a)} y1={y(rel ? 0 : s.est)} x2={x(b)} y2={y(rel ? s.est : 0)} stroke="#2F9BD7" strokeWidth={2} strokeDasharray="2 3" />
    {rel && <line x1={x(a)} y1={y(s.est)} x2={x(b)} y2={y(s.est)} stroke="#9AA0A6" strokeWidth={1.5} />}
    {pts.length > 1 && <polyline points={pts.map(q => q.join(',')).join(' ')} fill="none" stroke="#4FC1B1" strokeWidth={2} />}
    {pts.filter((_, i) => i % Math.max(1, Math.round(pts.length / 10)) === 0).map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={3} fill="#4FC1B1" />)}
    <g transform={`translate(${L - 10},${H - 26})`}>{legend.map(([l, c], i) => <g key={l} transform={`translate(${(i % 3) * 124},${Math.floor(i / 3) * 14})`}><circle cx={5} cy={-4} r={5} fill={c} /><text x={14} y={0} className="lg">{l}</text></g>)}</g>
  </svg>
}

/** Middle chart: number of planned Work Items by status over time (stacked area). */
function ItemsChart({ p }: { p: Plan }) {
  const { items } = useStore()
  const s = planStats(p, items)
  const W = 430, H = 300, L = 40, R = 10, T = 20, B = 92
  const a = new Date(p.start).getTime(), b = new Date(p.due).getTime(), now = Math.min(new Date(TODAY).getTime(), b)
  const long = b - a > 60 * dayMs
  const x = (t: number) => L + ((t - a) / Math.max(1, b - a)) * (W - L - R)
  const max = Math.max(1, Math.ceil(s.total * 1.3))
  const y = (v: number) => T + (1 - v / max) * (H - T - B)
  const ticks = axisTicks(a, b, long)
  const N = 24
  const times = Array.from({ length: N + 1 }, (_, i) => a + (i / N) * (now - a)).filter(t => t <= now)
  const order = ITEM_STATES.map(o => o.id)
  const counts = times.map(t => { const alive = s.ws.filter(w => new Date(w.created).getTime() <= t || t >= now - dayMs); const c: Record<string, number> = {}; alive.forEach(w => { const k = stateOf(w); c[k] = (c[k] || 0) + 1 }); return c })
  let base = times.map(() => 0)
  const areas = now >= a ? order.map(k => { const lo = base; const hi = base.map((v, i) => v + (counts[i][k] || 0)); base = hi; return { k, d: hi.some((v, i) => v !== lo[i]) ? 'M' + times.map((t, i) => x(t) + ',' + y(hi[i])).join(' L') + ' L' + times.slice().reverse().map((t, i) => x(t) + ',' + y(lo[lo.length - 1 - i])).join(' L') + ' Z' : '' } }) : []
  const yt = Array.from(new Set([0, Math.round(max / 3), Math.round((2 * max) / 3), max]))
  return <svg className="pd-pl-svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Number of items chart">
    <text x={12} y={T + (H - T - B) / 2} transform={`rotate(-90 12 ${T + (H - T - B) / 2})`} className="ax" textAnchor="middle"># of Items</text>
    {yt.map(v => <text key={v} x={L - 8} y={y(v) + 4} className="tk" textAnchor="end">{v}</text>)}
    {areas.map(ar => ar.d && <path key={ar.k} d={ar.d} fill={ITEM_STATES.find(o => o.id === ar.k)!.c} fillOpacity={0.75} stroke={ITEM_STATES.find(o => o.id === ar.k)!.c} strokeWidth={2} />)}
    {s.total === 0 && <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="#2980B9" strokeWidth={2} />}
    <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="#ccd6eb" />
    {ticks.map(t => <g key={t}><line x1={x(t)} x2={x(t)} y1={H - B} y2={H - B + 6} stroke="#ccd6eb" /><text x={x(t)} y={H - B + 18} className="tk" textAnchor="middle">{tickLabel(t, long)}</text></g>)}
    <g transform={`translate(${L - 8},${H - 48})`}>{ITEM_STATES.map((o, i) => <g key={o.id} transform={`translate(${(i % 2) * 176},${Math.floor(i / 2) * 13})`}><circle cx={5} cy={-4} r={5} fill={o.c} /><text x={14} y={0} className="lg b">{o.name}</text></g>)}</g>
  </svg>
}

function StatPie({ ws }: { ws: WorkItem[] }) {
  const parts = ITEM_STATES.map(o => ({ c: o.c, v: ws.filter(w => stateOf(w) === o.id).length })).filter(x => x.v)
  const tot = parts.reduce((q, x) => q + x.v, 0)
  const cx = 90, cy = 90, r = 80
  if (parts.length === 1) return <svg width={180} height={180} aria-hidden="true"><circle cx={cx} cy={cy} r={r} fill={parts[0].c} /></svg>
  let a0 = -Math.PI / 2
  return <svg width={180} height={180} aria-hidden="true">{parts.map((x, i) => { const a1 = a0 + (x.v / tot) * 2 * Math.PI; const d = `M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} Z`; a0 = a1; return <path key={i} d={d} fill={x.c} stroke="#fff" /> })}</svg>
}

function PlanPropsDialog({ p, onClose }: { p: Plan; onClose: () => void }) {
  const st = useStore()
  const [d, setD] = useState({ name: p.name, start: p.start.slice(0, 10), due: p.due.slice(0, 10), description: p.description })
  return <Dialog title={'Properties: ' + p.name} onClose={onClose} width={520} footer={<><Btn kind="primary" disabled={!st.canEdit} onClick={() => { st.act(x => { Object.assign(x.plans[p.id], d) }, 'Plan saved'); onClose() }}>Save</Btn><Btn onClick={onClose}>Cancel</Btn></>}>
    <Field label="Name"><input value={d.name} onChange={e => setD({ ...d, name: e.target.value })} /></Field>
    <Field label="Template"><span>{p.template === 'release' ? 'Release' : 'Iteration'}</span></Field>
    <Field label="Start Date"><input type="date" value={d.start} onChange={e => setD({ ...d, start: e.target.value })} /></Field>
    <Field label="Due Date"><input type="date" value={d.due} onChange={e => setD({ ...d, due: e.target.value })} /></Field>
    <Field label="Capacity"><span>{p.capacity ? p.capacity + ' h' : '—'}</span></Field>
    <Field label="Description" wide><textarea rows={3} value={d.description} onChange={e => setD({ ...d, description: e.target.value })} /></Field>
  </Dialog>
}

function CapacityDialog({ p, onClose }: { p: Plan; onClose: () => void }) {
  const st = useStore()
  const [v, setV] = useState(String(p.capacity || 80))
  return <Dialog title="Set Capacity" onClose={onClose} width={380} footer={<><Btn kind="primary" disabled={!st.canEdit || !(Number(v) > 0)} onClick={() => { st.act(x => { x.plans[p.id].capacity = Number(v) }, 'Capacity of ' + p.name + ': ' + v + ' h'); onClose() }}>Save</Btn><Btn onClick={onClose}>Cancel</Btn></>}>
    <Field label="Capacity (hours)"><input type="number" min={1} value={v} onChange={e => setV(e.target.value)} /></Field>
  </Dialog>
}

function PrioritizeDialog({ p, onClose }: { p: Plan; onClose: () => void }) {
  const st = useStore()
  const [order, setOrder] = useState(p.items.filter(i => st.items[i]))
  const mv = (i: number, d: number) => setOrder(o => { const n = o.slice(); const j = i + d; if (j < 0 || j >= n.length) return o; [n[i], n[j]] = [n[j], n[i]]; return n })
  return <Dialog title="Prioritize Planned Items" onClose={onClose} width={620} footer={<><Btn kind="primary" disabled={!st.canEdit} onClick={() => { st.act(x => { const rest = x.plans[p.id].items.filter(i => !order.includes(i)); x.plans[p.id].items = [...order, ...rest] }, 'Priorities saved'); onClose() }}>Save</Btn><Btn onClick={onClose}>Cancel</Btn></>}>
    <div className="pd-pl-prio">{order.map((i, k) => { const w = st.items[i]; return <div key={i}><b>{k + 1}</b><img src={typeIcon(w.type)} alt="" /><span>{w.id} - {w.title}</span><button type="button" onClick={() => mv(k, -1)} aria-label="Move up">▲</button><button type="button" onClick={() => mv(k, 1)} aria-label="Move down">▼</button></div> })}</div>
  </Dialog>
}

export function Board({ plan, onOpen }: { plan: Plan; onOpen: (id: string) => void }) {
  const st = useStore()
  const { items, canEdit } = st
  const [drag, setDrag] = useState<string | null>(null)
  const [swim, setSwim] = useState<'none' | 'assignee' | 'type'>('none')
  const ws = plan.items.map(i => items[i]).filter(Boolean).filter(w => !isReq(w.type))
  const cols = GEN_STATUS.filter(s => s.id !== 'rejected' && s.id !== 'reopened')
  const colOf = (w: WorkItem) => (w.status === 'reopened' ? 'inprogress' : w.status)
  const drop = (status: string) => {
    if (!drag) return
    const w = items[drag]
    setDrag(null)
    if (!w || colOf(w) === status) return
    if (!canEdit) { st.toast(st.readOnlyReason, 'warn'); return }
    const a = actionsFor(w.type, w.status).find(x => x.to === status)
    if (!a) { st.toast(`No workflow transition from “${statusOpt(w.type, w.status).name}” to “${statusOpt(w.type, status).name}” for ${w.id}`, 'warn'); return }
    st.act(d => ops.runAction(d, d.me, w.id, a.id, a.requires?.includes('resolution') ? { resolution: 'Done' } : {}), `${w.id}: ${a.name} → ${statusOpt(w.type, status).name}`)
  }
  const lanes = swim === 'none' ? [{ key: '', label: '' }] : [...new Set(ws.map(w => swim === 'assignee' ? w.assignee[0] || '' : w.type))].map(k => ({ key: k, label: swim === 'assignee' ? st.user(k).name : k }))
  return <div className="pd-board-wrap">
    <div className="pd-row pd-pad-y"><span className="pd-muted">Swimlanes:</span><Tabs small tabs={[{ id: 'none', label: 'None' }, { id: 'assignee', label: 'Assignee' }, { id: 'type', label: 'Type' }]} value={swim} onChange={setSwim} /><span className="pd-muted pd-small">Drag cards between columns – the matching workflow action is executed.</span></div>
    {lanes.map(l => <div key={l.key} className="pd-lane">
      {l.label && <div className="pd-lane-h">{l.label}</div>}
      <div className="pd-board">{cols.map(c => { const cards = ws.filter(w => colOf(w) === c.id && (swim === 'none' || (swim === 'assignee' ? (w.assignee[0] || '') : w.type) === l.key)); return <div key={c.id} className="pd-col" onDragOver={e => e.preventDefault()} onDrop={() => drop(c.id)}>
        <div className="pd-col-h"><span style={{ background: c.color }} />{c.name}<b>{cards.length}</b></div>
        {cards.map(w => <div key={w.id} className="pd-kcard" draggable={canEdit} onDragStart={() => setDrag(w.id)} onDragEnd={() => setDrag(null)} onClick={() => onOpen(w.id)}>
          <div className="pd-kcard-h"><TypeIcon t={w.type} s={14} /><b>{w.id}</b><span className="pd-flex" /><Severity type={w.type} s={w.severity} /></div>
          <div className="pd-kcard-t">{w.title}</div>
          <div className="pd-kcard-f"><Avatar u={st.user(w.assignee[0])} s={20} />{w.remaining !== undefined && <span className="pd-muted pd-small">{w.remaining} h left</span>}</div>
        </div>)}
      </div> })}</div>
    </div>)}
  </div>
}

function AddToPlanDialog({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const st = useStore()
  const [sel, setSel] = useState<string[]>([])
  const cands = Object.values(st.db.items).filter(w => w.project === plan.project && !plan.items.includes(w.id) && !doneLike(w) && !isReq(w.type) && w.type !== 'risk')
  return <Dialog title={'Add Work Items to ' + plan.name} icon="plan" onClose={onClose} width={640} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={!sel.length} onClick={() => { st.act(d => sel.forEach(i => ops.updateItem(d, d.me, i, { plannedIn: [...d.items[i].plannedIn, plan.id] })), `${sel.length} Work Item(s) planned`); onClose() }}>Add {sel.length}</Btn></>}>
    <div className="pd-pick">{cands.map(w => <label key={w.id} className={'pd-pick-row' + (sel.includes(w.id) ? ' on' : '')}><input type="checkbox" checked={sel.includes(w.id)} onChange={e => setSel(s => e.target.checked ? [...s, w.id] : s.filter(x => x !== w.id))} /><TypeIcon t={w.type} s={14} /><b>{w.id}</b><span>{w.title}</span><Status type={w.type} s={w.status} /></label>)}</div>
  </Dialog>
}

export function CreatePlanDialog({ onClose }: { onClose: () => void }) {
  const st = useStore()
  const [name, setName] = useState('Sprint 27')
  const [tpl, setTpl] = useState<'release' | 'iteration'>('iteration')
  const [parent, setParent] = useState('r1')
  const [start, setStart] = useState('2026-12-28'), [due, setDue] = useState('2027-01-08')
  return <Dialog title="Create Plan" icon="plan" onClose={onClose} width={480} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={!name.trim()} onClick={() => { let id = ''; st.act(d => { id = ops.createPlan(d, d.me, { project: st.project.id, name, template: tpl, parent: tpl === 'iteration' ? parent : undefined, start, due, status: 'notstarted', items: [], color: tpl === 'release' ? '#007993' : '#B8A92E', description: 'New ' + tpl, capacity: tpl === 'iteration' ? 80 : undefined }) }, 'Plan created'); onClose(); if (id) st.nav({ view: 'plan', id }) }}>Create</Btn></>}>
    <Field label="Name"><input autoFocus value={name} onChange={e => setName(e.target.value)} /></Field>
    <Field label="Template"><select value={tpl} onChange={e => setTpl(e.target.value as 'release' | 'iteration')}><option value="release">Release</option><option value="iteration">Iteration</option></select></Field>
    {tpl === 'iteration' && <Field label="Parent plan"><select value={parent} onChange={e => setParent(e.target.value)}>{Object.values(st.db.plans).filter(p => p.template === 'release' && p.project === st.project.id).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>}
    <Field label="Start"><input type="date" value={start} onChange={e => setStart(e.target.value)} /></Field>
    <Field label="Due"><input type="date" value={due} onChange={e => setDue(e.target.value)} /></Field>
  </Dialog>
}

export function TimesheetView() {
  const st = useStore()
  const { db, me } = st
  const [user, setUser] = useState(me.id)
  const week = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']
  const recs = db.work.filter(w => w.user === user)
  const byItem = useMemo(() => { const m: Record<string, Record<string, number>> = {}; recs.forEach(r => { m[r.item] = m[r.item] || {}; m[r.item][r.date] = (m[r.item][r.date] || 0) + r.hours }); return m }, [recs])
  const add = (item: string, date: string) => { const h = window.prompt(`Hours on ${item} (${date})`, '1'); const n = Number(h); if (h && n > 0) st.act(d => { d.work.push({ id: 'wr' + Date.now(), user: d.me, item, date, hours: n, comment: '' }); const w = d.items[item]; if (w) ops.updateItem(d, d.me, item, { spent: (w.spent || 0) + n }) }, `Logged ${n} h on ${item}`) }
  const assigned = Object.values(db.items).filter(w => w.assignee.includes(user) && !doneLike(w) && !isReq(w.type) && w.project === st.project.id).map(w => w.id)
  const rows = [...new Set([...Object.keys(byItem), ...assigned])]
  return <div className="pd-page">
    <div className="pd-pagehead"><h1><I n="clock" s={22} />Timesheet</h1><div className="pd-pagehead-actions"><select value={user} onChange={e => setUser(e.target.value)}>{db.users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></div></div>
    <div className="pd-muted pd-pad-y">Week 50 · Dec 7 – Dec 11, 2026 · click a cell to report work (Work Records)</div>
    <table className="pd-table pd-ts">
      <thead><tr><th>Work Item</th>{week.map(d => <th key={d} className={d === TODAY ? 'today' : ''} style={{ width: 90 }}>{new Date(d).toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })}</th>)}<th style={{ width: 80 }}>Total</th></tr></thead>
      <tbody>{rows.map(i => <tr key={i}><td><ItemRef id={i} /></td>{week.map(d => <td key={d} className={'pd-ts-cell' + (d === TODAY ? ' today' : '')} onClick={() => user === me.id && add(i, d)}>{byItem[i]?.[d] ? byItem[i][d] + ' h' : ''}</td>)}<td><b>{Object.values(byItem[i] || {}).reduce((a, b) => a + b, 0)} h</b></td></tr>)}</tbody>
      <tfoot><tr><th>Total</th>{week.map(d => <th key={d}>{recs.filter(r => r.date === d).reduce((a, b) => a + b.hours, 0)} h</th>)}<th>{recs.reduce((a, b) => a + b.hours, 0)} h</th></tr></tfoot>
    </table>
  </div>
}
