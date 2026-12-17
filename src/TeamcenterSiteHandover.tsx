import { Network, MonitorPlay } from 'lucide-react'
import SiteHandover from './SiteHandover'
import type { HandoverConfig } from './SiteHandover'
import { groups, topics } from './teamcenter-site-handover-data'
import { teamcenterReport } from './handover-report-data'

const config: HandoverConfig = {
  brand: 'L사 TEAMCENTER',
  brandSub: '실무 인수인계',
  kicker: 'L사 TEAMCENTER HANDOVER',
  searchId: 'teamcenter-site-handover-search',
  searchPlaceholder: '검색: serverPool, FSC, 4544, Jenkins, SSO, crontab, 재인덱싱, DR, make_user…',
  backLabel: '운영 가이드',
  coverEyebrow: 'L사 PLM · TEAMCENTER OPERATIONS HANDOVER',
  coverTitle: ['L사 Teamcenter', '실무 인수인계'],
  coverLead: '담당자 OneNote “Teamcenter(NEW)” 회사 원본에서 Old 섹션을 뺀 16개 섹션, 약 920쪽을 한 쪽씩 읽고 처음부터 다시 정리했습니다. 서버 구성과 축소 이력, 매일 점검·자동 작업, 격주 배포와 Jenkins, 서버별 설정과 조치(Pool·웹·마이크로서비스·FMS·검색·Dispatcher·TcRA·SSO·인터페이스·DB·메일), 증상별 장애 목차와 DR, 업그레이드·패치·OS 교체를 이 현장 기준으로 담았습니다.',
  period: '2023.08–2026.12',
  firstId: 'env',
  startHere: [
    { label: 'FIRST DAY', title: '처음 인수받는 날', desc: '어떤 서버가 있고, 무슨 설정이 어디 있는지부터 봅니다.', ids: ['env', 'access', 'paths', 'calendar'] },
    { label: 'EVERY DAY', title: '평소 운영', desc: '서비스를 올리고 내리는 순서, 점검표, 격주 배포, 사용자 요청 처리.', ids: ['startstop', 'check', 'deploy-run', 'user-admin'] },
    { label: 'WHEN IT BREAKS', title: '문제가 생겼을 때', desc: '증상별 장애 목차, tcserver·배포 오류, DR 전환.', ids: ['error-map', 'pool', 'deploy-errors', 'dr'] },
  ],
  homeNote: '공개 페이지라 담당자 실명·호스트명·IP·DB 접속 정보·비밀번호·고객 환경 코드는 넣지 않았습니다. 그림으로만 된 표는 역할과 수량만 옮겼습니다. 일반적인 Teamcenter 운영 방법은 운영 인수인계 가이드에 있습니다.',
  groups,
  topics,
  report: teamcenterReport,
}

export default function TeamcenterSiteHandover({ id, onNavigate, onBack, onArchitecture, onDemo }: { id?: string; onNavigate: (id?: string) => void; onBack: () => void; onArchitecture: () => void; onDemo: () => void }) {
  return <SiteHandover config={config} id={id} onNavigate={onNavigate} onBack={onBack} navItems={[{ label: '아키텍처 상세', icon: Network, onClick: onArchitecture }, { label: '사용자 실습', icon: MonitorPlay, onClick: onDemo }]} />
}
