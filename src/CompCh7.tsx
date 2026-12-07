import { useState } from 'react'
import { Head, Analogy, Block, Pill } from './AiParts'
import { PageRef, ExamSheet, CompareTable, MiniQuiz, Interview, Deeper, PicSummary, Vs, Chips, StepFlow, type ExamItem, type QuizItem } from './CompParts'

/* ===================================================== 1. 폴링 · 인터럽트 · DMA */

type IoMode = 'poll' | 'irq' | 'dma'
// 24칸 CPU 시간표. w = 자기 일, c = 장치 확인(헛걸음), h = 데이터 옮기기/처리, s = DMA 시작·끝 처리
const TIMELINE: Record<IoMode, string> = {
  poll: 'cccchcccchcccchcccchwwww',
  irq: 'wwwwhwwwwhwwwwhwwwwhwwww',
  dma: 'swwwwwwwwwwwwwwwwwwwswww',
}
const IO_INFO: Record<IoMode, { name: string; pic: string[]; d: string }> = {
  poll: { name: '폴링', pic: ['CPU', '→', '"다 됐어?"', '×', '계속'], d: 'CPU가 장치에 "다 됐어?"를 계속 물어봐요. 묻는 동안 다른 일을 못 해요.' },
  irq: { name: '인터럽트', pic: ['장치', '→', '"다 됐어요!"', '→', 'CPU'], d: '장치가 끝나면 CPU를 불러요(인터럽트). CPU는 그동안 자기 일을 하다가, 불릴 때마다 데이터를 옮겨요.' },
  dma: { name: 'DMA', pic: ['장치', '⇄', 'DMA', '⇄', '메모리'], d: 'DMA 제어기가 장치와 메모리 사이 데이터를 직접 옮겨요. CPU는 시작과 끝만 챙기면 돼요.' },
}
const CELL: Record<string, string> = { w: '자기 일', c: '확인', h: '옮기기', s: '지시' }

function IoLab() {
  const [m, setM] = useState<IoMode>('poll')
  const cells = TIMELINE[m].split('')
  const own = cells.filter(c => c === 'w').length
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="입출력 방식">
        {(Object.keys(IO_INFO) as IoMode[]).map(k => <button key={k} type="button" aria-pressed={m === k} onClick={() => setM(k)}>{IO_INFO[k].name}</button>)}
      </div>
      <div className="cc-iopic"><Chips parts={IO_INFO[m].pic} /></div>
      <div className="cc-cpuline" role="img" aria-label={`CPU 시간 24칸 중 자기 일 ${own}칸`}>
        {cells.map((c, k) => <span key={k} className={c}>{c === 'w' ? '' : CELL[c]}</span>)}
      </div>
      <p className="cc-legend"><span className="w">CPU 자기 일</span><span className="c">장치 확인(헛걸음)</span><span className="h">데이터 옮기기</span><span className="s">DMA에 지시·완료 처리</span></p>
      <div className="aic-stats cc-stats3" aria-live="polite">
        <div><small>CPU가 자기 일을 한 시간</small><b>{Math.round((own / cells.length) * 100)}%</b></div>
        <div><small>옮긴 데이터 묶음</small><b>4개</b></div>
        <div><small>방식</small><b>{IO_INFO[m].name}</b></div>
      </div>
      <p className="cc-msg" aria-live="polite"><b>{IO_INFO[m].name}</b>{IO_INFO[m].d}</p>
      <p className="aic-note small">칸 수는 차이를 보여 주기 위한 그림이에요.</p>
    </div>
  )
}

/* ================================================ 2. 디스크 스케줄링 (헤드 이동) */

const REQ = [98, 183, 37, 122, 14, 124, 65, 67]
const START = 53
type Disk = 'fcfs' | 'sstf' | 'scan'
const DISK_NAME: Record<Disk, string> = { fcfs: '온 순서대로 (FCFS)', sstf: '가까운 것 먼저 (SSTF)', scan: '엘리베이터 (SCAN)' }

function diskOrder(k: Disk): number[] {
  if (k === 'fcfs') return [START, ...REQ]
  if (k === 'sstf') {
    const left = REQ.slice(); const out = [START]; let cur = START
    while (left.length) { let b = 0; left.forEach((r, i) => { if (Math.abs(r - cur) < Math.abs(left[b] - cur)) b = i }); cur = left.splice(b, 1)[0]; out.push(cur) }
    return out
  }
  const up = REQ.filter(r => r >= START).sort((a, b) => a - b)
  const down = REQ.filter(r => r < START).sort((a, b) => b - a)
  return [START, ...up, 199, ...down]
}

function DiskLab() {
  const [k, setK] = useState<Disk>('fcfs')
  const ord = diskOrder(k)
  const dist = ord.slice(1).reduce((s, v, i) => s + Math.abs(v - ord[i]), 0)
  const W = 560, L = 20, R = 20, top = 34, step = 24
  const H = top + step * (ord.length - 1) + 20
  const x = (t: number) => L + (t / 199) * (W - L - R)
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="디스크 스케줄링 방식">
        {(Object.keys(DISK_NAME) as Disk[]).map(d => <button key={d} type="button" aria-pressed={k === d} onClick={() => setK(d)}>{DISK_NAME[d]}</button>)}
      </div>
      <svg className="cc-svg cc-diskpath" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`헤드 이동 순서 ${ord.join(', ')}, 총 ${dist}칸`}>
        <line x1={L} x2={W - R} y1={18} y2={18} className="axis" />
        {[0, 50, 100, 150, 199].map(t => <text key={t} x={x(t)} y={12} textAnchor="middle" className="mut">{t}</text>)}
        {REQ.map(r => <line key={r} x1={x(r)} x2={x(r)} y1={22} y2={H - 6} className="req" />)}
        <polyline points={ord.map((t, i) => `${x(t).toFixed(1)},${top + i * step}`).join(' ')} className="path" />
        {ord.map((t, i) => <g key={i}><circle cx={x(t)} cy={top + i * step} r={i === 0 ? 7 : 5} className={i === 0 ? 'start' : REQ.includes(t) ? 'pt' : 'edge'} /><text x={x(t) + (t > 170 ? -10 : 10)} y={top + i * step + 4} textAnchor={t > 170 ? 'end' : 'start'} className="mut">{t}</text></g>)}
      </svg>
      <div className="aic-stats cc-stats3" aria-live="polite">
        <div><small>헤드가 움직인 거리</small><b>{dist}칸</b></div>
        <div><small>처리한 요청</small><b>{REQ.length}개</b></div>
        <div><small>시작 위치</small><b>{START}번 트랙</b></div>
      </div>
      <p className="aic-donenote" aria-live="polite">{k === 'fcfs' ? '공평하지만 헤드가 양 끝을 왔다 갔다 해서 가장 많이 움직여요.' : k === 'sstf' ? '이동 거리는 가장 짧지만, 멀리 있는 요청은 계속 밀려 굶을 수 있어요(기아).' : '엘리베이터처럼 한 방향으로 끝까지 갔다가 돌아와요. 거리도 짧고 누구도 오래 굶지 않아요.'}</p>
    </div>
  )
}

/* ============================================================ 3. RAID */

type Raid = '0' | '1' | '5' | '10'
const RAID_INFO: Record<Raid, { title: string; d: string; disks: string[][]; usable: string; safe: (f: boolean[]) => boolean }> = {
  '0': { title: 'RAID 0 · 나눠 쓰기(스트라이핑)', d: '데이터를 디스크 네 개에 나눠 동시에 읽고 써요. 가장 빠르지만 하나만 고장 나도 전부 잃어요.', disks: [['A1', 'A5'], ['A2', 'A6'], ['A3', 'A7'], ['A4', 'A8']], usable: '100%', safe: f => !f.some(Boolean) },
  '1': { title: 'RAID 1 · 똑같이 복사(미러링)', d: '두 디스크에 똑같이 저장해요. 하나가 고장 나도 그대로 써요. 대신 용량의 절반만 써요.', disks: [['A1', 'A2'], ['A1', 'A2']], usable: '50%', safe: f => !f.every(Boolean) },
  '5': { title: 'RAID 5 · 나누고 패리티(복구 정보) 추가', d: '데이터를 나눠 쓰고, 복구용 정보(패리티 P)를 디스크마다 돌려 가며 둬요. 하나까지는 고장 나도 계산으로 되살려요.', disks: [['A1', 'B1', 'C1', 'Pd'], ['A2', 'B2', 'Pc', 'D1'], ['A3', 'Pb', 'C2', 'D2'], ['Pa', 'B3', 'C3', 'D3']], usable: '75%', safe: f => f.filter(Boolean).length <= 1 },
  '10': { title: 'RAID 10 · 복사한 쌍을 나눠 쓰기', d: '두 개씩 똑같이 복사한 쌍을 만들고, 그 쌍들에 나눠 써요. 빠르고 안전하지만 용량은 절반이에요. 같은 쌍 두 개가 동시에 고장 나면 잃어요.', disks: [['A1', 'A3'], ['A1', 'A3'], ['A2', 'A4'], ['A2', 'A4']], usable: '50%', safe: f => !(f[0] && f[1]) && !(f[2] && f[3]) },
}

function RaidLab() {
  const [lv, setLv] = useState<Raid>('5')
  const info = RAID_INFO[lv]
  const [fail, setFail] = useState<boolean[]>([false, false, false, false])
  const n = info.disks.length
  const f = fail.slice(0, n)
  const ok = info.safe(f)
  const broken = f.filter(Boolean).length
  const choose = (k: Raid) => { setLv(k); setFail([false, false, false, false]) }
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="RAID 레벨">
        {(Object.keys(RAID_INFO) as Raid[]).map(k => <button key={k} type="button" aria-pressed={lv === k} onClick={() => choose(k)}>RAID {k}</button>)}
      </div>
      <h3 className="cc-sub">{info.title}</h3>
      <div className={'cc-raid n' + n}>
        {info.disks.map((blocks, i) => (
          <button key={i} type="button" className={'disk' + (f[i] ? ' dead' : '') + (lv === '10' ? ' pair' + (i < 2 ? 0 : 1) : '')} aria-pressed={f[i]} onClick={() => setFail(fail.map((x, k) => (k === i ? !x : x)))}>
            <small>디스크 {i + 1}{lv === '10' ? (i < 2 ? ' · 쌍 1' : ' · 쌍 2') : ''}</small>
            {blocks.map((b, j) => <span key={j} className={b.startsWith('P') ? 'par' : ''}>{f[i] ? '✕' : b}</span>)}
            <em>{f[i] ? '고장 · 눌러서 고치기' : '눌러서 고장 내기'}</em>
          </button>
        ))}
      </div>
      <div className="aic-stats cc-stats3" aria-live="polite">
        <div><small>데이터 상태</small><b className={ok ? 'okc' : 'badc'}>{ok ? (broken ? '살아 있어요' : '정상') : '잃었어요'}</b></div>
        <div><small>고장 난 디스크</small><b>{broken}개</b></div>
        <div><small>쓸 수 있는 용량</small><b>{info.usable}</b></div>
      </div>
      <p className="cc-msg" aria-live="polite"><b>RAID {lv}</b>{info.d}</p>
    </div>
  )
}

/* ================================================================ 시험 정리 */

const EXAM: ExamItem[] = [
  { term: '입출력 방식', def: 'CPU와 입출력 장치가 데이터를 주고받는 방법.', points: ['프로그램 제어(폴링): CPU가 상태를 계속 확인', '인터럽트 방식: 장치가 끝나면 인터럽트로 알림', 'DMA: DMA 제어기가 메모리와 장치 사이를 직접 전송', '채널(IOP): 입출력 전용 프로세서가 처리'] },
  { term: 'DMA와 사이클 스틸링', def: 'DMA 제어기가 CPU 대신 메모리에 접근해 데이터를 옮기며, 버스를 쓰기 위해 CPU의 메모리 사이클을 잠깐 훔쳐 쓰는 것을 사이클 스틸링이라 한다.', points: ['CPU는 시작 지시와 완료 인터럽트만 처리', '버스 사용이 겹치면 DMA가 우선(입출력 속도 보장)', '버스트 모드: 블록 전체를 한 번에 전송'] },
  { term: '메모리 인터리빙', def: '주기억장치를 여러 모듈(뱅크)로 나누고 연속된 주소를 모듈에 번갈아 배치해 동시에 접근하게 하는 기법.', points: ['메모리 접근 시간 단축, 대역폭 증가', 'DMA 전송·캐시 블록 전송 시 효과'] },
  { term: '디스크 접근 시간', def: '탐색 시간 + 회전 지연 시간 + 전송 시간.', points: ['탐색(Seek): 헤드가 트랙으로 이동', '회전 지연(Latency): 원하는 섹터가 헤드 아래로 올 때까지', '디스크 스케줄링은 주로 탐색 시간을 줄임'] },
  { term: '디스크 스케줄링', def: '대기 중인 디스크 요청의 처리 순서를 정하는 방법.', points: ['FCFS: 요청 순서', 'SSTF: 탐색 거리 최소 우선 (기아 가능)', 'SCAN: 한 방향 끝까지 이동 후 반대로 (엘리베이터)', 'C-SCAN: 한 방향으로만 처리하고 처음으로 돌아감', 'LOOK / C-LOOK: 마지막 요청까지만 이동', 'N-step SCAN, 에션바흐(Eschenbach)'] },
  { term: 'RAID', def: '여러 디스크를 묶어 성능이나 안정성을 높이는 기술.', points: ['RAID 0: 스트라이핑, 중복 없음', 'RAID 1: 미러링', 'RAID 2: 해밍 코드, RAID 3: 바이트 단위 + 전용 패리티 디스크', 'RAID 4: 블록 단위 + 전용 패리티 디스크(병목)', 'RAID 5: 블록 + 패리티 분산', 'RAID 6: 이중 패리티, 디스크 2개 고장까지', 'RAID 10: 미러링 후 스트라이핑'] },
]

const QUIZ: QuizItem[] = [
  { q: 'CPU를 거치지 않고 장치와 메모리 사이 데이터를 직접 옮겨 CPU 부담을 줄이는 방식은?', options: ['폴링', 'DMA', '스와핑', '파이프라인'], answer: 1, why: 'DMA 제어기가 데이터를 직접 옮기고, CPU는 시작 지시와 끝났다는 인터럽트만 처리해요.' },
  { q: '디스크 헤드가 엘리베이터처럼 한 방향으로 끝까지 가며 요청을 처리하고 돌아오는 방식은?', options: ['FCFS', 'SSTF', 'SCAN', 'LRU'], answer: 2, why: 'SCAN은 이동 거리가 짧으면서도 멀리 있는 요청이 오래 굶지 않아요. SSTF는 거리는 짧지만 기아가 생길 수 있어요.' },
  { q: '디스크 4개로 RAID 5를 구성했어요. 몇 개까지 고장 나도 데이터를 지킬 수 있을까요?', options: ['0개', '1개', '2개', '4개'], answer: 1, why: 'RAID 5는 패리티로 디스크 1개의 내용을 계산해 되살려요. 2개까지 견디려면 이중 패리티인 RAID 6을 써요.' },
  { q: '하나만 고장 나도 모든 데이터를 잃는 RAID는?', options: ['RAID 0', 'RAID 1', 'RAID 5', 'RAID 10'], answer: 0, why: 'RAID 0은 데이터를 나눠 쓰기만 하고 복사본이나 패리티가 없어서 가장 빠르지만 가장 위험해요.' },
]

/* ===================================================================== 본문 */

export default function CompCh7() {
  return (
    <>
      <Head tag="7장 · 밖과 주고받기" title="입출력과 디스크" lead="키보드, 디스크, 네트워크는 CPU보다 훨씬 느려요. 느린 장치를 기다리지 않는 법, 디스크를 덜 움직이는 법, 디스크가 고장 나도 버티는 법을 그림으로 봐요." />
      <PageRef pages="112–122, 135–149쪽" />
      <div className="cc-open">
        <h2>이 장의 세 가지 질문</h2>
        <Vs label="이 장의 세 가지 질문" sides={[
          { tag: '질문 1', title: 'CPU가 장치를 기다려야 할까?', pic: <Chips parts={['폴링', '→', '인터럽트', '→', 'DMA']} />, points: ['점점 CPU가 덜 기다리게 발전했어요'] },
          { tag: '질문 2', title: '디스크 헤드를 어떻게 덜 움직일까?', pic: <Chips parts={['FCFS', '|', 'SSTF', '|', 'SCAN']} />, points: ['요청 처리 순서를 바꿔요'] },
          { tag: '질문 3', title: '디스크가 고장 나면?', pic: <Chips parts={['디스크', '+', '디스크', '=', 'RAID']} />, points: ['여러 개를 묶어 빠르게, 안전하게'] },
        ]} />
      </div>
      <Analogy><b>택배 기다리기.</b> 문을 계속 열어 보면 폴링, 초인종이 울리면 나가는 게 인터럽트, 경비실이 대신 받아 집 안까지 넣어 주면 DMA예요.</Analogy>

      <Block no="1 / 3" title="장치를 기다리는 세 가지 방법">
        <p>같은 데이터 네 묶음을 옮길 때 CPU의 시간표가 어떻게 달라지는지 보세요. 흰 칸이 많을수록 CPU가 자기 일을 한 거예요.</p>
        <IoLab />
      </Block>

      <Block no="2 / 3" title="디스크 헤드는 어떤 순서로 움직일까요?">
        <p>헤드가 53번 트랙에 있고 요청 8개가 와 있어요. 아래로 갈수록 시간 순서예요. 선이 옆으로 덜 흔들릴수록 좋아요.</p>
        <DiskLab />
      </Block>

      <Block no="3 / 3" title="RAID: 디스크를 고장 내 보세요">
        <p>레벨을 고르고 디스크를 눌러 고장 내 보세요. 데이터가 살아남는지, 용량은 얼마나 쓰는지 비교해요.</p>
        <RaidLab />
      </Block>

      <PicSummary items={[
        { pic: ['CPU', '→', '"다 됐어?"'], t: '폴링', d: '계속 물어보느라 CPU가 다른 일을 못 해요.' },
        { pic: ['장치', '→', '딩동!', '→', 'CPU'], t: '인터럽트', d: '끝나면 장치가 CPU를 불러요.' },
        { pic: ['장치', '⇄', '메모리'], t: 'DMA', d: '데이터는 직접, CPU는 시작과 끝만.' },
        { pic: ['한 방향', '→', '끝', '→', '반대로'], t: 'SCAN', d: '엘리베이터처럼 움직여 거리와 공평함을 함께 잡아요.' },
        { pic: ['A1', 'A2', 'A3', 'A4'], t: 'RAID 0', d: '나눠 써서 빠르지만 하나만 고장 나도 끝.' },
        { pic: ['데이터', '+', '패리티'], t: 'RAID 5', d: '복구 정보를 나눠 둬서 하나 고장까지 버텨요.' },
      ]} />

      <Interview items={[
        { q: '인터럽트가 무엇인가요?', a: '장치나 프로그램이 CPU에 "처리할 일이 생겼다"고 알리는 신호예요. CPU는 하던 일을 잠시 멈추고 상태를 저장한 뒤 그 일을 처리하고, 다시 원래 일로 돌아가요. 덕분에 CPU가 장치를 계속 확인하며 기다리지 않아도 돼요.' },
        { q: 'DMA를 쓰는 이유는?', a: '디스크나 네트워크처럼 큰 데이터를 옮길 때 CPU가 한 바이트씩 직접 옮기면 너무 바빠져요. DMA 제어기가 메모리와 장치 사이를 직접 옮기고 CPU는 시작과 끝만 처리하니 CPU가 다른 일을 할 수 있어요.' },
        { q: 'RAID 0, 1, 5의 차이를 설명해 보세요.', a: 'RAID 0은 데이터를 나눠 써서 빠르지만 중복이 없어 하나만 고장 나도 전부 잃어요. RAID 1은 똑같이 복사해 안전하지만 용량이 절반이에요. RAID 5는 나눠 쓰면서 패리티를 분산 저장해 디스크 하나 고장까지 견디고 용량 효율도 좋아요.' },
      ]} />

      <Deeper title="더 깊이 보기 · 인터럽트 처리 순서, 인터리빙, 디스크 할당, RAID 전체" hint="교재의 세부 내용과 시험용 정리예요.">
        <h3 className="cc-sub">인터럽트는 이렇게 처리돼요</h3>
        <StepFlow label="인터럽트 처리" steps={[
          { t: '신호 발생', d: '디스크가 읽기를 끝내고 인터럽트 신호를 보내요.' },
          { t: '현재 상태 저장', d: 'CPU는 지금 명령을 마치고, 프로그램 카운터와 레지스터를 저장해 둬요.' },
          { t: '원인 찾기', d: '어느 장치가 불렀는지 확인하고(인터럽트 벡터) 알맞은 처리 루틴으로 가요.' },
          { t: '처리', d: '처리 루틴(ISR)이 데이터를 옮기거나 완료를 기록해요.' },
          { t: '복귀', d: '저장해 둔 상태를 되살려 원래 하던 일을 이어 가요.' },
        ]} />
        <CompareTable caption="디스크 공간 할당 방법" head={['방법', '어떻게', '장점', '단점']} rows={[
          ['연속 할당', '파일을 이어진 블록에 저장', '순차·직접 접근 빠름', '외부 단편화, 파일 크기 늘리기 어려움'],
          ['연결 할당', '블록마다 다음 블록 위치를 저장', '단편화 없음', '직접 접근 느림, 포인터 하나 깨지면 뒷부분 손실'],
          ['색인 할당', '블록 위치 목록(인덱스 블록)을 따로 둠', '직접 접근 가능, 단편화 없음', '인덱스 블록 공간 필요'],
        ]} />
        <CompareTable caption="RAID 레벨 전체" head={['레벨', '방식', '견디는 고장', '특징']} rows={[
          ['0', '스트라이핑', '0', '가장 빠름, 위험'],
          ['1', '미러링', '쌍 중 1', '용량 50%'],
          ['2', '비트 단위 + 해밍 코드', '1', '거의 쓰이지 않음'],
          ['3', '바이트 단위 + 전용 패리티 디스크', '1', '큰 순차 전송에 유리'],
          ['4', '블록 단위 + 전용 패리티 디스크', '1', '패리티 디스크에 쓰기 병목'],
          ['5', '블록 단위 + 패리티 분산', '1', '가장 널리 쓰임'],
          ['6', '블록 단위 + 이중 패리티', '2', '쓰기 비용 증가'],
          ['10 (1+0)', '미러링한 쌍을 스트라이핑', '쌍마다 1', '빠르고 안전, 용량 50%'],
        ]} />
        <ExamSheet items={EXAM} />
      </Deeper>

      <MiniQuiz id="cc7-quiz" items={QUIZ} />
      <Pill tone="info">다음 장은 디스크를 여러 서버가 함께 쓰는 스토리지 시스템이에요.</Pill>
    </>
  )
}
