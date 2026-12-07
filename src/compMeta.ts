export const COMP_GROUPS = [
  { id: 'inside', label: '컴퓨터 한 대의 속 (1–3장)' },
  { id: 'os', label: '운영체제 · 여러 프로그램 돌보기 (4–6장)' },
  { id: 'store', label: '입출력과 저장 (7–8장)' },
  { id: 'service', label: '멈추지 않는 서비스로 (9–10장)' },
] as const

export type CompGroup = (typeof COMP_GROUPS)[number]['id']

export type CompChapter = {
  id: string
  no: number
  tag: string
  title: string
  sub: string
  pages: string
  group: CompGroup
  ready: boolean
  /** 이전(구) 화면의 장 id. 아직 만들지 않은 장에서 임시로 연결한다. */
  oldChapter: string
  /** 아직 만들지 않은 장에서 보여 줄, 책 목차 기반 예고 */
  topics: string[]
}

export const COMP: CompChapter[] = [
  {
    id: 'cpu', no: 1, tag: '1장', title: 'CPU와 명령어', sub: '폰 노이만 · 레지스터 · RISC와 CISC', pages: '17–23쪽',
    group: 'inside', ready: true, oldChapter: 'hardware',
    topics: ['CPU와 폰 노이만 구조', '클록과 헤르츠', 'ALU·제어 장치·레지스터', '명령어 구조와 수행 과정', 'RISC와 CISC'],
  },
  {
    id: 'speed', no: 2, tag: '2장', title: '더 빠르게 계산하는 법', sub: '파이프라인 · 슈퍼스칼라 · 병렬 처리', pages: '24–33쪽',
    group: 'inside', ready: true, oldChapter: 'parallel',
    topics: ['파이프라인', '슈퍼스칼라와 슈퍼파이프라인', 'VLIW와 EPIC', '하이퍼스레딩', 'Flynn 분류', 'SMP·MPP·NUMA'],
  },
  {
    id: 'cache', no: 3, tag: '3장', title: '메모리와 캐시', sub: '메모리 계층 · 지역성 · 캐시 정책', pages: '34–44쪽',
    group: 'inside', ready: false, oldChapter: 'memory',
    topics: ['메모리 동작과 성능', 'DRAM의 종류', '캐시와 지역성', '쓰기 정책', '주소 매핑 방식', '캐시 일관성 프로토콜', '교체 알고리즘'],
  },
  {
    id: 'process', no: 4, tag: '4장', title: '운영체제와 프로세스', sub: '커널 · 프로세스 · 스레드 · 스케줄링', pages: '45–85쪽',
    group: 'os', ready: false, oldChapter: 'operating',
    topics: ['커널의 기능과 분류', '임베디드 OS와 RTOS', '프로세스와 PCB', '스레드와 멀티스레드', 'CPU 스케줄링', '선점형과 비선점형', '문맥 교환'],
  },
  {
    id: 'sync', no: 5, tag: '5장', title: '동기화와 교착상태', sub: '상호 배제 · 세마포어 · 데드락', pages: '86–98쪽',
    group: 'os', ready: false, oldChapter: 'operating',
    topics: ['비동기 병행 프로세스', '상호 배제', '세마포어', '교착상태의 발생 조건', '예방·회피·발견·복구'],
  },
  {
    id: 'vmem', no: 6, tag: '6장', title: '가상 메모리', sub: '페이징 · TLB · 스래싱', pages: '99–111, 123–134쪽',
    group: 'os', ready: false, oldChapter: 'virtual',
    topics: ['가상 주소', '페이징과 TLB', '세그먼트와 단편화', '요구 페이징', 'LRU·FIFO 교체', '스래싱과 작업 세트', '지역성'],
  },
  {
    id: 'io', no: 7, tag: '7장', title: '입출력과 디스크', sub: '인터리빙 · DMA · 디스크 스케줄링 · RAID', pages: '112–122, 135–149쪽',
    group: 'store', ready: false, oldChapter: 'storage',
    topics: ['메모리 인터리빙', 'DMA와 사이클 스틸링', '디스크 스케줄링', '디스크 공간 할당', 'RAID 레벨'],
  },
  {
    id: 'storage', no: 8, tag: '8장', title: '스토리지 시스템', sub: 'DAS · NAS · SAN · 가상화', pages: '150–182쪽',
    group: 'store', ready: false, oldChapter: 'storage',
    topics: ['DAS·NAS·SAN 비교', 'IP-SAN과 iSCSI', '스토리지 가상화', 'HSM과 VTL', 'FAN'],
  },
  {
    id: 'ha', no: 9, tag: '9장', title: '멈추지 않는 시스템', sub: '클러스터 · 결함 허용 · HA · DR', pages: '183–204쪽',
    group: 'service', ready: false, oldChapter: 'resilience',
    topics: ['분산 처리와 클러스터', '결함 허용 시스템', '가용성과 HA', '재난 복구 시스템(DRS)'],
  },
  {
    id: 'service', no: 10, tag: '10장', title: '서비스가 된 컴퓨팅', sub: 'ASP · SaaS · P2P · 그리드 · 클라우드', pages: '205–268쪽',
    group: 'service', ready: false, oldChapter: 'cloud',
    topics: ['ASP와 xSP', '유틸리티 컴퓨팅', 'SaaS', 'P2P', '그리드 컴퓨팅', '클라우드 컴퓨팅'],
  },
]

export const compIds: string[] = COMP.map(c => c.id)
