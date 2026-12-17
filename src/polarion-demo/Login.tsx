import { useState, type FormEvent } from 'react'
import { useStore } from './store'
import { Avatar } from './ui'
import { LOGO } from './assets'
import { isDemoAdmin, matchesDemoPassword } from '../demo-login'

/**
 * Polarion ALM 2612 log-in page (layout, colors and texts as on a real 2612 server).
 * Authentication is simulated locally. Demo administrator aliases use the sample administrator profile.
 * A visible note below the form states that this is an interactive demo with sample data.
 */
export function Login() {
  const { db, login } = useStore()
  const [user, setUser] = useState('')
  const [pw, setPw] = useState('')
  const [keep, setKeep] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [demoUsers, setDemoUsers] = useState(false)

  const signIn = (id: string) => {
    const k = id.trim().toLowerCase()
    const known = db.users.find(u => u.id === k || u.name.toLowerCase() === k)
    setBusy(true)
    window.setTimeout(() => login(known ? known.id : 'amorgan'), 450)
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!user.trim() || !pw) { setErr('Please enter your username and password.'); return }
    setErr(''); setBusy(true)
    try {
      const k = user.trim().toLowerCase()
      const known = db.users.some(u => u.id === k || u.name.toLowerCase() === k)
      if ((!isDemoAdmin(k) && !known) || !(await matchesDemoPassword(pw))) {
        setErr('Invalid demo username or password.'); setBusy(false); return
      }
      signIn(isDemoAdmin(k) ? 'amorgan' : k)
    } catch { setErr('Unable to verify demo credentials.'); setBusy(false) }
  }

  return (
    <div className="pd-login">
      <img className="pd-login-siemens" src={LOGO.siemensClaim} alt="SIEMENS" />
      <div className="pd-login-center">
        <form onSubmit={submit} className="pd-login-card" autoComplete="off">
          <div className="pd-login-brand">
            <img src={LOGO.login} width={64} height={64} alt="" />
            <span>Polarion</span>
          </div>
          <label className="pd-login-lbl" htmlFor="pd-login-user"><i>*</i>Username</label>
          <input id="pd-login-user" className="pd-login-in" value={user} spellCheck={false} autoFocus
            onChange={e => { setUser(e.target.value); setErr('') }} />
          <label className="pd-login-lbl" htmlFor="pd-login-pw"><i>*</i>Password</label>
          <input id="pd-login-pw" className="pd-login-in" type="password" value={pw}
            onChange={e => { setPw(e.target.value); setErr('') }} />
          {err && <div className="pd-login-err" role="alert">{err}</div>}
          <div className="pd-login-actions">
            <label className="pd-login-keep"><input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} /><span>Stay logged in</span></label>
            <button type="submit" className="pd-login-btn" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
          </div>
        </form>
        <div className="pd-login-demo">
          Interactive demonstration — fictitious sample data, not a live Polarion server. Use a demo account and the configured demo password. Never enter real server credentials.
          <button type="button" onClick={() => setDemoUsers(!demoUsers)}>{demoUsers ? 'Hide sample users' : 'Sample users'}</button>
          {demoUsers && <div className="pd-login-chips">
            {db.users.map(u => (
              <button type="button" key={u.id} className="pd-login-chip" disabled={busy}
                title={`${u.name} · ${u.role} · ${u.license} license`} onClick={() => { setUser(u.id); setPw(''); setErr('') }}>
                <Avatar u={u} s={16} /><span>{u.name}</span>
              </button>
            ))}
          </div>}
        </div>
      </div>
      <div className="pd-login-foot">
        <div className="pd-login-ver">Version 2612</div>
        <div>Copyright © 2026 Siemens Polarion AG,</div>
        <button type="button" className="pd-login-privacy">Privacy Statement</button>
      </div>
    </div>
  )
}
