/// <reference types="vite/client" />
import { useEffect, useRef } from 'react'
import appCss from '../teamcenter-poc/app.css?raw'
import workspaceCss from '../teamcenter-poc/admin-layout.css?raw'
import runtime from '../teamcenter-poc/app.js?raw'
const doc = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Teamcenter · Customer PoC</title><style>${appCss}\n${workspaceCss}</style></head><body><div id="app"></div><div id="dialog" hidden></div><div id="toast" role="status" aria-live="polite"></div><script type="module">${runtime.replace(/<\/script/gi, '<\\/script')}</script></body></html>`
const prefix = '#siemens/teamcenter-demo/'
export default function TeamcenterCustomerDemo({ onBack }: { onBack: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const exit = useRef(onBack)
  exit.current = onBack
  const sendRoute = () => {
    const hash = window.location.hash
    if (!hash.startsWith(prefix) && hash !== '#siemens/teamcenter-demo') return
    frame.current?.contentWindow?.postMessage({ type: 'tc-poc:route', path: hash.startsWith(prefix) ? hash.slice(prefix.length) : '' }, window.location.origin)
  }
  useEffect(() => {
    const title = document.title
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.title = 'Teamcenter 2606 · Customer PoC | whatis.'
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return
      if (event.data?.type === 'tc-poc:ready') sendRoute()
      if (event.data?.type === 'tc-poc:exit') exit.current()
      if (event.data?.type === 'tc-poc:navigate' && typeof event.data.path === 'string' && /^[a-zA-Z0-9_%./-]*$/.test(event.data.path) && event.data.path.length < 500) {
        const next = prefix + event.data.path
        if (window.location.hash !== next) window.history.pushState(null, '', next)
      }
    }
    if (window.location.hash === '#siemens/teamcenter-demo') window.history.replaceState(null, '', prefix)
    window.addEventListener('message', receive)
    window.addEventListener('hashchange', sendRoute)
    window.addEventListener('popstate', sendRoute)
    return () => {
      document.body.style.overflow = overflow
      document.title = title
      window.removeEventListener('message', receive)
      window.removeEventListener('hashchange', sendRoute)
      window.removeEventListener('popstate', sendRoute)
    }
  }, [])
  return <iframe ref={frame} srcDoc={doc} title="Teamcenter 2606 Customer PoC" allowFullScreen onLoad={sendRoute} style={{position:'fixed',inset:0,width:'100%',height:'100dvh',border:0,zIndex:1000,display:'block',background:'#f3f3f0'}} />
}
