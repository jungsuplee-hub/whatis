import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'

type Src = { s: string; u: string }
type Story = { t: string; c: string; l: Src[]; g?: string; w?: string; kr?: 1 }
type Day = { d: string; at: string; read: number; src: number; ai: boolean; lead: string; stories: Story[]; more: Story[] }
type Index = { at: string; days: { d: string; n: number; m: number; top: string[] }[] }

const CATS: [string, string][] = [['model', '새 모델'], ['service', '서비스'], ['biz', '회사와 투자'], ['chip', '칩과 로봇'], ['policy', '정책과 안전'], ['paper', '연구']]
const label = (c: string) => CATS.find(x => x[0] === c)?.[1] ?? '소식'
const WEEK = ['일', '월', '화', '수', '목', '금', '토']
const parse = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
const ok = (u: string) => /^https:\/\//.test(u)
const cache = new Map<string, Day>()

async function load<T>(f: string, fresh: boolean): Promise<T> {
  // 오늘 파일은 하루 세 번 바뀌므로 10분마다 새로 받는다
  const r = await fetch(import.meta.env.BASE_URL + 'news/' + f + (fresh ? '?t=' + Math.floor(Date.now() / 6e5) : ''))
  if (!r.ok) throw new Error(String(r.status))
  return r.json() as Promise<T>
}
async function loadDay(d: string, last: string) {
  const c = cache.get(d)
  if (c) return c
  const j = await load<Day>(d + '.json', d === last)
  if (d !== last) cache.set(d, j)
  return j
}
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date())
const clock = (iso: string) => { const m = /T(\d\d):(\d\d)/.exec(iso); if (!m) return ''; const h = +m[1]; return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시 ${+m[2]}분` }

function Links({ s }: { s: Story }) {
  return <p className="src">{s.l.filter(x => ok(x.u)).map(x => <a key={x.u} href={x.u} target="_blank" rel="noopener noreferrer">{x.s}</a>)}</p>
}
const Head = ({ s }: { s: Story }) => ok(s.l[0]?.u ?? '') ? <a href={s.l[0].u} target="_blank" rel="noopener noreferrer">{s.t}</a> : <>{s.t}</>

export default function News({ date, go }: { date?: string; go: (id?: string) => void }) {
  const [idx, setIdx] = useState<Index | null>(null)
  const [day, setDay] = useState<Day | null>(null)
  const [err, setErr] = useState('')
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [old, setOld] = useState<Day[] | null>(null)
  const strip = useRef<HTMLDivElement>(null)
  const last = idx?.days[0]?.d ?? ''
  const cur = date || last

  const start = useCallback(() => {
    setErr('')
    load<Index>('index.json', true).then(setIdx).catch(() => setErr('index'))
  }, [])
  useEffect(start, [start])
  useEffect(() => {
    if (!idx || !cur) return
    let live = true
    setErr('')
    loadDay(cur, last).then(j => { if (live) setDay(j) }).catch(() => { if (live) { setDay(null); setErr('day') } })
    return () => { live = false }
  }, [idx, cur, last])
  useEffect(() => {
    const el = strip.current?.querySelector<HTMLElement>('[aria-current]')
    if (el && strip.current) strip.current.scrollLeft = el.offsetLeft - strip.current.clientWidth / 2 + el.clientWidth / 2
  }, [idx, cur])
  // 찾기를 처음 쓸 때만 지난 한 달 치를 받아 온다
  const finding = q.trim().length > 1
  useEffect(() => {
    if (!finding || old || !idx) return
    let live = true
    Promise.allSettled(idx.days.slice(0, 31).map(x => loadDay(x.d, last))).then(r => { if (live) setOld(r.flatMap(x => x.status === 'fulfilled' ? [x.value] : [])) })
    return () => { live = false }
  }, [finding, old, idx, last])

  const found = useMemo(() => {
    if (!finding || !old) return null
    const n = q.trim().toLowerCase()
    return old.flatMap(d => [...d.stories, ...d.more].filter(s => (s.t + ' ' + (s.g ?? '') + ' ' + s.l.map(x => x.s).join(' ')).toLowerCase().includes(n)).map(s => ({ d: d.d, s }))).slice(0, 80)
  }, [finding, old, q])

  const i = idx?.days.findIndex(x => x.d === cur) ?? -1
  const newer = i > 0 ? idx!.days[i - 1].d : ''
  const older = idx && i >= 0 && i < idx.days.length - 1 ? idx.days[i + 1].d : ''
  const move = (d: string) => go(d === last ? undefined : d)
  const pick = (s: Story) => cat === 'all' || (cat === 'kr' ? !!s.kr : s.c === cat)
  const has = (c: string) => day ? [...day.stories, ...day.more].filter(s => c === 'all' || (c === 'kr' ? s.kr : s.c === c)).length : 0
  const main = day?.stories.filter(pick) ?? []
  const more = day?.more.filter(pick) ?? []
  const D = cur ? parse(cur) : null
  const late = idx && Date.now() - Date.parse(idx.at) > 36 * 36e5

  return (
    <>
      <div className="lx-band slim nw-news"><div className="lx-in">
        <div className="nw-date">
          <button type="button" aria-label="하루 전" disabled={!older} onClick={() => move(older)}><ChevronLeft size={22} /></button>
          <h1>{D ? <>{D.getMonth() + 1}월 {D.getDate()}일 {WEEK[D.getDay()]}요일</> : 'AI 뉴스'}{cur && cur === today() && <small>오늘</small>}</h1>
          <button type="button" aria-label="하루 뒤" disabled={!newer} onClick={() => move(newer)}><ChevronRight size={22} /></button>
        </div>
        <p className="nw-lead">{day?.lead || (day ? '이날 모은 AI 소식이에요.' : err ? '' : '뉴스를 불러오고 있어요.')}</p>
        {day && <p className="nw-when">글 {day.read}개를 읽고 골랐어요. {day.at.startsWith(day.d) && clock(day.at) + '에 정리했어요.'}{late && ' 그 뒤로는 새로 모으지 못했어요.'}</p>}
        {idx && <div className="nw-strip" ref={strip}>{[...idx.days.slice(0, 31)].reverse().map(x => { const w = parse(x.d); return <button key={x.d} type="button" aria-current={x.d === cur ? 'date' : undefined} aria-label={`${w.getMonth() + 1}월 ${w.getDate()}일, 소식 ${x.n + x.m}개`} onClick={() => move(x.d)}><small>{WEEK[w.getDay()]}</small>{w.getMonth() + 1}/{w.getDate()}</button> })}</div>}
      </div></div>

      <div className="lx-in nw-body">
        {err && <div className="nw-err" role="alert"><p>{err === 'day' ? '이 날짜의 뉴스가 없어요.' : '뉴스를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'}</p><button type="button" onClick={() => err === 'day' ? go() : start()}>{err === 'day' ? '가장 최근 뉴스 보기' : '다시 불러오기'}</button></div>}
        {day && !err && <>
          <div className="nw-filter">
            <div role="group" aria-label="갈래">{[['all', '모두'] as [string, string], ...CATS, ['kr', '한국'] as [string, string]].filter(([c]) => has(c)).map(([c, t]) => <button key={c} type="button" aria-pressed={!finding && cat === c} onClick={() => { setCat(c); setQ('') }}>{t}<small>{has(c)}</small></button>)}</div>
            <label><Search size={17} aria-hidden="true" /><input type="text" inputMode="search" value={q} onChange={e => setQ(e.target.value)} placeholder="지난 뉴스 찾기" aria-label="지난 한 달 뉴스 찾기" />{q && <button type="button" aria-label="지우기" onClick={() => setQ('')}><X size={16} /></button>}</label>
          </div>
          {finding ? <section className="nw-found">
            <p className="nw-count" role="status">{!found ? '지난 뉴스를 찾고 있어요.' : found.length ? `지난 한 달에서 ${found.length}개를 찾았어요` : '지난 한 달 뉴스에는 없어요.'}</p>
            <ul className="nw-more one">{found?.map(({ d, s }) => <li key={d + s.l[0]?.u}><small>{parse(d).getMonth() + 1}월 {parse(d).getDate()}일, {label(s.c)}</small><h3><Head s={s} /></h3>{s.g && <p>{s.g}</p>}<Links s={s} /></li>)}</ul>
          </section> : <>
            {main.length > 0 && <ol className="nw-list">{main.map((s, k) => (
              <li key={s.l[0]?.u ?? k} className={k === 0 && cat === 'all' ? 'first' : ''}>
                <p className="cat">{label(s.c)}{s.kr && <span>한국</span>}</p>
                <div><h2><Head s={s} /></h2>{s.g && <p className="gist">{s.g}</p>}{s.w && <p className="why"><b>그래서</b>{s.w}</p>}<Links s={s} /></div>
              </li>
            ))}</ol>}
            {more.length > 0 && <section><h2 className="nw-h">그 밖의 소식</h2><ul className="nw-more">{more.map((s, k) => <li key={s.l[0]?.u ?? k}><small>{label(s.c)}</small><h3><Head s={s} /></h3><Links s={s} /></li>)}</ul></section>}
          </>}
        </>}
        <section className="nw-how">
          <h2>이 뉴스는 이렇게 만들어요</h2>
          <p>서버가 매일 아침 7시, 낮 1시, 저녁 7시 무렵에 오픈AI, 구글 같은 회사의 공식 소식과 국내외 언론 서른 곳 가까이를 읽어요. 같은 사건을 묶고 중요한 순서로 고른 뒤, AI가 짧게 풀어 써요. 숫자는 원문에 있는 것만 남기지만 틀릴 수 있으니, 중요한 내용은 제목을 눌러 원문에서 확인하세요.</p>
        </section>
      </div>
    </>
  )
}
