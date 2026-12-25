import { useState } from 'react'
import { Analogy, Block, Takeaways } from '../../AiParts'

/* ------------------------------------------------------ 눈길 */

const END = [['지쳐', '있었다'], ['넓었다']]
const HEAD = ['동물은', '길을', '건너지', '않았다.', '그것은', '너무']
/** 배우기 좋게 정한 점수. 줄은 보는 단어, 칸은 보이는 단어 */
const LOOK: number[][][] = [
  [[60, 8, 14, 4, 6, 1, 5, 2], [12, 55, 26, 4, 1, 1, 1, 0], [24, 38, 24, 14, 0, 0, 0, 0], [12, 8, 52, 24, 1, 1, 1, 1], [58, 7, 6, 4, 8, 2, 13, 2], [4, 1, 1, 1, 13, 26, 48, 6], [30, 2, 3, 2, 30, 14, 14, 5], [10, 1, 3, 4, 16, 6, 46, 14]],
  [[60, 8, 15, 5, 5, 1, 6], [8, 52, 22, 4, 4, 1, 9], [24, 38, 24, 14, 0, 0, 0], [12, 8, 54, 25, 0, 0, 1], [11, 57, 8, 4, 7, 2, 11], [1, 5, 1, 1, 13, 29, 50], [3, 33, 3, 2, 31, 14, 14]],
]
const TELL = [
  ['지칠 수 있는 것은 살아 있는 것이에요. 그래서 "그것은"의 눈길이 동물에 쏠려요.', '넓을 수 있는 것은 길이에요. 단어 하나가 바뀌자 "그것은"의 눈길이 길로 옮겨 갔어요.'],
  ['다른 단어들도 저마다 눈길을 줘요. 뜻이 이어지는 곳일수록 선이 굵어요.', '다른 단어들도 저마다 눈길을 줘요. 뜻이 이어지는 곳일수록 선이 굵어요.'],
]
function Gaze() {
  const [end, setEnd] = useState(0)
  const [w, setW] = useState(4)
  const words = [...HEAD, ...END[end].slice(0, -1), END[end][END[end].length - 1] + '.']
  const cur = Math.min(w, words.length - 1)
  const row = LOOK[end][cur]
  const best = row.indexOf(Math.max(...row.map((v, i) => i === cur ? -1 : v)))
  return (
    <div className="aic-panel lx-gaze">
      <div className="aic-tabs" role="group" aria-label="마지막 말">{['지쳐 있었다', '넓었다'].map((t, i) => <button key={t} type="button" aria-pressed={i === end} onClick={() => { setEnd(i); setW(4) }}>{t}</button>)}</div>
      <p className="aic-stat">단어를 누르면 그 단어가 어디를 보는지 나와요.</p>
      <div className="words" role="group" aria-label="문장">
        {words.map((t, i) => (
          <button key={i} type="button" aria-pressed={i === cur} onClick={() => setW(i)} style={{ '--g': (i === cur ? 0 : row[i] / 60) } as React.CSSProperties}>
            <span>{t}</span><i aria-hidden="true"><u style={{ height: row[i] + '%' }} /></i><b>{row[i]}%</b>
          </button>
        ))}
      </div>
      <p className="cc-msg" aria-live="polite"><b>{words[cur].replace('.', '')}</b>{cur === 4 ? TELL[0][end] : `가장 많이 보는 곳은 "${words[best].replace('.', '')}"예요. ${TELL[1][end]}`}</p>
      <p className="aic-note">숫자는 원리를 보여 주려고 정한 값이에요. 실제 모델은 층마다, 눈마다 다른 점수를 매겨요.</p>
    </div>
  )
}

/* ------------------------------------------------------ 쪽지 세 장 */

const ASK = [{ n: '누가?', q: [3, 0, 0] }, { n: '어디서?', q: [0, 3, 0] }, { n: '어떤 상태?', q: [0, 0, 3] }]
const KEY: { w: string; k: [number, number, number]; v: string }[] = [
  { w: '동물은', k: [1, .1, .1], v: '살아 있는 것' }, { w: '길을', k: [.2, 1, 0], v: '지나다니는 곳' }, { w: '건너지', k: [.1, .3, .3], v: '움직임' }, { w: '지쳐', k: [.2, 0, 1], v: '힘이 없음' },
]
function Notes() {
  const [a, setA] = useState(0)
  const [show, setShow] = useState(false)
  const dot = KEY.map(k => k.k.reduce((s, v, i) => s + v * ASK[a].q[i], 0))
  const ex = dot.map(Math.exp), sum = ex.reduce((x, y) => x + y, 0)
  const pc = ex.map(v => v / sum * 100)
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="찾는 것"><span className="lx-lab">찾는 것</span>{ASK.map((x, i) => <button key={x.n} type="button" aria-pressed={i === a} onClick={() => setA(i)}>{x.n}</button>)}</div>
      <div className={'aic-tablewrap' + (show ? '' : ' lx-tight')}><table className="aic-table">
        <thead><tr><th scope="col">단어</th><th scope="col">내용</th>{show && <><th scope="col">맞는 정도</th><th scope="col">크게 벌린 값</th></>}<th scope="col">눈길</th></tr></thead>
        <tbody>{KEY.map((k, i) => <tr key={k.w}><th scope="row">{k.w}</th><td>{k.v}</td>{show && <><td>{dot[i].toFixed(1)}</td><td>{ex[i].toFixed(1)}</td></>}<td className="lx-barcell"><i style={{ width: pc[i] + '%' }} /><b>{Math.round(pc[i])}%</b></td></tr>)}</tbody>
      </table></div>
      <p className="cc-msg" aria-live="polite">{KEY.map((k, i) => ({ k, p: pc[i] })).sort((x, y) => y.p - x.p).slice(0, 2).map(x => `"${x.k.v}"을 ${Math.round(x.p)}%`).join(', ')} 가져와 섞어요. 나머지도 조금씩 들어가요.</p>
      <div className="aic-row"><button type="button" className="aic-btn ghost" aria-pressed={show} onClick={() => setShow(!show)}>{show ? '계산 접기' : '계산 펼치기'}</button></div>
      {show && <p className="aic-note">찾는 것과 이름표의 숫자를 자리끼리 곱해 더하면 맞는 정도가 나와요. 그 차이를 크게 벌린 다음(지수 함수), 합이 100%가 되게 나눠요. 이 마지막 계산을 소프트맥스라고 불러요.</p>}
    </div>
  )
}

/* ------------------------------------------------------ 길이의 제곱 */

const LEN = [8, 16, 32, 64]
function Pairs() {
  const [i, setI] = useState(0)
  const n = LEN[i]
  return (
    <div className="aic-panel lx-pairs">
      <div className="aic-slider"><label htmlFor="pairs"><span>글의 길이</span><b>{n}조각</b></label><input id="pairs" type="range" min="0" max="3" value={i} onChange={e => setI(+e.target.value)} /></div>
      <div className="two">
        <svg viewBox="0 0 200 200" role="img" aria-label={`가로 ${n}칸, 세로 ${n}칸`}><defs><pattern id="pc" width={200 / n} height={200 / n} patternUnits="userSpaceOnUse"><rect width={200 / n - (n > 32 ? .6 : 1.4)} height={200 / n - (n > 32 ? .6 : 1.4)} fill="#304bd5" /></pattern></defs><rect width="200" height="200" fill="url(#pc)" /></svg>
        <dl className="lx-big"><div><dt>견줘 볼 짝</dt><dd>{(n * n).toLocaleString()}개</dd></div><div><dt>처음 8조각일 때보다</dt><dd>길이는 {n / 8}배, 계산은 {n * n / 64}배</dd></div></dl>
      </div>
    </div>
  )
}

export default function Attention() {
  return (
    <>
      <Analogy><b>회의실에서 누가 "그거 어떻게 됐어?"라고 물으면,</b> 우리는 방금 나온 말들을 둘러보고 그거가 무엇인지 짐작해요. 모델도 단어 하나를 읽을 때마다 다른 단어를 둘러봐요. 이 눈길이 어텐션이에요.</Analogy>
      <Block title="한 단어를 바꾸면 눈길이 옮겨 가요" fig="attention/look">
        <p>아래 문장에서 끝말만 바꿔 보세요. "그것은"이 가리키는 것이 달라져요.</p>
        <Gaze />
      </Block>
      <Block title="쪽지 세 장으로 점수를 매겨요">
        <p>단어마다 쪽지를 세 장 들고 있다고 생각해 보세요. 찾는 것, 이름표, 내용이에요. 영어로는 Query, Key, Value라고 해요. 찾는 것을 바꾸면 눈길이 어떻게 바뀌는지 봐요.</p>
        <Notes />
      </Block>
      <Block title="여러 눈으로 보고, 층층이 쌓아요" fig="attention/stack">
        <p>한 층에는 이런 눈이 수십 개 있고, 층도 수십 겹이에요. 어떤 눈은 주어를, 어떤 눈은 시간을 보면서 뜻이 점점 깊어져요. 이렇게 쌓은 구조가 트랜스포머예요. 앞에서부터 한 단어씩 읽던 예전 방식과 달리 모든 단어를 한꺼번에 보기 때문에, 계산기를 많이 붙일수록 빨라져요. 모델이 지금처럼 커질 수 있었던 까닭이에요.</p>
      </Block>
      <Block title="길이가 두 배면 계산은 네 배">
        <p>모든 단어가 모든 단어를 보니, 글이 길어질수록 견줄 짝이 빠르게 늘어나요.</p>
        <Pairs />
        <p>그래서 긴 글을 넣으면 느려지고 비싸져요. 실제 서비스는 이미 계산한 것을 적어 두고 다시 쓰거나, 가까운 곳만 보는 층을 섞어 계산을 줄여요.</p>
      </Block>
      <Takeaways items={['어텐션은 단어마다 다른 단어와 얼마나 관련 있는지 점수를 매겨 뜻을 섞는 일이에요.', '트랜스포머는 어텐션을 층층이 쌓은 구조이고, 한꺼번에 계산할 수 있어 크게 자랐어요.', '길이가 두 배면 견줄 짝은 네 배가 돼요. 긴 글이 비싼 까닭이에요.']} />
    </>
  )
}
