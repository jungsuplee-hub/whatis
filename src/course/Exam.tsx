import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { EXTRA } from './extra'
import { lessonsOf, type Lesson, type Track } from './meta'
import type { QuizItem } from './Quiz'

const CH: Record<string, () => Promise<{ QUIZ: QuizItem[] }>> = {
  cpu: () => import('../CompCh1'), speed: () => import('../CompCh2'), cache: () => import('../CompCh3'), process: () => import('../CompCh4'), sync: () => import('../CompCh5'),
  vmem: () => import('../CompCh6'), io: () => import('../CompCh7'), storage: () => import('../CompCh8'), ha: () => import('../CompCh9'), service: () => import('../CompCh10'),
}
type P = QuizItem & { l: Lesson }
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[b[i], b[j]] = [b[j], b[i]] } return b }
/** 되도록 여러 강의에서 고루 뽑는다 */
const draw = (pool: P[]) => {
  const by = new Map<string, P[]>()
  shuffle(pool).forEach(p => by.set(p.l.id, [...(by.get(p.l.id) ?? []), p]))
  const out: P[] = []
  const groups = shuffle([...by.values()])
  for (let k = 0; out.length < 10 && k < 6; k++) groups.forEach(g => { if (g[k] && out.length < 10) out.push(g[k]) })
  return shuffle(out)
}

export default function Exam({ track, go }: { track: Track; go: (id?: string) => void }) {
  const [pool, setPool] = useState<P[]>([])
  const [set, setSet] = useState<P[]>([])
  const [i, setI] = useState(0)
  const [ans, setAns] = useState<number[]>([])
  const [cur, setCur] = useState<number | null>(null)
  useEffect(() => {
    let live = true
    void Promise.all(lessonsOf(track).map(async l => {
      const q = EXTRA[`${l.track}/${l.id}`]?.quiz ?? (track === 'computer' && CH[l.id] ? (await CH[l.id]()).QUIZ : [])
      return q.map(x => ({ ...x, l }))
    })).then(a => { if (!live) return; const p = a.flat(); setPool(p); setSet(draw(p)) })
    return () => { live = false }
  }, [track])
  if (!set.length) return <div className="aic-loading" role="status">문제를 고르고 있어요.</div>
  const again = () => { setSet(draw(pool)); setI(0); setAns([]); setCur(null) }
  if (i >= set.length) {
    const right = ans.filter((a, k) => a === set[k].answer).length
    const wrong = [...new Map(set.filter((x, k) => ans[k] !== x.answer).map(x => [x.l.id, x.l])).values()]
    return (
      <div className="lx-exam">
        <p className="score">{right}<small> / {set.length}</small></p>
        <h2>{right >= 9 ? '아주 잘 알고 있어요' : right >= 6 ? '큰 흐름은 잡혔어요' : '조금만 더 보면 돼요'}</h2>
        {wrong.length > 0 ? <><p className="lx-p">다시 보면 좋은 강의예요.</p><ul className="lx-ask">{wrong.map(l => <li key={l.id}><button type="button" onClick={() => go(l.id)}>{l.name}<ArrowRight size={16} /></button></li>)}</ul></> : <p className="lx-p">틀린 문제가 없어요. 다른 문제로 한 번 더 풀어 보세요.</p>}
        <div className="lx-cta light"><button type="button" className="main" onClick={again}>새 문제 열 개 풀기</button><button type="button" onClick={() => go()}>코스 첫 화면</button></div>
      </div>
    )
  }
  const x = set[i]
  return (
    <div className="lx-exam aic">
      <p className="prog"><i style={{ width: i / set.length * 100 + '%' }} /></p>
      <p className="who">{i + 1} / {set.length}<span>{x.l.name}</span></p>
      <h2>{x.q}</h2>
      <div className="aic-opts" role="group" aria-label="보기">
        {x.options.map((o, k) => <button key={o} type="button" disabled={cur !== null} className={'aic-opt' + (cur !== null && k === x.answer ? ' right' : '') + (cur === k && k !== x.answer ? ' wrong' : '')} onClick={() => setCur(k)}>{o}</button>)}
      </div>
      <div aria-live="polite">{cur !== null && <>
        <p className="aic-fb"><b className={cur === x.answer ? 'ok' : 'no'}>{cur === x.answer ? '맞아요. ' : '아쉬워요. '}</b>{x.why}</p>
        <div className="lx-cta light"><button type="button" className="main" onClick={() => { setAns([...ans, cur]); setCur(null); setI(i + 1) }}>{i === set.length - 1 ? '결과 보기' : '다음 문제'} <ArrowRight size={18} /></button></div>
      </>}</div>
    </div>
  )
}
