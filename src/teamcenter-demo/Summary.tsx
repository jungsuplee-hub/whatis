import { useState, type ReactNode } from 'react'
import { CmdBar, Icon, Prop, TypeImg, fmtDate, fmtDateTime, CmdMenu, type CmdDef, type MenuItem } from './ui'
import { CellList, ImageCell, DefaultCell } from './cells'
import { EmptySet, PropColumns, SplmTable, SummaryHeader, XrtColumn, XrtSection, XrtTabs, objSetCmds } from './xrt'
import { ME, isRev, objStr, typeIcon, typeLabel, useStore, type TcObj } from './store'
import { useNav } from './nav'
import { usePanels } from './Panels'

// ---------------- dataset preview (text viewer / pdf page / office thumbnail) ----------------
export function Preview({ o, big }: { o: TcObj; big?: boolean }) {
  const [wrap, setWrap] = useState(true)
  if (o.cls !== 'Dataset') return <div className="aw-xrt-thumbnailImagePanel" style={{ padding: 8 }}><TypeImg name={typeIcon(o)} cls="aw-base-icon aw-xrt-thumbnailImage" /></div>
  if (o.type === 'Text' || o.text) {
    const lines = (o.text || '').split('\n')
    return <div className="aw-viewerjs-container sw-column" style={{ minHeight: big ? 520 : 420 }}>
      <div className="sw-row aw-viewerjs-header" style={{ gap: 18, alignItems: 'center', padding: '4px 8px', fontSize: 12 }}>
        <span className="aw-link" style={{ fontWeight: 600 }}>{o.name} ▾</span><span>{o.fileName}</span><span>T...</span><span>{fmtDate(o.modified || 0)}</span><span>{o.fileSize}</span>
      </div>
      <div className="aw-viewerjs-toolbar sw-row" style={{ padding: '2px 8px', borderBottom: '1px solid #ddd' }}><CmdBar cmds={[{ id: 'Awp0CheckOutDataset', icon: 'cmdCheckout', label: 'Checkout' }, { id: 'Awp0CancelCheckout', icon: 'cmdClose', label: 'Cancel Checkout', disabled: true }, { id: 'Awp0CheckIn', icon: 'cmdCheckmark', label: 'Checkin', disabled: true }, { id: 'Awp0WordWrap', icon: 'cmdLayoutGroup', label: 'Word Wrap', selected: wrap, onClick: () => setWrap(!wrap) }]} />
</div>
      <div style={{ display: 'flex', fontFamily: 'Consolas, "Courier New", monospace', fontSize: 14, lineHeight: '19px', overflow: 'auto', flex: 1, background: '#fff' }}>
        <div style={{ color: '#237893', textAlign: 'right', padding: '0 14px 0 10px', userSelect: 'none' }}>{lines.map((_, i) => <div key={i}>{i + 1}</div>)}</div>
        <pre style={{ margin: 0, whiteSpace: wrap ? 'pre-wrap' : 'pre', color: '#0451a5', flex: 1 }}>{lines.map((l, i) => <div key={i} dangerouslySetInnerHTML={{ __html: l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/("[^"]*")(\s*:)/g, '<span style="color:#a31515">$1</span>$2') }} />)}</pre>
      </div>
    </div>
  }
  if (o.type === 'PDF') return <div className="aw-viewerjs-container sw-column" style={{ background: '#525659', padding: 16, minHeight: big ? 560 : 420, alignItems: 'center', overflow: 'auto' }}>
    {[0, 1].map(pg => <div key={pg} style={{ background: '#fff', width: big ? 520 : 360, aspectRatio: '0.707', marginBottom: 12, padding: big ? 40 : 26, boxShadow: '0 2px 6px rgba(0,0,0,.4)', fontFamily: 'Arial, sans-serif', color: '#222' }}>
      {pg === 0 ? <>{(o.pages || [o.name]).map((l, i) => <div key={i} style={{ fontSize: i === 0 ? (big ? 22 : 16) : (big ? 13 : 10), fontWeight: i === 0 ? 700 : 400, margin: i === 0 ? '0 0 14px' : '0 0 8px', color: i === 0 ? '#009999' : '#333' }}>{l}</div>)}
        <div style={{ marginTop: 18 }}>{Array.from({ length: 14 }, (_, i) => <div key={i} style={{ height: 6, background: '#e4e7eb', margin: '7px 0', width: (60 + (i * 37) % 40) + '%' }} />)}</div></> : Array.from({ length: 22 }, (_, i) => <div key={i} style={{ height: 6, background: '#e4e7eb', margin: '8px 0', width: (55 + (i * 29) % 45) + '%' }} />)}
    </div>)}
  </div>
  return <div className="aw-xrt-thumbnailImagePanel" style={{ padding: 12, textAlign: 'center' }}><TypeImg name={typeIcon(o)} cls="aw-base-icon" /><div style={{ marginTop: 8, fontSize: 12 }}>{o.fileName}</div><div style={{ fontSize: 12, color: '#666' }}>Preview is not available for this file type.</div></div>
}

export const CHANGE_TABS = ['Overview', 'Affected Items', 'Participants', 'Reference Items', 'Relations', 'Reports', 'Audit Logs']
const userLink = (nav: (l: string, q?: Record<string, string>) => void) => () => nav('search', { q: 'infodba' })

// ---------------- property columns per object kind ----------------
function itemProps(o: TcObj, nav: ReturnType<typeof useNav>['nav']): ([string, ReactNode, (() => void)?] | 'break')[][] {
  const ul = userLink(nav)
  return [[['ID', o.id], ['Revision', o.rev], ['Name', o.name], ['Description', o.desc], ['Type', typeLabel(o.type)], 'break', ['Release Status', o.status], ['Date Released', o.released ? fmtDate(o.released) : ''], ['Effectivity', '']],
    [['Group ID', o.group || 'dba', ul], ['Owner', o.owner || ME, ul], ['Current Location Code', ''], 'break', ['Date Modified', fmtDate(o.modified || 0)], ['Last Modifying User', o.lastUser || ME, ul], ['Checked-Out', o.checkedOut ? 'Y' : ''], ['Checked-Out By', o.checkedOut ? ME : '']]]
}
function changeProps(o: TcObj, nav: ReturnType<typeof useNav>['nav']): ([string, ReactNode, (() => void)?] | 'break')[][] {
  const ul = userLink(nav)
  return [[['ID', o.id], ['Revision', o.rev], ['Synopsis', o.name], ['Description', o.desc], ['Change Type', o.changeType], ['Priority', o.priority || 'Medium'], 'break', ['Maturity', o.status ? 'Complete' : 'Elaborating'], ['Disposition', ''], ['Closure', 'Open']],
    [['Requestor', o.owner || ME, ul], ['Analyst', ''], ['Change Specialist 1', ''], 'break', ['Group ID', o.group || 'dba', ul], ['Owner', o.owner || ME, ul], ['Date Modified', fmtDate(o.modified || 0)], ['Last Modifying User', o.lastUser || ME, ul]]]
}

export function ObjTable({ id, objs, cols, onOpen, emptyText }: { id: string; objs: TcObj[]; cols: ('Object' | 'Type' | 'Release Status' | 'Date Released' | 'Owner' | 'Date Modified' | 'Relation' | 'Quantity')[]; onOpen?: (uid: string) => void; emptyText?: string }) {
  const [sel, setSel] = useState<string[]>([])
  const W: Record<string, number> = { Object: 190, Type: 150, 'Release Status': 150, 'Date Released': 150, Owner: 150, 'Date Modified': 150, Relation: 150, Quantity: 90 }
  if (!objs.length && emptyText) return <EmptySet text={emptyText} />
  return <div className="aw-xrt-objectSetTable sw-column" style={{ height: 34 + objs.length * 33 + 8, minHeight: 66 }}><SplmTable id={id} cols={cols.map(c => ({ name: c, width: W[c] }))} selected={sel} onSelect={k => setSel([k])} onOpen={onOpen}
    rows={objs.map(o => ({ key: o.uid, icon: typeIcon(o), title: objStr(o), cells: cols.map(c => c === 'Object' ? objStr(o) : c === 'Type' ? typeLabel(o.type) : c === 'Release Status' ? o.status || '' : c === 'Date Released' ? (o.released ? fmtDate(o.released) : '') : c === 'Owner' ? <span className="aw-link">{o.owner || ME}</span> : c === 'Date Modified' ? fmtDate(o.modified || 0) : '') }))} /></div>
}

// ---------------- Overview / tabs content for any object ----------------
export function OverviewBody({ o, tab, compact }: { o: TcObj; tab: string; compact?: boolean }) {
  const { s, get } = useStore()
  const { nav } = useNav()
  const panels = usePanels()
  const open = (uid: string) => nav('obj', { uid })
  const item = o.item ? get(o.item) : undefined
  const revs = (item?.revs || [o.uid]).map(get).filter(Boolean) as TcObj[]
  const files = (o.files || []).map(get).filter(Boolean) as TcObj[]
  const whereRef = Object.values(s.objs).filter(x => x.files?.includes(o.uid) || x.contents?.includes(o.uid) || x.contents?.includes(o.item || '-'))
  const usedIn = Object.values(s.objs).filter(x => x.bom?.some(b => b.uid === o.uid))
  const changes = Object.values(s.objs).filter(x => x.cls === 'ChangeRevision' && (x.impacted?.includes(o.uid) || x.problems?.includes(o.uid) || x.solutions?.includes(o.uid)))
  const job = o.job ? s.jobs[o.job] : undefined
  const wrap = (cols: ReactNode) => <div className="aw-widgets-multiSelectContainer"><div className="aw-base-scrollPanel"><div className="sw-column aw-layout-wrap flex-shrink" style={{ display: 'flex' }}>{cols}</div></div></div>

  if (o.cls === 'Folder') {
    const kids = (o.contents || []).map(get).filter(Boolean) as TcObj[]
    return wrap(<div className="aw-xrt-nonColumnAndSection sw-column w-12"><div>
      <XrtSection title={`Contents (${kids.length})`} cmds={[{ id: 'Awp0ShowAddObject', icon: 'cmdAdd', label: 'Add', onClick: () => panels.open({ kind: 'add', target: o.uid }) }, { id: 'FileUpload', icon: 'cmdUpload', label: 'Upload', onClick: () => panels.open({ kind: 'add', target: o.uid, upload: true }) }, 'sep', { id: 'Awp0Cut', icon: 'cmdCut', label: 'Cut', hideTitle: true, disabled: true }, { id: 'Awp0Copy', icon: 'cmdCopy', label: 'Copy', hideTitle: true, disabled: true }, { id: 'Awp0PasteGroup', icon: 'cmdPaste', label: 'Paste', hideTitle: true, dropdown: true, disabled: true }, { id: 'Awp0MoreGroupObjectSet', icon: 'cmdMore', label: 'More Commands', hideTitle: true }, { id: 'Awp0SelectionGroupObjectSet', icon: 'cmdCheckmark', label: 'Select', dropdown: true }, { id: 'objectSetViewModeGroup', icon: 'cmdImage', label: 'Image', hideTitle: true, dropdown: true }]}>
        {kids.length ? <div className="aw-base-scrollPanel sw-adaptivelist-wrap" style={{ height: 'auto' }}><CellList items={kids} keyOf={k => k.uid} render={k => <ImageCell o={k} />} onOpen={k => { const x = get(k); if (x?.cls === 'Folder') nav('explorer', { uid: k }); else open(k) }} /></div> : <EmptySet text="No Contents to show" />}
      </XrtSection>
    </div></div>)
  }
  if (o.cls === 'Dataset') {
    if (tab === 'Audit Logs') return <AuditLogs />
    return wrap(<>
      <XrtColumn flex={6} width="50%">
        <XrtSection title="Properties"><PropColumns cols={[[['Name', o.name], ['Description', o.desc], ['Type', typeLabel(o.type)], 'break', ['Group ID', o.group || 'dba', () => { }], ['Owner', o.owner || ME, () => { }], 'break', ['Last Modifying User', o.lastUser || o.owner || ME, () => { }], ['Checked-Out', ''], ['Checked-Out By', ''], ['Checked-Out Date', ''], ['Checked-Out Change Id', '']]]} /></XrtSection>
        <XrtSection title="Where Referenced" cmds={[{ id: 'Awp0Cut', icon: 'cmdCut', label: 'Cut', hideTitle: true, disabled: true }, { id: 'Awp0Copy', icon: 'cmdCopy', label: 'Copy', hideTitle: true, disabled: true }, { id: 'Awp0MoreGroupObjectSet', icon: 'cmdMore', label: 'More Commands', hideTitle: true }, { id: 'Awp0SelectionGroupObjectSet', icon: 'cmdCheckmark', label: 'Select', dropdown: true }, { id: 'objectSetViewModeGroup', icon: 'cmdTileView', label: 'List', hideTitle: true, dropdown: true }]}>
          {whereRef.length ? <CellList items={whereRef} keyOf={x => x.uid} render={x => <DefaultCell o={x} />} onOpen={open} /> : <EmptySet text="No Where Referenced to show" />}
        </XrtSection>
        <XrtSection title="Projects"><PropColumns cols={[[['Owning Project', ''], ['Projects', '']]]} /></XrtSection>
      </XrtColumn>
      <XrtColumn flex={6} width="50%"><XrtSection title="Preview"><Preview o={o} big={!compact} /></XrtSection></XrtColumn>
    </>)
  }
  // item revisions and change revisions
  const isChange = o.cls === 'ChangeRevision'
  const sel = o
  if (tab === 'Overview' || !tab) {

    return wrap(<>
      <XrtColumn flex={4.2} width="35%">
        <XrtSection title="Preview"><Preview o={o} /></XrtSection>
        {isChange ? <XrtSection title="Participants"><PropColumns cols={[[['Requestor', o.owner || ME, () => { }], ['Analyst', ''], ['Change Specialist 1', ''], ['Change Review Board', '']]]} /></XrtSection> : <>
          <XrtSection title="Projects"><PropColumns cols={[[['Owning Project', ''], ['Projects', '']]]} /></XrtSection>
          <XrtSection title="Licenses"><PropColumns cols={[[['License List', '']]]} /></XrtSection>
          <XrtSection title="Global Alternates" cmds={objSetCmds({ add: () => { }, alt: true, view: 'list' })}><EmptySet text="No Global Alternates to show" /></XrtSection></>}
      </XrtColumn>
      <XrtColumn flex={7.8} width="65%">
        <XrtSection title="Properties"><PropColumns cols={isChange ? changeProps(o, nav) : itemProps(o, nav)} /></XrtSection>
        {isChange ? null : <>
          <XrtSection title="Revision History" count={revs.length} cmds={objSetCmds({ compare: true })}><ObjTable id="revHist" objs={revs} cols={['Object', 'Release Status', 'Date Released', 'Owner', 'Date Modified']} onOpen={open} /></XrtSection>
          <XrtSection title="Change History" cmds={objSetCmds({})}>{changes.length ? <ObjTable id="chgHist" objs={changes} cols={['Object', 'Type', 'Release Status', 'Owner']} onOpen={open} /> : <EmptySet text="No Change History to show" />}</XrtSection>
          <XrtSection title="Files" count={files.length || undefined} cmds={objSetCmds({ add: () => panels.open({ kind: 'add', target: sel.uid, dataset: true }), upload: () => panels.open({ kind: 'add', target: sel.uid, upload: true, dataset: true }), replace: true })}>{files.length ? <ObjTable id="files" objs={files} cols={['Object', 'Type', 'Owner', 'Date Modified']} onOpen={open} /> : <EmptySet text="No Files to show" />}</XrtSection>
          <XrtSection title="References" count={item ? 1 : 0} cmds={objSetCmds({})}>{item ? <ObjTable id="refs" objs={[item]} cols={['Object', 'Type', 'Release Status', 'Date Released', 'Owner']} onOpen={open} /> : <EmptySet text="No References to show" />}</XrtSection>
        </>}
      </XrtColumn>
    </>)
  }
  if (tab === 'Affected Items' && isChange) { const rel = (uids?: string[]) => (uids || []).map(get).filter(Boolean) as TcObj[]; return wrap(<div className="aw-xrt-nonColumnAndSection sw-column w-12">
          {o.type !== 'ProblemReportRevision' && <XrtSection title="Problem Items" count={rel(o.problems).length} cmds={objSetCmds({ add: () => { } })}><ObjTable id="problems" objs={rel(o.problems)} cols={['Object', 'Type', 'Release Status', 'Owner']} onOpen={open} emptyText="No Problem Items to show" /></XrtSection>}
          {o.type === 'ProblemReportRevision' && <XrtSection title="Problem Items" count={rel(o.problems).length} cmds={objSetCmds({ add: () => { } })}><ObjTable id="problems" objs={rel(o.problems)} cols={['Object', 'Type', 'Release Status', 'Owner']} onOpen={open} emptyText="No Problem Items to show" /></XrtSection>}
          {o.type !== 'ProblemReportRevision' && <XrtSection title="Impacted Items" count={rel(o.impacted).length} cmds={objSetCmds({ add: () => { } })}><ObjTable id="impacted" objs={rel(o.impacted)} cols={['Object', 'Type', 'Release Status', 'Owner']} onOpen={open} emptyText="No Impacted Items to show" /></XrtSection>}
          {o.type === 'ChangeNoticeRevision' && <XrtSection title="Solution Items" count={rel(o.solutions).length} cmds={objSetCmds({ add: () => { } })}><ObjTable id="solutions" objs={rel(o.solutions)} cols={['Object', 'Type', 'Release Status', 'Owner']} onOpen={open} emptyText="No Solution Items to show" /></XrtSection>}
          {o.type === 'ChangeNoticeRevision' && <XrtSection title="Implements" count={rel(o.implements).length} cmds={objSetCmds({})}><ObjTable id="implements" objs={rel(o.implements)} cols={['Object', 'Type', 'Release Status', 'Owner']} onOpen={open} emptyText="No Implements to show" /></XrtSection>}
</div>) }
  if (tab === 'Reference Items') return wrap(<div className="aw-xrt-nonColumnAndSection sw-column w-12"><XrtSection title="Reference Items" cmds={objSetCmds({ add: () => { } })}><EmptySet text="No Reference Items to show" /></XrtSection></div>)
  if (tab === 'Changes') return wrap(<div className="aw-xrt-nonColumnAndSection sw-column w-12"><XrtSection title="Changes" cmds={[{ id: 'Cm1AddToMyChanges', icon: 'cmdAddToMyChanges', label: 'Add to My Changes' }, { id: 'Cm1CreateChange', icon: 'cmdCreateChange', label: 'Create Change', onClick: () => panels.open({ kind: 'add', target: o.uid, change: true }) }, ...objSetCmds({}).filter(Boolean).slice(0, 0)]}>
    {changes.length ? <ObjTable id="changes" objs={changes} cols={['Object', 'Type', 'Release Status', 'Owner', 'Date Modified']} onOpen={open} /> : <EmptySet text="No Changes to show" />}</XrtSection></div>)
  if (tab === 'Where Used') return wrap(<div className="aw-xrt-nonColumnAndSection sw-column w-12">
    <XrtSection title="Used in Structures"><div className="sw-row" style={{ alignItems: 'center', gap: 8, padding: '4px 0' }}><Prop name="Revision Rule" value={<span className="aw-link">Global (Latest Working) ▾</span>} /></div>
      {!usedIn.length && <div className="aw-widgets-noDataText" style={{ fontStyle: 'italic', fontSize: 12, margin: '4px 0 8px' }}>The selection is not used in any structure.</div>}
      <ObjTable id="usedIn" objs={usedIn} cols={['Object', 'Type', 'Release Status', 'Owner']} onOpen={open} /></XrtSection>
    <XrtSection title="Top Level" open={false}><EmptySet text="No Top Level to show" /></XrtSection>
    <XrtSection title="Contexts" cmds={objSetCmds({})}><EmptySet text="No Contexts to show" /></XrtSection>
    <XrtSection title="References" count={item ? 1 : 0} cmds={objSetCmds({})}>{item && <ObjTable id="wuRefs" objs={[item]} cols={['Object', 'Type', 'Release Status', 'Date Released', 'Owner']} onOpen={open} />}</XrtSection>
  </div>)
  if (tab === 'Attachments') return wrap(<>
    <XrtColumn flex={6} width="50%">
      <XrtSection title="Files" cmds={objSetCmds({ add: () => panels.open({ kind: 'add', target: o.uid, dataset: true }), upload: () => panels.open({ kind: 'add', target: o.uid, upload: true, dataset: true }), replace: true, view: 'list' })}>{files.length ? <CellList items={files} keyOf={x => x.uid} render={x => <DefaultCell o={x} />} onOpen={open} /> : <EmptySet text="No Files to show" />}</XrtSection>
      {['Documents', 'Described by Document', 'Drawing Source For'].map(t => <XrtSection key={t} title={t} cmds={objSetCmds({ add: () => { }, view: 'list' })}><EmptySet text={`No ${t} to show`} /></XrtSection>)}
    </XrtColumn>
    <XrtColumn flex={6} width="50%"><XrtSection title="Preview">{files[0] ? <Preview o={files[0]} /> : <Preview o={o} />}</XrtSection></XrtColumn>
  </>)
  if (tab === 'History') return wrap(<div className="aw-xrt-nonColumnAndSection sw-column w-12">
    <XrtSection title="Revision History" count={revs.length} cmds={objSetCmds({ compare: true })}><ObjTable id="hRev" objs={revs} cols={['Object', 'Release Status', 'Date Released', 'Owner', 'Date Modified']} onOpen={open} /></XrtSection>
    <XrtSection title="Change History" cmds={objSetCmds({})}>{changes.length ? <ObjTable id="hChg" objs={changes} cols={['Object', 'Type', 'Owner']} onOpen={open} /> : <EmptySet text="No Change History to show" />}</XrtSection>
  </div>)
  if (tab === 'Participants') return wrap(<div className="aw-xrt-nonColumnAndSection sw-column w-12" style={{ padding: 8 }}>
    <div className="sw-row justify-right"><div className="aw-toolbar-layout aw-toolbar-horizontal">{['Add', 'Selection Mode', 'Select All'].map(l => <button key={l} type="button" className="aw-commands-commandIconButton aw-commands-command aw-commands-commandWrapperHorizontal aw-commands-label-side" aria-label={l}><div className="aw-commandIcon"><Icon id={l === 'Add' ? 'cmdAdd' : l === 'Selection Mode' ? 'cmdMultiSelect' : 'cmdCheckmark'} cls="aw-commands-svg" /></div><div className="aw-commands-showIconLabel aw-commands-commandIconButtonText">{l}</div></button>)}</div></div>
    <div style={{ height: 60 }}><SplmTable id="participants" cols={[{ name: 'Participant Type', width: 160 }, { name: 'Assignee User', width: 160 }, { name: 'Assignee Group', width: 160 }, { name: 'Assignee Role', width: 160 }, { name: 'Assignee E-Mail', width: 160 }]} rows={[]} /></div>
  </div>)
  if (tab === 'Audit Logs') return <AuditLogs job={job ? `${job.name} — started ${fmtDateTime(job.created)}` : undefined} />
  if (tab === 'Relations') return <RelationsGraph o={o} />
  if (tab === 'Classification') return wrap(<div className="aw-xrt-nonColumnAndSection sw-column w-12"><div className="aw-emptyWorkarea"><Icon id="graEmptyClassificationFaded128" cls="sw-image-icon" /><div className="aw-emptyWorkarea-title">Not Classified</div><div className="aw-emptyWorkarea-hint">Use Classify to add this object to a classification class.</div></div></div>)
  if (tab === 'Baselines') return wrap(<div className="aw-xrt-nonColumnAndSection sw-column w-12"><XrtSection title="Baselines" cmds={objSetCmds({})}><EmptySet text="No Baselines to show" /></XrtSection></div>)
  if (tab === 'Reports') return wrap(<div className="aw-xrt-nonColumnAndSection sw-column w-12"><div className="aw-emptyWorkarea"><Icon id="graEmptyReport128" cls="sw-image-icon" /><div className="aw-emptyWorkarea-title">No Reports</div><div className="aw-emptyWorkarea-hint">There are no item reports available for this object.</div></div></div>)
  if (tab === 'Workflow') return wrap(<div className="aw-xrt-nonColumnAndSection sw-column w-12"><XrtSection title="Workflow">{job ? <ObjTable id="wf" objs={[]} cols={['Object']} /> : <EmptySet text="No Workflow to show" />}</XrtSection></div>)
  return wrap(<div />)
}

function AuditLogs({ job }: { job?: string }) {
  const c = objSetCmds({}).filter(Boolean)
  return <div className="aw-widgets-multiSelectContainer"><div className="aw-base-scrollPanel"><div className="sw-column aw-layout-wrap flex-shrink" style={{ display: 'flex' }}><div className="aw-xrt-nonColumnAndSection sw-column w-12">
    {['Workflow Logs', 'General Logs', 'License Export Logs', 'Structure Logs'].map(t => <XrtSection key={t} title={t} cmds={c}>{t === 'Workflow Logs' && job ? <div style={{ padding: 6, fontSize: 12 }}>{job}</div> : <EmptySet text={`No ${t} to show`} />}</XrtSection>)}
  </div></div></div></div>
}

function RelationsGraph({ o }: { o: TcObj }) {
  const { get } = useStore()
  const rel: { t: TcObj; r: string }[] = []
  if (o.item) { const i = get(o.item); if (i) rel.push({ t: i, r: 'Revisions' }) }
  ;(o.files || []).forEach(f => { const x = get(f); if (x) rel.push({ t: x, r: 'Specifications' }) })
  ;(o.bom || []).slice(0, 6).forEach(b => { const x = get(b.uid); if (x) rel.push({ t: x, r: 'Structure' }) })
  const W = 900, cx0 = W / 2, cy0 = 70
  return <div className="sw-column flex-auto" style={{ padding: 8 }}>
    <div className="sw-row" style={{ gap: 10, fontSize: 11, alignItems: 'center', borderBottom: '1px solid #ddd', paddingBottom: 4 }}>
      {['Apply Layout', 'Legend', 'Relations', 'Execute Recipe', 'Show Outgoing', 'Show Incoming'].map((l, i) => <span key={l} style={{ color: i > 1 ? '#aaa' : '#333' }}>{l}</span>)}<span style={{ marginLeft: 'auto' }}>Full Screen</span>
    </div>
    <svg width="100%" height={380} viewBox={`0 0 ${W} 380`} style={{ background: '#fff' }}>
      {rel.map((r, i) => { const x = 80 + i * ((W - 160) / Math.max(1, rel.length - 1 || 1)); const y = 250; return <g key={r.t.uid}><line x1={cx0} y1={cy0 + 30} x2={x} y2={y - 30} stroke="#8c99a6" /><text x={(cx0 + x) / 2 + 4} y={(cy0 + y) / 2} fontSize="10" fill="#5b6577">{r.r}</text>
        <rect x={x - 70} y={y - 30} width={140} height={60} rx={3} fill="#fff" stroke="#9aa5b1" /><image href={'data:image/svg+xml;charset=utf-8,'} /><text x={x} y={y + 4} fontSize="11" textAnchor="middle">{objStr(r.t).slice(0, 22)}</text><text x={x} y={y + 18} fontSize="9" fill="#666" textAnchor="middle">{typeLabel(r.t.type)}</text></g> })}
      <rect x={cx0 - 90} y={cy0 - 30} width={180} height={60} rx={3} fill="#e6f7f7" stroke="#009999" strokeWidth={2} /><text x={cx0} y={cy0 + 4} fontSize="12" fontWeight="600" textAnchor="middle">{objStr(o).slice(0, 26)}</text><text x={cx0} y={cy0 + 18} fontSize="10" fill="#666" textAnchor="middle">{typeLabel(o.type)}</text>
    </svg>
  </div>
}

// ---------------- Details panel (selection summary used in Explorer / Search / Relations view) ----------------
export function SummaryPanel({ uid, lite, tabsOverride }: { uid: string; lite?: boolean; tabsOverride?: string[] }) {
  const { get } = useStore()
  const { nav } = useNav()
  const panels = usePanels()
  const o = get(uid)
  const [tab, setTab] = useState('Overview')
  const [menu, setMenu] = useState<HTMLElement | null>(null)
  if (!o) return null
  const tabs = tabsOverride || (o.cls === 'Folder' || o.cls === 'Dataset' ? ['Overview', 'Audit Logs'] : o.cls === 'ChangeRevision' ? CHANGE_TABS : isRev(o) ? ['Overview', 'Changes', 'Classification', 'Baselines', 'Where Used', 'Attachments', 'History', 'Relations', 'Participants', 'Reports', 'Audit Logs'] : ['Overview', 'Audit Logs'])
  const t = tabs.includes(tab) ? tab : 'Overview'
  const cmds: (CmdDef | null)[] = [
    o.cls === 'Dataset' ? { id: 'Awp0ReplaceDataset', icon: 'cmdReplace', label: 'Replace File', anchor: false } : null,
    { id: 'Awp0StartEditSummaryHeader', icon: 'cmdEdit', label: 'Edit', onClick: () => panels.open({ kind: 'edit', target: o.uid }) },
    { id: 'Awp0ShareSummary', icon: 'cmdShare', label: 'Share', hideTitle: true },
    { id: 'Awp0MoreSummary', icon: 'cmdMore', label: 'More Commands', hideTitle: true, onClick: e => setMenu(e.currentTarget) },
    { id: 'AwFullScreenEnter', icon: 'cmdFullScreen', label: 'Full Screen', hideTitle: true, onClick: () => nav('obj', { uid: o.uid }) },
  ]
  const items: MenuItem[] = [{ label: 'Copy', icon: 'cmdCopy' }, { label: 'Revise', icon: 'cmdRevise', disabled: !isRev(o), onClick: () => panels.open({ kind: 'revise', target: o.uid }) }, { label: 'Save As', icon: 'cmdSaveAs', disabled: !isRev(o), onClick: () => panels.open({ kind: 'saveas', target: o.uid }) }, { label: 'Manage Shortcuts', icon: 'cmdFavorites' }, { label: 'Submit to Workflow', icon: 'cmdSubmitToWorkflow', onClick: () => panels.open({ kind: 'submit', target: o.uid }) }]
  return <div className="sw-row sw-secondary-workarea flex-auto align-self-stretch aw-layout-sublocationContent afx-medium-background sw-main" role="region" aria-label="Details">
    <div className="sw-full-screen-off"><div className="aw-xrt-summaryXrt aw-base-scrollPanel flex-auto">
      {lite ? <SummaryHeader lite cmds={cmds.filter(c => c?.id !== 'Awp0ReplaceDataset')} headerProps={[['Owner', o.owner || ME, () => { }], ['Date Modified', fmtDate(o.modified || 0)], ['Release Status', o.status || ''], ['Type', typeLabel(o.type)]]} />
        : <SummaryHeader icon={typeIcon(o)} title={o.cls === 'ItemRevision' || o.cls === 'ChangeRevision' ? objStr(o) : o.name} props={o.cls === 'Folder' ? o.desc || (o.folderKind === 'home' ? '' : '') : undefined} headerProps={o.cls === 'Folder' ? undefined : [['Owner', o.owner || ME, () => { }], [o.cls === 'Dataset' ? 'Date Modified' : 'Last Modified Date', fmtDate(o.modified || 0)], ['Type', typeLabel(o.type)]]} cmds={cmds} />}
      <XrtTabs tabs={tabs} active={t} onSelect={setTab} />
      <OverviewBody o={o} tab={t} compact />
    </div></div>
    {menu && <CmdMenu anchor={menu} items={items} onClose={() => setMenu(null)} align="right" />}
  </div>
}
export { Prop, DefaultCell }
