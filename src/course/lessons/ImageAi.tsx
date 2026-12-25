import { useEffect, useMemo, useRef, useState } from 'react'
import { Analogy, Block, Takeaways } from '../../AiParts'

/* ------------------------------------------------------ 잡음 지우기 */

const W = 160, H = 100
type Scene = { n: string; paint: (c: CanvasRenderingContext2D) => void }
const sky = (c: CanvasRenderingContext2D, a: string, b: string, h = H) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, h) }
const poly = (c: CanvasRenderingContext2D, col: string, ...p: number[]) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill() }
const disc = (c: CanvasRenderingContext2D, col: string, x: number, y: number, r: number) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }
const SCENES: Scene[] = [
  { n: '언덕 위의 작은 집', paint: c => { sky(c, '#8fc6f2', '#e8f4fb'); disc(c, '#ffd35c', 128, 22, 11); c.fillStyle = '#7fb75a'; c.beginPath(); c.ellipse(60, 112, 110, 52, 0, 0, 7); c.fill(); c.fillStyle = '#4f8f45'; c.beginPath(); c.ellipse(150, 118, 80, 42, 0, 0, 7); c.fill(); c.fillStyle = '#fff5e6'; c.fillRect(50, 44, 30, 22); poly(c, '#d1553b', 45, 45, 65, 29, 85, 45); c.fillStyle = '#7a4b32'; c.fillRect(60, 53, 8, 13); c.fillStyle = '#5b8fc4'; c.fillRect(71, 49, 6, 6); disc(c, '#3d7a3c', 104, 57, 9); c.fillStyle = '#6b4a30'; c.fillRect(103, 63, 3, 9) } },
  { n: '노을 진 바다의 돛단배', paint: c => { sky(c, '#5b3b8c', '#ff9d5c', 62); disc(c, '#ffe08a', 108, 54, 14); c.fillStyle = '#27457e'; c.fillRect(0, 60, W, 40); c.fillStyle = '#ffb36b'; for (let i = 0; i < 6; i++) c.fillRect(98 - i * 2, 64 + i * 6, 22 + i * 4, 1.6); poly(c, '#3a2418', 36, 70, 74, 70, 67, 79, 43, 79); c.fillStyle = '#3a2418'; c.fillRect(54, 30, 2, 40); poly(c, '#fff', 57, 32, 57, 66, 76, 66); poly(c, '#f0d9c8', 53, 36, 53, 66, 39, 66) } },
  { n: '눈 덮인 산과 달', paint: c => { sky(c, '#0f1d45', '#4a6aa8'); disc(c, '#fbf6dc', 122, 24, 12); poly(c, '#5a6d96', -10, 100, 48, 26, 104, 100); poly(c, '#fff', 48, 26, 34, 45, 43, 43, 49, 50, 56, 43, 63, 47); poly(c, '#40527c', 60, 100, 112, 44, 172, 100); poly(c, '#eef3ff', 112, 44, 99, 58, 108, 57, 114, 62, 126, 58); c.fillStyle = '#dfe8f7'; c.fillRect(0, 88, W, 12); [14, 26, 138, 148].forEach(x => { poly(c, '#1d3a35', x - 6, 92, x, 72, x + 6, 92) }) } },
]
function Denoise() {
  const [sc, setSc] = useState(0)
  const [seed, setSeed] = useState(1)
  const [t, setT] = useState(0)
  const [run, setRun] = useState(false)
  const cv = useRef<HTMLCanvasElement>(null)
  const noise = useMemo(() => { let s = seed * 7919 + 3; const r = () => { s = (s * 48271) % 2147483647; return s / 2147483647 }; return Float32Array.from({ length: W * H * 3 }, () => (r() + r() + r() + r() - 2) * 1.5) }, [seed])
  const img = useMemo(() => { const e = document.createElement('canvas'); e.width = W; e.height = H; const c = e.getContext('2d', { willReadFrequently: true }); if (!c) return null; SCENES[sc].paint(c); return c.getImageData(0, 0, W, H).data }, [sc])
  useEffect(() => { if (!run) return; if (t >= 50) { setRun(false); return } const h = window.setTimeout(() => setT(t + 1), 110); return () => window.clearTimeout(h) }, [run, t])
  useEffect(() => {
    const c = cv.current?.getContext('2d')
    if (!c || !img) return
    const o = c.createImageData(W, H)
    const a = Math.pow(t / 50, 1.7), k = Math.sqrt(a), z = Math.sqrt(1 - a)
    for (let i = 0; i < W * H; i++) { for (let j = 0; j < 3; j++) o.data[i * 4 + j] = ((img[i * 4 + j] / 127.5 - 1) * k + noise[i * 3 + j] * z * .85 + 1) * 127.5; o.data[i * 4 + 3] = 255 }
    c.putImageData(o, 0, 0)
  }, [img, noise, t])
  const say = t === 0 ? '아무 뜻 없는 잡음이에요. 여기서 시작해요.' : t < 16 ? '지웠지만 아직 알아볼 수 없어요.' : t < 30 ? '큰 덩어리와 색이 먼저 자리를 잡아요.' : t < 45 ? '무엇인지 알아볼 수 있어요.' : t < 50 ? '남은 잔티를 지우며 또렷하게 다듬어요.' : '그림이 됐어요.'
  return (
    <div className="aic-panel lx-noise">
      <div className="aic-tabs" role="group" aria-label="부탁한 말">{SCENES.map((s, i) => <button key={s.n} type="button" aria-pressed={i === sc} onClick={() => { setSc(i); setT(0); setRun(true) }}>{s.n}</button>)}</div>
      <canvas ref={cv} width={W} height={H} role="img" aria-label={`${SCENES[sc].n}. ${say}`} />
      <div className="aic-slider"><label htmlFor="nz"><span>잡음을 지운 횟수</span><b>{t} / 50</b></label><input id="nz" type="range" min="0" max="50" value={t} onChange={e => { setRun(false); setT(+e.target.value) }} /></div>
      <p className="cc-msg" aria-live="polite">{say}</p>
      <div className="aic-row"><button type="button" className="aic-btn" onClick={() => { if (t >= 50) setT(0); setRun(!run) }}>{run ? '멈추기' : '잡음 지우기'}</button><button type="button" className="aic-btn ghost" onClick={() => { setSeed(seed + 1); setT(0) }}>다른 잡음에서 시작하기</button></div>
      <p className="aic-note">이 실습은 그려 둔 그림에 잡음을 섞어 보여 주는 흉내예요. 진짜 모델에는 정답 그림이 없어요. 잡음만 보고 무엇을 지울지 스스로 짐작해요.</p>
    </div>
  )
}

/* ------------------------------------------------------ 글을 따르는 힘 */

const FORCE = [
  { n: '약하게', t: '글을 가볍게 참고해요', d: '집이 없는 들판만 나오기도 해요. 뜻밖의 그림이 나와서 아이디어를 찾을 때 재미있어요.' },
  { n: '알맞게', t: '글을 따르면서 자연스러워요', d: '언덕도 있고 집도 있고, 빛과 색도 자연스러워요. 대부분의 앱이 처음에 맞춰 두는 값이에요.' },
  { n: '너무 세게', t: '글에 매달려 어색해져요', d: '집도 언덕도 있지만 색이 지나치게 진하고 모양이 딱딱해져요. 글에 맞추느라 자연스러움을 버린 거예요.' },
]
function Force() {
  const [i, setI] = useState(1)
  return (
    <div className="aic-panel">
      <div className="aic-slider"><label htmlFor="gd"><span>글을 따르는 힘</span><b>{FORCE[i].n}</b></label><input id="gd" type="range" min="0" max="2" value={i} onChange={e => setI(+e.target.value)} /></div>
      <p className="cc-msg" aria-live="polite"><b>{FORCE[i].t}.</b>{FORCE[i].d}</p>
    </div>
  )
}

/* ------------------------------------------------------ 사진을 조각으로 */

const SIZE = [224, 448, 896, 1344]
function Patches() {
  const [i, setI] = useState(0)
  const cv = useRef<HTMLCanvasElement>(null)
  const s = SIZE[i], n = s / 28
  useEffect(() => {
    const c = cv.current?.getContext('2d')
    if (!c) return
    const e = document.createElement('canvas'); e.width = W; e.height = H
    const x = e.getContext('2d'); if (!x) return
    SCENES[0].paint(x)
    const K = 480
    c.imageSmoothingEnabled = true
    c.drawImage(e, 30, 0, 100, 100, 0, 0, K, K)
    c.strokeStyle = '#fff'; c.lineWidth = n > 20 ? 1 : 2.5
    for (let k = 1; k < n; k++) { const q = k * K / n; c.beginPath(); c.moveTo(q, 0); c.lineTo(q, K); c.moveTo(0, q); c.lineTo(K, q); c.stroke() }
  }, [n])
  return (
    <div className="aic-panel lx-pairs">
      <div className="aic-slider"><label htmlFor="pt"><span>사진 한 변</span><b>{s}점</b></label><input id="pt" type="range" min="0" max="3" value={i} onChange={e => setI(+e.target.value)} /></div>
      <div className="two">
        <canvas ref={cv} width="480" height="480" role="img" aria-label={`가로세로 ${n}칸으로 자른 사진`} />
        <dl className="lx-big"><div><dt>잘라 낸 조각</dt><dd>{(n * n).toLocaleString()}개</dd></div><div><dt>224점짜리 사진보다</dt><dd>{n * n / 64}배</dd></div></dl>
      </div>
      <p className="aic-note">한 조각을 28점으로 두고 셈했어요. 조각의 크기와 세는 방법은 모델마다 달라요.</p>
    </div>
  )
}

/* ------------------------------------------------------ 진짜일까 */

const CASE: { s: string; o: string[]; a: number; w: string }[] = [
  { s: '딸의 목소리로 전화가 왔어요. 사고가 났으니 지금 당장 돈을 보내 달래요.', o: ['목소리가 맞으니 보낸다', '끊고 원래 번호로 내가 다시 건다', '통화하며 이것저것 물어본다'], a: 1, w: '목소리는 몇 초만 있어도 흉내 낼 수 있고, 물어보는 말에도 그럴듯하게 답할 수 있어요. 다른 길로 한 번 더 확인하는 게 가장 확실해요.' },
  { s: '유명인이 투자를 권하는 영상을 봤어요. 입 모양도 자연스러워요.', o: ['공식 계정과 언론에도 있는지 찾아본다', '손가락이 다섯 개인지 센다', '조회 수가 많으면 믿는다'], a: 0, w: '눈으로 흠을 찾는 방법은 점점 통하지 않아요. 누가 처음 올렸는지, 다른 믿을 만한 곳에도 있는지 보세요.' },
  { s: '화상 회의에서 임원이 급하게 송금을 지시했어요. 얼굴도 목소리도 맞아요.', o: ['지시니까 바로 따른다', '화면을 녹화해 두고 보낸다', '정해진 결재 절차대로 다시 확인한다'], a: 2, w: '실제로 얼굴과 목소리를 합성한 화상 회의에 속아 큰돈을 보낸 일이 있었어요. 급할수록 정해진 절차가 지켜 줘요.' },
]
function Real() {
  const [i, setI] = useState(0)
  const [p, setP] = useState<number | null>(null)
  const c = CASE[i]
  return (
    <div className="aic-panel">
      <p className="aic-stat">상황 {i + 1} / {CASE.length}</p>
      <p className="aic-q">{c.s}</p>
      <div className="aic-opts" role="group" aria-label="할 일">{c.o.map((o, k) => <button key={o} type="button" disabled={p !== null} className={'aic-opt' + (p !== null && k === c.a ? ' right' : '') + (p === k && k !== c.a ? ' wrong' : '')} onClick={() => setP(k)}>{o}</button>)}</div>
      <div aria-live="polite">{p !== null && <><p className="aic-fb"><b className={p === c.a ? 'ok' : 'no'}>{p === c.a ? '좋아요. ' : '위험해요. '}</b>{c.w}</p><div className="aic-row" style={{ marginTop: 12 }}><button type="button" className="aic-btn" onClick={() => { setI((i + 1) % CASE.length); setP(null) }}>{i === CASE.length - 1 ? '처음부터 다시' : '다음 상황'}</button></div></>}</div>
    </div>
  )
}

export default function ImageAi() {
  return (
    <>
      <Analogy><b>돌덩이에서 조각상을 꺼내는 조각가를 떠올려 보세요.</b> 필요 없는 부분을 조금씩 깎아 내면 모습이 드러나요. 그림 AI는 잡음 덩어리에서 잡음을 조금씩 덜어 내요.</Analogy>
      <Block title="잡음을 지우면 그림이 나와요" fig="image/noise">
        <p>멀쩡한 사진에 잡음을 뿌리고 무엇을 뿌렸는지 맞히는 연습을 수없이 하면, 잡음을 알아보는 눈이 생겨요. 그 눈으로 순수한 잡음에서 거꾸로 지워 나가면 세상에 없던 그림이 돼요. 이런 모델을 확산 모델이라고 해요.</p>
        <Denoise />
      </Block>
      <Block title="글은 방향을 알려 줘요" fig="image/guide">
        <p>글과 그림을 같은 뜻의 지도에 올려 두면, "언덕 위의 작은 집" 쪽으로 가까워지게 지우라고 알려 줄 수 있어요. 얼마나 세게 따르게 할지도 정할 수 있어요.</p>
        <Force />
      </Block>
      <Block title="사진을 읽을 때는 바둑판처럼 잘라요" fig="image/read">
        <p>사진 속 영수증을 읽는 AI는 사진을 작은 네모로 자르고, 네모마다 숫자로 바꿔 글 조각과 나란히 읽어요. 사진이 클수록 조각이 늘고, 비용도 늘어요.</p>
        <Patches />
        <p>소리도 비슷해요. 아주 짧은 시간마다 소리의 모양을 숫자로 바꿔 줄지어 놓고 읽어요. 반대로 숫자 줄에서 소리를 만들어 내면 목소리가 돼요. 이 사이트의 영상에서 들리는 목소리도 그렇게 합성했어요.</p>
      </Block>
      <Block title="진짜인지 어떻게 확인할까요">
        <p>만드는 기술이 좋아질수록 눈과 귀로는 가려낼 수 없어요. 그래서 확인하는 방법을 바꿔야 해요. 세 가지 상황에서 무엇을 할지 골라 보세요.</p>
        <Real />
      </Block>
      <Takeaways items={['그림 AI는 잡음을 조금씩 지우며 그림을 만들어요. 어디선가 베껴 오는 것이 아니에요.', '글은 어느 쪽으로 지울지 방향을 알려 줘요.', '사진과 소리도 조각과 숫자로 바꾸면 글처럼 읽을 수 있어요.', '진짜인지는 눈이 아니라 출처와 절차로 확인해요.']} />
    </>
  )
}
