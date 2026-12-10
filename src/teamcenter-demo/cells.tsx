import type { ReactNode } from 'react'
import { Icon, TypeImg, cx, type CmdDef, Cmd } from './ui'
import { ME, objStr, typeIcon, typeLabel, type TcObj } from './store'
import { fmtDate } from './ui'

// Cell properties shown in AW list cells (awp0CellProperties)
export function cellProps(o: TcObj): { sub?: string; props: [string, string][] } {
  if (o.cls === 'ItemRevision' || o.cls === 'ChangeRevision') return { sub: o.id, props: [['Revision', o.rev || '']] }
  if (o.cls === 'Item' || o.cls === 'Change') return { sub: o.id, props: [] }
  if (o.cls === 'Folder' && o.folderKind && o.folderKind !== 'normal') return { props: [] }
  if (o.cls === 'Dataset') return { sub: typeLabel(o.type), props: [['Owner', o.owner || ME], ['Date Modified', fmtDate(o.modified || 0)]] }
  return { props: [['Owner', o.owner || ME], ['Date Modified', fmtDate(o.modified || 0)]] }
}
export const cellTitle = (o: TcObj) => o.cls === 'Folder' || o.cls === 'Dataset' || o.cls === 'ItemRevision' || o.cls === 'ChangeRevision' ? o.name : objStr(o)

export function DefaultCell({ o, title, sub, props, icon }: { o?: TcObj; title?: string; sub?: string; props?: [string, string][]; icon?: string }) {
  const cp = o ? cellProps(o) : { props: [] as [string, string][] }
  const t = title ?? (o ? cellTitle(o) : ''); const sb = sub ?? cp.sub; const pr = props ?? cp.props
  return <div className="aw-default-cell sw-row">
    <div className="sw-cell-image"><TypeImg name={icon || typeIcon(o)} cls="aw-base-icon aw-type-icon" /></div>
    <div className="sw-column justify-center">
      <div className="aw-widgets-cellListCellTitleBlock"><div className="aw-base-normal"><span className="aw-widgets-cellListCellTitle" title={t}>{t}</span></div>{sb && <label className="sw-cell-valName" title={sb}>{sb}</label>}</div>
      {pr.map(([k, v]) => <div key={k} className="sw-defaultCell-properties"><label className="sw-property-name">{k}:</label><label className="aw-widgets-propertyValue" title={v}>{v}</label></div>)}
    </div>
  </div>
}

export function ImageCell({ o }: { o: TcObj }) {
  const cp = cellProps(o); const t = cellTitle(o)
  return <div className="sw-imagecell-container">
    <div className="sw-imagecell-header"><div className="sw-cell-image"><TypeImg name={typeIcon(o)} cls="aw-base-icon aw-type-icon" /></div><div className="aw-widgets-cellListCellTitleBlock"><div className="aw-base-normal"><span className="aw-widgets-cellListCellTitle" title={t}>{t}</span></div></div></div>
    <div className="sw-imagecell-thumbnailContainer"><div className="sw-imagecell-typeIcon"><TypeImg name={typeIcon(o)} cls="aw-base-icon aw-type-icon" /></div></div>
    <div className="sw-default-cell"><div className="sw-default-properties">
      <div className="aw-widgets-cellListCellTitleBlock">{cp.sub && <label className="sw-cell-valName" title={cp.sub}>{cp.sub}</label>}</div>
      {cp.props.map(([k, v]) => <div key={k} className="sw-defaultCell-properties"><label className="sw-property-name">{k}:</label><label className="aw-widgets-propertyValue" title={v}>{v}</label></div>)}
    </div></div>
  </div>
}

// <ul class="aw-widgets-cellListWidget"> with selectable <li> cells
export function CellList<T>({ items, keyOf, render, selected, onSelect, onOpen, cellCmds, className = '', label = 'list' }: { items: T[]; keyOf: (t: T) => string; render: (t: T) => ReactNode; selected?: string[]; onSelect?: (k: string, e: React.MouseEvent) => void; onOpen?: (k: string) => void; cellCmds?: (t: T) => CmdDef[] | null; className?: string; label?: string }) {
  return <ul className={cx('aw-widgets-cellListWidget sw-column flex-shrink', className)} role="listbox" aria-label={label} tabIndex={0}>
    {items.map((t, i) => { const k = keyOf(t); const sel = !!selected?.includes(k); const cmds = cellCmds?.(t)
      return <li key={k} className={cx('sw-aria-border aw-widgets-cellListItem aw-widgets-cellTop', sel && 'aw-widgets-cellListItemSelected aw-state-selected')} role="option" aria-selected={sel} tabIndex={i === 0 ? 0 : -1}
        onClick={e => onSelect?.(k, e)} onDoubleClick={() => onOpen?.(k)}>
        <div className="sw-row aw-widgets-cellListItemContainer aw-widgets-droptable">{render(t)}
          <div className="aw-widgets-cellListCellCommands" tabIndex={-1}>{sel && cmds && cmds.map(c => <Cmd key={c.id} c={c} />)}</div></div>
      </li> })}
  </ul>
}

export function EmptyWorkarea({ icon, title, hint }: { icon: string; title: string; hint?: string }) {
  return <div className="aw-emptyWorkarea"><Icon id={icon} cls="sw-image-icon" /><div className="aw-emptyWorkarea-title">{title}</div>{hint && <div className="aw-emptyWorkarea-hint" title={hint}>{hint}</div>}</div>
}
