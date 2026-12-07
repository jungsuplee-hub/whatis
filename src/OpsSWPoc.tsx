import { useState } from 'react'
import { ArrowRight, CheckCircle2, ClipboardList, Play, RotateCcw, Download } from 'lucide-react'
import { pocs, evaluate, type TestDesign } from './ops-sw-poc'
import './ops-sw-poc.css'
type Run={actual:string;pass:boolean}
const ruleText:Record<string,string>={equal:'일치',max:'이하',min:'이상',unique:'고유 건수',set:'집합 일치',difference:'절대 차이',match:'두 값 비교',oee:'OEE 계산'}
const fmt=(v:unknown)=>Array.isArray(v)?v.join(', '):String(v)
function TestRow({test,run,onRun}:{test:TestDesign;run?:Run;onRun:(id:string,result:Run)=>void}){
 const [raw,setRaw]=useState(JSON.stringify(test.rule.values))
 const [error,setError]=useState('')
 function execute(){
  try{const vals=JSON.parse(raw)
   if(!Array.isArray(vals)||!vals.length||!vals.every(v=>typeof v==='string'||(typeof v==='number'&&Number.isFinite(v))))throw Error('문자열 또는 유한 숫자의 JSON 배열을 입력하세요.')
   if((test.rule.kind==='difference'&&(vals.length!==2||!vals.every(v=>typeof v==='number')))||(['min','max'].includes(test.rule.kind)&&(vals.length!==1||typeof vals[0]!=='number')))throw Error('이 비교에는 숫자 입력이 필요합니다.')
   if(test.rule.kind==='match'&&vals.length!==2)throw Error('비교할 두 값을 입력하세요.')
   if(test.rule.kind==='oee'&&(vals.length!==3||!vals.every(v=>typeof v==='number'&&v>=0&&v<=100)))throw Error('0~100 사이 가용성, 성능, 품질 값을 순서대로 입력하세요.')
   if(test.rule.kind==='equal'&&vals.length!==1)throw Error('일치 비교는 한 개의 값을 입력하세요.')
   onRun(test.id,evaluate({...test.rule,values:vals}));setError('')
  }catch(e){setError(e instanceof Error?e.message:'입력 형식을 확인하세요.')}
 }
 return <article className="osp-test">
  <div className="osp-testhead"><span>{test.id}</span><h4>{test.name}</h4><span className={run?(run.pass?'osp-pass':'osp-fail'):'osp-pending'}>{run?(run.pass?'MOCK PASS':'MOCK FAIL'):'미실행'}</span></div>
  <dl><dt>합성 입력 시나리오</dt><dd>{test.input}</dd><dt>기대 동작</dt><dd>{test.expect}</dd><dt>실제 PoC 증적</dt><dd>{test.evidence}</dd></dl>
  <label className="osp-input">합성 증적 값 (JSON 배열)<input aria-label={test.id+' 합성 증적 값'} value={raw} onChange={e=>{setRaw(e.target.value);setError('')}}/></label>
  <div className="osp-test-actions"><span>판정: {ruleText[test.rule.kind]} · {fmt(test.rule.expected)}</span><button type="button" onClick={execute}><Play size={15}/> 검증 실행</button><button type="button" className="osp-reset" onClick={()=>{setRaw(JSON.stringify(test.rule.values));setError('')}} title="기본 합성값 복원"><RotateCcw size={15}/> 값 초기화</button></div>
  {error&&<p className="osp-fail" role="alert">{error}</p>}
  {run&&<p className={run.pass?'osp-pass':'osp-fail'} aria-live="polite">직전 mock 판정: {run.actual} · {run.pass?'기대 기준 충족':'기대 기준 불충족'}</p>}
 </article>
}
export default function OpsSWPoc({id}:{id:string}){
 const poc=pocs[id]
 const [runs,setRuns]=useState<Record<string,Run>>({})
 const [gate,setGate]=useState<boolean[]>([false,false,false,false])
 const [note,setNote]=useState('')
 const gates=['제품 버전·라이선스·지원 커넥터 및 테스트 환경 확인','데이터 소유권·식별자·스키마·단위·시간대 및 오류 정책 합의','고객 KPI 기준값·측정 조건·합격 기준 및 증적 담당 합의','실제 장비와 분리된 승인된 테스트 환경 및 보안 범위 확인']
 if(!poc)return null
 const passed=poc.tests.filter(t=>runs[t.id]?.pass).length
 const record=(id:string,result:Run)=>setRuns(old=>({...old,[id]:result}))
 function download(){
  const report=[
   '# '+id.toUpperCase()+' PoC 설계 워크시트',
   '자체 작성 설계안 / 제품 API 명세 또는 실제 실행 검증 아님',
   '## 시나리오',poc.scenario,'## 범위',poc.scope,
   '## 제품 구성 후보','DI SW: '+poc.coreSW,'DI AUT: '+poc.coreAUT,'확장 검토: '+poc.optional,
   '## 역할',...poc.roles.map(([n,d])=>'- '+n+': '+d),
   '## 인터페이스',...poc.links.map((l,i)=>(i+1)+'. '+l.from+' → '+l.to+'\n   데이터: '+l.data+'\n   매핑 키: '+l.key+'\n   방식: '+l.method+'\n   검증: '+l.verify),
   '## 준비 데이터',...poc.prep.map(s=>'- '+s),'## 테스트',
   ...poc.tests.map(t=>'- '+t.id+' '+t.name+'\n  입력: '+t.input+'\n  기대: '+t.expect+'\n  증적: '+t.evidence+'\n  직전 합성 검증: '+(runs[t.id]?(runs[t.id].pass?'PASS':'FAIL')+' / '+runs[t.id].actual:'미실행')+'\n  실제 제품 검증 결과: 미수행'),
   '## 합격 기준',poc.kpi,'## 산출물',poc.deliverable,'## 제외 범위',poc.out,
   '## 실제 PoC 준비',...gates.map((g,i)=>'- ['+(gate[i]?'x':' ')+'] '+g),'## Discovery 질문',poc.question,'## 메모',note,
   '## 참고 범위','Ops Software Synergy Use Cases, slide '+poc.page+' (제품 조합 참고); 상세 인터페이스/테스트/수치는 자체 설계 예시.'
  ].join('\n\n')
  const url=URL.createObjectURL(new Blob([report],{type:'text/markdown;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download=id+'-poc-design.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <section className="osp-root" aria-label="PoC 상세 설계">
  <div className="osp-intro"><small>PRESALES ENGINEERING · {id.toUpperCase()}</small><h2>PoC 상세 설계</h2><p>{poc.scenario}</p><div className="osp-scope"><b>최소 검증 범위</b><p>{poc.scope}</p></div><p className="osp-disclaimer">아래는 학습용 PoC 설계안이다. 제품 조합은 제공 자료의 상세 Use Case를 참고했으나 인터페이스 필드명·전달 방식·샘플 수치·합격 기준은 자체 설계 예시이며 Siemens 제품의 공식 API나 사전 검증된 연결이 아니다. 실제 연결은 대상 버전의 기술문서와 지원 범위를 확인해야 한다.</p></div>
  <div className="os-panel"><h3>01 · Solution 구성 및 역할</h3><div className="os-two"><div><small>DI SW 핵심 후보</small><b>{poc.coreSW}</b></div><div><small>DI AUT 핵심 후보</small><b>{poc.coreAUT}</b></div></div><p><b>확장 검토:</b> {poc.optional}</p><div className="osp-roles">{poc.roles.map(([n,d])=><div key={n}><b>{n}</b><p>{d}</p></div>)}</div><p className="os-note">핵심 후보는 Use Case의 구성 방향을 의미하며 최소 구매 구성이나 필수 라이선스를 뜻하지 않는다.</p></div>
  <div className="os-panel"><h3>02 · 시스템 간 Interface 설계</h3><p>각 연결의 송신·수신 시스템, 데이터 계약 초안, 공통 키, 검증 방법을 확인한다. 모든 연결은 검토 후보이다.</p><div className="osp-links">{poc.links.map((l,i)=><article className="osp-link" key={i}><div className="osp-linkhead"><span className="osp-num">{String(i+1).padStart(2,'0')}</span><b>{l.from}</b><ArrowRight size={17}/><b>{l.to}</b></div><dl><dt>교환 데이터 (예시)</dt><dd className="osp-fields">{l.data}</dd><dt>매핑 키</dt><dd className="osp-fields">{l.key}</dd><dt>연계 방식 (PoC 후보)</dt><dd>{l.method}</dd><dt>검증 기준</dt><dd>{l.verify}</dd></dl></article>)}</div><p className="os-note">공통 설계 원칙: 원천 시스템과 식별자 소유권 정의 → 스키마·단위·시간대 매핑 → 정상/누락/중복 대사 → 예외 로그와 담당자 검토. 실제 API 경로, 메시지 포맷, 인증, 재전송 및 쓰기 권한은 미확정.</p></div>
  <div className="os-panel"><h3>03 · PoC 준비 및 실행 순서</h3><div className="osp-prep">{poc.prep.map((p,i)=><div key={p}><span className="osp-num">{i+1}</span><p>{p}</p></div>)}</div><div className="osp-steps">{['합성 기준 데이터 등록','시스템별 매핑 검토','정상·예외 이벤트 재생','결과 대사 및 KPI 평가','증적·제약 정리'].map((n,i)=><div key={n}><span>{i+1}</span>{n}</div>)}</div></div>
  <div className="os-panel osp-testpanel"><div className="osp-heading"><div><h3>04 · Test Case & Mock 검증</h3><p>샘플 증적 값을 바꿔 일치·중복 제거·차이·허용 기준 비교를 실행한다. 실제 Siemens 엔진/서버에 연결하거나 제품의 실행 결과를 검증하지 않는다.</p></div><div className="osp-count"><b>{passed}/{poc.tests.length}</b><small>MOCK PASS</small></div></div><div className="osp-runbuttons"><button type="button" onClick={()=>setRuns(Object.fromEntries(poc.tests.map(t=>[t.id,evaluate(t.rule)])))}><Play size={16}/> 기본 샘플 전체 실행</button><button type="button" className="osp-reset" onClick={()=>setRuns({})}><RotateCcw size={15}/> 결과 초기화</button></div>{poc.tests.map(t=><TestRow key={t.id} test={t} run={runs[t.id]} onRun={record}/>)}<p className="os-note">예외 검증의 PASS는 의도한 누락·불일치·중복을 확인했다는 뜻이다. 샘플 값은 예시 관측 증적이며 실제 제품에서 생성된 데이터가 아니다. 전체 실행은 편집값이 아닌 기본 샘플로 판정한다.</p></div>
  <div className="os-panel"><h3>05 · PoC 합격 기준 및 산출물</h3><div className="osp-accept"><small>합격 기준 제안 (합성 테스트)</small><p>{poc.kpi}</p></div><div className="osp-roles"><div><b>증적 산출물</b><p>{poc.deliverable}</p></div><div><b>PoC 제외 범위</b><p>{poc.out}</p></div></div><h3>Discovery 핵심 질문</h3><p>{poc.question}</p></div>
  <div className="os-panel"><h3><ClipboardList size={19}/> 06 · 실제 PoC 준비 체크리스트</h3><p>현재 선택은 사용자가 직접 표시하는 준비 상태이며 실제 PoC 완료를 의미하지 않는다.</p>{gates.map((g,i)=><label className="os-check" key={g}><input type="checkbox" checked={gate[i]} onChange={e=>setGate(old=>old.map((v,j)=>j===i?e.target.checked:v))}/>{g}</label>)}<label className="osp-input">검토 메모 (현재 브라우저 세션 내, 서버 전송 없음)<textarea rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="예: 지원 버전 확인, 합격 기준 협의 등. 민감한 정보 입력 금지."/></label><button className="osp-download" type="button" onClick={download}><Download size={16}/> PoC 설계 워크시트 (.md) 내보내기</button><p className="os-note"><CheckCircle2 size={15}/> 참고: Ops Software Synergy Use Cases, {poc.page}쪽(제품 조합 및 시나리오 방향); 상세 인터페이스·합격 조건 및 샘플 실습은 자체 제작. 원본 자료는 게시하지 않음.</p></div>
 </section>
}
