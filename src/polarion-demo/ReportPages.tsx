import { useMemo, useState, type ReactNode } from 'react'
import { useStore } from './store'
import { typeDef, type Page, type WorkItem } from './model'
import { ACT, docIcon, img } from './assets'
import { TypeIcon } from './ui'
import { LineChart } from './Dashboard'

// LiveReport pages of the 2612 V-Model template (Requirements and Design spaces):
// "<A> <B> Coverage", "<Spec> Approval Status" and "<Type> Statistics".

const ENUM = (f: string) => img('icons/default/enums/' + f)
const DONE = ['approved', 'verified', 'done']

/** Highcharts-like pie with leader lines and labels. */
export function Pie({ data, size = 170 }: { data: { label: string; v: number; c: string }[]; size?: number }) {
  const tot = data.reduce((a, d) => a + d.v, 0)
  const r = size / 2, cx = r + 80, cy = r + 10
  let a0 = -Math.PI / 2
  const parts = data.filter(d => d.v > 0).map(d => { const a1 = a0 + (d.v / (tot || 1)) * Math.PI * 2; const mid = (a0 + a1) / 2; const p = { ...d, a0, a1, mid }; a0 = a1; return p })
  const arc = (p: { a0: number; a1: number }) => { if (p.a1 - p.a0 >= Math.PI * 2 - 1e-6) return null; const L = p.a1 - p.a0 > Math.PI ? 1 : 0; return `M${cx},${cy} L${cx + r * Math.cos(p.a0)},${cy + r * Math.sin(p.a0)} A${r},${r} 0 ${L} 1 ${cx + r * Math.cos(p.a1)},${cy + r * Math.sin(p.a1)} Z` }
  return <svg className="pd-rp-pie" width={size + 160} height={size + 50} viewBox={`0 0 ${size + 160} ${size + 50}`} role="img" aria-label={data.map(d => d.label + ' ' + d.v).join(', ')}>
    {tot === 0 && <circle cx={cx} cy={cy} r={r} fill="#e6e6e3" />}
    {parts.map(p => { const d = arc(p); const lx = cx + (r + 4) * Math.cos(p.mid), ly = cy + (r + 4) * Math.sin(p.mid); const ex = cx + (r + 22) * Math.cos(p.mid), ey = cy + (r + 22) * Math.sin(p.mid); return <g key={p.label}>
      {d ? <path d={d} fill={p.c} stroke="#fff" strokeWidth={1} /> : <circle cx={cx} cy={cy} r={r} fill={p.c} />}
      <path d={`M${lx},${ly} Q${ex},${ey} ${ex + (Math.cos(p.mid) >= 0 ? 10 : -10)},${ey}`} fill="none" stroke={p.c} />
      <text x={ex + (Math.cos(p.mid) >= 0 ? 12 : -12)} y={ey + 4} textAnchor={Math.cos(p.mid) >= 0 ? 'start' : 'end'} className="pd-rp-pl"><title>{p.label}: {p.v}</title>{p.label}</text>
    </g> })}
  </svg>
}

function Info({ children }: { children: ReactNode }) { return <div className="pd-dash-info pd-rp-info"><img src={img('wiki/skins/sidecar/images/msginfo.png')} alt="" /><span>{children}</span></div> }

export function TemplateReport({ page }: { page: Page }) {
  const st = useStore()
  const [tools, setTools] = useState(false)
  const t = page.tmpl!
  return <div className="pd-home pd-rp">
    <div className="pd-home-tools">
      <button type="button" className="pd-home-exp" onClick={() => setTools(!tools)}>{tools ? 'Collapse Tools' : 'Expand Tools'}</button>
      {tools && <div className="pd-home-toolbar"><button type="button" onClick={() => st.toast('This LiveReport page comes from the V-Model project template', 'info')}><img src={ACT('edit.gif')} alt="" />Edit</button><button type="button" onClick={() => window.print()}><img src={img('ria/images/dle/operations/actionPdfExport16.svg')} alt="" />Export to PDF</button></div>}
    </div>
    <h1 className="pd-home-h1">{page.title}</h1>
    {t.kind === 'coverage' && <Coverage src={t.src || ''} tgt={t.tgt || ''} via={t.via || ''} />}
    {t.kind === 'approval' && <Approval spec={t.spec || ''} />}
    {t.kind === 'stats' && <Stats type={t.type || ''} />}
  </div>
}

function Coverage({ src, tgt, via }: { src: string; tgt: string; via: string }) {
  const st = useStore()
  const { items, links, db, project, nav } = st
  const releases = Object.values(db.plans).filter(p => p.project === project.id && p.template === 'release')
  const [form, setForm] = useState({ target: '', query: '', filter: '', collapse: '5' })
  const [applied, setApplied] = useState(form)
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const reqs = useMemo(() => Object.values(items).filter(w => w.project === project.id && w.type === src && (!applied.target || w.plannedIn.includes(applied.target)) && (!applied.query || (w.id + ' ' + w.title + ' ' + w.status).toLowerCase().includes(applied.query.toLowerCase()))).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true })), [items, project.id, src, applied])
  const cov = (w: WorkItem) => links.filter(l => l.to === w.id && l.role === via && items[l.from]?.type === tgt).map(l => items[l.from])
  const issuesOf = (w: WorkItem, ts: WorkItem[]) => { const ids = [w.id, ...ts.map(x => x.id)]; return Array.from(new Set(links.filter(l => (ids.includes(l.to) && items[l.from]?.type === 'issue') || (ids.includes(l.from) && items[l.to]?.type === 'issue')).map(l => (items[l.from]?.type === 'issue' ? l.from : l.to)))).map(i => items[i]).filter(Boolean) }
  const rows = reqs.map(w => ({ w, ts: cov(w) })).filter(r => !applied.filter || (applied.filter === 'covered' ? r.ts.length > 0 : r.ts.length === 0))
  const covered = reqs.filter(w => cov(w).length > 0).length
  const tn = typeDef(tgt).name, sn = typeDef(src).name
  const limit = Math.max(1, Number(applied.collapse) || 5)
  const link = (x: WorkItem) => <span key={x.id} className="pd-rp-wi"><TypeIcon t={x.type} s={16} /><span>{x.id}</span>{' - '}<button type="button" className="pd-sr-lk" onClick={() => nav({ view: 'workitem', id: x.id })}>{x.title}</button></span>
  return <div className="pd-rp-cols">
    <div className="pd-rp-main">
      <table className="pd-rp-t"><thead><tr><th style={{ width: 28 }} /><th style={{ width: '32%' }}>{sn}</th><th>{tn}(s)</th><th style={{ width: '18%' }}>Issue(s)</th><th style={{ width: '20%' }}>Details</th></tr></thead>
        <tbody>{rows.map(({ w, ts }) => { const is = issuesOf(w, ts); const many = ts.length > limit && !open[w.id]; return <tr key={w.id}>
          <td>{ts.length ? <img src={ENUM('req_status_approved.gif')} alt="Covered" title="Covered" /> : <img src={ENUM('req_status_rejected.gif')} alt="Uncovered" title="Uncovered" />}</td>
          <td>{link(w)}</td>
          <td>{many ? <button type="button" className="pd-sr-lk" onClick={() => setOpen(o => ({ ...o, [w.id]: true }))}>{ts.length} {tn}s</button> : <div className="pd-rp-list">{ts.map(link)}</div>}</td>
          <td><div className="pd-rp-list">{is.map(link)}</div></td>
          <td className="pd-rp-det">{ts.length ? `${ts.length} ${tn}(s), ${ts.filter(x => DONE.includes(x.status)).length} approved` : `No ${tn}(s) Found.`}</td>
        </tr> })}</tbody></table>
    </div>
    <aside className="pd-rp-side">
      <div className="pd-rp-par"><label>Target Version</label><select value={form.target} onChange={e => setForm({ ...form, target: e.target.value })}><option value="">--</option>{releases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      <div className="pd-rp-par"><label>Requirement Query</label><input value={form.query} onChange={e => setForm({ ...form, query: e.target.value })} aria-label="Requirement Query" /></div>
      <div className="pd-rp-par"><label>Filter Linked Items By Coverage</label><select value={form.filter} onChange={e => setForm({ ...form, filter: e.target.value })}><option value="">--</option><option value="covered">Covered</option><option value="uncovered">Uncovered</option></select></div>
      <div className="pd-rp-par"><label>Collapse from number of Test Cases</label><input value={form.collapse} onChange={e => setForm({ ...form, collapse: e.target.value })} aria-label="Collapse from number of Test Cases" /></div>
      <div className="pd-rp-btns"><button type="button" className="pd-rp-apply" onClick={() => setApplied(form)}>Apply</button><button type="button" className="pd-sr-lk" onClick={() => st.toast('Parameters saved as default for this page', 'info')}>Save as Default</button></div>
      <div className="pd-rp-sep" />
      <Pie data={[{ label: 'Covered', v: covered, c: '#2bab53' }, { label: 'Uncovered', v: reqs.length - covered, c: '#c0392b' }]} size={130} />
    </aside>
  </div>
}

const SPEC_RX: Record<string, RegExp> = { system: /system requirement/i, software: /software requirement/i }
function Approval({ spec }: { spec: string }) {
  const st = useStore()
  const { db, project, nav } = st
  const docs = Object.values(db.docs).filter(d => d.project === project.id && d.docType === 'requirements' && SPEC_RX[spec]?.test(d.title))
  const col: { id: string; name: string; icon: string; color: string; match: (s: string) => boolean }[] = [
    { id: 'draft', name: 'Draft', icon: 'req_status_draft.gif', color: '#1abc9c', match: s => s === 'draft' },
    { id: 'inReview', name: 'In Review', icon: 'req_status_reviewed.gif', color: '#9b59b6', match: s => s === 'inReview' },
    { id: 'reviewed', name: 'Reviewed', icon: 'req_status_reviewed.gif', color: '#2980b9', match: s => s === 'reviewed' },
    { id: 'approved', name: 'Approved', icon: 'req_status_approved.gif', color: '#2ecc71', match: s => s === 'approved' || s === 'published' },
    { id: 'rejected', name: 'Rejected', icon: 'req_status_rejected.gif', color: '#c0392b', match: s => s === 'rejected' },
  ]
  const name = spec === 'system' ? 'System Requirement Specification' : 'Software Requirement Specification'
  const cell = (c: typeof col[number]) => { const ds = docs.filter(d => c.match(d.status)); return <td key={c.id}><div className="pd-rp-ah"><img src={ENUM(c.icon)} alt="" />{c.name} ({ds.length})</div>
    {ds.map(d => <div key={d.id} className="pd-rp-ad"><button type="button" className="pd-sr-lk b" onClick={() => nav({ view: 'doc', id: d.id })}><img src={docIcon(d.docType)} alt="" />{d.title}</button>
      <ul><li>Current Version: {d.status === 'approved' || d.status === 'published' ? '1.0' : '1.1'}</li><li>Approved Versions: {d.status === 'approved' || d.status === 'published' ? '1.0' : '-'}</li><li>Signatures: {d.signatures.length ? d.signatures.filter(s => s.status === 'signed').length + '/' + d.signatures.length : '-'}</li></ul></div>)}</td> }
  return <>
    <Info>Displays detailed information about the versioning and approval status of {name} documents. When the documents are moved to <b>In Review/Reviewed</b> status, users configured in the workflow configuration are invited for the approval. Once approved by all stakeholders designated as an Approving User, the document's status can be changed to <b>Reviewed/Approved</b> in the workflow.</Info>
    <div className="pd-rp-center"><Pie data={col.map(c => ({ label: c.name, v: docs.filter(d => c.match(d.status)).length, c: c.color }))} size={168} /></div>
    <table className="pd-rp-grid"><tbody><tr>{col.slice(0, 3).map(cell)}</tr><tr><td />{col.slice(3).map(cell)}</tr></tbody></table>
  </>
}

function Stats({ type }: { type: string }) {
  const st = useStore()
  const { items, project } = st
  const all = Object.values(items).filter(w => w.project === project.id && w.type === type)
  const n = typeDef(type).name + 's'
  const tiles = [{ id: 'draft', label: 'Draft', c: '#2980b9', ic: 'req_status_draft.gif' }, { id: 'reviewed', label: 'Reviewed', c: '#9b59b6', ic: 'req_status_reviewed.gif' }, { id: 'approved', label: 'Approved', c: '#2ecc71', ic: 'req_status_approved.gif' }, { id: 'rejected', label: 'Rejected', c: '#7f8c8d', ic: 'req_status_rejected.gif' }]
  const cnt = (s: string) => all.filter(w => w.status === s).length
  const days = Array.from({ length: 31 }, (_, i) => { const d = new Date(Date.now() - (30 - i) * 86400000); return d.toISOString().slice(0, 10) })
  const newPer = days.map(d => all.filter(w => w.created.slice(0, 10) === d).length)
  const apprPer = days.map(d => all.filter(w => w.status === 'approved' && w.updated.slice(0, 10) === d).length)
  const totPer = days.map(d => all.filter(w => w.created.slice(0, 10) <= d).length)
  const totAppr = days.map(d => all.filter(w => w.status === 'approved' && w.updated.slice(0, 10) <= d).length)
  const inProc = days.map(d => all.filter(w => ['reviewed', 'approved'].includes(w.status) && w.created.slice(0, 10) <= d).length)
  const cats: Record<string, number> = {}
  all.forEach(w => { const cs = w.categories?.length ? w.categories : w.custom.component ? [String(w.custom.component)] : ['Un-categorized']; cs.forEach(c => { cats[c] = (cats[c] || 0) + 1 }) })
  const palette = ['#9b59b6', '#2980b9', '#1abc9c', '#e67e22', '#e74c3c', '#34495e', '#f1c40f', '#16a085']
  const ticks = days.map((_, i) => i).filter(i => i % 2 === 0)
  const lbl = (s: string) => s.slice(5)
  return <>
    <h2 className="pd-dash-h2">{n} by Status</h2>
    <div className="pd-rp-statusrow"><Pie data={tiles.map(t => ({ label: t.label, v: cnt(t.id), c: t.c }))} size={110} />
      {tiles.map(t => <div key={t.id} className="pd-rp-tile"><b style={{ color: t.c }}>{cnt(t.id)}</b><span style={{ color: t.c }}><img src={ENUM(t.ic)} alt="" />{t.label}</span></div>)}</div>
    <h2 className="pd-dash-h2">{typeDef(type).name} Trends (30 days)</h2>
    <div className="pd-dash-row">
      <div className="pd-dash-chart"><LineChart w={760} h={220} ticks={ticks} labels={days} tickLabel={lbl} series={[{ name: 'New ' + n, color: '#9c5fb5', values: newPer }, { name: 'New Approved ' + n, color: '#1e7d1e', values: apprPer }]} />
        <LineChart w={760} h={220} ticks={ticks} labels={days} tickLabel={lbl} series={[{ name: 'Total ' + n, color: '#9c5fb5', values: totPer }, { name: 'Total Approved ' + n, color: '#1e7d1e', values: totAppr }]} /></div>
      <div className="pd-dash-side"><Info>{n} that are Reviewed or Approved.</Info><div className="pd-dash-ct">{n} in Process</div>
        <LineChart w={380} h={150} ticks={[0, 7, 14, 21, 28]} labels={days} tickLabel={s => s} series={[{ name: 'Total ' + n + ' In Process', color: '#a30000', values: inProc }]} /></div>
    </div>
    <h2 className="pd-dash-h2">{n} by Category</h2>
    <div className="pd-rp-cols">
      <div className="pd-rp-main"><table className="pd-mp-t"><thead><tr><th>Category</th><th style={{ width: 120 }}>Count</th></tr></thead><tbody>{Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, v]) => <tr key={c}><td>{c}</td><td><button type="button" className="pd-sr-lk" onClick={() => st.nav({ view: 'workitems', q: 'type:' + type })}>{v}</button></td></tr>)}</tbody></table></div>
      <aside className="pd-rp-side"><Pie data={Object.entries(cats).map(([c, v], i) => ({ label: c, v, c: palette[i % palette.length] }))} size={130} /></aside>
    </div>
  </>
}
