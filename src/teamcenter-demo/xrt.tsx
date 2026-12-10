import { useState, type CSSProperties, type ReactNode } from 'react'
import { CmdBar, Icon, Prop, Tabs, TypeImg, cx, type CmdDef } from './ui'

// ---------------- aw-splm-table (pinned first column + scrolling columns) ----------------
export type Col = { name: string; width: number }
export type Row = { key: string; icon?: string; level?: number; expandable?: boolean; expanded?: boolean; cells: ReactNode[]; title?: string }
export function SplmTable({ id, cols, rows, selected = [], onSelect, onOpen, onToggle, tree, rowHeight = 32, sort, onSort, emptyText }: { id: string; cols: Col[]; rows: Row[]; selected?: string[]; onSelect?: (k: string, e: React.MouseEvent) => void; onOpen?: (k: string) => void; onToggle?: (k: string) => void; tree?: boolean; rowHeight?: number; sort?: { col: number; dir: 'asc' | 'desc' }; onSort?: (col: number) => void; emptyText?: string }) {
  const [first, ...rest] = cols
  const restW = rest.reduce((a, c) => a + c.width, 0)
  const head = (c: Col, i: number, pinned: boolean) => <div key={c.name + i} className={cx('aw-splm-tableHeaderCell leaf-header-cell', !pinned && 'aw-splm-tableDraggable')} role="columnheader" tabIndex={-1} aria-colindex={i + 1}>
    <div className="aw-splm-tableHeaderCellSplitter" />
    <div className="aw-splm-tableColumnDefAnchor aw-splm-tableCellContents aw-splm-tableClearfix aw-splm-tableHeaderCellContents aw-splm-tableColumnMenuEnabled" role="button" title={c.name} style={{ width: c.width }} onClick={() => onSort?.(i)}>
      <div className="aw-splm-tableCol aw-splm-tableHeaderCellInner"><div className="aw-splm-tableHeaderCellLabel">{c.name}</div></div>
      <i className={cx('aw-splm-tableHeaderCellSortIcon', sort?.col === i ? (sort.dir === 'asc' ? 'aw-splm-tableIconSortedAscending' : 'aw-splm-tableIconSortedDescending') : 'aw-splm-tableIconSortable')} title="" />
      <i className="aw-splm-tableHeaderCellFilterIcon" title="" />
    </div>
  </div>
  const rowCls = (r: Row) => cx('aw-splm-tableRow ui-grid-row aw-row-icon', selected.includes(r.key) && 'ui-grid-row-selected aw-state-selected')
  const sel = (r: Row) => ({ onClick: (e: React.MouseEvent) => onSelect?.(r.key, e), onDoubleClick: () => onOpen?.(r.key), 'aria-selected': selected.includes(r.key), 'aria-level': (r.level || 0) + 1, style: { minHeight: rowHeight, pointerEvents: 'auto' as const } })
  return <div className="aw-splm-table aw-jswidgets-grid aw-layout-flexColumn aw-widgets-droppable aw-jswidgets-selectionEnabled" id={id}>
    <div className="aw-splm-tableMenuButton"><button className="aw-commands-commandIconButton icon-override" aria-label="Table Settings" title="Table Settings" type="button" tabIndex={-1}><Icon id="cmdSettings" cls="aw-commands-svg" /></button></div>
    <div className="aw-splm-tableContainer" role={tree ? 'treegrid' : 'grid'} tabIndex={0}>
      <div className="aw-splm-tablePinnedContainer aw-splm-tablePinnedContainerLeft">
        <div className="aw-splm-tableHeaderRow sw-flex-row" role="row" style={{ height: 24, minHeight: 24, maxHeight: 24, minWidth: first.width }} aria-rowindex={1}>{head(first, 0, true)}</div>
        <div className="pinTop-pinContainer" />
        <div className="aw-splm-tableCanvas aw-splm-tableViewport" style={{ minHeight: 33 }}>
          <div className="aw-splm-tableScrollContents" style={{ minWidth: first.width, top: 0, height: rows.length * (rowHeight + 1) }}>
            {rows.map((r, ri) => <div key={r.key} className={cx(rowCls(r), 'aw-splm-tablePinnedRow')} role="row" aria-rowindex={ri + 2} aria-expanded={r.expandable ? !!r.expanded : undefined} {...sel(r)} style={{ ...sel(r).style, minWidth: first.width }}>
              <div className={cx('ui-grid-cell', selected.includes(r.key) && 'ui-grid-cell-selected')} role="gridcell" style={{ width: first.width, height: rowHeight }} tabIndex={-1} aria-colindex={1}>
                <div className="aw-splm-tableTreeCommandCell aw-jswidgets-tablecell"><div className="aw-jswidgets-cellTop aw-jswidgets-uiNonEditCell">
                  {tree && <div className={cx('ui-grid-tree-base-row-header-buttons ui-grid-tree-base-header', r.expandable && 'aw-jswidgets-treeExpandCollapseCmd')} title={r.expandable ? (r.expanded ? 'Hide Children' : 'Show Children') : ''} style={{ marginLeft: (r.level || 0) * 16 }} tabIndex={-1} onClick={e => { e.stopPropagation(); if (r.expandable) onToggle?.(r.key) }}>{r.expandable && <Icon id={r.expanded ? 'miscExpandedTree' : 'miscCollapsedTree'} cls="aw-base-icon" />}</div>}
                  <div className="aw-widgets-gridCellColorContainer aw-widgets-treeTableColorContainer"><span className="aw-widgets-gridCellColorIndicator aw-splm-tableCellColorIndicator" /></div>
                  {r.icon && <div className="aw-widgets-dataGridCellImage"><TypeImg name={r.icon} /></div>}
                  <div className="aw-jswidgets-tableNonEditContainer aw-layout-flexRowContainer"><div className="aw-splm-tableCellText" title={r.title ?? (typeof r.cells[0] === 'string' ? r.cells[0] : '')}>{r.cells[0]}</div></div>
                </div></div>
              </div>
            </div>)}
          </div>
        </div>
        <div className="pinBottom-pinContainer" />
      </div>
      <div className="aw-splm-tableScrollContainer" style={{ marginLeft: first.width }}>
        <div className="aw-splm-tableHeaderRow sw-flex-row" role="row" style={{ height: 24, minHeight: 24, maxHeight: 24, minWidth: restW }} aria-rowindex={1}>{rest.map((c, i) => head(c, i + 1, false))}</div>
        <div className="pinTop-scrollContainer" />
        <div className="aw-splm-tableViewport aw-splm-tableCanvas" style={{ minHeight: 33 }}>
          <div className="aw-splm-tableScrollContents" style={{ minWidth: restW, top: 0, height: rows.length * (rowHeight + 1), paddingLeft: 0 }}>
            {rows.map((r, ri) => <div key={r.key} className={rowCls(r)} role="row" aria-rowindex={ri + 2} {...sel(r)} style={{ ...sel(r).style, minWidth: restW }}>
              {rest.map((c, ci) => <div key={c.name + ci} className={cx('ui-grid-cell', selected.includes(r.key) && 'ui-grid-cell-selected')} role="gridcell" style={{ width: c.width, height: rowHeight }} tabIndex={-1} aria-colindex={ci + 2}>
                <div className="aw-splm-tableCellTop">{r.cells[ci + 1] !== undefined && r.cells[ci + 1] !== '' && <div className="aw-splm-tableCellText" title={typeof r.cells[ci + 1] === 'string' ? r.cells[ci + 1] as string : ''}>{r.cells[ci + 1]}</div>}</div>
              </div>)}
            </div>)}
          </div>
        </div>
        <div className="pinBottom-scrollContainer" />
      </div>
    </div>
    {rows.length === 0 && emptyText && <div className="aw-splm-tableEmptyMessage" style={{ padding: 12, fontStyle: 'italic', color: '#666' }}>{emptyText}</div>}
  </div>
}

// ---------------- toolbars ----------------
export function WorkareaToolbar({ left, right, theme = true }: { left: (CmdDef | 'sep' | null | false)[]; right?: (CmdDef | 'sep' | null | false)[]; theme?: boolean }) {
  return <div className={cx('aw-layout-workareaCommandbar', theme && 'aw-theme-toolbar')}><div className="aw-toolbar-layout aw-toolbar-horizontal"><div className="aw-commandBars aw-commandBar-horizontal">
    <CmdBar className="aw-use-commandOverflow" cmds={left} />
    {right && <CmdBar className="aw-use-commandOverflow aw-second-barHorizontal" cmds={right} />}
  </div></div></div>
}
const LAST = ['objectSetViewModeGroup', 'Awp0SelectionGroupObjectSet', 'Awp0MoreGroupObjectSet']
export function SectionBar({ cmds }: { cmds: (CmdDef | 'sep' | null | false)[] }) {
  const list = cmds.filter((c): c is CmdDef => !!c && c !== 'sep').map(c => ({ ...c, anchor: !c.split }))
  const main = list.filter(c => !LAST.includes(c.id)); const last = LAST.map(id => list.find(c => c.id === id)).filter(Boolean) as CmdDef[]
  return <div className="aw-toolbar-layout aw-layout-workareaCommandbar aw-toolbar-horizontal"><div className="aw-commandBars aw-commandBar-horizontal"><div className="aw-commandBars" />
    <CmdBar className="aw-use-commandOverflow aw-second-barHorizontal" wrapCls="aw-reverse-overflow-second" cmds={main} last={last.length ? last : undefined} /></div></div>
}

// ---------------- xrt layout pieces ----------------
export function XrtColumn({ flex, width, children }: { flex: number; width: string; children: ReactNode }) {
  return <div className="aw-layout-column aw-layout-flexbox aw-xrt-columnContentPanel aw-xrt-columnContentAlignment sw-section-alignLabelsDefault" style={{ flex: `${flex} ${flex} auto`, width }}>{children}</div>
}
export function XrtSection({ title, children, cmds, count, open: open0 = true, className = '', style }: { title: string; children?: ReactNode; cmds?: (CmdDef | 'sep' | null | false)[]; count?: number; open?: boolean; className?: string; style?: CSSProperties }) {
  const [open, setOpen] = useState(open0)
  const t = title + (count !== undefined ? ` (${count})` : '')
  return <details open={open} className={cx('sw-section aw-panelSection flex-shrink align-self-stretch afx-content-background sw-main aw-xrt-panelSection sw-section-alignLabelsDefault', className)} style={style}>
    <summary className="sw-column sw-panel-summary aw-layout-collapsiblePanelSectionTitle collapsible" role="button" tabIndex={0} onClick={e => { e.preventDefault(); if (!(e.target as HTMLElement).closest('.sw-panel-bar')) setOpen(!open) }}>
      <div className="sw-row sw-sectionTitleContainer"><div className="sw-column sw-sectionTitle" title={t}>{t}</div>
        {cmds && <div className="sw-column flex-auto align-right sw-panel-bar"><SectionBar cmds={cmds} /></div>}</div>
    </summary>
    <div className="sw-section sw-section-content sw-column" style={{ display: 'flex' }}>{children}</div>
  </details>
}
export function PropColumns({ cols }: { cols: ([string, ReactNode, (() => void)?] | 'break')[][] }) {
  return <>{cols.map((c, i) => <div key={i} className="aw-layout-column aw-layout-flexbox aw-xrt-columnContentPanel aw-xrt-columnContentAlignment sw-section-alignLabelsDefault" style={{ flex: '6 6 auto', width: (100 / cols.length) + '%' }}>
    {c.map((p, j) => p === 'break' ? <div key={j} className="sw-sectionBreak" /> : <Prop key={p[0]} name={p[0]} value={p[1]} link={!!p[2]} onLink={p[2]} />)}
  </div>)}</>
}
export function EmptySet({ text }: { text: string }) {
  return <div className="aw-xrt-objectsetEmpty"><div className="aw-emptyWorkarea"><div className="aw-emptyWorkarea-hint" title={text}>{text}</div></div></div>
}
export const objSetCmds = (o: { add?: () => void; upload?: () => void; replace?: boolean; alt?: boolean; select?: () => void; hasSel?: boolean; compare?: boolean; view?: string }): (CmdDef | 'sep' | null)[] => [
  o.compare ? { id: 'Awb0CompareStructures', icon: 'cmdCompare', label: 'Compare Structures', disabled: true } : null,
  o.add ? { id: 'Awp0ShowAddObject', icon: 'cmdAdd', label: o.alt ? 'Add Alternate' : 'Add', onClick: o.add } : null,
  o.upload ? { id: 'FileUpload', icon: 'cmdUpload', label: 'Upload', onClick: o.upload } : null,
  o.replace ? { id: 'Awp0ReplaceDataset', icon: 'cmdReplace', label: 'Replace File', disabled: !o.hasSel } : null,
  o.alt ? { id: 'Awp0RemoveAlternate', icon: 'cmdRemove', label: 'Remove', disabled: !o.hasSel } : null,
  { id: 'Awp0Cut', icon: 'cmdCut', label: 'Cut', hideTitle: true, disabled: !o.hasSel },
  { id: 'Awp0Copy', icon: 'cmdCopy', label: 'Copy', hideTitle: true, disabled: !o.hasSel },
  o.alt || o.compare ? null : { id: 'Awp0PasteSpecialObjectSetGroup', icon: 'cmdPaste', label: 'Paste', hideTitle: true, split: true, disabled: true },
  { id: 'Awp0MoreGroupObjectSet', icon: 'cmdMore', label: 'More Commands', hideTitle: true },
  { id: 'Awp0SelectionGroupObjectSet', icon: 'cmdCheckmark', label: 'Select', dropdown: true, onClick: o.select },
  { id: 'objectSetViewModeGroup', icon: o.view === 'list' ? 'cmdTileView' : 'cmdTableView', label: o.view === 'list' ? 'List' : 'Table', hideTitle: true, dropdown: true },
]

// ---------------- selection summary (Details panel) ----------------
export function SummaryHeader({ icon, title, props, cmds, lite, headerProps, onCollapse }: { icon?: string; title?: string; props?: string; cmds: (CmdDef | null)[]; lite?: boolean; headerProps?: [string, ReactNode, (() => void)?][]; onCollapse?: () => void }) {
  const sw = <CmdBar className="sw-switcher" cmds={[{ id: 'Awp0DisplayTogglesSummary', icon: 'cmdSummaryView16', label: 'Details', dropdown: true }]} />
  const tb = <div className="sw-toolbar-summaryHeaderWrapper sw-column align-right flex-grow">
    <div className="aw-toolbar-layout sw-summary-headerToolbar sw-margin-bottom aw-toolbar-horizontal"><div className="aw-commandBars aw-commandBar-horizontal">
      <CmdBar className="aw-use-commandOverflow" cmds={cmds.slice(0, -1)} />
      <CmdBar className="aw-use-commandOverflow aw-second-barHorizontal" cmds={cmds.slice(-1)} />
    </div></div>
    <button className="sw-button-iconContainer sw-aria-border align-self-right sw-summary-headerRibbon" aria-label="Collapse the Header" title="Collapse the Header" type="button" onClick={onCollapse}><Icon id="miscSmallChevronUp12" cls="sw-button-icon" /></button>
  </div>
  if (lite) return <div className="sw-row aw-selection-summary-header"><div className="sw-summary-header sw-summary-headerExpand"><div className="sw-summary-headerContent sw-lite-summaryHeader">
    {sw}
    <div className="sw-column flex-auto sw-summary-headerWrapper sw-margin-bottom align-self-center"><div className="sw-row aw-layout-headerProperties"><div className="sw-row"><div className="sw-overflow sw-wo-overflow" style={{ maxHeight: 20 }}>
      {(headerProps || []).map(([k, v, on]) => <Prop key={k} name={k} value={v} link={!!on} onLink={on} className="aw-layout-headerProperty" />)}
    </div></div></div></div>{tb}
  </div></div></div>
  return <div className="sw-row aw-selection-summary-header"><div className="sw-summary-header sw-summary-headerExpand"><div className="sw-summary-headerContent sw-summary-responsiveHeaderContent">
    {sw}
    <div className="sw-summary-headerBodyContent align-center">
      {icon && <TypeImg name={icon} cls="aw-base-icon aw-type-icon sw-column sw-margin-bottom sw-summary-headerIcon align-self-top" />}
      <div className="sw-column flex-auto sw-summary-headerWrapper sw-margin-bottom">
        <div className="flex-auto sw-summary-headerTitleContainer"><div className="sw-summary-headerTitle" title={title}>{title}</div></div>
        <div className="sw-row aw-layout-headerProperties"><div className="sw-row"><div className="sw-overflow sw-wo-overflow" style={{ maxHeight: 20 }}>
          {props ? <label className="sw-property sw-component aw-layout-headerProperty sw-hideLabelName sw-readOnly"><span className="sw-property-name" /><span className="sw-property-val" title={props}>{props}</span></label>
            : (headerProps || []).map(([k, v, on]) => <Prop key={k} name={k} value={v} link={!!on} onLink={on} className="aw-layout-headerProperty" />)}
        </div><div className="align-more-button" style={{ maxHeight: 20 }}>{headerProps && headerProps.length > 2 && <a className="aw-link sw-more-link">More...</a>}</div></div></div>
      </div>
    </div>
    {tb}
  </div></div></div>
}
export function XrtTabs({ tabs, active, onSelect, buttonType }: { tabs: string[]; active: string; onSelect: (t: string) => void; buttonType?: boolean }) {
  return <div className="aw-xrt-tabsContainer"><div className="sw-column sw-tabSet"><div className={cx('sw-row sw-tabBar', buttonType && 'sw-tab-buttonType')}>
    <div className="sw-tabContainer" role="tablist">{tabs.map(t => <div key={t} className="sw-tab"><a className={cx('sw-row sw-aria-border', t === active ? 'sw-tab-selected' : 'sw-tab-title')} role="tab" aria-label={t} aria-selected={t === active} tabIndex={0} {...{ name: t }} onClick={e => { e.preventDefault(); onSelect(t) }}><div className="tab-text sw-tab-truncateText">{t}</div></a></div>)}</div>
  </div></div></div>
}
export { Tabs }
