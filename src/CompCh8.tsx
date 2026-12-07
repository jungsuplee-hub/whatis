import { useState } from 'react'
import { Head, Analogy, Block, Pill } from './AiParts'
import { PageRef, ExamSheet, CompareTable, MiniQuiz, Interview, Deeper, PicSummary, Vs, Chips, type ExamItem, type QuizItem } from './CompParts'

/* ======================================================= 1. DAS · NAS · SAN 그림 */

type Kind = 'das' | 'nas' | 'san'
const KIND: Record<Kind, { name: string; link: string; unit: string; fs: string; d: string; good: string; bad: string; like: string }> = {
  das: { name: 'DAS · 직접 연결', link: '케이블로 서버에 바로 (SAS · SATA)', unit: '블록', fs: '각 서버', d: '저장장치를 서버에 직접 꽂아요. 그 서버만 쓸 수 있어요.', good: '단순하고 싸고 빨라요', bad: '다른 서버와 나눠 쓰기 어렵고 따로따로 관리해야 해요', like: '내 책상 서랍' },
  nas: { name: 'NAS · 네트워크 파일 서버', link: '일반 네트워크 (이더넷 · TCP/IP)', unit: '파일', fs: 'NAS 장비', d: '저장장치가 네트워크에 붙어 "파일" 단위로 빌려줘요. 공유 폴더를 떠올리면 돼요.', good: '여러 서버·PC가 쉽게 파일을 공유해요', bad: '일반 네트워크를 같이 써서 데이터베이스처럼 빠른 작업엔 부족할 수 있어요', like: '사무실 공용 캐비닛' },
  san: { name: 'SAN · 저장 전용 네트워크', link: '저장 전용 고속망 (FC · iSCSI)', unit: '블록', fs: '각 서버', d: '저장장치만을 위한 고속 네트워크를 따로 깔아요. 서버에는 자기 디스크처럼 보여요.', good: '빠르고 크게 늘리기 좋아 데이터베이스에 알맞아요', bad: '전용 장비와 전문 인력이 필요해 비싸요', like: '전용 고속도로로 이어진 대형 창고' },
}

function TopoLab() {
  const [k, setK] = useState<Kind>('nas')
  const t = KIND[k]
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="스토리지 연결 방식">
        {(Object.keys(KIND) as Kind[]).map(x => <button key={x} type="button" aria-pressed={k === x} onClick={() => setK(x)}>{KIND[x].name}</button>)}
      </div>
      <div className={'cc-topo ' + k} role="img" aria-label={`${t.name}: ${t.link}로 ${t.unit} 단위 전송, 파일 시스템은 ${t.fs}에 있음`}>
        <div className="row servers">
          {['서버 1', '서버 2', '서버 3'].map((s, i) => (
            <div key={s} className="node srv"><b>{s}</b>{t.fs === '각 서버' && <small>파일 시스템</small>}{k === 'das' && <span className="own">전용 디스크 {i + 1}</span>}</div>
          ))}
        </div>
        {k !== 'das' && (
          <>
            <div className="wire"><span>⇅ {t.unit} 단위로 주고받아요</span></div>
            <div className={'row net ' + k}><div className="node netbox"><b>{k === 'nas' ? '일반 네트워크 (LAN)' : '저장 전용 네트워크 (SAN 스위치)'}</b></div></div>
            <div className="wire"><span>⇅</span></div>
            <div className="row store"><div className="node stor"><b>{k === 'nas' ? 'NAS 장비' : '공유 디스크 저장장치'}</b>{t.fs === 'NAS 장비' && <small>파일 시스템이 여기에</small>}<span className="disks">▤ ▤ ▤ ▤</span></div></div>
          </>
        )}
        {k === 'das' && <p className="dasnote">서버마다 자기 디스크를 직접 달고 있어요. 서로의 디스크는 볼 수 없어요.</p>}
      </div>
      <div className="aic-stats cc-stats3" aria-live="polite">
        <div><small>무엇으로 연결</small><b>{t.link}</b></div>
        <div><small>주고받는 단위</small><b>{t.unit}</b></div>
        <div><small>비유</small><b>{t.like}</b></div>
      </div>
      <p className="cc-msg" aria-live="polite"><b>{t.name}</b>{t.d} <br /><span className="okc">좋은 점 · {t.good}</span><br /><span className="badc">아쉬운 점 · {t.bad}</span></p>
    </div>
  )
}

/* ======================================================= 2. 계층형 저장 (HSM) */

const FILES = [
  { n: '오늘 매출', last: 0 }, { n: '이번 주 보고서', last: 5 }, { n: '지난달 회의록', last: 35 },
  { n: '분기 결산', last: 80 }, { n: '작년 계약서', last: 200 }, { n: '5년 전 로그', last: 340 },
]
const TIERS = [
  { k: 'ssd', name: '1층 · SSD', d: '가장 빠르고 비싸요', cost: 10, max: 7 },
  { k: 'hdd', name: '2층 · HDD', d: '보통 속도 · 보통 가격', cost: 3, max: 90 },
  { k: 'arc', name: '3층 · 테이프 · 아카이브', d: '느리지만 아주 싸요', cost: 1, max: Infinity },
]

function HsmLab() {
  const [days, setDays] = useState(0)
  const [auto, setAuto] = useState(true)
  const age = (f: (typeof FILES)[number]) => f.last + days
  const tierOf = (a: number) => (!auto ? 0 : TIERS.findIndex(t => a <= t.max))
  const cost = FILES.reduce((s, f) => s + TIERS[tierOf(age(f))].cost, 0)
  const allSsd = FILES.length * TIERS[0].cost
  return (
    <div className="aic-panel">
      <div className="aic-tabs" role="group" aria-label="자동 이동">
        <button type="button" aria-pressed={!auto} onClick={() => setAuto(false)}>전부 SSD에 두기</button>
        <button type="button" aria-pressed={auto} onClick={() => setAuto(true)}>안 쓰는 파일은 아래층으로 (HSM)</button>
      </div>
      <div className="aic-slider">
        <label htmlFor="cc8-days"><span>시간이 흐르면</span><b>{days}일 뒤</b></label>
        <input id="cc8-days" type="range" min={0} max={120} step={5} value={days} onChange={e => setDays(Number(e.target.value))} />
      </div>
      <div className="cc-tiers">
        {TIERS.map((t, ti) => (
          <div key={t.k} className={'tier ' + t.k}>
            <h3>{t.name}<small>{t.d}</small></h3>
            <div className="files">{FILES.filter(f => tierOf(age(f)) === ti).map(f => <span key={f.n}>{f.n}<small>{age(f)}일 전 사용</small></span>)}</div>
          </div>
        ))}
      </div>
      <div className="cc-hbars" aria-live="polite">
        <div className="cc-hbar"><span>전부 SSD</span><div className="track"><i className="warn" style={{ width: '100%' }}>비용 {allSsd}</i></div></div>
        <div className="cc-hbar"><span>지금 설정</span><div className="track"><i className="good" style={{ width: (cost / allSsd) * 100 + '%' }}>{cost}</i></div></div>
      </div>
      <p className="aic-note small">파일 6개의 저장 비용을 SSD 10 · HDD 3 · 테이프 1로 친 설명용 숫자예요. 7일 넘게 안 쓰면 HDD로, 90일 넘게 안 쓰면 테이프로 옮기도록 정했어요.</p>
    </div>
  )
}

/* ================================================================ 시험 정리 */

const EXAM: ExamItem[] = [
  { term: 'DAS', def: '서버에 저장장치를 직접 연결하는 방식.', points: ['SCSI · SAS · SATA 등 케이블 연결', '구축이 쉽고 저렴', '공유·확장 어려움, 서버별 관리'] },
  { term: 'NAS', def: '네트워크에 연결된 파일 서버 전용 저장장치. 파일 단위로 공유한다.', points: ['NFS(유닉스) · CIFS/SMB(윈도우) 프로토콜', '이기종 간 파일 공유 쉬움', 'LAN 대역폭 영향, 대용량 DB에는 부적합할 수 있음'] },
  { term: 'SAN', def: '서버와 저장장치를 전용 고속 네트워크로 연결해 블록 단위로 공유하는 방식.', points: ['광채널(FC) 스위치 사용', '고성능, 확장성, 서버 부하 감소', '비용과 관리 복잡도가 높음'] },
  { term: 'IP-SAN', def: 'SAN을 IP 네트워크 위에서 구성하는 방식.', points: ['iSCSI: SCSI 명령을 TCP/IP로 전달, 일반 이더넷 사용', 'FCIP: 떨어진 FC SAN끼리 IP로 터널 연결', 'iFCP: FC 장치를 IP 네트워크로 연결(게이트웨이)'] },
  { term: '스토리지 가상화', def: '여러 물리 저장장치를 하나의 논리적 저장소(풀)로 묶어 필요한 만큼 나눠 주는 기술.', points: ['호스트 기반 · 네트워크(스위치) 기반 · 스토리지(어레이) 기반', '씬 프로비저닝: 실제로 쓴 만큼만 할당', '활용률 향상, 관리 단순화'] },
  { term: 'HSM · VTL · FAN', def: '데이터를 효율적으로 보관·관리하는 기술들.', points: ['HSM: 사용 빈도에 따라 빠른/느린 저장 매체로 자동 이동', 'VTL: 디스크를 테이프 라이브러리처럼 보이게 해 백업 속도 향상', 'FAN: 여러 파일 서버와 NAS를 하나의 이름 공간으로 묶어 관리'] },
]

const QUIZ: QuizItem[] = [
  { q: '공유 폴더처럼 "파일" 단위로 네트워크에서 저장 공간을 빌려주는 방식은?', options: ['DAS', 'NAS', 'SAN', 'RAID'], answer: 1, why: 'NAS는 파일 시스템을 장비 안에 두고, 일반 네트워크로 파일 단위 공유를 해 줘요. SAN은 블록 단위예요.' },
  { q: '저장장치만을 위한 고속 전용 네트워크를 깔아, 서버에 자기 디스크처럼 보이게 하는 방식은?', options: ['DAS', 'NAS', 'SAN', 'HSM'], answer: 2, why: 'SAN은 광채널이나 iSCSI로 블록 단위를 주고받아 데이터베이스처럼 빠른 작업에 알맞아요.' },
  { q: '자주 안 쓰는 데이터를 자동으로 싼 저장 매체로 옮겨 비용을 줄이는 기술은?', options: ['HSM', 'DMA', 'TLB', 'SMP'], answer: 0, why: '계층형 저장 관리(HSM)는 데이터의 사용 빈도에 따라 SSD → HDD → 테이프처럼 옮겨요.' },
  { q: 'iSCSI에 대한 설명으로 알맞은 것은?', options: ['SCSI 명령을 TCP/IP 네트워크로 주고받게 한다', '메모리 캐시의 한 종류다', 'CPU 스케줄링 방식이다', '광채널 전용 케이블이다'], answer: 0, why: 'iSCSI는 일반 이더넷으로 SAN을 꾸밀 수 있게 해 줘서 광채널보다 싸게 구축할 수 있어요.' },
]

/* ===================================================================== 본문 */

export default function CompCh8() {
  return (
    <>
      <Head tag="8장 · 데이터 창고" title="스토리지 시스템" lead="회사의 데이터는 서버 한 대에 담기엔 너무 많고 너무 중요해요. 저장장치를 어디에, 어떻게 연결해 함께 쓰는지 그림으로 비교해요." />
      <PageRef pages="150–182쪽" />
      <div className="cc-open">
        <h2>저장장치를 연결하는 세 가지 길</h2>
        <Vs label="DAS NAS SAN 요약" sides={[
          { tag: 'DAS', title: '서버에 바로 꽂기', pic: <Chips parts={['서버', '—', '디스크']} />, points: ['혼자 쓰는 서랍'] },
          { tag: 'NAS', title: '네트워크 파일 서버', pic: <Chips parts={['서버들', '→', 'LAN', '→', 'NAS']} />, points: ['파일 단위로 함께 쓰기'] },
          { tag: 'SAN', title: '저장 전용 고속망', pic: <Chips parts={['서버들', '→', 'SAN', '→', '디스크']} />, points: ['블록 단위, 빠르고 크게'] },
        ]} />
      </div>
      <Analogy><b>물건 보관.</b> DAS는 내 책상 서랍, NAS는 사무실 공용 캐비닛(서류 단위로 꺼내 줌), SAN은 전용 도로로 이어진 대형 창고(내 서랍처럼 통째로 씀)예요.</Analogy>

      <Block no="1 / 2" title="세 방식을 그림으로 비교해요">
        <p>탭을 바꿔 보세요. 무엇으로 연결되는지, 파일 시스템이 어디에 있는지, 무엇을 주고받는지가 핵심이에요.</p>
        <TopoLab />
      </Block>

      <Block no="2 / 2" title="안 쓰는 데이터는 싼 곳으로 (계층형 저장)">
        <p>시간을 흘려 보세요. 오래 안 쓴 파일이 아래층으로 내려가며 비용이 줄어요.</p>
        <HsmLab />
      </Block>

      <PicSummary items={[
        { pic: ['서버', '—', '디스크'], t: 'DAS', d: '직접 연결. 단순하지만 혼자만 써요.' },
        { pic: ['LAN', '→', '파일'], t: 'NAS', d: '네트워크로 파일 단위 공유.' },
        { pic: ['전용망', '→', '블록'], t: 'SAN', d: '전용 고속망으로 블록 단위. 빠르고 비싸요.' },
        { pic: ['SCSI', '+', 'TCP/IP'], t: 'iSCSI', d: '일반 이더넷으로 SAN을 꾸며요.' },
        { pic: ['디스크들', '→', '하나의 풀'], t: '스토리지 가상화', d: '여러 장치를 하나로 묶어 필요한 만큼 나눠 줘요.' },
        { pic: ['SSD', '→', 'HDD', '→', '테이프'], t: 'HSM', d: '안 쓰는 데이터일수록 싼 곳으로 옮겨요.' },
      ]} />

      <Interview items={[
        { q: 'NAS와 SAN의 차이를 설명해 보세요.', a: 'NAS는 일반 네트워크에 붙은 파일 서버로, 파일 단위로 공유하고 파일 시스템이 NAS 장비에 있어요. SAN은 저장 전용 고속 네트워크로 블록 단위를 주고받아 서버에는 자기 디스크처럼 보이고, 파일 시스템은 각 서버에 있어요. NAS는 공유가 쉽고, SAN은 성능과 확장성이 좋아요.' },
        { q: '스토리지 가상화의 장점은?', a: '여러 물리 저장장치를 하나의 풀로 묶어 필요한 만큼 나눠 주므로 남는 공간 없이 활용률이 높아지고, 장비가 달라도 한곳에서 관리할 수 있어요. 실제 쓴 만큼만 공간을 주는 씬 프로비저닝도 가능해요.' },
        { q: '데이터를 계층으로 나눠 저장하는 이유는?', a: '데이터는 대부분 시간이 지나면 거의 안 쓰여요. 자주 쓰는 데이터만 빠르고 비싼 SSD에 두고, 오래된 데이터는 HDD나 테이프로 옮기면 성능은 지키면서 비용을 크게 줄일 수 있어요.' },
      ]} />

      <Deeper title="더 깊이 보기 · 비교표, IP-SAN 종류, 가상화 방식, VTL · FAN" hint="교재의 세부 내용과 시험용 정리예요.">
        <CompareTable caption="DAS · NAS · SAN 비교" head={['구분', 'DAS', 'NAS', 'SAN']} rows={[
          ['연결', '서버에 직접', 'LAN(이더넷)', '전용망(FC, iSCSI)'],
          ['전송 단위', '블록', '파일', '블록'],
          ['파일 시스템 위치', '서버', 'NAS 장비', '서버'],
          ['공유', '어려움', '쉬움(파일 공유)', '가능(볼륨 단위)'],
          ['성능 · 비용', '좋음 · 쌈', '보통 · 보통', '높음 · 비쌈'],
          ['잘 맞는 곳', '소규모, 단일 서버', '파일 공유, 협업', '대용량 DB, 핵심 업무'],
        ]} />
        <CompareTable caption="IP-SAN의 종류" head={['방식', '설명']} rows={[
          ['iSCSI', 'SCSI 명령을 TCP/IP 패킷에 담아 전송. 일반 이더넷 장비로 SAN 구성'],
          ['FCIP', '멀리 떨어진 FC SAN 둘을 IP 망으로 터널링해 연결'],
          ['iFCP', 'FC 장치를 게이트웨이로 IP 네트워크에 연결'],
        ]} />
        <CompareTable caption="스토리지 가상화 방식" head={['위치', '특징']} rows={[
          ['호스트 기반', '서버의 소프트웨어(볼륨 관리자)가 담당. 쉽지만 서버마다 설정'],
          ['네트워크 기반', 'SAN 스위치나 전용 장비가 담당. 이기종 장비 통합에 유리'],
          ['스토리지 기반', '저장장치(어레이) 컨트롤러가 담당. 성능 좋지만 같은 제조사 위주'],
        ]} />
        <ExamSheet items={EXAM} />
      </Deeper>

      <MiniQuiz id="cc8-quiz" items={QUIZ} />
      <Pill tone="info">다음 장은 장비가 고장 나도 서비스가 멈추지 않게 하는 방법이에요.</Pill>
    </>
  )
}
