import { useState } from 'react'
import { Head, Analogy, Block, Pill } from './AiParts'
import { PageRef, BookNote, ExamSheet, CompareTable, MiniQuiz, Interview, Deeper, PicSummary, Vs, Chips, type ExamItem, type QuizItem } from './CompParts'

/* ================================================ 1. 파이프라인 시간표 */

type Mode = 'seq' | 'pipe' | 'super'
type Br = 'none' | 'wait' | 'hit' | 'miss'
const STAGES = ['FI', 'DI', 'EI', 'WB']
const BR_AT = 2 // 세 번째 명령(0부터 세어 2)이 분기 명령

const MODE_LABEL: Record<Mode, string> = { seq: '순서대로 (파이프라인 없음)', pipe: '파이프라인', super: '슈퍼스칼라 (2개씩)' }
const BR_LABEL: Record<Br, string> = { none: '분기 없음', wait: '분기 · 결과 나올 때까지 대기', hit: '분기 · 예측이 맞음', miss: '분기 · 예측이 틀림' }

function PipelineLab({ full = false, uid = 'pl' }: { full?: boolean; uid?: string }) {
  const [n, setN] = useState(5)
  const [mode, setMode] = useState<Mode>('pipe')
  const [br, setBr] = useState<Br>('none')
  const hasBr = br !== 'none' && mode !== 'seq' && n > BR_AT
  const penalty = hasBr && (br === 'wait' || br === 'miss') ? 2 : 0
  const base = (i: number) => (mode === 'seq' ? 4 * i : mode === 'pipe' ? i : Math.floor(i / 2))
  const start = Array.from({ length: n }, (_, i) => base(i) + (hasBr && i > BR_AT ? penalty : 0))
  const total = Math.max(...start) + 4
  const seqTotal = 4 * n
  const cols = Array.from({ length: total }, (_, c) => c)

  return (
    <div className="aic-panel">
      <div className="aic-slider">
        <label htmlFor={uid + '-n'}><span>실행할 명령의 수</span><b>{n}개</b></label>
        <input id={uid + '-n'} type="range" min={2} max={8} step={1} value={n} onChange={e => setN(Number(e.target.value))} />
      </div>
      <div className="aic-tabs" role="group" aria-label={'처리 방식 ' + uid}>
        {(Object.keys(MODE_LABEL) as Mode[]).filter(m => full || m !== 'super').map(m => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>{MODE_LABEL[m]}</button>)}
      </div>
      {full && (
        <div className="aic-tabs" role="group" aria-label="분기 명령 상황">
          {(Object.keys(BR_LABEL) as Br[]).map(b => <button key={b} type="button" aria-pressed={br === b} disabled={mode === 'seq' && b !== 'none'} onClick={() => setBr(b)}>{BR_LABEL[b]}</button>)}
        </div>
      )}

      <div className="aic-tablewrap">
        <table className="cc-gantt" aria-label={'명령별 클록 진행표 ' + uid}>
          <thead>
            <tr><th scope="col">명령</th>{cols.map(c => <th key={c} scope="col">{c + 1}</th>)}</tr>
          </thead>
          <tbody>
            {start.map((s, i) => {
              const isBr = hasBr && i === BR_AT
              return (
                <tr key={i}>
                  <th scope="row">명령 {i + 1}{isBr ? ' (분기)' : ''}</th>
                  {cols.map(c => {
                    const k = c - s
                    if (k >= 0 && k < 4) return <td key={c} className={'st' + k}>{STAGES[k]}</td>
                    if (hasBr && i === BR_AT + 1 && penalty > 0 && c >= base(i) && c < base(i) + penalty) {
                      return <td key={c} className="bub">{br === 'miss' ? '✗' : '대기'}</td>
                    }
                    return <td key={c} />
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="aic-stats cc-stats3" aria-live="polite">
        <div><small>전부 끝나기까지</small><b>{total}클록</b></div>
        <div><small>클록당 처리한 명령</small><b>{(n / total).toFixed(2)}개</b></div>
        <div><small>순서대로 할 때보다</small><b>{(seqTotal / total).toFixed(1)}배 빠름</b></div>
      </div>
      <p className="aic-note">
        {mode === 'seq' && '한 명령이 네 단계를 모두 끝낸 뒤에야 다음 명령이 시작해요. 가져오기 장치는 나머지 세 단계 동안 놀게 돼요.'}
        {mode === 'pipe' && !hasBr && `앞 명령이 두 번째 단계로 넘어가면, 가져오기 장치는 바로 다음 명령을 가져와요. ${n}개를 ${n} + 3 = ${total}클록에 끝내요.`}
        {mode === 'super' && !hasBr && `기능 유니트가 2개라서 한 클록에 명령을 둘씩 시작해요. 명령끼리 서로 영향을 주지 않을 때의 이상적인 모습이에요.`}
        {hasBr && br === 'wait' && '분기 명령의 결과(어디로 갈지)가 나올 때까지 다음 명령을 가져오지 못하고 2클록을 기다려요.'}
        {hasBr && br === 'hit' && '분기가 어디로 갈지 미리 추측해서 다음 명령을 계속 가져와요. 추측이 맞으면 기다림이 없어요.'}
        {hasBr && br === 'miss' && '추측이 틀리면 잘못 가져온 명령을 버리고 다시 시작해야 해서, 대기와 같은 손해(여기서는 2클록)가 생겨요. 그래서 예측 정확도가 중요해요.'}
      </p>
    </div>
  )
}

/* ============================================ 2. 유닛을 늘려도 한계가 있는 이유 */

const INS: { id: number; text: string; deps: number[] }[] = [
  { id: 1, text: 'a = b + c', deps: [] },
  { id: 2, text: 'd = e + f', deps: [] },
  { id: 3, text: 'g = a + d', deps: [1, 2] },
  { id: 4, text: 'h = i + j', deps: [] },
  { id: 5, text: 'k = g + h', deps: [3, 4] },
  { id: 6, text: 'm = n + o', deps: [] },
  { id: 7, text: 'p = q + r', deps: [] },
  { id: 8, text: 's = t + u', deps: [] },
]

function schedule(w: number): number[][] {
  const done = new Set<number>()
  const out: number[][] = []
  while (done.size < INS.length) {
    const ready = INS.filter(x => !done.has(x.id) && x.deps.every(d => done.has(d)))
    const pick = ready.slice(0, w).map(x => x.id)
    out.push(pick)
    pick.forEach(id => done.add(id))
  }
  return out
}

function WidthLab({ simple = false }: { simple?: boolean }) {
  const [w, setW] = useState(2)
  const [who, setWho] = useState<'run' | 'compile'>('run')
  const cycles = schedule(w)
  const best = schedule(8).length

  return (
    <div className="aic-panel">
      <ol className="cc-ins" aria-label="실행할 명령 8개">
        {INS.map(x => (
          <li key={x.id}><b>{x.id}</b><code>{x.text}</code>{x.deps.length > 0 && <small>{x.deps.join('·')}번 결과 필요</small>}</li>
        ))}
      </ol>
      <div className="aic-slider">
        <label htmlFor="cc-w"><span>한 클록에 실행할 수 있는 기능 유니트(ALU) 수</span><b>{w}개</b></label>
        <input id="cc-w" type="range" min={1} max={8} step={1} value={w} onChange={e => setW(Number(e.target.value))} />
        <div className="ticks"><span>1</span><span>4</span><span>8</span></div>
      </div>
      {!simple && (
        <div className="aic-tabs" role="group" aria-label="누가 묶을까">
          <button type="button" aria-pressed={who === 'run'} onClick={() => setWho('run')}>CPU가 실행 중에 판단 (슈퍼스칼라)</button>
          <button type="button" aria-pressed={who === 'compile'} onClick={() => setWho('compile')}>컴파일러가 미리 묶음 (VLIW · EPIC)</button>
        </div>
      )}
      <ol className="cc-cycles" aria-live="polite">
        {cycles.map((c, i) => (
          <li key={i}>
            <b>{i + 1}클록</b>
            <span>{c.map(id => <i key={id}>{id}</i>)}</span>
          </li>
        ))}
      </ol>
      <p className="aic-donenote" aria-live="polite">
        <b>모두 끝나기까지 {cycles.length}클록.</b>{' '}
        {w >= 3 ? `유닛을 ${w}개로 늘려도 ${best}클록 밑으로는 내려가지 않아요. 5번은 3번과 4번을, 3번은 1번과 2번을 기다려야 하기 때문이에요.` : '유닛을 하나씩 늘려 보세요. 어느 순간부터 더 줄지 않아요.'}
      </p>
      <p className="aic-note">
        {who === 'run' || simple
          ? '슈퍼스칼라: 어떤 명령끼리 동시에 실행해도 되는지 CPU가 실행 중에 찾아요. 기존 프로그램을 그대로 써도 돼서 호환성이 높지만, 판단하는 회로가 복잡해요.'
          : 'VLIW/EPIC: 동시에 실행해도 되는 명령을 컴파일러가 미리 찾아 하나의 긴 명령어로 묶어요. CPU는 단순해지지만, 프로그램을 그 구조에 맞게 다시 컴파일해야 해요.'}
      </p>
    </div>
  )
}

/* ============================================== 코어를 늘리면 N배 빨라질까 */

const CORE_STEPS = [1, 2, 4, 8, 16, 32, 64]

function AmdahlLab() {
  const [p, setP] = useState(80)
  const [ci, setCi] = useState(3)
  const n = CORE_STEPS[ci]
  const par = p / 100
  const serial = (1 - par) * 100
  const parN = (par * 100) / n
  const total = serial + parN
  const speedup = 100 / total
  const limit = p >= 100 ? null : 1 / (1 - par)

  return (
    <div className="aic-panel">
      <div className="aic-slider">
        <label htmlFor="cc-amd-p"><span>일 중에서 동시에 나눠 할 수 있는 부분</span><b>{p}%</b></label>
        <input id="cc-amd-p" type="range" min={0} max={100} step={5} value={p} onChange={e => setP(Number(e.target.value))} />
        <div className="ticks"><span>전부 순서대로만</span><span>전부 나눠 할 수 있음</span></div>
      </div>
      <div className="aic-slider">
        <label htmlFor="cc-amd-n"><span>일하는 코어(일꾼)의 수</span><b>{n}개</b></label>
        <input id="cc-amd-n" type="range" min={0} max={CORE_STEPS.length - 1} step={1} value={ci} onChange={e => setCi(Number(e.target.value))} />
        <div className="ticks"><span>1</span><span>8</span><span>64</span></div>
      </div>
      <div className="cc-seg-rows" role="img" aria-label={`코어 1개일 때 100, 코어 ${n}개일 때 ${total.toFixed(0)}의 시간이 걸려요`}>
        <div className="cc-seg-row"><span>코어 1개</span>
          <div className="cc-seg"><i className="ser" style={{ width: serial + '%' }}>{serial >= 12 ? '순서대로' : ''}</i><i className="par" style={{ width: par * 100 + '%' }}>{p >= 12 ? '나눌 수 있는 일' : ''}</i></div></div>
        <div className="cc-seg-row"><span>코어 {n}개</span>
          <div className="cc-seg" style={{ width: total + '%' }}><i className="ser" style={{ width: (serial / total) * 100 + '%' }}>{serial / total >= 0.25 ? '순서대로' : ''}</i><i className="par" style={{ width: (parN / total) * 100 + '%' }} /></div></div>
      </div>
      <div className="aic-stats cc-stats3" aria-live="polite">
        <div><small>걸리는 시간</small><b>{total.toFixed(0)}%</b></div>
        <div><small>빨라진 정도</small><b>{speedup.toFixed(1)}배</b></div>
        <div><small>코어를 끝없이 늘려도</small><b>{limit === null ? '제한 없음' : `최대 ${limit.toFixed(1)}배`}</b></div>
      </div>
      <p className="aic-note">순서대로만 할 수 있는 부분은 코어가 아무리 많아도 줄지 않아요. 그래서 코어를 두 배로 늘려도 속도가 두 배가 되지는 않아요. (이 규칙을 암달의 법칙이라고 불러요.)</p>
    </div>
  )
}

/* ============================================================= 3. 하이퍼스레딩 */

const TA = [1, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0] // 1 = 일하는 중, 0 = 메모리를 기다리며 쉬는 중
const TB = [0, 1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1]

function SmtLab() {
  const [on, setOn] = useState(false)
  const slots = TA.map((a, i) => {
    const b = on ? TB[i] : 0
    if (a && b) return 'clash'
    if (a) return 'a'
    if (b) return 'b'
    return 'idle'
  })
  const used = slots.filter(s => s !== 'idle').length
  const clash = slots.filter(s => s === 'clash').length
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="하이퍼스레딩">
        <button type="button" aria-pressed={!on} onClick={() => setOn(false)}>스레드 하나만 실행</button>
        <button type="button" aria-pressed={on} onClick={() => setOn(true)}>하이퍼스레딩 켬 (스레드 둘)</button>
      </div>
      <div className="cc-slots" role="img" aria-label={`열두 클록 중 ${used}클록 사용`}>
        {slots.map((s, i) => <span key={i} className={s}>{s === 'a' ? 'A' : s === 'b' ? 'B' : s === 'clash' ? 'A B' : ''}</span>)}
      </div>
      <p className="cc-legend"><span className="a">A 스레드</span><span className="b">B 스레드</span><span className="clash">둘이 겹침(한쪽이 기다려요)</span><span className="idle">놀고 있는 클록</span></p>
      <div className="aic-stats cc-stats3" aria-live="polite">
        <div><small>실행 장치 사용률</small><b>{Math.round((used / slots.length) * 100)}%</b></div>
        <div><small>쉬는 클록</small><b>{slots.length - used}개</b></div>
        <div><small>겹쳐서 한쪽이 기다린 클록</small><b>{clash}개</b></div>
      </div>
      <p className="aic-note">스레드 A는 메모리를 기다리느라 자주 쉬어요. 이때 B가 빈 자리를 쓰면 같은 장치로 더 많은 일을 해요. 단, 이 그림은 설명용이에요. 실제로는 두 스레드가 장치를 나눠 쓰기 때문에 성능이 두 배가 되지는 않아요.</p>
    </div>
  )
}

/* ============================================================ 4. 분류와 확장성 */

const FLYNN = [
  { k: 'SISD', i: '1', d: '1', title: '명령 하나 · 데이터 하나', ex: '전통적인 폰 노이만 방식으로, 한 번에 명령과 데이터를 하나씩 순차 처리해요. 교재는 파이프라인·슈퍼스칼라 CPU(펜티엄)도 여기에 넣어요.', now: '예전의 단일 코어 컴퓨터' },
  { k: 'SIMD', i: '1', d: '다중', title: '명령 하나 · 데이터 여러 개', ex: '하나의 제어 장치가 여러 ALU에 같은 명령을 내리고, ALU마다 다른 데이터를 처리해요. 벡터·어레이 컴퓨터가 대표예요.', now: 'CPU의 벡터 명령, GPU' },
  { k: 'MISD', i: '다중', d: '1', title: '명령 여러 개 · 데이터 하나', ex: '여러 처리기가 하나의 데이터에 서로 다른 명령을 실행해요. 구현이 어렵고 실제 적용 사례가 없어요.', now: '사실상 없음' },
  { k: 'MIMD', i: '다중', d: '다중', title: '명령 여러 개 · 데이터 여러 개', ex: '여러 프로세서가 서로 다른 명령으로 서로 다른 데이터를 처리해요. SMP, MPP, 클러스터(LCMP)가 여기에 속해요.', now: '멀티코어 서버, 클러스터' },
]

const CPUS = [1, 2, 4, 8, 16, 32]
const MODELS = [
  { id: 'smp', name: 'SMP', k0: 0.06, k1: 0.1 },
  { id: 'numa', name: 'NUMA', k0: 0.03, k1: 0.15 },
  { id: 'mpp', name: 'MPP', k0: 0.005, k1: 0.5 },
]
const speed = (n: number, k: number) => n / (1 + k * (n - 1))

function ScaleLab() {
  const [x, setX] = useState(5)
  const r = x / 100
  const W = 520
  const H = 260
  const L = 44
  const B = 34
  const px = (i: number) => L + (i * (W - L - 12)) / (CPUS.length - 1)
  const py = (v: number) => H - B - (v / 32) * (H - B - 12)
  const lines = MODELS.map(m => ({ ...m, pts: CPUS.map((n, i) => `${px(i).toFixed(1)},${py(speed(n, m.k0 + m.k1 * r)).toFixed(1)}`).join(' '), end: speed(32, m.k0 + m.k1 * r) }))

  return (
    <div className="aic-panel">
      <div className="aic-slider">
        <label htmlFor="cc-scale"><span>프로세서끼리 데이터를 주고받는 정도</span><b>{x}%</b></label>
        <input id="cc-scale" type="range" min={0} max={50} step={1} value={x} onChange={e => setX(Number(e.target.value))} />
        <div className="ticks"><span>거의 안 주고받음</span><span>아주 자주 주고받음</span></div>
      </div>
      <svg className="cc-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="프로세서 수에 따른 성능 향상 곡선">
        {[0, 8, 16, 24, 32].map(v => (
          <g key={v}><line x1={L} x2={W - 12} y1={py(v)} y2={py(v)} className="grid" /><text x={L - 6} y={py(v) + 4} textAnchor="end">{v}</text></g>
        ))}
        {CPUS.map((n, i) => <text key={n} x={px(i)} y={H - 12} textAnchor="middle">{n}</text>)}
        <text x={W / 2} y={H - 0} textAnchor="middle" className="axis">프로세서 수</text>
        {lines.map(l => <polyline key={l.id} points={l.pts} className={'ln ' + l.id} />)}
      </svg>
      <p className="cc-legend"><span className="smp">SMP</span><span className="numa">NUMA</span><span className="mpp">MPP</span></p>
      <div className="aic-stats cc-stats3" aria-live="polite">
        {lines.map(l => <div key={l.id}><small>{l.name} · 프로세서 32개</small><b>{l.end.toFixed(1)}배</b></div>)}
      </div>
      <p className="aic-note">세로축은 프로세서 1개일 때보다 몇 배 빨라지는지예요. 이 곡선은 개념을 보여 주기 위한 단순한 모델이고 실제 측정값이 아니에요. SMP는 모두가 하나의 공유 버스를 쓰니 프로세서가 늘수록 버스가 붐벼요. MPP는 노드끼리 메시지를 주고받는 비용이 커서, 주고받는 양이 적을 때만 크게 늘어나요. NUMA는 그 중간에서 균형을 잡아요.</p>
    </div>
  )
}

function FlynnLab() {
  const [k, setK] = useState('SIMD')
  const f = FLYNN.find(x => x.k === k) ?? FLYNN[0]
  return (
    <div className="aic-panel">
      <div className="cc-flynn" role="group" aria-label="Flynn 분류">
        <span className="corner" />
        <span className="hd">데이터 1개</span>
        <span className="hd">데이터 여러 개</span>
        <span className="hd side">명령 1개</span>
        {[FLYNN[0], FLYNN[1]].map(x => <button key={x.k} type="button" aria-pressed={k === x.k} onClick={() => setK(x.k)}>{x.k}</button>)}
        <span className="hd side">명령 여러 개</span>
        {[FLYNN[2], FLYNN[3]].map(x => <button key={x.k} type="button" aria-pressed={k === x.k} onClick={() => setK(x.k)}>{x.k}</button>)}
      </div>
      <div aria-live="polite" className="cc-flynnbox">
        <h3>{f.k} · {f.title}</h3>
        <p>{f.ex}</p>
        <p className="aic-note small">요즘 예: {f.now}</p>
      </div>
    </div>
  )
}

/* ================================================================ 시험 정리 */

const EXAM: ExamItem[] = [
  {
    term: '파이프라인',
    def: '명령 처리 단계를 나누고, 한 명령이 처리되는 동안 다른 명령을 겹쳐서 실행하는 기법(시간적 병렬 처리).',
    points: ['기본 구조는 명령 하나에 4클록, 단위 시간에 명령 1개만 처리하고 나머지 장치는 유휴 상태', '파이프라인 적용 시 n개 명령 = n + 3클록(4단계 기준)', '성능 향상 기능: 분기 예측, 추측 실행, 다중 명령 스케줄링'],
  },
  {
    term: '슈퍼스칼라',
    def: '프로세서 안에 파이프라인된 기능 유니트(ALU)를 여러 개 두어 한 사이클에 둘 이상의 명령을 동시에 실행하는 기술.',
    points: ['한 번에 처리하는 양 자체를 늘림', '병렬성을 실행 시(Run time)에 검출', '호환성이 높음'],
  },
  {
    term: '슈퍼파이프라인',
    def: '파이프라인 단계를 더 잘게 나누어 클록 사이클을 줄이는 기술.',
    points: ['단계를 엇갈리게 중첩', '슈퍼스칼라 + 슈퍼파이프라인 = 슈퍼파이프라인드 슈퍼스칼라(두 방식의 장점을 함께)'],
  },
  {
    term: 'VLIW',
    def: '동시에 실행 가능한 명령어들을 컴파일 단계에서 찾아 하나의 긴 명령어로 묶고, 여러 기능 유니트가 분산 실행하는 방식.',
    points: ['병렬성을 컴파일 시(Compile time)에 검출', '하드웨어가 단순하고 클록을 높이기 쉬움', '기존 H/W·S/W와 object code 수준 호환성이 없을 수 있음', '예측이 쉬운 과학 계산, 3차원 그래픽, 멀티미디어의 반복 처리에 활용'],
  },
  {
    term: 'EPIC',
    def: 'HP와 Intel이 공동 설계한 64비트 명령어 세트. 컴파일러가 병렬성을 명시적으로 찾아 병렬 실행 가능한 코드를 만든다.',
    points: ['분기 예측, 메모리 지연, 암시적 병렬 처리 등 32비트 RISC/CISC의 한계를 해결하려는 설계', '최대 128개의 일반 및 부동 소수점 레지스터 제공', '소프트웨어가 병렬성을 미리 지정하므로 병렬 처리 효율을 높일 수 있음'],
    note: 'EPIC은 인텔 아이태니엄 프로세서에 쓰였지만 시장에서 널리 퍼지지는 않았어요.',
  },
  {
    term: '하이퍼스레딩',
    def: '하나의 CPU 코어를 두 개의 CPU처럼 보이게 해서 유휴 자원을 활용하는 가상 기술(인텔).',
    points: ['고가의 코어를 추가하지 않고 적은 비용으로 유사한 효과', '문맥 교환·상호 배제 부하 감소', '단점: 발열·전력 소모 증가, 듀얼 코어 수준의 성능은 아님'],
  },
  {
    term: '병렬 컴퓨팅과 Flynn 분류',
    def: '다수의 프로세서가 하나 또는 여러 프로그램을 나눠 동시에 처리하는 컴퓨팅. 명령 흐름과 데이터 흐름의 수로 SISD, SIMD, MISD, MIMD로 분류한다.',
    points: ['SISD: 폰 노이만 순차 컴퓨터, 파이프라인 컴퓨터(펜티엄)', 'SIMD: 어레이 프로세서, 슈퍼컴퓨터', 'MISD: 적용 사례 없음', 'MIMD: SMP, MPP, LCMP(클러스터). 약결합(각자 로컬 메모리) / 강결합(공유 메모리)'],
  },
  {
    term: 'NUMA의 종류',
    def: 'SMP의 공유 버스 병목을 줄이기 위해 중간 단계의 공유 메모리를 둔 구조.',
    points: ['CC-NUMA: 하나의 OS, 캐시 일관성을 하드웨어로 구현', 'RMC: Quad마다 OS 복사본, 소프트웨어 일관성, 클러스터 형태', 'COMA: 각 보드에 메모리 없이 큰 캐시로만 구성, 확장성이 좋지만 지원 소프트웨어가 적음'],
  },
]

const QUIZ: QuizItem[] = [
  {
    q: '분기 없이 명령 5개를 4단계 파이프라인으로 실행하면 모두 끝나기까지 몇 클록일까요? (순서대로 하면 20클록)',
    options: ['5클록', '8클록', '12클록', '20클록'],
    answer: 1,
    why: '첫 명령이 끝나는 데 4클록이 걸리고, 그 뒤로는 매 클록 하나씩 끝나서 5 + 3 = 8클록이에요.',
  },
  {
    q: '일의 절반(50%)만 동시에 나눠 할 수 있다면, 코어를 아무리 많이 늘려도 낼 수 있는 최대 속도는 처음의 몇 배일까요?',
    options: ['약 1.5배', '2배', '4배', '코어 수만큼'],
    answer: 1,
    why: '순서대로 해야 하는 절반은 줄지 않아요. 나머지 절반을 0에 가깝게 줄여도 전체 시간은 절반이 남아서 최대 2배예요.',
  },
  {
    q: '기능 유니트를 8개로 늘려도 8개의 명령이 8배 빨리 끝나지 않는 이유는?',
    options: ['유닛이 서로 전기를 방해해서', '어떤 명령은 앞 명령의 결과가 있어야 시작할 수 있어서', '클록이 느려져서', '메모리가 없어서'],
    answer: 1,
    why: '앞의 결과를 기다려야 하는 명령 때문에 동시에 실행할 수 있는 개수에 한계가 생겨요.',
  },
  {
    q: '여러 CPU가 메모리와 버스를 함께 쓰는 구조(SMP)에서 CPU를 계속 늘리면 어떤 문제가 커질까요?',
    options: ['전기 요금', '공유 버스가 붐벼서 생기는 병목', '글자 깨짐', '화면 해상도'],
    answer: 1,
    why: '모두가 하나의 통로를 쓰기 때문에 CPU가 늘수록 통로가 막혀요. 이 병목을 줄이려는 구조가 NUMA, 아예 따로 쓰는 구조가 MPP예요.',
  },
]

/* ===================================================================== 본문 */

export default function CompCh2() {
  return (
    <>
      <Head tag="2장 · 더 빠르게" title="겹치고, 동시에, 나눠서" lead="박자(클록)를 마냥 빠르게 할 수는 없어요. 그래서 컴퓨터는 세 갈래로 빨라졌어요. 그림으로 하나씩 봐요." />
      <PageRef pages="24–33쪽" />
      <div className="cc-open">
        <h2>빨라지는 세 갈래</h2>
        <Vs label="빨라지는 세 갈래" sides={[
          { tag: '1 · 겹치기', title: '파이프라인', pic: <Chips parts={['씻기', '→', '말리기', '→', '개기']} />, points: ['앞 빨래가 건조기로 가면 다음 빨래를 바로 세탁기에'] },
          { tag: '2 · 동시에', title: '슈퍼스칼라', pic: <Chips parts={['세탁기', '+', '세탁기']} />, points: ['계산 장치를 여러 개 두고 한 박자에 여러 명령'] },
          { tag: '3 · 나눠서', title: '멀티코어 · 멀티프로세서', pic: <Chips parts={['직원', '+', '직원', '+', '직원']} />, points: ['CPU(코어)를 여러 개 두고 일을 나눠 맡겨요'] },
        ]} />
      </div>
      <Analogy><b>세탁소.</b> 한 벌씩 씻고·말리고·개고 나서야 다음 빨래를 시작하면 기계들이 놀아요. 겹치고(파이프라인), 기계를 늘리고(슈퍼스칼라), 직원을 늘리면(멀티코어) 빨라져요.</Analogy>

      <Block no="1 / 4" title="겹치기: 파이프라인 시간표">
        <p>색칸 하나가 한 박자예요. "순서대로"와 "파이프라인"을 번갈아 눌러 시간표 길이를 비교해 보세요.</p>
        <PipelineLab uid="pl" />
      </Block>

      <Block no="2 / 4" title="동시에: 계산 장치를 늘리면 끝없이 빨라질까요?">
        <p>8개의 계산 중 몇 개는 앞의 결과가 있어야 시작할 수 있어요. 장치 수를 늘려 보세요. 어느 순간부터 줄이 더 짧아지지 않아요.</p>
        <WidthLab simple />
      </Block>

      <Block no="3 / 4" title="나눠서: 코어를 두 배로 늘리면 두 배 빨라질까요?">
        <p>회색은 순서대로만 할 수 있는 일, 파란색은 나눠 할 수 있는 일이에요. 코어를 늘려도 회색은 줄지 않아요.</p>
        <AmdahlLab />
      </Block>

      <Block no="4 / 4" title="CPU 여러 개를 묶는 두 가지 방법">
        <Vs label="SMP와 MPP" sides={[
          { tag: '한 컴퓨터 안', title: 'SMP · 메모리를 함께 써요', pic: <Chips parts={['CPU', 'CPU', 'CPU', '↓', '공유 메모리']} />, points: ['모든 CPU가 하나의 메모리와 통로(버스)를 공유', '하나의 운영체제'], good: '프로그램 짜기 쉬워요', bad: 'CPU가 늘면 통로가 붐벼요' },
          { tag: '여러 컴퓨터', title: 'MPP · 클러스터 · 각자 써요', pic: <Chips parts={['CPU+메모리', '⇄', 'CPU+메모리']} />, points: ['노드마다 자기 메모리와 운영체제', '네트워크로 메시지를 주고받아요'], good: '크게 늘리기 좋아요', bad: '일을 나누는 프로그램이 어려워요' },
        ]} />
        <p className="aic-note">그 사이에 NUMA가 있어요. 메모리를 함께 쓰되, 가까운 메모리는 빠르고 먼 메모리는 느린 구조예요.</p>
      </Block>

      <PicSummary items={[
        { pic: ['FI', 'DI', 'EI', 'WB'], t: '파이프라인', d: '단계를 겹쳐 같은 시간에 더 많은 명령을 끝내요.' },
        { pic: ['ALU', '+', 'ALU'], t: '슈퍼스칼라', d: '한 박자에 여러 명령. 서로 기다리는 명령 때문에 한계가 있어요.' },
        { pic: ['순서대로', '+', '나눌 수 있는 일'], t: '암달의 법칙', d: '나눌 수 없는 부분이 코어를 늘려도 넘을 수 없는 벽이에요.' },
        { pic: ['코어 1', '→', '스레드 2'], t: '하이퍼스레딩', d: '쉬는 틈에 다른 일을 끼워 넣어 한 코어를 둘처럼 써요.' },
        { pic: ['CPU들', '→', '공유 메모리'], t: 'SMP', d: '쉽지만 통로가 병목이에요.' },
        { pic: ['노드', '⇄', '노드'], t: 'MPP · 클러스터', d: '크게 늘리기 좋지만 나눠 짜기 어려워요.' },
      ]} />

      <Interview items={[
        { q: '파이프라인이 무엇인가요?', a: '명령 처리를 여러 단계로 나눠 두고, 앞 명령이 다음 단계로 넘어가면 바로 다음 명령을 시작하는 방식이에요. 한 명령이 걸리는 시간은 같아도 같은 시간에 끝내는 명령 수가 늘어나요. 세탁소 작업 라인과 비슷해요.' },
        { q: '코어를 두 배로 늘리면 성능도 두 배가 되나요?', a: '아니에요. 동시에 나눠 할 수 있는 부분만 빨라지고, 순서대로 해야 하는 부분이 남아 있으면 한계가 생겨요(암달의 법칙). 코어끼리 데이터를 주고받는 비용도 들어요.' },
        { q: '멀티코어와 클러스터는 어떻게 다른가요?', a: '멀티코어(SMP)는 한 컴퓨터 안에서 메모리를 함께 쓰므로 프로그램을 짜기 쉽지만 CPU가 늘면 통로가 붐벼요. 클러스터(MPP)는 여러 컴퓨터가 각자 메모리를 갖고 네트워크로 협력해서 크게 늘리기 좋지만 프로그램을 짜기 어려워요.' },
      ]} />

      <Deeper title="더 깊이 보기 · 분기, VLIW, 하이퍼스레딩, Flynn 분류, SMP·MPP·NUMA" hint="교재의 세부 내용과 시험용 정리예요. 면접 준비만 한다면 건너뛰어도 괜찮아요.">
        <h3 className="cc-sub">분기 명령은 왜 파이프라인을 방해할까요?</h3>
        <PipelineLab full uid="pf" />
        <CompareTable
          caption="파이프라인의 문제와 보완책"
          head={['보완책', '내용']}
          rows={[
            ['분기 예측', '분기가 어디로 갈지 발생 빈도로 확률적으로 추측해서 명령을 가져온다'],
            ['분기 목적지 선인출', '조건 분기 명령과 분기 목적지의 명령을 모두 가져온다'],
            ['하드웨어적 중복', '프로그램 흐름상 가능한 명령을 모두 가져온다'],
            ['지연 분기', '분기 명령의 효과를 늦춰서 그 사이에 다른 명령을 실행한다'],
            ['캐시 분리', '명령 캐시와 데이터 캐시를 나눠 메모리 참조 시간을 줄인다'],
          ]}
        />
        <CompareTable
          caption="슈퍼스칼라, 슈퍼파이프라인, VLIW 비교"
          head={['구분', '슈퍼스칼라', '슈퍼파이프라인', 'VLIW']}
          rows={[
            ['빨라지는 원리', '기능 유니트(ALU) 수를 늘려 동시에 여러 명령 실행', '단계를 잘게 나눠 클록 주기를 줄임', '컴파일러가 묶은 긴 명령어를 여러 유닛이 분산 실행'],
            ['병렬성을 찾는 시점', '실행 시', '실행 시', '컴파일 시'],
            ['호환성', '높음', '높음', 'object code 수준 호환성이 낮을 수 있음'],
          ]}
        />
        <BookNote>EPIC은 VLIW의 연장이에요. 병렬성을 컴파일러가 명시적으로 찾아 기계어에 새겨 넣는 방식으로, 인텔과 HP가 64비트용으로 설계했지만(아이태니엄) 널리 퍼지지는 않았어요.</BookNote>

        <h3 className="cc-sub">한 코어를 둘처럼: 하이퍼스레딩</h3>
        <SmtLab />
        <BookNote>교재는 하이퍼스레딩이 "실용성 면에서는 큰 의미가 없다"고 적어요. 코어를 늘리는 쪽으로 발전했다는 뜻이에요. 하지만 같은 아이디어(SMT)는 지금도 인텔, AMD 등의 CPU에 널리 쓰여요.</BookNote>

        <h3 className="cc-sub">병렬 컴퓨터의 분류 (Flynn)</h3>
        <FlynnLab />

        <h3 className="cc-sub">프로세서를 늘릴 때 구조별로 얼마나 따라 오를까요?</h3>
        <ScaleLab />
        <CompareTable
          caption="SMP, MPP, NUMA 비교"
          head={['구분', 'SMP', 'MPP', 'NUMA']}
          rows={[
            ['구조', '프로세서·메모리·I/O 등 모든 자원을 균등하게 공유', '노드마다 CPU·메모리·I/O를 따로 가지며 독점적으로 연결', '여러 CPU 보드를 연결해 하나의 멀티프로세서 시스템으로 통합'],
            ['운영체제', '하나의 OS 커널', '노드마다 OS 커널', '하나의 OS'],
            ['데이터 전달', '공유 메모리에 직접 접근', '명시적인 메시지 전달', '공유 메모리 접근 + 로컬 캐시 메모리 사용'],
            ['프로그래밍', '쉬움', '어려움', '쉬움'],
            ['잘 맞는 곳', '대용량 OLTP처럼 데이터 교환이 잦은 환경', '과학 계산, 노드 간 통신이 적은 분야', 'SMP의 확장성 한계를 보완'],
          ]}
        />
        <ExamSheet items={EXAM} />
      </Deeper>

      <MiniQuiz id="cc2-quiz" items={QUIZ} />
      <Pill tone="info">다음 장은 빨라진 CPU를 기다리게 만드는 범인, 메모리와 캐시 이야기예요.</Pill>
    </>
  )
}
