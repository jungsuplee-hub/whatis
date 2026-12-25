import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { lessonBy, type Track } from './meta'

/* 코스 전체 지도: 상자는 강의, 선은 오가는 것. 상황을 고르면 그 길만 차례로 켜진다 */
type Node = { id: string; x: number; y: number; w?: number; h?: number; t: string; s: string; go?: string; k: 'core' | 'part' | 'out'; d: string }
type Edge = { id: string; p: string; a: string; b: string }
type Case = { n: string; steps: { e?: string[]; n: string[]; t: string }[] }
type Map = { w: number; h: number; bands: { y: number; h: number; t: string }[]; nodes: Node[]; edges: Edge[]; cases: Case[] }

const W = 176, H = 78
const AI: Map = {
  w: 1160, h: 648,
  bands: [{ y: 10, h: 152, t: '만들 때' }, { y: 176, h: 290, t: '쓸 때' }, { y: 480, h: 158, t: '둘러싼 일' }],
  nodes: [
    { id: 'train', x: 70, y: 60, t: '모델 학습', s: '많이 읽고, 배우고, 채점받기', go: 'train', k: 'part', d: '책과 웹 문서로 다음 조각 맞히기를 되풀이하고, 대답하는 법을 배워요. 이때 정해진 가중치는 대화로 바뀌지 않아요.' },
    { id: 'tune', x: 330, y: 60, t: '추가 학습', s: '버릇을 고칠 때만', go: 'tune', k: 'part', d: '부탁을 고치고 자료를 붙여도 안 될 때, 좋은 보기로 모델을 조금 더 가르쳐요.' },
    { id: 'local', x: 850, y: 60, t: '내 컴퓨터의 모델', s: '밖으로 안 나가는 AI', go: 'local', k: 'part', d: '공개된 가중치를 줄여서 내 장비에 올려요. 자료가 밖으로 나가지 않아요.' },
    { id: 'user', x: 40, y: 300, w: 130, t: '사람', s: '질문과 확인', k: 'out', d: '질문하고, 허락하고, 마지막에 책임지는 사람이에요.' },
    { id: 'prompt', x: 220, y: 300, w: 160, t: '부탁', s: '빈칸을 줄인다', go: 'prompt', k: 'part', d: '상황, 할 일, 재료, 모양, 하지 말 것. 다섯 가지를 챙기면 AI가 짐작할 빈칸이 줄어요.' },
    { id: 'context', x: 430, y: 300, w: 160, t: '책상', s: '컨텍스트 창', go: 'context', k: 'part', d: '규칙, 지난 대화, 붙인 문서, 질문이 모두 여기 올라와요. 크기에 한계가 있어요.' },
    { id: 'model', x: 640, y: 278, w: 190, h: 122, t: '언어 모델', s: '다음 조각을 맞힌다', go: 'first', k: 'core', d: '책상 위의 글을 모두 읽고 다음 조각을 하나씩 골라 이어 붙여요. 눈길(어텐션)로 앞뒤를 살펴요.' },
    { id: 'safety', x: 900, y: 300, w: 160, t: '안전장치', s: '걸러내고 막는다', go: 'safety', k: 'part', d: '답이 근거에 있는지 견주고, 나가면 안 되는 것을 막고, 위험한 일은 사람에게 물어요.' },
    { id: 'embed', x: 220, y: 536, w: 160, t: '뜻의 지도', s: '임베딩', go: 'embed', k: 'part', d: '글을 좌표로 바꿔, 글자가 달라도 뜻이 비슷한 것을 찾아내요.' },
    { id: 'rag', x: 430, y: 536, w: 160, t: '자료 찾기', s: 'RAG', go: 'rag', k: 'part', d: '우리 문서에서 관련 있는 조각을 찾아 책상에 올려 줘요.' },
    { id: 'mcp', x: 640, y: 536, w: 190, t: '도구 콘센트', s: 'MCP', go: 'mcp', k: 'part', d: '메일, 달력, 데이터베이스를 같은 규격으로 꽂아요.' },
    { id: 'agent', x: 900, y: 536, w: 160, t: '에이전트', s: '돌며 일한다', go: 'agent', k: 'part', d: '생각하고, 도구를 쓰고, 결과를 보고, 다시 생각하는 고리예요.' },
  ],
  edges: [
    { id: 'learn', a: 'train', b: 'model', p: 'M158 138 V228 H700 V272' }, { id: 'more', a: 'tune', b: 'model', p: 'M506 99 H735 V272' }, { id: 'home', a: 'local', b: 'model', p: 'M850 99 H775 V272' },
    { id: 'ask', a: 'user', b: 'prompt', p: 'M170 339 H214' }, { id: 'put', a: 'prompt', b: 'context', p: 'M380 339 H424' }, { id: 'read', a: 'context', b: 'model', p: 'M590 339 H634' }, { id: 'ans', a: 'model', b: 'safety', p: 'M830 339 H894' },
    { id: 'back', a: 'safety', b: 'user', p: 'M950 378 V440 H105 V384' }, { id: 'coord', a: 'embed', b: 'rag', p: 'M380 575 H424' }, { id: 'find', a: 'rag', b: 'context', p: 'M510 536 V384' },
    { id: 'call', a: 'model', b: 'mcp', p: 'M715 400 V530' }, { id: 'result', a: 'mcp', b: 'model', p: 'M765 536 V406' }, { id: 'loop', a: 'agent', b: 'mcp', p: 'M900 575 H836' }, { id: 'check', a: 'agent', b: 'safety', p: 'M1010 536 V384' },
  ],
  cases: [
    { n: '그냥 물어본다', steps: [{ e: ['ask'], n: ['user', 'prompt'], t: '질문을 적어요. 상황과 원하는 모양을 함께 적으면 좋아요.' }, { e: ['put'], n: ['prompt', 'context'], t: '앱이 규칙과 지난 대화를 붙여 책상에 올려요.' }, { e: ['read'], n: ['context', 'model'], t: '모델이 책상 위의 글을 모두 읽고 다음 조각을 고르기 시작해요.' }, { e: ['ans'], n: ['model', 'safety'], t: '나온 답을 걸러요. 위험한 내용은 여기서 막혀요.' }, { e: ['back'], n: ['safety', 'user'], t: '답이 돌아와요. 숫자와 출처는 사람이 확인해요.' }] },
    { n: '회사 규정을 묻는다', steps: [{ e: ['ask'], n: ['user', 'prompt'], t: '경조 휴가가 며칠이냐고 물어요.' }, { e: ['coord'], n: ['embed', 'rag'], t: '질문을 좌표로 바꿔 뜻이 가까운 규정 조각을 찾아요.' }, { e: ['find'], n: ['rag', 'context'], t: '찾은 조각 몇 개를 책상에 올려요.' }, { e: ['read'], n: ['context', 'model'], t: '모델이 그 조각을 읽고 답해요. 외운 것이 아니라 보고 말해요.' }, { e: ['ans', 'back'], n: ['model', 'safety', 'user'], t: '답의 숫자가 근거에 있는지 견준 뒤 출처와 함께 보여 줘요.' }] },
    { n: '회의를 잡아 달라고 한다', steps: [{ e: ['ask', 'put', 'read'], n: ['user', 'prompt', 'context', 'model'], t: '내일 오후에 세 명 회의를 잡아 달라고 해요.' }, { e: ['call'], n: ['model', 'mcp'], t: '모델이 달력 도구를 써 달라고 적어 내요.' }, { e: ['result'], n: ['mcp', 'model'], t: '4시에 모두 비었다는 결과가 돌아와요.' }, { e: ['loop'], n: ['agent', 'mcp', 'model'], t: '회의실도 찾아야 하니 한 바퀴 더 돌아요.' }, { e: ['check'], n: ['agent', 'safety', 'user'], t: '초대를 보내기 전에 사람에게 허락을 받아요.' }] },
    { n: '우리 말투로 답하게 한다', steps: [{ e: ['ask'], n: ['user', 'prompt'], t: '먼저 부탁에 좋은 보기 두세 개를 붙여 봐요. 대부분은 여기서 끝나요.' }, { e: ['more'], n: ['tune', 'model'], t: '그래도 들쭉날쭉하면 좋은 보기 수백 개로 추가 학습을 해요.' }, { n: ['model'], t: '고치기 전과 후를 같은 시험지로 견줘요. 다른 일을 못하게 되지 않았는지도 봐요.' }] },
    { n: '밖으로 못 내보낸다', steps: [{ e: ['home'], n: ['local', 'model'], t: '공개 모델을 줄여서 내 컴퓨터에 올려요. 메모리에 들어가는지 먼저 셈해요.' }, { e: ['find', 'read'], n: ['rag', 'context', 'model'], t: '문서 찾기도 모두 안에서 해요. 인터넷이 끊겨도 돼요.' }, { e: ['ans', 'back'], n: ['model', 'safety', 'user'], t: '작은 모델이라 더 자주 틀릴 수 있으니 꼭 확인해요.' }] },
  ],
}

const PC: Map = {
  w: 1160, h: 760,
  bands: [{ y: 10, h: 250, t: '컴퓨터 한 대의 속' }, { y: 280, h: 200, t: '운영체제와 저장' }, { y: 500, h: 250, t: '여러 대의 서비스' }],
  nodes: [
    { id: 'bits', x: 40, y: 104, w: 150, t: '0과 1', s: '모든 것의 바닥', go: 'bits', k: 'part', d: '숫자도 글자도 사진도 스위치의 켜짐과 꺼짐으로 적어요. 스위치를 이으면 계산도 돼요.' },
    { id: 'cpu', x: 270, y: 82, w: 190, h: 122, t: 'CPU', s: '가져오고, 풀고, 하고, 적는다', go: 'cpu', k: 'core', d: '명령을 하나씩 꺼내 네 박자로 처리해요. 컴퓨터가 하는 모든 일이 이 되풀이예요.' },
    { id: 'speed', x: 277, y: 24, w: 176, h: 44, t: '파이프라인, 여러 코어', s: '', go: 'speed', k: 'part', d: '박자를 겹치고, 동시에 하고, 여럿이 나눠서 빨라져요.' },
    { id: 'cache', x: 540, y: 104, w: 150, t: '캐시', s: '바로 옆 책장', go: 'cache', k: 'part', d: '곧 또 쓸 것을 CPU 가까이 둬요. 여기 있으면 백 배 빨라요.' },
    { id: 'ram', x: 770, y: 104, w: 150, t: '메모리', s: '작업대', go: 'cache', k: 'part', d: '지금 쓰는 명령과 데이터를 펼쳐 둔 곳이에요. 전원을 끄면 지워져요.' },
    { id: 'gpu', x: 980, y: 104, w: 150, t: 'GPU, NPU', s: '단순한 일꾼 수천', go: 'gpu', k: 'part', d: '똑같은 계산이 산더미일 때 한꺼번에 처리해요. 화면과 AI가 그래요.' },
    { id: 'process', x: 40, y: 340, w: 180, t: '프로세스', s: '차례를 정한다', go: 'process', k: 'part', d: '운영체제가 프로그램을 줄 세워 몇 밀리초마다 번갈아 CPU를 줘요.' },
    { id: 'sync', x: 270, y: 340, w: 190, t: '동기화', s: '부딪히지 않게', go: 'sync', k: 'part', d: '여럿이 같은 값을 만질 때 한 번에 하나만 들어가게 잠가요.' },
    { id: 'vmem', x: 540, y: 340, w: 180, t: '가상 메모리', s: '주소를 통역한다', go: 'vmem', k: 'part', d: '프로그램마다 자기만의 주소를 주고, 실제 자리로 바꿔 줘요.' },
    { id: 'io', x: 800, y: 340, w: 150, t: '디스크', s: '꺼도 남는 창고', go: 'io', k: 'part', d: '프로그램과 자료가 잠들어 있는 곳이에요. 느려서 덜 움직이는 꾀가 필요해요.' },
    { id: 'storage', x: 985, y: 340, w: 145, t: '스토리지', s: 'NAS와 SAN', go: 'storage', k: 'part', d: '서버에서 떼어 내 여럿이 나눠 쓰는 저장장치예요.' },
    { id: 'user', x: 40, y: 590, w: 130, t: '사람들', s: '앱과 웹', k: 'out', d: '전 세계에서 들어오는 요청이에요.' },
    { id: 'service', x: 250, y: 590, w: 180, t: '클라우드', s: '필요한 만큼 빌린다', go: 'service', k: 'part', d: '서버를 사지 않고 쓴 만큼 내요. 무엇까지 빌리느냐에 따라 내가 맡을 일이 달라져요.' },
    { id: 'ha', x: 510, y: 590, w: 190, t: '고장 대비', s: '이어받고, 되살린다', go: 'ha', k: 'part', d: '한 대가 멈추면 다른 대가 이어받고, 건물이 멈추면 먼 곳에서 다시 열어요.' },
    { id: 'virt', x: 790, y: 590, w: 190, t: '가상 머신, 컨테이너', s: '한 대를 나눠 쓴다', go: 'virt', k: 'part', d: '서버 한 대를 여러 대처럼 나눠, 서로 섞이지 않게 돌려요.' },
  ],
  edges: [
    { id: 'b', a: 'bits', b: 'cpu', p: 'M190 143 H264' }, { id: 'cc', a: 'cache', b: 'cpu', p: 'M540 130 H466' }, { id: 'wc', a: 'cpu', b: 'cache', p: 'M460 158 H534' }, { id: 'rc', a: 'ram', b: 'cache', p: 'M770 130 H696' }, { id: 'cr', a: 'cache', b: 'ram', p: 'M690 158 H764' }, { id: 'rg', a: 'ram', b: 'gpu', p: 'M920 143 H974' },
    { id: 'load', a: 'io', b: 'ram', p: 'M875 340 V188' }, { id: 'map', a: 'vmem', b: 'ram', p: 'M690 340 V270 H810 V188' }, { id: 'swap', a: 'vmem', b: 'io', p: 'M720 379 H794' }, { id: 'run', a: 'process', b: 'cpu', p: 'M130 340 V236 H320 V210' }, { id: 'lock', a: 'sync', b: 'process', p: 'M270 379 H226' }, { id: 'share', a: 'io', b: 'storage', p: 'M950 379 H979' },
    { id: 'req', a: 'user', b: 'service', p: 'M170 629 H244' }, { id: 'spread', a: 'service', b: 'ha', p: 'M430 629 H504' }, { id: 'host', a: 'ha', b: 'virt', p: 'M700 629 H784' }, { id: 'vm', a: 'virt', b: 'process', p: 'M885 590 V480 H130 V424' }, { id: 'keep', a: 'virt', b: 'storage', p: 'M940 590 V500 H1057 V424' }, { id: 'copy', a: 'ha', b: 'storage', p: 'M605 668 V724 H1105 V424' },
  ],
  cases: [
    { n: '아이콘을 두 번 누른다', steps: [{ e: ['load'], n: ['io', 'ram'], t: '디스크에 잠들어 있던 프로그램을 메모리로 올려요. 여기서 가장 오래 기다려요.' }, { e: ['map'], n: ['vmem', 'ram'], t: '프로그램에게 자기만의 주소를 주고, 실제 자리와 잇는 표를 만들어요.' }, { e: ['run'], n: ['process', 'cpu'], t: '줄을 서서 차례를 기다려요. 차례가 오면 CPU를 받아요.' }, { e: ['rc', 'cc'], n: ['ram', 'cache', 'cpu'], t: '명령을 캐시를 거쳐 가져와 네 박자로 처리해요.' }, { e: ['rg'], n: ['ram', 'gpu'], t: 'GPU가 화면의 점을 한꺼번에 계산해 창을 그려요.' }] },
    { n: '파일을 저장한다', steps: [{ e: ['wc', 'cr'], n: ['cpu', 'cache', 'ram'], t: '고친 내용은 먼저 메모리에 있어요. 지금 전원이 나가면 사라져요.' }, { e: ['swap'], n: ['ram', 'io'], t: '저장을 누르면 디스크로 옮겨요. 옮기는 일은 DMA가 하고 CPU는 다른 일을 해요.' }, { e: ['share'], n: ['io', 'storage'], t: '회사 폴더라면 네트워크 너머 스토리지에 남아요. 디스크 하나가 고장 나도 되살려요.' }] },
    { n: '갑자기 느려졌다', steps: [{ n: ['process'], t: '먼저 CPU를 많이 쓰는 프로세스가 있는지 봐요.' }, { n: ['ram', 'vmem'], t: 'CPU는 한가한데 느리다면 메모리가 꽉 찼는지 봐요.' }, { e: ['swap'], n: ['vmem', 'io'], t: '메모리가 모자라 디스크와 짐을 주고받느라 바쁜 상태, 스래싱일 수 있어요.' }, { e: ['lock'], n: ['sync', 'process'], t: '둘 다 한가하다면 서로를 기다리며 멈춘 교착상태를 의심해요.' }] },
    { n: '서버 한 대가 죽었다', steps: [{ e: ['req', 'spread'], n: ['user', 'service', 'ha'], t: '손님은 계속 들어와요. 부하 분산기가 대답 없는 서버를 알아채요.' }, { e: ['host'], n: ['ha', 'virt'], t: '다른 서버에 같은 컨테이너를 새로 띄워요. 몇 초면 돼요.' }, { e: ['keep'], n: ['virt', 'storage'], t: '자료는 서버가 아니라 스토리지에 있어서 그대로 이어 써요.' }, { e: ['copy'], n: ['ha', 'storage'], t: '건물이 통째로 멈출 때를 대비해 먼 곳에도 복제해 둬요.' }] },
    { n: 'AI에게 묻는다', steps: [{ e: ['req'], n: ['user', 'service'], t: '질문이 클라우드의 AI 서버로 가요.' }, { e: ['load'], n: ['io', 'ram'], t: '모델의 가중치 수십 GB는 미리 메모리에 올라와 있어요.' }, { e: ['rg'], n: ['ram', 'gpu'], t: 'GPU가 조각 하나마다 가중치를 훑어요. 꺼내는 속도가 곧 답하는 속도예요.' }] },
  ],
}

export default function CourseMap({ track, go }: { track: Track; go: (id?: string) => void }) {
  const M = track === 'general' ? AI : PC
  const [ci, setCi] = useState(-1)
  const [si, setSi] = useState(0)
  const [auto, setAuto] = useState(false)
  const [sel, setSel] = useState<string | null>(null)
  const c = ci >= 0 ? M.cases[ci] : undefined
  const st = c?.steps[si]
  useEffect(() => {
    if (!auto || !c) return
    if (si >= c.steps.length - 1) { setAuto(false); return }
    const t = window.setTimeout(() => setSi(si + 1), 3800)
    return () => window.clearTimeout(t)
  }, [auto, c, si])
  const box = useRef<HTMLDivElement>(null)
  /* 좁은 화면에서는 지금 켜진 상자가 보이도록 지도를 옮긴다 */
  useEffect(() => {
    const b = box.current
    if (!b || !st || b.scrollWidth <= b.clientWidth) return
    const N = M.nodes.filter(n => st.n.includes(n.id))
    const mid = (Math.min(...N.map(n => n.x)) + Math.max(...N.map(n => n.x + (n.w ?? W)))) / 2 / M.w * b.scrollWidth
    b.scrollTo({ left: mid - b.clientWidth / 2, behavior: 'smooth' })
  }, [st, M])
  const on = new Set(st?.n)
  const hot = new Set(st?.e)
  const past = new Set(c?.steps.slice(0, si).flatMap(x => x.e ?? []))
  const node = M.nodes.find(n => n.id === sel)
  const pick = (i: number) => { setSel(null); setCi(i); setSi(0); setAuto(i >= 0) }
  return (
    <div className="lx-map">
      <div className="cases" role="group" aria-label="상황을 따라가기">
        {M.cases.map((x, i) => <button key={x.n} type="button" aria-pressed={i === ci} onClick={() => pick(i === ci ? -1 : i)}>{x.n}</button>)}
      </div>
      <div className="scroll" ref={box} tabIndex={0} role="group" aria-label="지도. 좌우로 밀어 볼 수 있어요">
        <svg viewBox={`0 0 ${M.w} ${M.h}`} className={c ? 'focus' : ''} role="img" aria-label="강의와 강의 사이에 오가는 것을 그린 지도">
          <defs>
            <marker id={track + '-a'} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" className="mk" /></marker>
            <marker id={track + '-h'} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" className="mkh" /></marker>
          </defs>
          {M.bands.map(b => <g key={b.t}><rect x="4" y={b.y} width={M.w - 8} height={b.h} rx="14" className="band" /><text x="20" y={b.y + 24} className="bt">{b.t}</text></g>)}
          {M.edges.map(e => <g key={e.id} className={'ed' + (hot.has(e.id) ? ' hot' : past.has(e.id) ? ' past' : '')}><path d={e.p} markerEnd={`url(#${track}-${hot.has(e.id) ? 'h' : 'a'})`} />{hot.has(e.id) && <circle r="7" className="dot"><animateMotion dur="1.5s" repeatCount="indefinite" path={e.p} /></circle>}</g>)}
          {M.nodes.map(n => {
            const w = n.w ?? W, h = n.h ?? H
            return (
              <g key={n.id} className={'nd ' + n.k + (on.has(n.id) ? ' on' : '') + (sel === n.id ? ' sel' : '')} role="button" tabIndex={0} aria-label={n.t + (n.s ? ', ' + n.s : '')} onClick={() => { setAuto(false); setCi(-1); setSel(n.id) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setCi(-1); setSel(n.id) } }}>
                <rect x={n.x} y={n.y} width={w} height={h} rx="10" />
                <text x={n.x + w / 2} y={n.y + h / 2 + (n.s ? -5 : 6)} className="t">{n.t}</text>
                {n.s && <text x={n.x + w / 2} y={n.y + h / 2 + 18} className="s">{n.s}</text>}
              </g>
            )
          })}
        </svg>
      </div>
      <div className="panel" aria-live="polite">
        {st && c ? (
          <>
            <b className="no">{si + 1}</b>
            <p><strong>{c.n}</strong>{st.t}</p>
            <div className="ctl">
              <button type="button" disabled={si === 0} onClick={() => { setAuto(false); setSi(si - 1) }}>이전</button>
              <button type="button" disabled={si === c.steps.length - 1} onClick={() => { setAuto(false); setSi(si + 1) }}>다음</button>
              <button type="button" onClick={() => pick(-1)}>닫기</button>
            </div>
          </>
        ) : node ? (
          <>
            <p><strong>{node.t}</strong>{node.d}</p>
            {node.go && <div className="ctl"><button type="button" className="go" onClick={() => go(node.go)}>{lessonBy(track, node.go)?.name} 강의 <ArrowRight size={16} /></button></div>}
          </>
        ) : <p className="hint">위의 상황을 고르면 길이 차례로 켜져요. 상자를 누르면 하는 일과 강의가 나와요.</p>}
      </div>
    </div>
  )
}
