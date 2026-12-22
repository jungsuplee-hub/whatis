const sceneImages = import.meta.glob<string>("./motor-scenes/*.webp", { eager:true, import:"default", query:"?url" })
import { scenes } from './dm-story'
import { flow, focus } from './dm-flow'
import { useState, useRef, useEffect } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { productInfo } from './dm-product-info'
import './ops-sw-dm-map.css'

const easy='https://www.siemens.com/en-us/products/tecnomatix/offerings/teamcenter-easy-plan/faq/'
const planning='https://www.siemens.com/en-us/products/tecnomatix/manufacturing-process-planning/'
const plant='https://www.siemens.com/en-us/products/tecnomatix/plant-simulation-software/'
const layout='https://blogs.sw.siemens.com/tecnomatix/nx-line-designer-and-tecnomatix-plant-simulation-unmanaged/'
const aps='https://resources.sw.siemens.com/en-US/case-study-sim-tec/'
const op='https://www.siemens.com/en-us/products/opcenter/'
const nx='https://www.siemens.com/en-us/products/nx-manufacturing/'
const valor='https://resources.sw.siemens.com/ko-KR/fact-sheet-valor-process-preparation-complete-engineering-solution-for-pcb-assembly-test/'
const tc='https://www.siemens.com/en-us/products/teamcenter/solutions/manufacturing-process-planning-data-management/'
const arch='https://www.siemens.com/en-us/content/architecture-hub/op-center/'
const mom='https://www.siemens.com/ko-kr/products/opcenter/connect/mom/'
const electronics='https://www.siemens.com/en-us/products/opcenter/connect/electronics/'
const nodes=[
 {id:'erp',x:24,y:550,w:205,name:'ERP / SAP',sub:'오더 · 자재 · 생산실적',kind:'base',desc:'생산 오더와 자재 정보를 MES에 전달하고 생산 실적을 받습니다.',url:arch},
 {id:'connect',x:290,y:550,w:220,name:'Opcenter Connect MOM',sub:'메시지 변환 · 라우팅',kind:'ops',desc:'서로 다른 시스템 간에 메시지 형식을 변환하고 지정된 대상으로 전달합니다.',url:mom},
 {id:'third',x:580,y:550,w:220,name:'타사 WMS / QMS / MES',sub:'재고 · 품질 · 실적',kind:'base',desc:'창고 재고, 품질 검사 결과, 생산 실적을 관리하고 다른 시스템과 공유합니다.',url:mom},
 {id:'gateway',x:870,y:550,w:220,name:'Automation Gateway',sub:'Execution Foundation · OPC UA',kind:'ops',desc:'Opcenter Execution Foundation에서 작업에 필요한 설비 측정값을 수집합니다.',url:arch},
 {id:'edge',x:290,y:720,w:220,name:'Industrial Edge / WinCC',sub:'현장 데이터 · 이벤트',kind:'sim',desc:'생산 현장에서 설비 상태와 이벤트를 수집하고 처리합니다.',url:arch},
 {id:'plc',x:870,y:720,w:220,name:'PLC / 센서 / 검사기',sub:'OPC UA · 설비별 프로토콜',kind:'base',desc:'설비의 작동 상태와 공정 측정값, 검사 결과를 제공합니다.',url:arch},
 {id:'ce',x:580,y:720,w:220,name:'Opcenter Connect Electronics',sub:'전자 제조 설비 데이터',kind:'ops',desc:'전자 제조 설비마다 다른 데이터 형식을 통일해 제조 시스템에 전달합니다.',url:electronics},
 {id:'smt',x:580,y:870,w:220,name:'SMT / SPI / AOI / ICT',sub:'조립 · 검사 설비',kind:'base',desc:'인쇄회로기판(PCB)에 부품을 장착하거나 조립 상태와 전기적 특성을 검사합니다.',url:electronics},

 {id:'mfg',x:290,y:10,w:220,name:'Teamcenter Manufacturing',sub:'제조 데이터 · 공정 계획 관리',kind:'plan',desc:'제품 설계 정보를 바탕으로 제조 자재명세서(MBOM), 공정 순서(BOP), 작업지침을 관리합니다.',url:tc,detail:'tc-mfg'},
 {id:'plm',x:24,y:70,w:205,name:'Teamcenter PLM',sub:'EBOM · 리비전 · 변경',kind:'base',desc:'제품의 설계 자재명세서(EBOM), 버전, 변경 이력을 관리합니다.',url:tc},
 {id:'easy',x:290,y:70,w:220,name:'Teamcenter Easy Plan',sub:'MBOM · BOP · 작업지침',kind:'plan',desc:'웹에서 제조에 필요한 부품을 공정별로 배정하고 작업지침을 작성합니다.',url:easy,detail:'tc-mfg'},
 {id:'alp',x:24,y:240,w:205,name:'Assembly Line Planner X',sub:'3D 조립라인 계획',kind:'plan',desc:'3D 조립라인에서 공정별 작업 순서와 필요한 자원을 계획합니다.',url:planning},
 {id:'line',x:290,y:240,w:220,name:'NX Line Designer',sub:'공장 · 라인 레이아웃',kind:'plan',desc:'공장 안에 생산라인과 설비를 어떻게 배치할지 설계합니다.',url:layout},
 {id:'process',x:580,y:70,w:220,name:'Process Simulate',sub:'로봇 · 조립 · 간섭 검증',kind:'sim',desc:'3D 환경에서 작업자와 로봇의 조립 동작을 검증하고 충돌 여부를 확인합니다.',url:'https://www.siemens.com/en-us/products/tecnomatix/process-simulate-software/',detail:'process'},
 {id:'plant',x:580,y:240,w:220,name:'Plant Simulation',sub:'흐름 · 병목 · 처리량',kind:'sim',desc:'생산과 물류 흐름을 시뮬레이션해 병목 구간을 찾고 생산량을 예측합니다.',url:plant,detail:'plant'},
 {id:'mes',x:870,y:70,w:220,name:'Opcenter MES',sub:'작업 실행 · 실적 · 추적',kind:'ops',desc:'현장의 작업 진행 상황과 생산 실적을 기록하고 사용한 자재의 이력을 추적합니다.',url:op,detail:'mes'},
 {id:'aps',x:870,y:240,w:220,name:'Opcenter APS',sub:'생산계획 · 상세 일정',kind:'ops',desc:'주문 납기와 가용 자원을 고려해 생산 순서와 작업 일정을 정합니다.',url:aps,detail:'aps'},
 {id:'cad',x:24,y:410,w:205,name:'NX CAD',sub:'부품 형상',kind:'base',desc:'부품의 모양과 치수를 3D 모델로 설계합니다.',url:nx},
 {id:'cam',x:290,y:410,w:220,name:'NX CAM',sub:'공구 경로 · NC 프로그램',kind:'prep',desc:'부품 형상에 맞춰 공구 경로를 설계하고 가공용 NC 프로그램을 생성합니다.',url:nx,detail:'cam'},
 {id:'eda',x:580,y:410,w:220,name:'EDA',sub:'PCB 설계 정보',kind:'base',desc:'인쇄회로기판(PCB)을 설계하고 조립과 검사에 필요한 설계 데이터를 제공합니다.',url:valor},
 {id:'valor',x:870,y:410,w:220,name:'Valor Process Preparation',sub:'PCB 조립 · 검사 준비',kind:'prep',desc:'인쇄회로기판(PCB) 설계 데이터를 바탕으로 조립과 검사에 필요한 제조 데이터를 준비합니다.',url:valor},
]
const edges=[
 {a:'erp',b:'connect',d:'M229 588 H290',label:'SAP RFC',lx:260,ly:577,both:true,desc:'Connect MOM이 RFC 클라이언트로 SAP 데이터를 조회하거나 추적 정보를 SAP에 보냅니다.',source:'Connect MOM User Guide 2604.0001 · 152쪽'},
 {a:'third',b:'connect',d:'M580 588 H510',label:'업무 데이터',lx:545,ly:577,both:true,desc:'창고 재고와 품질 검사 결과를 메시지로 주고받는 예입니다.',source:''},
 {a:'connect',b:'mes',d:'M510 550 V525 H1130 V108 H1090',label:'작업·실적',lx:805,ly:515,both:true,desc:'작업지시를 현장에 전달하고 생산 실적을 회신하는 예입니다. MES별 메시지 매핑이 필요합니다.',source:''},
 {a:'edge',b:'connect',d:'M400 720 V626',label:'현장 이벤트',lx:460,ly:675,desc:'현장 이벤트를 메시지로 변환해 전달하는 예입니다.',source:''},
 {a:'plc',b:'gateway',d:'M980 720 V626',label:'측정값',lx:1020,ly:675,desc:'설비의 측정값을 작업 기록에 연결하는 예입니다.',source:''},
 {a:'gateway',b:'mes',d:'M1090 588 H1160 V126 H1090',label:'설비 데이터',lx:1020,ly:540,desc:'Execution Foundation 구성에서 수집한 값을 생산 작업과 연결하는 예입니다.',source:''},
 {a:'smt',b:'ce',d:'M690 870 V796',label:'ASM DEK',lx:755,ly:837,desc:'ASM DEK 장비와 통신하려면 Connect Electronics에서 장비와 인터페이스 박스를 설정합니다.',source:'Connect Electronics · ASM DEK Driver Configuration 2607 · 13쪽'},
 {a:'ce',b:'mes',d:'M800 758 H835 V660 H1145 V146 H1090',label:'조립·검사 결과',lx:900,ly:650,desc:'조립과 검사 결과를 MES의 생산 이력에 반영하는 예입니다.',source:''},
 {a:'plc',b:'edge',d:'M870 780 H850 V820 H400 V796',label:'상태·측정값',lx:625,ly:810,desc:'설비 상태와 측정값을 현장에서 수집하는 예입니다.',source:''},

 {a:'plm',b:'mfg',d:'M126 70 V-72 H290',label:'제품 구조',lx:205,ly:-82,desc:'Manufacturing Process Planner에서 설계 BOM과 제조 BOM을 열어 공정 계획과 함께 검토합니다.',source:'Manufacturing Process Planning 2606 · 31쪽'},
 {a:'mfg',b:'easy',d:'M400 -34 V70',label:'Study 관리',lx:463,ly:5,desc:'제조 공정 계획과 Easy Plan에서 검토 단위인 Study의 상태와 분류를 지정할 수 있습니다.',source:'Easy Plan Usage 2606 · 15쪽'},
 {a:'plm',b:'alp',d:'M126 146 V240',label:'제품 구조',lx:126,ly:195,desc:'제품의 부품 구성을 바탕으로 조립 작업과 필요한 자원을 계획하는 예입니다.',source:''},
 {a:'easy',b:'process',d:'M510 108 H580',label:'Study',lx:545,ly:97,desc:'작업대의 공정·부품·자원을 Study로 묶고 Process Simulate에서 검증 범위를 구체화합니다.',source:'Easy Plan Usage 2606 · 418쪽'},
 {a:'plm',b:'plant',d:'M229 130 H258 V186 H690 V240',label:'Study 가져오기',lx:470,ly:176,desc:'Plant Simulation의 Study Manager에서 Teamcenter의 Study를 가져옵니다. Teamcenter Manufacturing Access 확장과 Active Workspace 설정이 필요합니다.',source:'Plant Simulation Help 2606 · 10585쪽'},
 {a:'line',b:'plant',d:'M510 278 H580',label:'배치도',lx:545,ly:267,desc:'설비 위치와 이동 거리를 생산 흐름 모델에 반영하는 예입니다.',source:''},
 {a:'process',b:'plant',d:'M735 146 V240',label:'공정 시간',lx:779,ly:199,desc:'검증한 작업 시간을 생산 흐름 모델의 입력값으로 활용하는 예입니다.',source:''},
 {a:'plant',b:'aps',d:'M800 278 H870',label:'생산 능력',lx:835,ly:267,both:true,desc:'생산계획을 시뮬레이션하고 예상 처리량을 일정 조정에 활용하는 예입니다.',source:''},
 {a:'mfg',b:'mes',d:'M510 -72 H980 V70',label:'제조 기준',lx:745,ly:-82,desc:'승인된 제조 BOM, 공정 순서와 작업지침을 현장 작업의 기준으로 사용하는 예입니다.',source:''},
 {a:'aps',b:'mes',d:'M980 240 V146',label:'일정·실적',lx:1027,ly:195,both:true,desc:'작업 일정을 현장에 전달하고 생산 실적을 반영해 다음 일정을 조정하는 예입니다.',source:''},
 {a:'cad',b:'cam',d:'M229 448 H290',label:'형상',lx:260,ly:437,desc:'설계한 부품 형상을 기준으로 공구 경로를 작성하는 예입니다.',source:''},
 {a:'eda',b:'valor',d:'M800 448 H870',label:'설계 데이터',lx:835,ly:437,desc:'Process Preparation의 CAD Import로 여러 EDA 시스템에서 작성한 기판 설계를 가져옵니다.',source:'Process Preparation Import Formats 2410 · 9쪽'},
]
const name=(id:string)=>nodes.find(n=>n.id===id)?.name
const driveFile = (id:string) => 'https://drive.google.com/file/d/' + id

type Edge = typeof edges[number]
const edgeName=(e:Edge)=>name(e.a)+(e.both?' ↔ ':' → ')+name(e.b)
function Exchange({edge:e}:{edge:Edge}){
 const [forward,use,reverse]=flow[e.a+'-'+e.b]
 return <div className="dm-exchange">
  <small>{e.source?'매뉴얼 확인 · '+e.source:'업무 예시 · 실제 연동 항목은 구축 환경에 따라 달라집니다.'}</small>
  <b>{name(e.a)} → {name(e.b)}</b><p>{forward}</p>
  {reverse && <><b>{name(e.b)} → {name(e.a)}</b><p>{reverse}</p></>}
  <b>업무에서 어떻게 쓰나요?</b><p>{use}</p>
 </div>
}

function ProductInfo({id,description,links}:{id:string;description:string;links:Edge[]}) {
 const {example,screen,help}=productInfo[id]
 return <>
  {screen && <figure className="dm-screen">
   <iframe title={screen.title} src={driveFile(screen.image)+'/preview'} referrerPolicy="no-referrer" />
   <figcaption><strong>실제 화면 캡처 · {screen.title}</strong>{screen.caption}</figcaption>
  </figure>}
  <p id="dm-dialog-desc">{description}</p>
  {focus[id] && <div className="dm-usecase"><b>주요 기능</b><p>{focus[id][0]}</p><small>{focus[id][1]}</small></div>}
  <div className="dm-usecase"><b>업무 예시</b><p>{example}</p></div>
  {links.length>0 && <div className="dm-links"><b>주고받는 정보</b>{links.map(e=><details key={e.a+e.b}><summary>{edgeName(e)}</summary><Exchange edge={e}/></details>)}</div>}
  {help && <a className="os-ref" href={driveFile(help)+'/view'} target="_blank" rel="noreferrer">NX 2512 도움말 · Drive ↗</a>}
 </>
}

export default function OpsSWDMMap(){
 const [selected,setSelected]=useState('mfg')
 const dialog=useRef<HTMLDialogElement>(null)
 const [edge,setEdge]=useState<Edge|null>(null)
 const [opened,setOpened]=useState(false)
 useEffect(()=>{if(opened&&!dialog.current?.open){dialog.current?.showModal();dialog.current?.scrollTo(0,0)}},[opened])
 const selectProduct=(id:string)=>{setEdge(null);setSelected(id);setOpened(true)}
 const openEdge=(e:Edge)=>{setEdge(e);setOpened(true)}
 const [mode,setMode]=useState<'all'|'official'>('all')
 const book=useRef<HTMLDialogElement>(null)
 const pages=useRef<HTMLDivElement>(null)
 const [reading,setReading]=useState(false)
 const [chapter,setChapter]=useState(0)
 const [wide,setWide]=useState(false)
 const spot=reading?scenes[chapter][0]:selected
 const target=nodes.find(n=>n.id===spot)!
 const viewport=useRef<HTMLDivElement>(null)
 const [ratio,setRatio]=useState(1)
 useEffect(()=>{
  const el=viewport.current
  if(!reading||!el)return
  const observer=new ResizeObserver(()=>setRatio(el.clientWidth*1090/1220/el.clientHeight))
  observer.observe(el)
  return ()=>observer.disconnect()
 },[reading])
 const scale=wide?Math.min(1,1/ratio):ratio>1.2?2.35:1.85
 const pan=(center:number)=>Math.min(0,Math.max(1-scale,.5-center*scale))*100
 const panX=pan((target.x+24+target.w/2)/1220)
 const y=(target.y+(spot==='mfg'?0:120)+38)/1090
 const panY=wide?0:Math.min(0,Math.max(1-scale*ratio,.5-y*scale*ratio))*100
 const jump=(i:number)=>{
  const el=pages.current
  if(el && el.children[i]){el.scrollTop=(el.children[i] as HTMLElement).offsetTop;setChapter(i)}
 }
 const track=()=>{
  const el=pages.current
  if(!el)return
  let i=0
  while(i+1<el.children.length && (el.children[i+1] as HTMLElement).offsetTop<=el.scrollTop+Math.min(140,el.clientHeight*.28))i++
  setChapter(i)
 }
 useEffect(()=>{if(reading){book.current?.showModal();pages.current?.focus()}},[reading])
 const visible=edges.filter(e=>reading||mode==='all'||Boolean(e.source))
 const node=nodes.find(n=>n.id===selected)!
 const related=visible.filter(e=>e.a===selected||e.b===selected)
 const neighbours=new Set(visible.filter(e=>e.a===spot||e.b===spot).flatMap(e=>[e.a,e.b]))
 const diagram=(
  <div ref={viewport} className="dm-map-scroll" tabIndex={0} aria-label="DM 관계도, 화면 너비에 자동 맞춤">
   <div className="dm-map-canvas" style={reading?{width:scale*100+"%",left:panX+"%",top:panY+"%"}:undefined}>
    <svg className="dm-map-lines" viewBox="-24 0 1220 1090" aria-label="제품 간 전달 정보">
     <defs><marker id="dm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="context-stroke"/></marker></defs>
     <g transform="translate(0 120)">
     <rect x="10" y="50" width="514" height="284" rx="12" fill="#e9f3f4"/><rect x="563" y="50" width="254" height="284" rx="12" fill="#edf0fb"/><rect x="853" y="50" width="254" height="284" rx="12" fill="#e8f5ed"/>
     <text x="24" y="64" className="dm-zone">제조 기준 · 라인 계획</text><text x="580" y="64" className="dm-zone">가상 검증 · 시뮬레이션</text><text x="870" y="64" className="dm-zone">생산 운영</text>
     <rect x="10" y="380" width="1097" height="126" rx="12" fill="#f5f2ea"/><text x="24" y="401" className="dm-zone">제조 준비 · 부품 가공과 전자 조립</text>
     <rect x="10" y="535" width="1097" height="110" rx="12" fill="#e8f5ed"/><text x="24" y="547" className="dm-zone">IT / MES 통합</text><rect x="10" y="690" width="1097" height="270" rx="12" fill="#edf0fb"/><text x="24" y="708" className="dm-zone">OT / 설비 연결</text>
     {visible.map(e=>{const active=e.a===spot||e.b===spot;return <g key={e.a+e.b} role="button" tabIndex={0} aria-label={edgeName(e)} onClick={()=>openEdge(e)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openEdge(e)}}} className={'dm-edge '+(active?'active':'')+(e.source?'':' concept')}><path className="dm-hit" d={e.d}/><path d={e.d} markerEnd="url(#dm-arrow)" markerStart={e.both?'url(#dm-arrow)':undefined}/><text x={e.lx} y={e.ly} textAnchor="middle">{e.label}</text></g>})}
     </g>
    </svg>
    {nodes.map(n=><button type="button" key={n.id} onClick={()=>selectProduct(n.id)} aria-pressed={spot===n.id} className={'dm-map-node '+n.kind+(spot===n.id?' active':neighbours.has(n.id)?' linked':'')} style={{left:((n.x+24)/1220*100)+'%',top:((n.id==='mfg'?n.y:n.y+120)/1090*100)+'%',width:(n.w/1220*100)+'%'}}><b>{n.name}</b><span>{n.sub}</span></button>)}
   </div>
  </div>
 )
 return <section className="os-panel dm-map" aria-labelledby="dm-map-title">
  <div className="dm-map-head"><div><small>DIGITAL MANUFACTURING · PRODUCT RELATIONSHIP</small><h3 id="dm-map-title">DM 제품 간 관계도</h3><p>제조 기준 · 라인 설계 · 가상 검증 · 제조 준비 · 생산 운영의 관계를 한눈에 확인합니다.</p></div><div className="os-chips"><button type="button" className={mode==='all'?'selected':''} aria-pressed={mode==='all'} onClick={()=>setMode('all')}>전체 흐름</button><button type="button" className={mode==='official'?'selected':''} aria-pressed={mode==='official'} onClick={()=>setMode('official')}>매뉴얼 확인만</button></div></div>
  <button type="button" className="dm-cover" onClick={()=>{setChapter(0);setWide(false);setReading(true)}}>
   <span><small>한 제품으로 읽는 제조 이야기 · 25장면</small><strong>솔 M1 모터의 소음 원인을 찾아라</strong>설계 변경부터 71번째 모터의 재검사와 100대 출하까지</span>
   <b>이야기 읽기 →</b>
  </button>
  <div className="dm-map-legend"><span><i/> 매뉴얼에서 확인한 관계</span><span><i className="concept"/> 업무 흐름 예시</span><span>제품을 누르면 주요 기능을, 선이나 글자를 누르면 전달 정보를 볼 수 있습니다.</span></div>
  {!reading && diagram}
  <dialog className="dm-novel" ref={book} aria-label="솔 M1 소음 조사 · 솔 M1의 일주일" onClose={()=>setReading(false)}>
   {reading && <div className="dm-reader">
    <header><div><b>솔 M1 소음 조사</b><span>솔 M1의 일주일 · 가상 사례</span></div><button type="button" onClick={()=>book.current?.close()}>관계도로 돌아가기 ×</button></header>
    <div className="dm-spread">
     <aside>
      <div className="dm-spot"><button type="button" onClick={()=>selectProduct(spot)}>{name(spot)} ↗</button><button type="button" onClick={()=>setWide(!wide)}>{wide?'확대':'전체 지도'}</button></div>
      {diagram}
     </aside>
     <div className="dm-pages" ref={pages} tabIndex={0} aria-label="이야기 본문" onScroll={track}>
      {scenes.map(([id,time,title,copy,role,task,result],i)=><article data-scene={i} key={i} aria-current={i===chapter?'step':undefined}>
       <small>{String(i+1).padStart(2,'0')}　{time}</small>
       <h3>{title}</h3>
       <button type="button" onClick={()=>{jump(i);selectProduct(id)}}>{name(id)} ↗</button>
       {copy.split('\n').map((line,j)=><p key={j}>{line}</p>)}
       {i===scenes.length-1&&<b>끝</b>}
       <section className="dm-work" aria-label="실무 예시">
        <div>실무 예시</div>
        <h4>{role}</h4>
        <p>{task}</p>
        <figure className="m1-photo">
         <img src={sceneImages['./motor-scenes/'+(i+1)+'.webp']} alt={title+' 작업 예시'} loading="lazy"/>
         <figcaption>솔 M1 · AI로 제작한 업무 예시</figcaption>
        </figure>
        <dl><dt>산출물</dt><dd>{result}</dd></dl>
       </section>
      </article>)}
     </div>
    </div>
    <footer>
     <button type="button" disabled={!chapter} onClick={()=>jump(chapter-1)}>이전</button>
     <select aria-label="장면 선택" value={chapter} onChange={e=>jump(Number(e.target.value))}>{scenes.map(([id,,title],i)=><option key={i} value={i}>{i+1}/{scenes.length} · {title} — {name(id)}</option>)}</select>
     <button type="button" onClick={()=>jump((chapter+1)%scenes.length)}>{chapter===scenes.length-1?'처음':'다음'}</button>
    </footer>
    <progress value={chapter+1} max={scenes.length}/>
   </div>}
  </dialog>
  <dialog ref={dialog} className="dm-product-dialog" onClose={()=>setOpened(false)} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}} aria-labelledby="dm-dialog-title" aria-describedby={edge?undefined:"dm-dialog-desc"}>
   <div className="dm-dialog-inner">
    <header><h3 id="dm-dialog-title">{edge?edgeName(edge):node.name}</h3><button type="button" onClick={()=>dialog.current?.close()} aria-label="닫기" autoFocus>✕</button></header>
    {opened && (edge?<Exchange edge={edge}/>:<ProductInfo links={related} key={selected} id={selected} description={node.desc}/>)}
   </div>
  </dialog>
  <div className="dm-map-detail" aria-live="polite"><div><small>선택 제품</small><h4>{node.name}</h4><p>{node.desc}</p><a className="os-ref" href={node.url} target="_blank" rel="noreferrer">공식 제품 자료 <ArrowUpRight size={13}/></a>{node.detail&&<a className="os-ref" href={'#siemens/ops-sw/product-'+node.detail}>WHATIS 상세 정보 <ArrowUpRight size={13}/></a>}</div><div><small>연결 관계 · {related.length}개</small>{related.length?related.map(e=><div className="dm-map-relation" key={e.a+e.b}><b>{name(e.a)} {e.both?'↔':'→'} {name(e.b)}</b><span className={e.source?'dm-confirm':'dm-concept'}>{e.source?'매뉴얼 확인':'업무 예시'}</span><p>{e.desc}</p><button type="button" className="dm-more" onClick={()=>openEdge(e)}>전달 정보 보기</button>{e.source && <small>{e.source}</small>}</div>):<p>선택한 필터에 표시할 연결이 없습니다. 전체 흐름을 확인할 수 있습니다.</p>}</div></div>
  <p className="os-note">화살표는 업무 흐름을 나타냅니다. 실선은 매뉴얼에 나온 기능이나 구성 사례이며, 실제 연결에는 제품별 설정이 필요할 수 있습니다.</p>
  <a className="os-ref" href="#siemens/opcenter/dm">DM 고객 소개 전체 자료 <ArrowUpRight size={14}/></a>
 </section>
}
