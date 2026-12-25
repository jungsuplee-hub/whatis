import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ComponentType, LazyExoticComponent, ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, List, X } from 'lucide-react'
import '../ai-course.css'
import '../comp-course.css'
import './course.css'
import './lessons/lessons.css'
import { LESSONS, lessonBy, lessonsOf, orderOf, PARTS, type Lesson, type Track } from './meta'
import { VIDEOS, base, mins } from './videos'
import { VideoLesson } from './Video'
import { update, useCourse } from './store'
import { EXTRA, type Extra } from './extra'
import { Quiz } from './Quiz'

const Glossary = lazy(() => import('./Glossary'))
const Exam = lazy(() => import('./Exam'))
const CourseMap = lazy(() => import('./CourseMap'))
const deep = (lesson: 'rag' | 'agent' | 'safety' | 'mcp') => lazy(async () => { const m = await import('../AiDeep'); return { default: () => <m.default lesson={lesson} /> } })
const adv = (lesson: 'prompt' | 'context' | 'embed' | 'tune' | 'eval' | 'cost' | 'build') => lazy(async () => { const m = await import('../AiAdvanced'); return { default: () => <m.default lesson={lesson} /> } })

const BODY: Record<string, LazyExoticComponent<ComponentType>> = {
  'general/first': lazy(() => import('../AiCourse')),
  'general/train': lazy(() => import('./lessons/Train')),
  'general/attention': lazy(() => import('./lessons/Attention')),
  'general/image': lazy(() => import('./lessons/ImageAi')),
  'general/local': lazy(() => import('./lessons/LocalAi')),
  'general/rag': deep('rag'), 'general/agent': deep('agent'), 'general/safety': deep('safety'), 'general/mcp': deep('mcp'),
  'general/prompt': adv('prompt'), 'general/context': adv('context'), 'general/embed': adv('embed'), 'general/tune': adv('tune'),
  'general/eval': adv('eval'), 'general/cost': adv('cost'), 'general/build': adv('build'),
  'computer/bits': lazy(() => import('./lessons/Bits')),
  'computer/gpu': lazy(() => import('./lessons/Gpu')),
  'computer/virt': lazy(() => import('./lessons/Virt')),
  'computer/cpu': lazy(() => import('../CompCh1')),
  'computer/speed': lazy(() => import('../CompCh2')),
  'computer/cache': lazy(() => import('../CompCh3')),
  'computer/process': lazy(() => import('../CompCh4')),
  'computer/sync': lazy(() => import('../CompCh5')),
  'computer/vmem': lazy(() => import('../CompCh6')),
  'computer/io': lazy(() => import('../CompCh7')),
  'computer/storage': lazy(() => import('../CompCh8')),
  'computer/ha': lazy(() => import('../CompCh9')),
  'computer/service': lazy(() => import('../CompCh10')),
}

type Nav = (id?: string) => void
export const COURSE_NAME: Record<Track, string> = { general: '일반 AI', computer: '컴퓨터 구조' }
const key = (l: Lesson) => `${l.track}/${l.id}`
const isDone = (s: ReturnType<typeof useCourse>, l: Lesson) => !!s.done[key(l)]
const lenOf = (l: Lesson) => VIDEOS[l.vid ?? l.id]?.len ?? 0

export default function Course({ track, view, onNavigate, more }: { track: Track; view?: string; onNavigate: Nav; more?: ReactNode }) {
  const cur = lessonBy(track, view)
  useEffect(() => {
    document.title = (cur ? cur.name + ' | ' : view === 'glossary' ? '용어 사전 | ' : view === 'exam' ? '종합 문제 | ' : '') + COURSE_NAME[track] + ' 코스 | whatis.'
  }, [cur, track, view])
  if (cur) return <LessonPage key={key(cur)} l={cur} go={onNavigate} />
  if (view === 'glossary') return <Sub track={track} go={onNavigate} title="용어 사전" lead="낱말을 찾고, 그 낱말이 나오는 강의로 바로 가세요."><Glossary track={track} go={onNavigate} /></Sub>
  if (view === 'exam') return <Sub track={track} go={onNavigate} title="종합 문제" lead="강의마다 나온 문제에서 열 개를 뽑아요. 틀린 문제는 어느 강의를 다시 볼지 알려 줘요."><Exam track={track} go={onNavigate} /></Sub>
  return <Home track={track} go={onNavigate} more={more} />
}

/* ------------------------------------------------------------ 강의 목록 서랍 */

function Drawer({ track, now, go, close }: { track: Track; now?: string; go: Nav; close: () => void }) {
  const s = useCourse()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    box.current?.querySelector<HTMLElement>('[aria-current]')?.focus()
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('keydown', f)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', f); document.body.style.overflow = ''; back?.focus?.() }
  }, [close])
  return (
    <div className="lx-dim" onClick={close}>
      <div className="lx-drawer" ref={box} role="dialog" aria-modal="true" aria-label="강의 목록" onClick={e => e.stopPropagation()}>
        <header><b>{COURSE_NAME[track]}</b><button type="button" onClick={close} aria-label="닫기"><X size={20} /></button></header>
        <button type="button" className="hm" onClick={() => { close(); go() }}>코스 첫 화면</button>
        {PARTS[track].map((p, i) => (
          <section key={p.name}>
            <h3>{i + 1}부 {p.name}</h3>
            {lessonsOf(track).filter(l => l.part === i).map(l => (
              <button key={l.id} type="button" aria-current={l.id === now ? 'page' : undefined} onClick={() => { close(); go(l.id) }}>
                <i className={isDone(s, l) ? 'ok' : ''}>{isDone(s, l) ? <Check size={13} /> : orderOf(l)}</i>{l.name}
              </button>
            ))}
          </section>
        ))}
        <button type="button" className="hm" onClick={() => { close(); go('glossary') }}>용어 사전</button>
        <button type="button" className="hm" onClick={() => { close(); go('exam') }}>종합 문제</button>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- 옆 목차 */

type TocItem = { id: string; t: string }
function useToc(ref: React.RefObject<HTMLDivElement | null>) {
  const [toc, setToc] = useState<TocItem[]>([])
  const [at, setAt] = useState('')
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let sig = ''
    const scan = () => {
      const H = [...el.querySelectorAll<HTMLElement>('h2')].filter(h => !h.closest('details') && h.offsetParent)
      H.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
      const items = H.map((h, i) => { if (!h.id) h.id = 's-' + (i + 1) + '-' + (h.textContent || '').length; h.classList.add('lx-anchor'); return { id: h.id, t: h.dataset.toc || h.textContent || '' } })
      const next = items.map(x => x.id + x.t).join('|')
      if (next !== sig) { sig = next; setToc(items) }
    }
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(el, { childList: true, subtree: true })
    let raf = 0
    const spy = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { let c = ''; el.querySelectorAll<HTMLElement>('h2.lx-anchor').forEach(h => { if (h.getBoundingClientRect().top < 170) c = h.id }); const top = [...el.querySelectorAll<HTMLElement>('h2.lx-anchor')].filter(h => h.getBoundingClientRect().top < 170).sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top)[0]; setAt(top?.id || c) }) }
    window.addEventListener('scroll', spy, { passive: true })
    spy()
    return () => { mo.disconnect(); window.removeEventListener('scroll', spy); cancelAnimationFrame(raf) }
  }, [ref])
  return { toc, at }
}

/* ---------------------------------------------------------------- 강의 한 편 */

function LessonPage({ l, go }: { l: Lesson; go: Nav }) {
  const s = useCourse()
  const [open, setOpen] = useState(false)
  const body = useRef<HTMLDivElement>(null)
  const { toc, at } = useToc(body)
  const all = lessonsOf(l.track)
  const i = all.indexOf(l)
  const prev = all[i - 1]
  const next = all[i + 1]
  const x: Extra | undefined = EXTRA[key(l)]
  const Body = BODY[key(l)]
  const done = isDone(s, l)
  const vid = l.vid ?? l.id
  useEffect(() => { update(() => ({ last: key(l) })) }, [l])

  return (
    <div className={'lx ' + l.track}>
      <div className="lx-band">
        <div className="lx-in">
          <nav className="lx-crumb" aria-label="현재 위치">
            <button type="button" onClick={() => go()}>{COURSE_NAME[l.track]}</button>
            <span>{l.part + 1}부 {PARTS[l.track][l.part].name}</span>
            <span>{orderOf(l)}강</span>
            <button type="button" className="lx-list" onClick={() => setOpen(true)}><List size={16} /> 강의 {all.length}개</button>
          </nav>
          <h1>{l.title}</h1>
          <p className="lx-lead">{l.lead}</p>
          <p className="lx-meta">
            {lenOf(l) > 0 && <span>영상 {mins(lenOf(l))}</span>}
            <span>{l.sub}</span>
            {done && <span className="ok"><Check size={14} /> 마친 강의</span>}
          </p>
        </div>
        <div className="lx-in"><VideoLesson id={vid} /></div>
      </div>

      <div className="lx-in lx-cols">
        <aside className="lx-toc" aria-label="이 강의의 차례">
          <b>이 강의에서</b>
          <ol>{toc.map(t => <li key={t.id} className={t.id === at ? 'on' : ''}><a href={'#' + l.track + '/' + l.id} onClick={e => { e.preventDefault(); document.getElementById(t.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>{t.t}</a></li>)}</ol>
        </aside>
        <div className="lx-main">
          {x && <section className="lx-goals"><h3>이 강의를 마치면</h3><ul>{x.goals.map(g => <li key={g}>{g}</li>)}</ul></section>}
          <div className={'lx-content ' + (l.track === 'computer' ? 'aic cc' : 'aic')} ref={body}>
            {Body && <Suspense fallback={<div className="aic-loading" role="status">강의를 펼치고 있어요.</div>}><Body /></Suspense>}
            {x && <ExtraBlocks x={x} id={key(l)} />}
          </div>
          <div className={'lx-done' + (done ? ' on' : '')}>
            <div><b>{done ? '마친 강의예요' : '여기까지 보셨다면'}</b><p>{done ? '언제든 다시 볼 수 있어요.' : '표시해 두면 코스 첫 화면에서 진도를 볼 수 있어요. 기록은 이 브라우저에만 남아요.'}</p></div>
            <button type="button" onClick={() => update(o => { const d = { ...o.done }; if (d[key(l)]) delete d[key(l)]; else d[key(l)] = Date.now(); return { done: d } })}>{done ? '표시 지우기' : '이 강의를 마쳤어요'}</button>
          </div>
          <nav className="lx-pager" aria-label="앞뒤 강의">
            {prev ? <button type="button" onClick={() => go(prev.id)}><ArrowLeft size={18} /><span><small>이전</small>{prev.name}</span></button> : <span />}
            {next ? <button type="button" className="next" onClick={() => go(next.id)}><span><small>다음</small>{next.name}</span><ArrowRight size={18} /></button> : <button type="button" className="next" onClick={() => go('exam')}><span><small>마지막 강의예요</small>종합 문제 풀기</span><ArrowRight size={18} /></button>}
          </nav>
        </div>
      </div>
      {open && <Drawer track={l.track} now={l.id} go={go} close={() => setOpen(false)} />}
    </div>
  )
}

function ExtraBlocks({ x, id }: { x: Extra; id: string }) {
  return (
    <>
      <section className="aic-lesson lx-real">
        <h2>실제로는 이렇게 만나요</h2>
        <dl>{x.real.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
      </section>
      <section className="aic-lesson lx-myth">
        <h2>자주 하는 오해</h2>
        {x.myth.map(([a, b]) => <div key={a} className="row"><p className="no"><span>이렇게 알기 쉬워요</span>{a}</p><p className="yes"><span>사실은</span>{b}</p></div>)}
      </section>
      <section className="aic-lesson lx-try">
        <h2>직접 해보기</h2>
        <ol>{x.tasks.map(t => <li key={t}>{t}</li>)}</ol>
      </section>
      {x.quiz && <Quiz id={id} items={x.quiz} />}
      <section className="lx-src">
        <h3>더 읽을거리</h3>
        <ul>{x.src.map(([t, u]) => <li key={u}><a href={u} target="_blank" rel="noreferrer">{t}</a></li>)}</ul>
      </section>
    </>
  )
}

/* ------------------------------------------------------- 용어 사전, 종합 문제 */

function Sub({ track, go, title, lead, children }: { track: Track; go: Nav; title: string; lead: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={'lx ' + track}>
      <div className="lx-band slim"><div className="lx-in">
        <nav className="lx-crumb" aria-label="현재 위치"><button type="button" onClick={() => go()}>{COURSE_NAME[track]}</button><span>{title}</span><button type="button" className="lx-list" onClick={() => setOpen(true)}><List size={16} /> 강의 목록</button></nav>
        <h1>{title}</h1><p className="lx-lead">{lead}</p>
      </div></div>
      <div className="lx-in lx-single"><Suspense fallback={<div className="aic-loading" role="status">불러오고 있어요.</div>}>{children}</Suspense></div>
      {open && <Drawer track={track} go={go} close={() => setOpen(false)} />}
    </div>
  )
}

/* ---------------------------------------------------------------- 코스 첫 화면 */

const HERO: Record<Track, { h: [string, string]; lead: string; video: string; vh: string; map: string; mapLead: string }> = {
  general: {
    h: ['AI가 하는 말,', '이제 속까지 보여요'],
    lead: '다음 말을 맞히는 원리에서 시작해, 자료를 찾고 도구를 쓰는 AI를 직접 설계하는 데까지 가요. 전공자가 아니어도 괜찮아요. 눌러 보고, 움직여 보고, 영상으로 들으며 익혀요.',
    video: 'first', vh: '먼저 3분만 보세요',
    map: '질문 하나가 지나가는 길', mapLead: '챗봇에게 질문을 보내면 이 길을 지나요. 상황을 골라 따라가 보거나, 상자를 눌러 그 강의로 가세요.',
  },
  computer: {
    h: ['아이콘을 두 번 누르면', '속에서는 무슨 일이'],
    lead: '스위치 하나에서 시작해 CPU와 메모리, 운영체제를 지나 멈추지 않는 서비스까지. 컴퓨터가 일하는 길을 따라가요. 면접에서 내 말로 설명할 수 있을 만큼 익히고, 더 깊은 내용은 원할 때 펼쳐 보세요.',
    video: 'computer', vh: '먼저 한 바퀴 돌아보세요',
    map: '프로그램 하나가 지나가는 길', mapLead: '저장장치에 잠들어 있던 프로그램이 화면에 뜨기까지예요. 상황을 골라 따라가 보거나, 상자를 눌러 그 강의로 가세요.',
  },
}

function Home({ track, go, more }: { track: Track; go: Nav; more?: ReactNode }) {
  const s = useCourse()
  const all = lessonsOf(track)
  const h = HERO[track]
  const n = all.filter(l => isDone(s, l)).length
  const last = LESSONS.find(l => key(l) === s.last && l.track === track)
  const nextUp = (last && all.slice(all.indexOf(last)).find(l => !isDone(s, l))) ?? all.find(l => !isDone(s, l)) ?? all[0]
  const total = all.reduce((a, l) => a + lenOf(l), 0)
  return (
    <div className={'lx ' + track}>
      <div className="lx-band home">
        <div className="lx-in lx-hero">
          <div>
            <h1>{h.h[0]}<br /><mark>{h.h[1]}</mark></h1>
            <p className="lx-lead">{h.lead}</p>
            <div className="lx-cta">
              <button type="button" className="main" onClick={() => go(nextUp.id)}>{n || last ? `이어서 보기: ${nextUp.name}` : '첫 강의부터 시작하기'} <ArrowRight size={18} /></button>
              <button type="button" onClick={() => document.getElementById('lx-parts')?.scrollIntoView({ behavior: 'smooth' })}>강의 모두 보기</button>
            </div>
            <dl className="lx-stat">
              <div><dt>강의</dt><dd>{all.length}개</dd></div>
              <div><dt>영상</dt><dd>{Math.round(total / 60)}분</dd></div>
              <div><dt>마친 강의</dt><dd>{n}개</dd></div>
            </dl>
          </div>
          <div className="lx-tiles" aria-hidden="true">{all.filter((_, i) => i % Math.floor(all.length / 4) === 1).slice(0, 4).map(l => <span key={l.id}><img src={`${base}${l.id}.webp`} alt="" /></span>)}</div>
        </div>
        <div className="lx-in"><VideoLesson id={h.video} heading={h.vh} /></div>
      </div>

      <div className="lx-in lx-block">
        <h2>{h.map}</h2>
        <p className="lx-p">{h.mapLead}</p>
        <Suspense fallback={<div className="aic-loading" role="status">지도를 펼치고 있어요.</div>}><CourseMap track={track} go={go} /></Suspense>
      </div>

      <div className="lx-in lx-block" id="lx-parts">
        <h2>네 부, {all.length}개 강의</h2>
        <p className="lx-p">강의마다 영상, 눌러 보는 실습, 확인 문제가 있어요. 처음이라면 차례대로, 아는 내용이 있다면 필요한 강의부터 보세요.</p>
        {PARTS[track].map((p, i) => {
          const P = all.filter(l => l.part === i)
          return (
            <section key={p.name} className="lx-part">
              <header><b>{i + 1}부</b><h3>{p.name}</h3><p>{p.desc}</p><span>{P.filter(l => isDone(s, l)).length} / {P.length}</span></header>
              <ul>{P.map(l => {
                const len = lenOf(l)
                const at = s.seen[l.vid ?? l.id] ? len : s.at[l.vid ?? l.id] || 0
                return (
                  <li key={l.id}><button type="button" onClick={() => go(l.id)}>
                    <span className="pic"><img src={`${base}${l.vid ?? l.id}.webp`} alt="" loading="lazy" />{at > 0 && len > 0 && <i style={{ width: Math.min(100, at / len * 100) + '%' }} />}{isDone(s, l) && <em><Check size={15} /></em>}</span>
                    <b><small>{orderOf(l)}</small>{l.name}</b>
                    <span className="sub">{l.sub}</span>
                    {len > 0 && <span className="len">영상 {mins(len)}</span>}
                  </button></li>
                )
              })}</ul>
            </section>
          )
        })}
      </div>

      <div className="lx-in lx-block">
        <h2>궁금한 것부터 골라도 좋아요</h2>
        <ul className="lx-ask">{all.map(l => <li key={l.id}><button type="button" onClick={() => go(l.id)}>{l.q}<ArrowRight size={16} /></button></li>)}</ul>
      </div>

      <div className="lx-in lx-block lx-tools">
        <button type="button" onClick={() => go('glossary')}><b>용어 사전</b><span>모르는 낱말을 찾아 그 강의로 가요</span></button>
        <button type="button" onClick={() => go('exam')}><b>종합 문제</b><span>열 문제를 풀고 다시 볼 강의를 찾아요</span></button>
        {more}
      </div>
      <p className="lx-in lx-foot">공개된 원리를 쉽게 풀어 쓴 학습용 설명이에요. 화면의 숫자는 따로 밝히지 않으면 이해를 돕는 예시예요. 영상의 목소리는 합성 음성이에요.</p>
    </div>
  )
}
