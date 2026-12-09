import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useStore, useDocOf } from './store'
import {
  ASIL, COMPONENTS, GEN_SEVERITY, GEN_STATUS, PRIORITY, REQ_SEVERITY, REQ_STATUS, TYPES, bubblesToQuery, fmtDate, isReq, roleDef, rpn, rpnTone,
  runQuery, severitiesFor, statusOpt, stripHtml, targetsAllowed, typeDef, actionsFor, type Bubble, type WorkItem,
} from './model'
import * as ops from './ops'
import { Btn, Dialog, Field, I, Menu, PTool, PSep, Severity, Status, TypeIcon, UserTag, download, relTime, type MenuItem } from './ui'
import { ACT, enumIcon, img, typeIcon } from './assets'
import { NewWorkItemForm, WorkItemForm } from './WorkItemForm'

type Col = { id: string; label: string; w?: number; render: (w: WorkItem, x: Ctx2) => ReactNode; sort?: (w: WorkItem, x: Ctx2) => string | number; edit?: 'title' | 'severity' | 'assignee' | 'status' }
interface Ctx2 { links: ReturnType<typeof useStore>['links']; docOf: (id: string) => string | undefined; docs: ReturnType<typeof useStore>['db']['docs']; plans: ReturnType<typeof useStore>['db']['plans']; userName: (id: string) => string }
const COLS: Col[] = [
  { id: 'id', label: 'ID', w: 104, render: w => <span className="pd-cell-id"><TypeIcon t={w.type} s={16} />{w.id}</span>, sort: w => w.id.replace(/\d+/, n => n.padStart(6, '0')) },
  { id: 'title', label: 'Title', render: w => <span className="pd-cell-title">{w.title}</span>, sort: w => w.title.toLowerCase(), edit: 'title' },
  { id: 'type', label: 'Type', w: 150, render: w => typeDef(w.type).name, sort: w => w.type },
  { id: 'status', label: 'Status', w: 104, render: w => <Status type={w.type} s={w.status} />, sort: w => w.status, edit: 'status' },
  { id: 'severity', label: 'Severity', w: 110, render: w => <Severity type={w.type} s={w.severity} />, sort: w => severitiesFor(w.type).findIndex(s => s.id === w.severity), edit: 'severity' },
  { id: 'priority', label: 'Priority', w: 64, render: w => <span className="pd-enum"><img className="pd-enum-ic" src={enumIcon(w.priority, 'priority')} alt="" />{(PRIO_VAL[w.priority] ?? 50).toFixed(1)}</span>, sort: w => PRIORITY.findIndex(p => p.id === w.priority) },
  { id: 'assignees', label: 'Assignee(s)', w: 110, render: (w, x) => w.assignee.map(a => x.userName(a)).join(', '), sort: w => w.assignee[0] || '' },
  { id: 'initialEstimate', label: 'Initial Estimate', w: 100, render: w => (w.estimate ? w.estimate + 'h' : ''), sort: w => w.estimate || 0 },
  { id: 'remainingEstimate', label: 'Remaining Estimate', w: 100, render: w => (w.remaining ? w.remaining + 'h' : ''), sort: w => w.remaining || 0 },
  { id: 'assignee', label: 'Assignee', w: 150, render: w => <UserTag id={w.assignee[0]} />, sort: w => w.assignee[0] || '', edit: 'assignee' },
  { id: 'author', label: 'Author', w: 140, render: w => <UserTag id={w.author} />, sort: w => w.author },
  { id: 'asil', label: 'ASIL', w: 76, render: w => w.custom.asil ? <span className={'pd-asil a' + String(w.custom.asil).slice(-1)}>{String(w.custom.asil).replace('ASIL ', '')}</span> : '', sort: w => String(w.custom.asil || '') },
  { id: 'component', label: 'Component', w: 96, render: w => String(w.custom.component || ''), sort: w => String(w.custom.component || '') },
  { id: 'verification', label: 'Verification', w: 100, render: w => String(w.custom.verificationMethod || ''), sort: w => String(w.custom.verificationMethod || '') },
  { id: 'rpn', label: 'RPN', w: 64, render: w => w.type === 'risk' ? <span className={'pd-rpn ' + rpnTone(rpn(w))}>{rpn(w)}</span> : '', sort: w => rpn(w) },
  { id: 'links', label: 'Links', w: 70, render: (w, x) => { const n = x.links.filter(l => l.from === w.id || l.to === w.id).length; const s = x.links.some(l => l.suspect && l.from === w.id); return <span className="pd-links-cell">{n}{s && <I n="warn" s={12} className="pd-warn-ic" />}</span> }, sort: (w, x) => x.links.filter(l => l.from === w.id || l.to === w.id).length },
  { id: 'plannedIn', label: 'Planned In', w: 110, render: (w, x) => w.plannedIn.map(p => x.plans[p]?.name || p).join(', '), sort: w => w.plannedIn.join() },
  { id: 'document', label: 'Document', w: 170, render: (w, x) => x.docs[x.docOf(w.id) || '']?.title || '', sort: (w, x) => x.docOf(w.id) || '' },
  { id: 'due', label: 'Due Date', w: 100, render: w => fmtDate(w.due), sort: w => w.due || '' },
  { id: 'updated', label: 'Updated', w: 110, render: w => relTime(w.updated), sort: w => w.updated },
  { id: 'created', label: 'Created', w: 120, render: w => isoMin(w.created), sort: w => w.created },
]
const DEFAULT_COLS = ['id', 'title', 'status', 'priority', 'severity', 'assignees', 'plannedIn', 'initialEstimate', 'remainingEstimate', 'created']
const PRIO_VAL: Record<string, number> = { highest: 90, high: 70, medium: 50, low: 30, lowest: 10 }
/** "2026-12-01 06:00" as shown in Polarion tables. */
const isoMin = (iso?: string) => { if (!iso) return ''; const d = new Date(iso); if (isNaN(d.getTime())) return iso; const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}` }

const BUBBLE_FIELDS: { id: string; label: string; options: () => { id: string; name: string }[] }[] = [
  { id: 'type', label: 'Type', options: () => TYPES.map(t => ({ id: t.id, name: t.name })) },
  { id: 'status', label: 'Status', options: () => [...REQ_STATUS, ...GEN_STATUS.filter(s => s.id !== 'rejected')] },
  { id: 'severity', label: 'Severity', options: () => [...REQ_SEVERITY, ...GEN_SEVERITY] },
  { id: 'priority', label: 'Priority', options: () => PRIORITY },
  { id: 'asil', label: 'ASIL', options: () => ASIL.map(a => ({ id: a.replace(' ', '_'), name: a })) },
  { id: 'component', label: 'Component', options: () => COMPONENTS.map(a => ({ id: a, name: a })) },
]

export function useQueryResult(query: string, scopeProject = true) {
  const { items, links, project, db } = useStore()
  const docOf = useDocOf()
  const me = db.me
  return useMemo(() => {
    const q = query.replace(/\$me/g, me)
    const scoped = scopeProject && !/project(\.id)?:/.test(q) ? Object.values(items).filter(w => w.project === project.id) : Object.values(items)
    return runQuery(scoped, q, { links, items, docOf })
  }, [query, items, links, project.id, docOf, scopeProject, me])
}

export function WorkItemsView() {
  const st = useStore()
  const { route, db, links, items, canEdit } = st
  const docOf = useDocOf()
  const initialType = route.sub?.startsWith('type:') ? route.sub.slice(5) : ''
  const [bubbles, setBubbles] = useState<Bubble[]>(initialType ? [{ field: 'type', values: [initialType] }] : [])
  const [text, setText] = useState('')
  const initialQ = route.sub?.startsWith('q:') ? route.sub.slice(2) : ''
  const [lucene, setLucene] = useState(!!initialQ)
  const [luceneText, setLuceneText] = useState(initialQ)
  const [mode, setMode] = useState<'table' | 'tree' | 'matrix'>('table')
  const [cols, setCols] = useState<string[]>(DEFAULT_COLS)
  const [sort, setSort] = useState<{ col: string; dir: 1 | -1 }>({ col: 'id', dir: 1 })
  const [selected, setSelected] = useState<string | null>(route.id || null)
  const [checked, setChecked] = useState<string[]>([])
  const [split, setSplit] = useState(46)
  const [savedName, setSavedName] = useState('')
  const [editCell, setEditCell] = useState<{ id: string; col: string } | null>(null)
  useEffect(() => {
    const t = route.sub?.startsWith('type:') ? route.sub.slice(5) : ''
    const q = route.sub?.startsWith('q:') ? route.sub.slice(2) : ''
    setBubbles(t ? [{ field: 'type', values: [t] }] : []); setLucene(!!q); setLuceneText(q); setSavedName(db.queries.find(x => x.query === q)?.name || ''); setChecked([])
  }, [route.sub]) // eslint-disable-line react-hooks/exhaustive-deps
  const query = lucene ? luceneText : bubblesToQuery(bubbles, text)
  const result = useQueryResult(query)
  const x: Ctx2 = { links, docOf, docs: db.docs, plans: db.plans, userName: (id: string) => st.user(id).name }
  const sorted = useMemo(() => {
    const c = COLS.find(k => k.id === sort.col) || COLS[0]
    return [...result].sort((a, b) => { const va = c.sort ? c.sort(a, x) : 0, vb = c.sort ? c.sort(b, x) : 0; return (va < vb ? -1 : va > vb ? 1 : 0) * sort.dir })
  }, [result, sort, links]) // eslint-disable-line react-hooks/exhaustive-deps
  const sel = selected && items[selected] ? selected : null
  const tableRef = useRef<HTMLDivElement>(null)
  const onKey = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return
    const i = sorted.findIndex(w => w.id === sel)
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelected(sorted[Math.min(sorted.length - 1, i + 1)]?.id || null) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSelected(sorted[Math.max(0, i - 1)]?.id || null) }
    if (e.key === 'Enter' && sel) st.nav({ view: 'workitem', id: sel })
  }
  const visibleCols = cols.map(c => COLS.find(k => k.id === c)!).filter(Boolean)
  const loadSaved = (q: string, name: string) => { setLucene(true); setLuceneText(q); setSavedName(name) }
  const startDrag = (e: React.MouseEvent) => {
    const host = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect()
    const mv = (ev: MouseEvent) => setSplit(Math.min(80, Math.max(18, ((ev.clientY - host.top) / host.height) * 100)))
    const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up) }
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up)
  }
  const quickType = ((bubbles.find(b => b.field === 'type')?.values[0]) || 'systemrequirement') as WorkItem['type']
  const [newType, setNewType] = useState<WorkItem['type'] | null>(null)
  const create = (t: string) => { if (!canEdit) { st.toast('You have no permission to create Work Items', 'warn'); return } setNewType(t as WorkItem['type']) }
  const exportItems: MenuItem[] = [
    { label: 'Export to Excel (round-trip)', icon: 'download', onClick: () => { download('workitems.csv', toCsv(sorted, visibleCols, x), 'text/csv'); st.toast(`${sorted.length} Work Items exported to workitems.csv`) } },
    { label: 'Export to Word (table)', icon: 'download', onClick: () => { download('workitems.doc', '<html><meta charset="utf-8"><body><table border="1" cellpadding="4"><tr>' + visibleCols.map(c => `<th>${c.label}</th>`).join('') + '</tr>' + sorted.map(w => '<tr>' + visibleCols.map(c => `<td>${cellText(c, w, x)}</td>`).join('') + '</tr>').join('') + '</table></body></html>', 'application/msword'); st.toast('workitems.doc downloaded') } },
    { label: 'Export to PDF', icon: 'download', onClick: () => window.print() },
    { label: 'Export to ReqIF', icon: 'download', onClick: () => { download('workitems.reqif', reqif(sorted), 'application/xml'); st.toast('ReqIF exchange file created') } },
    { label: '', sep: true },
    { label: 'Import from Excel…', icon: 'upload', disabled: !canEdit, onClick: () => st.openDialog(close => <ImportExcelDialog onClose={close} />) },
  ]

  return <div className="pd-wi" onKeyDown={onKey} tabIndex={-1}>
    <div className="pd-tbar pd-wi-tbar">
      {canEdit && <>
        <PTool icon={typeIcon(quickType)} plus title={'Create ' + typeDef(quickType).name} onClick={() => create(quickType)} />
        <PTool icon={typeIcon('systemtestcase')} plus title="Create System Test Case" onClick={() => create('systemtestcase')} />
        <Menu width={230} items={TYPES.map(t => ({ label: t.name, icon: <TypeIcon t={t.id} s={14} />, onClick: () => create(t.id) }))} trigger={(_o, t) => <PTool icon={img('ria/images/createBtn.png')} arrow title="Create" onClick={t} />} />
      </>}
      <Menu width={250} items={[
        { label: 'Bulk Edit' + (checked.length ? ` (${checked.length})` : ''), icon: 'edit', disabled: !canEdit || !checked.length, onClick: () => st.openDialog(close => <BulkEditDialog ids={checked} onClose={close} />) },
        { label: 'Customize Table…', icon: 'columns', onClick: () => st.openDialog(close => <ColumnsDialog cols={cols} onClose={close} onSave={setCols} />) },
        { label: '', sep: true },
        ...exportItems,
      ]} trigger={(_o, t) => <PTool icon={ACT('actions.png')} arrow title="Actions" onClick={t} />} />
      <PSep />
      <span className="pd-tb-group"><PTool icon={ACT('save.gif')} label="Save" disabled /><PTool arrow disabled title="Save options" /></span>
      <PTool icon={ACT('cancel.gif')} label="Cancel" disabled />
      <div className="pd-qbox">
        {lucene ? <input className="pd-qbox-lucene" value={luceneText} onChange={e => { setLuceneText(e.target.value); setSavedName('') }} spellCheck={false} placeholder="type:systemrequirement AND status:draft" aria-label="Query" /> : <>
          <Menu width={200} items={BUBBLE_FIELDS.filter(f => !bubbles.some(b => b.field === f.id)).map(f => ({ label: f.label, onClick: () => setBubbles(bs => [...bs, { field: f.id, values: [] }]) }))} trigger={(_o, t) => <button type="button" className="pd-qbox-add" title="Add criterion" onClick={t}><img src={img('ria/images/bubble_panel/addBubble.png')} alt="Add criterion" /></button>} />
          {bubbles.map((b, i) => <BubbleChip key={b.field + i} b={b} onChange={nb => setBubbles(bs => bs.map((x2, j) => (j === i ? nb : x2)))} onRemove={() => setBubbles(bs => bs.filter((_, j) => j !== i))} />)}
          <input className="pd-qbox-text" value={text} onChange={e => setText(e.target.value)} aria-label="Search text" />
        </>}
        <Menu align="right" width={300} items={() => [
          { label: 'Saved Queries', header: true },
          ...db.queries.map(q => ({ label: q.name, icon: q.shared ? 'users' : 'me', onClick: () => loadSaved(q.query, q.name) })),
          { label: '', sep: true },
          { label: lucene ? 'Use Visual Query Builder' : 'Edit as Lucene Query', icon: 'code', onClick: () => { if (!lucene) setLuceneText(query); setLucene(!lucene) } },
          { label: 'Save current query…', icon: 'save', onClick: () => { const n = window.prompt('Name of the saved query', savedName || 'My query'); if (n) st.act(d => { d.queries.push({ id: 'q' + Date.now(), name: n, query, shared: false }) }, 'Query saved') } },
        ]} trigger={(_o, t) => <button type="button" className="pd-qbox-menu" title="Saved queries" onClick={t}><img src={img('ria/images/bubble_panel/savedQueriesMenu.png')} alt="Saved queries" /></button>} />
      </div>
      <button type="button" className="pd-qbox-go" title="Search"><img src={img('ria/images/searchButtonIcon.png')} alt="Search" /></button>
      <div className="pd-found"><span>{sorted.length} found</span>{savedName ? <b title={savedName}>{savedName}</b> : <button type="button" onClick={() => st.toast('All ' + sorted.length + ' Work Items are loaded.', 'info')}>Load all</button>}</div>
      <span className="pd-flex" />
      <PTool icon={img('ria/images/table/vertical.png')} arrow title="Customize Table" onClick={() => st.openDialog(close => <ColumnsDialog cols={cols} onClose={close} onSave={setCols} />)} />
      <PSep />
      <span className="pd-tb-group">
        <PTool icon={img('ria/images/details/table.gif')} on={mode === 'table'} title="Table" onClick={() => setMode('table')} />
        <PTool icon={img('ria/images/details/treetable.gif')} on={mode === 'tree'} title="Tree" onClick={() => setMode('tree')} />
        <Menu align="right" width={170} items={[{ label: 'Table', onClick: () => setMode('table') }, { label: 'Tree', onClick: () => setMode('tree') }, { label: 'Matrix', onClick: () => setMode('matrix') }]} trigger={(_o, t) => <PTool arrow on={mode === 'matrix'} title="More views" onClick={t} />} />
      </span>
      <PSep />
      <PTool icon={ACT('refreshBtn.png')} arrow title="Refresh" onClick={() => st.toast('Work Items refreshed', 'info')} />
    </div>
    {mode === 'matrix' ? <MatrixView /> :
      <div className="pd-split">
        <div className="pd-split-a" style={{ height: sel || newType ? split + '%' : '100%' }} ref={tableRef}>
          {mode === 'table' ? <table className="pd-table pd-wit pd-ptable">
            <thead><tr><th className="pd-lnk" /><th className="pd-chk"><input type="checkbox" aria-label="Select all" checked={checked.length > 0 && checked.length === sorted.length} onChange={e => setChecked(e.target.checked ? sorted.map(w => w.id) : [])} /></th>
              {visibleCols.map(c => <th key={c.id} style={c.w ? { width: c.w } : undefined} onClick={() => setSort(s => ({ col: c.id, dir: s.col === c.id ? (s.dir === 1 ? -1 : 1) : 1 }))} className="pd-sortable"><span className="pd-th-l">{c.label}</span>{sort.col === c.id && <img className="pd-th-sort" src={img(sort.dir === 1 ? 'ria/images/treetable/ascending.gif' : 'ria/images/treetable/descending.gif')} alt="" />}</th>)}<th className="pd-fill" /></tr></thead>
            <tbody>{sorted.map(w => <tr key={w.id} className={(sel === w.id ? 'sel ' : '') + (checked.includes(w.id) ? 'chk' : '')} onClick={() => { setNewType(null); setSelected(w.id) }} onDoubleClick={() => st.nav({ view: 'workitem', id: w.id })}>
              <td className="pd-lnk" onClick={e => { e.stopPropagation(); try { navigator.clipboard.writeText(location.href.replace(/workitems.*$/, 'workitem/' + w.id)) } catch { /* clipboard blocked */ } st.toast('Link to ' + w.id + ' copied', 'info') }} title="Copy link"><img src={img('ria/images/linking/link.png')} alt="" /></td>
              <td className="pd-chk" onClick={e => e.stopPropagation()}><input type="checkbox" aria-label={'Select ' + w.id} checked={checked.includes(w.id)} onChange={e => setChecked(c => e.target.checked ? [...c, w.id] : c.filter(y => y !== w.id))} /></td>
              {visibleCols.map(c => <td key={c.id} onDoubleClick={e => { if (c.edit && canEdit) { e.stopPropagation(); setEditCell({ id: w.id, col: c.id }) } }} className={c.edit && canEdit ? 'pd-editable' : ''}>
                {editCell && editCell.id === w.id && editCell.col === c.id ? <InlineEditor w={w} col={c.edit!} onDone={() => setEditCell(null)} /> : c.render(w, x)}
              </td>)}<td className="pd-fill" />
            </tr>)}</tbody>
          </table> : <TreeTable items={sorted} sel={sel} onSel={setSelected} />}
          {sorted.length === 0 && <div className="pd-empty"><I n="search" s={28} /><b>No Work Items match the query</b><code className="pd-code">{query}</code></div>}
        </div>
        {newType ? <><div className="pd-splitter" onMouseDown={startDrag} title="Drag to resize" /><div className="pd-split-b"><NewWorkItemForm key={newType} type={newType} onDone={id => { setNewType(null); if (id) setSelected(id) }} /></div></> : sel && <><div className="pd-splitter" onMouseDown={startDrag} title="Drag to resize" /><div className="pd-split-b"><WorkItemForm id={sel} onOpenFull={() => st.nav({ view: 'workitem', id: sel })} onNavigate={setSelected} /></div></>}
      </div>}
  </div>
}

function cellText(c: Col, w: WorkItem, x: Ctx2) {
  switch (c.id) {
    case 'id': return w.id
    case 'type': return typeDef(w.type).name
    case 'status': return statusOpt(w.type, w.status).name
    case 'severity': return severitiesFor(w.type).find(s => s.id === w.severity)?.name || w.severity
    case 'assignee': case 'author': return (c.id === 'author' ? w.author : w.assignee[0]) || ''
    case 'rpn': return w.type === 'risk' ? String(rpn(w)) : ''
    case 'links': return String(x.links.filter(l => l.from === w.id || l.to === w.id).length)
    case 'updated': return w.updated.slice(0, 10)
    case 'created': return w.created.slice(0, 10)
    case 'document': return x.docs[x.docOf(w.id) || '']?.title || ''
    case 'plannedIn': return w.plannedIn.join(' ')
    case 'asil': return String(w.custom.asil || '')
    case 'component': return String(w.custom.component || '')
    case 'verification': return String(w.custom.verificationMethod || '')
    case 'priority': return w.priority
    case 'due': return (w.due || '').slice(0, 10)
    default: return w.title
  }
}
function toCsv(rows: WorkItem[], cols: Col[], x: Ctx2) {
  const q = (s: string) => '"' + s.replace(/"/g, '""') + '"'
  return [[...cols.map(c => c.label), 'Description'].map(q).join(','), ...rows.map(w => [...cols.map(c => cellText(c, w, x)), stripHtml(w.description)].map(q).join(','))].join('\n')
}
function reqif(rows: WorkItem[]) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<REQ-IF xmlns="http://www.omg.org/spec/ReqIF/20110401/reqif.xsd">\n  <THE-HEADER><REQ-IF-HEADER IDENTIFIER="polarion-export"><TITLE>Polarion 2612 ReqIF export</TITLE></REQ-IF-HEADER></THE-HEADER>\n  <CORE-CONTENT><REQ-IF-CONTENT><SPEC-OBJECTS>\n${rows.map(w => `    <SPEC-OBJECT IDENTIFIER="${w.id}" LONG-NAME="${w.title.replace(/"/g, '&quot;')}"><VALUES><ATTRIBUTE-VALUE-STRING THE-VALUE="${stripHtml(w.description).replace(/"/g, '&quot;')}"/></VALUES></SPEC-OBJECT>`).join('\n')}\n  </SPEC-OBJECTS></REQ-IF-CONTENT></CORE-CONTENT>\n</REQ-IF>\n`
}

function BubbleChip({ b, onChange, onRemove }: { b: Bubble; onChange: (b: Bubble) => void; onRemove: () => void }) {
  const f = BUBBLE_FIELDS.find(x => x.id === b.field)
  const [open, setOpen] = useState(b.values.length === 0)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  if (!f) return null
  const opts = f.options()
  const names = b.values.map(v => opts.find(o => o.id === v)?.name || v)
  return <div className="pd-bubble" ref={ref}>
    <button type="button" className="pd-bubble-l" onClick={() => setOpen(!open)}><b>{f.label}:</b> {names.length ? names.join(', ') : <i>any</i>}</button>
    <button type="button" className="pd-bubble-x" onClick={onRemove} aria-label="Remove criterion"><I n="close" s={10} /></button>
    {open && <div className="pd-bubble-pop">{opts.map(o => <label key={o.id}><input type="checkbox" checked={b.values.includes(o.id)} onChange={e => onChange({ ...b, values: e.target.checked ? [...b.values, o.id] : b.values.filter(v => v !== o.id) })} />{b.field === 'type' && <TypeIcon t={o.id} s={14} />}{o.name}</label>)}</div>}
  </div>
}

function InlineEditor({ w, col, onDone }: { w: WorkItem; col: 'title' | 'severity' | 'assignee' | 'status'; onDone: () => void }) {
  const st = useStore()
  const [v, setV] = useState(col === 'title' ? w.title : col === 'severity' ? w.severity : col === 'assignee' ? w.assignee[0] || '' : '')
  const commit = (val: string) => {
    if (col === 'status') { if (val) st.act(d => ops.runAction(d, d.me, w.id, val), `${w.id}: status changed`) }
    else st.act(d => ops.updateItem(d, d.me, w.id, col === 'title' ? { title: val } : col === 'severity' ? { severity: val } : { assignee: val ? [val] : [] }), `${w.id} updated`)
    onDone()
  }
  if (col === 'title') return <input className="pd-inline" autoFocus value={v} onChange={e => setV(e.target.value)} onBlur={() => commit(v)} onKeyDown={e => { if (e.key === 'Enter') commit(v); if (e.key === 'Escape') onDone() }} onClick={e => e.stopPropagation()} />
  const options = col === 'severity' ? severitiesFor(w.type).map(o => ({ id: o.id, name: o.name })) : col === 'assignee' ? st.db.users.map(u => ({ id: u.id, name: u.name })) : actionsFor(w.type, w.status).map(a => ({ id: a.id, name: a.name + ' → ' + statusOpt(w.type, a.to).name }))
  return <select className="pd-inline" autoFocus value={v} onChange={e => commit(e.target.value)} onBlur={onDone} onClick={e => e.stopPropagation()}>{col === 'status' && <option value="">{statusOpt(w.type, w.status).name} (choose action)</option>}{options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
}

const TREE_ROLES = ['parent', 'refines', 'verifies', 'implements', 'assesses', 'mitigates']
function TreeTable({ items, sel, onSel }: { items: WorkItem[]; sel: string | null; onSel: (id: string) => void }) {
  const { links, items: all } = useStore()
  const [roles, setRoles] = useState<string[]>(['refines', 'verifies', 'implements', 'parent'])
  const [closed, setClosed] = useState<Record<string, boolean>>({})
  const inSet = new Set(items.map(w => w.id))
  const childrenOf = (id: string) => links.filter(l => l.to === id && roles.includes(l.role)).map(l => ({ id: l.from, role: l.role }))
  const roots = items.filter(w => !links.some(l => l.from === w.id && roles.includes(l.role) && inSet.has(l.to)))
  const rows: ReactNode[] = []
  const visit = (id: string, depth: number, role: string | null, path: Set<string>) => {
    const w = all[id]
    if (!w || path.has(id) || depth > 5) return
    const kids = childrenOf(id)
    const key = [...path, id].join('>')
    const isClosed = closed[key] ?? depth >= 2
    rows.push(<tr key={key} className={sel === id ? 'sel' : ''} onClick={() => onSel(id)}>
      <td style={{ paddingLeft: 8 + depth * 18 }}>
        {kids.length ? <button type="button" className="pd-tw" onClick={e => { e.stopPropagation(); setClosed(c => ({ ...c, [key]: !isClosed })) }}><I n={isClosed ? 'right' : 'down'} s={11} /></button> : <span className="pd-tw" />}
        {role && <span className="pd-role sm">{roleDef(role).opposite}</span>}<span className="pd-cell-id"><TypeIcon t={w.type} s={14} />{w.id}</span> {w.title}{!inSet.has(id) && <span className="pd-tag light">outside query</span>}
      </td><td><Status type={w.type} s={w.status} /></td><td><UserTag id={w.assignee[0]} /></td></tr>)
    if (!isClosed) { const p2 = new Set(path); p2.add(id); kids.forEach(k => visit(k.id, depth + 1, k.role, p2)) }
  }
  roots.forEach(r => visit(r.id, 0, null, new Set()))
  return <div>
    <div className="pd-tree-roles">Show children linked by: {TREE_ROLES.map(r => <label key={r} className="pd-check"><input type="checkbox" checked={roles.includes(r)} onChange={e => setRoles(rs => e.target.checked ? [...rs, r] : rs.filter(x => x !== r))} />{roleDef(r).opposite}</label>)}</div>
    <table className="pd-table pd-tree-t"><thead><tr><th>Work Item</th><th style={{ width: 130 }}>Status</th><th style={{ width: 160 }}>Assignee</th></tr></thead><tbody>{rows}</tbody></table>
  </div>
}

export function MatrixView({ compactTitle }: { compactTitle?: boolean }) {
  const st = useStore()
  const { items, links, project, canEdit } = st
  const [rowType, setRowType] = useState('systemrequirement')
  const [colType, setColType] = useState('systemtestcase')
  const [role, setRole] = useState('verifies')
  const [gaps, setGaps] = useState(false)
  const [hover, setHover] = useState<{ r: string; c: string } | null>(null)
  const rowsAll = Object.values(items).filter(w => w.project === project.id && w.type === rowType)
  const cols = Object.values(items).filter(w => w.project === project.id && w.type === colType)
  const linked = (r: string, c: string) => links.find(l => l.role === role && ((l.from === c && l.to === r) || (l.from === r && l.to === c)))
  const rows = gaps ? rowsAll.filter(r => !cols.some(c => linked(r.id, c.id))) : rowsAll
  const covered = rowsAll.filter(r => cols.some(c => linked(r.id, c.id))).length
  const toggle = (r: WorkItem, c: WorkItem) => {
    if (!canEdit) { st.toast(st.readOnlyReason, 'warn'); return }
    const l = linked(r.id, c.id)
    if (l) { st.act(d => ops.removeLink(d, d.me, l), `Link removed: ${l.from} ${roleDef(role).name} ${l.to}`); return }
    const [from, to] = targetsAllowed(role, c.type, r.type) ? [c, r] : targetsAllowed(role, r.type, c.type) ? [r, c] : [null, null]
    if (!from || !to) { st.toast(`The link role "${roleDef(role).name}" is not allowed between ${typeDef(c.type).name} and ${typeDef(r.type).name}`, 'warn'); return }
    st.act(d => ops.addLink(d, d.me, from.id, role, to.id), `Linked ${from.id} ${roleDef(role).name} ${to.id}`)
  }
  return <div className="pd-matrix-wrap">
    <div className="pd-matrix-cfg">
      <Field label="Rows"><select value={rowType} onChange={e => setRowType(e.target.value)}>{TYPES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
      <Field label="Columns"><select value={colType} onChange={e => setColType(e.target.value)}>{TYPES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
      <Field label="Link role"><select value={role} onChange={e => setRole(e.target.value)}>{['verifies', 'refines', 'implements', 'assesses', 'mitigates', 'tracks', 'affects', 'relates_to'].map(r => <option key={r} value={r}>{roleDef(r).name}</option>)}</select></Field>
      <label className="pd-check"><input type="checkbox" checked={gaps} onChange={e => setGaps(e.target.checked)} />Show only rows without links</label>
      <span className="pd-flex" />
      <div className="pd-cov"><b>{rowsAll.length ? Math.round((covered / rowsAll.length) * 100) : 0}%</b> of {typeDef(rowType).name}s have a “{roleDef(role).name}” link ({covered}/{rowsAll.length})</div>
    </div>
    {!compactTitle && <div className="pd-muted pd-small pd-pad-x">Click an empty cell to create a link, click a marked cell to remove it. Suspect links are shown in orange.</div>}
    <div className="pd-matrix-scroll">
      <table className="pd-matrix">
        <thead><tr><th className="pd-mx-corner">{typeDef(rowType).name} \ {typeDef(colType).name}</th>{cols.map(c => <th key={c.id} className={'pd-mx-col' + (hover?.c === c.id ? ' hl' : '')} title={c.title}><div><TypeIcon t={c.type} s={12} />{c.id}</div><span>{c.title}</span></th>)}<th className="pd-mx-col pd-mx-sum">Σ</th></tr></thead>
        <tbody>{rows.map(r => { const n = cols.filter(c => linked(r.id, c.id)).length; return <tr key={r.id} className={n === 0 ? 'gap' : ''}>
          <th className={'pd-mx-row' + (hover?.r === r.id ? ' hl' : '')}><button type="button" className="pd-link" onClick={() => st.nav({ view: 'workitem', id: r.id })}>{r.id}</button> {r.title}</th>
          {cols.map(c => { const l = linked(r.id, c.id); return <td key={c.id} className={'pd-mx-cell' + (l ? ' on' : '') + (l?.suspect ? ' suspect' : '') + (hover && (hover.r === r.id || hover.c === c.id) ? ' hl' : '')} onMouseEnter={() => setHover({ r: r.id, c: c.id })} onMouseLeave={() => setHover(null)} onClick={() => toggle(r, c)} title={l ? `${l.from} ${roleDef(role).name} ${l.to}${l.suspect ? ' (suspect)' : ''}` : 'Click to link'}>{l ? (l.suspect ? '!' : '●') : ''}</td> })}
          <td className="pd-mx-sum">{n}</td></tr> })}</tbody>
      </table>
    </div>
  </div>
}

export function WorkItemPage({ id }: { id: string }) {
  const st = useStore()
  const w = st.items[id]
  if (!w) return <div className="pd-page"><div className="pd-empty"><I n="warn" s={28} /><b>Work Item {id} not found</b>{st.baseline && <div>It did not exist at baseline “{st.baseline.name}”.</div>}<Btn onClick={() => st.nav({ view: 'workitems' })}>Back to Work Items</Btn></div></div>
  return <div className="pd-wi-full">
    <WorkItemForm id={id} />
  </div>
}

function BulkEditDialog({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const st = useStore()
  const [field, setField] = useState('assignee')
  const [value, setValue] = useState('')
  const opts: Record<string, { id: string; name: string }[]> = {
    assignee: st.db.users.map(u => ({ id: u.id, name: u.name })), priority: PRIORITY, severity: isReq(st.db.items[ids[0]]?.type || '') ? REQ_SEVERITY : GEN_SEVERITY,
    asil: ASIL.map(a => ({ id: a, name: a })), component: COMPONENTS.map(a => ({ id: a, name: a })), plannedIn: Object.values(st.db.plans).filter(p => p.project === st.project.id).map(p => ({ id: p.id, name: p.name })),
  }
  const apply = () => {
    st.act(d => ids.forEach(id => {
      const w = d.items[id]; if (!w) return
      if (field === 'assignee') ops.updateItem(d, d.me, id, { assignee: [value] })
      else if (field === 'priority') ops.updateItem(d, d.me, id, { priority: value })
      else if (field === 'severity') ops.updateItem(d, d.me, id, { severity: value })
      else if (field === 'plannedIn') ops.updateItem(d, d.me, id, { plannedIn: [...new Set([...w.plannedIn, value])] })
      else ops.updateItem(d, d.me, id, { custom: { [field]: value } })
    }), `${ids.length} Work Items updated`)
    onClose()
  }
  return <Dialog title={`Bulk Edit – ${ids.length} Work Items`} icon="edit" onClose={onClose} width={480} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={!value} onClick={apply}>Apply to {ids.length} items</Btn></>}>
    <p className="pd-muted">Set the same value for all selected Work Items. Each change is stored as a separate revision.</p>
    <Field label="Field"><select value={field} onChange={e => { setField(e.target.value); setValue('') }}><option value="assignee">Assignee</option><option value="priority">Priority</option><option value="severity">Severity</option><option value="asil">ASIL</option><option value="component">Component</option><option value="plannedIn">Planned In (add)</option></select></Field>
    <Field label="New value"><select value={value} onChange={e => setValue(e.target.value)}><option value="">Choose…</option>{opts[field].map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></Field>
    <div className="pd-chips">{ids.slice(0, 12).map(i => <span key={i} className="pd-chip">{i}</span>)}{ids.length > 12 && <span className="pd-muted">+{ids.length - 12} more</span>}</div>
  </Dialog>
}

function ColumnsDialog({ cols, onClose, onSave }: { cols: string[]; onClose: () => void; onSave: (c: string[]) => void }) {
  const [c, setC] = useState(cols)
  return <Dialog title="Configure Columns" icon="columns" onClose={onClose} width={440} footer={<><Btn onClick={() => setC(DEFAULT_COLS)}>Reset</Btn><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={() => { onSave(c); onClose() }}>Apply</Btn></>}>
    <div className="pd-colpick">{COLS.map(k => <label key={k.id} className="pd-check"><input type="checkbox" checked={c.includes(k.id)} disabled={k.id === 'id'} onChange={e => setC(x => e.target.checked ? [...x, k.id] : x.filter(y => y !== k.id))} />{k.label}</label>)}</div>
  </Dialog>
}

function ImportExcelDialog({ onClose }: { onClose: () => void }) {
  const st = useStore()
  const [step, setStep] = useState(1)
  const rows = [['Rear cross-traffic alert', 'The system shall warn the driver of crossing traffic when reversing at speeds below 10 km/h.', 'ASIL B'], ['Blind spot information', 'The system shall indicate vehicles in the blind spot within 300 ms.', 'ASIL A'], ['Exit warning', 'The system shall warn occupants when opening a door into approaching traffic.', 'QM']]
  return <Dialog title="Import from Excel" icon="upload" onClose={onClose} width={680} footer={<><Btn onClick={onClose}>Cancel</Btn>{step === 1 ? <Btn kind="primary" onClick={() => setStep(2)}>Next</Btn> : <Btn kind="primary" onClick={() => { st.act(d => rows.forEach(r => ops.createItem(d, d.me, st.project.id, { type: 'systemrequirement', title: r[0], description: r[1], custom: { asil: r[2], component: 'Platform' } })), `${rows.length} System Requirements imported`); onClose() }}>Import {rows.length} items</Btn>}</>}>
    {step === 1 ? <>
      <Field label="Excel file"><span className="pd-file"><I n="attach" />OEM_Parking_Assist_Requirements.xlsx <span className="pd-muted">(sample workbook)</span></span></Field>
      <Field label="Sheet"><select><option>Requirements</option></select></Field>
      <Field label="Work Item type"><select><option>System Requirement</option></select></Field>
      <Field label="Mapping"><table className="pd-mini"><tbody><tr><td>Column A “Name”</td><td>→ Title</td></tr><tr><td>Column B “Text”</td><td>→ Description</td></tr><tr><td>Column C “Safety”</td><td>→ ASIL</td></tr></tbody></table></Field>
      <label className="pd-check"><input type="checkbox" defaultChecked />Save mapping as import template for round-trip</label>
    </> : <table className="pd-table"><thead><tr><th>Title</th><th>Description</th><th>ASIL</th></tr></thead><tbody>{rows.map(r => <tr key={r[0]}><td>{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td></tr>)}</tbody></table>}
  </Dialog>
}
