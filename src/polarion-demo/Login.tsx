import { useState, type FormEvent } from 'react'
import { useStore } from './store'
import { Avatar, I } from './ui'

/**
 * Polarion ALM 2612 log-in screen – matches the layout and Siemens iX styling of
 * the real product sign-in page. Authentication is simulated: any user name from
 * the sample project signs you in (default amorgan / Alex Morgan). The screen is
 * shown once per browser session (sessionStorage) and again after "Log Out".
 */
export function Login() {
  const { db, login } = useStore()
  const [user, setUser] = useState('amorgan')
  const [pw, setPw] = useState('polarion')
  const [keep, setKeep] = useState(true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const signIn = (id: string) => {
    const known = db.users.find(u => u.id === id.trim().toLowerCase() || u.name.toLowerCase() === id.trim().toLowerCase())
    setBusy(true)
    window.setTimeout(() => login(known ? known.id : 'amorgan'), 600)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!user.trim()) { setErr('Please enter your user name.'); return }
    if (!pw) { setErr('Please enter your password.'); return }
    setErr('')
    signIn(user)
  }

  return (
    <div className="pd-login">
      <div className="pd-login-stage">
        <div className="pd-login-card">
          <div className="pd-login-head">
            <div className="pd-login-logo">
              <span className="pd-login-dot" />Polarion<span className="pd-login-alm">ALM</span>
            </div>
            <div className="pd-login-select">
              <select aria-label="Language" defaultValue="en">
                <option value="en">English</option>
                <option value="de">Deutsch</option>
                <option value="ja">日本語</option>
                <option value="zh">中文</option>
              </select>
            </div>
          </div>

          <h1 className="pd-login-title">Log in to Polarion</h1>

          <form onSubmit={submit} className="pd-login-form" autoComplete="off">
            <label className="pd-login-lbl" htmlFor="pd-login-user">User</label>
            <div className="pd-login-input">
              <I n="me" />
              <input id="pd-login-user" value={user} spellCheck={false}
                onChange={e => { setUser(e.target.value); setErr('') }} placeholder="User name" autoFocus />
            </div>

            <label className="pd-login-lbl" htmlFor="pd-login-pw">Password</label>
            <div className="pd-login-input">
              <I n="lock" />
              <input id="pd-login-pw" type="password" value={pw}
                onChange={e => { setPw(e.target.value); setErr('') }} placeholder="Password" />
            </div>

            <label className="pd-login-keep">
              <input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} />
              <span>Keep me logged in</span>
            </label>

            {err && <div className="pd-login-err" role="alert"><I n="warn" />{err}</div>}

            <button type="submit" className="pd-login-btn" disabled={busy}>
              {busy ? 'Signing in…' : 'Log In'}
            </button>
            <div className="pd-login-links">
              <a href="#" onClick={e => { e.preventDefault() }}>Forgot your password?</a>
            </div>
          </form>

          <div className="pd-login-demo">
            <div className="pd-login-demo-hd">Sign in as a sample project member</div>
            <div className="pd-login-chips">
              {db.users.slice(0, 8).map(u => (
                <button type="button" key={u.id} className="pd-login-chip" disabled={busy}
                  title={`${u.name} · ${u.role} · ${u.license} license`} onClick={() => { setUser(u.id); signIn(u.id) }}>
                  <Avatar u={u} s={18} /><span>{u.name.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pd-login-foot">
          <div className="pd-login-ver">Polarion ALM 2612 · build 2612.0 · PostgreSQL · Subversion</div>
          <div className="pd-login-note">Interactive demonstration — fictitious sample data, not a live Polarion server.</div>
          <div className="pd-login-siemens">SIEMENS</div>
        </div>
      </div>
    </div>
  )
}
