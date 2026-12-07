import { useState } from 'react'
import { Head, Analogy, Block, Pill } from './AiParts'
import { PageRef, ExamSheet, CompareTable, MiniQuiz, Interview, Deeper, PicSummary, Vs, Chips, type ExamItem, type QuizItem } from './CompParts'

/* ============================================================ 1. 가용성 9의 개수 */

const NINES = [
  { p: '99%', n: '투 나인', down: 525600 * 0.01 },
  { p: '99.9%', n: '쓰리 나인', down: 525600 * 0.001 },
  { p: '99.99%', n: '포 나인', down: 525600 * 0.0001 },
  { p: '99.999%', n: '파이브 나인', down: 525600 * 0.00001 },
]
const fmt = (min: number) => (min >= 1440 ? `약 ${(min / 1440).toFixed(1)}일` : min >= 60 ? `약 ${(min / 60).toFixed(1)}시간` : `약 ${min.toFixed(1)}분`)

function NinesLab() {
  const [i, setI] = useState(1)
  const x = NINES[i]
  const max = Math.log10(NINES[0].down + 1)
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="가용성 목표">
        {NINES.map((n, k) => <button key={n.p} type="button" aria-pressed={k === i} onClick={() => setI(k)}>{n.p} · {n.n}</button>)}
      </div>
      <div className="cc-hbars">
        {NINES.map((n, k) => (
          <div key={n.p} className="cc-hbar"><span>{n.p}</span><div className="track"><i className={k === i ? 'warn' : 'muted'} style={{ width: Math.max(8, (Math.log10(n.down + 1) / max) * 100) + '%' }}>{fmt(n.down)}</i></div></div>
        ))}
      </div>
      <div className="aic-stats cc-stats3" aria-live="polite">
        <div><small>1년에 멈춰도 되는 시간</small><b>{fmt(x.down)}</b></div>
        <div><small>한 달로 치면</small><b>{fmt(x.down / 12)}</b></div>
        <div><small>하루로 치면</small><b>{fmt(x.down / 365)}</b></div>
      </div>
      <p className="aic-note small">막대 길이는 차이가 너무 커서 로그 눈금으로 그렸어요. 9가 하나 늘 때마다 허용 중단 시간이 10분의 1로 줄어요.</p>
    </div>
  )
}

/* ============================================================ 2. 장애 조치 (Failover) */

type HaMode = 'as' | 'aa'
const SCENES: Record<HaMode, { t: string; d: string; a: string; b: string; load: [number, number]; vip: 'A' | 'B' | 'AB' }[]> = {
  as: [
    { t: '평소', d: '주 서버 A가 모든 요청을 처리하고, 대기 서버 B는 심장 박동(하트비트)으로 A가 살아 있는지 계속 확인해요.', a: 'ok', b: 'stand', load: [100, 0], vip: 'A' },
    { t: 'A 고장', d: 'A가 갑자기 멈췄어요. 이 순간 요청이 실패해요.', a: 'down', b: 'stand', load: [0, 0], vip: 'A' },
    { t: '감지', d: 'B가 정해진 시간 동안 A의 하트비트를 받지 못해 "A가 죽었다"고 판단해요.', a: 'down', b: 'alert', load: [0, 0], vip: 'A' },
    { t: '넘겨받기', d: 'B가 서비스 주소(가상 IP)와 공유 디스크를 넘겨받고 서비스를 시작해요(페일오버).', a: 'down', b: 'ok', load: [0, 100], vip: 'B' },
    { t: '복구', d: '사용자는 짧은 끊김 뒤에 그대로 서비스를 써요. A를 고치면 다시 대기 서버로 들여요.', a: 'stand', b: 'ok', load: [0, 100], vip: 'B' },
  ],
  aa: [
    { t: '평소', d: '두 서버가 모두 일해요. 요청을 반씩 나눠 처리하고 서로의 하트비트를 확인해요.', a: 'ok', b: 'ok', load: [50, 50], vip: 'AB' },
    { t: 'A 고장', d: 'A가 멈췄어요. A로 가던 절반의 요청이 실패해요.', a: 'down', b: 'ok', load: [0, 50], vip: 'AB' },
    { t: '감지', d: 'B와 로드밸런서가 A의 고장을 감지해요.', a: 'down', b: 'alert', load: [0, 50], vip: 'AB' },
    { t: '넘겨받기', d: '모든 요청이 B로 가요. B 혼자 두 배의 일을 해야 하므로 평소에 여유를 남겨 둬야 해요.', a: 'down', b: 'ok', load: [0, 100], vip: 'B' },
    { t: '복구', d: 'A를 고쳐 다시 넣으면 요청을 반씩 나눠요.', a: 'ok', b: 'ok', load: [50, 50], vip: 'AB' },
  ],
}
const SRV_TXT: Record<string, string> = { ok: '처리 중', stand: '대기 중', down: '고장', alert: '감지!' }

function FailoverLab() {
  const [mode, setMode] = useState<HaMode>('as')
  const [i, setI] = useState(0)
  const sc = SCENES[mode][i]
  const last = SCENES[mode].length - 1
  const srv = (name: 'A' | 'B', st: string, load: number) => (
    <div className={'srv ' + st}>
      <b>서버 {name}</b>
      <small>{SRV_TXT[st]}</small>
      <div className="load"><i style={{ width: load + '%' }} /></div>
      <small>일의 양 {load}%</small>
    </div>
  )
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="이중화 방식">
        <button type="button" aria-pressed={mode === 'as'} onClick={() => { setMode('as'); setI(0) }}>액티브-스탠바이</button>
        <button type="button" aria-pressed={mode === 'aa'} onClick={() => { setMode('aa'); setI(0) }}>액티브-액티브</button>
      </div>
      <div className="cc-ha" role="img" aria-label={`${sc.t}: 서버 A ${SRV_TXT[sc.a]}, 서버 B ${SRV_TXT[sc.b]}`}>
        <div className="users">사용자들</div>
        <div className="vip">서비스 주소 → {sc.vip === 'AB' ? 'A와 B로 나눠서' : '서버 ' + sc.vip}</div>
        <div className="pair">
          {srv('A', sc.a, sc.load[0])}
          <div className={'hb' + (sc.a === 'down' ? ' lost' : '')}><span>♥ 하트비트</span></div>
          {srv('B', sc.b, sc.load[1])}
        </div>
      </div>
      <ol className="cc-flow" aria-label="장애 조치 단계">
        {SCENES[mode].map((s, k) => <li key={s.t} className={k === i ? 'on' : k < i ? 'done' : ''}><button type="button" aria-pressed={k === i} onClick={() => setI(k)}><b>{k + 1}</b><span>{s.t}</span></button></li>)}
      </ol>
      <p className="cc-msg" aria-live="polite"><b>{sc.t}</b>{sc.d}</p>
      <div className="aic-row">
        <button type="button" className="aic-btn" disabled={i === last} onClick={() => setI(i + 1)}>{i === 0 ? '서버 A 고장 내기' : '다음 장면'}</button>
        <button type="button" className="aic-btn ghost" onClick={() => setI(0)}>처음부터</button>
      </div>
    </div>
  )
}

/* ============================================================ 3. 재해 복구 센터 */

type Site = 'mirror' | 'hot' | 'warm' | 'cold'
const SITES: Record<Site, { name: string; rpo: string; rto: string; rpoW: number; rtoW: number; cost: number; d: string }> = {
  mirror: { name: '미러 사이트', rpo: '0 (잃는 데이터 없음)', rto: '즉시', rpoW: 2, rtoW: 3, cost: 100, d: '주 센터와 똑같은 시스템이 실시간으로 함께 돌아가요. 가장 비싸요.' },
  hot: { name: '핫 사이트', rpo: '몇 초 ~ 몇 분', rto: '수 시간 이내', rpoW: 8, rtoW: 18, cost: 70, d: '같은 장비를 갖춰 두고 데이터를 계속 복제해요. 몇 시간 안에 넘겨받아요.' },
  warm: { name: '웜 사이트', rpo: '몇 시간 ~ 하루', rto: '수일', rpoW: 35, rtoW: 55, cost: 35, d: '중요한 장비만 일부 갖춰 두고 데이터는 주기적으로 백업해요.' },
  cold: { name: '콜드 사이트', rpo: '수일 이상', rto: '수주 ~ 수개월', rpoW: 60, rtoW: 95, cost: 10, d: '전기와 공간만 준비해 두고, 재해가 나면 그때 장비를 들여와요. 가장 싸요.' },
}

function DrLab() {
  const [k, setK] = useState<Site>('hot')
  const s = SITES[k]
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="재해 복구 센터 종류">
        {(Object.keys(SITES) as Site[]).map(x => <button key={x} type="button" aria-pressed={k === x} onClick={() => setK(x)}>{SITES[x].name}</button>)}
      </div>
      <div className="cc-drline" role="img" aria-label={`${s.name}: 잃는 데이터 ${s.rpo}, 복구 시간 ${s.rto}`}>
        <div className="seg rpo" style={{ flexGrow: s.rpoW }}><span>RPO · 잃는 데이터</span></div>
        <div className="mark">재해!</div>
        <div className="seg rto" style={{ flexGrow: s.rtoW }}><span>RTO · 멈춰 있는 시간</span></div>
        <div className="seg rest" style={{ flexGrow: Math.max(1, 100 - s.rpoW - s.rtoW) }} />
      </div>
      <div className="cc-drlabels"><span>← 마지막 복제·백업 시점</span><span>서비스 재개 →</span></div>
      <div className="aic-stats cc-stats3" aria-live="polite">
        <div><small>RPO 얼마나 잃나</small><b>{s.rpo}</b></div>
        <div><small>RTO 얼마나 멈추나</small><b>{s.rto}</b></div>
        <div><small>상대 비용</small><b>{s.cost}</b></div>
      </div>
      <p className="cc-msg" aria-live="polite"><b>{s.name}</b>{s.d}</p>
      <p className="aic-note small">시간과 비용은 비교를 위한 대략적인 값이에요. 실제 목표는 업무의 중요도에 맞춰 정해요.</p>
    </div>
  )
}

/* ================================================================ 시험 정리 */

const EXAM: ExamItem[] = [
  { term: '가용성', def: '시스템이 정상적으로 서비스를 제공하는 시간의 비율.', points: ['가용성 = MTBF ÷ (MTBF + MTTR)', 'MTBF: 평균 고장 간격(얼마나 오래 버티나)', 'MTTR: 평균 수리 시간(얼마나 빨리 고치나)', '높이려면 고장을 줄이거나(MTBF↑) 빨리 고친다(MTTR↓)'] },
  { term: '결함 허용 시스템', def: '일부 구성 요소에 결함이 생겨도 전체 기능을 계속 수행하도록 설계한 시스템.', points: ['하드웨어 중복: 이중화, TMR(3중 다수결)', '소프트웨어 중복: N-버전 프로그래밍', '정보 중복: 패리티, ECC, 체크섬', '시간 중복: 재시도'] },
  { term: '클러스터', def: '여러 컴퓨터를 고속 네트워크로 묶어 하나의 시스템처럼 동작하게 한 것.', points: ['HA 클러스터: 장애 대비(페일오버)', '부하 분산 클러스터: 요청을 나눠 처리', 'HPC 클러스터: 계산을 나눠 고성능 처리'] },
  { term: 'HA 구성 방식', def: '고가용성을 위해 서버를 이중화하는 방식.', points: ['Hot Standby(액티브-스탠바이): 대기 서버가 감시하다 넘겨받음', 'Mutual Takeover(상호 인수): 두 서버가 각자 일하며 서로를 백업', 'Concurrent Access(액티브-액티브): 여러 서버가 같은 업무를 동시에 처리'] },
  { term: '재해 복구 (DR)', def: '재해로 주 센터가 멈출 때 다른 곳에서 업무를 이어 가는 체계.', points: ['RPO: 복구 시 잃어도 되는 데이터의 시점(얼마나 잃나)', 'RTO: 서비스 재개까지 걸리는 시간(얼마나 멈추나)', '미러 → 핫 → 웜 → 콜드 사이트 순으로 비용과 복구 속도 감소', 'BCP(업무 연속성 계획)의 일부'] },
]

const QUIZ: QuizItem[] = [
  { q: '가용성 99.99%(포 나인)이면 1년에 대략 얼마까지 멈춰도 될까요?', options: ['약 3.7일', '약 8.8시간', '약 53분', '약 5분'], answer: 2, why: '1년은 약 52만 5천 분이고, 그 0.01%가 약 53분이에요. 99.9%는 약 8.8시간, 99.999%는 약 5분이에요.' },
  { q: '주 서버가 멈추면 대기 서버가 하트비트로 감지하고 서비스를 넘겨받는 것을 무엇이라 할까요?', options: ['페일오버', '스래싱', '스와핑', '인터리빙'], answer: 0, why: '페일오버(장애 조치)는 고가용성(HA) 구성의 핵심 동작이에요.' },
  { q: '재해가 났을 때 "데이터를 얼마나 잃어도 되는가"를 나타내는 지표는?', options: ['RTO', 'RPO', 'MTBF', 'TPS'], answer: 1, why: 'RPO는 복구했을 때 되돌아가는 시점, 즉 잃어도 되는 데이터의 양이고, RTO는 서비스가 다시 열리기까지의 시간이에요.' },
  { q: '가용성을 높이는 방법으로 알맞지 않은 것은?', options: ['고장 간격(MTBF)을 늘린다', '수리 시간(MTTR)을 줄인다', '중요 장비를 이중화한다', '수리 시간(MTTR)을 늘린다'], answer: 3, why: '가용성 = MTBF ÷ (MTBF + MTTR)이라서, 고치는 데 오래 걸릴수록 가용성은 떨어져요.' },
]

/* ===================================================================== 본문 */

export default function CompCh9() {
  return (
    <>
      <Head tag="9장 · 멈추면 안 되니까" title="멈추지 않는 시스템" lead="장비는 언젠가 반드시 고장 나요. 그래서 고장이 나도 서비스가 이어지게 미리 준비해요. 얼마나 멈춰도 되는지, 어떻게 넘겨받는지, 큰 재해에는 어떻게 대비하는지 그림으로 봐요." />
      <PageRef pages="183–204쪽" />
      <div className="cc-open">
        <h2>대비의 세 단계</h2>
        <Vs label="대비의 세 단계" sides={[
          { tag: '부품 고장', title: '결함 허용', pic: <Chips parts={['부품', '+', '여분 부품']} />, points: ['전원, 디스크, 메모리를 이중으로'] },
          { tag: '서버 고장', title: '고가용성 (HA)', pic: <Chips parts={['서버 A', '⇄', '서버 B']} />, points: ['다른 서버가 바로 넘겨받아요'] },
          { tag: '건물 · 지역 재해', title: '재해 복구 (DR)', pic: <Chips parts={['주 센터', '→', '원격 센터']} />, points: ['멀리 떨어진 곳에서 이어 가요'] },
        ]} />
      </div>
      <Analogy><b>비행기.</b> 엔진이 두 개라 하나가 꺼져도 날아요(결함 허용). 기장이 쓰러지면 부기장이 바로 조종해요(HA). 공항이 폐쇄되면 다른 공항에 내려요(DR).</Analogy>

      <Block no="1 / 3" title="99.9%와 99.99%는 얼마나 다를까요?">
        <p>가용성은 서비스가 살아 있는 시간의 비율이에요. 9가 하나 붙을 때마다 멈춰도 되는 시간이 크게 줄어요.</p>
        <NinesLab />
      </Block>

      <Block no="2 / 3" title="서버 A를 고장 내 보세요 (페일오버)">
        <p>두 서버를 묶어 두면 하나가 고장 나도 다른 서버가 넘겨받아요. 두 방식을 비교해 보세요.</p>
        <FailoverLab />
      </Block>

      <Block no="3 / 3" title="데이터센터가 통째로 멈추면? (재해 복구)">
        <p>멀리 떨어진 곳에 예비 센터를 둬요. 얼마나 갖춰 두느냐에 따라 잃는 데이터(RPO), 멈추는 시간(RTO), 비용이 달라져요.</p>
        <DrLab />
      </Block>

      <PicSummary items={[
        { pic: ['MTBF', '÷', '(MTBF + MTTR)'], t: '가용성', d: '오래 버티고 빨리 고칠수록 높아져요.' },
        { pic: ['99.9%', '→', '8.8시간'], t: '9의 개수', d: '9가 하나 늘면 허용 중단 시간이 10분의 1로.' },
        { pic: ['여분', '+', '다수결'], t: '결함 허용', d: '고장 난 부분이 있어도 기능을 계속해요.' },
        { pic: ['♥', '끊김', '→', '넘겨받기'], t: '페일오버', d: '하트비트가 끊기면 대기 서버가 서비스를 넘겨받아요.' },
        { pic: ['RPO', '|', 'RTO'], t: '복구 목표', d: '얼마나 잃어도 되나, 얼마나 멈춰도 되나.' },
        { pic: ['미러', '→', '핫', '→', '웜', '→', '콜드'], t: 'DR 센터', d: '빠를수록 비싸요. 업무 중요도에 맞춰 골라요.' },
      ]} />

      <Interview items={[
        { q: '고가용성(HA)을 어떻게 구성하나요?', a: '서버를 두 대 이상 묶어 하트비트로 서로 감시하게 하고, 한 대가 고장 나면 다른 서버가 서비스 주소와 데이터를 넘겨받게 해요(페일오버). 대기 서버를 두는 액티브-스탠바이와 함께 일하는 액티브-액티브 방식이 있어요.' },
        { q: 'RPO와 RTO의 차이는?', a: 'RPO는 재해 때 데이터를 어느 시점까지 되살려야 하는지, 즉 잃어도 되는 데이터의 양이고, RTO는 서비스가 다시 열리기까지 허용되는 시간이에요. 둘 다 짧을수록 비싼 구성이 필요해요.' },
        { q: '가용성을 높이는 방법은?', a: '가용성은 MTBF ÷ (MTBF + MTTR)이에요. 좋은 부품과 이중화로 고장을 줄이고(MTBF↑), 자동 감지와 페일오버, 빠른 복구 절차로 고치는 시간을 줄여요(MTTR↓).' },
      ]} />

      <Deeper title="더 깊이 보기 · 결함 허용 기법, 클러스터 종류, HA 구성, DR 센터 비교" hint="교재의 세부 내용과 시험용 정리예요.">
        <CompareTable caption="재해 복구 센터 비교" head={['종류', '갖춘 것', '복구 시간(RTO)', '비용']} rows={[
          ['미러 사이트', '주 센터와 같은 시스템이 실시간 동시 가동', '즉시', '가장 높음'],
          ['핫 사이트', '같은 장비 + 실시간·준실시간 데이터 복제', '수 시간 이내', '높음'],
          ['웜 사이트', '중요 장비 일부 + 주기적 백업', '수일 ~ 수주', '중간'],
          ['콜드 사이트', '공간과 전원 등 기본 시설만', '수주 ~ 수개월', '낮음'],
        ]} />
        <CompareTable caption="클러스터의 종류" head={['종류', '목적', '예']} rows={[
          ['HA 클러스터', '장애가 나도 서비스 유지', '데이터베이스 이중화'],
          ['부하 분산 클러스터', '요청을 여러 서버에 나눠 처리', '웹 서버 팜'],
          ['HPC 클러스터', '큰 계산을 나눠 빠르게', '과학 계산, AI 학습'],
        ]} />
        <CompareTable caption="결함 허용 기법" head={['기법', '방법']} rows={[
          ['하드웨어 중복', '전원·디스크·네트워크 이중화, TMR(3개 중 다수결)'],
          ['소프트웨어 중복', 'N-버전 프로그래밍: 따로 만든 여러 프로그램의 결과를 비교'],
          ['정보 중복', '패리티, ECC, 체크섬으로 오류 검출·정정'],
          ['시간 중복', '같은 작업을 다시 시도'],
        ]} />
        <ExamSheet items={EXAM} />
      </Deeper>

      <MiniQuiz id="cc9-quiz" items={QUIZ} />
      <Pill tone="info">마지막 장은 이런 컴퓨팅 자원을 서비스로 빌려 쓰는 클라우드 이야기예요.</Pill>
    </>
  )
}
