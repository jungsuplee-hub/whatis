import { useMemo, useState } from 'react'
import { useStore } from './store'
import { GEN_STATUS, actionsFor, fmtDate, isReq, statusOpt, type Plan, type WorkItem } from './model'
import * as ops from './ops'
import { Avatar, Btn, Dialog, Field, I, ListBar, Progress, Severity, Status, Tabs, TypeIcon, UserTag } from './ui'
import { img } from './assets'
import { ItemRef, WorkItemForm } from './WorkItemForm'
import { CreateRunDialog } from './Testing'

const TODAY = '2026-12-09'
const doneLike = (w: WorkItem) => ['done', 'verified', 'approved', 'rejected'].includes(w.status)
export function planStats(p: Plan, items: Record<string, WorkItem>) {
  const ws = p.items.map(i => items[i]).filter(Boolean)
  const done = ws.filter(doneLike).length
  const est = ws.reduce((a, w) => a + (w.estimate || 0), 0), rem = ws.reduce((a, w) => a + (doneLike(w) ? 0 : (w.remaining ?? w.estimate ?? 0)), 0)
  return { total: ws.length, done, pct: ws.length ? Math.round((done / ws.length) * 100) : 0, est, rem, ws }
}

const PLAN_STATUS: Record<Plan['status'], string> = { notstarted: 'Not Started', inprogress: 'In Progress', done: 'Done' }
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
            <td className="cb"><input type="checkbox" aria-label={'Select ' + p.name} onClick={e => e.stopPropagation()} /></td>
            <td><span className="pd-lt-tree" style={{ paddingLeft: d * 18 }}>{kids ? <button type="button" className="pd-lt-exp" onClick={e => { e.stopPropagation(); setOpen(o => ({ ...o, [p.id]: !(o[p.id] ?? true) })) }}><img src={img('ria/images/tree/' + ((open[p.id] ?? true) ? 'T-.gif' : 'T+.gif'))} alt="" /></button> : <span className="pd-lt-exp" />}<button type="button" className="pd-lt-link" onClick={e => { e.stopPropagation(); st.nav({ view: 'plan', id: p.id }) }}><img className="w" src={img('ria/images/topicIconsSmall/plans.svg')} alt="" />{p.name}</button></span></td>
            <td>{PLAN_STATUS[p.status]}</td>
            <td><span className="pd-lt-prog"><span><i style={{ width: s.pct + '%' }} /></span>{s.pct}%</span></td>
            <td>{p.due.slice(0, 10)}</td><td />
          </tr> })}</tbody></table>
      </div>
      {sel && db.plans[sel] && <><div className="pd-splitter" /><div className="pd-split-b"><PlanView id={sel} /></div></>}
    </div>
  </div>
}

export function PlanView({ id }: { id: string }) {
  const st = useStore()
  const { db, items, canEdit } = st
  const p = db.plans[id]
  const [tab, setTab] = useState<'overview' | 'board' | 'items'>('overview')
  const [sel, setSel] = useState<string | null>(null)
  if (!p) return <div className="pd-page"><div className="pd-empty"><b>Plan not found</b></div></div>
  const s = planStats(p, items)
  const children = Object.values(db.plans).filter(c => c.parent === p.id)
  return <div className="pd-page pd-plan">
    <div className="pd-run-head"><div><div className="pd-muted pd-small">{p.template === 'release' ? 'Release' : 'Iteration'}{p.parent ? ' · part of ' + db.plans[p.parent]?.name : ''}</div><h1><span className="pd-plan-dot" style={{ background: p.color }} />{p.name}</h1><div className="pd-muted">{fmtDate(p.start)} – {fmtDate(p.due)} · {p.description}</div></div>
      <span className="pd-flex" />
      {canEdit && <Btn icon="plus" onClick={() => st.openDialog(close => <AddToPlanDialog plan={p} onClose={close} />)}>Add Work Items</Btn>}
      {canEdit && <Btn icon="test" onClick={() => st.openDialog(close => <CreateRunDialog onClose={close} plan={p.id} />)}>Create Test Run</Btn>}
    </div>
    <Tabs tabs={[{ id: 'overview', label: 'Overview', icon: 'chart' }, { id: 'board', label: 'Board', icon: 'board' }, { id: 'items', label: 'Planned Work Items', icon: 'items', count: s.total }]} value={tab} onChange={setTab} />
    {tab === 'overview' && <div className="pd-plan-grid">
      <div className="pd-card"><div className="pd-card-h">Progress</div><div className="pd-bigpct">{s.pct}%</div><Progress parts={[{ v: s.done, c: '#2ECC71', label: 'Done' }, { v: s.total - s.done, c: '#D5D6DA', label: 'Open' }]} height={12} /><div className="pd-muted pd-small pd-pad-t">{s.done} of {s.total} Work Items resolved · {s.rem} h remaining of {s.est} h estimated{p.capacity ? ` · capacity ${p.capacity} h` : ''}</div></div>
      <div className="pd-card pd-span2"><div className="pd-card-h">{p.template === 'iteration' ? 'Burn-down (remaining hours)' : 'Burn-up (resolved Work Items)'}</div><BurnChart plan={p} /></div>
      <div className="pd-card"><div className="pd-card-h">By Assignee</div>{Object.entries(s.ws.reduce<Record<string, { t: number; d: number }>>((a, w) => { const u = w.assignee[0] || '—'; a[u] = a[u] || { t: 0, d: 0 }; a[u].t++; if (doneLike(w)) a[u].d++; return a }, {})).map(([u, v]) => <div key={u} className="pd-assrow"><Avatar u={st.user(u)} s={22} /><span>{st.user(u).name}</span><Progress parts={[{ v: v.d, c: '#2ECC71', label: 'Done' }, { v: v.t - v.d, c: '#D5D6DA', label: 'Open' }]} /><b>{v.d}/{v.t}</b></div>)}</div>
      <div className="pd-card pd-span2"><div className="pd-card-h">By Status</div><div className="pd-statchips">{Object.entries(s.ws.reduce<Record<string, { n: number; c: string }>>((a, w) => { const o = statusOpt(w.type, w.status); a[o.name] = { n: (a[o.name]?.n || 0) + 1, c: o.color }; return a }, {})).map(([k, v]) => <span key={k} className="pd-statchip"><span style={{ background: v.c }} />{k}<b>{v.n}</b></span>)}</div>
        {children.length > 0 && <><div className="pd-card-h pd-pad-t">Iterations</div>{children.map(c => { const cs = planStats(c, items); return <div key={c.id} className="pd-assrow pd-clickrow" onClick={() => st.nav({ view: 'plan', id: c.id })}><I n="calendar" /><span>{c.name}</span><Progress parts={[{ v: cs.done, c: '#2ECC71', label: 'Done' }, { v: cs.total - cs.done, c: '#D5D6DA', label: 'Open' }]} /><b>{cs.pct}%</b></div> })}</>}
      </div>
    </div>}
    {tab === 'board' && <Board plan={p} onOpen={setSel} />}
    {tab === 'items' && <table className="pd-table"><thead><tr><th style={{ width: 110 }}>ID</th><th>Title</th><th style={{ width: 120 }}>Status</th><th style={{ width: 110 }}>Severity</th><th style={{ width: 150 }}>Assignee</th><th style={{ width: 90 }}>Remaining</th><th style={{ width: 40 }} /></tr></thead>
      <tbody>{s.ws.map(w => <tr key={w.id} className="pd-clickrow" onClick={() => setSel(w.id)}><td><span className="pd-cell-id"><TypeIcon t={w.type} s={14} />{w.id}</span></td><td>{w.title}</td><td><Status type={w.type} s={w.status} /></td><td><Severity type={w.type} s={w.severity} /></td><td><UserTag id={w.assignee[0]} /></td><td>{w.remaining !== undefined ? w.remaining + ' h' : ''}</td>
        <td>{canEdit && <button type="button" className="pd-x" title="Remove from plan" onClick={e => { e.stopPropagation(); st.act(d => ops.updateItem(d, d.me, w.id, { plannedIn: d.items[w.id].plannedIn.filter(x => x !== p.id) }), `${w.id} removed from ${p.name}`) }}><I n="close" s={12} /></button>}</td></tr>)}</tbody></table>}
    {sel && <Dialog title={sel} onClose={() => setSel(null)} width={900}><WorkItemForm id={sel} compact onOpenFull={() => { setSel(null); st.nav({ view: 'workitem', id: sel }) }} /></Dialog>}
  </div>
}

function BurnChart({ plan }: { plan: Plan }) {
  const { items } = useStore()
  const s = planStats(plan, items)
  const start = new Date(plan.start).getTime(), end = new Date(plan.due).getTime(), today = new Date(TODAY).getTime()
  const days = Math.max(1, Math.round((end - start) / 86400000))
  const W = 560, H = 190, pad = 32
  const x = (t: number) => pad + ((t - start) / (end - start)) * (W - pad * 2)
  const isIter = plan.template === 'iteration'
  const total = isIter ? Math.max(s.est, 1) : Math.max(s.total, 1)
  const y = (v: number) => H - pad - (v / total) * (H - pad * 2)
  const actualEnd = Math.min(today, end)
  const pts: [number, number][] = []
  const n = Math.max(2, Math.round((actualEnd - start) / 86400000))
  for (let i = 0; i <= n; i++) {
    const t = start + (i / n) * (actualEnd - start)
    const frac = i / n
    const v = isIter ? total - (total - s.rem) * Math.pow(frac, 1.15) + (i % 3 === 1 ? 2 : 0) : s.done * Math.pow(frac, 0.9)
    pts.push([x(t), y(Math.max(0, v))])
  }
  return <svg className="pd-burn" viewBox={`0 0 ${W} ${H}`} width="100%">
    {[0, 0.25, 0.5, 0.75, 1].map(f => <g key={f}><line x1={pad} x2={W - pad} y1={y(total * f)} y2={y(total * f)} stroke="#eee" /><text x={4} y={y(total * f) + 4} className="pd-axis">{Math.round(total * f)}</text></g>)}
    <line x1={x(start)} y1={y(isIter ? total : 0)} x2={x(end)} y2={y(isIter ? 0 : total)} stroke="#A0A4AE" strokeDasharray="5 4" />
    <polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke="#007993" strokeWidth="2.4" />
    {today >= start && today <= end && <line x1={x(today)} x2={x(today)} y1={pad / 2} y2={H - pad} stroke="#C75300" strokeDasharray="3 3" />}
    <text x={pad} y={H - 8} className="pd-axis">{fmtDate(plan.start)}</text><text x={W - pad} y={H - 8} textAnchor="end" className="pd-axis">{fmtDate(plan.due)} ({days} days)</text>
    <text x={W - pad} y={16} textAnchor="end" className="pd-axis"><tspan fill="#007993">━ actual</tspan>  <tspan fill="#A0A4AE">┅ ideal</tspan>  <tspan fill="#C75300">┆ today</tspan></text>
  </svg>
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
