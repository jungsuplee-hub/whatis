import { lazy, Suspense, useEffect, useState } from 'react'
import type { ComponentType, LazyExoticComponent } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import './ai-course.css'
import './comp-course.css'
import { COMP, COMP_GROUPS, type CompChapter } from './compMeta'
import { Head, Pill } from './AiParts'

const READY: Record<string, LazyExoticComponent<ComponentType>> = {
  cpu: lazy(() => import('./CompCh1')),
  speed: lazy(() => import('./CompCh2')),
  cache: lazy(() => import('./CompCh3')),
  process: lazy(() => import('./CompCh4')),
  sync: lazy(() => import('./CompCh5')),
  vmem: lazy(() => import('./CompCh6')),
  io: lazy(() => import('./CompCh7')),
  storage: lazy(() => import('./CompCh8')),
  ha: lazy(() => import('./CompCh9')),
  service: lazy(() => import('./CompCh10')),
}

type Props = {
  view?: string
  onNavigate: (id?: string) => void
  onOld: (oldChapterId?: string) => void
  onLab: () => void
}

const byId = (id?: string) => COMP.find(c => c.id === id)

/* ------------------------------------------------------------------ 여정 */

const JOURNEY: { name: string; text: string; go: string[] }[] = [
  { name: '파일을 읽어요', text: '프로그램은 처음에 디스크나 SSD 같은 저장장치에 파일로 들어 있어요. 필요한 부분을 읽어 오는 일에도 순서와 요령이 있어요.', go: ['io', 'storage'] },
  { name: '메모리에 올려요', text: '읽어 온 코드와 데이터를 RAM에 올려요. 프로그램은 자기만의 주소를 쓰는 것처럼 보이지만, 실제 위치는 운영체제가 따로 관리해요.', go: ['vmem'] },
  { name: 'CPU 시간을 받아요', text: '실행 중인 프로그램은 수십, 수백 개예요. 운영체제가 CPU를 누구에게 얼마나 줄지 정하고, 서로 부딪히지 않게 조율해요.', go: ['process', 'sync'] },
  { name: '명령을 가져와 실행해요', text: 'CPU는 명령을 하나씩 가져와 해석하고 실행해요. 이 일을 겹치고 나눠서 훨씬 빠르게 해내는 기술이 발전해 왔어요.', go: ['cpu', 'speed'] },
  { name: '자주 쓰는 값은 캐시에서', text: 'RAM은 CPU보다 훨씬 느려서, 자주 쓰는 값은 CPU 가까운 곳에 따로 두고 꺼내 써요.', go: ['cache'] },
  { name: '서비스가 되어요', text: '이런 컴퓨터를 여러 대 묶어 멈추지 않는 서비스로 만들고, 필요한 만큼 빌려 쓰는 클라우드로 이어져요.', go: ['ha', 'service'] },
]

function Journey({ go }: { go: (id: string) => void }) {
  const [i, setI] = useState(0)
  const s = JOURNEY[i]
  return (
    <div className="aic-panel" aria-live="polite">
      <div className="aic-tabs" role="group" aria-label="프로그램 실행 여정">
        {JOURNEY.map((j, ji) => (
          <button key={j.name} type="button" aria-pressed={ji === i} onClick={() => setI(ji)}>{ji + 1}. {j.name}</button>
        ))}
      </div>
      <p>{s.text}</p>
      <div className="aic-row">
        {s.go.map(id => {
          const c = byId(id)
          return c ? <button key={id} type="button" className="aic-btn ghost" onClick={() => go(id)}>{c.tag} · {c.title}</button> : null
        })}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------- 홈 */

function Home({ go, onOld, onLab }: { go: (id: string) => void; onOld: () => void; onLab: () => void }) {
  const done = COMP.filter(c => c.ready).length
  return (
    <>
      <Head
        tag="컴퓨터 구조 · 운영체제"
        title="프로그램 한 줄이 실행되기까지"
        lead="CPU, 메모리, 운영체제, 저장장치, 그리고 서비스까지. 컴퓨터가 일하는 길을 따라가며 큰 개념을 직접 눌러 보며 익혀요. 비전공자도 면접에서 설명할 수 있는 수준을 목표로 하고, 더 깊은 내용은 원하는 분만 펼쳐 볼 수 있어요. 교재 『컴퓨터 구조 운영 체제』를 바탕으로 정리했어요."
      />

      <section className="aic-lesson">
        <span className="aic-eyebrow">큰 그림</span>
        <h2>프로그램을 실행하면 무슨 일이 벌어질까요?</h2>
        <p>여섯 단계를 눌러 보세요. 각 단계가 어느 장에서 자세히 나오는지 바로 갈 수 있어요.</p>
        <Journey go={go} />
      </section>

      <section className="aic-lesson">
        <span className="aic-eyebrow">코스 지도</span>
        <h2>열 개의 장{done < 10 ? `, 지금 ${done}개를 열었어요` : ''}</h2>
        <p>장마다 여는 그림 → 눌러 보는 그림 → 그림 카드 정리 → 면접 한 줄 답 → 퀴즈 순서로 이어져요. 원하는 장부터 봐도 돼요.</p>
        {COMP_GROUPS.map(g => (
          <div key={g.id} className="cc-mapgroup">
            <h3>{g.label}</h3>
            <ul className="cc-map">
              {COMP.filter(c => c.group === g.id).map(c => (
                <li key={c.id}>
                  <button type="button" onClick={() => go(c.id)}>
                    <span className="top"><b>{c.tag}</b><Pill tone={c.ready ? 'good' : 'warn'}>{c.ready ? '열림' : '준비 중'}</Pill></span>
                    <span className="ttl">{c.title}</span>
                    <small>{c.sub}</small>
                    <small className="pg">교재 {c.pages}</small>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="aic-lesson">
        <span className="aic-eyebrow">이렇게 보세요</span>
        <h2>한 장은 이렇게 되어 있어요</h2>
        <ol className="aic-ladder">
          <li><span className="n">1</span><b>여는 그림</b><p>장 전체를 그림 한 장으로 먼저 봐요.</p></li>
          <li><span className="n">2</span><b>눌러 보는 그림</b><p>큰 개념 2~4개를 직접 움직여 보며 익혀요. 화면의 숫자는 이해를 돕는 예시예요.</p></li>
          <li><span className="n">3</span><b>그림 카드 정리</b><p>장의 핵심을 작은 그림 카드 여섯 장으로 다시 묶어요.</p></li>
          <li><span className="n">4</span><b>면접 한 줄 답</b><p>"이게 뭔가요?"에 한두 문장으로 답하는 연습을 해요.</p></li>
          <li><span className="n">5</span><b>더 깊이 보기 (선택)</b><p>교재의 세부 내용과 시험용 정리는 접혀 있어요. 궁금한 분만 펼쳐요.</p></li>
          <li><span className="n">6</span><b>스스로 점검</b><p>퀴즈 네 문제로 확인해요.</p></li>
        </ol>
      </section>

      <p className="cc-links">
        <button type="button" className="aic-btn ghost" onClick={onLab}>실습 연구실 열기</button>
        <button type="button" className="aic-btn ghost" onClick={onOld}>이전 화면(8개 장 · 27개 이야기) 보기</button>
      </p>
    </>
  )
}

/* ----------------------------------------------------------- 준비 중인 장 */

function Soon({ c, onOld }: { c: CompChapter; onOld: () => void }) {
  return (
    <>
      <Head tag={`${c.tag} · 교재 ${c.pages}`} title={c.title} lead={`${c.sub}. 이 장은 지금 만들고 있어요.`} />
      <section className="aic-lesson">
        <span className="aic-eyebrow">이 장에서 다룰 내용</span>
        <h2>교재 목차를 기준으로 이렇게 구성할 예정이에요</h2>
        <ul className="aic-list">{c.topics.map(t => <li key={t}>{t}</li>)}</ul>
        <div className="aic-callout">
          <p><b>기다리는 동안.</b> 같은 내용을 이전 화면에서 볼 수 있어요. 새 장이 열리면 이 자리에 실습과 면접 한 줄 답이 나타나요.</p>
        </div>
        <div className="aic-row"><button type="button" className="aic-btn" onClick={onOld}>이전 화면에서 보기</button></div>
      </section>
    </>
  )
}

/* ------------------------------------------------------------------ 셸 */

export default function CompCourse({ view, onNavigate, onOld, onLab }: Props) {
  const cur = byId(view)
  const idx = cur ? COMP.indexOf(cur) : -1
  const prev = idx > 0 ? COMP[idx - 1] : undefined
  const next = idx >= 0 && idx < COMP.length - 1 ? COMP[idx + 1] : undefined
  const Chapter = cur ? READY[cur.id] : undefined

  useEffect(() => {
    document.title = (cur ? `${cur.tag} ${cur.title} | ` : '') + '컴퓨터 구조 코스 | whatis.'
  }, [cur])

  const go = (id?: string) => onNavigate(id)

  return (
    <div className="aic cc">
      <nav className="aic-nav" aria-label="컴퓨터 구조 코스 단계">
        <div className="aic-navgroup">
          <span className="aic-navlabel">먼저</span>
          <div className="aic-navgrid">
            <button type="button" className={!cur ? 'on' : ''} aria-current={!cur ? 'step' : undefined} onClick={() => go()}>
              <b>지도</b><span>코스 한눈에 보기</span><i aria-hidden="true">0</i>
            </button>
          </div>
        </div>
        {COMP_GROUPS.map(g => (
          <div key={g.id} className="aic-navgroup">
            <span className="aic-navlabel">{g.label}</span>
            <div className="aic-navgrid">
              {COMP.filter(c => c.group === g.id).map(c => (
                <button
                  key={c.id}
                  type="button"
                  className={(cur?.id === c.id ? 'on ' : '') + (c.ready ? '' : 'soon')}
                  aria-current={cur?.id === c.id ? 'step' : undefined}
                  onClick={() => go(c.id)}
                >
                  <b>{c.tag}{c.ready ? '' : ' · 준비 중'}</b>
                  <span>{c.title}</span>
                  <i aria-hidden="true">{c.no}</i>
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <section key={cur?.id ?? 'home'} className="aic-body">
        {!cur ? (
          <Home go={go} onOld={() => onOld()} onLab={onLab} />
        ) : Chapter ? (
          <Suspense fallback={<div className="aic-loading" role="status">실습을 준비하고 있어요.</div>}>
            <Chapter />
          </Suspense>
        ) : (
          <Soon c={cur} onOld={() => onOld(cur.oldChapter)} />
        )}
      </section>

      {cur && (
        <footer className="aic-pager">
          {prev ? (
            <button type="button" onClick={() => go(prev.id)}>
              <ArrowLeft size={18} />
              <span><small>{prev.tag}</small>{prev.title}</span>
            </button>
          ) : (
            <button type="button" onClick={() => go()}>
              <ArrowLeft size={18} />
              <span><small>코스 지도</small>한눈에 보기</span>
            </button>
          )}
          {next ? (
            <button type="button" className="next" onClick={() => go(next.id)}>
              <span><small>다음 · {next.tag}{next.ready ? '' : ' (준비 중)'}</small>{next.title}</span>
              <ArrowRight size={18} />
            </button>
          ) : (
            <button type="button" className="next" onClick={() => go()}>
              <span><small>처음으로</small>코스 지도 보기</span>
              <ArrowRight size={18} />
            </button>
          )}
        </footer>
      )}
    </div>
  )
}
