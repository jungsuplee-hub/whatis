import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useStore } from './store'
import { RESULTS, TESTRUN_STATUS, isTest, outline, runQuery, type Doc, type HistEntry, type StepResult, type TestRecord, type TestRun, type WorkItem } from './model'
import * as ops from './ops'
import { Btn, Dialog, Field, I, ListBar, PTool, PSep, PolarionRte, download } from './ui'
import { ACT, img, typeIcon } from './assets'
import { ActivityStream } from './Home'
import { ItemRef } from './WorkItemForm'

// ---------------------------------------------------------------------------------------------
// Test Runs – 1:1 with Polarion 2612 (V-Model template "Software/System Verification Test"):
// list view, Test Run report page (status pie + tiles, signatures, environment, problems reported,
// status button, "Execute Test" panel, activities, plan scope), execution view (document tree table,
// Start / Save as Passed / e-signature, step verdicts) and the Test Run properties form.
// Measured on the 2612 server (sample runs SVT-2026-12-01 / SVT-2026-11-01).
// ---------------------------------------------------------------------------------------------

const E = (f: string) => img('icons/default/enums/' + f)
const C = (f: string) => img('ria/images/control/' + f)
const runStatus = (s: string) => TESTRUN_STATUS.find(x => x.id === s) || TESTRUN_STATUS[0]
const RUN_ICON: Record<string, string> = { open: 'testrun_status_open2.png', inProgress: 'testrun_status_inprogress.png', reopened: 'testrun_status_open2.png', passed: 'testrun_status_passed.png', verifiedPassed: 'testrun_status_passed.png', failed: 'testrun_status_failed.png', verifiedFailed: 'testrun_status_failed.png', rejected: 'testrun_status_blocked.png' }
const runIcon = (s: string) => E(RUN_ICON[s] || 'testrun_status_open2.png')
const RES_ICON: Record<string, string> = { passed: 'testrun_status_passed.png', failed: 'testrun_status_failed.png', blocked: 'testrun_status_blocked.png' }
const resIcon = (r: string) => E(RES_ICON[r] || 'testrun_status_open2.png')
const RES_NAME: Record<string, string> = { passed: 'Passed', failed: 'Failed', blocked: 'Blocked', notrun: 'Waiting' }
const COL = { passed: '#2ECC71', failed: '#E74C3C', blocked: '#7B439F', grey: '#5F5F5F', waiting: '#00B8B1' }

export const runCounts = (r: TestRun) => ({ passed: r.records.filter(x => x.result === 'passed').length, failed: r.records.filter(x => x.result === 'failed').length, blocked: r.records.filter(x => x.result === 'blocked').length, notrun: r.records.filter(x => x.result === 'notrun').length })
export const runParts = (r: TestRun) => { const c = runCounts(r); return RESULTS.map(o => ({ v: c[o.id as keyof typeof c], c: o.color, label: o.name })) }
const mmss = (sec: number) => String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(Math.floor(sec % 60)).padStart(2, '0')
const stamp = (iso?: string) => (iso ? iso.slice(0, 16).replace('T', ' ') : '')
const finished = (r: TestRun) => !['open', 'inProgress', 'reopened'].includes(r.status)
const finishedOn = (r: TestRun) => { const ds = r.records.map(x => x.date || '').filter(Boolean).sort(); return finished(r) && ds.length ? stamp(ds[ds.length - 1]) : '' }

/** LiveDoc that holds the test cases of a run (template "Select Test Cases: From LiveDoc"). */
function runDoc(r: TestRun, docs: Record<string, Doc>): Doc | undefined {
  if (r.doc && docs[r.doc]) return docs[r.doc]
  const tcs = new Set(r.records.map(x => x.tc))
  return Object.values(docs).find(d => d.project === r.project && d.blocks.some(b => b.kind === 'wi' && tcs.has(b.wi)))
}

// =============================================================================================== list
export function TestRunsView() {
  const st = useStore()
  const { db, project, nav, canEdit } = st
  const [q, setQ] = useState('')
  const [sel, setSel] = useState('')
  const [asc, setAsc] = useState(false)
  const runs = Object.values(db.runs).filter(r => r.project === project.id && (!q || (r.id + ' ' + r.title + ' ' + r.status + ' ' + r.template).toLowerCase().includes(q.toLowerCase()))).sort((a, b) => (asc ? 1 : -1) * a.created.localeCompare(b.created))
  return <div className="pd-lview">
    <ListBar newIcon={img('ria/images/topicIconsSmall/testruns.png')} canNew={canEdit} onNew={() => st.openDialog(close => <CreateRunDialog onClose={close} />)} q={q} setQ={setQ} count={runs.length}
      right={<PTool label="Manage Templates" onClick={() => st.toast('Test Run templates: ' + Array.from(new Set(Object.values(db.runs).map(r => r.template))).join(', '), 'info')} />} />
    <div className="pd-split">
      <div className="pd-split-a" style={{ height: sel ? '46%' : '100%' }}>
        <table className="pd-ptable pd-lt"><thead><tr><th className="cb"><input type="checkbox" aria-label="Select all" /></th><th style={{ width: 90 }}>Status</th><th style={{ width: 190 }}>ID</th><th style={{ width: 300 }}>Title</th><th style={{ width: 90 }}>Type</th><th style={{ width: 150 }}>Group ID</th><th style={{ width: 130 }}>Author</th><th style={{ width: 120 }} className="sortable" onClick={() => setAsc(!asc)}>Created<img className="pd-sorti" src={img('ria/images/treetable/' + (asc ? 'ascending.gif' : 'descending.gif'))} alt="" /></th><th style={{ width: 120 }}>Finished On</th><th /></tr></thead>
          <tbody>{runs.map(r => <tr key={r.id} className={sel === r.id ? 'sel' : ''} onClick={() => setSel(r.id)} onDoubleClick={() => nav({ view: 'testrun', id: r.id })}>
            <td className="cb"><input type="checkbox" aria-label={'Select ' + r.id} checked={sel === r.id} onChange={() => setSel(sel === r.id ? '' : r.id)} onClick={e => e.stopPropagation()} /></td>
            <td className="pd-tr-stcell"><span className="pd-tr-st"><img src={runIcon(r.status)} alt="" />{runStatus(r.status).name}</span></td>
            <td>{r.id}</td><td>{r.title}</td>
            <td><span className="pd-tr-st"><img src={E('testrun_type_manual.png')} alt="" />{r.type === 'manual' ? 'Manual' : 'Automated'}</span></td>
            <td>{r.build || '- - enter build id - -'}</td><td>{st.user(r.author).name}</td><td>{stamp(r.created)}</td><td>{finishedOn(r)}</td><td />
          </tr>)}</tbody></table>
      </div>
      {sel && db.runs[sel] && <><div className="pd-splitter" /><div className="pd-split-b pd-tr-pane"><RunReport id={sel} /></div></>}
    </div>
  </div>
}

// =============================================================================================== routes
/** Route "testrun": report page, ?tab=execution (sub "execution") or the properties form (sub "properties"). */
export function TestRunView({ id, sub }: { id: string; sub?: string }) {
  const { db } = useStore()
  if (!db.runs[id]) return <div className="pd-page"><div className="pd-empty"><b>Test Run {id} not found</b></div></div>
  if (sub === 'execution' || sub?.startsWith('execution:')) return <RunExecution key={id + sub} id={id} filter0={(sub || '').split(':')[1] as Filter | undefined} />
  if (sub === 'properties') return <RunProperties id={id} />
  return <div className="pd-tr-pane pd-tr-full"><RunReport id={id} /></div>
}

// =============================================================================================== report page
function Pie({ parts, size = 180 }: { parts: { v: number; c: string }[]; size?: number }) {
  const tot = parts.reduce((a, p) => a + p.v, 0)
  const cx = size / 2, cy = size / 2, r = size / 2 - 6
  if (!tot) return <svg width={size} height={size} aria-hidden="true"><line x1={cx} y1={cy - 34} x2={cx} y2={cy + 34} stroke="#e3e3e3" /></svg>
  const nz = parts.filter(p => p.v > 0)
  if (nz.length === 1) return <svg width={size} height={size} aria-hidden="true"><circle cx={cx} cy={cy} r={r} fill={nz[0].c} /></svg>
  let a0 = -Math.PI / 2
  return <svg width={size} height={size} aria-hidden="true">{parts.map((p, i) => {
    if (!p.v) return null
    const a1 = a0 + (p.v / tot) * 2 * Math.PI
    const d = `M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} Z`
    a0 = a1
    return <path key={i} d={d} fill={p.c} stroke="#fff" strokeWidth={1} />
  })}</svg>
}

function RunToolbar({ r }: { r: TestRun }) {
  const st = useStore()
  return <div className="pd-tbar pd-tr-tbar">
    <PTool icon={img('wiki/skins/sidecar/testRunProperties.png')} label="Properties" onClick={() => st.nav({ view: 'testrun', id: r.id, sub: 'properties' })} />
    <PTool icon={ACT('cog.png')} arrow title="Actions" onClick={() => st.openDialog(close => <RunActionsDialog r={r} onClose={close} />)} />
    <span className="pd-flex" />
    <PTool icon={C('history.png')} title="Show History" onClick={() => st.toast('History of ' + r.id + ': ' + st.db.history.filter(h => h.target === r.id).length + ' revisions', 'info')} />
    <PTool icon={ACT('refreshBtn.png')} arrow title="Refresh" onClick={() => st.toast('Refreshed', 'info')} />
  </div>
}

function RunReport({ id }: { id: string }) {
  const st = useStore()
  const { db, items, nav } = st
  const r = db.runs[id]
  const match = useMemo(() => (h: HistEntry) => h.target === id || (h.kind === 'run' && h.text.includes(id)), [id])
  if (!r) return null
  const c = runCounts(r)
  const exec = c.passed + c.failed + c.blocked
  const doc = runDoc(r, db.docs)
  const plan = r.plan ? db.plans[r.plan] : undefined
  const problems = r.records.filter(x => x.result === 'failed' || x.result === 'blocked')
  const go = (f: Filter) => nav({ view: 'testrun', id, sub: 'execution:' + f })
  const tile = (n: number, label: string, color: string, f: Filter) => <button type="button" className="pd-tr-tile" onClick={() => go(f)}><span className="n" style={{ color }}>{n}</span><span className="l" style={{ color }}>{label}</span></button>
  const params = Object.entries(r.params)
  return <>
    <RunToolbar r={r} />
    <div className="pd-tr-page">
      <h1 className="pd-tr-h1">{r.id} - {r.title} ({r.template})</h1>
      <div className="pd-tr-cols">
        <div className="pd-tr-main">
          <h2 className="pd-tr-h2">Test Run Status - {runStatus(r.status).name}</h2>
          <div className="pd-tr-ov">
            <Pie parts={[{ v: c.passed, c: COL.passed }, { v: c.failed, c: COL.failed }, { v: c.blocked, c: COL.blocked }, { v: c.notrun, c: '#D8D8D8' }]} />
            <div className="pd-tr-tiles">
              <div>{tile(c.passed, 'Passed', COL.passed, 'passed')}{tile(c.failed, 'Failed', COL.failed, 'failed')}{tile(c.blocked, 'Blocked', COL.blocked, 'blocked')}</div>
              <div>{tile(exec, 'Executed', COL.grey, 'executed')}{tile(c.notrun, 'Waiting', COL.grey, 'waiting')}</div>
            </div>
          </div>
          <h2 className="pd-tr-h2">Test Run Signatures</h2>
          {r.records.some(x => x.signed) ? <table className="pd-tr-sig"><thead><tr><th>Signed by</th><th>Test Case</th><th>Verdict</th><th>Signed On</th></tr></thead><tbody>{r.records.filter(x => x.signed).map(x => <tr key={x.tc}><td><img src={C('seal.png')} alt="" />{st.user(x.by).name}</td><td>{x.tc}</td><td><img src={resIcon(x.result)} alt="" />{RES_NAME[x.result]}</td><td>{stamp(x.date)}</td></tr>)}</tbody></table>
            : <div className="pd-tr-nosig">No signatures yet.</div>}
          <h2 className="pd-tr-h2">Introduction</h2>
          <p className="pd-tr-it">Click "Properties" and provide a short description of the software being tested and the test design itself.</p>
          <h2 className="pd-tr-h2">Goals</h2>
          <p className="pd-tr-it">Describe the hi-level goals of this test and pass/fail criteria.</p>
          <p className="pd-tr-it">By default the {r.template} is configured to execute all the active test cases from {doc ? doc.space + '/' + doc.title : 'the test specification'} document.<br />You can modify the test planning by adjusting "Select Test Cases" property of a test run template.</p>
          <h2 className="pd-tr-h2">Test Environment</h2>
          <table className="pd-tr-env"><tbody>
            <tr><td>Build ID:</td><td><b>{r.build || '- - enter build id - -'}</b></td></tr>
            <tr><td>Platform:</td><td>{r.params['Vehicle Variant'] || r.params.Platform || r.params.Toolchain || ''}</td></tr>
            <tr><td>Other:</td><td>{params.filter(([k]) => !['Vehicle Variant', 'Platform', 'Toolchain'].includes(k)).map(([k, v]) => k + ': ' + v).join(', ')}</td></tr>
          </tbody></table>
          <h2 className="pd-tr-h2">Problems Reported</h2>
          <button type="button" className="pd-tr-browse" onClick={() => go('executed')}><img src={img('wiki/skins/sidecar/chart_bar.png')} alt="" />Browse All Test Run Records</button>
          {problems.length === 0 ? <div className="pd-tr-noprob">No Failed, Blocked test cases</div> : <>
            <table className="pd-tr-prob"><thead><tr><th style={{ width: 110 }}>Test Result</th><th>Test Case</th><th style={{ width: 130 }}>Defects</th></tr></thead>
              <tbody>{problems.map(x => { const w = items[x.tc]; return <tr key={x.tc}>
                <td><span className={'pd-tr-pres ' + x.result}><i className="pd-tr-exp" /><img src={resIcon(x.result)} alt="" />{RES_NAME[x.result]}</span></td>
                <td>{w ? <button type="button" className="pd-tr-tclink" onClick={() => nav({ view: 'workitem', id: x.tc })}><img src={runIcon('open')} alt="" /><img src={typeIcon(w.type)} alt="" />{x.tc} - {w.title}</button> : x.tc}</td>
                <td>{x.defect && items[x.defect] ? <span className="pd-tr-def"><img src={typeIcon(items[x.defect].type)} alt="" />{x.defect}</span> : ''}</td>
              </tr> })}</tbody></table>
            <div className="pd-tr-shown">{problems.length} of {problems.length} test records are shown</div>
          </>}
        </div>
        <aside className="pd-tr-side">
          <div className="pd-tr-stlabel">Test Run Status: <small>(click to modify)</small></div>
          <button type="button" className={'pd-tr-stbtn s-' + r.status} onClick={() => nav({ view: 'testrun', id, sub: 'properties' })}><img src={runIcon(r.status)} alt="" /> {runStatus(r.status).name}</button>
          <div className="pd-tr-blue">
            <button type="button" className="pd-tr-exec" onClick={() => go('waiting')}><span className="l">Execute Test</span><span className="s">{c.notrun} waiting Test Case execution(s)</span></button>
            <ul>
              <li><button type="button" className="pd-tr-a" onClick={() => { download(r.id + '.csv', ['"ID","Title","Step","Step Description","Expected Result","Test Result","Comment"', ...r.records.flatMap(x => { const w = items[x.tc]; return (w?.steps || [{ step: '', expected: '' }]).map((s, i) => [x.tc, w?.title || '', String(i + 1), s.step, s.expected, x.result === 'notrun' ? '' : RES_NAME[x.result], x.comment || ''].map(v => '"' + v.replace(/"/g, '""') + '"').join(',')) })].join('\n'), 'text/csv'); st.toast('Tests exported to Excel (' + r.records.length + ' Test Cases)') }}>Export Tests To Excel</button></li>
              <li><button type="button" className="pd-tr-a" onClick={() => st.openDialog(close => <ImportResultsDialog onClose={close} runId={r.id} />)}>Import Results From Excel</button></li>
            </ul>
          </div>
          <h3 className="pd-tr-h3">Test Run Activities</h3>
          <ActivityStream match={match} size={5} />
          <h3 className="pd-tr-h3">Plan Scope</h3>
          {plan ? <div className="pd-tr-scope">This Test Run is planned in <button type="button" className="pd-tr-a" onClick={() => nav({ view: 'plan', id: plan.id })}><PlanIcon release={plan.template === 'release'} />{plan.name} ({plan.due.slice(0, 10)})</button>.</div> : <div className="pd-tr-scope">This Test Run is not assigned to any Releases or Iterations.</div>}
        </aside>
      </div>
    </div>
  </>
}

function RunActionsDialog({ r, onClose }: { r: TestRun; onClose: () => void }) {
  const st = useStore()
  const reset = () => { st.act(d => { d.runs[r.id].records = d.runs[r.id].records.map(x => ({ tc: x.tc, result: 'notrun' })); d.runs[r.id].status = 'open' }, 'All Test Records of ' + r.id + ' were reset'); onClose() }
  return <Dialog title="Test Run Actions" onClose={onClose} width={420} footer={<Btn onClick={onClose}>Close</Btn>}>
    <div className="pd-tr-actlist">
      <button type="button" onClick={() => { onClose(); st.nav({ view: 'testrun', id: r.id, sub: 'execution:waiting' }) }}><img src={C('trx_start.png')} alt="" />Execute Test</button>
      <button type="button" onClick={() => { onClose(); st.nav({ view: 'testrun', id: r.id, sub: 'properties' }) }}><img src={img('wiki/skins/sidecar/testRunProperties.png')} alt="" />Properties</button>
      <button type="button" onClick={() => { onClose(); st.openDialog(close => <ImportResultsDialog onClose={close} runId={r.id} />) }}><img src={ACT('openInNewTable.png')} alt="" />Import Results</button>
      <button type="button" disabled={!st.canEdit} onClick={reset}><img src={C('trx_retest.png')} alt="" />Reset Test Records</button>
    </div>
  </Dialog>
}

// =============================================================================================== execution view
type Filter = 'waiting' | 'executed' | 'passed' | 'failed' | 'blocked' | 'all'
interface Exec { tc: string; steps: StepResult[]; verdict: '' | 'passed' | 'failed' | 'blocked'; comment: string; t0: number }
interface Row { key: string; kind: 'h' | 'tc'; num: string; id: string; title: string; level: number; tc?: string }

function SegBtns({ value, onChange }: { value: string; onChange: (v: 'passed' | 'failed' | 'blocked') => void }) {
  return <span className="pd-trx-seg">{(['passed', 'failed', 'blocked'] as const).map(v => <button type="button" key={v} className={v + (value === v ? ' on' : '')} onClick={() => onChange(v)}><img src={resIcon(v)} alt="" />{RES_NAME[v]}</button>)}</span>
}
function Verdict({ v }: { v: string }) {
  return <span className={'pd-trx-pill ' + v}><img src={resIcon(v)} alt="" />{RES_NAME[v]}</span>
}

function RunExecution({ id, filter0 }: { id: string; filter0?: Filter }) {
  const st = useStore()
  const { db, items, nav, canEdit } = st
  const r = db.runs[id]
  const [filter, setFilter] = useState<Filter>(filter0 || 'waiting')
  const [q, setQ] = useState('')
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [sel, setSel] = useState<string>('')
  const [ex, setEx] = useState<Exec | null>(null)
  const [, tick] = useState(0)
  useEffect(() => { if (!ex) return; const t = window.setInterval(() => tick(n => n + 1), 1000); return () => window.clearInterval(t) }, [ex])
  const doc = r ? runDoc(r, db.docs) : undefined
  const recOf = (tc: string) => r?.records.find(x => x.tc === tc)
  const passes = (x?: TestRecord) => !!x && (filter === 'all' ? true : filter === 'waiting' ? x.result === 'notrun' : filter === 'executed' ? x.result !== 'notrun' : x.result === filter)
  const rows: Row[] = useMemo(() => {
    if (!r) return []
    const ok = (tc: string) => { const x = r.records.find(y => y.tc === tc); const w = items[tc]; return passes(x) && (!q || (tc + ' ' + (w?.title || '')).toLowerCase().includes(q.toLowerCase())) }
    if (!doc) return r.records.filter(x => ok(x.tc)).map(x => ({ key: x.tc, kind: 'tc' as const, num: '', id: x.tc, title: items[x.tc]?.title || '', level: 0, tc: x.tc }))
    const nums = outline(doc.blocks)
    const out: Row[] = [{ key: 'root', kind: 'h', num: '', id: '', title: doc.title, level: 0 }]
    const stack: Row[] = []
    const emitted = new Set<string>()
    for (const b of doc.blocks) {
      if (b.kind === 'h') { while (stack.length && stack[stack.length - 1].level >= b.level) stack.pop(); stack.push({ key: b.id, kind: 'h', num: nums[b.id] || '', id: '', title: b.text, level: b.level }) }
      else if (b.kind === 'wi' && r.records.some(x => x.tc === b.wi) && ok(b.wi)) {
        stack.forEach(h => { if (!emitted.has(h.key)) { emitted.add(h.key); out.push(h) } })
        out.push({ key: b.wi, kind: 'tc', num: nums[b.id] || '', id: b.wi, title: items[b.wi]?.title || '', level: (stack[stack.length - 1]?.level || 0) + 1, tc: b.wi })
      }
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r, doc, items, filter, q])
  if (!r) return null
  const c = runCounts(r)
  // hide rows below collapsed headings
  const visible: Row[] = []
  let hideBelow = 99
  for (const row of rows) {
    const lvl = row.key === 'root' ? 0 : row.level
    if (lvl > hideBelow) continue
    hideBelow = 99
    visible.push(row)
    if (row.kind === 'h' && collapsed[row.key]) hideBelow = lvl
  }
  const selRow = rows.find(x => x.key === sel) || rows[0]
  const order = r.records.map(x => x.tc)
  const waitingAfter = (tc: string) => { const i = order.indexOf(tc); return [...order.slice(i + 1), ...order.slice(0, i)].find(t => recOf(t)?.result === 'notrun') }
  const start = (tc: string, prev?: TestRecord) => {
    const w = items[tc]; const n = w?.steps?.length || 1
    setSel(tc)
    setEx({ tc, steps: Array.from({ length: n }, (_, i) => prev?.steps?.[i] ? { ...prev.steps[i] } : { verdict: '', actual: '' }), verdict: prev && prev.result !== 'notrun' ? prev.result : '', comment: prev?.comment || '', t0: Date.now() })
  }
  const next = () => { const i = rows.findIndex(x => x.key === (selRow?.key || '')); const nx = rows.slice(i + 1).find(x => x.kind === 'tc') || rows.find(x => x.kind === 'tc'); if (nx) { setSel(nx.key); setEx(null) } }
  const step = (d: number) => { const i = rows.findIndex(x => x.key === (selRow?.key || '')); const nx = rows[i + d]; if (nx) { setSel(nx.key); setEx(null) } }
  const save = () => {
    if (!ex) return
    if (!ex.verdict) { st.toast('Test execution paused – the progress of ' + ex.tc + ' is kept until you continue', 'info'); return }
    const e = ex
    st.openDialog(close => <SignDialog onClose={close} onSigned={() => {
      close()
      const w = items[e.tc]
      const dur = Math.max(1, Math.round((Date.now() - e.t0) / 1000))
      let defId = ''
      st.act(d => {
        const prev = d.runs[id].records.find(x => x.tc === e.tc)
        let def = prev?.defect
        if (e.verdict === 'failed' && !def && w) {
          def = ops.createItem(d, d.me, r.project, { type: 'issue', title: 'Failed: ' + w.title, description: `Test Case <b>${w.id}</b> failed in Test Run <b>${r.id} - ${r.title}</b>.<br/>${e.steps.map((s, i) => s.verdict === 'failed' ? `Step ${i + 1}: ${s.actual || 'failed'}` : '').filter(Boolean).join('<br/>')}`, severity: 'normal', assignee: [] })
          ops.addLink(d, d.me, def, 'triggered_by', w.id)
          defId = def
        }
        ops.recordResult(d, d.me, id, { tc: e.tc, result: e.verdict as TestRecord['result'], by: d.me, date: ops.nowIso(), comment: e.comment, steps: e.steps, defect: def, signed: true, duration: dur })
      }, `${e.tc}: ${RES_NAME[e.verdict]}${defId ? ' – defect ' + defId + ' created' : ''}`)
      const nx = waitingAfter(e.tc)
      if (nx && (filter === 'waiting' || filter === 'all')) start(nx); else { setEx(null); setSel(e.tc) }
    }} />)
  }
  const head = (f: Filter, n: number, label: string, color: string) => <button type="button" className={'pd-trx-cnt' + (filter === f ? ' on' : '')} onClick={() => { setFilter(f); setEx(null) }}><b style={{ color }}>{n}</b><span style={{ color }}>{label}</span></button>
  const selRec = selRow?.tc ? recOf(selRow.tc) : undefined
  const executing = !!ex && ex.tc === selRow?.tc
  const w = selRow?.tc ? items[selRow.tc] : undefined
  return <div className="pd-trx">
    <div className="pd-trx-head">
      <button type="button" className="pd-trx-up" title="Back to Test Run" onClick={() => nav({ view: 'testrun', id })}><img src={img('ria/images/arrow_up.gif')} alt="" /></button>
      <button type="button" className="pd-trx-title" onClick={() => nav({ view: 'testrun', id })}><img src={runIcon(r.status)} alt="" />{r.id} - {r.title} ({r.template})</button>
      <span className="pd-flex" />
      {head('waiting', c.notrun, 'Waiting', COL.waiting)}
      {head('executed', c.passed + c.failed + c.blocked, 'Executed', '#7E7E7E')}
      <span className="pd-trx-pf">
        <button type="button" className={filter === 'passed' ? 'on' : ''} onClick={() => setFilter('passed')} style={{ color: COL.passed }}><b>{c.passed}</b> Passed</button>
        <button type="button" className={filter === 'failed' ? 'on' : ''} onClick={() => setFilter('failed')} style={{ color: COL.failed }}><b>{c.failed}</b> Failed</button>
      </span>
      <span className="pd-trx-pf"><button type="button" className={filter === 'blocked' ? 'on' : ''} onClick={() => setFilter('blocked')} style={{ color: COL.blocked }}><b>{c.blocked}</b> Blocked</button></span>
      <PTool icon={ACT('openInNewTable.png')} title="Open in Work Items table" onClick={() => nav({ view: 'workitems', q: 'id:(' + r.records.map(x => x.tc).join(' ') + ')' })} />
      <PTool icon={ACT('refreshBtn.png')} arrow title="Refresh" onClick={() => st.toast('Refreshed', 'info')} />
    </div>
    <div className="pd-trx-q">
      <div className="pd-qbox pd-lq">
        <button type="button" className="pd-qbox-add" title="Add criterion"><img src={img('ria/images/bubble_panel/addBubble.png')} alt="Add criterion" /></button>
        <input className="pd-qbox-text" value={q} onChange={e => setQ(e.target.value)} aria-label="Query" />
        <img className="pd-trx-qm" src={img('ria/images/bubble_panel/savedQueriesMenu.png')} alt="" />
      </div>
      <button type="button" className="pd-qbox-go" title="Search"><img src={img('ria/images/searchButtonIcon.png')} alt="Search" /></button>
      <div className="pd-found"><span>{rows.length} found</span></div>
    </div>
    <div className="pd-split">
      <div className="pd-split-a pd-trx-tbl" style={{ height: '36%' }}>
        <table className="pd-ptable pd-trx-t"><thead><tr><th style={{ width: 150 }}>Outline Number</th><th style={{ width: 150 }}>ID</th><th style={{ width: 455 }}>Title</th><th style={{ width: 150 }}>Iteration</th><th style={{ width: 150 }}>Test Result</th><th style={{ width: 200 }}>Executed by</th><th style={{ width: 130 }}>Executed</th><th style={{ width: 90 }}>Duration</th><th style={{ width: 130 }}>Defects</th><th /></tr></thead>
          <tbody>{visible.map(row => { const x = row.tc ? recOf(row.tc) : undefined; const done = x && x.result !== 'notrun'; return <tr key={row.key} className={(selRow?.key === row.key ? 'sel' : '')} onClick={() => { setSel(row.key); if (!ex || ex.tc !== row.key) setEx(null) }}>
            <td><span className="pd-trx-on" style={{ paddingLeft: row.key === 'root' ? 0 : row.kind === 'h' ? row.level * 16 : row.level * 16 + 10 }}>
              {row.kind === 'h' ? <><button type="button" className={'pd-trx-tw' + (collapsed[row.key] ? ' c' : '')} onClick={e => { e.stopPropagation(); setCollapsed(o => ({ ...o, [row.key]: !o[row.key] })) }} aria-label="Expand or collapse" /><img src={img('ria/images/enums/type_heading.png')} alt="" /></> : <img src={runIcon('open')} alt="" />}{row.num}</span></td>
            <td>{row.kind === 'h' ? <span className="pd-trx-id"><img src={img('ria/images/enums/type_heading.png')} alt="" />{row.key === 'root' ? doc?.id.toUpperCase() : ''}</span> : <span className="pd-trx-id"><img src={typeIcon(items[row.id]?.type || 'testcase')} alt="" />{row.id}</span>}</td>
            <td>{row.title}</td><td />
            <td className={done ? 'pd-trx-res ' + x!.result : ''}>{done && <span className="pd-trx-r"><img src={resIcon(x!.result)} alt="" />{RES_NAME[x!.result]}</span>}</td>
            <td>{done && x!.by && <span className="pd-trx-by">{x!.signed && <img src={C('seal.png')} alt="" />}{st.user(x!.by).name}</span>}</td>
            <td>{done ? stamp(x!.date) : ''}</td><td>{done && x!.duration ? x!.duration.toFixed(3) + ' s' : ''}</td>
            <td>{x?.defect ? <span className="pd-trx-id"><img src={typeIcon('issue')} alt="" />{x.defect}</span> : ''}</td><td />
          </tr> })}</tbody></table>
      </div>
      <div className="pd-splitter" />
      <div className="pd-split-b pd-trx-low">
        <div className="pd-tbar pd-trx-lbar">
          <PTool icon={C('hamburgericon.png')} title="Menu" onClick={() => nav({ view: 'testrun', id })} />
          <PSep />
          {executing ? <>
            <PTool icon={ex!.verdict ? resIcon(ex!.verdict) : C('trx_pause.png')} label={(ex!.verdict ? 'Save as ' + RES_NAME[ex!.verdict] : 'Save as Paused') + ' (' + mmss((Date.now() - ex!.t0) / 1000) + ')'} title={ex!.verdict ? 'Saves the Test Record' : 'Pauses test execution and saves the current progress'} onClick={save} />
            <PTool label="Cancel" onClick={() => setEx(null)} />
          </> : <>
            <PTool label="Next" onClick={next} />
            {selRow?.kind === 'tc' && (!selRec || selRec.result === 'notrun') && <PTool icon={C('trx_start.png')} label="Start" disabled={!canEdit} onClick={() => start(selRow.tc!)} />}
            {selRow?.kind === 'tc' && selRec && selRec.result !== 'notrun' && <PTool icon={ACT('edit.gif')} label="Correct" arrow disabled={!canEdit} onClick={() => start(selRow.tc!, selRec)} />}
          </>}
          <span className="pd-flex" />
          <PTool icon={C('arrow_left.gif')} title="Previous Item" onClick={() => step(-1)} />
          <PTool icon={C('arrow_right.gif')} title="Next Item" onClick={() => step(1)} />
          <PTool icon={ACT('refreshBtn.png')} arrow title="Refresh" onClick={() => st.toast('Refreshed', 'info')} />
        </div>
        <div className="pd-trx-body">
          {!selRow && <div className="pd-trx-info"><img src={img('ria/images/portlet/info.png')} alt="" />No Test Cases match the current filter.</div>}
          {selRow?.kind === 'h' && <>
            <div className="pd-trx-info"><img src={img('ria/images/portlet/info.png')} alt="" />Headings are not executable in a Test Run. Please use Next to navigate to the next executable Test Case.</div>
            <div className="pd-trx-tt h"><img src={img('ria/images/enums/type_heading.png')} alt="" /><b>{selRow.key === 'root' ? doc?.id.toUpperCase() : selRow.num}</b> - <span>{selRow.title}</span></div>
          </>}
          {selRow?.kind === 'tc' && w && <TcPane w={w} rec={selRec} ex={executing ? ex : null} setEx={setEx} />}
        </div>
      </div>
    </div>
  </div>
}

function TcPane({ w, rec, ex, setEx }: { w: WorkItem; rec?: TestRecord; ex: Exec | null; setEx: (fn: (e: Exec | null) => Exec | null) => void }) {
  const st = useStore()
  const done = !!rec && rec.result !== 'notrun' && !ex
  const steps = w.steps?.length ? w.steps : [{ step: 'Execute the test case.', expected: 'Expected behaviour observed.' }]
  const setStep = (i: number, p: Partial<StepResult>) => setEx(e => e ? { ...e, steps: e.steps.map((s, j) => (j === i ? { ...s, ...p } : s)) } : e)
  const v = ex ? ex.verdict : done ? rec!.result : ''
  return <>
    <div className="pd-trx-tt"><img src={typeIcon(w.type)} alt="" /><button type="button" onClick={() => st.nav({ view: 'workitem', id: w.id })}>{w.id} - {w.title}</button></div>
    {done && <><div className={'pd-trx-vbar ' + rec!.result}><img src={resIcon(rec!.result)} alt="" />Test Case Verdict: {RES_NAME[rec!.result]}</div>
      <div className="pd-trx-by2">Executed by: {rec!.signed && <img src={C('seal.png')} alt="" />}<span>{st.user(rec!.by).name}</span> on {stamp(rec!.date)}</div></>}
    <div className="pd-trx-sec"><img src={img('ria/images/fields/description.png')} alt="" />Description</div>
    <div className="pd-trx-desc" dangerouslySetInnerHTML={{ __html: w.description }} />
    <div className="pd-trx-sec"><img src={img('ria/images/fields/generic.png')} alt="" />Test Steps</div>
    {steps.map((s, i) => { const sv = ex ? ex.steps[i]?.verdict : rec?.steps?.[i]?.verdict || (done ? rec!.result : ''); return <div key={i} className={'pd-trx-step ' + (sv || '')}>
      <div className="pd-trx-sn"><span>{i + 1}</span><i /></div>
      <div className="pd-trx-kv"><label>Step:</label><div>{i + 1}</div><label>Step Description:</label><div>{s.step}</div><label>Expected Result:</label><div>{s.expected}</div>
        {ex && <><label>Actual Result:</label><div><PolarionRte small html={ex.steps[i]?.actual || ''} minHeight={34} onChange={h => setStep(i, { actual: h })} /><div className="pd-trx-att"><button type="button" onClick={() => st.toast('Attachments are not stored in this demo', 'info')}><img src={C('addAttachmentIcon.png')} alt="" />Add Attachment</button><span>Recent ▾</span></div></div></>}
        {!ex && done && rec?.steps?.[i]?.actual && <><label>Actual Result:</label><div dangerouslySetInnerHTML={{ __html: rec.steps[i].actual }} /></>}
        {(ex || (done && sv)) && <><label>Step Verdict:</label><div>{ex ? <SegBtns value={ex.steps[i]?.verdict || ''} onChange={x => setStep(i, { verdict: x })} /> : <Verdict v={sv} />}</div></>}
      </div>
    </div> })}
    {(ex || done) && <div className={'pd-trx-final ' + (v || '')}><div className="pd-trx-kv">
      <label>Duration:</label><div><span className="pd-trx-dur">{ex ? mmss((Date.now() - ex.t0) / 1000) : mmss(rec!.duration || 0)}</span></div>
      {done && rec!.defect && <><label>Linked Defect:</label><div><ItemRef id={rec!.defect} /></div></>}
      {ex ? <><label>Comment:</label><div><PolarionRte small html={ex.comment} minHeight={34} onChange={h => setEx(e => e ? { ...e, comment: h } : e)} /><div className="pd-trx-att"><button type="button" onClick={() => st.toast('Attachments are not stored in this demo', 'info')}><img src={C('addAttachmentIcon.png')} alt="" />Add Attachment</button><span>Recent ▾</span></div></div></>
        : rec!.comment ? <><label>Comment:</label><div dangerouslySetInnerHTML={{ __html: rec!.comment }} /></> : null}
      <label>Verdict:</label><div>{ex ? <SegBtns value={ex.verdict} onChange={x => setEx(e => e ? { ...e, verdict: x } : e)} /> : <Verdict v={rec!.result} />}</div>
    </div></div>}
  </>
}

/** "Sign with Electronic Signature" (2612): username → Next → password → Sign. Nothing is sent anywhere. */
function SignDialog({ onClose, onSigned }: { onClose: () => void; onSigned: () => void }) {
  const st = useStore()
  const [user, setUser] = useState('')
  const [stage, setStage] = useState<1 | 2>(1)
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const nextStep = () => { if (!user.trim()) { setErr('Enter your user name.'); return } setErr(''); setStage(2) }
  const sign = () => { if (!pw) { setErr('Enter your password.'); return } onSigned() }
  return <Dialog title="Sign with Electronic Signature" onClose={onClose} width={500} footer={<>{stage === 1 ? <Btn kind="primary" onClick={nextStep}>Next</Btn> : <Btn kind="primary" onClick={sign}>Sign</Btn>}<Btn onClick={onClose}>Cancel</Btn></>}>
    <p className="pd-sign-txt">I understand that by entering my username and password, I signify that I have reviewed and approved the current state of the entire content of this Document, Test Run, Work Item, or group of Work Items, and I agree that the electronic record shall serve in lieu of my handwritten signature.</p>
    <div className="pd-sign-grid">
      <label>Username:</label>{stage === 1 ? <input autoFocus value={user} onChange={e => setUser(e.target.value)} onKeyDown={e => e.key === 'Enter' && nextStep()} aria-label="Username" placeholder={st.me.id} /> : <span>{user}</span>}
      {stage === 2 && <><label>Password:</label><input autoFocus type="password" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === 'Enter' && sign()} aria-label="Password" /></>}
    </div>
    {err && <div className="pd-sign-err">{err}</div>}
    <div className="pd-sign-note">Demo: any password is accepted and nothing is transmitted.</div>
  </Dialog>
}

// =============================================================================================== properties form
function RunProperties({ id }: { id: string }) {
  const st = useStore()
  const { db, nav, canEdit } = st
  const r = db.runs[id]
  const [edit, setEdit] = useState(false)
  const [d, setD] = useState({ status: r?.status || 'open', build: r?.build || '', title: r?.title || '' })
  const [cfOpen, setCfOpen] = useState(true)
  if (!r) return null
  const doc = runDoc(r, db.docs)
  const plan = r.plan ? db.plans[r.plan] : undefined
  const save = () => { st.act(x => { const t = x.runs[id]; if (t.status !== d.status) ops.hist(x, { user: x.me, target: id, kind: 'workflow', text: `changed status of test run ${id} to ${runStatus(d.status).name}`, project: t.project }); t.status = d.status; t.build = d.build || undefined; t.title = d.title }, 'Test Run saved'); setEdit(false) }
  const F = (l: string, children: ReactNode, req?: boolean) => <><label>{req && <i>*</i>}{l}:</label><div>{children}</div></>
  return <div className="pd-trp">
    <div className="pd-tbar">
      <PTool label="<< Back" onClick={() => nav({ view: 'testrun', id })} />
      <PTool icon={ACT('edit.gif')} label="Edit" disabled={edit || !canEdit} onClick={() => { setD({ status: r.status, build: r.build || '', title: r.title }); setEdit(true) }} />
      <PTool icon={ACT('save.gif')} label="Save" disabled={!edit} onClick={save} />
      <PTool icon={ACT('cancel.gif')} label="Cancel" disabled={!edit} onClick={() => setEdit(false)} />
      <span className="pd-flex" />
      <PTool icon={C('history.png')} title="Show History" onClick={() => st.toast(db.history.filter(h => h.target === id).length + ' revisions of ' + id, 'info')} />
      <PTool icon={C('prev_wi.gif')} title="Previous" disabled />
      <PTool icon={C('next_wi.gif')} title="Next" disabled />
    </div>
    <div className="pd-trp-body">
      <h1 className="pd-tr-h1 pd-trp-h1">{r.id}{edit ? <> - <input className="pd-trp-tin" value={d.title} onChange={e => setD({ ...d, title: e.target.value })} aria-label="Title" /></> : ' - ' + r.title}</h1>
      <div className="pd-trp-grid">
        <div className="pd-trp-kv">
          {F('Author', <><b>{st.user(r.author).name}</b></>)}
          {F('Project', <><b>{st.project.name}</b></>)}
          {F('Type', <><b className="pd-tr-st"><img src={E('testrun_type_manual.png')} alt="" />{r.type === 'manual' ? 'Manual' : 'Automated'}</b></>, true)}
          {F('Template', <><button type="button" className="pd-tr-a b">{r.template}</button></>)}
          {F('Select Test Cases', <><b>{doc ? 'From LiveDoc on Execute' : r.query ? 'By Query on Create' : 'Manually'}</b></>, true)}
          {doc && F('Document', <><button type="button" className="pd-tr-a b" onClick={() => nav({ view: 'doc', id: doc.id })}><img src={img('icons/default/enums/document_specification.png')} alt="" />{doc.space} / {doc.title}</button></>, true)}
          {F('Query', <><b>{r.query || ('type:' + Array.from(new Set(r.records.map(x => db.items[x.tc]?.type).filter(Boolean))).join(' ') + ' AND status:active')}</b></>)}
          {F('Use Report From Template', <><b>yes</b></>)}
        </div>
        <div className="pd-trp-kv">
          {F('Status', <>{edit ? <select value={d.status} onChange={e => setD({ ...d, status: e.target.value })} aria-label="Status">{TESTRUN_STATUS.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select> : <span className="pd-trp-sel"><img src={runIcon(r.status)} alt="" /><b>{runStatus(r.status).name}</b><i /></span>}</>, true)}
          {F('Group ID', <>{edit ? <input value={d.build} onChange={e => setD({ ...d, build: e.target.value })} aria-label="Group ID" /> : <b>{r.build || '- - enter build id - -'}</b>}</>)}
          {F('Summary Defect', <><span /></>)}
          {F('Finished On', <><b>{finishedOn(r)}</b></>)}
          {F('Keep In History', <><span /></>)}
        </div>
      </div>
      <div className="pd-trp-sec" onClick={() => setCfOpen(!cfOpen)}><b>Custom Fields</b><i className={cfOpen ? 'up' : 'dn'} /></div>
      {cfOpen && <div className="pd-trp-kv pd-trp-cf">
        {F('Platform', <><span>{r.params['Vehicle Variant'] || r.params.Platform || ''}</span></>)}
        {F('Environment Description', <><span>{Object.entries(r.params).map(([k, v]) => k + ': ' + v).join(', ')}</span></>)}
        {F('Description', <><b><i>Click "Properties" and provide a short description of the software being tested and the test design itself.</i></b></>)}
        {F('Goal', <><b><i>Describe the hi-level goals of this test and pass/fail criteria.<br /><br />By default the {r.template} is configured to execute all the active test cases from {doc ? doc.space + '/' + doc.title : 'the test specification'} document. You can modify the test planning by adjusting "Select Test Cases" property of a test run template.</i></b></>)}
        {F('Plan Scope', <><span>{plan ? plan.name : ''}</span></>)}
      </div>}
      <div className="pd-trp-sec"><img src={img('ria/images/fields/testRunParameters.png')} alt="" /><b>Test Parameters</b><img className="ed" src={ACT('edit.gif')} alt="" /></div>
      {Object.keys(r.params).length > 0 && <table className="pd-trp-par"><tbody>{Object.entries(r.params).map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}</tbody></table>}
      <div className="pd-trp-sec"><I n="comment" s={20} /><b>Comments</b></div>
      <div className="pd-trp-cbar"><button type="button" onClick={() => st.toast('Comments on Test Runs: use the Work Item comments in this demo', 'info')}><img src={ACT('create_link.gif')} alt="" />Create Comment</button><button type="button">Collapse All</button><button type="button">Expand All</button><span>View:</span><select aria-label="View" defaultValue="Tree"><option>Tree</option><option>Flat</option></select><label><input type="checkbox" />Show resolved comments</label></div>
      <div className="pd-trp-sec"><I n="attach" s={20} /><b>Attachments</b><img className="ed" src={ACT('edit.gif')} alt="" /></div>
    </div>
  </div>
}

// =============================================================================================== create / import
export function CreateRunDialog({ onClose, plan: plan0 }: { onClose: () => void; plan?: string }) {
  const st = useStore()
  const { db, project } = st
  const [title, setTitle] = useState('System Regression – Build 1.0.0-rc4')
  const [tpl, setTpl] = useState('Manual System Test')
  const [src, setSrc] = useState<'query' | 'doc' | 'manual'>('doc')
  const [query, setQuery] = useState('type:systemtestcase AND NOT status:draft')
  const [doc, setDoc] = useState('sts')
  const [plan, setPlan] = useState(plan0 || 'sprint-25')
  const [variant, setVariant] = useState('Sedan')
  const [market, setMarket] = useState('EU')
  const all = Object.values(db.items).filter(w => w.project === project.id && isTest(w.type))
  const tcs = src === 'query' ? runQuery(all, query, { links: db.links, items: db.items, docOf: () => undefined }) : src === 'doc' ? (db.docs[doc]?.blocks.filter(b => b.kind === 'wi').map(b => db.items[(b as { wi: string }).wi]).filter(w => w && isTest(w.type)) || []) : all.slice(0, 3)
  const create = () => {
    let id = ''
    st.act(d => { id = ops.createRun(d, d.me, project.id, { title, template: tpl, type: tpl.startsWith('Automated') ? 'automated' : 'manual', plan, params: { 'Vehicle Variant': variant, Market: market }, query: src === 'query' ? query : undefined, doc: src === 'doc' ? doc : undefined, records: tcs.map(w => ({ tc: w.id, result: 'notrun' as const })) }) }, `Test Run created with ${tcs.length} test cases`)
    onClose(); if (id) st.nav({ view: 'testrun', id })
  }
  return <Dialog title="Create Test Run" onClose={onClose} width={640} footer={<><Btn kind="primary" disabled={!title.trim() || !tcs.length} onClick={create}>Create</Btn><Btn onClick={onClose}>Cancel</Btn></>}>
    <div className="pd-grid2">
      <Field label="Title" wide><input value={title} onChange={e => setTitle(e.target.value)} /></Field>
      <Field label="Template"><select value={tpl} onChange={e => setTpl(e.target.value)}><option>Manual System Test</option><option>Regression</option><option>Automated SIL (Jenkins)</option></select></Field>
      <Field label="Planned In"><select value={plan} onChange={e => setPlan(e.target.value)}>{Object.values(db.plans).filter(p => p.project === project.id).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
      <Field label="Vehicle Variant (parameter)"><select value={variant} onChange={e => setVariant(e.target.value)}><option>Sedan</option><option>SUV</option><option>Wagon</option></select></Field>
      <Field label="Market (parameter)"><select value={market} onChange={e => setMarket(e.target.value)}><option>EU</option><option>US</option><option>KR</option></select></Field>
      <Field label="Select Test Cases" wide><div className="pd-radio">
        <label><input type="radio" checked={src === 'doc'} onChange={() => setSrc('doc')} />From LiveDoc on Execute <select value={doc} disabled={src !== 'doc'} onChange={e => setDoc(e.target.value)}>{Object.values(db.docs).filter(d => d.project === project.id && d.docType === 'testspec').map(d => <option key={d.id} value={d.id}>{d.space} / {d.title}</option>)}</select></label>
        <label><input type="radio" checked={src === 'query'} onChange={() => setSrc('query')} />By Query on Create <input className="pd-in" value={query} disabled={src !== 'query'} onChange={e => setQuery(e.target.value)} /></label>
        <label><input type="radio" checked={src === 'manual'} onChange={() => setSrc('manual')} />Manually</label>
      </div></Field>
    </div>
    <div className="pd-muted pd-small">{tcs.length} test cases: {tcs.slice(0, 8).map(w => w.id).join(', ')}{tcs.length > 8 ? '…' : ''}</div>
  </Dialog>
}

function ImportResultsDialog({ onClose, runId }: { onClose: () => void; runId?: string }) {
  const st = useStore()
  const target = runId || 'DP-SIL-1208'
  const r = st.db.runs[target]
  return <Dialog title="Import Results From Excel" onClose={onClose} width={560} footer={<><Btn kind="primary" onClick={() => { st.act(d => { const t = d.runs[target]; t.records.forEach(x => { if (x.result === 'notrun') ops.recordResult(d, d.me, target, { ...x, result: 'passed', by: d.me, date: ops.nowIso(), comment: 'Imported from ' + target + '.xlsx', duration: 12 }) }) }, 'Test results imported'); onClose(); st.nav({ view: 'testrun', id: target }) }}>Import</Btn><Btn onClick={onClose}>Cancel</Btn></>}>
    <Field label="File"><span className="pd-file"><I n="attach" />{target}.xlsx <span className="pd-muted">(exported with "Export Tests To Excel", {r?.records.length || 0} Test Cases)</span></span></Field>
    <Field label="Target Test Run"><span>{target}{r ? ' - ' + r.title : ''}</span></Field>
    <p className="pd-muted">Waiting Test Cases are set to the verdict entered in the "Test Result" column of the round-trip Excel file.</p>
  </Dialog>
}

/** Font Awesome "chart-column" icon used by Polarion 2612 for Plans (orange = Iteration, teal = Release). */
export function PlanIcon({ release, size = 16 }: { release?: boolean; size?: number }) {
  const c = release ? '#16A085' : '#E67E22'
  return <svg className="pd-planic" width={size} height={size} viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 1v12.5H15" fill="none" stroke={c} strokeWidth="1.8" /><rect x="4" y="7" width="2" height="5" fill={c} /><rect x="7.5" y="3" width="2" height="9" fill={c} /><rect x="11" y="5.5" width="2" height="6.5" fill={c} /></svg>
}
