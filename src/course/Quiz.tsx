import { useState } from 'react'
import { update } from './store'

export type QuizItem = { q: string; options: string[]; answer: number; why: string }

export function Quiz({ id, items, title }: { id: string; items: QuizItem[]; title?: string }) {
  const [picked, setPicked] = useState<(number | null)[]>(items.map(() => null))
  const done = picked.filter(p => p !== null).length
  const right = picked.filter((p, i) => p === items[i].answer).length
  const pick = (qi: number, oi: number) => {
    const next = picked.map((x, xi) => (xi === qi ? oi : x))
    setPicked(next)
    if (next.every(p => p !== null)) update(s => ({ quiz: { ...s.quiz, [id]: [next.filter((p, i) => p === items[i].answer).length, items.length] } }))
  }
  return (
    <section className="cc-quiz lx-quiz" aria-label="확인 문제">
      <h2 data-toc="확인 문제">{title ?? `확인 문제 ${items.length}개`}</h2>
      {items.map((it, qi) => {
        const p = picked[qi]
        return (
          <div key={it.q} className="cc-q">
            <p className="aic-q"><b>{qi + 1}.</b> {it.q}</p>
            <div className="aic-opts" role="group" aria-label={`${qi + 1}번 보기`}>
              {it.options.map((o, oi) => <button key={o} type="button" disabled={p !== null} className={'aic-opt' + (p !== null && oi === it.answer ? ' right' : '') + (p === oi && oi !== it.answer ? ' wrong' : '')} onClick={() => pick(qi, oi)}>{o}</button>)}
            </div>
            {p !== null && <p className="aic-fb"><b className={p === it.answer ? 'ok' : 'no'}>{p === it.answer ? '맞아요. ' : '아쉬워요. '}</b>{it.why}</p>}
          </div>
        )
      })}
      <div className="aic-row">
        <span className="aic-note small" aria-live="polite">{done === items.length ? `${items.length}문제 중 ${right}문제를 맞혔어요.` : `${done} / ${items.length} 풀었어요.`}</span>
        {done > 0 && <button type="button" className="aic-btn ghost" onClick={() => setPicked(items.map(() => null))}>다시 풀기</button>}
      </div>
    </section>
  )
}
