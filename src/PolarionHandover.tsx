import { Database, FolderGit2, Globe, MonitorPlay, Network, Server, Share2 } from 'lucide-react'
import SiteHandover, { type HandoverConfig } from './SiteHandover'
import { groups, topics } from './polarion-handover-data'
import { polarionReport } from './handover-report-data'
import './polarion-cluster.css'

const topicPath = '#siemens/polarion-handover/'

function ClusterMap() {
  const nodes = [
    ['web', Globe, 'Apache LB', '웹 요청 분산'],
    ['node', Server, 'Polarion', '애플리케이션 노드'],
    ['coordinator', Network, 'Coordinator', '조정·라이선스'],
    ['svn', FolderGit2, 'SVN', '문서·변경 이력'],
    ['db', Database, 'PostgreSQL', '로컬·공용 DB'],
    ['shared', Share2, 'Shared', '공유 설정·첨부'],
  ] as const

  return <nav className="pl-cluster" aria-label="서버별 절차 바로가기">
    <div className="pl-map-title">서버별 점검 바로가기</div>
    <div className="pl-map-grid">
      {nodes.map(([id, Icon, name, role]) =>
        <a key={id} href={topicPath + id} className={'pl-map-' + id}>
          <Icon size={19} aria-hidden="true" /><span><strong>{name}</strong><small>{role}</small></span>
        </a>
      )}
    </div>
  </nav>
}

const config: HandoverConfig = {
  pageClass: 'pl-handover',
  brand: 'L사 POLARION',
  brandSub: '실무 인수인계',
  kicker: 'L사 POLARION HANDOVER',
  searchId: 'polarion-handover-search',
  searchPlaceholder: '주제 검색  ·  로그인, Jenkins, 재색인',
  backLabel: '운영 핸드북',
  coverEyebrow: 'SIEMENS POLARION ALM  /  OPERATIONS',
  coverTitle: ['L사 Polarion', '실무 인수인계'],
  coverLead: '출근 직후의 서비스 점검부터 격주 배포, 장애 대응과 2606 전환까지 현장에서 확인한 순서와 판단 기준을 정리했습니다.',
  coverDiagram: <ClusterMap />,
  topicPath,
  period: '2024.05–2026.11',
  firstId: 'role',
  startHere: [
    { label: 'FIRST DAY', title: '처음 인수받는 날', desc: '담당 범위와 서버 역할부터 파악합니다.', ids: ['role', 'env', 'paths', 'calendar'] },
    { label: 'EVERY DAY', title: '평소 운영', desc: '서비스와 자동 작업을 확인하고 배포를 준비합니다.', ids: ['check', 'startstop', 'cron', 'deploy-run'] },
    { label: 'TROUBLESHOOTING', title: '문제가 생겼을 때', desc: '증상별로 확인할 로그와 다음 조치를 찾습니다.', ids: ['ts-index', 'login', 'upgrade-2606-errors', 'ir'] },
  ],
  homeNote: '과거 작업 사례와 현재 설정은 다를 수 있습니다. 작업 전 환경별 변경 대장과 승인 절차를 확인하세요. 실제 서버 주소, 계정, 키와 내부 문서 링크는 공개하지 않습니다.',
  groups,
  topics,
  report: polarionReport,
}

export default function PolarionHandover({ id, onNavigate, onDemo }: { id?: string; onNavigate: (id?: string) => void; onDemo: () => void }) {
  return <SiteHandover config={config} id={id} onNavigate={onNavigate} navItems={[{ label: '화면 체험', icon: MonitorPlay, onClick: onDemo }]} />
}
