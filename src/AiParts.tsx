import { Children, isValidElement } from 'react'
import type { ReactNode } from 'react'
import { Fig } from './course/Fig'
import { CLIP } from './course/clips'

/* ----------------------------------------------------------- shared bits */

export function Analogy({ children }: { children: ReactNode }) {
  return <div className="aic-callout"><p>{children}</p></div>
}

/** 한 주제. 짝이 되는 짧은 그림이 있으면 첫 문단 바로 뒤에 넣는다 */
export function Block({ title, children, fig }: { no?: string; title: string; children: ReactNode; fig?: string }) {
  const of = fig ?? CLIP[title]
  const kids = Children.toArray(children)
  const first = isValidElement(kids[0]) && kids[0].type === 'p' ? 1 : 0
  return (
    <section className="aic-lesson">
      <h2>{title}</h2>
      {of ? <>{kids.slice(0, first)}<Fig of={of} />{kids.slice(first)}</> : children}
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
