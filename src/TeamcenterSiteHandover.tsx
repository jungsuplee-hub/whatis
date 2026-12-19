import { MonitorPlay } from 'lucide-react'
import SiteHandover from './SiteHandover'
import type { HandoverConfig } from './SiteHandover'
import { groups, topics } from './teamcenter-site-handover-data'
import { teamcenterReport } from './handover-report-data'

const config: HandoverConfig = {
  brand: 'L사 TEAMCENTER',
  topicPath: '#siemens/teamcenter-handover/',
  brandSub: '실무 인수인계',
  kicker: 'L사 TEAMCENTER HANDOVER',
  searchId: 'teamcenter-site-handover-search',
  searchPlaceholder: '검색: serverPool, FSC, 4544, Jenkins, SSO, crontab, 재인덱싱, DR, make_user…',
  backLabel: '운영 가이드',
  coverEyebrow: 'L사 PLM · TEAMCENTER OPERATIONS HANDOVER',
  coverTitle: ['L사 Teamcenter', '실무 인수인계'],
  coverLead: 'AW 로그인부터 파일 전송, 변환·검색, 배포와 DR까지 서버별 작업과 장애 사례를 다룹니다. 각 주제에는 OneNote 변환 PDF의 해당 쪽수와 현장에서 확인할 순서를 함께 실었습니다.',
  period: '2023.08–2026.12',
  firstId: 'env',
  startHere: [
    { label: 'FIRST DAY', title: '처음 인수받는 날', desc: '어떤 서버가 있고, 무슨 설정이 어디 있는지부터 봅니다.', ids: ['env', 'access', 'paths', 'calendar'] },
    { label: 'EVERY DAY', title: '평소 운영', desc: '서비스를 올리고 내리는 순서, 점검표, 격주 배포, 사용자 요청 처리.', ids: ['startstop', 'check', 'deploy-run', 'user-admin'] },
    { label: 'WHEN IT BREAKS', title: '문제가 생겼을 때', desc: '증상별 장애 목차, tcserver·배포 오류, DR 전환.', ids: ['error-map', 'pool', 'deploy-errors', 'dr'] },
  ],
  homeNote: '과거 작업 당시의 구성과 현행 서버 배치는 다를 수 있습니다. 작업 대상과 변경 승인, 복구 기준을 먼저 확인하세요. 실제 접속값과 내부 식별 정보는 공개하지 않습니다.',
  groups,
  topics,
  report: teamcenterReport,
}

export default function TeamcenterSiteHandover({ id, onNavigate, onDemo }: { id?: string; onNavigate: (id?: string) => void; onDemo: () => void }) {
  return <SiteHandover config={config} id={id} onNavigate={onNavigate} navItems={[{ label: '화면 체험', icon: MonitorPlay, onClick: onDemo }]} />
}
