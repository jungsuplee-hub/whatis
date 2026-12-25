import { useState } from 'react'
import { Analogy, Block, Takeaways } from '../../AiParts'
import { Deeper } from '../../CompParts'

const VAL = [128, 64, 32, 16, 8, 4, 2, 1]
function Eight() {
  const [on, setOn] = useState([false, false, false, false, true, true, false, true])
  const n = VAL.reduce((s, v, i) => s + (on[i] ? v : 0), 0)
  const set = (v: number) => setOn(VAL.map(x => (v & x) > 0))
  const ch = n > 32 && n < 127 ? String.fromCharCode(n) : ''
  return (
    <div className="aic-panel lx-bits">
      <div className="sw" role="group" aria-label="스위치 여덟 개">
        {VAL.map((v, i) => <button key={v} type="button" aria-pressed={on[i]} aria-label={`${v}의 자리`} onClick={() => setOn(on.map((o, k) => k === i ? !o : o))}><small>{v}</small><i aria-hidden="true" /><b>{on[i] ? 1 : 0}</b></button>)}
      </div>
      <p className="sum" aria-live="polite"><span>{VAL.filter((_, i) => on[i]).join(' + ') || '모두 꺼짐'}</span><b>= {n}</b></p>
      <dl className="lx-read"><div><dt>숫자로 읽으면</dt><dd>{n}</dd></div><div><dt>글자로 읽으면</dt><dd>{ch || (n === 32 ? '빈칸' : '정해진 글자 없음')}</dd></div><div><dt>밝기로 읽으면</dt><dd><i style={{ background: `rgb(${n},${n},${n})` }} />{n < 60 ? '어두움' : n > 200 ? '밝음' : '중간'}</dd></div></dl>
      <div className="aic-row">{[['0으로', 0], ['65로', 65], ['100으로', 100], ['255로', 255]].map(([t, v]) => <button key={t} type="button" className="aic-btn ghost" onClick={() => set(v as number)}>{t}</button>)}</div>
      <p className="aic-note">똑같은 스위치 여덟 개라도 숫자, 글자, 밝기 가운데 무엇으로 읽느냐에 따라 뜻이 달라져요. 읽는 방법은 사람들이 정한 약속이에요.</p>
    </div>
  )
}

function Letters() {
  const [t, setT] = useState('가 A😀')
  const chars = [...t].slice(0, 8)
  const enc = new TextEncoder()
  const bytes = enc.encode(chars.join('')).length
  return (
    <div className="aic-panel lx-code">
      <label className="lx-field" htmlFor="uni">글자를 적어 보세요 (여덟 자까지)<input id="uni" className="aic-input" value={t} onChange={e => setT(e.target.value)} /></label>
      <div className="aic-tablewrap"><table className="aic-table"><thead><tr><th scope="col">글자</th><th scope="col">번호</th><th scope="col">UTF-8로 저장한 모습</th><th scope="col">크기</th></tr></thead>
        <tbody>{chars.map((c, i) => { const b = [...enc.encode(c)]; return <tr key={i}><th scope="row">{c === ' ' ? '빈칸' : c}</th><td>{c.codePointAt(0)?.toLocaleString()}</td><td><code>{b.map(x => x.toString(2).padStart(8, '0')).join(' ')}</code></td><td>{b.length}바이트</td></tr> })}</tbody></table></div>
      <p className="cc-msg" aria-live="polite">{chars.length ? `글자 ${chars.length}개가 ${bytes}바이트, 스위치 ${bytes * 8}개로 저장돼요.` : '글자를 하나 적어 보세요.'}</p>
    </div>
  )
}

const GATE: { n: string; k: string; f: (a: number, b: number) => number; d: string }[] = [
  { n: '그리고', k: 'AND', f: (a, b) => a & b, d: '둘 다 켜져야 켜져요.' }, { n: '또는', k: 'OR', f: (a, b) => a | b, d: '하나라도 켜지면 켜져요.' }, { n: '하나만', k: 'XOR', f: (a, b) => a ^ b, d: '둘이 서로 다를 때만 켜져요.' }, { n: '뒤집기', k: 'NOT A', f: a => 1 - a, d: 'A의 반대예요. B는 보지 않아요.' },
]
function Gates() {
  const [a, setA] = useState(1)
  const [b, setB] = useState(1)
  return (
    <div className="aic-panel lx-gates">
      <div className="in" role="group" aria-label="입력">{([['A', a, setA], ['B', b, setB]] as const).map(([n, v, f]) => <button key={n} type="button" aria-pressed={v === 1} onClick={() => f(1 - v)}><span>스위치 {n}</span><b>{v}</b></button>)}</div>
      <ul>{GATE.map(g => { const r = g.f(a, b); return <li key={g.k} className={r ? 'on' : ''}><b>{g.n}<small>{g.k}</small></b><i>{r}</i><span>{g.d}</span></li> })}</ul>
      <p className="cc-msg" aria-live="polite"><b>{a} + {b}</b>올림(AND)은 {a & b}, 제자리(XOR)는 {a ^ b}. 이어 읽으면 {a & b}{a ^ b}, 우리가 쓰는 수로 {a + b}예요.</p>
    </div>
  )
}

function Adder() {
  const [x, setX] = useState(6)
  const [y, setY] = useState(7)
  const A = [3, 2, 1, 0].map(i => x >> i & 1), B = [3, 2, 1, 0].map(i => y >> i & 1)
  const c = [0, 0, 0, 0, 0]
  for (let i = 3; i >= 0; i--) c[i] = A[i] + B[i] + c[i + 1] > 1 ? 1 : 0
  const S = [c[0], ...A.map((v, i) => (v + B[i] + c[i + 1]) & 1)]
  const row = (t: string, v: (number | string)[], k = '') => <tr className={k}><th scope="row">{t}</th>{v.map((z, i) => <td key={i} className={z === 1 ? 'one' : ''}>{z}</td>)}</tr>
  return (
    <div className="aic-panel lx-add">
      <div className="aic-controls">{([['첫째 수', x, setX, 'ax'], ['둘째 수', y, setY, 'ay']] as const).map(([t, v, f, id]) => <div key={id} className="aic-slider"><label htmlFor={id}><span>{t}</span><b>{v}</b></label><input id={id} type="range" min="0" max="15" value={v} onChange={e => f(+e.target.value)} /></div>)}</div>
      <table><tbody>{row('올림', [...c.slice(0, 4).map((v, i) => i === 0 && !v ? '' : v || ''), ''], 'cr')}{row(String(x), ['', ...A])}{row('+ ' + y, ['', ...B])}{row('= ' + (x + y), S, 'rs')}</tbody></table>
      <p className="aic-note">오른쪽부터 한 자리씩 더하고, 2가 되면 왼쪽으로 올려요. 손으로 하는 덧셈과 같아요. 게이트를 이만큼만 이으면 되는 일이에요.</p>
    </div>
  )
}

export default function Bits() {
  return (
    <>
      <Analogy><b>등대의 불빛을 떠올려 보세요.</b> 켜고 끄는 것밖에 못 해도, 여러 개를 나란히 세우고 읽는 법을 약속하면 무슨 말이든 보낼 수 있어요. 컴퓨터는 그런 등대를 수백억 개 품고 있어요.</Analogy>
      <Block title="스위치 여덟 개로 숫자를 만들어 보세요" fig="bits/eight">
        <p>자리마다 값이 두 배씩 커져요. 켜진 자리의 값만 더하면 돼요. 여덟 개를 묶어 바이트라고 하고, 0부터 255까지 256가지를 적을 수 있어요.</p>
        <Eight />
      </Block>
      <Block title="글자에는 번호표가 있어요" fig="bits/any">
        <p>글자마다 번호를 하나씩 정해 두고, 그 번호를 스위치로 적어요. 온 세계가 함께 쓰는 번호표가 유니코드예요. 적은 쪽과 읽는 쪽의 약속이 다르면 글자가 깨져 보여요.</p>
        <Letters />
        <p>색은 빨강, 초록, 파랑의 세기를 숫자 셋으로, 소리는 1초에 수만 번 잰 높이로 적어요. 무엇이든 숫자로 바꾸기만 하면 같은 기계로 다룰 수 있어요.</p>
      </Block>
      <Block title="스위치를 이으면 규칙이 생겨요" fig="bits/gate">
        <p>스위치 몇 개를 이으면 두 입력을 견주어 답을 내는 문이 돼요. 논리 게이트라고 불러요. A와 B를 눌러 보세요. AND와 XOR 두 개면 1 더하기 1을 할 수 있어요.</p>
        <Gates />
      </Block>
      <Block title="게이트를 늘어놓으면 덧셈기가 돼요" fig="bits/up">
        <p>한 자리 덧셈을 줄지어 이으면 큰 수도 더할 수 있어요.</p>
        <Adder />
      </Block>
      <Deeper title="0.1 + 0.2가 0.3이 아닌 까닭" hint="프로그램으로 돈이나 치수를 다룬다면 알아 두면 좋아요.">
        <p>1을 3으로 나누면 0.333…으로 끝이 없듯이, 0.1은 2진수로 적으면 끝이 없어요. 컴퓨터는 정해진 자리에서 잘라 적으니 아주 작은 오차가 남아요.</p>
        <p>실제로 이 브라우저가 계산한 0.1 + 0.2는 <b>{0.1 + 0.2}</b>이에요. 그래서 돈은 원 단위 정수로 다루거나, 십진수 전용 방식을 써요.</p>
      </Deeper>
      <Deeper title="음수는 어떻게 적을까요" hint="면접에서 가끔 묻는 2의 보수 이야기예요.">
        <p>모든 자리를 뒤집고 1을 더하면 음수로 약속해요. 5가 00000101이면 -5는 11111011이에요. 둘을 더하면 여덟 자리가 모두 0이 되고 올림 하나만 밖으로 버려져요. 덕분에 덧셈기 하나로 뺄셈까지 할 수 있어요.</p>
      </Deeper>
      <Takeaways items={['비트는 0이나 1, 여덟 개를 묶으면 256가지를 말하는 바이트예요.', '글자, 색, 소리는 모두 약속한 번호로 바꿔 적어요. 약속이 다르면 깨져 보여요.', '스위치를 이으면 게이트, 게이트를 이으면 덧셈기, 더 이으면 CPU가 돼요.']} />
    </>
  )
}
