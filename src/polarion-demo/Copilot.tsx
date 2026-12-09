import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useStore } from './store'
import { isReq, rpn, rpnTone, roleDef, statusOpt, stripHtml, typeDef, uid, type DB, type WorkItem } from './model'
import * as ops from './ops'
import { Btn, I, SidePanel, TypeIcon } from './ui'
import { ItemRef } from './WorkItemForm'

interface Msg { id: string; role: 'user' | 'ai'; content: ReactNode; pending?: boolean }

const VAGUE = ['quickly', 'fast', 'user-friendly', 'user friendly', 'easy', 'appropriate', 'adequate', 'if possible', 'as soon as possible', 'flexible', 'robust', 'efficient', 'sufficient', 'etc', 'and/or', 'some', 'several', 'normally', 'usually']
const STOP = new Set(['the', 'shall', 'and', 'with', 'for', 'when', 'that', 'than', 'from', 'each', 'this', 'are', 'any', 'all', 'its', 'into', 'until', 'issue', 'system'])
const SYN: Record<string, string> = { frontal: 'forward', imminent: 'ttc', acoustically: 'acoustic', visually: 'visual', seconds: 's', ahead: 'forward', impact: 'collision', warns: 'warning', warn: 'warning' }
const tokens = (s: string) => stripHtml(s).toLowerCase().replace(/time-to-collision/g, 'ttc').replace(/[^a-z0-9.\s]/g, ' ').split(/\s+/).map(w => SYN[w] || w).filter(w => w.length > 1 && !STOP.has(w)).map(w => (/^\d/.test(w) ? w.replace(/\.$/, '') : w.slice(0, 5)))
function similarity(a: WorkItem, b: WorkItem) {
  const A = new Set(tokens(a.title + ' ' + a.description)), B = new Set(tokens(b.title + ' ' + b.description))
  const inter = [...A].filter(x => B.has(x)).length
  return (2 * inter) / ((A.size + B.size) || 1)
}
const numbers = (s: string) => [...stripHtml(s).matchAll(/(\d+(?:[.,]\d+)?)\s*(Nm|km\/h|m\/s²|ms|s|m|%)(?![a-z/²])/g)].map(m => ({ v: Number(m[1].replace(',', '.')), u: m[2], raw: m[0] }))

function validate(w: WorkItem) {
  const text = stripHtml(w.description)
  const low = text.toLowerCase()
  const vague = VAGUE.filter(v => low.includes(v))
  const rules: { rule: string; ok: boolean; note: string }[] = [
    { rule: 'R1 – Imperative “shall”', ok: /\bshall\b/.test(low) && !/\b(should|may|might|will be able)\b/.test(low), note: /\bshall\b/.test(low) ? 'Uses “shall”.' : 'Uses “should/may” instead of the binding “shall”.' },
    { rule: 'R7 – No vague terms', ok: vague.length === 0, note: vague.length ? 'Vague terms: ' + vague.map(v => `“${v}”`).join(', ') : 'No vague terms found.' },
    { rule: 'R34 – Measurable / verifiable', ok: numbers(text).length > 0, note: numbers(text).length ? 'Contains quantified criteria: ' + numbers(text).map(n => n.raw).join(', ') : 'No measurable acceptance criterion (value + unit).' },
    { rule: 'R18 – Single thought', ok: (low.match(/\band\b/g) || []).length <= 2, note: (low.match(/\band\b/g) || []).length > 2 ? 'Several conjunctions – consider splitting.' : 'States one need.' },
    { rule: 'R26 – No escape clauses', ok: !/(if possible|where applicable|as far as|if necessary)/.test(low), note: /(if possible|where applicable|as far as|if necessary)/.test(low) ? 'Escape clause found.' : 'No escape clauses.' },
    { rule: 'R3 – Defined subject', ok: /^(the (system|software|hmi|driver|acc|ecu|instrument cluster|bms|charger)|all|each|if|when|on|at|acc|the rate|the drive pilot)/.test(low), note: 'Subject: “' + text.split(' ').slice(0, 3).join(' ') + '…”' },
  ]
  const score = Math.round((rules.filter(r => r.ok).length / rules.length) * 100)
  let rec = text
  if (w.id === 'DP-119') rec = 'When two or more warnings are active, the HMI shall display the warning with the highest priority according to the warning priority matrix (DP-607) within 200 ms, and shall display lower-priority warnings only after the higher-priority warning has been acknowledged or has ended.'
  else if (rules.some(r => !r.ok)) {
    rec = text.replace(/\bshould\b/gi, 'shall').replace(/\bmay\b/gi, 'shall')
    VAGUE.forEach(v => { rec = rec.replace(new RegExp('\\s*' + v.replace(/[/-]/g, '.'), 'gi'), '') })
    if (!numbers(rec).length) rec = rec.replace(/\.$/, '') + ' within [x] ms.'
  }
  return { rules, score, rec, conformant: rules.every(r => r.ok) }
}

function genTests(w: WorkItem) {
  if (w.id === 'DP-112') return [
    { title: 'Verify pedestrian detection – adult crossing near side (CPNA 25 %)', steps: [['Approach a pedestrian target crossing from the near side at 20, 40 and 60 km/h in daylight.', 'Pedestrian detected; AEB avoids collision up to 40 km/h and mitigates at 60 km/h.'], ['Record detection distance and TTC at brake onset.', 'Detection ≥ 1.5 s before impact.']] },
    { title: 'Verify pedestrian detection at night with low beam (CPNA night)', steps: [['Repeat CPNA at 40 km/h at night with street lighting off and low beam on.', 'Pedestrian detected and AEB triggered.'], ['Compare detection distance with daylight run.', 'Degradation ≤ 20 %.']] },
    { title: 'Verify child running from behind obstruction (CPNC)', steps: [['Child target emerges from behind parked vehicles at 6 km/h; ego speed 30 km/h.', 'Collision avoided.'], ['Check false activations in 100 runs without pedestrians.', 'No false AEB activation.']] },
  ]
  const n = numbers(w.description)
  const crit = n[0]?.raw || 'the specified limit'
  return [
    { title: `Verify ${w.title.toLowerCase()} – nominal behaviour`, steps: [['Set up the nominal scenario for ' + w.title.toLowerCase() + '.', 'Behaviour as specified in ' + w.id + '.'], ['Measure the relevant signal.', 'Value meets ' + crit + '.']] },
    { title: `Verify ${w.title.toLowerCase()} – boundary values`, steps: [['Execute the scenario at the lower and upper boundary (' + crit + ').', 'Requirement fulfilled at both boundaries.'], ['Execute just outside the boundary.', 'System reacts as specified (limit / warning).']] },
    { title: `Verify ${w.title.toLowerCase()} – fault injection`, steps: [['Inject a sensor fault during the scenario.', 'System detects the fault and enters the safe state.'], ['Check the diagnostic trouble code.', 'DTC stored with timestamp.']] },
  ]
}

export function CopilotPanel() {
  const st = useStore()
  const { route, db, items, copilotReq, setCopilotOpen } = st
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const handled = useRef<number | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const ctxItem = route.view === 'workitem' ? items[route.id || ''] : (route.view === 'workitems' || route.view === 'plan') && db.recent[0]?.kind === 'workitem' ? items[db.recent[0].id] : undefined
  const ctxDoc = route.view === 'doc' ? db.docs[route.id || ''] : undefined
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs])

  const reply = (prompt: string, intent?: string, target?: string) => {
    const uidMsg = uid('m')
    setMsgs(m => [...m, { id: uid('u'), role: 'user', content: prompt }, { id: uidMsg, role: 'ai', content: null, pending: true }])
    window.setTimeout(() => setMsgs(m => m.map(x => (x.id === uidMsg ? { ...x, pending: false, content: answer(prompt, intent, target) } : x))), 700 + Math.random() * 500)
  }
  useEffect(() => {
    if (copilotReq && handled.current !== copilotReq.id) { handled.current = copilotReq.id; reply(copilotReq.prompt, copilotReq.intent, copilotReq.target) }
  }, [copilotReq]) // eslint-disable-line react-hooks/exhaustive-deps

  const detect = (p: string): { intent: string; target?: string } => {
    const l = p.toLowerCase()
    const id = (p.match(/\b[A-Z]{2,4}-\d+\b/) || [])[0] || ctxItem?.id
    if (/quality|validat|incose|29148|check .*requirement/.test(l)) return { intent: 'validate', target: id }
    if (/similar|duplicate/.test(l)) return { intent: 'similar', target: id }
    if (/consisten|contradict|conflict/.test(l)) return { intent: 'consistency', target: id }
    if (/generate|test case|testcases|test cases/.test(l)) return { intent: 'gentests', target: id }
    if (/coverage|not covered|uncovered|gap/.test(l)) return { intent: 'coverage' }
    if (/risk|rpn|fmea/.test(l)) return { intent: 'risks' }
    if (/release note|sprint|status report|progress/.test(l)) return { intent: 'release' }
    if (/summar/.test(l)) return { intent: 'summarize', target: id || (ctxDoc ? 'doc:' + ctxDoc.id : undefined) }
    if (/how|what|where|help|baseline|branch|suspect/.test(l)) return { intent: 'help' }
    return { intent: 'fallback', target: id }
  }

  const answer = (prompt: string, intent0?: string, target0?: string): ReactNode => {
    const d = detect(prompt)
    const intent = intent0 || d.intent, target = target0 || d.target
    const cur = (st as unknown as { db: DB }).db
    const w = target && !target.startsWith('doc:') ? cur.items[target] : undefined
    switch (intent) {
      case 'validate': {
        if (!w) return <p>Please open or mention a requirement (e.g. DP-119).</p>
        const r = validate(w)
        return <div className="pd-ai-card">
          <div className="pd-ai-h"><I n="shield" />Content Validation · {cur.settings.validation}</div>
          <div className="pd-row"><ItemRef id={w.id} /></div>
          <div className="pd-row"><span className={r.conformant ? 'pd-conf ok' : 'pd-conf no'}>{r.conformant ? 'Conformant' : 'Non-conformant'}</span><span className="pd-muted pd-small">Quality score {r.score}%</span></div>
          <table className="pd-ai-t"><tbody>{r.rules.map(x => <tr key={x.rule} className={x.ok ? 'ok' : 'no'}><td>{x.ok ? '✓' : '✗'}</td><td><b>{x.rule}</b><div className="pd-small">{x.note}</div></td></tr>)}</tbody></table>
          {!r.conformant && <><div className="pd-ai-sub">Recommended text</div><div className="pd-ai-rec">{r.rec}</div>
            <div className="pd-row"><Btn small kind="primary" disabled={!st.canEdit} onClick={() => st.act(dd => ops.updateItem(dd, dd.me, w.id, { description: r.rec }, 'applied Copilot recommendation'), `Recommended text applied to ${w.id}`)}>Apply to {w.id}</Btn><Btn small onClick={() => { try { navigator.clipboard.writeText(r.rec) } catch { /* blocked */ } st.toast('Copied') }}>Copy</Btn></div></>}
        </div>
      }
      case 'similar': {
        if (!w) return <p>Which Work Item should I compare? Mention an ID like DP-124.</p>
        const res = Object.values(cur.items).filter(x => x.id !== w.id && x.project === w.project && (isReq(x.type) === isReq(w.type))).map(x => ({ x, s: similarity(w, x) })).sort((a, b) => b.s - a.s).slice(0, 5)
        return <div className="pd-ai-card"><div className="pd-ai-h"><I n="search" />Similarity Analysis for <ItemRef id={w.id} showTitle={false} /></div>
          <table className="pd-ai-t sim"><tbody>{res.map(({ x, s }) => { const pct = Math.round(s * 100); return <tr key={x.id}><td className={'pd-sim ' + (pct >= 55 ? 'high' : pct >= 35 ? 'medium' : 'low')}>{pct}%</td><td><ItemRef id={x.id} /><div className="pd-small pd-muted">{statusOpt(x.type, x.status).name}</div>{pct >= 55 && st.canEdit && <div className="pd-pad-t"><Btn small onClick={() => st.act(dd => ops.addLink(dd, dd.me, w.id, 'duplicates', x.id), `${w.id} marked as duplicate of ${x.id}`)}>Mark {w.id} as duplicate</Btn></div>}</td></tr> })}</tbody></table>
          {res[0] && res[0].s >= 0.55 && <p className="pd-small"><b>{res[0].x.id}</b> describes the same need. Consider rejecting {w.id} with resolution “Duplicate” and linking it with “duplicates”.</p>}
        </div>
      }
      case 'consistency': {
        if (!w) return <p>Open a Work Item to check its consistency with linked items.</p>
        const mine = numbers(w.description)
        const linked = cur.links.filter(l => l.from === w.id || l.to === w.id).map(l => ({ l, o: cur.items[l.from === w.id ? l.to : l.from] })).filter(x => x.o)
        const issues: ReactNode[] = []
        linked.forEach(({ l, o }) => {
          const text = o.description + ' ' + (o.steps || []).map(s => s.step + ' ' + s.expected).join(' ')
          numbers(text).forEach(n => { const m = mine.find(x => x.u === n.u); if (m && m.v !== n.v && Math.abs(m.v - n.v) / Math.max(m.v, n.v) < 0.5) issues.push(<li key={o.id + n.raw}><ItemRef id={o.id} showTitle={false} /> ({l.from === w.id ? roleDef(l.role).name : roleDef(l.role).opposite}) uses <b>{n.raw}</b> while {w.id} specifies <b>{m.raw}</b>.</li>) })
          if (l.suspect) issues.push(<li key={o.id + 's'}>Link to <ItemRef id={o.id} showTitle={false} /> is <b>suspect</b> – the upstream item changed after the link was reviewed.</li>)
          if (w.status === 'approved' && isReq(o.type) && o.status === 'draft' && l.to === w.id && l.role === 'refines') issues.push(<li key={o.id + 'st'}><ItemRef id={o.id} showTitle={false} /> refines an approved requirement but is still Draft.</li>)
        })
        return <div className="pd-ai-card"><div className="pd-ai-h"><I n="link" />Consistency Check · <ItemRef id={w.id} showTitle={false} /> and {linked.length} linked items</div>
          {issues.length ? <><span className="pd-conf no">{issues.length} finding(s)</span><ul className="pd-ai-list">{issues}</ul></> : <><span className="pd-conf ok">Consistent</span><p className="pd-small">No contradicting values or suspect links found.</p></>}
        </div>
      }
      case 'gentests': {
        if (!w || !isReq(w.type)) return <p>Please select a requirement to generate test cases for.</p>
        return <GenTests w={w} />
      }
      case 'coverage': {
        const sys = Object.values(cur.items).filter(x => x.project === st.project.id && x.type === 'systemrequirement')
        const unc = sys.filter(x => !cur.links.some(l => l.to === x.id && l.role === 'verifies'))
        return <div className="pd-ai-card"><div className="pd-ai-h"><I n="shield" />Verification coverage</div><p><b>{sys.length - unc.length}</b> of <b>{sys.length}</b> system requirements are verified by at least one test case ({Math.round(((sys.length - unc.length) / Math.max(1, sys.length)) * 100)}%). Not covered:</p>
          <ul className="pd-ai-list">{unc.map(x => <li key={x.id}><ItemRef id={x.id} /> <button type="button" className="pd-link sm" onClick={() => reply(`Generate test cases for ${x.id}`, 'gentests', x.id)}>Generate tests</button></li>)}</ul></div>
      }
      case 'risks': {
        const rs = Object.values(cur.items).filter(x => x.project === st.project.id && x.type === 'risk').sort((a, b) => rpn(b) - rpn(a)).slice(0, 5)
        return <div className="pd-ai-card"><div className="pd-ai-h"><I n="warn" />Highest risks</div><table className="pd-ai-t"><tbody>{rs.map(x => <tr key={x.id}><td><span className={'pd-rpn ' + rpnTone(rpn(x))}>{rpn(x)}</span></td><td><ItemRef id={x.id} /><div className="pd-small pd-muted">{String(x.custom.recommendedActions || '')} → RPN {rpn(x, 'New')}</div></td></tr>)}</tbody></table><p className="pd-small">Mitigation tasks for the two highest risks are still open – consider prioritizing DP-604 and DP-605 in Sprint 25.</p></div>
      }
      case 'release': {
        const p = cur.plans['sprint-25']
        const ws = p.items.map(i => cur.items[i]).filter(Boolean)
        const done = ws.filter(x => ['done', 'verified'].includes(x.status)), open = ws.filter(x => !['done', 'verified'].includes(x.status))
        return <div className="pd-ai-card"><div className="pd-ai-h"><I n="plan" />Status summary – {p.name}</div>
          <p>{p.name} ({p.description}) has <b>{done.length}</b> of <b>{ws.length}</b> items resolved. Remaining work: {ws.reduce((a, x) => a + (x.remaining || 0), 0)} h.</p>
          <div className="pd-ai-sub">Resolved</div><ul className="pd-ai-list">{done.length ? done.map(x => <li key={x.id}><ItemRef id={x.id} /></li>) : <li>None yet</li>}</ul>
          <div className="pd-ai-sub">At risk</div><ul className="pd-ai-list">{open.filter(x => ['critical', 'blocker', 'major'].includes(x.severity)).map(x => <li key={x.id}><ItemRef id={x.id} /> – {statusOpt(x.type, x.status).name}</li>)}</ul></div>
      }
      case 'summarize': {
        if (target?.startsWith('doc:')) {
          const doc = cur.docs[target.slice(4)]
          const wis = doc.blocks.filter(b => b.kind === 'wi').map(b => cur.items[(b as { wi: string }).wi]).filter(Boolean)
          return <div className="pd-ai-card"><div className="pd-ai-h"><I n="doc" />Summary of “{doc.title}”</div><p>The document contains <b>{wis.length}</b> Work Items in {doc.blocks.filter(b => b.kind === 'h').length} chapters. {wis.filter(x => x.status === 'approved').length} are approved, {wis.filter(x => x.status === 'draft').length} are still draft. There are {doc.comments.filter(c => !c.resolved).length} open review comments.</p>
            <ul className="pd-ai-list">{wis.filter(x => x.status === 'draft').slice(0, 5).map(x => <li key={x.id}>Draft: <ItemRef id={x.id} /></li>)}</ul></div>
        }
        if (!w) return <p>Open a Work Item or Document to summarize it.</p>
        const hs = cur.history.filter(h => h.target === w.id).slice(-3)
        const ls = cur.links.filter(l => l.from === w.id || l.to === w.id)
        return <div className="pd-ai-card"><div className="pd-ai-h"><TypeIcon t={w.type} s={14} />Summary of {w.id}</div>
          <p><b>{w.title}</b> is a {typeDef(w.type).name.toLowerCase()} in status <b>{statusOpt(w.type, w.status).name}</b>, assigned to {st.user(w.assignee[0]).name}. It has {ls.length} links ({[...new Set(ls.map(l => l.from === w.id ? roleDef(l.role).name : roleDef(l.role).opposite))].join(', ') || 'none'}){ls.some(l => l.suspect) ? ', some of them suspect' : ''}.</p>
          {w.comments.length > 0 && <p>Discussion: {w.comments.length} thread(s). Latest from {st.user(w.comments[w.comments.length - 1].author).name}: “{w.comments[w.comments.length - 1].text.slice(0, 140)}”</p>}
          {hs.length > 0 && <p className="pd-small">Recent changes: {hs.map(h => `${st.user(h.user).name} ${h.text}`).join('; ')}.</p>}
          {w.approvals.length > 0 && <p className="pd-small">Approvals: {w.approvals.filter(a => a.status === 'approved').length}/{w.approvals.length} approved.</p>}
        </div>
      }
      case 'help': {
        const l = prompt.toLowerCase()
        const topics: [RegExp, string, ReactNode][] = [
          [/baseline/, 'Baselines', <ol key="b"><li>Open <b>Baselines</b> in the navigation and click <b>Create Baseline</b>.</li><li>Use <b>Browse project</b> to see every view as it was at that revision.</li><li>Use <b>Compare</b> to create a comparison report against HEAD or another baseline.</li><li>In a document, use <b>⋯ → Compare with Revision / Baseline</b>.</li></ol>],
          [/branch|merge|variant/, 'Branching', <ol key="r"><li>Open a document and choose <b>⋯ → Create Branch</b>.</li><li>Referenced Work Items are frozen in the branch.</li><li>Use <b>Merge from Master</b> to pick up changes.</li></ol>],
          [/suspect/, 'Suspect links', <p key="s">When the content of an upstream Work Item changes, Polarion marks the links pointing to it as <b>suspect</b>. Review them under <b>Traceability → Suspect Links</b> and clear the flag.</p>],
          [/test run|execute/, 'Testing', <ol key="t"><li>Create a Test Run from a template (query or document).</li><li>Click <b>Execute Test</b> and set a verdict for each step.</li><li>Failed steps can create a linked Issue automatically.</li></ol>],
        ]
        const hit = topics.find(t => t[0].test(l))
        return <div className="pd-ai-card"><div className="pd-ai-h"><I n="help" />Polarion Help Assistant{hit ? ' · ' + hit[1] : ''}</div>{hit ? hit[2] : <><p>I can help you with requirements quality, duplicates, consistency checks, test case generation, coverage analysis, risk summaries and sprint status reports.</p><p className="pd-small">Try: “Which requirements are not covered?”, “Check the quality of DP-119”, “Find duplicates of DP-124”.</p></>}<p className="pd-small pd-muted">Source: Polarion 2612 Administrator and User Help.</p></div>
      }
      default:
        return <div className="pd-ai-card"><p>I can work with the Polarion data you have access to. Ask me to check requirement quality, find similar or duplicate Work Items, check consistency, generate test cases, analyze coverage, summarize a document or prepare a sprint status report.</p></div>
    }
  }

  const suggestions = ctxItem ? (isReq(ctxItem.type) ? [`Check the quality of ${ctxItem.id}`, `Find duplicates of ${ctxItem.id}`, `Generate test cases for ${ctxItem.id}`, `Check consistency of ${ctxItem.id}`] : [`Summarize ${ctxItem.id}`, `Find similar items to ${ctxItem.id}`]) :
    ctxDoc ? [`Summarize this document`, 'Which requirements are not covered?', 'Check the quality of DP-119'] : ['Which requirements are not covered?', 'Check the quality of DP-119', 'Find duplicates of DP-124', 'Summarize Sprint 25 progress', 'Show the highest risks']
  return <SidePanel className="pd-copilot" icon="ai" title="Polarion Copilot" onClose={() => setCopilotOpen(false)} actions={<button type="button" className="pd-sp-btn" title="New conversation" onClick={() => setMsgs([])}><I n="refresh" /></button>}>
    <div className="pd-ai">
      <div className="pd-ai-ctx">{ctxItem ? <>Context: <ItemRef id={ctxItem.id} /></> : ctxDoc ? <>Context: <I n="doc" s={12} /> {ctxDoc.title}</> : <>Context: project {st.project.name}</>}</div>
      <div className="pd-ai-msgs">
        {msgs.length === 0 && <div className="pd-ai-welcome"><I n="ai" s={30} /><h3>How can I help?</h3><p className="pd-muted pd-small">Copilot uses the Work Items, Documents and links you are allowed to see.</p></div>}
        {msgs.map(m => <div key={m.id} className={'pd-ai-msg ' + m.role}>{m.pending ? <span className="pd-typing"><span /><span /><span /></span> : m.content}</div>)}
        <div ref={end} />
      </div>
      <div className="pd-ai-sugg">{suggestions.map(s => <button type="button" key={s} onClick={() => reply(s)}>{s}</button>)}</div>
      <div className="pd-ai-in"><textarea rows={2} value={input} placeholder="Ask Copilot…" onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && input.trim()) { e.preventDefault(); reply(input.trim()); setInput('') } }} /><button type="button" disabled={!input.trim()} onClick={() => { reply(input.trim()); setInput('') }} aria-label="Send"><I n="send" /></button></div>
      <div className="pd-ai-disc">AI-generated content may be inaccurate. Review results before saving them.</div>
    </div>
  </SidePanel>
}

function GenTests({ w }: { w: WorkItem }) {
  const st = useStore()
  const tests = genTests(w)
  const [sel, setSel] = useState(tests.map((_, i) => i))
  const [created, setCreated] = useState<string[]>([])
  const type = w.type === 'systemrequirement' ? 'systemtestcase' : 'softwaretestcase'
  const create = () => {
    const ids: string[] = []
    st.act(d => {
      sel.forEach(i => {
        const t = tests[i]
        const id = ops.createItem(d, d.me, w.project, { type, title: t.title, description: `Generated by Polarion Copilot from ${w.id}. Review before approval.`, steps: t.steps.map(([s, e]) => ({ step: s, expected: e })), custom: { testType: 'Functional', environment: 'Proving ground' } })
        ops.addLink(d, d.me, id, 'verifies', w.id)
        const doc = d.docs[type === 'systemtestcase' ? 'sts' : 'swts']
        if (doc) doc.blocks.push({ id: 'b-' + id, kind: 'wi', wi: id })
        ids.push(id)
      })
    }, `${sel.length} test case(s) created and linked to ${w.id}`)
    setCreated(ids)
  }
  return <div className="pd-ai-card"><div className="pd-ai-h"><I n="test" />Generated test cases for <ItemRef id={w.id} showTitle={false} /></div>
    {tests.map((t, i) => <label key={i} className="pd-ai-gen"><input type="checkbox" checked={sel.includes(i)} disabled={created.length > 0} onChange={e => setSel(s => e.target.checked ? [...s, i] : s.filter(x => x !== i))} /><div><b><TypeIcon t={type} s={12} /> {t.title}</b><ol>{t.steps.map(([s, e], j) => <li key={j}>{s}<div className="pd-muted">→ {e}</div></li>)}</ol></div></label>)}
    {created.length ? <div className="pd-ai-done"><I n="check" />Created {created.map(id => <ItemRef key={id} id={id} showTitle={false} />)} · linked with “verifies” and added to the test specification.</div> :
      <Btn small kind="primary" disabled={!sel.length || !st.canEdit} onClick={create}>Create {sel.length} test case(s)</Btn>}
  </div>
}
