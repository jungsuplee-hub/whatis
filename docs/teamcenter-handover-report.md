# L사 Teamcenter 실무 인수인계서

> [실무 본문](teamcenter-site-handover.md) · [웹 인수인계서](https://jungsuplee-hub.github.io/whatis/#siemens/teamcenter-handover/report) · [인쇄용 PDF](teamcenter-handover-report.pdf)

PLM 공통 아키텍트가 인계할 업무는 3개 테넌트의 서비스 운영, 정기 배포, 장애 복구와 기반 환경 변경입니다. 각 항목에 담당 범위, 작업 결과를 확인하는 방법과 후속 보고에 필요한 자료를 정리했습니다.

| 항목 | 내용 |
| --- | --- |
| 대상 시스템 | L사 PLM (Teamcenter 기반 PMS·FMEA·QMS, 3개 테넌트) |
| 담당 역할 | 공통 아키텍트 (Teamcenter·ALM 아키텍처 운영) |
| 기록 기간 | 2023.08 – 2026.12 |
| 작성 기준 | 2026-12-19 · Google Drive의 OneNote 변환 PDF 및 기존 인계서의 담당자 확인 기록 |
| 수치 구분 | 인원과 접속 규모는 기존 확인 시점 기준입니다. 실제 운영값과 승인자는 현행 대장으로 확인합니다. |

## 1. 수행 업무 범위 및 환경

> **작성 항목**　공식적인 담당 업무 명칭 및 역할 / 운영 조직의 인원 현황 및 고객 보고 체계 / 시스템: 시스템 명, 적용 솔루션, 시스템 구성(서버 수량·역할), 사용 고객(사용자 수·동시접속 수)

| 항목 | 내용 |
| --- | --- |
| 업무 명칭 | 팀센터 폴라리온 솔루션 인프라 운영 (L사 PLM 공통 아키텍트) |
| 역할 요약 | Teamcenter 아키텍처 운영: DEV·STG·PRD·TcRA 서비스 점검, 격주 운영 배포 지원(Jenkins CI/CD), Teamcenter·TcRA·모니터링 Configuration, 솔루션 패치, 장애·DR 모의훈련, 모의해킹·보안점검 대응, 솔루션·아키텍처·인프라·성능 기술 지원. ALM(Polarion) 아키텍처 운영을 함께 맡음 |

운영 조직 인원 현황 (OneNote “운영인력”, 2025-05 기준)

| 구분 | 인원 | 소속 | 주요 역할 |
| --- | --- | --- | --- |
| 리더 | 1 | 지멘스 | 팀센터·ALM 이슈 Escalation, 지멘스 내부 기술 지원 커뮤니케이션, 추가 사업 범위·공수 산정, 요건 분석과 OOTB 기반 개발 방향 수립, 개발자 업무 분장·진척 관리, 패치별 요건 반영 검증 |
| 공통 Arch (인계 대상) | 1 | 지멘스 | ALM 아키텍처 운영, Teamcenter 아키텍처 운영, 운영 배포 지원 |
| ALM | 1 | 지멘스 | ALM(Polarion) 운영 |
| PMS | 3 | 파트너 | 계열사별 SSR 대응, 현업 문의 대응, 특화·공통 기능 개발 |
| FMEA | 2 | 파트너 | 계열사별 SSR 대응, 현업 문의 대응, 특화·공통 기능 개발 |
| 합계 | 8 | 지멘스 3 · 파트너 5 | 고객 SI사 운영팀(형상·배포·Admin Script 일부)과 협업 |

공통 아키텍트는 PLM과 ALM을 함께 지원합니다. 정기 운영 배포가 22시에 진행되는 날은 두 시스템의 변경 일정을 대조하고 야간 장애 대응 및 다음 날 확인을 맡을 역할을 사전에 정합니다.

| 고객 보고 체계 | 내용 |
| --- | --- |
| 이슈 Escalation | 솔루션 이슈는 리더를 통해 지멘스 내부 기술 지원과 고객으로 전달 |
| 시스템 현황 리포트 | 활성 사용자·접속·라이선스 현황을 요청 시 작성해 운영팀 → 테넌트(계열사) 담당자에게 제공. 월간 로그인·Active 사용자 리포트는 매월 1일 메일 자동 발송 |
| 배포 | 격주 STG → 운영(22시) 정기 배포. 운영 반영은 지정 리뷰어 2명 이상 리뷰와 분과 PM 승인 후 |
| 장애·재해 | DR 시나리오 기준: 비상대책위원장 보고·소집 → 재해 발생 SMS → 메신저로 DR 전환 선언 → 복구 중·복구 완료 SMS |
| 정기 보고 | 매주 화요일 15:00 Teamcenter 정기회의 (Polarion은 매주 화요일 09:30) |

시스템 개요

| 항목 | 내용 |
| --- | --- |
| 시스템 명 | L사 PLM — PMS(프로젝트 관리), FMEA, QMS(품질). 공통 자산(BMIDE 템플릿 a2sp, Admin 데이터)에 계열사별 온보딩을 얹은 3개 테넌트 구조 |
| 적용 솔루션 | Siemens Teamcenter 14.3 계열(웹 티어 기록 14.3.0.11), Active Workspace 6.3.11 계열, Microservice Framework(Docker Swarm), Teamcenter Reporting & Analytics 14.3.1, Dispatcher, Solr Cloud 8.11.1 + TcFTSIndexer, Teamcenter Security Services(SAML SSO), MSSQL, Deployment Center. 자체 REST(Spring Boot)·인터페이스 배치 6종 |
| 인프라 | GCP 서울 리전, 가용 영역 2곳 이중화, WAF·로드밸런서. Linux 서버 RHEL 8.9(이전 7.9), 라이선스·DB·Dispatcher Windows. Tomcat 9.0.99, Java 11.0.33.1 |
| 환경 | DEV(공통 자산화 DEV + 온보딩 DEV, 매일 기동·중지) · STG · PRD. DR은 훈련 때 운영 VM 복제로 구성 |
| 사용자 수 | 2026년 12월 담당자 확인 기준 1천 명 이상. 2025년 5월 별도 집계에서 Active User는 4,848명(1,219명·1,413명·2,216명)이며 Author 라이선스는 14,056개 중 1,030개 사용. 기준일과 집계 단위가 다름 |
| 동시접속 수 | 약 100명 (담당자 확인, 2026-12) |
| TcRA 라이선스 수량 | 라이선스 PRD 600 / 600 / 350, STG 테넌트별 45 (2025-12) |

서버 구성 (PRD, 테넌트 1개 기준). 설계는 2023-11 Hardware Information, 축소 후는 2026-06~07 런북 기준입니다.

| 역할 | 설계 수량 | 축소 후 | 설명 |
| --- | --- | --- | --- |
| LIC | 3 | 3 | Siemens License Server 3중화 (테넌트 공용) |
| ENT | 2 | 2 | Enterprise 티어(FSC, Server Manager, 마이크로서비스). 축소 후 AW 웹·SSO·TcRA 웹을 흡수 |
| EWEB | 2 | 0 (ENT로 통합) | Web Tier + AW Gateway |
| RES | 2 | 2 | REST용 Enterprise 티어. 축소 후 REST 웹·인터페이스 스케줄러를 흡수 |
| RWEB | 2 | 0 (RES로 통합) | Web Tier + REST + 인터페이스 |
| SQL | 2 | 2 | MSSQL (Teamcenter DB, Pool 클러스터 DB, TcRA 메타데이터) |
| VOL | 2 | 2 | 파일 볼륨 (FSC 마스터) |
| IDE | 3 | 3 | Solr Cloud + Zookeeper |
| IDX | 2 | 2 | TcFTSIndexer |
| DIS | 3 | 확인 후 기입 | Dispatcher. 축소 런북상 번역기를 DIS2·DIS3에 재배치 |
| TCR | 2 | 확인 후 기입 | TcRA용 4-tier(별도 Pool 클러스터). TcRA 웹은 ENT로 이동 |
| BLD | 공용 2 | 공용 2 | AW 빌드 / TC·REST·인터페이스·Admin 빌드 |
| 합계 | 27대 + 로드밸런서 | 확인 후 기입 | 그 밖에 AD 서버 2대가 2025-07 사양 표에 있음. tcserver 수 50% 축소, 사양 약 50% 조정(2025-07) |
| STG | 12대 | 4대 (2025-08) | 설계표의 원문 합계. 공용 장비와 별도 AD 표를 중복 합산하지 않으며 DIS·TCR의 현행 수량 대조 후 확정 |

업무 요청별 책임 구분

| 요청 유형 | 공통 아키텍트가 확인할 사항 | 협업과 보고 |
| --- | --- | --- |
| PMS·FMEA·QMS 기능 문의 | 같은 역할의 정상 사용자와 비교하고 서비스·권한·사용자화 중 최초 실패 지점을 찾는다. | 업무 담당에게 재현 단계와 객체 개정을 넘기고 제품 관련 문의는 리더와 지원 창구로 연결한다. |
| 서버·배포 변경 | 공통 BMIDE, 테넌트별 Admin 정의, 웹과 서버의 적용 범위를 나누고 영향 서비스와 중단 구간을 확정한다. | 형상 담당과 기준 태그, 검증 빌드, 승인 내역을 대조한다. 완료 후 배포 결과와 보류 기능을 분리해 보고한다. |
| 운영 장애 | 테넌트·노드별 사용자 영향, 최초 오류와 마지막 정상 시점을 모은다. 공용 라이선스와 DB 영향을 먼저 구분한다. | 서비스 복구 시각과 업무 재검증 시각을 구분해 운영팀과 공유한다. 원인이 남으면 후속 확인 역할을 명시한다. |

서버 축소 후에는 웹 역할 이전과 기존 장비의 철거를 구분합니다. DIS2·DIS3에 번역기를 재배치한 이력과 TcRA 웹을 ENT로 이전한 기록만으로 현행 DIS·TCR 대수를 확정하지 않았습니다.

**OneNote 변환 PDF**

- 아키텍처 합본 25, 98–101쪽
- 운영 합본 405–411쪽
- 설치 및 서버축소 007번 1–15, 96–110쪽 · 009번 85–109쪽

**관련 실무 주제**

- [시스템과 서버 구성](teamcenter-site-handover.md#env)
- [서버 축소·사양 조정 이력](teamcenter-site-handover.md#reduction)
- [접속 경로와 포트](teamcenter-site-handover.md#access)
- [경로·설정 파일 지도](teamcenter-site-handover.md#paths)
- [이 자료의 범위와 한계](teamcenter-site-handover.md#scope)

## 2. 상시 업무

> **작성 항목**　업무명, 업무 설명, 발생 주기 (일·주·월·분기·반기·년, 필요 시 횟수) / 배포, 시스템 모니터링 보고, DR·장애 대응 훈련 등

| 업무명 | 업무 설명 | 주기 | 비고 (사이트 주제) |
| --- | --- | --- | --- |
| DEV·STG 서비스 점검 | 서비스 기동 후·배포 후 14개 항목 점검 (DEV는 매일 재기동 VM) | 일 | 서비스 점검표 |
| PRD 서비스 점검 | 서비스 정상 점검, GCP 알림 대응, 예방 점검 | 일 | 서비스 점검표, 모니터링 도구 |
| TcRA 서비스 점검 | 기동 후·배포 후·정상 점검 | 일 | TcRA |
| 모니터링 (TSMS) | 자체 모니터링 웹(TSMS)으로 서버·서비스 상태 확인, 성능 지표 모니터링과 대응 | 일 | Nagios(TSMA)는 현재 사용하지 않음 |
| 자동 작업 확인 | crontab(로그 정리, 서비스 점검·재기동, clearlocks, 로그인 이력, 월간 리포트 메일, 인터페이스·FMEA 스케줄러) 정상 동작 확인 | 일 | 정기·자동 작업 달력 |
| 운영 배포 | STG 브랜치 생성·배포 항목 취합·PR 검토(테넌트 소스 혼입 확인)·Jenkins 실행 → 운영 22시 배포, 배포 전후 작업 | 격주 | 운영팀과 함께. STG·운영 정기 배포 진행 |
| 핫픽스 배포 | 온보딩 stg·master 핫픽스 브랜치 생성·병합·배포, master 복원 | 수시 | 브랜치·태그·핫픽스 전략 |
| Build 환경 관리 | 빌드 서버 2대 구성과 Build 모니터링 | 배포 주기 | 운영팀과 분담. Jenkins 파이프라인 구조 |
| 사용자·계정 요청 | 사용자 일괄 등록(make_user), 비밀번호 초기화, 잠금 해제, 세션·업로드 한도 변경 | 요청 시 | 사용자·계정·세션 |
| 시스템 현황 리포트 | 활성 사용자·접속·라이선스·볼륨 현황 | 요청 시 (월간 메일은 자동) | 현황 리포트 |
| 솔루션 패치 관리 | 패치 테스트·적용·관리 (DEV → STG → PRD) | 패치 발생 시 | 패치 적용 |
| 장애 모의훈련 | 시나리오 기반 장애 모의훈련 | 연 1회 × 6 (PMS·FMEA × 테넌트 3) | 증상별 장애 목차 |
| DR 모의훈련 | DR 환경 구성(운영 VM 복제), 서비스 전환·복구. 예상 160분, 2024-11 실제 약 55분 | 연 1회 × 3 (테넌트별) | DR 전환, 복제 VM 정상화 |
| 모의해킹 대응 | 점검 결과 조치 (오류 페이지, 서버 정보 숨김, 세션 등) | 연 1회 | 보안 조치 작업 |
| 보안점검 대응 | 점검 결과 조치, 비밀번호 정책 등 질의 답변, Java·Tomcat 버전 교체 | 연 1회 | 보안 조치 작업 |

구성·관리 업무 (변경이 생길 때 수행)

| 업무명 | 업무 설명 | 담당 |
| --- | --- | --- |
| Jenkins CI/CD 구성 | 배포 환경 변경(서버·비밀번호 변경 시 Credentials 포함), 배포 오류 조치·개선, 신규 배포 환경 | 운영팀과 함께 |
| Teamcenter Configuration | 이슈 조치·개선을 위한 설정 변경 (Pool·웹·마이크로서비스·FMS·검색·Dispatcher·SSO·메일) | 공통 Arch |
| TcRA Configuration | 사용자 등록, 라이선스 교체, 설정 변경 | 공통 Arch |
| 모니터링(TSMS) Configuration | TSMS 서버·서비스 설정, 신규 환경·비밀번호 변경 반영 (Nagios는 사용 안 함) | 공통 Arch |
| Bitbucket 형상 관리 | Branch 구성, 권한, 구성원 관리 | 운영팀 |
| 아키텍처 기술 자료 관리 | 시스템 구성도, Configuration 자료, 접속 정보 관리 | 공통 Arch |
| Admin Script 관리 | 사용자 현황·라이선스 현황 리포트 스크립트 | 운영팀 |

기술 지원 (요청 시, 업무 리스트상 인계 대상 미정): 솔루션 기능·커스텀·트랜잭션·프로세스·DB 쿼리 분석 / 아키텍처(Configuration, Dispatcher) / 인프라·네트워크·리소스 / 성능(서버 스펙 최적화 검토·환경 구성, 저널 분석) / 외부 사업 환경 지원(담당자 지정 필요).

일상 운영의 완료 기준과 전달 자료

| 업무 시점 | 실행 내용 | 정상 판정과 증거 |
| --- | --- | --- |
| 아침 서비스 점검 | 자동 기동 상태, Pool의 가용 tcserver, AW와 REST, Solr와 Indexer, Dispatcher Client 연결을 확인한다. | 대표 품목의 조회·첨부 열기·검색까지 확인한다. 실패 시 테넌트와 노드, 마지막 정상 시각 및 최초 예외를 남긴다. |
| 배포 준비 | 업무 요청, 리뷰와 승인, 소스 태그, 빌드 번호와 대상 목록을 연결한다. 이전 패키지와 Admin 정의, 실행 중 작업을 보전한다. | STG와 운영 대상의 의도된 차이를 확인한다. 원복 대상과 책임자가 불분명하면 해당 변경은 보류한다. |
| 정기 배포 종료 | TC·AW·REST·Interface·Admin의 실행 로그를 각각 확인한 후 영향 기능과 공통 회귀 항목을 시험한다. | 적용 버전과 기능별 결과, 미처리 배치, 재개 시각과 다음 영업일 재확인 항목을 전달한다. |
| 사용량 보고 | 월간 고유 사용자, 접속 이력, 모듈별 라이선스와 TcRA 할당 현황을 분리한다. | 대상 월과 테넌트, 추출일 및 중복 기준을 남긴다. 보고 수치가 다르면 원본 누락과 계정 상태 변경을 대조한다. |
| 정기 점검·교체 | JDK·Tomcat 변경 시 서비스별 실행 경로와 적용 버전, 인증서 참조와 스케줄을 대조한다. | 수동 기동과 다음 무인 기동을 각각 확인한다. APM 수집 재개와 신규 업무 세션의 성공 시각을 남긴다. |

**OneNote 변환 PDF**

- 운영 합본 18–41, 159–211, 301–321, 369–398쪽
- 배포 합본 19–31, 60–121쪽
- Configuration 합본 134–275쪽

**관련 실무 주제**

- [서비스 점검표](teamcenter-site-handover.md#check)
- [서비스 기동·종료 순서](teamcenter-site-handover.md#startstop)
- [서비스 스크립트와 crontab](teamcenter-site-handover.md#services)
- [모니터링 도구](teamcenter-site-handover.md#monitoring)
- [Jenkins 파이프라인 구조](teamcenter-site-handover.md#jenkins)
- [STG·운영 정기 배포 진행](teamcenter-site-handover.md#deploy-run)
- [현황 리포트 (사용자·접속·라이선스·볼륨)](teamcenter-site-handover.md#reports)
- [라이선스](teamcenter-site-handover.md#license)

## 3. 비상시 업무

> **작성 항목**　업무 매뉴얼에 기재되어 있지 않으며 상시 발생하지 않는 업무 / 업무명, 업무 설명, 업무 요청 배경

최초 보고에는 발생 시각, 마지막 정상 시점, 영향 테넌트와 업무, 우회 가능 여부를 포함합니다. 복구 작업 전 진행 중인 변환과 배치, 직전 배포 상태를 보전합니다. 다음 표의 시간은 과거 작업 사례의 기록입니다.

| 업무명 | 업무 설명 | 업무 요청 배경 |
| --- | --- | --- |
| 실제 재해 시 DR 전환 | 훈련 절차대로 선언 → 운영 AP 중지 → DR 기동 → DB failover·임시 라이선스(TcRA 포함) → DB·Preference 변경 → 서비스 기동·인덱스 동기화 → 사용자 확인 | 재해 발생 |
| Dispatcher 수동 Active-Standby 전환 | Dispatcher는 이중화가 안 돼 Active 복구 실패 시 Standby VM을 켜고 캐시 정리·기동·밀린 작업 재요청(약 35분) | DIS 서버 장애 |
| 서버 축소 (완료) | STG 12대 → 4대(2025-08), PRD EWEB→ENT·RWEB→RES 통합과 tcserver 50% 축소(2026-06~07, 테넌트별 런북) | 비용 절감 |
| PRD 서버 사양 조정 (완료) | 14일 최대 사용량 기준 사양 약 50% 축소, Java 힙 조정(2025-07, 월 비용 약 44% 절감) | 고객 비용 절감 요청 |
| OS 교체 (RHEL 7.9 → 8.9, 2025년) | 인프라 디스크 교체 후 서비스·마이크로서비스·crontab 재등록(하루 작업표). 이후 glibc 문제로 TcIdSortPath 적용 | OS(RHEL 7) 서비스 메인터넌스 기간 종료 |
| Teamcenter 버전 업그레이드 검증 | 14.3.6 → 2506·2512 Deployment Center 검증(2026-03~04, 오류 11건 기록), TC2606 STG 신규 환경·ITK 개발환경(2026-09) | 다음 버전 업그레이드 대비. 운영 업그레이드는 2027년 하반기 예정 |
| 신규 환경 구성 | 신규 서버 환경, 업그레이드·패치 검증 환경, Bitbucket 저장소·브랜치, CI/CD | 계열사 온보딩, 사전 검증 |
| 신규 Dashboard CI/CD 구성 (완료) | 고객 SI사가 구축한 신규 Dashboard 인터페이스 배포 구성 | 신규 Dashboard 도입. 인터페이스 영향도·추가 리소스 검증 필요 |
| SSO 도메인 WAF 제거 | TCP LB → HTTP LB 전환. 테넌트1 완료(4/10), 나머지는 계열사 사내 SSO https 전환 후(일정 미정) | 보안 구성 변경 |
| SSO 인증서·IdP 설정 변경 | SP 메타데이터 제공, 키·인증서 교환, 인증서 검증 런북으로 원인 분리(2026-09 TC2606 STG 사례) | 고객 SSO 허브 변경, 신규 환경 |
| 운영 라이선스 교체·재발급 | 외부 사업 라이선스 분리 후 신규 운영 라이선스 교체(2025-04), 3중화 서버 교체 순서, 서버 변경 시 CID 재발급, 미사용 라이선스 보관용 재발급(2026-12) | 라이선스 분리·서버 변경 |
| TcRA 업그레이드·재설치 | 14.3.1 업그레이드(2024-09), PRD는 메타데이터 업그레이드 20시간 소요로 신규 설치 전환, 커스텀 JSP·jar 재적용 | TcRA 버전 업 |
| 보안 버전 교체 | Tomcat 9.0.88 → 9.0.99(2025-11), Java 11.0.7 → 11.0.33.1(2026-12) | 보안점검·취약점 조치 |
| 자격 증명 교체 | SMTP email.pwf 재생성(2026-09), 빌드 서버·TSMS 비밀번호(2026-12), Docker 레지스트리 서비스 계정(2026-12 STG 검증, PRD는 2026-12-21 주 적용 예정) | 계정 정책·만료 |
| 긴급 패치·핫패치 | SSO 무한 로그인(Gateway 패치), Typed Global Search(.so 핫패치), darsi·tcgql 버전 업 | 특정 장애·결함 |
| Teamcenter AI 검증 환경 | AWS GPU 서버에 Ollama·OpenSearch를 올려 문서 Q&A 시험(2026-09) | TC AI 도입 검토. 운영 적용은 TC2412 이상 업그레이드·커스텀 소스 선행·추가 인프라·Indexing 필요 |
| 기술 검증 요청 (예정·검토) | Mendix PoC, UI/UX 개선, Office Online, Teams 연동, File Contents Indexing 환경 | 고객 VOC·신규 기능 검토 (Teams 연동은 TC2312 이상) |

| 실제 장애 단서 | 초동 진단과 대응 | 복구 확인·후속 보고 |
| --- | --- | --- |
| 신규 로그인 거절 또는 가용 서버 0 | ServerManager.log와 Console의 가용 수를 비교한다. DB·라이선스·라이브러리 오류 및 복제 VM의 중복 참가를 확인한다. | 새 세션의 할당과 반환을 확인한다. 이전 세션만 살아 있으면 복구 완료로 처리하지 않는다. |
| FSC 할당 실패 또는 All routes down | 할당 주소, Volume ID와 실제 마운트, 마스터·하위 FSC 경로를 나눈다. 기동 후 다시 실패한 시각을 확인한다. | 기존 파일 다운로드와 새 파일 저장·재열기를 따로 검증한다. 실패가 특정 볼륨에 한정되는지 보고한다. |
| 대용량 변환이 약 10분 뒤 실패 | 요청 ID로 Scheduler·Module·Client의 시각을 맞춘다. 실제 PDF가 뒤늦게 생기는지, 결과 저장이나 Dataset 연결에서 막혔는지 확인한다. | 동일 파일로 등록 결과와 사용자 열람을 확인한다. 뒤늦게 완료된 기존 요청을 확인한 후 미처리 건만 재요청한다. |
| 검색만 누락 | 직접 조회 권한, UID, 마지막 색인 구간과 Solr 복제 상태를 확인한다. 객체·기간·유형 순으로 영향 범위를 좁힌다. | 기준 개정과 경계 시각 앞뒤의 객체가 모두 검색되는지 확인하고 색인 지연이 해소된 시각을 남긴다. |
| 복제·재해 복구 | 원본 쓰기와 외부 연계를 통제한다. DB·볼륨의 복제 시점, Pool 식별자, 기동 대상과 중복 스케줄을 대조한다. | 사전 선정한 PMS·FMEA 데이터, 첨부와 검색을 확인한다. 복구본의 최신 변경과 복귀 중 발생한 차이를 보고한다. |

**OneNote 변환 PDF**

- 에러_장애 합본 4–13, 35–54, 59–82쪽
- 운영 합본 49–65, 435–439쪽
- 업그레이드와패치 006번 6–105쪽

**관련 실무 주제**

- [증상별 장애 목차](teamcenter-site-handover.md#error-map)
- [Pool Manager·tcserver](teamcenter-site-handover.md#pool)
- [Dispatcher](teamcenter-site-handover.md#dispatcher)
- [FMS·볼륨](teamcenter-site-handover.md#fms)
- [검색 (Solr·인덱서)](teamcenter-site-handover.md#search)
- [DR 전환](teamcenter-site-handover.md#dr)
- [복제 VM 정상화](teamcenter-site-handover.md#vm-clone)
- [로그·저널로 성능 분석](teamcenter-site-handover.md#logs)

## 4. 업무 절차서 또는 매뉴얼

> **작성 항목**　업무 절차서 또는 매뉴얼 공유 (제공 가능 시)

각 절차의 번호는 Google Drive의 OneNote 변환 PDF 기준입니다. 합본은 PDF 뷰어에 표시되는 쪽수, 세 자리 번호는 개별 파일명 앞 번호를 사용합니다.

| 절차 | 원문 위치 | 인수자가 직접 확인할 결과 |
| --- | --- | --- |
| 서버와 서비스 확인 | Configuration 합본 61–113쪽 · 운영 합본 18–46쪽 | 현행 서버 역할, 실제 설정 위치, 시작 순서와 첫 업무 응답을 확인한다. |
| 정기·긴급 배포 | 배포 합본 19–59쪽 · Configuration 합본 137–275쪽 | Job과 Ant 대상, 빌드와 전송, 실행 서버와 복귀할 파일을 연결한다. |
| 사용자·인증·라이선스 | 운영 합본 159–211, 271–300쪽 | 사용자 상태와 역할, SSO 복귀, 활성화 전후의 수량을 검증한다. |
| 파일·검색·변환 | 운영 합본 49–89쪽 · 에러_장애 합본 35–54, 78–82쪽 | 같은 객체에서 조회·다운로드·색인·결과 등록의 성공 여부를 분리한다. |
| TcRA 운영 | TCRA 합본 238–286쪽 | 관리 화면, 사용자 활성화, 라이선스 서버와 데이터 연결 결과를 확인한다. |
| 전환·패치·OS | 업그레이드와패치 006번 95–366쪽 · 007번 20–105쪽 · 008번 1–45쪽 | 백업 대상과 제품 갱신 순서, 기반 소프트웨어 호환성 및 서비스 재등록을 대조한다. |
| 장애 기록과 복구 | 운영 합본 242–251, 435–439쪽 | 요청별 로그와 사전 표본을 준비하고 실제 업무 검증 시각까지 복구 기록에 포함한다. |

인계 자료에는 업무별 상세 절차 43개와 본 인수인계서가 포함됩니다. 실제 서버 주소와 인증 정보, 승인 기록은 권한이 있는 내부 관리 대장에서 확인합니다.

**OneNote 변환 PDF**

- 배포·Configuration·운영·에러_장애·TCRA 합본 및 업그레이드와패치 개별 작업표

**관련 실무 주제**

- [OneNote 원본 지도](teamcenter-site-handover.md#onenote-map)
- [배포가 서버에서 하는 일](teamcenter-site-handover.md#deploy-internals)
- [버전 업그레이드 (Linux, TEM)](teamcenter-site-handover.md#upgrade)
- [패치 적용](teamcenter-site-handover.md#patch)
- [OS 교체 (RHEL 7.9 → 8.9)](teamcenter-site-handover.md#os-upgrade)
- [TcRA (Reporting & Analytics)](teamcenter-site-handover.md#tcra)

## 5. 현장 업무 수행을 위한 필수 지식 도메인

> **작성 항목**　현장 업무 수행을 위해 필수라고 생각하는 지식 도메인 소개

| 영역 | 알아야 할 것 | 쓰이는 곳 |
| --- | --- | --- |
| Teamcenter 4-Tier | 웹·Enterprise·Resource 티어, Pool Manager(Server Manager·MUX), tcserver, 클러스터 DB, 공식 기동·종료 순서 | 서비스 점검, 장애 대응 |
| Active Workspace·마이크로서비스 | AW Gateway, Microservice Framework(Eureka·Service Dispatcher), Docker Swarm·Stack, 이미지 레지스트리, AW Build·publish | 배포, 로그인·화면 장애 |
| FMS | FSC 마스터·로드밸런서·clientmap, 볼륨·임시 볼륨, Bootstrap URL, 메타데이터 캐시 | 파일 업로드·조회 장애 |
| 검색 | Solr Cloud + Zookeeper 쿼럼, TcFTSIndexer(objdata·structure sync, 대상별 재인덱싱), DB 파편화와의 관계 | 검색 누락, 인덱서 디스크 |
| Dispatcher | Scheduler·Module·Client, 번역기 배치, dcproxy, 2·4-tier, 수동 Active-Standby, dispatcher_util | 변환·비동기 처리 장애 |
| TcRA | 전용 Pool·메타데이터 DB·eQube 라이선스 서버, 사용자 Import, 라이선스 교체 | TcRA 점검·설정 |
| SSO·라이선스 | TcSS + SAML IdP 흐름, 키·인증서, ApacheDS 예외 계정, Siemens License Server 3중화·CID | 로그인 장애, 라이선스 교체 |
| DB | MSSQL 백업 정책·SQL Agent 잡, 통계·인덱스 리빌드, POM 스키마, 현황 쿼리 | 성능, 현황 리포트 |
| CI/CD | Jenkins(GKE)·빌드 서버, Bitbucket 브랜치·태그·핫픽스 전략, Ant 배포 XML, Admin 데이터 11종, Replay | 격주 배포, 핫픽스 |
| 커스터마이징 | BMIDE(a2sp)·코드 생성·패키징, ITK, SOA, 자체 REST·인터페이스 | 배포 영향도 판단 |
| 인프라 | GCP(VM·LB·알림), RHEL·systemd·init.d, glibc(TcIdSortPath), crontab, Windows 서비스, 접근제어 | 서버 작업, DR, OS 교체 |
| 설치·업그레이드 도구 | TEM(Updates Manager·Configuration Manager), Deployment Center, insweb·warPackager, bmide_manage_templates | 패치·업그레이드, 서버 이전·축소 |
| 모니터링·분석 | TSMS, Scouter, JMX, Management Console, syslog·저널(PJL) | 상시 점검, 성능 분석 |
| Teamcenter AI | Ollama, OpenSearch, Knowledge Base와 embed | AI 도입 검토 |

인수 역량 확인 예시

| 검증 과제 | 제시할 결과 |
| --- | --- |
| 한 요청의 경로 설명 | AW의 첫 요청, 웹 티어, Pool과 tcserver, DB 조회와 FMS 파일 전송을 구분하고 각 단계의 로그를 찾는다. |
| 배포 실패 범위 판단 | 로그에서 마지막 성공 단계와 첫 실패 지점을 지목한다. 스키마·Admin 변경이 이미 반영됐을 때 복구가 필요한 자산을 설명한다. |
| 비동기 작업 확인 | 동일 요청 ID로 변환 파일 생성과 결과 등록을 분리한다. 색인 지연과 권한 누락을 대표 UID로 구별한다. |
| 복구 훈련 결과 보고 | 복제 기준 시각, 서비스 기동, 업무 검증, 데이터 차이와 미처리 건을 한 시간표에 작성한다. |

**OneNote 변환 PDF**

- 아키텍처 합본 67–86쪽
- 운영 합본 49–89, 435–439쪽
- 에러_장애 합본 35–54, 89–96쪽

**관련 실무 주제**

- [웹 티어·Tomcat](teamcenter-site-handover.md#web)
- [Microservice·Docker](teamcenter-site-handover.md#microservice)
- [SSO (TcSS + SAML)](teamcenter-site-handover.md#sso)
- [DB (MSSQL)](teamcenter-site-handover.md#db)
- [개발 환경 (BMIDE·ITK)](teamcenter-site-handover.md#dev-env)
- [Teamcenter AI 검증 환경](teamcenter-site-handover.md#ai)

## 확인 후 기입할 항목

- [ ] PRD 테넌트별 최종 DIS·TCR 대수와 공용 장비의 합산 범위를 최신 VM 대장으로 확인
- [ ] 기술 지원 중 담당 미정인 외부 사업 지원과 성능 분석의 인계 책임 역할 확인
