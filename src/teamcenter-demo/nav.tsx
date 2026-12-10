import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { objStr, useStore } from './store'

// Hash routing inside the host page: #siemens/teamcenter-demo/<loc>?<query>
export const PREFIX = '#siemens/teamcenter-demo/'
export type Route = { loc: string; q: Record<string, string>; raw: string }
const parse = (h: string): Route => {
  const raw = h.startsWith(PREFIX) ? h.slice(PREFIX.length) : ''
  const [loc, qs] = raw.split('?')
  const q: Record<string, string> = {}
  new URLSearchParams(qs || '').forEach((v, k) => { q[k] = v })
  return { loc: loc || '', q, raw }
}
const build = (loc: string, q?: Record<string, string | undefined>) => {
  const p = new URLSearchParams(); Object.entries(q || {}).forEach(([k, v]) => { if (v !== undefined && v !== '') p.set(k, v) })
  const qs = p.toString(); return loc + (qs ? '?' + qs : '')
}
type Ctx = { route: Route; nav: (loc: string, q?: Record<string, string | undefined>, replace?: boolean) => void; back: () => void; prevTitle: string; titleOf: (r: Route) => string }
const C = createContext<Ctx>(null as unknown as Ctx)
export const useNav = () => useContext(C)
const TITLES: Record<string, string> = { home: 'Home', explorer: 'Explorer', search: 'Search', access: 'Access Manager', classification: 'Classification Manager', assignment: 'Assignment Lists', workflow: 'Workflow Designer', querybuilder: 'Query Builder', inbox: 'Inbox', reports: 'Reports', changes: 'Changes' }
export function NavProvider({ children }: { children: ReactNode }) {
  const { get } = useStore()
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash))
  const hist = useRef<string[]>([])
  useEffect(() => {
    const on = () => { const r = parse(window.location.hash); setRoute(prev => { if (prev.raw !== r.raw) { const h = hist.current; if (h[h.length - 2] === r.raw) h.pop(); else h.push(prev.raw); if (h.length > 50) h.shift() } return r }) }
    window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on)
  }, [])
  const titleOf = useCallback((r: Route) => r.loc === 'obj' ? objStr(get(r.q.uid)) || 'Object' : TITLES[r.loc] || 'Home', [get])
  const nav = useCallback((loc: string, q?: Record<string, string | undefined>, replace?: boolean) => {
    const h = PREFIX + build(loc, q)
    if (replace) { history.replaceState(null, '', h); setRoute(parse(h)) } else if (window.location.hash !== h) window.location.hash = h
  }, [])
  const back = useCallback(() => { const h = hist.current; const prev = h[h.length - 1]; if (prev !== undefined) window.location.hash = PREFIX + prev }, [])
  const prevRaw = hist.current[hist.current.length - 1]
  const prevTitle = prevRaw === undefined || prevRaw === '' ? '' : titleOf(parse(PREFIX + prevRaw))
  const v = useMemo(() => ({ route, nav, back, prevTitle, titleOf }), [route, nav, back, prevTitle, titleOf])
  return <C.Provider value={v}>{children}</C.Provider>
}
