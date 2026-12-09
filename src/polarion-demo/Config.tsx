import { useMemo, useState } from 'react'
import { useStore } from './store'
import { DOC_STATUS, fmtDate, fmtDateTime, statusOpt, stripHtml, typeDef, wordDiff, type Baseline, type WorkItem } from './model'
import * as ops from './ops'
import { Btn, Dialog, EnumLabel, Field, I, ListBar, PTool, Status, Tabs, TypeIcon, UserTag, relTime } from './ui'
import { ACT, img } from './assets'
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
            <td><span className="pd-lt-link nolink"><img className="w" src={ACT('baseline.png')} alt="" />{x.name}</span></td><td>{x.rev}</td><td>{st.user(x.author).name}</td><td>{x.description}</td>
            <td>{baseline?.id === x.id ? <button type="button" className="pd-lt-link" onClick={() => st.setBaseline(null)}>Return to Head</button> : <button type="button" className="pd-lt-link" onClick={() => { st.setBaseline(x); st.nav({ view: 'home' }) }}>Open Baseline</button>}</td>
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

// ------------------------------------------------------------------ Collections
export function CollectionsView() {
  const st = useStore()
  const { db, project, canEdit, nav } = st
  const [q, setQ] = useState('')
  const [sel, setSel] = useState('')
  const cols = Object.values(db.collections).filter(c => c.project === project.id && (!q || (c.name + ' ' + c.description).toLowerCase().includes(q.toLowerCase()))).sort((x, y) => y.created.localeCompare(x.created))
  const dt = (iso: string) => iso.slice(0, 16).replace('T', ' ')
  return <div className="pd-lview">
    <ListBar newIcon={ACT('collection.png')} canNew={canEdit} onNew={() => { const n = window.prompt('Collection name', 'R1.1 Concept Freeze'); if (n) { const id = 'col-' + Date.now(); st.act(d => { d.collections[id] = { id, project: project.id, name: n, status: 'open', description: '', docs: [], upstream: [], created: ops.nowIso(), author: d.me } }, 'Collection created'); nav({ view: 'collection', id }) } }} q={q} setQ={setQ} count={cols.length} />
    <div className="pd-split">
      <div className="pd-split-a" style={{ height: '46%' }}>
        <table className="pd-ptable pd-lt"><thead><tr><th style={{ width: 250 }}>Name</th><th style={{ width: 150 }}>Author</th><th style={{ width: 150 }}>Created<img className="pd-sorti" src={img('ria/images/treetable/descending.gif')} alt="" /></th><th style={{ width: 150 }}>Updated</th><th style={{ width: 150 }}>Closed On</th><th /></tr></thead>
          <tbody>{cols.map(c => <tr key={c.id} className={sel === c.id ? 'sel' : ''} onClick={() => setSel(c.id)} onDoubleClick={() => st.nav({ view: 'collection', id: c.id })}>
            <td><button type="button" className="pd-lt-link" onClick={e => { e.stopPropagation(); st.nav({ view: 'collection', id: c.id }) }}><img className="w" src={ACT('collection.png')} alt="" />{c.name}</button></td>
            <td>{st.user(c.author).name}</td><td>{dt(c.created)}</td><td>{dt(c.created)}</td><td>{c.status === 'closed' ? dt(c.created) : ''}</td><td />
          </tr>)}</tbody></table>
      </div>
      <div className="pd-splitter" />
      <div className="pd-split-b"><div className="pd-col-lowbar" />{sel && db.collections[sel] ? <CollectionView id={sel} /> : <div className="pd-col-none">No Collection selected.</div>}</div>
    </div>
  </div>
}
export function CollectionView({ id }: { id: string }) {
  const st = useStore()
  const { db, nav, canEdit } = st
  const c = db.collections[id]
  if (!c) return <div className="pd-page"><div className="pd-empty"><b>Collection not found</b></div></div>
  const docs = Object.values(db.docs).filter(d => d.project === c.project && !c.docs.some(x => x.doc === d.id))
  return <div className="pd-page">
    <div className="pd-run-head"><div><div className="pd-muted pd-small">Collection · created {fmtDate(c.created)} by {st.user(c.author).name}</div><h1><I n="collection" s={22} />{c.name}</h1><div className="pd-muted">{c.description}</div></div><span className="pd-flex" />
      <span className={'pd-colst ' + c.status}>{c.status === 'open' ? 'Open' : 'Closed'}</span>
      {canEdit && c.status === 'open' && <Btn icon="lock" onClick={() => st.act(d => { d.collections[id].status = 'closed' }, 'Collection closed – document revisions are now fixed')}>Close Collection</Btn>}
      {canEdit && c.status === 'closed' && <Btn icon="refresh" onClick={() => st.act(d => { d.collections[id].status = 'open' }, 'Collection reopened')}>Reopen</Btn>}
    </div>
    <h3>Documents</h3>
    <table className="pd-table"><thead><tr><th>Document</th><th style={{ width: 120 }}>Revision</th><th style={{ width: 130 }}>Status (HEAD)</th><th style={{ width: 160 }}>Changed since</th><th style={{ width: 140 }} /></tr></thead>
      <tbody>{c.docs.map(x => { const d = db.docs[x.doc]; const newer = db.history.filter(h => h.target === x.doc && h.rev > x.rev).length; return <tr key={x.doc}><td><span className="pd-doc-name"><I n="doc" />{d ? <button type="button" className="pd-link" onClick={() => nav({ view: 'doc', id: x.doc }, d.project)}>{d.title}</button> : x.doc}</span></td><td><code className="pd-code">{x.rev}</code></td><td>{d && <EnumLabel o={DOC_STATUS.find(s => s.id === d.status) || DOC_STATUS[0]} />}</td><td>{newer ? <span className="pd-tag warn">{newer} newer revision(s)</span> : <span className="pd-muted">up to date</span>}</td>
        <td>{canEdit && c.status === 'open' && <Btn small onClick={() => st.act(dd => { const cc = dd.collections[id]; cc.docs = cc.docs.map(y => y.doc === x.doc ? { ...y, rev: dd.rev } : y) }, 'Document revision updated to HEAD')}>Update to HEAD</Btn>}</td></tr> })}</tbody></table>
    {canEdit && c.status === 'open' && docs.length > 0 && <div className="pd-row pd-pad-y"><select id="pd-addcoldoc" defaultValue={docs[0].id}>{docs.map(d => <option key={d.id} value={d.id}>{d.title}</option>)}</select><Btn icon="plus" onClick={() => { const v = (document.getElementById('pd-addcoldoc') as HTMLSelectElement).value; st.act(d => { d.collections[id].docs.push({ doc: v, rev: d.rev }) }, 'Document added to the collection') }}>Add Document</Btn></div>}
    <h3>Upstream Collections</h3>
    {c.upstream.length === 0 ? <div className="pd-muted">None.</div> : c.upstream.map(u => { const uc = db.collections[u]; return uc && <div key={u} className="pd-card pd-upcol" onClick={() => nav({ view: 'collection', id: u }, uc.project)}><I n="collection" /><b>{uc.name}</b><span className="pd-muted">{db.projects.find(p => p.id === uc.project)?.name} · {uc.status} · {uc.docs.length} document(s)</span></div> })}
  </div>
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

export function SearchView() {
  const st = useStore()
  const { db, route, nav } = st
  const [q, setQ] = useState(route.id || '')
  const [scope, setScope] = useState<'all' | 'wi' | 'doc' | 'run' | 'att'>('all')
  const t = q.trim().toLowerCase()
  const res = useMemo(() => {
    if (!t) return { wi: [], doc: [], run: [], att: [] as { w: WorkItem; a: string }[] }
    return {
      wi: Object.values(db.items).filter(w => (w.id + ' ' + w.title + ' ' + stripHtml(w.description) + ' ' + w.comments.map(c => c.text).join(' ')).toLowerCase().includes(t)),
      doc: Object.values(db.docs).filter(d => (d.title + ' ' + d.blocks.map(b => b.kind === 'p' ? stripHtml(b.html) : b.kind === 'h' ? b.text : '').join(' ')).toLowerCase().includes(t)),
      run: Object.values(db.runs).filter(r => (r.id + ' ' + r.title).toLowerCase().includes(t)),
      att: Object.values(db.items).flatMap(w => w.attachments.filter(a => a.name.toLowerCase().includes(t)).map(a => ({ w, a: a.name }))),
    }
  }, [t, db])
  const hl = (s: string) => { if (!t) return s; const i = s.toLowerCase().indexOf(t); if (i < 0) return s.slice(0, 160); const a = Math.max(0, i - 60); return <>{a > 0 && '…'}{s.slice(a, i)}<mark>{s.slice(i, i + t.length)}</mark>{s.slice(i + t.length, i + t.length + 100)}…</> }
  return <div className="pd-page">
    <div className="pd-pagehead"><h1><I n="search" s={22} />Site Search</h1></div>
    <div className="pd-bigsearch"><I n="search" s={18} /><input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Search Work Items, Documents, Pages, Test Runs and attachments in all projects" /></div>
    <Tabs tabs={[{ id: 'all', label: 'All', count: res.wi.length + res.doc.length + res.run.length + res.att.length }, { id: 'wi', label: 'Work Items', count: res.wi.length }, { id: 'doc', label: 'Documents', count: res.doc.length }, { id: 'run', label: 'Test Runs', count: res.run.length }, { id: 'att', label: 'Attachments', count: res.att.length }]} value={scope} onChange={setScope} />
    <div className="pd-results">
      {(scope === 'all' || scope === 'wi') && res.wi.map(w => <button type="button" key={w.id} className="pd-result-i" onClick={() => nav({ view: 'workitem', id: w.id }, w.project)}><TypeIcon t={w.type} s={18} /><div><div><b>{w.id} – {w.title}</b> <Status type={w.type} s={w.status} /> <span className="pd-muted pd-small">{typeDef(w.type).name} · {db.projects.find(p => p.id === w.project)?.name}</span></div><div className="pd-small pd-muted">{hl(stripHtml(w.description))}</div></div></button>)}
      {(scope === 'all' || scope === 'doc') && res.doc.map(d => <button type="button" key={d.id} className="pd-result-i" onClick={() => nav({ view: 'doc', id: d.id }, d.project)}><I n="doc" s={18} /><div><b>{d.title}</b><div className="pd-small pd-muted">Document · {d.space} · {db.projects.find(p => p.id === d.project)?.name}</div></div></button>)}
      {(scope === 'all' || scope === 'run') && res.run.map(r => <button type="button" key={r.id} className="pd-result-i" onClick={() => nav({ view: 'testrun', id: r.id })}><I n="test" s={18} /><div><b>{r.id} – {r.title}</b><div className="pd-small pd-muted">Test Run · {r.template}</div></div></button>)}
      {(scope === 'all' || scope === 'att') && res.att.map(x => <button type="button" key={x.w.id + x.a} className="pd-result-i" onClick={() => nav({ view: 'workitem', id: x.w.id })}><I n="attach" s={18} /><div><b>{x.a}</b><div className="pd-small pd-muted">Attachment of {x.w.id} – {x.w.title}</div></div></button>)}
      {t && res.wi.length + res.doc.length + res.run.length + res.att.length === 0 && <div className="pd-empty"><I n="search" s={26} /><b>No results for “{q}”</b></div>}
    </div>
  </div>
}
