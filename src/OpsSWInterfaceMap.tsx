import {useState} from 'react'
const arch='https://www.siemens.com/en-us/content/architecture-hub/op-center/'
const mom='https://www.siemens.com/ko-kr/products/opcenter/connect/mom/'
const elec='https://www.siemens.com/en-us/products/opcenter/connect/electronics/'
const tc='https://www.siemens.com/en-us/products/teamcenter/solutions/manufacturing-process-planning-data-management/'
const rows=[
 ['IT','SAP ERP ↔ Connect MOM ↔ Execution','REST / SAP IDoc (공개 사례)','작업지시·BOM / 생산확정·자재이동','공개 아키텍처',arch],
 ['IT','Teamcenter Manufacturing ↔ MES','구체 API·어댑터 미확인','MBOM·BOP·작업지침 (업무 예시)','개념 흐름',tc],
 ['IT','Connect MOM → Quality / Intelligence','대상별 API 및 매핑 확인 필요','품질 이벤트·생산 KPI','공개 아키텍처',arch],
 ['IT','APS ↔ Execution','제품별 인터페이스 확인 필요','생산 일정·실적 (업무 예시)','개념 흐름','https://www.siemens.com/en-us/products/opcenter/'],
 ['OT','Industrial Edge → Connect MOM → MES','MQTT / REST / OPC UA / File (지원 어댑터)','완료 이벤트·불량·OEE·AI 분석 결과','공개 아키텍처',arch],
 ['OT','PLC → Automation Gateway → Execution Foundation','OPC UA','작업별 측정값·온도·토크·압력','공개 아키텍처',arch],
 ['OT','PLC / 설비 → Industrial Edge','설비별 OT 커넥터; MQTT는 Edge 데이터버스','설비 상태·측정값·이벤트','공개 아키텍처',arch],
 ['OT','SMT / SPI / AOI / ICT → Connect Electronics','설비별 드라이버·프로토콜 확인 필요','전자 조립·검사 데이터 정규화','공개 제품 자료',elec],
 ['OT','WinCC Unified / Edge 앱 → 통합 계층','Edge 구성 및 대상 인터페이스 확인 필요','현장 데이터 및 이벤트 (구성 예시)','개념 흐름',arch],
 ['IT','타사 MES / WMS / QMS ↔ Connect MOM','REST / File 등 후보; 상대 시스템별 확인','오더·재고·품질 데이터 (업무 예시)','개념 흐름',mom],
]
export default function OpsSWInterfaceMap(){
 const [filter,setFilter]=useState('ALL')
 return <section className="dm-iface" aria-label="IT OT 인터페이스 관계도">
 <h3>Opcenter Connect · IT/OT 인터페이스 관계도</h3>
 <p>제품 간 데이터 흐름과 통신 방식을 구분한 논리 구성입니다. 모든 제품이 Connect MOM을 필수로 경유하는 것은 아닙니다.</p>
 <div className="dm-iface-layer"><small>Enterprise / IT</small><div className="dm-iface-grid"><b>SAP ERP / 타사 시스템</b><b>Teamcenter Manufacturing</b><b>Opcenter APS / Quality / Intelligence</b></div></div>
 <div className="dm-iface-arrow">↕ 업무 메시지 · REST / File 등 (대상별 확인)</div>
 <div className="dm-iface-layer"><small>Integration / MES</small><div className="dm-iface-grid"><b>Opcenter Connect MOM<br/><span>매핑 · 변환 · 라우팅 · 버퍼링</span></b><b>Opcenter Execution (MES)<br/><span>Automation Gateway: Foundation 적용</span></b><b>Opcenter Connect Electronics<br/><span>전자 제조 설비 데이터 수집</span></b></div></div>
 <div className="dm-iface-arrow">↕ 이벤트 통합 / OPC UA 측정값 / 전자 설비 데이터 (각각 별도 경로)</div>
 <div className="dm-iface-layer"><small>Shop floor / OT</small><div className="dm-iface-grid"><b>Industrial Edge / WinCC<br/><span>OT 연결 · MQTT 데이터버스</span></b><b>PLC / 센서 / 검사 장치<br/><span>OPC UA 노드 · 측정값</span></b><b>SMT / SPI / AOI / ICT<br/><span>설비별 연결</span></b></div></div>
 <p className="os-note">위 계층도는 기능 분류이며 개별 연결의 근거 및 실제 방향은 아래 표를 확인하세요. Connect MOM은 이벤트·트랜잭션 통합, Automation Gateway는 작업 중 OPC UA 값 수집, Connect Electronics는 전자 제조 데이터 수집에 초점을 둡니다.</p>
 <div className="os-chips">{['ALL','IT','OT'].map(f=><button type="button" key={f} className={filter===f?'selected':''} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f==='ALL'?'전체':f}</button>)}</div>
 <div className="dm-iface-scroll"><table><thead><tr>{['영역','연결 경로','인터페이스 / 프로토콜','데이터','근거 상태'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.filter(r=>filter==='ALL'||r[0]===filter).map(r=><tr key={r[1]}>{r.slice(0,4).map((v,i)=><td key={i}>{v}</td>)}<td><a href={r[5]} target="_blank" rel="noreferrer">{r[4]} ↗</a></td></tr>)}</tbody></table></div>
 <p className="os-note">공개 자료 기준이며 설치 버전별 어댑터 목록, 라이선스, API 엔드포인트, 인증 및 설비 드라이버는 확인되지 않았습니다. 지정 Drive 내부 매뉴얼은 이번 작업에서 접근·대조하지 못했습니다.</p>
 <a className="os-ref" href={arch} target="_blank" rel="noreferrer">Siemens 공식 OT–MES 아키텍처 ↗</a>
 </section>
}
