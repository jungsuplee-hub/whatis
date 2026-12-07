import { useState } from 'react'
import { Head, Analogy, Block, Pill } from './AiParts'
import { PageRef, ExamSheet, CompareTable, MiniQuiz, Interview, Deeper, PicSummary, Vs, Chips, StepFlow, type ExamItem, type QuizItem } from './CompParts'

/* =========================================================== 여는 그림: OS 층 */

const OS_ROLES = [
  { k: '프로세스 관리', d: '어떤 프로그램에 CPU를 얼마나 줄지 정해요. (이 장)' },
  { k: '메모리 관리', d: '프로그램마다 메모리 공간을 나눠 주고 서로 침범하지 못하게 막아요. (6장)' },
  { k: '파일 관리', d: '디스크의 데이터를 파일과 폴더로 보이게 해 줘요.' },
  { k: '장치 관리', d: '키보드, 디스크, 네트워크 같은 장치를 대신 다뤄 줘요. (7장)' },
]

function OsLayers() {
  const [i, setI] = useState(0)
  return (
    <div className="cc-open">
      <h2>운영체제를 그림 한 장으로</h2>
      <div className="cc-layers">
        <div className="ly app"><b>응용 프로그램</b><span>브라우저 · 메신저 · 게임</span></div>
        <div className="ly call"><span>↓ 시스템 콜 ("이것 좀 해 주세요") ↑</span></div>
        <div className="ly kernel"><b>운영체제 커널</b>
          <div className="roles" role="group" aria-label="커널이 하는 일">
            {OS_ROLES.map((r, k) => <button key={r.k} type="button" aria-pressed={k === i} onClick={() => setI(k)}>{r.k}</button>)}
          </div>
        </div>
        <div className="ly hw"><b>하드웨어</b><span>CPU · 메모리 · 디스크 · 네트워크</span></div>
      </div>
      <p className="cc-msg" aria-live="polite"><b>{OS_ROLES[i].k}</b>{OS_ROLES[i].d}</p>
    </div>
  )
}

/* ====================================================== 1. 프로세스 상태도 */

type St = 'new' | 'ready' | 'run' | 'wait' | 'done'
const ST_NAME: Record<St, string> = { new: '생성', ready: '준비', run: '실행', wait: '대기', done: '종료' }
const ST_POS: Record<St, [number, number]> = { new: [70, 60], ready: [250, 60], run: [450, 60], wait: [350, 190], done: [610, 60] }
const EVENTS: { k: string; name: string; from: St; to: St; d: string }[] = [
  { k: 'admit', name: '메모리에 올리기', from: 'new', to: 'ready', d: '프로그램이 메모리에 올라와 CPU 차례를 기다리는 줄에 섰어요.' },
  { k: 'dispatch', name: 'CPU 배정', from: 'ready', to: 'run', d: '운영체제가 이 프로세스에 CPU를 줬어요(디스패치). 이제 명령을 실행해요.' },
  { k: 'timeout', name: '시간 다 씀', from: 'run', to: 'ready', d: '정해진 시간을 다 써서 CPU를 내놓고 다시 줄 뒤로 갔어요(타임아웃). 다른 프로세스 차례예요.' },
  { k: 'io', name: '입출력 요청', from: 'run', to: 'wait', d: '파일 읽기처럼 느린 일을 요청했어요. 결과가 올 때까지 CPU를 놓고 기다려요(블록).' },
  { k: 'wake', name: '입출력 끝', from: 'wait', to: 'ready', d: '기다리던 결과가 왔어요(웨이크업). 바로 실행하지는 않고 준비 줄에 다시 서요.' },
  { k: 'exit', name: '작업 끝', from: 'run', to: 'done', d: '할 일을 다 마치고 종료했어요. 쓰던 메모리를 돌려줘요.' },
]
const ARROWS: [St, St, string][] = [['new', 'ready', ''], ['ready', 'run', 'up'], ['run', 'ready', 'down'], ['run', 'wait', ''], ['wait', 'ready', ''], ['run', 'done', '']]

function StateLab() {
  const [st, setSt] = useState<St>('new')
  const [msg, setMsg] = useState('프로그램을 실행하면 프로세스가 생성돼요. 아래 사건 버튼을 눌러 상태를 옮겨 보세요.')
  const [last, setLast] = useState('')
  const fire = (e: (typeof EVENTS)[number]) => { setSt(e.to); setMsg(e.d); setLast(e.from + '-' + e.to) }
  const line = (a: St, b: St, bend: string) => {
    const [x1, y1] = ST_POS[a]
    const [x2, y2] = ST_POS[b]
    const off = bend === 'up' ? -14 : bend === 'down' ? 14 : 0
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy)
    const ux = dx / len, uy = dy / len
    const sx = x1 + ux * 52, sy = y1 + uy * 26 + off, ex = x2 - ux * 56, ey = y2 - uy * 28 + off
    return <line key={a + b} x1={sx} y1={sy} x2={ex} y2={ey} className={'ar' + (last === a + '-' + b ? ' on' : '')} markerEnd="url(#cc4-ah)" />
  }
  return (
    <div className="aic-panel">
      <svg className="cc-svg cc-state" viewBox="0 0 680 240" role="img" aria-label={'현재 상태: ' + ST_NAME[st]}>
        <defs><marker id="cc4-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="currentColor" /></marker></defs>
        {ARROWS.map(([a, b, bend]) => line(a, b, bend))}
        {(Object.keys(ST_POS) as St[]).map(k => {
          const [x, y] = ST_POS[k]
          return <g key={k} className={'nd' + (k === st ? ' on' : '')}><rect x={x - 52} y={y - 26} width="104" height="52" rx="26" /><text x={x} y={y + 6} textAnchor="middle">{ST_NAME[k]}</text></g>
        })}
      </svg>
      <div className="aic-tabs" role="group" aria-label="사건">
        {EVENTS.map(e => <button key={e.k} type="button" disabled={e.from !== st} onClick={() => fire(e)}>{e.name}</button>)}
        <button type="button" onClick={() => { setSt('new'); setLast(''); setMsg('처음 상태로 돌아왔어요.') }}>처음으로</button>
      </div>
      <p className="cc-msg" aria-live="polite"><b>{ST_NAME[st]}</b>{msg}</p>
    </div>
  )
}

/* ====================================================== 2. 스케줄링 간트 차트 */

type P = { n: string; a: number; b: number }
type Seg = { p: number; s: number; e: number }
type Algo = 'fcfs' | 'sjf' | 'rr'
const ALGO_NAME: Record<Algo, string> = { fcfs: '먼저 온 순서 (FCFS)', sjf: '짧은 일 먼저 (SJF)', rr: '돌아가며 2칸씩 (RR)' }

function schedule(ps: P[], algo: Algo): Seg[] {
  const segs: Seg[] = []
  const push = (p: number, s: number, e: number) => { const l = segs[segs.length - 1]; if (l && l.p === p && l.e === s) l.e = e; else segs.push({ p, s, e }) }
  if (algo === 'rr') {
    const rem = ps.map(p => p.b)
    const q: number[] = []
    let next = 0, t = 0
    const admit = (u: number) => { while (next < ps.length && ps[next].a <= u) q.push(next++) }
    admit(0)
    while (q.length || next < ps.length) {
      if (!q.length) { t = ps[next].a; admit(t); continue }
      const i = q.shift() as number
      const run = Math.min(2, rem[i])
      push(i, t, t + run); t += run; rem[i] -= run
      admit(t)
      if (rem[i] > 0) q.push(i)
    }
    return segs
  }
  const done = new Set<number>()
  let t = 0
  while (done.size < ps.length) {
    const ready = ps.map((p, i) => ({ p, i })).filter(x => !done.has(x.i) && x.p.a <= t)
    if (!ready.length) { t = Math.min(...ps.filter((_, i) => !done.has(i)).map(p => p.a)); continue }
    const pick = algo === 'fcfs' ? ready[0] : ready.reduce((m, x) => (x.p.b < m.p.b ? x : m))
    push(pick.i, t, t + pick.p.b); t += pick.p.b; done.add(pick.i)
  }
  return segs
}

function SchedLab() {
  const [algo, setAlgo] = useState<Algo>('fcfs')
  const [long, setLong] = useState(8)
  const ps: P[] = [{ n: 'A', a: 0, b: long }, { n: 'B', a: 1, b: 3 }, { n: 'C', a: 2, b: 1 }, { n: 'D', a: 3, b: 2 }]
  const segs = schedule(ps, algo)
  const end = Math.max(...segs.map(s => s.e))
  const fin = ps.map((_, i) => Math.max(...segs.filter(s => s.p === i).map(s => s.e)))
  const waits = ps.map((p, i) => fin[i] - p.a - p.b)
  const avg = waits.reduce((x, y) => x + y, 0) / ps.length
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="스케줄링 방식">
        {(Object.keys(ALGO_NAME) as Algo[]).map(k => <button key={k} type="button" aria-pressed={algo === k} onClick={() => setAlgo(k)}>{ALGO_NAME[k]}</button>)}
      </div>
      <div className="aic-slider">
        <label htmlFor="cc4-long"><span>제일 먼저 온 A 작업의 길이</span><b>{long}칸</b></label>
        <input id="cc4-long" type="range" min={1} max={12} step={1} value={long} onChange={e => setLong(Number(e.target.value))} />
      </div>
      <div className="cc-gt" role="img" aria-label={'CPU 사용 순서: ' + segs.map(s => ps[s.p].n).join(' ')}>
        {segs.map((s, k) => <i key={k} className={'p' + s.p} style={{ flexGrow: s.e - s.s }}>{ps[s.p].n}</i>)}
      </div>
      <div className="cc-gtaxis"><span>0</span><span>{end}</span></div>
      <div className="cc-waits">
        {ps.map((p, i) => <div key={p.n} className={'p' + i}><b>{p.n}</b><small>{p.a}에 도착 · {p.b}칸 일</small><span>기다림 {waits[i]}</span></div>)}
      </div>
      <p className="aic-donenote" aria-live="polite"><b>평균 기다린 시간 {avg.toFixed(2)}칸.</b> {algo === 'fcfs' ? '긴 A가 앞에 있으면 짧은 일들이 한참 기다려요(호위 효과).' : algo === 'sjf' ? '짧은 일을 먼저 하면 평균 기다림이 가장 짧아져요. 대신 긴 일은 계속 밀릴 수 있어요(기아).' : '모두 조금씩 번갈아 받아서 누구도 오래 굶지 않아요. 대화형 프로그램에 잘 맞아요.'}</p>
    </div>
  )
}

/* ================================================================ 시험 정리 */

const EXAM: ExamItem[] = [
  { term: '커널', def: '운영체제의 핵심으로, 하드웨어 자원을 관리하고 프로그램에 서비스를 제공하는 부분.', points: ['프로세스·메모리·파일·장치 관리', '모놀리식 커널: 기능이 한 덩어리, 빠름 (리눅스)', '마이크로 커널: 핵심만 남기고 나머지는 사용자 영역, 안정·확장성 (QNX 등)'] },
  { term: '프로세스와 PCB', def: '프로세스는 실행 중인 프로그램. PCB는 운영체제가 프로세스를 관리하려고 두는 정보 묶음.', points: ['PCB: 프로세스 ID, 상태, 프로그램 카운터, 레지스터 값, 메모리 정보, 우선순위, 입출력 정보', '상태: 생성 → 준비 → 실행 → 대기 → 종료'] },
  { term: '스레드', def: '프로세스 안에서 실행되는 흐름의 단위. 코드·데이터·파일은 공유하고 스택과 레지스터는 따로 가진다.', points: ['생성·전환 비용이 프로세스보다 작음', '하나가 잘못되면 같은 프로세스 전체에 영향', '사용자 수준 스레드 / 커널 수준 스레드'] },
  { term: '문맥 교환 (Context Switch)', def: 'CPU를 다른 프로세스에 넘길 때 현재 상태를 PCB에 저장하고 다음 프로세스의 상태를 복원하는 과정.', points: ['이 시간 동안은 실제 일을 못 하는 오버헤드', '너무 잦으면 성능 저하'] },
  { term: '선점형과 비선점형 스케줄링', def: '실행 중인 프로세스에게서 CPU를 강제로 빼앗을 수 있는지에 따른 구분.', points: ['비선점형: FCFS, SJF, HRN, 우선순위(비선점)', '선점형: RR, SRT, 다단계 큐, 다단계 피드백 큐', 'HRN 우선순위 = (대기 시간 + 서비스 시간) ÷ 서비스 시간'] },
  { term: 'RTOS (실시간 운영체제)', def: '정해진 시간 안에 반드시 응답해야 하는 시스템을 위한 운영체제.', points: ['경성 실시간: 기한을 넘기면 실패 (항공, 의료)', '연성 실시간: 기한을 넘겨도 품질만 저하 (동영상)', '임베디드 OS: 작은 기기에 맞춘 OS'] },
]

const QUIZ: QuizItem[] = [
  { q: '실행 중인 프로세스가 파일 읽기를 요청하면 어떤 상태로 갈까요?', options: ['준비', '대기', '종료', '생성'], answer: 1, why: '결과가 올 때까지 CPU를 쓸 일이 없으니 대기 상태로 가고, 그동안 CPU는 다른 프로세스에 넘어가요.' },
  { q: '프로세스와 스레드의 차이로 알맞은 것은?', options: ['스레드는 메모리를 공유하지 않는다', '같은 프로세스 안의 스레드들은 메모리(코드·데이터)를 공유한다', '프로세스가 스레드보다 만들기 가볍다', '둘은 같은 말이다'], answer: 1, why: '스레드는 한 프로세스 안에서 메모리를 함께 쓰는 실행 흐름이라 가볍지만, 하나의 문제가 전체에 번질 수 있어요.' },
  { q: '평균 대기 시간을 가장 짧게 만드는 방식이지만 긴 작업이 굶을 수 있는 것은?', options: ['FCFS', 'SJF', 'RR', 'FIFO'], answer: 1, why: '짧은 작업을 먼저 처리하면 평균 대기 시간은 최소가 되지만, 짧은 작업이 계속 들어오면 긴 작업이 기아 상태에 빠질 수 있어요.' },
  { q: '문맥 교환(Context Switch)에 대한 설명으로 알맞은 것은?', options: ['프로그램을 설치하는 일', 'CPU를 다른 프로세스에 넘길 때 상태를 저장하고 복원하는 일', '메모리를 늘리는 일', '파일 이름을 바꾸는 일'], answer: 1, why: '현재 상태를 PCB에 저장하고 다음 프로세스 상태를 꺼내 와요. 그동안 실제 일은 못 하므로 너무 잦으면 손해예요.' },
]

/* ===================================================================== 본문 */

export default function CompCh4() {
  return (
    <>
      <Head tag="4장 · 운영체제" title="프로그램 여러 개가 CPU를 나눠 쓰는 법" lead="CPU는 한 번에 하나(코어당)밖에 못 하는데, 컴퓨터에서는 수십 개 프로그램이 동시에 돌아가요. 운영체제가 아주 빠르게 번갈아 주기 때문이에요." />
      <PageRef pages="45–85쪽" />
      <OsLayers />
      <Analogy><b>식당 매니저.</b> 손님(프로그램)은 많고 요리사(CPU)는 적어요. 매니저(운영체제)가 주문 순서를 정하고, 재료(메모리)를 나눠 주고, 오래 걸리는 주문은 잠시 옆으로 빼 둬요.</Analogy>

      <Block no="1 / 3" title="프로세스는 다섯 가지 상태를 오가요">
        <p>실행 중인 프로그램을 프로세스라고 해요. 버튼을 눌러 사건을 일으켜 보세요. 지금 상태에서 일어날 수 있는 사건만 눌려요.</p>
        <StateLab />
      </Block>

      <Block no="2 / 3" title="프로세스와 스레드는 어떻게 다를까요?">
        <Vs label="프로세스와 스레드" sides={[
          { tag: '집 여러 채', title: '프로세스', pic: <Chips parts={['집 A (메모리)', '|', '집 B (메모리)']} />, points: ['각자 자기 메모리 공간', '서로 침범하지 못해요'], good: '하나가 죽어도 다른 것은 안전해요', bad: '만들고 바꾸는 비용이 커요' },
          { tag: '한 집의 여러 사람', title: '스레드', pic: <Chips parts={['집 (공유 메모리)', '=', '사람 1 + 사람 2']} />, points: ['같은 프로세스 안에서 메모리를 공유', '각자 스택과 레지스터만 따로'], good: '가볍고 데이터 주고받기 쉬워요', bad: '하나의 실수가 집 전체에 번져요' },
        ]} />
        <p className="aic-note">예: 크롬은 탭마다 프로세스를 따로 둬서 한 탭이 멈춰도 나머지는 살아 있어요. 한 탭 안에서는 여러 스레드가 화면 그리기와 네트워크를 나눠 맡아요.</p>
      </Block>

      <Block no="3 / 3" title="CPU를 누구에게 먼저 줄까요? (스케줄링)">
        <p>네 작업이 거의 동시에 도착했어요. 방식을 바꾸면 CPU를 쓰는 순서(막대)와 평균 기다린 시간이 달라져요.</p>
        <SchedLab />
      </Block>

      <PicSummary items={[
        { pic: ['앱', '↓', '커널', '↓', '하드웨어'], t: '운영체제', d: '하드웨어를 나눠 주고 보호하는 관리자예요.' },
        { pic: ['프로그램', '→', '실행', '=', '프로세스'], t: '프로세스', d: '실행 중인 프로그램. 자기 메모리를 가져요.' },
        { pic: ['준비', '⇄', '실행', '→', '대기'], t: '상태 전이', d: 'CPU를 받으면 실행, 입출력을 기다리면 대기, 시간 다 쓰면 준비로.' },
        { pic: ['프로세스', '=', '스레드', '+', '스레드'], t: '스레드', d: '한 프로세스 안에서 메모리를 공유하는 실행 흐름이에요.' },
        { pic: ['저장', '→', '교체', '→', '복원'], t: '문맥 교환', d: 'CPU를 넘길 때 상태를 저장하고 복원해요. 그 시간은 손해예요.' },
        { pic: ['FCFS', '|', 'SJF', '|', 'RR'], t: '스케줄링', d: '순서대로, 짧은 것 먼저, 돌아가며. 각각 장단점이 있어요.' },
      ]} />

      <Interview items={[
        { q: '프로세스와 스레드의 차이를 설명해 보세요.', a: '프로세스는 실행 중인 프로그램으로 독립된 메모리 공간을 가지고, 스레드는 프로세스 안에서 그 메모리를 공유하며 실행되는 흐름이에요. 스레드는 가볍고 데이터 공유가 쉽지만, 하나의 오류가 프로세스 전체에 영향을 줄 수 있어요.' },
        { q: '문맥 교환이 무엇이고 왜 비용이 드나요?', a: 'CPU를 다른 프로세스에 넘길 때 지금 상태를 PCB에 저장하고 다음 프로세스의 상태를 불러오는 과정이에요. 그동안 실제 일은 하지 못하고 캐시도 다시 채워야 해서 너무 잦으면 성능이 떨어져요.' },
        { q: '선점형과 비선점형 스케줄링의 차이는?', a: '선점형은 운영체제가 실행 중인 프로세스에서 CPU를 강제로 가져올 수 있고(예: 라운드 로빈), 비선점형은 프로세스가 스스로 내놓을 때까지 기다려요(예: FCFS). 선점형은 응답성이 좋고, 비선점형은 단순하고 전환 비용이 적어요.' },
      ]} />

      <Deeper title="더 깊이 보기 · 문맥 교환 순서, 커널 종류, 스케줄링 알고리즘, RTOS" hint="교재의 세부 내용과 시험용 정리예요.">
        <h3 className="cc-sub">문맥 교환은 이렇게 일어나요</h3>
        <StepFlow label="문맥 교환" steps={[
          { t: '타이머 울림', d: '프로세스 A가 쓸 시간이 끝나면 타이머 인터럽트가 CPU를 운영체제에 돌려줘요.' },
          { t: 'A 상태 저장', d: 'A의 프로그램 카운터와 레지스터 값을 A의 PCB에 적어 둬요.' },
          { t: '다음 고르기', d: '스케줄러가 준비 줄에서 다음 프로세스 B를 골라요.' },
          { t: 'B 상태 복원', d: 'B의 PCB에서 프로그램 카운터와 레지스터 값을 CPU에 다시 채워요.' },
          { t: 'B 실행', d: 'B는 멈췄던 바로 그 자리부터 이어서 실행해요. 1~4단계 동안은 아무 일도 못 한 시간이에요.' },
        ]} />
        <CompareTable caption="스케줄링 알고리즘 한눈에" head={['알고리즘', '방식', '특징']} rows={[
          ['FCFS', '먼저 온 순서', '단순. 긴 작업 뒤에 짧은 작업이 오래 기다림(호위 효과)'],
          ['SJF', '실행 시간이 짧은 것 먼저', '평균 대기 최소. 긴 작업 기아 가능'],
          ['HRN', '(대기 + 서비스) ÷ 서비스가 큰 것', 'SJF의 기아를 보완(오래 기다릴수록 우선)'],
          ['RR', '정해진 시간씩 번갈아', '선점형. 시간 할당량이 너무 작으면 문맥 교환 과다'],
          ['SRT', '남은 시간이 가장 짧은 것', 'SJF의 선점형 버전'],
          ['다단계 (피드백) 큐', '우선순위별 여러 줄', '피드백 큐는 프로세스가 줄 사이를 이동해 기아를 줄임'],
        ]} />
        <CompareTable caption="커널의 종류" head={['구분', '모놀리식 커널', '마이크로 커널']} rows={[
          ['구조', '모든 기능이 커널 안에 한 덩어리', '최소 기능만 커널에, 나머지는 서버 프로세스로'],
          ['장점', '빠름', '안정성·확장성, 일부 고장이 전체로 번지지 않음'],
          ['단점', '하나의 오류가 전체에 영향', '메시지 전달이 많아 느릴 수 있음'],
          ['예', '리눅스, 유닉스 계열', 'QNX, Mach'],
        ]} />
        <ExamSheet items={EXAM} />
      </Deeper>

      <MiniQuiz id="cc4-quiz" items={QUIZ} />
      <Pill tone="info">다음 장은 여러 프로세스가 같은 데이터를 건드릴 때 생기는 문제와 해결법이에요.</Pill>
    </>
  )
}
