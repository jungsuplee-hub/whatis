import { createElement, Fragment, type ReactNode } from 'react'
import { ICONS } from './aw/icons'
import { imgSrc } from './ui'

// Renders an HTML snippet captured from Active Workspace 2606 as React elements, so static chrome keeps
// the exact element/class structure of the real client. Dynamic parts are marked in the snippet:
//   $name            text/attribute variable (vars.name)
//   data-slot="x"    element children are replaced with slots.x (data-slot-mode="replace" replaces the element)
//   data-on="x"      onClick handler on.x
//   data-if="x"      element rendered only when vars.x is truthy (data-if="!x" for the inverse)
//   span[iconid]     svg is filled from the captured icon map
const cache = new Map<string, Element>()
const parse = (html: string) => {
  let el = cache.get(html)
  if (!el) { const d = new DOMParser().parseFromString('<template>' + html + '</template>', 'text/html'); el = (d.querySelector('template') as HTMLTemplateElement).content as unknown as Element; cache.set(html, el) }
  return el
}
const ATTR: Record<string, string> = { class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength', colspan: 'colSpan', rowspan: 'rowSpan', autocomplete: 'autoComplete', viewbox: 'viewBox', 'stroke-width': 'strokeWidth', 'fill-rule': 'fillRule', 'clip-rule': 'clipRule', 'stroke-linecap': 'strokeLinecap', 'stroke-linejoin': 'strokeLinejoin', 'xlink:href': 'xlinkHref', 'clip-path': 'clipPath' }
const camel = (s: string) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
const styleObj = (s: string) => { const o: Record<string, string> = {}; s.split(';').forEach(p => { const i = p.indexOf(':'); if (i > 0) { const k = p.slice(0, i).trim(); o[k.startsWith('--') ? k : camel(k)] = p.slice(i + 1).trim() } }); return o }
export type TplProps = { html: string; vars?: Record<string, unknown>; slots?: Record<string, ReactNode>; on?: Record<string, (e: React.MouseEvent<HTMLElement>) => void> }
const sub = (s: string, vars: Record<string, unknown>) => s.replace(/\$([A-Za-z_][A-Za-z0-9_]*)/g, (m, k) => k in vars ? String(vars[k] ?? '') : m)
function conv(n: Node, p: TplProps, key: string): ReactNode {
  const vars = p.vars || {}
  if (n.nodeType === 3) return sub(n.textContent || '', vars)
  if (n.nodeType !== 1) return null
  const e = n as Element
  const cond = e.getAttribute('data-if')
  if (cond) { const neg = cond.startsWith('!'); const v = !!vars[neg ? cond.slice(1) : cond]; if (neg ? v : !v) return null }
  const slot = e.getAttribute('data-slot')
  if (slot && e.getAttribute('data-slot-mode') === 'replace') return createElement(Fragment, { key }, p.slots?.[slot] ?? null)
  const props: Record<string, unknown> = { key }
  for (const a of Array.from(e.attributes)) {
    if (a.name.startsWith('data-slot') || a.name === 'data-on' || a.name === 'data-if') continue
    const v = sub(a.value, vars)
    if (a.name === 'style') props.style = styleObj(v)
    else if (a.name === 'disabled' || a.name === 'checked' || a.name === 'open' || a.name === 'readonly') props[ATTR[a.name] || a.name] = true
    else if (a.name === 'value' && (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA')) props.defaultValue = v
    else props[ATTR[a.name] || a.name] = v
  }
  const on = e.getAttribute('data-on')
  if (on && p.on?.[on]) props.onClick = p.on[on]
  if (e.tagName === 'A' && props.href !== undefined) { const h = props.onClick as ((ev: React.MouseEvent<HTMLElement>) => void) | undefined; props.onClick = (ev: React.MouseEvent<HTMLElement>) => { ev.preventDefault(); h?.(ev) } }
  const tag = e.tagName.toLowerCase()
  if (tag === 'img' && typeof props.src === 'string' && props.src.includes('assets/image/')) props.src = imgSrc(props.src.split('/').pop() as string)
  const iconid = e.getAttribute('iconid')
  if (iconid && tag === 'span') { props.dangerouslySetInnerHTML = { __html: ICONS[iconid] || '' }; return createElement(tag, props) }
  if (slot) return createElement(tag, props, p.slots?.[slot] ?? null)
  if (tag === 'input' || tag === 'img' || tag === 'br' || tag === 'hr') return createElement(tag, props)
  const kids = Array.from((tag === 'template' ? (e as HTMLTemplateElement).content : e).childNodes).map((c, i) => conv(c, p, key + '.' + i))
  if (tag === 'details' && props.open === undefined) { /* keep closed */ }
  return createElement(tag, props, ...kids)
}
export function Tpl(p: TplProps) {
  const root = parse(p.html)
  return createElement(Fragment, null, ...Array.from(root.childNodes).map((c, i) => conv(c, p, 'k' + i)))
}
