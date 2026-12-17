# L사 Polarion 실무 인수인계

> [Polarion 웹 페이지](https://jungsuplee-hub.github.io/whatis/#siemens/polarion) · [전체 PDF 자료별 정리](polarion-pdf-index.md) · [인수인계서 5개 항목](polarion-handover-report.md)

## 목차

- **01 시작하기**
  - [담당 업무와 협업 범위](#role)
  - [시스템과 서버 구성](#env)
  - [접속 경로와 포트](#ports)
  - [설치 경로와 설정 파일 지도](#paths)
  - [운영 일정과 인계 기록](#calendar)
  - [사용량과 서버 용량 산정](#sizing)
- **02 매일 운영**
  - [업무 전 서비스 점검표](#check)
  - [서비스 기동·종료 순서](#startstop)
  - [정기 작업(crontab)](#cron)
  - [로그인 집계와 사용량 보고](#usage)
  - [예약 작업의 실행 이력](#jobs)
  - [로그 위치와 진단 자료 수집](#logs)
  - [라이선스 할당과 갱신](#license)
  - [Linux에서 부하와 파일 한도 확인](#linux-tools)
  - [자동 복구와 정상 중지 구분](#systemd)
  - [노드별 모니터링과 지연 구간 찾기](#monitor)
- **03 배포와 개발**
  - [격주 배포 전후 확인](#deploy-run)
  - [Jenkins와 Ant 배포 구조](#jenkins)
  - [Git 커밋과 Work Item 연결](#dev)
  - [확장 기능과 별도 라이선스](#extensions)
  - [핫픽스와 성능 회귀 시험](#hotfix)
  - [Eclipse에서 플러그인 빌드와 실행](#build-dev)
  - [Jira 동기화에서 댓글 중복 구분](#jira-sync)
  - [개발 이슈와 배포 브랜치 추적](#branch)
  - [예약 작업의 변경·실패·복구](#dev-job)
- **04 서버별 구성과 연동**
  - [Apache와 로드밸런서](#web)
  - [노드 설정과 로컬 캐시](#node)
  - [공유 설정과 외부 첨부](#shared)
  - [Coordinator와 클러스터 상태](#coordinator)
  - [SVN 저장소와 리비전 확인](#svn)
  - [로컬 PostgreSQL과 Shared DB](#db)
  - [SSO 등록과 메타데이터 변경](#sso)
  - [이미지·문서 변환과 PDF 한글](#convert)
  - [REST API와 Swagger UI](#rest)
  - [검색·편집·첨부 한도 구분](#config-limits)
  - [외부 첨부 전환과 원복 시험](#attachment-switch)
  - [저장소 경로와 복구 범위](#repo-admin)
  - [PostgreSQL 지연과 정리 작업](#db-maint)
  - [기동 뒤 별도 DB 인덱스 확인](#custom-index)
  - [메일 알림과 STARTTLS 확인](#mail)
  - [Resource Traceability와 코드 연결](#rt)
- **05 장애 대응**
  - [증상별 장애 목차](#ts-index)
  - [Starting 멈춤과 클러스터 오류](#startup)
  - [로그인 실패와 세션 종료](#login)
  - [문서 지연과 Export 시간 초과](#slow)
  - [긴 GC와 Too many open files](#gc)
  - [프로젝트 생성·이동 오류](#svn-access-dash)
  - [2606에서 access 저장 실패](#svn-access-put)
  - [권한 변경 직후 SVN CPU 급등](#svn-cpu)
  - [DB 인증과 읽기 권한 오류](#db-error)
  - [Support Center와 IR 인계](#ir)
  - [로그아웃 시각과 세션 전파](#session)
  - [캐시 초기화 실패와 문서 편집 지연](#cache-check)
  - [프로젝트 표시 해제 후 조회 누락](#project-error)
  - [다른 환경의 지원 사례 적용 기준](#case-notes)
- **06 설치와 업그레이드**
  - [단일 설치와 클러스터 준비](#install)
  - [2404 → 2606 업그레이드](#upgrade-2606)
  - [2606 업그레이드 중 만난 오류 5건](#upgrade-2606-errors)
  - [신규 VM 전환 당일 작업 순서](#bluegreen)
  - [노드 복제 전후 점검](#node-clone)
  - [검색 누락과 Reindex 소요 시간](#reindex)
  - [설치판별 OS와 Java 확인](#platform)
- **07 이관과 복구**
  - [SVN 백업과 증분 이관](#incremental)
  - [Codebeamer 이관 검토와 추적성](#migration)
  - [복귀 판단과 연간 DR 훈련](#dr)
  - [서로 다른 버전의 클러스터 분리](#cluster-cutover)
- **08 자료와 확인 사항**
  - [전체 PDF 자료별 정리](#onenote-map)
  - [인계 때 다시 확인할 사항](#scope)
- **09 사용자와 프로젝트**
  - [Work Item 작성과 승인](#work-items)
  - [LiveDoc 재사용과 버전 비교](#live-docs)
  - [요구사항부터 테스트 판정까지](#review-test)
  - [프로젝트 개설과 권한 확인](#project-admin)
- **10 운영 이력과 검증**
  - [REST 안정성 시험의 요청 조건](#rest-test)
  - [데이터 불일치와 이력 생성 지연](#history)
  - [회의 안건과 미결 지원 건 인계](#meeting)

## 01 시작하기

<a id="role"></a>

### 담당 업무와 협업 범위

_공통 아키텍트가 맡은 일곱 가지 업무와 ALM 운영팀, 인프라팀, 제품 지원팀의 역할을 구분합니다._

**이럴 때 봅니다**　인수 첫날, 무엇을 넘겨받는지 범위를 확인할 때

공통 아키텍트는 Polarion과 Teamcenter의 인프라를 함께 맡습니다. Polarion에서 요청을 받으면 먼저 환경, 프로젝트, 발생 시각, 영향받은 사용자 범위를 기록합니다. 사용자 한 명의 권한 문제와 서비스 전체 장애를 구분하는 출발점입니다.

| 업무 | 내용 |
| --- | --- |
| 1. 모니터링·분석 | 출근 직후 서버 상태 점검. Scouter(APM), top, 로그, 디스크 사용량 확인. 부하가 생기면 로드밸런서에서 노드를 조정하고 main 로그와 GC 로그를 분석 |
| 2. Support Center | Siemens Support Center 문의(R&D 에스컬레이션 포함) 등록과 진행 관리 |
| 3. 라이선스 | 라이선스 현황 관리, 교체·노드 수 변경 작업 |
| 4. 배포 | 정기 배포 때 인프라 작업 진행. 인프라 작업이 없어도 수동 배포가 필요하면 지원. 배포 서버와 Jenkins 소스(jenkinsfile, build.xml 등) 관리 |
| 5. 패치·업그레이드 | hotfix를 포함한 솔루션 패치, 버전 업그레이드 지원 |
| 6. 문서 관리 | 고객 협업 공간의 솔루션 아키텍처 문서와 실제 서버 구성을 일치시킨다. |
| 7. 주변 서버 | 이미지 변환 서버(ImageMagick), 문서 변환 서버(Tc Visualization) 서비스 관리 |

| 협업 대상 | 함께 결정할 일 | 인계할 기록 |
| --- | --- | --- |
| ALM 운영 담당 | 대표 프로젝트와 검증 계정, 재현 절차 | Work Item 번호를 가린 화면, 기대 결과와 실제 결과 |
| 고객 인프라 담당 | VM·디스크·LB·Cloud SQL 변경과 복귀 시점 | 승인된 작업 시간, 전후 상태, 남은 조치 |
| 운영 리더·Siemens 지원 | 영향도, 지원 요청과 후속 결함 추적 | 지원 건 상태, 다음 확인일, 고객 공지 담당 |

> 💡 **팁** 기존 인수인계서에 기록된 사용자는 약 1만 명, 동시접속자는 약 100명입니다. 하루 로그인 건수나 세션 수를 그대로 사용자 수로 보고하지 않습니다.

**관련 절차**

- [시스템과 서버 구성](#env)
- [운영 일정과 인계 기록](#calendar)
- [업무 전 서비스 점검표](#check)
- [프로젝트 개설과 권한 확인](#project-admin)
- [Work Item 작성과 승인](#work-items)

**출처**

- PDF · 할일 › 004 업무 하고있는일 · 2024-10-17
- 기존 인수인계서 · 담당자 확인 사항 (2026-12-17)

**PDF별 요약**

- [기타 › 008 운영 작업용 PC 전환 메모](polarion-pdf-index.md#folder-10-008)
- [할일 › 004 실무 담당 범위](polarion-pdf-index.md#folder-13-004)

<a id="env"></a>

### 시스템과 서버 구성

_2606 전환 자료에 나온 한 환경의 서버 수량, 각 역할과 요청 경로를 연결합니다._

**이럴 때 봅니다**　장애 범위를 판단하거나 작업 대상 서버를 고를 때

브라우저 요청은 GCP의 TCP 로드밸런서와 Shared Services의 Apache를 거쳐 한 애플리케이션 노드로 갑니다. 그 뒤의 경로는 작업마다 다릅니다. 저장은 SVN, 검색은 노드의 색인, 라이선스 확인은 Coordinator부터 추적합니다.

| 역할 | 2606 전환 계획 예시 | 하는 일 |
| --- | --- | --- |
| Each Node | 2대 | Polarion 애플리케이션(내장 Tomcat), 노드별 PostgreSQL(postgresql-polarion), Apache |
| Shared Services | 2대 + NLB | Apache 로드밸런서(loadbalancer.conf), 공유 설정 /polarion/shared |
| SVN | 1대 + NLB | Apache + Subversion 1.14(WebDAV)와 svnserve. 저장소 /svn_repo/repo |
| Coordinator | 2대 + NLB | 클러스터 조정(ZooKeeper), 라이선스, Notification 서비스 |
| Shared DB | GCP Cloud SQL | 2606부터 필요한 시스템 DB(sharedPG) |

- 공유 설정과 외부 첨부 저장소는 마운트 대상을 따로 관리합니다. Coordinator의 /polarion 적용 범위는 전환 절차와 사전 점검표의 표현이 다르므로 현행 마운트 대장으로 확정합니다.
- 운영(PRD)과 검증(STG), 계열사 환경은 작업 창과 데이터량이 다릅니다. 한 환경의 서버 수와 재색인 시간을 다른 환경에 그대로 적용하지 않습니다.
- 과거 6노드 기록과 일부 집계 작업의 대상 수가 다릅니다. 현재 대수는 인프라 대장으로 확인하세요.

| 시기 | 버전·스택 |
| --- | --- |
| 2024년 전환 전 | Polarion 22 R2, 내장 Tomcat과 노드별 PostgreSQL |
| 2024-09 | 신규 VM으로 2404 전환(Blue/Green 방식, “신규 VM 전환 당일 작업” 참고) |
| 2026 | 2404 → 2606 전환 기록. RHEL 9 계열, JDK 21, Shared DB를 준비한 사례 |

| 연계·주변 시스템 | 알아둘 점 |
| --- | --- |
| Import 서버(이미지·문서 변환) | ImageMagick, Office/Tc Visualization 변환. 노드의 polarion 계정 SSH 공개키로 접속하므로 노드를 새로 만들면 키를 다시 등록 |
| APM | Scouter(/engn/scouter), 일부 환경은 Tuna(/engn/tuna). 에이전트 옵션은 /opt/polarion/etc/config.sh |
| 접근제어 솔루션 | 서버 IP가 바뀌면 재시작해야 반영 |
| SSO | SAML 방식(Azure 메타데이터 포함). 설정은 authentication.xml |
| 배포 | Jenkins(jenkinsfile, build.xml, build_common.xml)로 extension·커스텀 플러그인 배포 |
| 기타 | SMTP 알림, DLMS 연계용 인증서, REST API·swagger-ui, Nextedy(Gantt), PlantUML |

**관련 절차**

- [Apache와 로드밸런서](#web)
- [공유 설정과 외부 첨부](#shared)
- [Coordinator와 클러스터 상태](#coordinator)
- [사용량과 서버 용량 산정](#sizing)
- [설치판별 OS와 Java 확인](#platform)

**출처**

- PDF · 02.설치관련 › 006 2404 → 2606 업그레이드 · 7–9쪽
- PDF · 02.설치관련 › 003 Multi Instance 설치 · 서버 역할
- PDF · 03.운영관련 › 002 Polarion 관련 · 50쪽
- PDF · 02.설치관련 › 005 신규 설치 전환 기록 · 42–51쪽
- 기존 인수인계서 · 담당자 확인 사항 (2026-12-17)

**PDF별 요약**

- [01.Architecture › 003 R&D 클러스터 설명](polarion-pdf-index.md#folder-1-003)
- [01.Architecture › 004 현장 구성도 참조](polarion-pdf-index.md#folder-1-004)
- [01.Architecture › 006 클러스터 매뉴얼 메모](polarion-pdf-index.md#folder-1-006)
- [01.Architecture › 013 현장 ALM 아키텍처](polarion-pdf-index.md#folder-1-013)

<a id="ports"></a>

### 접속 경로와 포트

_방화벽 요청이나 연결 장애를 볼 때 쓰는 서비스별 포트입니다._

**이럴 때 봅니다**　방화벽 요청, 연결 실패 원인 분리

| 서비스 | 포트 | 용도 |
| --- | --- | --- |
| Apache | 80 / 443 | HTTP / HTTPS 기본 |
| Apache(노드·SVN) | 8080 | L사 환경은 노드와 SVN의 Apache를 8080으로 바꿔 사용. LB workerUrl과 저장소 URL이 :8080 |
| Tomcat | 8443 | HTTPS 커넥터 설정 예시 |
| Polarion | 8887 | Polarion Controls(시작·종료 제어) |
| Polarion | 8889 | AJP. Apache에서 내장 Tomcat으로 넘기는 내부 구간. LB의 HTTP worker 주소와 구별 |
| PostgreSQL | 5433 (일부 5432) | 노드 로컬 DB와 Shared DB 구분. 서비스의 실제 연결 설정 확인 |
| Coordinator | 2181 | ZooKeeper. 클러스터 조정과 라이선스 통신 |
| SVN | 3690 | svnserve 데몬 |
| Collaboration | 40608 | Collaboration Notification |

> ⚠️ **주의** 현장 기록에 등장한 포트 예시입니다. 방화벽을 바꾸기 전 출발지와 목적지, 연결 방향, TLS 종료 지점, 실제 수신 프로세스를 대조합니다. 8887 바인딩 오류는 포트 점유와 호스트 이름 해석을 함께 확인합니다.

**관련 절차**

- [Apache와 로드밸런서](#web)
- [Starting 멈춤과 클러스터 오류](#startup)
- [로컬 PostgreSQL과 Shared DB](#db)

**출처**

- PDF · 01.Architecture › 005 Port 정보
- PDF · 02.설치관련 › 004 설치 & 업그레이드 시 확인할 사항 · 27쪽
- PDF · 06. Trouble Shooting › 001 Polarion 관련 · 27쪽

**PDF별 요약**

- [01.Architecture › 005 서비스 포트 목록](polarion-pdf-index.md#folder-1-005)

<a id="paths"></a>

### 설치 경로와 설정 파일 지도

_어떤 설정이 어느 서버의 어느 파일에 있는지 한 표로 모았습니다._

**이럴 때 봅니다**　설정을 바꾸거나 업그레이드 전에 백업 대상을 고를 때

| 경로 | 서버 | 내용 |
| --- | --- | --- |
| /opt/polarion/etc/polarion.properties | Node·Coordinator | 노드별 설정(nodeId, workerUrl, controlHostname, calc.base.url, DB·SVN 연결) |
| /polarion/shared/etc/polarion.properties | Shared | 클러스터 공통 설정 |
| /opt/polarion/etc/config.sh | Node·Coordinator | JDK 경로(JDK_HOME, v_default_JDK), 메모리, APM 에이전트 옵션 |
| /opt/polarion/polarion/configuration/ | Node | 로그 설정, 고객 연계용 별도 속성 파일 |
| /opt/polarion/polarion/extensions/ | Node | 설치한 extension |
| /opt/polarion/polarion/plugins/ | Node | 자체 개발 플러그인(업그레이드 때 따로 백업) |
| /opt/polarion/polarion/license/users | Coordinator | 라이선스 사용자 할당 |
| /polarion/shared/data/svn/ | Shared | passwd, passwd_credentials, access(SVN 권한) |
| /polarion/shared/etc/secrets-manager/ | Shared | 2606 secrets manager 설정(secrets-manager-config.json) |
| /opt/polarion/data/workspace/ | Node | polarion-data(index, cache, attachments-cache), .config, .metadata |
| /opt/polarion/data/workspace/cluster-data/<클러스터명>/ui-data | Coordinator | 클러스터 UI 데이터(전환 때 복사) |
| /opt/polarion/data/ 아래 DB 데이터 경로 | Node | 서비스와 DB가 가리키는 data_directory 확인. 기록 시점마다 폴더 표기가 다름 |
| /opt/polarion/data/logs/main | Node | log4j-*.log (main 로그) |
| /var/log/polarion/polarion.log | Node·Coordinator | 기동 로그 |
| /etc/httpd/conf/httpd.conf, /etc/httpd/conf.d/ | 전 서버 | polarion.conf, loadbalancer.conf(Shared), polarionSVN.conf·mod_rewrite.conf(SVN), mod_security.conf, 00-mpm.conf |
| /etc/systemd/system/svnserve.service | SVN | svnserve 서비스 |
| /svn_repo/repo | SVN | SVN 저장소 본체 |
| /polarion/BACKUP/ | Node | 고객 전용 스크립트와 결과(LOGINUSER, LICENSEUSER, LOGS/MAINLOG_BACKUP, LOGS/connect_check) |
| /var/www/html | Shared | 에러 페이지 등 정적 파일(VM 교체 때 복사) |
| /opt/polarion/data/.ssh | Node | polarion 계정 SSH 키(Import 서버 접속용) |

> 💡 **팁** 변경 전에는 서버 역할과 파일 경로, 기존 소유자·권한, 변경 사유를 함께 기록합니다. 노드마다 달라야 하는 식별자와 모든 노드에 같아야 하는 공통 설정을 구분해 비교하세요.

**관련 절차**

- [노드 설정과 로컬 캐시](#node)
- [공유 설정과 외부 첨부](#shared)
- [노드 복제 전후 점검](#node-clone)

**출처**

- PDF · 01.Architecture › 001 polarion 폴더구조
- PDF · 03.운영관련 › 001 Configuration 파일정보
- PDF · 02.설치관련 › 008 사전작업 · 5–50쪽
- PDF · 05.Configuration › 004 서버별 Configuration

**PDF별 요약**

- [01.Architecture › 001 폴더 구조](polarion-pdf-index.md#folder-1-001)
- [02.설치관련 › 003 다중 인스턴스와 역할별 설정 예제](polarion-pdf-index.md#folder-2-003)
- [02.설치관련 › 008 증분 전환 전 준비](polarion-pdf-index.md#folder-2-008)
- [02.설치관련 › 014 서비스별 폴더와 설정 파일](polarion-pdf-index.md#folder-2-014)
- [03.운영관련 › 001 설정 파일 정보와 주요 속성](polarion-pdf-index.md#folder-3-001)
- [05.Configuration › 004 운영 환경의 서버별 설정 비교](polarion-pdf-index.md#folder-5-004)
- [05.Configuration › 005 서버 설정 경로 안내](polarion-pdf-index.md#folder-5-005)

<a id="calendar"></a>

### 운영 일정과 인계 기록

_아침 점검부터 주간 보고, 격주 배포, 연간 훈련까지 결과를 어디에 남기는지 정리합니다._

**이럴 때 봅니다**　일정을 넘겨받거나 다음 작업 창을 잡을 때

| 시점 | 담당 업무 | 확인할 결과 |
| --- | --- | --- |
| 매일 업무 전 | 가용성·오류·디스크와 야간 작업 확인 | 빠진 노드나 집계 파일, 전일 대비 느린 요청 |
| 월요일 새벽 | SVN pack, 로그 정리 | 종료 상태, 저장 공간, 다음 백업과 겹치는지 |
| 화요일 09:30 | ALM 운영 정기회의 | 사용자 영향, 지원 건 진척, 다음 담당자와 일정 |
| 격주 목요일 저녁 | 정기 배포와 인프라 지원 | 대상 버전, 검증 결과, 변경 기록과 복귀 판단 |
| 연 1회 | 장애·DR 모의 훈련 | 대상 환경, 실제 복구 시간, 보완 과제 |
| 발생할 때 | 라이선스 교체, 긴급 패치, IR 후속 조치 | 담당자, 승인 상태와 다음 확인일 |

> 💡 **팁** 운영인력 표의 22시는 과거 배포 시간입니다. 실제 시작·종료 시간과 변경 동결 기간은 이번 작업 승인서에서 확인합니다.

**교대 시 남길 한 줄**

```
환경 / 발생·확인 시각 / 사용자 영향 / 마지막 정상 시점 / 조치와 검증 결과 / 다음 담당·기한
```

**관련 절차**

- [정기 작업(crontab)](#cron)
- [격주 배포 전후 확인](#deploy-run)
- [복귀 판단과 연간 DR 훈련](#dr)

**출처**

- PDF · 할일 › 004 업무 하고있는일 · 2024-10-17
- 기존 인수인계서 · 담당자 확인 사항 (2026-12-17)
- PDF · 02.설치관련 › 005 업그레이드(신규설치) · 28–41쪽
- PDF · 회의 › 002 ALM 운영 정기회의

**PDF별 요약**

- [할일 › 004 실무 담당 범위](polarion-pdf-index.md#folder-13-004)
- [회의 › 002 ALM 운영 정기회의](polarion-pdf-index.md#folder-14-002)

<a id="sizing"></a>

### 사용량과 서버 용량 산정

_접속자 수와 저장소 성장 속도는 서로 다른 자원을 사용합니다. 두 조건을 같은 기간에 측정합니다._

**이럴 때 봅니다**　증설 요청을 받았거나 버전 전환 전에 장비를 검토할 때

| 대상 | 수집할 값 | 판단 기준 |
| --- | --- | --- |
| 사용자 | 등록·실제 접속·피크 동시 사용자, 배치 실행 시간 | 사용자 총수로 동시 처리량을 계산하지 않습니다. |
| 앱 노드 | 같은 시간의 활성 요청, CPU, GC 정지 시간과 분포 | 한 노드에만 지연이 몰리면 LB 배정과 세션 고정을 먼저 봅니다. |
| Coordinator | 참가 노드와 연결 변동, 조정 서비스 응답 | 참가·이탈 시점과 지연이 겹치는지 확인합니다. |
| Shared와 SVN | 리비전 증가량, 저장공간, 읽기·쓰기 지연 | 색인과 백업이 겹치는 시각에 I/O 대기가 늘어나는지 봅니다. |
| DB | 장시간 쿼리 수, 디스크 임시 파일, 동시 연결 | 요청 한 건의 메모리 설정을 바꾸기 전에 동시 실행 수를 반영합니다. |

> 💡 **팁** 현장 검토서와 ATS 검토에는 같은 관측 구간이 있습니다. 보고서마다 집계한 수치를 합산하면 사용량이 부풀려집니다.

**관련 절차**

- [시스템과 서버 구성](#env)
- [노드별 모니터링과 지연 구간 찾기](#monitor)
- [PostgreSQL 지연과 정리 작업](#db-maint)

**출처**

- PDF · 01.Architecture › 007 2606 서버 용량과 지원 조건 · 18–31쪽
- PDF · 01.Architecture › 008 서버 용량과 두 차례의 아키텍처 검토 · 22–54쪽
- PDF · 01.Architecture › 009 ATS 인프라 검토 결과 · 7–26쪽

**PDF별 요약**

- [01.Architecture › 007 2606 서버 용량과 지원 조건](polarion-pdf-index.md#folder-1-007)
- [01.Architecture › 008 서버 용량과 두 차례의 아키텍처 검토](polarion-pdf-index.md#folder-1-008)
- [01.Architecture › 009 ATS 인프라 검토 결과](polarion-pdf-index.md#folder-1-009)

## 02 매일 운영

<a id="check"></a>

### 업무 전 서비스 점검표

_접속, 읽기, 저장, 검색, 첨부, 야간 작업을 확인해 첫 장애 구간을 찾습니다._

**이럴 때 봅니다**　출근 직후, 점검 종료 전, 사용자에게 복구를 알리기 전

| 점검 | 정상으로 보는 근거 | 다르면 먼저 볼 곳 |
| --- | --- | --- |
| 서비스·디스크 | 대상 프로세스가 살아 있고 공유 경로가 예상 장치에 연결됨 | 기동 로그, 남은 용량과 inode, 마운트 |
| 대표 URL과 로그인 | 로그인 후 첫 화면이 뜨며 반복 인증이 없음 | Apache 상태 코드, SAML, 라이선스 |
| 프로젝트와 문서 | 기준 Work Item과 LiveDoc이 같은 권한으로 열림 | SVN 읽기와 마지막 처리 리비전 |
| 저장과 검색 | 승인된 테스트 항목의 변경 이력이 보이고 검색 결과에도 반영됨 | 저장 실패는 SVN, 검색 누락은 노드 색인 |
| 첨부와 변환 | 기존 첨부를 내려받고 표본 문서를 변환할 수 있음 | 외부 저장소와 변환 서버를 분리 점검 |
| 모니터링 | Scouter의 Active Service와 XLog가 평소 같은 시간대 범위에 있음 | 한 노드에 몰린 요청, GC, 전날 배포 |
| 야간 작업 | 예정된 노드마다 전날 파일이 있고 실행 결과가 남음 | crontab, log4j-jobs, 결과 적재 시각 |

**Linux에서 상태만 확인하는 예시 · 애플리케이션 노드**

```
systemctl is-active httpd postgresql-polarion polarion
df -h /opt/polarion /polarion
df -i /opt/polarion
findmnt -T /polarion/shared
```

> ⚠️ **주의** 운영에서 쓰기 시험은 사전 승인된 검증 영역에 한정합니다. 권한이 없으면 최근 정상 저장 이력과 실제 요청자의 확인 결과를 기록합니다.

**관련 절차**

- [증상별 장애 목차](#ts-index)
- [로그 위치와 진단 자료 수집](#logs)
- [로그인 집계와 사용량 보고](#usage)
- [노드별 모니터링과 지연 구간 찾기](#monitor)
- [Linux에서 부하와 파일 한도 확인](#linux-tools)

**출처**

- PDF · 할일 › 004 업무 하고있는일 · 2024-10-17
- PDF · 03.운영관련 › 010 L사 관련 설정 · 22–31쪽
- PDF · 03.운영관련 › 006 로그관련 · 5–7쪽

**PDF별 요약**

- [02.설치관련 › 004 설치·업그레이드 확인 항목 25개](polarion-pdf-index.md#folder-2-004)

<a id="startstop"></a>

### 서비스 기동·종료 순서

_서버 간 순서와 한 서버 안의 서비스 순서를 구분하고, 실제 요청이 가능한지 확인합니다._

**이럴 때 봅니다**　정기 점검, 패치, 재기동

아래 순서는 22R2에서 2404로 전환할 때의 전체 정지 사례입니다. 한 노드만 정비할 때는 다른 노드의 여유를 확인하고 대상에 새 요청이 들어오지 않게 한 뒤 기존 요청이 끝날 때까지 기다립니다.

| 서버 | 종료 순서 | 기동 순서 |
| --- | --- | --- |
| Node | polarion → postgresql-polarion → httpd | httpd → postgresql-polarion → polarion |
| Shared | httpd | httpd |
| SVN | svnserve → httpd | httpd → svnserve |
| Coordinator | polarion → httpd | httpd → polarion |

전체 종료는 Node → Shared → SVN → Coordinator, 기동은 Coordinator → SVN → Shared → Node 순서였습니다. 2606에서는 시작 전에 Shared DB 연결과 공유 마운트도 확인합니다.

**Node 종료 예시**

```
sudo systemctl stop polarion
sudo systemctl stop postgresql-polarion
sudo systemctl stop httpd
```

**Node 기동하며 로그 보기**

```
sudo systemctl start httpd
sudo systemctl start postgresql-polarion
sudo systemctl start polarion && tail -1000f /var/log/polarion/polarion.log
```

1. **시작 완료를 확인합니다**
   프로세스 상태와 기동 로그의 마지막 단계, Coordinator에 등록된 노드 수를 함께 봅니다.
2. **한 노드씩 트래픽을 돌립니다**
   대표 문서와 첨부를 열고 LB 오류율을 확인합니다. 이상이 있으면 나머지 노드의 변경을 보류합니다.

> ⚠️ **주의** VM 교체 때 바꾼 자동 기동 상태는 원래 값으로 복원합니다. 정기 재기동마다 모든 서비스의 자동 시작 설정을 일괄 변경하지 않습니다.

**관련 절차**

- [업무 전 서비스 점검표](#check)
- [Starting 멈춤과 클러스터 오류](#startup)
- [Coordinator와 클러스터 상태](#coordinator)
- [자동 복구와 정상 중지 구분](#systemd)

**출처**

- PDF · 02.설치관련 › 005 업그레이드(신규설치) · 42–44쪽
- PDF · 03.운영관련 › 008 서비스 시작 과 종료 · 1쪽

**PDF별 요약**

- [03.운영관련 › 008 서비스 시작·종료와 디스크 복제](polarion-pdf-index.md#folder-3-008)

<a id="cron"></a>

### 정기 작업(crontab)

_운영 기록에 남은 서버별 실행 시각과 VM을 바꾼 뒤 다시 확인할 항목입니다._

**이럴 때 봅니다**　VM 교체·복제, 노드 추가, 업그레이드 후 점검

| 서버 | 주기 | 작업 |
| --- | --- | --- |
| SVN (root) | 매주 월 03:30 | /root/bin/svnpack.sh → svnadmin pack /svn_repo/repo |
| SVN (root) | 매주 월 04:30 | /root/bin/alm_delete_logs.sh (로그 정리) |
| SVN (root) | 매일 00:15 | /opt/polarion/bin/move_old_access_files.sh (하루 지난 access 백업 파일 이동) |
| SVN (root) | 매분(+40초) | /polarion/BACKUP/LOGS/connect_check/ 아래 연결 점검 스크립트 |
| 각 Node | 매일 05:00 | /polarion/BACKUP/LOGINUSER/makeUserLoginDataText2024.sh (전날 named 사용자 로그인 집계) |
| Node1 | 매일 10:05 | /polarion/BACKUP/LOGINUSER/sh/insertLoginUserGCPDB.sh (로그인 집계를 GCP DB에 적재) |
| Node1 | 매일 15:05 | /polarion/BACKUP/LICENSEUSER/sh/insertUserUsageGCPDB.sh (라이선스 사용량 적재) |

교체 전후 같은 실행 주체의 crontab, 시간대, 스크립트 위치, 출력 폴더 권한을 대조합니다. 원본에서 주석 처리된 자동 재시작·백업 작업은 중단 사유와 대체 작업부터 확인합니다.

**현재 실행 주체에 등록된 일정 확인**

```
crontab -l
systemctl list-timers --all
```

> ⚠️ **주의** SVN pack은 일부 환경에서만 확인된 일정입니다. 다른 환경에 옮기기 전 저장소 형식, I/O 여유, 백업 일정을 확인합니다.

**관련 절차**

- [로그인 집계와 사용량 보고](#usage)
- [예약 작업의 실행 이력](#jobs)
- [SVN 저장소와 리비전 확인](#svn)

**출처**

- PDF · 02.설치관련 › 005 업그레이드(신규설치) · 28–29, 39쪽
- PDF · 03.운영관련 › 002 Polarion 관련 · 50–53쪽
- PDF · 06. Trouble Shooting › 005 업그레이드후 · 2–3쪽

**PDF별 요약**

- [02.설치관련 › 005 신규 VM으로 이전한 작업표](polarion-pdf-index.md#folder-2-005)

<a id="usage"></a>

### 로그인 집계와 사용량 보고

_전날 로그인, 라이선스 사용량, 현재 접속 세션은 서로 다른 지표입니다._

**이럴 때 봅니다**　집계가 비었거나 보고서의 사용자 수가 관리 화면과 다를 때

| 시각·대상 | 입력과 결과 | 이상 징후 |
| --- | --- | --- |
| 05:00 · 각 노드 | 전날 named ALM 로그인 로그에서 노드별 파일 생성 | 파일명 날짜가 오늘이거나 교체한 노드만 누락 |
| 10:05 · 지정 노드 | 전날 로그인 집계 파일을 보고용 DB에 적재 | 파일은 있지만 적재일이 갱신되지 않음 |
| 15:05 · 지정 노드 | 라이선스 사용량을 별도 적재 | 로그인 자료만 갱신됨 |
| 조회 시점 · Active | 아직 만료되지 않은 세션 | 유휴 세션이 길면 실제 활동 인원보다 크게 보임 |

1. **누락과 무사용을 구별합니다**
   노드별 원본 로그, 압축·회전 시각, 추출 결과의 행 수를 같은 날짜로 비교합니다.
2. **중복 적재를 막습니다**
   다른 노드로 이동한 사용자와 재로그인 건의 집계 기준을 확인합니다. 이미 처리된 날짜라면 재실행 전에 중복 처리 방식을 확인합니다.

> 💡 **팁** 일별 사용자 수를 구할 때는 기간과 식별 기준을 명시하고, 보고에는 개인별 로그인 원문 대신 합계를 사용합니다.

**관련 절차**

- [정기 작업(crontab)](#cron)
- [라이선스 할당과 갱신](#license)
- [로그인 실패와 세션 종료](#login)
- [예약 작업의 변경·실패·복구](#dev-job)

**출처**

- PDF · 02.설치관련 › 005 업그레이드(신규설치) · 39쪽
- PDF · 03.운영관련 › 007 라이선스 관련 · 4–9쪽
- PDF · 03.운영관련 › 010 L사 관련 설정 · 13쪽
- 기존 인수인계서 · 담당자 확인 사항 (2026-12-17)

**PDF별 요약**

- [01.Architecture › 017 과금 정보 등록 스케줄러](polarion-pdf-index.md#folder-1-017)
- [03.운영관련 › 007 라이선스 갱신과 수량 확인](polarion-pdf-index.md#folder-3-007)

<a id="jobs"></a>

### 예약 작업의 실행 이력

_운영체제의 cron과 Polarion 클러스터 내부 Job을 구분합니다._

**이럴 때 봅니다**　동기화가 누락되거나 같은 작업이 두 번 실행된 것으로 보일 때

1. **실행 주체를 찾습니다**
   서버의 cron 항목인지 애플리케이션 Scheduler 항목인지 확인하고, 예약 시각과 시간대를 기록합니다.
2. **실행 노드를 찾습니다**
   전체 노드의 log4j-jobs에서 작업명과 runs in cluster node를 찾습니다. Worker 표기와 시작·종료 시각을 묶어 같은 실행을 추적합니다.
3. **완료와 반영을 구분합니다**
   종료 로그와 대상 DB의 마지막 반영 시각을 대조합니다. 앞선 작업이 진행 중이거나 일부만 반영됐다면 재실행을 보류합니다.

**노드에서 최근 작업 배정 이력 확인 · 압축 전 로그**

```
cd /opt/polarion/data/logs/main &&
  grep -hF 'runs in cluster node' log4j-jobs*.log | tail -30
```

> 💡 **팁** 최근 예약 시각에 어느 노드에도 배정 흔적이 없다면 스케줄 활성 상태와 클러스터 참가 상태를 먼저 확인합니다.

**관련 절차**

- [정기 작업(crontab)](#cron)
- [로그 위치와 진단 자료 수집](#logs)
- [로컬 PostgreSQL과 Shared DB](#db)
- [예약 작업의 변경·실패·복구](#dev-job)
- [기동 뒤 별도 DB 인덱스 확인](#custom-index)

**출처**

- PDF · 03.운영관련 › 002 Polarion 관련 · 2–4쪽
- PDF · 04.개발관련 › 007 Schedule Job 관리

**PDF별 요약**

- [01.Architecture › 017 과금 정보 등록 스케줄러](polarion-pdf-index.md#folder-1-017)
- [01.Architecture › 018 인터페이스 구성 예시](polarion-pdf-index.md#folder-1-018)
- [04.개발관련 › 007 예약 작업 변경과 복구](polarion-pdf-index.md#folder-4-007)

<a id="logs"></a>

### 로그 위치와 진단 자료 수집

_어디에 어떤 로그가 쌓이는지, Support Center에 올릴 PDT·JFR·Thread dump를 어떻게 받는지 정리했습니다._

**이럴 때 봅니다**　장애 분석, Support Center 케이스 등록

| 로그 | 위치·내용 |
| --- | --- |
| Polarion main | /opt/polarion/data/logs/main/log4j-TIMESTAMP.log (전체), log4j-errors(오류만), log4j-jobs(스케줄 잡), log4j-licensing(라이선스), log4j-monitoring, log4j-startup, log4j-rpc.csv, log4j-tx(통계) |
| 기동 로그 | /var/log/polarion/polarion.log |
| Apache | /var/log/httpd/ |
| LB·네트워크 | 고객 인프라팀에 요청 |

| 자료 | 언제 쓰나 | 같이 남길 정보 |
| --- | --- | --- |
| DBHistoryCreator | 기동 후 과거 이력이 아직 보이지 않을 때 | 시작·종료 시각과 실패한 구간 |
| PDT | 설치 상태와 여러 로그를 함께 볼 때 | 문제 노드, 제품 빌드와 수집 시간대 |
| JFR·Thread dump | 지연이 재현되는 동안 CPU·잠금·대기를 나눠 볼 때 | 같은 PID의 시차를 둔 표본과 요청 시각 |
| Heap dump | 메모리 점유가 회복되지 않고 지원팀이 요청할 때 | 디스크 여유, 중단 영향, 민감 데이터 보관 위치 |

**최근 기동 기록과 서비스 PID 확인**

```
journalctl -u polarion --since "30 minutes ago" --no-pager | tail -80
systemctl show polarion -p MainPID
```

httpd만 매일 회전하도록 바꾼 기록이 있습니다. 전체 logrotate 주기를 바꾸기 전에 해당 서비스의 규칙과 보관 일수, 압축 여부를 확인합니다.

> ⚠️ **주의** 덤프와 진단 파일에는 로그인 정보와 문서 본문이 섞일 수 있습니다. 수집 구간을 최소화하고 승인된 저장소에서 검토한 뒤 필요한 자료만 전달합니다.

**관련 절차**

- [Support Center와 IR 인계](#ir)
- [문서 지연과 Export 시간 초과](#slow)
- [긴 GC와 Too many open files](#gc)
- [노드별 모니터링과 지연 구간 찾기](#monitor)
- [메일 알림과 STARTTLS 확인](#mail)

**출처**

- PDF · 03.운영관련 › 006 로그관련 · 2–10쪽
- PDF · 03.운영관련 › 013 모니터링 관련 · 2–5쪽
- PDF · 03.운영관련 › 014 IR 관련 · 2–5쪽

**PDF별 요약**

- [03.운영관련 › 006 로그·PDT·JFR 수집](polarion-pdf-index.md#folder-3-006)
- [03.운영관련 › 013 성능 진단 자료 선택](polarion-pdf-index.md#folder-3-013)
- [04.개발관련 › 005 개발 중 로그 찾기](polarion-pdf-index.md#folder-4-005)
- [자주쓰는기능 › 001 자주 쓰는 점검 명령](polarion-pdf-index.md#folder-12-001)

<a id="license"></a>

### 라이선스 할당과 갱신

_할당 수량 차이, 활성화 실패, 노드 추가 요청을 구분합니다._

**이럴 때 봅니다**　접속 가능 인원이 예상과 다르거나 갱신·증설을 준비할 때

| 증상 | 판단 근거 | 다음 확인 |
| --- | --- | --- |
| Total과 Configured + Free 불일치 | REST로 할당을 갱신한 직후인지 확인 | License Assignment에서 실제 대상과 표시 수량 대조. 승인된 변경 후 다시 조회 |
| Active가 많음 | 세션 만료 전 사용자도 포함 | 같은 시각의 라이선싱 로그와 명시적 로그아웃 대조 |
| No valid license | Coordinator 응답과 바로 뒤의 예외 확인 | 2606에서 sharedPG 오류가 뒤따르면 시스템 DB부터 확인 |
| 갱신 화면 오류 | 서버와 갱신 작업 PC의 외부 통신 조건이 다를 수 있음 | 접속 환경과 오류 시각, 라이선스 로그를 지원팀에 전달 |

1. **증설 전에 계약 범위를 확인합니다**
   현재와 목표 인스턴스 수, Coordinator의 식별 정보 변경 여부를 정리해 담당 채널로 요청합니다.
2. **갱신 후 확인합니다**
   허용 노드 수와 유효기간을 확인하고 기존 사용자와 신규 할당 사용자의 로그인, 반환 기록을 대조합니다.

> ⚠️ **주의** 설치 키와 composite ID는 공개 기록에 남기지 않습니다. 확장 제품 라이선스는 Polarion 본체와 별도로 확인합니다.

**관련 절차**

- [로그인 집계와 사용량 보고](#usage)
- [Coordinator와 클러스터 상태](#coordinator)
- [Starting 멈춤과 클러스터 오류](#startup)

**출처**

- PDF · 03.운영관련 › 007 라이선스 관련 · 2–12, 22–23쪽
- PDF · 01.Architecture › 002 Polarion 라이센스 정책
- PDF · 06. Trouble Shooting › 004 라이센스 관련

**PDF별 요약**

- [01.Architecture › 002 라이선스 정책과 활성화 배경](polarion-pdf-index.md#folder-1-002)
- [03.운영관련 › 007 라이선스 갱신과 수량 확인](polarion-pdf-index.md#folder-3-007)
- [06. Trouble Shooting › 004 서로 다른 만료일의 라이선스](polarion-pdf-index.md#folder-6-004)
- [자주쓰는기능 › 003 라이선스 발급 정보](polarion-pdf-index.md#folder-12-003)

<a id="linux-tools"></a>

### Linux에서 부하와 파일 한도 확인

_디스크가 찼는지, 특정 프로세스가 파일을 더 열 수 없는지부터 구분합니다._

**이럴 때 봅니다**　노드의 CPU가 높거나 로그·첨부 생성이 멈춘 경우

**조회 예시 · 대상 서비스의 PID와 경로를 먼저 지정합니다**

```
df -h
df -i
findmnt -T "$DATA_DIR"
top -p "$PID"
grep -i 'open files' "/proc/$PID/limits"
ls -1 "/proc/$PID/fd" | wc -l
```

| 관찰 | 판단과 다음 확인 |
| --- | --- |
| 공간은 남고 inode가 부족함 | 작은 파일이 누적된 경로와 보관 주기를 조사합니다. |
| 특정 경로만 용량이 다름 | 공유 마운트가 끊겨 로컬에 쌓였는지 장치명을 비교합니다. |
| FD 수가 한도에 근접함 | 셸에서 확인한 한도와 서비스 프로세스의 실제 한도를 분리합니다. |
| CPU가 계속 높음 | top에서 스레드 보기로 전환해 같은 시각의 GC와 요청 로그를 비교합니다. |

> ⚠️ **주의** 디스크 정리 전에 보관 정책과 백업 상태를 확인합니다. 열려 있는 로그를 지워도 공간이 바로 반환되지 않을 수 있습니다.

**관련 절차**

- [긴 GC와 Too many open files](#gc)
- [로그 위치와 진단 자료 수집](#logs)
- [자동 복구와 정상 중지 구분](#systemd)

**출처**

- PDF · 자주쓰는기능 › 002 Linux 운영 명령
- PDF · 기타 › 007 top 화면 단축키
- PDF · 자주쓰는기능 › 001 자주 쓰는 점검 명령
- PDF · 03.운영관련 › 002 Polarion 운영과 노드 복제 · 48–49쪽

**PDF별 요약**

- [기타 › 001 NFS 공유 마운트](polarion-pdf-index.md#folder-10-001)
- [기타 › 007 top 화면 단축키](polarion-pdf-index.md#folder-10-007)
- [자주쓰는기능 › 001 자주 쓰는 점검 명령](polarion-pdf-index.md#folder-12-001)
- [자주쓰는기능 › 002 Linux 운영 명령](polarion-pdf-index.md#folder-12-002)

<a id="systemd"></a>

### 자동 복구와 정상 중지 구분

_서비스가 왜 종료됐고 어떤 의존 서비스가 준비됐는지 함께 봅니다._

**이럴 때 봅니다**　재부팅 직후 한 번만 기동이 실패하거나 수동 중지 후 자동 기동을 기대한 경우

**현재 유닛과 이번 부팅의 이력 조회**

```
systemctl show "$UNIT" -p Restart -p NRestarts -p After -p Wants -p Result
journalctl -b -u "$UNIT" --no-pager -n 100
```

1. **종료 원인 구분**
   운영자가 stop을 요청했는지 프로세스가 비정상 종료했는지 확인합니다. Restart=always여도 명시적인 중지에는 자동 재시작이 적용되지 않습니다.
2. **의존성 확인**
   Wants는 다른 유닛의 시작을 요청하고 After는 순서를 정합니다. 두 설정만으로 DB의 질의 응답이나 NFS 파일 접근이 보장되지는 않습니다.
3. **처음 실패한 시각 확인**
   시작 전 대기 시간과 실제 DB 응답·공유 경로 준비 시각을 비교합니다. 반복 재시작이 멈췄어도 로그인과 문서 조회까지 확인합니다.

**관련 절차**

- [서비스 기동·종료 순서](#startstop)
- [Starting 멈춤과 클러스터 오류](#startup)
- [Linux에서 부하와 파일 한도 확인](#linux-tools)

**출처**

- PDF · 기타 › 003 systemd 복구 동작
- PDF · 02.설치관련 › 002 단일 인스턴스 설치와 첨부 저장 시험 · 67–73쪽
- PDF · 기타 › 001 NFS 공유 마운트

**PDF별 요약**

- [02.설치관련 › 002 단일 인스턴스 설치와 첨부 저장 시험](polarion-pdf-index.md#folder-2-002)
- [02.설치관련 › 014 서비스별 폴더와 설정 파일](polarion-pdf-index.md#folder-2-014)
- [기타 › 003 systemd 복구 동작](polarion-pdf-index.md#folder-10-003)

<a id="monitor"></a>

### 노드별 모니터링과 지연 구간 찾기

_APM의 느린 요청 하나를 기준으로 JVM·DB·스토리지의 시계를 맞춥니다._

**이럴 때 봅니다**　어느 팀이 후속 분석을 맡아야 할지 결정할 때

1. **표본을 고정합니다**
   화면, 요청 시각, 노드, 소요 시간과 반복 횟수를 적습니다. Scouter의 Active Service는 진행 중 요청, XLog는 완료된 거래의 분포를 보는 데 씁니다.
2. **비교군을 고릅니다**
   같은 문서의 첫 조회와 재조회를 분리하고 단일 탭과 다중 탭, STG와 PRD 결과를 나눕니다. 버전과 적용한 패치도 기록합니다.
3. **지연 구간을 판별합니다**
   여러 요청이 동시에 멎으면 GC 정지와 공통 자원을 먼저 확인합니다. 특정 요청만 느리면 그 요청의 SQL·원격 호출·스레드 자료를 봅니다.
4. **근거를 남깁니다**
   Flame Graph의 넓은 구간은 해당 스택의 표본 비중입니다. 실제 대기 시간은 요청 로그와 함께 해석하고 민감 정보는 제거합니다.

> 💡 **팁** 2506 평가판에서 폴더 3,000개를 둔 실험은 탐색 트리와 문서 본문을 분리해 관찰했습니다. 운영 전체의 성능 기준으로 쓰려면 데이터량과 동시 사용 조건도 맞춰야 합니다.

**관련 절차**

- [문서 지연과 Export 시간 초과](#slow)
- [긴 GC와 Too many open files](#gc)
- [Support Center와 IR 인계](#ir)
- [사용량과 서버 용량 산정](#sizing)

**출처**

- PDF · 03.운영관련 › 010 현장 구성과 연계 작업 · 22–31쪽
- PDF · 03.운영관련 › 013 성능 진단 자료 선택
- PDF · 01.Architecture › 008 서버 용량과 두 차례의 아키텍처 검토 · 28–48쪽
- PDF · 03.운영관련 › 014 IR 자료와 문서 지연 비교 · 6–10쪽

**PDF별 요약**

- [01.Architecture › 008 서버 용량과 두 차례의 아키텍처 검토](polarion-pdf-index.md#folder-1-008)
- [01.Architecture › 009 ATS 인프라 검토 결과](polarion-pdf-index.md#folder-1-009)
- [03.운영관련 › 006 로그·PDT·JFR 수집](polarion-pdf-index.md#folder-3-006)
- [03.운영관련 › 010 현장 구성과 연계 작업](polarion-pdf-index.md#folder-3-010)
- [03.운영관련 › 013 성능 진단 자료 선택](polarion-pdf-index.md#folder-3-013)
- [회의 › 001 인프라 협의 이력](polarion-pdf-index.md#folder-14-001)

## 03 배포와 개발

<a id="deploy-run"></a>

### 격주 배포 전후 확인

_STG에서 확인한 변경분을 PRD에 반영하기 전, 운영팀과 중단·복귀 기준을 맞춥니다._

**이럴 때 봅니다**　정기 배포와 수동 배포 지원 요청을 받았을 때

1. **대상과 범위를 확정합니다**
   환경, 대상 노드, 커밋, 산출물 버전, 인프라 변경 유무를 배포 의뢰와 대조합니다. 수동 작업은 자동 작업과 겹치지 않게 한 사람에게 배정합니다.
2. **검증 결과를 확인합니다**
   STG와 운영에 올릴 파일의 체크섬을 대조하고, 재시작 여부와 이전 버전 보관 위치를 기록합니다. VM 교체 직후라면 Jenkins 대상도 확인합니다.
3. **반영 상황을 노드별로 기록합니다**
   새 요청을 받을 수 있는 노드가 남는지 확인합니다. 호환성이 검증되지 않은 버전 혼용은 피하고 승인된 중단 계획을 따릅니다.
4. **실제 기능을 확인합니다**
   기동 완료 후 변경 화면, 기존 문서 열기, 권한, 첨부 변환과 API를 확인합니다. 실패하면 다음 노드 반영을 멈추고 복귀 담당자에게 알립니다.

| 완료 기록 | 기입 내용 |
| --- | --- |
| 배포 식별 | 승인 번호, 빌드 번호, 커밋과 대상 환경 |
| 검증 | 노드별 반영 결과, 사용자 확인 시각, 실패 항목 |
| 인계 | 보류한 작업, 원복 여부, 다음 업무 전 점검 담당 |

**관련 절차**

- [Jenkins와 Ant 배포 구조](#jenkins)
- [핫픽스와 성능 회귀 시험](#hotfix)
- [업무 전 서비스 점검표](#check)
- [개발 이슈와 배포 브랜치 추적](#branch)

**출처**

- PDF · 할일 › 004 업무 하고있는일 · 2024-10-17
- 기존 인수인계서 · 담당자 확인 사항 (2026-12-17)
- PDF · 03.운영관련 › 011 배포관련 · 6–15쪽
- PDF · 02.설치관련 › 005 업그레이드(신규설치) · 29, 45쪽

**PDF별 요약**

- [01.Architecture › 014 프로젝트 일정과 전환 계획](polarion-pdf-index.md#folder-1-014)
- [02.설치관련 › 011 제품 패치 반영 예시](polarion-pdf-index.md#folder-2-011)
- [02.설치관련 › 017 Jenkins 폴더와 Ant 실행 구조](polarion-pdf-index.md#folder-2-017)
- [03.운영관련 › 011 배포 준비와 소스 관리](polarion-pdf-index.md#folder-3-011)
- [04.개발관련 › 004 개발 이슈 처리와 브랜치 운영](polarion-pdf-index.md#folder-4-004)

<a id="jenkins"></a>

### Jenkins와 Ant 배포 구조

_빌드 로그에서 마지막으로 성공한 단계와 실제로 반영된 범위를 찾습니다._

**이럴 때 봅니다**　배포 작업이 실패했거나 재시작만 요청받았을 때

| 확인 위치 | 기록에 나온 구분 | 오류가 나면 |
| --- | --- | --- |
| Jenkins 폴더와 작업 | 환경과 대상별 작업 선택 | 실행 이력에서 대상 환경과 입력 변수 확인 |
| Jenkinsfile | 준비 단계와 빌드 또는 재시작 분기 | 소스 버전, 선택한 동작, 실제 실행된 단계 비교 |
| build.xml | 검사·컴파일·JAR 생성, 확장 및 공통 배포 대상 | 실패한 Ant target과 직전 산출물 확인 |
| Build_Common.xml | 공통으로 가져오는 설정 | 현재 작업이 읽은 파일과 대상 경로 대조 |
| 배포 뒤 검증 | 보안 검사·API 시험 관련 단계 | 실행·건너뜀·실패를 구분해 결과 기록 |

> 💡 **팁** 스크립트에 단계가 있어도 이번 실행에서 수행됐다는 뜻은 아닙니다. Console Output에서 선택된 분기와 마지막 성공 단계를 확인하세요.

> ⚠️ **주의** 전송 후 재시작만 실패했다면 처음부터 다시 배포하기 전에 파일 버전과 프로세스 상태를 봅니다. 공통 파일은 여러 환경에 영향을 줄 수 있습니다.

**관련 절차**

- [격주 배포 전후 확인](#deploy-run)
- [확장 기능과 별도 라이선스](#extensions)
- [Starting 멈춤과 클러스터 오류](#startup)

**출처**

- PDF · 02.설치관련 › 017 Jenkins 설정 · 2–16쪽
- PDF · 02.설치관련 › 017 Jenkins 설정 · 17–39쪽
- PDF · 03.운영관련 › 011 배포관련 · 4–5쪽

**PDF별 요약**

- [02.설치관련 › 017 Jenkins 폴더와 Ant 실행 구조](polarion-pdf-index.md#folder-2-017)
- [기타 › 002 SSH 키와 배포 파일 전송](polarion-pdf-index.md#folder-10-002)

<a id="dev"></a>

### Git 커밋과 Work Item 연결

_개발 변경이 어느 요구사항과 배포본에 포함됐는지 양쪽에서 확인합니다._

**이럴 때 봅니다**　커밋은 보이지만 Work Item에서 관련 변경이 보이지 않을 때

1. **프로젝트 연결을 봅니다**
   개발 환경의 원격 저장소와 Polarion 프로젝트의 Repository Configuration이 같은 저장소와 브랜치를 가리키는지 확인합니다.
2. **변경 한 건을 따라갑니다**
   검증용 Work Item의 프로젝트와 ID를 기록합니다. 팀에서 정한 커밋 메시지 규칙과 실제 원격에 반영된 커밋을 대조합니다.
3. **양쪽의 증거를 맞춥니다**
   Work Item의 Linked Revisions와 리비전의 Linked Work Items에서 같은 변경을 찾습니다. 병합 후 커밋 ID가 바뀌었다면 최종 브랜치에서 다시 확인합니다.

| 보이는 증상 | 다음 확인 |
| --- | --- |
| 로컬에서만 커밋이 보임 | 원격 반영 여부, 선택한 브랜치 |
| 원격에는 있고 Polarion에는 없음 | 저장소 연결, 읽기 권한과 동기화 시각 |
| 연결은 있으나 배포 화면이 예전 상태 | Jenkins가 빌드한 리비전과 노드별 산출물 |

**관련 절차**

- [Jenkins와 Ant 배포 구조](#jenkins)
- [Codebeamer 이관 검토와 추적성](#migration)
- [REST API와 Swagger UI](#rest)
- [Eclipse에서 플러그인 빌드와 실행](#build-dev)
- [개발 이슈와 배포 브랜치 추적](#branch)
- [Jira 동기화에서 댓글 중복 구분](#jira-sync)
- [Resource Traceability와 코드 연결](#rt)

**출처**

- PDF · 04.개발관련 › 008 git 연동 시나리오 · 2–15, 20–30쪽
- PDF · 04.개발관련 › 002 Eclipse 개발환경 설정
- PDF · 04.개발관련 › 009 Project 추가
- PDF · 01.Architecture › 015 ALM 추적성 연결관계 · 2쪽

**PDF별 요약**

- [04.개발관련 › 002 Eclipse 개발 환경 설정](polarion-pdf-index.md#folder-4-002)
- [04.개발관련 › 004 개발 이슈 처리와 브랜치 운영](polarion-pdf-index.md#folder-4-004)
- [04.개발관련 › 008 Git 저장소와 Work Item 연결](polarion-pdf-index.md#folder-4-008)
- [Polarion 잡지식 › 001 Resource Traceability Server](polarion-pdf-index.md#folder-9-001)

<a id="extensions"></a>

### 확장 기능과 별도 라이선스

_기본 제품, 자체 플러그인, 외부 확장 제품의 변경 범위를 구분합니다._

**이럴 때 봅니다**　업그레이드 직후 화면 메뉴나 선택 목록이 사라질 때

| 구분 | 기록에서 본 사례 | 검증 방법 |
| --- | --- | --- |
| 확장 기능 | Custom Enumeration Factories | 현재 프로젝트에서 Work Item과 계획 템플릿 선택 결과를 비교 |
| 외부 제품 | Nextedy Gantt·Checklist·MediaKit | 제품별 호환 버전과 라이선스, 서비스 재시작 요건 확인 |
| 자체 개발 | JSP와 Java 플러그인 | 2606의 Jakarta 호환성 검증 결과와 재빌드 산출물 확인 |

1. **설치 전**
   배포본의 README에서 지원 버전, 압축을 풀 위치, 적용 대상과 이전 버전 제거 조건을 봅니다. 이전 파일과 설정은 분리해 보관합니다.
2. **반영 후**
   노드별 버전과 시작 로그에서 로딩 오류를 확인합니다. 기능별로 기존 데이터와 새 항목을 하나씩 열어 누락이나 중복을 확인합니다.

> 💡 **팁** 한 노드에서만 메뉴가 사라진다면 클러스터 전체를 재기동하기 전에 정상 노드와 설치 파일, 권한, 버전을 비교합니다.

**관련 절차**

- [핫픽스와 성능 회귀 시험](#hotfix)
- [라이선스 할당과 갱신](#license)
- [2606 업그레이드 중 만난 오류 5건](#upgrade-2606-errors)
- [Eclipse에서 플러그인 빌드와 실행](#build-dev)

**출처**

- PDF · 07.Extensions › 001 Polarion 공식 Extension 사이트
- PDF · 07.Extensions › 002 Extension 적용방법 · 1–4쪽
- PDF · 03.운영관련 › 015 3rd 프로그램 관련 · 2–12쪽
- PDF · 02.설치관련 › 006 2404 → 2606 업그레이드 · 11–15쪽

**PDF별 요약**

- [03.운영관련 › 015 외부 확장 프로그램](polarion-pdf-index.md#folder-3-015)
- [04.개발관련 › 009 Eclipse 플러그인 프로젝트 추가](polarion-pdf-index.md#folder-4-009)
- [07.Extensions › 001 확장 기능 배포처](polarion-pdf-index.md#folder-7-001)
- [07.Extensions › 002 확장 기능 적용 예제](polarion-pdf-index.md#folder-7-002)

<a id="hotfix"></a>

### 핫픽스와 성능 회귀 시험

_패치 적용 여부와 사용자가 체감한 개선 효과를 따로 검증합니다._

**이럴 때 봅니다**　긴급 수정 요청을 받거나 Documents & Pages가 여전히 느릴 때

| 기록 | 대상 | 남길 결과 |
| --- | --- | --- |
| 2024년 12월 | 2404 필터 내부의 필터 처리 | 동일 조건에서 반환 건수와 누락 여부 |
| 2025년 3월 | Documents & Pages 누적 패치 | 패치 로그, 자체 플러그인 복구 여부, 트리와 본문별 응답시간 |
| 2025년 5월 | 2506 EA 비교 시험 | 동일한 폴더 3,000개 조건에서 트리 펼침과 오른쪽 본문을 따로 측정 |

1. **패치 창을 열기 전**
   제품의 현재 빌드와 패치 전제 조건, 백업과 복귀 절차를 대조합니다. 같은 입력으로 변경 전 시간을 남깁니다.
2. **재기동 후**
   적용 로그와 실제 빌드 번호를 확인하고, 자체 플러그인 기능과 원래 신고된 동작을 각각 다시 시험합니다.

> ⚠️ **주의** 기록에는 2404 패치 뒤에도 지연이 남은 사례가 있습니다. EA는 사전 평가판이므로 비교 시험 결과를 운영 성능 보장 값으로 쓰지 않습니다.

**관련 절차**

- [문서 지연과 Export 시간 초과](#slow)
- [Support Center와 IR 인계](#ir)
- [격주 배포 전후 확인](#deploy-run)

**출처**

- PDF · 02.설치관련 › 011 Polarion 패치 · 1–4쪽
- PDF · 03.운영관련 › 012 hotfix 관련 · 2–8쪽
- PDF · 03.운영관련 › 014 IR 관련 · 6–10쪽

**PDF별 요약**

- [02.설치관련 › 011 제품 패치 반영 예시](polarion-pdf-index.md#folder-2-011)
- [03.운영관련 › 012 2404 핫픽스 이력](polarion-pdf-index.md#folder-3-012)
- [03.운영관련 › 014 IR 자료와 문서 지연 비교](polarion-pdf-index.md#folder-3-014)

<a id="build-dev"></a>

### Eclipse에서 플러그인 빌드와 실행

_Target Platform과 실행 대상을 맞춘 뒤 빌드 산출물까지 확인합니다._

**이럴 때 봅니다**　개발 PC를 바꾸거나 Eclipse에서는 되던 기능이 배포 후 보이지 않을 때

1. **작업 공간 준비**
   대상 Polarion 버전, 서비스 JDK, Eclipse 컴파일 수준과 문자 인코딩을 대조합니다. Git에서 브랜치와 복제 위치를 정하고 프로젝트를 가져옵니다.
2. **대상 플랫폼 지정**
   해당 버전의 설치본으로 Target Platform을 구성합니다. 새 Plug-in Project를 만들 때 템플릿과 플러그인 식별자를 기록합니다.
3. **실행 구성 확인**
   plugin.xml의 확장점, 번들 의존성, 실행 구성에 포함된 플러그인과 인수를 확인합니다. 컴파일 성공 후 실제 실행 로그에서 등록 여부를 봅니다.
4. **산출물 검증**
   배포 JAR에 필요한 클래스와 설정 파일이 들어 있는지 확인하고, REST 확장이면 검증 환경에서 등록된 경로와 응답을 확인합니다.

> 💡 **팁** 개발 자료의 “Project 추가”는 Eclipse 플러그인 프로젝트를 만드는 예제입니다. ALM 업무 프로젝트의 템플릿과 권한은 별도로 관리합니다.

**관련 절차**

- [Git 커밋과 Work Item 연결](#dev)
- [확장 기능과 별도 라이선스](#extensions)
- [Jenkins와 Ant 배포 구조](#jenkins)
- [설치판별 OS와 Java 확인](#platform)

**출처**

- PDF · 04.개발관련 › 001 개발 도구와 로컬 구동 준비
- PDF · 04.개발관련 › 002 Eclipse 개발 환경 설정
- PDF · 04.개발관련 › 009 Eclipse 플러그인 프로젝트 추가 · 1–29쪽
- PDF · 새 섹션 1 › 001 설치 전 버전과 2606 준비 메모

**PDF별 요약**

- [03.운영관련 › 011 배포 준비와 소스 관리](polarion-pdf-index.md#folder-3-011)
- [04.개발관련 › 001 개발 도구와 로컬 구동 준비](polarion-pdf-index.md#folder-4-001)
- [04.개발관련 › 002 Eclipse 개발 환경 설정](polarion-pdf-index.md#folder-4-002)
- [04.개발관련 › 006 트랜잭션과 예외 처리 예제](polarion-pdf-index.md#folder-4-006)
- [04.개발관련 › 009 Eclipse 플러그인 프로젝트 추가](polarion-pdf-index.md#folder-4-009)

<a id="jira-sync"></a>

### Jira 동기화에서 댓글 중복 구분

_기존 댓글과 새 댓글을 나눠 어느 쪽에서 재전송이 일어났는지 확인합니다._

**이럴 때 봅니다**　동기화 후 댓글 수가 예상보다 많거나 상태가 되돌아갈 때

| 구간 | 원자료의 사례 | 검증할 항목 |
| --- | --- | --- |
| 시작 전 | 기존 댓글 10개 | 양쪽 항목 ID와 마지막 동기화 시각 |
| 변경 | Jira에 답글을 포함해 15개 추가 | 새 댓글 ID와 부모 댓글의 관계 |
| 동기화 후 | 기존 10개를 포함해 25개가 다시 전달됨 | 신규분과 기존분의 식별자 및 중복 생성 여부 |

1. **매핑 확인**
   프로젝트와 항목 유형의 대응, 필드 방향, 상태 변환표, 댓글 갱신 옵션을 차례로 확인합니다.
2. **변경을 한쪽으로 제한**
   시험용 항목에서 댓글 하나, 답글 하나, 기존 댓글 편집을 각각 수행하고 처리 전후 기록을 비교합니다.
3. **무변경 재실행**
   추가 변경 없이 한 번 더 동기화했을 때 댓글이 늘어나는지 확인합니다. 양쪽 변경 이력과 커넥터 로그를 같은 시간대에 수집합니다.

> ⚠️ **주의** 원문은 재현 상황과 설정 화면을 남겼습니다. 중복 원인과 해결 버전은 확정되지 않았습니다. 원본 댓글을 지우기 전에 이력과 링크를 보전하세요.

**관련 절차**

- [Work Item 작성과 승인](#work-items)
- [Git 커밋과 Work Item 연결](#dev)
- [다른 환경의 지원 사례 적용 기준](#case-notes)

**출처**

- PDF · 04.개발관련 › 010 Jira Connector 매핑과 댓글 중복 · 1–4쪽
- PDF · 04.개발관련 › 010 Jira Connector 매핑과 댓글 중복 · 5–18쪽
- PDF · 01.Architecture › 018 인터페이스 구성 예시

**PDF별 요약**

- [04.개발관련 › 010 Jira Connector 매핑과 댓글 중복](polarion-pdf-index.md#folder-4-010)

<a id="branch"></a>

### 개발 이슈와 배포 브랜치 추적

_업무 이슈에서 실제 배포된 변경까지 이력으로 연결합니다._

**이럴 때 봅니다**　긴급 수정이 정기 배포에서 사라지거나 특정 릴리스의 포함 범위를 확인할 때

| 자료의 구분 | 검증할 이력 |
| --- | --- |
| Dev | 이슈 번호, 작업 커밋과 개발 서버 기능 시험 |
| Stage | 병합 범위, 승인된 검증 빌드와 QA 결과 |
| Master | 운영 반영 커밋·태그, 배포 시각과 실제 산출물 |
| Hotfix | 수정 기준점, 긴급 승인과 관련 브랜치에 동일 수정이 남았는지 확인 |

커밋 메시지에서 이슈를 찾은 뒤 이슈 쪽에서도 커밋을 열어 봅니다. 병합이나 선택 반영으로 커밋 ID가 달라졌다면 파일 차이와 테스트 결과를 비교합니다. 현행 저장소에서 쓰는 브랜치 이름과 승인 규칙은 별도로 확인하세요.

**관련 절차**

- [Git 커밋과 Work Item 연결](#dev)
- [격주 배포 전후 확인](#deploy-run)
- [요구사항부터 테스트 판정까지](#review-test)

**출처**

- PDF · 04.개발관련 › 004 개발 이슈 처리와 브랜치 운영
- PDF · 04.개발관련 › 008 Git 저장소와 Work Item 연결
- PDF · 03.운영관련 › 011 배포 준비와 소스 관리

**PDF별 요약**

- [04.개발관련 › 004 개발 이슈 처리와 브랜치 운영](polarion-pdf-index.md#folder-4-004)

<a id="dev-job"></a>

### 예약 작업의 변경·실패·복구

_작업 정의를 고친 이력과 실제 데이터가 저장된 범위를 함께 보전합니다._

**이럴 때 봅니다**　사용량 등록이 누락됐거나 사용자 정의 Job을 다시 실행해야 할 때

1. **정의 보전**
   Scheduled Jobs에서 주기, 활성 상태, 범위와 실행 노드를 대조합니다. 변경 요청과 변경 시각을 기록하고 직전 설정을 저장소 이력에서 찾을 수 있게 합니다.
2. **처리 경계 확인**
   ITransactionService 예제처럼 저장 단위와 예외 발생 구간을 확인합니다. 예외 로그와 실제 반영된 행을 비교하고 외부로 이미 전달한 데이터가 있는지 별도로 확인합니다.
3. **재실행 판단**
   원본 집계 일자와 건수, 수신 결과를 대조합니다. 일부가 반영됐다면 중복 방지 기준과 누락 범위를 먼저 정합니다.
4. **복구 확인**
   검증된 이전 설정과 비교한 뒤 다음 예정 실행에서 정상 종료와 수신 결과를 확인합니다. 설정을 되돌리는 작업과 이미 전달한 데이터의 정정은 따로 기록합니다.

> 💡 **팁** 아키텍처 그림의 과금 등록 시각과 운영 작업표의 로그인 집계 시각은 사용한 자료와 목적이 다릅니다. 현재 예약 작업, crontab과 최근 실행 이력에서 실제 일정을 확인하세요.

**관련 절차**

- [예약 작업의 실행 이력](#jobs)
- [정기 작업(crontab)](#cron)
- [로그인 집계와 사용량 보고](#usage)
- [로그 위치와 진단 자료 수집](#logs)

**출처**

- PDF · 04.개발관련 › 007 예약 작업 변경과 복구
- PDF · 04.개발관련 › 006 트랜잭션과 예외 처리 예제
- PDF · 04.개발관련 › 005 개발 중 로그 찾기
- PDF · 01.Architecture › 017 과금 정보 등록 스케줄러

**PDF별 요약**

- [01.Architecture › 017 과금 정보 등록 스케줄러](polarion-pdf-index.md#folder-1-017)
- [04.개발관련 › 005 개발 중 로그 찾기](polarion-pdf-index.md#folder-4-005)
- [04.개발관련 › 006 트랜잭션과 예외 처리 예제](polarion-pdf-index.md#folder-4-006)
- [04.개발관련 › 007 예약 작업 변경과 복구](polarion-pdf-index.md#folder-4-007)

## 04 서버별 구성과 연동

<a id="web"></a>

### Apache와 로드밸런서

_공용 주소부터 노드의 Tomcat까지 어디에서 응답이 끊기는지 확인합니다._

**이럴 때 봅니다**　일부 접속만 실패하거나 점검한 노드에 트래픽이 다시 들어올 때

| 구간 | 확인 파일·기록 | 판단 |
| --- | --- | --- |
| 외부 LB → Shared | 인프라 LB 상태와 Shared access 로그 | 기록이 없으면 대상 그룹, 상태 점검 경로와 TLS 종료 위치 확인 |
| Shared → Node | loadbalancer.conf와 노드의 worker 주소 | 특정 노드만 빠지거나 점검 노드가 자동 복귀했는지 확인 |
| Node → Tomcat | polarion.conf의 프록시 경로, AJP와 main 로그 | Apache에는 요청이 있지만 앱에 없으면 프록시와 대상 수신 상태 확인 |

**반영 전 문법과 가상 호스트 구성 확인**

```
apachectl configtest
apachectl -S
```

> 💡 **팁** 재시작 뒤 대상이 자동으로 활성화되지 않도록 한 운영 사례가 있습니다. 설정을 다시 읽힌 뒤에도 실제 worker 상태와 대표 URL 응답을 함께 확인합니다.

**관련 절차**

- [노드 설정과 로컬 캐시](#node)
- [로그인 실패와 세션 종료](#login)
- [REST API와 Swagger UI](#rest)

**출처**

- PDF · 03.운영관련 › 005 httpd 관련 · 8–14쪽
- PDF · 05.Configuration › 004 서버별 Configuration · 54–66쪽
- PDF · Polarion 잡지식 › 002 Apache JServ Protocol

**PDF별 요약**

- [01.Architecture › 005 서비스 포트 목록](polarion-pdf-index.md#folder-1-005)
- [01.Architecture › 013 현장 ALM 아키텍처](polarion-pdf-index.md#folder-1-013)
- [03.운영관련 › 005 Apache httpd 운영](polarion-pdf-index.md#folder-3-005)
- [03.운영관련 › 017 웹 접속 보안](polarion-pdf-index.md#folder-3-017)
- [05.Configuration › 004 운영 환경의 서버별 설정 비교](polarion-pdf-index.md#folder-5-004)
- [Polarion 잡지식 › 002 Apache JServ Protocol](polarion-pdf-index.md#folder-9-002)

<a id="node"></a>

### 노드 설정과 로컬 캐시

_한 노드에서만 증상이 생기면 고유 설정과 재생성 가능한 데이터를 먼저 구분합니다._

**이럴 때 봅니다**　특정 노드만 느리거나 디스크가 빠르게 찰 때

| 대상 | 비교 기준 | 확인할 차이 |
| --- | --- | --- |
| polarion.properties | 노드마다 다른 값 | nodeId, workerUrl, controlHostname이 자기 역할과 일치하는가 |
| config.sh | 버전·용량에 맞춘 값 | 실제 사용 JDK와 Heap, APM 에이전트 식별자 |
| workspace 안의 캐시 | 노드별 사용량 | attachments-cache 증가 속도, ehcache 오류 시각 |
| 외부 첨부 저장소 | 노드가 함께 보는 원본 | 장치, 마운트와 권한이 노드별로 같은가 |

1. **문제 노드를 분리합니다**
   나머지 노드의 수용량을 확인하고 새 요청을 제외합니다. 원인을 판단할 로그와 디스크 상태를 먼저 보존합니다.
2. **캐시 작업을 검증합니다**
   승인된 절차에 따라 서비스 정지와 복구 지점을 확보하고 대상 캐시만 격리합니다. 재기동 후 같은 첨부를 두 번 열어 재생성과 오류 여부를 확인합니다.

> ⚠️ **주의** 첨부 캐시와 외부 원본은 이름이 비슷합니다. 공유 경로나 원본 여부가 불분명하면 정리를 중단합니다.

**관련 절차**

- [노드 복제 전후 점검](#node-clone)
- [검색 누락과 Reindex 소요 시간](#reindex)
- [공유 설정과 외부 첨부](#shared)
- [캐시 초기화 실패와 문서 편집 지연](#cache-check)
- [검색·편집·첨부 한도 구분](#config-limits)

**출처**

- PDF · 03.운영관련 › 002 Polarion 관련 · 5–8, 25–26, 50–53쪽
- PDF · 05.Configuration › 004 서버별 Configuration · 32–60쪽
- PDF · 05.Configuration › 002 Polarion Start 관련 configuration

**PDF별 요약**

- [05.Configuration › 002 시작 시 읽는 시스템 속성](polarion-pdf-index.md#folder-5-002)
- [05.Configuration › 005 서버 설정 경로 안내](polarion-pdf-index.md#folder-5-005)
- [기타 › 009 제목 없는 메모 · 캐시 저장 단위](polarion-pdf-index.md#folder-10-009)

<a id="shared"></a>

### 공유 설정과 외부 첨부

_공통 속성, 사용자 권한과 첨부 원본은 서로 다른 복구 대상입니다._

**이럴 때 봅니다**　노드 간 설정이 다르거나 업로드 후 다른 노드에서 열리지 않을 때

| 대상 | 확인할 내용 | 검증 |
| --- | --- | --- |
| 공유 설정 | /polarion/shared 아래 공통 속성과 실제 참조 경로 | 대표 노드 두 곳에서 같은 변경본을 읽는지 확인 |
| 사용자·권한 | 사용 중인 인증 방식과 access의 최신 승인본 | 변경 시각, 허용 사용자와 제한 사용자 결과 대조 |
| 외부 첨부 | 2606 전환 예시의 /opt/file_attachment와 실제 마운트 | 기존 첨부 다운로드, 새 표본의 교차 노드 읽기 |
| 변환 임시 폴더 | /mnt/magick-tmp와 변환 서버가 보는 경로 | 입력 파일 도착, 변환 결과와 임시 파일 정리 확인 |

**경로가 실제로 어느 장치에 연결됐는지 확인**

```
findmnt -T /polarion/shared
findmnt -T /opt/file_attachment
findmnt -T /mnt/magick-tmp
```

> ⚠️ **주의** 디렉터리가 있어도 공유 장치가 마운트됐다는 보장은 없습니다. 로컬 루트 장치로 바뀌었다면 쓰기를 멈추고 잘못 저장된 데이터가 있는지 확인합니다.

**관련 절차**

- [이미지·문서 변환과 PDF 한글](#convert)
- [SVN 저장소와 리비전 확인](#svn)
- [로컬 PostgreSQL과 Shared DB](#db)
- [외부 첨부 전환과 원복 시험](#attachment-switch)

**출처**

- PDF · 02.설치관련 › 002 단일 Instance 설치 · 2–3쪽
- PDF · 02.설치관련 › 003 Multi Instance 설치 · 13–16쪽
- PDF · 02.설치관련 › 006 2404 → 2606 업그레이드 · 2–8쪽
- PDF · 05.Configuration › 004 서버별 Configuration · 61–76쪽

**PDF별 요약**

- [02.설치관련 › 003 다중 인스턴스와 역할별 설정 예제](polarion-pdf-index.md#folder-2-003)
- [기타 › 001 NFS 공유 마운트](polarion-pdf-index.md#folder-10-001)

<a id="coordinator"></a>

### Coordinator와 클러스터 상태

_노드 참가, 인증·라이선스, 실시간 알림을 따로 확인합니다._

**이럴 때 봅니다**　노드가 목록에서 사라지거나 전체 로그인이 지연될 때

| 관찰 | 확인 순서 |
| --- | --- |
| 노드 하나가 보이지 않음 | 해당 노드의 ID 중복, 이름 해석, 등록 시각과 ZooKeeper 연결 확인 |
| 모든 노드가 같은 시점에 실패 | Coordinator 기동 단계, 연결 대상, 라이선스와 Shared DB의 첫 예외 확인 |
| Faulty members 또는 Tribes 시간 초과 | 해당 시각의 노드 간 세션 복제 지연, 상대 노드 GC, 네트워크 상태를 대조 |
| 화면은 열리는데 알림만 실패 | 브라우저 WebSocket 연결과 프록시 경로, 외부 HTTPS와 WSS 조합 확인 |

> 💡 **팁** Tomcat 세션 복제 경고와 클러스터 조정 장애의 로그가 함께 보일 수 있습니다. 먼저 실패한 서비스와 시간 순서를 확인한 뒤 재시작 범위를 정합니다.

**관련 절차**

- [Starting 멈춤과 클러스터 오류](#startup)
- [라이선스 할당과 갱신](#license)
- [SSO 등록과 메타데이터 변경](#sso)

**출처**

- PDF · 02.설치관련 › 003 Multi Instance 설치 · 42–61쪽
- PDF · 05.Configuration › 004 서버별 Configuration · 77–83쪽
- PDF · 06. Trouble Shooting › 001 Polarion 관련 · 15–22, 27–29쪽

**PDF별 요약**

- [01.Architecture › 003 R&D 클러스터 설명](polarion-pdf-index.md#folder-1-003)
- [회의 › 005 9월 10일 운영 메모](polarion-pdf-index.md#folder-14-005)

<a id="svn"></a>

### SVN 저장소와 리비전 확인

_저장소 원본에 기록된 변경과 노드가 읽은 마지막 변경을 비교합니다._

**이럴 때 봅니다**　저장은 됐는데 다른 노드의 문서나 검색에 변경이 보이지 않을 때

1. **저장 여부를 먼저 확인합니다**
   문서 이력에서 변경 시각과 리비전을 찾습니다. 승인된 저장소에서 최신 리비전을 조회하고 같은 저장소인지 확인합니다.
2. **각 노드의 처리 위치를 비교합니다**
   같은 시간대의 main 로그에서 processed revs를 찾습니다. 한 노드만 지연되는지 모든 노드가 함께 멈췄는지 나눕니다.
3. **경로별로 추적합니다**
   Apache WebDAV와 svnserve는 별도 서비스입니다. 실제 요청이 지난 경로의 로그와 권한 설정을 대조하고 복제 직후라면 저장소 루트도 확인합니다.

**저장소 서버와 노드에서 각각 조회하는 예시**

```
# SVN 서버
svnlook youngest /svn_repo/repo
# 애플리케이션 노드
grep -hF 'processed revs' /opt/polarion/data/logs/main/log4j-20*.log | tail -10
```

> 💡 **팁** 주간 pack은 저장소 파일을 묶는 유지보수 작업입니다. 복구에 쓸 수 있는 백업과 마지막 복원 시험은 따로 확인합니다.

**관련 절차**

- [2606에서 access 저장 실패](#svn-access-put)
- [검색 누락과 Reindex 소요 시간](#reindex)
- [SVN 백업과 증분 이관](#incremental)
- [저장소 경로와 복구 범위](#repo-admin)

**출처**

- PDF · 03.운영관련 › 004 SVN 관련 · 12–16, 20–27쪽
- PDF · 05.Configuration › 004 서버별 Configuration · 5–31쪽
- PDF · 02.설치관련 › 005 업그레이드(신규설치) · 28쪽

**PDF별 요약**

- [03.운영관련 › 004 SVN 운영·복원·경로 변경](polarion-pdf-index.md#folder-3-004)

<a id="db"></a>

### 로컬 PostgreSQL과 Shared DB

_한 노드의 데이터베이스와 클러스터가 함께 사용하는 시스템 DB의 영향을 구분합니다._

**이럴 때 봅니다**　기동 중 데이터베이스 연결 오류가 나거나 쿼리 시간이 길어질 때

| 구분 | 확인할 대상 | 확인하는 이유 |
| --- | --- | --- |
| 노드 로컬 | postgresql-polarion, 실제 포트와 데이터 디렉터리 | 해당 노드에서만 연결·디스크 문제가 있는지 판단 |
| 공용 시스템 DB | sharedPG가 가리키는 Cloud SQL과 polarion_system | 2606 전환 뒤 여러 노드에 같은 설정 오류가 나는지 확인 |
| 사용량 집계 DB | 별도 집계 작업의 접속과 적재 시각 | 보고 누락과 애플리케이션 장애 구분 |

**접속한 DB의 역할과 대기 상태 확인 · 읽기 전용 SQL**

```
SELECT current_database(), inet_server_port(), pg_is_in_recovery();
SELECT state, wait_event_type, count(*)
FROM pg_stat_activity WHERE datname = current_database()
GROUP BY state, wait_event_type;
```

> ⚠️ **주의** 기동 후 약 10분 뒤 별도 인덱스를 만드는 과거 환경이 있습니다. 현재도 적용되는지 확인하고, 데이터베이스 인덱스와 Polarion 검색 색인 작업을 구분하세요.

**관련 절차**

- [DB 인증과 읽기 권한 오류](#db-error)
- [문서 지연과 Export 시간 초과](#slow)
- [2404 → 2606 업그레이드](#upgrade-2606)
- [PostgreSQL 지연과 정리 작업](#db-maint)
- [기동 뒤 별도 DB 인덱스 확인](#custom-index)

**출처**

- PDF · 03.운영관련 › 003 PostgreSQL 관련 · 2–15, 31–41쪽
- PDF · 02.설치관련 › 006 2404 → 2606 업그레이드 · 2–6, 23–24쪽
- PDF · 05.Configuration › 003 postgresql 관련 configuration

**PDF별 요약**

- [02.설치관련 › 006 2404에서 2606으로 전환](polarion-pdf-index.md#folder-2-006)
- [03.운영관련 › 003 PostgreSQL 운영과 성능](polarion-pdf-index.md#folder-3-003)
- [04.개발관련 › 003 개발 도구에서 PostgreSQL 접속](polarion-pdf-index.md#folder-4-003)
- [05.Configuration › 003 PostgreSQL 구성 항목 해설](polarion-pdf-index.md#folder-5-003)
- [05.Configuration › 004 운영 환경의 서버별 설정 비교](polarion-pdf-index.md#folder-5-004)
- [기타 › 006 제목 없는 메모 · PostgreSQL 연결 화면](polarion-pdf-index.md#folder-10-006)
- [새 섹션 1 › 001 설치 전 버전과 2606 준비 메모](polarion-pdf-index.md#folder-11-001)

<a id="sso"></a>

### SSO 등록과 메타데이터 변경

_SAML 로그인에서 서비스 주소와 발급자 식별자, 인증서의 역할을 구분합니다._

**이럴 때 봅니다**　신규 URL 등록, 인증서 갱신, SSO Hub 주소 변경 전후

| 항목 | 기준 | 검증 |
| --- | --- | --- |
| 서비스 등록 | 사용자가 실제로 여는 URL과 콜백 경로 | 리디렉션 후 원래 서비스로 돌아오는가 |
| Issuer | 인증 제공자가 발급한 메타데이터의 entityID | 실제 응답의 발급자와 정확히 일치하는가 |
| 인증 설정 | authentication.xml의 참조 파일과 서명 인증서 | 갱신된 버전과 만료일, 런타임에서 읽을 권한이 일치하는가 |

1. **변경 전**
   인증 담당자와 양쪽 전환 시각, 이전 설정과 인증서로 되돌릴 조건을 정합니다.
2. **변경 후**
   새 브라우저 세션에서 로그인, 문서 직접 링크 이동, 로그아웃 후 재로그인을 확인합니다. 노드별 차이가 있으면 공통 파일 참조와 프록시 구성을 비교합니다.

> ⚠️ **주의** Issuer와 SSO 서비스 URL은 서로 다른 항목입니다. 임의로 같게 맞추거나 서명 검사를 건너뛰지 않습니다.

**관련 절차**

- [로그인 실패와 세션 종료](#login)
- [Coordinator와 클러스터 상태](#coordinator)
- [REST API와 Swagger UI](#rest)

**출처**

- PDF · 03.운영관련 › 009 SSO & 로그인 관련 · 2–11, 18–29쪽
- PDF · 06. Trouble Shooting › 001 Polarion 관련 · 6–8, 24쪽
- PDF · 03.운영관련 › 010 L사 관련 설정 · 13쪽

**PDF별 요약**

- [01.Architecture › 010 SSO 인증과 TLS](polarion-pdf-index.md#folder-1-010)
- [01.Architecture › 016 SAML 인증 흐름](polarion-pdf-index.md#folder-1-016)
- [03.운영관련 › 009 SSO 및 로그인 변경](polarion-pdf-index.md#folder-3-009)
- [03.운영관련 › 017 웹 접속 보안](polarion-pdf-index.md#folder-3-017)

<a id="convert"></a>

### 이미지·문서 변환과 PDF 한글

_첨부 원본, 임시 파일 전달, 변환 결과, 글꼴 표시 순으로 확인합니다._

**이럴 때 봅니다**　Office 문서의 그림만 비거나 PDF에서 한글이 깨질 때

| 재현 결과 | 다음 확인 |
| --- | --- |
| 원본 첨부도 열리지 않음 | 저장소 접근, 마운트와 해당 프로젝트 읽기 권한 |
| 한 노드에서만 변환 실패 | 복제한 노드의 공개키 등록, 변환 서버 연결과 공유 임시 폴더 |
| EMF·WMF만 깨짐 | Import 서버의 날짜별 로그에서 입력, 변환 종료 상태, JPEG·PNG 결과 확인 |
| PDF에서 한글만 깨짐 | 변환 프로세스에 보이는 한글 글꼴과 내보내기 설정 |
| 메일에서만 이미지가 안 보임 | 발송 원문에 이미지가 있는지, 메일 클라이언트의 외부 콘텐츠 차단 여부 |

> 💡 **팁** 예제 문서 한 개에 한글, 그림, 표를 넣어 미리보기와 PDF 결과를 비교합니다. 장애를 신고한 문서의 실제 내용을 외부 시험에 쓰지 않습니다.

**관련 절차**

- [공유 설정과 외부 첨부](#shared)
- [노드 복제 전후 점검](#node-clone)
- [업무 전 서비스 점검표](#check)

**출처**

- PDF · 02.설치관련 › 012 Image Conveter 설치 · 2–5, 14–16쪽
- PDF · 02.설치관련 › 004 설치 & 업그레이드 시 확인할 사항 · 6–8, 12, 19쪽
- PDF · 06. Trouble Shooting › 005 업그레이드후 · 5–7쪽

**PDF별 요약**

- [02.설치관련 › 004 설치·업그레이드 확인 항목 25개](polarion-pdf-index.md#folder-2-004)
- [02.설치관련 › 012 이미지 변환 서버 설치와 시험](polarion-pdf-index.md#folder-2-012)
- [06. Trouble Shooting › 005 전환 후 발생한 증상](polarion-pdf-index.md#folder-6-005)

<a id="rest"></a>

### REST API와 Swagger UI

_포털의 외부 주소, API 응답, 문서 화면을 각각 확인합니다._

**이럴 때 봅니다**　Swagger 페이지만 실패하거나 연계 호출에서 오류가 날 때

| 관찰 | 확인할 값 | 판별 방법 |
| --- | --- | --- |
| API 문서만 열리지 않음 | REST 기능과 Swagger UI 공개 설정 | 승인된 읽기 요청은 성공하는지 별도로 비교 |
| 주소 변경 직후 오류 | base.url과 포털의 스킴·호스트·포트 | 리디렉션 대상 및 프록시가 넘긴 Host와 대조 |
| 401 또는 403 | 인증 성공과 프로젝트 권한 | 동일한 권한으로 UI와 API에서 같은 대상을 조회 |
| 400 또는 unexpected hostname | 요청 주소, 허용된 호스트, 프록시 설정 | 오류 시각과 요청 경로가 같은 로그만 연결 |

> ⚠️ **주의** 운영에서 문서 UI를 임의로 열거나 호스트 허용 범위를 넓히지 않습니다. 재현 기록에는 HTTP 메서드와 상태 코드만 남기고 인증 헤더와 쿠키는 제외합니다.

**관련 절차**

- [Apache와 로드밸런서](#web)
- [SSO 등록과 메타데이터 변경](#sso)
- [Support Center와 IR 인계](#ir)
- [REST 안정성 시험의 요청 조건](#rest-test)

**출처**

- PDF · 03.운영관련 › 016 REST API 관련 · 2–7쪽
- PDF · 03.운영관련 › 010 L사 관련 설정 · 6–12쪽
- PDF · 06. Trouble Shooting › 001 Polarion 관련 · 28, 34쪽

**PDF별 요약**

- [01.Architecture › 018 인터페이스 구성 예시](polarion-pdf-index.md#folder-1-018)
- [03.운영관련 › 016 REST API 및 Swagger](polarion-pdf-index.md#folder-3-016)

<a id="config-limits"></a>

### 검색·편집·첨부 한도 구분

_작업이 사라진 것처럼 보일 때는 화면 표시량, 조회 제한, 저장 제한을 따로 봅니다._

**이럴 때 봅니다**　대량 편집이나 첨부는 실패하는데 단건 작업은 정상일 때

| 증상 | 확인할 값 | 작게 재현하기 |
| --- | --- | --- |
| 목록이 일정한 행 수에서 끝남 | 표의 최대 행 수와 검색 결과 상한 | 같은 ID를 단건 검색하고 목록의 다음 페이지와 비교 |
| 조회는 되지만 일괄 변경이 안 됨 | 대량 편집 허용 건수와 상태별 편집 권한 | 동일 유형·상태에서 소수 항목만 선택 |
| 조건을 추가하면 실패 | Lucene 조건 개수와 쿼리 복잡도 | 필터를 하나씩 더하며 오류 시점 기록 |
| 큰 첨부만 거절됨 | 제품의 바이트 단위 한도와 앞단 웹 서버 한도 | 같은 형식의 작은 파일과 한도 부근 파일 비교 |
| 긴 요청에 경고 발생 | 로그만 남기는 소프트 한도와 처리를 끝내는 하드 한도 | 요청 ID로 경고 이후 정상 완료 또는 중단 확인 |

> 💡 **팁** 기동 때 보이는 속성 목록에는 런타임이 만든 값도 포함됩니다. 노드·공통 설정의 정의 위치와 제품 버전별 지원 여부를 함께 남깁니다.

**관련 절차**

- [설치 경로와 설정 파일 지도](#paths)
- [Work Item 작성과 승인](#work-items)
- [문서 지연과 Export 시간 초과](#slow)
- [로컬 PostgreSQL과 Shared DB](#db)

**출처**

- PDF · 05.Configuration › 001 기본 설치에서 달라진 속성 · 1–7, 19–35, 41–49쪽
- PDF · 05.Configuration › 002 시작 시 읽는 시스템 속성
- PDF · 03.운영관련 › 001 설정 파일 정보와 주요 속성

**PDF별 요약**

- [03.운영관련 › 001 설정 파일 정보와 주요 속성](polarion-pdf-index.md#folder-3-001)
- [05.Configuration › 001 기본 설치에서 달라진 속성](polarion-pdf-index.md#folder-5-001)
- [05.Configuration › 002 시작 시 읽는 시스템 속성](polarion-pdf-index.md#folder-5-002)

<a id="attachment-switch"></a>

### 외부 첨부 전환과 원복 시험

_2512 시험에서 전환 전에 올린 파일은 SVN에 남았고, 새 첨부부터 외부 경로에 저장됐습니다._

**이럴 때 봅니다**　외부 첨부를 활성화하거나 원래 방식으로 복귀할 때

| 시점 | 확인한 결과 | 인계할 증거 |
| --- | --- | --- |
| 기존 SVN 사용 | 기존 파일이 SVN에 남음 | 전환 전 첨부의 문서 ID·버전과 크기 |
| 외부 저장 활성화 | 이후 올린 파일이 외부에 생성됨 | 새 파일과 구버전 각각의 다운로드 결과 |
| SVN 방식으로 되돌림 | 외부 저장 중 올린 첨부가 열리지 않음 | 다운로드 오류와 저장 경로 접근 기록 |
| 외부 저장 재활성화 | 바로 회복되지 않았고 전체 재색인 후 열렸다는 시험 기록 | 재색인 전후 동일 첨부의 결과 |

1. **표본 보전**
   전환 전후 첨부와 같은 이름의 여러 버전을 정합니다. SVN 백업과 외부 파일 백업의 기준 시점을 맞춥니다.
2. **복구 판정**
   격리된 복구 환경에서 기존·신규·개정 첨부를 노드별로 내려받고 크기와 체크섬을 원본과 비교합니다.

> ⚠️ **주의** 저장 설정을 되돌려도 이미 쓴 파일이 자동으로 이동한다고 볼 수 없습니다. 재색인은 이 시험의 관찰 결과입니다. 파일 존재·마운트·접근 권한을 먼저 확인하세요.

**관련 절차**

- [공유 설정과 외부 첨부](#shared)
- [복귀 판단과 연간 DR 훈련](#dr)
- [검색 누락과 Reindex 소요 시간](#reindex)

**출처**

- PDF · 02.설치관련 › 002 단일 인스턴스 설치와 첨부 저장 시험 · 2–3쪽
- PDF · 02.설치관련 › 006 2404에서 2606으로 전환 · 2–8쪽
- PDF · 02.설치관련 › 012 이미지 변환 서버 설치와 시험 · 9–16쪽

**PDF별 요약**

- [02.설치관련 › 002 단일 인스턴스 설치와 첨부 저장 시험](polarion-pdf-index.md#folder-2-002)
- [02.설치관련 › 012 이미지 변환 서버 설치와 시험](polarion-pdf-index.md#folder-2-012)

<a id="repo-admin"></a>

### 저장소 경로와 복구 범위

_같은 SVN을 가리켜야 하는 웹 경로, svnserve, 공유 마운트를 대조합니다._

**이럴 때 봅니다**　복제 후 예전 프로젝트가 보이거나 특정 폴더만 복구해야 할 때

| 목적 | 검토할 방법 | 확인 범위 |
| --- | --- | --- |
| 한 폴더의 특정 시점 내용 확인 | 리비전을 지정해 별도 위치로 export | 내보낸 파일에는 저장소 변경 이력이 포함되지 않음 |
| 리비전 이력 이관 | dump와 load | 시작·끝 리비전 및 별도 권한·훅 보전 |
| 저장소 사본 복구 | 호환되는 환경에서 hotcopy 검토 | 서버 설정 및 외부 첨부는 따로 확인 |
| 저장 구조 정리 | 저장소 형식과 pack 조건 검토 | 백업·복구 시험은 별개로 수행 |

복제 뒤 기존 공유 경로가 남아 있으면 설정 문자열만으로는 구분하기 어렵습니다. 실제 마운트 장치, 저장소 UUID, 최종 리비전과 최근 변경 파일을 함께 대조하세요. 원본과 복제본은 UUID까지 같을 수 있습니다.

**관련 절차**

- [SVN 저장소와 리비전 확인](#svn)
- [SVN 백업과 증분 이관](#incremental)
- [노드 복제 전후 점검](#node-clone)

**출처**

- PDF · 03.운영관련 › 004 SVN 운영·복원·경로 변경 · 1–9, 15–27쪽
- PDF · Document › 001 클러스터 설치와 현장 구성 안내 · 26–30쪽
- PDF · 기타 › 001 NFS 공유 마운트
- PDF · 06. Trouble Shooting › 002 SVN 접근과 권한 변경 장애 · 4–9쪽

**PDF별 요약**

- [03.운영관련 › 004 SVN 운영·복원·경로 변경](polarion-pdf-index.md#folder-3-004)
- [06. Trouble Shooting › 002 SVN 접근과 권한 변경 장애](polarion-pdf-index.md#folder-6-002)

<a id="db-maint"></a>

### PostgreSQL 지연과 정리 작업

_긴 쿼리 한 건의 문제와 서버 전체의 대기 증가를 분리합니다._

**이럴 때 봅니다**　DB 임시 파일이 급증하거나 문서 조회가 점점 느려질 때

1. **범위 확인**
   앱 요청 시각과 접속 DB를 맞추고 현재 활성 세션, 잠금 대기, 느린 쿼리 기록을 확인합니다. 쿼리 원문에 업무 데이터가 포함될 수 있습니다.
2. **계획 비교**
   읽기 전용 진단에서 예상 행 수와 스캔 방식을 살핍니다. EXPLAIN ANALYZE는 실제 쿼리를 실행하므로 영향이 검증된 조건에서만 사용합니다.
3. **정리 필요성 판단**
   테이블별 사용량, 죽은 튜플 추정치, 마지막 autovacuum·analyze 시간과 진행 중 트랜잭션을 비교합니다.
4. **전후 기록**
   동일 표본의 응답 시간과 임시 파일 생성량, 잠금 대기 시간을 비교합니다. 연결 수와 병렬 작업 수에 따라 메모리 총량이 달라집니다.

> ⚠️ **주의** VACUUM FULL은 테이블을 다시 쓰며 강한 잠금과 추가 공간이 필요합니다. 평시 자동 정리와 분리해 중단 시간과 복구 계획을 검토합니다.

**관련 절차**

- [로컬 PostgreSQL과 Shared DB](#db)
- [DB 인증과 읽기 권한 오류](#db-error)
- [기동 뒤 별도 DB 인덱스 확인](#custom-index)
- [노드별 모니터링과 지연 구간 찾기](#monitor)

**출처**

- PDF · 03.운영관련 › 003 PostgreSQL 운영과 성능 · 12–20, 40–47쪽
- PDF · 05.Configuration › 003 PostgreSQL 구성 항목 해설
- PDF · 01.Architecture › 008 서버 용량과 두 차례의 아키텍처 검토 · 28–45쪽

**PDF별 요약**

- [01.Architecture › 008 서버 용량과 두 차례의 아키텍처 검토](polarion-pdf-index.md#folder-1-008)
- [03.운영관련 › 003 PostgreSQL 운영과 성능](polarion-pdf-index.md#folder-3-003)
- [05.Configuration › 001 기본 설치에서 달라진 속성](polarion-pdf-index.md#folder-5-001)
- [05.Configuration › 003 PostgreSQL 구성 항목 해설](polarion-pdf-index.md#folder-5-003)

<a id="custom-index"></a>

### 기동 뒤 별도 DB 인덱스 확인

_현장 스크립트가 만드는 SQL 인덱스와 Polarion 검색 색인의 상태를 나눠 확인합니다._

**이럴 때 봅니다**　재설치 뒤 특정 조회만 느려지거나 자동 실행 여부를 확인할 때

1. **실행 경로 찾기**
   서비스 기동에서 후속 스크립트로 이어지는 지점과 실행 계정, 대상 DB를 확인합니다. 한 작업본은 기동 뒤 600초를 기다리게 되어 있습니다.
2. **실제 생성 확인**
   시작 시각과 종료 코드, DB 로그를 맞춘 뒤 대상으로 삼은 스키마에서 인덱스 이름, 열 순서와 유효 상태를 대조합니다.
3. **성능 확인**
   동일한 조회의 실행 계획과 소요 시간을 전후로 비교합니다. 이미 존재하는 인덱스를 재생성하거나 운영 중 중복 실행하지 않도록 실행 주체를 확인합니다.

> 💡 **팁** 600초는 그 스크립트의 지연값입니다. DB 준비 완료나 인덱스 생성 성공을 보장하지 않습니다.

**관련 절차**

- [예약 작업의 실행 이력](#jobs)
- [PostgreSQL 지연과 정리 작업](#db-maint)
- [검색 누락과 Reindex 소요 시간](#reindex)

**출처**

- PDF · 03.운영관련 › 003 PostgreSQL 운영과 성능 · 31–39쪽
- PDF · 할일 › 003 7월 25일 확인 목록
- PDF · 할일 › 002 7월 11일 점검 목록 · 2쪽
- PDF · 회의 › 001 인프라 협의 이력 · 17–22쪽

**PDF별 요약**

- [03.운영관련 › 003 PostgreSQL 운영과 성능](polarion-pdf-index.md#folder-3-003)
- [할일 › 002 7월 11일 점검 목록](polarion-pdf-index.md#folder-13-002)
- [할일 › 003 7월 25일 확인 목록](polarion-pdf-index.md#folder-13-003)

<a id="mail"></a>

### 메일 알림과 STARTTLS 확인

_이벤트 생성부터 메일 서버 수신과 본문 표시까지 단계를 나눕니다._

**이럴 때 봅니다**　배포 후 알림이 오지 않거나 메일의 삽입 그림만 빠지는 경우

| 단계 | 확인할 내용 |
| --- | --- |
| 이벤트·수신자 | 알림 활성 여부, Watcher와 수신 조건, 실제 변경 이력 |
| 서버 연결 | 발송 노드의 이름 해석과 접속, 릴레이가 허용한 포트와 암호화 방식 |
| 인증·전송 | STARTTLS 협상, 인증서 신뢰, 인증 실패와 릴레이 거절 메시지 구분 |
| 수신·표시 | 시험 수신함의 도착 시각과 본문, 이미지 주소 접근 권한과 메일 클라이언트 표시 정책 |

> ⚠️ **주의** 자료에 포함된 제품 JAR 내부의 메일 설정 변경은 현장 실험입니다. 현재 버전이 지원하는 설정과 공급사 안내를 우선 확인하고 패치 후 유지 여부를 검증하세요.

**관련 절차**

- [로그 위치와 진단 자료 수집](#logs)
- [이미지·문서 변환과 PDF 한글](#convert)
- [프로젝트 개설과 권한 확인](#project-admin)

**출처**

- PDF · 03.운영관련 › 002 Polarion 운영과 노드 복제 · 43–47쪽
- PDF · 06. Trouble Shooting › 005 전환 후 발생한 증상 · 5–7쪽
- PDF · 할일 › 002 7월 11일 점검 목록 · 1쪽

**PDF별 요약**

- [03.운영관련 › 002 Polarion 운영과 노드 복제](polarion-pdf-index.md#folder-3-002)
- [할일 › 002 7월 11일 점검 목록](polarion-pdf-index.md#folder-13-002)

<a id="rt"></a>

### Resource Traceability와 코드 연결

_커밋 이력에서 변경을 찾는 경로와 함수·메서드 등 코드 요소를 따라가는 경로를 구분합니다._

**이럴 때 봅니다**　커밋은 보이지만 코드 요소 탐색이 끊기거나 추적 서비스에서 400이 발생할 때

1. **기준 항목 선택**
   Work Item ID와 저장소, 기준 리비전, 소스 파일 및 대상 함수 이름을 정합니다.
2. **분석 범위 확인**
   연결한 저장소 유형과 로컬 복제본의 최신 상태, 언어별 파서 지원 범위, 코드 주석의 참조를 확인합니다.
3. **결과 대조**
   같은 항목에서 커밋 링크와 코드 요소 링크를 각각 따라갑니다. 커밋 연결만 성공했다면 파싱 대상과 서비스 처리 이력을 봅니다.
4. **HTTP 오류 분리**
   원자료의 400 사례에서는 요청 Host를 점검했습니다. 프록시가 전달한 주소와 서비스가 허용한 주소를 비교합니다. 호스트 검증을 일괄 해제하지 않습니다.

**관련 절차**

- [Git 커밋과 Work Item 연결](#dev)
- [REST API와 Swagger UI](#rest)
- [Apache와 로드밸런서](#web)

**출처**

- PDF · Polarion 잡지식 › 001 Resource Traceability Server
- PDF · 05.Configuration › 001 기본 설치에서 달라진 속성 · 36–40쪽
- PDF · 06. Trouble Shooting › 001 Polarion 기동·성능·화면 장애 · 34쪽
- PDF · 04.개발관련 › 008 Git 저장소와 Work Item 연결

**PDF별 요약**

- [04.개발관련 › 008 Git 저장소와 Work Item 연결](polarion-pdf-index.md#folder-4-008)
- [Polarion 잡지식 › 001 Resource Traceability Server](polarion-pdf-index.md#folder-9-001)

## 05 장애 대응

<a id="ts-index"></a>

### 증상별 장애 목차

_신고 문구로 첫 확인 지점을 찾습니다. 아래 관련 절차에서 증상별 절차로 이동할 수 있습니다._

**이럴 때 봅니다**　장애 접수 직후 담당 서버와 수집할 자료를 결정할 때

| 사용자가 보는 현상 | 먼저 확인 | 분기 기준 |
| --- | --- | --- |
| Starting에서 멈춤 | 기동 로그의 첫 예외 | JDK, 수신 포트, Coordinator, 시스템 DB |
| 로그인 반복·화면 깨짐 | 발생 범위와 브라우저 응답 | 개인 권한, SAML, 특정 노드 |
| 문서 트리 지연·Export 정지 | main의 요청 번호, XLog | 트리 조회, 본문, 대량 내보내기 |
| 노드 전체 응답 지연 | GC 정지, SWAP, 파일 사용량 | 한 노드 자원인지 공유 서비스인지 |
| 프로젝트 생성·이동 실패 | access 파싱 오류 | 그룹 정의와 참조 문법 |
| 권한 저장만 실패 | Apache의 PUT 상태 | 저장소 경로와 차단 규칙 |
| 권한 변경 직후 CPU 급등 | access 변경 횟수와 잠금 | 대량 갱신, 다른 SVN 요청 대기 |
| 특정 DB 도구만 접속 실패 | 서버 접속과 클라이언트 차이 | 드라이버, 인증 방식과 TLS |
| 저장은 됐는데 검색되지 않음 | SVN 리비전과 노드 처리 위치 | 지연, 검색 범위 또는 색인 누락 |
| 이미지·PDF만 실패 | 같은 첨부의 원본 다운로드 | 공유 마운트, 변환 서버 또는 폰트 |

> ⚠️ **주의** 같은 증상이라도 영향 범위가 다르면 원인이 달라집니다. 시작 시각, 마지막 정상 시각, 영향 환경, 변경 이력을 먼저 적고 재시작 전에 로그를 보존합니다.

| 추가 증상 | 먼저 확인할 기록 |
| --- | --- |
| 프로젝트 표시 해제 뒤 목록에서 누락 | 기존 저장소의 리비전, 프로젝트 표시와 권한, 검색 색인 순서 |
| 특정 노드만 반복 실패 | 첫 access.version·캐시 초기화 오류와 실제 로딩한 설정 |
| 외부 첨부만 내려받기 실패 | 전환 전후 저장 위치와 마운트, 파일 존재 여부 |
| History 조회 지연 | 재색인과 이력 생성의 종료 시각, 불일치가 남은 항목 ID |

**관련 절차**

- [Starting 멈춤과 클러스터 오류](#startup)
- [로그인 실패와 세션 종료](#login)
- [문서 지연과 Export 시간 초과](#slow)
- [긴 GC와 Too many open files](#gc)
- [프로젝트 생성·이동 오류](#svn-access-dash)
- [2606에서 access 저장 실패](#svn-access-put)
- [권한 변경 직후 SVN CPU 급등](#svn-cpu)
- [DB 인증과 읽기 권한 오류](#db-error)
- [검색 누락과 Reindex 소요 시간](#reindex)
- [이미지·문서 변환과 PDF 한글](#convert)
- [Support Center와 IR 인계](#ir)
- [프로젝트 표시 해제 후 조회 누락](#project-error)
- [캐시 초기화 실패와 문서 편집 지연](#cache-check)
- [다른 환경의 지원 사례 적용 기준](#case-notes)
- [외부 첨부 전환과 원복 시험](#attachment-switch)
- [데이터 불일치와 이력 생성 지연](#history)

**출처**

- PDF · 06. Trouble Shooting › 001 Polarion 관련 · 2–34쪽
- PDF · 06. Trouble Shooting › 002 svn 관련 · 2–9쪽
- PDF · 06. Trouble Shooting › 003 postgresql · 2–3쪽
- PDF · 06. Trouble Shooting › 005 업그레이드후 · 2–7쪽
- PDF · 03.운영관련 › 018 기타 · 4–6쪽

**PDF별 요약**

- [06. Trouble Shooting › 001 Polarion 기동·성능·화면 장애](polarion-pdf-index.md#folder-6-001)

<a id="startup"></a>

### Starting 멈춤과 클러스터 오류

_화면에 남은 마지막 문구보다 기동 로그가 처음 실패한 위치를 봅니다._

**이럴 때 봅니다**　Polarion starting, please wait! 또는 Unable to listen이 보일 때

| 로그 단서 | 첫 확인 | 다음 판단 |
| --- | --- | --- |
| Starting Polarion service | 실행한 서비스의 Java 버전과 config.sh | 셸의 Java와 서비스의 JDK가 다를 수 있음 |
| Unable to listen · 8887 | 포트 점유 프로세스, 로컬 주소와 이름 해석 | 남은 프로세스인지 잘못된 바인딩 주소인지 구분 |
| No valid license | 라이선스 서버 응답, 직후의 ConfigurationException | 시스템 DB 미설정을 먼저 해결할 경우가 있음 |
| Faulty members · 45565 | 상대 노드의 멈춤과 세션 복제 시간 초과 | 같은 시각 GC와 네트워크 문제 대조 |
| unexpected hostname | 정상 외부 주소와 전달된 Host | 프록시와 허용 주소의 차이를 확인 |

**포트와 기동 상태 확인**

```
ss -ltnp 'sport = :8887'
systemctl status polarion --no-pager
```

> 💡 **팁** 기동 완료 뒤에도 LB 등록 상태와 로그인, 대표 프로젝트 조회까지 확인합니다. 화면이 오래 떠 있다는 이유만으로 기동을 반복하지 않습니다.

**관련 절차**

- [2606 업그레이드 중 만난 오류 5건](#upgrade-2606-errors)
- [Coordinator와 클러스터 상태](#coordinator)
- [로컬 PostgreSQL과 Shared DB](#db)

**출처**

- PDF · 06. Trouble Shooting › 001 Polarion 관련 · 5–8, 15–17, 27–29쪽
- PDF · 02.설치관련 › 006 2404 → 2606 업그레이드 · 21–24쪽

**PDF별 요약**

- [06. Trouble Shooting › 001 Polarion 기동·성능·화면 장애](polarion-pdf-index.md#folder-6-001)
- [기타 › 004 서로 다른 버전을 연결한 기동 시험](polarion-pdf-index.md#folder-10-004)

<a id="login"></a>

### 로그인 실패와 세션 종료

_한 사용자, 한 노드, 모든 사용자의 오류를 분리합니다._

**이럴 때 봅니다**　SSO 성공 후 다시 로그인 창으로 돌아오거나 갑자기 세션이 끊길 때

| 범위 | 우선 확인 | 기록할 증거 |
| --- | --- | --- |
| 한 사용자 | 실제 활성 상태, 라이선스 할당과 프로젝트 권한 | 다른 프로젝트에서도 실패하는지 |
| 한 노드 | 공유 인증 파일 참조, 로그인 정적 파일과 헤더 | 해당 노드의 첫 오류와 정상 노드 차이 |
| 전체 | 인증 제공자 응답, Coordinator, SVN 연결과 최근 인증서 변경 | 첫 실패한 요청과 응답 코드 |
| 복제·이관 직후 | 인증 자료와 access, 저장소의 백업 시점 | 같은 시점 자료로 복원했는지 |

세션 종료 로그에서 Catalina-utility는 해당 노드의 만료, ZooKeeperEventDispatcher는 다른 노드에서 전파된 로그아웃, Tribes는 세션 복제와 관련된 단서입니다. 같은 사용자의 앞뒤 요청과 시간 순서를 맞춰 봅니다.

> ⚠️ **주의** page.xml 누락과 일부 사용자 화면 오류는 기록만으로 원인이 확정되지 않습니다. 재현 경로와 최초 예외를 수집하고 계정 초기화나 브라우저 보호 기능 해제는 피합니다.

**관련 절차**

- [SSO 등록과 메타데이터 변경](#sso)
- [라이선스 할당과 갱신](#license)
- [SVN 저장소와 리비전 확인](#svn)
- [로그아웃 시각과 세션 전파](#session)

**출처**

- PDF · 03.운영관련 › 010 L사 관련 설정 · 13–15쪽
- PDF · 03.운영관련 › 002 Polarion 관련 · 12–14, 40–42쪽
- PDF · 06. Trouble Shooting › 001 Polarion 관련 · 13–14, 24, 33쪽
- PDF · 03.운영관련 › 009 SSO & 로그인 관련 · 6–8쪽

<a id="slow"></a>

### 문서 지연과 Export 시간 초과

_트리 확장, 본문 열기, 대량 내보내기의 시간을 분리해 측정합니다._

**이럴 때 봅니다**　Documents & Pages가 느리거나 took too long to process 오류가 날 때

1. **동일한 조건을 만듭니다**
   프로젝트, 폴더 수, 권한, 필터, 노드와 브라우저를 기록합니다. 첫 조회와 반복 조회를 구분하고 변경 전후에 같은 경로를 사용합니다.
2. **요청 하나를 추적합니다**
   화면 오류의 REQ 번호와 main 로그의 OperationTimeoutException을 연결합니다. 내보내기 요청은 High server load 경고와 겹쳤는지도 확인합니다.
3. **대기 지점을 찾습니다**
   Scouter XLog에서 오래 걸린 구간을 찾고 같은 시간대의 스레드, GC, SQL 대기와 SVN 권한 변경을 맞춰 봅니다.

| 비교 사례 | 관찰과 해석 |
| --- | --- |
| 폴더 3,000개 시험 | 2506 EA에서 트리와 본문 개선 폭이 달랐습니다. 사용자가 기다린 동작을 별도로 기록합니다. |
| 읽기 요청 종료 | 한 기록의 590초는 당시 오류가 발생한 시간입니다. 다른 버전의 기본 제한 시간으로 간주하지 않습니다. |

> ⚠️ **주의** 시간 제한을 늘리기 전에 요청이 왜 오래 걸리는지 확인합니다. 운영에서 대량 내보내기를 반복해 장애를 재현하지 않습니다.

**관련 절차**

- [긴 GC와 Too many open files](#gc)
- [핫픽스와 성능 회귀 시험](#hotfix)
- [Support Center와 IR 인계](#ir)

**출처**

- PDF · 06. Trouble Shooting › 001 Polarion 관련 · 2–4, 9–12쪽
- PDF · 03.운영관련 › 014 IR 관련 · 6–10쪽
- PDF · 03.운영관련 › 018 기타 · 4–5쪽

**PDF별 요약**

- [03.운영관련 › 010 현장 구성과 연계 작업](polarion-pdf-index.md#folder-3-010)
- [03.운영관련 › 012 2404 핫픽스 이력](polarion-pdf-index.md#folder-3-012)
- [03.운영관련 › 018 내보내기 장애와 환경별 재색인](polarion-pdf-index.md#folder-3-018)

<a id="gc"></a>

### 긴 GC와 Too many open files

_메모리 압박, 열린 파일의 누적, 프록시 대기를 같은 시각에 비교합니다._

**이럴 때 봅니다**　요청이 한꺼번에 밀리거나 새 연결을 열 수 없을 때

| 관찰 | 대조 자료 | 판단 기준 |
| --- | --- | --- |
| GC 정지 증가 | GC 전후 Heap, 시스템 메모리와 swap 입출력 | 회수 후 점유량이 줄어드는지, 시스템 전체가 느려졌는지 |
| 열린 파일 증가 | 서비스 PID별 현재 값과 soft·hard 한도 | httpd와 JVM 중 어느 쪽이 먼저 한도에 닿는지 |
| 대기 요청 누적 | 시차를 둔 스레드 덤프와 DB 대기 | 같은 호출에서 대기하는 스레드가 반복되는지 |

**서버 전체와 서비스별 한도를 구분하는 조회**

```
vmstat 1 5
systemctl show httpd polarion -p Id -p MainPID -p LimitNOFILE
cat /proc/sys/fs/file-max
```

> ⚠️ **주의** 기록의 SWAP 조정과 파일 한도 상향은 특정 환경의 대응 사례입니다. 누수나 동시 요청 증가 여부를 확인하기 전에 시스템 전체 설정을 바꾸지 않습니다.

**관련 절차**

- [문서 지연과 Export 시간 초과](#slow)
- [로그 위치와 진단 자료 수집](#logs)
- [Support Center와 IR 인계](#ir)

**출처**

- PDF · 06. Trouble Shooting › 005 업그레이드후 · 4쪽
- PDF · 06. Trouble Shooting › 001 Polarion 관련 · 15–17, 26쪽
- PDF · 03.운영관련 › 002 Polarion 관련 · 48–49쪽
- PDF · 03.운영관련 › 013 모니터링 관련 · 3–5쪽

**PDF별 요약**

- [06. Trouble Shooting › 005 전환 후 발생한 증상](polarion-pdf-index.md#folder-6-005)

<a id="svn-access-dash"></a>

### 프로젝트 생성·이동 오류

_Create Project 또는 Move Project 오류에서 SVN access의 그룹 이름과 참조를 확인한 사례입니다._

**이럴 때 봅니다**　2606 이후 프로젝트 관리 기능 오류

2606 전환 뒤 프로젝트 생성·이동에서 오류가 났습니다. 사례에서는 SVN access 파일에 두 개의 하이픈으로 시작하는 그룹 정의와 이를 가리키는 참조가 함께 남아 있었습니다.

1. **변경 전 상태를 보존합니다**
   현재 access와 마지막으로 정상 동작한 버전의 차이를 확인하고 해당 그룹이 쓰이는 경로를 기록합니다.
2. **정의와 참조를 대조합니다**
   검증 환경에서 해당 그룹의 존재와 빈 역할을 검사합니다. 권한 소유자가 확인한 이름으로 정의와 참조를 함께 정리합니다.
3. **권한을 재검증합니다**
   테스트 프로젝트의 생성과 이동, 기존 사용자의 읽기, 미허용 사용자의 접근 거부까지 확인합니다.

> ⚠️ **주의** 하이픈이 포함된 모든 줄을 일괄 삭제하면 정상 권한을 잃을 수 있습니다. 실제 오류와 연결된 항목만 검토합니다.

**관련 절차**

- [2606에서 access 저장 실패](#svn-access-put)
- [권한 변경 직후 SVN CPU 급등](#svn-cpu)
- [2404 → 2606 업그레이드](#upgrade-2606)

**출처**

- PDF · 06. Trouble Shooting › 002 svn 관련 · 2쪽
- PDF · 02.설치관련 › 006 2404 → 2606 업그레이드 · 7쪽

**PDF별 요약**

- [06. Trouble Shooting › 002 SVN 접근과 권한 변경 장애](polarion-pdf-index.md#folder-6-002)

<a id="svn-access-put"></a>

### 2606에서 access 저장 실패

_권한 변경이 저장되지 않는 문제. SVN 서버의 업로드 확장자 제한 규칙이 .polarion/access 갱신(PUT)까지 막고 있었습니다._

**이럴 때 봅니다**　사용자·권한 변경이 저장되지 않을 때

1. **실패한 요청을 식별합니다**
   저장 시각의 SVN Apache 로그에서 내부 access 갱신 PUT의 상태와 해당 요청을 거부한 규칙을 확인합니다.
2. **변경 범위를 제한합니다**
   이 사례에서는 업로드 제한 규칙이 내부 갱신까지 차단했습니다. 보안 담당자와 필요한 경로와 메서드에 한해 규칙 순서를 검토합니다.
3. **정상과 차단을 함께 시험합니다**
   검증 환경에서 설정 문법과 권한 저장을 확인하고, 허용되지 않은 업로드와 비인가 권한 변경은 여전히 거부되는지 확인합니다.

> ⚠️ **주의** 클라이언트 이름만으로 허용하거나 PUT 전체를 열지 않습니다. 검증에 실패하면 기존 승인본으로 복구하고 요청 시각과 규칙 식별자를 남깁니다.

**관련 절차**

- [프로젝트 생성·이동 오류](#svn-access-dash)
- [Apache와 로드밸런서](#web)
- [권한 변경 직후 SVN CPU 급등](#svn-cpu)

**출처**

- PDF · 06. Trouble Shooting › 002 svn 관련 · 3쪽
- PDF · 03.운영관련 › 004 SVN 관련 · 10–11쪽

**PDF별 요약**

- [06. Trouble Shooting › 002 SVN 접근과 권한 변경 장애](polarion-pdf-index.md#folder-6-002)

<a id="svn-cpu"></a>

### 권한 변경 직후 SVN CPU 급등

_업그레이드 후 사용자 권한을 부여할 때 SVN 서버 CPU가 치솟고 오류 팝업이 뜨던 문제입니다._

**이럴 때 봅니다**　권한 변경 시 “Sorry, an error was reported by the Subversion repository” 또는 “Cannot communicate with server”

사용자 권한 부여와 여러 노드의 저장소 접근이 겹친 사례입니다. access가 반복 갱신되며 잠금과 대기가 늘었고, SVN CPU가 치솟으면서 클라이언트에 통신 오류가 나타났습니다.

| 시간 순서 | 확인할 기록 |
| --- | --- |
| 변경 직전 | 대상 사용자와 역할 수, 정상 응답시간, 직전 백업 시각 |
| 장애 중 | access 갱신 횟수, 잠금·CPU, Apache 대기와 동시 SVN 요청 |
| 변경 후 | 오래된 access 사본 이동 작업, 실패한 권한 저장, 정상 요청 회복 여부 |

> ⚠️ **주의** 과거 지원 사례에는 Apache 경로별 권한 검사 변경이 포함됩니다. 직접 SVN을 쓰는 사용자에게도 영향을 주므로 일반 복구 방법으로 적용하지 않습니다. 보안 검토와 허용·거부 시험을 먼저 거칩니다.

**관련 절차**

- [정기 작업(crontab)](#cron)
- [SVN 저장소와 리비전 확인](#svn)
- [Support Center와 IR 인계](#ir)

**출처**

- PDF · 06. Trouble Shooting › 005 업그레이드후 · 2–3쪽
- PDF · 06. Trouble Shooting › 001 Polarion 관련 · 12쪽
- PDF · 02.설치관련 › 005 업그레이드(신규설치) · 28쪽

**PDF별 요약**

- [06. Trouble Shooting › 005 전환 후 발생한 증상](polarion-pdf-index.md#folder-6-005)

<a id="db-error"></a>

### DB 인증과 읽기 권한 오류

_서버, 접속 도구, 애플리케이션 가운데 실패하는 경로를 먼저 찾습니다._

**이럴 때 봅니다**　SCRAM channel binding check failed 또는 polarion_readonly가 보일 때

| 상황 | 분리 방법 | 후속 조치 |
| --- | --- | --- |
| 서버 접속 성공, DBeaver 실패 | DB와 사용자, TLS 경로가 같은지 비교 | JDBC 드라이버와 인증서 신뢰 경로, 채널 바인딩 호환성 확인 |
| 문서 클릭 시 읽기 역할 오류 | 발생 시점과 SQLSTATE, 실제 접속 DB 기록 | 정상 환경의 역할과 스키마 권한을 DBA와 비교 |
| 기동 중 DatabaseConfiguration, shared | 공유 설정을 읽었는지와 시스템 DB 존재 확인 | 노드 로컬 DB와 공용 접속 대상을 분리 |
| 조회 지연 | 느린 쿼리 로그, 통계, 잠금 대기와 디스크 확인 | 변경 전후 실행 시간과 실행 계획 비교 |

> ⚠️ **주의** 인증 검증 해제, 권한 일괄 부여, VACUUM FULL은 첫 조치로 사용하지 않습니다. 마지막 작업은 강한 잠금과 추가 공간이 필요합니다. 읽기 역할 사례에는 노드 속성을 바꾼 뒤 재기동한 기록이 있습니다. 같은 문서 조회와 재기동을 모두 재검증한 결과는 별도로 확인하세요.

**관련 절차**

- [로컬 PostgreSQL과 Shared DB](#db)
- [2606 업그레이드 중 만난 오류 5건](#upgrade-2606-errors)
- [Support Center와 IR 인계](#ir)

**출처**

- PDF · 03.운영관련 › 003 PostgreSQL 관련 · 3–5, 12–21쪽
- PDF · 06. Trouble Shooting › 003 postgresql · 2–3쪽
- PDF · 02.설치관련 › 006 2404 → 2606 업그레이드 · 23–24쪽

**PDF별 요약**

- [04.개발관련 › 003 개발 도구에서 PostgreSQL 접속](polarion-pdf-index.md#folder-4-003)
- [06. Trouble Shooting › 003 PostgreSQL 읽기 역할 오류](polarion-pdf-index.md#folder-6-003)
- [기타 › 006 제목 없는 메모 · PostgreSQL 연결 화면](polarion-pdf-index.md#folder-10-006)

<a id="ir"></a>

### Support Center와 IR 인계

_지원 담당자가 같은 현상을 재현할 수 있도록 결과와 근거를 한 건으로 묶습니다._

**이럴 때 봅니다**　긴급 복구 뒤 원인 분석을 이어가거나 제품 결함을 문의할 때

| 지원 요청에 담을 내용 | 기록 방법 |
| --- | --- |
| 범위 | 제품 빌드·패치, 환경, 영향 노드와 사용자가 하지 못한 일 |
| 재현 | 사전 조건, 최소 동작, 기대 결과와 실제 결과, 재현 빈도 |
| 시간선 | 시간대, 마지막 정상 시각, 첫 오류, 조치와 회복 시각 |
| 비교 자료 | 정상·비정상 노드의 같은 시간대 로그, 오류 번호와 소요 시간 |
| 후속 담당 | 임시 조치 유효기간, 담당자 역할, 다음 확인일과 고객 공지 상태 |

1. **지원 요청 전**
   PDT, JFR, Thread dump 중 현상과 맞는 자료를 선택합니다. 수집 시점과 범위를 적고 사용자 정보와 인증 자료를 제거합니다.
2. **답변 후**
   지원 건과 PR·ER의 상태를 연결해 기록합니다. 임시로 복구된 상태와 결함 수정이 검증된 상태를 구분하고 다음 정기회의에서 미결 사항을 확인합니다.

**관련 절차**

- [로그 위치와 진단 자료 수집](#logs)
- [문서 지연과 Export 시간 초과](#slow)
- [핫픽스와 성능 회귀 시험](#hotfix)
- [다른 환경의 지원 사례 적용 기준](#case-notes)
- [회의 안건과 미결 지원 건 인계](#meeting)

**출처**

- PDF · 할일 › 004 업무 하고있는일 · 2024-10-17
- PDF · 03.운영관련 › 014 IR 관련 · 2–10쪽
- PDF · 03.운영관련 › 013 모니터링 관련 · 2–5쪽
- PDF · 03.운영관련 › 006 로그관련 · 7–10쪽

**PDF별 요약**

- [03.운영관련 › 014 IR 자료와 문서 지연 비교](polarion-pdf-index.md#folder-3-014)
- [06. Trouble Shooting › 006 별도 환경의 제품 지원 사례](polarion-pdf-index.md#folder-6-006)
- [기타 › 005 22R2에서 2404로 전환할 때의 질의](polarion-pdf-index.md#folder-10-005)
- [할일 › 001 7월 3일 인계 목록](polarion-pdf-index.md#folder-13-001)
- [회의 › 003 제품 지원 협의](polarion-pdf-index.md#folder-14-003)

<a id="session"></a>

### 로그아웃 시각과 세션 전파

_세션 만료, 노드 고정 쿠키 만료, 프록시 응답 시간 초과는 다른 사건입니다._

**이럴 때 봅니다**　업무 중 세션이 풀리거나 특정 노드에서만 재로그인을 요구할 때

| 단서 | 의미 | 대조할 기록 |
| --- | --- | --- |
| Catalina-utility | 로컬 세션 만료 처리 가능성 | 마지막 활동 시각과 서버의 비활동 제한 |
| SsoWatcher | 현재 노드에 남은 오래된 세션 정리 | 마지막 정상 요청과 정리 시각 |
| ZooKeeper | 다른 노드에서 명시한 로그아웃 전파 | 최초 로그아웃을 남긴 노드와 전파 순서 |
| Tribes 메시지 | 노드 간 세션 복제 상태 | 노드 이탈·재참가와 복제 지연 시각 |
| LB 쿠키 | 같은 노드로 연결하는 기간 | 쿠키 만료 전후 처리 노드 변경 |
| Apache 프록시 | 백엔드 응답 대기 한도 | 해당 요청 실패 이후 다른 요청의 로그인 유지 여부 |

원자료에는 세션 설정을 분으로, 고정 쿠키를 초로 기재한 예가 있습니다. 값을 같은 단위로 바꿔 비교하되 실제 만료를 일으킨 로그가 어느 계층에서 먼저 나왔는지 확인하세요.

**관련 절차**

- [로그인 실패와 세션 종료](#login)
- [SSO 등록과 메타데이터 변경](#sso)
- [Apache와 로드밸런서](#web)

**출처**

- PDF · 03.운영관련 › 002 Polarion 운영과 노드 복제 · 40–42쪽
- PDF · 03.운영관련 › 010 현장 구성과 연계 작업 · 13–15쪽
- PDF · 06. Trouble Shooting › 001 Polarion 기동·성능·화면 장애 · 13–17쪽

**PDF별 요약**

- [03.운영관련 › 002 Polarion 운영과 노드 복제](polarion-pdf-index.md#folder-3-002)
- [03.운영관련 › 005 Apache httpd 운영](polarion-pdf-index.md#folder-3-005)
- [03.운영관련 › 009 SSO 및 로그인 변경](polarion-pdf-index.md#folder-3-009)
- [03.운영관련 › 010 현장 구성과 연계 작업](polarion-pdf-index.md#folder-3-010)
- [05.Configuration › 001 기본 설치에서 달라진 속성](polarion-pdf-index.md#folder-5-001)
- [06. Trouble Shooting › 001 Polarion 기동·성능·화면 장애](polarion-pdf-index.md#folder-6-001)
- [Polarion 잡지식 › 002 Apache JServ Protocol](polarion-pdf-index.md#folder-9-002)

<a id="cache-check"></a>

### 캐시 초기화 실패와 문서 편집 지연

_시작 중 발생한 예외와 사용 중 발생한 지연에 서로 다른 증거가 필요합니다._

**이럴 때 봅니다**　한 노드만 올라오지 않거나 문서를 열고 편집할 때만 느려질 때

| 관찰 | 확인할 사항 |
| --- | --- |
| 특정 노드의 access.version 오류 | 첫 예외와 파일의 추가 문자·줄바꿈, 소유권을 정상 노드와 비교 |
| ehcache 초기화 실패 | 기동 시 읽은 설정과 실제 캐시 경로, 접근 권한 및 남아 있는 프로세스 확인 |
| 같은 문서가 두 번째부터 빠름 | 최초 조회와 재조회, 단일 탭과 여러 탭의 요청 시간 비교 |
| 긴 일반 텍스트에서 편집 지연 | 내용 길이가 다른 표본과 협업 알림 유무를 각각 비교 |

> ⚠️ **주의** 캐시 설정을 합치는 방식은 자료마다 설명이 다릅니다. 적용 버전의 로딩 순서와 실행 로그로 확인한 뒤 변경하세요. 기동 오류만 보고 공유 파일이나 캐시를 일괄 삭제하지 않습니다.

**관련 절차**

- [Starting 멈춤과 클러스터 오류](#startup)
- [노드 설정과 로컬 캐시](#node)
- [문서 지연과 Export 시간 초과](#slow)
- [노드별 모니터링과 지연 구간 찾기](#monitor)

**출처**

- PDF · 03.운영관련 › 002 Polarion 운영과 노드 복제 · 3–8, 15–26쪽
- PDF · 03.운영관련 › 010 현장 구성과 연계 작업 · 7–12쪽
- PDF · 회의 › 001 인프라 협의 이력 · 14–16쪽

**PDF별 요약**

- [기타 › 009 제목 없는 메모 · 캐시 저장 단위](polarion-pdf-index.md#folder-10-009)
- [회의 › 006 10월 8일 운영 메모](polarion-pdf-index.md#folder-14-006)

<a id="project-error"></a>

### 프로젝트 표시 해제 후 조회 누락

_저장소에 내용이 남아 있는지, 프로젝트로 인식되는지, 색인에 보이는지를 차례로 확인합니다._

**이럴 때 봅니다**　Unmark 이후 프로젝트 목록이나 특정 Work Item에서 내용이 사라졌을 때

1. **범위와 권한 확인**
   All Projects와 My Projects를 비교하고 같은 권한으로 확인합니다. Repository Browser 메뉴가 숨겨졌다는 사실만으로 저장소 접근 불가를 판단하지 않습니다.
2. **원본 보전**
   기존 위치와 마지막 리비전, 프로젝트 설정과 남은 권한 정의를 확인합니다. 같은 이름의 새 프로젝트를 만들면 기존 설정과 충돌할 수 있습니다.
3. **프로젝트 인식 복구**
   기존 위치를 다시 프로젝트로 표시해야 한다면 템플릿과 기존 권한 처리 방법을 검토합니다. 원래 경로와 대표 항목 ID로 결과를 확인합니다.
4. **검색 일치 확인**
   원본이 정상인데 누락되면 2404 사례의 Index Refresh와 Check Index를 순서대로 검토합니다. 전체 재색인은 영향도와 작업 시간을 산정한 뒤 계획합니다.

**관련 절차**

- [프로젝트 개설과 권한 확인](#project-admin)
- [프로젝트 생성·이동 오류](#svn-access-dash)
- [검색 누락과 Reindex 소요 시간](#reindex)

**출처**

- PDF · 03.운영관련 › 002 Polarion 운영과 노드 복제 · 9–14, 27–34쪽
- PDF · 06. Trouble Shooting › 001 Polarion 기동·성능·화면 장애 · 9–12쪽

**PDF별 요약**

- [03.운영관련 › 002 Polarion 운영과 노드 복제](polarion-pdf-index.md#folder-3-002)
- [06. Trouble Shooting › 001 Polarion 기동·성능·화면 장애](polarion-pdf-index.md#folder-6-001)

<a id="case-notes"></a>

### 다른 환경의 지원 사례 적용 기준

_유사한 오류 문구가 있어도 설치판과 직전 변경이 다르면 원인부터 다시 확인합니다._

**이럴 때 봅니다**　지원 이력에서 유사한 메시지를 찾았을 때

| 사례 | 먼저 모을 증거 | 추가 확인 |
| --- | --- | --- |
| 워크플로 조건 검사 오류 | 실패한 Action, 상태와 사용자 역할 | 조건에서 참조하는 필드명과 값, 대소문자 |
| 필드 정의 XML 오류 | 첫 파싱 오류의 줄과 직전 정상본 | 구문, 필드 형식, 열거형 ID 중복 |
| 설명 필드 편집 불가 | 유형별 권한과 실제 역할 | 읽기·쓰기 권한과 워크플로 상태 |
| 요청 종료·EOF | 노드와 프록시 양쪽의 시각과 응답 상태 | 사용자 취소, 연결 종료, 실제 서버 예외 구분 |
| 만료일이 다른 라이선스 | 재활성화 전후 할당량과 만료 표시 | 계약별 발급 내역과 지원 답변. 원인 미확정 |

> 💡 **팁** 이력 생성 중 중복 키가 기록된 경우에는 DB 버전, 대상 리비전과 가장 먼저 발생한 예외를 보전합니다. 임의로 행을 삭제하면 이후 재현과 원인 확인이 어려워집니다.

**관련 절차**

- [Support Center와 IR 인계](#ir)
- [라이선스 할당과 갱신](#license)
- [프로젝트 표시 해제 후 조회 누락](#project-error)

**출처**

- PDF · 06. Trouble Shooting › 006 별도 환경의 제품 지원 사례
- PDF · 06. Trouble Shooting › 004 서로 다른 만료일의 라이선스
- PDF · 회의 › 003 제품 지원 협의 · 4–5쪽

**PDF별 요약**

- [06. Trouble Shooting › 006 별도 환경의 제품 지원 사례](polarion-pdf-index.md#folder-6-006)

## 06 설치와 업그레이드

<a id="install"></a>

### 단일 설치와 클러스터 준비

_단일 서버 시험에서 통과한 항목과 여러 노드에서 다시 확인할 항목을 구분합니다._

**이럴 때 봅니다**　신규 검증 환경을 만들거나 이전 설치 기록을 재사용할 때

| 준비 항목 | 단일 인스턴스 | 클러스터 추가 확인 |
| --- | --- | --- |
| 기반 환경 | 대상 버전의 OS, JDK, DB, SVN과 글꼴 지원 | 모든 서버의 시각, 이름 해석과 연결 방향 |
| 저장 공간 | 설치 영역과 데이터·로그 여유 | 공유 마운트, 외부 첨부, 노드별 캐시와 로컬 DB 분리 |
| 인증·접속 | 서비스 기동과 대표 프로젝트 열기 | Coordinator 등록, 공용 URL과 SSO, 노드별 로그인 |
| 변환·연계 | 한글 PDF와 기존 첨부 열기 | 여러 노드에서 변환 서버와 공용 저장소 접근 |

> 💡 **팁** 설치 예시는 2404와 2512 기록이 섞여 있습니다. 2606 작업 전에는 설치 매체의 필수 변경 목록과 지원 조합을 확인하고, 현재 데이터량과 동시 요청으로 용량을 검토합니다.

**관련 절차**

- [설치 경로와 설정 파일 지도](#paths)
- [2404 → 2606 업그레이드](#upgrade-2606)
- [공유 설정과 외부 첨부](#shared)
- [설치판별 OS와 Java 확인](#platform)

**출처**

- PDF · 02.설치관련 › 002 단일 Instance 설치 · 2–12, 32쪽
- PDF · 02.설치관련 › 003 Multi Instance 설치 · 11–16, 42, 61쪽
- PDF · 02.설치관련 › 004 설치 & 업그레이드 시 확인할 사항
- PDF · 01.Architecture › 007 Server Sizing 2606 · 18–28쪽

**PDF별 요약**

- [01.Architecture › 006 클러스터 매뉴얼 메모](polarion-pdf-index.md#folder-1-006)
- [02.설치관련 › 001 버전별 지원 소프트웨어 기록](polarion-pdf-index.md#folder-2-001)
- [02.설치관련 › 003 다중 인스턴스와 역할별 설정 예제](polarion-pdf-index.md#folder-2-003)
- [Document › 001 클러스터 설치와 현장 구성 안내](polarion-pdf-index.md#folder-8-001)

<a id="upgrade-2606"></a>

### 2404 → 2606 업그레이드

_VM 복제, OS 전환, Shared DB 준비와 Jakarta 호환성 확인을 순서대로 점검합니다._

**이럴 때 봅니다**　다음 업그레이드 계획, 2606 환경 이해

2026년 검증 기록에서 정리한 순서입니다. 환경별 운영 전환 완료 여부와 실제 적용 버전은 변경 대장으로 확인합니다.

1. **(인프라) VM 복사**
   운영 VM을 복사해 업그레이드용 VM을 만듭니다.
2. **VM 정상화**
   (인프라) 접속용 도메인 준비 → 서비스 config 수정 → Polarion 접속 확인.
3. **(인프라) OS 업그레이드**
   RHEL 8.9 → 9.x. 끝나면 접속 확인.
4. **Polarion 업그레이드**
   역할별 공유 마운트와 외부 첨부, Cloud SQL의 시스템 DB를 확인합니다. 지정된 업데이트 순서에 따라 첫 노드부터 검증합니다.
5. **extension·커스텀 플러그인 복사**
   STG에서 검증한 파일을 복사합니다. 2606은 Jakarta 기반이라 javax 기반 자체 개발분은 다시 빌드해야 할 수 있습니다.
6. **색인과 이력 처리 확인**
   검색 결과와 처리 리비전, DBHistoryCreator 종료를 각각 확인하고 저장·읽기·첨부 시험을 마칩니다.

| 사전 점검 | 통과 기준 |
| --- | --- |
| OS·런타임 | 대상 빌드의 지원 조합, 서비스가 쓰는 JDK 21, SVN과 Apache 모듈, 한글·기본 글꼴 확인 |
| 저장소·인증 | access의 빈 역할과 잘못된 그룹 참조, 저장소 인증과 Apache DBD 연계 확인 |
| 공유 DB | polarion_system 존재, 모든 대상 노드의 연결과 비밀정보 참조 확인 |
| 첨부·변환 | 외부 첨부와 변환 임시 폴더의 접근, 용량 제한, 원본 다운로드 시험 |
| 클러스터·확장 | Coordinator 마운트 범위와 라이선스 방식, 작업 감시 설정, Jakarta 호환 빌드 확인 |

> ⚠️ **주의** 이전 버전과 새 버전의 노드를 같은 클러스터에 임의로 섞지 않습니다. 과거 혼합 시험에서 재기동과 커밋에 문제가 있었습니다. 데이터 변경 전 복귀 지점과 중단 기준을 확정합니다.

**관련 절차**

- [2606 업그레이드 중 만난 오류 5건](#upgrade-2606-errors)
- [검색 누락과 Reindex 소요 시간](#reindex)
- [신규 VM 전환 당일 작업 순서](#bluegreen)

**출처**

- PDF · 02.설치관련 › 006 2404 → 2606 업그레이드 · 1–10쪽
- PDF · 02.설치관련 › 006 2404 → 2606 업그레이드 · 11–24쪽
- PDF · 03.운영관련 › 018 기타 · 15–16쪽

**PDF별 요약**

- [02.설치관련 › 006 2404에서 2606으로 전환](polarion-pdf-index.md#folder-2-006)
- [새 섹션 1 › 001 설치 전 버전과 2606 준비 메모](polarion-pdf-index.md#folder-11-001)

<a id="upgrade-2606-errors"></a>

### 2606 업그레이드 중 만난 오류 5건

_STG에서 2606 update.sh를 돌리고 기동하며 실제로 만난 오류와 해결 방법입니다._

**이럴 때 봅니다**　2606 업그레이드·신규 설치 중 오류

| 단계 | 증상 | 조치 |
| --- | --- | --- |
| 설치 ① | “Validating extensions for Jakarta compatibility”에서 커스텀 extension의 JSP 검증 실패 | /opt/polarion/polarion/extensions와 /opt/polarion/polarion/plugins의 자체 개발분을 백업해 빼고 업그레이드를 먼저 끝낸 뒤 Jakarta 대응 빌드를 다시 넣음 |
| 설치 ② | Update repository에서 Internal error occurred: null | 공유 secrets manager 설정 파일의 존재, 서비스 실행 주체가 읽는 경로와 권한을 확인한 뒤 해당 단계의 재실행 가능 여부 확인 |
| 기동 ① | “Found internal status: Shutting Down” → “Starting Polarion service...” 후 반응 없음 | /opt/polarion/etc/config.sh의 JDK 경로가 17 그대로였음. JDK_HOME과 v_default_JDK를 JDK 21 경로로 수정 |
| 기동 ② | PolarionLicensing - Coordinator 오류 후 “POLARION WAS NOT ACTIVATED … No valid license” | 같은 로그에 ③의 ConfigurationException이 이어서 찍힘. ③(시스템 DB 설정)부터 해결 |
| 기동 ③ | ConfigurationException: Required configuration … (DatabaseConfiguration, shared) | sharedPG 연결 설정과 polarion_system DB 존재, 노드별 접속을 확인합니다. |

1. **최초 오류를 기준으로 나눕니다**
   설치가 끝나지 않았으면 저장소 갱신과 확장 검증 이력부터 확인합니다. 기동 문제라면 서비스가 실제로 읽는 JDK와 DB 설정을 확인합니다.
2. **수정 뒤 검증합니다**
   동일 오류가 재발하지 않는지 보고, 첫 노드에서 로그인과 대표 프로젝트 조회가 된 뒤 나머지 노드 진행을 판단합니다.

> ⚠️ **주의** 단일 서버 검증용 로컬 DB 연결값을 운영 클러스터에 복사하지 않습니다. 기동 오류에 나온 비밀정보는 오류 기록에서 제거합니다.

**관련 절차**

- [로컬 PostgreSQL과 Shared DB](#db)
- [Coordinator와 클러스터 상태](#coordinator)
- [확장 기능과 별도 라이선스](#extensions)

**출처**

- PDF · 02.설치관련 › 006 2404 → 2606 업그레이드 · 11–15쪽 (Jakarta), 16–20쪽 (저장소), 21–24쪽 (기동)

**PDF별 요약**

- [02.설치관련 › 006 2404에서 2606으로 전환](polarion-pdf-index.md#folder-2-006)

<a id="bluegreen"></a>

### 신규 VM 전환 당일 작업 순서

_새 VM에 미리 올려 둔 버전으로 운영을 넘기는 방식(Blue/Green)의 당일 순서입니다. 2024년 22R2 → 2404 전환 작업표 기준입니다._

**이럴 때 봅니다**　버전 업그레이드나 서버 교체를 신규 VM 방식으로 할 때

> ⚠️ **주의** 아래 소요 시간은 2024년 작업표에 적힌 예상치입니다. 실제 중단 창에는 사전 동결, 데이터 검증, 재색인과 복귀 판단 시간까지 포함합니다.

1. **운영 서버 서비스 종료·disable (10분)**
   “서비스 기동·종료 순서”대로 Node → Shared → SVN → Coordinator.
2. **업그레이드 서버 서비스 종료·disable (10분)**
3. **(인프라) 모든 VM 종료 (10분)**
4. **(인프라) SVN 디스크 복제 (20분)**
5. **(인프라) 기존 운영 IP를 새 VM에 승계 (25분)**
6. **(인프라) 임시 도메인을 운영 도메인으로 변경 (2분)**
7. **(인프라) 업그레이드 VM 기동**
8. **접근제어 솔루션 재시작**
   바뀐 IP를 반영하려면 필요합니다.
9. **임시 주소를 운영 주소로 전환**
   Shared의 LB와 공통 속성, Node와 Coordinator의 개별 설정을 역할별 변경표와 대조합니다. 전체 폴더의 문자열을 일괄 치환하지 않습니다.
10. **사용자 관련 파일 복사**
   Coordinator의 라이선스 할당과 Shared의 인증·권한 자료를 동결 시점에 맞춰 보호된 경로로 이관합니다.
11. **DB와 연계 설정 확인**
   운영용 DB와 보고용 DB, 로그 적재 대상이 검증 환경을 가리키지 않는지 확인합니다.
12. **로그인 집계·main 로그 이관**
   /polarion/BACKUP/LOGINUSER/user_usage/ 와 /opt/polarion/data/logs/main/ 을 기존 운영에서 복사합니다(업그레이드 서버의 기존 로그는 backup_<날짜>로 옮겨 둠).
13. **SVN 저장소 형식과 리비전 확인**
   대상 버전에 필요한 저장소 작업을 승인된 절차로 진행하고 전환 전 최종 리비전과 비교합니다.
14. **Coordinator 클러스터 데이터 복사**
   /opt/polarion/data/workspace/cluster-data/<클러스터명>/ui-data (단독 서버는 /opt/polarion/data/workspace/ui-data).
15. **서비스 기동과 접속 개방**
   Coordinator → SVN → Shared → Node 순서로 기동했던 기록입니다. 대표 문서 열기, 저장, 검색과 첨부를 확인한 뒤 승인된 시점에 신규 요청을 받습니다.

> 💡 **팁** 전환 다음 날에는 배포 대상 주소, APM에 보이는 노드명, 자동 기동 정책, cron 중복과 전날 로그인 집계를 확인합니다.

**관련 절차**

- [SVN 백업과 증분 이관](#incremental)
- [복귀 판단과 연간 DR 훈련](#dr)
- [업무 전 서비스 점검표](#check)
- [서로 다른 버전의 클러스터 분리](#cluster-cutover)

**출처**

- PDF · 02.설치관련 › 005 업그레이드(신규설치) · 27–46쪽
- PDF · 02.설치관련 › 008 사전작업 · 51–56쪽

**PDF별 요약**

- [02.설치관련 › 005 신규 VM으로 이전한 작업표](polarion-pdf-index.md#folder-2-005)
- [02.설치관련 › 009 증분 이관 당일 작업](polarion-pdf-index.md#folder-2-009)

<a id="node-clone"></a>

### 노드 복제 전후 점검

_복제본에서 바꿔야 하는 식별자와 원본에서만 실행할 작업을 구분합니다._

**이럴 때 봅니다**　VM을 복제해 노드를 추가하거나 교체할 때

1. **원본 상태를 보존합니다**
   대상과 원본을 구분해 로그, 자동 기동 상태, crontab, 역할별 설정을 보관합니다. 원본이 집계 담당 노드라면 단독 작업을 따로 표시합니다.
2. **네트워크에서 분리한 상태로 시작합니다**
   운영 LB 등록과 예약 작업 실행을 막습니다. 자기 노드 ID, worker 주소, 제어 호스트, APM 이름이 원본과 겹치지 않는지 봅니다.
3. **복제한 로컬 상태를 정리합니다**
   클러스터 공유 데이터와 로컬 workspace를 먼저 구분합니다. 재생성이 필요한 로컬 메타데이터와 로그는 승인된 절차에 따라 별도 보관합니다.
4. **연계 권한을 갱신합니다**
   원본의 개인 키를 재사용하지 않고 새 노드의 공개키를 변환 서버에 등록합니다. 마운트와 서비스 사용자 접근을 확인합니다.
5. **단독 시험 후 연결합니다**
   기동 완료, Coordinator 등록, 색인, 첨부 변환과 APM 수집을 확인합니다. 신규 노드의 트래픽과 예약 작업을 순차적으로 허용합니다.

> ⚠️ **주의** 노드 ID가 겹치거나 같은 적재 작업이 두 곳에서 실행되면 복제본의 서비스 투입을 보류합니다. 원본의 키, 로그와 데이터는 건드리지 않습니다.

**관련 절차**

- [노드 설정과 로컬 캐시](#node)
- [이미지·문서 변환과 PDF 한글](#convert)
- [정기 작업(crontab)](#cron)

**출처**

- PDF · 03.운영관련 › 002 Polarion 관련 · 50–53쪽
- PDF · 03.운영관련 › 008 서비스 시작 과 종료 · 3쪽
- PDF · 02.설치관련 › 008 사전작업 · 14–25쪽

**PDF별 요약**

- [02.설치관련 › 009 증분 이관 당일 작업](polarion-pdf-index.md#folder-2-009)
- [03.운영관련 › 002 Polarion 운영과 노드 복제](polarion-pdf-index.md#folder-3-002)
- [03.운영관련 › 008 서비스 시작·종료와 디스크 복제](polarion-pdf-index.md#folder-3-008)
- [Document › 001 클러스터 설치와 현장 구성 안내](polarion-pdf-index.md#folder-8-001)
- [기타 › 002 SSH 키와 배포 파일 전송](polarion-pdf-index.md#folder-10-002)

<a id="reindex"></a>

### 검색 누락과 Reindex 소요 시간

_프로젝트 단위 확인부터 전체 재색인, 기동 후 이력 처리까지 구분합니다._

**이럴 때 봅니다**　Work Item이 검색에 안 나오거나 업그레이드 작업 시간을 산정할 때

1. **원본과 검색 범위 확인**
   해당 ID가 직접 열리는지, 사용자 권한과 필터가 같은지 확인합니다. 저장소와 노드 처리 리비전이 다르면 동기화 지연부터 봅니다.
2. **작은 범위부터 점검**
   2404 기록에서는 프로젝트의 Index Refresh 후에도 누락되면 Check Index를 실행했습니다. 단계마다 동일한 ID로 결과를 확인합니다.
3. **전체 재색인 결정**
   해결되지 않거나 업그레이드 절차상 필요하면 백업, 작업 창, DB 여유와 복귀 기준을 확정합니다. 별도 재색인 VM은 사용자 LB에 넣지 않은 사례가 있습니다.

| 2606 기록 | 관찰한 시간 | 작업표에 적을 내용 |
| --- | --- | --- |
| 11월 13일 작업 | 9단계 약 49분 20초 | 원문 총 2,960초. 단계별 합은 2,957.9초이며 7단계가 1,413.82초로 가장 김 |
| 11월 23일 STG | 09:20 → 10:40, 1시간 20분 | 재색인 시작부터 Polarion 시작 시점까지 |
| 같은 STG의 이력 처리 | 10:40 → 13:32, 추가 2시간 52분 | DBHistoryCreator 종료까지 시작점 기준 총 4시간 12분 |

| 단계 | 소요(초) |
| --- | --- |
| 1 | 23.64 |
| 2 | 0.10 |
| 3 | 678.41 |
| 4 | 9.59 |
| 5 | 0.24 |
| 6 | 824.74 |
| 7 | 1413.82 |
| 8 | 0.44 |
| 9 | 6.92 |
| 기록상 합계 | 2,960 (약 49분) |

> 💡 **팁** 위 단계별 수치는 11월 13일 기록입니다. 작업 이력마다 병렬 처리와 DB 풀 설정이 다릅니다. 이전 설정을 복사하기 전에 현재 CPU, 메모리와 공유 DB 연결 여유를 확인합니다.

> ⚠️ **주의** 서비스 시작을 전체 처리 완료로 보고하지 않습니다. 검색 표본, 최근 리비전, 이력 조회와 후속 작업의 종료 로그를 별도로 기록합니다.

**관련 절차**

- [SVN 저장소와 리비전 확인](#svn)
- [로컬 PostgreSQL과 Shared DB](#db)
- [업무 전 서비스 점검표](#check)
- [데이터 불일치와 이력 생성 지연](#history)
- [프로젝트 표시 해제 후 조회 누락](#project-error)

**출처**

- PDF · 03.운영관련 › 002 Polarion 관련 · 32–34쪽
- PDF · 03.운영관련 › 018 기타 · 9–16쪽 (2025년 작업, 2026년 11월 2606 기록)

**PDF별 요약**

- [03.운영관련 › 018 내보내기 장애와 환경별 재색인](polarion-pdf-index.md#folder-3-018)

<a id="platform"></a>

### 설치판별 OS와 Java 확인

_같은 제품이라도 설치 화면과 서비스가 실제 사용하는 Java가 다를 수 있습니다._

**이럴 때 봅니다**　과거 설치 문서로 검증 환경을 다시 구성할 때

| 설치 기록 | 어디를 비교할지 |
| --- | --- |
| Linux 2512 · 4–7쪽 / 2404 · 8–12쪽 | 패키지와 설치 매체, Java 선택, 설치 후 속성과 웹 접속 |
| Windows 20R1 · 13–31쪽 | 설치 마법사의 경로와 서비스 선택. 구버전 화면을 참고할 때 사용 |
| Windows 2404.1 · 32–66쪽 | OpenJDK 17을 사용한 설치 사례와 서비스 등록 결과 |
| 2606 전환 기록 | JDK 21 전환, 플러그인 호환성, 시스템 DB와 공용 DB 참조 |
| Linux 설치 로그 · 74–82쪽 | 패키지, DB 초기화, 샘플 데이터 선택, 완료 표시와 Apache 기동 결과 |

1. **지원 조건 확인**
   버전과 패치, OS, 브라우저, DB·SVN 조합을 기록합니다. 해당 설치 매체의 지원표에서 사용 가능 여부를 다시 확인합니다.
2. **프로세스 기준 확인**
   셸의 Java와 systemd·Windows 서비스의 Java 경로를 대조합니다. 서비스 재기동 후 로그에 남은 버전으로 최종 확인합니다.
3. **설치 후 확인**
   설치 완료 메시지 이후에도 httpd 설정 폴더 접근 거부가 발생한 사례가 있습니다. 실행 계정과 디렉터리 탐색 권한을 확인한 뒤 실제 웹 응답까지 봅니다.

**관련 절차**

- [단일 설치와 클러스터 준비](#install)
- [Eclipse에서 플러그인 빌드와 실행](#build-dev)
- [2404 → 2606 업그레이드](#upgrade-2606)

**출처**

- PDF · 02.설치관련 › 002 단일 인스턴스 설치와 첨부 저장 시험 · 4–82쪽
- PDF · 02.설치관련 › 001 버전별 지원 소프트웨어 기록
- PDF · 01.Architecture › 007 2606 서버 용량과 지원 조건 · 1–17쪽
- PDF · 새 섹션 1 › 001 설치 전 버전과 2606 준비 메모
- PDF · 02.설치관련 › 006 2404에서 2606으로 전환 · 1–9쪽

**PDF별 요약**

- [01.Architecture › 007 2606 서버 용량과 지원 조건](polarion-pdf-index.md#folder-1-007)
- [01.Architecture › 012 구축 제안과 연계 검토 자료](polarion-pdf-index.md#folder-1-012)
- [02.설치관련 › 001 버전별 지원 소프트웨어 기록](polarion-pdf-index.md#folder-2-001)
- [02.설치관련 › 002 단일 인스턴스 설치와 첨부 저장 시험](polarion-pdf-index.md#folder-2-002)
- [02.설치관련 › 004 설치·업그레이드 확인 항목 25개](polarion-pdf-index.md#folder-2-004)
- [02.설치관련 › 013 Windows 설치 화면과 시작 옵션](polarion-pdf-index.md#folder-2-013)
- [02.설치관련 › 015 AWS 시험 환경 준비](polarion-pdf-index.md#folder-2-015)
- [04.개발관련 › 001 개발 도구와 로컬 구동 준비](polarion-pdf-index.md#folder-4-001)
- [Document › 001 클러스터 설치와 현장 구성 안내](polarion-pdf-index.md#folder-8-001)

## 07 이관과 복구

<a id="incremental"></a>

### SVN 백업과 증분 이관

_보존할 이력과 허용 중단 시간에 따라 복사 방식을 고릅니다._

**이럴 때 봅니다**　저장소 서버 교체, 프로젝트 이동, 최종 증분 반영 전

| 방식 | 용도 | 확인할 한계 |
| --- | --- | --- |
| export / import | 특정 경로의 파일을 새 위치로 이관 | 기존 변경 이력과 작성 시각을 그대로 보존하지 않음 |
| dump / load | 리비전 이력의 논리 이관, 증분 반영 | 서버의 서비스 설정, 훅과 외부 첨부는 별도 확인 |
| hotcopy | 저장소 전체의 운영 가능한 사본 확보 | 대상 호환성과 저장소 밖의 설정 및 DB 백업 확인 |

1. **기준선을 기록합니다**
   예제에서는 첫 사본에 r15까지 적재했습니다. 대상 저장소의 마지막 리비전과 사본 범위를 대조합니다.
2. **변경을 동결합니다**
   최종 쓰기를 통제하고 처리 중이던 요청이 끝난 뒤 원본 HEAD를 다시 확인합니다. HEAD가 r17이면 대상에 없는 r16–r17만 이어서 반영합니다.
3. **검증 뒤 개방합니다**
   원본과 대상의 리비전, 표본 문서 이력, 링크, 권한, 첨부를 비교합니다. 추가 쓰기가 한쪽에만 일어나도록 전환합니다.

> ⚠️ **주의** 번호 비교는 동일 저장소를 순서대로 복원한 예시입니다. 기존 데이터가 있는 다른 저장소로 합치는 경우에는 리비전 대응표가 필요합니다.

**관련 절차**

- [신규 VM 전환 당일 작업 순서](#bluegreen)
- [SVN 저장소와 리비전 확인](#svn)
- [복귀 판단과 연간 DR 훈련](#dr)

**출처**

- PDF · 03.운영관련 › 004 SVN 관련 · 5–9, 27쪽
- PDF · 02.설치관련 › 005 업그레이드(신규설치) · 49–50쪽
- PDF · 02.설치관련 › 009 본작업 · 1–4쪽
- PDF · 02.설치관련 › 016 업그레이드 관련 가이드 · 4–13쪽

**PDF별 요약**

- [02.설치관련 › 007 증분 업그레이드 작업 묶음](polarion-pdf-index.md#folder-2-007)
- [02.설치관련 › 008 증분 전환 전 준비](polarion-pdf-index.md#folder-2-008)
- [02.설치관련 › 009 증분 이관 당일 작업](polarion-pdf-index.md#folder-2-009)
- [02.설치관련 › 016 서버 이관과 롤백 가이드](polarion-pdf-index.md#folder-2-016)
- [03.운영관련 › 004 SVN 운영·복원·경로 변경](polarion-pdf-index.md#folder-3-004)
- [03.운영관련 › 010 현장 구성과 연계 작업](polarion-pdf-index.md#folder-3-010)

<a id="migration"></a>

### Codebeamer 이관 검토와 추적성

_계열사에서 사용하던 Codebeamer를 Polarion으로 전환하기 위해 검토한 항목입니다._

**이럴 때 봅니다**　시험 이관의 표본과 완료 기준을 정할 때

| 비교할 표본 | 확인 기준 |
| --- | --- |
| 고객 요구사항과 하위 요구사항 | 원본 ID와 대상 Work Item ID가 대응하고 상위·하위 링크 방향이 유지됨 |
| 시스템·SW·HW 시험 항목 | 테스트 케이스와 검증 대상 요구사항을 양쪽에서 따라갈 수 있음 |
| 필드와 사용자 | 유형, 상태, 담당자, 열거값 중 매핑하지 못한 항목에 사유가 있음 |
| 문서·첨부 | 순서, 본문 링크, 그림과 다운로드 결과가 원본과 일치 |

1. **샘플을 확정합니다**
   여러 단계로 연결된 요구사항과 시험, 링크가 없는 항목, 첨부가 있는 문서를 함께 고릅니다.
2. **예외를 분리합니다**
   유형별 건수와 끊어진 링크, 중복 ID, 미할당 사용자를 기록합니다. 재실행해도 중복이 없는지 시험합니다.

> 💡 **팁** 이 자료에서 확인되는 범위는 전환 배경과 검토 사례입니다. 위 표는 시험 이관을 위한 확인 항목이며 운영 이관 완료 여부는 별도 확인이 필요합니다.

**관련 절차**

- [Git 커밋과 Work Item 연결](#dev)
- [SVN 백업과 증분 이관](#incremental)
- [업무 전 서비스 점검표](#check)
- [Work Item 작성과 승인](#work-items)
- [요구사항부터 테스트 판정까지](#review-test)

**출처**

- PDF · 01.Architecture › 021 Migration Codebeamer to Polarion · 2–10쪽
- PDF · 01.Architecture › 015 ALM 추적성 연결관계 · 2쪽
- PDF · 03.운영관련 › 010 L사 관련 설정 · 39–40쪽
- 기존 인수인계서 · 담당자 확인 사항 (2026-12-17)

**PDF별 요약**

- [01.Architecture › 012 구축 제안과 연계 검토 자료](polarion-pdf-index.md#folder-1-012)
- [01.Architecture › 015 요구사항과 검증 항목 관계](polarion-pdf-index.md#folder-1-015)
- [01.Architecture › 021 Codebeamer 전환 검토 자료](polarion-pdf-index.md#folder-1-021)

<a id="dr"></a>

### 복귀 판단과 연간 DR 훈련

_전환을 중단할 조건과 원본으로 돌아갈 때 보전할 데이터를 확인합니다._

**이럴 때 봅니다**　장애·재해복구 훈련을 준비하거나 전환 중 핵심 기능 검증이 실패했을 때

담당자 확인 기준으로 ALM 장애·DR 훈련은 연 1회입니다. 아래 내용은 이관·복구 기록을 이용한 훈련 점검표입니다. 실제 복구 목표 시간(RTO), 데이터 손실 허용 범위(RPO), 전환 승인자는 해당 훈련 계획에서 확인합니다.

| 판단 시점 | 확인할 질문 | 기록할 근거 |
| --- | --- | --- |
| 훈련 전 | 어느 시점으로 함께 되돌릴 수 있는가 | SVN, DB, 외부 첨부, 인증·설정과 서비스 버전의 백업 시점 |
| 접속 개방 전 | 핵심 기능과 제한 권한 검증이 끝났는가 | 로그인·저장·검색·첨부·거부 시험 결과 |
| 개방 후 장애 | 새 환경에만 들어간 쓰기가 있는가 | 동결 시각, 마지막 리비전과 추가 변경의 보전 계획 |
| 복귀 후 | 이전 환경만 쓰기를 받고 있는가 | LB 대상, 예약 작업 중복, 노드 상태와 사용자 확인 |

> ⚠️ **주의** 새 데이터가 생겼다면 원본으로 곧바로 전환하지 않습니다. 양쪽 변경분 보존과 재반영 방법을 승인받은 뒤 진행합니다. 훈련에는 실제 복구 소요 시간과 후속 조치 기한을 남깁니다.

**관련 절차**

- [SVN 백업과 증분 이관](#incremental)
- [업무 전 서비스 점검표](#check)
- [Support Center와 IR 인계](#ir)
- [외부 첨부 전환과 원복 시험](#attachment-switch)
- [서로 다른 버전의 클러스터 분리](#cluster-cutover)

**출처**

- 기존 인수인계서 · 담당자 확인 사항 (2026-12-17)
- PDF · 02.설치관련 › 016 업그레이드 관련 가이드 · 2–10쪽
- PDF · 02.설치관련 › 005 업그레이드(신규설치) · 42–51쪽
- PDF · 02.설치관련 › 009 본작업 · 1–4쪽

**PDF별 요약**

- [02.설치관련 › 016 서버 이관과 롤백 가이드](polarion-pdf-index.md#folder-2-016)

<a id="cluster-cutover"></a>

### 서로 다른 버전의 클러스터 분리

_22R2와 2404를 연결한 시험에서는 새 버전이 올라온 뒤 이전 버전의 로그인과 변경 작업에 문제가 생겼습니다._

**이럴 때 봅니다**　중단 시간을 줄이려고 새 노드만 먼저 재색인하려는 경우

| 시험·검토 | 관찰한 내용 | 판단 |
| --- | --- | --- |
| 공통 SVN을 연결한 단일 설치 두 대 | 기존 버전 로그인이 복구되지 않은 기록 | 기존 서비스를 다시 띄우는 것만으로 복귀를 보장할 수 없음 |
| 공유 경로를 쓰는 노드 추가 | 기존 노드의 재기동과 커밋 실패. 로컬 경로 시험에서 다른 결과 | 사용자 트래픽을 차단해도 공유 데이터에 영향을 줄 수 있음 |
| 지원 질의 | Lucene 버전이 다른 Activities 색인의 호환성 문제 | 버전별 지원 범위와 공유 디렉터리 쓰기 주체를 먼저 확인 |

1. **격리**
   저장소 사본, 공유 디렉터리, DB와 외부 첨부를 구분하고 새 환경의 쓰기가 원본에 도달하지 않는지 확인합니다.
2. **표본 검증**
   로그인, 문서 수정과 검색, 활동 이력, 첨부 버전과 새 커밋을 확인합니다. 기존 환경의 원본 리비전이 보전됐는지도 봅니다.
3. **전환 판단**
   마지막 증분과 쓰기 동결 시각을 맞춥니다. 복귀 시점 이후 발생한 변경을 어떻게 회수할지 정하고 양쪽 동시 쓰기를 방지합니다.

**관련 절차**

- [신규 VM 전환 당일 작업 순서](#bluegreen)
- [SVN 백업과 증분 이관](#incremental)
- [복귀 판단과 연간 DR 훈련](#dr)
- [외부 첨부 전환과 원복 시험](#attachment-switch)

**출처**

- PDF · 02.설치관련 › 010 AWS의 22R2·2404 혼합 실험
- PDF · 기타 › 005 22R2에서 2404로 전환할 때의 질의
- PDF · 기타 › 004 서로 다른 버전을 연결한 기동 시험
- PDF · 02.설치관련 › 016 서버 이관과 롤백 가이드

**PDF별 요약**

- [02.설치관련 › 005 신규 VM으로 이전한 작업표](polarion-pdf-index.md#folder-2-005)
- [02.설치관련 › 010 AWS의 22R2·2404 혼합 실험](polarion-pdf-index.md#folder-2-010)
- [기타 › 004 서로 다른 버전을 연결한 기동 시험](polarion-pdf-index.md#folder-10-004)
- [기타 › 005 22R2에서 2404로 전환할 때의 질의](polarion-pdf-index.md#folder-10-005)

## 08 자료와 확인 사항

<a id="onenote-map"></a>

### 전체 PDF 자료별 정리

_14개 폴더에서 개별 PDF 107개를 찾아 1,577쪽을 주제별로 묶었습니다. 파일 번호는 원본과 같고, 제목은 내용을 찾기 쉽게 줄였습니다._

**이럴 때 봅니다**　원문이 있는 폴더나 개별 파일과 합본의 쪽수를 찾을 때

폴더별 합본 14개는 개별본과 본문·이미지·페이지 순서가 일치했습니다. 그림이 있는 1,087쪽은 문자 인식(OCR)도 병행했습니다. 판독하기 어려운 화면이나 제목만 있는 메모는 확인할 수 있는 범위만 적었습니다.

[전체 PDF 요약과 개별본·합본 쪽수 보기](polarion-pdf-index.md)

**관련 절차**

- [인계 때 다시 확인할 사항](#scope)
- [설치 경로와 설정 파일 지도](#paths)

**출처**

- Polarion OneNote 변환본 · 개별 PDF 107개와 합본 14개 · 2026-12-18 대조

<a id="scope"></a>

### 인계 때 다시 확인할 사항

_담당자가 확인한 내용, 과거 작업 사례, 현행 대장으로 확인할 값을 구분합니다._

**이럴 때 봅니다**　보고서를 갱신하거나 작업 승인 전에 기록의 적용 범위를 검토할 때

| 기준 | 확인한 내용 |
| --- | --- |
| 담당자 확인 · 2026년 12월 | 사용자 약 1만 명, 동시접속 약 100명, 격주 목요일 저녁 배포, 장애·DR 훈련 연 1회 |
| 과거 작업표 | 서버 수, 역할별 순서, 포트와 작업 시간은 해당 환경·시점의 사례 |
| 현행 대장 확인 | 환경별 버전과 노드 수, 마운트 대상, 자동 작업 주체, 승인자와 복구 목표 |
| 근거의 한계 | 이미지 누락이나 해결 내역이 없는 오류는 진단 단서로만 사용. 확인되지 않은 완료일이나 원인은 단정하지 않음 |

> ⚠️ **주의** 원본 필기장은 별도 인계 대상이 아닙니다. 현재 접속 정보와 보안 설정은 고객의 승인된 관리 대장에서 확인합니다. 공개 자료에는 개인 이름, 실제 주소, 비밀값, 라이선스 키, 내부 링크와 설정 원문을 싣지 않습니다.

**관련 절차**

- [담당 업무와 협업 범위](#role)
- [운영 일정과 인계 기록](#calendar)
- [복귀 판단과 연간 DR 훈련](#dr)
- [회의 안건과 미결 지원 건 인계](#meeting)

**출처**

- 기존 인수인계서 · 담당자 확인 사항 (2026-12-17)
- PDF · 02.설치관련 › 006 2404 → 2606 업그레이드 · 7–9쪽
- PDF · 03.운영관련 › 018 기타 · 9–16쪽

**PDF별 요약**

- [01.Architecture › 011 기본 인증 정보 메모](polarion-pdf-index.md#folder-1-011)
- [기타 › 010 제목 없는 빈 메모](polarion-pdf-index.md#folder-10-010)

## 09 사용자와 프로젝트

<a id="work-items"></a>

### Work Item 작성과 승인

_요구사항 하나를 기준으로 작성, 연결, 검토와 승인 이력을 따라갑니다._

**이럴 때 봅니다**　신규 사용자를 교육하거나 승인 대기 항목이 보이지 않을 때

1. **범위 선택**
   대상 프로젝트를 연 뒤 Tracker에서 유형과 조회 조건을 확인합니다. 개인 쿼리와 공용 쿼리를 구별해 같은 결과를 재현합니다.
2. **생성 방식 결정**
   새 ID가 필요하면 생성 또는 복제를 선택합니다. 기존 항목의 변경을 계속 따라가려면 원본을 연결하고 링크 방향을 확인합니다.
3. **검토 요청**
   필수 필드와 담당자, 대상 릴리스를 채우고 댓글로 요청 근거를 남깁니다. Watcher는 알림 대상이며 승인 역할은 별도로 확인합니다.
4. **승인 결과 확인**
   My Approvals와 항목 상세에서 현재 상태와 가능한 Action을 봅니다. 승인자, 결정, 변경 시점과 첨부 버전을 이력에서 대조합니다.

> 💡 **팁** 대량 편집은 조건에 맞는 항목 수와 선택 건수를 먼저 비교합니다. 소수 표본에서 허용 필드와 워크플로 변화를 확인하고 결과를 다시 쿼리합니다.

**관련 절차**

- [LiveDoc 재사용과 버전 비교](#live-docs)
- [요구사항부터 테스트 판정까지](#review-test)
- [프로젝트 개설과 권한 확인](#project-admin)
- [Jira 동기화에서 댓글 중복 구분](#jira-sync)

**출처**

- PDF · Document › 002 ALM 기본 사용자 안내 · 1–23쪽
- PDF · 01.Architecture › 020 Polarion 교육과 업무 흐름 · 20–39쪽
- PDF · 01.Architecture › 015 요구사항과 검증 항목 관계

**PDF별 요약**

- [01.Architecture › 020 Polarion 교육과 업무 흐름](polarion-pdf-index.md#folder-1-020)
- [04.개발관련 › 010 Jira Connector 매핑과 댓글 중복](polarion-pdf-index.md#folder-4-010)
- [Document › 002 ALM 기본 사용자 안내](polarion-pdf-index.md#folder-8-002)

<a id="live-docs"></a>

### LiveDoc 재사용과 버전 비교

_같은 요구사항을 다른 문서에 넣을 때 원본을 계속 참조할지 독립적으로 바꿀지 결정합니다._

**이럴 때 봅니다**　문서 분기와 재사용, 외부 Word 검토를 진행할 때

| 목적 | 선택과 확인 |
| --- | --- |
| 같은 항목 유지 | 기존 항목을 참조하고 ID와 원본 문서로 이동할 수 있는지 확인 |
| 별도 개정 진행 | 원본 리비전과 대상 Space를 정하고 분기·복사 후 만들어진 ID와 원본 링크 확인 |
| 문서에서만 제외 | 제거 대상이 문서의 참조인지 원본 Work Item인지 먼저 확인 |
| 검토본 고정 | Baseline이나 지정 리비전을 기준으로 두 시점의 본문, 필드, 링크를 비교 |

1. **편집 전**
   문서 상태, 동시 편집 표시와 속성 패널을 확인합니다. 개인 보기에서 숨긴 필드가 실제로 비어 있는지 구분합니다.
2. **외부 검토**
   Word Round-trip의 기준 문서와 내보낸 버전을 기록합니다. 회수 시점에 원문도 바뀌었다면 양쪽 변경과 충돌을 검토합니다.
3. **검토 종료**
   의견별 반영 여부와 처리 근거를 남기고 댓글 해결 상태, 서명과 문서 승인 상태를 각각 확인합니다.

**관련 절차**

- [Work Item 작성과 승인](#work-items)
- [요구사항부터 테스트 판정까지](#review-test)
- [프로젝트 표시 해제 후 조회 누락](#project-error)

**출처**

- PDF · Document › 002 ALM 기본 사용자 안내 · 24–48쪽
- PDF · 01.Architecture › 020 Polarion 교육과 업무 흐름 · 20–31쪽

**PDF별 요약**

- [Document › 002 ALM 기본 사용자 안내](polarion-pdf-index.md#folder-8-002)

<a id="review-test"></a>

### 요구사항부터 테스트 판정까지

_요구사항 링크, 단계별 실행 증거와 최종 판정을 함께 남겨 결함 수정 후 재시험할 범위를 찾습니다._

**이럴 때 봅니다**　릴리스 검증 범위를 정하거나 실패 건을 인계할 때

1. **범위 고정**
   프로젝트와 릴리스, 기준선과 빌드를 정합니다. 상위 요구에서 하위 요구와 검증 항목으로 이동하고 링크가 없는 요구를 따로 확인합니다.
2. **사례 준비**
   전제 조건과 단계별 동작·기대 결과를 작성합니다. 기존 단위 사례를 복사하면 원래 사례의 버전과 이번 이슈의 차이를 기록합니다.
3. **Test Run 실행**
   대상 사례를 추가하고 실제 결과와 증거를 단계별로 남깁니다. 실행 전체의 최종 판정과 각 단계의 실패·미실행을 함께 확인합니다.
4. **결함 추적**
   원래 이슈와 결함을 연결하고 심각도, 수정 빌드와 재시험 결과를 남깁니다. 스프린트 종료 기준에 미달한 건은 보류 사유와 재검증 시점을 기록합니다.

> 💡 **팁** 총괄 테스트 계획의 일부 화면은 외부 업무 도구의 사례입니다. 단계별 진행 기준을 참고하되 실제 Polarion 메뉴는 사용자 안내의 Test Run 절을 확인하세요.

**관련 절차**

- [Work Item 작성과 승인](#work-items)
- [LiveDoc 재사용과 버전 비교](#live-docs)
- [REST 안정성 시험의 요청 조건](#rest-test)

**출처**

- PDF · 01.Architecture › 015 요구사항과 검증 항목 관계
- PDF · Document › 002 ALM 기본 사용자 안내 · 47–53쪽
- PDF · 01.Architecture › 019 JMeter와 총괄 테스트 계획 · 9–28쪽
- PDF · 01.Architecture › 020 Polarion 교육과 업무 흐름 · 32–39쪽

**PDF별 요약**

- [01.Architecture › 015 요구사항과 검증 항목 관계](polarion-pdf-index.md#folder-1-015)
- [01.Architecture › 019 JMeter와 총괄 테스트 계획](polarion-pdf-index.md#folder-1-019)
- [01.Architecture › 020 Polarion 교육과 업무 흐름](polarion-pdf-index.md#folder-1-020)
- [01.Architecture › 021 Codebeamer 전환 검토 자료](polarion-pdf-index.md#folder-1-021)
- [Document › 002 ALM 기본 사용자 안내](polarion-pdf-index.md#folder-8-002)

<a id="project-admin"></a>

### 프로젝트 개설과 권한 확인

_공간, 항목 유형, 역할과 라이선스를 분리해 신규 사용자의 실제 업무 흐름을 검증합니다._

**이럴 때 봅니다**　새 프로젝트를 열거나 특정 역할에만 버튼이 보이지 않을 때

| 결정할 항목 | 완료 확인 |
| --- | --- |
| 프로젝트 위치·템플릿 | 기존 경로와 중복 여부, 생성한 항목 유형과 기본 워크플로 |
| 사용자와 역할 | 라이선스 할당, 프로젝트 소속, 필드별 권한, 현재 상태에서 가능한 Action |
| 문서와 보고서 | Space의 문서 배치와 기본 보고 페이지, 다른 프로젝트의 데이터가 섞이지 않는지 확인 |
| 저장소 접근 | 메뉴 표시와 실제 읽기·쓰기 권한을 역할별로 검증 |

검증 계정으로 요구사항을 만들고 검토를 요청한 뒤 다른 역할의 승인 목록에서 확인합니다. 승인 권한이 없는 역할에 승인 동작이 열리지 않는지도 점검합니다. 프로젝트와 역할, 기대 결과와 실제 결과를 남기세요.

**관련 절차**

- [Work Item 작성과 승인](#work-items)
- [프로젝트 표시 해제 후 조회 누락](#project-error)
- [라이선스 할당과 갱신](#license)
- [메일 알림과 STARTTLS 확인](#mail)

**출처**

- PDF · 01.Architecture › 020 Polarion 교육과 업무 흐름 · 8–31쪽
- PDF · Document › 002 ALM 기본 사용자 안내 · 1–17, 49–53쪽
- PDF · 03.운영관련 › 002 Polarion 운영과 노드 복제 · 9–14, 27–31쪽
- PDF · 02.설치관련 › 004 설치·업그레이드 확인 항목 25개 · 10–15쪽

**PDF별 요약**

- [01.Architecture › 020 Polarion 교육과 업무 흐름](polarion-pdf-index.md#folder-1-020)

## 10 운영 이력과 검증

<a id="rest-test"></a>

### REST 안정성 시험의 요청 조건

_2024년 7월 30일 회의에서 제안한 부하 시나리오와 이후 확인할 결과를 나눴습니다._

**이럴 때 봅니다**　과거 안정성 시험 자료를 인계하거나 제품 지원팀과 재현 조건을 맞출 때

| 회의에서 나눈 그룹 | 요청 조건 | 기록할 지표 |
| --- | --- | --- |
| 클라이언트 10개 | 한 번에 1건 검색 | 오류율과 응답 시간 분포 |
| 클라이언트 10개 | 한 번에 10,000건 검색 | 페이징·조회 상한과 실제 반환 건수 |
| 클라이언트 5개 | Work Item 100개 생성·삭제 시나리오 | 처리 결과와 시험 데이터 잔량 |

> ⚠️ **주의** 25개 클라이언트와 72시간은 요청 조건입니다. 완료 보고서와 통과 판정은 이 회의록에서 확인되지 않습니다.

재시험에는 별도 검증 환경과 식별 가능한 시험 데이터를 사용합니다. 제품 버전, 인증 방식, 중단 조건, 자원 한도와 관측 구간을 먼저 정하고 결과에는 실행 시간, 중단 원인과 남은 데이터를 함께 적습니다.

**관련 절차**

- [REST API와 Swagger UI](#rest)
- [노드별 모니터링과 지연 구간 찾기](#monitor)
- [요구사항부터 테스트 판정까지](#review-test)

**출처**

- PDF · 회의 › 004 ALM R&D 협의 · 2쪽
- PDF · 01.Architecture › 019 JMeter와 총괄 테스트 계획 · 1–8쪽
- PDF · 회의 › 001 인프라 협의 이력 · 14–16쪽
- PDF · 03.운영관련 › 010 현장 구성과 연계 작업 · 17–21쪽

**PDF별 요약**

- [01.Architecture › 019 JMeter와 총괄 테스트 계획](polarion-pdf-index.md#folder-1-019)
- [회의 › 004 ALM R&D 협의](polarion-pdf-index.md#folder-14-004)

<a id="history"></a>

### 데이터 불일치와 이력 생성 지연

_현재 값, 검색 결과와 과거 버전을 각각 대조하면 어느 단계가 늦는지 좁힐 수 있습니다._

**이럴 때 봅니다**　기동 뒤 문서는 열리는데 History나 보고서가 비어 있을 때

1. **기준 항목 지정**
   대표 Work Item의 저장소 리비전, 현재 화면, 검색 결과와 History의 마지막 변경을 같은 시각에 기록합니다.
2. **실행 순서 대조**
   재색인 시작, Polarion 시작, DBHistoryCreator 종료를 구분합니다. 2606 검증 환경의 한 기록은 09시 20분, 10시 40분, 13시 32분 순입니다.
3. **지연과 오류 구분**
   처리 위치가 계속 이동하는지, 특정 리비전의 동일 오류가 반복되는지 확인합니다. 대량 Test Run 가져오기나 문서 변경 시각을 함께 적습니다.
4. **종료 후 재검사**
   작업 종료 뒤에도 차이가 남으면 원본 리비전, 노드, 쿼리, 관측 시각과 예외를 지원 건에 첨부합니다.

> 💡 **팁** R&D 회의에는 메모리 설정 변경과 이력 생성 시간에 대한 서로 다른 해석이 남아 있습니다. 원인을 확정하려면 데이터 규모와 가져오기 작업, 환경 차이를 통제한 비교가 필요합니다.

**관련 절차**

- [검색 누락과 Reindex 소요 시간](#reindex)
- [로컬 PostgreSQL과 Shared DB](#db)
- [Support Center와 IR 인계](#ir)

**출처**

- PDF · 회의 › 004 ALM R&D 협의 · 3쪽
- PDF · 03.운영관련 › 018 내보내기 장애와 환경별 재색인 · 15–16쪽
- PDF · 회의 › 003 제품 지원 협의 · 1–3쪽
- PDF · 06. Trouble Shooting › 006 별도 환경의 제품 지원 사례 · 1–6쪽

**PDF별 요약**

- [03.운영관련 › 018 내보내기 장애와 환경별 재색인](polarion-pdf-index.md#folder-3-018)
- [회의 › 004 ALM R&D 협의](polarion-pdf-index.md#folder-14-004)

<a id="meeting"></a>

### 회의 안건과 미결 지원 건 인계

_정기회의·지원 협의·할 일에 반복해서 나타나는 항목을 실제 완료 근거에 연결합니다._

**이럴 때 봅니다**　인수 첫 주에 진행 중인 일을 추리거나 정기회의를 준비할 때

| 안건 | 다음 확인 | 완료 근거 |
| --- | --- | --- |
| 라이선스·재활성화 | 만료일별 발급분과 노드 변경 요청 | 교체 후 활성화 및 실제 할당 결과 |
| 기동 후 자동 처리 | 인덱스 스크립트와 SMTP 시험 | 종료 로그, DB 확인과 수신 결과 |
| 업그레이드·배포 | 환경별 차이, 재시작 범위와 되돌릴 파일 | 적용 빌드와 서비스별 검증표 |
| 성능·데이터 불일치 | 재현 범위, 발생 시각, 패치 또는 개선 요청 | 재시험 결과와 후속 지원 상태 |
| 운영 문서 | 기동 순서, 감시, 장애 대응과 복구 자료 | 현재 환경에서 검증한 절차와 최종 확인일 |

IR은 문의 이력, PR은 제품 문제, ER은 개선 요청을 추적합니다. 지원 문의가 닫혀도 연결된 제품 문제나 개선 요청이 남을 수 있습니다. 마지막 답변, 다음 확인일과 책임 역할을 각각 기록하세요.

> 💡 **팁** 제안서의 일정과 회의에서 논의한 변경은 계획으로 남겨 두고 작업 로그나 배포 결과가 확인된 항목에만 완료일을 넣습니다.

**관련 절차**

- [Support Center와 IR 인계](#ir)
- [운영 일정과 인계 기록](#calendar)
- [로그인 집계와 사용량 보고](#usage)
- [인계 때 다시 확인할 사항](#scope)

**출처**

- PDF · 회의 › 002 ALM 운영 정기회의
- PDF · 회의 › 001 인프라 협의 이력
- PDF · 회의 › 003 제품 지원 협의
- PDF · 할일 › 001 7월 3일 인계 목록
- PDF · 회의 › 006 10월 8일 운영 메모
- PDF · 회의 › 005 9월 10일 운영 메모

**PDF별 요약**

- [01.Architecture › 012 구축 제안과 연계 검토 자료](polarion-pdf-index.md#folder-1-012)
- [01.Architecture › 014 프로젝트 일정과 전환 계획](polarion-pdf-index.md#folder-1-014)
- [할일 › 001 7월 3일 인계 목록](polarion-pdf-index.md#folder-13-001)
- [회의 › 001 인프라 협의 이력](polarion-pdf-index.md#folder-14-001)
- [회의 › 002 ALM 운영 정기회의](polarion-pdf-index.md#folder-14-002)
- [회의 › 003 제품 지원 협의](polarion-pdf-index.md#folder-14-003)
- [회의 › 005 9월 10일 운영 메모](polarion-pdf-index.md#folder-14-005)
- [회의 › 006 10월 8일 운영 메모](polarion-pdf-index.md#folder-14-006)
