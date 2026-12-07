import { useState } from 'react'
import type { ReactNode } from 'react'

/** 장 머리에 붙는 책 쪽수 안내 */
export function PageRef({ pages }: { pages: string }) {
  return <p className="cc-pageref">이 장은 교재 {pages}를 바탕으로 다시 정리했어요.</p>
}

/** 책의 설명을 바로잡거나 덧붙일 때 쓰는 알림 */
export function BookNote({ children }: { children: ReactNode }) {
  return <p className="cc-booknote"><b>책과 함께 보세요</b>{children}</p>
}

/* --------------------------------------------------------------- 시험 정리 */

export type ExamItem = { term: string; def: string; points: string[]; note?: string }

export function ExamSheet({ items, children }: { items: ExamItem[]; children?: ReactNode }) {
  return (
    <section className="cc-exam">
      <h3>교재 용어로 정리한 상세 내용 (시험 대비)</h3>
      <div className="cc-examgrid">
        {items.map(it => (
          <article key={it.term} className="cc-examcard">
            <h3>{it.term}</h3>
            <p className="def">{it.def}</p>
            <ul>{it.points.map(p => <li key={p}>{p}</li>)}</ul>
            {it.note && <p className="note">{it.note}</p>}
          </article>
        ))}
      </div>
      {children}
    </section>
  )
}

export function CompareTable({ caption, head, rows }: { caption: string; head: string[]; rows: string[][] }) {
  return (
    <div className="aic-tablewrap cc-compare">
      <table className="aic-table">
        <caption>{caption}</caption>
        <thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r[0]}>
              <th scope="row">{r[0]}</th>
              {r.slice(1).map((c, i) => <td key={i}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ---------------------------------------------------------- 면접 한 줄 답 */

export type InterviewItem = { q: string; a: string }

export function Interview({ items }: { items: InterviewItem[] }) {
  return (
    <section className="cc-interview">
      <span className="aic-eyebrow">면접에서는 이렇게</span>
      <h2>먼저 내 말로 답해 보고, 눌러서 비교해 보세요</h2>
      {items.map(it => (
        <details key={it.q} className="cc-ans">
          <summary>Q. {it.q}</summary>
          <p>{it.a}</p>
        </details>
      ))}
    </section>
  )
}

/* -------------------------------------------------- 더 깊이 (원하는 사람만) */

export function Deeper({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <details className="cc-deeper">
      <summary><b>{title}</b><span>{hint ?? '필요한 분만 펼쳐 보세요. 건너뛰어도 다음 장을 보는 데 문제없어요.'}</span></summary>
      <div className="cc-deeper-body">{children}</div>
    </details>
  )
}

/* ------------------------------------------------------------------- 퀴즈 */

export type QuizItem = { q: string; options: string[]; answer: number; why: string }

export function MiniQuiz({ id, items }: { id: string; items: QuizItem[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(items.map(() => null))
  const done = picked.filter(p => p !== null).length
  const right = picked.filter((p, i) => p === items[i].answer).length
  return (
    <section className="cc-quiz" aria-labelledby={id + '-title'}>
      <span className="aic-eyebrow">스스로 점검</span>
      <h2 id={id + '-title'}>{items.length}문제로 확인해요</h2>
      {items.map((it, qi) => {
        const p = picked[qi]
        return (
          <div key={qi} className="cc-q">
            <p className="aic-q"><b>{qi + 1}.</b> {it.q}</p>
            <div className="aic-opts" role="group" aria-label={`${qi + 1}번 보기`}>
              {it.options.map((o, oi) => (
                <button
                  key={oi}
                  type="button"
                  className={'aic-opt' + (p !== null && oi === it.answer ? ' right' : '') + (p === oi && oi !== it.answer ? ' wrong' : '')}
                  disabled={p !== null}
                  onClick={() => setPicked(picked.map((x, xi) => (xi === qi ? oi : x)))}
                >{o}</button>
              ))}
            </div>
            {p !== null && (
              <p className="aic-fb"><b className={p === it.answer ? 'ok' : 'no'}>{p === it.answer ? '맞아요. ' : '아쉬워요. '}</b>{it.why}</p>
            )}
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

/* ---------------------------------------------------- 그림 칩 (작은 도식) */

const SEP = new Set(['→', '←', '⇄', '↔', '+', '=', '|', '…', '×', '↓', '↑', '—', '÷'])

/** ['CPU', '→', '캐시'] 처럼 낱말과 화살표로 작은 도식을 만든다 */
export function Chips({ parts }: { parts: string[] }) {
  return (
    <span className="cc-chips" aria-label={parts.join(' ')}>
      {parts.map((p, i) => (SEP.has(p) ? <i key={i} aria-hidden="true">{p}</i> : <b key={i}>{p}</b>))}
    </span>
  )
}

/* ------------------------------------------------- 그림으로 정리 (카드) */

export type PicCard = { pic: string[]; t: string; d: string }

export function PicSummary({ items }: { items: PicCard[] }) {
  return (
    <section className="cc-pics">
      <span className="aic-eyebrow">그림으로 정리</span>
      <h2>이 장을 카드 {items.length}장으로</h2>
      <div className="cc-picgrid">
        {items.map(c => (
          <article key={c.t} className="cc-pic">
            <div className="pic"><Chips parts={c.pic} /></div>
            <h3>{c.t}</h3>
            <p>{c.d}</p>
          </article>
        ))}
      </div>
    </section>
  )
}

/* ------------------------------------------------------ 그림 비교 카드 */

export type Side = { tag: string; title: string; pic?: ReactNode; points: string[]; good?: string; bad?: string }

export function Vs({ sides, label }: { sides: Side[]; label: string }) {
  return (
    <div className={'cc-vs n' + sides.length} role="group" aria-label={label}>
      {sides.map(s => (
        <article key={s.title} className="cc-vscard">
          <span className="cc-vstag">{s.tag}</span>
          <h3>{s.title}</h3>
          {s.pic && <div className="cc-vspic">{s.pic}</div>}
          <ul>{s.points.map(p => <li key={p}>{p}</li>)}</ul>
          {s.good && <p className="good"><b>좋은 점</b>{s.good}</p>}
          {s.bad && <p className="bad"><b>아쉬운 점</b>{s.bad}</p>}
        </article>
      ))}
    </div>
  )
}

/* ---------------------------------------------------------- 단계 흐름 */

export type FlowStep = { t: string; d: string }

export function StepFlow({ steps, label }: { steps: FlowStep[]; label: string }) {
  const [i, setI] = useState(0)
  const last = steps.length - 1
  return (
    <div className="aic-panel">
      <ol className="cc-flow" aria-label={label}>
        {steps.map((s, k) => (
          <li key={s.t} className={k === i ? 'on' : k < i ? 'done' : ''}>
            <button type="button" aria-pressed={k === i} onClick={() => setI(k)}><b>{k + 1}</b><span>{s.t}</span></button>
          </li>
        ))}
      </ol>
      <p className="cc-msg" aria-live="polite"><b>{i + 1}단계</b>{steps[i].d}</p>
      <div className="aic-row">
        <button type="button" className="aic-btn" disabled={i === last} onClick={() => setI(i + 1)}>다음 단계</button>
        <button type="button" className="aic-btn ghost" disabled={i === 0} onClick={() => setI(0)}>처음부터</button>
      </div>
    </div>
  )
}
