import { useState } from 'react'
import { useStore } from './store'
import type { Plan, WorkItem } from './model'
import { ACT, img } from './assets'

// "Dashboard" page of the V-Model template (Default Space), 1:1 with Polarion 2612:
// Current Release / Current Iteration boxes, then 1-year activity charts with an info box and an "in process" chart.
const MONTHS = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}-01`)
const DONE = ['done', 'verified', 'approved', 'rejected']

export function LineChart({ series, w, h, ticks, labels = MONTHS, tickLabel = (s: string) => s }: { series: { name: string; color: string; values: number[] }[]; w: number; h: number; ticks: number[]; labels?: string[]; tickLabel?: (s: string) => string }) {
  const max = Math.max(1, ...series.flatMap(s => s.values))
  const L = 44, R = 32, T = 14, B = 34
  const x = (i: number) => L + (i * (w - L - R)) / (labels.length - 1)
  const y = (v: number) => T + (h - T - B) * (1 - v / max)
  const yt = max <= 1 ? [0, 1] : [0, Math.round(max / 2), max]
  return <div className="pd-dash-chart">
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={series.map(s => s.name).join(', ')}>
      <text x={12} y={(h - B + T) / 2} transform={`rotate(-90 12 ${(h - B + T) / 2})`} className="ax" textAnchor="middle">Values</text>
      {yt.map(v => <g key={v}><text x={L - 18} y={y(v) + 4} className="ax" textAnchor="end">{v}</text>{v > 0 && <line x1={L} x2={w - R} y1={y(v)} y2={y(v)} className="grid" />}</g>)}
      <line x1={L} x2={w - R} y1={h - B + 6} y2={h - B + 6} className="base" />
      {ticks.map(i => <g key={i}><line x1={x(i)} x2={x(i)} y1={h - B + 6} y2={h - B + 10} className="base" /><text x={x(i)} y={h - B + 24} className="ax" textAnchor="middle">{tickLabel(labels[i])}</text></g>)}
      {series.map(s => <g key={s.name}>
        <polyline fill="none" stroke={s.color} strokeWidth={2} points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
        {s.values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={3.5} fill={s.color}><title>{`${s.name} – ${labels[i]}: ${v}`}</title></circle>)}
      </g>)}
    </svg>
    <div className="pd-dash-legend">{series.map(s => <span key={s.name}><i style={{ background: s.color }}><b style={{ background: s.color }} /></i>{s.name}</span>)}</div>
  </div>
}

function PlanBox({ title, plan, items, kind }: { title: string; plan?: Plan; items: Record<string, WorkItem>; kind: 'Release' | 'Iteration' }) {
  const st = useStore()
  if (!plan) return <><h2 className="pd-dash-h2 half">{title}</h2><div className="pd-dash-warn"><img src={img('ria/images/icon-indicatorValidationWarning16.png')} alt="" />There is no {kind} <b>In Progress</b>.</div></>
  const its = plan.items.map(i => items[i]).filter(Boolean)
  const done = its.filter(w => DONE.includes(w.status)).length
  const pct = its.length ? Math.round((done / its.length) * 100) : 0
  const days = Math.max(0, Math.round((new Date(plan.due).getTime() - Date.now()) / 86400000))
  return <><h2 className="pd-dash-h2 half">{title}</h2>
    <div className="pd-dash-plan">
      <div className="t"><button type="button" className="pd-home-link" onClick={() => st.nav({ view: 'plan', id: plan.id })}>{plan.name}</button><span>{plan.start} – {plan.due} · {days} day(s) left</span></div>
      <div className="bar"><span style={{ width: pct + '%' }} /></div>
      <div className="n"><b>{pct}%</b> done · {done} of {its.length} Work Items resolved</div>
    </div></>
}

export function DashboardPage() {
  const st = useStore()
  const { db, project, items } = st
  const [tools, setTools] = useState(false)
  const all = Object.values(items).filter(w => w.project === project.id)
  const plans = Object.values(db.plans).filter(p => p.project === project.id && p.status === 'inprogress')
  const rel = plans.find(p => p.template === 'release')
  const it = plans.find(p => p.template === 'iteration')
  const month = (iso?: string) => (iso || '').slice(0, 7)
  const per = (ws: WorkItem[], f: (w: WorkItem) => string | undefined) => MONTHS.map(m => ws.filter(w => month(f(w)) === m.slice(0, 7)).length)
  const inProc = (ws: WorkItem[], states: string[]) => MONTHS.map(m => { const end = new Date(new Date(m).getFullYear(), new Date(m).getMonth() + 1, 1).toISOString(); return ws.filter(w => w.created < end && states.includes(w.status)).length })
  const issues = all.filter(w => w.type === 'issue')
  const crs = all.filter(w => w.type === 'changerequest')
  const big = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
  const small = [0, 4, 8]
  return <div className="pd-home pd-dash">
    <div className="pd-home-tools">
      <button type="button" className="pd-home-exp" onClick={() => setTools(!tools)}>{tools ? 'Collapse Tools' : 'Expand Tools'}</button>
      {tools && <div className="pd-home-toolbar">
        <button type="button" onClick={() => st.nav({ view: 'page', id: 'home', sub: 'widgets' })}><img src={ACT('edit.gif')} alt="" />Edit (Widget Editor)</button>
        <button type="button" onClick={() => window.print()}><img src={img('ria/images/dle/operations/actionPdfExport16.svg')} alt="" />Export to PDF</button>
      </div>}
    </div>
    <h1 className="pd-home-h1">Dashboard</h1>
    <div className="pd-dash-top">
      <PlanBox title="Current Release" plan={rel} items={items} kind="Release" />
      <PlanBox title="Current Iteration" plan={it} items={items} kind="Iteration" />
    </div>
    <h2 className="pd-dash-h2">Issue Activity (1 year)</h2>
    <div className="pd-dash-row">
      <LineChart w={900} h={250} ticks={big} series={[{ name: 'New Issues', color: '#9c5fb5', values: per(issues, w => w.created) }, { name: 'New Verified Issues', color: '#1e7d1e', values: per(issues.filter(w => w.status === 'verified'), w => w.updated) }]} />
      <div className="pd-dash-side"><div className="pd-dash-info"><img src={img('wiki/skins/sidecar/images/msginfo.png')} alt="" />Info: Issues that are In Progress, Reopened or Done.</div>
        <div className="pd-dash-ct">Issues in Process</div>
        <LineChart w={380} h={150} ticks={small} series={[{ name: 'Total Issues in Process', color: '#a30000', values: inProc(issues, ['inprogress', 'reopened', 'done']) }]} /></div>
    </div>
    <h2 className="pd-dash-h2">Change Requests Activity (1 year)</h2>
    <div className="pd-dash-row">
      <LineChart w={900} h={250} ticks={big} series={[{ name: 'New Change Requests', color: '#9c5fb5', values: per(crs, w => w.created) }, { name: 'New Approved Change Requests', color: '#1e7d1e', values: per(crs.filter(w => ['approved', 'done', 'verified'].includes(w.status)), w => w.updated) }]} />
      <div className="pd-dash-side"><div className="pd-dash-info"><img src={img('wiki/skins/sidecar/images/msginfo.png')} alt="" />Info: Change Requests that are either Reviewed or Approved.</div>
        <div className="pd-dash-ct">Change Requests in Process</div>
        <LineChart w={380} h={150} ticks={small} series={[{ name: 'Total Change Requests in Process', color: '#a30000', values: inProc(crs, ['reviewed', 'approved', 'inprogress']) }]} /></div>
    </div>
  </div>
}
