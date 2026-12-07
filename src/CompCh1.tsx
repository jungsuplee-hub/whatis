import { useState } from 'react'
import { Head, Analogy, Block, Pill } from './AiParts'
import { PageRef, BookNote, ExamSheet, CompareTable, MiniQuiz, Interview, Deeper, PicSummary, Vs, Chips, type ExamItem, type QuizItem } from './CompParts'

/* ==================================================== 1. 작은 CPU 시뮬레이터 */

type Phase = 'F' | 'D' | 'E' | 'W'
type Word = [number, number] // [동작 코드, 오퍼랜드]

const PROG: Word[] = [[1, 8], [2, 9], [3, 10], [0, 0]]
const OPS = ['HALT', 'LOAD', 'ADD', 'STORE']
const PHASES: { k: Phase; short: string; name: string }[] = [
  { k: 'F', short: 'FI', name: '가져오기' },
  { k: 'D', short: 'DI', name: '해석' },
  { k: 'E', short: 'EI', name: '실행' },
  { k: 'W', short: 'WB', name: '기록' },
]

type Cpu = { pc: number; ir: Word | null; ac: number; mem: number[]; next: Phase; last: Phase | null; res: number | null; clock: number; halted: boolean; msg: string }

const two = (n: number) => String(n).padStart(2, '0')
const asText = (w: Word) => (w[0] === 0 ? 'HALT' : `${OPS[w[0]]} ${w[1]}`)

function boot(a: number, b: number): Cpu {
  const mem = new Array<number>(11).fill(0)
  mem[8] = a
  mem[9] = b
  return { pc: 0, ir: null, ac: 0, mem, next: 'F', last: null, res: null, clock: 0, halted: false, msg: '준비됐어요. "한 박자 진행"을 눌러 클록 신호를 한 번 보내 보세요.' }
}

function tick(s: Cpu): Cpu {
  if (s.halted) return s
  const clock = s.clock + 1
  if (s.next === 'F') {
    const ir = PROG[s.pc]
    return { ...s, ir, pc: s.pc + 1, clock, last: 'F', next: 'D', msg: `FI · PC가 가리키는 ${s.pc}번 주소에서 명령 ${two(ir[0])} ${two(ir[1])}을 IR로 가져오고, PC를 ${s.pc + 1}로 올렸어요.` }
  }
  const ir = s.ir as Word
  if (s.next === 'D') {
    const what = ir[0] === 0 ? '더 할 일이 없다는 뜻(멈춤)이에요' : `${OPS[ir[0]]} 명령이고, 오퍼랜드 ${ir[1]}는 메모리 주소예요`
    return { ...s, clock, last: 'D', next: 'E', msg: `DI · 명령 해독기가 IR을 해석해요. 동작 코드 ${two(ir[0])}는 ${what}.` }
  }
  if (s.next === 'E') {
    let res: number | null = null
    let msg = 'EI · 더 할 일이 없어요.'
    if (ir[0] === 1) { res = s.mem[ir[1]]; msg = `EI · 메모리 ${ir[1]}번 칸에서 값 ${res}을 읽어 왔어요.` }
    else if (ir[0] === 2) { res = s.ac + s.mem[ir[1]]; msg = `EI · ALU가 AC(${s.ac})와 메모리 ${ir[1]}번 칸(${s.mem[ir[1]]})을 더해 ${res}을 만들었어요.` }
    else if (ir[0] === 3) { res = s.ac; msg = `EI · 저장할 값 ${res}을 준비했어요.` }
    return { ...s, res, clock, last: 'E', next: 'W', msg }
  }
  if (ir[0] === 0) return { ...s, clock, last: 'W', halted: true, msg: 'WB · HALT를 만나 멈췄어요. 프로그램이 끝났어요.' }
  if (ir[0] === 3) {
    const mem = s.mem.slice()
    mem[ir[1]] = s.res as number
    return { ...s, mem, clock, last: 'W', next: 'F', msg: `WB · 결과 ${s.res}을 메모리 ${ir[1]}번 칸에 기록했어요.` }
  }
  return { ...s, ac: s.res as number, clock, last: 'W', next: 'F', msg: `WB · 결과 ${s.res}을 AC에 기록했어요.` }
}

const clampNum = (v: string) => Math.max(0, Math.min(99, Math.floor(Number(v) || 0)))

function CpuSim() {
  const [a, setA] = useState(7)
  const [b, setB] = useState(5)
  const [cpu, setCpu] = useState<Cpu>(() => boot(7, 5))
  const op = cpu.ir ? cpu.ir[0] : -1
  const arg = cpu.ir ? cpu.ir[1] : -1
  const hotCtrl = cpu.last === 'F' || cpu.last === 'D'
  const hotAlu = cpu.last === 'E' && op === 2
  const hotAc = cpu.last === 'W' && (op === 1 || op === 2)
  const readRow = cpu.last === 'E' && (op === 1 || op === 2) ? arg : cpu.last === 'W' && op === 3 ? arg : -1
  const fetchedRow = cpu.last === 'F' ? cpu.pc - 1 : -1
  const rows = [0, 1, 2, 3, 8, 9, 10]

  const reset = (na = a, nb = b) => setCpu(boot(na, nb))
  const runInstr = () => setCpu(s => {
    let c = s
    do { c = tick(c) } while (!c.halted && c.next !== 'F')
    return c
  })

  return (
    <div className="aic-panel cc-cpu">
      <div className="cc-inputs">
        <label>첫 번째 수 <input className="cc-num" type="number" inputMode="numeric" min={0} max={99} value={a} onChange={e => { const v = clampNum(e.target.value); setA(v); reset(v, b) }} /></label>
        <label>두 번째 수 <input className="cc-num" type="number" inputMode="numeric" min={0} max={99} value={b} onChange={e => { const v = clampNum(e.target.value); setB(v); reset(a, v) }} /></label>
        <span className="aic-note small">두 수를 더해서 메모리 10번 칸에 저장하는 프로그램이에요.</span>
      </div>

      <ol className="cc-phases" aria-label="명령어 수행 4단계">
        {PHASES.map(p => (
          <li key={p.k} className={(cpu.last === p.k ? 'done ' : '') + (!cpu.halted && cpu.next === p.k ? 'next' : '')}>
            <b>{p.short}</b><span>{p.name}</span>
          </li>
        ))}
      </ol>

      <div className="cc-machine">
        <div className="cc-units">
          <div className={'cc-unit' + (hotCtrl ? ' hot' : '')}>
            <h3>제어 장치</h3>
            <small>명령을 읽고 해석해서 지시를 내려요</small>
            <dl>
              <div><dt>PC <em>다음 명령의 주소</em></dt><dd>{cpu.pc}</dd></div>
              <div><dt>IR <em>지금 처리하는 명령</em></dt><dd>{cpu.ir ? `${two(cpu.ir[0])} ${two(cpu.ir[1])}` : '—'}</dd></div>
            </dl>
            {cpu.ir && <p className="cc-decoded">{asText(cpu.ir)} = 동작 코드 {two(cpu.ir[0])} + 오퍼랜드 {two(cpu.ir[1])}</p>}
          </div>
          <div className={'cc-unit' + (hotAlu ? ' hot' : '')}>
            <h3>ALU</h3>
            <small>덧셈 같은 산술·논리 연산을 해요</small>
            <dl><div><dt>직전 연산 결과</dt><dd>{cpu.last === 'E' || cpu.last === 'W' ? (cpu.res ?? '—') : '—'}</dd></div></dl>
          </div>
          <div className={'cc-unit' + (hotAc ? ' hot' : '')}>
            <h3>레지스터</h3>
            <small>CPU 안의 아주 빠른 기억 칸이에요</small>
            <dl><div><dt>AC <em>연산 결과를 임시로 보관</em></dt><dd>{cpu.ac}</dd></div></dl>
          </div>
        </div>

        <div className="cc-memory">
          <h3>메모리</h3>
          <small>명령과 데이터가 같은 메모리에 있어요 (폰 노이만 구조)</small>
          <table>
            <thead><tr><th scope="col">주소</th><th scope="col">내용</th><th scope="col">종류</th></tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r} className={(r === readRow || r === fetchedRow ? 'hot ' : '') + (r === cpu.pc && !cpu.halted ? 'pc' : '')}>
                  <th scope="row">{r === cpu.pc && !cpu.halted ? '▶ ' : ''}{r}</th>
                  <td>{r < 4 ? `${asText(PROG[r])}  (${two(PROG[r][0])} ${two(PROG[r][1])})` : cpu.mem[r]}</td>
                  <td>{r < 4 ? '명령' : '데이터'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="cc-msg" aria-live="polite"><b>클록 {cpu.clock}번째</b> {cpu.msg}</p>
      <div className="aic-row">
        <button type="button" className="aic-btn" disabled={cpu.halted} onClick={() => setCpu(tick)}>한 박자 진행 (클록 1번)</button>
        <button type="button" className="aic-btn ghost" disabled={cpu.halted} onClick={runInstr}>명령 하나 끝까지</button>
        <button type="button" className="aic-btn ghost" onClick={() => reset()}>처음부터</button>
      </div>
      {cpu.halted && (
        <p className="aic-donenote" role="status">끝났어요. 메모리 10번 칸에 {a} + {b} = <b>{cpu.mem[10]}</b>이(가) 저장됐어요. 명령 4개를 처리하는 데 클록 {cpu.clock}번이 걸렸어요 (명령마다 4번씩).</p>
      )}
    </div>
  )
}

/* ============================================================ 2. 클록과 헤르츠 */

function ClockLab() {
  const [n, setN] = useState(10)
  const [fa, setFa] = useState(4.0)
  const [sa, setSa] = useState(2.0)
  const [fb, setFb] = useState(3.0)
  const [sb, setSb] = useState(1.0)
  const time = (f: number, s: number) => (n * s) / (10 * f) // n은 '억 개', f는 GHz
  const ta = time(fa, sa)
  const tb = time(fb, sb)
  const max = Math.max(ta, tb)
  const rate = (f: number, s: number) => String(Math.round((f / s) * 10))
  const faster = Math.abs(ta - tb) < 0.005 ? '두 CPU의 속도가 같아요' : ta < tb ? 'CPU A가 더 빨라요' : 'CPU B가 더 빨라요'

  const row = (label: string, f: number, s: number, setF: (v: number) => void, setS: (v: number) => void, t: number, id: string) => (
    <div className="cc-cpubox">
      <h3>{label}</h3>
      <div className="aic-slider">
        <label htmlFor={id + '-f'}><span>클록 속도</span><b>{f.toFixed(1)} GHz</b></label>
        <input id={id + '-f'} type="range" min={1} max={5} step={0.1} value={f} onChange={e => setF(Number(e.target.value))} />
      </div>
      <div className="aic-slider">
        <label htmlFor={id + '-s'}><span>명령 하나당 평균 클록 수</span><b>{s.toFixed(1)}번</b></label>
        <input id={id + '-s'} type="range" min={1} max={4} step={0.1} value={s} onChange={e => setS(Number(e.target.value))} />
      </div>
      <div className="cc-timebar"><i style={{ width: Math.max(4, (t / max) * 100) + '%' }} /></div>
      <p><b>{t.toFixed(2)}초</b> <span className="aic-note small">· 초당 약 {rate(f, s)}억 개 처리</span></p>
    </div>
  )

  return (
    <div className="aic-panel">
      <div className="aic-slider">
        <label htmlFor="cc-clock-n"><span>실행할 명령의 수</span><b>{n}억 개</b></label>
        <input id="cc-clock-n" type="range" min={1} max={50} step={1} value={n} onChange={e => setN(Number(e.target.value))} />
      </div>
      <div className="cc-twocpu">
        {row('CPU A', fa, sa, setFa, setSa, ta, 'cc-a')}
        {row('CPU B', fb, sb, setFb, setSb, tb, 'cc-b')}
      </div>
      <p className="aic-donenote" aria-live="polite"><b>{faster}.</b> 실행 시간 = 명령 수 × 명령당 클록 수 × 클록 한 번의 시간 (교재의 n × s × t)이에요.</p>
    </div>
  )
}

/* ========================================================= 3. RISC와 CISC */

const CISC_CODE = ['MULT 5:7, 4:3']
const RISC_CODE = ['LOAD A, 5:7', 'LOAD B, 4:3', 'PROD A, B', 'STORE 5:7, A']

function IsaLab() {
  const [kind, setKind] = useState<'CISC' | 'RISC'>('CISC')
  const [x, setX] = useState(3)
  const [sc, setSc] = useState(4)
  const [sr, setSr] = useState(1.2)
  const cisc = 1000 * sc
  const risc = 1000 * x * sr
  const max = Math.max(cisc, risc)
  const verdict = Math.abs(cisc - risc) / max < 0.03 ? '거의 비슷해요' : risc < cisc ? `RISC가 약 ${Math.round((1 - risc / cisc) * 100)}% 적게 걸려요` : `CISC가 약 ${Math.round((1 - cisc / risc) * 100)}% 적게 걸려요`
  const code = kind === 'CISC' ? CISC_CODE : RISC_CODE

  return (
    <div className="aic-panel">
      <p className="aic-note small">같은 일("두 값을 곱해서 다시 저장")을 두 방식으로 쓰면 이렇게 달라요.</p>
      <div className="aic-tabs" role="group" aria-label="명령어 방식">
        <button type="button" aria-pressed={kind === 'CISC'} onClick={() => setKind('CISC')}>CISC · 복잡한 명령 하나</button>
        <button type="button" aria-pressed={kind === 'RISC'} onClick={() => setKind('RISC')}>RISC · 단순한 명령 여러 개</button>
      </div>
      <ol className="cc-code" aria-live="polite">
        {code.map(c => <li key={c}><code>{c}</code></li>)}
      </ol>
      <p>{kind === 'CISC' ? '명령 1개. 안에서 읽기·곱하기·쓰기를 여러 클록에 걸쳐 처리해요. 사람이 읽기에는 편해요.' : '명령 4개. 하나하나가 단순하고 길이가 비슷해서 파이프라인에 태우기 좋아요. 대신 명령 수가 늘어요.'}</p>

      <h3 className="cc-sub">그럼 누가 더 빠를까요? 직접 바꿔 보세요</h3>
      <div className="aic-slider">
        <label htmlFor="cc-isa-x"><span>RISC로 쓰면 명령이 몇 배로 늘어나는가</span><b>{x.toFixed(1)}배</b></label>
        <input id="cc-isa-x" type="range" min={1} max={5} step={0.1} value={x} onChange={e => setX(Number(e.target.value))} />
      </div>
      <div className="aic-slider">
        <label htmlFor="cc-isa-sc"><span>CISC 명령 하나의 평균 클록 수</span><b>{sc.toFixed(1)}번</b></label>
        <input id="cc-isa-sc" type="range" min={1} max={8} step={0.1} value={sc} onChange={e => setSc(Number(e.target.value))} />
      </div>
      <div className="aic-slider">
        <label htmlFor="cc-isa-sr"><span>RISC 명령 하나의 평균 클록 수</span><b>{sr.toFixed(1)}번</b></label>
        <input id="cc-isa-sr" type="range" min={1} max={2} step={0.1} value={sr} onChange={e => setSr(Number(e.target.value))} />
      </div>
      <div className="cc-bars2" aria-live="polite">
        <div><span>CISC 총 {Math.round(cisc).toLocaleString('en-US')}클록</span><div className="cc-timebar"><i style={{ width: (cisc / max) * 100 + '%' }} /></div></div>
        <div><span>RISC 총 {Math.round(risc).toLocaleString('en-US')}클록</span><div className="cc-timebar alt"><i style={{ width: (risc / max) * 100 + '%' }} /></div></div>
      </div>
      <p className="aic-donenote"><b>{verdict}.</b> 명령이 늘어도 하나당 클록이 크게 줄면 RISC가 이길 수 있어요. 어느 쪽이 항상 빠른 게 아니라 숫자의 균형이에요. (CISC 명령 1,000개 기준의 설명용 계산이에요.)</p>
    </div>
  )
}

/* ================================================================ 시험 정리 */

const EXAM: ExamItem[] = [
  {
    term: '폰 노이만 구조',
    def: '프로그램(명령어)과 데이터를 같은 메모리에 저장하고, 명령을 순차적으로 꺼내 실행하는 컴퓨터 구조.',
    points: ['CPU · 메모리 · 입출력(디스크 포함)이 기본 골격', '명령어 로드 → 실행 → 저장을 순차 수행', '명령과 데이터가 하나의 버스를 공유해서 병목이 생길 수 있음'],
  },
  {
    term: 'CPU의 구성',
    def: '연산을 하는 ALU, 흐름을 통제하는 제어 장치, 내부 기억 장치인 레지스터로 이루어진다.',
    points: ['ALU: 산술·논리 연산(가산기, 보수기, 누산기 등), FPU·정수·논리 연산 장치', '제어 장치: 프로그램 카운터(PC), 명령 레지스터(IR), 명령 해독기', '레지스터: 범용 레지스터와 전용 레지스터(PC 등)로 구분'],
  },
  {
    term: '주요 레지스터',
    def: 'CPU 안에서 가장 빠른 기억 장소.',
    points: ['PC(Program Counter): 다음에 가져올 명령이 있는 메모리 주소', 'IR(Instruction Register): 현재 수행 중인 명령어', 'AC(Accumulator): 산술·논리 연산 결과를 임시로 기억'],
  },
  {
    term: '명령어 구조',
    def: '명령어 = 동작 코드(Op-code) + 오퍼랜드(Operand).',
    points: ['동작 코드: 어떤 동작을 할지 구분', '오퍼랜드: 실행에 필요한 자료, 또는 자료가 저장된 위치'],
  },
  {
    term: '명령어 수행 과정',
    def: 'FI → DI → EI → WB 네 단계를 거친다.',
    points: ['FI(Fetch): 메모리에서 명령을 읽어 오고 PC를 증가', 'DI(Decode): 명령을 해석', 'EI(Execute): ALU 등에서 실제로 수행', 'WB(Write Back): 결과를 기록. 단계마다 1클록이면 명령 하나에 4클록'],
  },
  {
    term: '실행 시간',
    def: '실행 시간 = n × s × t.',
    points: ['n: 명령어 개수', 's: 명령어당 평균 동작 단계(클록) 수', 't: 한 단계의 수행 시간(클록 주기)', '클록(Hz)만 높다고 빠른 것이 아니라 s와 n도 함께 봐야 함'],
  },
]

const QUIZ: QuizItem[] = [
  {
    q: '현재 수행 중인 명령어를 저장하고 있는 레지스터는 무엇일까요?',
    options: ['PC (프로그램 카운터)', 'IR (명령 레지스터)', 'AC (누산기)', 'ALU'],
    answer: 1,
    why: 'IR은 지금 처리하는 명령을 담고, PC는 다음에 가져올 명령의 주소를, AC는 연산 결과를 임시로 담아요. ALU는 레지스터가 아니라 연산 장치예요.',
  },
  {
    q: '명령어 한 개를 처리하는 네 단계의 올바른 순서는?',
    options: ['해석 → 가져오기 → 실행 → 기록', '가져오기 → 실행 → 해석 → 기록', '가져오기 → 해석 → 실행 → 기록', '가져오기 → 기록 → 해석 → 실행'],
    answer: 2,
    why: 'FI(가져오기) → DI(해석) → EI(실행) → WB(기록)이에요. 해석을 하려면 먼저 명령을 가져와야 해요.',
  },
  {
    q: 'CPU A는 4GHz에 명령당 평균 2클록, CPU B는 3GHz에 명령당 평균 1클록이에요. 같은 프로그램을 더 빨리 끝내는 쪽은?',
    options: ['A, 클록이 더 높으니까', 'B, 명령당 클록이 더 적어서 결과적으로 더 빨라요', '정확히 같다', '알 수 없다'],
    answer: 1,
    why: '명령 수가 같을 때 걸리는 시간은 (명령당 클록 수 ÷ 클록 속도)에 비례해요. A는 2÷4=0.5, B는 1÷3≈0.33이라 B가 더 빨라요.',
  },
  {
    q: 'RISC의 특징으로 알맞은 것은?',
    options: ['명령어가 복잡하고 종류가 매우 많다', '메모리에는 Load와 Store 명령으로만 접근한다', '마이크로프로그램 제어가 필수다', '파이프라인을 쓰기 어렵다'],
    answer: 1,
    why: 'RISC는 단순한 명령을 규칙적으로 만들어 파이프라인과 슈퍼스칼라에 유리하고, 메모리 접근은 Load/Store로 제한해요.',
  },
]

/* ================================================================ 여는 그림 */

const PARTS = [
  { k: 'ctrl', name: '제어 장치', d: '명령을 읽고 해석해서 다른 부품에 "이거 해" 하고 지시해요. 지휘자예요.' },
  { k: 'alu', name: 'ALU', d: '덧셈, 비교 같은 실제 계산을 해요. 계산기예요.' },
  { k: 'reg', name: '레지스터', d: 'CPU 안의 아주 작고 빠른 메모 칸이에요. 지금 쓰는 값만 잠깐 둬요.' },
  { k: 'mem', name: '메모리(RAM)', d: '실행 중인 프로그램의 명령과 데이터가 함께 들어 있어요. 전원을 끄면 지워져요.' },
  { k: 'io', name: '입출력 장치', d: '키보드, 화면, 디스크처럼 바깥과 주고받는 장치예요.' },
  { k: 'bus', name: '버스', d: 'CPU, 메모리, 입출력 장치를 잇는 공용 통로예요. 이 통로가 붐비면 전체가 느려져요(폰 노이만 병목).' },
]

function VonNeumann() {
  const [k, setK] = useState('ctrl')
  const p = PARTS.find(x => x.k === k) ?? PARTS[0]
  const btn = (key: string, label: string) => (
    <button type="button" className={'cc-vnpart' + (k === key ? ' on' : '')} aria-pressed={k === key} onClick={() => setK(key)}>{label}</button>
  )
  return (
    <div className="cc-open">
      <h2>컴퓨터를 그림 한 장으로</h2>
      <div className="cc-vn">
        <div className="cc-vnbox cpu"><b>CPU</b>{btn('ctrl', '제어 장치')}{btn('alu', 'ALU')}{btn('reg', '레지스터')}</div>
        <div className="cc-vnbus">{btn('bus', '⇄ 버스 ⇄')}</div>
        <div className="cc-vnbox mem"><b>메모리</b>{btn('mem', '명령 + 데이터')}</div>
        <div className="cc-vnbus"><span aria-hidden="true">⇄</span></div>
        <div className="cc-vnbox io"><b>입출력</b>{btn('io', '키보드 · 화면 · 디스크')}</div>
      </div>
      <p className="cc-msg" aria-live="polite"><b>{p.name}</b>{p.d}</p>
      <p>부품을 눌러 보세요. 명령과 데이터가 같은 메모리에 있고 CPU가 하나씩 꺼내 처리하는 이 구조를 <b>폰 노이만 구조</b>라고 해요.</p>
    </div>
  )
}

/* ===================================================================== 본문 */

export default function CompCh1() {
  return (
    <>
      <Head tag="1장 · 컴퓨터의 심장" title="CPU는 명령을 어떻게 처리할까요" lead="컴퓨터가 하는 일은 명령을 하나씩 가져와 해석하고 실행하는 일의 반복이에요. 그림과 작은 CPU로 큰 흐름만 잡아요." />
      <PageRef pages="17–23쪽" />
      <VonNeumann />
      <Analogy><b>주방의 요리사.</b> 메모리는 레시피 책, PC는 "지금 몇 번째 줄"을 가리키는 손가락, ALU는 칼, 레지스터는 도마, 클록은 박자를 맞추는 메트로놈이에요.</Analogy>

      <Block no="1 / 3" title="한 박자씩 CPU를 움직여 보세요">
        <p>버튼 한 번 = 클록 한 번. 명령 하나는 네 박자(가져오기 → 해석 → 실행 → 기록)에 끝나요. 색이 바뀐 곳이 지금 일하는 곳이에요.</p>
        <CpuSim />
      </Block>

      <Block no="2 / 3" title="GHz가 높으면 무조건 빠를까요?">
        <p>4GHz는 1초에 박자가 40억 번이에요. 그런데 명령 하나에 박자가 몇 번 드는지도 중요해요. 막대가 짧을수록 빨라요.</p>
        <ClockLab />
      </Block>

      <Block no="3 / 3" title="스마트폰 칩과 PC 칩은 왜 다를까요?">
        <p>같은 일("두 수를 곱해서 저장")을 두 방식으로 쓰면 이렇게 달라요.</p>
        <Vs label="RISC와 CISC" sides={[
          { tag: 'PC·서버 (x86)', title: 'CISC · 복잡한 명령 하나', pic: <Chips parts={['MULT', '=', '읽기+곱하기+쓰기']} />, points: ['명령 하나가 많은 일을 해요', '명령마다 길이와 시간이 제각각'], good: '프로그램이 짧아요', bad: '겹쳐서 처리(파이프라인)하기 어려워요' },
          { tag: '스마트폰 (ARM)', title: 'RISC · 단순한 명령 여러 개', pic: <Chips parts={['LOAD', '→', 'LOAD', '→', 'PROD', '→', 'STORE']} />, points: ['명령 하나는 한 가지 일만', '모양이 규칙적이라 줄 세우기 쉬움'], good: '전력이 적고 파이프라인에 유리해요', bad: '명령 수가 늘어나요' },
        ]} />
        <p className="aic-note">요즘은 경계가 흐려졌어요. x86도 안에서는 명령을 단순한 조각으로 쪼개 실행하고, ARM 노트북·서버도 늘고 있어요.</p>
      </Block>

      <PicSummary items={[
        { pic: ['CPU', '⇄', '메모리'], t: '폰 노이만 구조', d: '명령과 데이터가 같은 메모리에 있고 CPU가 하나씩 꺼내 처리해요.' },
        { pic: ['가져오기', '→', '해석', '→', '실행', '→', '기록'], t: '명령 처리 4단계', d: 'FI → DI → EI → WB를 쉬지 않고 반복해요.' },
        { pic: ['PC', 'IR', 'AC'], t: '레지스터 삼총사', d: '다음 명령의 주소, 지금 명령, 계산 결과를 담아요.' },
        { pic: ['명령 수', '×', '박자 수', '×', '박자 길이'], t: '성능은 세 값의 곱', d: 'GHz(박자 길이)만 보면 안 돼요.' },
        { pic: ['ARM', '=', 'RISC'], t: '단순한 명령', d: '전력 효율이 좋아 스마트폰에 많이 쓰여요.' },
        { pic: ['x86', '=', 'CISC'], t: '복잡한 명령', d: 'PC와 서버에서 오래 쓰여 왔어요.' },
      ]} />

      <Interview items={[
        { q: 'CPU가 하는 일을 설명해 보세요.', a: '메모리에서 명령을 하나 가져와 해석하고 실행한 뒤 결과를 기록하는 일을 쉬지 않고 반복해요. 계산은 ALU, 흐름을 지휘하는 일은 제어 장치, 잠깐 담아 두는 일은 레지스터가 맡아요.' },
        { q: 'GHz가 높으면 무조건 빠른가요?', a: '아니에요. 성능은 클록 속도뿐 아니라 명령 하나에 몇 클록이 드는지, 처리할 명령이 몇 개인지가 함께 정해요. 같은 GHz여도 구조에 따라 속도가 달라요.' },
        { q: 'ARM과 x86은 무엇이 다른가요?', a: 'ARM은 단순한 명령 중심의 RISC 계열이라 전력 효율이 좋아 스마트폰에 많이 쓰이고, x86은 복잡한 명령을 지원하는 CISC 계열로 PC와 서버에 많이 쓰여 왔어요. 지금은 서로의 영역에도 들어가고 있어요.' },
      ]} />

      <Deeper title="더 깊이 보기 · 교재의 세부 내용과 시험용 정리" hint="RISC·CISC 계산 실습, 제어 장치 구현 방식, 정의·특징 표가 들어 있어요.">
        <h3 className="cc-sub">복잡한 명령 하나 vs 단순한 명령 여러 개, 누가 더 빠를까요?</h3>
        <IsaLab />
        <CompareTable
          caption="CISC와 RISC 상세 비교"
          head={['구분', 'CISC', 'RISC']}
          rows={[
            ['명령 처리', '명령 하나를 여러 사이클에 걸쳐 처리', '대부분의 명령을 하나의 사이클 안팎에 처리'],
            ['메모리 접근', '많은 명령이 메모리를 직접 참조', 'Load/Store 명령만 메모리에 접근'],
            ['파이프라인', '명령 길이와 시간이 제각각이라 적용이 어려움', '규칙적이라 파이프라인·슈퍼스칼라에 유리'],
            ['소프트웨어 부담', '복잡한 마이크로프로그램(제어 장치)', '복잡한 컴파일러'],
            ['제어 장치', '마이크로프로그램 방식이 일반적', '고정 배선(Hardwired) 방식이 일반적'],
          ]}
        />
        <BookNote>교재 표 1-3의 '장점' 행에는 CISC 칸에 "파이프라이닝 사용이 어려움"이라고 적혀 있어요. 이것은 장점이 아니라 CISC의 약점이에요. 위 표는 이 부분을 바로잡아 정리했어요. 또 교재는 "Hz가 높으면 속도가 빠른 CPU"라고 정리하는데, 시험에서는 이 표현을 쓰되 실제 성능은 n × s × t가 정한다는 점을 기억하세요.</BookNote>
        <ExamSheet items={EXAM}>
          <CompareTable
            caption="제어 장치 구현 방식 비교"
            head={['구분', '고정 배선(Hardwired)', '마이크로프로그램(Micro Program)']}
            rows={[
              ['신호 생성', '상태 계수기·PLA 같은 하드웨어 회로가 제어 신호를 만듦', '가능한 제어 신호 조합을 ROM에 저장해 두고 필요할 때 발생시킴(소프트웨어 방식)'],
              ['속도', '빠름(고속 처리)', '상대적으로 느림'],
              ['가격', '고가', '저렴'],
              ['적용', 'RISC', 'CISC'],
            ]}
          />
        </ExamSheet>
      </Deeper>

      <MiniQuiz id="cc1-quiz" items={QUIZ} />
      <Pill tone="info">다음 장에서는 이 네 단계를 겹치고 나눠서 훨씬 빠르게 만드는 방법을 봐요.</Pill>
    </>
  )
}
