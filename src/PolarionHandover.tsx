import { Files, MonitorPlay, History } from 'lucide-react'
import SiteHandover from './SiteHandover'
import type { HandoverConfig } from './SiteHandover'
import { groups, topics } from './polarion-handover-data'
import { polarionReport } from './handover-report-data'

const config: HandoverConfig = {
  brand: 'L사 POLARION',
  brandSub: '실무 인수인계',
  kicker: 'L사 POLARION HANDOVER',
  searchId: 'polarion-handover-search',
  searchPlaceholder: '검색: reindex, crontab, access, sharedPG, 8887…',
  backLabel: '운영 핸드북',
  coverEyebrow: 'L사 ALM · POLARION OPERATIONS HANDOVER',
  coverTitle: ['L사 Polarion', '실무 인수인계'],
  coverLead: '담당자 OneNote에 2년 넘게 쌓인 운영 기록 중 인수인계에 필요한 것만 골랐습니다. 서버 구성, 기동 순서, 정기 작업, 2606 업그레이드, 실제 장애 사례를 이 환경 기준으로 정리했습니다.',
  period: '2024.05–2026.11',
  firstId: 'role',
  startHere: [
    { label: 'FIRST DAY', title: '처음 인수받는 날', desc: '담당 업무 범위, 서버 구성, 설정 파일 위치부터 봅니다.', ids: ['role', 'env', 'paths'] },
    { label: 'EVERY DAY', title: '평소 운영', desc: '기동·종료 순서, 정기 작업, 로그와 진단 자료 수집.', ids: ['startstop', 'cron', 'logs'] },
    { label: 'WHEN IT BREAKS', title: '장애·업그레이드 때', desc: '2606에서 실제로 만난 오류와 SVN 권한 관련 사례.', ids: ['upgrade-2606-errors', 'svn-access-put', 'ts-index'] },
  ],
  homeNote: '공개 페이지라 IP·호스트명·도메인·계정·비밀번호·담당자 이름은 넣지 않았습니다. 실제 값은 OneNote 원본과 고객 보안 대장에서 확인하세요. 일반적인 Polarion 운영 방법은 운영 핸드북에 있습니다.',
  groups,
  topics,
  report: polarionReport,
}

export default function PolarionHandover({ id, onNavigate, onOps, onFullManual, onDemo, onOld }: { id?: string; onNavigate: (id?: string) => void; onOps: () => void; onFullManual: () => void; onDemo: () => void; onOld: () => void }) {
  return <SiteHandover config={config} id={id} onNavigate={onNavigate} onBack={onOps} navItems={[{ label: '전체 문서', icon: Files, onClick: onFullManual }, { label: '화면 체험', icon: MonitorPlay, onClick: onDemo }, { label: 'Old', icon: History, onClick: onOld }]} />
}
