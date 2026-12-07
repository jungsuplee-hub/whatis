import { useState } from 'react'
import { Head, Analogy, Block, Pill } from './AiParts'
import { PageRef, ExamSheet, CompareTable, MiniQuiz, Interview, Deeper, PicSummary, Vs, Chips, type ExamItem, type QuizItem } from './CompParts'

/* ========================================================= 1. 경쟁 상태 (ATM) */

type Act = { who: 'A' | 'B'; text: string; bal: number; note?: string }

const NOLOCK: Act[] = [
  { who: 'A', text: '잔액 읽기 → 100', bal: 100 },
  { who: 'B', text: '잔액 읽기 → 100', bal: 100, note: 'A가 아직 쓰기 전이라 B도 100을 읽었어요.' },
  { who: 'A', text: '100 − 30 = 70 쓰기', bal: 70 },
  { who: 'B', text: '100 − 50 = 50 쓰기', bal: 50, note: 'B는 옛날 값 100으로 계산해서 A의 출금을 덮어썼어요.' },
]
const LOCK: Act[] = [
  { who: 'A', text: '🔒 잠금 걸기', bal: 100 },
  { who: 'A', text: '잔액 읽기 → 100', bal: 100 },
  { who: 'B', text: '🔒 잠금 시도 → 기다림', bal: 100, note: 'A가 잠가 두었으니 B는 들어가지 못하고 기다려요.' },
  { who: 'A', text: '100 − 30 = 70 쓰기, 🔓 잠금 풀기', bal: 70 },
  { who: 'B', text: '🔒 잠금 걸고 잔액 읽기 → 70', bal: 70 },
  { who: 'B', text: '70 − 50 = 20 쓰기, 🔓 잠금 풀기', bal: 20 },
]

function RaceLab() {
  const [lock, setLock] = useState(false)
  const [pos, setPos] = useState(0)
  const acts = lock ? LOCK : NOLOCK
  const shown = acts.slice(0, pos)
  const bal = pos ? acts[pos - 1].bal : 100
  const done = pos >= acts.length
  const note = pos ? acts[pos - 1].note : undefined
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="잠금 사용">
        <button type="button" aria-pressed={!lock} onClick={() => { setLock(false); setPos(0) }}>잠금 없이</button>
        <button type="button" aria-pressed={lock} onClick={() => { setLock(true); setPos(0) }}>잠금(상호 배제) 사용</button>
      </div>
      <div className="cc-race">
        <div className="col"><h3>ATM A · 30만 원 출금</h3><ol>{shown.map((x, k) => x.who === 'A' ? <li key={k}>{x.text}</li> : <li key={k} className="gap" aria-hidden="true" />)}</ol></div>
        <div className="mid"><small>공유 통장 잔액</small><b className={done ? (bal === 20 ? 'ok' : 'bad') : ''}>{bal}</b></div>
        <div className="col"><h3>ATM B · 50만 원 출금</h3><ol>{shown.map((x, k) => x.who === 'B' ? <li key={k}>{x.text}</li> : <li key={k} className="gap" aria-hidden="true" />)}</ol></div>
      </div>
      {note && <p className="cc-msg" aria-live="polite"><b>보세요</b>{note}</p>}
      <div className="aic-row">
        <button type="button" className="aic-btn" disabled={done} onClick={() => setPos(pos + 1)}>다음 동작</button>
        <button type="button" className="aic-btn ghost" onClick={() => setPos(0)}>처음부터</button>
      </div>
      {done && <p className={lock ? 'aic-donenote' : 'cc-booknote'} role="status">{lock ? '최종 잔액 20. 맞게 계산됐어요. 한 번에 한 ATM만 잔액을 건드렸기 때문이에요.' : '최종 잔액 50! 80을 뺐는데 50만 빠졌어요. 두 ATM이 동시에 같은 값을 건드려 생긴 경쟁 상태예요.'}</p>}
    </div>
  )
}

/* ========================================================= 2. 세마포어 (주차장) */

function SemaLab() {
  const [n, setN] = useState(2)
  const [inside, setInside] = useState<number[]>([])
  const [queue, setQueue] = useState<number[]>([])
  const [seq, setSeq] = useState(1)
  const [msg, setMsg] = useState('차를 들여보내 보세요.')
  const reset = (k: number) => { setN(k); setInside([]); setQueue([]); setSeq(1); setMsg(k === 1 ? '자리가 1개면 열쇠가 하나뿐인 화장실과 같아요. 이것이 뮤텍스예요.' : `자리가 ${k}개인 주차장이에요.`) }
  const arrive = () => {
    const car = seq; setSeq(seq + 1)
    if (inside.length < n) { setInside([...inside, car]); setMsg(`차 ${car}: 빈자리가 있어 들어갔어요. (P 연산: 남은 자리 −1)`) }
    else { setQueue([...queue, car]); setMsg(`차 ${car}: 자리가 없어서 입구에서 기다려요.`) }
  }
  const leave = () => {
    if (!inside.length) return
    const [out, ...rest] = inside
    if (queue.length) { const [nx, ...q] = queue; setInside([...rest, nx]); setQueue(q); setMsg(`차 ${out}이 나가고, 기다리던 차 ${nx}가 들어왔어요. (V 연산)`) }
    else { setInside(rest); setMsg(`차 ${out}이 나갔어요. (V 연산: 남은 자리 +1)`) }
  }
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="주차 자리 수">
        {[1, 2, 3].map(k => <button key={k} type="button" aria-pressed={n === k} onClick={() => reset(k)}>자리 {k}개{k === 1 ? ' (뮤텍스)' : ''}</button>)}
      </div>
      <div className="cc-park">
        <div className="queue" aria-label="기다리는 차"><small>입구 대기 줄</small><div>{queue.length ? queue.map(c => <span key={c} className="car wait">{c}</span>) : <em>없음</em>}</div></div>
        <div className="lot" aria-label="주차장">
          {Array.from({ length: n }, (_, k) => <div key={k} className="spot">{inside[k] ? <span className="car">{inside[k]}</span> : <em>빈자리</em>}</div>)}
        </div>
      </div>
      <div className="aic-stats cc-stats3" aria-live="polite">
        <div><small>세마포어 값(남은 자리)</small><b>{n - inside.length}</b></div>
        <div><small>들어간 차</small><b>{inside.length}</b></div>
        <div><small>기다리는 차</small><b>{queue.length}</b></div>
      </div>
      <p className="cc-msg" aria-live="polite"><b>안내</b>{msg}</p>
      <div className="aic-row">
        <button type="button" className="aic-btn" onClick={arrive}>차 들어오기 (P · wait)</button>
        <button type="button" className="aic-btn ghost" disabled={!inside.length} onClick={leave}>차 나가기 (V · signal)</button>
      </div>
    </div>
  )
}

/* ========================================================= 3. 교착상태 */

const CONDS = [
  { k: 'mutex', name: '상호 배제', d: '자원을 한 번에 하나만 쓸 수 있다', fix: '여럿이 함께 쓸 수 있게 해요. (예: 읽기 전용 파일) 하지만 프린터처럼 원래 공유할 수 없는 자원도 많아요.' },
  { k: 'hold', name: '점유와 대기', d: '하나를 쥔 채로 다른 것을 기다린다', fix: '필요한 자원을 처음에 한꺼번에 받아요. 못 받으면 아무것도 쥐지 않고 기다려요.' },
  { k: 'nopre', name: '비선점', d: '남이 쥔 자원을 빼앗을 수 없다', fix: '기다리게 되면 쥐고 있던 자원을 내려놓게 해요(빼앗기 허용).' },
  { k: 'circ', name: '순환 대기', d: '서로가 서로를 기다리며 원을 이룬다', fix: '자원에 번호를 매기고 모두 작은 번호부터 요청해요. 그러면 원이 생기지 않아요.' },
]

function DeadlockLab() {
  const [on, setOn] = useState<Record<string, boolean>>({ mutex: true, hold: true, nopre: true, circ: true })
  const off = CONDS.find(c => !on[c.k])
  const dead = !off
  return (
    <div className="aic-panel">
      <svg className="cc-svg cc-dl" viewBox="0 0 520 230" role="img" aria-label={dead ? '교착상태: 두 프로그램이 서로를 기다려요' : '교착상태가 풀렸어요'}>
        <defs><marker id="cc5-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" /></marker></defs>
        <g className="res"><rect x="210" y="14" width="100" height="44" rx="8" /><text x="260" y="42" textAnchor="middle">프린터</text></g>
        <g className="res"><rect x="210" y="172" width="100" height="44" rx="8" /><text x="260" y="200" textAnchor="middle">스캐너</text></g>
        <g className="proc"><circle cx="70" cy="115" r="44" /><text x="70" y="121" textAnchor="middle">작업 1</text></g>
        <g className="proc"><circle cx="450" cy="115" r="44" /><text x="450" y="121" textAnchor="middle">작업 2</text></g>
        {dead ? (
          <>
            <line className="hold" x1="208" y1="40" x2="110" y2="92" markerEnd="url(#cc5-ah)" />
            <line className="want" x1="110" y1="140" x2="208" y2="190" markerEnd="url(#cc5-ah)" />
            <line className="hold" x1="312" y1="194" x2="410" y2="140" markerEnd="url(#cc5-ah)" />
            <line className="want" x1="410" y1="90" x2="312" y2="38" markerEnd="url(#cc5-ah)" />
          </>
        ) : (
          <>
            <line className="hold" x1="208" y1="40" x2="110" y2="92" markerEnd="url(#cc5-ah)" />
            <line className="hold" x1="208" y1="192" x2="110" y2="140" markerEnd="url(#cc5-ah)" />
            <line className="want ok" x1="410" y1="100" x2="312" y2="44" markerEnd="url(#cc5-ah)" />
          </>
        )}
      </svg>
      <p className="cc-legend"><span className="hold">쥐고 있음</span><span className="want">기다리는 중</span></p>
      <div className="cc-conds" role="group" aria-label="교착상태 네 가지 조건">
        {CONDS.map(c => (
          <label key={c.k} className={on[c.k] ? 'on' : ''}>
            <input type="checkbox" checked={on[c.k]} onChange={e => setOn({ ...on, [c.k]: e.target.checked })} />
            <span><b>{c.name}</b><small>{c.d}</small></span>
          </label>
        ))}
      </div>
      <p className={dead ? 'cc-booknote' : 'aic-donenote'} aria-live="polite">
        {dead ? <><b>교착상태!</b> 작업 1은 프린터를 쥐고 스캐너를, 작업 2는 스캐너를 쥐고 프린터를 기다려요. 아무도 양보하지 않아 영원히 멈춰요. 조건 하나를 꺼 보세요.</> : <><b>풀렸어요. </b>'{off.name}' 조건을 깼어요. {off.fix} 작업 1이 둘 다 쓰고 돌려주면 작업 2 차례예요.</>}
      </p>
    </div>
  )
}

/* ================================================================ 시험 정리 */

const EXAM: ExamItem[] = [
  { term: '임계 영역과 상호 배제', def: '여러 프로세스가 공유 자원을 사용하는 코드 구간을 임계 영역이라 하고, 한 번에 하나만 들어가게 하는 것을 상호 배제라 한다.', points: ['조건: 상호 배제, 진행(Progress), 한정 대기(Bounded Waiting)', '소프트웨어 해법: 데커, 피터슨 알고리즘', '하드웨어 해법: Test-and-Set, 인터럽트 금지'] },
  { term: '세마포어', def: '다익스트라가 제안한 정수 변수와 P(wait), V(signal) 연산으로 동기화하는 방법.', points: ['P: 값이 0보다 크면 1 줄이고 진입, 아니면 대기', 'V: 값을 1 늘리고 대기 중인 프로세스를 깨움', '이진 세마포어(0/1, 뮤텍스와 유사) / 계수 세마포어'] },
  { term: '모니터', def: '공유 자원과 그 자원을 다루는 프로시저를 하나로 묶어, 한 번에 하나의 프로세스만 들어가게 한 고수준 동기화 도구.', points: ['조건 변수의 wait, signal 사용', '세마포어보다 사용 실수가 적음'] },
  { term: '교착상태 발생 조건', def: '네 가지가 모두 동시에 성립할 때 교착상태가 발생할 수 있다.', points: ['상호 배제', '점유와 대기', '비선점', '환형(순환) 대기'] },
  { term: '교착상태 처리', def: '예방, 회피, 발견, 회복의 네 가지 접근.', points: ['예방: 네 조건 중 하나를 원천 제거', '회피: 안전 상태일 때만 자원 할당 (은행원 알고리즘)', '발견: 자원 할당 그래프로 순환을 찾음', '회복: 프로세스 종료 또는 자원 선점'] },
]

const QUIZ: QuizItem[] = [
  { q: '두 ATM이 같은 통장에서 동시에 돈을 뺄 때 잔액이 틀어지는 현상을 무엇이라 할까요?', options: ['교착상태', '경쟁 상태(Race Condition)', '기아 상태', '스래싱'], answer: 1, why: '여러 실행 흐름이 공유 데이터를 동시에 건드려 결과가 실행 순서에 따라 달라지는 것을 경쟁 상태라고 해요. 상호 배제(잠금)로 막아요.' },
  { q: '교착상태가 생기려면 네 가지 조건이 어떻게 되어야 할까요?', options: ['하나만 있으면 된다', '두 개 이상', '네 가지 모두 동시에', '조건과 상관없다'], answer: 2, why: '상호 배제, 점유와 대기, 비선점, 순환 대기가 모두 성립해야 해요. 그래서 하나만 깨도 예방할 수 있어요.' },
  { q: '자리가 3개인 주차장처럼, 동시에 3개까지 들어갈 수 있게 관리하는 도구는?', options: ['계수 세마포어', '캐시', '파이프라인', '페이지 테이블'], answer: 0, why: '세마포어 값이 남은 자리 수예요. 들어갈 때 P로 줄이고, 나올 때 V로 늘려요. 자리가 1개면 뮤텍스와 같아요.' },
  { q: '은행원 알고리즘은 교착상태를 어떻게 다루는 방법일까요?', options: ['예방', '회피', '발견', '회복'], answer: 1, why: '자원을 줘도 안전한 상태가 유지될 때만 할당해서 교착상태를 피해 가요(회피).' },
]

/* ===================================================================== 본문 */

export default function CompCh5() {
  return (
    <>
      <Head tag="5장 · 함께 쓰는 법" title="동기화와 교착상태" lead="여러 프로그램이 같은 데이터나 장치를 함께 쓰면 문제가 생겨요. 값이 틀어지거나, 서로 기다리다 영원히 멈추기도 해요. 세 장면으로 봐요." />
      <PageRef pages="86–98쪽" />
      <div className="cc-open">
        <h2>이 장의 세 장면</h2>
        <Vs label="이 장의 세 장면" sides={[
          { tag: '문제 1', title: '동시에 건드리면 값이 틀어져요', pic: <Chips parts={['ATM A', '+', 'ATM B', '→', '통장']} />, points: ['경쟁 상태 → 잠금(상호 배제)으로 해결'] },
          { tag: '도구', title: '몇 명까지 들어갈지 세는 표지판', pic: <Chips parts={['남은 자리', '=', '세마포어']} />, points: ['세마포어 · 뮤텍스'] },
          { tag: '문제 2', title: '서로 기다리다 영원히 멈춰요', pic: <Chips parts={['작업 1', '⇄', '작업 2']} />, points: ['교착상태 → 네 조건 중 하나를 깨요'] },
        ]} />
      </div>
      <Analogy><b>공용 화장실 열쇠.</b> 열쇠가 하나뿐이면 한 사람씩만 들어가요(상호 배제). 열쇠를 가진 사람이 다른 열쇠를 기다리며 안 나오면 모두 멈춰요(교착상태).</Analogy>

      <Block no="1 / 3" title="동시에 출금하면 잔액은 어떻게 될까요?">
        <p>잔액 100에서 A가 30, B가 50을 빼요. 정답은 20이에요. 잠금 없이 한 번, 잠금을 쓰고 한 번 진행해 보세요.</p>
        <RaceLab />
      </Block>

      <Block no="2 / 3" title="세마포어: 남은 자리를 세는 표지판">
        <p>세마포어는 "몇 개가 더 들어갈 수 있는지"를 세는 숫자예요. 차를 들여보내고 내보내 보세요.</p>
        <SemaLab />
      </Block>

      <Block no="3 / 3" title="교착상태: 서로가 서로를 기다려요">
        <p>네 가지 조건이 모두 맞으면 교착상태가 생겨요. 조건 하나를 꺼서 원(순환)을 끊어 보세요.</p>
        <DeadlockLab />
      </Block>

      <PicSummary items={[
        { pic: ['A', '+', 'B', '→', '같은 값'], t: '경쟁 상태', d: '동시에 건드리면 순서에 따라 결과가 달라져요.' },
        { pic: ['🔒', '한 번에 하나'], t: '상호 배제', d: '공유 자원을 쓰는 구간(임계 영역)에는 한 명씩만.' },
        { pic: ['P', '−1', '|', 'V', '+1'], t: '세마포어', d: '남은 자리를 세는 숫자. 1이면 뮤텍스와 같아요.' },
        { pic: ['작업 1', '⇄', '작업 2'], t: '교착상태', d: '서로가 가진 것을 기다리며 영원히 멈춰요.' },
        { pic: ['배제', '+', '점유대기', '+', '비선점', '+', '순환'], t: '네 가지 조건', d: '넷이 모두 있어야 생겨요. 하나만 깨면 예방돼요.' },
        { pic: ['예방', '|', '회피', '|', '발견', '|', '회복'], t: '대처 방법', d: '미리 막거나, 피하거나, 찾아서 풀어요.' },
      ]} />

      <Interview items={[
        { q: '교착상태(데드락)가 무엇이고 언제 생기나요?', a: '두 개 이상의 작업이 서로가 가진 자원을 기다리며 영원히 진행하지 못하는 상태예요. 상호 배제, 점유와 대기, 비선점, 순환 대기 네 조건이 모두 성립할 때 생기고, 하나만 깨도 예방할 수 있어요.' },
        { q: '뮤텍스와 세마포어의 차이는?', a: '뮤텍스는 한 번에 하나만 들어가게 하는 잠금이고, 세마포어는 정해진 개수만큼 동시에 들어갈 수 있게 세는 도구예요. 값이 1인 세마포어는 뮤텍스와 비슷하게 동작해요.' },
        { q: '경쟁 상태(Race Condition)를 어떻게 막나요?', a: '공유 데이터를 다루는 구간(임계 영역)에 한 번에 하나의 실행 흐름만 들어가게 잠금(뮤텍스, 세마포어, 모니터)을 써요. 잠금 범위가 너무 넓으면 느려지므로 꼭 필요한 곳에만 걸어요.' },
      ]} />

      <Deeper title="더 깊이 보기 · 임계 영역 조건, 모니터, 교착상태 처리 네 가지" hint="교재의 세부 내용과 시험용 정리예요.">
        <CompareTable caption="교착상태 처리 방법" head={['방법', '언제', '어떻게', '단점']} rows={[
          ['예방', '미리', '네 조건 중 하나를 원천 제거', '자원 낭비, 효율 저하'],
          ['회피', '할당할 때마다', '안전 상태일 때만 할당 (은행원 알고리즘)', '최대 요구량을 미리 알아야 함'],
          ['발견', '주기적으로', '자원 할당 그래프에서 순환 탐지', '탐지 비용'],
          ['회복', '발견 후', '프로세스 종료 또는 자원 선점', '작업 손실'],
        ]} />
        <CompareTable caption="동기화 도구" head={['도구', '핵심', '특징']} rows={[
          ['뮤텍스', '잠금을 건 쪽만 풀 수 있는 잠금', '한 번에 하나'],
          ['세마포어', '정수 + P/V 연산', '여러 개 허용 가능, 순서 실수에 취약'],
          ['모니터', '공유 자원 + 처리 함수를 한 묶음', '언어가 상호 배제를 보장(예: 자바 synchronized)'],
        ]} />
        <ExamSheet items={EXAM} />
      </Deeper>

      <MiniQuiz id="cc5-quiz" items={QUIZ} />
      <Pill tone="info">다음 장은 메모리보다 큰 프로그램을 돌리는 마법, 가상 메모리예요.</Pill>
    </>
  )
}
