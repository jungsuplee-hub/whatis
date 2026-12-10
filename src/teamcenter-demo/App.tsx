import { lazy, Suspense, useEffect } from 'react'
import { StoreProvider, useStore } from './store'
import { NavProvider, useNav } from './nav'
import { Login } from './Login'
import { Home } from './Home'
import { Location } from './Shell'
import { PanelProvider } from './Panels'

const Pages = lazy(() => import('./Pages'))

function Router({ doc, onExit }: { doc: Document; onExit?: () => void }) {
  const { s, set, msg, reset } = useStore()
  const { route, nav } = useNav()
  const login = !s.loggedIn || route.loc === '' || route.loc === 'login'
  useEffect(() => { doc.body.className = login ? 'ui-hybridSiemensTheme' : 'ui-hybridSiemensTheme aw-commands-showIconLabel comfy nonTouch' }, [doc, login])
  useEffect(() => { if (s.loggedIn && (route.loc === '' || route.loc === 'login')) nav('home', undefined, true) }, [s.loggedIn, route.loc, nav])
  useEffect(() => { doc.title = login ? 'Teamcenter' : 'Teamcenter' }, [doc, login])
  return <>
    {login ? <Login onLogin={() => { set(st => { st.loggedIn = true }); nav('home') }} />
      : route.loc === 'home' ? <Home />
        : <Suspense fallback={<Location title=" "><div /></Location>}><Pages /></Suspense>}
    {msg && <div role="status" className="tcd-toast" style={{ position: 'fixed', right: 16, top: 58, zIndex: 100001, background: '#fff', color: '#000028', border: '1px solid #c8ccd3', boxShadow: '0 4px 12px rgba(0,0,0,.18)', padding: '10px 14px', fontSize: 13, lineHeight: '18px', maxWidth: 440, borderLeft: '4px solid #00a39f', fontFamily: 'Segoe UI, Open Sans, Helvetica Neue, Verdana, Arial, sans-serif' }}>{msg}</div>}
    <div className="tcd-notice">Demo · sample data, not connected to a Teamcenter server{!login && <button type="button" onClick={() => { reset(); nav('home') }}>Reset data</button>}{onExit && <button type="button" onClick={onExit}>Exit demo</button>}</div>
  </>
}

export function App({ doc, onExit }: { doc: Document; win: Window; onExit?: () => void }) {
  return <StoreProvider><NavProvider><PanelProvider doc={doc}><Router doc={doc} onExit={onExit} /></PanelProvider></NavProvider></StoreProvider>
}
