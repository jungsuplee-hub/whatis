import { useState } from 'react'
import { Icon } from './ui'
import { isDemoAdmin, matchesDemoPassword } from '../demo-login'

// Active Workspace 2606 sign-in page. Demo only: local validation; nothing is sent anywhere.
export function Login({ onLogin }: { onLogin: (user: string) => void }) {
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const ok = u.trim().length > 0 && p.length > 0
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ok || busy) return
    setBusy(true); setErr('')
    try {
      if (!isDemoAdmin(u) || !(await matchesDemoPassword(p))) {
        setErr('Invalid demo username or password.'); setBusy(false); return
      }
      setTimeout(() => onLogin(u.trim().toLowerCase()), 700)
    } catch { setErr('Unable to verify demo credentials.'); setBusy(false) }
  }
  return <div className="aw-layout-mainView afx-app-tcaw" id="main-view">
    <form className="signin-form aw-layout-mainView aw-widgets-droppable" onSubmit={submit} autoComplete="off">
      <div className="aw-login-loginViewPanel"><div className="aw-login-tcLoginView">
        <div className="aw-login-companyLogoParent"><div className="aw-login-companyLogo" /></div>
        <div className="aw-login-signInParent">
          <div className="aw-login-signIn">
            <div className="aw-login-brandPanel"><div className="aw-login-brandLogo" /><div className="aw-login-brandText"><h3 className="aw-login-companyName">DIGITAL INDUSTRIES SOFTWARE</h3><h2 className="aw-login-productName">Teamcenter</h2></div></div>
            <div className="sw-noDirtyStyle">
              <div className="aw-login-username"><label className="sw-required sw-property sw-component"><span className="sw-property-name">User Name</span><input className="sw-property-val" aria-label="User Name" type="text" placeholder="User Name" name="username" value={u} onChange={e => { setU(e.target.value); setErr('') }} autoFocus /></label></div>
              <div><label className="sw-required sw-property sw-component"><span className="sw-property-name">Password</span><input className="sw-property-val" aria-label="Password" type="password" placeholder="Password" name="password" value={p} onChange={e => { setP(e.target.value); setErr('') }} /></label></div>
              {err && <div role="alert" style={{ color: '#c62828', fontSize: 13, margin: '8px 0' }}>{err}</div>}
              <div><div className="aw-login-signInContainer">
                <div className="aw-login-locale aw-layout-flexColumnContainer"><div className="w-12"><div className="sw-aria-border aw-link aw-link-with-popup ellipsis" role="button" aria-disabled="false" tabIndex={0}><a aria-label="English" title="English">English</a><Icon id="miscDownArrow_uxRefresh" cls="aw-base-icon aw-link-arrow" /></div></div></div>
                <div className="aw-login-signInButton"><button className={'sw-button accent-marketing' + (ok ? '' : ' disabled')} type="submit" disabled={!ok || busy} aria-disabled={!ok || busy}><div>Log in</div></button></div>
              </div></div>
            </div>
          </div>
          <div><div className="aw-login-progressContainer">{busy && <div className="aw-login-progress" />}</div></div>
        </div>
        <div className="aw-login-copyright">
          <p className="aw-login-copyrightTitle">Version 2606</p>
          <p className="aw-login-copyrightMessage">This material contains trade secrets or otherwise confidential information owned by Siemens Industry Software Inc. or its affiliates (collectively, “Siemens”), or its licensors. Access to and use of this information is strictly limited as set forth in the Customer’s applicable agreements with Siemens.</p>
          <p className="aw-login-copyrightBase">Unpublished work. Copyright © 2026 Siemens</p>
        </div>
      </div></div>
    </form>
    <div className="aw-persistent-dialogStack" id="popup-container-stack"><div className="aw-task-bar" /></div>
  </div>
}
