import { useState } from 'react'
import { Analogy, Block, Takeaways } from '../../AiParts'
import { CompareTable } from '../../CompParts'

/* ------------------------------------------------------ 일감 경주 */

const N = [1, 10, 100, 1000, 2000, 5000, 10000, 100000, 1000000]
const say = (us: number) => us < 1000 ? `${us < 10 ? us.toFixed(1) : Math.round(us)}마이크로초` : us < 1e6 ? `${(us / 1000).toFixed(us < 1e4 ? 1 : 0)}밀리초` : `${(us / 1e6).toFixed(1)}초`
function Race() {
  const [i, setI] = useState(4)
  const [chain, setChain] = useState(false)
  const n = N[i]
  const cpu = chain ? n : Math.ceil(n / 8)
  const gpu = 200 + (chain ? n * 10 : Math.ceil(n / 4000) * 10)
  const win = gpu < cpu
  const m = Math.max(cpu, gpu)
  const w = (v: number) => Math.max(1, v / m * 70) + '%'
  return (
    <div className="aic-panel lx-race">
      <div className="aic-slider"><label htmlFor="rc"><span>일감</span><b>{n.toLocaleString()}개</b></label><input id="rc" type="range" min="0" max={N.length - 1} value={i} onChange={e => setI(+e.target.value)} /></div>
      <div className="aic-tabs" role="group" aria-label="일의 성격">{['서로 상관없는 일', '앞의 답이 있어야 다음을 하는 일'].map((t, k) => <button key={t} type="button" aria-pressed={chain === (k === 1)} onClick={() => setChain(k === 1)}>{t}</button>)}</div>
      <dl><div className={win ? '' : 'win'}><dt>CPU<small>빠른 코어 8개</small></dt><dd><i style={{ width: w(cpu) }} /><b>{say(cpu)}</b></dd></div><div className={win ? 'win' : ''}><dt>GPU<small>느린 코어 4,000개</small></dt><dd><i style={{ width: w(gpu) }} /><b>{say(gpu)}</b></dd></div></dl>
      <p className="cc-msg" aria-live="polite">{chain ? '순서대로 해야 하는 일은 일꾼이 아무리 많아도 한 명만 일해요. 손이 빠른 CPU가 이겨요.' : win ? `GPU가 ${cpu / gpu < 1.5 ? '조금' : `${(cpu / gpu) < 10 ? (cpu / gpu).toFixed(1) : Math.round(cpu / gpu)}배`} 빨라요. 일감이 많을수록 차이가 벌어져요.` : '일감이 적으면 GPU로 재료를 옮기는 시간이 더 아까워요. CPU가 이겨요.'}</p>
      <p className="aic-note">CPU 코어는 일감 하나에 1, GPU 코어는 10이 걸리고, GPU로 재료를 옮기는 데 200이 든다고 두고 셈한 예예요.</p>
    </div>
  )
}

/* ------------------------------------------------------ 행렬 곱하기 */

const A = [[2, 1, 3], [0, 4, 1], [5, 2, 2]]
const B = [[1, 0, 2], [3, 1, 0], [2, 4, 1]]
function Matrix() {
  const [at, setAt] = useState<[number, number]>([0, 0])
  const [all, setAll] = useState(false)
  const [r, c] = at
  const v = (i: number, j: number) => A[i].reduce((s, a, k) => s + a * B[k][j], 0)
  const grid = (name: string, f: (i: number, j: number) => React.ReactNode, hot: (i: number, j: number) => boolean) => <div className="mx" role="group" aria-label={name}><small>{name}</small><div>{[0, 1, 2].map(i => [0, 1, 2].map(j => <span key={i + '' + j} className={hot(i, j) ? 'on' : ''}>{f(i, j)}</span>))}</div></div>
  return (
    <div className="aic-panel lx-mx">
      <div className="row">
        {grid('입력', (i, j) => A[i][j], i => all || i === r)}<b aria-hidden="true">×</b>{grid('무게', (i, j) => B[i][j], (_, j) => all || j === c)}<b aria-hidden="true">=</b>
        <div className="mx" role="group" aria-label="답. 칸을 누르면 계산이 보여요"><small>답</small><div>{[0, 1, 2].map(i => [0, 1, 2].map(j => <button key={i + '' + j} type="button" aria-pressed={all || (i === r && j === c)} onClick={() => { setAll(false); setAt([i, j]) }}>{all || (i === r && j === c) ? v(i, j) : '?'}</button>))}</div></div>
      </div>
      <p className="cc-msg" aria-live="polite">{all ? <><b>아홉 칸을 동시에.</b>어느 칸도 옆 칸의 답을 기다리지 않아요. 일꾼이 아홉 명이면 한 번에 끝나요.</> : <><b>{A[r].map((a, k) => `${a}×${B[k][c]}`).join(' + ')} = {v(r, c)}</b>입력의 {r + 1}째 줄과 무게의 {c + 1}째 칸을 짝지어 곱하고 더했어요.</>}</p>
      <div className="aic-row"><button type="button" className="aic-btn" onClick={() => setAll(!all)}>{all ? '한 칸씩 보기' : '일꾼 아홉 명이 한꺼번에'}</button></div>
    </div>
  )
}

export default function Gpu() {
  return (
    <>
      <Analogy><b>만두 만 개를 빚는다고 해 봐요.</b> 솜씨 좋은 요리사 여덟 명보다, 손은 느려도 만두만 빚는 일꾼 이천 명이 훨씬 빨리 끝내요. 하지만 코스 요리 하나를 차례대로 내야 한다면 요리사가 나아요.</Analogy>
      <Block title="일감이 얼마나 많아야 GPU가 이길까요?" fig="gpu/two">
        <p>CPU는 복잡한 일을 재빨리 해내는 코어 몇 개를, GPU는 단순한 계산기 수천 개를 갖고 있어요. 일감의 수와 성격을 바꿔 보세요.</p>
        <Race />
      </Block>
      <Block title="AI가 하는 계산은 곱하고 더하기예요" fig="gpu/sum">
        <p>AI 모델은 입력에 가중치를 곱해 더하는 일을 끝없이 해요. 답의 칸을 눌러 어떤 숫자들이 만나는지 보세요.</p>
        <Matrix />
        <p>게임 화면도 비슷해요. 점 수백만 개의 색을 같은 식으로 계산하니까요. 화면을 그리려고 만든 부품이 AI의 심장이 된 까닭이에요.</p>
      </Block>
      <Block title="진짜 병목은 창고 문이에요" fig="gpu/gate">
        <p>일꾼이 많아도 재료가 늦게 오면 놀 수밖에 없어요. 그래서 GPU는 바로 옆에 문이 아주 넓은 전용 메모리를 둬요. AI 장비를 고를 때 계산 속도만큼 메모리 크기와 대역폭을 보는 까닭이에요. 모델이 이 메모리에 다 들어가지 않으면 느린 길로 재료를 날라야 해서 속도가 뚝 떨어져요.</p>
        <CompareTable caption="세 가지 계산 장치" head={['', 'CPU', 'GPU', 'NPU']} rows={[['잘하는 일', '순서가 복잡한 일, 무엇이든', '똑같은 계산을 한꺼번에 많이', 'AI 계산만, 전기를 아끼며'], ['코어', '몇 개에서 수십 개', '수천 개', '곱하고 더하는 회로를 바둑판처럼'], ['어디에', '모든 컴퓨터', '게임 PC, AI 서버', '스마트폰, 노트북'], ['예', '운영체제, 웹 서버', '화면 그리기, 모델 학습', '얼굴 알아보기, 통화 받아쓰기']]} />
      </Block>
      <Takeaways items={['CPU는 솜씨 좋은 몇 명, GPU는 단순한 수천 명이에요.', '서로 기다릴 필요 없는 똑같은 계산이 많을 때만 GPU가 이겨요.', 'AI의 속도는 메모리에서 꺼내는 속도가 정할 때가 많아요.', 'NPU는 AI 계산만 알뜰하게 해서 배터리를 아껴요.']} />
    </>
  )
}
