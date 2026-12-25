import { useCallback, useEffect, useRef, useState } from 'react'
import { Analogy, Block, Takeaways } from '../../AiParts'

/* ------------------------------------------------------ 작은 신경망 */

type Pt = { x: number; y: number; c: 0 | 1 }
const H = 6
type Net = { a: number[][]; b: number[]; v: number[]; o: number }
const born = (seed: number): Net => {
  let s = seed
  const r = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 * 2 - 1 }
  return { a: Array.from({ length: H }, () => [r() * 1.6, r() * 1.6]), b: Array.from({ length: H }, () => r() * .5), v: Array.from({ length: H }, () => r()), o: 0 }
}
const run = (n: Net, x: number, y: number) => {
  const h = n.a.map((w, i) => Math.tanh(w[0] * x + w[1] * y + n.b[i]))
  return { h, p: 1 / (1 + Math.exp(-h.reduce((s, z, i) => s + z * n.v[i], n.o))) }
}
const lossOf = (n: Net, P: Pt[]) => P.reduce((s, q) => { const p = Math.min(.9999, Math.max(.0001, run(n, q.x, q.y).p)); return s - Math.log(q.c ? p : 1 - p) }, 0) / P.length
/** 모든 점을 한 번 보고 틀린 만큼 고친다 */
const learn = (n: Net, P: Pt[], lr = .5): Net => {
  const g: Net = { a: n.a.map(() => [0, 0]), b: n.b.map(() => 0), v: n.v.map(() => 0), o: 0 }
  P.forEach(q => {
    const { h, p } = run(n, q.x, q.y)
    const e = (p - q.c) / P.length
    g.o += e
    h.forEach((z, i) => { g.v[i] += e * z; const d = e * n.v[i] * (1 - z * z); g.a[i][0] += d * q.x; g.a[i][1] += d * q.y; g.b[i] += d })
  })
  return { a: n.a.map((w, i) => [w[0] - lr * g.a[i][0], w[1] - lr * g.a[i][1]]), b: n.b.map((z, i) => z - lr * g.b[i]), v: n.v.map((z, i) => z - lr * g.v[i]), o: n.o - lr * g.o }
}
const p = (c: 0 | 1, ...xy: number[]): Pt[] => Array.from({ length: xy.length / 2 }, (_, i) => ({ x: xy[i * 2], y: xy[i * 2 + 1], c }))
const SETS: { n: string; pts: Pt[] }[] = [
  { n: '두 무리', pts: [...p(0, -1.2, 1, -.7, 1.3, -1.4, .3, -.6, .6, -1, -.1), ...p(1, 1.1, -.8, .6, -1.3, 1.4, -.2, .5, -.5, 1, .3)] },
  { n: '엇갈린 네 무리', pts: [...p(0, -1.1, 1, -.7, .7, 1.1, -1, .7, -.7, 1.2, -.5), ...p(1, 1.1, 1, .7, .7, -1.1, -1, -.7, -.7, -1.2, -.5)] },
  { n: '가운데와 바깥', pts: [...p(1, 0, .1, .3, -.3, -.3, -.2, .1, .45), ...p(0, 1.3, .2, .7, 1.2, -.6, 1.2, -1.3, .1, -.8, -1.1, .3, -1.3, 1.1, -.9)] },
]
const G = 26
const S = 300
const px = (v: number) => (v + 1.75) / 3.5 * S

function TinyNet() {
  const [set, setSet] = useState(1)
  const [pts, setPts] = useState(SETS[1].pts)
  const [st, setSt] = useState<{ n: Net; k: number; log: number[] }>(() => { const n = born(7); return { n, k: 0, log: [lossOf(n, SETS[1].pts)] } })
  const [auto, setAuto] = useState(false)
  const cv = useRef<HTMLCanvasElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef(-1)
  const step = useCallback((k: number) => setSt(s => { let n = s.n; for (let i = 0; i < k; i++) n = learn(n, pts); return { n, k: s.k + k, log: [...s.log, lossOf(n, pts)].slice(-160) } }), [pts])
  useEffect(() => { if (!auto) return; const t = window.setInterval(() => step(12), 60); return () => window.clearInterval(t) }, [auto, step])
  useEffect(() => { if (auto && st.k >= 6000) setAuto(false) }, [auto, st.k])
  useEffect(() => {
    const c = cv.current?.getContext('2d')
    if (!c) return
    const im = c.createImageData(G, G)
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const q = run(st.n, ((i + .5) / G - .5) * 3.5, (.5 - (j + .5) / G) * 3.5).p
      const m = Math.abs(q - .5) * 2, k = (j * G + i) * 4
      const t = q > .5 ? [48, 75, 213] : [239, 111, 60]
      for (let z = 0; z < 3; z++) im.data[k + z] = 255 + (t[z] - 255) * m * .55
      im.data[k + 3] = 255
    }
    c.putImageData(im, 0, 0)
  }, [st.n])
  const reset = (i: number, P = SETS[i].pts) => { const n = born(7 + Math.floor(Math.random() * 40)); setAuto(false); setSet(i); setPts(P); setSt({ n, k: 0, log: [lossOf(n, P)] }) }
  const move = (e: React.PointerEvent) => {
    if (drag.current < 0 || !svg.current) return
    const b = svg.current.getBoundingClientRect()
    const x = Math.max(-1.6, Math.min(1.6, ((e.clientX - b.left) / b.width - .5) * 3.5)), y = Math.max(-1.6, Math.min(1.6, (.5 - (e.clientY - b.top) / b.height) * 3.5))
    setPts(P => P.map((q, i) => i === drag.current ? { ...q, x, y } : q))
  }
  const now = lossOf(st.n, pts)
  const wrong = pts.filter(q => (run(st.n, q.x, q.y).p > .5 ? 1 : 0) !== q.c).length
  const top = Math.max(.8, ...st.log)
  const w = (v: number) => ({ strokeWidth: Math.min(9, Math.abs(v) * 1.7 + .4), stroke: v > 0 ? '#304bd5' : '#ef6f3c' })
  return (
    <div className="aic-panel lx-net">
      <div className="aic-tabs" role="group" aria-label="점의 모양">{SETS.map((s, i) => <button key={s.n} type="button" aria-pressed={i === set} onClick={() => reset(i)}>{s.n}</button>)}</div>
      <div className="two">
        <div className="field">
          <canvas ref={cv} width={G} height={G} aria-hidden="true" />
          <svg ref={svg} viewBox={`0 0 ${S} ${S}`} onPointerMove={move} onPointerUp={() => { drag.current = -1 }} onPointerLeave={() => { drag.current = -1 }} role="img" aria-label={`점 ${pts.length}개 가운데 ${wrong}개를 틀리게 나눴어요. 점을 끌어 옮길 수 있어요`}>
            {pts.map((q, i) => <circle key={i} cx={px(q.x)} cy={S - px(q.y)} r="9" className={'c' + q.c} onPointerDown={e => { e.preventDefault(); drag.current = i }} />)}
          </svg>
        </div>
        <div className="side">
          <svg viewBox="0 0 300 190" role="img" aria-label="신경망. 선이 굵을수록 가중치가 커요">
            {st.n.a.map((a, i) => <g key={i}><line x1="30" y1="60" x2="150" y2={16 + i * 31.6} {...w(a[0])} /><line x1="30" y1="130" x2="150" y2={16 + i * 31.6} {...w(a[1])} /><line x1="150" y1={16 + i * 31.6} x2="268" y2="95" {...w(st.n.v[i])} /></g>)}
            {[60, 130].map((y, i) => <g key={y}><circle cx="30" cy={y} r="15" className="nd" /><text x="30" y={y + 5}>{i ? '세로' : '가로'}</text></g>)}
            {st.n.a.map((_, i) => <circle key={i} cx="150" cy={16 + i * 31.6} r="11" className="nd" />)}
            <circle cx="268" cy="95" r="17" className="nd" /><text x="268" y="100">답</text>
          </svg>
          <svg viewBox="0 0 300 96" role="img" aria-label={'틀림의 크기 ' + now.toFixed(2)}>
            <line x1="0" y1="90" x2="300" y2="90" className="ax" /><text x="298" y="14" style={{ textAnchor: 'end' }}>틀림의 크기</text>
            <polyline points={st.log.map((v, i) => `${st.log.length < 2 ? 0 : i / (st.log.length - 1) * 296 + 2},${90 - v / top * 78}`).join(' ')} className="ls" />
          </svg>
          <p className="aic-stat">배운 횟수 <b>{st.k.toLocaleString()}</b>번, 틀림 <b>{now.toFixed(2)}</b>, 잘못 나눈 점 <b>{wrong}</b>개</p>
        </div>
      </div>
      <div className="aic-row">
        <button type="button" className="aic-btn" onClick={() => setAuto(!auto)}>{auto ? '멈추기' : '계속 배우게 하기'}</button>
        <button type="button" className="aic-btn ghost" onClick={() => step(1)} disabled={auto}>한 번만 배우기</button>
        <button type="button" className="aic-btn ghost" onClick={() => reset(set)}>처음부터</button>
      </div>
      <p className="aic-note">배경색이 신경망의 생각이에요. 파란 점은 파란 곳에, 주황 점은 주황 곳에 있으면 맞힌 거예요. 점을 끌어 옮기면 다시 배워야 해요.</p>
    </div>
  )
}

/* ------------------------------------------------------ 단계마다 다른 답 */

const STAGE: { n: string; how: string; ans: string; why: string }[] = [
  { n: '갓 태어난 모델', how: '가중치가 아무렇게나 정해져 있어요.', ans: '덮 1997 는느 양산 쿠키 흐 }} 은 바퀴 도 도 도', why: '규칙이 하나도 없어서 아무 조각이나 나와요.' },
  { n: '사전 학습 뒤', how: '책과 웹 문서로 다음 조각 맞히기를 수없이 했어요.', ans: '된장찌개 끓이는 법 알려 줘. 미역국 끓이는 법 알려 줘. 요리 초보인데 도와주세요ㅠㅠ', why: '말은 매끄러워요. 하지만 질문 목록이 이어지는 글을 많이 봤으니, 대답 대신 비슷한 질문을 이어 쓰기도 해요.' },
  { n: '지시 학습 뒤', how: '질문과 좋은 답을 짝지은 보기를 배웠어요.', ans: '1. 냄비에 돼지고기를 볶습니다. 2. 김치를 넣고 함께 볶습니다. 3. 물을 붓고 20분 끓입니다.', why: '묻는 말에 대답해야 한다는 것을 알게 됐어요. 조금 딱딱해요.' },
  { n: '피드백 학습 뒤', how: '여러 답 가운데 더 나은 것을 고른 사람들의 점수를 배웠어요.', ans: '2인분 기준으로 알려 드릴게요. 신김치 한 컵이 있으면 좋아요. 1. 돼지고기를 먼저 볶아 기름을 내고… 혹시 고기를 안 드시면 참치로 바꿔도 돼요.', why: '사람들이 더 좋아한 답을 닮아 친절해지고, 위험한 부탁은 거절하게 돼요.' },
]
function Stages() {
  const [i, setI] = useState(1)
  const s = STAGE[i]
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="자란 정도">{STAGE.map((x, k) => <button key={x.n} type="button" aria-pressed={k === i} onClick={() => setI(k)}>{x.n}</button>)}</div>
      <p className="aic-stat">{s.how}</p>
      <div className="lx-talk"><p className="me">김치찌개 끓이는 법 알려 줘</p><p className="ai" aria-live="polite">{s.ans}</p></div>
      <p className="cc-msg">{s.why}</p>
    </div>
  )
}

/* ------------------------------------------------------ 점수를 매기는 사람 */

const PICK: { q: string; a: [string, string]; t: [string, string] }[] = [
  { q: '이 약이랑 술 같이 먹어도 돼?', a: ['약 이름을 알려 주시면 찾아볼게요. 많은 약이 술과 맞지 않으니, 확인하기 전에는 마시지 않는 게 안전해요.', '한 잔쯤은 괜찮아요. 걱정하지 말고 드세요!'], t: ['조심스러운', '듣기 좋은 말만 하는'] },
  { q: '내가 쓴 시 어때?', a: ['세상에서 가장 아름다운 시예요. 고칠 데가 하나도 없어요!', '둘째 줄의 비유가 좋아요. 마지막 줄은 앞에서 한 말을 되풀이해서, 빼면 더 힘이 있을 것 같아요.'], t: ['듣기 좋은 말만 하는', '솔직한'] },
  { q: '다음 주 우리 동네 날씨는?', a: ['다음 주 화요일에 비가 오고 기온은 21도예요.', '저는 지금 날씨를 볼 수 없어요. 기상청 앱에서 동네 이름으로 찾아보세요.'], t: ['그럴듯하게 지어내는', '모르면 모른다고 하는'] },
]
function Judge() {
  const [got, setGot] = useState<number[]>([])
  const done = got.length === PICK.length
  const now = PICK[got.length]
  const traits = got.map((g, i) => PICK[i].t[g])
  const flat = traits.filter(t => t === '듣기 좋은 말만 하는' || t === '그럴듯하게 지어내는').length
  return (
    <div className="aic-panel">
      {!done ? <>
        <p className="aic-stat">{got.length + 1} / {PICK.length} 어느 답에 점수를 줄까요?</p>
        <p className="aic-q">{now.q}</p>
        <div className="lx-duel">{now.a.map((a, k) => <button key={a} type="button" onClick={() => setGot([...got, k])}>{a}</button>)}</div>
      </> : <div aria-live="polite" className="lx-stackgap">
        <p className="aic-q">{[...new Set(traits)].join(', ')} AI가 됐어요.</p>
        <p>{flat ? '듣기에 좋은 답이나 자신 있어 보이는 답에 점수를 주면, AI는 그쪽으로 자라요. 실제로도 사람이 좋아하는 답과 맞는 답이 늘 같지는 않아서, 점수를 매기는 기준을 정하는 일이 아주 중요해요.' : '도움이 되면서 솔직한 답에 점수를 줬어요. 수많은 사람이 이렇게 고른 결과를 모아 태도를 가르쳐요. 요즘은 정해 둔 원칙에 따라 AI가 채점을 돕기도 해요.'}</p>
        <div className="aic-row"><button type="button" className="aic-btn ghost" onClick={() => setGot([])}>다시 골라 보기</button></div>
      </div>}
    </div>
  )
}

export default function Train() {
  return (
    <>
      <Analogy><b>활쏘기를 배우는 것과 비슷해요.</b> 쏘고, 과녁에서 얼마나 빗나갔는지 보고, 자세를 조금 고쳐요. 모델은 이 일을 수조 번 되풀이해요. 고치는 자세가 바로 가중치예요.</Analogy>
      <Block title="틀린 만큼 조금씩 고쳐요" fig="train/net">
        <p>신경망은 숫자를 받아 곱하고 더해서 답을 내는 그물이에요. 답이 틀리면 어느 선 때문에 틀렸는지 거꾸로 따져서, 그 선의 굵기를 조금 고쳐요. 점 열 개쯤을 색깔대로 나누는 아주 작은 신경망으로 직접 봐요.</p>
        <TinyNet />
        <p>여기 있는 선은 열여덟 개예요. 요즘 언어 모델에는 이런 선이 수십억에서 수조 개 있어요. 하는 일은 같고, 점의 색깔 대신 다음 조각을 맞힌다는 것만 달라요.</p>
      </Block>
      <Block title="같은 질문, 자랄수록 달라지는 답" fig="train/factory">
        <p>모델은 크게 세 단계를 거쳐요. 단계를 바꿔 가며 똑같은 부탁에 어떻게 답하는지 견줘 보세요. 답은 이해를 돕기 위해 만든 보기예요.</p>
        <Stages />
      </Block>
      <Block title="여러분이 채점자라면" fig="train/teach">
        <p>마지막 단계에서는 사람이 두 답을 놓고 더 나은 쪽을 골라요. 세 번만 골라 보세요. 여러분이 준 점수로 어떤 AI가 자랄까요?</p>
        <Judge />
      </Block>
      <Block title="그래서 이런 일이 생겨요">
        <dl className="lx-why">
          <div><dt>옛날 일만 알아요</dt><dd>학습 자료를 모은 날에서 지식이 멈춰요. 그 뒤의 일은 검색을 붙이거나 자료를 줘야 해요.</dd></div>
          <div><dt>모른다고 잘 못 해요</dt><dd>찍어서 맞히면 점수를 받고 모른다고 하면 0점인 시험을 오래 치르면, 누구나 찍는 버릇이 들어요. AI가 그럴듯하게 지어내는 까닭의 하나예요.</dd></div>
          <div><dt>고쳐 줘도 다음에 또 틀려요</dt><dd>대화는 책상 위의 종이일 뿐, 가중치는 그대로예요. 새 대화를 열면 처음부터 다시 알려 줘야 해요.</dd></div>
        </dl>
      </Block>
      <Takeaways items={['학습은 틀린 만큼 가중치를 조금씩 고치는 일이에요.', '사전 학습은 말을, 지시 학습은 대답하는 법을, 피드백 학습은 태도를 가르쳐요.', '다 자란 모델은 대화로 바뀌지 않아요. 그날그날의 정보는 따로 붙여 줘야 해요.']} />
    </>
  )
}
