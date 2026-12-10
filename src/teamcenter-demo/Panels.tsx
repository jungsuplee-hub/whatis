import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button, CmdBar, Icon, Lov, Prop, Tabs, TextProp, TypeImg, cx } from './ui'
import { DefaultCell, CellList } from './cells'
import { ME, objStr, typeIcon, typeLabel, useStore, type Job, type TcObj, type Task } from './store'
import { useNav } from './nav'

export type PanelReq = { kind: 'add' | 'edit' | 'submit' | 'revise' | 'saveas'; target: string; upload?: boolean; dataset?: boolean; change?: boolean; bom?: boolean }
const C = createContext<{ open: (p: PanelReq) => void; close: () => void; cur: PanelReq | null }>({ open: () => { }, close: () => { }, cur: null })
export const usePanels = () => useContext(C)

export function PanelProvider({ children, doc }: { children: ReactNode; doc: Document }) {
  const [cur, setCur] = useState<PanelReq | null>(null)
  useEffect(() => { const h = () => setCur(null); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h) }, [])
  return <C.Provider value={{ open: setCur, close: () => setCur(null), cur }}>{children}{cur && createPortal(<PanelHost req={cur} close={() => setCur(null)} />, doc.body)}</C.Provider>
}

// right float dialog (sw-right-dialog) with the AW command-panel frame
function Frame({ title, children, footer, close, wide }: { title: string; children: ReactNode; footer: ReactNode; close: () => void; wide?: boolean }) {
  const w = wide ? 720 : 360
  return <div className="sw-popup sw-dialog sw-right-dialog sw-float-dialog aw-popup-enableResize">
    <div className={cx('sw-popup-layout aw-layout-popup sw-main', wide ? 'sw-dialog-extrawide' : 'sw-dialog-standard', 'sw-float-dialog sw-dialog-verticalFull sw-popup-minSize')} role="complementary" style={{ top: 88, right: 9, height: 'calc(100% - 88px)', width: w, position: 'fixed', zIndex: 10005 }}>
      <div className="resizer-right" /><div className="resizer-bottom" /><div className="resizer-left" />
      <div className="sw-popup-contentContainer sw-popup-minSize"><div className="sw-popup-dragContainer sw-popup-draggable" />
        <form className="sw-column flex-auto aw-panel sw-command-panel align-self-stretch afx-content-background sw-main" onSubmit={e => e.preventDefault()}>
          <div className="aw-layout-panelTitle sw-row justify-justified sw-base"><div className="aw-panel-caption align-self-stretch">{title}</div>
            <div className="sw-row align-center justify-right flex-shrink sw-panel-bar"><CmdBar cmds={[{ id: 'Awp0PinCommandPanel', icon: 'cmdPin', label: 'Pin Panel', hideTitle: true }, { id: 'Awp0CloseCommandPanel', icon: 'cmdClosePanel', label: 'Close', hideTitle: true, onClick: close }]} /></div></div>
          <div className="sw-command-panelContent sw-column flex-auto afx-medium-background sw-main">{children}<div className="aw-panel-footer sw-row flex-wrap">{footer}</div></div>
        </form>
      </div>
    </div>
  </div>
}
function Sec({ title, children }: { title: string; children: ReactNode }) {
  return <details open className="sw-section aw-panelSection flex-shrink align-self-stretch afx-content-background sw-main aw-xrt-panelSection"><summary className="sw-column sw-panel-summary aw-layout-collapsiblePanelSectionTitle collapsible" role="button" tabIndex={0}><div className="sw-row sw-sectionTitleContainer"><div className="sw-column sw-sectionTitle" title={title}>{title}</div></div></summary><div className="sw-section sw-section-content sw-column">{children}</div></details>
}

const ITEM_TYPES = [{ v: 'Document', img: 'typeDocument48.svg' }, { v: 'PDF', img: 'typePdf48.svg' }, { v: 'Item', img: 'typeItem48.svg' }, { v: 'Design', img: 'typeDesign48.svg' }, { v: 'Folder', img: 'typeFolder48.svg' }, { v: 'Change Request', img: 'typeChangeRequestRevision48.svg' }, { v: 'Change Notice', img: 'typeChangeNoticeRevision48.svg' }, { v: 'Problem Report', img: 'typeProblemReportRevision48.svg' }, { v: 'MS WordX', img: 'typeMsWord48.svg' }, { v: 'MS ExcelX', img: 'typeMsExcel48.svg' }, { v: 'Text', img: 'typeDataset48.svg' }]
const DS_TYPES = ['PDF', 'Text', 'MS WordX', 'MS ExcelX']
const CHANGE_TYPES = ['Change Request', 'Change Notice', 'Problem Report']

function PanelHost({ req, close }: { req: PanelReq; close: () => void }) {
  if (req.kind === 'add') return <AddPanel req={req} close={close} />
  if (req.kind === 'submit') return <SubmitPanel req={req} close={close} />
  if (req.kind === 'edit') return <EditPanel req={req} close={close} />
  return <RevisePanel req={req} close={close} />
}

function AddPanel({ req, close }: { req: PanelReq; close: () => void }) {
  const { s, set, get, toast, touch } = useStore()
  const { nav } = useNav()
  const target = get(req.target)
  const [tab, setTab] = useState('New')
  const types = req.bom ? ITEM_TYPES.filter(t => t.v === 'Item' || t.v === 'Design') : req.dataset || req.upload ? ITEM_TYPES.filter(t => DS_TYPES.includes(t.v)) : req.change ? ITEM_TYPES.filter(t => CHANGE_TYPES.includes(t.v)) : ITEM_TYPES
  const [type, setType] = useState(req.upload ? 'PDF' : '')
  const isChange = CHANGE_TYPES.includes(type), isDs = DS_TYPES.includes(type), isFolder = type === 'Folder'
  const prefix = type === 'Change Request' ? 'ECR-' : type === 'Change Notice' ? 'ECN-' : type === 'Problem Report' ? 'PR-' : ''
  const nextId = prefix ? prefix + String(Object.values(s.objs).filter(o => o.id?.startsWith(prefix)).length + 1).padStart(6, '0') : String(s.seq).padStart(6, '0')
  const [f, setF] = useState({ id: '', rev: 'A', name: '', desc: '', uom: 'each', file: '' })
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState<string | null>(null)
  const ok = tab === 'New' ? !!type && !!f.name.trim() && (!isDs || !!f.file || !req.upload) : !!picked
  const add = () => {
    let created = ''
    set(st => {
      const now = Date.now(); const u = () => 'N' + now.toString(36) + Math.random().toString(36).slice(2, 7)
      const tgt = st.objs[req.target]
      if (tab !== 'New' && picked) {
        const p = st.objs[picked]; const pr = p?.cls === 'Item' ? (p.revs || []).slice(-1)[0] : picked; created = pr
        if (req.bom && tgt) tgt.bom = [...(tgt.bom || []), { uid: pr, qty: 1, seq: ((tgt.bom || []).length + 1) * 10 }]
        else if (tgt?.cls === 'Folder') tgt.contents = [...(tgt.contents || []), picked]; else if (tgt) tgt.files = [...(tgt.files || []), picked]
        return
      }
      const base = { owner: ME, group: 'dba', created: now, modified: now, lastUser: ME, desc: f.desc || undefined }
      if (isFolder) { const id = u(); st.objs[id] = { uid: id, type: 'Folder', cls: 'Folder', name: f.name, contents: [], folderKind: 'normal', ...base }; created = id }
      else if (isDs) { const id = u(); const t = type === 'MS WordX' ? 'MSWordX' : type === 'MS ExcelX' ? 'MSExcelX' : type; st.objs[id] = { uid: id, type: t, cls: 'Dataset', name: f.name, fileName: f.file || undefined, fileSize: f.file ? Math.max(12, f.file.length * 7) + ' KB' : undefined, pages: [f.name, f.desc || ''], text: type === 'Text' ? (f.desc || '') : undefined, ...base }; created = id }
      else {
        const iid = u(), rid = u(); const id = f.id.trim() || nextId
        const t = isChange ? type.replace(/ /g, '') : type === 'Document' ? 'Document' : type === 'Design' ? 'Design' : 'Item'
        st.objs[iid] = { uid: iid, type: t, cls: isChange ? 'Change' : 'Item', id, name: f.name, revs: [rid], ...base }
        st.objs[rid] = { uid: rid, type: t + 'Revision', cls: isChange ? 'ChangeRevision' : 'ItemRevision', id, rev: f.rev || 'A', name: f.name, item: iid, uom: f.uom, changeType: isChange ? type : undefined, priority: isChange ? 'Medium' : undefined, impacted: isChange && tgt && tgt.cls === 'ItemRevision' ? [tgt.uid] : undefined, ...base }
        if (!prefix && !f.id.trim()) st.seq += 1
        created = isChange ? rid : iid
      }
      if (req.bom && tgt && st.objs[created]?.revs) tgt.bom = [...(tgt.bom || []), { uid: st.objs[created].revs![0], qty: 1, seq: ((tgt.bom || []).length + 1) * 10 }]
      else if (tgt?.cls === 'Folder') tgt.contents = [...(tgt.contents || []), created]
      else if (tgt && isDs) tgt.files = [...(tgt.files || []), created]
      st.recent = [st.objs[created].cls === 'Item' ? (st.objs[created].revs || [created])[0] : created, ...st.recent].slice(0, 20)
    })
    close()
    setTimeout(() => { if (created) { touch(created); toast(`"${f.name || objStr(get(created))}" was added to "${target?.name || 'Home'}".`) } }, 0)
    if (isChange) setTimeout(() => nav('obj', { uid: Object.values(s.objs).find(o => o.name === f.name)?.uid }), 50)
  }
  const results = q ? Object.values(s.objs).filter(o => (o.cls === 'ItemRevision' || o.cls === 'Dataset' || o.cls === 'Item') && (o.name + ' ' + (o.id || '')).toLowerCase().includes(q.toLowerCase())).slice(0, 30) : []
  return <Frame title={req.upload ? 'Upload' : req.bom ? 'Add Child' : 'Add'} close={close} footer={<Button disabled={!ok} onClick={add}>Add</Button>}>
    <div className="aw-layout-flexColumn">
      <div className="sw-context-header sw-row"><div className="sw-column sw-context-labels"><Prop name="To" value={target ? (target.cls === 'Folder' ? target.name : objStr(target)) : 'Home'} /></div></div>
      <div className="aw-theme-separator aw-xrt-separator sw-context-separator" />
      <div className="sw-column flex-auto">
        <div className="aw-xrt-tabsContainer aw-create-tabsContainer"><div className="sw-row align-items-center flex-shrink"><Tabs tabs={['New', 'Palette', 'Search', 'Classification']} active={tab} onSelect={setTab} /></div></div>
        <div className="sw-row"><div className="sw-column flex-auto"><div className="aw-layout-subPanelContent sw-column" {...{ name: 'subPanelForm' }}><div className="sw-column">
          {tab === 'New' && <>
            <div className="aw-panel-header flex-shrink align-self-stretch"><Sec title="Type"><Lov hideLabel value={type} options={types} thumbs onChange={v => { setType(v); setF(x => ({ ...x, id: '' })) }} /></Sec></div>
            {type && <div className="aw-base-scrollPanel aw-panelBody flex-auto align-self-stretch sw-column aw-create-panelSkeleton">
              <Sec title="Properties">
                {isDs ? <>
                  <label className="sw-required sw-property sw-component"><span className="sw-property-name">File</span><div className="sw-row" style={{ gap: 6 }}><label className="sw-button sw-button-secondary" style={{ cursor: 'pointer' }}><div>Choose File</div><input type="file" style={{ display: 'none' }} onChange={e => { const fl = e.target.files?.[0]; if (fl) setF(x => ({ ...x, file: fl.name, name: x.name || fl.name.replace(/\.[^.]+$/, '') })) }} /></label><span style={{ fontSize: 12, alignSelf: 'center' }}>{f.file || 'No file chosen'}</span></div></label>
                  <TextProp name="Name" required area value={f.name} onChange={v => setF({ ...f, name: v })} />
                  <TextProp name="Description" area value={f.desc} onChange={v => setF({ ...f, desc: v })} />
                </> : isFolder ? <>
                  <TextProp name="Name" required area value={f.name} onChange={v => setF({ ...f, name: v })} />
                  <TextProp name="Description" area value={f.desc} onChange={v => setF({ ...f, desc: v })} />
                </> : <>
                  <TextProp name="ID" required value={f.id || nextId} onChange={v => setF({ ...f, id: v })} />
                  <TextProp name="Revision" required value={f.rev} onChange={v => setF({ ...f, rev: v })} />
                  <TextProp name={isChange ? 'Synopsis' : 'Name'} required area value={f.name} onChange={v => setF({ ...f, name: v })} />
                  <TextProp name="Description" area value={f.desc} onChange={v => setF({ ...f, desc: v })} />
                  {!isChange && <Lov name="Unit of Measure" value={f.uom} options={['each', 'kg', 'm', 'mm', 'l']} onChange={v => setF({ ...f, uom: v })} />}
                </>}
              </Sec>
              {!isDs && <details open className="sw-section aw-panelSection flex-shrink align-self-stretch afx-content-background sw-main"><summary className="sw-column sw-panel-summary aw-layout-collapsiblePanelSectionTitle collapsible" role="button"><div className="sw-row sw-sectionTitleContainer"><div className="sw-column sw-sectionTitle" title="Projects">Projects</div></div></summary>
                <div className="sw-row"><CmdBar className="aw-layout-workareaCommandbar" cmds={[{ id: 'uiwidgetAddProjectCmd', icon: 'cmdAdd', label: 'Add' }]} /></div><div className="sw-section sw-section-content sw-column" /></details>}
            </div>}
          </>}
          {tab === 'Palette' && <div className="aw-base-scrollPanel aw-panelBody"><Sec title="Recent"><CellList items={s.recent.map(get).filter(Boolean) as TcObj[]} keyOf={o => o.uid} selected={picked ? [picked] : []} onSelect={k => setPicked(k)} render={o => <DefaultCell o={o} />} /></Sec></div>}
          {tab === 'Search' && <div className="aw-base-scrollPanel aw-panelBody"><div className="aw-in-content-search-box" style={{ margin: '8px 0' }}><div className="aw-uiwidgets-searchBoxContainer"><input className="aw-uiwidgets-searchBox" placeholder="Search" value={q} onChange={e => setQ(e.target.value)} /><div className="aw-uiwidgets-searchBoxIcon"><Icon id="cmdSearch" /></div></div></div>
            <CellList items={results} keyOf={o => o.uid} selected={picked ? [picked] : []} onSelect={k => setPicked(k)} render={o => <DefaultCell o={o} />} /></div>}
          {tab === 'Classification' && <div className="aw-emptyWorkarea"><Icon id="graEmptyClassificationFaded128" cls="sw-image-icon" /><div className="aw-emptyWorkarea-hint">Search the classification hierarchy to add a classified object.</div></div>}
        </div></div></div></div>
      </div>
    </div>
  </Frame>
}

function EditPanel({ req, close }: { req: PanelReq; close: () => void }) {
  const { get, set, toast } = useStore()
  const o = get(req.target)
  const [f, setF] = useState({ name: o?.name || '', desc: o?.desc || '' })
  if (!o) return null
  return <Frame title="Edit Properties" close={close} footer={<><Button secondary onClick={close}>Cancel</Button><Button disabled={!f.name.trim()} onClick={() => { set(st => { const x = st.objs[o.uid]; x.name = f.name; x.desc = f.desc || undefined; x.modified = Date.now(); x.lastUser = ME; if (x.item && st.objs[x.item]) st.objs[x.item].name = f.name }); close(); toast(`Properties of "${f.name}" were saved.`) }}>Save</Button></>}>
    <div className="aw-layout-flexColumn"><div className="aw-base-scrollPanel aw-panelBody"><Sec title="Properties">
      {o.id && <TextProp name="ID" readOnly value={o.id} />}{o.rev && <TextProp name="Revision" readOnly value={o.rev} />}
      <TextProp name="Name" required area value={f.name} onChange={v => setF({ ...f, name: v })} />
      <TextProp name="Description" area value={f.desc} onChange={v => setF({ ...f, desc: v })} />
      <TextProp name="Type" readOnly value={typeLabel(o.type)} />
    </Sec></div></div>
  </Frame>
}

export const WF_TEMPLATES = ['Blank', 'WorkspaceObjectDefaultWorkflowTemplate', 'Align DBOM and EBOM', 'Align Part-Design Revisions', 'ChangeItemRevisionDefaultWorkflowTemplate', 'ChangeNoticeRevision Share Workflow', 'ChangeNoticeRevisionDefaultWorkflowTemplate', 'Classification AI Review Classifications', 'CN Effectivity Repropagation', 'CN Fast Track Process', 'CN Process', 'CR Process', 'DBOM Multisite Change Process', 'Diagramming Release', 'Diagramming Release - Electrical', 'DiagrammingDefaultWorkflowTemplate', 'EBOM Multisite Change Process', 'ECNApprovedExecutingOpen', 'Effectivity Update Workflow', 'EffectivityCutBackImpactedProcess', 'EffectivityCutBackProcess', 'Electrical Design Review', 'Electrical Design Revise', 'Generate Design BOM', 'Generate Part EBOM', 'Generate Product EBOM', 'Integration Framework Notification Process', 'Mfg Add Study For Briefcase Export', 'Mfg Remove Study From Briefcase Export', 'Model Collection Release Workflow', 'NX_ChangeNoticeRevisionDefaultWorkflowTemplate', 'Part Discontinue', 'PR Process', 'PropagateChangeNoticeEffectivity', 'ReqSuspicionMgmtTemplate', 'Requirement Management Workflow Template', 'Requirement Signoff', 'Result Override Approval', 'Review and Apply BOM Markups', 'Review Classifications', 'Review Mail Attachments', 'Session Collaboration Workflow', 'Session Release Workflow', 'Set Frozen Maturity', 'Set Released Maturity', 'Simple Change Workflow', 'Sync MFG Features in EBOM from DBOM', 'Sync Occurrence Alignments', 'TC Close Baseline Process', 'TC Default Baseline Process', 'TC Promote to History Process', 'TCM Release Process', 'TcMfg Alternative EasyPropagation', 'TimeSheetApproval', 'TimeSheetRevise', 'Update Design BOM', 'Update Engineering BOM']

function SubmitPanel({ req, close }: { req: PanelReq; close: () => void }) {
  const { get, set, toast } = useStore()
  const o = get(req.target)
  const [tab, setTab] = useState('Workflow')
  const [all, setAll] = useState(false)
  const [tpl, setTpl] = useState('')
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  if (!o) return null
  const assigned = ['TCM Release Process', 'Simple Change Workflow']
  const submit = () => {
    const t = tpl || 'TCM Release Process'
    set(st => {
      const n = Date.now(); const ju = 'JOB' + n.toString(36), tu = 'TASK' + n.toString(36)
      const job: Job = { uid: ju, name: name || `${t}: ${objStr(o)}`, template: t, targets: [o.uid], created: n, state: 'Started', tasks: [tu], history: [{ t: n, who: ME, what: 'Started' }] }
      const task: Task = { uid: tu, name: t === 'TCM Release Process' ? 'select-signoff-team' : 'Review', type: t === 'TCM Release Process' ? 'SelectSignoffTask' : 'DoTask', job: ju, target: o.uid, assignee: ME, created: n, state: 'Started', instructions: desc || 'Select the reviewers who will approve the release of the targets.' }
      st.jobs[ju] = job; st.tasks[tu] = task; st.objs[o.uid].job = ju
    })
    close(); toast(`"${objStr(o)}" was submitted to workflow "${t}".`)
  }
  return <Frame wide title="Submit to Workflow" close={close} footer={<Button disabled={!tpl || !(name || tpl)} onClick={submit}>Submit</Button>}>
    <div className="aw-layout-flexColumn"><div className="sw-column flex-auto">
      <div className="aw-xrt-tabsContainer"><div className="sw-row align-items-center flex-shrink"><Tabs tabs={['Workflow', 'Assignments']} active={tab} onSelect={setTab} /></div></div>
      {tab === 'Workflow' ? <div className="aw-base-scrollPanel aw-panelBody" style={{ padding: '0 8px' }}>
        <div className="sw-radio-group sw-row" role="radiogroup" aria-label="allowAlternateProcedures" style={{ gap: 16, margin: '8px 0' }}>
          {[['All', true], ['Assigned', false]].map(([l, v]) => <label key={l as string} className="sw-radio"><input className="sw-property-val" type="radio" checked={all === v} onChange={() => { setAll(v as boolean); setTpl('') }} /><span className="radio-label">{l as string}</span></label>)}
        </div>
        <Lov name="Template" value={tpl} options={all ? WF_TEMPLATES : assigned} onChange={v => { setTpl(v); setName(`${v}: ${objStr(o)}`) }} required />
        <TextProp name="Name" required area value={name} onChange={setName} />
        <TextProp name="Description" area value={desc} onChange={setDesc} />
        <Sec title="Targets"><div className="sw-row"><CmdBar cmds={[{ id: 'Awp0AddTarget', icon: 'cmdAdd', label: 'Add' }, { id: 'Awp0SelectAll', icon: 'cmdCheckmark', label: 'Select All' }]} /></div><CellList items={[o]} keyOf={x => x.uid} render={x => <DefaultCell o={x} />} /></Sec>
        <Sec title="References"><div className="aw-xrt-objectsetEmpty" /></Sec>
      </div> : <div className="aw-base-scrollPanel aw-panelBody" style={{ padding: 8 }}>
        <Sec title="Process Assignment List"><Lov name="Assignment List" value="" options={[]} onChange={() => { }} /></Sec>
        <Sec title="Tasks"><div style={{ fontSize: 12, padding: 4 }}>{tpl ? (tpl === 'TCM Release Process' ? 'select-signoff-team → perform-signoffs → add-status' : 'Review') : 'Select a template to see its tasks.'}</div></Sec>
      </div>}
    </div></div>
  </Frame>
}

function RevisePanel({ req, close }: { req: PanelReq; close: () => void }) {
  const { get, set, toast } = useStore()
  const { nav } = useNav()
  const o = get(req.target)
  const nextRev = o?.rev ? String.fromCharCode((o.rev.charCodeAt(0) || 64) + 1) : 'B'
  const [f, setF] = useState({ id: '', rev: req.kind === 'revise' ? nextRev : 'A', name: o?.name || '', desc: o?.desc || '' })
  if (!o) return null
  const isRevise = req.kind === 'revise'
  const go = () => {
    const n = Date.now(); const rid = 'N' + n.toString(36) + 'r'; let iid = o.item || ''
    set(st => {
      if (isRevise) { const it = st.objs[o.item || '']; st.objs[rid] = { ...structuredClone(st.objs[o.uid]), uid: rid, rev: f.rev, name: f.name, desc: f.desc, status: undefined, released: undefined, job: undefined, created: n, modified: n }; if (it) it.revs = [...(it.revs || []), rid] }
      else { iid = 'N' + n.toString(36) + 'i'; const id = f.id || String(st.seq).padStart(6, '0'); st.seq += 1; st.objs[iid] = { uid: iid, type: 'Item', cls: 'Item', id, name: f.name, revs: [rid], owner: ME, group: 'dba', created: n, modified: n }; st.objs[rid] = { ...structuredClone(st.objs[o.uid]), uid: rid, id, rev: 'A', name: f.name, desc: f.desc, item: iid, status: undefined, released: undefined, job: undefined, created: n, modified: n } }
      st.recent = [rid, ...st.recent].slice(0, 20)
    })
    close(); toast(isRevise ? `Revision ${o.id}/${f.rev} was created.` : `"${f.name}" was created by Save As.`); setTimeout(() => nav('obj', { uid: rid }), 50)
  }
  return <Frame title={isRevise ? 'Revise' : 'Save As'} close={close} footer={<Button disabled={!f.name.trim()} onClick={go}>{isRevise ? 'Revise' : 'Save As'}</Button>}>
    <div className="aw-layout-flexColumn"><div className="sw-context-header sw-row"><div className="sw-column sw-context-labels"><Prop name="Source" value={objStr(o)} /></div></div><div className="aw-theme-separator aw-xrt-separator sw-context-separator" />
      <div className="aw-base-scrollPanel aw-panelBody"><Sec title="Properties">
        {!isRevise && <TextProp name="ID" required value={f.id} placeholder="Assign" onChange={v => setF({ ...f, id: v })} />}
        <TextProp name="Revision" required value={f.rev} onChange={v => setF({ ...f, rev: v })} readOnly={isRevise} />
        <TextProp name="Name" required area value={f.name} onChange={v => setF({ ...f, name: v })} />
        <TextProp name="Description" area value={f.desc} onChange={v => setF({ ...f, desc: v })} />
      </Sec><Sec title="Deep Copy Rules"><div className="sw-row" style={{ gap: 8, alignItems: 'center', padding: 4 }}><TypeImg name={typeIcon(o)} /><span style={{ fontSize: 12 }}>Files — Copy as Object ({(o.files || []).length})</span></div></Sec></div>
    </div>
  </Frame>
}
