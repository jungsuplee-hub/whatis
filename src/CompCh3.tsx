import { useState } from 'react'
import { Head, Analogy, Block, Pill } from './AiParts'
import { PageRef, ExamSheet, CompareTable, MiniQuiz, Interview, Deeper, PicSummary, Vs, Chips, StepFlow, type ExamItem, type QuizItem } from './CompParts'

/* ======================================================= 1. 메모리 계층 피라미드 */

const LAYERS = [
  { name: '레지스터', where: 'CPU 안', size: '수백 바이트', human: '1초도 안 걸려요', w: 22 },
  { name: 'L1 캐시', where: 'CPU 코어 안', size: '수십 KB', human: '1초', w: 34 },
  { name: 'L2 · L3 캐시', where: 'CPU 칩 안', size: '수 MB ~ 수십 MB', human: '4초 ~ 40초', w: 48 },
  { name: '메인 메모리 (RAM)', where: '메인보드', size: '수 GB ~ 수백 GB', human: '약 2분', w: 64 },
  { name: 'SSD', where: '저장장치', size: '수백 GB ~ 수 TB', human: '약 하루', w: 82 },
  { name: 'HDD', where: '저장장치', size: '수 TB ~ 수십 TB', human: '약 4개월', w: 100 },
]

function Pyramid() {
  const [i, setI] = useState(3)
  const l = LAYERS[i]
  return (
    <div className="aic-panel">
      <div className="cc-pyr">
        <span className="side up">빠르고 · 비싸고 · 작아요 ▲</span>
        <div className="cc-pyrstack" role="group" aria-label="메모리 계층">
          {LAYERS.map((x, k) => (
            <button key={x.name} type="button" aria-pressed={k === i} className={'lv' + k} style={{ width: x.w + '%' }} onClick={() => setI(k)}>{x.name}</button>
          ))}
        </div>
        <span className="side down">▼ 느리고 · 싸고 · 커요</span>
      </div>
      <div className="aic-stats cc-stats3" aria-live="polite">
        <div><small>어디에</small><b>{l.where}</b></div>
        <div><small>크기</small><b>{l.size}</b></div>
        <div><small>L1을 1초로 치면</small><b>{l.human}</b></div>
      </div>
      <p className="aic-note">걸리는 시간은 감을 잡기 위한 대략적인 비유예요. 위층일수록 CPU에 가깝고 빠르지만, 비싸서 조금밖에 못 둬요.</p>
    </div>
  )
}

/* ====================================================== 2. 캐시 시뮬레이터 */

const PRESETS: { k: string; name: string; seq: number[]; hint: string }[] = [
  { k: 'time', name: '같은 것을 또 (시간 지역성)', seq: [5, 6, 5, 6, 5, 9, 5, 6], hint: '방금 쓴 것을 곧 또 써요. 반복문 속 변수가 그래요.' },
  { k: 'space', name: '옆 칸을 차례로 (공간 지역성)', seq: [0, 1, 2, 3, 4, 5, 6, 7], hint: '캐시는 두 칸씩 묶음(블록)으로 가져와요. 그래서 옆 칸은 이미 와 있어요. 배열을 차례로 읽을 때 그래요.' },
  { k: 'rand', name: '여기저기 아무 데나', seq: [3, 12, 7, 0, 14, 9, 5, 10], hint: '규칙이 없으면 캐시가 거의 도움이 안 돼요.' },
]
const SLOTS = 4

function runCache(seq: number[]) {
  const cache: ({ b: number; t: number } | null)[] = new Array(SLOTS).fill(null)
  const log: boolean[] = []
  let lastSlot = -1
  seq.forEach((addr, t) => {
    const b = addr >> 1
    const at = cache.findIndex(c => c?.b === b)
    if (at >= 0) { cache[at] = { b, t }; log.push(true); lastSlot = at; return }
    let slot = cache.findIndex(c => c === null)
    if (slot < 0) { slot = 0; cache.forEach((c, k) => { if (c && c.t < (cache[slot] as { t: number }).t) slot = k }) }
    cache[slot] = { b, t }
    log.push(false)
    lastSlot = slot
  })
  return { cache, log, lastSlot }
}

function CacheLab() {
  const [preset, setPreset] = useState('time')
  const [seq, setSeq] = useState<number[]>(PRESETS[0].seq)
  const [pos, setPos] = useState(0)
  const p = PRESETS.find(x => x.k === preset)
  const { cache, log, lastSlot } = runCache(seq.slice(0, pos))
  const hits = log.filter(Boolean).length
  const avg = pos ? (hits * 1 + (pos - hits) * 100) / pos : 0
  const cur = pos ? seq[pos - 1] : -1
  const choose = (k: string) => { const q = PRESETS.find(x => x.k === k)!; setPreset(k); setSeq(q.seq); setPos(0) }
  const pick = (addr: number) => { const s = [...seq.slice(0, pos), addr]; setPreset('free'); setSeq(s); setPos(s.length) }

  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="요청 패턴">
        {PRESETS.map(x => <button key={x.k} type="button" aria-pressed={preset === x.k} onClick={() => choose(x.k)}>{x.name}</button>)}
      </div>
      {p && <p className="aic-note small">{p.hint}</p>}

      <div className="cc-cachebox">
        <div>
          <h3 className="cc-sub">CPU 옆 캐시 (4칸)</h3>
          <div className="cc-slots4">
            {cache.map((c, k) => (
              <div key={k} className={'slot' + (k === lastSlot && pos ? (log[pos - 1] ? ' hit' : ' miss') : '')}>
                {c ? <><b>주소 {c.b * 2} · {c.b * 2 + 1}</b><small>{k === lastSlot && pos ? (log[pos - 1] ? '찾았다!' : '새로 가져옴') : '보관 중'}</small></> : <small>비어 있음</small>}
              </div>
            ))}
          </div>
        </div>
        <div>
          <h3 className="cc-sub">메모리 (칸을 눌러 직접 요청해도 돼요)</h3>
          <div className="cc-memstrip" role="group" aria-label="메모리 주소">
            {Array.from({ length: 16 }, (_, a) => (
              <button key={a} type="button" className={'b' + ((a >> 1) % 2) + (a === cur ? ' cur' : '') + (cache.some(c => c?.b === a >> 1) ? ' in' : '')} onClick={() => pick(a)} aria-label={'주소 ' + a}>{a}</button>
            ))}
          </div>
        </div>
      </div>

      <ol className="cc-reqs" aria-label="요청 기록">
        {seq.map((a, k) => <li key={k} className={k < pos ? (log[k] ? 'hit' : 'miss') : 'todo'}>{a}<small>{k < pos ? (log[k] ? '적중' : '실패') : ''}</small></li>)}
      </ol>
      <div className="aic-row">
        <button type="button" className="aic-btn" disabled={pos >= seq.length} onClick={() => setPos(pos + 1)}>다음 요청</button>
        <button type="button" className="aic-btn ghost" disabled={pos >= seq.length} onClick={() => setPos(seq.length)}>끝까지</button>
        <button type="button" className="aic-btn ghost" onClick={() => setPos(0)}>처음부터</button>
      </div>
      <div className="aic-stats cc-stats3" aria-live="polite">
        <div><small>적중률</small><b>{pos ? Math.round((hits / pos) * 100) : 0}%</b></div>
        <div><small>평균 접근 시간</small><b>{pos ? avg.toFixed(0) : '—'}</b></div>
        <div><small>캐시가 없으면</small><b>100</b></div>
      </div>
      <p className="aic-note small">캐시에서 찾으면 1, 메모리까지 가면 100이 걸린다고 가정한 설명용 숫자예요. 캐시가 꽉 차면 가장 오래 안 쓴 칸(LRU)을 비워요.</p>
    </div>
  )
}

/* ================================================================ 시험 정리 */

const EXAM: ExamItem[] = [
  { term: '메모리 계층 구조', def: '속도·용량·가격이 다른 기억 장치를 계층으로 배치해 평균 접근 시간을 줄이는 구조.', points: ['레지스터 → 캐시 → 주기억 → 보조기억', '위로 갈수록 빠르고 비싸고 용량이 작음'] },
  { term: '지역성 (Locality)', def: '프로그램이 짧은 기간 동안 일부 영역만 집중적으로 참조하는 성질.', points: ['시간 지역성: 최근 참조한 곳을 곧 다시 참조 (반복문, 스택)', '공간 지역성: 참조한 곳 근처를 곧 참조 (배열, 순차 코드)', '순차 지역성: 분기가 없으면 차례로 실행'] },
  { term: '캐시 쓰기 정책', def: '캐시의 값을 바꿀 때 주기억장치에 언제 반영할지 정하는 정책.', points: ['Write-through: 캐시와 메모리를 동시에 갱신. 일관성 높음, 쓰기 느림', 'Write-back: 캐시만 갱신하고 블록이 교체될 때 메모리에 기록. 빠름, 일관성 관리 필요(Dirty bit)'] },
  { term: '캐시 사상(매핑) 방식', def: '주기억장치의 블록을 캐시의 어느 위치에 둘지 정하는 방식.', points: ['직접 사상: 정해진 한 자리. 단순·저렴하지만 충돌 많음', '연관 사상: 아무 자리나. 유연하지만 비교 회로 비쌈', '집합 연관 사상: 집합은 정해지고 집합 안에서는 자유. 절충안'] },
  { term: '캐시 일관성', def: '여러 코어의 캐시에 같은 데이터 복사본이 있을 때 값이 서로 어긋나지 않게 유지하는 것.', points: ['스누핑: 버스를 감시해 다른 캐시의 변경을 감지', '디렉터리 기반: 공유 상태를 한곳에서 관리', 'MESI: Modified·Exclusive·Shared·Invalid 네 상태'] },
  { term: '캐시 교체 알고리즘', def: '캐시가 가득 찼을 때 어떤 블록을 내보낼지 정하는 방법.', points: ['LRU: 가장 오랫동안 사용하지 않은 것', 'LFU: 사용 횟수가 가장 적은 것', 'FIFO: 가장 먼저 들어온 것', 'Random: 무작위'] },
]

const QUIZ: QuizItem[] = [
  { q: '캐시가 성능을 높일 수 있는 근본적인 이유는?', options: ['메모리 용량이 커서', '프로그램이 쓰던 곳과 그 근처를 다시 쓰는 경향(지역성)이 있어서', '전기를 적게 써서', 'CPU 클록을 높여서'], answer: 1, why: '자주, 그리고 가까이 쓰는 데이터를 CPU 옆에 두면 대부분의 요청을 빠르게 처리할 수 있어요. 이 경향을 지역성이라고 해요.' },
  { q: '반복문 안에서 같은 변수를 계속 읽는 것은 어떤 지역성일까요?', options: ['시간 지역성', '공간 지역성', '순차 지역성', '지역성이 아님'], answer: 0, why: '방금 쓴 것을 곧 다시 쓰는 것이 시간 지역성이에요. 배열을 차례로 읽는 것은 공간 지역성이에요.' },
  { q: '캐시만 먼저 고치고, 메모리는 나중에 그 블록을 내보낼 때 고치는 쓰기 방식은?', options: ['Write-through', 'Write-back', 'Read-ahead', 'Round-robin'], answer: 1, why: 'Write-back은 쓰기가 빠르지만 잠시 캐시와 메모리 값이 다를 수 있어서, 바뀐 블록에 표시(Dirty bit)를 해 둬요.' },
  { q: '메모리 계층에서 위로(레지스터 쪽으로) 갈수록 어떻게 될까요?', options: ['느리고 싸고 커진다', '빠르고 비싸고 작아진다', '빠르고 싸고 커진다', '모두 같다'], answer: 1, why: '빠른 기억 장치일수록 비싸서 조금만 둬요. 그래서 계층으로 나눠 평균 속도를 높여요.' },
]

/* ===================================================================== 본문 */

export default function CompCh3() {
  return (
    <>
      <Head tag="3장 · 기다림을 줄이는 법" title="메모리와 캐시" lead="CPU는 엄청 빠른데 메모리는 상대적으로 느려요. 그 차이를 메우는 장치가 캐시예요. 층층이 쌓인 기억 장치를 그림으로 봐요." />
      <PageRef pages="34–44쪽" />
      <Analogy><b>책상과 책장과 도서관.</b> 지금 보는 책은 책상(캐시)에, 자주 보는 책은 방 책장(RAM)에, 가끔 보는 책은 도서관(디스크)에 둬요. 책상이 좁아도 대부분은 책상에서 해결돼요.</Analogy>

      <Block no="1 / 3" title="기억 장치는 층층이 쌓여 있어요">
        <p>층을 눌러 보세요. L1 캐시에서 값을 꺼내는 시간을 1초로 늘려 생각하면, 아래층은 이만큼 걸려요.</p>
        <Pyramid />
      </Block>

      <Block no="2 / 3" title="캐시는 왜 대부분 적중할까요?">
        <p>CPU가 메모리 주소를 차례로 요청해요. 캐시에 있으면 <b className="cc-hit">적중</b>, 없으면 메모리에서 가져와요(<b className="cc-miss">실패</b>). 세 가지 패턴을 바꿔 가며 적중률을 비교해 보세요.</p>
        <CacheLab />
      </Block>

      <Block no="3 / 3" title="캐시에 쓸 때, 메모리는 언제 고칠까요?">
        <Vs label="쓰기 정책" sides={[
          { tag: '바로바로', title: 'Write-through', pic: <Chips parts={['CPU', '→', '캐시', '→', '메모리 (바로)']} />, points: ['캐시와 메모리를 동시에 고쳐요'], good: '언제나 값이 같아 안전해요', bad: '쓸 때마다 느린 메모리를 기다려요' },
          { tag: '모아서 나중에', title: 'Write-back', pic: <Chips parts={['CPU', '→', '캐시', '…', '메모리 (나중에)']} />, points: ['캐시만 고치고 표시(Dirty)해 둬요', '그 칸을 비울 때 메모리에 써요'], good: '빨라요', bad: '잠시 값이 달라서 관리가 필요해요' },
        ]} />
      </Block>

      <PicSummary items={[
        { pic: ['레지스터', '→', '캐시', '→', 'RAM', '→', '디스크'], t: '메모리 계층', d: '빠르고 작은 것부터 느리고 큰 것까지 층으로 둬요.' },
        { pic: ['CPU', '→', '캐시', '→', 'RAM'], t: '캐시', d: 'CPU와 메모리의 속도 차이를 메우는 작은 고속 기억 장치예요.' },
        { pic: ['같은 곳', '+', '옆 칸'], t: '지역성', d: '쓰던 곳과 그 근처를 또 쓰는 경향. 캐시가 통하는 이유예요.' },
        { pic: ['적중', '=', '빠름'], t: '적중률', d: '적중률이 조금만 올라도 평균 속도가 크게 좋아져요.' },
        { pic: ['오래 안 쓴 것', '→', '비우기'], t: 'LRU 교체', d: '가득 차면 가장 오래 안 쓴 칸부터 비워요.' },
        { pic: ['through', '|', 'back'], t: '쓰기 정책', d: '바로 쓸지(안전), 모아서 쓸지(빠름)의 선택이에요.' },
      ]} />

      <Interview items={[
        { q: '캐시가 왜 필요한가요?', a: 'CPU는 메모리보다 수십~수백 배 빨라서, 메모리를 기다리느라 놀게 돼요. 자주 쓰는 데이터를 CPU 가까이의 작고 빠른 캐시에 두면 대부분의 요청을 빠르게 처리할 수 있어요.' },
        { q: '지역성이란 무엇인가요?', a: '프로그램이 최근에 쓴 데이터를 곧 다시 쓰고(시간 지역성), 쓴 곳 근처를 곧 쓰는(공간 지역성) 경향이에요. 캐시는 이 성질 덕분에 적은 용량으로도 높은 적중률을 내요.' },
        { q: 'Write-through와 Write-back의 차이는?', a: 'Write-through는 캐시와 메모리를 동시에 고쳐 값이 항상 같지만 느리고, Write-back은 캐시만 고쳐 두었다가 나중에 메모리에 반영해 빠르지만 일관성 관리가 필요해요.' },
      ]} />

      <Deeper title="더 깊이 보기 · 매핑 방식, 캐시 일관성, DRAM, 교체 알고리즘" hint="교재의 세부 내용과 시험용 정리예요. 면접 준비만 한다면 건너뛰어도 괜찮아요.">
        <h3 className="cc-sub">메모리 블록을 캐시 어디에 둘까 (매핑 방식)</h3>
        <Vs label="매핑 방식" sides={[
          { tag: '정해진 자리', title: '직접 사상', pic: <Chips parts={['블록 5', '→', '1번 칸만']} />, points: ['블록마다 갈 자리가 하나'], good: '단순하고 싸요', bad: '같은 자리를 노리는 블록끼리 자꾸 밀어내요' },
          { tag: '아무 자리', title: '연관 사상', pic: <Chips parts={['블록 5', '→', '빈 칸 아무 데']} />, points: ['어느 칸이든 들어갈 수 있어요'], good: '충돌이 적어요', bad: '모든 칸을 한꺼번에 비교해야 해서 비싸요' },
          { tag: '절충', title: '집합 연관 사상', pic: <Chips parts={['블록 5', '→', '1번 집합 안 아무 칸']} />, points: ['집합은 정해지고, 집합 안에서는 자유'], good: '대부분의 CPU가 쓰는 방식', bad: '구조가 조금 복잡해요' },
        ]} />

        <h3 className="cc-sub">코어마다 캐시가 있으면 생기는 문제 (캐시 일관성)</h3>
        <StepFlow label="캐시 일관성" steps={[
          { t: '둘 다 복사', d: '코어 1과 코어 2가 모두 x = 5를 자기 캐시에 복사해 뒀어요.' },
          { t: '코어 1이 변경', d: '코어 1이 x를 7로 바꿨어요. 코어 2의 캐시에는 아직 5가 남아 있어요.' },
          { t: '무효화 알림', d: '일관성 프로토콜(예: MESI의 스누핑)이 버스를 지켜보다가 코어 2의 x를 "무효(Invalid)"로 표시해요.' },
          { t: '새 값 읽기', d: '코어 2가 x를 읽으려 하면 무효 표시를 보고 최신 값 7을 다시 가져와요.' },
        ]} />

        <CompareTable caption="DRAM과 SRAM" head={['구분', 'DRAM', 'SRAM']} rows={[
          ['쓰임', '메인 메모리', '캐시'],
          ['구조', '축전기 1개 + 트랜지스터 1개', '트랜지스터 6개 안팎(플립플롭)'],
          ['재충전(Refresh)', '주기적으로 필요', '필요 없음'],
          ['속도 · 가격 · 집적도', '느림 · 쌈 · 높음', '빠름 · 비쌈 · 낮음'],
        ]} />
        <CompareTable caption="DRAM의 발전 (교재)" head={['종류', '특징']} rows={[
          ['SDRAM', '시스템 클록에 맞춰 동작'],
          ['DDR SDRAM', '클록의 오르내림 양쪽에서 데이터 전송(2배)'],
          ['DDR2 · DDR3 이후', '내부 클록과 버퍼를 늘려 전송량을 높이고 전압을 낮춤'],
          ['RDRAM', '좁고 빠른 버스를 쓴 램버스 방식, 지금은 거의 쓰지 않음'],
        ]} />
        <ExamSheet items={EXAM} />
      </Deeper>

      <MiniQuiz id="cc3-quiz" items={QUIZ} />
      <Pill tone="info">다음 장부터는 이 하드웨어를 여러 프로그램이 나눠 쓰게 해 주는 운영체제 이야기예요.</Pill>
    </>
  )
}
