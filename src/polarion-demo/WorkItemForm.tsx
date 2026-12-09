import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useStore } from './store'
import {
  actionsFor, ASIL, COMPONENTS, LINK_ROLES, esc, PRIORITY, RESOLUTIONS, VERIFICATION, VERSIONS, TYPES, isReq, isTest, roleDef, rolesFrom, rpn, rpnTone,
  severitiesFor, statusOpt, stripHtml, targetsAllowed, typeDef, fmtDate, fmtDateTime, fileSize, wordDiff, uid,
  type Link, type Step, type TypeId, type WorkItem, type WfAction,
} from './model'
import * as ops from './ops'
import { Avatar, Btn, Dialog, Field, I, Menu, PTool, PSep, PolarionRte, RichText, Section, Severity, Status, TypeIcon, UserTag, relTime, download, type MenuItem } from './ui'
import { ACT, enumIcon, img } from './assets'

const PRIO_VAL: Record<string, number> = { highest: 90, high: 70, medium: 50, low: 30, lowest: 10 }
const isoMin = (iso?: string) => { if (!iso) return ''; const d = new Date(iso); if (isNaN(d.getTime())) return iso; const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}` }

type Draft = Pick<WorkItem, 'title' | 'description' | 'severity' | 'priority' | 'assignee' | 'due' | 'plannedIn' | 'estimate' | 'remaining' | 'spent' | 'custom'> & { steps?: Step[] }
const toDraft = (w: WorkItem): Draft => ({ title: w.title, description: w.description, severity: w.severity, priority: w.priority, assignee: [...w.assignee], due: w.due, plannedIn: [...w.plannedIn], estimate: w.estimate, remaining: w.remaining, spent: w.spent, custom: { ...w.custom }, steps: w.steps?.map(s => ({ ...s })) })

export function ItemRef({ id, showTitle = true, onOpen }: { id: string; showTitle?: boolean; onOpen?: (id: string) => void }) {
  const { items, nav, db } = useStore()
  const w = items[id] || db.items[id]
  if (!w) return <span className="pd-muted">{id}</span>
  return <span className="pd-itemref"><TypeIcon t={w.type} s={14} /><button type="button" className="pd-link" onClick={() => onOpen ? onOpen(id) : nav({ view: 'workitem', id }, w.project)}>{w.id}</button>{showTitle && <span className="pd-itemref-t"> - {w.title}</span>}</span>
}

export function WorkItemForm({ id, compact, onOpenFull, onClose, onNavigate }: { id: string; compact?: boolean; onOpenFull?: () => void; onClose?: () => void; onNavigate?: (id: string) => void }) {
  const st = useStore()
  const { items, db, canEdit, me, act } = st
  const w = items[id]
  const [tab, setTab] = useState<'form' | 'history'>('form')
  const [draft, setDraft] = useState<Draft | null>(w ? toDraft(w) : null)
  const [editing, setEditing] = useState(false)
  const lastId = useRef(id)
  useEffect(() => { if (w && (lastId.current !== id || !dirtyRef.current)) { if (lastId.current !== id) setEditing(false); setDraft(toDraft(w)); lastId.current = id } }, [id, w])
  useEffect(() => { if (w) st.pushRecent('workitem', w.id, `${w.id} - ${w.title}`) }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = !!(w && draft && JSON.stringify(toDraft(w)) !== JSON.stringify(draft))
  const dirtyRef = useRef(dirty)
  dirtyRef.current = dirty
  const save = () => { if (!w || !draft || !dirty) return; act(d => { ops.updateItem(d, d.me, w.id, { ...draft }) }, `${w.id} saved`) }
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && dirtyRef.current) { e.preventDefault(); save(); setEditing(false) } }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  })
  if (!w || !draft) return <div className="pd-form-empty"><I n="items" s={28} /><b>Select a Work Item</b><span>Click a row to open its form here.</span></div>
  const set = (patch: Partial<Draft>) => setDraft(d => (d ? { ...d, ...patch } : d))
  const setC = (k: string, v: string | number | boolean) => setDraft(d => (d ? { ...d, custom: { ...d.custom, [k]: v } } : d))
  const ro = !canEdit
  const watching = w.watchers.includes(me.id)

  const doAction = (a: WfAction) => {
    const run = (extra: Partial<WorkItem> = {}) => {
      if (dirty) act(d => { ops.updateItem(d, d.me, w.id, { ...draft }) })
      act(d => { ops.runAction(d, d.me, w.id, a.id, extra); if (a.signature && db.settings.esign) ops.signItem(d, d.me, w.id, a.name === 'Approve' ? 'Approved' : a.name) }, `${w.id}: ${a.name} → ${statusOpt(w.type, a.to).name}`)
    }
    if (a.signature && db.settings.esign) st.openDialog(close => <SignDialog what={`${w.id} - ${w.title}`} action={a.name} onClose={close} onSign={() => { close(); run() }} />)
    else if (a.requires?.includes('resolution')) st.openDialog(close => <ResolutionDialog action={a.name} onClose={close} onOk={res => { close(); run({ resolution: res }) }} />)
    else run()
  }
  const acts = actionsFor(w.type, w.status)
  const docOf = db.docs[Object.values(db.docs).find(d => d.blocks.some(b => b.kind === 'wi' && b.wi === w.id))?.id || '']

  const moreItems: MenuItem[] = [
    { label: 'Copy ID and Title', icon: 'copy', onClick: () => { try { navigator.clipboard.writeText(`${w.id} - ${w.title}`) } catch { /* blocked */ } st.toast('Copied to clipboard') } },
    { label: 'Link to…', icon: 'link', disabled: ro, onClick: () => st.openDialog(close => <LinkDialog from={w.id} onClose={close} />) },
    { label: 'Create linked Work Item…', icon: 'plus', disabled: ro, onClick: () => st.openDialog(close => <CreateItemDialog onClose={close} linkTo={{ id: w.id }} type={isReq(w.type) ? (w.type === 'systemrequirement' ? 'systemtestcase' : 'softwaretestcase') : 'task'} />) },
    { label: 'Duplicate', icon: 'copy', disabled: ro, onClick: () => act(d => { const nid = ops.createItem(d, d.me, w.project, { ...structuredClone(w), title: w.title + ' (copy)', type: w.type }); ops.addLink(d, d.me, nid, 'relates_to', w.id) }, 'Work Item duplicated') },
    { label: 'Impact Analysis', icon: 'target', onClick: () => st.openDialog(close => <ImpactDialog id={w.id} onClose={close} />) },
    { label: 'Show in Traceability Matrix', icon: 'matrix', onClick: () => st.nav({ view: 'traceability' }) },
    ...(docOf ? [{ label: 'Open in Document: ' + docOf.title, icon: 'doc', onClick: () => st.nav({ view: 'doc', id: docOf.id, sub: w.id }) }] : []),
    { label: '', sep: true },
    { label: 'Export to PDF', icon: 'download', onClick: () => exportItemPdf(w) },
    { label: 'Export to Word', icon: 'download', onClick: () => { download(`${w.id}.doc`, itemHtml(w), 'application/msword'); st.toast(`${w.id}.doc downloaded`) } },
    { label: '', sep: true },
    { label: 'Delete', icon: 'trash', danger: true, disabled: ro, onClick: () => { if (window.confirm(`Delete ${w.id}? This cannot be undone in the demo.`)) { act(d => ops.deleteItem(d, d.me, w.id), `${w.id} deleted`); onClose?.() } } },
  ]
  const aiItems: MenuItem[] = [
    { label: 'Polarion Copilot', header: true },
    { label: 'Check requirement quality', icon: 'shield', onClick: () => st.askCopilot(`Check the quality of ${w.id} against ${db.settings.validation}`, 'validate', w.id) },
    { label: 'Find similar Work Items', icon: 'search', onClick: () => st.askCopilot(`Find Work Items similar to ${w.id}`, 'similar', w.id) },
    { label: 'Consistency check of linked items', icon: 'link', onClick: () => st.askCopilot(`Check the consistency of ${w.id} with its linked Work Items`, 'consistency', w.id) },
    ...(isReq(w.type) ? [{ label: 'Generate test cases', icon: 'test', onClick: () => st.askCopilot(`Generate test cases for ${w.id}`, 'gentests', w.id) }] : []),
    { label: 'Summarize discussion & history', icon: 'comment', onClick: () => st.askCopilot(`Summarize ${w.id}`, 'summarize', w.id) },
  ]

  const roF = ro || !editing
  const F = (label: string, value: ReactNode, req?: boolean) => <div className="pd-ff"><label>{req && <i>*</i>}{label}:</label><div className="pd-ff-v">{value}</div></div>
  const pick = (value: string, opts: { id: string; name: string }[], on: (v: string) => void, empty?: string) => <select value={value} onChange={e => on(e.target.value)}>{empty !== undefined && <option value="">{empty}</option>}{opts.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
  const parentLink = st.links.find(l => l.from === w.id && (l.role === 'parent' || l.role === 'has_parent'))
  const cancelEdit = () => { setDraft(toDraft(w)); setEditing(false) }
  const saveEdit = () => { save(); setEditing(false) }
  const same = Object.values(items).filter(x => x.project === w.project && x.type === w.type).sort((a2, b2) => a2.id.localeCompare(b2.id, undefined, { numeric: true }))
  const idx = same.findIndex(x => x.id === w.id)
  const prevId = idx > 0 ? same[idx - 1].id : '', nextId = idx >= 0 && idx < same.length - 1 ? same[idx + 1].id : ''
  const goTo = (x: string) => { if (!x) return; if (onNavigate) onNavigate(x); else st.nav({ view: 'workitem', id: x }, w.project) }
  const prio = draft.priority
  const statusCell = roF ? <span className="pd-ff-b"><Status type={w.type} s={w.status} /></span>
    : <select value="" onChange={e => { const a = acts.find(x => x.id === e.target.value); if (a) doAction(a) }}><option value="">{statusOpt(w.type, w.status).name}</option>{acts.map(a => <option key={a.id} value={a.id}>{statusOpt(w.type, a.to).name} ({a.name})</option>)}</select>
  const col3: ReactNode[] = isReq(w.type) ? [
    F('ASIL', roF ? <b>{String(w.custom.asil || '')}</b> : pick(String(draft.custom.asil || ''), ASIL.map(a2 => ({ id: a2, name: a2 })), v => setC('asil', v), '')),
    F('Component', roF ? <b>{String(w.custom.component || '')}</b> : pick(String(draft.custom.component || ''), COMPONENTS.map(a2 => ({ id: a2, name: a2 })), v => setC('component', v), '')),
    F('Cybersecurity Relevant', <input type="checkbox" disabled={roF} checked={!!draft.custom.cybersecurity} onChange={e => setC('cybersecurity', e.target.checked)} />),
    ...(w.type === 'systemrequirement' ? [F('Not Covered by SW Reqs', <input type="checkbox" disabled={roF} checked={!!draft.custom.noSoftwareCoverage} onChange={e => setC('noSoftwareCoverage', e.target.checked)} />)] : []),
    ...(db.variantRules[w.id] ? [F('Variant Condition', <code className="pd-code">{db.features.find(f => f.id === db.variantRules[w.id])?.name}</code>)] : []),
  ] : isTest(w.type) ? [
    F('Test Type', roF ? <b>{String(w.custom.testType || '')}</b> : pick(String(draft.custom.testType || ''), ['Functional', 'Performance', 'Safety', 'Regression', 'Unit'].map(a2 => ({ id: a2, name: a2 })), v => setC('testType', v), '')),
    F('Test Environment', roF ? <b>{String(w.custom.environment || '')}</b> : pick(String(draft.custom.environment || ''), ['SIL', 'HIL', 'Proving ground', 'Vehicle', 'CI'].map(a2 => ({ id: a2, name: a2 })), v => setC('environment', v), '')),
  ] : w.type === 'risk' ? [] : [
    F('Initial Estimate', roF ? <b>{w.estimate ? w.estimate + 'h' : ''}</b> : <input type="number" min={0} value={draft.estimate ?? ''} onChange={e => set({ estimate: e.target.value === '' ? undefined : Number(e.target.value) })} />),
    F('Time Spent', <><b>{w.spent ? w.spent + 'h' : ''}</b>{!ro && <button type="button" className="pd-link sm" onClick={() => st.openDialog(close => <LogWorkDialog id={w.id} onClose={close} />)}>Log work</button>}</>),
    F('Remaining Estimate', roF ? <b>{w.remaining ? w.remaining + 'h' : ''}</b> : <input type="number" min={0} value={draft.remaining ?? ''} onChange={e => set({ remaining: e.target.value === '' ? undefined : Number(e.target.value) })} />),
    F('Due Date', roF ? <b>{fmtDate(w.due)}</b> : <input type="date" value={(draft.due || '').slice(0, 10)} onChange={e => set({ due: e.target.value ? e.target.value + 'T00:00:00.000Z' : undefined })} />),
  ]

  return <div className={'pd-form' + (compact ? ' compact' : '') + (editing ? ' editing' : '')}>
    <div className="pd-tbar pd-form-tbar">
      <PTool icon={ACT('edit.gif')} label="Edit" disabled={ro || editing} onClick={() => setEditing(true)} />
      <Menu items={moreItems} width={250} trigger={(_o, t) => <PTool icon={ACT('actions.png')} arrow title="Actions" onClick={t} />} />
      <PSep />
      <span className="pd-tb-group"><PTool icon={ACT('save.gif')} label="Save" disabled={!editing || !dirty} onClick={saveEdit} title="Save (Ctrl+S)" /><PTool arrow disabled={!editing} title="Save options" /></span>
      <PTool icon={ACT('cancel.gif')} label="Cancel" disabled={!editing} onClick={cancelEdit} />
      {docOf && <><PSep /><PTool icon={img('ria/images/details/document.png')} label="Open in Document" onClick={() => st.nav({ view: 'doc', id: docOf.id, sub: w.id })} /></>}
      <span className="pd-flex" />
      {db.settings.copilot && <Menu align="right" items={aiItems} width={260} trigger={(_o, t) => <PTool icon={img('ria/images/portal/copilot.svg')} className="pd-tb-inv" arrow title="Polarion Copilot" onClick={t} />} />}
      <PTool icon={img('ria/images/fields/comments.png')} title="Comments" onClick={() => document.querySelector('.pd-form-body > .pd-section:last-child')?.scrollIntoView({ behavior: 'smooth' })} />
      <PTool icon={img('ria/images/linking/link.png')} title="Link to…" disabled={ro} onClick={() => st.openDialog(close => <LinkDialog from={w.id} onClose={close} />)} />
      <PTool icon={img('ria/images/fields/watches.png')} on={watching} title={watching ? 'Stop watching' : 'Watch'} onClick={() => act(d => { const x2 = d.items[w.id]; x2.watchers = watching ? x2.watchers.filter(u => u !== d.me) : [...x2.watchers, d.me] }, watching ? 'You stopped watching ' + w.id : 'You are now watching ' + w.id)} />
      {onOpenFull && <PTool icon={img('ria/images/control/topScroll.svg')} title="Open in full page" onClick={onOpenFull} />}
      <PSep />
      <PTool icon={img('ria/images/control/history.png')} on={tab === 'history'} title="History" onClick={() => setTab(tab === 'history' ? 'form' : 'history')} />
      <PSep />
      <PTool icon={img('ria/images/control/prev_wi.gif')} title={prevId ? 'Previous: ' + prevId : 'Previous'} disabled={!prevId} onClick={() => goTo(prevId)} />
      <PTool icon={img('ria/images/control/next_wi.gif')} title={nextId ? 'Next: ' + nextId : 'Next'} disabled={!nextId} onClick={() => goTo(nextId)} />
      <PSep />
      <PTool icon={ACT('refreshBtn.png')} arrow title="Refresh" onClick={() => st.toast(w.id + ' refreshed', 'info')} />
      {onClose && <PTool icon={img('ria/images/details/close.png')} title="Close" onClick={onClose} />}
    </div>
    {tab === 'history' ? <HistoryTab id={w.id} /> : <div className="pd-form-body">
      <div className="pd-wi-head">
        <div className="pd-wi-head-top">
          <span className="pd-wi-parent">{parentLink && <><img src={img('ria/images/enums/type_heading.png')} alt="" /><button type="button" onClick={() => goTo(parentLink.to)}>{parentLink.to}</button></>}</span>
          <span className="pd-wi-dates">Created: <b>{isoMin(w.created)}</b>, Updated: <b>{isoMin(w.updated)}</b></span>
        </div>
        <div className="pd-form-titlerow">
          <TypeIcon t={w.type} s={18} />
          <button type="button" className="pd-form-id" onClick={() => st.nav({ view: 'workitem', id: w.id }, w.project)} title="Open Work Item">{w.id}</button>
          <span className="pd-form-dash">-</span>
          {editing ? <input className="pd-title-in" value={draft.title} onChange={e => set({ title: e.target.value })} aria-label="Title" />
            : <h2 className="pd-form-h" onDoubleClick={() => !ro && setEditing(true)}>{draft.title}</h2>}
        </div>
      </div>
      {!st.baseline && w.approvals.some(a2 => a2.user === me.id && a2.status === 'waiting') && <div className="pd-infobar"><I n="info" />Your approval is requested for this Work Item.<Btn small kind="primary" onClick={() => act(d => ops.setApproval(d, d.me, w.id, 'approved'), 'Approved ' + w.id)}>Approve</Btn><Btn small onClick={() => act(d => ops.setApproval(d, d.me, w.id, 'disapproved'), 'Disapproved ' + w.id)}>Disapprove</Btn></div>}
      {st.links.some(l => l.suspect && (l.from === w.id)) && <div className="pd-warnbar"><I n="warn" />An upstream Work Item linked to {w.id} has changed. Review the suspect link(s) below.</div>}
      <div className="pd-ff-grid">
        <div className="pd-ff-col">
          {F('Type', <span className="pd-ff-b"><TypeIcon t={w.type} s={16} />{typeDef(w.type).name}</span>, true)}
          {F('Severity', roF ? <span className="pd-ff-b"><Severity type={w.type} s={w.severity} /></span> : pick(draft.severity, severitiesFor(w.type), v => set({ severity: v })), true)}
          {isReq(w.type) && F('Verification Method', roF ? <b>{String(w.custom.verificationMethod || '')}</b> : pick(String(draft.custom.verificationMethod || ''), VERIFICATION.map(a2 => ({ id: a2, name: a2 })), v => setC('verificationMethod', v), ''))}
          {F('Author', <b>{st.user(w.author).name}</b>)}
          {F('Project', <b>{db.projects.find(p2 => p2.id === w.project)?.name}</b>)}
          {F('Categories', <b>{(w.categories || []).join(', ')}</b>)}
        </div>
        <div className="pd-ff-col">
          {F('Assignee(s)', roF ? <b>{w.assignee.map(a2 => st.user(a2).name).join(', ')}</b> : pick(draft.assignee[0] || '', db.users, v => set({ assignee: v ? [v] : [] }), ''))}
          {F('Status', statusCell, true)}
          {F('Resolution', <b>{w.resolution || ''}</b>)}
          {F('Priority', roF ? <span className="pd-ff-b"><img className="pd-enum-ic" src={enumIcon(prio, 'priority')} alt="" />{PRIORITY.find(p2 => p2.id === prio)?.name} [{(PRIO_VAL[prio] ?? 50).toFixed(1)}]</span> : pick(draft.priority, PRIORITY.map(p2 => ({ id: p2.id, name: `${p2.name} [${(PRIO_VAL[p2.id] ?? 50).toFixed(1)}]` })), v => set({ priority: v })), true)}
          {F('Planned In', <PlannedIn value={draft.plannedIn} ro={roF} onChange={v => set({ plannedIn: v })} />)}
          {w.type === 'systemrequirement' && F('Target Version', roF ? <b>{String(w.custom.targetVersion || '')}</b> : pick(String(draft.custom.targetVersion || ''), VERSIONS.map(a2 => ({ id: a2, name: a2 })), v => setC('targetVersion', v), ''))}
        </div>
        <div className="pd-ff-col">{col3}</div>
      </div>
      <Section title="Description" right={!ro && !editing && <button type="button" className="pd-sec-edit" title="Edit" onClick={() => setEditing(true)}><img src={img('ria/images/portlet/portletEdit.png')} alt="Edit" /></button>}>
        {roF ? <div className="pd-desc" dangerouslySetInnerHTML={{ __html: w.description || '' }} /> : <PolarionRte html={draft.description} onChange={h => set({ description: h })} />}
      </Section>
      {w.type === 'risk' && <RiskSection draft={draft} setC={setC} ro={roF} />}
      {draft.steps && <Section title="Test Steps" count={draft.steps.length}><StepsEditor steps={draft.steps} ro={roF} onChange={s => set({ steps: s })} /></Section>}
      <LinksSection id={w.id} ro={ro} />
      {isReq(w.type) && <TeamcenterSection w={w} ro={ro} />}
      {isTest(w.type) && <TestRecordsSection id={w.id} />}
      <RevisionsSection id={w.id} />
      <Section title="Approvals" count={w.approvals.length} right={!ro && <button type="button" className="pd-link sm" onClick={() => st.openDialog(close => <AddApproverDialog id={w.id} onClose={close} />)}>+ Add approver</button>}>
        {w.approvals.length === 0 ? <div className="pd-muted">No approvals requested.</div> : <table className="pd-mini"><tbody>{w.approvals.map(a => <tr key={a.user}><td><UserTag id={a.user} /></td><td><span className={'pd-appr ' + a.status}>{a.status === 'waiting' ? 'Waiting' : a.status === 'approved' ? 'Approved' : 'Disapproved'}</span></td><td className="pd-muted">{a.date ? fmtDate(a.date) : ''}</td><td>{a.user === me.id && !st.baseline && <span className="pd-row-actions"><Btn small kind="primary" onClick={() => act(d => ops.setApproval(d, d.me, w.id, 'approved'), 'You approved ' + w.id)}>Approve</Btn><Btn small onClick={() => act(d => ops.setApproval(d, d.me, w.id, 'disapproved'), 'You disapproved ' + w.id)}>Disapprove</Btn></span>}</td></tr>)}</tbody></table>}
        {w.signatures && w.signatures.length > 0 && <div className="pd-sigs"><b>Electronic signatures</b>{w.signatures.map((s, i) => <div key={i}><I n="sign" /><UserTag id={s.user} /> signed as <i>{s.meaning}</i> · {fmtDateTime(s.date)}</div>)}</div>}
      </Section>
      <AttachmentsSection w={w} ro={ro} />
      {w.hyperlinks.length > 0 && <Section title="Hyperlinks" count={w.hyperlinks.length}>{w.hyperlinks.map(h => <div key={h.url} className="pd-hyper"><I n="external" /><span className="pd-muted">{h.role}</span><a href={h.url} target="_blank" rel="noreferrer">{h.url}</a></div>)}</Section>}
      <CommentsSection w={w} />
    </div>}
  </div>
}

function PlannedIn({ value, onChange, ro }: { value: string[]; onChange: (v: string[]) => void; ro: boolean }) {
  const { db, project } = useStore()
  const plans = Object.values(db.plans).filter(p => p.project === project.id)
  return <span className="pd-chips">{value.map(p => <span key={p} className="pd-chip"><I n="plan" s={12} />{db.plans[p]?.name || p}{!ro && <button type="button" onClick={() => onChange(value.filter(x => x !== p))} aria-label="Remove"><I n="close" s={10} /></button>}</span>)}
    {!ro && <select className="pd-chip-add" value="" onChange={e => e.target.value && onChange([...value, e.target.value])}><option value="">+ Plan</option>{plans.filter(p => !value.includes(p.id)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
    {ro && value.length === 0 && <span className="pd-muted">—</span>}</span>
}

function RiskSection({ draft, setC, ro }: { draft: Draft; setC: (k: string, v: string | number) => void; ro: boolean }) {
  const fake = { custom: draft.custom } as WorkItem
  const r1 = rpn(fake), r2 = rpn(fake, 'New')
  const num = (k: string, label: string) => <Field label={label}>{ro ? String(draft.custom[k] ?? '—') : <select value={String(draft.custom[k] ?? '')} onChange={e => setC(k, Number(e.target.value))}>{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => <option key={n} value={n}>{n}</option>)}</select>}</Field>
  const txt = (k: string, label: string) => <Field label={label} wide>{ro ? String(draft.custom[k] || '—') : <textarea rows={2} value={String(draft.custom[k] || '')} onChange={e => setC(k, e.target.value)} />}</Field>
  return <Section title="Risk Assessment (DFMEA)">
    <div className="pd-grid2">
      {txt('characteristic', 'Characteristic / Function')}{txt('effect', 'Potential Effect(s) of Failure')}{txt('causes', 'Potential Cause(s)')}{txt('controls', 'Current Controls')}
      {num('severityRating', 'Severity Rating')}{num('occurrenceRating', 'Occurrence Rating')}{num('detectionRating', 'Detection Rating')}
      <Field label="Risk Priority Number (calculated)"><span className={'pd-rpn ' + rpnTone(r1)}>{r1}</span><span className="pd-muted"> = S × O × D</span></Field>
      {txt('recommendedActions', 'Recommended Actions')}{txt('takenActions', 'Taken Actions')}
      {num('severityRatingNew', 'New Severity Rating')}{num('occurrenceRatingNew', 'New Occurrence Rating')}{num('detectionRatingNew', 'New Detection Rating')}
      <Field label="New Risk Priority (calculated)"><span className={'pd-rpn ' + rpnTone(r2)}>{r2}</span>{r1 > 0 && <span className="pd-muted"> ({Math.round((1 - r2 / r1) * 100)}% reduction)</span>}</Field>
    </div>
  </Section>
}

export function StepsEditor({ steps, onChange, ro }: { steps: Step[]; onChange: (s: Step[]) => void; ro: boolean }) {
  const upd = (i: number, k: keyof Step, v: string) => onChange(steps.map((s, j) => (j === i ? { ...s, [k]: v } : s)))
  return <div className="pd-steps">
    <table className={"pd-steps-t" + (ro ? " ro" : "")}><thead><tr><th style={{ width: ro ? "30%" : 36 }}>{ro ? "Step" : "#"}</th><th>{ro ? "Step Description" : "Step"}</th><th style={ro ? { width: "35%" } : undefined}>Expected Result</th>{!ro && <th style={{ width: 70 }} />}</tr></thead>
      <tbody>{steps.map((s, i) => <tr key={i}><td className="pd-muted">{i + 1}</td>
        <td>{ro ? s.step : <textarea rows={2} value={s.step} placeholder="Describe the action" onChange={e => upd(i, 'step', e.target.value)} />}</td>
        <td>{ro ? s.expected : <textarea rows={2} value={s.expected} placeholder="Expected result" onChange={e => upd(i, 'expected', e.target.value)} />}</td>
        {!ro && <td className="pd-step-act"><button type="button" title="Move up" disabled={i === 0} onClick={() => { const n = [...steps]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; onChange(n) }}><I n="up" s={12} /></button><button type="button" title="Delete step" onClick={() => onChange(steps.filter((_, j) => j !== i))}><I n="trash" s={12} /></button></td>}
      </tr>)}</tbody></table>
    {!ro && <button type="button" className="pd-link sm" onClick={() => onChange([...steps, { step: '', expected: '' }])}>+ Add step</button>}
  </div>
}

function LinksSection({ id, ro }: { id: string; ro: boolean }) {
  const st = useStore()
  const { links, items, act } = st
  const out = links.filter(l => l.from === id), inc = links.filter(l => l.to === id)
  const rows: { l: Link; label: string; other: string; dir: 'out' | 'in' }[] = [
    ...out.map(l => ({ l, label: roleDef(l.role).name, other: l.to, dir: 'out' as const })),
    ...inc.map(l => ({ l, label: roleDef(l.role).opposite, other: l.from, dir: 'in' as const })),
  ].sort((a, b) => a.label.localeCompare(b.label))
  return <Section title="Linked Work Items" count={rows.length} right={!ro && <span className="pd-row-actions"><button type="button" className="pd-link sm" onClick={() => st.openDialog(close => <LinkDialog from={id} onClose={close} />)}>+ Add link</button></span>}>
    {rows.length === 0 ? <div className="pd-muted">No linked Work Items.</div> :
      <table className="pd-mini pd-links"><tbody>{rows.map(({ l, label, other, dir }) => {
        const o = items[other]
        return <tr key={l.from + l.role + l.to} className={l.suspect ? 'suspect' : ''}>
          <td className="pd-role">{label}</td>
          <td><ItemRef id={other} /></td>
          <td>{o && <Status type={o.type} s={o.status} />}</td>
          <td className="pd-row-actions">
            {l.suspect && <span className="pd-suspect" title={dir === 'out' ? `${other} has changed since this link was last reviewed` : `${id} has changed – the linked item should be reviewed`}><I n="warn" s={13} />suspect</span>}
            {l.suspect && !ro && <button type="button" className="pd-link sm" onClick={() => act(d => ops.clearSuspect(d, d.me, l), 'Suspect flag cleared')}>Clear</button>}
            {!ro && <button type="button" className="pd-x" title="Remove link" onClick={() => act(d => ops.removeLink(d, d.me, l), 'Link removed')}><I n="close" s={12} /></button>}
          </td></tr>
      })}</tbody></table>}
  </Section>
}

function TeamcenterSection({ w, ro }: { w: WorkItem; ro: boolean }) {
  const st = useStore()
  if (!st.db.integrations.teamcenter) return null
  const add = () => st.openDialog(close => <Dialog title="Link Teamcenter Object" icon="plug" onClose={close} width={600} footer={<Btn onClick={close}>Close</Btn>}>
    <p className="pd-muted">Search Teamcenter (Active Workspace) through the Linked Data integration and create an OSLC link.</p>
    <table className="pd-table"><thead><tr><th>Item ID</th><th>Name</th><th>Rev</th><th>Type</th><th /></tr></thead><tbody>
      {[['000231', 'Front Radar Sensor ARS540', 'B'], ['000245', 'Mono Camera MFC525', 'A'], ['000312', 'Brake Control Unit ESP 9.3', 'C'], ['000410', 'EPS Steering Rack Assembly', 'A'], ['000518', 'Driver Monitoring IR Camera', 'A'], ['000602', 'Instrument Cluster 12.3"', 'B'], ['000777', 'ADAS Domain Controller', 'D']].map(([i, n, r]) =>
        <tr key={i}><td>{i}</td><td>{n}</td><td>{r}</td><td>Item Revision</td><td><Btn small kind="primary" onClick={() => { st.act(d => { const x = d.items[w.id]; x.tcLinks = [...(x.tcLinks || []).filter(t => t.id !== i), { id: i, name: n, type: 'Item Revision', rev: r }] }, `Linked ${n} (${i}/${r}) to ${w.id}`); close() }}>Link</Btn></td></tr>)}
    </tbody></table>
  </Dialog>)
  return <Section title="Linked Data – Teamcenter" count={w.tcLinks?.length || 0} right={!ro && <button type="button" className="pd-link sm" onClick={add}>+ Link Teamcenter object</button>}>
    {!w.tcLinks?.length ? <div className="pd-muted">No Teamcenter objects linked.</div> : <table className="pd-mini"><tbody>{w.tcLinks.map(t => <tr key={t.id}><td><span className="pd-tc-ic">TC</span></td><td><b>{t.id}/{t.rev}</b> – {t.name}</td><td className="pd-muted">{t.type}</td><td className="pd-row-actions"><button type="button" className="pd-link sm" onClick={() => st.toast(`Opening ${t.name} in Active Workspace (demo)`, 'info')}>Open in Active Workspace</button>{!ro && <button type="button" className="pd-x" title="Remove" onClick={() => st.act(d => { d.items[w.id].tcLinks = (d.items[w.id].tcLinks || []).filter(x => x.id !== t.id) }, 'Teamcenter link removed')}><I n="close" s={12} /></button>}</td></tr>)}</tbody></table>}
  </Section>
}

function TestRecordsSection({ id }: { id: string }) {
  const { db, nav, user } = useStore()
  const [n, setN] = useState(1)
  const all = Object.values(db.runs).flatMap(r => r.records.filter(x => x.tc === id && x.result !== 'notrun').map(x => ({ r, x }))).sort((a, b) => (b.x.date || '').localeCompare(a.x.date || ''))
  const recs = n ? all.slice(0, n) : all
  const E = (f: string) => img('icons/default/enums/' + f)
  const RI: Record<string, string> = { passed: 'testrun_status_passed.png', failed: 'testrun_status_failed.png', blocked: 'testrun_status_blocked.png' }
  return <Section title="Test Records" count={all.length}>
    <div className="pd-trec-show">Show: <select value={n} onChange={e => setN(Number(e.target.value))} aria-label="Show">{[1, 5, 10, 0].map(v => <option key={v} value={v}>{v ? 'Last ' + v : 'All'}</option>)}</select></div>
    <table className="pd-trec"><thead><tr><th style={{ width: 110 }}>Test Result</th><th>Test Run</th><th style={{ width: 120 }}>Defects</th><th style={{ width: 90 }}>Duration</th><th style={{ width: 170 }}>Executed by</th><th style={{ width: 130 }}>Executed</th></tr></thead>
      <tbody>{recs.map(({ r, x }) => <tr key={r.id}>
        <td><span className={'pd-trec-r ' + x.result}><i />{RI[x.result] && <img src={E(RI[x.result])} alt="" />}{x.result[0].toUpperCase() + x.result.slice(1)}</span></td>
        <td><button type="button" className="pd-link" onClick={() => nav({ view: 'testrun', id: r.id })}><img className="pd-trec-ic" src={E('testrun_status_open2.png')} alt="" />{r.id} - {r.title}</button></td>
        <td>{x.defect && <ItemRef id={x.defect} showTitle={false} />}</td>
        <td>{x.duration ? x.duration.toFixed(3) + ' s' : ''}</td>
        <td><span className="pd-trec-by">{x.signed && <img src={img('ria/images/control/seal.png')} alt="" />}{user(x.by).name}</span></td>
        <td>{(x.date || '').slice(0, 16).replace('T', ' ')}</td>
      </tr>)}</tbody></table>
    {all.length === 0 && <div className="pd-muted pd-trec-none">No Test Records.</div>}
  </Section>
}

function RevisionsSection({ id }: { id: string }) {
  const { db } = useStore()
  const cs = db.commits.filter(c => c.items.includes(id)), mrs = db.mrs.filter(m => m.items.includes(id))
  if (!cs.length && !mrs.length) return null
  return <Section title="Linked Revisions & Merge Requests" count={cs.length + mrs.length}>
    <table className="pd-mini"><tbody>
      {cs.map(c => <tr key={c.hash}><td><I n="repo" /></td><td><code className="pd-code">{c.hash}</code></td><td>{c.message}</td><td className="pd-muted">{c.repo}</td><td className="pd-muted">{relTime(c.date)}</td></tr>)}
      {mrs.map(m => <tr key={m.id}><td><I n="branch" /></td><td><code className="pd-code">!{m.id}</code></td><td>{m.title}</td><td><span className={'pd-mr ' + m.status}>{m.status}</span></td><td className="pd-muted">{relTime(m.updated)}</td></tr>)}
    </tbody></table>
  </Section>
}

function AttachmentsSection({ w, ro }: { w: WorkItem; ro: boolean }) {
  const st = useStore()
  const inp = useRef<HTMLInputElement>(null)
  return <Section title="Attachments" count={w.attachments.length} right={!ro && <><input ref={inp} type="file" multiple hidden onChange={e => { const fs: File[] = Array.from((e.target as HTMLInputElement).files || []); if (fs.length) st.act(d => { fs.forEach(f => d.items[w.id].attachments.push({ id: uid('a'), name: f.name, size: f.size, author: d.me, date: ops.nowIso() })); ops.hist(d, { user: d.me, target: w.id, kind: 'attach', text: `attached ${fs.map(f => f.name).join(', ')} to ${w.id}`, project: w.project }) }, `${fs.length} file(s) attached`); e.target.value = '' }} /><button type="button" className="pd-link sm" onClick={() => inp.current?.click()}>+ Upload</button></>}>
    {w.attachments.length === 0 ? <div className="pd-muted">Drop files here or use Upload.</div> : <div className="pd-attach">{w.attachments.map(a => <div key={a.id} className="pd-attach-i"><I n="attach" /><span className="pd-attach-n">{a.name}</span><span className="pd-muted">{fileSize(a.size)} · <UserTag id={a.author} avatar={false} /> · {fmtDate(a.date)}</span>{!ro && <button type="button" className="pd-x" title="Delete attachment" onClick={() => st.act(d => { d.items[w.id].attachments = d.items[w.id].attachments.filter(x => x.id !== a.id) }, 'Attachment deleted')}><I n="close" s={12} /></button>}</div>)}</div>}
  </Section>
}

function CommentsSection({ w }: { w: WorkItem }) {
  const st = useStore()
  const [text, setText] = useState('')
  const [reply, setReply] = useState<string | null>(null)
  const [rtext, setRtext] = useState('')
  const can = !st.baseline
  const [ctitle, setCtitle] = useState('')
  const [ckey, setCkey] = useState(0)
  const post = () => { if (!text.trim()) return; const t = (ctitle.trim() ? ctitle.trim() + ': ' : '') + text.trim(); st.act(d => ops.addComment(d, d.me, w.id, t), 'Comment added'); setText(''); setCtitle(''); setCkey(k => k + 1) }
  return <Section title="Comments" count={w.comments.reduce((a, c) => a + 1 + c.replies.length, 0)}>
    <div className="pd-comments">
      {w.comments.map(c => <div key={c.id} className={'pd-comment' + (c.resolved ? ' resolved' : '')}>
        <div className="pd-comment-h"><Avatar u={st.user(c.author)} s={24} /><b>{st.user(c.author).name}</b><span className="pd-muted">{relTime(c.date)}</span>{c.resolved && <span className="pd-tag">Resolved</span>}
          <span className="pd-flex" />{can && <button type="button" className="pd-link sm" onClick={() => setReply(reply === c.id ? null : c.id)}>Reply</button>}{can && <button type="button" className="pd-link sm" onClick={() => st.act(d => { const x = d.items[w.id].comments.find(y => y.id === c.id); if (x) x.resolved = !x.resolved }, c.resolved ? 'Comment reopened' : 'Comment resolved')}>{c.resolved ? 'Reopen' : 'Resolve'}</button>}</div>
        <div className="pd-comment-t">{renderMentions(c.text)}</div>
        {c.replies.map(r => <div key={r.id} className="pd-comment reply"><div className="pd-comment-h"><Avatar u={st.user(r.author)} s={20} /><b>{st.user(r.author).name}</b><span className="pd-muted">{relTime(r.date)}</span></div><div className="pd-comment-t">{renderMentions(r.text)}</div></div>)}
        {reply === c.id && <div className="pd-comment-new reply"><textarea autoFocus rows={2} value={rtext} placeholder="Write a reply…" onChange={e => setRtext(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && rtext.trim()) { st.act(d => ops.addComment(d, d.me, w.id, rtext.trim(), c.id), 'Reply added'); setRtext(''); setReply(null) } }} /><Btn small kind="primary" disabled={!rtext.trim()} onClick={() => { st.act(d => ops.addComment(d, d.me, w.id, rtext.trim(), c.id), 'Reply added'); setRtext(''); setReply(null) }}>Reply</Btn></div>}
      </div>)}
      {can && <div className="pd-comment-compose"><div className="pd-nwi-ct"><label>Title:</label><input value={ctitle} onChange={e => setCtitle(e.target.value)} aria-label="Comment title" /></div>
        <div className="pd-nwi-cb"><PolarionRte key={ckey} html="" onChange={h => setText(stripHtml(h).trim())} small minHeight={90} /><div className="pd-comment-act"><Btn small kind="primary" disabled={!text.trim()} onClick={post}>Post Comment</Btn><span className="pd-muted pd-small">Use @name to mention a user</span></div></div></div>}
    </div>
  </Section>
}
const renderMentions = (t: string) => t.split(/(@\w+|DP-\d+)/g).map((p, i) => p.startsWith('@') ? <b key={i} className="pd-mention">{p}</b> : /^DP-\d+$/.test(p) ? <ItemRef key={i} id={p} showTitle={false} /> : p)

function HistoryTab({ id }: { id: string }) {
  const { db } = useStore()
  const hs = db.history.filter(h => h.target === id).slice().reverse()
  const [sel, setSel] = useState<number | null>(hs.find(h => h.field === 'description')?.rev ?? null)
  return <div className="pd-history">
    <table className="pd-table pd-hist-t"><thead><tr><th>Revision</th><th>Date</th><th>Author</th><th>Change</th></tr></thead><tbody>
      {hs.map(h => <tr key={h.rev} className={sel === h.rev ? 'sel' : ''} onClick={() => setSel(h.rev)}><td><code className="pd-code">{h.rev}</code></td><td>{fmtDateTime(h.date)}</td><td><UserTag id={h.user} /></td><td>{h.field ? <><b>{h.field}</b>{h.from !== undefined && h.field !== 'description' && <> : <s>{stripHtml(h.from || '—')}</s> → {stripHtml(h.to || '—')}</>}</> : h.text}</td></tr>)}
    </tbody></table>
    {sel !== null && (() => { const h = hs.find(x => x.rev === sel); if (!h || h.from === undefined || h.to === undefined) return <div className="pd-muted pd-pad">Select a field change to compare revisions.</div>; return <div className="pd-diffbox"><div className="pd-diff-h">Compare revision {h.rev - 1} ↔ {h.rev} · <b>{h.field}</b></div><div className="pd-diff">{wordDiff(stripHtml(h.from), stripHtml(h.to)).map((p, i) => <span key={i} className={'pd-d-' + p.k}>{p.t}</span>)}</div></div> })()}
  </div>
}

// ------------------------------------------------------------------ dialogs
export function SignDialog({ what, action, onClose, onSign }: { what: string; action: string; onClose: () => void; onSign: () => void }) {
  const { me } = useStore()
  const [meaning, setMeaning] = useState(action === 'Approve' ? 'Approved' : 'Reviewed')
  const [ok, setOk] = useState(false)
  return <Dialog title="Electronic Signature" icon="sign" onClose={onClose} width={480} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" icon="sign" disabled={!ok} onClick={onSign}>Sign</Btn></>}>
    <p>The workflow action <b>{action}</b> on <b>{what}</b> requires an electronic signature (21 CFR Part 11 / ISO 26262 confirmation).</p>
    <Field label="Signer"><span className="pd-usertag"><Avatar u={me} s={18} />{me.name} ({me.id})</span></Field>
    <Field label="Signature meaning"><select value={meaning} onChange={e => setMeaning(e.target.value)}><option>Approved</option><option>Reviewed</option><option>Authored</option><option>Verified</option></select></Field>
    <label className="pd-check"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} /> I confirm my identity and that this signature is the legally binding equivalent of my handwritten signature. <span className="pd-muted">(Re-authentication is simulated in this demo.)</span></label>
  </Dialog>
}
export function ResolutionDialog({ action, onClose, onOk }: { action: string; onClose: () => void; onOk: (r: string) => void }) {
  const [r, setR] = useState(action === 'Reject' ? 'Invalid' : 'Done')
  return <Dialog title={action} onClose={onClose} width={420} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={() => onOk(r)}>{action}</Btn></>}>
    <p>The workflow action requires the field <b>Resolution</b>.</p>
    <Field label="Resolution"><select autoFocus value={r} onChange={e => setR(e.target.value)}>{RESOLUTIONS.map(x => <option key={x}>{x}</option>)}</select></Field>
  </Dialog>
}
function AddApproverDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const st = useStore()
  const w = st.db.items[id]
  const [u, setU] = useState(st.db.users.find(x => !w.approvals.some(a => a.user === x.id))?.id || '')
  return <Dialog title="Request Approval" icon="users" onClose={onClose} width={420} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={!u} onClick={() => { st.act(d => ops.setApproval(d, d.me, id, 'waiting', u), `Approval requested from ${st.user(u).name}`); onClose() }}>Add</Btn></>}>
    <Field label="Approver"><select value={u} onChange={e => setU(e.target.value)}>{st.db.users.filter(x => !w.approvals.some(a => a.user === x.id)).map(x => <option key={x.id} value={x.id}>{x.name} – {x.role}</option>)}</select></Field>
    <p className="pd-muted">The approver is notified by e-mail and sees the request in the Work Item Approval Center of My Polarion.</p>
  </Dialog>
}
function LogWorkDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const st = useStore()
  const [h, setH] = useState(2), [c, setC] = useState(''), [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  return <Dialog title={'Log Work – ' + id} icon="clock" onClose={onClose} width={420} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={() => { st.act(d => { d.work.push({ id: uid('wr'), user: d.me, item: id, date, hours: h, comment: c }); const w = d.items[id]; ops.updateItem(d, d.me, id, { spent: (w.spent || 0) + h, remaining: Math.max(0, (w.remaining ?? w.estimate ?? 0) - h) }) }, `Logged ${h} h on ${id}`); onClose() }}>Log Work</Btn></>}>
    <Field label="Date"><input type="date" value={date} onChange={e => setDate(e.target.value)} /></Field>
    <Field label="Time spent (h)"><input type="number" min={0.25} step={0.25} value={h} onChange={e => setH(Number(e.target.value))} /></Field>
    <Field label="Comment"><input value={c} onChange={e => setC(e.target.value)} placeholder="What did you work on?" /></Field>
  </Dialog>
}

export function LinkDialog({ from, onClose, role: initialRole }: { from: string; onClose: () => void; role?: string }) {
  const st = useStore()
  const src = st.db.items[from]
  const roles = rolesFrom(src.type)
  const [role, setRole] = useState(initialRole || roles.find(r => r.id !== 'relates_to' && r.id !== 'parent' && r.id !== 'duplicates')?.id || 'relates_to')
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<string[]>([])
  const [crossProject, setCrossProject] = useState(false)
  const cands = useMemo(() => Object.values(st.db.items).filter(w => w.id !== from && (crossProject || w.project === src.project) && targetsAllowed(role, src.type, w.type) && !st.db.links.some(l => l.from === from && l.to === w.id && l.role === role) && (w.id + ' ' + w.title).toLowerCase().includes(q.toLowerCase())).slice(0, 60), [st.db, from, role, q, crossProject, src])
  return <Dialog title={`Link ${from} to…`} icon="link" onClose={onClose} width={640} footer={<><span className="pd-muted pd-flex">{sel.length} selected</span><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={!sel.length} onClick={() => { st.act(d => sel.forEach(t => ops.addLink(d, d.me, from, role, t)), `${sel.length} link(s) created`); onClose() }}>Link</Btn></>}>
    <div className="pd-linkdlg-top">
      <Field label="Link role"><select value={role} onChange={e => { setRole(e.target.value); setSel([]) }}>{roles.map(r => <option key={r.id} value={r.id}>{r.name} ({r.opposite})</option>)}</select></Field>
      <div className="pd-muted pd-small">{roleDef(role).description} Only Work Item types allowed by the link role rules of this project are listed.</div>
      <div className="pd-row"><input className="pd-in" autoFocus placeholder="Search by ID or title" value={q} onChange={e => setQ(e.target.value)} /><label className="pd-check"><input type="checkbox" checked={crossProject} onChange={e => setCrossProject(e.target.checked)} />Include other projects</label></div>
    </div>
    <div className="pd-pick">{cands.length === 0 ? <div className="pd-muted pd-pad">No Work Items match the link role rules for “{roleDef(role).name}”.</div> : cands.map(w => <label key={w.id} className={'pd-pick-row' + (sel.includes(w.id) ? ' on' : '')}><input type="checkbox" checked={sel.includes(w.id)} onChange={e => setSel(s => e.target.checked ? [...s, w.id] : s.filter(x => x !== w.id))} /><TypeIcon t={w.type} s={14} /><b>{w.id}</b><span>{w.title}</span><Status type={w.type} s={w.status} />{w.project !== src.project && <span className="pd-tag">{st.db.projects.find(p => p.id === w.project)?.name}</span>}</label>)}</div>
  </Dialog>
}

export function CreateItemDialog({ onClose, type: t0, linkTo, onCreated, plan, docInsert }: { onClose: () => void; type?: TypeId; linkTo?: { id: string; role?: string }; onCreated?: (id: string) => void; plan?: string; docInsert?: boolean }) {
  const st = useStore()
  const { project } = st
  const [type, setType] = useState<TypeId>(t0 || 'systemrequirement')
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [sev, setSev] = useState('')
  const [assignee, setAssignee] = useState(st.me.id)
  const src = linkTo ? st.db.items[linkTo.id] : undefined
  const autoRole = src ? (linkTo?.role || rolesFrom(type).find(r => r.id !== 'relates_to' && targetsAllowed(r.id, type, src.type))?.id || 'relates_to') : ''
  const create = (open: boolean) => {
    let nid = ''
    st.act(d => {
      nid = ops.createItem(d, d.me, project.id, { type, title: title.trim(), description: desc, severity: sev || undefined, assignee: assignee ? [assignee] : [], plannedIn: plan ? [plan] : [] })
      if (src) ops.addLink(d, d.me, nid, autoRole, src.id)
    }, `Work Item created`)
    onClose()
    if (nid) { onCreated?.(nid); if (open && !docInsert) st.nav({ view: 'workitem', id: nid }) }
  }
  return <Dialog title={docInsert ? 'Insert new Work Item' : 'Create Work Item'} icon="plus" onClose={onClose} width={620} footer={<><Btn onClick={onClose}>Cancel</Btn>{!docInsert && <Btn disabled={!title.trim()} onClick={() => create(false)}>Create</Btn>}<Btn kind="primary" disabled={!title.trim()} onClick={() => create(true)}>{docInsert ? 'Insert' : 'Create and Open'}</Btn></>}>
    <div className="pd-grid2">
      <Field label="Type"><select value={type} onChange={e => { setType(e.target.value as TypeId); setSev('') }}>{TYPES.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
      <Field label="Project"><span>{project.name}</span></Field>
      <Field label="Title" wide><input autoFocus value={title} onChange={e => setTitle(e.target.value)} placeholder={isReq(type) ? 'e.g. Rear cross-traffic alert' : 'Short summary'} onKeyDown={e => { if (e.key === 'Enter' && title.trim()) create(true) }} /></Field>
      <Field label="Description" wide><RichText html={desc} onChange={setDesc} placeholder={isReq(type) ? 'The system shall …' : 'Describe the work item'} minHeight={60} /></Field>
      <Field label="Severity"><select value={sev || severitiesFor(type)[isReq(type) ? 1 : 3].id} onChange={e => setSev(e.target.value)}>{severitiesFor(type).map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></Field>
      <Field label="Assignee"><select value={assignee} onChange={e => setAssignee(e.target.value)}><option value="">Unassigned</option>{st.db.users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
      {src && <Field label="Link" wide><span><b>{roleDef(autoRole).name}</b> <ItemRef id={src.id} /></span></Field>}
      {plan && <Field label="Planned In" wide><span>{st.db.plans[plan]?.name}</span></Field>}
    </div>
    <div className="pd-muted pd-small">Initial status: <b>{isReq(type) ? 'Draft' : 'Open'}</b> · ID is assigned automatically ({project.prefix}-{(st.db.counters[project.prefix] || 900) + 1})</div>
  </Dialog>
}

export function ImpactDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const st = useStore()
  const { links, items } = st
  const walk = (cur: string, dir: 'up' | 'down', depth: number, seen: Set<string>): ReactNode => {
    if (depth > 3) return null
    const ls = dir === 'up' ? links.filter(l => l.from === cur) : links.filter(l => l.to === cur)
    if (!ls.length) return null
    return <ul className="pd-impact">{ls.map(l => {
      const o = dir === 'up' ? l.to : l.from
      if (seen.has(o + dir)) return null
      const s2 = new Set(seen); s2.add(o + dir)
      const w = items[o]
      return <li key={l.from + l.role + l.to}><span className="pd-role">{dir === 'up' ? roleDef(l.role).name : roleDef(l.role).opposite}</span> <ItemRef id={o} onOpen={x => { onClose(); st.nav({ view: 'workitem', id: x }) }} /> {w && <Status type={w.type} s={w.status} />}{l.suspect && <span className="pd-suspect"><I n="warn" s={12} />suspect</span>}{walk(o, dir, depth + 1, s2)}</li>
    })}</ul>
  }
  return <Dialog title={'Impact Analysis – ' + id} icon="target" onClose={onClose} width={760} footer={<Btn kind="primary" onClick={onClose}>Close</Btn>}>
    <p className="pd-muted">Shows all Work Items that would be affected by a change of <ItemRef id={id} /> (downstream) and the items it depends on (upstream), up to 4 levels.</p>
    <div className="pd-impact-cols">
      <div><h4><I n="down" /> Downstream (impacted)</h4>{walk(id, 'down', 0, new Set([id + 'down'])) || <div className="pd-muted">No downstream items.</div>}</div>
      <div><h4><I n="up" /> Upstream (depends on)</h4>{walk(id, 'up', 0, new Set([id + 'up'])) || <div className="pd-muted">No upstream items.</div>}</div>
    </div>
  </Dialog>
}

export function itemHtml(w: WorkItem) {
  return `<html><head><meta charset="utf-8"><title>${w.id}</title></head><body style="font-family:Arial"><h1>${w.id} - ${w.title}</h1><p><b>Type:</b> ${typeDef(w.type).name} &nbsp; <b>Status:</b> ${statusOpt(w.type, w.status).name}</p><div>${w.description}</div>${w.steps ? '<h2>Test Steps</h2><table border="1" cellpadding="4"><tr><th>#</th><th>Step</th><th>Expected</th></tr>' + w.steps.map((s, i) => `<tr><td>${i + 1}</td><td>${s.step}</td><td>${s.expected}</td></tr>`).join('') + '</table>' : ''}<p style="color:#888">Exported from Polarion 2612 (demo)</p></body></html>`
}
export function exportItemPdf(w: WorkItem) {
  const win = window.open('', '_blank')
  if (!win) return
  win.document.write(itemHtml(w))
  win.document.close()
  win.focus()
  window.setTimeout(() => win.print(), 300)
}

// New Work Item form as Polarion 2612 opens it in the lower pane of the Work Items view:
// Save▾ / Cancel, "Title:" field, editable field grid, Description editor, Comments, Approvals and Linked Work Items rows.
export function NewWorkItemForm({ type, onDone }: { type: TypeId; onDone: (id: string | null) => void }) {
  const st = useStore()
  const { project, db, me } = st
  const req = isReq(type)
  const sevs = severitiesFor(type)
  const [title, setTitle] = useState('')
  const [sev, setSev] = useState(sevs[req ? 1 : 3]?.id || sevs[0].id)
  const [assignee, setAssignee] = useState('')
  const [category, setCategory] = useState('')
  const [target, setTarget] = useState('')
  const [asil, setAsil] = useState('')
  const [notCovered, setNotCovered] = useState(false)
  const [desc, setDesc] = useState('')
  const [cTitle, setCTitle] = useState('')
  const [cText, setCText] = useState('')
  const [apUser, setApUser] = useState('')
  const [approvers, setApprovers] = useState<string[]>([])
  const [role, setRole] = useState('relates_to')
  const [linkId, setLinkId] = useState('')
  const [linksNew, setLinksNew] = useState<{ role: string; to: string }[]>([])
  const releases = Object.values(db.plans).filter(p => p.project === project.id && p.template === 'release')
  const roles = LINK_ROLES
  const addLinkRow = () => { const t = linkId.trim().toUpperCase(); if (!t) return; if (!st.items[t]) { st.toast(t + ' does not exist', 'warn'); return } setLinksNew(l => [...l, { role, to: t }]); setLinkId('') }
  const save = (open: boolean) => {
    if (!title.trim()) { st.toast('Title is required', 'warn'); return }
    let nid = ''
    st.act(d => {
      nid = ops.createItem(d, d.me, project.id, { type, title: title.trim(), description: desc, severity: sev, assignee: assignee ? [assignee] : [d.me], custom: { ...(req ? { asil } : {}), ...(target ? { targetVersion: target } : {}), ...(notCovered ? { notCovered: true } : {}) }, categories: category ? [category] : [] } as Parameters<typeof ops.createItem>[3])
      if (cText.replace(/<[^>]*>/g, '').trim()) ops.addComment(d, d.me, nid, (cTitle ? '<b>' + esc(cTitle) + '</b><br>' : '') + cText)
      approvers.forEach(u => ops.setApproval(d, d.me, nid, 'waiting', u))
      linksNew.forEach(l => ops.addLink(d, d.me, nid, l.role, l.to))
    }, 'Work Item created')
    if (nid) { onDone(nid); if (open) st.nav({ view: 'workitem', id: nid }) }
  }
  const F = (label: string, v: ReactNode, r?: boolean) => <div className="pd-ff"><label>{r && <i>*</i>}{label}:</label><div className="pd-ff-v">{v}</div></div>
  const plus = (fn: () => void, t: string) => <button type="button" className="pd-nwi-plus" title={t} onClick={fn}><img src={img('ria/images/plus_icon.png')} alt={t} /></button>
  return <div className="pd-wiform pd-nwi">
    <div className="pd-tbar pd-wi-tbar">
      <Menu width={210} items={[{ label: 'Save', onClick: () => save(false) }, { label: 'Save and Open', onClick: () => save(true) }]} trigger={(_o, t) => <span className="pd-tb-group"><PTool icon={ACT('save.gif')} label="Save" title="Save (CTRL + S)" onClick={() => save(false)} /><PTool arrow title="Save options" onClick={t} /></span>} />
      <PTool icon={ACT('cancel.gif')} label="Cancel" onClick={() => onDone(null)} />
      <span className="pd-flex" />
      <PTool icon={img('ria/images/control/commentsScroll.png')} title="Comments" disabled />
      <PTool icon={img('ria/images/control/linksScroll.png')} title="Linked Work Items" disabled />
      <PTool icon={img('ria/images/control/topScroll.svg')} title="Top" disabled />
      <PSep />
      <PTool icon={img('ria/images/control/prev_wi.gif')} title="Previous Item" disabled />
      <PTool icon={img('ria/images/control/next_wi.gif')} title="Next Item" disabled />
    </div>
    <div className="pd-nwi-body">
      <div className="pd-nwi-title"><label>Title:</label><input autoFocus value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') save(false); if (e.key === 'Escape') onDone(null) }} aria-label="Title" /></div>
      <div className="pd-ff-grid pd-nwi-grid">
        <div className="pd-ff-col">
          {F('Type', <span className="pd-nwi-type"><TypeIcon t={type} s={16} /><b>{typeDef(type).name}</b></span>, true)}
          {F('Project', <b>{project.name}</b>)}
          {F('Author', <b>{st.user(me.id).name}</b>)}
          {F('Categories', <span className="pd-nwi-pick"><select value={category} onChange={e => setCategory(e.target.value)}><option value="">--</option>{['ACC', 'LKA', 'AEB', 'DMS', 'HMI', 'Safety', 'Security'].map(c => <option key={c}>{c}</option>)}</select>{plus(() => st.toast('Category added', 'info'), 'Add category')}</span>)}
          {F('Assignee(s)', <span className="pd-nwi-pick"><select value={assignee} onChange={e => setAssignee(e.target.value)}><option value="">-- automatic --</option>{db.users.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>{plus(() => st.toast('Add another assignee from the list', 'info'), 'Add assignee')}</span>)}
        </div>
        <div className="pd-ff-col">
          {F('Severity', <span className="pd-dwp-sel pd-nwi-sel"><Severity type={type} s={sev} /><select value={sev} onChange={e => setSev(e.target.value)} aria-label="Severity">{sevs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></span>, true)}
          {F('Status', <b className="pd-nwi-st"><Status type={type} s={req ? 'draft' : 'open'} /></b>, true)}
          {F('Resolution', <span />)}
          {F('Target Version', <span className="pd-nwi-pick"><select value={target} onChange={e => setTarget(e.target.value)}><option value="">--</option>{releases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></span>)}
          {req && F('ASIL', <span className="pd-nwi-pick"><select value={asil} onChange={e => setAsil(e.target.value)}><option value="">--</option>{ASIL.map(a => <option key={a}>{a}</option>)}</select></span>)}
          {type === 'systemrequirement' && F('Not Covered by Software Requirements', <input type="checkbox" checked={notCovered} onChange={e => setNotCovered(e.target.checked)} />)}
        </div>
      </div>
      <Section title="Description"><PolarionRte html={desc} onChange={setDesc} /></Section>
      <Section title="Comments"><div className="pd-nwi-ct"><label>Title:</label><input value={cTitle} onChange={e => setCTitle(e.target.value)} aria-label="Comment title" /></div><div className="pd-nwi-cb"><PolarionRte html={cText} onChange={setCText} small minHeight={130} /></div></Section>
      <Section title="Approvals">
        <table className="pd-nwi-tab"><thead><tr><th style={{ width: 200 }}>Approving User</th><th>State</th><th style={{ width: 70 }}>Actions</th></tr></thead><tbody>
          {approvers.map(u => <tr key={u}><td>{st.user(u).name}</td><td>Waiting</td><td><button type="button" className="pd-link sm" onClick={() => setApprovers(a => a.filter(x => x !== u))}>Remove</button></td></tr>)}
          <tr><td><select value={apUser} onChange={e => setApUser(e.target.value)}><option value="">--</option>{db.users.filter(x => !approvers.includes(x.id)).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></td><td><select disabled><option>Waiting</option></select></td><td>{plus(() => { if (apUser) { setApprovers(a => [...a, apUser]); setApUser('') } }, 'Add approver')}</td></tr>
        </tbody></table>
      </Section>
      <Section title="Linked Work Items">
        <table className="pd-nwi-tab"><thead><tr><th style={{ width: 70 }}>Suspect</th><th style={{ width: 200 }}>Role</th><th>Title</th><th style={{ width: 130 }}>Project</th><th style={{ width: 130 }}>Revision</th><th style={{ width: 100 }}>Status</th><th style={{ width: 100 }}>Assignee(s)</th><th style={{ width: 70 }}>Actions</th></tr></thead><tbody>
          {linksNew.map((l, i) => { const o = st.items[l.to]; return <tr key={i}><td><input type="checkbox" disabled /></td><td>{roleDef(l.role).name}</td><td><ItemRef id={l.to} /></td><td>{db.projects.find(p => p.id === o?.project)?.name}</td><td>Head</td><td>{o && <Status type={o.type} s={o.status} />}</td><td>{o?.assignee.map(x => st.user(x).name).join(', ')}</td><td><button type="button" className="pd-link sm" onClick={() => setLinksNew(ls => ls.filter((_, j) => j !== i))}>Remove</button></td></tr> })}
          <tr><td><input type="checkbox" aria-label="Suspect" /></td><td><select value={role} onChange={e => setRole(e.target.value)}>{roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></td><td><input value={linkId} onChange={e => setLinkId(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addLinkRow() }} placeholder={project.prefix + '-…'} aria-label="Linked Work Item ID" list="pd-nwi-ids" /><datalist id="pd-nwi-ids">{Object.values(st.items).filter(x => x.project === project.id).slice(0, 300).map(x => <option key={x.id} value={x.id}>{x.title}</option>)}</datalist></td><td /><td><select disabled><option>Head</option></select></td><td /><td /><td>{plus(addLinkRow, 'Add link')}</td></tr>
        </tbody></table>
      </Section>
    </div>
  </div>
}
