import type { ReactNode } from 'react'

/* ----------------------------------------------------------- shared bits */

export function Head({ tag, title, lead }: { tag: string; title: string; lead: string }) {
  return (
    <header className="aic-hero deep">
      <span className="aic-eyebrow">{tag}</span>
      <h1>{title}</h1>
      <p className="aic-lead">{lead}</p>
    </header>
  )
}

export function Analogy({ children }: { children: ReactNode }) {
  return <div className="aic-callout"><p>{children}</p></div>
}

export function Block({ no, title, children }: { no: string; title: string; children: ReactNode }) {
  return (
    <section className="aic-lesson">
      <span className="aic-eyebrow">{no}</span>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

export function Takeaways({ items }: { items: string[] }) {
  return (
    <section className="aic-take">
      <h2>핵심만 다시 정리하면</h2>
      <ul>{items.map(t => <li key={t}>{t}</li>)}</ul>
    </section>
  )
}

export function Terms({ items }: { items: [string, string][] }) {
  return (
    <section className="aic-terms">
      <h2>이 실습에서 만난 용어</h2>
      <dl>
        {items.map(([t, d]) => (
          <div key={t}><dt>{t}</dt><dd>{d}</dd></div>
        ))}
      </dl>
    </section>
  )
}

export function Pill({ tone, children }: { tone: 'good' | 'warn' | 'bad' | 'info'; children: ReactNode }) {
  return <span className={'aic-pill ' + tone}>{children}</span>
}

export function Switch({ id, label, hint, checked, onChange }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="aic-switch" htmlFor={id}>
      <input id={id} type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span className="box" aria-hidden="true" />
      <span className="txt"><b>{label}</b>{hint && <small>{hint}</small>}</span>
    </label>
  )
}
