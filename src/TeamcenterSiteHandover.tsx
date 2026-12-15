import SiteHandover from './SiteHandover'
import type { HandoverConfig } from './SiteHandover'
import { groups, topics } from './teamcenter-site-handover-data'

const config: HandoverConfig = {
  brand: 'L사 TEAMCENTER',
  brandSub: '실무 인수인계',
  kicker: 'L사 TEAMCENTER HANDOVER',
  searchId: 'teamcenter-site-handover-search',
  searchPlaceholder: '검색: serverPool, FSC, 4544, Dispatcher, TcFTSIndexer, embed…',
  backLabel: '운영 가이드',
  coverEyebrow: 'L사 PLM · TEAMCENTER OPERATIONS HANDOVER',
  coverTitle: ['L사 Teamcenter', '실무 인수인계'],
  coverLead: '담당자 OneNote “Teamcenter(NEW)”에서 웹으로 열리는 기록을 골라 정리했습니다. 서버 역할, 서버별 설정 파일, Pool Manager·웹·FMS·검색·Dispatcher 구성, Teamcenter AI 테스트 환경을 이 현장 기준으로 담았습니다.',
  period: '2023.12–2026.09',
  firstId: 'env',
  startHere: [
    { label: 'FIRST DAY', title: '처음 인수받는 날', desc: '어떤 서버가 있고, 무슨 설정이 어디 있는지부터 봅니다.', ids: ['env', 'paths', 'onenote-map'] },
    { label: 'EVERY DAY', title: '평소 운영', desc: '세션·웹·파일·변환 서비스가 어떻게 짜여 있는지.', ids: ['pool', 'web', 'dispatcher'] },
    { label: 'WHEN IT BREAKS', title: '문제가 생겼을 때', desc: '파일, 검색, AI 문서 검색이 안 될 때 먼저 볼 곳.', ids: ['fms', 'index', 'ai-kb'] },
  ],
  homeNote: '공개 페이지라 호스트명·IP·DB 접속 정보·비밀번호·고객 환경 코드는 넣지 않았습니다. SSO·Jenkins·TC 주요 Configuration 페이지는 OneNote 웹에 동기화되지 않아 목차만 정리했습니다. 일반적인 Teamcenter 운영 방법은 운영 인수인계 가이드에 있습니다.',
  groups,
  topics,
}

export default function TeamcenterSiteHandover({ id, onNavigate, onBack }: { id?: string; onNavigate: (id?: string) => void; onBack: () => void }) {
  return <SiteHandover config={config} id={id} onNavigate={onNavigate} onBack={onBack} />
}
