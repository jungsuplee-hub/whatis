import { useState, useRef, useEffect } from 'react'
import { ArrowUpRight } from 'lucide-react'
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
const productNotes:Record<string,string>={"erp": "생산 오더와 자재 기준을 전달하고 실행 결과를 수신하는 업무 흐름이다.", "connect": "송수신 메시지의 형식 변환과 대상 시스템 라우팅을 담당하는 통합 계층이다.", "third": "창고, 품질, 제조 실행 등 외부 시스템의 업무 데이터를 교환하는 대상이다.", "gateway": "MES 작업과 연계된 설비 측정값 수집 경로이며 모든 Execution 제품에 공통인 것은 아니다.", "edge": "현장 데이터 수집·처리와 상위 시스템 전달을 구분해 설계한다.", "plc": "설비 상태와 공정 측정값을 제공하며 실제 태그 및 통신 설정은 장비별로 다르다.", "ce": "전자 제조 장비에서 수집한 데이터를 상위 제조 시스템에서 활용할 수 있도록 정규화한다.", "smt": "PCB 조립 및 검사 과정에서 생산·검사 데이터를 생성하는 장비 범주다.", "mfg": "제품 설계 기준과 제조 공정 계획을 연결하는 제조 엔지니어링 영역이다.", "plm": "제품 구조, 변경 및 리비전의 관리 기준을 제공한다.", "easy": "제조 BOM, 공정 순서, 작업지침 등 제조 계획 정보를 관리한다.", "alp": "조립라인의 공정과 자원 계획을 지원한다.", "line": "공장 및 라인의 공간 배치와 설비 레이아웃을 설계한다.", "process": "가상 환경에서 조립 동작, 로봇 경로와 간섭을 검토한다.", "plant": "생산 흐름 모델을 통해 병목과 처리량을 분석한다.", "mes": "작업지시 실행, 생산실적, 자재 이력과 추적 정보를 관리하는 영역이다.", "aps": "생산 오더와 자원 제약을 고려하여 계획과 상세 일정을 수립한다.", "cad": "제품 형상과 설계 정보를 정의한다.", "cam": "가공 공정 및 공구 경로를 준비하고 NC 프로그램을 생성한다.", "eda": "PCB 설계 정보의 원천이며 제조 준비에 필요한 데이터를 제공한다.", "valor": "PCB 조립 및 검사 준비에 필요한 제조 데이터를 구성한다."}
const nodes=[
 {id:'erp',x:24,y:550,w:205,name:'ERP / SAP',sub:'오더 · 자재 · 생산실적',kind:'base',desc:'ERP와 MES 사이의 업무 데이터 연계. SAP IDoc 및 REST는 구성별 확인이 필요하다.',url:arch},
 {id:'connect',x:290,y:550,w:220,name:'Opcenter Connect MOM',sub:'메시지 변환 · 라우팅',kind:'ops',desc:'이기종 시스템 통합. REST, MQTT, OPC UA, File 등은 버전별 어댑터 확인 필요.',url:mom},
 {id:'third',x:580,y:550,w:220,name:'타사 WMS / QMS / MES',sub:'재고 · 품질 · 실적',kind:'base',desc:'업무 데이터 통합 대상. 실제 API 및 매핑은 상대 제품별 확인.',url:mom},
 {id:'gateway',x:870,y:550,w:220,name:'Automation Gateway',sub:'Execution Foundation · OPC UA',kind:'ops',desc:'Execution Foundation의 설비 데이터 수집 경로. 버전별 구성 확인 필요.',url:arch},
 {id:'edge',x:290,y:720,w:220,name:'Industrial Edge / WinCC',sub:'현장 데이터 · 이벤트',kind:'sim',desc:'설비 연결 및 현장 데이터 처리. MQTT 데이터버스 및 상위 연계는 구성별 확인.',url:arch},
 {id:'plc',x:870,y:720,w:220,name:'PLC / 센서 / 검사기',sub:'OPC UA · 설비별 프로토콜',kind:'base',desc:'측정값 및 상태 데이터의 원천. OPC UA 서버와 태그 구성은 설비별 확인.',url:arch},
 {id:'ce',x:580,y:720,w:220,name:'Opcenter Connect Electronics',sub:'전자 제조 설비 데이터',kind:'ops',desc:'전자 제조 설비 데이터 수집 및 정규화. 설비별 드라이버 확인 필요.',url:electronics},
 {id:'smt',x:580,y:870,w:220,name:'SMT / SPI / AOI / ICT',sub:'조립 · 검사 설비',kind:'base',desc:'전자 제조 설비. 지원 모델과 통신 방식은 제품별 확인.',url:electronics},

 {id:'mfg',x:290,y:10,w:220,name:'Teamcenter Manufacturing',sub:'제조 데이터 · 공정 계획 관리',kind:'plan',desc:'Teamcenter 기반 제조 엔지니어링 영역. Easy Plan은 이 영역의 웹 기반 제조 계획 환경이며 별도 선행 설치 제품이라는 의미는 아니다.',url:tc,detail:'tc-mfg'},
 {id:'plm',x:24,y:70,w:205,name:'Teamcenter PLM',sub:'EBOM · 리비전 · 변경',kind:'base',desc:'제품 구조와 제조 기준을 관리하는 데이터 기반.',url:tc},
 {id:'easy',x:290,y:70,w:220,name:'Teamcenter Easy Plan',sub:'MBOM · BOP · 작업지침',kind:'plan',desc:'Teamcenter의 웹 기반 제조 계획 환경. 무엇을 만들고 어떻게 만들지 정의한다.',url:easy,detail:'tc-mfg'},
 {id:'alp',x:24,y:240,w:205,name:'Assembly Line Planner X',sub:'3D 조립라인 계획',kind:'plan',desc:'복잡한 조립라인의 상세 공정 및 자원 계획을 수행하며 Teamcenter 데이터 기반을 이용한다.',url:planning},
 {id:'line',x:290,y:240,w:220,name:'NX Line Designer',sub:'공장 · 라인 레이아웃',kind:'plan',desc:'설비 및 공장 배치를 설계한다. Plant Simulation과의 네이티브 연계 사례가 공개되어 있다.',url:layout},
 {id:'process',x:580,y:70,w:220,name:'Process Simulate',sub:'로봇 · 조립 · 간섭 검증',kind:'sim',desc:'3D 공정 동작, 작업자 및 로봇 작업의 실행 가능성을 검증한다.',url:'https://www.siemens.com/en-us/products/tecnomatix/process-simulate-software/',detail:'process'},
 {id:'plant',x:580,y:240,w:220,name:'Plant Simulation',sub:'흐름 · 병목 · 처리량',kind:'sim',desc:'이산사건 시뮬레이션으로 생산 흐름, 물류, 자원 활용도 및 생산능력을 분석한다.',url:plant,detail:'plant'},
 {id:'mes',x:870,y:70,w:220,name:'Opcenter MES',sub:'작업 실행 · 실적 · 추적',kind:'ops',desc:'승인된 제조 기준을 사용하는 제조 실행 영역. 실제 PLM–MES 매핑 및 커넥터는 구축 시 확인한다.',url:op,detail:'mes'},
 {id:'aps',x:870,y:240,w:220,name:'Opcenter APS',sub:'생산계획 · 상세 일정',kind:'ops',desc:'오더, 납기, 자원 제약을 고려한 생산 일정 계획. Plant Simulation과의 연계가 공개되어 있다.',url:aps,detail:'aps'},
 {id:'cad',x:24,y:410,w:205,name:'NX CAD',sub:'부품 형상',kind:'base',desc:'부품 설계 형상은 CAM 가공 준비의 입력이다.',url:nx},
 {id:'cam',x:290,y:410,w:220,name:'NX CAM',sub:'공구 경로 · NC 프로그램',kind:'prep',desc:'부품 형상으로부터 가공 작업과 NC 프로그램을 준비한다.',url:nx,detail:'cam'},
 {id:'eda',x:580,y:410,w:220,name:'EDA',sub:'PCB 설계 정보',kind:'base',desc:'전자제품 설계 데이터는 PCB 제조 준비에 활용된다.',url:valor},
 {id:'valor',x:870,y:410,w:220,name:'Valor Process Preparation',sub:'PCB 조립 · 검사 준비',kind:'prep',desc:'PCB 조립 및 검사에 필요한 제조 엔지니어링 데이터를 준비한다.',url:valor},
]
const edges=[
 {a:'erp',b:'connect',d:'M229 588 H290',label:'REST / IDoc 후보',lx:260,ly:577,official:false,both:true,desc:'오더·자재·생산실적 교환. SAP IDoc 또는 REST 적용 여부는 버전과 구성별 확인.',url:arch},
 {a:'third',b:'connect',d:'M580 588 H510',label:'API / File 후보',lx:545,ly:577,official:false,both:true,desc:'타사 WMS/QMS/MES의 재고·품질·실적 메시지 연계 예시.',url:mom},
 {a:'connect',b:'mes',d:'M510 550 V525 H1130 V108 H1090',label:'업무 메시지 / API',lx:805,ly:515,official:false,both:true,desc:'MES 작업지시 및 실적 메시지 통합. 대상 제품별 API와 매핑 확인 필요.',url:mom},
 {a:'edge',b:'connect',d:'M400 720 V626',label:'MQTT / REST 후보',lx:460,ly:675,official:false,desc:'현장 이벤트 전달 경로 예시. 어댑터 및 버전 확인 필요.',url:arch},
 {a:'plc',b:'gateway',d:'M980 720 V626',label:'OPC UA',lx:1020,ly:675,official:false,desc:'설비 측정값 수집 경로. Execution Foundation 버전별 지원 확인 필요.',url:arch},
 {a:'gateway',b:'mes',d:'M1090 588 H1160 V126 H1090',label:'Foundation 적용',lx:1020,ly:540,official:false,desc:'Automation Gateway는 Execution Foundation의 구성에 해당하며 모든 MES에 공통 적용되지 않는다.',url:arch},
 {a:'smt',b:'ce',d:'M690 870 V796',label:'설비별 드라이버',lx:755,ly:837,official:false,desc:'전자 조립 및 검사 데이터 수집. 모델별 드라이버 확인 필요.',url:electronics},
 {a:'ce',b:'mes',d:'M800 758 H835 V660 H1145 V146 H1090',label:'전자 제조 데이터',lx:900,ly:650,official:false,desc:'전자 제조 데이터 활용의 개념적 흐름. 실제 MES 인터페이스 확인 필요.',url:electronics},
 {a:'plc',b:'edge',d:'M870 780 H850 V820 H400 V796',label:'OT 커넥터',lx:625,ly:810,official:false,desc:'설비별 OT 연결 방식 및 지원 프로토콜 확인 필요.',url:arch},

 {a:'plm',b:'mfg',d:'M126 70 V-72 H290',label:'Teamcenter 기반',lx:205,ly:-82,official:true,desc:'Teamcenter의 제품 데이터 기반에서 제조 데이터와 공정 계획을 관리한다.',url:tc},
 {a:'mfg',b:'easy',d:'M400 -34 V70',label:'웹 기반 제조 계획',lx:463,ly:5,official:true,desc:'Easy Plan은 Teamcenter 기반 제조 계획 환경이다. 이 관계는 별도 제품 설치 의존성을 의미하지 않는다.',url:easy},
 {a:'plm',b:'alp',d:'M126 146 V240',label:'관리형 데이터',lx:126,ly:195,official:true,desc:'Assembly Line Planner X는 Teamcenter 기반으로 제품·공정·자원 데이터를 관리한다.',url:planning},
 {a:'easy',b:'process',d:'M510 108 H580',label:'공정 계획',lx:545,ly:97,official:true,desc:'Easy Plan에서 Process Simulate study를 생성하고 열 수 있다.',url:easy},
 {a:'easy',b:'plant',d:'M400 146 V184 H690 V240',label:'공정 계획 활용',lx:545,ly:174,official:true,desc:'Easy Plan 공정 계획 데이터를 Plant Simulation의 흐름·생산능력 분석에 활용할 수 있다.',url:easy},
 {a:'line',b:'plant',d:'M510 278 H580',label:'레이아웃',lx:545,ly:267,official:true,desc:'NX Line Designer 레이아웃을 Plant Simulation에서 활용하는 네이티브 연계 사례가 있다.',url:layout},
 {a:'process',b:'plant',d:'M735 146 V240',label:'공정시간',lx:779,ly:199,official:false,desc:'검증된 공정시간을 흐름 모델의 입력으로 활용하는 업무 흐름 예시이며 직접 커넥터를 의미하지 않는다.',url:plant},
 {a:'plant',b:'aps',d:'M800 278 H870',label:'계획·모델',lx:835,ly:267,official:true,both:true,desc:'Siemens는 Plant Simulation–Opcenter APS 연계 및 APS 주문·일정 데이터 활용 사례를 공개한다. 실제 방향과 객체는 프로젝트별 확인.',url:aps},
 {a:'mfg',b:'mes',d:'M510 -72 H980 V70',label:'승인된 제조 기준 → 실행 (개념)',lx:745,ly:-82,official:false,desc:'승인된 MBOM·BOP·작업지침 등을 MES 실행 기준으로 연결하는 개념적 흐름. 특정 버전의 표준 전송을 보장하지 않는다.',url:tc},
 {a:'aps',b:'mes',d:'M980 240 V146',label:'일정·실적',lx:1027,ly:195,official:false,both:true,desc:'계획 일정과 생산 실적의 교환은 업무상 연계 예시이며 실제 인터페이스는 구축 시 확인한다.',url:op},
 {a:'cad',b:'cam',d:'M229 448 H290',label:'형상',lx:260,ly:437,official:true,desc:'NX의 통합 CAD/CAM 환경에서 설계 형상을 가공 준비에 활용한다.',url:nx},
 {a:'eda',b:'valor',d:'M800 448 H870',label:'PCB 데이터',lx:835,ly:437,official:false,desc:'PCB 설계 정보를 조립·검사 준비에 활용하는 기능적 흐름. EDA 제품별 데이터 형식과 인터페이스 확인 필요.',url:valor},
]
const name=(id:string)=>nodes.find(n=>n.id===id)?.name
export default function OpsSWDMMap(){
 const [selected,setSelected]=useState('mfg')
 const dialog=useRef<HTMLDialogElement>(null)
 const [opened,setOpened]=useState(false)
 useEffect(()=>{if(opened&&!dialog.current?.open)dialog.current?.showModal()},[opened])
 const selectProduct=(id:string)=>{setSelected(id);setOpened(true)}
 const [mode,setMode]=useState<'all'|'official'>('all')
 const visible=edges.filter(e=>mode==='all'||e.official)
 const node=nodes.find(n=>n.id===selected)!
 const related=visible.filter(e=>e.a===selected||e.b===selected)
 const allRelated=edges.filter(e=>e.a===selected||e.b===selected)
 const connected=new Set(related.flatMap(e=>[e.a,e.b]))
 return <section className="os-panel dm-map" aria-labelledby="dm-map-title">
  <div className="dm-map-head"><div><small>DIGITAL MANUFACTURING · PRODUCT RELATIONSHIP</small><h3 id="dm-map-title">DM 제품 간 관계도</h3><p>제조 기준 · 라인 설계 · 가상 검증 · 제조 준비 · 생산 운영의 관계를 한눈에 확인합니다.</p></div><div className="os-chips"><button type="button" className={mode==='all'?'selected':''} aria-pressed={mode==='all'} onClick={()=>setMode('all')}>전체 흐름</button><button type="button" className={mode==='official'?'selected':''} aria-pressed={mode==='official'} onClick={()=>setMode('official')}>공개 연계만</button></div></div>
  <div className="dm-map-legend"><span><i/> 공개 자료에서 확인된 관계</span><span><i className="concept"/> 개념적 업무 흐름</span><span>제품을 선택하면 관련 연결과 근거가 강조됩니다.</span></div>
  <div className="dm-map-scroll" tabIndex={0} aria-label="DM 관계도, 화면 너비에 자동 맞춤">
   <div className="dm-map-canvas">
    <svg className="dm-map-lines" viewBox="-24 0 1220 1090" aria-hidden="true">
     <defs><marker id="dm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="context-stroke"/></marker></defs>
     <g transform="translate(0 120)">
     <rect x="10" y="50" width="514" height="284" rx="12" fill="#e9f3f4"/><rect x="563" y="50" width="254" height="284" rx="12" fill="#edf0fb"/><rect x="853" y="50" width="254" height="284" rx="12" fill="#e8f5ed"/>
     <text x="24" y="64" className="dm-zone">제조 기준 · 라인 계획</text><text x="580" y="64" className="dm-zone">가상 검증 · 시뮬레이션</text><text x="870" y="64" className="dm-zone">생산 운영 (인접)</text>
     <rect x="10" y="380" width="1097" height="126" rx="12" fill="#f5f2ea"/><text x="24" y="401" className="dm-zone">제조 준비 · 별도 적용 경로</text>
     <rect x="10" y="535" width="1097" height="110" rx="12" fill="#e8f5ed"/><text x="24" y="547" className="dm-zone">IT / MES 통합</text><rect x="10" y="690" width="1097" height="270" rx="12" fill="#edf0fb"/><text x="24" y="708" className="dm-zone">OT / 설비 연결</text>
     {visible.map(e=>{const active=e.a===selected||e.b===selected;return <g key={e.a+e.b} className={'dm-edge '+(active?'active':'')+(e.official?'':' concept')}><path d={e.d} markerEnd="url(#dm-arrow)" markerStart={e.both?'url(#dm-arrow)':undefined}/><text x={e.lx} y={e.ly} textAnchor="middle">{e.label}</text></g>})}
     </g>
    </svg>
    {nodes.map(n=><button type="button" key={n.id} onClick={()=>selectProduct(n.id)} aria-pressed={selected===n.id} className={'dm-map-node '+n.kind+(selected===n.id?' active':connected.has(n.id)?' linked':'')} style={{left:((n.x+24)/1220*100)+'%',top:((n.id==='mfg'?n.y:n.y+120)/1090*100)+'%',width:(n.w/1220*100)+'%'}}><b>{n.name}</b><span>{n.sub}</span></button>)}
   </div>
  </div>
  <dialog ref={dialog} className="dm-product-dialog" onClose={()=>setOpened(false)} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}} aria-labelledby="dm-dialog-title">
   <div className="dm-dialog-inner">
    <header><div><small>DM PRODUCT EXPLORER</small><h3 id="dm-dialog-title">{node.name}</h3><p>{node.sub}</p></div><button type="button" onClick={()=>dialog.current?.close()} aria-label="닫기" autoFocus>✕</button></header>
    <section><h4>솔루션 역할 및 주요 기능</h4><p>{node.desc}</p><p>{productNotes[selected]}</p><a href={node.url} target="_blank" rel="noreferrer">Siemens 제품 및 기술 자료 ↗</a></section>
    <section><h4>연관 서비스 및 데이터 흐름 · {allRelated.length}개</h4><p>연결 방향은 기존 관계도 기준이며 점선 관계는 구축 예시입니다.</p><div className="dm-dialog-relations">{allRelated.map(e=><article key={e.a+e.b}><button type="button" onClick={()=>setSelected(e.a===selected?e.b:e.a)}>{name(e.a===selected?e.b:e.a)} →</button><small>{name(e.a)} {e.both?'↔':'→'} {name(e.b)} · {e.official?'공개 근거':'개념 흐름'}</small><b>{e.label}</b><p>{e.desc}</p><a href={e.url} target="_blank" rel="noreferrer">연계 참고 자료 ↗</a></article>)}</div></section>
    <section><h4>화면 샘플 / 매뉴얼</h4><p>지정 매뉴얼의 실제 화면을 확인하지 못했습니다. 검증되지 않은 이미지는 표시하지 않습니다.</p><a href={node.url} target="_blank" rel="noreferrer">공식 제품 소개 및 관련 자료 열기 ↗</a></section>
   </div>
  </dialog>
  <div className="dm-map-detail" aria-live="polite"><div><small>선택 제품</small><h4>{node.name}</h4><p>{node.desc}</p><a className="os-ref" href={node.url} target="_blank" rel="noreferrer">공식 제품 자료 <ArrowUpRight size={13}/></a>{node.detail&&<a className="os-ref" href={'#siemens/ops-sw/product-'+node.detail}>WHATIS 상세 정보 <ArrowUpRight size={13}/></a>}</div><div><small>연결 관계 · {related.length}개</small>{related.length?related.map(e=><div className="dm-map-relation" key={e.a+e.b}><b>{name(e.a)} {e.both?'↔':'→'} {name(e.b)}</b><span className={e.official?'dm-confirm':'dm-concept'}>{e.official?'공개 근거':'개념 흐름'}</span><p>{e.desc}</p><a className="os-ref" href={e.url} target="_blank" rel="noreferrer">Siemens 근거 <ArrowUpRight size={12}/></a></div>):<p>선택한 필터에 표시할 연결이 없습니다. 전체 흐름을 확인할 수 있습니다.</p>}</div></div>
  <p className="os-note">Teamcenter Manufacturing은 기능 영역이며 Easy Plan의 별도 선행 설치 제품을 뜻하지 않습니다. 이 그림은 제품 역할과 공개 연계 정보를 재구성한 학습용 관계도이며 Siemens 공식 배치도 또는 필수 설치 순서가 아닙니다. 실선도 모든 에디션·버전의 기본 커넥터를 보장하지 않으며, 점선은 업무상 데이터 활용 예시입니다. 제조 준비 두 경로는 고객 산업에 따라 선택합니다. IT/OT 연결선의 프로토콜은 구성 후보이며 지정 Drive 내부 매뉴얼 및 버전별 지원 여부는 미확인입니다.</p>
  <a className="os-ref" href="#siemens/opcenter/dm">DM 고객 소개 전체 자료 <ArrowUpRight size={14}/></a>
 </section>
}
