import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useStore } from './store'
import {
  DOC_STATUS, DOC_WORKFLOW, TYPES, actionsFor, esc, fmtDate, fmtDateTime, isReq, outline, roleDef, rpn, rpnTone, runQuery, severitiesFor, statusOpt, stripHtml, typeDef, uid, wordDiff,
  type Block, type DNode, type Doc, type TypeId, type WorkItem,
} from './model'
import * as ops from './ops'
import { Avatar, Btn, Dialog, EnumLabel, Field, I, Menu, PTool, PSep, Severity, SidePanel, Status, TypeIcon, UserTag, download, relTime, type MenuItem } from './ui'
import { ACT, DLE, SMALL, docIcon, img, typeIcon } from './assets'
import { ItemRef, LinkDialog, ResolutionDialog, SignDialog } from './WorkItemForm'
import { CreateBaselineDialog } from './Config'

const docStatus = (s: string) => DOC_STATUS.find(x => x.id === s) || DOC_STATUS[0]
const typesForDoc = (d: Doc): TypeId[] => d.docType === 'requirements' ? ['systemrequirement', 'softwarerequirement', 'changerequest'] : d.docType === 'testspec' ? ['systemtestcase', 'softwaretestcase', 'testcase'] : d.docType === 'risk' ? ['risk', 'task'] : TYPES.map(t => t.id as TypeId)

// ------------------------------------------------------------------ documents list
export function DocumentsView() {
  const st = useStore()
  const { db, project, route, nav, canEdit } = st
  const [checked, setChecked] = useState<string[]>([])
  const [sort, setSort] = useState<{ col: string; dir: 1 | -1 }>({ col: 'title', dir: 1 })
  const space = route.id
  const iso = (v?: string) => { if (!v) return ''; const d = new Date(v); if (isNaN(d.getTime())) return v; const z = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}` }
  const revOf = (id: string, extra = 0) => 1000 + [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 400 + extra
  type Row = { key: string; title: string; name: string; icon: string; rev: number; author: string; created: string; updatedBy: string; updated: string; owner?: string; space: string; open: () => void; current?: boolean }
  const rows: Row[] = [
    ...Object.values(db.docs).filter(d => d.project === project.id && (!space || d.space === space)).map(d => ({ key: 'doc:' + d.id, title: d.title, name: d.title, icon: docIcon(d.docType), rev: revOf(d.id, d.blocks.length), author: st.user(d.author).name, created: d.created, updatedBy: st.user(d.author).name, updated: d.updated, space: d.space, open: () => nav({ view: 'doc', id: d.id }) })),
    ...Object.values(db.pages).filter(pg => pg.project === project.id && pg.id !== 'home' && (!space || pg.space === space)).map(pg => ({ key: 'page:' + pg.id, title: pg.title, name: pg.title, icon: SMALL.richpage, rev: revOf(pg.id), author: st.user(pg.author).name, created: pg.updated, updatedBy: st.user(pg.author).name, updated: pg.updated, space: pg.space, open: () => nav({ view: 'page', id: pg.id }) })),
  ]
  const key = (r: Row) => (sort.col === 'rev' ? String(r.rev).padStart(6, '0') : String((r as unknown as Record<string, string>)[sort.col] || '').toLowerCase())
  rows.sort((x, y) => (key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : 0) * sort.dir)
  if (space) rows.unshift({ key: 'index', title: (space === '_default' ? 'Default Space' : space), name: 'Home', icon: SMALL.richpage, rev: revOf(space), author: st.user(project.lead).name, created: '2026-05-10T06:54:00', updatedBy: st.user(project.lead).name, updated: '2026-12-01T14:51:00', owner: st.user(project.lead).name, space, open: () => undefined, current: true })
  const cols: { id: string; label: string; w: number }[] = [
    { id: 'title', label: 'Title', w: 250 }, { id: 'name', label: 'Name (ID)', w: 250 }, ...(space ? [] : [{ id: 'space', label: 'Space', w: 130 }]), { id: 'rev', label: 'Revision', w: 150 }, { id: 'author', label: 'Author', w: 150 },
    { id: 'created', label: 'Created', w: 150 }, { id: 'updatedBy', label: 'Updated By', w: 150 }, { id: 'updated', label: 'Updated', w: 150 }, { id: 'owner', label: 'Space Owner', w: 150 },
  ]
  const one = checked.length === 1 ? checked[0] : ''
  const needSel = (what: string) => st.toast('Select one or more Documents to ' + what + '.', 'info')
  const firstDoc = () => checked.find(k => k.startsWith('doc:'))?.slice(4)
  return <div className="pd-doclist">
    <div className="pd-tbar">
      {canEdit && <PTool icon={img('ria/images/createBtn.png')} label="New" onClick={() => st.openDialog(close => <CreateDocDialog onClose={close} space={space} />)} />}
      <Menu width={240} items={[
        { label: 'Import from Word…', icon: 'upload', disabled: !canEdit, onClick: () => st.openDialog(close => <ImportWordDialog onClose={close} />) },
        { label: 'New Space…', icon: 'folder', disabled: !canEdit, onClick: () => st.toast('Space creation is not available in this demo.', 'info') },
        { label: 'Customize Table…', icon: 'columns', onClick: () => st.toast('Table columns are fixed in this demo.', 'info') },
      ]} trigger={(_o, t) => <PTool icon={ACT('actions.png')} arrow title="Actions" onClick={t} />} />
      <PSep />
      <PTool icon={img('ria/images/dle/operations/reuse.png')} label="Reuse Documents" disabled={!canEdit} onClick={() => { const d = firstDoc(); if (d) { nav({ view: 'doc', id: d }); st.toast('Use Reuse in the Document toolbar to create a reused copy.', 'info') } else needSel('reuse') }} />
      <PTool icon={ACT('branch_module.png')} label="Branch Documents" disabled={!canEdit} onClick={() => { const d = firstDoc(); if (d) { nav({ view: 'doc', id: d }); st.toast('Use Branch in the Document toolbar to create a branch.', 'info') } else needSel('branch') }} />
      <PTool icon={ACT('merge_modules.png')} label="Combine/Append Documents" disabled={!canEdit} onClick={() => (checked.length > 1 ? st.toast(`${checked.length} Documents would be combined into a new Document.`, 'info') : needSel('combine (at least two)'))} />
      <PTool icon={ACT('move.gif')} label="Move/Rename Document" disabled={!canEdit || !one} onClick={() => st.toast('Move/Rename is not available in this demo.', 'info')} />
      <PTool icon={ACT('delete.gif')} label="Delete" disabled={!canEdit || !checked.length} onClick={() => st.toast('Deleting Documents is disabled in this demo.', 'warn')} />
      <Menu width={220} items={[
        { label: 'Export to PDF…', icon: 'download', onClick: () => (firstDoc() ? (nav({ view: 'doc', id: firstDoc()! }), window.setTimeout(() => window.print(), 400)) : needSel('export')) },
        { label: 'Export to Word…', icon: 'download', onClick: () => (firstDoc() ? st.toast('Open the Document and use Export ▸ Word.', 'info') : needSel('export')) },
        { label: 'Export to ReqIF…', icon: 'download', onClick: () => (firstDoc() ? st.toast('Open the Document and use Export ▸ ReqIF.', 'info') : needSel('export')) },
      ]} trigger={(_o, t) => <PTool label="Export" arrow onClick={t} />} />
    </div>
    <div className="pd-doclist-scroll">
      <table className="pd-ptable pd-doct">
        <thead><tr><th className="pd-chk"><input type="checkbox" aria-label="Select all" checked={checked.length > 0 && checked.length === rows.filter(r => !r.current).length} onChange={e => setChecked(e.target.checked ? rows.filter(r => !r.current).map(r => r.key) : [])} /></th>
          {cols.map(c => <th key={c.id} style={{ width: c.w }} onClick={() => setSort(s2 => ({ col: c.id, dir: s2.col === c.id ? (s2.dir === 1 ? -1 : 1) : 1 }))}><span className="pd-th-l">{c.label}</span>{sort.col === c.id && <img className="pd-th-sort" src={img(sort.dir === 1 ? 'ria/images/treetable/ascending.gif' : 'ria/images/treetable/descending.gif')} alt="" />}</th>)}<th className="pd-fill" /></tr></thead>
        <tbody>{rows.map(r => <tr key={r.key} className={checked.includes(r.key) ? 'sel' : ''}>
          <td className="pd-chk">{!r.current && <input type="checkbox" aria-label={'Select ' + r.title} checked={checked.includes(r.key)} onChange={e => setChecked(c2 => (e.target.checked ? [...c2, r.key] : c2.filter(y => y !== r.key)))} />}</td>
          {cols.map(c => <td key={c.id}>{c.id === 'title' ? <span className="pd-doct-t"><img src={r.icon} alt="" /><button type="button" onClick={r.open}>{r.title}</button>{r.current && <i> (Current Space)</i>}</span>
            : c.id === 'rev' ? r.rev : c.id === 'created' ? iso(r.created) : c.id === 'updated' ? iso(r.updated) : c.id === 'space' ? (r.space === '_default' ? 'Default Space' : r.space) : (r as unknown as Record<string, string>)[c.id] || ''}</td>)}<td className="pd-fill" />
        </tr>)}</tbody>
      </table>
    </div>
    <div className="pd-doclist-foot"><b>{rows.length}</b> items found</div>
  </div>
}

export function CreateDocDialog({ onClose, space }: { onClose: () => void; space?: string }) {
  const st = useStore()
  const [title, setTitle] = useState('')
  const [sp, setSp] = useState(space || 'Requirements')
  const [type, setType] = useState<Doc['docType']>('requirements')
  const [tpl, setTpl] = useState('Blank')
  const create = () => {
    let id = ''
    const blocks: Block[] | undefined = tpl === 'Blank' ? undefined : tpl === 'Requirements Specification (ISO 29148)' ? [
      { id: uid('b'), kind: 'toc' }, { id: uid('b'), kind: 'h', level: 1, text: 'Introduction' }, { id: uid('b'), kind: 'p', html: 'Purpose, scope and intended audience of this specification.' },
      { id: uid('b'), kind: 'h', level: 1, text: 'Stakeholder Needs' }, { id: uid('b'), kind: 'p', html: '' }, { id: uid('b'), kind: 'h', level: 1, text: 'Functional Requirements' }, { id: uid('b'), kind: 'h', level: 1, text: 'Non-functional Requirements' },
    ] : [{ id: uid('b'), kind: 'h', level: 1, text: 'Test Strategy' }, { id: uid('b'), kind: 'p', html: 'Test levels, environments and entry/exit criteria.' }, { id: uid('b'), kind: 'h', level: 1, text: 'Test Cases' }]
    st.act(d => { id = ops.createDoc(d, d.me, st.project.id, sp, title.trim(), type, blocks) }, `Document "${title}" created`)
    onClose(); if (id) st.nav({ view: 'doc', id })
  }
  return <Dialog title="Create Document" icon="doc" onClose={onClose} width={520} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={!title.trim()} onClick={create}>Create</Btn></>}>
    <Field label="Title"><input autoFocus value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Parking Assist Requirements" onKeyDown={e => { if (e.key === 'Enter' && title.trim()) create() }} /></Field>
    <Field label="Space"><select value={sp} onChange={e => setSp(e.target.value)}>{['_default', 'Requirements', 'Testing', 'Risks'].map(s => <option key={s} value={s}>{s === '_default' ? 'Default Space' : s}</option>)}</select></Field>
    <Field label="Document type"><select value={type} onChange={e => setType(e.target.value as Doc['docType'])}><option value="requirements">Requirements Specification</option><option value="testspec">Test Specification</option><option value="risk">Risk Specification (FMEA)</option><option value="generic">Generic</option></select></Field>
    <Field label="Template"><select value={tpl} onChange={e => setTpl(e.target.value)}><option>Blank</option><option>Requirements Specification (ISO 29148)</option><option>Test Specification</option></select></Field>
  </Dialog>
}

// ------------------------------------------------------------------ document editor
type Panel = 'wi' | 'comments' | 'props' | 'sign' | 'history' | 'variants'
export function DocView({ id }: { id: string }) {
  const st = useStore()
  const { db, items, canEdit, act, baseline, me } = st
  const doc = db.docs[id]
  const blocks = st.docBlocks(id)
  const [sel, setSel] = useState<string | null>(null)
  const [panel, setPanel] = useState<Panel>('wi')
  const [side, setSide] = useState(doc?.mode !== 'sheet')
  const [showOutline, setShowOutline] = useState(false)
  const [filter, setFilter] = useState('')
  const [variant, setVariant] = useState('')
  const [sheet, setSheet] = useState(doc?.mode === 'sheet')
  const canvas = useRef<HTMLDivElement>(null)
  useEffect(() => { if (doc) st.pushRecent('doc', doc.id, doc.title) }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setSheet(doc?.mode === 'sheet'); setSide(doc?.mode !== 'sheet'); setSel(null) }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!st.route.sub) return
    const b = blocks.find(x => x.kind === 'wi' && x.wi === st.route.sub)
    if (b) { setSel(b.id); setPanel('wi'); window.setTimeout(() => document.getElementById('blk-' + b.id)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80) }
  }, [st.route.sub, id]) // eslint-disable-line react-hooks/exhaustive-deps
  const nums = useMemo(() => outline(blocks), [blocks])
  const filterSet = useMemo(() => {
    if (!filter.trim()) return null
    const wis = blocks.filter(b => b.kind === 'wi').map(b => items[(b as { wi: string }).wi]).filter(Boolean) as WorkItem[]
    return new Set(runQuery(wis, filter, { links: st.links, items, docOf: () => id }).map(w => w.id))
  }, [filter, blocks, items, st.links, id])
  if (!doc) return <div className="pd-page"><div className="pd-empty"><b>Document not found</b></div></div>
  const editable = canEdit && !doc.branchOf
  const editableBranch = canEdit && !!doc.branchOf
  const frozen = doc.branchOf?.frozen || {}
  const selBlock = blocks.find(b => b.id === sel)
  const selWi = selBlock && selBlock.kind === 'wi' ? selBlock.wi : null
  const variantObj = db.variants.find(v => v.id === variant)
  const inVariant = (wi: string) => !variantObj || !db.variantRules[wi] || variantObj.features.includes(db.variantRules[wi])
  const setBlocks = (fn: (b: Block[]) => Block[], text?: string) => act(d => ops.setBlocks(d, d.me, id, fn(d.docs[id].blocks.map(x => ({ ...x }) as Block)), text))
  const insertAfter = (b: Block, after = sel) => setBlocks(bs => { const i = bs.findIndex(x => x.id === after); const n = [...bs]; n.splice(i < 0 ? n.length : i + 1, 0, b); return n }, 'inserted content into')
  const newWi = (type: TypeId, after = sel) => {
    if (!editable) return
    let nid = ''
    act(d => {
      nid = ops.createItem(d, d.me, doc.project, { type, title: isReq(type) ? 'New requirement' : type === 'risk' ? 'New failure mode' : 'New ' + typeDef(type).name.toLowerCase(), description: isReq(type) ? 'The system shall ' : '' })
      const bs = d.docs[id].blocks
      const i = bs.findIndex(x => x.id === after)
      bs.splice(i < 0 ? bs.length : i + 1, 0, { id: 'b-' + nid, kind: 'wi', wi: nid })
      d.docs[id].updated = ops.nowIso()
    }, `${typeDef(type).name} created in document`)
    setSel('b-' + nid); setPanel('wi')
    window.setTimeout(() => { const el = document.querySelector(`#blk-b-${nid} .pd-dwi-title`) as HTMLElement | null; el?.focus(); if (el) document.getSelection()?.selectAllChildren(el) }, 60)
  }
  const comments = doc.comments
  const openComments = comments.filter(c => !c.resolved).length
  const others = id === 'srs' ? ['elarsson', 'hbecker'] : id === 'sts' ? ['dchen'] : []

  const styleOf = (b?: Block) => b?.kind === 'h' ? 'h' + b.level : 'p'
  const setStyle = (v: string) => {
    if (!selBlock || !editable) return
    setBlocks(bs => bs.map(b => {
      if (b.id !== selBlock.id) return b
      const text = b.kind === 'h' ? b.text : b.kind === 'p' ? stripHtml(b.html) : ''
      if (b.kind !== 'h' && b.kind !== 'p') return b
      return v === 'p' ? { id: b.id, kind: 'p', html: esc(text) } : { id: b.id, kind: 'h', level: Number(v.slice(1)), text }
    }), 'changed paragraph style in')
  }
  const exec = (c: string) => document.execCommand(c)
  const insertMenu: MenuItem[] = [
    { label: 'Work Item', header: true },
    ...typesForDoc(doc).map(t => ({ label: typeDef(t).name, icon: <TypeIcon t={t} s={14} />, onClick: () => newWi(t) })),
    { label: 'Existing Work Item (reference)…', icon: 'link', onClick: () => st.openDialog(close => <ReferenceDialog doc={doc} onClose={close} onPick={wi => insertAfter({ id: 'b-' + wi + '-' + uid(''), kind: 'wi', wi })} />) },
    { label: '', sep: true },
    { label: 'Heading', icon: 'heading', onClick: () => insertAfter({ id: uid('b'), kind: 'h', level: 1, text: 'New chapter' }) },
    { label: 'Paragraph', icon: 'items', onClick: () => insertAfter({ id: uid('b'), kind: 'p', html: '' }) },
    { label: 'Table', icon: 'table', onClick: () => insertAfter({ id: uid('b'), kind: 'table', rows: [['Parameter', 'Value', 'Unit'], ['', '', ''], ['', '', '']], caption: 'Table – new' }) },
    { label: 'Diagram', icon: 'diagram', onClick: () => insertAfter({ id: uid('b'), kind: 'diagram', title: 'Figure – new diagram', nodes: [{ id: 'n1', label: 'Component A', x: 40, y: 40, tone: 'ecu' }, { id: 'n2', label: 'Component B', x: 280, y: 40, tone: 'fn' }], edges: [['n1', 'n2']] }) },
    { label: 'Math Formula', icon: 'formula', onClick: () => { const t = window.prompt('Formula (plain text / LaTeX-like)', 'TTC = d / v_rel'); if (t) insertAfter({ id: uid('b'), kind: 'formula', tex: t, caption: 'Equation' }) } },
    { label: 'Cross-reference to Work Item…', icon: 'link', onClick: () => st.openDialog(close => <ReferenceDialog doc={doc} crossRef onClose={close} onPick={wi => insertAfter({ id: uid('b'), kind: 'p', html: `See <span class="pd-xref" data-wi="${wi}">${wi} – ${esc(items[wi]?.title || '')}</span> for details.` })} />) },
    { label: 'Table of Contents', icon: 'ul', onClick: () => insertAfter({ id: uid('b'), kind: 'toc' }) },
  ]
  const actions = DOC_WORKFLOW.filter(a => a.from.includes(doc.status))
  const runDocAction = (a: typeof DOC_WORKFLOW[number]) => {
    const go = () => act(d => ops.docAction(d, d.me, id, a.id), `Document: ${a.name}`)
    if (a.signature && db.settings.esign) st.openDialog(close => <SignDialog what={doc.title} action={a.name} onClose={close} onSign={() => { close(); act(d => { const s = d.docs[id].signatures.find(x => x.user === d.me); if (s) { s.status = 'signed'; s.date = ops.nowIso(); s.meaning = 'Approved' } else d.docs[id].signatures.push({ user: d.me, status: 'signed', date: ops.nowIso(), meaning: 'Approved' }) }); go() }} />)
    else go()
  }
  const moreMenu: MenuItem[] = [
    { label: 'Compare with Revision / Baseline…', icon: 'compare', onClick: () => st.openDialog(close => <CompareDialog doc={doc} onClose={close} />) },
    { label: 'Create Branch…', icon: 'branch', disabled: !canEdit, onClick: () => st.openDialog(close => <BranchDialog doc={doc} onClose={close} />) },
    ...(doc.branchOf ? [{ label: 'Merge from Master…', icon: 'refresh', onClick: () => st.openDialog(close => <MergeDialog doc={doc} onClose={close} />) }] : []),
    { label: 'Reuse (copy) Document…', icon: 'copy', disabled: !canEdit, onClick: () => { const t = window.prompt('Title of the copy', doc.title + ' (copy)'); if (t) { let nid = ''; act(d => { const bl = d.docs[id].blocks.map(b => ({ ...b, id: uid('b') }) as Block); nid = ops.createDoc(d, d.me, doc.project, doc.space, t, doc.docType, bl) }, 'Document reused (items are referenced)'); if (nid) st.nav({ view: 'doc', id: nid }) } } },
    { label: 'Create Baseline…', icon: 'baseline', disabled: !canEdit, onClick: () => st.openDialog(close => <CreateBaselineDialog onClose={close} defaultName={doc.title + ' – review'} />) },
    { label: 'Add to Collection…', icon: 'collection', disabled: !canEdit, onClick: () => { const c = Object.values(db.collections).find(x => x.status === 'open' && x.project === doc.project); if (c) act(d => { const col = d.collections[c.id]; col.docs = [...col.docs.filter(x => x.doc !== id), { doc: id, rev: d.rev }] }, `Added to collection “${c.name}” at revision ${db.rev}`) } },
    { label: '', sep: true },
    { label: 'Import Changes from Word (round-trip)…', icon: 'upload', disabled: !editable, onClick: () => st.openDialog(close => <RoundTripDialog doc={doc} onClose={close} />) },
    { label: 'Publish to Teamcenter…', icon: 'plug', disabled: !db.integrations.teamcenter, onClick: () => st.openDialog(close => <PublishTcDialog doc={doc} onClose={close} />) },
    { label: 'Generate Variant Document…', icon: 'variants', disabled: !canEdit, onClick: () => { setPanel('variants'); setSide(true) } },
    { label: '', sep: true },
    { label: 'Document Properties', icon: 'info', onClick: () => { setPanel('props'); setSide(true) } },
  ]
  const exportMenu: MenuItem[] = [
    { label: 'Export to Word (.docx)', icon: 'download', onClick: () => { download(doc.title.replace(/\W+/g, '_') + '.doc', docHtml(doc, blocks, items), 'application/msword'); st.toast('Word export created') } },
    { label: 'Export to PDF', icon: 'download', onClick: () => { const w = window.open('', '_blank'); if (w) { w.document.write(docHtml(doc, blocks, items)); w.document.close(); window.setTimeout(() => w.print(), 300) } } },
    { label: 'Export to Excel (round-trip)', icon: 'download', onClick: () => { const rows = blocks.filter(b => b.kind === 'wi').map(b => items[(b as { wi: string }).wi]).filter(Boolean) as WorkItem[]; download(doc.title.replace(/\W+/g, '_') + '.csv', ['"ID","Type","Title","Description","Status"', ...rows.map(w => [w.id, typeDef(w.type).name, w.title, stripHtml(w.description), statusOpt(w.type, w.status).name].map(x => '"' + x.replace(/"/g, '""') + '"').join(','))].join('\n'), 'text/csv'); st.toast('Excel round-trip file created') } },
    { label: 'Export to ReqIF (DOORS exchange)', icon: 'download', onClick: () => { download(doc.title.replace(/\W+/g, '_') + '.reqif', `<?xml version="1.0"?>\n<REQ-IF><THE-HEADER><REQ-IF-HEADER><TITLE>${esc(doc.title)}</TITLE></REQ-IF-HEADER></THE-HEADER></REQ-IF>`, 'application/xml'); st.toast('ReqIF file created') } },
  ]

  return <div className="pd-doc">
    <div className="pd-tbar pd-doc-tbar">
      <PTool icon={DLE('save.png')} title={editable ? 'Save (all changes are saved automatically) · rev. ' + db.rev : baseline ? 'Baseline revision ' + baseline.rev : 'Read-only'} disabled={!editable} onClick={() => st.toast('All changes saved · revision ' + db.rev, 'info')} />
      <Menu width={290} items={[...moreMenu, { label: '', sep: true }, ...exportMenu]} trigger={(_o, t) => <PTool icon={DLE('operations.png')} arrow title="Document operations" onClick={t} />} />
      <PSep />
      <PTool icon={DLE('undo.png')} title="Undo" disabled={!(editable || editableBranch)} onClick={() => exec('undo')} />
      <PTool icon={DLE('redo.png')} title="Redo" disabled={!(editable || editableBranch)} onClick={() => exec('redo')} />
      <PSep />
      <select className="pd-style-sel" value={styleOf(selBlock)} onChange={e => setStyle(e.target.value)} disabled={!(editable || editableBranch) || !selBlock || (selBlock.kind !== 'h' && selBlock.kind !== 'p')} aria-label="Paragraph style"><option value="p">Normal</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option></select>
      <PTool icon={DLE('bold.png')} title="Bold" disabled={!(editable || editableBranch)} onClick={() => exec('bold')} />
      <PTool icon={DLE('italic.png')} title="Italic" disabled={!(editable || editableBranch)} onClick={() => exec('italic')} />
      <PTool icon={DLE('underline.png')} title="Underline" disabled={!(editable || editableBranch)} onClick={() => exec('underline')} />
      <PTool icon={DLE('remove_formatting.png')} title="Remove formatting" disabled={!(editable || editableBranch)} onClick={() => exec('removeFormat')} />
      <PSep />
      {editable && typesForDoc(doc).slice(0, 1).map(t => <PTool key={t} icon={typeIcon(t)} plus title={'New ' + typeDef(t).name} onClick={() => newWi(t)} />)}
      {editable && <Menu items={insertMenu} width={260} trigger={(_o, t) => <PTool icon={DLE('insert/wiki_content.png')} arrow title="Insert" onClick={t} />} />}
      <PSep />
      <PTool icon={DLE('ordered_list.png')} title="Numbered list" disabled={!(editable || editableBranch)} onClick={() => exec('insertOrderedList')} />
      <PTool icon={DLE('unordered_list.png')} title="Bulleted list" disabled={!(editable || editableBranch)} onClick={() => exec('insertUnorderedList')} />
      <PTool icon={DLE('indent.png')} title="Increase indent" disabled={!(editable || editableBranch)} onClick={() => exec('indent')} />
      <PTool icon={DLE('outdent.png')} title="Decrease indent" disabled={!(editable || editableBranch)} onClick={() => exec('outdent')} />
      <Menu width={170} items={[{ label: 'Align Left', onClick: () => exec('justifyLeft') }, { label: 'Align Center', onClick: () => exec('justifyCenter') }, { label: 'Align Right', onClick: () => exec('justifyRight') }]} trigger={(_o, t) => <PTool icon={DLE('alignment_witharrow.png')} arrow title="Alignment" disabled={!(editable || editableBranch)} onClick={t} />} />
      <PSep />
      <PTool icon={DLE('comment.png')} title="Comment on selected paragraph" disabled={!sel || !!baseline} onClick={() => { setPanel('comments'); setSide(true); window.setTimeout(() => (document.getElementById('pd-newdoccomment') as HTMLTextAreaElement | null)?.focus(), 50) }} />
      <PTool icon={DLE('operations/find_and_replace.png')} title="Find and replace" onClick={() => st.openDialog(close => <FindReplaceDialog doc={doc} onClose={close} editable={editable} />)} />
      {editable && <PTool icon={DLE('table.png')} title="Insert table" onClick={() => insertAfter({ id: uid('b'), kind: 'table', rows: [['Parameter', 'Value', 'Unit'], ['', '', ''], ['', '', '']], caption: 'Table – new' })} />}
      <div className="pd-docfilter"><img src={DLE('operations/filter.png')} alt="" /><input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Filter, e.g. status:draft" aria-label="Document filter" />{filter && <button type="button" onClick={() => setFilter('')} aria-label="Clear filter"><I n="close" s={10} /></button>}</div>
      {doc.mode === 'sheet' && <PTool icon={img(sheet ? 'ria/images/details/document.png' : 'ria/images/details/table.gif')} label={sheet ? 'Document view' : 'Sheet view'} onClick={() => setSheet(!sheet)} />}
      <span className="pd-flex" />
      {others.length > 0 && !baseline && <div className="pd-presence" title="Also viewing this document">{others.map(o => <Avatar key={o} u={st.user(o)} s={24} />)}<span className="pd-muted pd-small">editing</span></div>}
      <Menu align="right" items={actions.length ? actions.map(a => ({ label: a.name + ' → ' + docStatus(a.to).name, icon: a.signature ? 'sign' : 'right', disabled: !canEdit, onClick: () => runDocAction(a) })) : [{ label: 'No actions', disabled: true }]} trigger={(_o, t) => <button type="button" className="pd-wf-btn" onClick={t}><EnumLabel o={docStatus(doc.status)} /><I n="down" s={12} /></button>} />
      <PSep />
      <PTool icon={img('ria/images/control/history.png')} on={side && panel === 'history'} title="History" onClick={() => { setPanel('history'); setSide(true) }} />
      <PSep />
      <PTool icon={img('ria/images/sidebars/toc.png')} on={showOutline} title="Outline" onClick={() => setShowOutline(!showOutline)} />
      <PTool icon={img('ria/images/sidebars/workitems.png')} on={side && panel === 'wi'} title="Work Item Properties" onClick={() => { if (side && panel === 'wi') setSide(false); else { setPanel('wi'); setSide(true) } }} />
      <PTool icon={img('ria/images/sidebars/comments.png')} on={side && panel === 'comments'} title="Comments" onClick={() => { if (side && panel === 'comments') setSide(false); else { setPanel('comments'); setSide(true) } }} />
      <PTool icon={img('ria/images/sidebars/documents.png')} on={side && panel === 'props'} title="Document Properties" onClick={() => { if (side && panel === 'props') setSide(false); else { setPanel('props'); setSide(true) } }} />
      <PTool icon={img('ria/images/sidebars/signatures/signatures.png')} on={side && panel === 'sign'} title="Document Signatures" onClick={() => { if (side && panel === 'sign') setSide(false); else { setPanel('sign'); setSide(true) } }} />
      <PSep />
      <PTool icon={ACT('refreshBtn.png')} arrow title="Refresh" onClick={() => st.toast('Document refreshed', 'info')} />
    </div>
    {doc.branchOf && <div className="pd-infobar"><I n="branch" />This document is a <b>branch</b> of <button type="button" className="pd-link" onClick={() => st.nav({ view: 'doc', id: doc.branchOf!.doc })}>{db.docs[doc.branchOf.doc]?.title}</button> frozen at revision {doc.branchOf.rev}. Referenced Work Items are read-only – use <b>Merge from Master</b> to pick up changes or <b>Overwrite</b> to change them locally.</div>}
    {variantObj && <div className="pd-infobar"><I n="variants" />Variant preview: <b>{variantObj.name}</b> – requirements not applicable to this variant are hidden. <button type="button" className="pd-link" onClick={() => setVariant('')}>Show all</button></div>}
    <div className="pd-doc-body">
      {showOutline && <div className="pd-doc-outline"><div className="pd-outline-h">Outline</div>{blocks.filter(b => b.kind === 'h').map(b => b.kind === 'h' && <button type="button" key={b.id} className={'pd-ol l' + b.level + (sel === b.id ? ' on' : '')} onClick={() => { setSel(b.id); document.getElementById('blk-' + b.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}><span>{nums[b.id]}</span>{b.text}</button>)}
        <div className="pd-outline-stats"><div><b>{blocks.filter(b => b.kind === 'wi').length}</b> Work Items</div><div><b>{openComments}</b> open comments</div></div></div>}
      <div className="pd-doc-canvas" ref={canvas} onClick={e => { if (e.target === e.currentTarget) setSel(null) }}>
        {sheet ? <RiskSheet blocks={blocks} editable={editable} /> : <div className="pd-sheet">
          <div className="pd-sheet-title">{doc.title}</div>
          <div className="pd-sheet-meta"><EnumLabel o={docStatus(doc.status)} /> · {db.projects.find(p => p.id === doc.project)?.name} / {doc.space === '_default' ? 'Default Space' : doc.space} · updated {relTime(doc.updated)} by <UserTag id={doc.author} avatar={false} /></div>
          {blocks.map((b, i) => {
            if (b.kind === 'wi' && !inVariant(b.wi)) return null
            const dim = b.kind === 'wi' && filterSet && !filterSet.has(b.wi)
            const nCom = comments.filter(c => c.block === b.id && !c.resolved).length
            return <DocBlock key={b.id} b={b} num={nums[b.id]} blocks={blocks} index={i} selected={sel === b.id} dim={!!dim} comments={nCom} editable={editable} frozen={b.kind === 'wi' ? frozen[b.wi] : undefined} docId={id}
              onSelect={() => { setSel(b.id); if (b.kind === 'wi') setPanel(p => (p === 'comments' && nCom ? p : 'wi')) }}
              onComment={() => { setSel(b.id); setPanel('comments'); setSide(true) }}
              onNewWi={t => newWi(t, b.id)} types={typesForDoc(doc)} />
          })}
          {editable && <div className="pd-doc-end"><Menu items={insertMenu} width={260} trigger={(_o, t) => <button type="button" className="pd-doc-add" onClick={t}><I n="plus" s={13} />Add content at the end</button>} /></div>}
        </div>}
      </div>
      {side && <SidePanel className="pd-doc-side" iconImg={img(panel === 'wi' ? 'ria/images/sidebars/workitemsIcon.png' : panel === 'comments' ? 'ria/images/sidebars/comments.png' : panel === 'sign' ? 'ria/images/sidebars/signatures/signatures.png' : panel === 'history' ? 'ria/images/control/history.png' : 'ria/images/sidebars/documents.png')} actions={<><img className="pd-sp-ic" src={img('ria/images/control/pinned.png')} alt="" title="Pinned" /><img className="pd-sp-ic" src={img('ria/images/control/options.png')} alt="" title="Options" /><img className="pd-sp-ic x" src={img('ria/images/details/close.png')} alt="" title="Close" onClick={() => setSide(false)} /></>} title={<select className="pd-sp-select" value={panel} onChange={e => setPanel(e.target.value as Panel)} aria-label="Sidebar panel"><option value="wi">Work Item Properties</option><option value="comments">Comments ({openComments})</option><option value="props">Document Properties</option><option value="sign">Approvals &amp; Signatures</option><option value="history">History &amp; Baselines</option><option value="variants">Variants</option></select>}>
        {panel === 'wi' && (selWi ? <DocWiProps key={selWi} id={selWi} /> : <div className="pd-pad pd-muted">Select a Work Item in the document to see and edit its properties, links, approvals and comments here.</div>)}
        {panel === 'comments' && <DocComments doc={doc} sel={sel} onSelect={b => { setSel(b); document.getElementById('blk-' + b)?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }} />}
        {panel === 'props' && <DocProps doc={doc} blocks={blocks} />}
        {panel === 'sign' && <DocSignatures doc={doc} me={me.id} onAction={runDocAction} />}
        {panel === 'history' && <DocHistory doc={doc} />}
        {panel === 'variants' && <DocVariants doc={doc} variant={variant} setVariant={setVariant} />}
      </SidePanel>}
    </div>
  </div>
}

function DocBlock({ b, num, selected, dim, comments, editable, frozen, onSelect, onComment, onNewWi, types, docId, blocks, index }: { b: Block; num?: string; selected: boolean; dim: boolean; comments: number; editable: boolean; frozen?: Pick<WorkItem, 'title' | 'description' | 'status'>; onSelect: () => void; onComment: () => void; onNewWi: (t: TypeId) => void; types: TypeId[]; docId: string; blocks: Block[]; index: number }) {
  const st = useStore()
  const { items, act, links } = st
  const commitBlock = (patch: Partial<Block>) => act(d => { const bs = d.docs[docId].blocks.map(x => (x.id === b.id ? ({ ...x, ...patch } as Block) : x)); ops.setBlocks(d, d.me, docId, bs) })
  const move = (dir: -1 | 1) => act(d => { const bs = [...d.docs[docId].blocks]; const i = bs.findIndex(x => x.id === b.id); const j = i + dir; if (j < 0 || j >= bs.length) return; [bs[i], bs[j]] = [bs[j], bs[i]]; ops.setBlocks(d, d.me, docId, bs, 'moved content in') })
  const remove = () => act(d => ops.setBlocks(d, d.me, docId, d.docs[docId].blocks.filter(x => x.id !== b.id), 'removed content from'), b.kind === 'wi' ? `${b.wi} removed from the document (the Work Item still exists)` : 'Removed')
  const gutter: MenuItem[] = [
    ...types.slice(0, 3).map(t => ({ label: 'Insert ' + typeDef(t).name + ' below', icon: <TypeIcon t={t} s={14} />, onClick: () => onNewWi(t), disabled: !editable })),
    { label: 'Insert paragraph below', icon: 'plus', disabled: !editable, onClick: () => act(d => { const bs = [...d.docs[docId].blocks]; bs.splice(index + 1, 0, { id: uid('b'), kind: 'p', html: '' }); ops.setBlocks(d, d.me, docId, bs) }) },
    { label: 'Comment', icon: 'comment', onClick: onComment },
    { label: '', sep: true },
    { label: 'Move up', icon: 'up', disabled: !editable || index === 0, onClick: () => move(-1) },
    { label: 'Move down', icon: 'down', disabled: !editable || index === blocks.length - 1, onClick: () => move(1) },
    ...(b.kind === 'p' && editable ? [{ label: 'Convert to Work Item', icon: 'items', onClick: () => { const txt = stripHtml((b as { html: string }).html); act(d => { const nid = ops.createItem(d, d.me, d.docs[docId].project, { type: types[0], title: txt.slice(0, 60) || 'New item', description: (b as { html: string }).html }); const bs = d.docs[docId].blocks.map(x => (x.id === b.id ? ({ id: 'b-' + nid, kind: 'wi', wi: nid } as Block) : x)); ops.setBlocks(d, d.me, docId, bs, 'converted paragraph to Work Item in') }, 'Paragraph converted to a Work Item') } }] : []),
    { label: b.kind === 'wi' ? 'Remove from Document' : 'Delete', icon: 'trash', danger: true, disabled: !editable, onClick: remove },
  ]
  const gutIcon = b.kind === 'h' ? img('ria/images/enums/type_heading.png') : b.kind === 'wi' ? (items[b.wi] ? typeIcon(items[b.wi].type) : '') : b.kind === 'toc' ? img('ria/images/control/toc.png') : b.kind === 'diagram' || b.kind === 'formula' ? img('ria/images/RTF/UI_html-block.png') : ''
  const gutTitle = b.kind === 'h' ? 'Heading' : b.kind === 'wi' ? (items[b.wi] ? typeDef(items[b.wi].type).name : '') : b.kind === 'toc' ? 'Table of Contents' : 'Wiki Content'
  let body: ReactNode = null
  if (b.kind === 'h') {
    const Tag = (['h1', 'h2', 'h3', 'h4'][b.level - 1] || 'h4') as 'h1'
    body = <Tag className="pd-dh"><span className="pd-dnum" contentEditable={false}>{num}</span><span contentEditable={editable} suppressContentEditableWarning onBlur={e => { const t = e.currentTarget.textContent || ''; if (t !== b.text) commitBlock({ text: t }) }}>{b.text}</span></Tag>
  } else if (b.kind === 'p') {
    body = <div className="pd-dp" contentEditable={editable} suppressContentEditableWarning data-placeholder={editable ? 'Type text here…' : ''} onBlur={e => { const h = e.currentTarget.innerHTML; if (h !== b.html) commitBlock({ html: h }) }} dangerouslySetInnerHTML={{ __html: b.html }} onClick={e => { const x = (e.target as HTMLElement).closest('.pd-xref') as HTMLElement | null; if (x && !editable) st.nav({ view: 'workitem', id: x.dataset.wi || '' }) }} />
  } else if (b.kind === 'wi') {
    const w = items[b.wi]
    if (!w) body = <div className="pd-dwi missing">Work Item {b.wi} is not available{st.baseline ? ' in this baseline' : ''}.</div>
    else {
      const title = frozen ? frozen.title : w.title, desc = frozen ? frozen.description : w.description, status = frozen ? frozen.status : w.status
      const suspect = links.some(l => l.suspect && l.from === w.id)
      const changedInMaster = frozen && (frozen.title !== w.title || frozen.description !== w.description)
      body = <div className={'pd-dwi t-' + w.type}>
        <div className="pd-dwi-head">
          <span className="pd-dwi-idt"><button type="button" className="pd-dwi-id" onClick={e => { e.stopPropagation(); st.nav({ view: 'workitem', id: w.id }) }} title="Open Work Item">{w.id}</button>{' - '}<span className="pd-dwi-title" contentEditable={editable} suppressContentEditableWarning onBlur={e => { const t = e.currentTarget.textContent || ''; if (editable && t !== w.title) act(d => ops.updateItem(d, d.me, w.id, { title: t })) }}>{title}</span></span>
          {frozen && <span className="pd-tag" title="Referenced Work Item frozen at the branch revision"><I n="lock" s={11} />frozen</span>}
          {changedInMaster && <span className="pd-tag warn" title="The master Work Item changed after branching">changed in master</span>}
          {suspect && <span className="pd-suspect" title="Has suspect links"><I n="warn" s={12} /></span>}
        </div>
        <div className="pd-dwi-desc" contentEditable={editable} suppressContentEditableWarning onBlur={e => { const h = e.currentTarget.innerHTML; if (editable && h !== w.description) act(d => ops.updateItem(d, d.me, w.id, { description: h })) }} dangerouslySetInnerHTML={{ __html: desc }} />
        {w.type === 'risk' && <div className="pd-dwi-risk">S {String(w.custom.severityRating)} · O {String(w.custom.occurrenceRating)} · D {String(w.custom.detectionRating)} · <span className={'pd-rpn ' + rpnTone(rpn(w))}>RPN {rpn(w)}</span></div>}
        {w.steps && w.steps.length > 0 && w.steps[0].step && <table className="pd-dwi-steps"><thead><tr><th>#</th><th>Step</th><th>Expected Result</th></tr></thead><tbody>{w.steps.map((s, i) => <tr key={i}><td>{i + 1}</td><td>{s.step}</td><td>{s.expected}</td></tr>)}</tbody></table>}
        <div className="pd-dwi-fields"><Severity type={w.type} s={w.severity} />, <Status type={w.type} s={status} />{isReq(w.type) ? <>, {w.custom.asil ? <span>{String(w.custom.asil)}</span> : <span className="e">[ASIL]</span>}</> : null}, {w.approvals.length ? <span title="Approvals">{w.approvals.filter(a => a.status === 'approved').length}/{w.approvals.length} approved</span> : <span className="e">[Approvals]</span>}, {w.attachments.length ? <span>{w.attachments.length} attachment(s)</span> : <span className="e">[Attachments]</span>}</div>
      </div>
    }
  } else if (b.kind === 'table') {
    body = <figure className="pd-dtable"><table><tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => i === 0 ? <th key={j} contentEditable={editable} suppressContentEditableWarning onBlur={e => { const v = e.currentTarget.textContent || ''; if (v !== c) commitBlock({ rows: b.rows.map((rr, ii) => ii === i ? rr.map((cc, jj) => (jj === j ? v : cc)) : rr) } as Partial<Block>) }}>{c}</th> : <td key={j} contentEditable={editable} suppressContentEditableWarning onBlur={e => { const v = e.currentTarget.textContent || ''; if (v !== c) commitBlock({ rows: b.rows.map((rr, ii) => ii === i ? rr.map((cc, jj) => (jj === j ? v : cc)) : rr) } as Partial<Block>) }}>{c}</td>)}</tr>)}</tbody></table>
      {editable && <button type="button" className="pd-link sm" onClick={() => commitBlock({ rows: [...b.rows, b.rows[0].map(() => '')] } as Partial<Block>)}>+ Row</button>}{b.caption && <figcaption>{b.caption}</figcaption>}</figure>
  } else if (b.kind === 'diagram') {
    body = <figure className="pd-ddiag"><DiagramSvg nodes={b.nodes} edges={b.edges} />{editable && <button type="button" className="pd-diag-edit" onClick={() => st.openDialog(close => <DiagramEditor block={b} onClose={close} onSave={(nodes, edges) => commitBlock({ nodes, edges } as Partial<Block>)} />)}><I n="edit" s={13} />Edit diagram</button>}<figcaption>{b.title}</figcaption></figure>
  } else if (b.kind === 'formula') {
    body = <figure className="pd-dformula"><div className="pd-formula">{b.tex}</div>{b.caption && <figcaption>{b.caption}</figcaption>}</figure>
  } else if (b.kind === 'toc') {
    const nums2 = outline(blocks)
    body = <div className="pd-dtoc"><div className="pd-dtoc-h">Table of Contents</div>{blocks.filter(x => x.kind === 'h').map(x => x.kind === 'h' && <div key={x.id} className={'l' + x.level}><span>{nums2[x.id]}</span>{x.text}</div>)}</div>
  }
  return <div id={'blk-' + b.id} className={'pd-blk' + (selected ? ' sel' : '') + (dim ? ' dim' : '')} onClick={onSelect}>
    <span className="pd-blk-gut" onClick={e => e.stopPropagation()}>
      {(b.kind === 'h' || b.kind === 'wi') && <img src={img('ria/images/linking/link.png')} alt="" title="Create Link" onClick={() => { void navigator.clipboard?.writeText(location.href.split('#')[0] + '#' + (b.kind === 'wi' ? 'workitem/' + b.wi : 'doc/' + docId)); st.toast('Link copied to clipboard', 'info') }} />}
      {gutIcon && <img className="k" src={gutIcon} alt="" title={gutTitle} />}
    </span>
    <div className="pd-blk-gutter"><Menu items={gutter} width={250} trigger={(_o, t) => <button type="button" className="pd-blk-menu" onClick={e => { e.stopPropagation(); t() }} aria-label="Block actions"><I n="drag" s={14} /></button>} /></div>
    <div className="pd-blk-content">{body}</div>
    <div className="pd-blk-side">{comments > 0 && <button type="button" className="pd-blk-com" onClick={e => { e.stopPropagation(); onComment() }} title={comments + ' open comment(s)'}><I n="comment" s={13} />{comments}</button>}</div>
  </div>
}

export function DiagramSvg({ nodes, edges, onNode, selected, onDown }: { nodes: DNode[]; edges: [string, string][]; onNode?: (id: string) => void; selected?: string | null; onDown?: (id: string, e: React.MouseEvent) => void }) {
  const W2 = Math.max(760, ...nodes.map(n => n.x + 150)), H2 = Math.max(160, ...nodes.map(n => n.y + 70))
  const nw = 130, nh = 44
  const byId = (id: string) => nodes.find(n => n.id === id)
  return <svg className="pd-diagram" viewBox={`0 0 ${W2} ${H2}`} width="100%" style={{ maxHeight: H2 + 10 }}>
    <defs><marker id="pd-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#4c4c68" /></marker></defs>
    {edges.map(([a, c], i) => { const A = byId(a), B = byId(c); if (!A || !B) return null; const x1 = A.x + nw, y1 = A.y + nh / 2, x2 = B.x, y2 = B.y + nh / 2; const back = x2 < x1; return <path key={i} d={back ? `M${A.x + nw / 2} ${A.y + nh} C ${A.x + nw / 2} ${A.y + nh + 40}, ${B.x + nw / 2} ${B.y + nh + 40}, ${B.x + nw / 2} ${B.y + nh}` : `M${x1} ${y1} C ${x1 + 40} ${y1}, ${x2 - 40} ${y2}, ${x2} ${y2}`} fill="none" stroke="#4c4c68" strokeWidth="1.4" markerEnd="url(#pd-arr)" /> })}
    {nodes.map(n => <g key={n.id} transform={`translate(${n.x} ${n.y})`} className={'pd-dn ' + (n.tone || 'ecu') + (selected === n.id ? ' sel' : '')} onClick={() => onNode?.(n.id)} onMouseDown={e => onDown?.(n.id, e)} style={{ cursor: onDown ? 'move' : 'default' }}>
      <rect width={nw} height={nh} rx="6" /><text x={nw / 2} y={nh / 2 + 4} textAnchor="middle">{n.label}</text></g>)}
  </svg>
}

function DiagramEditor({ block, onClose, onSave }: { block: Extract<Block, { kind: 'diagram' }>; onClose: () => void; onSave: (n: DNode[], e: [string, string][]) => void }) {
  const [nodes, setNodes] = useState<DNode[]>(block.nodes.map(n => ({ ...n })))
  const [edges, setEdges] = useState<[string, string][]>(block.edges.map(e => [...e] as [string, string]))
  const [sel, setSel] = useState<string | null>(null)
  const [connect, setConnect] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const down = (id: string, e: React.MouseEvent) => {
    if (connect) return
    const svg = (e.currentTarget as SVGGElement).ownerSVGElement!
    const pt = svg.createSVGPoint()
    const toLocal = (ev: MouseEvent) => { pt.x = ev.clientX; pt.y = ev.clientY; return pt.matrixTransform(svg.getScreenCTM()!.inverse()) }
    const n0 = nodes.find(n => n.id === id)!, p0 = toLocal(e.nativeEvent)
    const mv = (ev: MouseEvent) => { const p = toLocal(ev); setNodes(ns => ns.map(n => n.id === id ? { ...n, x: Math.max(0, Math.round((n0.x + p.x - p0.x) / 10) * 10), y: Math.max(0, Math.round((n0.y + p.y - p0.y) / 10) * 10) } : n)) }
    const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up) }
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up)
  }
  const click = (id: string) => {
    if (connect && sel && sel !== id) { setEdges(es => [...es, [sel, id]]); setConnect(false); setSel(id); return }
    setSel(id)
  }
  return <Dialog title="Diagram Editor" icon="diagram" onClose={onClose} width={900} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={() => { onSave(nodes, edges); onClose() }}>Save diagram</Btn></>}>
    <div className="pd-diag-tools">
      <Btn small icon="plus" onClick={() => { const id = uid('n'); setNodes(ns => [...ns, { id, label: 'New block', x: 40 + (ns.length % 4) * 170, y: 280, tone: 'fn' }]); setSel(id) }}>Add block</Btn>
      <Btn small icon="link" disabled={!sel} className={connect ? 'on' : ''} onClick={() => setConnect(!connect)}>{connect ? 'Click target block…' : 'Connect'}</Btn>
      <Btn small icon="edit" disabled={!sel} onClick={() => { const n = nodes.find(x => x.id === sel); const t = n && window.prompt('Label', n.label); if (t) setNodes(ns => ns.map(x => x.id === sel ? { ...x, label: t } : x)) }}>Rename</Btn>
      <select disabled={!sel} value={nodes.find(x => x.id === sel)?.tone || 'ecu'} onChange={e => setNodes(ns => ns.map(x => x.id === sel ? { ...x, tone: e.target.value as DNode['tone'] } : x))}><option value="sensor">Sensor</option><option value="ecu">ECU</option><option value="fn">Function</option><option value="act">Actuator</option></select>
      <Btn small icon="trash" disabled={!sel} onClick={() => { setNodes(ns => ns.filter(x => x.id !== sel)); setEdges(es => es.filter(e => e[0] !== sel && e[1] !== sel)); setSel(null) }}>Delete</Btn>
      <span className="pd-muted pd-small">Drag blocks to move them. Select a block, press Connect, then click the target.</span>
    </div>
    <div className="pd-diag-canvas" ref={wrap}><DiagramSvg nodes={nodes} edges={edges} selected={sel} onNode={click} onDown={down} /></div>
  </Dialog>
}

function RiskSheet({ blocks, editable }: { blocks: Block[]; editable: boolean }) {
  const st = useStore()
  const risks = blocks.filter(b => b.kind === 'wi').map(b => st.items[(b as { wi: string }).wi]).filter(w => w && w.type === 'risk') as WorkItem[]
  const set = (w: WorkItem, k: string, v: string | number) => st.act(d => ops.updateItem(d, d.me, w.id, { custom: { [k]: v } }))
  const num = (w: WorkItem, k: string) => editable ? <select className="pd-rs-num" value={String(w.custom[k] ?? '')} onChange={e => set(w, k, Number(e.target.value))}>{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => <option key={n}>{n}</option>)}</select> : String(w.custom[k] ?? '')
  const txt = (w: WorkItem, k: string) => <div className="pd-rs-txt" contentEditable={editable} suppressContentEditableWarning onBlur={e => { const v = e.currentTarget.textContent || ''; if (v !== String(w.custom[k] || '')) set(w, k, v) }}>{String(w.custom[k] || '')}</div>
  const mitig = (id: string) => st.links.filter(l => l.to === id && l.role === 'mitigates').map(l => l.from)
  return <div className="pd-risksheet">
    <div className="pd-rs-head"><b>DFMEA Worksheet</b><span className="pd-muted"> · {risks.length} failure modes · RPN = S × O × D (calculated field) · edit cells directly</span></div>
    <div className="pd-rs-scroll"><table className="pd-rs">
      <thead><tr><th rowSpan={2}>ID</th><th rowSpan={2}>Function</th><th rowSpan={2}>Failure Mode</th><th rowSpan={2}>Effect</th><th rowSpan={2}>S</th><th rowSpan={2}>Cause</th><th rowSpan={2}>O</th><th rowSpan={2}>Current Controls</th><th rowSpan={2}>D</th><th rowSpan={2}>RPN</th><th rowSpan={2}>Recommended Actions</th><th rowSpan={2}>Mitigation</th><th colSpan={4} className="pd-rs-after">After actions</th></tr>
        <tr><th className="pd-rs-after">S</th><th className="pd-rs-after">O</th><th className="pd-rs-after">D</th><th className="pd-rs-after">RPN</th></tr></thead>
      <tbody>{risks.map(w => <tr key={w.id}>
        <td><ItemRef id={w.id} showTitle={false} /></td><td>{txt(w, 'characteristic')}</td><td><b>{w.title}</b></td><td>{txt(w, 'effect')}</td>
        <td className="c">{num(w, 'severityRating')}</td><td>{txt(w, 'causes')}</td><td className="c">{num(w, 'occurrenceRating')}</td><td>{txt(w, 'controls')}</td><td className="c">{num(w, 'detectionRating')}</td>
        <td className="c"><span className={'pd-rpn ' + rpnTone(rpn(w))}>{rpn(w)}</span></td><td>{txt(w, 'recommendedActions')}</td>
        <td>{mitig(w.id).map(m => <div key={m}><ItemRef id={m} showTitle={false} /> <Status type="task" s={st.items[m]?.status || 'open'} /></div>)}</td>
        <td className="c pd-rs-after">{num(w, 'severityRatingNew')}</td><td className="c pd-rs-after">{num(w, 'occurrenceRatingNew')}</td><td className="c pd-rs-after">{num(w, 'detectionRatingNew')}</td><td className="c pd-rs-after"><span className={'pd-rpn ' + rpnTone(rpn(w, 'New'))}>{rpn(w, 'New')}</span></td>
      </tr>)}</tbody>
    </table></div>
  </div>
}

function DocComments({ doc, sel, onSelect }: { doc: Doc; sel: string | null; onSelect: (b: string) => void }) {
  const st = useStore()
  const [text, setText] = useState('')
  const [showResolved, setShowResolved] = useState(false)
  const [reply, setReply] = useState<Record<string, string>>({})
  const list = doc.comments.filter(c => showResolved || !c.resolved)
  const label = (bid: string) => { const b = doc.blocks.find(x => x.id === bid); return !b ? 'Document' : b.kind === 'wi' ? b.wi : b.kind === 'h' ? b.text : b.kind === 'p' ? stripHtml(b.html).slice(0, 40) + '…' : b.kind }
  return <div className="pd-doccom">
    <div className="pd-doccom-top"><label className="pd-check"><input type="checkbox" checked={showResolved} onChange={e => setShowResolved(e.target.checked)} />Show resolved</label></div>
    {list.length === 0 && <div className="pd-muted pd-pad">No comments.</div>}
    {list.map(c => <div key={c.id} className={'pd-dcom' + (sel === c.block ? ' on' : '') + (c.resolved ? ' resolved' : '')} onClick={() => onSelect(c.block)}>
      <div className="pd-dcom-anchor"><I n="comment" s={12} />{label(c.block)}</div>
      <div className="pd-comment-h"><Avatar u={st.user(c.author)} s={22} /><b>{st.user(c.author).name}</b><span className="pd-muted">{relTime(c.date)}</span></div>
      <div className="pd-comment-t">{c.text}</div>
      {c.replies.map(r => <div key={r.id} className="pd-comment reply"><div className="pd-comment-h"><Avatar u={st.user(r.author)} s={18} /><b>{st.user(r.author).name}</b><span className="pd-muted">{relTime(r.date)}</span></div><div className="pd-comment-t">{r.text}</div></div>)}
      {!st.baseline && <div className="pd-dcom-act" onClick={e => e.stopPropagation()}>
        <input placeholder="Reply…" value={reply[c.id] || ''} onChange={e => setReply(r => ({ ...r, [c.id]: e.target.value }))} onKeyDown={e => { if (e.key === 'Enter' && reply[c.id]?.trim()) { st.act(d => { d.docs[doc.id].comments.find(x => x.id === c.id)?.replies.push({ id: uid('r'), author: d.me, date: ops.nowIso(), text: reply[c.id].trim(), replies: [] }) }, 'Reply added'); setReply(r => ({ ...r, [c.id]: '' })) } }} />
        <button type="button" className="pd-link sm" onClick={() => st.act(d => { const x = d.docs[doc.id].comments.find(y => y.id === c.id); if (x) x.resolved = !x.resolved }, c.resolved ? 'Comment reopened' : 'Comment resolved')}>{c.resolved ? 'Reopen' : 'Resolve'}</button>
      </div>}
    </div>)}
    {!st.baseline && <div className="pd-doccom-new">
      <div className="pd-muted pd-small">{sel ? <>Comment on: <b>{label(sel)}</b></> : 'Select a paragraph or Work Item in the document to comment on it.'}</div>
      <textarea id="pd-newdoccomment" rows={3} value={text} disabled={!sel} placeholder="Write a comment…" onChange={e => setText(e.target.value)} />
      <Btn small kind="primary" disabled={!sel || !text.trim()} onClick={() => { st.act(d => { d.docs[doc.id].comments.push({ id: uid('dc'), block: sel!, author: d.me, date: ops.nowIso(), text: text.trim(), replies: [] }); ops.hist(d, { user: d.me, target: doc.id, kind: 'comment', text: `commented on document "${doc.title}"`, project: doc.project }) }, 'Comment added'); setText('') }}>Add comment</Btn>
    </div>}
  </div>
}

function DocProps({ doc, blocks }: { doc: Doc; blocks: Block[] }) {
  const st = useStore()
  const wis = blocks.filter(b => b.kind === 'wi').map(b => st.items[(b as { wi: string }).wi]).filter(Boolean) as WorkItem[]
  const byStatus: Record<string, number> = {}
  wis.forEach(w => { const n = statusOpt(w.type, w.status).name; byStatus[n] = (byStatus[n] || 0) + 1 })
  const covered = wis.filter(w => isReq(w.type) && st.links.some(l => l.to === w.id && l.role === 'verifies')).length
  const reqs = wis.filter(w => isReq(w.type)).length
  return <div className="pd-pad"><table className="pd-kv"><tbody>
    <tr><th>Title</th><td>{doc.title}</td></tr><tr><th>Space</th><td>{doc.space === '_default' ? 'Default Space' : doc.space}</td></tr>
    <tr><th>Type</th><td>{doc.docType}</td></tr><tr><th>Status</th><td><EnumLabel o={docStatus(doc.status)} /></td></tr>
    <tr><th>Author</th><td><UserTag id={doc.author} /></td></tr><tr><th>Created</th><td>{fmtDateTime(doc.created)}</td></tr><tr><th>Updated</th><td>{fmtDateTime(doc.updated)}</td></tr>
    <tr><th>Work Items</th><td>{wis.length}</td></tr>
    {Object.entries(byStatus).map(([k, v]) => <tr key={k}><th className="pd-indent">{k}</th><td>{v}</td></tr>)}
    {reqs > 0 && <tr><th>Verification coverage</th><td><b>{Math.round((covered / reqs) * 100)}%</b> ({covered}/{reqs})</td></tr>}
    {doc.branchOf && <tr><th>Branched from</th><td>{st.db.docs[doc.branchOf.doc]?.title} @ rev. {doc.branchOf.rev}</td></tr>}
    <tr><th>URL</th><td className="pd-small">…/polarion/#/project/{doc.project}/wiki/{doc.space}/{encodeURIComponent(doc.title)}</td></tr>
  </tbody></table></div>
}

function DocSignatures({ doc, me, onAction }: { doc: Doc; me: string; onAction: (a: typeof DOC_WORKFLOW[number]) => void }) {
  const st = useStore()
  const mine = doc.signatures.find(s => s.user === me)
  const sign = (status: 'signed' | 'declined') => st.openDialog(close => status === 'declined' ? <Dialog title="Decline signature" onClose={close} width={400} footer={<><Btn onClick={close}>Cancel</Btn><Btn kind="danger" onClick={() => { st.act(d => { const s = d.docs[doc.id].signatures.find(x => x.user === d.me); if (s) { s.status = 'declined'; s.date = ops.nowIso() } }, 'Signature declined'); close() }}>Decline</Btn></>}><p>Declining returns the document to the author for rework.</p></Dialog> : <SignDialog what={doc.title} action="Review" onClose={close} onSign={() => { st.act(d => { const s = d.docs[doc.id].signatures.find(x => x.user === d.me); if (s) { s.status = 'signed'; s.date = ops.nowIso(); s.meaning = 'Reviewed' } else d.docs[doc.id].signatures.push({ user: d.me, status: 'signed', date: ops.nowIso(), meaning: 'Reviewed' }); ops.hist(d, { user: d.me, target: doc.id, kind: 'sign', text: `signed document "${doc.title}"`, project: doc.project }) }, 'Document signed'); close() }} />)
  const approve = DOC_WORKFLOW.find(a => a.id === 'approve' && a.from.includes(doc.status))
  return <div className="pd-pad">
    <div className="pd-muted pd-small">Document workflow: Draft → In Review → Approved (signatures required) → Published</div>
    <div className="pd-wfline">{DOC_STATUS.map((s, i) => <span key={s.id} className={'pd-wfstep' + (s.id === doc.status ? ' on' : '') + (DOC_STATUS.findIndex(x => x.id === doc.status) > i ? ' done' : '')}>{s.name}</span>)}</div>
    <h4>Signatures</h4>
    {doc.signatures.length === 0 && <div className="pd-muted">No signatures requested.</div>}
    {doc.signatures.map(s => <div key={s.user} className="pd-sigrow"><UserTag id={s.user} /><span className={'pd-appr ' + (s.status === 'signed' ? 'approved' : s.status === 'declined' ? 'disapproved' : 'waiting')}>{s.status}</span><span className="pd-muted pd-small">{s.meaning}{s.date ? ' · ' + fmtDate(s.date) : ''}</span></div>)}
    {mine && mine.status === 'waiting' && doc.status === 'inReview' && <div className="pd-row"><Btn kind="primary" icon="sign" onClick={() => sign('signed')}>Sign</Btn><Btn onClick={() => sign('declined')}>Decline</Btn></div>}
    {!mine && st.canEdit && <button type="button" className="pd-link sm" onClick={() => st.act(d => { d.docs[doc.id].signatures.push({ user: 'ytanaka', status: 'waiting' }) }, 'Signature requested from Yuki Tanaka')}>+ Request signature from customer reviewer</button>}
    {approve && <div className="pd-pad-t"><Btn kind="primary" icon="sign" disabled={!st.canEdit} onClick={() => onAction(approve)}>Approve document</Btn></div>}
  </div>
}

function DocHistory({ doc }: { doc: Doc }) {
  const st = useStore()
  const hs = st.db.history.filter(h => h.target === doc.id || (h.kind !== 'doc' && doc.blocks.some(b => b.kind === 'wi' && b.wi === h.target))).slice(-25).reverse()
  return <div className="pd-pad">
    <h4>Baselines</h4>
    {st.db.baselines.filter(b => b.project === doc.project).map(b => <div key={b.id} className="pd-blrow"><I n="baseline" /><b>{b.name}</b><span className="pd-muted">rev. {b.rev}</span><span className="pd-flex" /><button type="button" className="pd-link sm" onClick={() => st.openDialog(close => <CompareDialog doc={doc} onClose={close} initial={b.id} />)}>Compare</button><button type="button" className="pd-link sm" onClick={() => st.setBaseline(b)}>Open</button></div>)}
    <h4>Recent changes</h4>
    {hs.map(h => <div key={h.rev} className="pd-hrow"><code className="pd-code">{h.rev}</code><Avatar u={st.user(h.user)} s={18} /><span>{h.text}</span><span className="pd-muted pd-small">{relTime(h.date)}</span></div>)}
  </div>
}

function DocVariants({ doc, variant, setVariant }: { doc: Doc; variant: string; setVariant: (v: string) => void }) {
  const st = useStore()
  const { db } = st
  const v = db.variants.find(x => x.id === variant)
  const generate = () => {
    if (!v) return
    let nid = ''
    st.act(d => { const bl = d.docs[doc.id].blocks.filter(b => b.kind !== 'wi' || !d.variantRules[b.wi] || v.features.includes(d.variantRules[b.wi])).map(b => ({ ...b, id: uid('b') }) as Block); nid = ops.createDoc(d, d.me, doc.project, doc.space, `${doc.title} – ${v.name}`, doc.docType, bl); d.docs[nid].derived = doc.id }, `Variant specification generated for ${v.name}`)
    if (nid) st.nav({ view: 'doc', id: nid })
  }
  return <div className="pd-pad">
    <p className="pd-muted pd-small">Polarion VARIANTS evaluates the feature conditions of each Work Item against the selected variant.</p>
    <Field label="Preview variant"><select value={variant} onChange={e => setVariant(e.target.value)}><option value="">Master (all variants)</option>{db.variants.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
    <h4>Feature conditions in this document</h4>
    <table className="pd-mini"><tbody>{doc.blocks.filter(b => b.kind === 'wi' && db.variantRules[b.wi]).map(b => b.kind === 'wi' && <tr key={b.id}><td><ItemRef id={b.wi} showTitle={false} /></td><td><code className="pd-code">{db.features.find(f => f.id === db.variantRules[b.wi])?.name}</code></td><td>{v ? (v.features.includes(db.variantRules[b.wi]) ? <span className="pd-ok">included</span> : <span className="pd-no">excluded</span>) : ''}</td></tr>)}</tbody></table>
    <div className="pd-pad-t"><Btn kind="primary" icon="variants" disabled={!v || !st.canEdit} onClick={generate}>Generate Variant Specification</Btn></div>
  </div>
}

// ------------------------------------------------------------------ compare / branch / merge
function CompareDialog({ doc, onClose, initial }: { doc: Doc; onClose: () => void; initial?: string }) {
  const st = useStore()
  const bls = st.db.baselines.filter(b => b.project === doc.project)
  const [src, setSrc] = useState(initial || (doc.branchOf ? 'master' : bls[bls.length - 1]?.id || ''))
  const [onlyChanges, setOnlyChanges] = useState(true)
  const left: { blocks: Block[]; items: Record<string, WorkItem> } = src === 'master' && doc.branchOf ? { blocks: st.db.docs[doc.branchOf.doc]?.blocks || [], items: st.db.items } : (() => { const b = bls.find(x => x.id === src); return { blocks: b?.snapshot.docs[doc.id] || [], items: b?.snapshot.items || {} } })()
  const right = { blocks: doc.blocks, items: st.db.items }
  const keyOf = (b: Block) => b.kind === 'wi' ? 'wi:' + b.wi : b.id
  const leftMap = new Map(left.blocks.map(b => [keyOf(b), b]))
  const rightKeys = new Set(right.blocks.map(keyOf))
  const textOf = (b: Block, its: Record<string, WorkItem>) => b.kind === 'h' ? b.text : b.kind === 'p' ? stripHtml(b.html) : b.kind === 'wi' ? (its[b.wi] ? its[b.wi].title + ' — ' + stripHtml(its[b.wi].description) : b.wi) : b.kind
  const rows: { k: string; state: 'same' | 'add' | 'del' | 'chg'; a?: string; b?: string; label: string }[] = []
  right.blocks.forEach(b => {
    const k = keyOf(b), L = leftMap.get(k)
    const tb = textOf(b, right.items)
    const label = b.kind === 'wi' ? b.wi : b.kind === 'h' ? 'Heading' : b.kind === 'p' ? 'Paragraph' : b.kind
    if (!L) rows.push({ k, state: 'add', b: tb, label })
    else { const ta = textOf(L, left.items); rows.push({ k, state: ta === tb ? 'same' : 'chg', a: ta, b: tb, label }) }
  })
  left.blocks.forEach(b => { if (!rightKeys.has(keyOf(b))) rows.push({ k: keyOf(b), state: 'del', a: textOf(b, left.items), label: b.kind === 'wi' ? b.wi : b.kind }) })
  const counts = { add: rows.filter(r => r.state === 'add').length, del: rows.filter(r => r.state === 'del').length, chg: rows.filter(r => r.state === 'chg').length }
  return <Dialog title={'Compare – ' + doc.title} icon="compare" onClose={onClose} width={980} footer={<Btn kind="primary" onClick={onClose}>Close</Btn>}>
    <div className="pd-row">
      <Field label="Compare"><select value={src} onChange={e => setSrc(e.target.value)}>{doc.branchOf && <option value="master">Master document (HEAD)</option>}{bls.map(b => <option key={b.id} value={b.id}>Baseline: {b.name} (rev. {b.rev})</option>)}</select></Field>
      <span className="pd-cmp-arrow">↔ HEAD (rev. {st.db.rev})</span>
      <label className="pd-check"><input type="checkbox" checked={onlyChanges} onChange={e => setOnlyChanges(e.target.checked)} />Show only differences</label>
      <span className="pd-flex" /><span className="pd-cmp-sum"><span className="pd-d-add">+{counts.add} added</span><span className="pd-d-chg">{counts.chg} modified</span><span className="pd-d-del">−{counts.del} removed</span></span>
    </div>
    <div className="pd-cmp">{rows.filter(r => !onlyChanges || r.state !== 'same').map(r => <div key={r.k + r.state} className={'pd-cmp-row ' + r.state}>
      <div className="pd-cmp-l">{r.label}</div>
      <div className="pd-cmp-c">{r.state === 'chg' ? wordDiff(r.a || '', r.b || '').map((p, i) => <span key={i} className={'pd-d-' + p.k}>{p.t}</span>) : r.state === 'del' ? <span className="pd-d-del">{r.a}</span> : r.state === 'add' ? <span className="pd-d-add">{r.b}</span> : r.b}</div>
    </div>)}{rows.every(r => r.state === 'same') && <div className="pd-muted pd-pad">No differences.</div>}</div>
  </Dialog>
}

function BranchDialog({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const st = useStore()
  const [title, setTitle] = useState(doc.title + ' – Export Variant')
  const [mode, setMode] = useState<'reference' | 'copy'>('reference')
  const create = () => {
    let nid = ''
    st.act(d => {
      const src = d.docs[doc.id]
      if (mode === 'reference') {
        const frozen: Record<string, Pick<WorkItem, 'title' | 'description' | 'status'>> = {}
        src.blocks.forEach(b => { if (b.kind === 'wi' && d.items[b.wi]) frozen[b.wi] = { title: d.items[b.wi].title, description: d.items[b.wi].description, status: d.items[b.wi].status } })
        nid = ops.createDoc(d, d.me, src.project, src.space, title, src.docType, src.blocks.map(b => ({ ...b, id: b.kind === 'wi' ? 'b-' + b.wi : uid('b') }) as Block))
        d.docs[nid].branchOf = { doc: src.id, rev: d.rev, frozen }
      } else {
        const bl: Block[] = src.blocks.map(b => {
          if (b.kind !== 'wi' || !d.items[b.wi]) return { ...b, id: uid('b') } as Block
          const o = d.items[b.wi]
          const cid = ops.createItem(d, d.me, src.project, { ...structuredClone(o), type: o.type, title: o.title })
          ops.addLink(d, d.me, cid, 'branched_from', o.id)
          return { id: 'b-' + cid, kind: 'wi', wi: cid }
        })
        nid = ops.createDoc(d, d.me, src.project, src.space, title, src.docType, bl)
      }
    }, 'Branch created')
    onClose(); if (nid) st.nav({ view: 'doc', id: nid })
  }
  return <Dialog title="Create Branch" icon="branch" onClose={onClose} width={560} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={create}>Create Branch</Btn></>}>
    <Field label="Source"><span>{doc.title} @ HEAD (rev. {st.db.rev})</span></Field>
    <Field label="Branch title"><input value={title} onChange={e => setTitle(e.target.value)} /></Field>
    <Field label="Work Items"><div className="pd-radio">
      <label><input type="radio" checked={mode === 'reference'} onChange={() => setMode('reference')} /><b>Reference</b> – items are frozen at the current revision and read-only in the branch; changes can be merged later.</label>
      <label><input type="radio" checked={mode === 'copy'} onChange={() => setMode('copy')} /><b>Copy</b> – create independent copies linked with “is branched from”.</label>
    </div></Field>
  </Dialog>
}

function MergeDialog({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const st = useStore()
  const fr = doc.branchOf!.frozen
  const changed = Object.entries(fr).filter(([id, f]) => st.db.items[id] && (st.db.items[id].title !== f.title || st.db.items[id].description !== f.description || st.db.items[id].status !== f.status))
  const [sel, setSel] = useState<string[]>(changed.map(c => c[0]))
  return <Dialog title="Merge from Master" icon="refresh" onClose={onClose} width={820} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={!sel.length} onClick={() => { st.act(d => { const b = d.docs[doc.id].branchOf!; sel.forEach(id => { const w = d.items[id]; b.frozen[id] = { title: w.title, description: w.description, status: w.status } }); b.rev = d.rev; ops.hist(d, { user: d.me, target: doc.id, kind: 'doc', text: `merged ${sel.length} change(s) from master into "${doc.title}"`, project: doc.project }) }, `${sel.length} change(s) merged`); onClose() }}>Merge {sel.length} change(s)</Btn></>}>
    {changed.length === 0 ? <div className="pd-muted pd-pad">The branch is up to date with the master document. Edit a referenced requirement in the master document to see it here.</div> :
      <div className="pd-cmp">{changed.map(([id, f]) => { const w = st.db.items[id]; return <div key={id} className="pd-cmp-row chg"><div className="pd-cmp-l"><label className="pd-check"><input type="checkbox" checked={sel.includes(id)} onChange={e => setSel(s => e.target.checked ? [...s, id] : s.filter(x => x !== id))} />{id}</label></div><div className="pd-cmp-c">{wordDiff(f.title + ' — ' + stripHtml(f.description), w.title + ' — ' + stripHtml(w.description)).map((p, i) => <span key={i} className={'pd-d-' + p.k}>{p.t}</span>)}{f.status !== w.status && <div className="pd-small">Status: {statusOpt(w.type, f.status).name} → {statusOpt(w.type, w.status).name}</div>}</div></div> })}</div>}
  </Dialog>
}

function ReferenceDialog({ doc, onClose, onPick, crossRef }: { doc: Doc; onClose: () => void; onPick: (id: string) => void; crossRef?: boolean }) {
  const st = useStore()
  const [q, setQ] = useState('')
  const inDoc = new Set(doc.blocks.filter(b => b.kind === 'wi').map(b => (b as { wi: string }).wi))
  const list = Object.values(st.db.items).filter(w => (crossRef || !inDoc.has(w.id)) && (w.id + ' ' + w.title).toLowerCase().includes(q.toLowerCase())).slice(0, 40)
  return <Dialog title={crossRef ? 'Insert Cross-reference' : 'Add Referenced Work Item'} icon="link" onClose={onClose} width={620}>
    <input className="pd-in" autoFocus placeholder="Search Work Items in all projects" value={q} onChange={e => setQ(e.target.value)} />
    <div className="pd-pick">{list.map(w => <button type="button" key={w.id} className="pd-pick-row" onClick={() => { onPick(w.id); onClose() }}><TypeIcon t={w.type} s={14} /><b>{w.id}</b><span>{w.title}</span>{w.project !== doc.project && <span className="pd-tag">{st.db.projects.find(p => p.id === w.project)?.name}</span>}</button>)}</div>
  </Dialog>
}

function FindReplaceDialog({ doc, onClose, editable }: { doc: Doc; onClose: () => void; editable: boolean }) {
  const st = useStore()
  const [f, setF] = useState(''), [r, setR] = useState('')
  const hits = f ? doc.blocks.filter(b => (b.kind === 'h' && b.text.includes(f)) || (b.kind === 'p' && stripHtml(b.html).includes(f)) || (b.kind === 'wi' && ((st.db.items[b.wi]?.title || '').includes(f) || stripHtml(st.db.items[b.wi]?.description || '').includes(f)))) : []
  return <Dialog title="Find and Replace" icon="search" onClose={onClose} width={480} footer={<><Btn onClick={onClose}>Close</Btn><Btn kind="primary" disabled={!editable || !f || !hits.length} onClick={() => { st.act(d => { const bs = d.docs[doc.id].blocks.map(b => b.kind === 'h' ? { ...b, text: b.text.split(f).join(r) } : b.kind === 'p' ? { ...b, html: b.html.split(f).join(r) } : b); ops.setBlocks(d, d.me, doc.id, bs, 'replaced text in'); hits.forEach(b => { if (b.kind === 'wi' && d.items[b.wi]) ops.updateItem(d, d.me, b.wi, { title: d.items[b.wi].title.split(f).join(r), description: d.items[b.wi].description.split(f).join(r) }) }) }, `Replaced in ${hits.length} place(s)`); onClose() }}>Replace all</Btn></>}>
    <Field label="Find"><input autoFocus value={f} onChange={e => setF(e.target.value)} /></Field>
    <Field label="Replace with"><input value={r} onChange={e => setR(e.target.value)} /></Field>
    <div className="pd-muted">{f ? `${hits.length} paragraph(s) / Work Item(s) match` : 'Enter text to search'}</div>
  </Dialog>
}

function RoundTripDialog({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const st = useStore()
  const target = doc.blocks.find(b => b.kind === 'wi' && st.db.items[b.wi]) as { wi: string } | undefined
  const w = target ? st.db.items[target.wi] : undefined
  const newDesc = w ? w.description.replace(/\.$/, '') + ', including in tunnels and on bridges.' : ''
  return <Dialog title="Import Changes from Word" icon="upload" onClose={onClose} width={720} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" disabled={!w} onClick={() => { if (w) st.act(d => { ops.updateItem(d, d.me, w.id, { description: newDesc }); d.docs[doc.id].comments.push({ id: uid('dc'), block: 'b-' + w.id, author: 'ytanaka', date: ops.nowIso(), text: 'Please also consider tunnels and bridges (imported from Word review copy).', replies: [] }) }, 'Changes and comments imported from Word'); onClose() }}>Import changes</Btn></>}>
    <Field label="File"><span className="pd-file"><I n="attach" />{doc.title.replace(/\W+/g, '_')}_review_OEM.docx <span className="pd-muted">(exported for round-trip on Dec 2)</span></span></Field>
    <p>Polarion detected the following changes made by the reviewer in Word:</p>
    {w && <div className="pd-cmp"><div className="pd-cmp-row chg"><div className="pd-cmp-l">{w.id}</div><div className="pd-cmp-c">{wordDiff(stripHtml(w.description), stripHtml(newDesc)).map((p, i) => <span key={i} className={'pd-d-' + p.k}>{p.t}</span>)}</div></div><div className="pd-cmp-row add"><div className="pd-cmp-l">Comment</div><div className="pd-cmp-c"><span className="pd-d-add">Yuki Tanaka: “Please also consider tunnels and bridges.”</span></div></div></div>}
  </Dialog>
}

function PublishTcDialog({ doc, onClose }: { doc: Doc; onClose: () => void }) {
  const st = useStore()
  return <Dialog title="Publish to Teamcenter" icon="plug" onClose={onClose} width={520} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={() => { st.act(d => ops.hist(d, { user: d.me, target: doc.id, kind: 'doc', text: `published "${doc.title}" to Teamcenter (Specification 000981/A)`, project: doc.project }), 'Published to Teamcenter as Specification 000981/A'); onClose() }}>Publish</Btn></>}>
    <Field label="Teamcenter server"><span>https://tc.drivepilot.example/awc (Active Workspace 2606)</span></Field>
    <Field label="Target folder"><select><option>Drive Pilot / Specifications</option><option>Drive Pilot / Releases / R1.0</option></select></Field>
    <Field label="Publish as"><select><option>Specification (PDF + structure)</option><option>Requirement Specification (Linked Data)</option></select></Field>
    <label className="pd-check"><input type="checkbox" defaultChecked />Include Work Item links to Teamcenter parts</label>
  </Dialog>
}

export function ImportWordDialog({ onClose }: { onClose: () => void }) {
  const st = useStore()
  const [rule, setRule] = useState(true)
  const content: [string, string][] = [['h', 'Parking Assist'], ['p', 'This chapter describes the parking assist function requested by the OEM.'], ['r', 'The system shall detect obstacles behind the vehicle up to 2.5 m when reversing.'], ['r', 'The system shall warn the driver acoustically with increasing frequency as the distance decreases.'], ['h', 'Remote Parking'], ['r', 'The system shall allow the driver to park remotely using the smartphone app within 6 m of the vehicle.'], ['p', 'Note: remote parking is optional for the KR market.']]
  return <Dialog title="Import from Word" icon="upload" onClose={onClose} width={760} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn kind="primary" onClick={() => {
    let nid = ''
    st.act(d => {
      const bl: Block[] = content.map(([k, t]) => {
        if (k === 'h') return { id: uid('b'), kind: 'h', level: 1, text: t }
        if (k === 'r' && rule) { const id = ops.createItem(d, d.me, st.project.id, { type: 'systemrequirement', title: t.replace('The system shall ', '').replace(/\.$/, '').replace(/^./, c => c.toUpperCase()).slice(0, 60), description: t, custom: { component: 'Platform' } }); return { id: 'b-' + id, kind: 'wi', wi: id } }
        return { id: uid('b'), kind: 'p', html: esc(t) }
      })
      nid = ops.createDoc(d, d.me, st.project.id, 'Requirements', 'OEM Parking Assist Specification', 'requirements', bl)
    }, 'Word document imported')
    onClose(); if (nid) st.nav({ view: 'doc', id: nid })
  }}>Import</Btn></>}>
    <Field label="File"><span className="pd-file"><I n="attach" />OEM_Parking_Assist_Spec_v3.docx <span className="pd-muted">(sample)</span></span></Field>
    <Field label="Rules"><label className="pd-check"><input type="checkbox" checked={rule} onChange={e => setRule(e.target.checked)} />Paragraphs containing “shall” → <TypeIcon t="systemrequirement" s={13} /> System Requirement</label><div className="pd-muted pd-small">Heading styles → document headings · other paragraphs → text</div></Field>
    <div className="pd-import-prev">{content.map(([k, t], i) => <div key={i} className={'pd-ip ' + k + (k === 'r' && rule ? ' wi' : '')}>{k === 'r' && rule && <TypeIcon t="systemrequirement" s={13} />}{t}</div>)}</div>
  </Dialog>
}

function docHtml(doc: Doc, blocks: Block[], items: Record<string, WorkItem>) {
  const nums = outline(blocks)
  const body = blocks.map(b => {
    if (b.kind === 'h') return `<h${b.level}>${nums[b.id]} ${esc(b.text)}</h${b.level}>`
    if (b.kind === 'p') return `<p>${b.html}</p>`
    if (b.kind === 'wi') { const w = items[b.wi]; return w ? `<div style="margin:8px 0;padding:6px 10px;border-left:3px solid ${typeDef(w.type).color}"><b>${w.id} – ${esc(w.title)}</b><div>${w.description}</div></div>` : '' }
    if (b.kind === 'table') return '<table border="1" cellpadding="4" style="border-collapse:collapse">' + b.rows.map((r, i) => '<tr>' + r.map(c => i === 0 ? `<th>${esc(c)}</th>` : `<td>${esc(c)}</td>`).join('') + '</tr>').join('') + '</table>'
    if (b.kind === 'formula') return `<p style="font-family:serif;font-style:italic;text-align:center">${esc(b.tex)}</p>`
    if (b.kind === 'diagram') return `<p><i>[${esc(b.title)}]</i></p>`
    return ''
  }).join('\n')
  return `<html><head><meta charset="utf-8"><title>${esc(doc.title)}</title><style>body{font-family:Arial;font-size:11pt}h1{font-size:16pt}h2{font-size:13pt}</style></head><body><h1 style="font-size:22pt">${esc(doc.title)}</h1><p style="color:#666">Status: ${docStatus(doc.status).name} · Exported from Polarion 2612 on ${new Date().toLocaleDateString('en-US')}</p>${body}</body></html>`
}

// Compact "Work Item Properties" sidebar of the LiveDoc editor (measured on 2612):
// [icon] ID - Title · Fields (*Severity, *Status …) · Links (Edit Links, grouped by role) · Documents
function DocWiProps({ id }: { id: string }) {
  const st = useStore()
  const { items, links, db, act, canEdit } = st
  const w = items[id]
  if (!w) return null
  const run = (aid: string) => {
    const a = actionsFor(w.type, w.status).find(x => x.id === aid)
    if (!a) return
    const msg = `${w.id}: ${a.name} → ${statusOpt(w.type, a.to).name}`
    const go = (extra: Partial<WorkItem> = {}) => act(d => { ops.runAction(d, d.me, w.id, a.id, extra); if (a.signature && db.settings.esign) ops.signItem(d, d.me, w.id, a.name === 'Approve' ? 'Approved' : a.name) }, msg)
    if (a.signature && db.settings.esign) st.openDialog(close => <SignDialog what={`${w.id} - ${w.title}`} action={a.name} onClose={close} onSign={() => { close(); go() }} />)
    else if (a.requires?.includes('resolution')) st.openDialog(close => <ResolutionDialog action={a.name} onClose={close} onOk={res => { close(); go({ resolution: res }) }} />)
    else go()
  }
  const groups: Record<string, string[]> = {}
  links.filter(l => l.from === id).forEach(l => { const k = roleDef(l.role).name; (groups[k] = groups[k] || []).push(l.to) })
  links.filter(l => l.to === id).forEach(l => { const k = roleDef(l.role).opposite; (groups[k] = groups[k] || []).push(l.from) })
  const docs = Object.values(db.docs).filter(d => d.blocks.some(b => b.kind === 'wi' && b.wi === id))
  const ro = !canEdit
  return <div className="pd-dwp">
    <div className="pd-dwp-t"><TypeIcon t={w.type} s={16} /><b>{w.id}</b>{' - '}<button type="button" className="pd-dwp-a" onClick={() => st.nav({ view: 'workitem', id })}>{w.title}</button></div>
    <div className="pd-dwp-h"><span>Fields</span></div>
    <div className="pd-dwp-row"><label><i>*</i>Severity:</label><span className="pd-dwp-sel"><Severity type={w.type} s={w.severity} /><select value={w.severity} disabled={ro} aria-label="Severity" onChange={e => { const v = e.target.value; act(d => ops.updateItem(d, d.me, id, { severity: v }), `${id} saved`) }}>{severitiesFor(w.type).map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></span></div>
    <div className="pd-dwp-row"><label><i>*</i>Status:</label><span className="pd-dwp-sel"><Status type={w.type} s={w.status} /><select value="" disabled={ro} aria-label="Status" onChange={e => { if (e.target.value) run(e.target.value) }}><option value="">{statusOpt(w.type, w.status).name}</option>{actionsFor(w.type, w.status).map(a => <option key={a.id} value={a.id}>{a.name} → {statusOpt(w.type, a.to).name}</option>)}</select></span></div>
    {isReq(w.type) && <div className="pd-dwp-row"><label>ASIL:</label><span className="pd-dwp-v">{String(w.custom.asil || '')}</span></div>}
    <div className="pd-dwp-row"><label>Assignee:</label><span className="pd-dwp-v">{w.assignee.map(u => st.user(u).name).join(', ')}</span></div>
    <div className="pd-dwp-h"><span>Links</span></div>
    <button type="button" className="pd-dwp-edit" disabled={ro} onClick={() => st.openDialog(close => <LinkDialog from={id} onClose={close} />)}>Edit Links</button>
    {Object.entries(groups).sort(([a], [b]) => a.localeCompare(b)).map(([role, ids]) => <div key={role} className="pd-dwp-lg"><b>{role}</b>
      {ids.map(o => <div key={o} className="pd-dwp-li">{items[o] ? <TypeIcon t={items[o].type} s={14} /> : null}<span>{o}</span>{' - '}<button type="button" className="pd-dwp-a" onClick={() => st.nav({ view: 'workitem', id: o })}>{items[o]?.title || ''}</button></div>)}
    </div>)}
    <div className="pd-dwp-h"><span>Documents</span></div>
    {docs.map(d => <div key={d.id} className="pd-dwp-li"><img src={docIcon(d.docType)} alt="" /><button type="button" className="pd-dwp-a" onClick={() => st.nav({ view: 'doc', id: d.id })}>{d.title}</button></div>)}
    <div className="pd-dwp-h"><span>Hyperlinks</span></div>
    {w.hyperlinks.map(h => <div key={h.url} className="pd-dwp-li"><span>{h.role}</span>{' - '}<a className="pd-dwp-a" href={h.url} target="_blank" rel="noreferrer">{h.url}</a></div>)}
    <div className="pd-dwp-h"><span>Linked Revisions</span></div>
    {db.commits.filter(c => c.items.includes(id)).map(c => <div key={c.hash} className="pd-dwp-li"><span>{c.hash.slice(0, 8)}</span>{' - '}{c.message}</div>)}
  </div>
}
