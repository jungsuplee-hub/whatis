import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useStore } from './store'
import { fmtDateTime, statusOpt, stripHtml, wordDiff, type Baseline, type WorkItem } from './model'
import * as ops from './ops'
import { Btn, Dialog, Field, I, ListBar, Menu, PSep, PTool, PolarionRte, Tabs, TypeIcon, UserTag, relTime } from './ui'
import { ACT, SMALL, docIcon, img } from './assets'
import { ItemRef } from './WorkItemForm'

// ------------------------------------------------------------------ Baselines
export function CreateBaselineDialog({ onClose, defaultName }: { onClose: () => void; defaultName?: string }) {
  const st = useStore()
  const [name, setName] = useState(defaultName || 'PDR – Preliminary Design Review')
  const [desc, setDesc] = useState('Baseline for the design review with the OEM.')
  return <Dialog title="Create Baseline" icon="baseline" onClose={onClose} width={480} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={!name.trim()} onClick={() => { st.act(d => { const rev = d.rev; d.baselines.push({ id: 'bl-' + Date.now(), project: st.project.id, name, rev, date: ops.nowIso(), author: d.me, description: desc, snapshot: ops.snapshotOf(d) }); ops.hist(d, { user: d.me, target: 'baselines', kind: 'baseline', text: `created baseline "${name}" at revision ${rev}`, project: st.project.id }) }, `Baseline “${name}” created at revision ${st.db.rev}`); onClose() }}>Create</Btn></>}>
    <Field label="Name"><input autoFocus value={name} onChange={e => setName(e.target.value)} /></Field>
    <Field label="Revision"><span>HEAD (rev. {st.db.rev})</span></Field>
    <Field label="Description"><textarea rows={3} value={desc} onChange={e => setDesc(e.target.value)} /></Field>
    <p className="pd-muted pd-small">A baseline marks a project-wide revision. The whole project can later be browsed and searched as it was at this point in time.</p>
  </Dialog>
}

export function BaselinesView() {
  const st = useStore()
  const { db, project, canEdit, baseline } = st
  const bls = db.baselines.filter(b => b.project === project.id).slice().sort((x, y) => y.rev - x.rev)
  const [a, setA] = useState(bls[0]?.id || '')
  const [b, setB] = useState('head')
  const [report, setReport] = useState(false)
  const [checked, setChecked] = useState<string[]>([])
  const toggle = (id: string) => setChecked(c => c.includes(id) ? c.filter(x => x !== id) : [...c, id].slice(-2))
  const compare = () => { const [x, y] = checked; const pick = x === 'head' ? y : x; const other = x === 'head' ? 'head' : y || 'head'; if (pick) { setA(pick); setB(other) } setReport(true) }
  return <div className="pd-lview">
    <div className="pd-tbar pd-list-tbar">
      <PTool icon={ACT('baseline.png')} plus label="New" className="pd-tb-inv" disabled={!canEdit} onClick={() => st.openDialog(close => <CreateBaselineDialog onClose={close} />)} />
      <PTool label="Compare" disabled={checked.filter(c => c !== 'head').length === 0} onClick={compare} />
      <PTool label="Show Comparison Reports" on={report} onClick={() => setReport(!report)} />
      <span className="pd-flex" />
      <PTool icon={ACT('refreshBtn.png')} title="Refresh" onClick={() => st.toast('Refreshed', 'info')} />
    </div>
    <div className="pd-lv-body">
      <table className="pd-ptable pd-lt"><thead><tr><th className="cb"><input type="checkbox" aria-label="Select all" /></th><th style={{ width: 300 }}>Name</th><th style={{ width: 100 }}>Revision</th><th style={{ width: 250 }}>Author</th><th>Description</th><th style={{ width: 200 }}>Actions</th></tr></thead>
        <tbody>
          <tr className={!baseline ? 'cur' : ''}><td className="cb"><input type="checkbox" checked={checked.includes('head')} onChange={() => toggle('head')} aria-label="Select Head" /></td><td>Head / Current</td><td>Current</td><td /><td /><td>{baseline && <button type="button" className="pd-lt-link" onClick={() => st.setBaseline(null)}>Return to Head</button>}</td></tr>
          {bls.map(x => <tr key={x.id} className={baseline?.id === x.id ? 'sel' : ''}>
            <td className="cb"><input type="checkbox" checked={checked.includes(x.id)} onChange={() => toggle(x.id)} aria-label={'Select ' + x.name} /></td>
            <td><button type="button" className="pd-lt-link" title="Open the project in this Baseline" onClick={() => { st.setBaseline(x); st.nav({ view: 'home' }) }}>{x.name}</button></td><td>{x.rev}</td><td>{st.user(x.author).name}</td><td>{x.description}</td>
            <td>{baseline?.id === x.id ? <button type="button" className="pd-lt-link" onClick={() => st.setBaseline(null)}>Return to Head</button> : <span className="pd-bl-acts"><button type="button" title="Delete Baseline" disabled={!canEdit} onClick={() => st.act(d => { d.baselines = d.baselines.filter(y => y.id !== x.id) }, 'Baseline "' + x.name + '" deleted')}><img src={img('ria/images/control/tableMinus.png')} alt="Delete" /></button><button type="button" title="Edit Baseline" disabled={!canEdit} onClick={() => { const n = window.prompt('Baseline name', x.name); if (n) st.act(d => { const y = d.baselines.find(z => z.id === x.id); if (y) y.name = n }, 'Baseline renamed') }}><img src={ACT('edit.gif')} alt="Edit" /></button></span>}</td>
          </tr>)}
        </tbody></table>
      {report && <div className="pd-bl-report"><div className="pd-pf-sec"><b>Baseline Comparison Report</b></div>
        <div className="pd-bl-report-in"><div className="pd-row"><Field label="From"><select value={a} onChange={e => setA(e.target.value)}>{bls.map(x => <option key={x.id} value={x.id}>{x.name} (rev. {x.rev})</option>)}</select></Field><Field label="To"><select value={b} onChange={e => setB(e.target.value)}><option value="head">HEAD (rev. {db.rev})</option>{bls.map(x => <option key={x.id} value={x.id}>{x.name} (rev. {x.rev})</option>)}</select></Field></div>
          <BaselineReport from={bls.find(x => x.id === a)} to={b === 'head' ? null : bls.find(x => x.id === b) || null} /></div></div>}
    </div>
    <div className="pd-lv-foot">{bls.length} Baseline(s)</div>
  </div>
}

function BaselineReport({ from, to }: { from?: Baseline; to: Baseline | null }) {
  const st = useStore()
  const [only, setOnly] = useState<'all' | 'systemrequirement' | 'tests' | 'other'>('all')
  if (!from) return null
  const A = from.snapshot.items, B = to ? to.snapshot.items : st.db.items
  const proj = st.project.id
  const keep = (w: WorkItem) => w.project === proj && (only === 'all' || (only === 'systemrequirement' ? w.type === 'systemrequirement' : only === 'tests' ? w.type.includes('test') : !w.type.includes('test') && w.type !== 'systemrequirement'))
  const added = Object.values(B).filter(w => keep(w) && !A[w.id])
  const removed = Object.values(A).filter(w => keep(w) && !B[w.id])
  const fields: (keyof WorkItem)[] = ['title', 'description', 'status', 'severity']
  const changed = Object.values(B).filter(w => keep(w) && A[w.id] && fields.some(f => JSON.stringify(A[w.id][f]) !== JSON.stringify(w[f]))).map(w => ({ w, prev: A[w.id], fs: fields.filter(f => JSON.stringify(A[w.id][f]) !== JSON.stringify(w[f])) }))
  return <div className="pd-blreport">
    <div className="pd-row pd-pad-y"><Tabs small tabs={[{ id: 'all', label: 'All types' }, { id: 'systemrequirement', label: 'System Requirements' }, { id: 'tests', label: 'Test Cases' }, { id: 'other', label: 'Other' }]} value={only} onChange={setOnly} /><span className="pd-flex" /><span className="pd-cmp-sum"><span className="pd-d-add">+{added.length} added</span><span className="pd-d-chg">{changed.length} modified</span><span className="pd-d-del">−{removed.length} removed</span></span></div>
    <table className="pd-table"><thead><tr><th style={{ width: 90 }}>Change</th><th style={{ width: 300 }}>Work Item</th><th>Differences ({from.name} → {to ? to.name : 'HEAD'})</th></tr></thead><tbody>
      {added.map(w => <tr key={'a' + w.id}><td><span className="pd-chg add">Added</span></td><td><ItemRef id={w.id} /></td><td className="pd-small">{statusOpt(w.type, w.status).name}</td></tr>)}
      {changed.map(({ w, prev, fs }) => <tr key={'c' + w.id}><td><span className="pd-chg chg">Modified</span></td><td><ItemRef id={w.id} /></td><td>{fs.map(f => <div key={f} className="pd-small"><b>{f}:</b> {f === 'description' || f === 'title' ? wordDiff(stripHtml(String(prev[f] || '')), stripHtml(String(w[f] || ''))).map((p, i) => <span key={i} className={'pd-d-' + p.k}>{p.t}</span>) : <><s>{f === 'status' ? statusOpt(w.type, String(prev[f])).name : String(prev[f])}</s> → {f === 'status' ? statusOpt(w.type, String(w[f])).name : String(w[f])}</>}</div>)}</td></tr>)}
      {removed.map(w => <tr key={'r' + w.id}><td><span className="pd-chg del">Removed</span></td><td><TypeIcon t={w.type} s={14} /> {w.id} – {w.title}</td><td /></tr>)}
    </tbody></table>
  </div>
}

// ------------------------------------------------------------------ Collections (1:1 with 2612: list, lower-pane detail, New/Edit form, Enter Collection)
const COLI = (f: string) => img('ria/images/' + f)
const colDate = (iso?: string) => (iso ? iso.slice(0, 16).replace('T', ' ') : '')
export function CollectionsView() {
  const st = useStore()
  const { db, project, canEdit } = st
  const [q, setQ] = useState('')
  const [sel, setSel] = useState('')
  const [creating, setCreating] = useState(false)
  const cols = Object.values(db.collections).filter(c => c.project === project.id && (!q || (c.name + ' ' + c.description).toLowerCase().includes(q.toLowerCase()))).sort((x, y) => y.created.localeCompare(x.created))
  return <div className="pd-lview">
    <ListBar newIcon={ACT('collection.png')} canNew={canEdit} onNew={() => { setSel(''); setCreating(true) }} q={q} setQ={setQ} count={cols.length} />
    <div className="pd-split">
      <div className="pd-split-a" style={{ height: '46%' }}>
        <table className="pd-ptable pd-lt"><thead><tr><th style={{ width: 250 }}>Name</th><th style={{ width: 150 }}>Author</th><th style={{ width: 150 }}>Created<img className="pd-sorti" src={img('ria/images/treetable/descending.gif')} alt="" /></th><th style={{ width: 150 }}>Updated</th><th style={{ width: 150 }}>Closed On</th><th /></tr></thead>
          <tbody>{cols.map(c => <tr key={c.id} className={sel === c.id ? 'sel' : ''} onClick={() => { setCreating(false); setSel(c.id) }} onDoubleClick={() => st.nav({ view: 'collection', id: c.id })}>
            <td><span className="pd-col-n"><img src={img('ria/images/details/collection.png')} alt="" />{c.name}</span></td>
            <td>{st.user(c.author).name}</td><td>{colDate(c.created)}</td><td>{colDate(c.updated || c.created)}</td><td>{c.status === 'closed' ? colDate(c.closed || c.created) : ''}</td><td />
          </tr>)}</tbody></table>
      </div>
      <div className="pd-splitter" />
      <div className="pd-split-b pd-tr-pane">{creating ? <CollectionForm onDone={id => { setCreating(false); if (id) setSel(id) }} /> : sel && db.collections[sel] ? <CollectionPane key={sel} id={sel} /> : <><div className="pd-col-lowbar" /><div className="pd-col-none">No Collection selected.</div></>}</div>
    </div>
  </div>
}
export function CollectionView({ id }: { id: string }) {
  const { db } = useStore()
  if (!db.collections[id]) return <div className="pd-page"><div className="pd-empty"><b>Collection not found</b></div></div>
  return <div className="pd-tr-pane pd-tr-full"><CollectionPane key={id} id={id} /></div>
}

function ColToolbar({ left }: { left: ReactNode }) {
  const st = useStore()
  return <div className="pd-tbar">{left}<span className="pd-flex" />
    <PTool icon={img('ria/images/control/history.png')} title="Show History" onClick={() => st.toast('History of the Collection', 'info')} />
    <PTool icon={img('ria/images/control/prev_wi.gif')} title="Previous" disabled />
    <PTool icon={img('ria/images/control/next_wi.gif')} title="Next" disabled />
    <PTool icon={ACT('refreshBtn.png')} title="Refresh" onClick={() => st.toast('Refreshed', 'info')} />
  </div>
}

function CollectionPane({ id }: { id: string }) {
  const st = useStore()
  const { db, nav, canEdit } = st
  const c = db.collections[id]
  const [edit, setEdit] = useState(false)
  if (!c) return null
  if (edit) return <CollectionForm id={id} onDone={() => setEdit(false)} />
  const entered = st.inCollection === id
  const closed = c.status === 'closed'
  const pen = () => !closed && canEdit && !entered ? <button type="button" className="pd-col-pen" title="Edit" onClick={() => setEdit(true)}><img src={ACT('edit.gif')} alt="Edit" /></button> : null
  const downstream = Object.values(db.collections).filter(x => x.upstream.includes(id))
  const runs = (c.runs || []).map(r => db.runs[r]).filter(Boolean)
  return <>
    <ColToolbar left={<>
      <PTool icon={ACT('edit.gif')} label="Edit" disabled={!canEdit || closed || entered} onClick={() => setEdit(true)} />
      <Menu items={[
        { label: closed ? 'Reopen Collection' : 'Close Collection', icon: <img src={ACT(closed ? 'collection_check.png' : 'collection_close.png')} alt="" />, disabled: !canEdit, onClick: () => st.act(d => { const x = d.collections[id]; x.status = closed ? 'open' : 'closed'; x.closed = closed ? undefined : ops.nowIso(); x.updated = ops.nowIso() }, closed ? 'Collection reopened' : 'Collection closed – the document revisions are now fixed') },
        { label: 'Create Baseline Collection', icon: <img src={ACT('create_baseline.png')} alt="" />, disabled: !canEdit, onClick: () => st.toast('A baseline collection freezes every document of "' + c.name + '" at its current revision', 'info') },
      ]} trigger={(_o, t) => <PTool icon={ACT('cog.png')} arrow title="Actions" onClick={t} />} />
      <PSep />
      <PTool icon={ACT('save.gif')} label="Save" disabled />
      <PTool icon={ACT('cancel.gif')} label="Cancel" disabled />
      <PSep />
      {!entered && <PTool icon={img('ria/images/details/collection.png')} label="Enter Collection" onClick={() => { st.setInCollection(id); nav({ view: 'collection', id }) }} />}
    </>} />
    <div className="pd-tr-page pd-col-page">
      <h1 className="pd-col-h1"><img src={img('ria/images/details/typeCollection32.png')} alt="" />{c.name}</h1>
      <div className="pd-col-kv">
        <label>Author:</label><div><button type="button" className="pd-tr-a b" onClick={() => nav({ view: 'mypolarion' })}>{st.user(c.author).name}</button></div>
        <label>Created:</label><div><b>{colDate(c.created)}</b></div>
        <label>Updated:</label><div><b>{colDate(c.updated || c.created)}</b></div>
        <label>Closed On:</label><div><b>{closed ? colDate(c.closed || c.created) : ''}</b></div>
      </div>
      <div className="pd-col-sec"><b>Description</b>{pen()}</div>
      {c.description && <div className="pd-col-desc" dangerouslySetInnerHTML={{ __html: c.description }} />}
      <div className="pd-col-sec"><b>Documents</b>{pen()}</div>
      {c.docs.length > 0 && <table className="pd-col-t"><thead><tr><th>Project</th><th>Space</th><th>Title</th><th style={{ width: 190 }}>Revision</th></tr></thead>
        <tbody>{c.docs.map(x => { const d = db.docs[x.doc]; return <tr key={x.doc}><td>{d ? (db.projects.find(p => p.id === d.project)?.name || d.project) : ''}</td><td>{d?.space}</td><td>{d ? <button type="button" className="pd-tr-a" onClick={() => nav({ view: 'doc', id: x.doc }, d.project)}><img src={img('icons/default/enums/document_specification.png')} alt="" />{d.title}</button> : x.doc}</td><td>{x.rev ? x.rev : 'HEAD'}</td></tr> })}</tbody></table>}
      <div className="pd-col-sec"><b>Pages</b>{pen()}</div>
      {(c.pages || []).length > 0 && <table className="pd-col-t"><thead><tr><th>Project</th><th>Space</th><th>Title</th></tr></thead><tbody>{(c.pages || []).map(pid => { const pg = db.pages[pid]; return <tr key={pid}><td>{st.project.name}</td><td>{pg?.space}</td><td>{pg ? <button type="button" className="pd-tr-a" onClick={() => nav({ view: 'page', id: pid })}>{pg.title}</button> : pid}</td></tr> })}</tbody></table>}
      <div className="pd-col-sec"><b>Test runs</b>{pen()}</div>
      {runs.length > 0 && <table className="pd-col-t"><thead><tr><th>Project</th><th>Title</th><th>Status</th><th>Document</th><th>Document Revision</th></tr></thead><tbody>{runs.map(r => <tr key={r.id}><td>{st.project.name}</td><td><button type="button" className="pd-tr-a" onClick={() => nav({ view: 'testrun', id: r.id })}>{r.id} - {r.title}</button></td><td>{r.status}</td><td>{r.doc ? db.docs[r.doc]?.title : ''}</td><td>HEAD</td></tr>)}</tbody></table>}
      <div className="pd-col-sec"><b>Upstream Collections</b>{pen()}</div>
      {c.upstream.length > 0 && <table className="pd-col-t"><thead><tr><th>Project</th><th>Name</th><th style={{ width: 190 }}>Revision</th></tr></thead><tbody>{c.upstream.map(u => { const uc = db.collections[u]; return uc && <tr key={u}><td>{db.projects.find(p => p.id === uc.project)?.name}</td><td><button type="button" className="pd-tr-a" onClick={() => nav({ view: 'collection', id: u }, uc.project)}><img src={img('ria/images/details/collection.png')} alt="" />{uc.name}</button></td><td>HEAD</td></tr> })}</tbody></table>}
      <div className="pd-col-sec"><b>{entered ? 'Downstream Collections in the current hierarchy' : 'Downstream Collections'}</b></div>
      {downstream.length > 0 && <table className="pd-col-t"><thead><tr><th>Project</th><th>Name</th></tr></thead><tbody>{downstream.map(dc => <tr key={dc.id}><td>{db.projects.find(p => p.id === dc.project)?.name}</td><td><button type="button" className="pd-tr-a" onClick={() => nav({ view: 'collection', id: dc.id }, dc.project)}><img src={img('ria/images/details/collection.png')} alt="" />{dc.name}</button></td></tr>)}</tbody></table>}
      <div className="pd-col-sec"><b>Remote Links</b>{pen()}</div>
    </div>
  </>
}

/** New / Edit form of a Collection (lower pane), as in Polarion 2612. */
function CollectionForm({ id, onDone }: { id?: string; onDone: (id?: string) => void }) {
  const st = useStore()
  const { db, project } = st
  const c = id ? db.collections[id] : undefined
  const [name, setName] = useState(c?.name || '')
  const [desc, setDesc] = useState(c?.description || '')
  const [docs, setDocs] = useState(c?.docs || [])
  const [pages, setPages] = useState(c?.pages || [])
  const [runs, setRuns] = useState(c?.runs || [])
  const [ups, setUps] = useState(c?.upstream || [])
  const [nd, setNd] = useState(''), [np, setNp] = useState(''), [nr, setNr] = useState(''), [nu, setNu] = useState('')
  const pdocs = Object.values(db.docs).filter(d => d.project === project.id && !docs.some(x => x.doc === d.id)).sort((a, b) => (a.space + a.title).localeCompare(b.space + b.title))
  const ppages = Object.values(db.pages).filter(pg => !pages.includes(pg.id))
  const pruns = Object.values(db.runs).filter(r => r.project === project.id && !runs.includes(r.id))
  const pcols = Object.values(db.collections).filter(x => x.id !== id && !ups.includes(x.id))
  const save = () => {
    if (!name.trim()) { st.toast('Name is required', 'warn'); return }
    let nid = id || ''
    st.act(d => {
      const now = ops.nowIso()
      if (!nid) { nid = 'col-' + Date.now(); d.collections[nid] = { id: nid, project: project.id, name, status: 'open', description: desc, docs, upstream: ups, pages, runs, created: now, updated: now, author: d.me } }
      else Object.assign(d.collections[nid], { name, description: desc, docs, upstream: ups, pages, runs, updated: now })
    }, id ? 'Collection saved' : 'Collection "' + name + '" created')
    onDone(nid)
  }
  const plus = (onClick: () => void, dis: boolean) => <button type="button" className="pd-col-plus" title="Add" disabled={dis} onClick={onClick}><img src={img('ria/images/control/tablePlus.png')} alt="Add" /></button>
  const minus = (onClick: () => void) => <button type="button" className="pd-col-plus" title="Remove" onClick={onClick}><img src={img('ria/images/control/tableMinus.png')} alt="Remove" /></button>
  const projSel = <select className="pd-col-sel" aria-label="Project" defaultValue={project.id}><option value={project.id}>{project.name}</option></select>
  return <>
    <ColToolbar left={<><PTool icon={ACT('save.gif')} label="Save" onClick={save} /><PTool icon={ACT('cancel.gif')} label="Cancel" onClick={() => onDone(id)} /></>} />
    <div className="pd-tr-page pd-col-page">
      <div className="pd-col-name"><span>*</span><label>Name:</label><input autoFocus value={name} onChange={e => setName(e.target.value)} aria-label="Name" />{!name.trim() && <img src={img('ria/images/icon-indicatorValidationWarning16.png')} alt="" title="Name is required" />}</div>
      <div className="pd-col-kv">
        <label>Author:</label><div><span className="pd-tr-a b">{st.user(c?.author || db.me).name}</span></div>
        <label>Created:</label><div><b>{colDate(c?.created)}</b></div>
        <label>Updated:</label><div><b>{colDate(c?.updated)}</b></div>
        <label>Closed On:</label><div />
      </div>
      <div className="pd-col-sec"><b>Description</b></div>
      <div className="pd-col-rte"><PolarionRte html={desc} onChange={setDesc} minHeight={70} /></div>
      <div className="pd-col-sec"><b>Documents</b></div>
      <table className="pd-col-t ed"><thead><tr><th>Project</th><th>Space</th><th>Title</th><th style={{ width: 190 }}>Revision</th><th style={{ width: 52 }}>Actions</th></tr></thead><tbody>
        {docs.map(x => { const d = db.docs[x.doc]; return <tr key={x.doc}><td>{project.name}</td><td>{d?.space}</td><td>{d?.title}</td><td>{x.rev ? x.rev : 'HEAD'}</td><td>{minus(() => setDocs(docs.filter(y => y.doc !== x.doc)))}</td></tr> })}
        <tr><td>{projSel}</td><td /><td><select className="pd-col-sel" value={nd} onChange={e => setNd(e.target.value)} aria-label="Document"><option value="">--</option>{pdocs.map(d => <option key={d.id} value={d.id}>{d.space} / {d.title}</option>)}</select></td><td /><td><button type="button" className="pd-col-plus" title="Select Revision" onClick={() => st.toast('HEAD revision is used until the Collection is closed', 'info')}><img src={ACT('select_revision.gif')} alt="" /></button>{plus(() => { setDocs([...docs, { doc: nd, rev: 0 }]); setNd('') }, !nd)}</td></tr>
      </tbody></table>
      <div className="pd-col-from"><button type="button" className="pd-tr-a" onClick={() => { const src = pcols[0]; if (src) { setDocs([...docs, ...src.docs.filter(x => !docs.some(y => y.doc === x.doc))]); st.toast('Documents added from "' + src.name + '"', 'info') } }}>Add from Collection</button></div>
      <div className="pd-col-sec"><b>Pages</b></div>
      <table className="pd-col-t ed"><thead><tr><th>Project</th><th>Space</th><th>Title</th><th style={{ width: 52 }}>Actions</th></tr></thead><tbody>
        {pages.map(pid => <tr key={pid}><td>{project.name}</td><td>{db.pages[pid]?.space}</td><td>{db.pages[pid]?.title}</td><td>{minus(() => setPages(pages.filter(y => y !== pid)))}</td></tr>)}
        <tr><td>{projSel}</td><td /><td><select className="pd-col-sel" value={np} onChange={e => setNp(e.target.value)} aria-label="Page"><option value="">--</option>{ppages.map(pg => <option key={pg.id} value={pg.id}>{pg.space} / {pg.title}</option>)}</select></td><td>{plus(() => { setPages([...pages, np]); setNp('') }, !np)}</td></tr>
      </tbody></table>
      <div className="pd-col-sec"><b>Test runs</b></div>
      <table className="pd-col-t ed"><thead><tr><th>Project</th><th>Title</th><th>Status</th><th>Document</th><th>Document Revision</th><th style={{ width: 52 }}>Actions</th></tr></thead><tbody>
        {runs.map(rid => <tr key={rid}><td>{project.name}</td><td>{rid} - {db.runs[rid]?.title}</td><td>{db.runs[rid]?.status}</td><td /><td>HEAD</td><td>{minus(() => setRuns(runs.filter(y => y !== rid)))}</td></tr>)}
        <tr><td><select className="pd-col-sel" aria-label="Project" defaultValue=""><option value="">--</option><option>{project.name}</option></select></td><td><select className="pd-col-sel" value={nr} onChange={e => setNr(e.target.value)} aria-label="Test Run"><option value="">--</option>{pruns.map(r => <option key={r.id} value={r.id}>{r.id} - {r.title}</option>)}</select></td><td /><td /><td /><td>{plus(() => { setRuns([...runs, nr]); setNr('') }, !nr)}</td></tr>
      </tbody></table>
      <div className="pd-col-sec"><b>Upstream Collections</b></div>
      <table className="pd-col-t ed"><thead><tr><th>Project</th><th>Name</th><th style={{ width: 190 }}>Revision</th><th style={{ width: 52 }}>Actions</th></tr></thead><tbody>
        {ups.map(u => <tr key={u}><td>{db.projects.find(p => p.id === db.collections[u]?.project)?.name}</td><td>{db.collections[u]?.name}</td><td>HEAD</td><td>{minus(() => setUps(ups.filter(y => y !== u)))}</td></tr>)}
        <tr><td>{projSel}</td><td><select className="pd-col-sel" value={nu} onChange={e => setNu(e.target.value)} aria-label="Collection"><option value="">--</option>{pcols.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></td><td /><td><button type="button" className="pd-col-plus" title="Select Revision"><img src={ACT('select_revision.gif')} alt="" /></button>{plus(() => { setUps([...ups, nu]); setNu('') }, !nu)}</td></tr>
      </tbody></table>
      <div className="pd-col-sec"><b>Downstream Collections</b></div>
      <div className="pd-col-sec"><b>Remote Links</b></div>
      <div className="pd-col-oslc"><button type="button" className="pd-tr-a" onClick={() => st.toast('OSLC linking to external Linked Data items is available with an OSLC friend server', 'info')}><img src={COLI('pick_oslc_link.png')} alt="" />Link External Item (Linked Data)</button></div>
    </div>
  </>
}

// ------------------------------------------------------------------ Builds & repository
export function BuildsView() {
  const st = useStore()
  const { db, canEdit } = st
  const trigger = () => {
    const id = 'b' + Date.now(), n = Math.max(...db.builds.map(b => b.number)) + 1
    st.act(d => { d.builds.unshift({ id, job: 'drivepilot-main', number: n, status: 'running', date: ops.nowIso(), duration: '…', commit: 'a91f3c2', tests: { passed: 0, failed: 0, skipped: 0 }, trigger: 'Polarion (manual)' }) }, 'Jenkins pipeline drivepilot-main triggered')
    window.setTimeout(() => {
      st.act(d => {
        const b = d.builds.find(x => x.id === id); if (!b) return
        const rid = ops.createRun(d, d.me, 'drivepilot', { title: `SW SIL & Unit Tests – #${n}`, type: 'automated', template: 'Automated SIL (Jenkins)', build: `drivepilot-main #${n}`, records: ['DP-351', 'DP-352', 'DP-353', 'DP-354', 'DP-355', 'DP-356', 'DP-357', 'DP-358', 'DP-381', 'DP-382', 'DP-383', 'DP-384'].map(tc => ({ tc, result: 'notrun' as const })) })
        d.runs[rid].records.forEach(r => ops.recordResult(d, d.me, rid, { tc: r.tc, result: 'passed', by: d.me, date: ops.nowIso(), comment: 'Jenkins #' + n }))
        b.status = 'success'; b.duration = '17 min'; b.tests = { passed: 414, failed: 0, skipped: 6 }; b.run = rid
      }, `Build #${n} finished – results imported into Polarion`)
    }, 3500)
  }
  return <div className="pd-page">
    <div className="pd-pagehead"><h1><I n="build" s={22} />Builds</h1><div className="pd-pagehead-actions">{canEdit && db.integrations.jenkins && <Btn kind="primary" icon="play" onClick={trigger}>Trigger Jenkins Pipeline</Btn>}</div></div>
    <p className="pd-muted">Jenkins connector · job <b>drivepilot-main</b> · results are traced to Test Runs and Work Items.</p>
    <table className="pd-table"><thead><tr><th style={{ width: 40 }} /><th>Build</th><th style={{ width: 160 }}>Trigger</th><th style={{ width: 90 }}>Commit</th><th style={{ width: 230 }}>Tests</th><th style={{ width: 90 }}>Duration</th><th style={{ width: 120 }}>Date</th><th style={{ width: 150 }}>Test Run</th></tr></thead>
      <tbody>{db.builds.map(b => <tr key={b.id}><td><span className={'pd-build ' + b.status} title={b.status}>{b.status === 'running' ? <span className="pd-spin" /> : <I n={b.status === 'success' ? 'check' : b.status === 'failed' ? 'x' : 'warn'} s={13} />}</span></td><td><b>{b.job} #{b.number}</b></td><td className="pd-small">{b.trigger}</td><td><code className="pd-code">{b.commit}</code></td><td className="pd-small">{b.status === 'running' ? 'running…' : `${b.tests.passed} passed · ${b.tests.failed} failed · ${b.tests.skipped} skipped`}</td><td>{b.duration}</td><td>{relTime(b.date)}</td><td>{b.run ? <button type="button" className="pd-link" onClick={() => st.nav({ view: 'testrun', id: b.run })}>{b.run}</button> : ''}</td></tr>)}</tbody></table>
  </div>
}
export function RepositoryView() {
  const st = useStore()
  const { db } = st
  const [tab, setTab] = useState<'commits' | 'mrs' | 'svn'>('commits')
  const [open, setOpen] = useState<string | null>(db.commits[0]?.hash || null)
  return <div className="pd-page">
    <div className="pd-pagehead"><h1><I n="repo" s={22} />Repository</h1></div>
    <Tabs tabs={[{ id: 'commits', label: 'Linked Revisions', icon: 'repo', count: db.commits.length }, { id: 'mrs', label: 'GitLab Merge Requests', icon: 'branch', count: db.mrs.length }, { id: 'svn', label: 'Polarion Repository (SVN)', icon: 'folder' }]} value={tab} onChange={setTab} />
    {tab === 'commits' && <div className="pd-repo">
      <table className="pd-table"><thead><tr><th style={{ width: 90 }}>Revision</th><th>Message</th><th style={{ width: 200 }}>Repository</th><th style={{ width: 140 }}>Author</th><th style={{ width: 110 }}>Date</th></tr></thead>
        <tbody>{db.commits.map(c => <tr key={c.hash} className={'pd-clickrow' + (open === c.hash ? ' sel' : '')} onClick={() => setOpen(c.hash)}><td><code className="pd-code">{c.hash}</code></td><td>{c.message}</td><td className="pd-small">{c.repo}</td><td><UserTag id={c.author} /></td><td>{relTime(c.date)}</td></tr>)}</tbody></table>
      {open && (() => { const c = db.commits.find(x => x.hash === open)!; return <div className="pd-card pd-pad-t"><div className="pd-card-h">Revision {c.hash} · {fmtDateTime(c.date)}</div><div className="pd-row">Linked Work Items: {c.items.map(i => <ItemRef key={i} id={i} />)}</div>
        <div className="pd-diffcode">{c.files.map(f => <div key={f.path}><div className="pd-diffcode-h">{f.path}<span className="pd-d-add">+{f.add}</span><span className="pd-d-del">−{f.del}</span></div>{f.path.endsWith('.c') && <pre>{`@@ -41,7 +41,12 @@ static float acc_speed_ctrl(const AccInput *in)\n   float e_v = in->v_set - in->v_ego;\n-  float a_req = KP * e_v + KI * integ;\n+  /* ${c.items[0]}: feed-forward slope compensation */\n+  float slope_ff = G * sinf(in->road_slope);\n+  float a_req = KP * e_v + KI * integ - slope_ff;\n+  a_req = clampf(a_req, A_MIN, A_MAX);\n   return a_req;`}</pre>}</div>)}</div></div> })()}
    </div>}
    {tab === 'mrs' && <table className="pd-table"><thead><tr><th style={{ width: 70 }}>MR</th><th>Title</th><th style={{ width: 100 }}>Status</th><th style={{ width: 240 }}>Branch</th><th style={{ width: 140 }}>Author</th><th>Work Items</th></tr></thead>
      <tbody>{db.mrs.map(m => <tr key={m.id}><td><code className="pd-code">!{m.id}</code></td><td>{m.title}</td><td><span className={'pd-mr ' + m.status}>{m.status}</span></td><td className="pd-small">{m.source} → {m.target}</td><td><UserTag id={m.author} /></td><td>{m.items.map(i => <ItemRef key={i} id={i} showTitle={false} />)}</td></tr>)}</tbody></table>}
    {tab === 'svn' && <div className="pd-svn"><div className="pd-svn-path">/{st.project.group.join('/')}/{st.project.id}</div>{['.polarion/', '.polarion/tracker/fields/', '.polarion/tracker/workflow/', '.polarion/documents/', 'modules/Requirements/', 'modules/Testing/', 'modules/Risks/', 'tracker/workitems/', 'testing/testruns/', 'Plans/'].map(p => <div key={p} className="pd-svn-row"><I n="folder" />{p}<span className="pd-muted pd-small">rev. {db.rev - p.length}</span></div>)}{['workitem-type-enum.xml', 'status-enum.xml', 'workitem-link-role-enum.xml', 'systemrequirement-workflow.xml', 'risk-calculated-fields.xml'].map(f => <div key={f} className="pd-svn-row file"><I n="doc" />.polarion/tracker/{f.includes('workflow') ? 'workflow' : 'fields'}/{f}</div>)}</div>}
  </div>
}

// ------------------------------------------------------------------ Variants
export function VariantsView() {
  const st = useStore()
  const { db, items } = st
  const [tab, setTab] = useState<'model' | 'matrix'>('matrix')
  const reqs = Object.values(items).filter(w => w.project === st.project.id && w.type === 'systemrequirement')
  const children = (p?: string) => db.features.filter(f => f.parent === p)
  const renderF = (p?: string, depth = 0): React.ReactNode => children(p).map(f => <div key={f.id}><div className="pd-feat" style={{ marginLeft: depth * 22 }}><span className={'pd-feat-k ' + f.kind}>{f.kind === 'mandatory' ? '●' : '○'}</span><b>{f.name}</b><span className="pd-muted pd-small">{f.kind}{f.requires ? ' · requires ' + f.requires.map(r => db.features.find(x => x.id === r)?.name).join(', ') : ''}</span><span className="pd-flex" /><span className="pd-muted pd-small">{Object.values(db.variantRules).filter(v => v === f.id).length} requirement(s)</span></div>{renderF(f.id, depth + 1)}</div>)
  return <div className="pd-page">
    <div className="pd-pagehead"><h1><I n="variants" s={22} />Variants</h1><span className="pd-tag">Polarion VARIANTS add-on</span></div>
    <Tabs tabs={[{ id: 'matrix', label: 'Variant Matrix', icon: 'matrix' }, { id: 'model', label: 'Feature Model', icon: 'tree' }]} value={tab} onChange={setTab} />
    {tab === 'model' && <div className="pd-card"><div className="pd-card-h">Feature Model – Drive Pilot</div><div className="pd-feat root"><span className="pd-feat-k mandatory">●</span><b>Drive Pilot</b></div>{renderF('base', 1)}</div>}
    {tab === 'matrix' && <div className="pd-matrix-scroll"><table className="pd-table pd-vmx">
      <thead><tr><th>Requirement</th><th style={{ width: 150 }}>Condition</th>{db.variants.map(v => <th key={v.id} style={{ width: 140 }}>{v.name}<div className="pd-muted pd-small">{v.market}</div></th>)}</tr></thead>
      <tbody>{reqs.map(r => { const f = db.variantRules[r.id]; return <tr key={r.id}><td><ItemRef id={r.id} /></td><td>{f ? <code className="pd-code">{db.features.find(x => x.id === f)?.name}</code> : <span className="pd-muted">always</span>}</td>{db.variants.map(v => { const inc = !f || v.features.includes(f); return <td key={v.id} className={'pd-vcell ' + (inc ? 'in' : 'out')}>{inc ? '✓' : '—'}</td> })}</tr> })}</tbody>
      <tfoot><tr><th>Requirements per variant</th><th />{db.variants.map(v => <th key={v.id}>{reqs.filter(r => !db.variantRules[r.id] || v.features.includes(db.variantRules[r.id])).length}</th>)}</tr></tfoot>
    </table></div>}
  </div>
}

// ------------------------------------------------------------------ Wiki & search
export function WikiView() {
  const { db } = useStore()
  return <div className="pd-page pd-wiki">
    <div className="pd-infobar"><I n="info" />Classic Wiki is deprecated. Use LiveReport and Info Pages for new content.</div>
    <h1>Drive Pilot Wiki</h1>
    <p>Welcome to the Drive Pilot project wiki. This page uses the classic wiki syntax with Velocity macros.</p>
    <h2>Quick links</h2>
    <ul><li>{'{workitems:query=type:issue AND status:open}'} – <b>{Object.values(db.items).filter(w => w.type === 'issue' && w.status === 'open').length}</b> open issues</li><li>[[System Requirements Specification]]</li><li>[[Process Description – V-Model]]</li></ul>
    <h2>Team</h2>
    <table className="pd-table"><tbody>{db.users.map(u => <tr key={u.id}><td><UserTag id={u.id} /></td><td>{u.role}</td><td>{u.email}</td></tr>)}</tbody></table>
  </div>
}

const agoW = (iso: string) => { const d = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 86400000)); return d < 1 ? 'today' : d < 7 ? d + ' day' + (d > 1 ? 's' : '') : d < 30 ? Math.round(d / 7) + ' week' + (Math.round(d / 7) > 1 ? 's' : '') : Math.round(d / 30) + ' month' + (Math.round(d / 30) > 1 ? 's' : '') }
const stamp = (iso: string) => iso.slice(0, 16).replace('T', ' ')
type SKind = 'all' | 'wi' | 'doc' | 'col' | 'wiki' | 'page' | 'plan' | 'run' | 'att'
export function SearchView() {
  const st = useStore()
  const { db, route, nav, project } = st
  const [inp, setInp] = useState(route.id || '')
  const [q, setQ] = useState(route.id || '')
  useEffect(() => { setQ(route.id || ''); setInp(route.id || '') }, [route.id])
  const [everywhere, setEverywhere] = useState(false)
  const [show, setShow] = useState<SKind>('all')
  const [byDate, setByDate] = useState(false)
  const [moreWi, setMoreWi] = useState(false)
  const t = q.trim().toLowerCase()
  const scope = (p: string) => everywhere || p === project.id
  const pname = (p: string) => db.projects.find(x => x.id === p)?.name || p
  const rank = (title: string, upd: string) => (byDate ? -new Date(upd).getTime() : (title.toLowerCase().includes(t) ? 0 : 1))
  const res = useMemo(() => {
    const has = (s: string) => s.toLowerCase().includes(t)
    if (!t) return { wi: [] as WorkItem[], doc: [] as { d: (typeof db.docs)[string]; parts: WorkItem[] }[], page: [] as (typeof db.pages)[string][], run: [] as (typeof db.runs)[string][], plan: [] as (typeof db.plans)[string][], col: [] as (typeof db.collections)[string][], att: [] as { w: WorkItem; a: string }[] }
    return {
      wi: Object.values(db.items).filter(w => scope(w.project) && has(w.id + ' ' + w.title + ' ' + stripHtml(w.description) + ' ' + w.comments.map(c => c.text).join(' '))).sort((x, y) => rank(x.title, x.updated) - rank(y.title, y.updated)),
      doc: Object.values(db.docs).filter(d => scope(d.project)).map(d => ({ d, parts: d.blocks.filter(b => b.kind === 'wi').map(b => db.items[(b as { wi: string }).wi]).filter(w => w && has(w.title + ' ' + stripHtml(w.description))) as WorkItem[] })).filter(x => has(x.d.title + ' ' + x.d.blocks.map(b => b.kind === 'p' ? stripHtml(b.html) : b.kind === 'h' ? b.text : '').join(' ')) || x.parts.length).sort((x, y) => rank(x.d.title, x.d.updated) - rank(y.d.title, y.d.updated)),
      page: Object.values(db.pages).filter(p => scope(p.project) && has(p.title + ' ' + p.widgets.map(w => w.title).join(' '))),
      run: Object.values(db.runs).filter(r => scope(r.project) && has(r.id + ' ' + r.title)),
      plan: Object.values(db.plans).filter(p => scope(p.project) && has(p.name + ' ' + p.description)),
      col: Object.values(db.collections).filter(c => scope(c.project) && has(c.name + ' ' + c.description)),
      att: Object.values(db.items).filter(w => scope(w.project)).flatMap(w => w.attachments.filter(a => has(a.name)).map(a => ({ w, a: a.name }))),
    }
  }, [t, db, everywhere, byDate]) // eslint-disable-line react-hooks/exhaustive-deps
  const on = (k: SKind) => show === 'all' || show === k
  const lk = (k: SKind, label: string) => <button type="button" className={'pd-sr-lk' + (show === k ? ' on' : '')} onClick={() => setShow(k)}>{label}</button>
  const right = (p: string, iso: string, space?: string) => <span className="pd-sr-r">{pname(p)}{space ? ': ' + (space === '_default' ? 'Default Space' : space) + ' ' : ''}, {agoW(iso)} ({stamp(iso)})</span>
  const wis = moreWi ? res.wi : res.wi.slice(0, 10)
  return <div className="pd-sr">
    <div className="pd-tbar pd-sr-bar"><label>Search</label><input value={inp} onChange={e => setInp(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') nav({ view: 'search', id: inp.trim() }) }} aria-label="Search" /><button type="button" className="pd-sr-go" onClick={() => nav({ view: 'search', id: inp.trim() })}>Search</button></div>
    <div className="pd-sr-body">
      <div className="pd-sr-head"><img src={img('ria/images/topicIcons/search.svg')} alt="" />
        <div><h2>Search results for "{q}"</h2>
          <div>Results from {everywhere ? <button type="button" className="pd-sr-lk" onClick={() => setEverywhere(false)}>{project.name}</button> : <b>{project.name}</b>} or {everywhere ? <b>Everywhere</b> : <button type="button" className="pd-sr-lk" onClick={() => setEverywhere(true)}>Everywhere</button>}.</div>
          <div>Show {lk('wi', 'Work Items')}, {lk('doc', 'Documents')}, {lk('col', 'Collections')}, {lk('wiki', 'Wiki')}, {lk('page', 'Pages')}, {lk('plan', 'Plans')}, {lk('run', 'Test Runs')}, {lk('att', 'Attachments')} or {show === 'all' ? <b>Everything</b> : <button type="button" className="pd-sr-lk" onClick={() => setShow('all')}>Everything</button>}. Sort by {byDate ? <button type="button" className="pd-sr-lk" onClick={() => setByDate(false)}>Relevance</button> : <b>Relevance</b>} or {byDate ? <b>Date Updated</b> : <button type="button" className="pd-sr-lk" onClick={() => setByDate(true)}>Date Updated</button>}.</div>
        </div>
      </div>
      {on('wi') && res.wi.length > 0 && <section className="pd-sr-sec"><h3>Work Items</h3>
        {wis.map(w => <div key={w.id} className="pd-sr-row"><TypeIcon t={w.type} s={16} /><span className="pd-sr-id">{w.id}</span>{' - '}<button type="button" className="pd-sr-lk" onClick={() => nav({ view: 'workitem', id: w.id }, w.project)}>{w.title}</button>{right(w.project, w.updated)}</div>)}
        <div className="pd-sr-foot">{res.wi.length > 10 && !moreWi ? <>Showing first 10 items (<button type="button" className="pd-sr-lk" onClick={() => setMoreWi(true)}>Show more...</button>)</> : <>Found {res.wi.length} items</>} <button type="button" className="pd-sr-open" title="Open in Work Items table" onClick={() => nav({ view: 'workitems', q: t })}><img src={img('ria/images/actions/actions.png')} alt="" /></button></div>
      </section>}
      {on('doc') && res.doc.length > 0 && <section className="pd-sr-sec"><h3>Documents</h3>
        {res.doc.map(({ d, parts }) => <div key={d.id} className="pd-sr-doc"><div className="pd-sr-row"><img src={docIcon(d.docType)} alt="" /><button type="button" className="pd-sr-lk" onClick={() => nav({ view: 'doc', id: d.id }, d.project)}>{d.title}</button>{right(d.project, d.updated, d.space)}</div>
          {parts.length > 0 && <div className="pd-sr-parts">Matching parts: {parts.slice(0, 12).map(w => <span key={w.id}><TypeIcon t={w.type} s={14} /><span className="pd-sr-id">{w.id}</span>{' - '}<button type="button" className="pd-sr-lk" onClick={() => nav({ view: 'workitem', id: w.id }, w.project)}>{w.title}</button> </span>)}</div>}</div>)}
        <div className="pd-sr-foot">Found {res.doc.length} items</div>
      </section>}
      {on('page') && res.page.length > 0 && <section className="pd-sr-sec"><h3>Pages</h3>
        {res.page.map(p => <div key={p.id} className="pd-sr-row"><img src={SMALL.richpage} alt="" /><button type="button" className="pd-sr-lk" onClick={() => nav({ view: 'page', id: p.id }, p.project)}>{p.title}</button>{right(p.project, p.updated, p.space)}</div>)}
        <div className="pd-sr-foot">Found {res.page.length} items</div></section>}
      {on('plan') && res.plan.length > 0 && <section className="pd-sr-sec"><h3>Plans</h3>
        {res.plan.map(p => <div key={p.id} className="pd-sr-row"><img className="w" src={img('ria/images/topicIconsSmall/plans.svg')} alt="" /><button type="button" className="pd-sr-lk" onClick={() => nav({ view: 'plan', id: p.id }, p.project)}>{p.name}</button>{right(p.project, p.start + 'T09:00:00Z')}</div>)}</section>}
      {on('run') && res.run.length > 0 && <section className="pd-sr-sec"><h3>Test Runs</h3>
        {res.run.map(r => <div key={r.id} className="pd-sr-row"><img className="w" src={img('ria/images/topicIconsSmall/testruns.png')} alt="" /><span className="pd-sr-id">{r.id}</span>{' - '}<button type="button" className="pd-sr-lk" onClick={() => nav({ view: 'testrun', id: r.id }, r.project)}>{r.title}</button>{right(r.project, r.created)}</div>)}</section>}
      {on('col') && res.col.length > 0 && <section className="pd-sr-sec"><h3>Collections</h3>
        {res.col.map(c => <div key={c.id} className="pd-sr-row"><img className="w" src={ACT('collection.png')} alt="" /><button type="button" className="pd-sr-lk" onClick={() => nav({ view: 'collection', id: c.id }, c.project)}>{c.name}</button>{right(c.project, c.created)}</div>)}</section>}
      {on('att') && res.att.length > 0 && <section className="pd-sr-sec"><h3>Attachments</h3>
        {res.att.map(x => <div key={x.w.id + x.a} className="pd-sr-row"><I n="attach" s={14} /><button type="button" className="pd-sr-lk" onClick={() => nav({ view: 'workitem', id: x.w.id }, x.w.project)}>{x.a}</button><span className="pd-sr-muted"> in {x.w.id}</span>{right(x.w.project, x.w.updated)}</div>)}</section>}
      {t && !res.wi.length && !res.doc.length && !res.page.length && !res.run.length && !res.plan.length && !res.col.length && !res.att.length && <div className="pd-sr-none">No results found for "{q}".</div>}
    </div>
  </div>
}
