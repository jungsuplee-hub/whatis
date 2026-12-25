import { useEffect, useState } from 'react'
import { Analogy, Block, Takeaways } from '../../AiParts'
import { CompareTable } from '../../CompParts'

/* ------------------------------------------------------ 몇 개나 들어갈까 */

const MEM = 32
function Pack() {
  const [app, setApp] = useState(1)
  const vm = Math.floor((MEM - 1) / (app + 2)), ct = Math.floor((MEM - 2) / (app + .1))
  const box = (n: number, over: number, k: string) => <div className={'rack ' + k}>{Array.from({ length: n }, (_, i) => <i key={i} style={{ flexGrow: app + over, flexBasis: `calc(${(app + over) / MEM * 100}% - 4px)` }}><u style={{ height: over / (app + over) * 100 + '%' }} /></i>)}</div>
  return (
    <div className="aic-panel lx-pack">
      <div className="aic-slider"><label htmlFor="ap"><span>앱 하나가 쓰는 메모리</span><b>{app}GB</b></label><input id="ap" type="range" min="0.5" max="6" step="0.5" value={app} onChange={e => setApp(+e.target.value)} /></div>
      <div className="two">
        <div><h3>가상 머신 {vm}대</h3>{box(vm, 2, 'vm')}<p>집마다 운영체제가 2GB씩. 켜는 데 수십 초.</p></div>
        <div><h3>컨테이너 {ct}개</h3>{box(ct, .1, 'ct')}<p>운영체제는 하나를 함께. 켜는 데 1초 안팎.</p></div>
      </div>
      <p className="lx-legend"><span><i className="os" />운영체제가 쓰는 자리</span><span><i className="md" />앱이 쓰는 자리</span></p>
      <p className="cc-msg" aria-live="polite">메모리 {MEM}GB 서버 한 대에 컨테이너가 <strong>{ct - vm}개</strong> 더 들어가요. {app >= 4 ? '앱이 클수록 차이는 줄어요. 아끼는 것은 운영체제 몫뿐이니까요.' : '앱이 작을수록 차이가 커요.'}</p>
    </div>
  )
}

/* ------------------------------------------------------ 이미지 층 */

const STEP = [{ n: '바탕 운영체제', s: 20 }, { n: '실행 환경 (예: 파이썬)', s: 40 }, { n: '필요한 라이브러리', s: 90 }, { n: '내 앱 코드', s: 3 }]
function Layers() {
  const [good, setGood] = useState(true)
  const [ch, setCh] = useState(3)
  const order = good ? [0, 1, 2, 3] : [0, 1, 3, 2]
  const from = order.indexOf(ch)
  const t = order.slice(from).reduce((s, k) => s + STEP[k].s, 0)
  return (
    <div className="aic-panel lx-layers">
      <div className="aic-tabs" role="group" aria-label="바뀐 것"><span className="lx-lab">바뀐 것</span>{[3, 2, 1].map(k => <button key={k} type="button" aria-pressed={ch === k} onClick={() => setCh(k)}>{STEP[k].n}</button>)}</div>
      <div className="aic-tabs" role="group" aria-label="쌓는 순서"><span className="lx-lab">쌓는 순서</span>{['라이브러리 먼저', '코드 먼저'].map((n, k) => <button key={n} type="button" aria-pressed={good === (k === 0)} onClick={() => setGood(k === 0)}>{n}</button>)}</div>
      <ol>{order.map((k, i) => <li key={k} className={i >= from ? 'again' : ''}><b>{STEP[k].n}</b><span>{i >= from ? `다시 만들기 ${STEP[k].s}초` : '그대로 다시 쓰기'}</span></li>).reverse()}</ol>
      <p className="cc-msg" aria-live="polite">다시 만드는 데 <strong>{t}초</strong>예요. {ch === 3 ? good ? '자주 바뀌는 코드를 맨 위에 둬서 한 층만 새로 만들면 돼요.' : '코드 위에 라이브러리가 얹혀 있어서, 코드 한 줄만 고쳐도 라이브러리까지 새로 깔아요.' : '바뀐 층부터 그 위는 모두 새로 만들어요.'}</p>
    </div>
  )
}

/* ------------------------------------------------------ 쿠버네티스 */

type Pod = { id: number; n: number; up: boolean }
function Keeper() {
  const [want, setWant] = useState(3)
  const [dead, setDead] = useState<number[]>([])
  const [pods, setPods] = useState<Pod[]>([{ id: 1, n: 0, up: true }, { id: 2, n: 1, up: true }, { id: 3, n: 2, up: true }])
  const [log, setLog] = useState('적어 둔 수와 떠 있는 수가 같아요. 할 일이 없어요.')
  useEffect(() => {
    const h = window.setTimeout(() => {
      const live = pods.filter(p => !dead.includes(p.n))
      const wait = live.find(p => !p.up)
      if (wait) { setPods(live.map(p => p.id === wait.id ? { ...p, up: true } : p)); setLog('새 컨테이너가 떴어요.'); return }
      if (live.length !== pods.length) { setPods(live); setLog('서버가 대답이 없어요. 그 위의 컨테이너를 잃은 것으로 봐요.'); return }
      if (live.length < want) {
        const free = [0, 1, 2].filter(n => !dead.includes(n)).sort((a, b) => live.filter(p => p.n === a).length - live.filter(p => p.n === b).length)
        if (!free.length) { setLog('살아 있는 서버가 없어요. 놓을 자리가 없어서 기다려요.'); return }
        setPods([...live, { id: Math.max(0, ...pods.map(p => p.id)) + 1, n: free[0], up: false }]); setLog(`${want}개여야 하는데 ${live.length}개예요. 한가한 서버에 하나 더 띄워요.`); return
      }
      if (live.length > want) { setPods(live.slice(0, -1)); setLog(`${want}개면 되는데 ${live.length}개예요. 하나를 내려요.`); return }
      setLog('적어 둔 수와 떠 있는 수가 같아요. 할 일이 없어요.')
    }, 850)
    return () => window.clearTimeout(h)
  }, [pods, want, dead])
  return (
    <div className="aic-panel lx-k8s">
      <div className="aic-slider"><label htmlFor="kw"><span>떠 있어야 하는 수</span><b>{want}개</b></label><input id="kw" type="range" min="1" max="9" value={want} onChange={e => setWant(+e.target.value)} /></div>
      <div className="nodes">{[0, 1, 2].map(n => { const off = dead.includes(n); return (
        <section key={n} className={off ? 'off' : ''}>
          <header><b>서버 {n + 1}</b><button type="button" onClick={() => setDead(off ? dead.filter(d => d !== n) : [...dead, n])}>{off ? '다시 켜기' : '전원 끄기'}</button></header>
          <div>{pods.filter(p => p.n === n).map(p => <button key={p.id} type="button" className={p.up && !off ? 'up' : ''} aria-label={`컨테이너 ${p.id} 죽이기`} onClick={() => { setPods(pods.filter(x => x.id !== p.id)); setLog(`컨테이너 ${p.id}이 죽었어요.`) }}>{p.id}</button>)}</div>
        </section>) })}</div>
      <p className="cc-msg" aria-live="polite">{log}</p>
      <p className="aic-note">초록 칸은 떠 있는 컨테이너예요. 눌러서 죽여 보거나 서버 전원을 꺼 보세요.</p>
    </div>
  )
}

export default function Virt() {
  return (
    <>
      <Analogy><b>땅 하나를 여럿이 나눠 쓰는 두 가지 방법이 있어요.</b> 집을 여러 채 지으면 완전히 따로 살지만 집마다 부엌과 보일러가 있어야 해요. 큰 집에 칸막이를 치면 부엌을 함께 쓰니 훨씬 많이 들어가요. 가상 머신이 집이고, 컨테이너가 칸막이예요.</Analogy>
      <Block title="서버 한 대에 몇 개나 들어갈까요?" fig="virt/ct">
        <p>가상 머신은 집마다 운영체제를 갖춰요. 컨테이너는 운영체제 하나를 함께 쓰고 앱과 필요한 것만 담아요. 앱의 크기를 바꿔 견줘 보세요.</p>
        <Pack />
        <CompareTable caption="언제 무엇을 쓸까" head={['', '가상 머신', '컨테이너']} rows={[['담는 것', '운영체제까지 통째로', '앱과 필요한 것만'], ['나뉜 정도', '튼튼해요. 옆집이 무너져도 괜찮아요', '커널을 함께 써서 조금 약해요'], ['켜는 시간', '수십 초', '1초 안팎'], ['어울리는 일', '운영체제가 다를 때, 확실히 나눠야 할 때', '자주 고쳐 올릴 때, 똑같은 것을 여럿 띄울 때']]} />
        <p>둘은 경쟁 상대가 아니에요. 클라우드에서는 가상 머신을 빌리고, 그 안에서 컨테이너를 돌리는 일이 흔해요.</p>
      </Block>
      <Block title="집마다 관리인이 따로 있어요" fig="virt/vm">
        <p>가상 머신에게 진짜 장비를 나눠 주는 관리인이 하이퍼바이저예요. 장비 바로 위에서 도는 것도 있고, 내 컴퓨터의 운영체제 위에서 도는 것도 있어요. 회사 전산실에서는 앞의 것을, 노트북에서 시험해 볼 때는 뒤의 것을 많이 써요.</p>
      </Block>
      <Block title="이미지: 어디서나 똑같이 뜨는 상자" fig="virt/image">
        <p>"내 컴퓨터에서는 됐는데"는 버전과 설정이 달라서 생겨요. 앱과 필요한 것을 이미지 하나에 담아 그대로 옮기면 그 말이 사라져요. 이미지는 층층이 쌓여 있어서, 쌓는 순서에 따라 고치는 시간이 크게 달라져요.</p>
        <Layers />
      </Block>
      <Block title="수백 개가 되면 지휘자가 필요해요">
        <p>쿠버네티스에게는 "하나 켜라"라고 시키지 않고 "세 개가 떠 있어야 한다"고 적어 둬요. 그러면 늘 그 모습이 되도록 맞춰 줘요. 컨테이너를 죽여 보세요.</p>
        <Keeper />
        <p>다만 배울 것이 많고 돌보는 일도 따로 있어요. 컨테이너가 몇 개뿐이라면 도커만으로 충분한 때가 많아요.</p>
      </Block>
      <Takeaways items={['가상 머신은 운영체제까지 갖춘 집, 컨테이너는 운영체제를 함께 쓰는 칸막이예요.', '이미지에 필요한 것을 모두 담으면 어디서나 똑같이 떠요.', '자주 바뀌는 것을 위층에 두면 다시 만드는 시간이 줄어요.', '쿠버네티스는 적어 둔 모습이 되도록 스스로 맞춰 줘요.']} />
    </>
  )
}
