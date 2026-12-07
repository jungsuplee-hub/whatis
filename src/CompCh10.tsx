import { useState } from 'react'
import { Head, Analogy, Block, Pill } from './AiParts'
import { PageRef, ExamSheet, CompareTable, MiniQuiz, Interview, Deeper, PicSummary, Vs, Chips, type ExamItem, type QuizItem } from './CompParts'

/* ======================================================= 여는 그림: 흐름 */

const ERA = [
  { k: 'ASP', d: '회사가 직접 설치하던 프로그램을 업체가 대신 운영해 주고 빌려줘요. 다만 고객마다 따로 설치해 줬어요.' },
  { k: '유틸리티', d: '전기나 수도처럼 컴퓨팅 자원을 쓴 만큼 돈을 내는 개념이에요.' },
  { k: '그리드', d: '여러 기관의 흩어진 컴퓨터를 묶어 거대한 계산을 함께 해요. 주로 과학 연구용이에요.' },
  { k: 'SaaS', d: '하나의 프로그램을 여러 고객이 인터넷으로 함께 써요(멀티테넌시). 웹 브라우저만 있으면 돼요.' },
  { k: '클라우드', d: '서버, 저장소, 프로그램까지 필요한 만큼 바로 빌리고, 쓴 만큼 내요. 위의 생각들이 합쳐진 모습이에요.' },
]

function EraLine() {
  const [i, setI] = useState(4)
  return (
    <div className="cc-open">
      <h2>"사지 말고 빌려 쓰자"의 흐름</h2>
      <ol className="cc-flow" aria-label="서비스 컴퓨팅의 흐름">
        {ERA.map((e, k) => <li key={e.k} className={k === i ? 'on' : ''}><button type="button" aria-pressed={k === i} onClick={() => setI(k)}><b>{k + 1}</b><span>{e.k}</span></button></li>)}
      </ol>
      <p className="cc-msg" aria-live="polite"><b>{ERA[i].k}</b>{ERA[i].d}</p>
    </div>
  )
}

/* ================================================== 1. IaaS · PaaS · SaaS 층 */

const STACK = ['애플리케이션', '데이터', '런타임', '미들웨어', '운영체제', '가상화', '서버', '저장소', '네트워크']
type Model = 'on' | 'iaas' | 'paas' | 'saas'
const MODEL: Record<Model, { name: string; mine: number; ex: string; pizza: string }> = {
  on: { name: '직접 운영 (온프레미스)', mine: 9, ex: '회사 전산실의 서버', pizza: '집에서 반죽부터 직접 만든 피자' },
  iaas: { name: 'IaaS', mine: 5, ex: 'AWS EC2, Azure VM 같은 가상 서버', pizza: '사 온 냉동 피자를 내 오븐에 굽기' },
  paas: { name: 'PaaS', mine: 2, ex: 'Heroku, Google App Engine 같은 개발 플랫폼', pizza: '배달 피자 (식탁과 음료는 내가)' },
  saas: { name: 'SaaS', mine: 0, ex: 'Gmail, Microsoft 365, 슬랙', pizza: '식당에 가서 먹기' },
}

function StackLab() {
  const [m, setM] = useState<Model>('iaas')
  const x = MODEL[m]
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="클라우드 서비스 모델">
        {(Object.keys(MODEL) as Model[]).map(k => <button key={k} type="button" aria-pressed={m === k} onClick={() => setM(k)}>{MODEL[k].name}</button>)}
      </div>
      <div className="cc-stackwrap">
        <ol className="cc-stack" aria-label={`${x.name}: 위에서 ${x.mine}층은 내가, 나머지는 서비스 회사가 관리`}>
          {STACK.map((s, k) => <li key={s} className={k < x.mine ? 'mine' : 'theirs'}><span>{s}</span><small>{k < x.mine ? '내가 관리' : '서비스 회사가 관리'}</small></li>)}
        </ol>
        <div className="cc-stackinfo">
          <p className="cc-legend"><span className="mine">내가 관리</span><span className="theirs">서비스 회사가 관리</span></p>
          <div className="aic-stats cc-stats1" aria-live="polite">
            <div><small>내가 관리하는 층</small><b>{x.mine} / 9</b></div>
            <div><small>예시</small><b>{x.ex}</b></div>
            <div><small>피자로 치면</small><b>{x.pizza}</b></div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ================================================== 2. 탄력성: 쓴 만큼 */

const DEMAND = [20, 15, 12, 10, 10, 14, 25, 45, 70, 80, 75, 70, 85, 90, 80, 70, 65, 72, 88, 95, 75, 55, 40, 28]
type Plan = 'peak' | 'avg' | 'auto'
const PLAN: Record<Plan, string> = { peak: '가장 바쁠 때에 맞춰 서버 구입', avg: '평균에 맞춰 서버 구입', auto: '클라우드 · 필요할 때 늘렸다 줄이기' }

function ElasticLab() {
  const [p, setP] = useState<Plan>('peak')
  const W = 560, H = 230, L = 34, B = 28
  const n = DEMAND.length
  const bw = (W - L - 10) / n
  const y = (v: number) => H - B - (v / 100) * (H - B - 10)
  const avg = DEMAND.reduce((a, b) => a + b, 0) / n
  const cap = (h: number) => (p === 'peak' ? 95 : p === 'avg' ? Math.round(avg) : Math.min(100, Math.ceil(DEMAND[h] / 10) * 10))
  const waste = DEMAND.reduce((s, d, h) => s + Math.max(0, cap(h) - d), 0)
  const short = DEMAND.reduce((s, d, h) => s + Math.max(0, d - cap(h)), 0)
  const used = DEMAND.reduce((s, d) => s + d, 0)
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="서버 준비 방식">
        {(Object.keys(PLAN) as Plan[]).map(k => <button key={k} type="button" aria-pressed={p === k} onClick={() => setP(k)}>{PLAN[k]}</button>)}
      </div>
      <svg className="cc-svg cc-elastic" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`하루 동안의 요청량과 준비한 서버. 남는 서버 ${waste}, 모자란 서버 ${short}`}>
        {[0, 50, 100].map(v => <g key={v}><line x1={L} x2={W - 10} y1={y(v)} y2={y(v)} className="grid" /><text x={L - 5} y={y(v) + 4} textAnchor="end" className="mut">{v}</text></g>)}
        {DEMAND.map((d, h) => {
          const c = cap(h)
          const x0 = L + h * bw + 1
          return (
            <g key={h}>
              <rect x={x0} y={y(Math.min(d, c))} width={bw - 2} height={y(0) - y(Math.min(d, c))} className="use" />
              {c > d && <rect x={x0} y={y(c)} width={bw - 2} height={y(d) - y(c)} className="waste" />}
              {d > c && <rect x={x0} y={y(d)} width={bw - 2} height={y(c) - y(d)} className="short" />}
            </g>
          )
        })}
        {[0, 6, 12, 18, 23].map(h => <text key={h} x={L + h * bw + bw / 2} y={H - 8} textAnchor="middle" className="mut">{h}시</text>)}
      </svg>
      <p className="cc-legend"><span className="use">실제로 쓴 서버</span><span className="waste">놀고 있는 서버(낭비)</span><span className="short">모자라서 못 받은 요청</span></p>
      <div className="aic-stats cc-stats3" aria-live="polite">
        <div><small>놀린 서버</small><b>{Math.round((waste / used) * 100)}%</b></div>
        <div><small>놓친 요청</small><b>{Math.round((short / used) * 100)}%</b></div>
        <div><small>방식</small><b>{p === 'auto' ? '쓴 만큼' : '고정'}</b></div>
      </div>
      <p className="aic-note small">하루 24시간의 요청량을 지어낸 설명용 그래프예요. 퍼센트는 실제로 쓴 양에 견준 값이에요.</p>
    </div>
  )
}

/* ================================================== 3. 클라이언트-서버 vs P2P */

function P2pLab() {
  const [n, setN] = useState(20)
  const cs = n / 10
  const p2p = Math.max(0.1, n / (10 + n))
  const max = Math.max(cs, 1.2)
  return (
    <div className="aic-panel">
      <div className="aic-slider">
        <label htmlFor="cc10-n"><span>같은 파일을 받으려는 사람 수</span><b>{n}명</b></label>
        <input id="cc10-n" type="range" min={1} max={100} step={1} value={n} onChange={e => setN(Number(e.target.value))} />
      </div>
      <Vs label="클라이언트-서버와 P2P" sides={[
        { tag: '서버 한 곳에서', title: '클라이언트-서버', pic: <Chips parts={['서버', '→', '모든 사람']} />, points: ['서버 혼자 모두에게 보내요', '사람이 늘수록 줄이 길어져요'] },
        { tag: '서로 나눠서', title: 'P2P', pic: <Chips parts={['사람', '⇄', '사람', '⇄', '사람']} />, points: ['받은 조각을 서로 나눠 줘요', '사람이 늘면 보내는 쪽도 늘어요'] },
      ]} />
      <div className="cc-hbars" aria-live="polite">
        <div className="cc-hbar"><span>클라이언트-서버</span><div className="track"><i className="warn" style={{ width: Math.max(6, (cs / max) * 100) + '%' }}>{cs.toFixed(1)}</i></div></div>
        <div className="cc-hbar"><span>P2P</span><div className="track"><i className="good" style={{ width: Math.max(6, (p2p / max) * 100) + '%' }}>{p2p.toFixed(1)}</i></div></div>
      </div>
      <p className="aic-note small">모두가 다 받기까지 걸리는 시간이에요. 서버는 10명분, 사람마다 1명분씩 올려 보낼 수 있다고 가정한 설명용 계산이에요.</p>
    </div>
  )
}

/* ================================================================ 시험 정리 */

const EXAM: ExamItem[] = [
  { term: 'ASP와 xSP', def: '응용 프로그램을 인터넷으로 빌려주고 운영을 대신해 주는 사업자(ASP). 분야별로 다양한 서비스 제공자(xSP)로 나뉜다.', points: ['고객별 설치·맞춤(싱글 테넌시) 위주', 'xSP 예: ISP(인터넷), SSP(스토리지), MSP(관리), BSP(업무)'] },
  { term: 'SaaS', def: '하나의 소프트웨어 인스턴스를 여러 고객이 인터넷으로 함께 쓰는 서비스.', points: ['멀티테넌시: 하나의 시스템을 여러 고객이 공유하되 데이터는 분리', '사용량 기반 과금, 자동 업데이트', 'ASP와 차이: 공유 구조와 설정 기반 맞춤'] },
  { term: '유틸리티 컴퓨팅', def: '전기·수도처럼 컴퓨팅 자원을 필요한 만큼 쓰고 쓴 만큼 비용을 내는 모델.', points: ['온디맨드, 종량제', '가상화와 자동화가 기반'] },
  { term: '그리드 컴퓨팅', def: '지리적으로 흩어진 여러 기관의 컴퓨팅 자원을 네트워크로 묶어 하나의 거대한 시스템처럼 쓰는 기술.', points: ['주로 과학 계산, 대규모 연구', '여러 소유자의 이기종 자원을 미들웨어로 통합'] },
  { term: 'P2P', def: '중앙 서버 없이(또는 최소한으로) 참여자끼리 직접 자원을 주고받는 구조.', points: ['순수 P2P: 서버 없음', '하이브리드 P2P: 검색·목록만 서버가 담당', '참여자가 늘수록 자원도 늘어 확장성 좋음, 보안·저작권 관리 어려움'] },
  { term: '클라우드 컴퓨팅', def: '인터넷을 통해 서버·저장소·소프트웨어 같은 자원을 필요할 때 빌려 쓰는 컴퓨팅.', points: ['서비스 모델: IaaS · PaaS · SaaS', '배치 모델: 퍼블릭 · 프라이빗 · 하이브리드 · 커뮤니티', '특징(NIST): 셀프서비스, 넓은 네트워크 접근, 자원 풀링, 빠른 탄력성, 사용량 측정'] },
]

const QUIZ: QuizItem[] = [
  { q: '서버와 운영체제는 클라우드 회사가 관리하고, 나는 내 프로그램 코드만 올려서 실행하면 되는 모델은?', options: ['IaaS', 'PaaS', 'SaaS', '온프레미스'], answer: 1, why: 'PaaS는 실행 환경까지 제공해서 개발자는 애플리케이션과 데이터만 신경 쓰면 돼요. IaaS는 운영체제부터 내가, SaaS는 완성된 프로그램을 그냥 써요.' },
  { q: 'Gmail이나 Microsoft 365처럼 완성된 프로그램을 웹으로 바로 쓰는 것은?', options: ['IaaS', 'PaaS', 'SaaS', '그리드'], answer: 2, why: 'SaaS는 소프트웨어 자체를 서비스로 받아요. 여러 고객이 같은 시스템을 함께 쓰는 멀티테넌시 구조가 특징이에요.' },
  { q: '요청이 많을 때 서버를 늘리고 적을 때 줄여, 쓴 만큼만 비용을 내는 클라우드의 특징은?', options: ['탄력성(Elasticity)', '지역성', '교착상태', '스래싱'], answer: 0, why: '빠른 탄력성 덕분에 가장 바쁠 때에 맞춰 서버를 미리 사 두지 않아도 돼요.' },
  { q: '받으려는 사람이 늘수록 나눠 주는 사람도 함께 늘어나는 구조는?', options: ['클라이언트-서버', 'P2P', 'SMP', 'DAS'], answer: 1, why: 'P2P에서는 참여자가 받은 조각을 다른 참여자에게 나눠 주므로 사람이 늘어도 크게 느려지지 않아요.' },
]

/* ===================================================================== 본문 */

export default function CompCh10() {
  return (
    <>
      <Head tag="10장 · 사지 말고 빌려 쓰기" title="서비스가 된 컴퓨팅" lead="예전에는 회사마다 서버를 사서 전산실에 두었어요. 이제는 필요한 만큼 인터넷으로 빌려 써요. 어떤 흐름으로 여기까지 왔고, 무엇을 얼마나 빌리는지 그림으로 봐요." />
      <PageRef pages="205–268쪽" />
      <EraLine />
      <Analogy><b>전기처럼.</b> 집집마다 발전기를 두지 않고 전력 회사에서 전기를 받아 쓴 만큼 내죠. 클라우드는 서버와 프로그램을 그렇게 쓰는 방식이에요.</Analogy>

      <Block no="1 / 3" title="무엇을 빌리느냐: IaaS · PaaS · SaaS">
        <p>컴퓨터를 아홉 층으로 나눠 봤어요. 탭을 바꾸면 내가 관리할 층(진한 색)이 줄어들어요.</p>
        <StackLab />
      </Block>

      <Block no="2 / 3" title="쓴 만큼만: 서버를 언제 얼마나 준비할까요?">
        <p>하루 동안 요청량은 출렁여요. 서버를 미리 사 두는 방식과 클라우드처럼 늘렸다 줄이는 방식을 비교해 보세요.</p>
        <ElasticLab />
      </Block>

      <Block no="3 / 3" title="한 곳에서 나눠 줄까, 서로 나눌까 (P2P)">
        <p>받으려는 사람 수를 늘려 보세요. 서버 한 곳에서 보내면 점점 느려지지만, 서로 나누면 거의 그대로예요.</p>
        <P2pLab />
      </Block>

      <PicSummary items={[
        { pic: ['IaaS', '=', '서버 빌리기'], t: 'IaaS', d: '가상 서버·저장소를 빌려요. OS부터는 내가 관리해요.' },
        { pic: ['PaaS', '=', '실행 환경 빌리기'], t: 'PaaS', d: '코드만 올리면 실행돼요.' },
        { pic: ['SaaS', '=', '프로그램 빌리기'], t: 'SaaS', d: '웹으로 바로 써요. 여러 고객이 함께 써요(멀티테넌시).' },
        { pic: ['요청', '↑', '서버', '↑'], t: '탄력성', d: '바쁠 땐 늘리고 한가할 땐 줄여 쓴 만큼 내요.' },
        { pic: ['기관', '+', '기관', '→', '거대한 계산'], t: '그리드', d: '흩어진 컴퓨터를 묶어 큰 계산을 함께 해요.' },
        { pic: ['사람', '⇄', '사람'], t: 'P2P', d: '서로 나눠 주니 사람이 늘어도 버텨요.' },
      ]} />

      <Interview items={[
        { q: 'IaaS, PaaS, SaaS의 차이를 설명해 보세요.', a: '어디까지 빌리느냐의 차이예요. IaaS는 가상 서버와 저장소 같은 인프라를 빌려 운영체제부터 직접 관리하고, PaaS는 실행 환경까지 빌려 코드만 올리면 되며, SaaS는 완성된 소프트웨어를 웹으로 바로 써요.' },
        { q: '클라우드를 쓰면 어떤 점이 좋은가요?', a: '서버를 미리 사지 않고 필요할 때 바로 빌려 쓰고, 요청량에 맞춰 늘리고 줄일 수 있어 쓴 만큼만 비용을 내요. 대신 데이터 위치와 보안, 특정 업체에 묶이는 문제, 장기적으로는 비용이 더 들 수 있는 점을 따져야 해요.' },
        { q: '퍼블릭, 프라이빗, 하이브리드 클라우드의 차이는?', a: '퍼블릭은 여러 고객이 함께 쓰는 공용 클라우드(AWS 등), 프라이빗은 한 조직만 쓰는 전용 클라우드, 하이브리드는 둘을 연결해 민감한 데이터는 프라이빗에, 변동이 큰 업무는 퍼블릭에 두는 방식이에요.' },
      ]} />

      <Deeper title="더 깊이 보기 · ASP와 SaaS, 그리드와 클라우드, 배치 모델, 가상화" hint="교재의 세부 내용과 시험용 정리예요.">
        <CompareTable caption="ASP와 SaaS" head={['구분', 'ASP', 'SaaS']} rows={[
          ['구조', '고객마다 따로 설치(싱글 테넌시)', '하나의 시스템을 여러 고객이 공유(멀티테넌시)'],
          ['맞춤', '고객별 개발', '설정으로 맞춤'],
          ['업데이트', '고객별로 따로', '모든 고객에게 한 번에'],
          ['과금', '월정액 위주', '사용량 · 사용자 수 기반'],
        ]} />
        <CompareTable caption="그리드와 클라우드" head={['구분', '그리드', '클라우드']} rows={[
          ['목적', '큰 계산을 여러 기관이 함께', '자원을 서비스로 빌려줌'],
          ['자원 소유', '여러 기관', '서비스 제공자 한 곳(데이터센터)'],
          ['주 사용자', '연구 기관', '기업 · 개인'],
          ['핵심 기술', '미들웨어로 이기종 자원 통합', '가상화와 자동화'],
        ]} />
        <CompareTable caption="클라우드 배치 모델" head={['모델', '설명']} rows={[
          ['퍼블릭', '여러 고객이 공용 인프라를 함께 사용'],
          ['프라이빗', '한 조직만 쓰는 전용 클라우드'],
          ['하이브리드', '퍼블릭과 프라이빗을 연결해 함께 사용'],
          ['커뮤니티', '목적이 같은 여러 조직이 공동으로 사용'],
        ]} />
        <Vs label="하이퍼바이저 종류" sides={[
          { tag: '타입 1 · 베어메탈', title: '하드웨어 위에 바로', pic: <Chips parts={['VM', 'VM', '↓', '하이퍼바이저', '↓', '하드웨어']} />, points: ['VMware ESXi, Hyper-V, KVM'], good: '빠르고 안정적이라 서버에 써요' },
          { tag: '타입 2 · 호스트형', title: 'OS 위의 프로그램으로', pic: <Chips parts={['VM', '↓', '하이퍼바이저', '↓', 'OS', '↓', '하드웨어']} />, points: ['VirtualBox, VMware Workstation'], good: '설치가 쉬워 개인 PC에 써요', bad: '한 층을 더 거쳐서 느려요' },
        ]} />
        <ExamSheet items={EXAM} />
      </Deeper>

      <MiniQuiz id="cc10-quiz" items={QUIZ} />
      <Pill tone="good">코스를 모두 마쳤어요. 코스 지도에서 다시 보고 싶은 장으로 돌아갈 수 있어요.</Pill>
    </>
  )
}
