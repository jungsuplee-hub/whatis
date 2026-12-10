import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ICONS } from './aw/icons'
import { IMAGES } from './aw/images'

// ---------- small helpers that emit the same DOM/class structure as Active Workspace 2606 ----------
export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')
const attr = (o: Record<string, string | undefined>) => o as Record<string, string>

export function Icon({ id, cls = '', style }: { id: string; cls?: string; style?: CSSProperties }) {
  return <span className={cx('aw-icon', cls)} {...attr({ iconid: id })} style={style} dangerouslySetInnerHTML={{ __html: ICONS[id] || ICONS[id.replace(/\d+$/, '')] || ICONS[id + '16'] || '' }} />
}

const svgUrl = (s: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)
export const imgSrc = (name: string) => { const s = IMAGES[name] || IMAGES[name.replace(/^assets\/image\//, '')]; return s ? svgUrl(s) : '' }
export function TypeImg({ name, cls = 'aw-base-icon', alt = '' }: { name: string; cls?: string; alt?: string }) {
  return <img className={cls} src={imgSrc(name)} alt={alt} />
}

export type CmdDef = { id: string; icon: string; label: string; onClick?: (e: React.MouseEvent<HTMLElement>) => void; disabled?: boolean; selected?: boolean; dropdown?: boolean; split?: boolean; title?: string; hideTitle?: boolean; group?: boolean; anchor?: boolean }

// <div class="aw-command"><button class="aw-commands-commandIconButton aw-commands-command aw-commandId-X ...">
export function Cmd({ c, vertical, labelSide = true }: { c: CmdDef; vertical?: boolean; labelSide?: boolean }) {
  const cls = cx('aw-commands-commandIconButton', 'aw-commands-command', 'aw-commandId-' + c.id, vertical ? 'aw-commands-commandWrapperVertical' : 'aw-commands-commandWrapperHorizontal', c.hideTitle && 'never-show-command-title', !vertical && labelSide && 'aw-commands-label-side', c.selected && 'aw-state-selected', c.disabled && 'aw-commands-disabled disabled')
  if (c.anchor) return <div className="aw-command">
    <a role="navigation" {...attr({ 'data-command-id': c.id })} className={cx(cls, 'sw-wcag-command')} aria-disabled={c.disabled ? 'true' : 'false'} aria-label={c.label} title={c.title} tabIndex={0} onClick={e => { e.preventDefault(); if (!c.disabled) c.onClick?.(e) }}>
      <div className={cx('aw-commandIcon', c.dropdown && 'aw-widgets-groupCommand')}><Icon id={c.icon} cls="aw-commands-svg" /></div>
      <div className="aw-commands-showIconLabel aw-commands-commandIconButtonText">{c.label}</div>
      {c.dropdown && <div className="aw-widgets-groupCommandStack"><Icon id="miscDownArrow_uxRefresh" /></div>}
    </a></div>
  if (c.split) return <div className="aw-command aw-command-displayType-split">
    <button role="button" type="button" className={cx(cls, 'split-main')} aria-disabled={c.disabled ? 'true' : 'false'} aria-label={c.label} disabled={c.disabled} onClick={e => { if (!c.disabled) c.onClick?.(e) }}><div className="aw-commandIcon"><Icon id={c.icon} cls="aw-commands-svg" /></div><div className="aw-commands-showIconLabel aw-commands-commandIconButtonText">{c.label}</div></button>
    <button role="button" type="button" className={cx(cls, 'split-dropdown')} aria-disabled={c.disabled ? 'true' : 'false'} aria-label={c.label} disabled={c.disabled}><div className="aw-widgets-groupCommandStack"><Icon id="miscDownArrow_uxRefresh" /></div></button>
  </div>
  return <div className={cx('aw-command', c.split && 'aw-command-displayType-split')}>
    <button role="button" type="button" {...attr({ 'button-id': c.id, 'command-id': c.id, 'data-command-id': c.id })} className={cls} aria-disabled={c.disabled ? 'true' : 'false'} aria-label={c.label} title={c.title} aria-haspopup={c.dropdown ? 'true' : 'false'} tabIndex={0} disabled={c.disabled} onClick={e => { if (!c.disabled) c.onClick?.(e) }}>
      <div className={cx('aw-commandIcon', c.dropdown && 'aw-widgets-groupCommand')}><Icon id={c.icon} cls="aw-commands-svg" /></div>
      <div className="aw-commands-showIconLabel aw-commands-commandIconButtonText">{c.label}</div>
      {c.dropdown && <div className="aw-widgets-groupCommandStack"><Icon id="miscDownArrow_uxRefresh" /></div>}
    </button>
  </div>
}

export function CmdBar({ cmds, vertical, className = '', noLabel, anchor, tail, last, wrapCls = '' }: { cmds: (CmdDef | 'sep' | null | false)[]; vertical?: boolean; className?: string; noLabel?: boolean; anchor?: string; tail?: CmdDef[]; last?: CmdDef[]; wrapCls?: string }) {
  return <div className={cx('aw-command-bar', vertical ? 'aw-commands-commandBarVertical' : 'aw-commands-commandBarHorizontal', className)} {...attr({ anchor })}>
    <div className={cx('aw-commands-wrapper', noLabel && 'aw-commands-noLabel', 'aw-no-overflow', wrapCls)}>
      {last && <div className="aw-non-show-last-empty-div" />}
      {cmds.map((c, i) => !c ? null : c === 'sep' ? <div key={'s' + i} className="aw-command-separator aw-theme-separator aw-vertical-separator" /> : <Cmd key={c.id + i} c={c} vertical={vertical} />)}
    </div>
    {last && <div className="aw-commands-wrapper aw-no-overflow aw-show-last-commands">{last.map((c, i) => <Cmd key={c.id + i} c={c} />)}</div>}
    {tail?.map((c, i) => <Cmd key={c.id + i} c={c} />)}
  </div>
}

// ---------- popups (menus, LOV lists, balloons) rendered at document body level like sw-popup ----------
export function Popup({ anchor, onClose, children, className = '', align = 'left', width, offsetY = 2, minWidth, layoutClass = '', raw, fixed, onClick }: { anchor: HTMLElement | null; onClose: () => void; children: ReactNode; className?: string; align?: 'left' | 'right' | 'center'; width?: number; offsetY?: number; minWidth?: number; layoutClass?: string; raw?: boolean; fixed?: CSSProperties; onClick?: (e: React.MouseEvent<HTMLElement>) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)
  useLayoutEffect(() => {
    if (!anchor) return
    const r = anchor.getBoundingClientRect(); const w = ref.current?.offsetWidth || width || 200; const vw = anchor.ownerDocument.defaultView?.innerWidth || 1600; const vh = anchor.ownerDocument.defaultView?.innerHeight || 900
    let left = align === 'right' ? r.right - w : align === 'center' ? r.left + r.width / 2 - w / 2 : r.left
    left = Math.max(4, Math.min(left, vw - w - 4))
    let top = r.bottom + offsetY; const h = ref.current?.offsetHeight || 0
    if (top + h > vh - 4 && r.top - h - offsetY > 0) top = r.top - h - offsetY
    setPos({ top, left })
  }, [anchor, align, width, offsetY])
  useEffect(() => { if (fixed) setPos({ top: 0, left: 0 }) }, [fixed])
  useEffect(() => {
    const d = anchor?.ownerDocument; if (!d) return
    const down = (e: MouseEvent) => { const t = e.target as Node; if (ref.current?.contains(t) || anchor?.contains(t) || (t as HTMLElement).closest?.('.sw-popup')) return; onClose() }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    d.addEventListener('mousedown', down); d.addEventListener('keydown', key)
    return () => { d.removeEventListener('mousedown', down); d.removeEventListener('keydown', key) }
  }, [anchor, onClose])
  if (!anchor) return null
  const st: CSSProperties = fixed ? { position: 'fixed', zIndex: 10010, ...fixed } : { position: 'fixed', top: pos?.top ?? -9999, left: pos?.left ?? -9999, width, minWidth, visibility: pos ? 'visible' : 'hidden', zIndex: 10010 }
  return createPortal(<div className={cx('sw-popup', className)}>
    <div ref={ref} className={cx('sw-popup-layout aw-layout-popup sw-main', layoutClass)} role="complementary" style={st} onClick={onClick}>
      {raw ? children : <div className="sw-popup-contentContainer">{children}</div>}
    </div>
  </div>, anchor.ownerDocument.body)
}

export type MenuItem = { id?: string; label: string; icon?: string; onClick?: () => void; disabled?: boolean; selected?: boolean; children?: MenuItem[] } | 'sep'

// AW command menu: div.aw-popup-command-bar > div.aw-list-command > ul[role=menu] > li.aw-widgets-cellListItem
function MenuList({ items, onPick, onHover }: { items: MenuItem[]; onPick: (it: Exclude<MenuItem, 'sep'>, el: HTMLElement) => void; onHover?: (it: Exclude<MenuItem, 'sep'>, el: HTMLElement) => void }) {
  return <div className="aw-popup-command-bar">
    {items.map((it, i) => it === 'sep' ? <div key={i} className="aw-popup-separator aw-theme-separator" /> :
      <div key={it.label + i} className="aw-list-command"><ul role="menu"><li className={cx('sw-aria-border aw-widgets-cellListItem aw-widgets-cellTop', it.disabled && 'aw-commands-disabled disabled')} role="menuitem" aria-label={it.label} aria-disabled={it.disabled ? 'true' : 'false'} aria-haspopup={it.children ? 'true' : undefined} tabIndex={0} {...attr({ 'data-command-id': it.id })}
        style={it.disabled ? { opacity: 0.45, cursor: 'default' } : { cursor: 'pointer' }} onMouseEnter={e => onHover?.(it, e.currentTarget)} onClick={e => { if (!it.disabled) onPick(it, e.currentTarget) }}>
        <div className="aw-popup-cellContentContainer aw-commandPopup-container">{it.icon ? <Icon id={it.icon} cls="aw-widget-thumbnail" /> : <span className="aw-icon aw-widget-thumbnail" />}<span className="aw-command-textwrap">{it.label}</span>{it.children && <Icon id="miscSmallChevronRight" cls="aw-widget-thumbnail" style={{ marginLeft: 'auto' }} />}</div>
      </li></ul></div>)}
  </div>
}
export function CmdMenu({ anchor, items, onClose, align }: { anchor: HTMLElement | null; items: MenuItem[]; onClose: () => void; align?: 'left' | 'right' }) {
  const [sub, setSub] = useState<{ el: HTMLElement; items: MenuItem[] } | null>(null)
  const pick = (it: Exclude<MenuItem, 'sep'>, el: HTMLElement) => { if (it.children) { setSub({ el, items: it.children }); return } it.onClick?.(); onClose() }
  return <Popup anchor={anchor} onClose={onClose} align={align}>
    <MenuList items={items} onPick={pick} onHover={(it, el) => setSub(it.children ? { el, items: it.children } : null)} />
    {sub && <CmdMenuSub anchor={sub.el} items={sub.items} onPick={pick} />}
  </Popup>
}
function CmdMenuSub({ anchor, items, onPick }: { anchor: HTMLElement; items: MenuItem[]; onPick: (it: Exclude<MenuItem, 'sep'>, el: HTMLElement) => void }) {
  const r = anchor.getBoundingClientRect(); const vw = anchor.ownerDocument.defaultView?.innerWidth || 1600
  const left = r.right + 220 > vw ? r.left - 222 : r.right + 2
  return createPortal(<div className="sw-popup"><div className="sw-popup-layout aw-layout-popup sw-main" role="complementary" style={{ position: 'fixed', top: r.top, left, zIndex: 10011 }}><div className="sw-popup-contentContainer">
    <MenuList items={items} onPick={onPick} /></div></div></div>, anchor.ownerDocument.body)
}

// ---------- property label/value pair (sw-property) ----------
export function Prop({ name, value, link, onLink, title, multi, className = '' }: { name: string; value?: ReactNode; link?: boolean; onLink?: () => void; title?: string; multi?: boolean; className?: string }) {
  const v = value ?? ''
  return <label className={cx('sw-property', 'sw-component', 'sw-row', 'sw-readOnly', className)}>
    <span className="sw-property-name">{name}</span>
    {link && v ? <div className="sw-property-valWrapper"><a className="sw-widgets-propertyValueLink sw-property-val sw-aria-border" href="#" onClick={e => { e.preventDefault(); onLink?.() }}>{v}</a></div>
      : multi ? <div className="sw-property-val sw-column flex-auto">{v}</div>
        : <span className="sw-property-val" title={typeof v === 'string' ? v : title} {...attr({ value: typeof v === 'string' ? v : '' })}>{v}</span>}
  </label>
}

// ---------- collapsible section (details.sw-section) ----------
export function Section({ title, children, cmds, open: open0 = true, className = '', count, contentStyle, panel = true, xrt = true }: { title: string; children?: ReactNode; cmds?: ReactNode; open?: boolean; className?: string; count?: number; contentStyle?: CSSProperties; panel?: boolean; xrt?: boolean }) {
  const [open, setOpen] = useState(open0)
  return <details open={open} className={cx('sw-section', panel && 'aw-panelSection', 'flex-shrink', 'align-self-stretch', 'afx-content-background', 'sw-main', xrt && 'aw-xrt-panelSection', 'sw-section-alignLabelsDefault', className)} onToggle={e => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
    <summary className="sw-column sw-panel-summary aw-layout-collapsiblePanelSectionTitle collapsible" role="button" tabIndex={0} onClick={e => { if ((e.target as HTMLElement).closest('.sw-panel-bar')) e.preventDefault() }}>
      <div className="sw-row sw-sectionTitleContainer">
        <div className="sw-column sw-sectionTitle" title={title + (count !== undefined ? ' (' + count + ')' : '')}>{title}{count !== undefined ? ' (' + count + ')' : ''}</div>
        {cmds && <div className="sw-column flex-auto align-right sw-panel-bar">{cmds}</div>}
      </div>
    </summary>
    <div className="sw-section sw-section-content sw-column" style={{ display: 'flex', ...contentStyle }}>{children}</div>
  </details>
}

// ---------- tabs (sw-tabContainer) ----------
export function Tabs({ tabs, active, onSelect, className = '' }: { tabs: string[]; active: string; onSelect: (t: string) => void; className?: string }) {
  return <div className={cx('sw-tabContainer', className)} role="tablist">
    {tabs.map(t => <div key={t} className="sw-tab"><a className={cx('sw-row', 'sw-aria-border', t === active ? 'sw-tab-selected' : 'sw-tab-title')} role="tab" aria-label={t} href="null" aria-selected={t === active} tabIndex={0} {...attr({ name: t.toLowerCase().replace(/\s+/g, '_') })} onClick={e => { e.preventDefault(); onSelect(t) }}><span className="sw-tab-truncateText" title={t}>{t}</span></a></div>)}
  </div>
}

// ---------- buttons, inputs ----------
export function Button({ children, onClick, disabled, secondary, className = '' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; secondary?: boolean; className?: string }) {
  return <button type="button" className={cx('sw-button', secondary && 'sw-button-secondary', disabled && 'disabled', className)} disabled={disabled} aria-disabled={disabled ? 'true' : 'false'} onClick={onClick}><div>{children}</div></button>
}

export function TextProp({ name, value, onChange, required, area, placeholder, readOnly, autoFocus, className = '' }: { name: string; value: string; onChange?: (v: string) => void; required?: boolean; area?: boolean; placeholder?: string; readOnly?: boolean; autoFocus?: boolean; className?: string }) {
  return <label className={cx(required && 'sw-required', 'sw-property', 'sw-component', readOnly && 'sw-readOnly', className)}>
    <span className="sw-property-name">{name}</span>
    {readOnly ? <span className="sw-property-val" title={value}>{value}</span> : area
      ? <textarea className="sw-property-val" aria-label={name} placeholder={placeholder ?? (required ? 'Required' : '')} value={value} autoFocus={autoFocus} onChange={e => onChange?.(e.target.value)} rows={1} />
      : <input className="sw-aria-border sw-property-val" aria-label={name} type="text" placeholder={placeholder ?? (required ? 'Required' : '')} value={value} autoFocus={autoFocus} onChange={e => onChange?.(e.target.value)} />}
  </label>
}

// LOV (sw-lov-container) with dropdown list
export function Lov({ name, value, options, onChange, required, hideLabel, thumbs, placeholder = '', className = '' }: { name?: string; value: string; options: (string | { v: string; img?: string })[]; onChange: (v: string) => void; required?: boolean; hideLabel?: boolean; thumbs?: boolean; placeholder?: string; className?: string }) {
  const ref = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState<string | null>(null)
  const opts = options.map(o => typeof o === 'string' ? { v: o } : o)
  const shown = q ? opts.filter(o => o.v.toLowerCase().includes(q.toLowerCase())) : opts
  return <label className={cx(required && 'sw-required', 'sw-property', 'sw-component', hideLabel && 'sw-hideLabelName', className)}>
    <span className="sw-property-name">{hideLabel ? '' : name}</span>
    <div className="sw-lov-container">
      <input ref={ref} className="sw-aria-border sw-property-val" aria-label={name || ''} type="text" placeholder={placeholder} value={q ?? value} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onChange={e => { setQ(e.target.value); setOpen(true) }} />
      <div className="sw-widget-iconContainer" role="button" tabIndex={-1} onMouseDown={e => { e.preventDefault(); setOpen(o => !o); ref.current?.focus() }}><Icon id="miscSortedDescending" cls="aw-widget-icon" /></div>
    </div>
    {open && <Popup anchor={ref.current?.parentElement || null} onClose={() => { setOpen(false); setQ(null) }} className="sw-lov-popup sw-lov-contentContainer" width={ref.current?.parentElement?.offsetWidth}>
      <div className="aw-base-scrollPanel" style={{ maxHeight: 360, overflowY: 'auto' }}><ul className="sw-column flex-shrink" role="listbox" aria-label={'List of ' + (name || '') + ' values'} tabIndex={0}>
        {shown.length === 0 && <li className="aw-jswidgets-lov-novals" role="option" aria-selected="false">No Matches. Please select only from the list.</li>}
        {shown.map(o => <li key={o.v} role="option" aria-label={o.v} aria-selected={o.v === value} className={cx(o.v === value && 'sw-lov-selected')} onMouseDown={e => { e.preventDefault(); onChange(o.v); setOpen(false); setQ(null) }}>
          <div className="sw-lov-listItem sw-row">{thumbs && <div className="sw-pic-container sw-lov-thumb"><img className="sw-pic sw-lov-thumb" src={o.img ? imgSrc(o.img) : ''} alt="" /></div>}<div className="sw-lov-content sw-column"><span className="sw-lov-val">{o.v}</span></div></div>
        </li>)}
      </ul></div>
    </Popup>}
  </label>
}

export function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="sw-property sw-component sw-checkbox-container"><span className="sw-property-name" />
    <div className="sw-checkbox-container"><label className="sw-checkbox"><input type="checkbox" className="sw-property-val" checked={checked} onChange={e => onChange(e.target.checked)} /><span className="sw-checkbox-icon" /><span className="checkbox-label">{label}</span></label></div></label>
}

export function SearchBox({ value, onChange, onSubmit, placeholder = 'Find in this content', className = '' }: { value: string; onChange: (v: string) => void; onSubmit?: () => void; placeholder?: string; className?: string }) {
  return <div className={cx('aw-in-content-search-box', className)}><div className="aw-uiwidgets-searchBoxContainer">
    <input className="aw-uiwidgets-searchBox" type="text" placeholder={placeholder} aria-label={placeholder} value={value} onChange={e => onChange(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') onSubmit?.() }} />
    <div className="aw-uiwidgets-searchBoxIcon" role="button" aria-label="Search" onClick={() => onSubmit?.()}><Icon id="cmdSearch" /></div>
  </div></div>
}

export const fmtDate = (t: number) => { const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '-' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + '-' + d.getFullYear() }
export const fmtDateTime = (t: number) => { const d = new Date(t); return fmtDate(t) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }
