import { useState } from 'react'
import { Head, Analogy, Block, Pill } from './AiParts'
import { PageRef, ExamSheet, CompareTable, MiniQuiz, Interview, Deeper, PicSummary, Vs, Chips, StepFlow, type ExamItem, type QuizItem } from './CompParts'

/* ======================================================== 1. 주소 변환 실습 */

const PAGES = 8
const FRAMES = 4

function MapLab() {
  // frame -> page, and last-used time per frame
  const [frames, setFrames] = useState<(number | null)[]>([0, 3, null, null])
  const [used, setUsed] = useState<number[]>([0, 1, 0, 0])
  const [clock, setClock] = useState(2)
  const [faults, setFaults] = useState(0)
  const [hits, setHits] = useState(0)
  const [msg, setMsg] = useState('프로그램의 페이지(왼쪽)를 눌러 접근해 보세요. 페이지 0과 3만 메모리에 올라와 있어요.')
  const [hot, setHot] = useState<{ page: number; frame: number; fault: boolean } | null>(null)

  const access = (p: number) => {
    const f = frames.indexOf(p)
    const nu = used.slice()
    if (f >= 0) {
      nu[f] = clock; setUsed(nu); setHits(hits + 1); setHot({ page: p, frame: f, fault: false })
      setMsg(`페이지 ${p}: 페이지 테이블을 보니 프레임 ${f}에 있어요. 바로 읽어요.`)
    } else {
      let slot = frames.indexOf(null)
      let evicted: number | null = null
      if (slot < 0) { slot = 0; nu.forEach((u, k) => { if (u < nu[slot]) slot = k }); evicted = frames[slot] }
      const nf = frames.slice(); nf[slot] = p; nu[slot] = clock
      setFrames(nf); setUsed(nu); setFaults(faults + 1); setHot({ page: p, frame: slot, fault: true })
      setMsg(evicted === null
        ? `페이지 ${p}: 메모리에 없어요(페이지 부재). 디스크에서 빈 프레임 ${slot}으로 가져왔어요.`
        : `페이지 ${p}: 메모리에 없어요(페이지 부재). 프레임이 꽉 차서 가장 오래 안 쓴 페이지 ${evicted}을(를) 디스크로 내보내고 그 자리(프레임 ${slot})에 가져왔어요.`)
    }
    setClock(clock + 1)
  }
  const reset = () => { setFrames([0, 3, null, null]); setUsed([0, 1, 0, 0]); setClock(2); setFaults(0); setHits(0); setHot(null); setMsg('처음 상태로 돌렸어요.') }

  return (
    <div className="aic-panel">
      <div className="cc-vm">
        <div className="col">
          <h3>프로그램이 보는 주소<small>가상 페이지 8개</small></h3>
          <div className="pages" role="group" aria-label="가상 페이지">
            {Array.from({ length: PAGES }, (_, p) => {
              const f = frames.indexOf(p)
              return <button key={p} type="button" className={(f >= 0 ? 'in c' + f : 'out') + (hot?.page === p ? ' hot' : '')} onClick={() => access(p)}>페이지 {p}<small>{f >= 0 ? '메모리' : '디스크'}</small></button>
            })}
          </div>
        </div>
        <div className="col table">
          <h3>페이지 테이블<small>"몇 번이 어디 있나" 목록</small></h3>
          <table><tbody>{Array.from({ length: PAGES }, (_, p) => { const f = frames.indexOf(p); return <tr key={p} className={hot?.page === p ? 'hot' : ''}><th scope="row">{p}</th><td>{f >= 0 ? '프레임 ' + f : '— 없음'}</td></tr> })}</tbody></table>
        </div>
        <div className="col">
          <h3>실제 메모리<small>프레임 4칸</small></h3>
          <div className="frames">
            {frames.map((p, f) => <div key={f} className={(p === null ? 'empty' : 'c' + f) + (hot?.frame === f ? (hot.fault ? ' flt' : ' hot') : '')}><small>프레임 {f}</small>{p === null ? '비어 있음' : '페이지 ' + p}</div>)}
          </div>
          <div className="disk">디스크: 나머지 페이지 보관</div>
        </div>
      </div>
      <p className="cc-msg" aria-live="polite"><b>{hot ? (hot.fault ? '페이지 부재' : '바로 찾음') : '안내'}</b>{msg}</p>
      <div className="aic-stats cc-stats3">
        <div><small>바로 찾음</small><b>{hits}</b></div>
        <div><small>페이지 부재</small><b>{faults}</b></div>
        <div><small>메모리 칸</small><b>{FRAMES}개</b></div>
      </div>
      <div className="aic-row"><button type="button" className="aic-btn ghost" onClick={reset}>처음부터</button></div>
    </div>
  )
}

/* ====================================================== 2. FIFO vs LRU 경주 */

const REF = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2]

function simulate(kind: 'fifo' | 'lru', upto: number) {
  const fr: number[] = []
  const meta: number[] = [] // fifo: 들어온 시각, lru: 마지막 사용 시각
  const cols: { fr: (number | null)[]; fault: boolean }[] = []
  for (let t = 0; t < upto; t++) {
    const p = REF[t]
    const at = fr.indexOf(p)
    let fault = false
    if (at >= 0) { if (kind === 'lru') meta[at] = t } else {
      fault = true
      if (fr.length < 3) { fr.push(p); meta.push(t) } else {
        let v = 0; meta.forEach((m, k) => { if (m < meta[v]) v = k })
        fr[v] = p; meta[v] = t
      }
    }
    cols.push({ fr: [0, 1, 2].map(k => (k < fr.length ? fr[k] : null)), fault })
  }
  return cols
}

function RaceTable({ kind, upto }: { kind: 'fifo' | 'lru'; upto: number }) {
  const cols = simulate(kind, upto)
  const faults = cols.filter(c => c.fault).length
  return (
    <div className="cc-race2">
      <h3>{kind === 'fifo' ? 'FIFO · 먼저 들어온 것부터 내보내기' : 'LRU · 가장 오래 안 쓴 것부터 내보내기'} <b>부재 {faults}번</b></h3>
      <div className="aic-tablewrap">
        <table className="cc-reftab">
          <thead><tr><th scope="col">요청</th>{REF.map((p, t) => <th key={t} scope="col" className={t < upto ? '' : 'todo'}>{p}</th>)}</tr></thead>
          <tbody>
            {[0, 1, 2].map(r => (
              <tr key={r}><th scope="row">칸 {r + 1}</th>{REF.map((_, t) => <td key={t} className={t < upto && cols[t].fault ? 'f' : ''}>{t < upto ? (cols[t].fr[r] ?? '') : ''}</td>)}</tr>
            ))}
            <tr className="mk"><th scope="row">부재</th>{REF.map((_, t) => <td key={t}>{t < upto && cols[t].fault ? '●' : ''}</td>)}</tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ReplaceLab() {
  const [upto, setUpto] = useState(REF.length)
  return (
    <div className="aic-panel">
      <div className="aic-slider">
        <label htmlFor="cc6-upto"><span>몇 번째 요청까지 볼까요</span><b>{upto} / {REF.length}</b></label>
        <input id="cc6-upto" type="range" min={1} max={REF.length} step={1} value={upto} onChange={e => setUpto(Number(e.target.value))} />
      </div>
      <RaceTable kind="fifo" upto={upto} />
      <RaceTable kind="lru" upto={upto} />
      <p className="aic-note">메모리 칸은 3개, 요청 순서는 같아요. 주황색 칸이 페이지 부재(디스크까지 다녀옴)예요. 최근에 쓴 것을 남기는 LRU가 지역성 덕분에 보통 더 적게 부재가 나요.</p>
    </div>
  )
}

/* ====================================================== 3. 스래싱 곡선 */

const util = (n: number) => (n <= 5 ? Math.min(92, 20 * n) : 92 * Math.exp(-(n - 5) * 0.42))

function ThrashLab() {
  const [n, setN] = useState(3)
  const W = 520, H = 220, L = 40, B = 30
  const px = (x: number) => L + ((x - 1) / 11) * (W - L - 14)
  const py = (y: number) => H - B - (y / 100) * (H - B - 12)
  const pts = Array.from({ length: 111 }, (_, k) => 1 + k / 10).map(x => `${px(x).toFixed(1)},${py(util(x)).toFixed(1)}`).join(' ')
  const u = util(n)
  return (
    <div className="aic-panel">
      <div className="aic-slider">
        <label htmlFor="cc6-n"><span>동시에 띄운 프로그램 수</span><b>{n}개</b></label>
        <input id="cc6-n" type="range" min={1} max={12} step={1} value={n} onChange={e => setN(Number(e.target.value))} />
      </div>
      <svg className="cc-svg cc-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`프로그램 ${n}개일 때 CPU 사용률 약 ${Math.round(u)}%`}>
        {[0, 50, 100].map(v => <g key={v}><line x1={L} x2={W - 14} y1={py(v)} y2={py(v)} className="grid" /><text x={L - 6} y={py(v) + 4} textAnchor="end" className="mut">{v}%</text></g>)}
        <rect x={px(5.6)} y={12} width={W - 14 - px(5.6)} height={H - B - 12} className="zone" />
        <text x={px(9)} y={30} textAnchor="middle" className="mut">스래싱 구간</text>
        <polyline points={pts} className="ln smp" />
        <circle cx={px(n)} cy={py(u)} r="7" className="dot" />
        <text x={W / 2} y={H - 4} textAnchor="middle" className="mut">동시에 띄운 프로그램 수 →</text>
      </svg>
      <p className={n > 5 ? 'cc-booknote' : 'aic-donenote'} aria-live="polite"><b>CPU 사용률 약 {Math.round(u)}%.</b> {n > 5 ? '메모리가 모자라 페이지를 넣고 빼는 데만 시간을 다 써요. 프로그램을 더 띄울수록 오히려 느려지는 이 상태를 스래싱이라고 해요.' : '프로그램이 늘수록 CPU가 바쁘게 일해요. 아직 메모리가 충분해요.'}</p>
      <p className="aic-note small">곡선 모양은 개념을 보여 주기 위한 그림이에요.</p>
    </div>
  )
}

/* ================================================================ 시험 정리 */

const EXAM: ExamItem[] = [
  { term: '가상 메모리', def: '보조기억장치를 주기억장치처럼 사용해, 실제 메모리보다 큰 프로그램을 실행할 수 있게 하는 기법.', points: ['가상 주소 → 물리 주소 변환(MMU)', '프로세스마다 독립된 주소 공간 → 보호', '페이징 / 세그먼테이션'] },
  { term: '페이징', def: '가상 주소 공간과 물리 메모리를 같은 크기의 블록(페이지/프레임)으로 나누어 관리.', points: ['외부 단편화 없음, 내부 단편화 발생 가능', '페이지 테이블로 주소 변환', 'TLB: 최근 변환 결과를 저장하는 고속 캐시'] },
  { term: '세그먼테이션', def: '프로그램을 코드·데이터·스택처럼 논리적 의미 단위(크기 제각각)로 나누어 관리.', points: ['내부 단편화 없음, 외부 단편화 발생', '세그먼트 테이블(기준 주소 + 길이)'] },
  { term: '요구 페이징과 페이지 부재', def: '필요한 페이지만 그때그때 메모리에 올리는 방식. 없는 페이지를 참조하면 페이지 부재(Page Fault)가 발생한다.', points: ['부재 시: 인터럽트 → 디스크에서 읽기 → 테이블 갱신 → 명령 재실행', '부재율이 높으면 성능 급락'] },
  { term: '페이지 교체 알고리즘', def: '빈 프레임이 없을 때 내보낼 페이지를 고르는 방법.', points: ['OPT: 앞으로 가장 오래 안 쓸 페이지 (이론상 최적, 구현 불가)', 'FIFO: 가장 먼저 들어온 페이지 (벨레이디 이상 현상 가능)', 'LRU: 가장 오래 사용하지 않은 페이지', 'LFU, NUR(참조·변경 비트), 2차 기회(Clock)'] },
  { term: '스래싱과 작업 세트', def: '페이지 부재가 지나치게 잦아 실제 실행보다 페이지 교체에 시간을 더 쓰는 현상이 스래싱.', points: ['원인: 다중 프로그래밍 정도가 너무 높음', '작업 세트(Working Set): 일정 시간 동안 자주 참조하는 페이지 집합을 메모리에 유지', 'PFF: 페이지 부재 빈도로 프레임 수 조절'] },
]

const QUIZ: QuizItem[] = [
  { q: '가상 메모리 덕분에 할 수 있는 일로 알맞은 것은?', options: ['CPU 클록을 높인다', '실제 메모리보다 큰 프로그램을 실행한다', '디스크를 없앤다', '캐시를 키운다'], answer: 1, why: '당장 필요한 페이지만 메모리에 올리고 나머지는 디스크에 두기 때문에 실제 메모리보다 큰 프로그램도 돌릴 수 있어요.' },
  { q: '접근하려는 페이지가 메모리에 없을 때 일어나는 일은?', options: ['캐시 적중', '페이지 부재(Page Fault)', '교착상태', '문맥 교환만 일어남'], answer: 1, why: '페이지 부재가 나면 운영체제가 디스크에서 그 페이지를 가져오고, 메모리가 꽉 찼다면 다른 페이지를 내보내요.' },
  { q: '프로그램을 너무 많이 띄워서 페이지를 넣고 빼느라 오히려 느려지는 현상은?', options: ['스래싱', '스와핑', '스풀링', '캐싱'], answer: 0, why: '메모리가 모자라 페이지 부재가 끊임없이 일어나면 CPU는 거의 놀고 디스크만 바빠져요. 이것이 스래싱이에요.' },
  { q: '주소 변환 결과를 저장해 두어 페이지 테이블을 매번 보지 않게 해 주는 장치는?', options: ['TLB', 'DMA', 'RAID', 'PCB'], answer: 0, why: 'TLB는 주소 변환 전용 캐시예요. 여기서 찾으면 메모리에 있는 페이지 테이블을 읽지 않아도 돼요.' },
]

/* ===================================================================== 본문 */

export default function CompCh6() {
  return (
    <>
      <Head tag="6장 · 메모리의 착시" title="가상 메모리" lead="모든 프로그램은 '메모리를 혼자 다 쓴다'고 믿고 돌아가요. 운영체제가 그렇게 보이도록 주소를 바꿔 주기 때문이에요. 지도처럼 그려서 봐요." />
      <PageRef pages="99–111, 123–134쪽" />
      <div className="cc-open">
        <h2>가상 메모리를 그림 한 장으로</h2>
        <div className="cc-vmflow">
          <div><b>프로그램</b><small>가상 주소로 요청</small></div><i aria-hidden="true">→</i>
          <div><b>주소 변환</b><small>MMU · TLB · 페이지 테이블</small></div><i aria-hidden="true">→</i>
          <div className="mem"><b>실제 메모리</b><small>있으면 바로</small></div>
          <div className="dsk"><b>디스크</b><small>없으면 가져오기</small></div>
        </div>
        <p>프로그램은 진짜 위치를 몰라요. 목록(페이지 테이블)을 보고 운영체제와 하드웨어가 대신 찾아 줘요.</p>
      </div>
      <Analogy><b>도서관 책상.</b> 책(프로그램)은 수천 쪽인데 책상(메모리)에는 몇 장만 펼칠 수 있어요. 지금 보는 쪽만 책상에 두고, 나머지는 서고(디스크)에 둬요. 다른 쪽이 필요하면 서고에서 가져오고 안 보는 쪽을 돌려놔요.</Analogy>

      <Block no="1 / 3" title="페이지를 눌러 메모리에 올려 보세요">
        <p>프로그램은 8쪽(페이지)인데 메모리 자리는 4칸뿐이에요. 같은 색이 같은 짝이에요.</p>
        <MapLab />
      </Block>

      <Block no="2 / 3" title="누구를 내보낼까요? FIFO와 LRU">
        <p>같은 요청 순서로 두 방식을 겨뤄 봐요. 슬라이더로 한 칸씩 따라가 보세요.</p>
        <ReplaceLab />
      </Block>

      <Block no="3 / 3" title="프로그램을 많이 띄우면 항상 좋을까요?">
        <ThrashLab />
      </Block>

      <PicSummary items={[
        { pic: ['가상 주소', '→', '변환', '→', '물리 주소'], t: '가상 메모리', d: '프로그램마다 자기만의 주소를 주고 실제 위치는 OS가 관리해요.' },
        { pic: ['페이지', '=', '같은 크기 조각'], t: '페이징', d: '프로그램과 메모리를 같은 크기로 잘라 빈칸 아무 데나 넣어요.' },
        { pic: ['없음', '→', '디스크에서', '→', '올리기'], t: '페이지 부재', d: '필요한 페이지가 없으면 디스크에서 가져와요. 아주 느린 일이에요.' },
        { pic: ['오래 안 씀', '→', '내보내기'], t: 'LRU 교체', d: '최근에 쓴 것을 남기면 지역성 덕분에 부재가 줄어요.' },
        { pic: ['최근 변환', '→', 'TLB'], t: 'TLB', d: '주소 변환 결과를 기억하는 작은 캐시예요.' },
        { pic: ['너무 많이', '→', '넣고 빼기만'], t: '스래싱', d: '메모리가 모자라 교체만 하다 CPU가 놀아요.' },
      ]} />

      <Interview items={[
        { q: '가상 메모리가 무엇이고 왜 쓰나요?', a: '프로그램마다 독립된 가상 주소 공간을 주고, 운영체제가 이를 실제 메모리 위치로 바꿔 주는 기법이에요. 실제 메모리보다 큰 프로그램을 돌릴 수 있고, 프로그램끼리 메모리를 침범하지 못하게 보호해요.' },
        { q: '페이지 부재(Page Fault)가 나면 무슨 일이 일어나나요?', a: '필요한 페이지가 메모리에 없으면 운영체제가 디스크에서 그 페이지를 읽어 오고, 메모리가 꽉 찼다면 LRU 같은 방식으로 다른 페이지를 내보낸 뒤 페이지 테이블을 고치고 명령을 다시 실행해요.' },
        { q: '스래싱이란?', a: '실행 중인 프로그램에 비해 메모리가 부족해서 페이지 부재가 계속 일어나, CPU는 놀고 페이지 교체에만 시간을 쓰는 현상이에요. 동시에 돌리는 프로그램 수를 줄이거나 메모리를 늘리고, 작업 세트를 유지해서 막아요.' },
      ]} />

      <Deeper title="더 깊이 보기 · 주소 변환 순서, 페이징과 세그먼테이션, 단편화, 교체 알고리즘" hint="교재의 세부 내용과 시험용 정리예요.">
        <h3 className="cc-sub">주소 하나가 바뀌는 순서</h3>
        <StepFlow label="주소 변환" steps={[
          { t: '가상 주소', d: 'CPU가 "가상 주소 5번 페이지의 12번째 칸"을 달라고 해요(페이지 번호 + 오프셋).' },
          { t: 'TLB 확인', d: '먼저 TLB(변환 캐시)를 봐요. 있으면 바로 프레임 번호를 얻어요(TLB 적중).' },
          { t: '페이지 테이블', d: 'TLB에 없으면 메모리의 페이지 테이블을 읽어요. 찾으면 TLB에도 적어 둬요.' },
          { t: '페이지 부재', d: '테이블에 "메모리에 없음"이면 페이지 부재 인터럽트가 걸리고, OS가 디스크에서 가져와요.' },
          { t: '물리 주소', d: '프레임 번호 + 오프셋으로 실제 메모리 위치를 만들어 값을 읽어요.' },
        ]} />
        <Vs label="페이징과 세그먼테이션" sides={[
          { tag: '같은 크기로', title: '페이징', pic: <Chips parts={['4KB', '4KB', '4KB']} />, points: ['고정 크기 조각', '페이지 테이블'], good: '외부 단편화가 없어요', bad: '마지막 조각 안이 남는 내부 단편화' },
          { tag: '의미 단위로', title: '세그먼테이션', pic: <Chips parts={['코드', '데이터', '스택']} />, points: ['크기가 제각각인 논리 단위', '세그먼트 테이블(시작 주소 + 길이)'], good: '보호와 공유가 자연스러워요', bad: '조각 사이에 쓸 수 없는 틈(외부 단편화)' },
        ]} />
        <CompareTable caption="페이지 교체 알고리즘" head={['알고리즘', '내보낼 페이지', '특징']} rows={[
          ['OPT', '앞으로 가장 오래 안 쓸 것', '부재 최소, 미래를 알아야 해서 구현 불가(비교 기준)'],
          ['FIFO', '가장 먼저 들어온 것', '단순. 프레임을 늘렸는데 부재가 늘 수 있음(벨레이디 이상)'],
          ['LRU', '가장 오래 안 쓴 것', '지역성을 잘 반영, 사용 시각 기록 비용'],
          ['LFU', '사용 횟수가 가장 적은 것', '예전에 많이 쓴 페이지가 오래 남을 수 있음'],
          ['NUR · Clock', '참조 비트가 0인 것', 'LRU를 싸게 흉내 냄'],
        ]} />
        <CompareTable caption="페이지 크기에 따른 차이" head={['구분', '작을 때', '클 때']} rows={[
          ['페이지 테이블', '커짐', '작아짐'],
          ['내부 단편화', '적음', '많음'],
          ['디스크 입출력 횟수', '많음', '적음'],
          ['필요한 내용만 올리기', '정밀', '불필요한 내용도 함께'],
        ]} />
        <ExamSheet items={EXAM} />
      </Deeper>

      <MiniQuiz id="cc6-quiz" items={QUIZ} />
      <Pill tone="info">다음 장은 디스크와 장치에서 데이터를 주고받는 방법이에요.</Pill>
    </>
  )
}
