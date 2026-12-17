import SiteHandover from './SiteHandover'
import type { HandoverConfig } from './SiteHandover'
import { groups, topics } from './teamcenter-site-handover-data'
import { teamcenterReport } from './handover-report-data'

const config: HandoverConfig = {
  brand: 'L사 TEAMCENTER',
  brandSub: '실무 인수인계',
  kicker: 'L사 TEAMCENTER HANDOVER',
  searchId: 'teamcenter-site-handover-search',
  searchPlaceholder: '검색: serverPool, FSC, 4544, Jenkins, SSO, crontab, 2506, embed…',
  backLabel: '운영 가이드',
  coverEyebrow: 'L사 PLM · TEAMCENTER OPERATIONS HANDOVER',
  coverTitle: ['L사 Teamcenter', '실무 인수인계'],
  coverLead: '담당자 OneNote “Teamcenter(NEW)” 회사 원본에서 인수인계에 필요한 기록을 골라 정리했습니다. Old 섹션을 뺀 전 섹션을 열람해, 서버 축소 뒤 구성, 기동·종료 순서, Jenkins 배포 파이프라인, DR·복제 VM 정상화, SSO, 서비스 스크립트, 업그레이드·패치·OS 교체 절차와 오류, Teamcenter AI 검증 환경을 이 현장 기준으로 담았습니다.',
  period: '2023.08–2026.11',
  firstId: 'env',
  startHere: [
    { label: 'FIRST DAY', title: '처음 인수받는 날', desc: '어떤 서버가 있고, 무슨 설정이 어디 있는지부터 봅니다.', ids: ['env', 'reduction', 'paths', 'onenote-map'] },
    { label: 'EVERY DAY', title: '평소 운영', desc: '서비스를 올리고 내리는 순서, 격주 배포와 Jenkins, 자동 작업.', ids: ['startstop', 'deploy', 'jenkins', 'services'] },
    { label: 'WHEN IT BREAKS', title: '문제가 생겼을 때', desc: '오류 사례 목차, DR 전환, SSO 장애, 파일 장애.', ids: ['error-map', 'dr', 'sso', 'fms'] },
  ],
  homeNote: '공개 페이지라 담당자 실명·호스트명·IP·DB 접속 정보·비밀번호·고객 환경 코드는 넣지 않았습니다. 그림으로만 된 표는 역할과 수량만 옮겼습니다. 일반적인 Teamcenter 운영 방법은 운영 인수인계 가이드에 있습니다.',
  groups,
  topics,
  report: teamcenterReport,
}

export default function TeamcenterSiteHandover({ id, onNavigate, onBack }: { id?: string; onNavigate: (id?: string) => void; onBack: () => void }) {
  return <SiteHandover config={config} id={id} onNavigate={onNavigate} onBack={onBack} />
}
