import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Baseline, Block, DB, Link, Project, User, WorkItem } from './model'
import { createSeed, DB_VERSION } from './seed'
import { Login } from './Login'

export type View =
  | 'home' | 'mypolarion' | 'workitems' | 'workitem' | 'documents' | 'doc' | 'pages' | 'page' | 'plans' | 'plan' | 'testruns' | 'testrun'
  | 'collections' | 'collection' | 'baselines' | 'builds' | 'repository' | 'timesheet' | 'wiki' | 'variants' | 'search' | 'admin' | 'traceability' | 'repohome'
export interface Route { view: View; id?: string; sub?: string; q?: string }
export interface Toast { id: number; text: string; kind: 'ok' | 'info' | 'warn' }
export interface CopilotReq { id: number; prompt: string; intent?: string; target?: string }

const KEY = 'whatis:polarion-2612-demo'
const AUTH_KEY = 'whatis:polarion-2612-authed'
const HASH_ROOT = '#siemens/polarion-demo'

function loadDb(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) { const d = JSON.parse(raw) as DB; if (d && d.version === DB_VERSION && d.items) return d }
  } catch { /* storage unavailable */ }
  return createSeed()
}
export function parseHash(): { project: string; route: Route } {
  const parts = decodeURIComponent(window.location.hash.replace(HASH_ROOT, '')).split('/').filter(Boolean)
  const project = parts[0] || 'drivepilot'
  const view = (parts[1] || 'home') as View
  return { project, route: { view, id: parts[2] === '_' ? undefined : parts[2], sub: parts[3] } }
}
const hashOf = (project: string, r: Route) => HASH_ROOT + '/' + [project, r.view, r.id || (r.sub ? '_' : undefined), r.sub].filter(Boolean).map(x => encodeURIComponent(String(x))).join('/')

interface Ctx {
  db: DB; me: User; project: Project; route: Route
  items: Record<string, WorkItem>; links: Link[]; docBlocks: (docId: string) => Block[]
  baseline: Baseline | null; setBaseline: (b: Baseline | null) => void
  canEdit: boolean; readOnlyReason: string
  nav: (r: Route, project?: string) => void
  act: (fn: (d: DB, me: string) => void, toast?: string) => boolean
  toast: (text: string, kind?: Toast['kind']) => void; toasts: Toast[]
  dialog: ReactNode | null; openDialog: (render: (close: () => void) => ReactNode) => void; closeDialog: () => void
  inCollection: string | null; setInCollection: (id: string | null) => void
  copilotOpen: boolean; setCopilotOpen: (b: boolean) => void; copilotReq: CopilotReq | null; askCopilot: (prompt: string, intent?: string, target?: string) => void
  user: (id?: string) => User; reset: () => void; switchUser: (id: string) => void
  pushRecent: (kind: string, id: string, title: string) => void
  authed: boolean; login: (id: string) => void; logout: () => void
  onExit: () => void
}
const C = createContext<Ctx | null>(null)
export const useStore = () => { const c = useContext(C); if (!c) throw new Error('no store'); return c }

export function StoreProvider({ children, onExit }: { children: ReactNode; onExit: () => void }) {
  const [db, setDb] = useState<DB>(loadDb)
  const initial = useMemo(parseHash, [])
  const [project, setProject] = useState(initial.project)
  const [route, setRoute] = useState<Route>(initial.route)
  const [baseline, setBaselineState] = useState<Baseline | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [dialog, setDialog] = useState<ReactNode | null>(null)
  const [copilotOpen, setCopilotOpen] = useState(false)
  const [inCollection, setInCollection] = useState<string | null>(null)
  const [copilotReq, setCopilotReq] = useState<CopilotReq | null>(null)
  const [authed, setAuthed] = useState<boolean>(() => { try { return sessionStorage.getItem(AUTH_KEY) === '1' } catch { return false } })
  const dbRef = useRef(db)
  dbRef.current = db

  useEffect(() => {
    const t = window.setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* quota or disabled */ } }, 400)
    return () => window.clearTimeout(t)
  }, [db])
  useEffect(() => {
    const fn = () => { if (!window.location.hash.startsWith(HASH_ROOT)) return; const p = parseHash(); setProject(p.project); setRoute(p.route) }
    window.addEventListener('popstate', fn)
    return () => window.removeEventListener('popstate', fn)
  }, [])

  const toast = useCallback((text: string, kind: Toast['kind'] = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t.slice(-3), { id, text, kind }])
    window.setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3800)
  }, [])
  const me = db.users.find(u => u.id === db.me) || db.users[0]
  const isReviewer = me.license === 'Reviewer'
  const canEdit = !baseline && !isReviewer
  const readOnlyReason = baseline ? `You are browsing baseline "${baseline.name}" (rev. ${baseline.rev}). Return to HEAD to make changes.` : isReviewer ? `${me.name} has a Reviewer license – you can comment, approve and sign, but not edit.` : ''

  const act = useCallback((fn: (d: DB, me: string) => void, msg?: string) => {
    if (baseline) { toast('Read-only: you are browsing a baseline. Return to HEAD to make changes.', 'warn'); return false }
    const draft = structuredClone(dbRef.current) as DB
    fn(draft, draft.me)
    dbRef.current = draft
    setDb(draft)
    if (msg) toast(msg)
    return true
  }, [baseline, toast])

  const nav = useCallback((r: Route, p?: string) => {
    const proj = p || project
    setRoute(r)
    if (p) setProject(p)
    const h = hashOf(proj, r)
    if (window.location.hash !== h) window.history.pushState(null, '', h)
  }, [project])

  const value: Ctx = {
    db, me, project: db.projects.find(x => x.id === project) || db.projects[0], route,
    items: baseline ? baseline.snapshot.items : db.items,
    links: baseline ? baseline.snapshot.links : db.links,
    docBlocks: (id: string) => (baseline ? baseline.snapshot.docs[id] || [] : db.docs[id]?.blocks || []),
    baseline, setBaseline: (b) => { setBaselineState(b); if (b) toast(`Browsing the project at baseline "${b.name}" (rev. ${b.rev})`, 'info') },
    canEdit, readOnlyReason, nav, act, toast, toasts,
    dialog, openDialog: (render) => { const close = () => setDialog(null); setDialog(render(close)) }, closeDialog: () => setDialog(null),
    copilotOpen, setCopilotOpen, inCollection, setInCollection,
    copilotReq, askCopilot: (prompt, intent, target) => { setCopilotOpen(true); setCopilotReq({ id: Date.now(), prompt, intent, target }) },
    user: (id?: string) => db.users.find(u => u.id === id) || { id: id || '?', name: id || 'Unknown', role: '', email: '', color: '#999', license: 'ALM' },
    reset: () => { const s = createSeed(); dbRef.current = s; setDb(s); setBaselineState(null); toast('Demo data has been reset to the initial state.', 'info') },
    switchUser: (id: string) => { const d = { ...dbRef.current, me: id }; dbRef.current = d; setDb(d); toast('Logged in as ' + (db.users.find(u => u.id === id)?.name || id), 'info') },
    authed,
    login: (id: string) => { const d = { ...dbRef.current, me: id }; dbRef.current = d; setDb(d); try { sessionStorage.setItem(AUTH_KEY, '1') } catch { /* storage disabled */ } setAuthed(true) },
    logout: () => { try { sessionStorage.removeItem(AUTH_KEY) } catch { /* storage disabled */ } setAuthed(false) },
    pushRecent: (kind, id, title) => {
      const cur = dbRef.current.recent
      if (cur[0]?.id === id) return
      const d = { ...dbRef.current, recent: [{ kind, id, title }, ...cur.filter(r => r.id !== id)].slice(0, 12) }
      dbRef.current = d; setDb(d)
    },
    onExit,
  }
  return <C.Provider value={value}>{authed ? children : <Login />}</C.Provider>
}

/** Convenience: items of the current project. */
export function useProjectItems() {
  const { items, project } = useStore()
  return useMemo(() => Object.values(items).filter(w => w.project === project.id), [items, project.id])
}
/** Which document contains a work item. */
export function useDocOf() {
  const { db } = useStore()
  return useMemo(() => {
    const m: Record<string, string> = {}
    Object.values(db.docs).forEach(d => d.blocks.forEach(b => { if (b.kind === 'wi') m[b.wi] = d.id }))
    return (id: string) => m[id]
  }, [db.docs])
}
