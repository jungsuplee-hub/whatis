import { useMemo, useState, type ReactNode } from 'react'
import { CmdBar, CmdMenu, Icon, Lov, Prop, SearchBox, TypeImg, cx, fmtDate, type CmdDef, type MenuItem } from './ui'
import { CellList, DefaultCell } from './cells'
import { Location, SelCrumb, WorkHeader } from './Shell'
import { SplmTable, WorkareaToolbar, XrtTabs, SummaryHeader, type Row } from './xrt'
import { CHANGE_TABS, OverviewBody, SummaryPanel } from './Summary'
import { HOME, ME, isRev, objStr, typeIcon, typeLabel, useStore, type TcObj } from './store'
import { useNav } from './nav'
import { usePanels } from './Panels'
import { SERVER } from './aw/serverData'

// ---------------- main toolbar (nav.sw-workarea-toolbar) ----------------
export function MainToolbar({ sel, layout = true }: { sel?: TcObj; layout?: boolean }) {
  const panels = usePanels()
  const { nav } = useNav()
  const { set, s, toast } = useStore()
  const [m, setM] = useState<{ el: HTMLElement; items: MenuItem[] } | null>(null)
  const show = (items: MenuItem[]) => (e: React.MouseEvent<HTMLElement>) => setM({ el: e.currentTarget, items })
  const fav = sel && s.favorites.includes(sel.uid)
  const more: MenuItem[] = [
    { label: 'New', icon: 'cmdNew', children: [{ label: 'Item...', onClick: () => panels.open({ kind: 'add', target: sel?.cls === 'Folder' ? sel.uid : HOME }) }, { label: 'Folder...', onClick: () => panels.open({ kind: 'add', target: sel?.cls === 'Folder' ? sel.uid : HOME }) }, { label: 'Change...', onClick: () => panels.open({ kind: 'add', target: sel?.uid || HOME, change: true }) }, { label: 'Dataset...', disabled: !sel || sel.cls !== 'ItemRevision', onClick: () => sel && panels.open({ kind: 'add', target: sel.uid, dataset: true }) }] },
    { label: 'Edit', icon: 'cmdEdit', children: [{ label: 'Edit Properties', disabled: !sel, onClick: () => sel && panels.open({ kind: 'edit', target: sel.uid }) }, { label: 'Check Out', disabled: !sel || !!sel.checkedOut, onClick: () => sel && set(st => { st.objs[sel.uid].checkedOut = true }) }, { label: 'Check In', disabled: !sel?.checkedOut, onClick: () => sel && set(st => { st.objs[sel.uid].checkedOut = false }) }] },
    { label: 'Manage', icon: 'cmdManage', children: [{ label: 'Submit to Workflow', disabled: !sel, onClick: () => sel && panels.open({ kind: 'submit', target: sel.uid }) }, { label: 'Revise', disabled: !isRev(sel), onClick: () => sel && panels.open({ kind: 'revise', target: sel.uid }) }, { label: 'Save As', disabled: !isRev(sel), onClick: () => sel && panels.open({ kind: 'saveas', target: sel.uid }) }, { label: fav ? 'Remove from Favorites' : 'Add to Favorites', disabled: !sel, onClick: () => sel && set(st => { st.favorites = fav ? st.favorites.filter(u => u !== sel.uid) : [...st.favorites, sel.uid]; const f = st.objs.FAVORITES; f.contents = st.favorites }) }] },
    { label: 'Share', icon: 'cmdShare', children: [{ label: 'Copy Link', disabled: !sel, onClick: () => toast('Link to "' + objStr(sel) + '" was copied to the clipboard.') }, { label: 'Send by Email', disabled: !sel }] },
    { label: 'View', icon: 'cmdShow', children: [{ label: 'Open in New Tab', disabled: !sel, onClick: () => sel && nav('obj', { uid: sel.uid }) }, { label: 'Show Relations', disabled: !isRev(sel), onClick: () => sel && nav('obj', { uid: sel.uid, view: 'Relations' }) }] },
    { label: 'Import/Export', icon: 'cmdImportExport24', children: [{ label: 'Export to Excel', disabled: !sel }, { label: 'Import from Excel' }] },
  ]
  const cmds: (CmdDef | null)[] = [
    layout ? { id: 'Awp0LayoutManager', icon: 'cmdViewPanes', label: 'Layout Manager', hideTitle: true } : null,
    { id: 'Awp0ObjectInfo', icon: 'cmdInfo16', label: 'Information', hideTitle: true, disabled: !sel, onClick: () => sel && nav('obj', { uid: sel.uid }) },
    { id: 'Awp0OpenGroup', icon: 'cmdOpen', label: 'Open', hideTitle: true, dropdown: true, disabled: !sel, onClick: show([{ label: 'Open', onClick: () => sel && nav('obj', { uid: sel.uid }) }, { label: 'Open in Content', disabled: !isRev(sel), onClick: () => sel && nav('obj', { uid: sel.uid, view: 'Content' }) }]) },
    { id: 'Awp0PasteGroup', icon: 'cmdPaste', label: 'Paste', hideTitle: true, disabled: true, split: true },
    { id: 'Awp0Copy', icon: 'cmdCopy', label: 'Copy', hideTitle: true, disabled: !sel, onClick: () => toast('"' + objStr(sel) + '" was copied.') },
    { id: 'Awp0Cut', icon: 'cmdCut', label: 'Cut', hideTitle: true, disabled: true },
  ]
  return <><CmdBar className="aw-use-commandOverflow" cmds={cmds} tail={[{ id: 'Awp0MoreGroup', icon: 'cmdMore', label: 'More Commands', hideTitle: true, dropdown: true, onClick: show(more) }]} />{m && <CmdMenu anchor={m.el} items={m.items} onClose={() => setM(null)} align="right" />}</>
}

function Split({ left, right, summaryList = 'aw-layout-tableSummaryList' }: { left: ReactNode; right: ReactNode; summaryList?: string }) {
  return <div className="sw-row flex-auto aw-layout-flexibleWorkarea sw-hasPrimarySelection">
    <div className={cx('sw-column aw-layout-primaryWorkareaLeft aw-layout-summaryList', summaryList, 'flex-auto')}><div className="sw-row h-12 flex-auto sw-workarea-component">{left}</div></div>
    <div className="aw-layout-splitter aw-splitter-showOnHover sw-aria-border" role="button" aria-label="Splitter" style={{ cursor: 'col-resize' }} tabIndex={0}><div className="aw-layout-splitterLine" /></div>
    <div className="sw-column w-9 flex-auto"><div className="sw-row h-12 flex-auto sw-workarea-component">{right}</div></div>
  </div>
}

// ---------------- Explorer ----------------
export function Explorer() {
  const { s, get } = useStore()
  const { route, nav } = useNav()
  const panels = usePanels()
  const roots = ['FAVORITES', 'ACTIVE', HOME, 'PROJECTS']
  const folder = route.q.uid ? get(route.q.uid) : undefined
  const [open, setOpen] = useState<string[]>([])
  const [sel, setSel] = useState<string>(route.q.sel || (folder ? folder.contents?.[0] || '' : HOME))
  const base = folder?.contents || roots
  const rows: Row[] = []
  const add = (uids: string[], level: number) => uids.forEach(u => { const o = get(u); if (!o) return; const kids = o.cls === 'Folder' ? o.contents || [] : o.cls === 'Item' ? o.revs || [] : []; const ex = open.includes(u)
    rows.push({ key: u, icon: typeIcon(o), level, expandable: kids.length > 0 || (o.cls === 'Folder' && o.folderKind === 'home'), expanded: ex, cells: [o.cls === 'Folder' ? o.name : objStr(o), o.cls === 'Folder' ? (o.folderKind === 'home' ? 'infodba' : o.desc || '') : o.desc || '', o.status || '', o.checkedOut ? 'Y' : '', s.jobs[o.job || '']?.state === 'Started' ? 'Y' : '', o.classifiedIn || '', ''] })
    if (ex) add(kids, level + 1) })
  add(base, 0)
  const so = get(sel)
  return <Location title="Explorer" leaf={{ icon: 'typeFolderCollection48.svg' }} workHeader={<WorkHeader
    left={<div className="sw-column aw-layout-fit"><div className="aw-layout-breadCrumbs sw-row tcd-crumbs">
      <a className="aw-link" onClick={() => nav('explorer')}>Explorer ({roots.length} Objects)</a><Icon id="miscSmallChevronRight" cls="aw-base-icon" />
      {folder && <><a className="aw-link" onClick={() => nav('explorer', { uid: folder.uid })}>{folder.name}</a><Icon id="miscSmallChevronRight" cls="aw-base-icon" /></>}
    </div></div>}
    crumb={so && <SelCrumb text={so.cls === 'Folder' ? so.name : objStr(so)} />} toolbar={<MainToolbar sel={so} />} />}>
    <Split left={<div className="sw-column w-12 h-12 afx-alt-content-background sw-main aw-layout-primaryWorkarea sw-main" role="region" aria-label="Tree">
      <WorkareaToolbar left={[{ id: 'Awp0ModelObjListDisplayToggles', icon: 'cmdTreeView', label: 'Tree', dropdown: true }, { id: 'Awp0ShowCreateObjectPWA', icon: 'cmdAdd', label: 'Add', onClick: () => panels.open({ kind: 'add', target: so?.cls === 'Folder' ? so.uid : folder?.uid || HOME }) }, { id: 'Awp0SelectionMode', icon: 'cmdMultiSelect', label: 'Selection Mode' }, { id: 'Awp0SelectAll', icon: 'cmdCheckmark', label: 'Select All' }, { id: 'Awp0ExcelRoundTrip', icon: 'cmdImportExportExcel', label: 'Excel Round-trip', dropdown: true }]} right={[{ id: 'Awp0StartEditTable', icon: 'cmdEdit', label: 'Edit' }]} />
      <div className="sw-row sw-primary-workarea align-self-stretch flex-auto">
        <SplmTable id="objNavTree" tree cols={[{ name: 'Name', width: 300 }, { name: 'Description', width: 300 }, { name: 'Release Status', width: 160 }, { name: 'Checked-Out', width: 120 }, { name: 'In Process', width: 120 }, { name: 'Classified in', width: 300 }, { name: 'Checked-Out By', width: 300 }]} rows={rows} selected={sel ? [sel] : []}
          onSelect={k => setSel(k)} onToggle={k => setOpen(o => o.includes(k) ? o.filter(x => x !== k) : [...o, k])} onOpen={k => { const o = get(k); if (o?.cls === 'Folder') nav('explorer', { uid: k }); else nav('obj', { uid: o?.cls === 'Item' ? o.revs?.[0] : k }) }} />
      </div>
    </div>} right={so ? <SummaryPanel key={sel} uid={sel} /> : <div />} />
  </Location>
}

// ---------------- Search ----------------
const CAT: Record<string, (o: TcObj) => boolean> = { Files: o => o.cls === 'Dataset', Documents: o => o.type === 'DocumentRevision', Parts: o => o.cls === 'ItemRevision' && o.type === 'ItemRevision', Changes: o => o.cls === 'ChangeRevision' }
export function Search() {
  const { s, get } = useStore()
  const { route, nav } = useNav()
  const q = route.q.q || '*'
  const [filters, setFilters] = useState<Record<string, string[]>>(() => { const r: Record<string, string[]> = {}; const c = route.q.type || (route.q.cat && route.q.cat !== 'Any Category' ? route.q.cat : ''); if (c) r.Category = [c]; return r })
  const [showFilters, setShowFilters] = useState(true)
  const [find, setFind] = useState('')
  const all = useMemo(() => {
    const rx = q === '*' ? null : new RegExp(q.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*'), 'i')
    return Object.values(s.objs).filter(o => (o.cls === 'ItemRevision' || o.cls === 'Dataset' || o.cls === 'ChangeRevision') && (!rx || rx.test(o.name) || rx.test(o.id || '') || rx.test(o.desc || '') || rx.test(o.type) || rx.test(o.owner || ''))).sort((a, b) => (b.modified || 0) - (a.modified || 0))
  }, [s.objs, q])
  const pass = (o: TcObj, skip?: string) => Object.entries(filters).every(([k, vs]) => k === skip || !vs.length || vs.some(v => k === 'Category' ? CAT[v]?.(o) : k === 'Type' ? typeLabel(o.type) === v : k === 'Owner' ? (o.owner || ME) === v : true))
  const res = all.filter(o => pass(o) && (!find || (o.name + (o.id || '')).toLowerCase().includes(find.toLowerCase())))
  const [sel, setSel] = useState<string | undefined>(res[0]?.uid)
  const so = get(sel && res.some(r => r.uid === sel) ? sel : res[0]?.uid)
  const count = (k: string, f: (o: TcObj) => string[]) => { const m = new Map<string, number>(); all.filter(o => pass(o, k)).forEach(o => f(o).forEach(v => m.set(v, (m.get(v) || 0) + 1))); return [...m.entries()].sort((a, b) => b[1] - a[1]) }
  const cats: [string, [string, number][]][] = [
    ['Category', count('Category', o => Object.keys(CAT).filter(c => CAT[c](o)))],
    ['Type', count('Type', o => [typeLabel(o.type)])],
    ['Owner', count('Owner', o => [o.owner || ME])],
  ]
  const toggle = (k: string, v: string) => setFilters(f => { const c = f[k] || []; return { ...f, [k]: c.includes(v) ? c.filter(x => x !== v) : [...c, v] } })
  const totalText = q === '*' ? `${Math.max(res.length, Object.keys(filters).some(k => filters[k].length) ? 0 : SERVER.totalFound + (all.length - SERVER.objects.length))} results found for "*"` : `${res.length} results found for "${q}"`
  const filterPanel = showFilters && <div className="sw-popup sw-dialog sw-left-dialog sw-push-dialog sw-dialog-xsmall sw-push-dialog"><div className="sw-popup-layout aw-layout-popup sw-main sw-dialog-verticalFull" role="complementary"><div className="sw-popup-contentContainer">
    <form className="sw-column flex-auto aw-panel sw-command-panel align-self-stretch afx-content-background sw-main aw-create-fillAvailable" onSubmit={e => e.preventDefault()}>
      <div className="aw-layout-panelTitle sw-row justify-justified sw-base"><div className="aw-panel-caption align-self-stretch">Filters</div><div className="sw-row align-center justify-right flex-shrink sw-panel-bar"><CmdBar cmds={[{ id: 'undockCommand', icon: 'cmdPanelUndock16', label: 'Undock', hideTitle: true }, { id: 'Awp0CloseCommandPanel', icon: 'cmdClosePanel', label: 'Close', hideTitle: true, onClick: () => setShowFilters(false) }]} /></div></div>
      <div className="sw-command-panelContent sw-column flex-auto afx-medium-background sw-main"><form className="sw-column aw-panel align-self-stretch aw-search-filterPadding" onSubmit={e => e.preventDefault()}><div className="aw-base-scrollPanel sw-column aw-layout-panelContent"><div className="sw-column w-12">
        <div className="aw-panel-header flex-shrink align-self-stretch"><label className="sw-property sw-component"><span className="sw-property-name" /><input className="sw-property-val" type="text" placeholder="Filter by Property" name="categorySearchString" /></label></div>
        <div className="aw-base-scrollPanel aw-panelBody flex-auto align-self-stretch sw-column">
          {cats.map(([k, vals]) => <details key={k} open={vals.length > 0} className="sw-section aw-panelSection flex-shrink align-self-stretch afx-content-background sw-main aw-search-filterCategoryContent" {...{ caption: k }}>
            <summary className="sw-column sw-panel-summary aw-layout-collapsiblePanelSectionTitle collapsible" role="button" tabIndex={0}><div className="sw-row sw-sectionTitleContainer"><div className="sw-column sw-sectionTitle" title={k}>{k}</div></div></summary>
            <div className="sw-section sw-section-content sw-column">
              {vals.slice(0, 5).map(([v, n], i) => { const lbl = `${v} (${n})`; const on = (filters[k] || []).includes(v)
                return <div key={v} className="aw-search-filterInBetweenSpace" title={v}><div className="sw-flex-row flex-auto sw-checkboxWrapper"><span className={'aw-search-colorBar aw-charts-chartColor' + (i + 1)} /><label className="sw-property sw-component sw-nonText sw-reverse sw-row sw-autoSize"><span className="sw-property-name">{lbl}</span><label className="sw-checkbox-valWrapper"><span className="hidden">{lbl}</span><span className="sw-checkbox-val"><input aria-label={lbl} className="sw-property-val" type="checkbox" checked={on} onChange={() => toggle(k, v)} /><span className="sw-checkbox-pseudo" /></span></label></label></div></div> })}
              {vals.length > 5 && <div className="aw-link aw-base-normal aw-search-filterNameLabelMore aw-base-normal" aria-disabled="false"><a className="sw-aria-border" tabIndex={0} title="More...">More...</a></div>}
            </div></details>)}
          {['Group ID', 'Release Status', 'Date Released', 'Last Modifying User', 'Date Modified', 'Projects'].map(k => <details key={k} className="sw-section aw-panelSection flex-shrink align-self-stretch afx-content-background sw-main aw-search-filterCategoryContent"><summary className="sw-column sw-panel-summary aw-layout-collapsiblePanelSectionTitle collapsible" role="button" tabIndex={0}><div className="sw-row sw-sectionTitleContainer"><div className="sw-column sw-sectionTitle" title={k}>{k}</div></div></summary><div className="sw-section sw-section-content sw-column" /></details>)}
          <div className="aw-link aw-base-normal aw-search-showAllfilterCategories" aria-disabled="false"><a className="sw-aria-border">Show All Filters</a></div>
        </div></div></div></form></div>
    </form></div></div></div>
  const chips = Object.entries(filters).flatMap(([k, vs]) => vs.map(v => [k, v]))
  return <Location title="Search" tabs={['Results', 'Saved', 'Advanced']} tab={route.q.t || 'Results'} onTab={t => nav(t === 'Results' ? 'search' : 'search', { ...route.q, t })} leftDialog={route.q.t && route.q.t !== 'Results' ? undefined : filterPanel}
    workHeader={<WorkHeader left={<div className="aw-search-breadcrumb sw-row aw-layout-fit"><div className="aw-layout-breadCrumbs"><div className="aw-search-resultsCountArea"><span title={totalText}>{totalText}</span></div></div>
      <div className="aw-search-breadcrumb-chips"><div className="aw-layout-flexbox aw-widgets-chipList">{chips.map(([k, v]) => <div key={k + v} className="aw-widgets-chip aw-widgets-chipFilter" role="button" title={k + ': ' + v} onClick={() => toggle(k, v)}><div className="aw-widgets-chipLabel">{k}: {v}</div><Icon id="cmdClose" cls="aw-widgets-chipIcon" /></div>)}<div className="aw-hidden-chips" /></div></div></div>}
      crumb={so && <SelCrumb text={so.cls === 'Dataset' ? so.name : objStr(so)} />} toolbar={<MainToolbar sel={so} />} />}>
    {route.q.t === 'Saved' ? <SavedSearches /> : route.q.t === 'Advanced' ? <Advanced /> :
      <Split summaryList="aw-layout-listSummaryList" left={<div className="sw-column w-12 h-12 afx-alt-content-background sw-main aw-layout-primaryWorkarea sw-main" role="region" aria-label="List">
        <WorkareaToolbar left={[{ id: 'Awp0ModelObjListDisplayToggles', icon: 'cmdTileView', label: 'List', dropdown: true }, { id: 'Awp0SearchFilter', icon: 'cmdfilter', label: 'Filters', selected: showFilters, onClick: () => setShowFilters(!showFilters) }, { id: 'Awp0SaveSearch', icon: 'cmdSaveAs', label: 'Save Search' }, { id: 'Rb0CreateReport', icon: 'cmdNew', label: 'Create Report' }, { id: 'Awp0MoreList', icon: 'cmdMore', label: 'More Commands', hideTitle: true }]} />
        <div className="sw-row sw-primary-workarea align-self-stretch flex-auto"><div className="sw-column flex-auto">
          <SearchBox value={find} onChange={setFind} />
          <div className="aw-base-scrollPanel flex-auto"><div className="page-top" />
            <CellList items={res} keyOf={o => o.uid} selected={so ? [so.uid] : []} onSelect={k => setSel(k)} onOpen={k => nav('obj', { uid: k })} render={o => <DefaultCell o={o} />} cellCmds={o => [{ id: 'Awp0OpenCell', icon: 'cmdOpen', label: 'Open', hideTitle: true, onClick: () => nav('obj', { uid: o.uid }) }]} />
            <div className="page-bottom" /></div>
        </div></div>
      </div>} right={so ? <SummaryPanel key={so.uid} uid={so.uid} /> : <div className="aw-emptyWorkarea"><Icon id="graEmptyGeneric128" cls="sw-image-icon" /><div className="aw-emptyWorkarea-title">No results found</div><div className="aw-emptyWorkarea-hint">Try another search term or clear the filters.</div></div>} />}
  </Location>
}
function SavedSearches() {
  return <div className="sw-column flex-auto afx-alt-content-background" style={{ padding: 8 }}><div className="aw-emptyWorkarea"><Icon id="graEmptyGeneric128" cls="sw-image-icon" /><div className="aw-emptyWorkarea-title">No Saved Searches</div><div className="aw-emptyWorkarea-hint">Use "Save Search" on the Results tab to save the current search.</div></div></div>
}
function Advanced() {
  const { nav } = useNav()
  const [qry, setQry] = useState('Item...')
  const [f, setF] = useState({ id: '', name: '', type: '', owner: '' })
  return <div className="sw-row flex-auto"><div className="sw-column afx-content-background" style={{ width: 380, padding: 12, gap: 6 }}>
    <Lov name="Search" value={qry} options={['Item...', 'Item Revision...', 'Dataset...', 'Change...', 'General...', 'Checked-Out', 'Recently Modified']} onChange={setQry} />
    {(['id', 'name', 'type', 'owner'] as const).map(k => <label key={k} className="sw-property sw-component"><span className="sw-property-name">{{ id: 'Item ID', name: 'Name', type: 'Type', owner: 'Owning User' }[k]}</span><input className="sw-aria-border sw-property-val" value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></label>)}
    <div className="sw-row" style={{ gap: 8, marginTop: 8 }}><button type="button" className="sw-button" onClick={() => nav('search', { q: f.id || f.name || f.type || f.owner || '*' })}><div>Search</div></button><button type="button" className="sw-button sw-button-secondary" onClick={() => setF({ id: '', name: '', type: '', owner: '' })}><div>Clear All</div></button></div>
  </div><div className="sw-column flex-auto"><div className="aw-emptyWorkarea"><div className="aw-emptyWorkarea-hint">Enter search criteria and click Search.</div></div></div></div>
}

// ---------------- Object page (Details / Content / Relations) ----------------
export function ObjectPage() {
  const { get, s, touch } = useStore()
  const { route, nav } = useNav()
  const o = get(route.q.uid)
  const panels = usePanels()
  const view = route.q.view || 'Details'
  const [seen, setSeen] = useState('')
  if (o && seen !== o.uid) { setSeen(o.uid); setTimeout(() => touch(o.uid), 0) }
  if (!o) return <Location title="Object"><div className="aw-emptyWorkarea"><div className="aw-emptyWorkarea-title">The object is not available.</div></div></Location>
  const rev = isRev(o)
  const tab = route.q.tab || 'Overview'
  const tabs = o.cls === 'ChangeRevision' ? CHANGE_TABS : rev ? ['Overview', 'Changes', 'Classification', 'Baselines', 'Where Used', 'Attachments', 'History', 'Relations', 'Participants', 'Reports', 'Audit Logs'] : o.cls === 'Folder' || o.cls === 'Dataset' ? ['Overview', 'Audit Logs'] : ['Overview', 'Audit Logs']
  const header0 = rev ? <div className="sw-column sw-tabSet align-self-center align-center"><div className="sw-row sw-tabBar sw-tab-buttonType"><div className="sw-tabContainer" role="tablist">
    {['Details', 'Content', 'Relations'].map(v => <div key={v} className="sw-tab"><a className={cx('sw-row sw-aria-border', v === view ? 'sw-tab-selected' : 'sw-tab-title')} role="tab" aria-label={v} aria-selected={v === view} tabIndex={0} {...{ name: v }} onClick={e => { e.preventDefault(); nav('obj', { uid: o.uid, view: v === 'Details' ? undefined : v }) }}><div className="tab-text sw-tab-truncateText">{v}</div></a></div>)}
  </div></div></div> : undefined
  const title = o.cls === 'Folder' || o.cls === 'Dataset' ? o.name : objStr(o)
  const cmds: (CmdDef | null)[] = [{ id: 'Awp0StartEditSummaryHeader', icon: 'cmdEdit', label: 'Edit', onClick: () => panels.open({ kind: 'edit', target: o.uid }) }, rev ? { id: 'Awp0CheckOut', icon: 'cmdCheckout', label: 'Check Out', hideTitle: true } : null, { id: 'Awp0ShareSummary', icon: 'cmdShare', label: 'Share', hideTitle: true }, { id: 'Awp0MoreSummary', icon: 'cmdMore', label: 'More Commands', hideTitle: true }, { id: 'AwFullScreenEnter', icon: 'cmdFullScreen', label: 'Full Screen', hideTitle: true }]
  return <Location title={title} leaf={{ icon: typeIcon(o) }} workHeader={<WorkHeader header0={header0} crumb={<SelCrumb text={title} />} toolbar={<MainToolbar sel={o} layout={false} />} />}>
    {view === 'Content' && rev ? <Content root={o} /> : view === 'Relations' && rev ? <RelationsView o={o} /> :
      <div className="sw-row flex-auto aw-layout-flexibleWorkarea"><div className="sw-column w-12 flex-auto"><div className="sw-row h-12 flex-auto sw-workarea-component">
        <div className="sw-row sw-secondary-workarea flex-auto align-self-stretch aw-layout-sublocationContent afx-medium-background sw-main" role="region" aria-label="Details"><div className="sw-full-screen-off"><div className="aw-xrt-summaryXrt aw-base-scrollPanel flex-auto">
          <ObjHeaderMenu o={o} cmds={cmds} />
          <XrtTabs tabs={tabs} active={tab} onSelect={t => nav('obj', { uid: o.uid, tab: t === 'Overview' ? undefined : t }, true)} />
          <OverviewBody o={o} tab={tab} />
          {s && null}
        </div></div></div>
      </div></div></div>}
  </Location>
}
function ObjHeaderMenu({ o, cmds }: { o: TcObj; cmds: (CmdDef | null)[] }) {
  const panels = usePanels()
  const { set } = useStore()
  const [m, setM] = useState<HTMLElement | null>(null)
  const c = cmds.map(x => x?.id === 'Awp0MoreSummary' ? { ...x, onClick: (e: React.MouseEvent<HTMLElement>) => setM(e.currentTarget) } : x?.id === 'Awp0CheckOut' ? { ...x, label: o.checkedOut ? 'Check In' : 'Check Out', onClick: () => set(st => { st.objs[o.uid].checkedOut = !o.checkedOut }) } : x)
  const items: MenuItem[] = [{ label: 'Copy', icon: 'cmdCopy' }, { label: 'Revise', icon: 'cmdRevise', disabled: !isRev(o), onClick: () => panels.open({ kind: 'revise', target: o.uid }) }, { label: 'Save As', icon: 'cmdSaveAs', disabled: !isRev(o), onClick: () => panels.open({ kind: 'saveas', target: o.uid }) }, { label: 'Manage Shortcuts', icon: 'cmdFavorites' }, { label: 'Submit to Workflow', icon: 'cmdSubmitToWorkflow', onClick: () => panels.open({ kind: 'submit', target: o.uid }) }]
  return <>
    <SummaryHeader lite cmds={c} headerProps={[['Owner', o.owner || ME, () => { }], ['Date Modified', fmtDate(o.modified || 0)], ['Release Status', o.status || ''], ['Type', typeLabel(o.type)]]} />
    {m && <CmdMenu anchor={m} items={items} onClose={() => setM(null)} align="right" />}
  </>
}

// ---------------- Content (Active Content Experience / BOM) ----------------
function Content({ root }: { root: TcObj }) {
  const { get } = useStore()
  const panels = usePanels()
  const [open, setOpen] = useState<string[]>([root.uid])
  const [sel, setSel] = useState(root.uid)
  const [m, setM] = useState<{ el: HTMLElement; items: MenuItem[] } | null>(null)
  const rows: Row[] = []
  const lineOf: Record<string, { qty: number; seq: number } | undefined> = {}
  const walk = (o: TcObj, level: number, key: string, line?: { qty: number; seq: number }) => {
    lineOf[key] = line
    const kids = o.bom || []; const ex = open.includes(key)
    rows.push({ key, icon: typeIcon(o), level, expandable: kids.length > 0, expanded: ex, title: objStr(o), cells: [objStr(o), o.id || '', o.rev || '', o.name, line ? String(line.seq) : '', line ? String(line.qty) : ''] })
    if (ex) kids.forEach(b => { const c = get(b.uid); if (c) walk(c, level + 1, key + '/' + b.uid, b) })
  }
  walk(root, 0, root.uid)
  const selUid = sel.split('/').pop() as string
  const so = get(selUid)
  const parentUid = sel.includes('/') ? sel.split('/').slice(-2)[0] : root.uid
  const cfg = (k: string, v: string) => <div className="aw-occmgmt-configItem sw-row" style={{ gap: 4, alignItems: 'center', marginRight: 18, fontSize: 13 }}><span style={{ fontWeight: 600 }}>{k}:</span><span className="aw-link" style={{ color: '#007a87' }}>{v} ▾</span></div>
  return <div className="sw-column flex-auto">
    <div className="aw-occmgmt-headerContainer sw-row afx-content-background" style={{ alignItems: 'center', padding: '6px 12px', borderBottom: '1px solid #d8dce3' }}>
      {cfg('Revision Rule', 'Latest Working')}{cfg('Date', 'Today')}{cfg('Units', 'None')}{cfg('Variant', 'No Variant Rule')}{cfg('Expansion', 'No Rule')}
      <div className="aw-theme-separator aw-vertical-separator" style={{ height: 24, margin: '0 8px' }} />
      <CmdBar cmds={[{ id: 'Awb0ResetView', icon: 'cmdReset', label: 'Reset View', onClick: () => { setOpen([root.uid]); setSel(root.uid) } }]} />
      <div style={{ marginLeft: 'auto' }}><CmdBar cmds={[{ id: 'Awb0Filter', icon: 'cmdfilter', label: 'Filter', disabled: true }, { id: 'Awb0Configure', icon: 'cmdConfigure', label: 'Configure' }, { id: 'Awb0ConfigSettings', icon: 'cmdConfiguration', label: 'Configuration Settings', dropdown: true }, { id: 'Awb0New', icon: 'cmdNew', label: 'New', dropdown: true }, { id: 'Awb0SplitContext', icon: 'cmdSplitView', label: 'Split Context' }, { id: 'Awb0MergeBars', icon: 'cmdArrowNorthWest24', label: 'Merge Bars' }]} /></div>
    </div>
    <Split left={<div className="sw-column w-12 h-12 afx-alt-content-background sw-main aw-layout-primaryWorkarea sw-main" role="region" aria-label="Tree">
      <WorkareaToolbar left={[{ id: 'Awb0AddGroup', icon: 'cmdAdd', label: 'Add', dropdown: true, onClick: e => setM({ el: e.currentTarget, items: [{ label: 'Child', icon: 'cmdAdd', onClick: () => panels.open({ kind: 'add', target: selUid, bom: true }) }, { label: 'Sibling', icon: 'cmdAdd', disabled: sel === root.uid, onClick: () => panels.open({ kind: 'add', target: parentUid, bom: true }) }, { label: 'Substitute', icon: 'cmdSubstitute', disabled: true }, { label: 'Alternate', icon: 'cmdAlternate', disabled: true }, { label: 'Element Effectivity', icon: 'cmdOpenSharedEffectivity', disabled: true }, { label: 'Partition Scheme', icon: 'cmdRestructureGroup', disabled: true }] }) },
        { id: 'Awb0EditStructureGroup', icon: 'cmdRestructureGroup', label: 'Edit Structure', dropdown: true, onClick: e => setM({ el: e.currentTarget, items: [{ label: 'Remove', icon: 'cmdRemove', disabled: sel === root.uid, onClick: () => removeLine(parentUid, selUid) }, { label: 'Replace', icon: 'cmdReplace', disabled: true }, { label: 'Insert Level', icon: 'cmdInsertLevel', disabled: true }, { label: 'Remove Level', icon: 'cmdRemoveLevel', disabled: true }, { label: 'Split by Quantity', icon: 'cmdDuplicate', disabled: true }, { label: 'In-Context', icon: 'cmdShow', disabled: true }] }) },
        { id: 'Awb0Find', icon: 'cmdSearch', label: 'Find' }, { id: 'Awb0ExpandGroup', icon: 'cmdExpandBelow', label: 'Expand', dropdown: true, onClick: e => setM({ el: e.currentTarget, items: [{ label: 'Expand Below', onClick: () => { const all: string[] = []; const w = (o: TcObj, k: string) => { all.push(k); (o.bom || []).forEach(b => { const c = get(b.uid); if (c) w(c, k + '/' + b.uid) }) }; w(root, root.uid); setOpen(all) } }, { label: 'Collapse Below', onClick: () => setOpen([]) }] }) },
        { id: 'Awb0CompareGroup', icon: 'cmdCompare', label: 'Compare', dropdown: true }, { id: 'Awb0Duplicate', icon: 'cmdDuplicate', label: 'Duplicate', disabled: true }, { id: 'Awp0SelectionMode', icon: 'cmdMultiSelect', label: 'Selection Mode' }, { id: 'Awp0SelectAll', icon: 'cmdCheckmark', label: 'Select All' }]}
        right={[{ id: 'Awp0StartEditTable', icon: 'cmdEdit', label: 'Edit' }, { id: 'Awp0MoreTable', icon: 'cmdMore', label: 'More Commands', hideTitle: true }]} />
      <div className="sw-row sw-primary-workarea align-self-stretch flex-auto">
        <SplmTable id="occTreeTable" tree cols={[{ name: 'Element', width: 400 }, { name: 'ID', width: 100 }, { name: 'Revision', width: 100 }, { name: 'Revision Name', width: 200 }, { name: 'Find No.', width: 90 }, { name: 'Quantity', width: 90 }]} rows={rows} selected={[sel]} onSelect={k => setSel(k)} onToggle={k => setOpen(o => o.includes(k) ? o.filter(x => x !== k) : [...o, k])} />
      </div>
      {m && <CmdMenu anchor={m.el} items={m.items} onClose={() => setM(null)} />}
    </div>} right={so ? <BomSummary o={so} line={lineOf[sel]} /> : <div />} />
  </div>
  function removeLine(parent: string, child: string) { panels.close(); setSel(root.uid); setBomRemove(parent, child) }
}
let setBomRemove: (p: string, c: string) => void = () => { }
function BomSummary({ o, line }: { o: TcObj; line?: { qty: number; seq: number } }) {
  const { set } = useStore()
  setBomRemove = (p, c) => set(st => { const x = st.objs[p]; if (x?.bom) x.bom = x.bom.filter(b => b.uid !== c) })
  const [tab, setTab] = useState('Overview')
  return <div className="sw-row sw-secondary-workarea flex-auto align-self-stretch aw-layout-sublocationContent afx-medium-background sw-main" role="region" aria-label="Details"><div className="sw-full-screen-off"><div className="aw-xrt-summaryXrt aw-base-scrollPanel flex-auto">
    <SummaryHeader icon={typeIcon(o)} title={objStr(o)} headerProps={[['Owner', o.owner || ME, () => { }], ['Last Modified Date', fmtDate(o.modified || 0)]]} cmds={[{ id: 'Awp0ShareSummary', icon: 'cmdShare', label: 'Share', hideTitle: true }, { id: 'Awp0MoreSummary', icon: 'cmdMore', label: 'More Commands', hideTitle: true }, { id: 'AwFullScreenEnter', icon: 'cmdFullScreen', label: 'Full Screen', hideTitle: true }]} />
    <XrtTabs tabs={['Overview', 'Markup', 'Changes', 'Classification', 'Baselines', 'Where Used', 'Attachments', 'History']} active={tab} onSelect={setTab} />
    {tab === 'Overview' ? <div className="aw-widgets-multiSelectContainer"><div className="aw-base-scrollPanel"><div className="sw-column aw-layout-wrap flex-shrink" style={{ display: 'flex' }}><div className="aw-xrt-nonColumnAndSection sw-column w-12">
      <details open className="sw-section aw-panelSection flex-shrink align-self-stretch afx-content-background sw-main aw-xrt-panelSection sw-section-alignLabelsDefault"><summary className="sw-column sw-panel-summary aw-layout-collapsiblePanelSectionTitle collapsible" role="button"><div className="sw-row sw-sectionTitleContainer"><div className="sw-column sw-sectionTitle" title="Properties">Properties</div></div></summary>
        <div className="sw-section sw-section-content sw-column" style={{ display: 'flex' }}><div className="aw-layout-column aw-layout-flexbox aw-xrt-columnContentPanel aw-xrt-columnContentAlignment sw-section-alignLabelsDefault" style={{ flex: '6 6 auto', width: '100%' }}>
          {([['ID', o.id], ['Revision', o.rev], ['Revision Name', o.name], ['Owning Site', ''], ['Description', o.desc], ['Type', typeLabel(o.type)], ['Release Status', o.status], ['Date Released', ''], ['Release Effectivity', ''], 'b', ['Owner', o.owner || ME, 1], ['Group ID', o.group || 'dba', 1], ['Last Modifying User', ME, 1], ['Checked-Out', ''], ['Checked-Out By', ''], ['Current Location Code', ''], ['Mirror Type', ''], ['Mirror Link', ''], 'b', ['Occurrence Name', ''], ['Find Number', line ? String(line.seq) : ''], ['Reference Designator', ''], ['Quantity', line ? String(line.qty) : ''], ['Unit Of Measure', line ? (o.uom || 'each') : ''], 'b', ['Element Effectivity ID', '']] as ([string, string | undefined, number?] | 'b')[]).map((p, i) => p === 'b' ? <div key={i} className="sw-sectionBreak" /> : <Prop key={p[0]} name={p[0]} value={p[1]} link={!!p[2]} onLink={() => { }} />)}
        </div></div></details>
    </div></div></div></div> : <OverviewBody o={o} tab={tab === 'Markup' ? 'Reports' : tab} compact />}
  </div></div></div>
}

function RelationsView({ o }: { o: TcObj }) {
  const { get } = useStore()
  const [sel, setSel] = useState(o.uid)
  const [open, setOpen] = useState<string[]>([])
  const rows: Row[] = [{ key: o.uid, icon: typeIcon(o), level: 0, expandable: true, expanded: open.includes(o.uid), cells: [objStr(o), typeLabel(o.type), ''] }]
  if (open.includes(o.uid)) {
    const rel: [string, string][] = [...(o.item ? [[o.item, 'Revisions'] as [string, string]] : []), ...(o.files || []).map(f => [f, 'Specifications'] as [string, string]), ...(o.bom || []).map(b => [b.uid, 'Structure'] as [string, string])]
    rel.forEach(([u, r]) => { const x = get(u); if (x) rows.push({ key: u, icon: typeIcon(x), level: 1, cells: [objStr(x), typeLabel(x.type), r] }) })
  }
  return <Split left={<div className="sw-column w-12 h-12 afx-alt-content-background sw-main aw-layout-primaryWorkarea sw-main" role="region" aria-label="Relations">
    <WorkareaToolbar left={[{ id: 'Awp0SelectionMode', icon: 'cmdMultiSelect', label: 'Selection Mode' }, { id: 'Awp0SelectAll', icon: 'cmdCheckmark', label: 'Select All' }]} right={[{ id: 'Awp0StartEditTable', icon: 'cmdEdit', label: 'Edit' }]} />
    <div className="sw-row sw-primary-workarea align-self-stretch flex-auto"><SplmTable id="relTree" tree cols={[{ name: 'Object', width: 300 }, { name: 'Type', width: 160 }, { name: 'Relation', width: 160 }]} rows={rows} selected={[sel]} onSelect={setSel} onToggle={k => setOpen(p => p.includes(k) ? p.filter(x => x !== k) : [...p, k])} /></div>
  </div>} right={<SummaryPanel key={sel} uid={sel} />} />
}
export { TypeImg }
