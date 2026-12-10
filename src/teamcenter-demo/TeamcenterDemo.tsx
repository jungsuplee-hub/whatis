import { useEffect, useRef } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import awCss from './aw/aw.css?raw'
import { App } from './App'

// Active Workspace 2606 look-alike for customer PoC walkthroughs.
// The real AW client CSS is loaded inside an iframe so its global selectors never touch the host site.
const DOC = '<!DOCTYPE html><html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Teamcenter</title><style id="aw-css"></style><style id="demo-css"></style></head><body class="ui-hybridSiemensTheme aw-commands-showIconLabel comfy nonTouch"><div id="root" style="height:100%"></div></body></html>'

const DEMO_CSS = `
html,body{height:100%;margin:0;overflow:hidden}
#root>div{height:100%}
.tcd-notice{position:fixed;left:72px;bottom:4px;z-index:100000;font:11px/16px Segoe UI,Open Sans,Arial,sans-serif;color:#5b6577;background:rgba(255,255,255,.86);border:1px solid #d6dbe3;border-radius:8px;padding:0 8px;pointer-events:auto}
.tcd-notice button{all:unset;cursor:pointer;color:#006487;text-decoration:underline;margin-left:6px}
`

export default function TeamcenterDemo({ onBack }: { onBack?: () => void }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const rootRef = useRef<Root | null>(null)
  const exitRef = useRef(onBack)
  exitRef.current = onBack
  useEffect(() => {
    const f = ref.current
    if (!f) return
    let disposed = false
    const mount = () => {
      const d = f.contentDocument
      if (!d || disposed || rootRef.current) return
      const a = d.getElementById('aw-css'), b = d.getElementById('demo-css'), host = d.getElementById('root')
      if (!a || !b || !host) return
      a.textContent = awCss
      b.textContent = DEMO_CSS
      const el = d.createElement('div'); el.style.height = '100%'; host.appendChild(el); container = el
      rootRef.current = createRoot(el)
      rootRef.current.render(<App doc={d} win={f.contentWindow as Window} onExit={() => exitRef.current?.()} />)
    }
    let container: HTMLElement | null = null
    if (f.contentDocument?.readyState === 'complete' && f.contentDocument.getElementById('root')) mount()
    f.addEventListener('load', mount)
    return () => { disposed = true; f.removeEventListener('load', mount); const r = rootRef.current, c = container; rootRef.current = null; if (r) setTimeout(() => { r.unmount(); c?.remove() }, 0) }
  }, [])
  return <iframe ref={ref} title="Teamcenter Active Workspace (demo)" srcDoc={DOC} style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', border: 0, zIndex: 1000, background: '#fff' }} />
}
