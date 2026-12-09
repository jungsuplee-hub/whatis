import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { typeDef, statusOpt, severityOpt, type EnumOpt, type User } from './model'
import { typeIcon, enumIcon, img, type EnumKind } from './assets'
import { useStore } from './store'

// ------------------------------------------------------------------ icons (16px line icons)
const P: Record<string, string> = {
  home: 'M2.5 7.5 8 3l5.5 4.5M4 6.5V13h3v-3.5h2V13h3V6.5',
  me: 'M8 8a2.7 2.7 0 1 0 0-5.4A2.7 2.7 0 0 0 8 8Zm-5 5.5c.6-2.6 2.6-4 5-4s4.4 1.4 5 4',
  doc: 'M4 1.8h5.2L12.5 5v9.2H4zM9 2v3.3h3.3M6 8h4.5M6 10.5h4.5',
  page: 'M2.5 2.5h11v11h-11zM2.5 5.5h11M5 8h3M5 10.5h6M10 8h1',
  items: 'M2.5 3.5h1.5M2.5 8h1.5M2.5 12.5h1.5M6 3.5h7.5M6 8h7.5M6 12.5h7.5',
  plan: 'M2.5 3.5h11v10h-11zM2.5 6.5h11M5.5 2v3M10.5 2v3M5 9h2M9 9h2M5 11.5h2',
  test: 'M6 2h4M6.8 2v4.2L3 12.6c-.4.7.1 1.4.8 1.4h8.4c.7 0 1.2-.7.8-1.4L9.2 6.2V2M4.8 9.6h6.4',
  collection: 'M3 5h10v8.5H3zM4.5 3h7M6 1.5h4',
  baseline: 'M3.5 14V2.5M3.5 3h8l-1.6 2.6 1.6 2.6h-8',
  build: 'M9.8 2.5a3 3 0 0 0-3.6 3.9L2.5 10.1a1.2 1.2 0 0 0 1.7 1.7l3.7-3.7a3 3 0 0 0 3.9-3.6l-1.9 1.9-1.6-.4-.4-1.6z',
  repo: 'M5 2.5v7.5M5 13.5a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2ZM11 6.5a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2ZM11 6.5c0 3-6 2-6 4',
  clock: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12ZM8 4.8V8l2.2 1.6',
  wiki: 'M2.5 3c2-.6 3.8-.4 5.5.8 1.7-1.2 3.5-1.4 5.5-.8v10c-2-.6-3.8-.4-5.5.8-1.7-1.2-3.5-1.4-5.5-.8zM8 3.8v10',
  variants: 'M8 2.5v3M4 8.5V7h8v1.5M8 5.5v1.5M2.5 8.5h3v3h-3zM6.5 8.5h3v3h-3zM10.5 8.5h3v3h-3z',
  admin: 'M8 10.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4ZM8 1.5l1.2 1.6 2-.3.6 1.9 1.8.9-.6 1.9.9 1.8-1.6 1.1v2l-2 .4-1 1.7L8 14.5l-1.7-1L4.4 13l-.4-2-1.6-1.1.9-1.8-.6-1.9 1.8-.9.6-1.9 2 .3z',
  search: 'M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm3.6-1.4L14 14',
  plus: 'M8 3v10M3 8h10', close: 'M4 4l8 8M12 4l-8 8', check: 'M3 8.5l3 3 7-7', x: 'M4.5 4.5l7 7M11.5 4.5l-7 7',
  right: 'M6 3.5 10.5 8 6 12.5', down: 'M3.5 6 8 10.5 12.5 6', left: 'M10 3.5 5.5 8l4.5 4.5', up: 'M3.5 10 8 5.5l4.5 4.5',
  more: 'M3.5 8h.01M8 8h.01M12.5 8h.01', edit: 'M10.5 2.8l2.7 2.7L6 12.7l-3.3.6.6-3.3z', trash: 'M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 9h5.8l.6-9',
  link: 'M6.8 9.2a2.6 2.6 0 0 0 3.7 0l2-2a2.6 2.6 0 0 0-3.7-3.7l-.9.9M9.2 6.8a2.6 2.6 0 0 0-3.7 0l-2 2a2.6 2.6 0 0 0 3.7 3.7l.9-.9',
  comment: 'M2.5 3h11v7.5H7L4 13v-2.5H2.5z', attach: 'M12 7.5 7.4 12.1a3 3 0 0 1-4.2-4.2l5-5a2 2 0 0 1 2.8 2.8L6 10.7a1 1 0 0 1-1.4-1.4L9 4.9',
  eye: 'M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8ZM8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', save: 'M3 2.5h8.2l2.3 2.3v8.7H3zM5 2.5v3.5h5V2.5M5 13.5v-4h6v4',
  filter: 'M2.5 3h11l-4.3 5v4.5l-2.4 1V8z', columns: 'M2.5 2.5h11v11h-11zM6.2 2.5v11M9.8 2.5v11', download: 'M8 2v8.5M4.5 7 8 10.5 11.5 7M2.5 13.5h11',
  upload: 'M8 11V2.5M4.5 6 8 2.5 11.5 6M2.5 13.5h11', refresh: 'M13 8a5 5 0 1 1-1.5-3.5M13 2.5v3h-3', history: 'M2.8 8A5.2 5.2 0 1 0 4.3 4.3M2.5 2.5v2.5H5M8 5v3.3l2 1.4',
  compare: 'M5 2.5v11M11 2.5v11M2.5 5H5M11 11h2.5M7.5 6.5h-2M8.5 9.5h2', branch: 'M5 2.5v11M11 5.5v1c0 2-6 1.5-6 4M5 13.5a1.4 1.4 0 1 0 0-2.8M11 5.5a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8Z',
  ai: 'M8 1.8l1.3 3.6L13 6.8l-3.7 1.3L8 11.8 6.7 8.1 3 6.8l3.7-1.4zM12.5 10.5l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z',
  sign: 'M2.5 13.5c2-3 3.5-4.5 4.5-4.5 1.3 0-.8 3.2.7 3.2.9 0 1.6-1.4 2.6-1.4.6 0 .7.9 1.3.9.4 0 .9-.3 1.4-.7M10 2.5l2.5 2.5-4.5 4.5-2.7.2.2-2.7z',
  lock: 'M4 7h8v6.5H4zM5.5 7V5a2.5 2.5 0 0 1 5 0v2', warn: 'M8 2.2 14.3 13.5H1.7zM8 6.5v3.3M8 11.6v.1', info: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12ZM8 7.2V11M8 5v.1',
  play: 'M5 3l8 5-8 5z', table: 'M2.5 3h11v10h-11zM2.5 6h11M2.5 9.5h11M6.5 6v7', tree: 'M2.5 3h4M5 3v9.5M5 7h3.5M5 12.5h3.5M10 5.5h3.5v3H10zM10 11h3.5v3H10z',
  matrix: 'M2.5 2.5h11v11h-11zM2.5 6.2h11M2.5 9.8h11M6.2 2.5v11M9.8 2.5v11', board: 'M2.5 2.5h3v11h-3zM6.5 2.5h3v7h-3zM10.5 2.5h3v9h-3z',
  chart: 'M2.5 13.5h11M4 11V7.5M7 11V4M10 11V8.5M13 11V5.5', undo: 'M5.5 3 2.5 6l3 3M2.5 6h7a4 4 0 0 1 0 8H7', redo: 'M10.5 3l3 3-3 3M13.5 6h-7a4 4 0 0 0 0 8H9',
  bold: 'M4.5 2.8h4.2a2.5 2.5 0 0 1 0 5H4.5zM4.5 7.8h5a2.7 2.7 0 0 1 0 5.4h-5z', italic: 'M7 2.8h5M4 13.2h5M9.5 2.8 6.5 13.2', underline: 'M4.5 2.5v5a3.5 3.5 0 0 0 7 0v-5M3.5 14h9',
  ul: 'M6 4h7.5M6 8h7.5M6 12h7.5M2.8 4h.01M2.8 8h.01M2.8 12h.01', ol: 'M6 4h7.5M6 8h7.5M6 12h7.5M2.5 3l1-.5V6M2.4 9.5h1.8L2.4 12h1.8', image: 'M2.5 3h11v10h-11zM2.5 11l3.5-3.5 2.5 2.5 2-2 3 3M10.5 6.2h.01',
  diagram: 'M2.5 2.5h4v3h-4zM9.5 10.5h4v3h-4zM9.5 2.5h4v3h-4zM4.5 5.5v4h5M11.5 5.5v5', formula: 'M12 3H4.5l4 5-4 5H12', heading: 'M3.5 3v10M10.5 3v10M3.5 8h7M13 6.5V13',
  external: 'M9 2.5h4.5V7M13.5 2.5 7.5 8.5M11.5 9.5v4h-9v-9h4', copy: 'M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3', max: 'M9.5 2.5h4v4M13.5 2.5 9 7M6.5 13.5h-4v-4M2.5 13.5 7 9',
  sidebar: 'M2.5 2.5h11v11h-11zM10 2.5v11', bell: 'M4 11V7.5a4 4 0 0 1 8 0V11l1.3 1.5H2.7zM6.5 14h3', help: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12ZM6.2 6.2A1.9 1.9 0 0 1 9.9 7c0 1.3-1.9 1.4-1.9 2.6M8 11.5v.1',
  logout: 'M6 2.5H2.5v11H6M10 5l3 3-3 3M13 8H6', collapse: 'M8.5 3.5 4 8l4.5 4.5M13 3.5 8.5 8l4.5 4.5', expand: 'M7.5 3.5 12 8l-4.5 4.5M3 3.5 7.5 8 3 12.5',
  folder: 'M2 4.2h4.5l1.3 1.5H14v7.8H2z', flag: 'M3.5 14V2.5M3.5 3c3-1.5 5 1.5 9 0v6c-4 1.5-6-1.5-9 0', shield: 'M8 1.8l5 2v4c0 3.2-2.2 5.3-5 6.4-2.8-1.1-5-3.2-5-6.4v-4z',
  users: 'M6 7.5a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6ZM1.8 13c.5-2.3 2.1-3.5 4.2-3.5s3.7 1.2 4.2 3.5M10.5 3a2.2 2.2 0 0 1 0 4.3M12 9.7c1 .5 1.8 1.6 2.1 3.3',
  key: 'M10 9.5a3.5 3.5 0 1 0-3.4-2.7L2.5 11v2.5H5v-1.5h1.5v-1.5H8l.7-.7c.4.2.8.2 1.3.2ZM11 5h.01', plug: 'M5.5 2v3.5M10.5 2v3.5M4 5.5h8V8a4 4 0 0 1-8 0zM8 12v2.5',
  robot: 'M3.5 5.5h9v7.5h-9zM8 2.5v3M6 9h.01M10 9h.01M1.5 8.5v2M14.5 8.5v2M6.5 11.3h3', send: 'M2.5 8 13.5 2.5 10 13.5 7.5 9zM7.5 9l6-6.5',
  thumb: 'M5 7v6.5H2.5V7zM5 7l2.5-5c1.2 0 1.9.8 1.6 2L8.6 6h3.6c.9 0 1.5.8 1.3 1.6l-1.1 4.6c-.2.8-.9 1.3-1.6 1.3H5', sort: 'M5 2.5v11M2.5 11 5 13.5 7.5 11M11 13.5v-11M8.5 5 11 2.5 13.5 5',
  drag: 'M6 3.5h.01M10 3.5h.01M6 8h.01M10 8h.01M6 12.5h.01M10 12.5h.01', star: 'M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3l-3.7 2 .8-4.1L2 6.3l4.2-.5z',
  cpu: 'M4.5 4.5h7v7h-7zM6.5 6.5h3v3h-3zM6 2v2.5M10 2v2.5M6 11.5V14M10 11.5V14M2 6h2.5M2 10h2.5M11.5 6H14M11.5 10H14', globe: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12ZM2 8h12M8 2c-2 2.2-2 9.8 0 12M8 2c2 2.2 2 9.8 0 12',
  grip: 'M5 5h6M5 8h6M5 11h6', minus: 'M3 8h10', pin: 'M6 2.5h4l-.6 4 2.1 2H4.5l2.1-2zM8 8.5v5', calendar: 'M2.5 3.5h11v10h-11zM2.5 6.5h11M5.5 2v3M10.5 2v3',
  zap: 'M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z', mail: 'M2 3.5h12v9H2zM2 4l6 4.5L14 4', target: 'M8 14A6 6 0 1 0 8 2a6 6 0 0 0 0 12ZM8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0-2.5h.01',
}
export function I({ n, s = 16, className, style }: { n: string; s?: number; className?: string; style?: CSSProperties }) {
  return <svg className={'pd-i ' + (className || '')} style={style} width={s} height={s} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.35} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[n] || P.info} /></svg>
}

export function TypeIcon({ t, s = 16 }: { t: string; s?: number }) {
  const d = typeDef(t)
  return <img className="pd-type" src={typeIcon(t)} width={s} height={s} alt={d.name} title={d.name} />
}
export function Dot({ c, s = 9 }: { c: string; s?: number }) { return <span className="pd-dot" style={{ background: c, width: s, height: s }} /> }
export function EnumLabel({ o, bold, kind }: { o: EnumOpt; bold?: boolean; kind?: EnumKind }) { const ic = kind ? enumIcon(o.id, kind) : ''; return <span className="pd-enum">{ic ? <img className="pd-enum-ic" src={ic} alt="" /> : <Dot c={o.color} />}{bold ? <b>{o.name}</b> : o.name}</span> }
export function Status({ type, s }: { type: string; s: string }) { return <EnumLabel o={statusOpt(type, s)} kind="status" /> }
export function Severity({ type, s }: { type: string; s: string }) { const o = severityOpt(type, s); const ic = enumIcon(o.id, type === 'risk' ? 'risk' : 'severity'); return <span className="pd-sev">{ic ? <img className="pd-enum-ic" src={ic} alt="" /> : <Dot c={o.color} />}{o.name}</span> }

export function Avatar({ u, s = 22 }: { u?: User; s?: number }) {
  if (!u) return null
  const ini = u.name.split(' ').map(x => x[0]).join('').slice(0, 2)
  return <span className="pd-avatar" title={u.name + (u.role ? ' – ' + u.role : '')} style={{ background: u.color, width: s, height: s, fontSize: s * 0.42 }}>{ini}</span>
}
export function UserTag({ id, avatar = true }: { id?: string; avatar?: boolean }) {
  const { user } = useStore()
  if (!id) return <span className="pd-muted">Unassigned</span>
  const u = user(id)
  return <span className="pd-usertag">{avatar && <Avatar u={u} s={18} />}{u.name}</span>
}

export function Btn({ children, kind = 'secondary', icon, onClick, disabled, title, className, small, type = 'button' }: { children?: ReactNode; kind?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'tool'; icon?: string; onClick?: () => void; disabled?: boolean; title?: string; className?: string; small?: boolean; type?: 'button' | 'submit' }) {
  return <button type={type} className={`pd-btn pd-btn-${kind}${small ? ' pd-btn-sm' : ''}${children ? '' : ' pd-btn-icononly'} ${className || ''}`} onClick={onClick} disabled={disabled} title={title} aria-label={title}>{icon && <I n={icon} />}{children}</button>
}

/** Dropdown menu anchored to a trigger button. */
export interface MenuItem { label: string; icon?: string | ReactNode; onClick?: () => void; disabled?: boolean; sep?: boolean; hint?: string; danger?: boolean; checked?: boolean; header?: boolean }
export function Menu({ trigger, items, align = 'left', className, width }: { trigger: (open: boolean, toggle: () => void) => ReactNode; items: MenuItem[] | (() => MenuItem[]); align?: 'left' | 'right'; className?: string; width?: number }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [open])
  const list = typeof items === 'function' ? (open ? items() : []) : items
  return <div className={'pd-menuwrap ' + (className || '')} ref={ref}>
    {trigger(open, () => setOpen(o => !o))}
    {open && <div className={'pd-menu pd-menu-' + align} style={width ? { minWidth: width } : undefined} role="menu">
      {list.map((m, i) => m.sep ? <div key={i} className="pd-menu-sep" /> : m.header ? <div key={i} className="pd-menu-header">{m.label}</div> :
        <button key={i} type="button" role="menuitem" className={'pd-menu-item' + (m.danger ? ' danger' : '')} disabled={m.disabled} onClick={() => { setOpen(false); m.onClick?.() }}>
          <span className="pd-menu-ic">{m.checked ? <I n="check" /> : typeof m.icon === 'string' ? <I n={m.icon} /> : m.icon}</span><span className="pd-menu-label">{m.label}</span>{m.hint && <span className="pd-menu-hint">{m.hint}</span>}
        </button>)}
    </div>}
  </div>
}

export function Dialog({ title, children, onClose, footer, width = 560, icon }: { title: string; children: ReactNode; onClose: () => void; footer?: ReactNode; width?: number; icon?: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [onClose])
  return <div className="pd-glass" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="pd-dialog" style={{ width }} role="dialog" aria-modal="true" aria-label={title}>
      <div className="pd-dialog-cap">{icon && <I n={icon} s={18} />}<span>{title}</span><button type="button" className="pd-dialog-help" title={'Help: ' + title} aria-label="Help">?</button><button type="button" className="pd-dialog-x" onClick={onClose} aria-label="Close"><I n="close" s={18} /></button></div>
      <div className="pd-dialog-body">{children}</div>
      {footer && <div className="pd-dialog-foot">{footer}</div>}
    </div>
  </div>
}

export function SidePanel({ title, icon, iconImg, children, actions, onClose, className }: { title: ReactNode; icon?: string; iconImg?: string; children: ReactNode; actions?: ReactNode; onClose?: () => void; className?: string }) {
  return <aside className={'pd-sidepanel ' + (className || '')}>
    <div className="pd-sidepanel-head">{iconImg ? <img className="pd-sp-big" src={iconImg} alt="" /> : icon && <I n={icon} s={18} />}<div className="pd-sidepanel-title">{title}</div><div className="pd-sidepanel-actions">{actions}{onClose && <button type="button" className="pd-sp-btn" onClick={onClose} aria-label="Close panel"><I n="close" /></button>}</div></div>
    <div className="pd-sidepanel-body">{children}</div>
  </aside>
}

export function Tabs<T extends string>({ tabs, value, onChange, small }: { tabs: { id: T; label: string; icon?: string; count?: number }[]; value: T; onChange: (t: T) => void; small?: boolean }) {
  return <div className={'pd-tabs' + (small ? ' small' : '')} role="tablist">{tabs.map(t => <button key={t.id} type="button" role="tab" aria-selected={value === t.id} className={value === t.id ? 'on' : ''} onClick={() => onChange(t.id)}>{t.icon && <I n={t.icon} />}{t.label}{t.count !== undefined && <span className="pd-count">{t.count}</span>}</button>)}</div>
}

const SECTION_ICON: Record<string, string> = {
  Description: 'ria/images/fields/description.png', 'Linked Work Items': 'ria/images/fields/linkedWorkItems.png', Comments: 'ria/images/fields/comments.png',
  Approvals: 'ria/images/fields/approvals.png', Hyperlinks: 'ria/images/fields/hyperlinks.png', 'Linked Revisions & Merge Requests': 'ria/images/fields/linkedRevision.png',
  'Work Records': 'ria/images/fields/workRecords.png', 'Test Records': 'ria/images/sidebars/testruns.png', Attachments: 'ria/images/sidebars/documents.png', 'Test Steps': 'ria/images/details/table.gif',
}
export function Section({ title, children, right, open: initial = true, count }: { title: string; children: ReactNode; right?: ReactNode; open?: boolean; count?: number }) {
  const [open, setOpen] = useState(initial)
  const ic = SECTION_ICON[title]
  return <section className={'pd-section' + (open ? '' : ' closed')}>
    <div className="pd-section-head"><button type="button" onClick={() => setOpen(o => !o)} className="pd-section-toggle"><I n={open ? 'down' : 'right'} s={14} />{ic && <img className="pd-sec-ic" src={img(ic)} alt="" />}{title}{count !== undefined && <span className="pd-count">{count}</span>}</button><div className="pd-section-right">{right}</div></div>
    {open && <div className="pd-section-body">{children}</div>}
  </section>
}

export function Progress({ parts, height = 8, title }: { parts: { v: number; c: string; label?: string }[]; height?: number; title?: string }) {
  const total = parts.reduce((a, b) => a + b.v, 0) || 1
  return <div className="pd-progress" style={{ height }} title={title || parts.map(p => `${p.label || ''} ${p.v}`).join(' · ')}>{parts.map((p, i) => p.v > 0 && <span key={i} style={{ width: (p.v / total) * 100 + '%', background: p.c }} />)}</div>
}

export function Donut({ data, size = 132, label, sub }: { data: { v: number; c: string; label: string }[]; size?: number; label?: string; sub?: string }) {
  const total = data.reduce((a, b) => a + b.v, 0)
  const r = size / 2 - 10, C2 = 2 * Math.PI * r
  let off = 0
  return <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="pd-donut" role="img" aria-label={label}>
    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eceef0" strokeWidth={16} />
    {total > 0 && data.map((d, i) => { const len = (d.v / total) * C2; const el = <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={d.c} strokeWidth={16} strokeDasharray={`${len} ${C2 - len}`} strokeDashoffset={-off} transform={`rotate(-90 ${size / 2} ${size / 2})`}><title>{d.label}: {d.v}</title></circle>; off += len; return el })}
    {label && <text x="50%" y="48%" textAnchor="middle" className="pd-donut-l">{label}</text>}
    {sub && <text x="50%" y="62%" textAnchor="middle" className="pd-donut-s">{sub}</text>}
  </svg>
}
export function Legend({ data }: { data: { v: number; c: string; label: string }[] }) {
  return <ul className="pd-legend">{data.map(d => <li key={d.label}><Dot c={d.c} />{d.label}<b>{d.v}</b></li>)}</ul>
}
export function HBars({ data, onClick }: { data: { v: number; c: string; label: string; key?: string }[]; onClick?: (k: string) => void }) {
  const max = Math.max(1, ...data.map(d => d.v))
  return <div className="pd-hbars">{data.map(d => <button type="button" key={d.label} className="pd-hbar" onClick={() => onClick?.(d.key || d.label)}><span className="pd-hbar-l">{d.label}</span><span className="pd-hbar-t"><span style={{ width: (d.v / max) * 100 + '%', background: d.c }} /></span><b>{d.v}</b></button>)}</div>
}

export function Empty({ icon = 'info', title, children }: { icon?: string; title: string; children?: ReactNode }) {
  return <div className="pd-empty"><I n={icon} s={28} /><b>{title}</b>{children && <div>{children}</div>}</div>
}
export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean }) {
  return <label className={'pd-toggle' + (on ? ' on' : '') + (disabled ? ' disabled' : '')}><input type="checkbox" checked={on} disabled={disabled} onChange={e => onChange(e.target.checked)} /><span className="pd-toggle-track"><span /></span>{label && <span>{label}</span>}</label>
}

/** Minimal rich text editor (contentEditable) used for descriptions and comments. */
export function RichText({ html, onChange, placeholder, autoFocus, minHeight = 70, readOnly }: { html: string; onChange: (h: string) => void; placeholder?: string; autoFocus?: boolean; minHeight?: number; readOnly?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (ref.current && ref.current.innerHTML !== html) ref.current.innerHTML = html }, [html])
  useEffect(() => { if (autoFocus) ref.current?.focus() }, [autoFocus])
  const cmd = (c: string) => { document.execCommand(c); ref.current?.focus(); onChange(ref.current?.innerHTML || '') }
  return <div className={'pd-rte' + (readOnly ? ' ro' : '')}>
    {!readOnly && <div className="pd-rte-bar">
      <button type="button" onMouseDown={e => { e.preventDefault(); cmd('bold') }} title="Bold"><I n="bold" /></button>
      <button type="button" onMouseDown={e => { e.preventDefault(); cmd('italic') }} title="Italic"><I n="italic" /></button>
      <button type="button" onMouseDown={e => { e.preventDefault(); cmd('underline') }} title="Underline"><I n="underline" /></button>
      <button type="button" onMouseDown={e => { e.preventDefault(); cmd('insertUnorderedList') }} title="Bulleted list"><I n="ul" /></button>
      <button type="button" onMouseDown={e => { e.preventDefault(); cmd('insertOrderedList') }} title="Numbered list"><I n="ol" /></button>
    </div>}
    <div ref={ref} className="pd-rte-body" contentEditable={!readOnly} suppressContentEditableWarning data-placeholder={placeholder} style={{ minHeight }} onInput={e => onChange((e.target as HTMLDivElement).innerHTML)} />
  </div>
}

export function SearchInput({ value, onChange, placeholder, autoFocus, onEnter }: { value: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean; onEnter?: () => void }) {
  return <div className="pd-search"><I n="search" /><input value={value} autoFocus={autoFocus} placeholder={placeholder} onChange={e => onChange(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') onEnter?.() }} />{value && <button type="button" onClick={() => onChange('')} aria-label="Clear"><I n="close" s={12} /></button>}</div>
}

export function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return <div className={'pd-field' + (wide ? ' wide' : '')}><label>{label}</label><div className="pd-field-v">{children}</div></div>
}

export function download(name: string, content: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

export function relTime(iso: string) {
  const d = new Date(iso).getTime(), now = Date.now(), m = Math.round((now - d) / 60000)
  if (isNaN(d)) return ''
  if (m < 1) return 'just now'
  if (m < 60) return m + ' min ago'
  const h = Math.round(m / 60)
  if (h < 24) return h + ' h ago'
  const dd = Math.round(h / 24)
  if (dd < 30) return dd + (dd === 1 ? ' day ago' : ' days ago')
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/** Polarion toolbar button: 16px icon + bold grey label, optional drop-down arrow (as in Polarion 2612 toolbars). */
export function PTool({ icon, label, onClick, disabled, title, arrow, on, plus, className }: { icon?: string; label?: string; onClick?: () => void; disabled?: boolean; title?: string; arrow?: boolean; on?: boolean; plus?: boolean; className?: string }) {
  return <button type="button" className={'pd-tb' + (label ? '' : ' icon') + (on ? ' on' : '') + (className ? ' ' + className : '')} onClick={onClick} disabled={disabled} title={title || label} aria-label={title || label}>
    {icon && <span className="pd-tb-ic"><img src={icon} alt="" />{plus && <i className="pd-tb-plus" />}</span>}{label && <span className="pd-tb-l">{label}</span>}{arrow && <i className="pd-tb-arr" />}
  </button>
}
export const PSep = () => <span className="pd-tb-sep" />

// Toolbar used by the Polarion 2612 list views (Test Runs, Plans, Baselines, Collections …):
// [New] [query box ▾] [🔍] N found ………… [extra] [⟳▾]
export function ListBar({ newIcon, newLabel = 'New', onNew, canNew = true, q, setQ, count, right, onRefresh }: { newIcon: string; newLabel?: string; onNew?: () => void; canNew?: boolean; q: string; setQ: (s: string) => void; count: number; right?: ReactNode; onRefresh?: () => void }) {
  const st = useStore()
  return <div className="pd-tbar pd-list-tbar">
    {onNew && <PTool icon={newIcon} plus label={newLabel} disabled={!canNew} onClick={onNew} className="pd-tb-inv" />}
    <div className="pd-qbox pd-lq">
      <button type="button" className="pd-qbox-add" title="Add criterion" onClick={() => (document.getElementById('pd-lq-in') as HTMLInputElement | null)?.focus()}><img src={img('ria/images/bubble_panel/addBubble.png')} alt="Add criterion" /></button>
      <input id="pd-lq-in" className="pd-qbox-text" value={q} onChange={e => setQ(e.target.value)} aria-label="Query" />
      <span className="pd-lq-arr" />
    </div>
    <button type="button" className="pd-qbox-go" title="Search"><img src={img('ria/images/searchButtonIcon.png')} alt="Search" /></button>
    <div className="pd-found"><span>{count} found</span></div>
    <span className="pd-flex" />
    {right}
    <PTool icon={img('ria/images/actions/refreshBtn.png')} arrow title="Refresh" onClick={onRefresh || (() => st.toast('Refreshed', 'info'))} />
  </div>
}

// Rich-text editor with the 2612 field-editor toolbar (undo/redo, B I U S, x² x₂, colours, font, size,
// clear formatting, lists, indent, alignment, image, table).
export function PolarionRte({ html, onChange, minHeight = 160, small }: { html: string; onChange: (h: string) => void; minHeight?: number; small?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (ref.current && ref.current.innerHTML !== html) ref.current.innerHTML = html }, [html])
  const x = (c: string, v?: string) => { ref.current?.focus(); document.execCommand(c, false, v); if (ref.current) onChange(ref.current.innerHTML) }
  const D = (f: string) => img('ria/images/dle/' + f)
  const b = (f: string, c: string, t: string, v?: string) => <button type="button" className="pd-rte-b" title={t} onMouseDown={e => { e.preventDefault(); x(c, v) }}><img src={D(f)} alt={t} /></button>
  return <div className="pd-rte">
    <div className="pd-rte-tb">
      {!small && <>{b('undo.png', 'undo', 'Undo')}{b('redo.png', 'redo', 'Redo')}<span className="pd-rte-s" /></>}
      {b('bold.png', 'bold', 'Bold')}{b('italic.png', 'italic', 'Italic')}
      {!small && <>{b('underline.png', 'underline', 'Underline')}{b('strike.png', 'strikeThrough', 'Strikethrough')}{b('superscript.png', 'superscript', 'Superscript')}{b('subscript.png', 'subscript', 'Subscript')}{b('font_color.png', 'foreColor', 'Font color', '#d80000')}{b('font_background_color.png', 'hiliteColor', 'Background color', '#fff59d')}</>}
      <span className="pd-rte-s" />
      <select className="pd-rte-sel" defaultValue="Segoe UI" aria-label="Font" onChange={e => x('fontName', e.target.value)}>{['Segoe UI', 'Arial', 'Courier New', 'Georgia', 'Times New Roman'].map(f => <option key={f}>{f}</option>)}</select>
      <select className="pd-rte-sel sz" defaultValue="10" aria-label="Font size" onChange={e => x('fontSize', String(Math.max(1, Math.min(7, Math.round(Number(e.target.value) / 4)))))}>{['8', '9', '10', '11', '12', '14', '16', '18', '24'].map(f => <option key={f}>{f}</option>)}</select>
      <span className="pd-rte-s" />
      {b('remove_formatting.png', 'removeFormat', 'Clear formatting')}
      <span className="pd-rte-s" />
      {b('ordered_list.png', 'insertOrderedList', 'Numbered list')}{b('unordered_list.png', 'insertUnorderedList', 'Bulleted list')}
      {!small && <>{b('outdent.png', 'outdent', 'Decrease indent')}{b('indent.png', 'indent', 'Increase indent')}<span className="pd-rte-s" />{b('align_left.png', 'justifyLeft', 'Align left')}{b('align_center.png', 'justifyCenter', 'Align center')}{b('align_right.png', 'justifyRight', 'Align right')}<span className="pd-rte-s" />{b('image.png', 'insertImage', 'Insert image', 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="60"><rect width="120" height="60" fill="%23e9eef3" stroke="%238aa"/></svg>')}{b('table.png', 'insertHTML', 'Insert table', '<table border="1" style="border-collapse:collapse"><tr><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td></tr></table>')}</>}
    </div>
    <div ref={ref} className="pd-rte-ed" contentEditable suppressContentEditableWarning style={{ minHeight }} onInput={e => onChange((e.target as HTMLDivElement).innerHTML)} />
  </div>
}
