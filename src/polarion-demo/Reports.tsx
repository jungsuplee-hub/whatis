import { useMemo, useState, type ReactNode } from 'react'
import { useStore, useProjectItems } from './store'
import {
  ASIL, COMPONENTS, DOC_STATUS, GEN_SEVERITY, REQ_SEVERITY, isReq, roleDef, rpn, rpnTone, severityOpt, statusOpt, stripHtml, typeDef, uid,
  type Widget, type WorkItem,
} from './model'
import * as ops from './ops'
import { Avatar, Btn, Dialog, Donut, EnumLabel, Field, HBars, I, Legend, Progress, Status, Tabs, TypeIcon, UserTag, relTime } from './ui'
import { useQueryResult, MatrixView } from './WorkItems'
import { ItemRef, ImpactDialog } from './WorkItemForm'
import { runCounts, runParts } from './Testing'
import { planStats, Board } from './Planning'

const WIDGET_LIB: { kind: Widget['kind']; title: string; desc: string; icon: string; query?: string; field?: string }[] = [
  { kind: 'counts', title: 'Project KPIs', desc: 'Key figures of the project', icon: 'chart' },
  { kind: 'pie', title: 'Work Items by Status', desc: 'Pie chart grouped by a field', icon: 'target', query: 'type:systemrequirement', field: 'status' },
  { kind: 'bar', title: 'Work Items by Field', desc: 'Bar chart grouped by a field', icon: 'chart', query: 'type:issue', field: 'severity' },
  { kind: 'table', title: 'Work Items Table', desc: 'Table of Work Items from a query', icon: 'table', query: 'type:systemrequirement AND status:draft' },
  { kind: 'trace', title: 'Traceability Table Plus', desc: 'Requirement → design → test → result → defect', icon: 'matrix', query: 'type:systemrequirement' },
  { kind: 'coverage', title: 'Verification Coverage', desc: 'Requirements covered by tests', icon: 'shield' },
  { kind: 'testruns', title: 'Test Run Status', desc: 'Latest Test Runs and results', icon: 'test' },
  { kind: 'plan', title: 'Plan Progress', desc: 'Progress of a plan', icon: 'plan' },
  { kind: 'riskmatrix', title: 'Risk Matrix', desc: 'Severity × Occurrence heat map', icon: 'warn' },
  { kind: 'kanban', title: 'Kanban Board', desc: 'Board of a plan', icon: 'board' },
  { kind: 'activity', title: 'Activity Stream', desc: 'Latest changes', icon: 'history' },
  { kind: 'docs', title: 'Documents', desc: 'Documents with status', icon: 'doc' },
  { kind: 'text', title: 'Rich Text', desc: 'Free text block', icon: 'edit' },
]

const fieldValue = (w: WorkItem, f: string): { key: string; label: string; color: string } => {
  if (f === 'status') { const o = statusOpt(w.type, w.status); return { key: o.id, label: o.name, color: o.color } }
  if (f === 'severity') { const o = severityOpt(w.type, w.severity); return { key: o.id, label: o.name, color: o.color === '#000000' ? '#566573' : o.color } }
  if (f === 'type') { const t = typeDef(w.type); return { key: t.id, label: t.name, color: t.color } }
  if (f === 'assignee') return { key: w.assignee[0] || 'none', label: w.assignee[0] || 'Unassigned', color: '#5D6D7E' }
  const v = String(w.custom[f] ?? '—')
  const palette = ['#2E86C1', '#6B5BD2', '#00A3A8', '#D9822B', '#C0392B', '#27AE60', '#7F8C8D', '#B8A92E']
  const order = f === 'asil' ? ASIL : f === 'component' ? COMPONENTS : []
  const i = order.indexOf(v)
  return { key: v, label: v, color: f === 'asil' ? ['#95A5A6', '#F4D03F', '#F39C12', '#E67E22', '#C0392B'][Math.max(0, i)] : palette[(i < 0 ? v.length : i) % palette.length] }
}
const group = (ws: WorkItem[], f: string) => {
  const m = new Map<string, { v: number; c: string; label: string; key: string }>()
  ws.forEach(w => { const x = fieldValue(w, f); const e = m.get(x.key) || { v: 0, c: x.color, label: x.label, key: x.key }; e.v++; m.set(x.key, e) })
  const sevOrder = [...REQ_SEVERITY, ...GEN_SEVERITY].map(s => s.id)
  return [...m.values()].sort((a, b) => f === 'severity' ? sevOrder.indexOf(a.key) - sevOrder.indexOf(b.key) : b.v - a.v)
}

function WidgetView({ w, edit, onRemove, onEdit }: { w: Widget; edit: boolean; onRemove: () => void; onEdit: () => void }) {
  return <div className={'pd-widget span' + (w.span || 1) + ' k-' + w.kind}>
    <div className="pd-widget-h"><span>{w.title}</span>{edit && <span className="pd-widget-tools"><button type="button" onClick={onEdit} title="Configure"><I n="edit" s={13} /></button><button type="button" onClick={onRemove} title="Remove"><I n="trash" s={13} /></button></span>}</div>
    <div className="pd-widget-b"><WidgetBody w={w} /></div>
  </div>
}

function WidgetBody({ w }: { w: Widget }) {
  switch (w.kind) {
    case 'counts': return <CountsW />
    case 'pie': return <PieW w={w} />
    case 'bar': return <BarW w={w} />
    case 'table': return <TableW w={w} />
    case 'trace': return <TraceW query={w.query || 'type:systemrequirement'} />
    case 'coverage': return <CoverageW />
    case 'testruns': return <RunsW />
    case 'plan': return <PlanW id={w.plan || 'sprint-25'} />
    case 'riskmatrix': return <RiskMatrixW />
    case 'kanban': return <KanbanW id={w.plan || 'sprint-25'} />
    case 'activity': return <ActivityW />
    case 'docs': return <DocsW />
    case 'text': return <div className="pd-wtext" dangerouslySetInnerHTML={{ __html: w.text || '' }} />
    default: return null
  }
}

function CountsW() {
  const st = useStore()
  const ws = useProjectItems()
  const sys = ws.filter(w => w.type === 'systemrequirement')
  const covered = sys.filter(w => st.links.some(l => l.to === w.id && l.role === 'verifies')).length
  const issues = ws.filter(w => w.type === 'issue' && !['done', 'verified', 'rejected'].includes(w.status))
  const risks = ws.filter(w => w.type === 'risk' && rpn(w) >= 150)
  const suspect = st.links.filter(l => l.suspect && st.items[l.from]?.project === st.project.id).length
  const open = (q: string) => st.nav({ view: 'workitems', sub: 'q:' + q })
  const tiles: { label: string; v: ReactNode; sub: string; icon: string; tone: string; q?: string }[] = [
    { label: 'System Requirements', v: sys.length, sub: `${sys.filter(w => w.status === 'approved').length} approved`, icon: 'doc', tone: 'teal', q: 'type:systemrequirement' },
    { label: 'Verification Coverage', v: sys.length ? Math.round((covered / sys.length) * 100) + '%' : '—', sub: `${sys.length - covered} not covered`, icon: 'shield', tone: covered / Math.max(1, sys.length) > 0.8 ? 'green' : 'orange', q: 'type:systemrequirement AND NOT backlinkedWorkItems:verifies=*' },
    { label: 'Open Issues', v: issues.length, sub: `${issues.filter(w => ['blocker', 'critical'].includes(w.severity)).length} critical`, icon: 'warn', tone: 'red', q: 'type:issue AND NOT status:(done OR verified OR rejected)' },
    { label: 'High Risks (RPN ≥ 150)', v: risks.length, sub: `of ${ws.filter(w => w.type === 'risk').length} risks`, icon: 'target', tone: 'orange', q: 'type:risk' },
    { label: 'Suspect Links', v: suspect, sub: 'need review', icon: 'link', tone: suspect ? 'orange' : 'green', q: 'suspect:true' },
    { label: 'Test Cases', v: ws.filter(w => ['systemtestcase', 'softwaretestcase', 'unittestcase', 'testcase'].includes(w.type)).length, sub: `${Object.values(st.db.runs).filter(r => r.project === st.project.id).length} test runs`, icon: 'test', tone: 'blue', q: 'type:(systemtestcase OR softwaretestcase OR unittestcase)' },
  ]
  return <div className="pd-kpis">{tiles.map(t => <button type="button" key={t.label} className={'pd-kpi ' + t.tone} onClick={() => t.q && open(t.q)}><I n={t.icon} s={20} /><div><div className="pd-kpi-v">{t.v}</div><div className="pd-kpi-l">{t.label}</div><div className="pd-kpi-s">{t.sub}</div></div></button>)}</div>
}
function PieW({ w }: { w: Widget }) {
  const st = useStore()
  const ws = useQueryResult(w.query || '')
  const data = group(ws, w.field || 'status')
  return <div className="pd-row pd-pie"><Donut data={data} label={String(ws.length)} sub="items" /><div><Legend data={data} /><button type="button" className="pd-link sm" onClick={() => st.nav({ view: 'workitems', sub: 'q:' + (w.query || '') })}>Open in table</button></div></div>
}
function BarW({ w }: { w: Widget }) {
  const st = useStore()
  const ws = useQueryResult(w.query || '')
  const f = w.field || 'status'
  return <HBars data={group(ws, f)} onClick={k => st.nav({ view: 'workitems', sub: 'q:' + [w.query, `${f}:${k.replace(/\s/g, '_')}`].filter(Boolean).join(' AND ') })} />
}
function TableW({ w }: { w: Widget }) {
  const st = useStore()
  const ws = useQueryResult(w.query || '')
  const risk = ws.every(x => x.type === 'risk')
  const rows = risk ? [...ws].sort((a, b) => rpn(b) - rpn(a)) : ws
  return <div><table className="pd-table pd-wtable"><thead><tr><th style={{ width: 100 }}>ID</th><th>Title</th><th style={{ width: 120 }}>Status</th><th style={{ width: 110 }}>{risk ? 'RPN' : 'Severity'}</th><th style={{ width: 150 }}>Assignee</th></tr></thead>
    <tbody>{rows.slice(0, 12).map(x => <tr key={x.id} className="pd-clickrow" onClick={() => st.nav({ view: 'workitem', id: x.id })}><td><span className="pd-cell-id"><TypeIcon t={x.type} s={14} />{x.id}</span></td><td>{x.title}</td><td><Status type={x.type} s={x.status} /></td><td>{risk ? <span className={'pd-rpn ' + rpnTone(rpn(x))}>{rpn(x)}</span> : <span style={{ color: severityOpt(x.type, x.severity).color }}>{severityOpt(x.type, x.severity).name}</span>}</td><td><UserTag id={x.assignee[0]} /></td></tr>)}</tbody></table>
    <div className="pd-wfoot"><span className="pd-muted">{ws.length} items</span>{ws.length > 12 && <button type="button" className="pd-link sm" onClick={() => st.nav({ view: 'workitems', sub: 'q:' + (w.query || '') })}>Show all</button>}</div></div>
}
export function TraceW({ query }: { query: string }) {
  const st = useStore()
  const { links, items, db } = st
  const reqs = useQueryResult(query).filter(w => isReq(w.type))
  const lastResult = (tc: string) => { const r = Object.values(db.runs).filter(x => x.records.some(y => y.tc === tc && y.result !== 'notrun')).sort((a, b) => b.created.localeCompare(a.created))[0]; return r?.records.find(y => y.tc === tc)?.result }
  const chip = (id: string, extra?: ReactNode, suspect?: boolean) => <span key={id} className={'pd-tchip' + (suspect ? ' suspect' : '')} title={items[id]?.title}><TypeIcon t={items[id]?.type || 'task'} s={12} /><button type="button" className="pd-link" onClick={() => st.nav({ view: 'workitem', id })}>{id}</button>{extra}</span>
  return <div className="pd-trace-scroll"><table className="pd-table pd-trace">
    <thead><tr><th style={{ width: 260 }}>Requirement</th><th>Refined by (SW)</th><th>Verified by (Test Case → last result)</th><th>Issues</th><th>Risks</th></tr></thead>
    <tbody>{reqs.map(r => {
      const sw = links.filter(l => l.to === r.id && l.role === 'refines')
      const tc = links.filter(l => l.to === r.id && l.role === 'verifies')
      const iss = links.filter(l => l.to === r.id && l.role === 'affects').map(l => l.from)
      const rk = links.filter(l => l.to === r.id && l.role === 'assesses').map(l => l.from)
      return <tr key={r.id} className={tc.length === 0 ? 'gap' : ''}>
        <td><span className="pd-cell-id"><TypeIcon t={r.type} s={13} /><button type="button" className="pd-link" onClick={() => st.nav({ view: 'workitem', id: r.id })}>{r.id}</button></span> <span className="pd-small">{r.title}</span></td>
        <td>{sw.map(l => chip(l.from, undefined, l.suspect))}</td>
        <td>{tc.length ? tc.map(l => { const res = lastResult(l.from); return chip(l.from, res ? <span className={'pd-result sm ' + res}>{res === 'notrun' ? '–' : res}</span> : <span className="pd-result sm notrun">not run</span>, l.suspect) }) : <span className="pd-gap-tag">No test case</span>}</td>
        <td>{iss.map(i => chip(i, <Status type="issue" s={items[i]?.status || 'open'} />))}</td>
        <td>{rk.map(i => chip(i, <span className={'pd-rpn sm ' + rpnTone(items[i] ? rpn(items[i]) : 0)}>{items[i] ? rpn(items[i]) : ''}</span>))}</td>
      </tr>
    })}</tbody>
  </table></div>
}
function CoverageW() {
  const st = useStore()
  const ws = useProjectItems()
  const sys = ws.filter(w => w.type === 'systemrequirement')
  const covered = sys.filter(w => st.links.some(l => l.to === w.id && l.role === 'verifies'))
  const passed = covered.filter(w => st.links.filter(l => l.to === w.id && l.role === 'verifies').every(l => Object.values(st.db.runs).some(r => r.records.some(x => x.tc === l.from && x.result === 'passed'))))
  const sw = ws.filter(w => w.type === 'softwarerequirement'), swc = sw.filter(w => st.links.some(l => l.to === w.id && l.role === 'verifies'))
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
  return <div className="pd-coverage">
    <Donut data={[{ v: passed.length, c: '#2ECC71', label: 'Covered & passed' }, { v: covered.length - passed.length, c: '#F1C40F', label: 'Covered, not passed' }, { v: sys.length - covered.length, c: '#E74C3C', label: 'Not covered' }]} label={pct(covered.length, sys.length) + '%'} sub="covered" />
    <div className="pd-cov-list">
      <div><span className="pd-dot" style={{ background: '#2ECC71' }} />Covered &amp; passed <b>{passed.length}</b></div>
      <div><span className="pd-dot" style={{ background: '#F1C40F' }} />Covered, not yet passed <b>{covered.length - passed.length}</b></div>
      <div><span className="pd-dot" style={{ background: '#E74C3C' }} />Not covered <b>{sys.length - covered.length}</b></div>
      <div className="pd-pad-t pd-small">Software requirements: <b>{pct(swc.length, sw.length)}%</b> covered</div>
      <button type="button" className="pd-link sm" onClick={() => st.nav({ view: 'workitems', sub: 'q:type:systemrequirement AND NOT backlinkedWorkItems:verifies=*' })}>Show uncovered requirements</button>
    </div>
  </div>
}
function RunsW() {
  const st = useStore()
  const runs = Object.values(st.db.runs).filter(r => r.project === st.project.id).sort((a, b) => b.created.localeCompare(a.created)).slice(0, 5)
  return <div className="pd-runsw">{runs.map(r => { const c = runCounts(r); return <button type="button" key={r.id} className="pd-runsw-row" onClick={() => st.nav({ view: 'testrun', id: r.id })}><I n="test" /><div className="pd-runsw-t"><b>{r.title}</b><span className="pd-muted pd-small">{r.id} · {relTime(r.created)}</span></div><div className="pd-runsw-p"><Progress parts={runParts(r)} height={9} /><span className="pd-small">{c.passed} passed · {c.failed} failed · {c.blocked} blocked · {c.notrun} not tested</span></div></button> })}</div>
}
function PlanW({ id }: { id: string }) {
  const st = useStore()
  const p = st.db.plans[id]
  if (!p) return <div className="pd-muted">Plan not found.</div>
  const s = planStats(p, st.items)
  return <button type="button" className="pd-planw" onClick={() => st.nav({ view: 'plan', id })}>
    <div className="pd-row"><b>{p.name}</b><span className="pd-flex" /><span className="pd-muted pd-small">{new Date(p.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {new Date(p.due).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span></div>
    <div className="pd-bigpct">{s.pct}%</div>
    <Progress parts={[{ v: s.done, c: '#2ECC71', label: 'Done' }, { v: s.total - s.done, c: '#D5D6DA', label: 'Open' }]} height={10} />
    <div className="pd-muted pd-small pd-pad-t">{s.done}/{s.total} resolved · {s.rem} h remaining</div>
  </button>
}
function RiskMatrixW() {
  const st = useStore()
  const risks = useProjectItems().filter(w => w.type === 'risk')
  const bin = (v: number) => Math.min(4, Math.max(0, Math.ceil(v / 2) - 1))
  const grid: WorkItem[][][] = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => []))
  risks.forEach(w => { grid[4 - bin(Number(w.custom.severityRating || 1))][bin(Number(w.custom.occurrenceRating || 1))].push(w) })
  const tone = (r: number, c: number) => { const s = (4 - r) + c; return s >= 6 ? 'h' : s >= 4 ? 'm' : 'l' }
  return <div className="pd-riskm"><div className="pd-riskm-y">Severity →</div><table><tbody>{grid.map((row, r) => <tr key={r}><th>{['9–10', '7–8', '5–6', '3–4', '1–2'][r]}</th>{row.map((cell, c) => <td key={c} className={'t-' + tone(r, c)}>{cell.map(w => <button type="button" key={w.id} className="pd-riskdot" title={`${w.id} ${w.title} (RPN ${rpn(w)})`} onClick={() => st.nav({ view: 'workitem', id: w.id })}>{w.id.replace('DP-', '')}</button>)}</td>)}</tr>)}
    <tr><th /><>{['1–2', '3–4', '5–6', '7–8', '9–10'].map(x => <th key={x}>{x}</th>)}</></tr></tbody></table><div className="pd-riskm-x">Occurrence →</div></div>
}
function KanbanW({ id }: { id: string }) {
  const st = useStore()
  const [sel, setSel] = useState<string | null>(null)
  const p = st.db.plans[id]
  if (!p) return null
  return <><Board plan={p} onOpen={setSel} />{sel && <Dialog title={sel} onClose={() => setSel(null)} width={760}><div className="pd-muted">Open <ItemRef id={sel} /> to see the full form.</div></Dialog>}</>
}
export function ActivityW({ limit = 12, user }: { limit?: number; user?: string }) {
  const st = useStore()
  const hs = st.db.history.filter(h => h.project === st.project.id && (!user || h.user === user)).slice(-limit).reverse()
  return <div className="pd-activity">{hs.map(h => <div key={h.rev} className="pd-act">
    <Avatar u={st.user(h.user)} s={26} />
    <div><div><b>{st.user(h.user).name}</b> {h.text.replace(/^(\w+) /, (_m, v) => v + ' ')}</div>
      {h.field && h.from !== undefined && h.kind !== 'workflow' && h.field !== 'description' && <div className="pd-small pd-muted"><s>{stripHtml(h.from).slice(0, 60)}</s> → {stripHtml(h.to || '').slice(0, 60)}</div>}
      <div className="pd-small pd-muted">{relTime(h.date)} · rev. {h.rev}{st.items[h.target] && <> · <ItemRef id={h.target} showTitle={false} /></>}</div></div>
  </div>)}</div>
}
function DocsW() {
  const st = useStore()
  const docs = Object.values(st.db.docs).filter(d => d.project === st.project.id)
  return <table className="pd-table pd-wtable"><thead><tr><th>Document</th><th style={{ width: 120 }}>Status</th><th style={{ width: 80 }}>Items</th><th style={{ width: 110 }}>Updated</th></tr></thead><tbody>{docs.map(d => <tr key={d.id} className="pd-clickrow" onClick={() => st.nav({ view: 'doc', id: d.id })}><td><span className="pd-doc-name"><I n="doc" />{d.title}</span></td><td><EnumLabel o={DOC_STATUS.find(s => s.id === d.status) || DOC_STATUS[0]} /></td><td>{d.blocks.filter(b => b.kind === 'wi').length}</td><td>{relTime(d.updated)}</td></tr>)}</tbody></table>
}

// ------------------------------------------------------------------ pages
export function PageView({ id }: { id: string }) {
  const st = useStore()
  const { db, project, canEdit } = st
  const pid = id === 'home' && project.id !== 'drivepilot' ? 'home-' + project.id : id
  const page = db.pages[pid] || (id === 'home' ? { id: pid, project: project.id, space: '_default', title: project.name + ' – Project Dashboard', author: project.lead, updated: '2026-12-01T09:00:00Z', kind: 'report' as const, widgets: [{ id: 'g1', kind: 'counts' as const, title: 'Project at a glance', span: 3 as const }, { id: 'g2', kind: 'pie' as const, title: 'Work Items by Type', query: '', field: 'type' }, { id: 'g3', kind: 'docs' as const, title: 'Documents', span: 2 as const }, { id: 'g4', kind: 'activity' as const, title: 'Activity Stream', span: 3 as const }] } : null)
  const [edit, setEdit] = useState(false)
  const [widgets, setWidgets] = useState<Widget[] | null>(null)
  const [cfg, setCfg] = useState<Widget | null>(null)
  if (!page) return <div className="pd-page"><div className="pd-empty"><b>Page not found</b></div></div>
  const list = widgets || page.widgets
  const save = () => { st.act(d => { d.pages[pid] = { ...page, widgets: list, updated: ops.nowIso() } as typeof page; ops.hist(d, { user: d.me, target: pid, kind: 'doc', text: `edited page "${page.title}"`, project: project.id }) }, 'Page saved'); setEdit(false); setWidgets(null) }
  return <div className={'pd-page pd-lr' + (edit ? ' editing' : '')}>
    <div className="pd-pagehead"><h1>{id === 'home' ? <I n="home" s={22} /> : <I n="page" s={22} />}{page.title}</h1>
      <div className="pd-pagehead-actions">
        {!edit && <span className="pd-muted pd-small">Updated {relTime(page.updated)} by {st.user(page.author).name}</span>}
        {!edit && <Btn icon="download" onClick={() => window.print()}>Export to PDF</Btn>}
        {!edit && canEdit && <Btn icon="edit" onClick={() => { setEdit(true); setWidgets(page.widgets) }}>Edit Page</Btn>}
        {edit && <><Btn onClick={() => { setEdit(false); setWidgets(null) }}>Cancel</Btn><Btn kind="primary" icon="save" onClick={save}>Save</Btn></>}
      </div></div>
    <div className="pd-lr-body">
      <div className="pd-widgets">{list.map(w => <WidgetView key={w.id} w={w} edit={edit} onRemove={() => setWidgets(ws => (ws || []).filter(x => x.id !== w.id))} onEdit={() => setCfg(w)} />)}</div>
      {edit && <aside className="pd-wlib"><div className="pd-wlib-h">Widgets</div><div className="pd-muted pd-small pd-pad-x">Click to add a widget to the page.</div>{WIDGET_LIB.map(l => <button type="button" key={l.kind} className="pd-wlib-i" onClick={() => setWidgets(ws => [...(ws || []), { id: uid('w'), kind: l.kind, title: l.title, query: l.query, field: l.field, span: ['trace', 'table', 'kanban', 'counts', 'testruns'].includes(l.kind) ? 3 : 1, text: l.kind === 'text' ? 'Double-click to edit this text.' : undefined }])}><I n={l.icon} /><div><b>{l.title}</b><span>{l.desc}</span></div></button>)}</aside>}
    </div>
    {cfg && <WidgetConfig w={cfg} onClose={() => setCfg(null)} onSave={nw => { setWidgets(ws => (ws || []).map(x => (x.id === nw.id ? nw : x))); setCfg(null) }} />}
  </div>
}
function WidgetConfig({ w, onClose, onSave }: { w: Widget; onClose: () => void; onSave: (w: Widget) => void }) {
  const [x, setX] = useState<Widget>({ ...w })
  return <Dialog title={'Configure – ' + w.title} icon="edit" onClose={onClose} width={520} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={() => onSave(x)}>Apply</Btn></>}>
    <Field label="Title"><input value={x.title} onChange={e => setX({ ...x, title: e.target.value })} /></Field>
    {['pie', 'bar', 'table', 'trace'].includes(x.kind) && <Field label="Query (Lucene)"><input value={x.query || ''} onChange={e => setX({ ...x, query: e.target.value })} /></Field>}
    {['pie', 'bar'].includes(x.kind) && <Field label="Group by"><select value={x.field} onChange={e => setX({ ...x, field: e.target.value })}>{['status', 'severity', 'type', 'assignee', 'asil', 'component', 'verificationMethod'].map(f => <option key={f}>{f}</option>)}</select></Field>}
    {x.kind === 'text' && <Field label="Text (HTML)"><textarea rows={5} value={x.text || ''} onChange={e => setX({ ...x, text: e.target.value })} /></Field>}
    <Field label="Width"><select value={x.span || 1} onChange={e => setX({ ...x, span: Number(e.target.value) as 1 | 2 | 3 })}><option value={1}>1/3</option><option value={2}>2/3</option><option value={3}>Full width</option></select></Field>
  </Dialog>
}

export function PagesView() {
  const { db, project, nav } = useStore()
  const pages = Object.values(db.pages).filter(p => p.project === project.id)
  return <div className="pd-page"><div className="pd-pagehead"><h1><I n="chart" s={22} />Reports</h1></div>
    <div className="pd-cards">{pages.map(p => <button type="button" key={p.id} className="pd-pagecard" onClick={() => nav(p.id === 'home' ? { view: 'home' } : { view: 'page', id: p.id })}><I n={p.kind === 'info' ? 'wiki' : 'page'} s={22} /><b>{p.title}</b><span className="pd-muted pd-small">{p.kind === 'info' ? 'Info Page' : 'LiveReport'} · {p.widgets.length} widgets · {relTime(p.updated)}</span><span className="pd-pagecard-kinds">{[...new Set(p.widgets.map(w => w.kind))].slice(0, 5).map(k => <span key={k} className="pd-tag light">{k}</span>)}</span></button>)}</div>
  </div>
}

// ------------------------------------------------------------------ My Polarion
export function MyPolarion() {
  const st = useStore()
  const { db, me, items, nav } = st
  const mine = Object.values(items).filter(w => w.assignee.includes(me.id) && !['done', 'verified', 'rejected', 'approved'].includes(w.status))
  const approvals = Object.values(items).filter(w => w.approvals.some(a => a.user === me.id && a.status === 'waiting'))
  const signs = Object.values(db.docs).filter(d => d.signatures.some(s => s.user === me.id && s.status === 'waiting'))
  const watched = Object.values(items).filter(w => w.watchers.includes(me.id))
  const toRun = Object.values(db.runs).filter(r => ['open', 'inProgress'].includes(r.status) && r.records.some(x => x.result === 'notrun'))
  return <div className="pd-page">
    <div className="pd-pagehead"><h1><Avatar u={me} s={30} />My Polarion</h1><span className="pd-muted">Welcome back, {me.name.split(' ')[0]} · {me.role}</span></div>
    <div className="pd-widgets">
      <div className="pd-widget span2"><div className="pd-widget-h"><span>Work Item Approval Center</span><span className="pd-count">{approvals.length + signs.length}</span></div><div className="pd-widget-b">
        {approvals.length + signs.length === 0 && <div className="pd-muted">Nothing waiting for your approval.</div>}
        {approvals.map(w => <div key={w.id} className="pd-apprrow"><ItemRef id={w.id} /><Status type={w.type} s={w.status} /><span className="pd-flex" /><span className="pd-muted pd-small">{w.approvals.filter(a => a.status === 'approved').length}/{w.approvals.length} approved</span><Btn small kind="primary" onClick={() => st.act(d => ops.setApproval(d, d.me, w.id, 'approved'), 'You approved ' + w.id)}>Approve</Btn><Btn small onClick={() => st.act(d => ops.setApproval(d, d.me, w.id, 'disapproved'), 'You disapproved ' + w.id)}>Disapprove</Btn></div>)}
        {signs.map(d => <div key={d.id} className="pd-apprrow"><I n="doc" /><button type="button" className="pd-link" onClick={() => nav({ view: 'doc', id: d.id })}>{d.title}</button><span className="pd-tag">Signature requested</span><span className="pd-flex" /><Btn small onClick={() => nav({ view: 'doc', id: d.id })}>Open &amp; sign</Btn></div>)}
      </div></div>
      <div className="pd-widget"><div className="pd-widget-h"><span>My Activity</span></div><div className="pd-widget-b"><ActivityW limit={6} user={me.id} /></div></div>
      <div className="pd-widget span2"><div className="pd-widget-h"><span>My Open Work Items</span><span className="pd-count">{mine.length}</span></div><div className="pd-widget-b"><table className="pd-table pd-wtable"><tbody>{mine.map(w => <tr key={w.id} className="pd-clickrow" onClick={() => nav({ view: 'workitem', id: w.id }, w.project)}><td style={{ width: 100 }}><span className="pd-cell-id"><TypeIcon t={w.type} s={14} />{w.id}</span></td><td>{w.title}</td><td style={{ width: 120 }}><Status type={w.type} s={w.status} /></td><td style={{ width: 90 }} className="pd-small">{w.due ? 'due ' + new Date(w.due).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''}</td></tr>)}</tbody></table></div></div>
      <div className="pd-widget"><div className="pd-widget-h"><span>Tests to Execute</span></div><div className="pd-widget-b">{toRun.map(r => <button type="button" key={r.id} className="pd-runsw-row" onClick={() => nav({ view: 'testrun', id: r.id })}><I n="test" /><div className="pd-runsw-t"><b>{r.title}</b><span className="pd-muted pd-small">{r.records.filter(x => x.result === 'notrun').length} not tested</span></div></button>)}</div></div>
      <div className="pd-widget span3"><div className="pd-widget-h"><span>Watched Work Items</span><span className="pd-count">{watched.length}</span></div><div className="pd-widget-b pd-watchlist">{watched.map(w => <div key={w.id} className="pd-watch"><ItemRef id={w.id} /><Status type={w.type} s={w.status} /><span className="pd-muted pd-small">updated {relTime(w.updated)}</span></div>)}</div></div>
    </div>
  </div>
}

// ------------------------------------------------------------------ Traceability
export function TraceabilityView() {
  const st = useStore()
  const { route, nav, links, items, canEdit } = st
  const tab = (route.sub || route.id || 'matrix') as 'matrix' | 'chain' | 'impact' | 'suspect'
  const [pick, setPick] = useState('DP-107')
  const suspects = links.filter(l => l.suspect && items[l.from]?.project === st.project.id)
  const reqs = useMemo(() => Object.values(items).filter(w => w.project === st.project.id && isReq(w.type)), [items, st.project.id])
  return <div className="pd-page pd-trace-page">
    <div className="pd-pagehead"><h1><I n="matrix" s={22} />Traceability</h1></div>
    <Tabs tabs={[{ id: 'matrix', label: 'Traceability Matrix', icon: 'matrix' }, { id: 'chain', label: 'Traceability Table Plus', icon: 'table' }, { id: 'impact', label: 'Impact Analysis', icon: 'target' }, { id: 'suspect', label: 'Suspect Links', icon: 'warn', count: suspects.length }]} value={tab} onChange={t => nav({ view: 'traceability', sub: t })} />
    {tab === 'matrix' && <MatrixView />}
    {tab === 'chain' && <TraceW query="type:systemrequirement" />}
    {tab === 'impact' && <div className="pd-pad-y"><div className="pd-row"><Field label="Analyze impact of"><select value={pick} onChange={e => setPick(e.target.value)}>{reqs.map(w => <option key={w.id} value={w.id}>{w.id} – {w.title}</option>)}</select></Field><Btn kind="primary" icon="target" onClick={() => st.openDialog(close => <ImpactDialog id={pick} onClose={close} />)}>Run Impact Analysis</Btn></div>
      <div className="pd-impact-graph"><ImpactGraph id={pick} /></div></div>}
    {tab === 'suspect' && <div className="pd-pad-y">
      <p className="pd-muted">Links become <b>suspect</b> when the upstream Work Item changes after the link was created. Review the downstream item and clear the flag.</p>
      <table className="pd-table"><thead><tr><th>Downstream Work Item</th><th style={{ width: 120 }}>Link role</th><th>Changed upstream Work Item</th><th style={{ width: 160 }}>Last change</th><th style={{ width: 100 }} /></tr></thead>
        <tbody>{suspects.map(l => { const h = st.db.history.filter(x => x.target === l.to && (x.field === 'description' || x.field === 'title')).slice(-1)[0]; return <tr key={l.from + l.to}><td><ItemRef id={l.from} /></td><td>{roleDef(l.role).name}</td><td><ItemRef id={l.to} /></td><td className="pd-small">{h ? <>{st.user(h.user).name} · {relTime(h.date)}</> : '—'}</td><td>{canEdit && <Btn small onClick={() => st.act(d => ops.clearSuspect(d, d.me, l), 'Suspect flag cleared')}>Clear</Btn>}</td></tr> })}</tbody></table>
      {suspects.length === 0 && <div className="pd-empty"><I n="check" s={26} /><b>No suspect links</b>Edit the description of an approved requirement to see suspect links appear.</div>}
    </div>}
  </div>
}

function ImpactGraph({ id }: { id: string }) {
  const st = useStore()
  const { links, items } = st
  const center = items[id]
  if (!center) return null
  const up = links.filter(l => l.from === id).map(l => ({ id: l.to, role: roleDef(l.role).name, suspect: l.suspect }))
  const down = links.filter(l => l.to === id).map(l => ({ id: l.from, role: roleDef(l.role).opposite, suspect: l.suspect }))
  const W = 900, rowH = 46
  const H = Math.max(up.length, down.length, 1) * rowH + 40
  const node = (x: number, y: number, wid: string, key: string, hl?: boolean) => { const w = items[wid]; if (!w) return null; return <g key={key} transform={`translate(${x} ${y})`} className={'pd-ig-node' + (hl ? ' c' : '')} onClick={() => st.nav({ view: 'workitem', id: wid })}><rect width={250} height={34} rx={5} /><rect width={6} height={34} rx={2} fill={typeDef(w.type).color} /><text x={14} y={14} className="pd-ig-id">{w.id} · {statusOpt(w.type, w.status).name}</text><text x={14} y={27} className="pd-ig-t">{w.title.length > 34 ? w.title.slice(0, 33) + '…' : w.title}</text></g> }
  const cy = H / 2 - 17
  return <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="pd-ig">
    {down.map((d, i) => <g key={'ld' + i}><path d={`M260 ${20 + i * rowH + 17} C 300 ${20 + i * rowH + 17}, 300 ${cy + 17}, 325 ${cy + 17}`} fill="none" stroke={d.suspect ? '#C75300' : '#A0A4AE'} strokeWidth={1.4} strokeDasharray={d.suspect ? '4 3' : undefined} /><text x={262} y={20 + i * rowH + 12} className="pd-ig-role">{d.role}</text></g>)}
    {up.map((u, i) => <g key={'lu' + i}><path d={`M575 ${cy + 17} C 600 ${cy + 17}, 600 ${20 + i * rowH + 17}, 640 ${20 + i * rowH + 17}`} fill="none" stroke={u.suspect ? '#C75300' : '#A0A4AE'} strokeWidth={1.4} strokeDasharray={u.suspect ? '4 3' : undefined} /><text x={585} y={20 + i * rowH + 12} className="pd-ig-role">{u.role}</text></g>)}
    {down.map((d, i) => node(10, 20 + i * rowH, d.id, 'd' + i))}
    {node(325, cy, id, 'c', true)}
    {up.map((u, i) => node(640, 20 + i * rowH, u.id, 'u' + i))}
    <text x={10} y={12} className="pd-ig-h">Downstream (impacted)</text><text x={640} y={12} className="pd-ig-h">Upstream</text>
  </svg>
}
