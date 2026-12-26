import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ExternalLink, Search, X } from 'lucide-react'
import '../course/course.css'
import './now.css'
import { LESSONS } from '../course/meta'
import { CHECKED, COUNT, GROUPS, KINDS, MOVED, type Kind, type Service } from './services'
import { COMPANY_COUNT, LAYERS } from './companies'
import { TECH, TECH_COUNT, YEAR } from './tech'
import News from './News'

type Go = (id?: string) => void
export type NowProps = { id?: string; go: Go; lesson: (id: string) => void }
const TABS: [string, string][] = [['', '오늘 뉴스'], ['services', '서비스'], ['companies', '업체'], ['tech', '기술']]
const day = (s: string) => { const [y, m, d] = s.split('-').map(Number); return `${y}년 ${m}월 ${d}일` }
const norm = (s: string) => s.toLowerCase().replace(/[\s.,·()'"-]/g, '')

export default function Now({ id, go, lesson }: NowProps) {
  const [tab, sub] = (id || '').split('/')
  const page = TABS.some(t => t[0] === tab) ? tab : ''
  const kind = page === 'services' ? KINDS.find(k => k.id === sub) : undefined
  useEffect(() => {
    document.title = (kind ? kind.name : { '': 'AI 뉴스', services: 'AI 서비스 찾기', companies: 'AI 업체 지도', tech: '요즘 AI 기술' }[page]) + ' | 요즘 AI | whatis.'
  }, [page, kind])
  return (
    <div className="lx nw">
      <nav className="nw-tabs" aria-label="요즘 AI 메뉴"><div className="lx-in">
        {TABS.map(([k, t]) => <button key={k} type="button" aria-current={page === k ? 'page' : undefined} onClick={() => go(k || undefined)}>{t}</button>)}
      </div></nav>
      {page === '' && <News date={/^\d{4}-\d\d-\d\d$/.test(tab) ? tab : undefined} go={go} />}
      {page === 'services' && (kind ? <KindPage key={kind.id} k={kind} go={go} lesson={lesson} /> : <Services go={go} />)}
      {page === 'companies' && <Companies at={sub} go={go} />}
      {page === 'tech' && <TechPage at={sub} lesson={lesson} />}
    </div>
  )
}

const Out = ({ href, children, label }: { href: string; children: ReactNode; label?: string }) => <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>{children}</a>

/* ------------------------------------------------------------------ 서비스 */

const FLAGS: [string, string, (s: Service) => boolean][] = [
  ['h', '한국어 화면', s => s.f.includes('h')],
  ['f', '무료로 시작', s => s.f.includes('f')],
  ['k', '한국 회사', s => s.c === '한국'],
  ['o', '내려받아 쓰기', s => s.f.includes('o')],
]
const marks = (s: Service) => FLAGS.filter(([k, , f]) => k !== 'k' && f(s)).map(([, t]) => t)

function Row({ s, kind, go }: { s: Service; kind?: Kind; go?: Go }) {
  return (
    <li className="nw-row">
      <div className="who"><h3><Out href={s.u}>{s.n}<ExternalLink size={14} aria-label="새 창" /></Out></h3><p>{[s.by, s.c].filter(Boolean).join(', ')}</p></div>
      <div className="what"><p>{s.d}</p><p className="when"><b>이럴 때</b>{s.w}</p></div>
      <div className="tag">{marks(s).map(m => <span key={m}>{m}</span>)}{kind && go && <button type="button" onClick={() => go('services/' + kind.id)}>{kind.name} 모두 보기</button>}</div>
    </li>
  )
}

function Services({ go }: { go: Go }) {
  const [q, setQ] = useState('')
  const [on, setOn] = useState<string[]>([])
  const box = useRef<HTMLInputElement>(null)
  const hit = useMemo(() => {
    const n = norm(q)
    if (!n && !on.length) return null
    const out: { k: Kind; list: Service[] }[] = []
    for (const k of KINDS) {
      const whole = n.length > 1 && norm(k.name + k.ask).includes(n)
      const list = k.list.filter(s => on.every(f => FLAGS.find(x => x[0] === f)![2](s)) && (!n || whole || norm(s.n + s.by + s.d + s.w).includes(n)))
      if (list.length) out.push({ k, list })
    }
    return out
  }, [q, on])
  const total = hit?.reduce((a, x) => a + x.list.length, 0) ?? 0
  return (
    <>
      <div className="lx-band slim"><div className="lx-in">
        <h1>무엇을 하고 싶으세요?</h1>
        <p className="lx-lead">노래, 영상, 회의록, 코딩까지. 하고 싶은 일을 고르면 쓸 만한 서비스를 보여 드려요.</p>
        <div className="nw-find">
          <label><Search size={20} aria-hidden="true" /><input ref={box} type="text" inputMode="search" value={q} onChange={e => setQ(e.target.value)} placeholder="예: 노래, 자막, 번역, Suno" aria-label="AI 서비스 찾기" />{q && <button type="button" aria-label="지우기" onClick={() => { setQ(''); box.current?.focus() }}><X size={18} /></button>}</label>
          <div role="group" aria-label="조건">{FLAGS.map(([k, t]) => <button key={k} type="button" aria-pressed={on.includes(k)} onClick={() => setOn(o => o.includes(k) ? o.filter(x => x !== k) : [...o, k])}>{t}</button>)}</div>
        </div>
      </div></div>
      <div className="lx-in nw-body">
        <p className="nw-count" role="status">{hit ? (total ? `서비스 ${total}개를 찾았어요` : '맞는 서비스가 없어요. 다른 말로 찾거나 조건을 줄여 보세요.') : `${KINDS.length}가지 일, 서비스 ${COUNT}개`}</p>
        {hit ? hit.map(({ k, list }) => (
          <section key={k.id} className="nw-kind"><h2>{k.name}</h2><ul>{list.map(s => <Row key={s.n} s={s} kind={list.length < k.list.length ? k : undefined} go={go} />)}</ul></section>
        )) : GROUPS.map((g, i) => (
          <section key={g} className="nw-group">
            <h2>{g}</h2>
            <ul>{KINDS.filter(k => k.g === i).map(k => (
              <li key={k.id}><button type="button" onClick={() => go('services/' + k.id)}><b>{k.ask}</b><span>{k.list.slice(0, 3).map(s => s.n).join(', ')} 외 {k.list.length - 3}곳</span></button></li>
            ))}</ul>
          </section>
        ))}
        {!hit && <section className="nw-moved" id="moved">
          <h2>이름이 바뀌거나 문을 닫은 곳</h2>
          <p className="lx-p">AI 서비스는 이름과 주인이 자주 바뀌어요. 예전 글에서 본 이름이 안 보이면 여기서 찾아보세요.</p>
          <dl>{MOVED.map(m => <div key={m.from}><dt>{m.from}<ArrowRight size={15} aria-label="지금은" /><b className={m.to === '문 닫음' ? 'off' : ''}>{m.to}</b></dt><dd><small>{m.when}</small>{m.d}</dd></div>)}</dl>
        </section>}
        <Foot />
      </div>
    </>
  )
}

function KindPage({ k, go, lesson }: { k: Kind; go: Go; lesson: (id: string) => void }) {
  const i = KINDS.indexOf(k)
  const l = LESSONS.find(x => x.track === 'general' && x.id === k.lesson)
  const near = KINDS.filter(x => x.g === k.g && x !== k)
  const next = KINDS[(i + 1) % KINDS.length]
  return (
    <>
      <div className="lx-band slim"><div className="lx-in">
        <nav className="lx-crumb" aria-label="현재 위치"><button type="button" onClick={() => go('services')}><ArrowLeft size={15} /> 하고 싶은 일</button><span>{GROUPS[k.g]}</span></nav>
        <h1>{k.name}</h1>
        <p className="lx-lead">{k.tip}</p>
      </div></div>
      <div className="lx-in nw-body">
        <section className="nw-kind"><ul>{k.list.map(s => <Row key={s.n} s={s} />)}</ul></section>
        <section className="nw-care"><h2>조심할 점</h2><p>{k.care}</p></section>
        <div className="nw-after">
          {l && <button type="button" onClick={() => lesson(l.id)}><small>원리가 궁금하면</small><b>{l.name} 강의</b><ArrowRight size={18} /></button>}
          <button type="button" onClick={() => go('services/' + next.id)}><small>다음</small><b>{next.name}</b><ArrowRight size={18} /></button>
        </div>
        {near.length > 0 && <p className="nw-near"><span>{GROUPS[k.g]}</span>{near.map(x => <button key={x.id} type="button" onClick={() => go('services/' + x.id)}>{x.name}</button>)}</p>}
        <Foot />
      </div>
    </>
  )
}

const Foot = () => <p className="lx-foot">{day(CHECKED)}에 공식 홈페이지를 확인했어요. 자동 확인을 막아 둔 스무 곳 남짓은 주소가 살아 있는지만 봤어요. "무료로 시작"은 무료 요금제나 체험이 있다는 뜻이고, 한도와 값은 자주 바뀌니 가입 전에 한 번 더 보세요.</p>

/* -------------------------------------------------------------------- 업체 */

function Companies({ at, go }: { at?: string; go: Go }) {
  const [q, setQ] = useState('')
  const n = norm(q)
  const shown = LAYERS.map(l => ({ l, list: l.list.filter(c => !n || norm(c.n + c.key + c.d + c.c + (c.now || '')).includes(n)) })).filter(x => x.list.length)
  const jump = (id: string) => document.getElementById('nw-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  useEffect(() => { if (at) window.setTimeout(() => jump(at), 60) }, [at])
  const bar = (id: string) => { const l = LAYERS.find(x => x.id === id)!; return <button type="button" onClick={() => jump(id)}><b>{l.name}</b><span>{l.list.slice(0, 4).map(c => c.n.replace(/ \(.*/, '')).join(', ')}</span></button> }
  return (
    <>
      <div className="lx-band slim"><div className="lx-in nw-stackwrap">
        <div>
          <h1>챗봇 하나 아래에 회사가 층층이 쌓여 있어요</h1>
          <p className="lx-lead">위층은 아래층 없이는 못 서요. 칩이 모자라면 클라우드가 비싸지고, 그러면 모델과 서비스 값도 올라요. 층을 눌러 어떤 회사가 있는지 보세요.</p>
        </div>
        <div className="nw-stack" aria-label="AI 산업의 층">
          <div className="top"><button type="button" onClick={() => go('services')}><b>우리가 쓰는 서비스</b><span>챗봇, 음악, 영상, 코딩. 서비스 {COUNT}개 보러 가기</span></button></div>
          {['tool', 'model', 'cloud', 'chip'].map(x => <div key={x}>{bar(x)}</div>)}
          <div className="side">{['lab', 'robot', 'korea'].map(x => <div key={x}>{bar(x)}</div>)}</div>
        </div>
      </div></div>
      <div className="lx-in nw-body">
        <div className="nw-find light"><label><Search size={20} aria-hidden="true" /><input type="text" inputMode="search" value={q} onChange={e => setQ(e.target.value)} placeholder={`회사 ${COMPANY_COUNT}곳에서 찾기`} aria-label="AI 회사 찾기" />{q && <button type="button" aria-label="지우기" onClick={() => setQ('')}><X size={18} /></button>}</label></div>
        {!shown.length && <p className="nw-count" role="status">맞는 회사가 없어요. 제품 이름으로도 찾아보세요.</p>}
        {shown.map(({ l, list }) => (
          <section key={l.id} id={'nw-' + l.id} className="nw-layer">
            <header><h2>{l.name}</h2><p>{l.what}. {l.why}</p></header>
            <ul>{list.map(c => <li key={c.n}><h3><Out href={c.u}>{c.n}<ExternalLink size={13} aria-label="새 창" /></Out></h3><p className="key">{c.key}<span>{c.c}</span></p><p>{c.d}</p>{c.now && <p className="nowp">{c.now}</p>}</li>)}</ul>
          </section>
        ))}
        <p className="lx-foot">{day(CHECKED)} 기준이에요. 사업 관계와 소유 구조는 자주 바뀌고, 투자를 권하는 자료가 아니에요.</p>
      </div>
    </>
  )
}

/* -------------------------------------------------------------------- 기술 */

function TechPage({ at, lesson }: { at?: string; lesson: (id: string) => void }) {
  useEffect(() => { if (at) window.setTimeout(() => document.getElementById('nw-' + at)?.scrollIntoView({ block: 'start' }), 60) }, [at])
  return (
    <>
      <div className="lx-band slim"><div className="lx-in">
        <h1>답하던 AI가 이제 일을 끝내요</h1>
        <p className="lx-lead">요즘 뉴스에 자주 나오는 기술 {TECH_COUNT}가지를 짧게 풀었어요. 무엇이 달라졌는지만 여기서 보고, 원리는 강의에서 이어 보세요.</p>
      </div></div>
      <div className="lx-in nw-body">
        {TECH.map(g => (
          <section key={g.name} className="nw-tech">
            <header><h2>{g.name}</h2><p>{g.desc}</p></header>
            <div>{g.list.map(t => {
              const l = LESSONS.find(x => x.track === 'general' && x.id === t.lesson)
              return (
                <article key={t.id} id={'nw-' + t.id}>
                  <h3>{t.name}<small lang="en">{t.en}</small></h3>
                  <p className="one">{t.one}</p>
                  <p>{t.body}</p>
                  <p className="see"><b>만나는 곳</b>{t.see}</p>
                  <p className="go">{l && <button type="button" onClick={() => lesson(l.id)}>{l.name} 강의<ArrowRight size={15} /></button>}{t.ref && <Out href={t.ref[1]}>{t.ref[0]}<ExternalLink size={13} aria-label="새 창" /></Out>}</p>
                </article>
              )
            })}</div>
          </section>
        ))}
        <section className="nw-year">
          <h2>2026년에 있었던 일</h2>
          <ol>{YEAR.map(([d, t, u]) => <li key={d + t}><time>{d}</time>{u ? <Out href={u}>{t}<ExternalLink size={13} aria-label="새 창" /></Out> : <span>{t}</span>}</li>)}</ol>
        </section>
        <p className="lx-foot">{day(CHECKED)} 기준이에요. 외국 회사 발표는 현지 날짜로 적었어요.</p>
      </div>
    </>
  )
}
