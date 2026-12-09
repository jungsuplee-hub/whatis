import { useState } from 'react'
import { useStore } from './store'
import { RESULTS, TESTRUN_STATUS, fmtDate, fmtDateTime, isTest, resultOpt, runQuery, type StepResult, type TestRecord, type TestRun } from './model'
import * as ops from './ops'
import { Btn, Dialog, Donut, EnumLabel, Field, I, Legend, ListBar, Menu, PTool, Status, Tabs, TypeIcon, UserTag, download } from './ui'
import { img } from './assets'
import { ItemRef } from './WorkItemForm'

const runStatus = (s: string) => TESTRUN_STATUS.find(x => x.id === s) || TESTRUN_STATUS[0]
export const runCounts = (r: TestRun) => ({ passed: r.records.filter(x => x.result === 'passed').length, failed: r.records.filter(x => x.result === 'failed').length, blocked: r.records.filter(x => x.result === 'blocked').length, notrun: r.records.filter(x => x.result === 'notrun').length })
export const runParts = (r: TestRun) => { const c = runCounts(r); return RESULTS.map(o => ({ v: c[o.id as keyof typeof c], c: o.color, label: o.name })) }

export function TestRunsView() {
  const st = useStore()
  const { db, project, nav, canEdit } = st
  const [q, setQ] = useState('')
  const [sel, setSel] = useState('')
  const [asc, setAsc] = useState(false)
  const runs = Object.values(db.runs).filter(r => r.project === project.id && (!q || (r.id + ' ' + r.title + ' ' + r.status + ' ' + r.template).toLowerCase().includes(q.toLowerCase()))).sort((a, b) => (asc ? 1 : -1) * a.created.localeCompare(b.created))
  const finished = (r: TestRun) => !['open', 'inProgress', 'reopened'].includes(r.status)
  const fin = (r: TestRun) => { const ds = r.records.map(x => x.date || '').filter(Boolean).sort(); return finished(r) && ds.length ? ds[ds.length - 1].slice(0, 16).replace('T', ' ') : '' }
  return <div className="pd-lview">
    <ListBar newIcon={img('ria/images/topicIconsSmall/testruns.png')} canNew={canEdit} onNew={() => st.openDialog(close => <CreateRunDialog onClose={close} />)} q={q} setQ={setQ} count={runs.length}
      right={<PTool label="Manage Templates" onClick={() => st.toast('Test Run templates: ' + Array.from(new Set(Object.values(db.runs).map(r => r.template))).join(', '), 'info')} />} />
    <div className="pd-split">
      <div className="pd-split-a" style={{ height: sel ? '46%' : '100%' }}>
        <table className="pd-ptable pd-lt"><thead><tr><th className="cb"><input type="checkbox" aria-label="Select all" /></th><th style={{ width: 120 }}>Status</th><th style={{ width: 200 }}>ID</th><th>Title</th><th style={{ width: 90 }}>Type</th><th style={{ width: 150 }}>Group ID</th><th style={{ width: 120 }}>Author</th><th style={{ width: 120 }} className="sortable" onClick={() => setAsc(!asc)}>Created<img className="pd-sorti" src={img('ria/images/treetable/' + (asc ? 'ascending.gif' : 'descending.gif'))} alt="" /></th><th style={{ width: 130 }}>Finished On</th></tr></thead>
          <tbody>{runs.map(r => <tr key={r.id} className={sel === r.id ? 'sel' : ''} onClick={() => setSel(r.id)} onDoubleClick={() => nav({ view: 'testrun', id: r.id })}>
            <td className="cb"><input type="checkbox" aria-label={'Select ' + r.id} onClick={e => e.stopPropagation()} /></td>
            <td><EnumLabel o={runStatus(r.status)} /></td>
            <td><button type="button" className="pd-lt-link" onClick={e => { e.stopPropagation(); nav({ view: 'testrun', id: r.id }) }}><img className="w" src={img('ria/images/topicIconsSmall/testruns.png')} alt="" />{r.id}</button></td>
            <td>{r.title}</td><td>{r.type === 'manual' ? 'Manual' : 'Automated'}</td><td>{r.plan || r.template}</td><td>{st.user(r.author).name}</td><td>{r.created.slice(0, 16).replace('T', ' ')}</td><td>{fin(r)}</td>
          </tr>)}</tbody></table>
      </div>
      {sel && db.runs[sel] && <><div className="pd-splitter" /><div className="pd-split-b"><TestRunView id={sel} /></div></>}
    </div>
  </div>
}

export function TestRunView({ id }: { id: string }) {
  const st = useStore()
  const { db, items, canEdit, act } = st
  const r = db.runs[id]
  const [filter, setFilter] = useState('all')
  if (!r) return <div className="pd-page"><div className="pd-empty"><b>Test Run {id} not found</b></div></div>
  const c = runCounts(r)
  const total = r.records.length
  const exec = (tc: string) => st.openDialog(close => <ExecuteDialog run={r} tc={tc} onClose={close} />)
  const next = r.records.find(x => x.result === 'notrun' || x.result === 'blocked')
  const statusActions = [
    { id: 'inProgress', label: 'Start', from: ['open', 'reopened'] }, { id: 'verifiedPassed', label: 'Verify (Passed)', from: ['passed'] }, { id: 'verifiedFailed', label: 'Verify (Failed)', from: ['failed'] },
    { id: 'reopened', label: 'Reopen', from: ['passed', 'failed', 'verifiedPassed', 'verifiedFailed'] }, { id: 'rejected', label: 'Reject', from: ['open', 'inProgress'] },
  ].filter(a => a.from.includes(r.status))
  const recs = r.records.filter(x => filter === 'all' || x.result === filter)
  return <div className="pd-page pd-run">
    <div className="pd-run-head">
      <div><div className="pd-muted pd-small">{r.id} · {r.type === 'manual' ? 'Manual' : 'Automated'} · Template: {r.template}</div><h1>{r.title}</h1></div>
      <span className="pd-flex" />
      <Menu align="right" items={statusActions.length ? statusActions.map(a => ({ label: a.label + ' → ' + runStatus(a.id).name, disabled: !canEdit, onClick: () => act(d => { d.runs[id].status = a.id; ops.hist(d, { user: d.me, target: id, kind: 'workflow', text: `changed status of test run ${id} to ${runStatus(a.id).name}`, project: r.project }) }, 'Test Run: ' + a.label) })) : [{ label: 'No actions', disabled: true }]}
        trigger={(_o, t) => <button type="button" className="pd-wf-btn" onClick={t}><EnumLabel o={runStatus(r.status)} /><I n="down" s={12} /></button>} />
      {canEdit && r.type === 'manual' && next && <Btn kind="primary" icon="play" onClick={() => exec(next.tc)}>{c.notrun === total ? 'Execute Test' : 'Continue Execution'}</Btn>}
      <Menu align="right" width={240} items={[
        { label: 'Export results to Excel', icon: 'download', onClick: () => { download(r.id + '.csv', ['"Test Case","Title","Result","Executed by","Date","Comment","Defect"', ...r.records.map(x => [x.tc, items[x.tc]?.title || '', resultOpt(x.result).name, x.by || '', (x.date || '').slice(0, 10), x.comment || '', x.defect || ''].map(v => '"' + v.replace(/"/g, '""') + '"').join(','))].join('\n'), 'text/csv'); st.toast('Results exported') } },
        { label: 'Export for offline execution (Excel)', icon: 'download', onClick: () => { download(r.id + '_offline.csv', r.records.map(x => `"${x.tc}","${items[x.tc]?.title}",""`).join('\n'), 'text/csv'); st.toast('Offline execution sheet created') } },
        { label: 'Import results (JUnit / xUnit)…', icon: 'upload', disabled: !canEdit, onClick: () => st.openDialog(close => <ImportResultsDialog onClose={close} runId={r.id} />) },
        { label: 'Reset all results', icon: 'refresh', disabled: !canEdit, onClick: () => act(d => { d.runs[id].records = d.runs[id].records.map(x => ({ tc: x.tc, result: 'notrun' })); d.runs[id].status = 'open' }, 'Results reset') },
      ]} trigger={(_o, t) => <Btn kind="tool" icon="more" onClick={t} title="More" />} />
    </div>
    <div className="pd-run-top">
      <div className="pd-card pd-run-over"><div className="pd-card-h">Overview</div><div className="pd-row"><Donut data={runParts(r)} label={total ? Math.round(((c.passed + c.failed + c.blocked) / total) * 100) + '%' : '0%'} sub="executed" /><Legend data={runParts(r)} /></div></div>
      <div className="pd-card"><div className="pd-card-h">Properties</div><table className="pd-kv"><tbody>
        <tr><th>Status</th><td><EnumLabel o={runStatus(r.status)} /></td></tr><tr><th>Created</th><td>{fmtDateTime(r.created)} by <UserTag id={r.author} avatar={false} /></td></tr>
        <tr><th>Planned In</th><td>{r.plan ? <button type="button" className="pd-link" onClick={() => st.nav({ view: 'plan', id: r.plan })}>{db.plans[r.plan]?.name}</button> : '—'}</td></tr><tr><th>Build</th><td>{r.build || '—'}</td></tr>
        {Object.entries(r.params).map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}
        {r.query && <tr><th>Test Case query</th><td><code className="pd-code">{r.query}</code></td></tr>}
        <tr><th>E-signature</th><td>{r.type === 'manual' ? 'Required for test case execution (template setting)' : 'Not required'}</td></tr>
      </tbody></table></div>
      <div className="pd-card"><div className="pd-card-h">Defects</div>{r.records.filter(x => x.defect).length === 0 ? <div className="pd-muted">No defects reported.</div> : r.records.filter(x => x.defect).map(x => <div key={x.tc} className="pd-defrow"><ItemRef id={x.defect!} />{items[x.defect!] && <Status type="issue" s={items[x.defect!].status} />}</div>)}</div>
    </div>
    <div className="pd-row pd-pad-y"><Tabs small tabs={[{ id: 'all', label: 'All', count: total }, ...RESULTS.map(o => ({ id: o.id, label: o.name, count: c[o.id as keyof typeof c] }))]} value={filter} onChange={setFilter} /></div>
    <table className="pd-table">
      <thead><tr><th style={{ width: 120 }}>Test Case</th><th>Title</th><th style={{ width: 110 }}>Result</th><th style={{ width: 140 }}>Executed by</th><th style={{ width: 100 }}>Date</th><th style={{ width: 110 }}>Defect</th><th>Comment</th><th style={{ width: 100 }} /></tr></thead>
      <tbody>{recs.map(x => { const w = items[x.tc]; return <tr key={x.tc}>
        <td>{w ? <span className="pd-cell-id"><TypeIcon t={w.type} s={14} /><button type="button" className="pd-link" onClick={() => st.nav({ view: 'workitem', id: x.tc })}>{x.tc}</button></span> : x.tc}</td><td>{w?.title}</td>
        <td><span className={'pd-result ' + x.result}>{resultOpt(x.result).name}</span>{x.signed && <I n="sign" s={12} className="pd-signed" />}</td><td>{x.by ? <UserTag id={x.by} /> : ''}</td><td>{x.date ? fmtDate(x.date) : ''}</td>
        <td>{x.defect && <ItemRef id={x.defect} showTitle={false} />}</td><td className="pd-small">{x.comment}</td>
        <td>{canEdit && r.type === 'manual' && <Btn small icon="play" onClick={() => exec(x.tc)}>{x.result === 'notrun' ? 'Execute' : 'Re-run'}</Btn>}</td></tr> })}</tbody>
    </table>
  </div>
}

function ExecuteDialog({ run, tc, onClose }: { run: TestRun; tc: string; onClose: () => void }) {
  const st = useStore()
  const w = st.db.items[tc]
  const prev = run.records.find(x => x.tc === tc)
  const steps = w?.steps?.length ? w.steps : [{ step: 'Execute the test case.', expected: 'Expected behaviour observed.' }]
  const [res, setRes] = useState<StepResult[]>(steps.map((_, i) => prev?.steps?.[i] && prev.result !== 'notrun' ? { ...prev.steps[i] } : { verdict: '', actual: '' }))
  const [comment, setComment] = useState('')
  const [defect, setDefect] = useState(true)
  const [defTitle, setDefTitle] = useState(w ? `${w.title} failed in ${run.id}` : '')
  const [sign, setSign] = useState(false)
  const overall: TestRecord['result'] = res.some(r => r.verdict === 'failed') ? 'failed' : res.some(r => r.verdict === 'blocked') ? 'blocked' : res.every(r => r.verdict === 'passed') ? 'passed' : 'notrun'
  const needsSign = run.type === 'manual' && st.db.settings.esign
  const idx = run.records.findIndex(x => x.tc === tc)
  const nextTc = run.records.slice(idx + 1).find(x => x.result === 'notrun')?.tc
  const save = (goNext: boolean) => {
    st.act(d => {
      let defId: string | undefined = prev?.defect
      if (overall === 'failed' && defect && !defId) {
        defId = ops.createItem(d, d.me, run.project, { type: 'issue', title: defTitle, description: `Found during test run ${run.id} (${run.title}).<br/>Failed step(s): ${res.map((r, i) => r.verdict === 'failed' ? `#${i + 1} actual: ${r.actual || '—'}` : '').filter(Boolean).join('; ')}`, severity: 'major', assignee: [w?.assignee[0] || d.me] })
        ops.addLink(d, d.me, defId, 'triggered_by', tc)
        const verified = d.links.filter(l => l.from === tc && l.role === 'verifies').map(l => l.to)
        verified.forEach(v => { if (d.items[v] && ['systemrequirement', 'softwarerequirement'].includes(d.items[v].type)) ops.addLink(d, d.me, defId!, 'affects', v) })
      }
      ops.recordResult(d, d.me, run.id, { tc, result: overall, by: d.me, date: ops.nowIso(), comment, steps: res, defect: defId, signed: needsSign ? sign : undefined, duration: 10 })
    }, `${tc}: ${resultOpt(overall).name}${overall === 'failed' && defect && !prev?.defect ? ' – Issue created and linked' : ''}`)
    onClose()
    if (goNext && nextTc) window.setTimeout(() => st.openDialog(close => <ExecuteDialog run={st.db.runs[run.id] || run} tc={nextTc} onClose={close} />), 50)
  }
  if (!w) return null
  const ready = overall !== 'notrun' && (!needsSign || sign)
  return <Dialog title={`Execute Test – ${tc}`} icon="play" onClose={onClose} width={900} footer={<><span className="pd-flex pd-muted">Result: <span className={'pd-result ' + overall}>{resultOpt(overall).name}</span></span><Btn onClick={onClose}>Cancel</Btn><Btn disabled={!ready} onClick={() => save(false)}>Save</Btn><Btn kind="primary" disabled={!ready || !nextTc} onClick={() => save(true)}>Save &amp; Next</Btn></>}>
    <div className="pd-exec-head"><TypeIcon t={w.type} s={18} /><b>{w.title}</b><span className="pd-muted">· {run.title}</span>{Object.entries(run.params).map(([k, v]) => <span key={k} className="pd-tag">{k}: {v}</span>)}</div>
    <div className="pd-desc pd-small" dangerouslySetInnerHTML={{ __html: w.description }} />
    <table className="pd-exec">
      <thead><tr><th>#</th><th>Step</th><th>Expected Result</th><th>Actual Result</th><th style={{ width: 150 }}>Verdict</th></tr></thead>
      <tbody>{steps.map((s, i) => <tr key={i} className={res[i].verdict}>
        <td>{i + 1}</td><td>{s.step}</td><td>{s.expected}</td>
        <td><textarea rows={2} value={res[i].actual} placeholder="Observed result" onChange={e => setRes(rs => rs.map((r, j) => (j === i ? { ...r, actual: e.target.value } : r)))} /></td>
        <td><div className="pd-verdicts">{(['passed', 'failed', 'blocked'] as const).map(v => <button type="button" key={v} className={'pd-vd ' + v + (res[i].verdict === v ? ' on' : '')} title={v} onClick={() => setRes(rs => rs.map((r, j) => (j === i ? { ...r, verdict: v } : r)))}><I n={v === 'passed' ? 'check' : v === 'failed' ? 'x' : 'minus'} s={14} /></button>)}</div></td>
      </tr>)}</tbody>
    </table>
    <div className="pd-row pd-pad-y"><Btn small onClick={() => setRes(rs => rs.map(r => ({ ...r, verdict: 'passed' })))}>Mark all passed</Btn></div>
    <Field label="Comment" wide><textarea rows={2} value={comment} onChange={e => setComment(e.target.value)} placeholder="Test record comment" /></Field>
    {overall === 'failed' && !prev?.defect && <div className="pd-defect-box"><label className="pd-check"><input type="checkbox" checked={defect} onChange={e => setDefect(e.target.checked)} /><b>Create linked Issue</b> (link role “is triggered by” {tc}, and “affects” the verified requirements)</label>{defect && <input className="pd-in" value={defTitle} onChange={e => setDefTitle(e.target.value)} />}</div>}
    {needsSign && <label className="pd-check pd-signbox"><input type="checkbox" checked={sign} onChange={e => setSign(e.target.checked)} /><I n="sign" /> Sign the test result electronically as <b>{st.me.name}</b> (required by the “Manual” Test Run type)</label>}
  </Dialog>
}

export function CreateRunDialog({ onClose, plan: plan0 }: { onClose: () => void; plan?: string }) {
  const st = useStore()
  const { db, project } = st
  const [title, setTitle] = useState('System Regression – Build 1.0.0-rc4')
  const [tpl, setTpl] = useState('Manual System Test')
  const [src, setSrc] = useState<'query' | 'doc' | 'manual'>('query')
  const [query, setQuery] = useState('type:systemtestcase AND NOT status:draft')
  const [doc, setDoc] = useState('sts')
  const [plan, setPlan] = useState(plan0 || 'sprint-25')
  const [variant, setVariant] = useState('Sedan')
  const [market, setMarket] = useState('EU')
  const all = Object.values(db.items).filter(w => w.project === project.id && isTest(w.type))
  const tcs = src === 'query' ? runQuery(all, query, { links: db.links, items: db.items, docOf: () => undefined }) : src === 'doc' ? (db.docs[doc]?.blocks.filter(b => b.kind === 'wi').map(b => db.items[(b as { wi: string }).wi]).filter(w => w && isTest(w.type)) || []) : all.slice(0, 3)
  const create = () => {
    let id = ''
    st.act(d => { id = ops.createRun(d, d.me, project.id, { title, template: tpl, type: tpl.startsWith('Automated') ? 'automated' : 'manual', plan, params: { 'Vehicle Variant': variant, Market: market }, query: src === 'query' ? query : undefined, records: tcs.map(w => ({ tc: w.id, result: 'notrun' as const })) }) }, `Test Run created with ${tcs.length} test cases`)
    onClose(); if (id) st.nav({ view: 'testrun', id })
  }
  return <Dialog title="Create Test Run" icon="test" onClose={onClose} width={640} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={!title.trim() || !tcs.length} onClick={create}>Create ({tcs.length} test cases)</Btn></>}>
    <div className="pd-grid2">
      <Field label="Title" wide><input value={title} onChange={e => setTitle(e.target.value)} /></Field>
      <Field label="Template"><select value={tpl} onChange={e => setTpl(e.target.value)}><option>Manual System Test</option><option>Regression</option><option>Automated SIL (Jenkins)</option></select></Field>
      <Field label="Planned In"><select value={plan} onChange={e => setPlan(e.target.value)}>{Object.values(db.plans).filter(p => p.project === project.id).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
      <Field label="Vehicle Variant (parameter)"><select value={variant} onChange={e => setVariant(e.target.value)}><option>Sedan</option><option>SUV</option><option>Wagon</option></select></Field>
      <Field label="Market (parameter)"><select value={market} onChange={e => setMarket(e.target.value)}><option>EU</option><option>US</option><option>KR</option></select></Field>
      <Field label="Select Test Cases" wide><div className="pd-radio">
        <label><input type="radio" checked={src === 'query'} onChange={() => setSrc('query')} />By query <input className="pd-in" value={query} disabled={src !== 'query'} onChange={e => setQuery(e.target.value)} /></label>
        <label><input type="radio" checked={src === 'doc'} onChange={() => setSrc('doc')} />From document <select value={doc} disabled={src !== 'doc'} onChange={e => setDoc(e.target.value)}>{Object.values(db.docs).filter(d => d.project === project.id && d.docType === 'testspec').map(d => <option key={d.id} value={d.id}>{d.title}</option>)}</select></label>
        <label><input type="radio" checked={src === 'manual'} onChange={() => setSrc('manual')} />Select manually later</label>
      </div></Field>
    </div>
    <div className="pd-muted pd-small">{tcs.length} test cases: {tcs.slice(0, 8).map(w => w.id).join(', ')}{tcs.length > 8 ? '…' : ''}</div>
  </Dialog>
}

function ImportResultsDialog({ onClose, runId }: { onClose: () => void; runId?: string }) {
  const st = useStore()
  const target = runId || 'DP-SIL-1208'
  return <Dialog title="Import Automated Test Results" icon="upload" onClose={onClose} width={560} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={() => { st.act(d => { const r = d.runs[target]; r.records.forEach(x => ops.recordResult(d, d.me, target, { ...x, result: x.tc === 'DP-356' ? 'failed' : 'passed', by: d.me, date: ops.nowIso(), comment: x.tc === 'DP-356' ? 'Assertion failed: ttc_error < 0.05 (actual 0.07)' : 'Imported from JUnit XML' })) }, 'JUnit results imported'); onClose(); st.nav({ view: 'testrun', id: target }) }}>Import</Btn></>}>
    <Field label="Result file"><span className="pd-file"><I n="attach" />TEST-drivepilot-sil-1209.xml <span className="pd-muted">(JUnit XML, 12 test cases)</span></span></Field>
    <Field label="Target Test Run"><span>{target}</span></Field>
    <p className="pd-muted">Test cases are matched by their Polarion ID in the test name (e.g. <code className="pd-code">DP_356_ttc_accuracy</code>). Unknown tests can create new Unit Test Cases automatically.</p>
  </Dialog>
}
