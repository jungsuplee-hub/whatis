import { useState } from 'react'
import { Analogy, Block, Takeaways } from '../../AiParts'

/* ------------------------------------------------------ 들어갈까, 얼마나 빠를까 */

const MODEL = [1, 4, 8, 14, 24, 32, 70, 120]
const BIT = [16, 8, 4]
const PC = [
  { n: '보통 노트북', m: 16, b: 60, u: 6, d: '메모리 16GB' }, { n: '넉넉한 데스크톱', m: 64, b: 90, u: 8, d: '메모리 64GB' },
  { n: '그래픽카드 12GB', m: 12, b: 400, u: 1, d: '전용 메모리' }, { n: '그래픽카드 24GB', m: 24, b: 1000, u: 1, d: '전용 메모리' }, { n: '통합 메모리 128GB', m: 128, b: 256, u: 12, d: 'CPU와 GPU가 함께 쓰는 메모리' },
]
function Fit() {
  const [i, setI] = useState(2)
  const [b, setB] = useState(2)
  const [k, setK] = useState(0)
  const size = MODEL[i] * BIT[b] / 8
  const need = size * 1.2
  const room = PC[k].m - PC[k].u
  const ok = need <= room
  const sp = PC[k].b / size
  return (
    <div className="aic-panel lx-fit">
      <div className="aic-slider"><label htmlFor="lm"><span>모델의 가중치</span><b>{MODEL[i] >= 10 ? `${MODEL[i] * 10}억 개` : `${MODEL[i]}0억 개`} ({MODEL[i]}B)</b></label><input id="lm" type="range" min="0" max={MODEL.length - 1} value={i} onChange={e => setI(+e.target.value)} /></div>
      <div className="aic-tabs" role="group" aria-label="하나를 적는 비트"><span className="lx-lab">줄이기</span>{BIT.map((x, j) => <button key={x} type="button" aria-pressed={j === b} onClick={() => setB(j)}>{x}비트</button>)}</div>
      <div className="aic-tabs" role="group" aria-label="장비"><span className="lx-lab">장비</span>{PC.map((x, j) => <button key={x.n} type="button" aria-pressed={j === k} onClick={() => setK(j)}>{x.n}</button>)}</div>
      <div className={'tank' + (ok ? '' : ' over')} role="img" aria-label={`${PC[k].m}GB 가운데 ${need.toFixed(1)}GB가 필요해요`}>
        <i className="os" style={{ width: PC[k].u / PC[k].m * 100 + '%' }} /><i className="md" style={{ width: Math.min(room, need) / PC[k].m * 100 + '%' }} />
        <span>{PC[k].n} {PC[k].m}GB</span>
      </div>
      <p className="lx-legend"><span><i className="os" />이미 쓰는 자리 {PC[k].u}GB</span><span><i className="md" />모델 {size}GB와 대화를 펼칠 자리</span></p>
      <p className={'cc-msg' + (ok ? '' : ' bad')} aria-live="polite">{ok ? <><b>들어가요.</b>1초에 많아야 {sp >= 10 ? Math.round(sp) : sp.toFixed(1)}조각쯤 써요. {sp >= 15 ? '읽는 속도보다 빨라요.' : sp >= 5 ? '천천히 읽는 속도쯤이에요.' : '답을 기다리기 답답할 거예요.'}</> : <><b>들어가지 않아요.</b>{need.toFixed(1)}GB가 필요한데 남은 자리는 {room}GB예요. {b < 2 ? '비트를 더 줄여 보세요.' : '더 작은 모델을 고르거나 메모리가 큰 장비가 필요해요.'}</>}</p>
      <p className="aic-note">크기는 가중치 개수 × 비트 ÷ 8, 속도는 메모리가 1초에 꺼내는 양({PC[k].b}GB) ÷ 모델 크기로 어림했어요. 실제 속도는 이보다 느려요. 전문가를 나눠 두는 모델(MoE)은 한 번에 훑는 양이 적어 훨씬 빨라요.</p>
    </div>
  )
}

/* ------------------------------------------------------ 반올림 */

const RAW = [.7312, -.2846, .0519, -.9127, .4483, .1874, -.6031, .3306]
function Round() {
  const [bits, setBits] = useState(4)
  const n = 2 ** (bits - 1) - 1 || 1
  const got = RAW.map(v => Math.round(v * n) / n)
  const err = RAW.reduce((s, v, i) => s + Math.abs(v - got[i]), 0) / RAW.length
  return (
    <div className="aic-panel lx-round">
      <div className="aic-slider"><label htmlFor="qb"><span>하나를 적는 비트</span><b>{bits}비트, 눈금 {n * 2 + 1}개</b></label><input id="qb" type="range" min="2" max="8" value={bits} onChange={e => setBits(+e.target.value)} /></div>
      <svg viewBox="0 0 600 132" role="img" aria-label={`평균 ${err.toFixed(3)}만큼 틀어져요`}>
        <line x1="20" x2="580" y1="96" y2="96" className="ax" />
        {Array.from({ length: n * 2 + 1 }, (_, i) => { const x = 300 + (i - n) / n * 270; return <line key={i} x1={x} x2={x} y1={bits > 6 ? 90 : 84} y2="108" className="tk" /> })}
        {RAW.map((v, i) => <g key={i}><line x1={300 + v * 270} y1="34" x2={300 + got[i] * 270} y2="92" className="mv" /><circle cx={300 + v * 270} cy="30" r="6" className="a" /><circle cx={300 + got[i] * 270} cy="96" r="6.5" className="b" /></g>)}
        <text x="20" y="18">원래 숫자</text><text x="20" y="126">반올림한 자리</text>
      </svg>
      <p className="cc-msg" aria-live="polite">평균 <strong>{err.toFixed(3)}</strong>만큼 틀어져요. {bits >= 7 ? '거의 티가 나지 않아요.' : bits >= 4 ? '조금씩 틀어지지만, 큰 숫자와 작은 숫자의 차이는 남아 있어요.' : '서로 다른 숫자가 한 눈금에 몰려요. 이러면 모델이 눈에 띄게 엉뚱해져요.'}</p>
    </div>
  )
}

/* ------------------------------------------------------ 어디에 맡길까 */

const JOB: { t: string; a: 0 | 1; w: string }[] = [
  { t: '밖에 내보낼 수 없는 계약서에서 날짜 뽑기', a: 0, w: '자료가 나가지 않아야 하고 일도 단순해요. 작은 모델이면 충분해요.' },
  { t: '처음 보는 큰 프로그램의 버그를 찾아 고치기', a: 1, w: '길게 생각하고 여러 파일을 오가야 해요. 지금은 큰 모델이 훨씬 나아요.' },
  { t: '밤새 메모 3천 개에 분류표 붙이기', a: 0, w: '단순한 일이 아주 많을 때는 전기 값만 드는 집의 모델이 어울려요. 급하지도 않고요.' },
  { t: '오늘 나온 소식까지 넣어 시장 조사하기', a: 1, w: '검색과 긴 정리가 필요해요. 검색이 붙은 큰 모델에게 맡기는 편이 빨라요.' },
]
function Where() {
  const [got, setGot] = useState<(0 | 1 | null)[]>(JOB.map(() => null))
  return (
    <div className="aic-panel lx-where">
      {JOB.map((j, i) => (
        <div key={j.t}>
          <p><b>{j.t}</b></p>
          <div className="aic-tabs" role="group" aria-label={j.t}>{['내 컴퓨터', '빌려 쓰는 큰 모델'].map((o, k) => <button key={o} type="button" aria-pressed={got[i] === k} onClick={() => setGot(got.map((g, x) => x === i ? k as 0 | 1 : g))}>{o}</button>)}</div>
          {got[i] !== null && <p className="aic-fb" aria-live="polite"><b className={got[i] === j.a ? 'ok' : 'no'}>{got[i] === j.a ? '맞아요. ' : '저라면 반대로 할래요. '}</b>{j.w}</p>}
        </div>
      ))}
    </div>
  )
}

export default function LocalAi() {
  return (
    <>
      <Analogy><b>요리를 배달시킬까, 집에서 해 먹을까.</b> 배달은 솜씨 좋은 식당의 음식을 바로 먹을 수 있어요. 집에서 하면 재료가 밖으로 나가지 않고, 냄비를 한 번 사면 계속 써요. 대신 우리 집 부엌에 들어가는 냄비여야 해요.</Analogy>
      <Block title="내 컴퓨터에 들어갈까요?" fig="local/fit">
        <p>가장 먼저 볼 것은 메모리예요. 모델이 통째로 들어가야 제 속도가 나요. 모델과 장비를 골라 셈해 보세요.</p>
        <Fit />
      </Block>
      <Block title="반올림으로 상자를 줄여요" fig="local/round">
        <p>가중치 하나를 16비트로 자세히 적는 대신 4비트로 짧게 적으면 크기가 4분의 1이 돼요. 이 일을 양자화라고 해요. 비트를 줄이며 숫자가 어디로 몰리는지 보세요.</p>
        <Round />
        <p>실제로는 층마다, 묶음마다 눈금 폭을 따로 정하고 중요한 가중치는 덜 줄여서 손해를 아껴요.</p>
      </Block>
      <Block title="얼마나 줄여도 될까요" fig="local/drop">
        <p>8비트까지는 차이를 느끼기 어렵고, 4비트도 꽤 잘 버텨요. 그 아래로 내려가면 빠르게 무뎌져요. 그래서 개인 장비에서는 4비트가 가장 흔해요. 큰 모델을 많이 줄이는 것과 작은 모델을 덜 줄이는 것 가운데 고민된다면, 내 일로 둘을 직접 견줘 보는 게 가장 정확해요.</p>
      </Block>
      <Block title="어디에 맡길까요?">
        <p>둘 중 하나만 고를 필요는 없어요. 일에 따라 나눠 맡기면 돼요. 여러분이라면 어디에 맡길지 골라 보세요.</p>
        <Where />
      </Block>
      <Takeaways items={['모델 크기는 가중치 개수 × 비트 ÷ 8이에요. 80억 개를 4비트로 적으면 4GB예요.', '빠르기는 계산 속도보다 메모리에서 꺼내는 속도가 정할 때가 많아요.', '밖에 못 내보내는 자료와 단순하고 많은 일은 집에서, 어려운 일은 큰 모델에게 맡겨요.', '공개 모델에도 사용 조건이 있어요. 회사에서 쓰기 전에 라이선스를 읽으세요.']} />
    </>
  )
}
