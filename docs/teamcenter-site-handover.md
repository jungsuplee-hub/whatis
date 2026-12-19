# L사 Teamcenter 실무 인수인계

> [Teamcenter 웹 페이지](https://jungsuplee-hub.github.io/whatis/#siemens/teamcenter) · [업무별 상세 절차](https://jungsuplee-hub.github.io/whatis/#siemens/teamcenter-handover/procedures) · [인수인계서 5개 항목](teamcenter-handover-report.md)

원문 기록은 Google Drive의 OneNote 변환 PDF에서 확인한 사례입니다. 점검 순서와 조회 예시는 해당 기록을 바탕으로 작성했습니다. 합본은 PDF 뷰어 기준이고 세 자리 번호는 개별 파일의 번호입니다.

## 목차

- **01 시작하기**
  - [시스템과 서버 구성](#env)
  - [접속 경로와 포트](#access)
  - [서버 축소·사양 조정 이력](#reduction)
  - [경로·설정 파일 지도](#paths)
  - [정기·자동 작업 달력](#calendar)
- **02 매일 운영**
  - [서비스 기동·종료 순서](#startstop)
  - [서비스 점검표](#check)
  - [모니터링 도구](#monitoring)
  - [서비스 스크립트와 crontab](#services)
  - [사용자·계정·세션](#user-admin)
  - [현황 리포트 (사용자·접속·라이선스·볼륨)](#reports)
  - [라이선스](#license)
- **03 배포**
  - [브랜치·태그·핫픽스 전략](#deploy-strategy)
  - [STG·운영 정기 배포 진행](#deploy-run)
  - [Jenkins 파이프라인 구조](#jenkins)
  - [배포가 서버에서 하는 일](#deploy-internals)
  - [배포 오류 모음](#deploy-errors)
- **04 서버별 구성**
  - [Pool Manager·tcserver](#pool)
  - [웹 티어·Tomcat](#web)
  - [Microservice·Docker](#microservice)
  - [FMS·볼륨](#fms)
  - [검색 (Solr·인덱서)](#search)
  - [Dispatcher](#dispatcher)
  - [TcRA (Reporting & Analytics)](#tcra)
  - [SSO (TcSS + SAML)](#sso)
  - [REST·인터페이스](#interface)
  - [DB (MSSQL)](#db)
  - [메일 (SMTP)](#mail)
  - [보안 조치 작업 (Java·Tomcat·계정·인증서)](#security-ops)
- **05 장애 대응**
  - [증상별 장애 목차](#error-map)
  - [DR 전환](#dr)
  - [복제 VM 정상화](#vm-clone)
  - [로그·저널로 성능 분석](#logs)
- **06 설치·업그레이드**
  - [버전 업그레이드 (Linux, TEM)](#upgrade)
  - [2506·2512 업그레이드 오류 (Deployment Center)](#upgrade-errors)
  - [패치 적용](#patch)
  - [OS 교체 (RHEL 7.9 → 8.9)](#os-upgrade)
  - [새로 설치·구성할 때](#install)
  - [개발 환경 (BMIDE·ITK)](#dev-env)
  - [사이징·튜닝 기준](#sizing)
- **07 Teamcenter AI**
  - [Teamcenter AI 검증 환경](#ai)
- **08 원본 찾아가기**
  - [OneNote 원본 지도](#onenote-map)
  - [이 자료의 범위와 한계](#scope)

## 01 시작하기

<a id="env"></a>

### 시스템과 서버 구성

_L사 PLM이 어떤 업무와 환경, 어떤 서버로 이뤄져 있는지 한 장에 모았습니다. 2026년 서버 축소 뒤 구조 기준입니다._

**이럴 때 봅니다**　처음 인수받을 때, 장애 신고를 받고 어느 서버를 볼지 정할 때

L사 PLM은 Teamcenter 위에 PMS(프로젝트 관리)·FMEA·QMS(품질) 업무를 올린 시스템입니다. 공통 자산(BMIDE 커스텀 템플릿 a2sp, Admin 데이터)에 계열사별 온보딩 설정을 얹어 3개 테넌트로 운영합니다. BMIDE 템플릿 구성은 Quality(APQP·FMEA·Control Plan·CAPA)와 Program Planning이 중심입니다.

| 환경 | 용도 |
| --- | --- |
| DEV | 공통 자산화 DEV와 계열사 온보딩 DEV. 매일 정해진 시간에 기동·중지되는 VM이라 아침마다 서비스 상태를 확인합니다. |
| STG | 계열사별 검증 환경. 격주 정기 배포를 먼저 올리는 곳입니다. 2025-08에 서버 12대 → 4대로 줄였습니다. |
| PRD | 운영. 테넌트마다 서버 세트가 따로 있고 라이선스 서버 3대는 함께 씁니다. |
| DR | 상시 DR 환경 대신, 훈련 때 운영 VM을 복제해 만드는 방식으로 바뀌었습니다(“DR 전환”, “복제 VM 정상화” 참고). |

| 서버 | OS | 역할 | 도는 서비스 (축소 후 PRD) |
| --- | --- | --- | --- |
| LIC ×3 | Windows | Siemens License Server 3중화 (테넌트 공용) | 28000 (saltd 28001) |
| ENT ×2 | Linux | Enterprise 티어 + AW 웹 (2026년 EWEB 흡수) | pool_manager, fsc, Docker Swarm 마이크로서비스(Gateway 포함), tomcat(AW·tc), tomcatsso + apacheds(SSO), tcra(TcRA 웹), mgmt_console |
| RES ×2 | Linux | REST용 Enterprise 티어 + REST 웹 (2026년 RWEB 흡수) | pool_manager, fsc, tomcat-rest(REST·Non-SSO /tc, 9080), 인터페이스 스케줄러, mgmt_console |
| SQL ×2 | Windows | MSSQL DB | Teamcenter DB, Pool Manager 클러스터 DB(TcClusterDB), TcRA 메타데이터 DB |
| VOL ×2 | Linux | 파일 볼륨 (FSC 마스터) | fsc 4544 |
| IDE ×3 | Linux | 검색 엔진 | Solr Cloud 8983 + Zookeeper 2181 |
| IDX ×2 | Linux | 인덱서 | TcFTSIndexer (1번 서버에서만 실행) |
| DIS · 설계 3대 | Windows | Dispatcher | 설계상 1번 Scheduler·Module·Client, 2·3번 Module·Client. 축소 후 실제 대수와 번역기 배정은 운영 대장 확인 |
| TCR | Linux | TcRA용 4-tier (별도 Pool 클러스터 TcClusterTCR) | 축소 후 TcRA 웹(tcra)은 ENT로 옮겨졌습니다. TCR 서버 유지 여부는 확인 후 기입 |
| AD ×2 | Windows | 도메인 서버 | 2025-07 사양 조정 표에만 나옴. 용도 확인 후 기입 |
| 빌드 서버 ×2 | Linux | 공용 Build·Deployment | AW 빌드용 1대, TC·REST·인터페이스·Admin 빌드용 1대 (“Jenkins 파이프라인” 참고) |

- GCP 서울 리전에 가용 영역 두 곳(a·c)으로 나눠 이중화했습니다. 앞단은 WAF와 로드밸런서입니다.
- Linux 서버는 RHEL 8.9(이전 7.9), 설치 위치는 /teamcenter, 실행 계정은 infodba입니다. 빌드 서버는 RHEL 8.10과 7.8입니다(2026-03 기록).
- Teamcenter 14.3 계열입니다. 웹 티어 설정에 Tc14.3.0.11, 마이크로서비스 이미지에 AW 6.3.11 계열이 적혀 있습니다(2026 기록).
- 함께 쓰는 소프트웨어: Tomcat 9.0.99(2025-11 교체), Java 11.0.33.1(2026-12 교체), Solr 8.11.1, MSSQL.
- 다음 버전 준비: 14.3.6 → 2506·2512 Deployment Center 업그레이드 검증(2026-03~04), TC2606 STG 신규 환경과 ITK 개발환경(2026-09).
- 테넌트별 세션 타임아웃(2시간·30분·4시간)과 TcRA 라이선스 수량처럼 테넌트마다 값이 다른 설정이 있습니다. 작업 전에 대상 테넌트 값을 꼭 확인하세요.

> ⚠️ **주의** 2024-05 운영 배포 태그를 보면 한 테넌트는 당시 TC13.3 / AW 6.1.2였습니다. 테넌트별로 버전 이력이 달랐으니 현재 버전은 서버의 TEM 화면이나 webapp.dat에서 직접 확인하세요.

> 💡 **팁** 서버 주소, DB 접속 정보, 계정은 이 사이트에 없습니다. OneNote 원본의 Hardware Information·Server Implementation 페이지와 고객 보안 대장에서 확인하세요.

#### 사용자 요청 하나로 서버 역할 구분하기

**원문 기록**　업무 화면이 떠도 상세 조회·첨부·보고서는 각기 다른 서비스에서 처리한다. 예전 자료의 EWEB·RWEB 이름은 서버 축소 후에도 로그와 작업표에 남아 있다.

**점검 순서**

1. **화면과 데이터 분리**
   AW 접속 시각과 처리 노드를 기록한다. 정적 화면은 열리지만 객체 상세가 비면 Gateway에서 웹 티어로 전달된 요청과 Enterprise의 tcserver 할당을 대조한다.
2. **파일과 검색 분리**
   같은 객체를 ID로 열어 첨부를 내려받고 키워드로 다시 찾는다. 파일만 실패하면 FMS로, 목록에만 없으면 IDX·IDE로 범위를 좁힌다.
3. **외부 연계 구분**
   동일 객체를 사용하는 REST와 TcRA의 최종 정상 시각을 각각 기록한다. 양쪽까지 실패하면 공용 DB와 라이선스 등 공유 구간을 우선 확인한다.

**OneNote 변환 PDF**

- 아키텍처 합본 · 67–75쪽
- Configuration 합본 · 61–105쪽
- 운영 합본 · 408–411쪽

**출처**

- OneNote › 아키텍처 › Hardware Information (STG·PRD, 2023-11)
- OneNote › 운영 › 공통 자산화 BMIDE Template (2026-03), 비용절감 PRD 스펙조정 (2025-07), 2개 배포서버 (2026-03)
- OneNote › 설치 및 서버축소 › 5-1~5-4 서버 축소
- OneNote › 운영 › java minor 업그레이드 (2026-12), Tomcat 버전 변경 (2025-11)

<a id="access"></a>

### 접속 경로와 포트

_테넌트마다 있는 6개 접속 도메인이 어느 서버·포트로 가는지, 서버끼리 쓰는 포트, 운영자가 서버와 콘솔에 들어가는 방법입니다._

**이럴 때 봅니다**　방화벽·로드밸런서 요청을 쓸 때, “접속이 안 된다”는 신고의 경로를 따라갈 때

| 도메인 (역할) | 가는 곳 | 포트 |
| --- | --- | --- |
| 본 도메인 | Active Workspace (AW Gateway 마이크로서비스) | 3000 |
| <REST 도메인>/tc | SSO를 거치지 않는 웹 티어. 인터페이스·REST가 쓰고, SSO 장애 때 우회로로도 씀 | 9080 (축소 전 RWEB 8080) |
| <REST 도메인>/rest | 자체 개발 REST 서비스 (REST Tomcat) | 9080 |
| FSC 도메인 | MS Office 클라이언트가 FSC 로드밸런서에 연결 | 4544 |
| TC 도메인 | SSO 웹 티어 (MS Office 클라이언트의 웹 티어 접속) | 8080 |
| SSO 도메인 | Teamcenter Security Services (Login·Identity Service) | 6080 |
| 대시보드 도메인 | TcRA | 7080 |

| 서버 | 포트 (서버 간·관리용) |
| --- | --- |
| LIC | FlexLM 28000 / 28001 |
| ENT·RES·VOL | FSC 4544 |
| ENT | Microservice 관리 콘솔 8082, TECS Admin 8084, Assignment Service 8086, MUX 8087, Pool JMX 8088, Eureka 8787, Service Dispatcher 9090 |
| 웹 (축소 후 ENT) | Gateway 3000, 웹 티어 8080, Management Console 8083, Management Console LDAP 15389, SSO 6080, SSO용 ApacheDS 10389 |
| REST (축소 후 RES) | REST·Non-SSO 웹 티어 9080 |
| DIS | Scheduler 2001, Client RMI 2099, Client Listener 2100, Module 1999 |
| SQL | MSSQL 1433 |
| IDE | Solr 8983, Zookeeper 2181·2888·3888 |
| TcRA | Tomcat 7080, 노드 간 47150·47550, 라이선스 서버 9999(구버전 8888), 도움말 8282 |
| JMX (모니터링) | 웹·FSC·Solr·DIS Client 8089, Pool Manager 8088, TcRA·DIS Scheduler 8090, DIS Module 8091 |

- 서버 접속: 고객 서버 접근제어(PAM) 솔루션의 에이전트를 PC에 깔고, 그 안에서 SSH 클라이언트를 지정해 들어갑니다. 인수 때 계정 발급과 에이전트 설치를 먼저 요청하세요.
- 접근제어 경유 원격 접속에서 TEM 화면이 하얗게 보이면 접속 설정의 화면 색상 깊이를 24bit로 바꿉니다.
- Rich Client(RAC): 관리용 Windows 서버(Bastion)에 설치해 씁니다. hosts 파일에 서버와 로드밸런서를 등록해 두고, 4-tier 접속 주소는 TC_ROOT/midtierservers/midtierservers.properties에 있습니다. 한국어로 열려면 portal.bat -nl ko_KR.
- Management Console: http://<웹 서버>:8083/mgmt — 웹 서버에 내장된 ApacheDS(15389) LDAP으로 로그인합니다.
- Solr Admin: http://<IDE>:8983/solr — Cloud 화면에서 노드 3대 상태를 봅니다.
- TcRA Admin Console: <TcRA 주소>/TcRA/AdminConsole (로그인 실패 시 /AdminConsole/alternatelogin).

> ⚠️ **주의** SSO 도메인 WAF 제거(TCP LB → HTTP LB 전환)는 테넌트1만 끝났고(4/10), 나머지 두 테넌트는 계열사 사내 SSO의 https 전환 뒤 진행 예정입니다(일정 미정).

#### 새 작업 PC에서 첫 접속 검증

**원문 기록**　Bastion의 Rich Client 설치, 접속 대상 선택, 접근 통제 도구와 TEM의 빈 화면 현상은 별도 기록이다. 원격 접속이 가능해도 올바른 업무 환경을 보고 있는지 확인해야 한다.

**점검 순서**

1. **대상 식별**
   고객의 승인된 접속 경로에서 테넌트·환경·역할을 확인한다. 로컬에 저장된 이전 접속 대상과 현재 작업 지시의 환경이 다른 경우 진행하지 않는다.
2. **읽기 시험**
   RAC에서 대표 품목의 리비전을 열고 AW에서 같은 개정의 속성을 확인한다. 한쪽만 실패할 때는 접속 프로파일과 SSO 경로를 먼저 비교한다.
3. **도구별 인계**
   쉘은 열리는데 TEM 화면만 비면 원격 그래픽 세션과 실행 환경을 확인한다. 화면을 공유할 때 연결 주소와 사용자 정보는 가린다.

**OneNote 변환 PDF**

- 운영 합본 · 253–270, 412–415쪽
- 기타 합본 · 43–45쪽

**출처**

- OneNote › 운영 › 도메인 관련 (2025-04)
- OneNote › 아키텍처 › Hardware Information › PORT_INFO
- OneNote › 운영 › Bastion용 Rich Client 설치, 리치클라이언트 tc 접속정보, 서버 접근제어 설정방법
- OneNote › 아키텍처 › L사 아키텍처 업무 리스트 (2026-03)

<a id="reduction"></a>

### 서버 축소·사양 조정 이력

_2025-07 운영 서버 사양 조정, 2025-08 STG 12대 → 4대, 2026-06~07 PRD 웹 서버 통합을 런북 순서대로 정리했습니다._

**이럴 때 봅니다**　지금 구조가 설계 문서와 왜 다른지 볼 때, 비슷한 통합·축소 작업을 다시 할 때

| 시기 | 대상 | 내용 |
| --- | --- | --- |
| 2025-07 | PRD (테넌트1 표 기준) | 최근 14일 최대 CPU·메모리 사용량을 보고 사양을 약 절반으로 축소. 월 비용 약 44% 절감. 고객 비용 절감 요청 |
| 2025-08-04~ | STG 3개 테넌트 (테넌트별 약 1주, 작업 중 STG 사용 불가) | 12대(DIS×2·ENT·EWEB·IDE×3·IDX·RES·RWEB·SQL·VOL) → 4대(DIS1·ENT1·SQL1·VOL1). 비용 절감 |
| 2026-06-06 | PRD 테넌트3 | EWEB → ENT, RWEB → RES 통합, tcserver 수 50% 축소. 비용 절감 |
| 2026-06-27 | PRD 테넌트1 | 같은 런북 |
| 2026-07-25 | PRD 테넌트2 | 같은 런북 (EWEB 1·2번을 묶어서 진행) |

| 서버 (테넌트1 PRD) | 조정 전 vCPU/GB | 조정 후 | 같이 바꾼 설정 |
| --- | --- | --- | --- |
| ENT ×2 | 32 / 128 | 16 / 64 |  |
| RES ×2 | 16 / 128 | 8 / 64 |  |
| EWEB·RWEB ×2 | 8 / 64 | 4 / 32 | TcRA Tomcat 힙 24G/8G → 12G/6G |
| IDE ×3 | 8 / 64 | 2 / 16 | Solr 힙 32G/8G → 12G/4G (solr.in.sh) |
| IDX ×2 | 8 / 16 | 2 / 8 | TcFTSIndexer 힙 8G/3G → 6G/3G |
| DIS ×2 | 8 / 32 | 4 / 16 |  |
| VOL ×2 | 2 / 8 | 1 / 4 |  |
| LIC ×3 | 4 / 16 | 2 / 8 |  |
| SQL | 1번 16 / 256 유지, 2번 8 / 32 → 4 / 32 |  |  |

STG 축소: VOL 사양을 2core/4GB → 4core/16GB로 올려 IDE·IDX·VOL을 합치고, ENT에 Node.js v20.16(AW 빌드용)을 깔아 ENT·RES·EWEB·RWEB·TcRA를 합쳤습니다. 프런트 로드밸런서는 그대로 두고 백엔드만 바꿨습니다(AW 3000·tc 8080·TcRA 7080·SSO 6080 → ENT, REST 8080 → ENT 9080, Solr 8983 → VOL).

1. **백업**
   모든 대상 서버에서 /teamcenter/Backup/<날짜>_<환경>에 TC14·tcdata·volume(default)를 tar로 묶고, DB는 sqlcmd로 COPY_ONLY 백업을 받습니다.

   ```
   tar -zcvf /teamcenter/Backup/<날짜>_prd/TC14.tar /teamcenter/TC14
   tar -zcvf /teamcenter/Backup/<날짜>_prd/tcdata.tar /teamcenter/data/tcdata
   sqlcmd -S <SQL> -U <계정> -P <암호> -C -Q "BACKUP DATABASE tc TO DISK='<경로>\<날짜>_tc.bak' WITH COPY_ONLY, COMPRESSION"
   ```
2. **EWEB 1·2: 내리고 묶기**
   tomcat·tomcatsso·tcra를 멈춘 뒤 apache-tomcat-sso·-tc·-tcr, TcRA 커스텀(lib, userJSPs), container/gateway.yml, java/jre/lib/management, TC14/aws2·tcweb, gateway config.json을 묶어 ENT 1·2로 복사합니다.
3. **ENT 1·2: 웹 역할 올리기**
   docker stack rm tc → 묶음 해제 → tcweb/warPackager -d staging1 → setenv.sh·server.xml·webapp.dat(SECURE_COOKIE 확인)·gateway config.json·TcRA 설정(inputs.properties, eQube-Server.properties)·ldap.config 수정 → tem.sh → 마이크로서비스 yml 전부 stack deploy → serverPool.properties에서 tcserver 수 50% 축소.
4. **ENT 1·2: 서비스 등록**
   ApacheDS 확인 → /etc/init.d/tomcat·tomcatsso, systemd apacheds.service·tcra.service 복사 → daemon-reload → enable/start. Management Console도 wrapper로 서비스 등록(“새로 설치·구성할 때” 참고).
5. **RWEB → RES**
   apache-tomcat-rest, tcweb, /teamcenter/scheduler(인터페이스)를 RES 1·2로 옮기고 serverPool(50% 축소)·ldap.config 수정, /etc/init.d/tomcat-rest 등록, crontab(인터페이스 스케줄) 이관, Management Console 등록.
6. **Dispatcher 정리**
   번역기 재배치(“Dispatcher” 참고). 확인 파일: asyncservice.bat, Service.properties, config1_dcproxy.pwf·email.pwf, 커스텀 DLL(libA2*), translator.xml, midtierservers.properties. DIS의 TEM Configuration Manager에서 4-tier 주소를 통합된 웹 서버로 바꿉니다.
7. **주변 정리**
   Rich Client Organization › 사이트의 SOA URL(디스패처용 tcsoa)을 새 서버로 바꾸고, Jenkins Credentials의 서버 정보를 갱신합니다.

> ⚠️ **주의** 축소 후 서비스 이름: tomcat / tomcatsso / tcra / tomcat-rest / apacheds / mgmt_console / pool_manager / fsc. 축소 전 페이지에 EWEB·RWEB로 적힌 경로는 지금 ENT·RES에서 찾으세요. PRD 축소 이후 후속 점검 결과는 원본에 없습니다(확인 후 기입).

#### 웹 티어 통합 뒤 예전 서버로 가는 요청 찾기

**원문 기록**　STG 작업표는 VOL·ENT·DIS의 역할 통합과 Jenkins 변경을 다룬다. 운영 작업표에는 EWEB·RWEB 설정 보전, ENT와 RES의 실제 작업 및 DIS3의 TEM 화면이 따로 남아 있다.

**점검 순서**

1. **이동 전**
   서비스 이름별로 기존 호스트 역할과 새 역할, 외부 주소와 내부 대상, 인증 복귀 주소, 배포 대상과 자동 기동 여부를 한 줄에 연결한다.
2. **전환 직후**
   AW와 TcRA는 ENT, REST와 인터페이스는 RES에서 요청 로그가 생기는지 확인한다. 옛 서버에 요청이 계속되면 LB 멤버, 작업 스케줄러, Jenkins 변수와 관리 대상 이름을 비교한다.
3. **잔여 역할**
   DIS 번역기별로 실제 수신하는 Module을 확인한다. TcRA의 웹 서비스 이전과 4-tier Pool 유지 여부는 별개다. 사용 중인 역할을 확인하기 전에는 서버 폐기를 완료로 처리하지 않는다.

**OneNote 변환 PDF**

- 설치 및 서버축소 006 · 111–118, 154–155, 257–259, 288–289쪽
- 설치 및 서버축소 007 · 1–15, 96–113쪽
- 설치 및 서버축소 009 · 1–10, 85–86, 109쪽

**출처**

- OneNote › 운영 › 비용절감을 위한 PRD 서버 스펙조정 (2025-07-16)
- OneNote › 설치 및 서버축소 › 5-1 STG 서버 축소 · 인프라 요청작업 (2025-08)
- OneNote › 설치 및 서버축소 › 5-2·5-3·5-4 PRD 서버 축소 런북 (2026-06~07)

<a id="paths"></a>

### 경로·설정 파일 지도

_환경 변수와 서버별 주요 설정 파일, 스크립트·백업·로그 폴더 위치를 한 표로 모았습니다._

**이럴 때 봅니다**　설정을 바꾸거나 확인할 때, 오류 메시지에 나온 파일을 찾을 때

**Teamcenter 환경 불러오기**

```
# Linux
export TC_ROOT=/teamcenter/TC14
export TC_DATA=/teamcenter/data/tcdata
. $TC_DATA/tc_profilevars

# Windows (DIS)
set TC_ROOT=D:\Siemens\TC14
set TC_DATA=D:\Siemens\tcdata
%TC_DATA%\tc_profilevars
```

| 대상 | 파일·폴더 | 무엇이 있나 |
| --- | --- | --- |
| 공통 | $TC_DATA/tc_profilevars | 라이선스 서버, DB 접속(암호화), SSO 3줄, TC_KEEP_SYSTEM_LOG |
| Pool Manager | $TC_ROOT/pool_manager/confs/config1/ | serverPool.properties, mgrenv, jetty-mgr·jetty-mux/jetty-threadpool.xml, ldap.config, rc.tc.mgr_config1_<Pool>, mgradmin, mgr.output |
| FSC | $TC_ROOT/fsc/fmsmaster_FSC_<호스트>_infodba.xml | 볼륨·FSC 그룹·로드밸런서·clientmap |
| 마이크로서비스 | $TC_ROOT/container/*.yml, $TC_ROOT/microservices/gateway-<버전>/config.json | 스택 정의(extra_hosts 포함), Gateway 설정(SSO·업로드 한도·자동 로그아웃) |
| Tomcat | /teamcenter/apache-tomcat-{tc,sso,tcr,rest}/ | bin/setenv.sh, conf/server.xml, conf/web.xml, ldap.config, logs/catalina.out |
| 웹 티어 | $TC_ROOT/tcweb/staging1, staging_tcsoa, staging_login, staging_identity | webapp.dat, context_params.dat, warPackager |
| TcRA | apache-tomcat-tcr/webapps/TcRA/ | WEB-INF/properties/defaults.properties, eQube-Server.properties, userJSPs, WEB-INF/lib |
| Solr·Zookeeper | $TC_ROOT/solr-8.11.1/, /teamcenter/apache-zookeeper/ | runSolr.sh(-z 노드 목록), bin/solr.in.sh, zkServer.sh, ~infodba/solr_schema_files |
| 인덱서 | $TC_ROOT/TcFTSIndexer/ | conf/TcFtsIndexer.properties, TcFtsIndexer_objdata.properties, bin/uids, working/, logs/TcFtsIndexer.log |
| Dispatcher | D:\Siemens\Dispatcher\ | Module\conf\transmodule.properties·translator.xml, DispatcherClient\conf\Service.properties, Logs\Dispatcher\process, D:\Siemens\TC14\tc_menu |
| REST·인터페이스 | apache-tomcat-rest/webapps/rest, /teamcenter/scheduler/<모듈> | REST war, 인터페이스 배치(쉘+jar). 로그 /teamcenter/data/staging/logs/{interface,rest} |
| Jenkins가 쓰는 스크립트 | /teamcenter/Jenkins/{services,crontab,deploy}, Windows D:\Jenkins | 1.start_svc_*.sh / 2.stop_svc_*.sh, reboot_*.sh, logrotate |
| Admin 데이터 | /teamcenter/Deployment/AdminScripts/Environment, Environment_on | ACL·Preference·Stylesheet·Workflow 등 번호 폴더 |
| 관리 스크립트 | /teamcenter/AdminScript/{1.Start,2.Stop,3.etc} | start_fsc.sh, stop_fsc.sh, clearlocks.sh 등 |
| 서비스 원본 | 빌드 서버 /home/infodba/startup | init.d·systemd 서비스 파일과 init_startup_scripts.sh |
| 백업 | /teamcenter/Backup/<날짜_사유>, /teamcenter/Backup/0, /teamcenter/Backup/rest | 수동 작업 백업, 배포 자동 백업, REST war 백업 |
| 설치 미디어 | /teamcenter/installMedia | TC·패치·AW·마이크로서비스 zip, 템플릿 패키지 |
| 데이터 | /teamcenter/data/volume/<볼륨>, /teamcenter/transientVolume, /teamcenter/data/staging, /teamcenter/data/ftprepo | 볼륨(default·qms01·pms01·fmea01 등), 임시 볼륨, REST 임시 파일 |
| DR | /teamcenter/data/DR/ | update_db_on_DR.sql, Pref_<테넌트>_dr.xml, copy_to_dr_*.sh |

> ⚠️ **주의** 설정 파일 기록 대부분은 축소 전(2023~2024)입니다. EWEB·RWEB로 적힌 파일은 지금 ENT·RES에 있고, TC13 경로(/teamcenter/TC13, tcdata14)가 나오면 업그레이드 이전 기록입니다.

#### 설정 파일을 복사하기 전 실행 주체 찾기

**원문 기록**　같은 이름의 server.xml과 setenv.sh가 웹 서비스별로 반복된다. 디렉터리를 찾은 뒤 실행 중인 프로세스가 실제로 참조하는 파일인지 대조해야 한다.

**점검 순서**

1. **웹·엔터프라이즈**
   서비스 정의에서 실행 경로와 CATALINA_BASE를 찾는다. 해당 인스턴스의 Connector와 webapp.dat, 대상 Pool을 함께 적어 두면 다른 웹 서비스에 변경하는 실수를 줄일 수 있다.
2. **검색·변환**
   IDE는 solr.in.sh·zoo.cfg와 기동 스크립트, IDX는 작업 속성, DIS는 Service.properties·transmodule.properties·translator.xml·transscheduler.properties를 역할별로 묶는다.
3. **전후 차이**
   수정 대상의 실제 경로, 소유자와 변경 시각을 남긴다. 정상 노드와 비교할 때 호스트명·포트·클러스터 이름처럼 달라야 하는 값도 별도 열에 표시한다.

**OneNote 변환 PDF**

- Configuration 합본 · 2–27, 57–59, 98–113쪽
- 운영 합본 · 148–154쪽

**출처**

- OneNote › Configuration › 서버별 config 파일, TC 주요 Configuration
- OneNote › 자주쓰는 기능 (2023-11)
- OneNote › 기타 › Teamcenter 환경변수

<a id="calendar"></a>

### 정기·자동 작업 달력

_매일 자동으로 도는 crontab 작업부터 격주 배포, 연간 훈련까지 주기별로 모았습니다. 자동 작업이 실제로 돌았는지 확인하는 것도 업무입니다._

**이럴 때 봅니다**　하루·한 달 업무 계획을 세울 때, 자동 작업이 멈췄는지 의심될 때

| 주기 | 작업 | 어디서 |
| --- | --- | --- |
| 매일 08:05 | 자체 모니터링 웹(TSMS) 자동 기동 (빌드 서버가 아침마다 재기동됨) | 빌드 서버 crontab |
| 매일 08:13·08:15 | IDE·IDX 서비스 점검 스크립트 (끊겼으면 재기동). 일부 환경은 주석 처리 | IDE·IDX crontab |
| 매일 09:00 | 오래된 빌드 stage 폴더 삭제 | 빌드 서버 |
| 매일 09:05 | 오래된 로그 삭제(destroy_oldlogs.sh), 서비스 점검(DEV) | ENT·RES |
| 5분마다 | 문제 syslog 수집(greplog.sh) | ENT·RES |
| 매일 21:15 | clearlocks (Teamcenter 잠금 정리) | PRD ENT1 |
| 매일 21:40·21:50 | Tomcat 로그 rotate (catalina.out 압축, 20일 지난 로그 삭제) | ENT·RES (축소 전 EWEB·RWEB) |
| 매일 23:55 | 사용자 로그인 이력을 로컬 DB에 적재 | PRD ENT1 |
| 매일 16:00·23:59 | 당일 로그인 정보 파일 저장 (전임자 메모. 운영 노트에는 “지금 안 씀”이라고도 적혀 있어 확인 필요) | PRD ENT1 |
| 매월 1일 10:00·10:01 | 월간 로그인 리포트, Active 사용자 리포트 메일 자동 발송 | PRD ENT1 |
| 5분~매일 | 인터페이스·FMEA 스케줄러 배치 (“REST·인터페이스” 참고) | RES(축소 전 RWEB), ENT |
| 매일·매시 | DB 전체 백업 매일 1회, 트랜잭션 로그 업무시간 매시, 10일 보관, 인덱스 리빌드 잡 | SQL Server Agent (고객 인프라) |
| 격주 | STG 정기 배포 → 운영 정기 배포(22시) | Jenkins |
| 요청 시 | 활성 사용자·접속·라이선스 현황 리포트 | 쿼리·스크립트 |
| 연 1회 | 장애 모의훈련(PMS·FMEA × 테넌트 3 = 6회), DR 모의훈련(테넌트별 3회), 모의해킹 대응, 보안점검 대응 | — |
| 만료 관리 | TcRA 라이선스 만료, 별도 사업 라이선스(2027-06), 내부 Docker registry 인증서(10년) | — |

> 💡 **팁** 표는 원본 기록을 모은 것입니다. 서버마다 crontab -l로 지금 값을 확인하세요. OS 교체·서버 축소 때 crontab이 새로 등록됐습니다.

#### 정기 작업 겹침을 찾는 방법

**원문 기록**　일별 점검과 월별 사용량 보고에는 대상 기간이 다르다. 배포나 VM 재기동으로 예정 시각을 지나친 경우 스케줄 등록 내역만으로 실행 여부를 판단하기 어렵다.

**점검 순서**

1. **달력 작성**
   노드별 기동, 모니터링 시작, 검색 점검, 사용량 집계와 정기 배포를 한 시간축에 나열한다. 같은 작업이 양쪽 노드에 있으면 실제 활성 주체를 표시한다.
2. **누락 구분**
   실행 예정 시각의 VM 가동 여부, 스크립트 시작·종료 시각과 출력 파일의 기준일을 대조한다. 메일 전송 성공과 보고서 내용의 최신성을 별도로 확인한다.
3. **인수인계**
   재처리한 날짜와 건수, 격주 배포 때문에 미룬 작업, 다음 검증 시각을 남긴다. 복제 서버의 동일 스케줄은 중복 실행 여부를 점검한다.

**OneNote 변환 PDF**

- 운영 합본 · 159–175, 302–308, 370–375쪽
- 할일 합본 · 11–20쪽

**출처**

- OneNote › 운영 › Active 사용자 가져오기 (crontab), TSMS, Interface 관련
- OneNote › 기타 › (전임자) 인수인계
- OneNote › 업그레이드,패치 › 10. OS 업그레이드 (서버별 crontab)
- OneNote › 문서백업 › DB 백업 정책
- OneNote › 아키텍처 › L사 아키텍처 업무 리스트

## 02 매일 운영

<a id="startstop"></a>

### 서비스 기동·종료 순서

_Jenkins 배포 스크립트에 들어 있는 공식 순서와 서버별 명령, 로그 위치입니다._

**이럴 때 봅니다**　서버 재기동, 배포 전후, 장애 조치로 서비스를 내렸다 올릴 때

1. **1. Enterprise 티어**
   ENT → RES → TCR 순서로 서비스 스크립트를 실행합니다(pool_manager, fsc, 마이크로서비스).

   ```
   /teamcenter/Jenkins/services/1.start_svc_ent.sh   # ENT
   /teamcenter/Jenkins/services/1.start_svc_res.sh   # RES
   /teamcenter/Jenkins/services/1.start_svc_tcra.sh  # TCR
   ```
2. **2. 웹 티어**
   sudo systemctl start tomcat (AW·tc), tomcat-rest (REST), tcweb (TCR). SSO를 쓰면 apacheds·tomcatsso도 떠 있어야 합니다.
3. **3. 30초 대기**
   tcserver가 만들어질 시간을 줍니다(Jenkins 스크립트의 “Waiting for create tcservers”).
4. **4. 검색**
   Zookeeper(IDE 3대 모두) → Solr → 인덱서(IDX1).

   ```
   /teamcenter/apache-zookeeper/bin/zkServer.sh start
   /teamcenter/Jenkins/services/1.start_svc_solr.sh
   /teamcenter/Jenkins/services/1.start_svc_idx.sh   # 또는 /teamcenter/Jenkins/crontab/reboot_idx.sh
   ```
5. **5. Dispatcher**
   Windows 서비스 Scheduler → Module → Client 순서. 바탕화면·tc_menu의 Admin Script(00 Start Schedule, 01 Start Module, 02 Start Client)를 써도 됩니다.

종료는 반대 순서입니다: 웹(tomcat·tomcat-rest·tcweb) → 인덱서·Solr → Dispatcher Client → ENT·RES·TCR(2.stop_svc_*.sh). Jenkins 배포 준비 단계(deploy_prep)가 이 순서로 내립니다.

| 서버 | 기동·중지 명령 |
| --- | --- |
| ENT·RES | sudo systemctl start\|stop\|status pool_manager / fsc / tomcat / tomcatsso / apacheds / tcra / tomcat-rest / mgmt_console. 마이크로서비스는 docker service ls |
| VOL | sudo systemctl start\|stop fsc |
| IDE | zkServer.sh start\|stop\|status, $TC_ROOT/solr-8.11.1/runSolrBG.sh, bin/solr stop -p 8983 |
| IDX | runTcFTSIndexerBG.sh -service → runTcFTSIndexer.sh -task=objdata:sync -interval=30 → -task=structure:sync -interval=60, 종료 -shutdown |
| DIS | sc start\|stop "Teamcenter Dispatcher Scheduler" / "Teamcenter Dispatcher Module" / "Teamcenter DispatcherClient" |
| SQL·LIC | sc "SQL Server (MSSQLSERVER)", sc "Siemens PLM License Server" |

**통합 서버(ENT) 전체를 내렸다 올릴 때 (Java 교체 작업 순서)**

```
# 중지
sudo systemctl stop tomcat tomcat-rest tcra mgmt_console pool_manager fsc
# 기동 (역순)
sudo systemctl start fsc pool_manager tomcat tomcat-rest tcra mgmt_console

# 인덱서·Solr가 같이 있는 서버 (STG VOL)
$TC_ROOT/TcFTSIndexer/bin/runTcFTSIndexer.sh -shutdown
$TC_ROOT/solr-8.11.1/bin/solr stop -p 8983
/teamcenter/apache-zookeeper/bin/zkServer.sh stop
sudo systemctl stop fsc
# 기동: fsc → zkServer.sh start → 1.start_svc_solr.sh → 1.start_svc_idx.sh
```

| 로그 | 위치 |
| --- | --- |
| Pool Manager | $TC_ROOT/pool_manager/confs/config1/mgr.output, ~infodba/Siemens/logs/Teamcenter/ServerManagers/<클러스터>/<Pool>/ServerManager/process/ServerManager.log |
| tcserver | 같은 폴더의 TcServer/process/tcserver*.syslog, 사용자 세션 로그는 /tmp/tcserver<PID>.syslog |
| FSC | ~infodba/Siemens/logs/FSC/FSC/process/FSC_<ID>_infodba_fsc.log |
| Tomcat | /teamcenter/apache-tomcat-*/logs/catalina.out |
| 마이크로서비스 | docker service logs -f --tail 500 tc_<서비스> |
| Solr·Zookeeper | solr-8.11.1/server/logs/solr.log, apache-zookeeper/logs/zookeeper-infodba-*.out |
| 인덱서 | $TC_ROOT/TcFTSIndexer/logs/TcFtsIndexer.log |
| Dispatcher | D:\Siemens\Dispatcher\Logs\Dispatcher\process\ (DispatcherClient_*, Module_*, Scheduler.log). PowerShell Get-Content <로그> -Wait -Tail 30 |
| TcRA | apache-tomcat-tcr/logs/catalina.out, eQubeServerLog |

> ⚠️ **주의** 배포 때는 웹 서버의 tomcat만 내리고 tomcatsso와 tc_gateway는 그대로 둡니다. apacheds·tomcatsso가 꺼져 있으면 배포 중 tem.sh의 비밀번호 검증이 실패합니다.

> 💡 **팁** 단일 Windows 테스트 서버 수동 기동 순서: pool_manager mgrstart.bat → Tomcat startup.bat → process_manager start_manager.bat(마이크로서비스) → mgmt_console trun.bat → solr runSolr.bat.

#### 기동 중 다음 서비스로 넘어갈 판단 기준

**원문 기록**　Indexer는 서버 기동 뒤 10~15분이 지나서야 올라온 사례가 있고, Dispatcher Client가 먼저 떠서 연결이 실패한 기록도 있다. 고정 대기 시간만으로 정상 여부를 결정하기 어렵다.

**점검 순서**

1. **선행 서비스**
   DB 응답과 라이선스 가용성, VOL의 FSC와 파일 접근을 확인한다. Pool 기동 로그에서 Server Manager 준비와 할당 가능한 tcserver가 생기는 시점을 확인한다.
2. **웹과 후속 작업**
   웹 티어가 응답하면 시험 세션으로 객체 상세까지 확인한다. REST용 연결도 따로 확인한 뒤 Dispatcher Client 연결 및 Indexer의 마지막 처리 시각을 확인한다.
3. **종료 시 역순 확인**
   신규 요청과 배치를 통제하고 진행 중인 변환·색인과 사용 세션을 기록한다. 서비스 종료 표시와 JVM·tcserver 잔류 여부를 대조한 뒤 하위 자원을 중지한다.

**OneNote 변환 PDF**

- 운영 합본 · 18–30쪽
- 에러_장애 합본 · 7, 37–44, 61쪽

**출처**

- OneNote › Configuration › 2.2.8 deploy_start_services.xml, 2.2.3 deploy_prep.xml
- OneNote › 운영 › 서비스 기동절차, 서비스별 시작/중지 명령어 및 로그위치, 배포시 내려야하는 서비스, java minor 업그레이드
- OneNote › 에러_장애 › ENT 서버 verifying password 배포 에러

<a id="check"></a>

### 서비스 점검표

_기동 후·배포 후에 위에서부터 차례로 확인하는 14개 점검 항목과 이상할 때 할 일입니다._

**이럴 때 봅니다**　매일 아침(DEV·STG는 매일 재기동), 배포 직후, PRD 알림을 받았을 때

| # | 대상 | 확인 | 이상하면 |
| --- | --- | --- | --- |
| 1 | Active Workspace | 로그인 | 아래 항목을 차례로 확인 |
| 2 | ENT Management Console | Server Manager가 Available인지 | mgr.output과 가용 tcserver 수, 복제 VM의 클러스터 참가 여부 확인 |
| 3 | ENT Tomcat | catalina.out | tomcat 재기동 |
| 4·5 | ENT·웹 Docker | 로그인 화면이 뜨고 로그인되면 통과 | docker service ls, 서비스 로그 |
| 6·7 | RES Management Console·Tomcat | ENT와 같음 | ENT와 같음 |
| 8 | Global Search | AW에서 검색 결과가 나오는지 | 9~11 확인 |
| 9 | Solr Admin | Cloud 화면에서 노드 3대 상태 | Solr 재기동 |
| 10 | Zookeeper | IDE 3대 모두 zkServer.sh status | 하나라도 내려가면 Solr가 동작하지 않음 → start |
| 11 | 인덱서 | ps 또는 TcFtsIndexer.log | IDX1에서만 실행. 프로세스가 여러 개면 모두 죽이고 다시 실행, 안 되면 IDX2에서 실행하고 보고 |
| 12 | Dispatcher Scheduler | Windows 서비스 | 관리자 권한으로 기동 |
| 13 | Dispatcher Module | Module java.exe 프로세스 | 해당 DIS에 원격(RDP) 접속하면 뜸 (세션이 있어야 실행되는 구조) |
| 14 | Dispatcher Client | Windows 서비스 + Dispatcher_Client_*.log | stop 스크립트로 내린 뒤 Client 프로세스가 없으면 재기동 |

- 서버가 막 기동됐다면 인덱서는 10~15분 뒤에 뜹니다. 기다렸다가 판단하세요.
- 자체 모니터링 웹(TSMS)에서 서버별 서비스·프로세스·도커 상태를 한 화면에 볼 수 있습니다(“모니터링 도구” 참고).
- Docker가 안 떠 있으면 관리 콘솔(3000) 화면이 Docker를 계속 찾다 멈춥니다. sudo systemctl start docker.
- TcRA 점검: Admin Console 접속, 서버 상태, AW에서 보고서 열림.

#### 아침 점검에서 빠지기 쉬운 실제 업무 시험

**원문 기록**　모니터링에서 여러 항목이 함께 비는 경우 수집 측 장애가 원인일 수 있다. Docker를 찾는 동안 모니터링 화면의 연결이 지연된 사례도 있다.

**점검 순서**

1. **접속 표본**
   테넌트별 검증 계정으로 로그인한 뒤 전날 확인한 품목과 개정을 연다. 조회 성공 시각과 응답이 늦은 구간을 기록한다.
2. **데이터 표본**
   작은 첨부 하나를 열고 같은 품목을 검색한다. 검색 목록, 상세, 다운로드 가운데 처음 실패한 지점을 기준으로 서비스 담당을 정한다.
3. **비동기 표본**
   직전 변환 결과가 등록됐는지, 색인 작업 시각과 인터페이스 입력·출력 건수가 갱신됐는지 확인한다. 휴일의 무입력은 실행 실패와 구분한다.

**OneNote 변환 PDF**

- 운영 합본 · 25–30, 302–308쪽
- 에러_장애 합본 · 42–45, 57, 61, 80–81쪽

**출처**

- OneNote › 문서백업 › Server Service Check list (2024-02)
- OneNote › 에러_장애 › Dispatcher Module·Client 실행 안됨, indexer 실행 안 됨, Docker 실행이 안 되는 현상
- OneNote › 아키텍처 › L사 아키텍처 업무 리스트

<a id="monitoring"></a>

### 모니터링 도구

_자체 개발 TSMS, Scouter APM, GCP 알림 등 이 현장의 감시 도구와 설정 위치입니다. Nagios는 지금 쓰지 않습니다._

**이럴 때 봅니다**　성능 문의·알림이 왔을 때, 서버 비밀번호나 구성이 바뀌어 모니터링 설정을 고칠 때

| 도구 | 무엇을 보나 | 위치·설정 |
| --- | --- | --- |
| TSMS (자체 개발 웹) | 서버별 서비스·프로세스·Docker 상태, 로그 조회, 서비스 기동·중지, Git 연동 | 빌드 서버 /teamcenter/build/mgmt_console_new(Node Express 백엔드 8080), /teamcenter/build/mgmt_sm(프런트 3000). forever로 매일 08:05 자동 기동(forever list / forever stop 0) |
| Nagios + JMX (TSMA) — 현재 사용 안 함 | Tomcat·Pool Manager·FSC·Solr·Dispatcher의 힙·쿼리 시간 등 | check_tc_jmx_composite.pl. Nagios는 쓰지 않지만 각 프로세스의 JMX 원격 설정과 비밀번호 파일(java/jre/lib/management/jmxremote.password)은 남아 있어 Java 교체 때 옮겨야 함 |
| Scouter APM | Tomcat·Pool Manager(TECS) 응답 시간 | setenv.sh·mgrenv·tecsstart에 -javaagent. 수집 서버 3대(DEV·STG용 / PRD용 / ALM 전용), 포트 6100 |
| Prometheus exporter | Tomcat JVM 지표 | 웹 Tomcat setenv.sh의 jmx_prometheus javaagent (8081) |
| GCP 콘솔 | VM CPU·디스크 알림 | PRD 점검 업무의 “GCP 알림 대응”. 예: 인덱서 디스크 81% → 87% 알림 |
| 인프라 도구 | CMS 모니터링, 로그 수집 | 고객 인프라 담당. OS 교체 때 인프라가 다시 설정 |

- TSMS 설정은 JSON 세 가지입니다: 서버 목록(호스트·계정·암호화된 비밀번호·서버 유형), 서버 유형별 감시 대상(서비스·프로세스·도커), 서비스별 표시 이름·로그 경로·기동/중지 명령.
- Nagios(TSMA)는 현재 사용하지 않습니다(담당자 확인). 업무 리스트 비고의 “TSMA 서비스 중지”와 같은 내용입니다.
- JMX 매뉴얼: ConfigureTcProcessesForJMX_Linux_v3.1.pdf / _Windows_v3.1.pdf (원본 첨부).

1. **서버 비밀번호가 바뀌면**
   TSMS 서버 목록(new_servers.json)의 password는 CryptoJS AES로 암호화돼 있습니다. node로 새 비밀번호를 암호화하고 복호화가 되는지 확인한 뒤 바꿉니다(복호화 함수: src/common/util/commonUtil.js).
2. **같이 바꿀 곳**
   Jenkins Credentials, 배포 대상 서버 비밀번호. 하나라도 다르면 배포가 “Too many authentication failures”로 실패합니다.

#### TSMS 경고와 실제 장애 대조

**원문 기록**　TSMS 자료에는 서버 등록, 서비스 목록, 개별 서비스의 감시 설정이 나뉘어 있다. Scouter와 Management Console은 각각 요청 시간과 Pool 할당 상태를 설명하는 데 쓸 수 있다.

**점검 순서**

1. **한 화면에 여러 경고**
   마지막 수집 시각을 대조한다. 동시에 갱신이 멈췄다면 수집 프로세스와 연결 경로를 확인하고 대상 서버에서 직접 상태를 조회한다.
2. **노드 하나의 경고**
   VM 복제 직후라면 관리 대상 이름과 JMX 대상, 에이전트 식별자가 원본과 겹치는지 확인한다. 해당 노드의 로컬 기록과 경고 시각을 맞춘다.
3. **사용자 지연 재현**
   느린 거래 하나를 골라 Scouter 응답 분포와 Console의 가용 tcserver 수를 같은 분 단위로 비교한다. 처리 노드와 화면 동작을 지원 건에 남긴다.

**OneNote 변환 PDF**

- 운영 합본 · 34–46, 301–321, 346–358, 420–424쪽
- 에러_장애 합본 · 57쪽

**출처**

- OneNote › 운영 › TSMS, TSMS 서버&서비스 정보, Build서버 패스워드 변경 (2026-12)
- OneNote › 운영 › JMX Remote 세팅 (2024-04), 스카우터 적용·설정
- OneNote › Configuration › EWEB 서버 (prometheus exporter)
- OneNote › 기타 › (전임자) 인수인계

<a id="services"></a>

### 서비스 스크립트와 crontab

_자동 재기동·점검·로그 정리 스크립트와 서버별 crontab, OS를 새로 깔았을 때 서비스를 한 번에 등록하는 스크립트입니다._

**이럴 때 봅니다**　자동 작업이 안 돈 것 같을 때, 서버를 새로 만들거나 OS를 교체했을 때

| 스크립트 | 하는 일 |
| --- | --- |
| reboot_ent.sh | mgradmin -clean → rc.tc.mgr_config1_<Pool> start → tomcat(tc·rest) startup → DB 데몬(actionmgrd, subscriptionmgrd). @reboot 180초 뒤 실행 |
| reboot_idx.sh | runTcFTSIndexerBG.sh -service → objdata:sync -interval=30 → structure:sync -interval=60. @reboot 700초 뒤(일부 환경 주석) |
| check_services_*.sh | 프로세스 수를 세서 0이면 재기동 (ent·web·idx·ide) |
| tomcat_logrotate.sh | apache-tomcat-{tc,sso,rest,tcr}/logs의 catalina.out을 날짜별 tar.gz로 압축 후 비우고, 20일 지난 로그 삭제 |
| destroy_oldlogs.sh | 오래된 로그 삭제 |
| greplog.sh | 문제 syslog를 모아 둠 (/home/infodba/log) |
| services/1.start_svc_*.sh, 2.stop_svc_*.sh | Jenkins 배포가 부르는 서버별 기동·중지 (ent, res, tcra, idx, solr) |
| AdminScript/3.etc/clearlocks.sh | 매일 Teamcenter 잠금 정리 |

| 서버 | crontab (기록 기준) |
| --- | --- |
| ENT1 (PRD) | 21:15 clearlocks, 09:05 로그 삭제, 5분 greplog, 23:55 로그인 이력 적재, 매월 1일 10:00·10:01 리포트 메일, (주석) 금 13:00 주간 리포트 |
| ENT (DEV 모델) | @reboot reboot_ent.sh, 21:40 logrotate, 09:05 로그 삭제·서비스 점검, FMEA 스케줄러 5종 |
| RES | 09:05 로그 삭제, 5분 greplog, 21:50 logrotate, 인터페이스 스케줄 (축소 전 RWEB에서 이관) |
| IDE | (주석) @reboot reboot_ide.sh, 08:13 check_services_ide.sh |
| IDX | @reboot reboot_idx.sh, 08:15 check_services_idx.sh |
| 빌드 서버 | 08:05 TSMS 기동, 09:00 오래된 stage 삭제, (주석) 수 17:30 STG 브랜치 생성 |

1. **서비스 파일 원본 가져오기**
   빌드 서버 /home/infodba/startup을 scp로 받습니다. 들어 있는 것: apacheds.service, fsc, mgmt_console, pool_manager, rc.ugs.am_read_expression_manager, rc.ugs.schmgtwfd, rc.ugs.server_metadata_cache, rc.ugs.task_monitor, tcra.service, tcweb, tomcat, tomcat2(TcRA), tomcatifrest, tomcat-rest, tomcatsso, UPPERHOSTNAME(_local), upper.sh, init_startup_scripts.sh.
2. **서버 유형별 일괄 등록**
   init_startup_scripts.sh가 chmod → /etc/init.d 복사 → systemctl enable을 하고, 호스트명을 대문자로 바꿔 fsc 스크립트의 FSC ID를 맞추고, 호스트 끝자리로 Pool ID를 정합니다(RES·TCR은 접두어 붙음).

   ```
   cd ~/startup
   ./init_startup_scripts.sh ENT    # WEB, RES, RWEB, ... 서버 유형
   ```
3. **crontab 복원**
   위 표를 참고해 crontab -e. 경로가 TC13 → TC14처럼 바뀌었으면 함께 고칩니다.

> 💡 **팁** /etc/init.d/pool_manager는 시작 전에 mgradmin -clean으로 클러스터 DB의 남은 기록(ghost record)을 지우도록 고쳐져 있습니다. mgrstop은 tcserver가 다 내려갈 때까지(최대 60초, 5초 간격) 기다리게 바꿨습니다.

#### 부팅 직후에만 실패하는 자동 작업

**원문 기록**　Windows 부팅 때 Dispatcher Module의 예약 작업이 사용자 세션 조건 때문에 실행되지 않은 기록이 있다. Linux에서도 서비스 등록과 부팅 후 준비 완료는 따로 검증한다.

**점검 순서**

1. **목록 대조**
   서비스 이름, 시작 방식, 실행 주체, 마지막 종료 코드, 재시도 횟수와 다음 실행 시각을 적는다. 동일 프로그램이 서비스와 작업 스케줄러 양쪽에 있는지도 본다.
2. **무인 기동 확인**
   운영자 로그인 전에 생성된 로그가 있는지 확인한다. 수동 시작만 되면 실행 디렉터리, 환경 변수와 공유 폴더 접근을 예약 작업 조건과 비교한다.
3. **재현 종료**
   다음 정상 부팅에서 수동 개입 없이 서비스가 준비되는지 확인한다. 기동 시각과 첫 업무 처리 시각을 함께 기록한다.

조회 예시입니다. 변수와 경로는 실제 환경에 맞추고 출력의 내부 정보는 보호하세요.

**Windows PowerShell · 예약 작업의 성공 코드와 시각**

```
Get-ScheduledTask -TaskName $TaskName |
  Get-ScheduledTaskInfo |
  Select-Object LastRunTime,LastTaskResult,NextRunTime
```

**OneNote 변환 PDF**

- 운영 합본 · 18–30, 302–320쪽
- 에러_장애 합본 · 35–38, 42, 57쪽

**출처**

- OneNote › 설치 및 서버축소 › EWEB·IDX crontab, DEV 설정 (reboot_ent.sh)
- OneNote › 업그레이드,패치 › 10. OS 업그레이드 › Common, 서버별
- OneNote › 운영 › Active 사용자 가져오기, TSMS
- OneNote › Configuration › 1.3 Enterprise Server

<a id="user-admin"></a>

### 사용자·계정·세션

_사용자 일괄 등록(make_user), 잠금 해제, infodba 만료, 테넌트별 세션 타임아웃과 바꾸는 곳입니다._

**이럴 때 봅니다**　사용자 등록·비밀번호 초기화 요청, 세션·업로드 한도 변경 요청이 왔을 때

1. **요청 받기**
   고객·계열사에서 사용자 등록 메일과 Make_User_Template 엑셀을 받습니다. 엑셀 수식이 탭별로 lst 행을 만들어 줍니다(신규 등록, 비밀번호 초기화, Active/Inactive, 기본 그룹 변경, 그룹 멤버 삭제).
2. **lst 만들기**
   한글이 깨지지 않게 메모장에서 UTF-8로 저장해 서버로 올립니다. PMS 사용자는 PMS + Project Administration 두 그룹이라 한 명에 두 줄입니다.
3. **실행**
   /teamcenter/installMedia 아래 작업 폴더에서 환경을 불러온 뒤 실행합니다.

   ```
   make_user -u=infodba -pf=$TC_ROOT/security/config1_infodba.pwf -g=dba -file=user_list.lst
   ```
4. **오류**
   “Top level std::exception handler” → lst 인코딩(UTF-8). 그룹 삭제 때 “Can not locate the user with the given Group-Role-User combination” → 그 줄을 빼고 다시. 기본 그룹으로 이미 아이템을 만들어 삭제가 안 되면 lst에서 빼고 기록한 뒤 RAC에서 그룹을 비활성화합니다.

- 장기 미접속 잠금 해제: RAC Organization에서 사용자를 찾아 “최근 시스템 액세스 시간” 옆 [재설정].
- infodba 잠김: 마지막 로그인 후 일정 기간(90일 추정)이 지나면 인덱서·배포가 “계정 만료”나 비밀번호 검증 실패로 멈춥니다. 서비스를 내리고 사용자 테이블의 마지막 로그인 시간을 초기화한 뒤 다시 올립니다.
- 비밀번호 정책 Preference(PASSWORD_*)는 지금 모두 0/false(미적용)입니다. 보안점검 질의 때 이 설정으로 답합니다.
- SSO 비밀번호 규칙과 서비스 계정 비밀번호는 원본에만 있습니다. 공개 문서에 옮기지 마세요.

| 테넌트 (2025-05) | 세션 타임아웃 |
| --- | --- |
| 테넌트1 | 2시간 |
| 테넌트2 | 30분 (웹 취약점 점검 조치로 계열사 합의, 2024-05) |
| 테넌트3 | 4시간 |

| 바꾸는 곳 | 단위 | 예: 4시간 |
| --- | --- | --- |
| 웹: $TC_ROOT/tcweb/staging1/webapp.dat SESSION_TIMEOUT → war 재생성·배포 | 분 | 240 |
| ENT: serverPool.properties HARD·SOFT_TIMEOUT_STATELESS → pool_manager 재기동 (EDIT·READ는 28800 유지) | 초 | 14400 |
| TcRA: tomcat-tcr conf/web.xml session-timeout, TcRA용 webapp.dat, TCR pool STATELESS, Admin Console Connection Timeout | 분·초 | 240 / 14400 |

- Tc SSO 세션은 10시간입니다(2023-11 기준). 로그인 후 10시간 넘게 쓰면 워크플로 같은 비동기 기능이 “Tc SSO session has expired”로 실패합니다 → 로그아웃·재로그인 후 다시 수행. 비동기 완료 단계에서 실패했으면 관리자가 RAC에서 프로세스를 완료 처리합니다.
- 첨부 업로드 한도: Gateway config.json maxUploadFileSizeLimit (500MB = 536870912) → Gateway 재배포.
- AW 자동 로그아웃: Gateway config.json timeout.autoLogout을 36000s로 설정(지우거나 0s로 해도 기본 30초가 적용됨) → Gateway 재시작. Gateway 버전을 올리면 다시 넣어야 합니다.

#### 대량 등록에서 일부 사용자만 실패한 경우

**원문 기록**　사용자 등록 예제와 엑셀 양식, 장기 미접속 잠금, 연계 사용자와 테넌트별 ACL 기록이 분리돼 있다. 등록 성공과 실제 업무 권한은 서로 다른 결과다.

**점검 순서**

1. **입력 검사**
   요청서와 양식의 사용자 키, 조직·그룹·역할, 테넌트와 상태를 비교한다. 신규·기존·잠금 상태를 먼저 나눠 중복 생성을 막는다.
2. **행별 결과 판독**
   성공·실패 목록을 원래 행 번호로 맞춘다. 사용자 생성은 됐지만 그룹 배정에 실패한 경우 이미 성공한 생성 단계는 재실행하지 않는다.
3. **업무 확인**
   본인 테넌트의 허용된 품목 조회와 타 테넌트의 접근 제한을 함께 검증한다. 보고서에는 처리 건수와 미결 사유만 남긴다.

**OneNote 변환 PDF**

- 운영 합본 · 175–191, 417–418쪽

**출처**

- OneNote › 운영 › 사용자 등록, 사용자 등록 에러, 유저등록 엑셀 템플릿, Lock된 사용자 초기화, Teamcenter 패스워드 정책
- OneNote › 운영 › session timeout 설정 (2025-05), Session Timeout 관련 수정 (2023-10), Tc SSO Session has expired
- OneNote › 에러_장애 › indexer 실행 안 됨 (계정 만료)
- OneNote › 운영 › gateway 자동 로그아웃, 업로드 용량 관련 수정

<a id="reports"></a>

### 현황 리포트 (사용자·접속·라이선스·볼륨)

_테넌트 담당자나 Siemens 내부에서 현황을 물을 때 쓰는 쿼리·스크립트와, 원본에 남은 기준 수치입니다._

**이럴 때 봅니다**　활성 사용자·접속자·라이선스·파일 현황 요청을 받았을 때

| 리포트 | 방법 |
| --- | --- |
| 업무 그룹별 활성 사용자 | SQL: PPOM_MEMBER·PPOM_GROUP(하위 그룹 포함)·PPOM_USER(pstatus=0)·PGROUPMEMBER·PROLE 조인. 부서 포함판은 PPERSON과 인사 그룹 테이블 조인, 협력사 그룹 제외 |
| Active 사용자 목록·로그인 이력 메일 | ENT1의 자체 jar(userlogins.jar, 로컬 h2 DB): -activeusers <메일>, -fromtodate <YYYYMMDD> <YYYYMMDD> <메일>. 매월 1일 자동 발송 |
| 당일 접속자 | 커스텀 로그인 정보 테이블 조회(시간은 +9시간 해서 KST) |
| 라이선스 feature별 사용 | /home/infodba/gettclicenseusage/gettclicenseusage.sh의 PYEAR·PMONTH(월은 0~11) 수정 후 실행 → 월별 로그. 또는 SQL PFND0LICENSEUSAGE + PFND0FEATURE_KEYS |
| 지금 쓰는 라이선스 수 | lmutil lmstat -c 28000@<LIC> -a |
| TcRA 사용자·라이선스 | “TcRA” 주제 참고 |
| 볼륨 파일 수·용량 | VOL에서 volume/<볼륨>에 ll */* \| wc -l, du -h --max-depth=1. 개수·확장자는 DB PIMANFILE로도 가능(용량은 불가) |

| 기준 수치 (2025-05, Siemens 내부 보고 메일) | 테넌트1 | 테넌트2 | 테넌트3 | 합계 |
| --- | --- | --- | --- | --- |
| Active User | 1,219 | 1,413 | 2,216 | 4,848 |
| 사용 중인 Author 라이선스 | 246 | 356 | 428 | 1,030 |

- Teamcenter Author 라이선스 총량은 14,056입니다. 2026-05-12 한 테넌트 PRD 시점의 동시 사용은 92였습니다(lmstat 스냅샷). 담당자 기준으로는 사용자 1천 명 이상, 동시접속 약 100명입니다(2026-12).
- 예시: 한 테넌트 볼륨 파일 약 4.6만 개, 약 119GB (2026-04).

> 💡 **팁** 업무 리스트상 시스템 현황 리포트는 “요청 시” 작성해 테넌트 담당자에게 주는 일입니다. 정기 보고 주기는 원본에 없습니다.

#### 월간 사용량과 현재 접속 수가 다른 이유

**원문 기록**　자료에는 최근 9시간의 접속, 로그인 이력, Active 사용자와 라이선스 현황을 따로 조회한 기록이 있다. 같은 사용자가 여러 번 로그인할 수 있고 활성 상태여도 당월에 로그인하지 않을 수 있다.

**점검 순서**

1. **집계 기준**
   조회 시작과 종료 시각, 시간대, 기간 내 고유 사용자 수와 전체 로그인 횟수를 따로 적는다. 테넌트별 숫자를 합칠 때는 동일 사용자의 중복 여부를 확인한다.
2. **숫자 검산**
   월초 자동 보고와 수동 결과가 다르면 추출 기준일, 누락된 노드, 상태 변경일과 배치 종료 시각을 비교한다.
3. **TcRA 구분**
   TcRA 자료의 계산 예는 SYSTEM_USER를 제외하고 여러 테넌트에 같은 ID가 있으면 한 번 계산한다. 현행 계약과 제품별 산정 규칙을 각각 확인한다.

**OneNote 변환 PDF**

- 운영 합본 · 160–174, 186–191, 194–200쪽
- TCRA 합본 · 249–257, 278쪽

**출처**

- OneNote › 운영 › Active 사용자수 확인하기, 최근 9시간 접속자 확인, Active 사용자 가져오기, Teamcenter 라이선스 상세 사용현황, Volume 관련
- OneNote › 운영 › Siemens 요청 라이선스 현황 (2025-06), 라이선스 동작방식 (2026-05)

<a id="license"></a>

### 라이선스

_Siemens 라이선스(SALT) 동작 방식, 운영 라이선스 파일 두 종류, 3중화 서버 교체 순서와 CID 재발급 절차입니다._

**이럴 때 봅니다**　라이선스 파일 교체·서버 변경, “라이선스 부족·로그인 실패” 문의가 왔을 때

| 라이선스 파일 | 서버 | 버전·기간 |
| --- | --- | --- |
| 3개 계열사 PRD 공통 | 3중화 LIC1~3 (포트 28000, saltd 28001) | 2512, 2025-12 생성, 영구 |
| 별도 사업(공용) | 단일 서버 | 2606, 2026-08 생성, 2027-06 만료 |

- Named 라이선스입니다. 사용자를 Active로 두면 그 달 사용 기록이 DB(PFND0LICENSEUSAGE)에 남습니다. 라이선스 서버는 동시 사용(Concurrent) 기준으로 셉니다.
- 여러 Teamcenter가 한 라이선스 서버를 봐도 동시 사용이 총량을 넘지 않으면 각 Teamcenter에서 총량만큼 Active가 가능합니다.
- 한 Teamcenter에서 사용자별로 다른 라이선스 서버를 지정할 수 있습니다(RAC Organization › License Servers, AWC에서는 안 됨). 목록은 PFND0LICENSESERVER 테이블. 지정이 없으면 tc_profilevars 기본값.
- 수량을 나눌 때는 사용자 세션에 REST·Async 서비스 세션까지 더해 130~150% 여유를 둡니다.

1. **3중화 라이선스 파일 교체**
   모든 라이선스 서버에서 License Installer로 파일을 바꾼 뒤 → 라이선스 서비스를 모두 멈추고 → Primary(LIC1)를 먼저 → Secondary·Tertiary(LIC2·3)를 시작합니다. 로그와 파일은 C:\ProgramData\Siemens\LicenseServer.
2. **서버가 바뀌면 (재발급)**
   라이선스 서버에서 getcid.exe로 COMPOSITE CID(12자리)를 확인해 Siemens 라이선스 담당에 등록을 요청합니다. 고객이 파트너 없이 직접 계약한 구조라 Siemens 담당이 등록한 뒤 운영팀에 전달합니다.

   ```
   "C:\Program Files\Siemens\License Server\ugslmd_utils\getcid.exe"
   ```
3. **라이선스 서버 주소가 바뀌면**
   tcdata/tc_profilevars의 SPLM_LICENSE_SERVER=28000@<서버>와 같은 이름의 환경 변수를 바꾸고, 클라이언트 캐시(fccCache, Teamcenter, fcc.log)를 지웁니다.

- 2025-04: 신규 사업용 라이선스를 기존 운영 라이선스에서 떼어 내면서 운영 라이선스를 새로 받아 교체했습니다(업무 리스트 “운영 라이선스 교체”).
- 쓰지 않는 라이선스는 지정 장비(Install ID)로 재발급받아 보관합니다(2026-12 메일).
- 로그인 때 “License Server "" already exists”(Error 26033) → PFND0LICENSESERVER 테이블 확인.
- 로그인 실패 70108(tcserver not listening)은 라이선스 문제일 가능성이 높다는 메모가 있습니다.
- DR 때 임시 라이선스는 “DR 전환”, TcRA 라이선스는 “TcRA” 주제 참고.

#### 발급 파일 교체 뒤 검증을 세 단계로 나누기

**원문 기록**　운영 자료는 Teamcenter의 월간 Named 사용 기록, SALT의 동시 사용 확인과 TcRA의 계정 집계를 나눈다. 관리 화면의 숫자를 같은 종류의 사용량으로 보고 합산하면 안 된다.

**점검 순서**

1. **발급 범위**
   기존 만료일, 제품 기능, 적용 테넌트, 서버 식별 변경 이력을 정리한다. 3중화 구성은 세 서버 각각의 서비스와 참조 순서를 확인한다.
2. **전환 결과**
   각 서버의 라이선스 서비스 로그에서 적용 시각과 오류를 비교한다. 기존 세션 외에 새 세션으로 필요한 모듈을 열어 기능 할당도 확인한다.
3. **차이 처리**
   기본 로그인만 되고 특정 기능이 열리지 않을 때는 해당 기능의 만료·사용량·할당 실패 메시지를 수집한다. TcRA 포트·호스트 변경은 별도 확인한다.

**OneNote 변환 PDF**

- 운영 합본 · 193–211쪽
- TCRA 합본 · 258–278쪽

**출처**

- OneNote › 운영 › 운영 라이선스 정보 (2026-12), 라이선스 동작방식 (2026-05), 3중화 라이센스 변경방법 (2025-04), 정식 라이센스 발급시 해줘야 하는내용, 라이선스 변경시 해줘야 하는 작업
- OneNote › 설치 및 서버축소 › 7.10 composite id 확인
- OneNote › 업그레이드,패치 › License Server already exists

## 03 배포

<a id="deploy-strategy"></a>

### 브랜치·태그·핫픽스 전략

_Git 저장소 4개, 환경별 브랜치, 배포 태그 규칙, 핫픽스 세 가지 경우의 진행 순서입니다._

**이럴 때 봅니다**　정기 배포·핫픽스를 준비할 때, 브랜치가 꼬였을 때

| 저장소 | 내용 |
| --- | --- |
| tc | BMIDE 템플릿, ITK, Admin 데이터(Environment 폴더) |
| activeworkspace | AW 화면 소스 |
| restfulsvcframework | 자체 REST API (Spring Boot) |
| interface | 인터페이스 스케줄러 (Java/Gradle) |

| 브랜치 | 배포되는 곳 |
| --- | --- |
| FMEA·PMS 등 분과 브랜치 → feature | 공통 자산화 DEV |
| feature_<계열사> | 온보딩 DEV |
| stg_<계열사> (배포마다 stg_<계열사>_<YYMMDDHHmm> 생성) | 온보딩 STG |
| master_<계열사> | 온보딩 PRD |

- 핫픽스 태그: {분과}_{yyyymmdd_HH24mi} (예: QMS_20230224_1500). Pull Request의 마지막 커밋에 붙입니다(Bitbucket 커밋 화면 No tags “+”).
- 운영 릴리스 태그 예: <계열사>.TC14.3.0.6v1.0.0.240509.1900, <계열사>.AW6.3.6v1.0.0.…, <계열사>.TCRESv1.0.0.…, <계열사>.TCIFv1.0.0.…
- 배경: 매일 핫픽스를 cherry-pick하다 정기 배포 때 stg 브랜치 충돌이 잦아(커밋 번호 변경·중복) 분과별 핫픽스 브랜치와 태그 관리로 바꿨습니다(2026-03).

1. **경우 1: 아직 feature에 없는 새 수정**
   ① 분과 hotfix 브랜치 생성(배포된 최신 태그 기준) [분과 형상관리자] ② 개발자가 체크아웃해 수정 ③ 온보딩 stg hotfix 브랜치 생성 [아키텍처팀] ④ 분과 hotfix → 온보딩 stg hotfix PR(핫픽스 태그) ⑤ 분과 hotfix → 분과 브랜치 PR(충돌 해결) ⑥ stg hotfix 병합·배포 [아키텍처팀]
2. **경우 2: 이미 feature에 반영된 수정**
   ① 분과 hotfix 생성 ② 대상 커밋 cherry-pick ③ 온보딩 stg hotfix PR(태그) ④ stg hotfix 병합·배포 [아키텍처팀] ⑤ 분과 브랜치 PR
3. **경우 3: STG 변경을 PRD에 긴급 배포**
   ① master hotfix 브랜치 생성 [아키텍처팀] ② 커밋을 cherry-pick [분과·개발자] ③ master hotfix → 온보딩 master PR ④ master 배포 ⑤ master hotfix 브랜치 삭제 ⑥ master를 정기 배포 태그로 되돌림 [아키텍처팀]

> 💡 **팁** 아키텍처팀(인계 대상) 몫: 온보딩 stg·master 핫픽스 브랜치 생성·병합·배포와 master 복원. 소스 수정·cherry-pick은 분과 형상관리자와 개발자 몫입니다.

#### 정기 배포와 긴급 수정이 만날 때

**원문 기록**　배포전략 자료에는 일반 변경과 hotfix의 경로가 분리돼 있다. 두 흐름이 같은 파일이나 Admin 항목을 바꾸면 마지막 반영분이 이전 수정을 덮을 수 있다.

**점검 순서**

1. **기준 고정**
   운영 태그와 STG에서 검증한 커밋, 요청 번호를 대응시킨다. 긴급 수정은 시작한 운영 기준점과 다음 정기 브랜치에 되반영할 변경을 표시한다.
2. **충돌 분리**
   공통 BMIDE와 테넌트별 Admin 데이터, AW 패키지의 의존 관계를 나눈다. 같은 정의를 두 작업이 바꿨다면 병합 결과에 양쪽 변경이 남았는지 확인한다.
3. **종료 증거**
   검증한 산출물과 실제 반영된 태그를 대조한다. 다음 정기 빌드에서도 긴급 수정 재현 항목을 한 번 더 시험한다.

**OneNote 변환 PDF**

- 배포 합본 · 19–31쪽
- 할일 합본 · 16–20, 44–50쪽

**출처**

- OneNote › 배포 › 일반 배포전략, hotfix 배포전략 (2026-03-18)
- OneNote › 배포 › 배포방법(운영)

<a id="deploy-run"></a>

### STG·운영 정기 배포 진행

_격주 정기 배포를 실제로 진행하는 순서입니다. STG 배포 당일 오후부터 운영 22시 배포까지._

**이럴 때 봅니다**　정기 배포 주간

1. **1. 브랜치 만들기 (배포 전날, 개발 배포가 끝난 뒤)**
   자체 관리 화면(Dashboard·Bitbucket·LinkMap 탭)에서 계열사를 골라 tc·activeworkspace·restfulsvcframework·interface 4개 저장소에 같은 이름의 stg_<계열사>_<YYMMDDHHmm> 브랜치를 feature_<계열사>에서 만듭니다(유형: Regular·Hotfix·Direct).
2. **2. 배포 항목 취합 준비**
   배포 항목 취합 설문(MS Forms)을 비우고, 배포 당일 18시에 응답이 마감되게 설정합니다.
3. **3. 공지 메일 (당일 13시경)**
   “[날짜] STG 배포 … 18:00” 제목과 설문 링크를 보냅니다.
4. **4. Pull Request (당일 16시경)**
   4개 저장소 모두 PR을 엽니다. restfulsvcframework는 stg에 바로 덮어씁니다.
5. **5. 소스 확인 후 승인**
   Diff로 확인합니다. 가장 중요한 것은 다른 테넌트(계열사) 소스가 섞이지 않았는지입니다.
6. **6. Merge**
   Your pull requests에서 하나씩 Merge합니다.
7. **7. Jenkins 실행**
   해당 계열사 STG 잡(TC, AW, REST, Interface, 필요하면 AdminScript·Reindex)을 실행하고 결과를 확인합니다.

| 운영 배포가 다른 점 | 내용 |
| --- | --- |
| 브랜치 | 새로 만들지 않고 stg_<계열사> → stg → master로 PR 후 Merge |
| 승인 | master Merge는 Bitbucket 정책상 지정 리뷰어(고객 SI 리드 등) 2명 이상 리뷰와 분과 PM 승인이 필요 |
| 태그 | <계열사>.<컴포넌트><버전>.<YYMMDD.HHmm> |
| 시간 | 22시 (운영인력 페이지 기준) |

- Jenkins 폴더: 환경별(STG14, PRD 등) › 컴포넌트_환경(예: ActiveWorkspace_STG, RestApi_STG) › 브랜치별 멀티브랜치 잡. 그 밖에 AdminScript_STG, Reindex_STG, TcSolr 등.
- 배포가 중간에 실패하면 Jenkins Replay로 실패한 단계부터 다시 돌릴 수 있습니다(“Jenkins 파이프라인” 참고).
- Jenkins가 안 될 때 수동 배포 순서는 “배포가 서버에서 하는 일”에 있습니다.

#### 배포 중단 지점과 재개 범위 정하기

**원문 기록**　배포 기록은 TC·AW·REST·Interface·Admin의 로그를 따로 남긴다. 파이프라인 마지막 실패 메시지만 보면 어느 서버에 변경이 이미 적용됐는지 알기 어렵다.

**점검 순서**

1. **변경 전**
   태그, 대상 테넌트, 반영 서버, 중단 서비스와 직전 정상 산출물을 기록한다. 진행 중인 변환·검색 배치를 확인하고 서비스 종료 검증이 끝나기 전에는 파일을 바꾸지 않는다.
2. **중간 실패**
   마지막 성공 단계, 처음 실패한 대상과 남은 대상을 표로 남긴다. 스키마나 Admin 데이터 변경이 이미 반영됐으면 바이너리 원복만으로 일치하는지 별도 판단한다.
3. **재개·종료**
   대표 사용자로 AW 조회, 같은 품목의 REST 응답, 첨부 열기, 검색 및 변경한 업무 기능을 시험한다. 미처리 배치와 원복 대상이 없는지 확인한다.

**OneNote 변환 PDF**

- 배포 합본 · 60–62, 97–121쪽
- Configuration 합본 · 171–204쪽

**출처**

- OneNote › 배포 › 배포방법(STG) (2023-09-05), 배포방법(운영) (2023-09-07)
- OneNote › 배포 › 2.2.2 AW로그, 2.2.3 Restful (Jenkins 폴더 구조)
- OneNote › 운영 › 운영인력 (2025-05)

<a id="jenkins"></a>

### Jenkins 파이프라인 구조

_GKE 위 Jenkins가 빌드 서버를 거쳐 각 서버에 배포하는 구조, 파이프라인별 단계와 파라미터, 실패 때 다시 돌리는 법입니다._

**이럴 때 봅니다**　배포 실패를 분석할 때, 서버가 바뀌어 Jenkins 설정을 고칠 때

Jenkins는 GCP의 GKE 위에서 돌고, 파이프라인은 Kubernetes pod(gcp-docker 컨테이너)에서 sshagent로 빌드 서버에 접속한 뒤 빌드 서버가 대상 서버에 scp·ssh로 배포합니다. 공용 라이브러리는 PipelineUtils@develop입니다.

| 빌드 서버 | 사양 | 맡는 배포 |
| --- | --- | --- |
| AW용 | RHEL 8.10, Java 1.8, Node 16.18 | activeworkspace (PRD·STG) |
| TC용 (AW 6.3.11 계열) | RHEL 7.8, Java 1.8, Node 16.17 | teamcenter, restapi, interface(6개 모듈), teamcenter_admin (PRD·STG) |

| 파이프라인 | 단계 |
| --- | --- |
| Teamcenter | Checkout → Build Variable Setting → Copy to Build Server & Deploy Server → [병렬] Build & Packing(빌드 서버) \| Prepare Deploy(서비스 중지·백업) → Wait for DC polling → Deploy Teamcenter → [병렬] Deploy index & dispatch → Start services → DevSecOps DAST/SAST → Notify |
| Active Workspace | Build Variable Setting → AW Build → AW Deploy → DevSecOps → Notify |
| REST | Build Variable Setting → Rest API Build(gradlew + SonarQube Quality Gate) → Rest API Deploy → DevSecOps → Notify |
| Interface | Checkout → Build Variable → I/F Build(SonarQube) → I/F Deploy → Clean |
| Admin script | 선택한 관리 데이터만 import (아래 파라미터) |
| Reindex | 재인덱싱 전용 (property_reindex.xml) |

- TC 파라미터: TENANT, DISP_BLD_SERVER, SEL_DEPLOY_MODE(N/A·Expansion·Reduction), PARAM_SW_VERSION(기본 2), PARAM_ONLY_ITK_BUILD, PARAM_Start_Services, PARAM_SAST_DAST.
- Admin 파라미터: ACL, ACL_ONBOARDING(ACL과 함께 체크 금지), PREFERENCE, STYLESHEET, WORKFLOW, SAVEDQUERY, REPORT, DATASET, REVRULE, RELBROWSER, UICONFIG, WSCONFIG(타일), PARAM_Start_Services, PARAM_SINCE_DAYS(워크플로·저장 쿼리 변경분 추출 일수, 비우면 전체).
- 브랜치 이름으로 테넌트·환경을 정합니다(master_* = PRD, stg_* = STG, feature = DEV). 못 정하면 TENANT=UNKNOWN 오류.
- 저장소 구조: deploy_on/{prep/<테넌트>, scripts/{crontab,deploy,environment,services}}, Jenkinsfile, Ant XML(build, deploy_prep, deploy_tc, deploy_index, deploy_dispatch, deploy_post_tc, deploy_start_services, deploy_admin, deploy_reindex, deploy_copy).
- Build Variable Setting: Jenkins Credentials에서 환경별 호스트·계정을 꺼내 property.xml의 VAR_* 자리를 sed로 바꿉니다. 테넌트별 Credential 값은 고객 SI사 문서에 있습니다.

1. **실패한 단계부터 다시 (Replay)**
   실패한 빌드에서 Replay를 열고, 앞 단계(Build & Packing, Wait for DC polling, Prepare Deploy, Deploy Teamcenter)의 본문을 echo "Skip"으로 바꿔 건너뛴 뒤 실행합니다. 예: 인덱스·디스패처 배포만 다시(Deploy index 제한 시간 180분).
2. **새 서버·OS 재설치 후 SSH**
   Linux 서버(ENT·RES·웹·TCR·IDX·Solr)는 서버 → 빌드 서버, 빌드 서버 → 서버 양방향 ssh-copy-id. Windows DIS는 ssh-keygen으로 만든 id_rsa.pub를 빌드 서버 authorized_keys 끝에 추가. AW 빌드는 Gateway(3000)가 필요하니 빌드 서버에서 curl -v http://<웹 서버>:3000으로 200을 확인합니다.
3. **서버가 바뀌면**
   Jenkins › 프로젝트 폴더 › Credentials의 서버 정보를 갱신합니다(서버 축소 때 수행).

> ⚠️ **주의** Jenkins 설정 가이드(고객 SI 형상 담당 작성, 슬라이드 약 33장)는 이미지라 목차만 확인했습니다. 위 내용은 Configuration 섹션의 Jenkinsfile·Ant XML 텍스트를 근거로 했습니다.

#### Job에서 실제 실행 XML까지 따라가기

**원문 기록**　TC 예제는 Jenkinsfile 다음에 property.xml과 build.xml을 거쳐 준비·제품·색인·Dispatcher·후처리 XML로 나뉜다. 같은 빌드 번호라도 작업 공간과 실행 대상이 다를 수 있다.

**점검 순서**

1. **입력값 해석**
   콘솔 첫 부분에서 체크아웃한 리비전, 에이전트와 선택한 환경을 찾는다. property.xml에서 경로가 어떻게 결정되는지 보고 최종 Ant 타깃과 맞춘다.
2. **실행 파일 추적**
   deploy_prep.xml 다음에 deploy_tc.xml이 실행됐는지, deploy_index.xml·deploy_dispatcher.xml·deploy_post_tc.xml 중 실제 선택된 분기가 무엇인지 확인한다.
3. **다른 산출물**
   AW는 build_aw.xml과 deploy_aw.xml, Admin은 deploy_admin.xml과 property_admin.xml을 본다. 실행 로그와 실제 배포 시각이 불일치하면 전송 대상부터 확인한다.

**OneNote 변환 PDF**

- Configuration 합본 · 134–204, 205–245, 262–275쪽
- 운영 합본 · 370–397쪽

**출처**

- OneNote › Configuration › 2. Jenkins Configuration, 2.2 jenkinsfile(TC), 2.3 AW, 2.4 Restful, 2.5 interface, 2.6 Admin script
- OneNote › 운영 › 2개 배포서버 관련 정리 (2026-03)
- OneNote › 배포 › replay, 배포를 위한 ssh 설정
- OneNote › 설치 및 서버축소 › 5-1.4 jenkins

<a id="deploy-internals"></a>

### 배포가 서버에서 하는 일

_Jenkins 배포가 각 서버에서 실제로 실행하는 명령 순서입니다. Jenkins가 멈췄을 때 수동으로 이어 가는 기준이기도 합니다._

**이럴 때 봅니다**　배포 실패 지점을 찾을 때, 수동 배포가 필요할 때

1. **1. 웹 Tomcat 중지, 스크립트 배포**
   웹 서버 tomcat을 내리고, 빌드 서버 deploy_on/scripts를 각 서버 /teamcenter/Jenkins로 rsync(Windows DIS는 D:\Jenkins로 scp)합니다.
2. **2. 서비스 중지**
   tomcat-rest, tcweb → IDX 2.stop_svc_idx.sh, Solr 2.stop_svc_solr.sh → DIS runDispatcherClient_non.bat -stop → ENT·RES·TCR 2.stop_svc_*.sh.
3. **3. 백업**
   /teamcenter/Backup/0에 tcdata.tar, TC14.tar(bin·install), volume.tar.
4. **4. 템플릿 패키지 올리기**
   빌드 서버 repo4TEM/Env_<환경>_<계열사>/의 a2sp_lnx64_<버전>과 계열사 템플릿을 /teamcenter/installMedia로 scp하고, artifacts/*_rtserver.zip을 $TC_ROOT에 풉니다(ENT·RES·TCR).
5. **5. TEM 업데이트 (ENT)**

   ```
   $TC_ROOT/install/tem.sh -update -full -templates=a2sp,<계열사 템플릿> -path=<패키지 경로> -pf=$TC_ROOT/security/config1_infodba.pwf
   ```
6. **6. 모델 동기화와 캐시**
   model.xml·model_lang.xml을 빌드 서버와 rsync → ENT1에서만 bmide_generate_client_cache.sh, install -regen_schema_file, install -gen_xmit_file, generate_metadata_cache -force(RES·TCR도 metadata cache).
7. **7. 검색 스키마**
   ENT의 $TC_DATA/ftsi/solr_schema_files → 빌드 서버 → Solr 서버로 rsync → TcSchemaToSolrSchemaTransform_SolrCloud.sh → Solr 3대 재기동 → (필요 시) 인덱서 objdata:clear·index. DIS는 tc_menu\regen_schema.bat.
8. **8. 서비스 기동**
   “서비스 기동·종료 순서”의 공식 순서(ENT·RES·TCR → 웹 → 30초 → IDX → DIS).

| 컴포넌트 | 배포 흐름 |
| --- | --- |
| Active Workspace | 빌드 서버에서 $TC_ROOT/aws2/stage를 받아 커스텀 모듈을 붙이고 빌드 → 웹 서버의 stage/out을 비우고 결과를 올림 → npm run refresh → npm run publish |
| REST | gradlew clean → SonarQube → Quality Gate 확인 → 빌드 → REST 서버에서 rest.war를 /teamcenter/Backup/rest에 백업 → tomcat-rest 중지 → webapps/rest·rest.war 삭제 → 새 war 복사 → 기동. SSO 로그아웃 페이지(logoutpage)도 함께 복사 |
| Interface | gradlew + SonarQube → /teamcenter/scheduler/<모듈>에 배포 |

| Admin 데이터 (Environment 폴더) | 반영 유틸리티 |
| --- | --- |
| 00.ACL (공통 + 계열사별) | am_install_tree -operation=import -mode=replace_all |
| 01.Preferences (사이트·그룹·사용자, 계열사별) | preferences_manager -mode=import -action=OVERRIDE(일부 MERGE) |
| 02.Stylesheet (모듈별) | install_xml_stylesheet_datasets -replace |
| 03.Workflow | plmxml_import -transfermode=workflow_template_overwrite |
| 04.SavedQueries | plmxml_import -import_mode=overwrite |
| 08.PLMXML (리포트) | import_export_reports -import -overwrite |
| 10.Dataset | import_file |
| 12.Revision Rule | plmxml_import |
| 20.AW_UI_Config | import_uiconfig |
| 21.AW_WS_Config (워크스페이스·타일) | import_wsconfig, aws2_install_tilecollections |
| 22.RelationBrowser | import_file |

> 💡 **팁** Admin 데이터는 Environment(공통)와 Environment_on(온보딩·계열사) 두 벌로 관리합니다. ACL은 계열사마다 권한 요구가 달라(동일 그룹 읽기·쓰기 vs 전체 읽기) 테넌트별 폴더로 나눴습니다.

> ⚠️ **주의** generate_client_cache는 ENT1에서만 합니다. 결과가 데이터셋으로 올라가 다른 서버와 공유되기 때문입니다. 병렬로 돌리던 client cache와 metadata cache를 순차 실행으로 바꿨습니다(2023-12).

#### Admin 데이터 11종의 반영 결과 확인

**원문 기록**　원문은 ACL, Preference, Stylesheet, Workflow, Saved Query, Report, Dataset, Revision Rule, Relation Browser, UIConfig, WSConfig를 구분한다. 파일을 복사해도 기존 객체를 갱신하는 방식은 유형마다 다르다.

**점검 순서**

1. **권한·환경**
   ACL은 대표 역할별 허용과 거절을 모두 확인한다. Preference는 사이트·그룹·사용자 범위에서 실제 적용되는 값을 대조한다.
2. **정의와 실행**
   Workflow는 신규 프로세스의 첫 작업, Saved Query는 검색 조건과 결과 건수, Revision Rule은 같은 구조에서 선택된 개정으로 검증한다. 기존 프로세스와 신규 실행을 구분한다.
3. **화면·파일**
   Stylesheet와 UIConfig·WSConfig는 대상 유형과 역할별 화면을 확인한다. Report와 Dataset은 내용이 열리는지, Relation Browser는 연결 방향이 맞는지 확인하고 이전 정의를 보전한다.

**OneNote 변환 PDF**

- 배포 합본 · 41–59쪽
- Configuration 합본 · 245–275쪽

**출처**

- OneNote › 배포 › 2.1.1 Teamcenter, 2.1.2 Activeworkspace, 2.1.3 Restful, 2.1.5 Admin script (ACL~WSConfig), 배포 상세 프로세스(수동)
- OneNote › Configuration › deploy_prep·deploy_tc·deploy_index·deploy_post_tc·build_aw·deploy_aw·deploy_admin
- OneNote › 운영 › TC 배포중 generate_client_cache 작업, ACL Tenant 분리 방법

<a id="deploy-errors"></a>

### 배포 오류 모음

_Jenkins 배포에서 실제로 났던 오류와 원인, 조치입니다._

**이럴 때 봅니다**　Jenkins 배포가 BUILD FAILED로 끝났을 때

| 증상 | 원인 | 조치 |
| --- | --- | --- |
| tem.sh “The password could not be validated. Returned: 126” | /teamcenter/TC14/bin 실행 파일이 실행되지 않음(RHEL 8.9 glibc 문제) | OOTB 실행 파일 복사와 TcIdSortPath 적용(“Pool Manager·tcserver” 참고) |
| 같은 메시지 “Returned: 1”, list_users도 Error 515240 | SSO 서버면 apacheds·tomcatsso가 꺼져 있음. 아니면 infodba를 오래 로그인하지 않아 잠김 | apacheds·tomcatsso 기동 / infodba 마지막 로그인 시간 초기화 |
| “Too many authentication failures” (빌드 서버 → 대상 서버 scp) | 대상 서버 infodba 비밀번호가 Credentials와 다름 | 비밀번호를 맞추고 Jenkins Credentials 갱신 |
| “Configuration config1 is in a failed state” | 이전 TEM 작업이 오류 상태로 남음 | tem.sh를 화면으로 띄워 마지막 작업을 다시 하거나 Configuration을 이전으로 되돌린 뒤 배포 |
| client cache 생성 후 “Remote command failed exit status 127” | 해결 기록 없음(캡처만 남음) | 해당 단계 로그 확인 후 Replay |
| 운영 TC 배포 실패 (2023) | Pool Manager 프로세스가 남아 있음 | tecs·ServerManager·tcserver를 모두 kill한 뒤 재배포 |
| 인터페이스 빌드 SonarQube 실패 (Invalid character) | 소스 인코딩 등 코드 문제 | 해당 모듈 담당 개발자에게 수정 요청 후 재배포 |
| awbuild “No gateway available … 401” | 서버 복사·업그레이드 후 Publish ID가 달라짐 | repo 폴더의 publish.json을 지우고 다시 배포 |
| AW 빌드 실패 | 빌드 서버에서 Gateway 3000에 접속 안 됨 | 빌드 서버에서 curl로 3000 확인, 방화벽·SSH 설정 |

> 💡 **팁** 참고: AW 6.3.6 Gateway 라우팅 — /tc·/micro는 웹 티어 8080으로, /sd·/darsi·/tcgql·/publish(filerepo)는 ENT 9090으로 갑니다.

#### 실패한 배포를 그대로 Replay하기 전

**원문 기록**　AW 빌드의 401, 원격 전송 인증 실패, TEM의 Configuration config1 is in a failed state는 각각 다른 단계의 실패다. 마지막 메시지보다 처음 실패한 도구를 찾아야 한다.

**점검 순서**

1. **빌드·전송**
   401이 패키지 조회 중인지 실제 배포 중인지 구분한다. 산출물 생성 시각과 대상 서버의 파일 도착 여부를 대조하고 승인된 연결 설정의 유효 기간을 확인한다.
2. **TEM 상태**
   실패 상태가 남아 있으면 기존 설치 세션과 마지막 성공 작업, TEM 로그를 보전한다. 진행 중인 구성 작업 위에 두 번째 작업을 시작하지 않는다.
3. **재개 판단**
   이미 반영한 Admin 항목과 저장소 변경이 있는지 확인한다. 승인된 복구 순서에 따라 중단한 단계부터 재개할 수 있을 때만 다시 실행한다.

**OneNote 변환 PDF**

- 에러_장애 합본 · 87–97쪽
- 운영 합본 · 372–375, 397–398쪽
- 배포 합본 · 31–41쪽

**출처**

- OneNote › 운영 › The password could not be validated 에러, Too many authentication failures 에러 (2025-05)
- OneNote › 에러_장애 › 1.10 배포에러, Sonarqube 관련 에러, awbuild 401 Unauthorized

## 04 서버별 구성

<a id="pool"></a>

### Pool Manager·tcserver

_Pool Manager 설정값, 재기동 절차, tcserver가 안 만들어질 때(RHEL 8.9 glibc 포함) 조치입니다._

**이럴 때 봅니다**　로그인이 안 되거나 느릴 때, tcserver가 생성되지 않을 때

| 설정 | 값 (기록 기준) |
| --- | --- |
| MANAGER_CLUSTER_ID | ENT TcCluster / RES TcClusterRES / TCR TcClusterTCR (클러스터를 서로 나눔). DB는 MSSQL TcClusterDB |
| PROCESS_MAX | ENT 400 / RES 300 / TCR 200 (모든 환경 같음). 2026 PRD 축소 때 tcserver 수 50% 축소 |
| PROCESS_WARM / TARGET | 30 / "0700 300, 2000 100" 형태 |
| STATELESS 타임아웃 | 세션 타임아웃과 맞춤 (“사용자·계정·세션” 참고). EDIT·READ 28800 |
| MUX 포트 | 8087 (Assignment Service 8086) |
| mgrenv | -Xmx4096m -Xms1024m -Xss256k, JAXB jar 경로, JMX 8088 |
| jetty-mgr·jetty-mux maxThreads | ENT 800 / RES 600 / TCR 200~400 (테넌트1 PRD는 300/250으로 낮게 둔 기록) |

> ⚠️ **주의** 원본과 복제본이 같은 클러스터에 참가했는지 확인합니다. 강제 종료와 등록 정보 정리는 진행 중 작업과 타 노드 영향, 복원 절차를 확인한 후 별도 변경으로 진행합니다.

| 증상 | 원인 | 조치 |
| --- | --- | --- |
| “TcServer did not enter ready state”, ColdServers, 인덱서 쪽 “No warm servers available” | RHEL 8.9 이후 glibc 문제로 TC 실행 파일이 안 돎 (매일 재기동되는 DEV·STG에서 자주) | list_users·clearlocks가 “Exec format error”나 문법 오류를 내면 이 경우. 아래 TcIdSortPath 조치 |
| 프로세스는 다 내려갔는데 “Server pool PoolA is already running” | 클러스터 DB(mgr.tmp)에 기록이 남음 | 다른 노드와 복제 VM의 실제 참가 상태를 먼저 확인. 등록 정보 정리가 필요한 경우 승인된 절차로 복구 |
| clearlocks “error exception #65”, syslog ODBC 9002 | DB 트랜잭션 로그가 가득(LOG_BACKUP), SQL 데이터 디스크 부족 | 고객 DB 담당에 로그 백업·디스크 확보 요청 |
| 다른 호스트의 tcserver가 Pool에 섞임, 로그인 오류 | 복제 VM의 ENT가 운영 클러스터에 붙음 | 복제 서버의 pool_manager를 모두 내리고 원래 서버 pool_manager 재기동 |
| Login failed (70108), tcserver not listening | 라이선스 문제일 가능성이 높음 | 라이선스 서버·lmstat 확인 |
| awLogin 때 tcserver 8087 Connection refused | Pool Manager 비정상 | pool_manager 재기동 |
| tcserver “Failed to handle error condition correctly” 후 재생성 | tcserver 개별 오류 (Pool이 자동 보충) | 반복되면 syslog 분석 |

**TcIdSortPath (OOTB 실행 파일 복원 + glibc 패치)**

```
# 1) OOTB 실행 파일 덮어쓰기
cp /teamcenter/TC14/TcIdSortPath/ootb_bin/* /teamcenter/TC14/bin/
# 2) 패치 적용 (TC_BIN 지정 후 list.txt의 실행 파일에 tcPatchExecutable)
cd /teamcenter/TC14/TcIdSortPath && ./run.sh
# 3) 확인
export TC_ROOT=/teamcenter/TC14; export TC_DATA=/teamcenter/data/tcdata; . $TC_DATA/tc_profilevars
clearlocks -verbose
```

> ⚠️ **주의** TcIdSortPath는 신규 설치·패치·업그레이드 뒤에 다시 적용해야 합니다. 예전엔 Pool Manager를 켤 때마다 적용했지만 지금은 하지 않습니다. 로그인·Admin 유틸리티가 느려져도 이 패치를 의심하세요. tc_mail_smtp가 segmentation fault를 낼 때도 같은 방식(tcPatchExecutable)으로 고칩니다.

#### 프로세스가 떠 있는데 새 세션을 못 받는 경우

**원문 기록**　기록에는 프로세스가 사라졌는데 Pool이 실행 중으로 보이는 경우와 Server Manager가 뜬 뒤에도 No warm servers available, Total: 0이 찍힌 경우가 따로 있다.

**점검 순서**

1. **먼저 구분**
   mgr.output의 시작 시각, ServerManager.log의 첫 거절과 Console의 가용 수를 맞춘다. 실제 프로세스가 없다면 복제 VM이 동일한 MANAGER_CLUSTER_ID와 클러스터 DB에 참가했는지도 확인한다.
2. **실행 파일과 의존성**
   자식 프로세스가 생성 직후 사라지면 tcserver syslog, OS 교체 뒤의 glibc·TcIdSortPath, 라이선스와 DB 접속을 확인한다. 70108처럼 로그인 단계에서 난 오류는 서버 생성 실패와 분리한다.
3. **회복 판정**
   가용 수가 회복된 뒤 새 세션이 배정되고 반납되는 것을 확인한다. 클러스터 등록 정리는 살아 있는 다른 노드와 진행 중인 작업을 확인한 뒤 별도 작업으로 승인받는다.

조회 예시입니다. 변수와 경로는 실제 환경에 맞추고 출력의 내부 정보는 보호하세요.

**재시작 전 조회 · 서비스명은 대상 서버 기준**

```
systemctl show pool_manager -p ActiveState -p SubState -p MainPID
ps -eo pid,ppid,etime,comm | grep -Ei 'tecs|ServerManager|tcserver'
journalctl -u pool_manager -b -n 80 --no-pager
```

**OneNote 변환 PDF**

- 운영 합본 · 31–41, 219–225쪽
- 에러_장애 합본 · 4–13쪽
- Configuration 합본 · 61–67쪽

**출처**

- OneNote › Configuration › 1.3 Enterprise Server, 서버별 config 파일
- OneNote › 문서백업 › Scale Up/Down - TC Configuration
- OneNote › 운영 › tcserver 가 생성이 안되는경우, /teamcenter/TC14/bin 파일들 실행 안되는 경우, TcIdSortPath 관련 (2025-04)
- OneNote › 에러_장애 › 1.1 Pool Manager 관련, segmentation fault
- OneNote › 자주쓰는 기능

<a id="web"></a>

### 웹 티어·Tomcat

_Tomcat 4개 인스턴스의 역할과 설정, war 재생성, Tomcat 보안 버전 교체 절차, 자주 나는 오류입니다._

**이럴 때 봅니다**　AW·REST·TcRA 화면이 안 뜰 때, 설정 변경·Tomcat 교체 작업 때

| 인스턴스 | 올라가는 것 | 서비스 | 포트 |
| --- | --- | --- | --- |
| apache-tomcat-tc | 웹 티어 tc, 디스패처용 tcsoa | tomcat | 8080 |
| apache-tomcat-sso | TcLoginService, TcIdentityService | tomcatsso | 6080 |
| apache-tomcat-tcr | TcRA | tcra (systemd, CPU affinity·LimitNOFILE 65536·Restart=always) | 7080 |
| apache-tomcat-rest | REST, logoutpage, ROOT 오류 페이지 | tomcat-rest | 9080 (축소 후 RES. 축소 전 RWEB 8080) |

| 설정 | 값 |
| --- | --- |
| setenv.sh 힙 | 웹 -Xmx12288m -Xms8192m, REST 6144m, TcRA 12G/6G(2025-07 조정 후) |
| setenv.sh 기타 | JMX 8089(LDAP 로그인), Scouter agent, prometheus exporter 8081, CATALINA_PID(shutdown -force용), REST는 -Dspring.profiles.active=<테넌트-환경>, -Dteamcenter.soa.disable.cm=true |
| server.xml | Connector 8080 connectionTimeout 20000, maxThreads 700(웹)·500(REST), maxPostSize -1, enableLookups false, server="TEXT"(서버 정보 숨김), AccessLogValve. 세션 클러스터는 마이크로서비스 때문에 웹에만(uniqueId 끝자리 1번 서버=2, 2번 서버=1) |
| OS | /etc/security/limits.conf infodba nofile 165535, nproc 16384. sysctl net.ipv4.tcp_keepalive_time=300 |
| webapp.dat (tcweb/staging1) | SESSION_TIMEOUT(분), SECURE_COOKIE(Y면 http 접속 불가 → N), DISTRIBUTABLE(클러스터), DISK_LOCATIONS(웹 티어·마이크로서비스 프레임워크 이미지), BUILD_WAR |
| context_params.dat | Server Manager URI, MICROSERVICE_ADDRESS(ENT 9090), SSO 설정, Inactivity_Timeout, TcLocale ko_KR |

**war 다시 만들기**

```
cd /teamcenter/TC14/tcweb
./warPackager -d staging1        # tc.war
# 로컬 http://127.0.0.1:8080/tc 로그인이 안 되면 webapp.dat의 SECURE_COOKIE를 N으로 바꾸고 다시 생성
```

1. **Tomcat 보안 버전 교체 (예: 9.0.88 → 9.0.99, 2025-11)**
   installMedia의 새 Tomcat을 /teamcenter에 4벌(-tc, -sso, -tcr, -rest) 풉니다.
2. **파일 옮기기**
   ldap.config, bin/setenv.sh, conf/server.xml, conf/web.xml, webapps/tc·tc.war·tcsoa·tcsoa.war, ROOT/error-404.html·error-500.html·index.jsp, TcRA는 WEB-INF/lib/*.jar와 userJSPs.
3. **이름 바꿔치기**
   서비스를 멈추고 기존 폴더를 apache-tomcat-9.0.88-*로, 새 폴더를 apache-tomcat-tc 등 원래 이름으로 바꿉니다. 경로가 그대로라 systemd·init 스크립트는 고칠 필요가 없습니다.

- 디스패처 전용 SOA 컨텍스트(tcsoa, 세션 240분): 공용 /tc는 세션 30분이라 FMEA 워크플로 비동기 처리가 끊겨 따로 만들었습니다. insweb으로 새 웹 응용 프로그램을 추가해 만들고, RAC Organization › 사이트 SOA URL을 이 주소로 둡니다.
- 모의해킹 대응으로 REST Tomcat ROOT에 404·500 오류 페이지를 두고 web.xml error-page로 매핑했습니다.
- catalina.out은 매일 rotate합니다(“서비스 스크립트와 crontab”).

| 증상 | 조치 |
| --- | --- |
| 기동 때 “이미 실행 중인 PID”, TcRA는 조용히 멈춤 | pid 파일 삭제 후 재기동. setenv.sh에 CATALINA_PID를 명시 |
| 파일 업로드 무반응, “tcserver did not respond”(JetiServerNoResponse) | tomcat 재기동 |
| Acceptor 소켓 accept 실패 | limits.conf nofile 상향 |
| “쓰레드를 시작시킨 것처럼 보이지만…” 경고 후 이상 | tomcat 재기동 |
| Tomcat은 떠 있는데 “서버 접근자 호출에 실패했습니다” | 원본에 해결 기록 없음(미해결) |
| Windows Tomcat “One or more listeners failed to start” | Apache Tomcat 서비스의 로그온 계정을 관리자 계정으로 |

#### 한쪽 Tomcat 교체 뒤 AW만 실패하는 경우

**원문 기록**　신규 Tomcat으로 이관할 파일에 setenv.sh, ldap.config, server.xml과 web.xml이 보인다. 재빌드와 데이터 덮어쓰기를 시도한 AW 로그인 사례에는 기존 환경 초기화 파일이 바뀐 기록도 있다.

**점검 순서**

1. **인스턴스 선택**
   요청을 처리한 Tomcat의 PID와 시작 시각, CATALINA_BASE와 배포 컨텍스트를 찾는다. 오래된 PID 파일이 있더라도 같은 번호의 실제 프로세스가 무엇인지 확인한다.
2. **파일별 대조**
   기동 JVM과 메모리는 setenv.sh, Connector는 server.xml, 웹 세션은 배포된 애플리케이션의 web.xml과 webapp.dat에서 확인한다. 교체 대상에 기존 디렉터리를 통째로 덮지 않는다.
3. **경로별 검증**
   정적 AW, 인증 복귀, 객체를 여는 첫 SOA 호출과 REST를 나눠 시험한다. 특정 노드에서만 실패하면 같은 요청의 상태 코드와 해당 노드 설정 차이를 함께 보전한다.

**OneNote 변환 PDF**

- 운영 합본 · 147–154, 283–290쪽
- 에러_장애 합본 · 15–21, 64–75쪽
- Configuration 합본 · 68–79, 94–96쪽

**출처**

- OneNote › Configuration › EWEB·RWEB·TCR 서버, 1.2 Web Server
- OneNote › 업그레이드,패치 › 4.5.2 EWEB(RWEB) 튜닝값
- OneNote › 운영 › war 파일 만들기, 127.0.0.1:8080/tc 로그인 안 되는 경우, Tomcat 버전 변경 시 옮겨야 하는 파일들 (2025-11)
- OneNote › Configuration › 1.5 Dispatcher (tcsoa)
- OneNote › 설치 및 서버축소 › 7.9 Tomcat Error 페이지
- OneNote › 에러_장애 › 1.2 Tomcat 관련

<a id="microservice"></a>

### Microservice·Docker

_AW를 받치는 마이크로서비스 11개, Docker Swarm·Stack 명령, 이미지 레지스트리, Gateway 설정 변경과 오류 조치입니다._

**이럴 때 봅니다**　AW 로그인·화면 오류, 마이크로서비스 패치, Gateway 설정 변경 때

흐름: 브라우저 → Gateway(3000, Node) → 웹 티어 tc.war(8080) → JWT 인증 → Service Dispatcher(9090) → Service Registry(Eureka 8787) → filerepo·tcgql·darsi. 각 서비스는 임의 포트로 Eureka에 등록돼 부하 분산과 장애 전환을 합니다. ENT가 Swarm Manager이고 스택 이름은 tc입니다.

| 서비스 | 역할 |
| --- | --- |
| tc_gateway | AW Gateway. 웹 요청을 마이크로서비스로 넘김 (config.json에 tcgql·darsi 연결, SSO 설정) |
| tc_commandprediction | AW Assistant 명령 예측. 별도 DB(PredictiveDB) 필요 |
| tc_darsi | 선언적 UI 구성 관리 (Declarative Artifact Service) |
| tc_eureka | 서비스 레지스트리 |
| tc_filerepo | 웹 클라이언트 파일 임시 저장 (FMS 보완) |
| tc_microserviceparameterstore | 로그 레벨 등 공통 설정 |
| tc_req_compare / export / import_service | Requirements Manager 비교·내보내기·가져오기 (export는 나눔 폰트 마운트 필요) |
| tc_service_dispatcher | Eureka를 보고 요청을 라우팅 (9090) |
| tc_tcgql | Teamcenter GraphQL |

이미지 교체와 Gateway config.json 변경을 구분합니다. 서비스가 참조한 config 버전과 Stack 선언, 현재 실행된 이미지 식별자를 먼저 기록합니다. 배포 시 목표 복제 수와 이전 버전으로의 복귀 가능성을 확인합니다.

- 레지스트리: STG·PRD는 GCP Artifact Registry(예전 GCR에서 전환), DEV는 ENT의 내부 registry(5000). 2026-12에 새 서비스 계정으로 바꾸고 3개 테넌트 STG에서 Push/Pull 검증을 마쳤습니다. PRD는 2026-12-21 주에 적용 예정입니다.
- 내부 registry 인증서 만료 확인: openssl x509 -dates -in /etc/docker/certs.d/<호스트>:5000/ca.crt (10년짜리로 발급).
- 업그레이드 뒤에는 yml의 extra_hosts에 모든 서버·로드밸런서 호스트가 들어 있는지 확인합니다(컨테이너가 호스트명을 해석).

1. **이미지 패치 (예: Gateway 1.7.6 → 1.7.9, darsi·tcgql 버전 업)**
   tar를 올려 docker load → 레지스트리 이름으로 tag → push → yml 백업 후 이미지 버전 수정 → docker stack rm tc → stack deploy. 두 번째 ENT는 docker pull 후 같은 방식으로 배포합니다.

   ```
   docker load -i $TC_ROOT/microservices/<서비스>-<버전>/<서비스>-<버전>.tar
   docker tag siemens/teamcenter/<서비스>:<버전> <레지스트리>/<서비스>:<버전>
   docker push <레지스트리>/<서비스>:<버전>
   ```
2. **push 중 인증서 오류 (내부 registry)**
   docker_registry/certs 백업 → openssl로 domain.crt 재발급(3650일) → /etc/docker/certs.d/<호스트>:5000/ca.crt 복사 → docker service update --force tcregistry_registry → curl --cacert … /v2/_catalog로 확인.

| Gateway config.json 변경 | 값 |
| --- | --- |
| 자동 로그아웃 (AW 6.2부터 탭을 모두 닫으면 로그아웃) | timeout.autoLogout "36000s" (지우거나 0s면 기본 30초) |
| 업로드 한도 | maxUploadFileSizeLimit 536870912 (500MB) |
| SSO | sso 블록(tcSSOAppID, tcSSOURL, tcSSOLogoutURL). SSO 해제 때 비움 |

| 증상 | 조치 |
| --- | --- |
| 서버는 떴는데 Docker가 안 떠 서비스가 없음 | sudo systemctl start docker, 원인은 sudo journalctl -u docker |
| Swarm 구성 불일치 | 관리 노드 정족수와 참가 상태, 서비스 정의와 복구 가능 사본을 확인한다. 클러스터 재구성은 별도 복구 계획으로 진행한다. |
| darsi·tcgql 컨테이너가 안 뜸 | 상위 마이크로서비스 이미지로 버전 업(2023-12 사례) |
| SSO 무한 로그인 | Gateway 패치(1.7.6 → 1.7.9, 2023-09 사례) |
| commandprediction 설치 때 “server principal PredictiveDB is not able to access database” | PredictiveDB 테이블·인덱스 수동 생성, 계정에 db_owner. 두 번째 ENT는 이미지 pull, yml·secrets 복사 후 배포 |

#### Gateway 오류를 컨테이너까지 추적하기

**원문 기록**　자료는 이미지 등록·태그·전송, Stack 배포와 개별 서비스 갱신을 나눈다. SSO 화면이 멈춘 사례에서는 Gateway 로그와 배포 YAML의 도메인 정의가 연결됐다.

**점검 순서**

1. **노드부터**
   엔진 응답, Swarm 참가 상태, 해당 서비스의 목표 복제 수와 실제 실행 수를 비교한다. 작업이 반복 교체되면 최근 종료한 태스크의 오류와 시간도 남긴다.
2. **이미지와 설정**
   서비스에 지정한 태그와 배포 시점의 digest, 실제 실행 노드와 레지스트리 접근을 확인한다. 다른 노드에서도 이미지를 내려받을 수 있는지와 공통 설정 마운트를 대조한다.
3. **기능 판정**
   Gateway 첫 요청에서 실패하는지, 인증 후 호출한 특정 서비스만 실패하는지 구분한다. 의존 서비스의 등록 상태와 해당 요청 로그를 확인하고 변경한 서비스의 이전 이미지와 설정을 보전한다.

조회 예시입니다. 변수와 경로는 실제 환경에 맞추고 출력의 내부 정보는 보호하세요.

**Swarm 관리 노드에서 서비스와 실패 태스크 확인**

```
docker node ls
docker stack ls
docker service ls
docker service ps "$SERVICE" --no-trunc
docker service inspect "$SERVICE" --format '{{.Spec.TaskTemplate.ContainerSpec.Image}}'
```

**OneNote 변환 PDF**

- 운영 합본 · 90–119, 130–146, 214–218쪽
- 에러_장애 합본 · 55–58, 109–111쪽

**출처**

- OneNote › 운영 › 7. Docker 관련 (microservice 서비스 설명, stack의 특정 image만 재설치, 특정 서비스만 중지·재시작, GCP 신규계정 테스트 2026-12, GCR, Docker 관련 서비스 설치)
- OneNote › 아키텍처 › Microservice Framework
- OneNote › 운영 › SSO 무한로그인 패치, darsi·tcgql 버전업데이트, gateway 자동 로그아웃, 업로드 용량
- OneNote › 에러_장애 › 1.4 Docker 관련
- OneNote › 업그레이드,패치 › 4.5.1 ENT (extra_hosts)

<a id="fms"></a>

### FMS·볼륨

_FSC 구성(마스터·로드밸런서·임시 볼륨), 볼륨 정보 확인, Bootstrap URL 변경과 파일 장애 조치입니다._

**이럴 때 봅니다**　파일 업로드·조회가 안 될 때, 서버·볼륨 정보가 바뀌었을 때

| 구성 | 내용 |
| --- | --- |
| VOL 1·2 | FSC 마스터(ismaster=true), 로드밸런서(4544) 뒤에 묶임. 볼륨 store1: default, test01, qms01, pms01, fmea01 (/teamcenter/data/volume/<볼륨>) |
| ENT·RES | FSC 마스터 아님(ismaster=false) + 임시 볼륨 /teamcenter/transientVolume |
| clientmap | 로드밸런서 우선순위 0, VOL FSC 1 |
| Preference | Fms_BootStrap_Urls = FSC 로드밸런서 주소 |
| 티켓 | Ticket_Expiration_Interval 28800, Multisite 259200 |

**볼륨 ID·FSC 정보 보기**

```
# ENT 또는 RES에서 환경을 불러온 뒤
backup_xmlinfo -u=infodba -p=<암호>
# backup.xml: enterpriseId, bootstrap fscUrl, Default_Transient_Volume_Id, volumeName·volumeUid·nodeName·unixPath
```

1. **Bootstrap URL 바꾸기**
   preferences_manager로 SITE 범위를 export해 백업 → 새 값을 담은 xml 작성(File Caching / Fms_Bootstrap_Urls) → import -action=OVERRIDE → 다시 export해 확인. DB 복제(운영 → DR·STG) 직후에는 SQL로 PFND0PREFERENCEVALUE·PFND0STRINGVALUES를 직접 고치기도 합니다.

   ```
   preferences_manager -u=infodba -p=<암호> -g=dba -mode=export -scope=SITE -out_file=./export.xml
   preferences_manager -u=infodba -p=<암호> -g=dba -mode=import -action=OVERRIDE -scope=SITE -file=./up_preferences.xml
   ```

| 증상 | 조치 |
| --- | --- |
| 아이템을 눌러도 상세가 안 뜸, FMS “All routes down” | FSC 재기동 |
| 로그인 화면 “FSC proxy error -9101 Not Found” (Shared Metadata Cache 다운로드 실패) | ENT 한 곳에서 generate_metadata_cache -delete → -force |
| mapClientIPToFSCs, CURLE_COULDNT_RESOLVE_HOST | hosts 파일에 FSC 로드밸런서 등록 |
| 외부망(협력사)에서 업로드 실패 — 도메인으로 붙어도 내부 호스트로 재시도 | 클라이언트 fcc.xml에 <assignment mode="parentfsc"/> 추가 |
| Windows FSC(2606, Java 21)가 몇 분 뒤 “Unable to find assigned FSCs” | Windows IPv6 비활성화: reg add HKLM\SYSTEM\CurrentControlSet\Services\Tcpip6\Parameters /v DisabledComponents /t REG_DWORD /d 255 /f 후 재시작 |
| Dispatcher가 멈춤(Pool·Tomcat 이상 없음) | tcserver*.fscproxylog 확인 |
| 디스패처 계정이 특정 볼륨에 못 씀(msofficetopdf 실패) | dcproxy 계정에 모든 볼륨 권한 |

> 💡 **팁** 볼륨 현황 보고: VOL의 volume/<볼륨>에서 ll */* | wc -l(파일 수), du -h --max-depth=1(용량).

#### FSC 할당·라우팅·파일 쓰기를 분리하는 시험

**원문 기록**　FSC 기동 직후에는 정상이었다가 수 분 뒤 Unable to find assigned FSCs for client가 반복된 사례가 있다. All routes down과 Invalid Ticket도 각기 다른 단계의 단서다.

**점검 순서**

1. **할당**
   클라이언트가 참조한 Fms_Bootstrap_Urls와 반환된 FSC, mapClientIPToFSCs 규칙이 실제 접속망에 맞는지 확인한다. 처음 성공한 시각과 다시 실패한 시각을 적는다.
2. **경로**
   파일의 Volume ID와 해당 볼륨을 담당하는 FSC를 찾는다. 특정 볼륨만 실패하면 마운트와 접근 권한을, 전체 경로가 끊기면 마스터와 하위 FSC의 라우팅을 대조한다.
3. **표본 검증**
   기존 파일 조회와 새 파일 저장, 저장 후 다시 열기를 나눠 시험한다. 티켓 오류는 발급·사용 시점과 요청 출발 주소를 비교한다. 등록 없이 전송만 끝난 파일도 별도 표시한다.

조회 예시입니다. 변수와 경로는 실제 환경에 맞추고 출력의 내부 정보는 보호하세요.

**Linux 볼륨 서버에서 마운트와 리스너 확인**

```
findmnt -T "$VOLUME_PATH"
df -h "$VOLUME_PATH"
df -i "$VOLUME_PATH"
ss -lnt | grep ':4544 '
```

**OneNote 변환 PDF**

- 운영 합본 · 87–89, 155–156, 192, 231–237쪽
- 에러_장애 합본 · 45, 78–82쪽

**출처**

- OneNote › Configuration › VOL 서버 (FSC)
- OneNote › 운영 › Volume ID 정보 확인하는 방법, Preference update(Boot Strap), 외부에서 fsc 연결할때 에러 (2026-07), Volume 관련
- OneNote › 에러_장애 › FSC proxy error -9101, mapClientIPToFSCs, All routes down, Unable to find assigned FSCs (2026-09), 특정 계정·그룹 msofficetopdf

<a id="search"></a>

### 검색 (Solr·인덱서)

_Solr Cloud·Zookeeper·TcFTSIndexer 구성, 대상별 재인덱싱 방법, 용량 정리와 최적화, 인덱싱이 멈췄을 때 조치입니다._

**이럴 때 봅니다**　검색 결과가 빠지거나 오래된 결과가 나올 때, 인덱서 디스크가 찰 때

- IDE 3대가 Solr Cloud(collection1, 운영 코어 이름 collection1_shard1_replica_n1)와 Zookeeper 쿼럼을 이룹니다. Zookeeper가 3대 모두 떠 있어야 Solr가 동작합니다.
- 인덱서는 IDX1에서만 돌립니다. objdata는 30초, structure는 60초 주기로 sync합니다.
- AW 검색 주소는 Preference AWS_FullTextSearch_Solr_URL(Solr 로드밸런서)입니다.

| 하고 싶은 것 | 방법 |
| --- | --- |
| 특정 객체만 | SQL로 UID를 뽑아(예: PWORKSPACEOBJECT where pobject_type=…) TcFTSIndexer/bin/uids/에 txt로 두고 runTcFTSIndexer.sh -task=objdata:indexuids <폴더>. 끝나면 txt가 지워짐. 6.4만 건에 약 40분(2026-01) |
| 특정 기간 | conf/TcFtsIndexer_objdata.properties의 querytimesslicestep.startTime·endTime(yyyy-MM-dd HH:mm, endTime 비우면 현재까지) 수정 후 -task=objdata:index. 양이 많으면 분 단위로 쪼개 반복하는 스크립트, 1년 이상은 IDE 3대가 월을 나눠 병렬(runReIndexing.sh) |
| 특정 타입 전체 | Solr Admin에서 q=TC_0Y0_WorkspaceObject_0Y0_object_type:<타입>로 건수 확인 → /update에 <delete><query>…</query></delete> → 0건 확인 → 해당 타입 UID로 indexuids → AW에서 건수 확인 |
| 전부 다시 | runTcFTSIndexer.sh -shutdown → -task=objdata:clear → -task=objdata:index → runTcFTSIndexerBG.sh -service → objdata:sync -interval=30, structure:sync -interval=60 (모든 서비스가 정상일 때) |

> ⚠️ **주의** 작업 XML이 343GB까지 쌓였던 사례입니다. 진행 중 작업과 제어 XML을 확인하고 보전 범위를 정합니다. 디렉터리 정리와 Solr 최적화·코어 재로딩은 서로 다른 변경 작업입니다.

- 정리 중에도 working 폴더의 LLTCXML.xsd, TcToSolr.xslt는 지우면 안 됩니다.
- 머지된 schema.xml 확인: Solr Admin Files 메뉴, 또는 http://<IDE>:8983/solr/collection1/admin/file?file=schema.xml. 기본 스키마 파일은 ~infodba/solr_schema_files.
- 배포 때 스키마 반영은 TcSchemaToSolrSchemaTransform_SolrCloud.sh 후 Solr 재기동입니다(“배포가 서버에서 하는 일”).
- Access Manager 델타를 반영할 때는 할당되지 않은 tcserver를 내려야 합니다.

| 증상 | 원인·조치 |
| --- | --- |
| objdata sync가 “Querying for data to be synched…”에서 멈춤 | DB 인덱스 파편화 의심 → 고객 DB 담당에 SQL Agent 잡(인덱스 리빌드 등) 동작과 파편화율 확인 요청 |
| 재인덱싱이 느림 | ACCT_TABLE 인덱스 리빌드(ALTER INDEX … REBUILD WITH (ONLINE = ON)). Tc.maxConnections·baseBatchSize를 너무 높이면 ACCT_TABLE 파편화가 심해짐 |
| 인덱서가 “계정 만료”로 안 뜸 | infodba 장기 미로그인 잠김 → 마지막 로그인 시간 초기화 후 재기동 |
| “Server Manager is not ready”, “No warm servers available … FTS_Discriminator” | Pool Manager·TcIdSortPath 확인(“Pool Manager·tcserver”) |
| 서버 기동 후 인덱서가 안 보임 | 10~15분 기다린 뒤 수동 실행 |
| sync 중 Subscription_Table_Notify_User 이메일 미정의 오류 | 원본에 해결 기록 없음 |

#### 검색에서 사라진 객체를 가장 작은 범위로 복구하기

**원문 기록**　원문은 특정 UID 목록, 특정 날짜 구간과 유형 전체를 별도 작업으로 구분한다. 색인 데이터의 원천과 Solr의 조회 상태를 분리해 조사한다.

**점검 순서**

1. **개별 객체**
   직접 열리는 개정과 권한을 확인한다. 원문 예는 유형별 객체 수와 UID를 대조하고 update_id.txt를 준비했다. 같은 UID로 작업 로그와 검색 결과를 확인한다.
2. **기간 누락**
   objdata:index 설정의 querytimesslicestep.startTime과 endTime을 확인한다. 시작·종료 시각과 시간대를 기록하고 데이터가 몰린 기간을 나눌 때는 경계 양쪽 객체를 표본으로 둔다.
3. **범위 확대**
   유형 전체가 빠졌다면 병합된 schema.xml, Solr Cloud의 리더와 복제본 상태, Indexer의 실행 주체와 마지막 성공 위치를 확인한다. 작업 폴더의 제어 XML은 정리 대상에서 분리한다.

조회 예시입니다. 변수와 경로는 실제 환경에 맞추고 출력의 내부 정보는 보호하세요.

**작업 디렉터리 용량과 남은 제어 파일 조회**

```
WORK="$TC_ROOT/TcFTSIndexer/working/TcFtsIndexer_objdata"
du -sh "$WORK"
find "$WORK" -maxdepth 1 -type f -name '*.xml' -print
find "$WORK" -maxdepth 1 -type d -name 'U1*' -mtime +3 -print | head -20
```

**OneNote 변환 PDF**

- 운영 합본 · 49–65, 80–86, 227–241쪽
- 에러_장애 합본 · 59–62쪽

**출처**

- OneNote › 운영 › 3. Index 관련 (특정 Object·날짜·Type 리인덱스, 용량 정리, runTcFTSIndexer 명령), 5. Solr 관련 (schema 확인, 옵티마이즈)
- OneNote › 운영 › TcFTCIndexing objdata 인덱스 안될때 (2025-10), 4.3 Acc 테이블 리인덱싱
- OneNote › 기타 › (전임자) 인수인계 (Indexing)
- OneNote › 에러_장애 › 1.5 Indexer 관련

<a id="dispatcher"></a>

### Dispatcher

_번역기를 3대에 나눈 방식, 설정 파일, Admin Script, 수동 Active-Standby 전환, 변환 실패 조치입니다._

**이럴 때 봅니다**　PDF 변환·워크플로 비동기 처리가 안 될 때, DIS 서버를 바꿀 때

| 서버 | 번역기 (2023 구성표) | PRD 축소 후 (2026) | MaximumTasks |
| --- | --- | --- | --- |
| DIS1 | Scheduler·Module·Client + reqmgmtwordtohtml, reqmgmthtmltoword, reqmgmtcomparecontents, structuretransformstep, tozipfile | — | 20 |
| DIS2 | msofficetopdf, rendermgttranslator | rendermgttranslator, reqmgmtwordtohtml, msofficetopdf, reqmgmtcomparecontents, reqmgmthtmltoword | 20 |
| DIS3 | asyncservice, escalationmgmt, reqmgmtperformoperation | 같음 | 80 |

- asyncservice: 워크플로 비동기 처리(실제 수행은 ENT, 사용자 정보로 처리) / escalationmgmt: 지연·도래 알림 메일 / msofficetopdf: 커스텀 MS 문서 → PDF / reqmgmt*: 요구사항 Word·HTML 변환·비교, AW 키워드로 사양 이력 생성.
- 서버마다 맡는 번역기는 DispatcherClient\conf\Service.properties의 TranslatorFilter로 정합니다.
- MaximumTasks(Module\conf\transmodule.properties)는 켜진 번역기들의 maxlimit 합보다 커야 합니다.
- 클라이언트는 dcproxy 계정으로 SOA에 붙습니다. dcproxy는 모든 볼륨에 권한이 있어야 하고, 디스패처는 세션 240분짜리 전용 SOA 컨텍스트(tcsoa)를 씁니다.
- 기동 전에 Pool Manager와 Tomcat이 떠 있어야 합니다.

| 파일·도구 | 내용 |
| --- | --- |
| Service.properties | TranslatorFilter, Tc.URL(4-tier: REST 로드밸런서의 /tc). 주석 처리하면 2-tier |
| transmodule.properties | MaximumTasks, Scheduler.URL(rmi://localhost:2001), 업로드 스레드, MaximumProgress, MaximumInterval |
| translator.xml | 번역기별 실행 파일·옵션 |
| D:\Siemens\TC14\tc_menu | 00 Start Schedule, 01 Start Module(runmodule.bat), 02 Start Client, 97 Stop Client, 98 Stop Module, 99 Stop Schedule, Backup tcdata, Backup tcroot, Regen Schema |
| dcproxy 비밀번호 변경 | D:\Siemens\TC14\install\install -encryptpwf -f=D:\Siemens\Dispatcher\DispatcherClient\cache\dcproxy.pwf |
| 서비스 재등록 | DispatcherClient\bin\runDispatcherClientWinService.bat (-i 설치, -r 제거, -c 콘솔) |

1. **2-tier로 돌려야 할 때**
   Service.properties의 Tc.URL을 주석 처리합니다. tctp_jni 라이브러리를 못 읽으면 FMS_HOME=D:\Siemens\TC14\tccs를 지정하고 Client 서비스를 다시 설치합니다. 그래도 안 되면 DispatcherClient\bin\tsenv.bat에 TC_ROOT·TC_DATA와 tc_profilevars 호출을 넣습니다.

1. **수동 Active-Standby 전환 (약 35분)**
   Dispatcher는 이중화 구성이 안 됩니다. Active 서버 복구가 실패하면 수동으로 Standby를 켭니다.
2. **1. VM 전환 (5분)**
   GCP 콘솔에서 Standby VM 기동, Active VM 중지 (인프라 담당).
3. **2. 캐시 삭제 (2분)**
   Scheduler\cache, Module\cache 폴더, DispatcherClient\cache\TranslationService.session.
4. **3. 설정 확인 (3분)**
   transmodule.properties의 Scheduler.URL, DispatcherClient.config의 DispatcherServer.URL.
5. **4. 기동 (5분)**
   Admin Script 00 → 01 → 02 실행 후 Windows 서비스 Running 확인.
6. **5. 밀린 작업 처리 (20분)**
   장애 시점 작업을 상태별로 처리합니다.

   ```
   dispatcher_util -u=<디스패처 계정> -p=<암호> -a=list -service=<번역기>
   dispatcher_util ... -a=resubmit -service=<번역기> -state=INITIAL      # SCHEDULED, TRANSLATING도 같은 방식
   dispatcher_util ... -a=resubmit -taskid=<작업 ID>                   # asyncservice는 ENT syslog로 완료 여부 확인 후 실패 건만
   ```

| 증상 | 조치 |
| --- | --- |
| Scheduler 서비스 시작 시 Error 1067 | 관리자 권한으로 실행 |
| Module이 안 뜸 (특히 2번 DIS) | 작업 스케줄러가 화면 세션을 요구 → 해당 서버에 원격 접속 |
| Client “Connection to TC failed … Max retry reached” | Client를 켤 때 Pool Manager가 내려가 있었음 → Client 재기동(정상 로그: Login to TC Server completed → Connected to Scheduler) |
| Client “Max retry reached … rweb” | REST Tomcat 로그 확인 → tomcat-rest 재기동 → Client 재기동 |
| 큰 엑셀 PDF 변환이 10분 뒤 “No files generated” | Visualization\VVCP\vvcp.ini에 FileCheckPause=10, FileCheckWait=1800, FileCheckWaitForZero=1800, previewservice.bat에 set NOGUI_TIMEOUT=1800 |
| rendermgmttranslator(previewservice) 실패 | Siemens KB PL8008531·PL8748314, vvcp.ini 수정 |
| “License checking has failed” (Visualization) | DIS의 Visualization\license\license.dat 확인 |
| 특정 계정·그룹에서만 msofficetopdf 실패 | dcproxy 계정에 모든 볼륨 권한 |
| Client Access Denied / OutOfBound(Scouter) / escalationmgmt / Terminal 상태 갱신 실패 | 원본 메모상 무시해도 되는 오류 |

#### 대용량 파일이 뒤늦게 PDF로 생성되는 경우

**원문 기록**　복잡한 엑셀에서 약 10분 뒤 No files generated로 종료됐는데 실제 PDF는 이후에 생긴 기록이 있다. 별도 사례에서는 변환 파일이 만들어져도 볼륨 접근 문제로 Client 등록이 실패했다.

**점검 순서**

1. **요청 하나 추적**
   요청 ID, 번역기, Scheduler 접수, Module 시작과 출력 파일 생성, Client의 결과 등록 시각을 나란히 적는다. 작은 파일과 문제 파일의 첫 차이를 찾는다.
2. **대기 시간 대조**
   해당 사례는 vvcp.ini의 FileCheckPause=10 및 FileCheckWait=1800과 previewservice.bat의 NOGUI_TIMEOUT=1800을 함께 검토했다. 이 수치는 당시 조치 예다. 실제 종료 주체와 버전을 확인한다.
3. **결과 확인**
   출력이 제때 생겼다면 Client의 TC 연결, FSC와 볼륨 쓰기 및 결과 Dataset 연결을 확인한다. 기존 요청이 살아 있거나 늦게 완료된 때에는 중복 변환을 방지한다.

조회 예시입니다. 변수와 경로는 실제 환경에 맞추고 출력의 내부 정보는 보호하세요.

**Windows PowerShell · 변환 작업과 출력 시각 대조**

```
Get-Service | Where-Object DisplayName -Match 'Dispatcher'
Get-Item -LiteralPath $OutputFile | Select-Object Length,LastWriteTime
Select-String -LiteralPath $ModuleLog,$ClientLog -Pattern $RequestId -SimpleMatch
```

**OneNote 변환 PDF**

- 에러_장애 합본 · 35–54쪽
- Configuration 합본 · 101–105쪽
- 운영 합본 · 66–79쪽

**출처**

- OneNote › 아키텍처 › Dispatcher 모듈 설명, Hardware Information
- OneNote › Configuration › DIS 서버, 1.5 Dispatcher
- OneNote › 문서백업 › Dispatcher 이중화 구성 불가 사항, Scale Up/Down (MaximumTasks)
- OneNote › 운영 › 4. 디스패처 관련 (2Tier·4Tier, 암호변경)
- OneNote › 설치 및 서버축소 › 99. Dispatcher Client Admin Script, 5-2 Dispatcher
- OneNote › 에러_장애 › 1.3 Dispatcher 관련

<a id="tcra"></a>

### TcRA (Reporting & Analytics)

_TcRA 구성(Tomcat·메타데이터 DB·전용 Pool·라이선스 서버), 사용자 등록, 라이선스 교체, 트러블슈팅입니다._

**이럴 때 봅니다**　TcRA 점검·사용자 등록, 라이선스 만료·교체, 보고서가 안 열릴 때

| 구성 | 내용 |
| --- | --- |
| TcRA 웹 | apache-tomcat-tcr(7080), systemd tcra.service. Clone 2대가 같은 메타데이터를 봄(수동 기동 때 Clone1 먼저, 서비스는 기동 전 30초 대기). 축소 후 ENT에 있음 |
| 메타데이터 DB | MSSQL(collation Korean_Wansung_CI_AS), 전용 SQL 계정 |
| Teamcenter 연결 | TcRA 전용 Pool Manager 클러스터(TcClusterTCR)와 웹 티어, SOA jar를 WEB-INF/lib에 복사 |
| 연결 목록 | TcRA Internal(MSSQL), Teamcenter SOA, QMS 연동 JDBC(MySQL), SnapshotPlugin |
| 라이선스 서버 | 별도 Windows VM의 eQube License Server(PRD용, DEV·STG용), 포트 9999(구버전 14.0은 8888) |
| 도움말 | Admin Console › Properties › Help Server Mode = Embedded |
| 버전 | 14.3.1 (2024-09 업그레이드). PRD는 메타데이터 업그레이드에 약 20시간이 걸려 포기하고 신규 설치로 전환 |

| TcRA 라이선스 (2025-12) | 테넌트1 | 테넌트2 | 테넌트3 |
| --- | --- | --- | --- |
| PRD | 600 | 600 | 350 (포트 8888) |
| STG | 45 | 45 | 45 |

- 세는 방식: SYSTEM_USER를 뺀 모든 ID의 합(ADMIN 포함). 테넌트가 달라도 같은 ID는 1개로 셉니다.
- 활성 사용자 수: Admin Console › Utilities › Query Metadata에서 SELECT COUNT(LOGIN_ID) FROM SS_USERS WHERE enabled=1 AND login_id NOT IN ('SYSTEM_USER','ADMIN'). License Management 화면 숫자는 부정확할 때가 있습니다.
- 로그인 기록: 메타데이터 DB LOGININFO 테이블(시간은 epoch ms → DATEADD 변환).
- 안 쓰는 TcRA 서버는 License Management › License Consumption에서 인스턴스를 지워 할당을 돌려받습니다.

1. **사용자 등록**
   Admin Console › Users › Import Users(Teamcenter 연결에서 그룹 선택). 또는 EMS Action(Import User Action)의 Generate URL에 username=<ID>를 붙여 호출 — 많으면 사용자별 링크를 담은 HTML 파일을 만들어 클릭합니다.
2. **사용자 확인**
   Manage Users › 해당 ID › Accessible Connections › Teamcenter › Enter Credentials → Test Connection 성공이면 정상. Authenticate On이 “Teamcenter”인지 확인(업그레이드 후 필수 점검).
3. **라이선스 파일 교체 (14.3)**
   라이선스 서버를 멈추고 새 License.dat을 uploadLicense 폴더에 → 기동 → 콘솔의 “License uploaded successfully”와 processedLicenses 확인 → TCR 서버에서 systemctl stop/start tcra(2대면 1분 간격). 업로드 오류(end date … does not match)면 h2Db 캐시 폴더나 metadata.dat을 지우고 다시.
4. **라이선스 서버를 바꾸려는데 Admin Console이 안 열리면**
   webapps/TcRA/WEB-INF/properties/defaults.properties의 hostname·port를 고쳐 defaults.properties.updated로 저장 → tcra 재기동 → catalina.out에서 “Connection with the license server successful” 확인.
5. **새 라이선스 요청**
   Siemens 내부 라이선스 담당에 메일(라이선스 서버 MAC 주소 + 사용자 수 + 기한). 라이선스는 MAC 기준으로 발급됩니다.

| 증상 | 조치 |
| --- | --- |
| 기동 시 “FATAL service CacheManager failed to start” | 메타데이터 DB CACHE_ADDRESS 테이블에 남은 옛 호스트 행 삭제 후 재기동 (서버 교체·복제 뒤) |
| 서버(호스트)가 바뀜 | EQUBE_SERVERS(SERVERURL), SS_PRODUCTS(SITE_URL)를 새 호스트로 (원본에 캡처만 있어 확정 절차 아님) |
| Teamcenter 정보를 못 불러옴 | Application Connections › Teamcenter(SOA) › Model Actions 업데이트 |
| Teamcenter에서 TcRA 로그인 오류 | Authenticate On 확인, SSO 환경이면 Enter Credentials에 TC 계정 입력 후 Test Connection |
| AW “Could not connect to TcRA” | Admin Console › Application Security › Web Security Properties에 AW 주소(포트 변형 포함) 추가 |
| 사용자 Import 때 “MLV cannot be null” | 정상 환경의 Advanced Mapping(userMLV_User_1) 줄을 복사해 해결(원인 미상) |
| 기동 시 memory leak 경고 | setenv JAVA_OPTS를 배포 가이드대로 |
| 설치 관리자 UnsupportedClassVersionError | install.sh에 JAVA_HOME=/teamcenter/java/jdk (Java 11) |
| AW에서 TcRA 버전 확인 | 브라우저 콘솔 window.getTCRAInfo() — Kit 버전 앞자리가 AW 버전과 맞아야 함 |

> ⚠️ **주의** 업그레이드·재설치 뒤에는 userJSPs(커스텀 대시보드 JSP)와 WEB-INF/lib의 SOA jar·MySQL jar를 다시 넣어야 합니다. SOA jar를 복사할 때 덮어쓰면 안 되는 파일(commons-codec·logging, httpclient, log4j, xercesImpl, jaxb, jackson 등)이 있습니다.

#### 보고서가 열리지 않을 때 복구 순서

**원문 기록**　TcRA 관련 기록에는 업그레이드 후 신규 설치로 방향을 바꾼 항목, 만료로 관리 화면에 접근하지 못한 사례, 서버 이전 뒤 CacheManager 시작이 실패한 사례가 함께 있다.

**점검 순서**

1. **기동 전 실패**
   CacheManager 초기화 메시지가 있으면 메타데이터에 이전 호스트 참조가 남았는지 확인한다. 현재 등록된 인스턴스와 직전 정상 참조값을 대조하고 DB를 직접 수정하지 않는다.
2. **인증과 할당**
   관리 화면 접근 실패 시 라이선스 유효 기간과 defaults.properties에서 참조하는 서버·포트를 확인한다. 특정 사용자만 실패하면 등록 상태, SSO 및 할당 수를 분리한다.
3. **데이터 검증**
   화면이 열려도 업무 데이터가 없으면 연결 대상이 Teamcenter인지, 별도 Pool과 연결 라이브러리 버전이 맞는지 확인한다. 기준 보고서의 조회 조건과 행 수를 원 업무 화면과 비교한다.

**OneNote 변환 PDF**

- TCRA 합본 · 15–21, 57–60, 238–251, 269–286쪽

**출처**

- OneNote › TCRA (69쪽) — 1.TcRA Guide, 2.TcRA 설치, 3.TcRA Upgrade, 4.운영, 5.라이센스, 6.트러블슈팅

<a id="sso"></a>

### SSO (TcSS + SAML)

_SSO 구성 요소와 로그인 흐름, SSO를 임시로 끄는 법, 예외 계정, 인증서 검증 런북과 오류 유형입니다._

**이럴 때 봅니다**　SSO 로그인이 안 될 때, IdP 인증서·설정이 바뀔 때

| 구성 요소 | 위치 |
| --- | --- |
| tomcatsso (TcLoginService·TcIdentityService, 6080) | 웹 서버(축소 후 ENT). war는 tcweb/staging_login, staging_identity |
| apacheds (인스턴스 teamcenter_sso, 10389) | $TC_ROOT/tcweb/TcSecurity/ApacheDS/2.0.0-M17e/bin/apacheds.sh teamcenter_sso start, systemd apacheds.service |
| ENT tc_profilevars SSO 3줄 | TC_SSO_APP_ID, TC_SSO_SERVICE=<웹>:6080/TcIdentityService, TC_SSO_LOGIN_PAGE=<SSO 도메인>/TcLoginService/weblogin/login_redirect |
| Gateway config.json sso 블록 | tcSSOAppID, tcSSOURL, tcSSOLogoutURL |
| staging_login context_params.dat | tcsso.federation_type=SAML, federation_url(IdP), federation_reply_url(<SSO 도메인>/TcLoginService/weblogin/saml_acs), federation_logout_url(REST의 logoutpage) |
| 키 파일 | privatekey.jks(SP 개인키), publickey.pem(SP 인증서), cert_idp.cer(IdP 서명 인증서), SP·IdP metadata xml |

흐름: ① AW가 Login Service로 보냄 → ② Login Service가 Entity ID로 고객 SSO 허브(SAML IdP)에 인증 요청 → ③ 사용자 로그인·응답(saml_acs) → ④⑤ Teamcenter 인증·세션 → ⑥ Identity Service가 LDAP(ApacheDS)에서 사용자 확인 → ⑦ 토큰.

1. **SSO 임시 해제 (ENT만 바꾸면 됨)**
   ENT tc_profilevars의 SSO 3줄을 주석 → pool_manager 중지 → ps로 tcserver가 다 내려간 것 확인 → 기동. (웹의 context_params·war·Gateway까지 바꾸는 12단계 절차는 원본에서 “불필요”로 지웠습니다.) 업그레이드 작업 전에도 이렇게 끕니다.
2. **SSO를 안 타는 계정 만들기 (유틸리티·인터페이스용)**
   ssh -X로 웹 서버에 붙어 $TC_ROOT/tcweb/TcSecurity/ApacheDirectoryStudio 실행 → teamcenter_sso(localhost:10389) 연결 → ou=admin 아래 New Entry(inetOrgPerson, cn=<계정>) → userPassword(SHA-256) 추가. 웹 서버가 2대면 둘 다.
3. **SP metadata 주기**
   IdP 담당이 요청하면 https://<호스트>:<포트>/<LoginService 컨텍스트>/saml_sp_metadata를 열어 받습니다.
4. **SSO 허브 연동·변경 요청**
   SP ID(키 alias, keytool -list로 확인), SP ACS(federation_reply_url), SP 공개키(pem)를 고객 SSO 담당에 보냅니다. 받은 IdP metadata의 SingleSignOn/Logout URL을 federation_url·federation_logout_url에 넣습니다. 멀티 테넌트라 Issuer ID는 테넌트마다 달라야 합니다.

| 오류 (tomcatsso 로그) | 뜻·볼 곳 |
| --- | --- |
| Keystore was tampered / Password verification failed | 서명용 JKS를 못 엶 → JKS 비밀번호·경로 |
| Failed to decrypt EncryptedData / Unwrapping failed | IdP가 쓴 SP 암호화 인증서와 우리 키가 다름, alias·키 비밀번호·RSA-OAEP 파라미터 |
| Missing encrypted SAML Assertion | 암호화 ON/OFF가 IdP와 다름 |
| Signature validation 실패 | cert_idp.cer가 IdP metadata 서명 인증서와 다름 |
| saml_acs는 200인데 로그인 대기에서 멈춤, Gateway 로그 getaddrinfo ENOTFOUND | container/gateway.yml에 도메인 설정 누락(2026-06) |

- 인증서 검증 순서(2026-09 TC2606 STG 사례): keytool -list로 키 확인 → JKS 인증서와 publickey.pem 공개키 해시 비교 → SP metadata 암호화 인증서 지문 비교 → Entity ID·ACS URL → cert_idp.cer와 IdP metadata 서명 인증서. 그 사례의 원인은 IdP 쪽 SP 등록 상태였습니다.
- 분석용 디버그: staging_login·staging_identity context_params.dat의 Log Level을 DEBUG → warPackager → tomcatsso 중지 → webapps/Tc* 삭제 → 새 war 복사 → 기동.
- Login·Identity Service를 한 Tomcat에 올릴 때 라이브러리 충돌: staging_identity/webapp_root/WEB-INF/lib/apacheds-service-2.0.0-M17.jar를 바깥으로 옮기고 war 재생성.
- insweb 화면 한글이 깨지면 실행 전 export LC_ALL=en_US.utf8.

> 💡 **팁** 설치 순서(원본 7.1~7.8): TcSecurity 폴더 생성 → keytool로 privatekey.jks 생성·IdP와 인증서 교환 → TcSecurityServices zip(기본 + 패치) 풀고 insweb으로 Login·Identity 웹앱 생성 → ApacheDS 설정·서비스 등록 → 로그아웃 페이지(REST Tomcat webapps/logoutpage) → ENT tc_profilevars → Gateway → 웹앱 설정.

#### 인증 성공 뒤 다시 로그인 화면으로 돌아오는 경우

**원문 기록**　문서에는 AW의 첫 요청, TcSS 위임, 인증 제공자의 응답과 서비스 복귀가 분리돼 있다. 로그인 반복과 장시간 사용 후의 세션 종료는 각각 다른 시험이 필요하다.

**점검 순서**

1. **최초 실패 지점**
   요청 시각·서비스 경로·리디렉션 상태만 남기고 인증 메시지 원문은 공유하지 않는다. 첫 위임 이전에 멈추면 Gateway 도메인과 대상 서비스 등록부터 확인한다.
2. **인증 복귀**
   발급자, 수신 주소, 인증서 유효 기간과 양쪽 메타데이터 갱신 시점을 대조한다. 서명용·복호화용 저장소의 역할을 구분하고 노드 간 서비스 시간이 일치하는지 본다.
3. **시간 제한**
   웹의 분 단위 설정과 Enterprise의 초 단위 값을 같은 단위로 환산한다. 예를 들어 4시간은 240분과 14,400초다. 승인된 테넌트 기준으로 유휴·사용 중·노드 전환을 나눠 재현한다.

**OneNote 변환 PDF**

- Configuration 합본 · 117–129쪽
- 운영 합본 · 271–300쪽
- 에러_장애 합본 · 109–111쪽

**출처**

- OneNote › 운영 › SSO 적용해제 방법, tomcat sso·apache ds 서비스, SSO SAML metadata (2026-08), SSO 로그인 안될때 검증방법·에러 종류 (2026-09), Session Service Debug Mode
- OneNote › Configuration › 1.6 SSO 설정 (SAML 흐름, 예외 계정, ApacheDS)
- OneNote › 설치 및 서버축소 › 7. SSO
- OneNote › 문서백업 › SSO Architecture, SSO Multi Tenant, SSO 허브 연계 요청
- OneNote › 에러_장애 › saml_acs Hang

<a id="interface"></a>

### REST·인터페이스

_자체 REST 서비스와 인터페이스 배치 모듈 6종, 스케줄, 로그 위치, 외부 연동이 막혔을 때 조치입니다._

**이럴 때 봅니다**　외부 시스템 연동·인터페이스 오류 문의, 신규 계열사 오픈 점검 때

- REST(restfulsvcframework, Spring Boot)는 REST Tomcat에 rest 컨텍스트로 올라가고, SOA 클라이언트로 같은 서버의 /tc(→ Pool Manager)에 붙습니다. 자체 DB(MySQL)가 따로 있습니다.
- 환경은 Spring profile env-<테넌트>-<환경>으로 나눕니다. 설정 env.yml: tcurl(127.0.0.1:8080/tc), fmsurl(4544), tempFileDir(/teamcenter/data/staging), ftpFileDir(/teamcenter/data/ftprepo), allowedIps·allowedApimIps(허용 IP).
- QMS·PMS·FMEA API는 고객 API 게이트웨이(APIM)에 등록돼 <REST 도메인>/rest/<업무>/… 로 노출됩니다. 계열사 ERP 등 외부 시스템이 이 경로로 데이터를 보냅니다.

| 인터페이스 모듈 (/teamcenter/scheduler/<모듈>) | 하는 일 |
| --- | --- |
| 공통 UIS | 공통 인터페이스 |
| FMEA 스케줄러 | 특성 연동(매시 13분), 로그인 정보(매일·매월), 전일 사용량(매일), FMEA 데이터 정리 작업 |
| PMS 대시보드 | 대시보드 연동 |
| PMS 메일 | Gate·Task 이벤트 메일 (매일 21:00) |
| PMS 스케줄러 | 프로젝트·인증시험·활동 상태 등 연동 (10분 주기, 20초씩 지연) |
| QMS 인증·품질 | 부품·제품 인증 결과(5분), 불량코드(30분), 계열사 부품·모델·협력사(6~8분), 매월 1일 아이템 ID 초기화 등 수십 개 기능 |

- 로그: /teamcenter/data/staging/logs/interface/<모듈>/<기능>/YYYY/MM/MMDD.log, REST는 /teamcenter/data/staging/logs/rest.
- 스케줄은 crontab에 있습니다(축소 전 RWEB1, 축소 후 RES). 주석(#) 처리된 줄이 많으니 지금 도는 것을 crontab -l로 확인하세요. 한 테넌트는 TcRA용 FMEA 데이터 재적재(매일 22:01)가 있습니다.
- 인터페이스 문의가 오면 먼저 해당 기능의 날짜별 로그를 봅니다.

| 증상 | 조치 |
| --- | --- |
| 외부 시스템이 REST를 부르면 IP 차단 오류 | REST 서버 env.yml의 allowedIps·allowedApimIps에 호출 IP 추가 (고객 SI 개발 기능) |
| 인터페이스가 TC 로그인 때 InvalidCredentialsException | 인터페이스 계정(SSO 예외 계정) 상태·비밀번호 확인 |
| Dispatcher Client가 REST 쪽에서 Max retry | tomcat-rest 재기동 후 Client 재기동 |

1. **신규 계열사·업무 운영 전환 점검 (PMS 오픈 체크리스트)**
   ① 통합결재 메일 Preference(Mail_* — 서버·포트 587·STARTTLS·TLSv1_2·발신 주소·email.pwf) ② PMS 스케줄러 7개(메일 2, 스케줄러 5) crontab 등록 ③ 메일 서버·REST·Dispatcher 동작 확인(tc_mail_smtp 테스트) ④ ALM 다운로드 폴더 권한(/teamcenter/data/ftprepo, /nas/ftprepo infodba:infodba)

#### REST 요청과 배치 실행을 구별하는 인계

**원문 기록**　Jenkins의 REST와 Interface는 별도 빌드·설정 파일을 사용한다. 화면에서 같은 업무로 보이더라도 즉시 응답과 예약 처리의 완료 시점은 다르다.

**점검 순서**

1. **경로 구분**
   호출 시각, 업무 키, 처리 경로와 응답 코드를 남긴다. REST는 RES의 웹 요청과 애플리케이션 로그를 맞추고 배치는 실제 실행 노드와 스케줄을 확인한다.
2. **지연 또는 중복**
   호출자가 시간 초과를 받은 경우 저장과 외부 전달이 이미 끝났는지 확인한다. 접수, 성공, 거부, 처리 중인 수를 나눠 합계가 맞는지 본다.
3. **재처리**
   같은 업무 키의 수신 결과를 확인하고 반영되지 않은 대상만 분리한다. 양쪽 건수와 대표 객체의 최종 필드가 일치하면 종료한다.

**OneNote 변환 PDF**

- 배포 합본 · 39–40, 97–103쪽
- Configuration 합본 · 220–244쪽
- 운영 합본 · 408–415, 428–429쪽

**출처**

- OneNote › 운영 › Interface 관련 (2023-09), UIS 관련 로그 위치, Rest swagger 관련 에러 (2025-09), 3.15 SOA Client 관련, PMS관련 운영전환 점검사항
- OneNote › 문서백업 › QMS·PMS·FMEA REST API
- OneNote › 설치 및 서버축소 › DEV 설정 (FMEA 스케줄러 crontab)

<a id="db"></a>

### DB (MSSQL)

_DB 백업 정책과 SQL Agent 잡, 성능 점검 쿼리, 업그레이드 뒤 할 일, 작업 전 수동 백업 명령입니다._

**이럴 때 봅니다**　작업 전 백업, 인덱싱·로그인 지연, DB 디스크 알림 때

| 항목 | 내용 |
| --- | --- |
| 대상 | PRD DB 서버 2대 (Teamcenter DB, Pool Manager 클러스터 DB, TcRA 메타데이터 DB) |
| 방법 | SQL Server Agent(Maintenance Plan)로 전체 백업 + 트랜잭션 로그 백업 |
| 주기 | 전체 매일 1회, 트랜잭션 로그 업무 시간 매시. 2022 위키에는 전체 08:00·로그 09~19시, 2025 잡 이름은 01_Full_Backup_06·02_TRN_Backup_09_18로 시간이 다릅니다 |
| 보관 | 10일 (지난 파일 매일 삭제) |
| 위치 | 2번 DB 서버 공유 폴더. 백업은 1번에서 돌기 때문에 2번 공유에 문제가 생기면 백업이 실패 |
| 그 밖의 잡 | 04_index_rebuild, ACCT_TABLE IndexRebuild, POM_LOCK Table IndexRebuild, TcClusterDB_indexREBUILD, 백업 파일 삭제 |

**작업 전 수동 백업 (배포·패치·축소 전)**

```
/opt/mssql-tools18/bin/sqlcmd -S <SQL> -U <계정> -P <암호> -C \
  -Q "BACKUP DATABASE tc TO DISK='<백업 경로>\<날짜>_<사유>_tc.bak' WITH COPY_ONLY, COMPRESSION"
```

- 파편화 확인: sys.dm_db_index_physical_stats로 5% 넘는 인덱스를 찾아 30% 넘으면 REBUILD(FILLFACTOR 80), 아니면 REORGANIZE.
- 통계 갱신 시점: SELECT object_name(object_id), name, STATS_DATE(object_id, stats_id) FROM sys.stats.
- 업그레이드 뒤: 통계 갱신, 인덱스 리빌드, (있다면) 실행 계획 강제화.
- POM 스키마 파일 재생성: TC_DATA의 pom_schema 파일 삭제 후 install -regen_schema_file -u=infodba -p=<암호> -g=dba.
- 트랜잭션 로그가 가득 차면(ODBC 9002, LOG_BACKUP) tcserver·유틸리티가 실패합니다 → 고객 DB 담당에 로그 백업·디스크 확보 요청.

> ⚠️ **주의** DB 서버 운영(백업 잡, 디스크)은 고객 인프라 영역입니다. 확인·요청은 하되 직접 바꾸기 전에 담당과 협의하세요.

#### DB 이름이 비슷해도 복구 범위가 다른 이유

**원문 기록**　업그레이드 후 인덱스 정비, POM 스키마, TcFTSIndexer 성능, FMS 환경설정과 TcRA 메타데이터가 각각 별도 문제로 기록돼 있다.

**점검 순서**

1. **증상으로 대상 선택**
   품목 조회는 업무 DB, Pool 참가와 잔류 등록은 클러스터 DB, 보고 도구의 인스턴스 참조는 TcRA 메타데이터를 우선 확인한다. 실제 연결 대상과 시각을 DBA에게 전달한다.
2. **성능 근거**
   조회 한 건과 배치 시작 시각을 맞추고 대기 중인 세션, 잠금, 실행 계획 변경과 저장 영역을 확인한다. 색인 지연을 이유로 전체 DB를 일괄 정비하지 않는다.
3. **변경 통제**
   테이블 수정 예제는 데이터 관계를 파악하는 참고로만 사용한다. 제품 관리 도구에서 변경 가능한지 확인하고 기준 객체 조회와 Pool 신규 세션, 색인 진행을 재검증한다.

조회 예시입니다. 변수와 경로는 실제 환경에 맞추고 출력의 내부 정보는 보호하세요.

**MSSQL · 현재 DB의 요청과 대기 집계**

```
SELECT DB_NAME(database_id) AS db_name, status, wait_type, COUNT(*) AS requests
FROM sys.dm_exec_requests
WHERE database_id = DB_ID() AND session_id <> @@SPID
GROUP BY database_id, status, wait_type
```

**OneNote 변환 PDF**

- 운영 합본 · 226–241쪽
- 에러_장애 합본 · 4–10쪽
- TCRA 합본 · 26–33, 280–282쪽

**출처**

- OneNote › 문서백업 › DB 백업 정책 (위키 2022)
- OneNote › 운영 › TcFTCIndexing objdata 인덱스 안될때 (SQL Agent Jobs, 2025-10), DB관련 4.1~4.5
- OneNote › 운영 › /teamcenter/TC14/bin 파일들 실행 안되는 경우 (트랜잭션 로그)
- OneNote › 설치 및 서버축소 › 5-2 PRD 서버 축소 (백업)

<a id="mail"></a>

### 메일 (SMTP)

_메일 Preference, 발송 테스트, SMTP 비밀번호 파일 재생성, 구독(Follow) 메일이 안 올 때 조치입니다._

**이럴 때 봅니다**　메일이 안 온다는 문의, SMTP 자격 증명이 바뀔 때

- 메일 서버는 클라우드 SMTP 서비스(포트 587, STARTTLS, TLSv1_2)이고 발신 주소는 noreply 형태입니다.
- 주요 Preference: Mail_OSMail_activated, Mail_OS_from_address, Mail_internal_mail_activated, Mail_server_name·port·charset(UTF-8)·connection_security·ssl_protocol, Mail_server_authentication_activated·id·passwd_location(/teamcenter/TC14/security/email.pwf).

**발송 테스트 (TC_ROOT/bin)**

```
./tc_mail_smtp -subject="test" -to=<수신> -user=<발신 주소> -body=<본문 파일> \
  -server=<SMTP 서버>:587 -pf=$TC_ROOT/security/email.pwf -ssltlsProtocol=TLSv1_2 \
  -connSecurity=STARTTLS -auth=true -authId=<인증 ID> -charset="UTF-8"
```

1. **SMTP 비밀번호가 바뀌면 (2026-09 수행)**
   모든 ENT와 Windows 서버(Dispatcher 등)에서 email.pwf를 백업하고 다시 만듭니다.

   ```
   cd /teamcenter/TC14/security && cp email.pwf email.pwf.bak
   TC_EMAIL_PWF_TMP='<새 비밀번호>' install -encryptpwf -e=TC_EMAIL_PWF_TMP -f=/teamcenter/TC14/security/email.pwf
   ```
2. **구독(Follow) 메일이 안 올 때**
   SMTP가 특정 계정만 발송을 허용하므로 infodba의 이메일 주소를 발신 주소와 맞추고 Mail_OS_from_address를 확인합니다. 이어서 SCM_notify_new_recipients=true, SCM_notification_history=true, SCM_notification_mode=3, MAIL_NOTIFY_SUBSCRIPTION_EVENTS·Attach=true, MAIL_NOTIFY_SUBSCRIBABLE_OBJECTS, TC_subscription_available_subscription_handlers=IMAN_Smtp_Mail_Notify, EPM_notify_url_format=dhtml,activeworkspace를 확인합니다(2025-07 계열사 DEV에서 해결).

> 💡 **팁** tc_mail_smtp가 segmentation fault를 내면 RHEL 8.9 glibc 문제입니다. tcPatchExecutable로 실행 파일을 패치합니다(“Pool Manager·tcserver”).

#### 메일 한 건으로 발송 구간 좁히기

**원문 기록**　메일 시험 자료에는 tc_mail_smtp, UTF-8 본문과 인증 설정 교체 기록이 있다. 수신자 주소가 정의되지 않은 오류는 서버 연결 실패와 별개다.

**점검 순서**

1. **사용자와 이벤트**
   사용자 메일 주소와 업무 알림 조건을 확인한다. Workflow Task가 실제 생성됐는지와 수신자가 해당 작업의 대상인지 확인한다.
2. **발송 노드**
   승인된 시험 수신함으로 일반 텍스트와 한글 본문을 비교한다. 당시 도구를 실행한 환경과 실제 서비스의 설정 경로, 실행 권한과 인증 자료 갱신 시점을 맞춘다.
3. **종단 확인**
   메일 서버 수락과 실제 수신을 나눠 기록한다. 단독 발송은 성공하는데 업무 알림만 실패하면 Workflow와 대기 중인 작업으로 돌아간다.

**OneNote 변환 PDF**

- 운영 합본 · 359–368쪽
- 에러_장애 합본 · 62쪽

**출처**

- OneNote › 운영 › Teamcenter email 전송 테스트 (smtp), smtp email.pwf 새로 설정하기 (2026-09)
- OneNote › 기타 › follow email 오지 않는 문제 (2025-07)
- OneNote › 운영 › PMS관련 운영전환 점검사항
- OneNote › 에러_장애 › segmentation fault

<a id="security-ops"></a>

### 보안 조치 작업 (Java·Tomcat·계정·인증서)

_보안점검·취약점 조치로 반복되는 Java·Tomcat 버전 교체, 비밀번호·서비스 계정 교체, 인증서 만료 관리입니다._

**이럴 때 봅니다**　보안점검·모의해킹 결과 조치, 계정 정책에 따른 비밀번호 변경 때

1. **Java minor 교체 (11.0.7 → 11.0.33.1, 2026-12)**
   새 JDK를 /teamcenter/java-11.0.33.1에 풀고 chmod 755 -R, 기존 java를 java-11.0.7_old로 복사해 둡니다.
2. **JMX 비밀번호 파일 옮기기 (중요)**
   java/jre/lib/management/jmxremote.password를 새 jre/lib/management로 복사합니다. 없으면 기동하지 않는 서비스가 많습니다.
3. **바꿔치기**
   서비스를 내리고 기존 java 디렉터리를 백업하고 검증된 java-11.0.33.1로 참조 전환 → java -version → 서비스 기동(“서비스 기동·종료 순서”의 통합 서버 순서).

- Tomcat 교체: “웹 티어·Tomcat”의 9.0.88 → 9.0.99 절차.
- 서버 계정 비밀번호 변경: TSMS 설정(암호화 저장), Jenkins Credentials, 배포 대상 서버를 함께 바꿉니다.
- SMTP 비밀번호 변경: “메일 (SMTP)”의 email.pwf 재생성.
- Docker 레지스트리 서비스 계정 교체: 새 계정 등록 후 테스트 이미지로 Push/Pull 검증(기존 서비스 재시작·이미지·태그 변경 없음). 2026-12 STG 완료, PRD는 2026-12-21 주 적용 예정.
- 내부 Docker registry 인증서, TcRA 라이선스, 별도 사업 라이선스(2027-06) 만료일을 관리합니다.
- 모의해킹 대응 예: Tomcat 오류 페이지로 서버 정보 숨김, server.xml server="TEXT", 테넌트2 세션 30분.

#### Java 교체 뒤 서비스마다 다른 버전이 뜰 때

**원문 기록**　자바 교체 기록과 Tomcat 설정 이관 기록을 함께 보면 사용자 쉘에서 확인한 버전만으로 각 서비스의 실행 환경을 설명할 수 없다.

**점검 순서**

1. **변경표**
   웹·SSO·TcRA와 검색 서비스별로 기동 스크립트, JAVA_HOME의 정의 위치, JVM 옵션과 별도 신뢰 저장소 사용 여부를 기록한다.
2. **적용 범위**
   기존 런타임과 설정 사본을 유지한다. 검증 환경에서 서비스 기동 로그의 버전과 실제 프로세스가 사용하는 경로를 대조한다. 이미 실행 중인 JVM에는 새 설정이 반영되지 않는다.
3. **기능 검증**
   재기동 후 SSO 복귀, 검색 요청과 TcRA 연결을 차례로 시험한다. 인증서 오류가 새로 생기면 이전·신규 런타임의 신뢰 설정 차이를 확인한다.

조회 예시입니다. 변수와 경로는 실제 환경에 맞추고 출력의 내부 정보는 보호하세요.

**실행 중인 Linux JVM 경로 확인**

```
systemctl show "$UNIT" -p MainPID -p ActiveEnterTimestamp
readlink -f "/proc/$JAVA_PID/exe"
"$JAVA_HOME/bin/java" -version
```

**OneNote 변환 PDF**

- 운영 합본 · 148–158, 219–225쪽
- Configuration 합본 · 107–113쪽

**출처**

- OneNote › 운영 › java minor 업그레이드 (2026-12-01), Tomcat 버전 변경 (2025-11), Build서버 패스워드 변경 (2026-12), GCP 신규계정 테스트 (2026-12), docker registry 인증서 만료기간
- OneNote › 아키텍처 › L사 아키텍처 업무 리스트 (모의해킹·보안점검 대응)

## 05 장애 대응

<a id="error-map"></a>

### 증상별 장애 목차

_신고 받은 증상에서 시작해 먼저 볼 곳과 조치, 자세한 주제를 찾아가는 표입니다. 원본 에러_장애 81쪽과 운영 기록을 합쳤습니다._

**이럴 때 봅니다**　장애 신고를 받은 직후

| 증상 | 먼저 볼 곳 | 조치 | 자세히 |
| --- | --- | --- | --- |
| AW 로그인 화면이 안 뜸·무반응·500 | docker service ls, Pool Manager, Tomcat | Pool Manager·Tomcat·FSC 차례로 재기동 | Pool Manager·tcserver |
| 로그인 후 “Logging in…”에서 안 넘어감 | ServerManager.log, tcserver 생성 여부 | TcIdSortPath, mgradmin -clean, 라이선스(70108) | Pool Manager·tcserver |
| 로그인 화면 “FSC proxy error -9101”, “Shared Metadata Cache is out of date” | tcserver syslog | ENT 한 곳에서 generate_metadata_cache -delete → -force | FMS·볼륨 |
| SSO 로그인 반복·멈춤 | tomcatsso 로그, Gateway 로그 | 인증서·IdP 설정, gateway.yml 도메인, 급하면 SSO 임시 해제 | SSO |
| 특정 그룹만 로그인 후 흰 화면 | 그 그룹의 워크스페이스 | 워크스페이스 미생성 → 해당 분과에서 생성 | — |
| 아이템 상세가 안 뜸, 파일 업로드 무반응 | FSC 로그 “All routes down”, Tomcat “did not respond” | FSC 재기동 / Tomcat 재기동 | FMS·볼륨, 웹 티어 |
| 검색 결과 누락·오래됨 | Solr Cloud 화면, Zookeeper 3대, 인덱서 로그 | 서비스 기동, 대상별 재인덱싱, DB 파편화 확인 | 검색 |
| PDF 변환·워크플로 비동기 처리 안 됨 | Dispatcher Client 로그, 서비스 상태 | Scheduler → Module(RDP 접속) → Client 기동, 밀린 작업 resubmit | Dispatcher |
| 워크플로 “Tc SSO session has expired” | 사용 시간(10시간 초과) | 재로그인 후 다시, 실패 건은 관리자가 완료 처리 | 사용자·계정·세션 |
| 외부 시스템 연동 실패·IP 차단 | 인터페이스 날짜별 로그, REST 로그 | env.yml 허용 IP, 인터페이스 계정 | REST·인터페이스 |
| TcRA 보고서 안 열림 | catalina.out, Admin Console | CacheManager 테이블, 라이선스 서버, AW 화이트리스트 | TcRA |
| 메일이 안 옴 | tc_mail_smtp 테스트 | 발신 주소·email.pwf·구독 Preference | 메일 (SMTP) |
| clearlocks·list_users가 “Exec format error” | RHEL 8.9 glibc | OOTB 실행 파일 복사 + TcIdSortPath | Pool Manager·tcserver |
| 유틸리티가 “error exception #65”, ODBC 9002 | DB 트랜잭션 로그·디스크 | 고객 DB 담당에 요청 | DB |
| Linux에서만 한글 정렬이 안 됨 | pool_manager를 띄운 계정(root)의 LANG | /etc/profile·/etc/locale.conf에 LANG=ko_KR.utf8 (DEV·STG 먼저 적용 후 운영 협의) | — |
| Jenkins 배포 실패 | Jenkins 콘솔 로그 | “배포 오류 모음” 표 | 배포 오류 모음 |
| 서버 기동 뒤 서비스가 안 뜸 | Docker, crontab @reboot, 인덱서 10~15분 | systemctl start docker, 수동 기동 | 서비스 기동·종료 순서 |
| 복제 VM을 띄운 뒤 운영 로그인 오류 | 운영 Pool에 다른 호스트 tcserver가 섞임 | 복제 서버 pool_manager 중지 → 원 서버 재기동 | 복제 VM 정상화 |

> ⚠️ **주의** 원본에 해결 기록이 없는 사례: Tomcat은 떠 있는데 “서버 접근자 호출에 실패했습니다”, 배포 중 client cache 후 exit 127, 인덱서 Subscription_Table_Notify_User 이메일 오류, “Invalid Ticket was originated at remote address”, Rich Client “Internal-Core-2011-06-ICT 서비스를 등록할 수 없음”. 같은 증상이면 Siemens Support case를 여는 것을 고려하세요.

> 💡 **팁** 원본 메모상 무시해도 되는 Dispatcher 오류: Client OutOfBound(Scouter 요청), escalationmgmt 오류, “Unable to update translation request state from Terminal”.

#### 하나의 장애가 여러 서비스 오류로 보이는 경우

**원문 기록**　같은 시간대에 Indexer와 Dispatcher가 모두 로그인 오류를 남겼다면 공통 선행 서비스의 불가용이 원인일 수 있다. Client가 먼저 기동된 사례와 Pool의 가용 서버가 0인 사례를 함께 본다.

**점검 순서**

1. **발생순 정렬**
   사용자 최초 실패, Pool 거절, 웹 오류, Client 재시도와 색인 실패를 같은 시간대로 정렬한다. 각 장비 시각의 오차가 있으면 표시한다.
2. **공통점 찾기**
   동일 테넌트와 Pool을 쓰는지, 다른 노드에서도 신규 로그인이 실패하는지 본다. 웹 조회는 성공하고 파일만 실패하면 FSC와 볼륨으로 분기한다.
3. **복구 검증**
   선행 서비스 복구 후에도 대기 작업은 자동 회복되지 않을 수 있다. 처리 대기와 실패 건수를 대조해 중복 없이 남은 업무를 재처리하고 사용자 확인을 남긴다.

**OneNote 변환 PDF**

- 에러_장애 합본 · 7–13, 42–54, 59–62, 78–82쪽

**출처**

- OneNote › 에러_장애 (81쪽 전부)
- OneNote › 운영 › tcserver 생성 안 됨, TC14/bin 실행 안 됨, Tc SSO session has expired, 외부 fsc 연결 에러, Rest swagger 관련 에러

<a id="dr"></a>

### DR 전환

_2024-11-28 DR 훈련 기록을 기준으로 한 전환 단계와 담당, 예상·실제 시간입니다. 실제 재해 때도 같은 순서를 씁니다._

**이럴 때 봅니다**　DR 모의훈련(테넌트별 연 1회), 실제 재해 선언 때

훈련 전에 분과별(PMS·FMEA) 점검 데이터를 정해 둡니다. 기준일 이전 데이터로 확인합니다. 예상 총 160분, 2024-11 훈련 실제 약 55분.

1. **0. 전환 선언 (5분 / 실제 1분, 인프라)**
   비상대책위원장 보고·소집을 전제로 재해 발생 SMS를 보내고 메신저로 DR 전환을 선언합니다.
2. **1. 운영 AP 서버 중지 (5분 / 2분, 인프라)**
3. **2. DR 서버 기동 (5분 / 3분, 인프라)**
   ENT·웹·RES·IDE·IDX·VOL·DIS 전부. SQL·AD는 상시 켜 두는 환경이라 제외.
4. **3-1. DB 확인 (10분 / 1분)**
   훈련에서는 DB 정상 여부만 확인. 실제 재해 때는 DR DB로 failover한 뒤 기동을 확인합니다.
5. **3-2. 라이선스 확인 (10분 / 5분)**
   훈련에서는 운영 라이선스로 점검. 실제로는 Teamcenter 임시 라이선스(라이선스 담당자 지정 필요)를 받아 씁니다. TcRA 임시 라이선스는 TcRA 파트너사 담당에 전화·메일로 emergency license를 요청합니다(공식 절차 없음, 인도와 시차 3.5시간). 교체는 TcRA 백업 컨텍스트의 defaults.properties를 고쳐 defaults.properties.updated로 저장.
6. **4. DB 내부 정보 변경 (5분 / 3분)**
   DR DB에 붙은 클라이언트에서 update_db_on_DR.sql(FMS URL, 기본 라이선스 서버) 실행 → ENT에서 Pref_<테넌트>_dr.xml을 preferences_manager -action=OVERRIDE로 import(Solr URL, 임시 볼륨) — 반드시 DB 전환 뒤 → TCR의 eQube-Server.properties를 새 메타데이터 정보로.

   ```
   cd /teamcenter/data/DR
   # update_db_on_DR.sql  (DB 클라이언트에서)
   preferences_manager -u=infodba -p=<암호> -g=dba -mode=import -action=OVERRIDE -scope=SITE -file=Pref_<테넌트>_dr.xml
   ```
7. **5-1. 서버 동기화 (10분 / 2분)**
   각 서버에서 tcdata, 공유 라이브러리, 컬렉션 스키마를 맞춥니다.

   ```
   /teamcenter/data/DR/copy_to_dr_ent.sh   # ENT·RES·TCR
   /teamcenter/data/DR/copy_to_dr_ide.sh   # IDE
   Z:\DR\copy_to_dr_dis.bat              # DIS
   ```
8. **5-2. 서비스 기동·확인 (20분 / 7분)**
   ENT·RES·TCR: pool_manager 중지 → mgradmin -clean → 기동 → tcra 기동. DIS: Admin Script로 Module·Client 기동 후 Module_*, DispatcherClient_* 로그 확인. IDE·IDX: Solr·인덱서 기동.
9. **6-1. WAF 전환 확인 (5분, 인프라)**
   nslookup으로 DR 도메인(본·REST·대시보드)을 확인합니다. 국내 DR이라 WAF 주소가 같습니다. 실제 재해 때는 운영 도메인으로 확인.
10. **6-2. 인덱스 데이터 동기화 (50분 / 24분)**
   Solr 인덱스 데이터를 복사합니다. 운영 백업이 문제 있거나 오래됐으면 모든 서비스가 정상이 된 뒤 objdata:clear → index → sync로 다시 만듭니다.
11. **7. 사용자 확인 (30분 / 1분, 계열사)**
   “재해복구 중” SMS → 사용자 페이지 접속, PMS 검색, PMS·FMEA 화면 점검 → “재해복구 완료” SMS.
12. **8. 훈련 완료 선언 (5분, 인프라)**

> ⚠️ **주의** DR 훈련 방식이 “기존 DR 환경” 대신 “운영 VM을 복제해 DR 환경을 만드는” 방식으로 바뀌었습니다. 복제 VM을 살리는 절차는 “복제 VM 정상화”에 있습니다. 복제 VM의 Pool Manager가 운영 클러스터 DB에 붙지 않게 주의하세요.

#### 복구 완료 보고에 필요한 업무 증거

**원문 기록**　과거 DR 표에는 PMS와 FMEA의 점검 표본 사전 선정, 전환 선언, 운영 AP 중단, DR 기동과 DB 확인이 따로 적혀 있다. 당시 상시 가동에 해당한 SQL·AD의 조건을 복제 훈련에 그대로 적용하지 않는다.

**점검 순서**

1. **시작 전**
   표본별 최종 개정과 변경 시각, 첨부 버전, 검색 결과를 적는다. 원본 쓰기 통제 시각과 복제 기준 시각을 따로 남기고 훈련 대상과 실제 운영을 표시한다.
2. **전환 중**
   서비스 준비 시각과 업무 성공 시각을 구분한다. 로그인, PMS·FMEA 대표 데이터, 첨부 다운로드, 검색과 보고서를 확인하고 외부 발송과 배치가 양쪽에서 실행되지 않도록 확인한다.
3. **종료 판단**
   복구본의 마지막 반영 시각과 원본을 대조한다. 복귀 과정에서 새로 생긴 데이터와 미처리 요청, 복제본 종료와 정상 배치 재개 시각을 보고한다.

**OneNote 변환 PDF**

- 운영 합본 · 435–439쪽
- TCRA 합본 · 21–23쪽
- 할일 합본 · 3–7쪽

**출처**

- OneNote › 운영 › 7. DR전환Activity (2024-11-28)
- OneNote › 아키텍처 › L사 아키텍처 업무 리스트 (재해 복구 모의 훈련)
- OneNote › 에러_장애 › TcLoginService/authenticateWithLocale error (복제 서버)

<a id="vm-clone"></a>

### 복제 VM 정상화

_운영 VM을 복제해 DR·리허설·검증 환경을 만들었을 때 새 호스트에 맞게 서비스를 살리는 서버별 체크리스트입니다._

**이럴 때 봅니다**　DR 훈련 준비, 업그레이드 리허설용 환경을 복제로 만들 때

1. **사전: hosts와 접속**
   모든 서버 /etc/hosts에 LIC×3, VOL, ENT·RES, 웹, IDE×3·IDX, TCR, SQL, DIS×3, 로드밸런서를 새 주소로 등록합니다. 서버 대역은 /etc/hosts.allow(ALL:<대역>)로 허용.
2. **공유 폴더**
   IDX의 tcdata는 ENT tcdata를 CIFS로 공유합니다. /etc/fstab 마운트 정보를 고치고 umount -a 후 다시 마운트.
3. **DB 연결 (ENT, 그리고 IDX·DIS tcdata)**
   TC_DB_CONNECT 값을 install -encrypt로 암호화해 tc_profilevars의 TC_DB_CONNECT·TC_DB_SERVER를 바꾸고, pom_schema_<DB 호스트>_tc 파일 이름을 바꾼 뒤 list_users로 접속을 확인합니다.
4. **VOL (FSC 마스터)**
   FSC 마스터 xml 백업 → FSC 재설치(TEM, 호스트 변경) → DB의 볼륨 정보(경로·노드) 갱신 → Fms_BootStrap_Urls 갱신(preferences_manager 또는 SQL).
5. **ENT·RES**
   backup_xmlinfo로 임시 볼륨 ID를 확인해 FSC 마스터에 반영 → tc_profilevars → pom 파일 → Pool Manager 삭제 후 재설치(TEM. class not found면 mgrenv의 JAXB jar 버전) → mgrenv → 마이크로서비스 hosts·레지스트리 인증서 재발급·스택 재배포(TEM에서 Microservice Framework 주소 갱신, Gateway config.json 콜백 URL).
6. **웹**
   context_params.dat 수정 → war 재생성. 원본 메모: 기존 웹의 jwt_config_tool·secrets·signer_config를 지우고 ENT의 jwt_config_tool을 복제한 뒤 insweb으로 다시 설치(warPackager 쓰지 말 것), tcsoa도 갱신.
7. **TCR**
   임시 볼륨 → FSC 마스터, tc_profilevars, pom 파일, TcClusterTCR Server Manager 삭제 후 재설치, mgrenv, war 재생성(warPackager -d staging1) 후 Tomcat의 tc war 교체. TcRA 메타데이터의 호스트 정보(“TcRA” 주제).
8. **IDE·IDX**
   Solr·Zookeeper 중지 → runSolr.sh의 -z <ide1>:2181,<ide2>:2181,<ide3>:2181 수정 → 인덱서 설정(TEM) → AWS_FullTextSearch_Solr_URL 갱신.
9. **DIS (Windows)**
   tcdata\tc_profilevars.bat의 TC_DB_CONNECT·TC_DB_SERVER·SPLM_LICENSE_SERVER, pom_schema 파일, runDispatcherClient.bat·lsenv.bat·hosts, TEM 4-tier 주소, Service.properties의 Tc.URL.
10. **기타**
   RAC Organization › 사이트의 SOA URL을 새 웹 주소로. RAC가 안 붙으면 install -regen_schema_file, install -gen_xmit_file.

> ⚠️ **주의** 복제 VM의 ENT가 운영과 같은 클러스터 DB(TcClusterDB)를 보면 운영 Pool에 섞여 로그인 오류가 납니다(2023-11 STG 사례). 복제 서버의 pool_manager는 설정을 바꾸기 전에 띄우지 마세요.

> 💡 **팁** 원본에 단계별 동영상(0-1 hosts, 1-2 VOL·SQL, 1-3 ENT, 1-4 RES, 1-7 TCRA, 1-9 Dispatcher)이 붙어 있습니다.

#### 복제 VM이 원본 클러스터에 참가하지 않게 확인하기

**원문 기록**　복제한 Pool이 원본 서비스에 영향을 준 사례가 있다. 정상화 자료는 VOL, ENT·RES, 웹과 검색 설정을 차례로 분리했다.

**점검 순서**

1. **최초 기동 전**
   원본과 통신하는 자동 서비스, 스케줄러, 발송 작업을 점검한다. DB 참조, 공유 마운트 대상, FSC 마스터와 Pool 클러스터 식별자를 원본·복제본 두 열로 비교한다.
2. **역할별 확인**
   VOL에서 읽히는 볼륨, IDE가 참가하는 ZooKeeper, IDX의 대상, 웹 티어가 가리키는 Pool과 TcRA 인스턴스를 확인한다. 원본에 복제 노드가 보이면 연결을 통제한다.
3. **검증 마감**
   사본의 대표 객체와 첨부를 확인하고 같은 시각에 원본에서 의도하지 않은 신규 접속·작업이 생기지 않았는지 확인한다. 원본과 사본의 점검 증거를 구분한다.

**OneNote 변환 PDF**

- 업그레이드와패치 009 · 4–65쪽
- 할일 합본 · 3–7쪽
- 에러_장애 합본 · 10쪽

**출처**

- OneNote › 업그레이드,패치 › 4.2 복사 VM 정상화 작업 (4.2.0~4.2.7)
- OneNote › 문서백업 › Cloning with Configuration_STG (2024-02)
- OneNote › 에러_장애 › TcLoginService/authenticateWithLocale error

<a id="logs"></a>

### 로그·저널로 성능 분석

_syslog를 남기는 설정, 특정 사용자 세션만 저널(PJL)을 켜는 법, Siemens R&D가 요청할 때 켜는 전체 저널 설정입니다._

**이럴 때 봅니다**　“특정 기능이 느리다”는 문의, Siemens Support가 로그를 요청할 때

- tc_profilevars의 TC_KEEP_SYSTEM_LOG=true여야 정상 종료된 세션의 syslog도 남습니다(기본은 오류가 없으면 지움). Windows ITK는 tc_profilevars.bat에 같은 설정, 로그는 사용자 폴더 Siemens\logs\Teamcenter\ITKs.
- 사용자 세션 PID는 AW 도움말 › 정보에서 확인합니다(/tmp/tcserver<PID>.syslog).

1. **특정 사용자만 저널 켜기 (PJL)**
   서버 전체가 아니라 그 사용자의 tcserver에만 켭니다.
2. **1. tcserver 찾기**
   사용자가 로그인한 상태에서 Management Console(웹 서버 8083 /mgmt) › Components › Tc Server › Lifecycle은 Assigning·Assigned만, Assigned User에 계정 입력 → Search → PID가 AW에서 본 것과 같은 서버 선택.
3. **2. Logging 설정**
   SQL Logging, Profile, Show Bind Variables, Timing, To Journal File, Write Performance-only Journal Entries를 먼저 체크합니다.
4. **3. 재현**
   사용자가 해당 기능을 수행하고 로그아웃합니다.
5. **4. 수집·분석**
   ENT /tmp의 tcserver<PID>.syslog·.jnl(.pjl)·.fscproxylog를 받습니다. JournalWorkbench(별도 라이선스)로 Command Task Tree, SQL과 tcserver 시간 비율, Thread Timeline을 봅니다.

**전체 저널 (R&D 요청 시, ENT tc_profilevars → pool_manager 재기동)**

```
export TC_KEEP_SYSTEM_LOG=true
export TC_JOURNAL=FULL
export TC_JOURNAL_LINE_LIMIT=0
export TC_JOURNAL_PERFORMANCE_ONLY=2   # PJL. 풀 저널은 1
export TC_SQL_DEBUG=bJT                # 기록마다 BJPT·BJTP 표기가 다름
# 그 밖: API_JOURNAL=FULL, TC_SLOW_SQL=1, TC_TRACEBACK=ON, TC_Journal_Modules=ALL
sudo systemctl stop pool_manager && sudo systemctl start pool_manager
```

> ⚠️ **주의** 전체 저널은 디스크와 성능에 부담이 큽니다. 수집이 끝나면 설정을 되돌리고 pool_manager를 다시 재기동하세요.

#### 서버 로그를 한 요청 단위로 모으기

**원문 기록**　자료에는 서버 syslog와 PJL 추출, Windows ITK 로그, 웹과 tcserver 양쪽을 확인한 사례가 있다. 업로드 시 tcserver에 흔적이 없었던 경우에는 웹 로그가 다음 확인 지점이었다.

**점검 순서**

1. **기준점**
   시각과 시간대, 화면 동작, 테넌트, 처리 노드, 대상 객체의 익명 표식을 먼저 남긴다. 사용자가 본 최종 오류와 서버에서 가장 먼저 발생한 예외를 구분한다.
2. **연결**
   웹 요청에 연결된 서버 프로세스를 찾아 같은 구간의 syslog와 저널을 비교한다. 변환은 요청 ID로 Client와 Module 파일을 연결한다. 로그 회전 직후라면 직전 파일도 포함한다.
3. **지원 전달**
   재현 전후의 필요한 구간만 보전하고 인증값과 실제 업무 데이터를 제거한다. 추가 추적을 켰다면 종료 시점과 복원한 설정, 수집 파일 위치를 내부 기록에 남긴다.

조회 예시입니다. 변수와 경로는 실제 환경에 맞추고 출력의 내부 정보는 보호하세요.

**영향 시간대의 로그 파일 찾기**

```
find "$LOG_DIR" -maxdepth 2 -type f \( -name '*.syslog' -o -name '*.pjl' -o -name '*.log' \) -mmin -30 -print
grep -F -- "$REQUEST_ID" "$APP_LOG" | tail -30
```

**OneNote 변환 PDF**

- 운영 합본 · 242–251쪽
- Configuration 합본 · 133쪽
- 에러_장애 합본 · 7, 50, 81쪽

**출처**

- OneNote › 운영 › log 및 pjl 파일 관련 (pjl 파일 추출하기, syslog 설정, 윈도우 ITK 로그, Journal log parameter)
- OneNote › 문서백업 › Journal File 생성 방법
- OneNote › Configuration › 기타2. 로그수집 설정

## 06 설치·업그레이드

<a id="upgrade"></a>

### 버전 업그레이드 (Linux, TEM)

_3일짜리 업그레이드 WBS, 사전 백업·설치 파일 준비, 서버별 업그레이드 순서와 사후 점검입니다. TC13 → TC14 업그레이드 기록이 기준입니다._

**이럴 때 봅니다**　Teamcenter 메이저·마이너 업그레이드를 계획하고 수행할 때

| 일차 | 작업 (시간) |
| --- | --- |
| 1일차 | FMS·Volume 1h → TC Application·Foundation 8h → 복제 서버 TC App 2h → TC Web App 2h → 복제 Web App 1h → Tomcat 1h |
| 2일차 | Solr 1h → 복제 Solr 0.5h → FTS Indexer 0.5h → 복제 0.5h → Dispatcher Server·Client 4h → Dispatcher 설정 1h → Business Model·Admin 데이터 배포 2h → Linux 서비스·crontab 1h → TcRA 8h |
| 3일차 | 기능 점검·데이터 마이그레이션, 전체 재인덱싱 6h |

1. **사전 1: 공통**
   서버 대역을 /etc/hosts.allow(ALL:<대역>)로 열어 둡니다.
2. **사전 2: 백업**
   서버마다 /teamcenter/Backup/<날짜>_<사유>에 tcdata, TC_ROOT, (VOL) volume, (웹) apache-tomcat를 tar로. ENT에서 DB를 sqlcmd COPY_ONLY로 백업.
3. **사전 3: 설치 파일**
   중앙 서버 /teamcenter/installMedia에서 scp: TC 기본 zip, 패치 zip, Microservice Framework zip, Active Workspace zip, (웹·TCR) Tomcat tar. Support Center 다운로드 링크를 복사해 서버에서 wget -O로 바로 받을 수도 있습니다(링크 만료 시간 있음).
4. **사전 4: 템플릿**
   ENT에 a2sp_lnx64_<빌드일시>, 계열사 템플릿, (있으면) 커스텀 패키지. 웹에 TcRA 패키지.
5. **SSO 끄기**
   ENT tc_profilevars SSO 3줄 주석 → pool_manager 재기동(“SSO” 주제).
6. **License Server**
   필요하면 Siemens License Server를 새 버전으로 먼저 올립니다(예: v11 → v2.2.1).
7. **서버별 공통 패턴**
   ① 기존 $TC_ROOT/install/configuration.xml을 현재 서버 정보로 ② ~/.bash_profile에서 TC_ROOT·TC_DATA·alias 정리 ③ 서비스 중지 ④ 새 패치 미디어의 tem.sh로 업그레이드.
8. **순서**
   VOL(FSC 재설치·FSC 마스터가 그대로인지) → ENT(make_user로 infodba 비밀번호 재설정 후 TEM, 마이크로서비스 hosts·Docker 배포) → RES·TCR(ENT의 TC_ROOT·TC_DATA를 복사해 tc_profilevars 호스트만 고치고 TEM으로 FMS·Server Manager 삭제 후 재설치) → 웹(TEM, TcRA 패키지) → REST 웹(웹의 TC_ROOT 복사, insweb으로 tc.war 생성) → IDE(Solr) → IDX(-shutdown 후 TEM) → DIS(1번 서버 작업 후 복사해 2·3번).
9. **마무리**
   서버마다 systemctl 서비스 경로와 crontab 경로(TC13 → TC14)를 바꿉니다.

| 사후 점검 | 확인 |
| --- | --- |
| ENT | $TC_ROOT/container/*.yml의 extra_hosts에 모든 서버·로드밸런서 |
| 웹·REST 웹 | limits.conf(nproc 16384, nofile 165535), server.xml(maxThreads 700, server="TEXT" 등), setenv.sh 힙, IP 로그 |
| RES | serverPool.properties 타임아웃·warm 기준 |
| DIS | transmodule.properties |
| DB | 통계 갱신, 인덱스 리빌드 |

> 💡 **팁** 고객 SI 업그레이드 가이드의 순서: BMIDE(Windows) → VOL(FSC) → ENT → 웹 → 나머지. 원본에 단계별 동영상과 Siemens 업그레이드 가이드(14.3 → 2312 by DC PDF)가 첨부돼 있습니다.

> ⚠️ **주의** 원본 업그레이드 섹션 113~127쪽은 4장(Linux 업그레이드)을 그대로 복사한 페이지입니다. 4.4.10 DIS 하위 페이지는 화면이 로딩되지 않아 내용을 확인하지 못했습니다.

#### 서버별 작업 순서와 중간 중단점

**원문 기록**　긴 작업표는 복제 VM 정상화, 서버별 백업, 제품 갱신, 최종 Configuration을 분리한다. 같은 서버에 대해 사전 작업과 본작업이 두 번 나타나는 이유다.

**점검 순서**

1. **사전 완료선**
   6~93쪽의 복제 환경에서 기존 버전으로 먼저 정상 로그인을 확인한다. 95~105쪽의 역할별 백업과 DB·볼륨의 기준 시각, 복원 책임자를 한 작업표에 남긴다.
2. **제품 전환**
   라이선스와 VOL 이후 ENT·RES, 웹·TCR, IDE·IDX와 DIS의 순서를 따른 사례다. 각 역할의 설치 결과와 부분 실패를 기록하고 다음 대상에 파일을 복제하기 전에 원본 설치판을 확인한다.
3. **후속 구성**
   358쪽 이후처럼 컨테이너와 웹 설정, RES 배치와 Dispatcher를 되짚는다. DB 스키마가 이미 변경된 경우에는 바이너리만 되돌리는 계획으로 진행하지 않는다.

**OneNote 변환 PDF**

- 업그레이드와패치 006 · 6–105, 106–182, 212–285, 344–366쪽
- 업그레이드와패치 009 · 65–106쪽

**출처**

- OneNote › 업그레이드,패치 › 4.0 업그레이드 스케줄, 4.3 사전작업, 4.4 업그레이드, 4.5 사후 점검
- OneNote › 문서백업 › Upgrade Guide
- OneNote › 기타 › wget으로 설치파일 다운로드

<a id="upgrade-errors"></a>

### 2506·2512 업그레이드 오류 (Deployment Center)

_14.3.6 → 2506·2512를 Deployment Center로 검증할 때(2026-03~04) 난 오류와 조치입니다. 다음 버전 업그레이드 때 먼저 보세요._

**이럴 때 봅니다**　차기 버전 업그레이드 검증·리허설 때

| 오류 | 원인·조치 |
| --- | --- |
| 서비스 생성 실패 “schmgtwfd CreateService FAILED 1073 (already exists)” | 기존 14.3 Windows 서비스가 남아 있음 → sc delete "actionmgrd", "am_read_expression_manager", "Teamcenter Server Manager <Pool>", "subscripmgrd", "taskmonitor" 후 재실행 |
| DC “update operation on templates … not exist in DB” (Diagnostics #28) | wbs0workbreakdownstructure, ase0activeworkspacesyseng, crt1validationcontractaw, behaviormodeling, fgf0aw4gfoundation, bhm1behaviormodelingaw → 기존 버전에서 bmide_manage_templates -option=add -templates=<템플릿>으로 등록 후 재업그레이드 |
| “SOA URL property needs 4-tier Webtier URL” (Async Service Translator 진단 실패) | 원인 불명. 아무것도 바꾸지 않고 설치 스크립트를 다시 만들어 실행하니 통과 |
| DC Vault 서비스 설치·기동 실패 | OS 시스템 로캘이 한국어 (Siemens KB000177403) |
| DeployRunner exitCode 12 (bmide_comparator 단계) | 커스텀 템플릿(a2sp) 데이터 모델 정합성 문제 — 비즈니스 객체에 붙지 않은 커스텀 속성, 대상 없는 PropertyFormatterAttach, LOV 조건 오류. 업그레이드 전에 템플릿 정리 필요(해결 기록 없음) |
| modifyVolume “FMS Config error 256” | 14.3 FSC가 볼륨 변경을 인식 못함 → 14.3 FSC 중지 → fmsmaster_<FSC>.xml을 fmsmaster.xml로, FSC_<id>.xml을 fsc.xml로 복사 → FSC 기동 후 deploy 재실행 |
| Metadata cache upload 실패 (error 14112) | 위와 같은 FMS·볼륨 설정 문제 계열 |
| AW Indexing Service가 계속 STOPPED | 서비스가 아직 옛 TC_ROOT(14.3) 경로를 봄 → 서비스 실행 경로 정리 |
| awbuild가 “Building components”에서 멈춤 | KB000190945. set LOG_LEVEL=debug로 로그 확인, VM 메모리 확보, schemaLoader 오류면 awbuild.cmd의 COMPONENT_BUILD_HTML=false(DC의 Perform Component Build 해제와 같음) |
| “Cannot find module lodash” | aws2\stage의 node_modules와 package-lock.json 삭제 후 다시 빌드 (KB000191710) |
| 로그인 때 “License Server "" already exists” (Error 26033) | PFND0LICENSESERVER 테이블 확인 |

> ⚠️ **주의** 이 검증은 Windows 테스트 환경 기준입니다. 운영 업그레이드는 2027년 하반기 예정입니다(담당자 확인). 업무 리스트상 Teamcenter AI는 TC2412 이상, Teams 연동은 TC2312 이상이 필요합니다.

#### Deployment Center가 멈춘 단계 판정

**원문 기록**　14.3.6에서 2506·2512를 시험한 기록에 프로젝트 로드, SOA URL 입력, Vault, 메타데이터와 SERVICE 작업 실패가 나뉘어 있다. 최종 결과가 Failed여도 실패한 위치는 다르다.

**점검 순서**

1. **실행 전**
   프로젝트를 불러올 때 실패하면 템플릿 의존성과 기존 프로젝트 경로를 확인한다. SOA 주소 검증에서 멈추면 대상 환경·서비스 경로와 필수 속성의 누락을 확인한다.
2. **실행 중**
   DeployRunner가 실행한 단계명과 첫 오류, 마지막 성공 시각을 남긴다. 설치 도구의 실행 환경과 수동 쉘의 Java·사용 권한이 다르면 같은 명령도 다른 결과가 난다.
3. **재시도 전**
   메타데이터 파일 생성 실패와 서비스 시작 실패를 구분한다. 대상에 구성 일부가 만들어졌는지 확인하고 이전 세션의 재개 가능 여부와 백업 상태를 대조한다.

**OneNote 변환 PDF**

- 업그레이드와패치 002 · 2–18, 246–257쪽
- 업그레이드와패치 003 · 1–5쪽

**출처**

- OneNote › 업그레이드,패치 › 2. Trouble Shooting (14.3.6→2506·2512, 2026-03~04), 14. 설치에러

<a id="patch"></a>

### 패치 적용

_TC 패치(TEM Updates Manager)를 DEV → STG → PRD로 올리는 순서와 서버별 방법, 라이브러리 핫패치·마이크로서비스 패치입니다._

**이럴 때 봅니다**　솔루션 패치·핫패치를 적용할 때 (업무 리스트 “솔루션 패치 관리”)

1. **1. 설치 파일 준비**
   빌드 서버에서 Linux·Windows용 패치 파일을 받아 각 서버 installMedia에 둡니다.
2. **2. 백업**
   TC_ROOT, tcdata(IDX·VOL은 volume도) tar + DB COPY_ONLY 백업.
3. **3. ENT**
   패치 install 폴더를 $TC_ROOT/install에 덮어쓰고 TEM › Maintenance › Updates Manager로 적용합니다.

   ```
   cp -rf /teamcenter/installMedia/Tc14.3.0_patch_N_install/* $TC_ROOT/install/
   $TC_ROOT/install/tem.sh
   ```
4. **4. RES·TCR**
   ENT에서 끝난 TC_ROOT·tcdata를 tar로 받아, 기존 폴더를 *_old(또는 TC14_RES)로 옮기고 풉니다. configuration.xml의 ENT 호스트명을 자기 호스트로 바꾸고(마이크로서비스 관련은 그대로), pool_manager·fsc를 내린 뒤 TEM으로 FMS·Server Manager를 지우고 다시 설치합니다. /tmp의 남은 V14* 파일은 지웁니다.
5. **5. IDE·IDX**
   install 덮어쓰기 → Solr·Zookeeper·인덱서 중지 → tem.sh Updates Manager.
6. **6. DIS (Windows)**
   TC14·tcdata·Dispatcher 백업 → D:\installMedia\…patch_N_install을 D:\Siemens\TC14\install에 덮어쓰기 → ENT·RES·TCR pool_manager 중지, Dispatcher Client·Module·Scheduler 종료 → install\tem.bat(관리자 권한).
7. **7. 웹 티어**
   TC나 마이크로서비스를 패치하면 웹 티어도 맞춰야 합니다. Windows는 insweb.bat으로 웹 애플리케이션을 수정·재생성.

- AW 클라이언트를 다시 설치할 때 고르는 기능: AW Gateway, AW Client, Active Collaboration, AW Assistant, AW Visualization 2D Viewer, Audit, Document Management, Logical Object 등(원본 캡처 참고).
- 라이브러리 핫패치 예(2023-11 Typed Global Search): ENT·RES·TCR 1·2번의 lib/libawp0aws2.so를 백업하고 빌드 서버 hotpatch 폴더의 .so를 복사.
- 마이크로서비스 패치 예: Gateway 1.7.6 → 1.7.9(SSO 무한 로그인), darsi·tcgql 버전 업(“Microservice·Docker” 참고).
- 패치 뒤 TcIdSortPath를 다시 적용합니다(RHEL 8.9).
- 패치 뒤 BMIDE가 “No application id has been found”로 안 뜨면 workspace 디렉터리를 다시 만듭니다(KB PL8640798).

> 💡 **팁** 원본에 TC 14.3.0.2 & AW 6.3.2 패치 가이드, Windows 14.3.6 → 14.3.11 가이드(다른 담당자 작성) 슬라이드가 있습니다.

#### 한 번의 패치를 역할별 완료표로 관리하기

**원문 기록**　DEV 자료에는 ENT·AW·IDX·Dispatcher가 있고 STG에는 VOL, RES, TCR와 웹, IDE가 추가된다. DEV에서 성공한 순서만으로 STG 전체 반영을 판단할 수 없다.

**점검 순서**

1. **준비**
   기존 빌드, 적용 패치, 템플릿, 웹 패키지, 이미지 태그와 OS별 보완분을 적는다. 패치 대상이 아닌 로컬 설정까지 덮어쓰는지 비교한다.
2. **적용**
   기준 서버에서 만든 결과와 복제 대상의 역할 차이를 확인한다. ENT와 RES의 Pool 이름, TCR 연결, IDE 노드 정보, DIS 번역기 배정은 각각 보전한다.
3. **기능 점검**
   설치 버전 표시 외에 AW 재로그인 반복, Typed Global Search, Dispatcher와 자체 REST 기능을 재현한다. OS 의존 실행 파일의 호환성도 다시 확인한다.

**OneNote 변환 PDF**

- 업그레이드와패치 007 · 2–20, 21–50, 80–105쪽
- 운영 합본 · 212–225쪽

**출처**

- OneNote › 업그레이드,패치 › 5. Patch (5.1 Linux DEV, 5.2 Linux STG, 5.3 Windows, 5.4)
- OneNote › 운영 › Typed Global Search 관련 패치, SSO 무한로그인 패치, darsi·tcgql 버전업데이트
- OneNote › 에러_장애 › BMIDE 실행 시 No application id

<a id="os-upgrade"></a>

### OS 교체 (RHEL 7.9 → 8.9)

_OS 메인터넌스 종료로 2025년에 진행한 작업입니다. 인프라가 RHEL 8.9 이미지로 디스크를 바꾸고, 이쪽은 서비스·마이크로서비스·crontab을 다시 올리는 하루짜리 작업표입니다._

**이럴 때 봅니다**　OS 업그레이드·디스크 교체 작업 때

| 단계 | 내용 | 담당 |
| --- | --- | --- |
| 0 사전 | RHEL 8.9 이미지로 디스크 생성 (웹·ENT·RES·REST 웹·IDE·IDX·VOL) | 인프라 |
| 1 시스템 중지 09:00 | 서비스 중지 | Siemens |
| 2 백업 | VM 디스크, Filestore | 인프라 |
| 3 디스크 교체 | VM 중지 후 교체 | 인프라 |
| 4 내부 설정 | NAS 마운트, Scouter 에이전트, CMS 모니터링, 로그 수집 | 인프라 |
| 5 솔루션 설정 | 공통(hosts, ~/Siemens 로그 폴더 삭제, SSH 키) / VOL(서비스) / ENT(서비스, 마이크로서비스, Admin 리포트 스크립트, crontab) / 웹(서비스, 마이크로서비스, Management Console, crontab) / RES(서비스, crontab) / REST 웹(서비스, Management Console, crontab) / IDE·IDX(서비스, crontab) / 빌드 서버(authorized_keys, known_hosts) | Siemens |
| 14 시스템 기동 16:20 |  | Siemens |
| 15 기능 점검 |  | 운영 |

1. **공통**
   빌드 서버 known_hosts와 hosts 갱신 → 기존 사용자 설정 사본 보전 → 빌드 서버 /home/infodba/startup을 받아 ./init_startup_scripts.sh <서버 유형>(“서비스 스크립트와 crontab”).
2. **ENT**
   TcIdSortPath 갱신 → 서비스 등록 → 리포트 스크립트 복사 → 마이크로서비스 이미지 untag 후 $TC_ROOT/microservices/<서비스>/<서비스>.tar를 docker image load로 다시 적재 → 태그·배포.
3. **웹**
   서비스 등록 → Gateway 이미지 load → 레지스트리 인증(gcloud auth configure-docker) → tag·push·pull → docker stack deploy -c $TC_ROOT/container/gateway.yml tc → Management Console 서비스(TC_MgmtConsole-service를 /etc/init.d/mgmt_console로, RUN_AS_USER 수정).
4. **RES·REST 웹·IDE·IDX**
   서비스 등록, TcIdSortPath, crontab(“서비스 스크립트와 crontab”의 서버별 표).

> 💡 **팁** 2025년에 진행했습니다(담당자 확인). 배경은 OS(RHEL 7) 서비스 메인터넌스 기간 종료입니다. 원본 작업표 페이지에는 2025-05와 2026-03 두 날짜가 붙어 있습니다.

> 💡 **팁** OS 교체 뒤 가장 흔한 문제는 TC 실행 파일 glibc 오류입니다(“Pool Manager·tcserver”의 TcIdSortPath).

#### OS 교체 뒤 실행 환경이 달라진 곳 확인

**원문 기록**　공통 초기화 외에 ApacheDS·FSC 등 서비스 정의를 옮기는 절차가 남아 있다. 실행 파일을 보전해도 라이브러리, 서비스 유닛이나 예약 작업이 달라질 수 있다.

**점검 순서**

1. **교체 전**
   서비스별 실제 시작 명령, 실행 주체, 환경 파일, 마운트와 한도, crontab을 수집한다. 새 OS에서 유지할 것과 재생성할 것을 나눈다.
2. **전환 후**
   등록된 유닛과 부팅 시 활성 상태, 의존 마운트, 실제 JVM과 네이티브 라이브러리를 비교한다. tcserver가 준비 상태가 되지 않으면 glibc와 TcIdSortPath 조치 이력을 확인한다.
3. **다음 부팅**
   수동 기동 성공만으로 인계하지 않는다. 무인 기동 후 모니터링 수집, 첫 세션 할당과 스케줄의 단독 실행을 확인한다.

조회 예시입니다. 변수와 경로는 실제 환경에 맞추고 출력의 내부 정보는 보호하세요.

**교체 전후 동일한 항목을 비교**

```
cat /etc/os-release
getconf GNU_LIBC_VERSION
systemctl list-unit-files --type=service | grep -Ei 'pool|fsc|tomcat|tcra|solr'
systemctl show "$UNIT" -p FragmentPath -p LimitNOFILE -p After
```

**OneNote 변환 PDF**

- 업그레이드와패치 008 · 1–45쪽
- 운영 합본 · 219–225, 302–308쪽

**출처**

- OneNote › 업그레이드,패치 › 10. OS 업그레이드 (Common, 서버별)
- OneNote › 운영 › OS 업그레이드 Task (2025-05), TcIdSortPath 관련 (2025-04)

<a id="install"></a>

### 새로 설치·구성할 때

_Deployment Center 설치 스크립트, Docker registry, Management Console 서비스 등록, BMIDE 배포 같은 구성 작업과 설치 오류 모음입니다._

**이럴 때 봅니다**　신규 환경 구성(업무 리스트 “신규 환경 구성”), 컴포넌트 추가 설치 때

1. **Deployment Center 스크립트로 서버 설치**
   각 서버 /etc/hosts에 서버·LB 별칭 → DC 서버 repo에서 .bash_profile 복사 → /teamcenter/deploy에 DC가 만든 deploy_<vm>.zip을 받아 풀고 ./deploy.sh -diagnosticChecks로 먼저 점검 → ./deploy.sh -dcusername=… -dcpassword=… -softwareLocation=/teamcenter/installMedia. 웹 서버는 /teamcenter/java에 JDK를 먼저 둡니다.
2. **내부 Docker registry**
   Microservice Framework의 additional_applications/docker_registry → getDockerRegistry.sh → 이미지 load → openssl로 인증서 생성(3650일, subjectAltName) → /etc/docker/certs.d/<호스트>:5000/ca.crt.
3. **Management Console 서비스 등록**
   Karaf 콘솔에서 wrapper를 설치해 서비스로 만듭니다.

   ```
   cd $TC_ROOT/mgmt_console/container/bin; ./trun
   feature:install wrapper
   wrapper:install -s AUTO_START -n TC_MgmtConsole -d TC_MgmtConsole -D "Teamcenter Management Console"
   # bin/TC_MgmtConsole-service 를 /etc/init.d/mgmt_console 로 복사 → RUN_AS_USER 수정 → enable/start
   ```
4. **commandprediction (AW Assistant)**
   TEM에서 기능 선택 후 Predictive UI Microservice 설정에 DB(MSSQL) 정보와 PredictiveDB 계정을 넣습니다. DB 권한 오류는 “Microservice·Docker” 표 참고.
5. **BMIDE 템플릿을 Windows → Linux로**
   $TC_ROOT/bmide/workspace/<버전> 생성 → bmide.sh 실행(첫 실행 오류면 workspace/config/.baseConfigIniTimestamp 삭제) → Windows에서 컴파일한 a2sp를 workspace로 복사 → Import › Business Modeler IDE Template Project → ProjectInfo.xml을 Linux 경로로 → 패키징. 자동화판은 Jenkins build_packing_asset.sh.

- 클라우드 VM 기본 호스트명(ip-…internal 형태)이면 TC 설치가 잘 안 됩니다 → hostnamectl set-hostname --static으로 영구 변경.
- insweb 화면 한글이 깨지면 export LC_ALL=en_US.utf8.
- Windows 설치 오류: TcExcelAddin.dll.config.template missing → KIT의 OfficeClient 파일을 %TC_ROOT%\OfficeClient로(KB PL8555128) / TC2312 translator.xml missing → Module\conf\translator.xml 지정(KB PL8772658) / “Security file creation failed” → 미디어의 tc\bin.zip을 TC_ROOT\bin에 / awbuild Module not found → TEM에서 관련 AW 기능 추가(KB PL8783415).
- Windows 테스트 환경 무한 로그인: WebTier 주소 오타(“http:/” 슬래시 누락), “Internal-AWS2-… is not registered” → AW 설치 파일의 tc/data.zip을 tcdata에 복사(기존 파일 건너뜀).
- Windows IPv6 비활성화(FSC 2606), Hyper-V 실습 VM 해상도(grubby video=hyperv_fb) 메모도 원본에 있습니다.
- Rich Client가 없는 Bastion에 RAC 설치: SSH·Java 설치, hosts 등록(원본은 헤더만).

> 💡 **팁** 원본 설치 섹션 1~62쪽은 개인 랩·프리세일즈용 Windows·Linux 설치 실습(TEM·DC·Oracle, RHEL 9, MSSQL 2022, 오류 기록)입니다. 이 사이트에는 L사 운영에 필요한 부분만 옮겼습니다.

#### Linux 설치 중 오류를 선행 조건별로 분류하기

**원문 기록**　TEM과 Deployment Center 실습, DB별 설치가 한 PDF에 섞여 있다. 호스트 이름, 4544 연결, Docker 공간, ODBC와 POM, X11, AW 빌드 메모리 사례를 구분한다. 별도 001번에서 Windows·Oracle은 첫 장, Linux TEM은 139쪽, Deployment Center는 211쪽, STG 스크립트는 271쪽, AW는 285쪽부터다.

**점검 순서**

1. **실행 환경**
   OS와 DB 종류, 제품판과 설치 도구를 먼저 적고 같은 조합의 기록을 고른다. 그래픽 실행 오류는 미디어 스캔과 DB 연결을 시작하기 전 단계에서 확인한다.
2. **설치 단계**
   DB 파일 생성과 ODBC 연결을 통과했는지 확인한다. POM 설치 실패가 뒤따르면 첫 DB 오류부터 해결한다. 컨테이너 저장공간과 프론트엔드 빌드 메모리도 별도로 측정한다.
3. **최소 시험**
   FSC와 서버 연결, 객체 생성·조회, AW 인증과 소형 첨부 등록을 확인한다. 성공한 설치 로그와 후속 사용자화 적용 전의 기본 구성을 기준본으로 남긴다.

**OneNote 변환 PDF**

- 설치 및 서버축소 005 · 2–79, 119–146, 197–215, 272–295쪽
- 3. 설치 및 업그레이드 002 · 1–10쪽
- 3. 설치 및 업그레이드 001 · 1–2, 139, 210–211, 271, 285쪽

**출처**

- OneNote › 설치 및 서버축소 › 2.4 Installation STG script, 2.5 Docker Registry, 6. BMIDE 배포, 7.4 Docker 서비스 설치, 7.8 Management Console 서비스 등록
- OneNote › 에러_장애 › 1.11 설치 시 에러, AW 로그인 관련 (Windows)
- OneNote › 기타 › HOST_NAME 변경

<a id="dev-env"></a>

### 개발 환경 (BMIDE·ITK)

_공통 BMIDE 프로젝트(a2sp) 빌드 순서, CLI 빌드 스크립트, TC2606 ITK 개발환경 구성입니다._

**이럴 때 봅니다**　템플릿을 직접 빌드·배포하거나 ITK 개발 환경을 새로 꾸밀 때

1. **a2sp 빌드 (BMIDE 화면, 2026-04 기록)**
   build·Generated Source(A2Qms* 등)·output 폴더 삭제 → Generate extension code → C++ 코드 생성 → Clean → FMEA makefile 수정(build/A2Fmea/makefile의 ** 자리에 A2FMEA_CXXS) → 빌드(보통 30분 이상) → 소프트웨어 패키지 생성 → TEM으로 배포.
2. **CLI 빌드 (Jenkins가 쓰는 build_packing_asset.sh)**

   ```
   cd $BMIDE_WS
   $TC_ROOT/bin/bmide_generatecode.sh -templateProj=... -templateDeps=$TC_ROOT/bmide/templates -srcDir=src/server -gensrcDir=output/generated -createMakefiles -serviceLibs=all
   make -f makefile.lnx64 clean all
   $TC_ROOT/bin/bmide_generate_package.sh -projectLocation=... -packageLocation=output/packaging/full_update -codeGenerationFolder=output/lnx64 -softwareVersion=<버전>
   ```

1. **TC2606 Windows ITK 환경 (2026-09)**
   Visual Studio Professional 2022(17.14)에 “.NET desktop development”, “Desktop development with C++” 워크로드. .NET 8 SDK 필요.
2. **컴파일러 환경**
   새 CMD에서는 cl·cmake를 못 찾습니다. TC 환경을 불러온 뒤 vcvarsall을 호출합니다.

   ```
   set TC_ROOT=...
   set TC_DATA=...
   %TC_DATA%\tc_profilevars
   call "...\VC\Auxiliary\Build\vcvarsall.bat" amd64
   ```
3. **샘플로 확인**
   TEM에서 sample 기능 설치 → %TC_ROOT%\sample\utilities에서 MSDEV_HOME 지정 → ..\compile -DIPLIB=none <샘플>.cxx → ..\linkitk → exe 생성 확인(LNK4099 PDB 경고는 무시 가능).

- 공통 BMIDE에서 고르는 템플릿: AW 계열, APQP Program Management, Audit, Authorization, Change Management, Classification, Control·Inspection Plan, FMEA 데이터 모델, Issue 등(원본 2026-03 목록).
- 개발 PC 권장(2022 위키): Windows 10 Pro + Hyper-V, BMIDE·VS Code·Git, i7 10세대 이상, RAM 32GB, SSD 512GB.
- Siemens 공식 교육 “Customize Teamcenter”(ITK 프로그래밍, 2024-01) 자료와 BMIDE 공개 강좌 PDF가 원본 교육 섹션에 있습니다.

#### 2606 로컬 빌드에서 실제 배포까지

**원문 기록**　Visual Studio와 Windows SDK, x64 구성과 ITK 프로젝트 화면이 남아 있다. BMIDE 코드 생성과 로컬 컴파일, 실제 서버 로딩은 독립적으로 성공 여부를 확인한다.

**점검 순서**

1. **로컬 기준**
   대상 설치판에서 제공하는 헤더·라이브러리와 SDK, 컴파일러 버전, Debug 또는 Release 대상과 x64 여부를 기록한다. 다른 Teamcenter 설치본의 경로가 먼저 잡히지 않았는지 확인한다.
2. **생성·빌드**
   템플릿 의존성을 확인하고 생성 소스와 직접 수정한 소스를 구분한다. 생성 시점과 컴파일 로그, 링크 단계의 누락 심볼을 확인한 뒤 결과 파일 목록을 만든다.
3. **배포 확인**
   검증 서버에서 로딩한 라이브러리와 로컬 산출물을 대조한다. 확장이 실행되는 대표 Action을 호출하고 반환값과 서버 로그를 확인한다.

**OneNote 변환 PDF**

- 개발 합본 · 1–11쪽
- 설치 및 서버축소 010 · 1–32쪽
- 운영 합본 · 2–17쪽
- 배포 합본 · 33–41쪽

**출처**

- OneNote › 운영 › a2sp build 및 배포 방법 (2026-04), 공통 자산화 BMIDE Template
- OneNote › Configuration › 01.build_packing_asset.sh
- OneNote › 개발 › 2606 개발환경
- OneNote › 문서백업 › 개발 환경 구성
- OneNote › 교육

<a id="sizing"></a>

### 사이징·튜닝 기준

_테넌트별 서버 대수와 축소 운영 기준, Tomcat·Pool·Dispatcher 튜닝값, 사용자 증가 때 사양 산정 기준입니다._

**이럴 때 봅니다**　성능 개선 요청, 계열사 사용자 증가, 사양 조정 검토 때

| 설계 대수 (전체 / 축소 운영) | ENT | EWEB | RES | RWEB | VOL |
| --- | --- | --- | --- | --- | --- |
| 테넌트1 PRD | 8 / 2 | 4 / 2 | 4 / 2 | 2 / 2 | 2 / 2 |
| 테넌트2 PRD | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 |
| 테넌트3 PRD | 4 / 2 | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 |

IDE 3, DIS 3, LIC 3은 축소해도 그대로입니다. STG는 축소 운영 때 각 1대(IDX 2/1). 위 표는 2023 위키 기준이고, 2025~2026 축소 이후 구조는 “서버 축소·사양 조정 이력”을 보세요.

| 튜닝 항목 | 값 |
| --- | --- |
| Tomcat maxThreads | 웹 700, REST 웹 500 (2023-08 PMS “전체 펼치기 + 드래그 페이징” 대응으로 270→700, 220→500 상향). TcRA maxConnections 1000 |
| jetty maxThreads | ENT 800, RES 600, TCR 200~800 |
| PROCESS_MAX | ENT 400 / RES 300 / TCR 200 |
| Dispatcher MaximumTasks | DIS1 20 / DIS2 20 / DIS3 80 (켜진 번역기 maxlimit 합보다 크게) |
| 힙 | 웹 Tomcat 12G/8G, REST 6G, Pool mgrenv 4G, Solr 12G/4G·인덱서 6G/3G(2025-07 조정 후) |

- 운영 중 Dispatcher 한도 변경: 모니터링으로 서버별 진행 작업 확인 → Client Pause → 진행 작업 완료 대기 → maxlimit 조정 → Module 재시작·Pause 해제.
- 사양 산정 원칙: 오픈 시점보다 Named User가 30% 이하로 늘면 이 기준으로 산정, 그 이상·신규 구축·컴포넌트 추가는 Siemens ATS 컨설팅.
- 사용자 1명당: ENT 1~2GB(tcserver 기준, 무거운 작업은 1GB 이상), DB 60MB, 웹 티어 0.75MB. 인덱서는 데이터 양에 따라.
- 참고(테넌트1, 절대 기준 아님): 3만 명의 25% 동시 7,500명 + 여유 → 1만 명 기준 ENT 48vCPU/384GB ×2, 웹·RES·REST 웹 16/64 ×2, IDE 32/169 ×3, DIS 16/64 ×3, DB 64/256 ×2.
- Parameter 가이드(Siemens): PROCESS_TARGET은 예상 동시 tcserver 수, PROCESS_MAX는 동시 tcserver + Dispatcher·연계 세션 + 여유. PLMXML_LOG_FILE_CONTENT=basic, RAC_EXPAND_BELOW_BATCH_SIZE=-1 권장.

> 💡 **팁** 원본 아키텍처 섹션에 Siemens 사이징 자료(Sizing Estimator 엑셀 3종, ServerSizing V5.0, Infra Questionnaire, Platform Matrix 2312~2512)가 첨부돼 있습니다.

#### 산정표를 실제 검증 조건으로 옮기기

**원문 기록**　제안 단계의 서버 산정 자료와 실제 사양 조정 표는 목적이 다르다. 사용자 수가 같아도 대량 조회·검색·파일 변환·배치가 겹치는 비율에 따라 병목이 달라진다.

**점검 순서**

1. **입력 기준**
   등록 인원, 실제 업무 세션, 최고 동시 세션과 시간대별 작업량을 구분한다. 대형 첨부와 PDF 변환 수, 색인·보고 배치 시간도 같은 기간으로 맞춘다.
2. **역할별 검산**
   ENT·RES의 가용 tcserver와 메모리, SQL 대기, VOL의 I/O, IDE 쿼리 지연, DIS의 대기열을 함께 기록한다. 한 노드가 빠졌을 때 남는 처리 여유도 본다.
3. **비교 표본**
   축소 전후의 요일·업무 조건을 맞춰 최초 응답과 지연 상위 구간을 비교한다. 제안서 수치를 현재 운영 용량이나 서비스 보장 수치로 사용하지 않는다.

**OneNote 변환 PDF**

- 아키텍처 합본 · 2–24, 29–42, 98–101쪽
- 운영 합본 · 405–407쪽

**출처**

- OneNote › 문서백업 › Scale In/Out, Scale Up/Down, On-boarding 인프라 스펙 구성
- OneNote › 아키텍처 › Teamcenter Parameter Setting, Server Sizing 첨부
- OneNote › 운영 › 비용절감을 위한 PRD 서버 스펙조정 (2025-07)

## 07 Teamcenter AI

<a id="ai"></a>

### Teamcenter AI 검증 환경

_AWS GPU 서버에 Ollama·OpenSearch를 올려 Teamcenter 문서 Q&A를 시험한 기록(2026-09)과 운영 도입 전제 조건입니다._

**이럴 때 봅니다**　고객이 Teamcenter AI 도입을 물을 때, 검증 환경을 다시 만들 때

| 구성 | 내용 |
| --- | --- |
| 서버 | AWS Windows GPU 인스턴스 (g6e.xlarge / g6.xlarge). AWS CLI로 NVIDIA 드라이버를 받고 VC++ 재배포 패키지 설치 |
| LLM | Ollama. g6e는 Llama-4-Scout-17B-16E(GGUF UD-IQ3_XXS), g6은 qwen2.5:7b |
| 임베딩 | nomic-embed-text 또는 bge-m3 |
| 벡터 검색 | OpenSearch 2.16.0 (Windows, single-node, roles에 ml, 9200) |
| 인덱싱 | TcFTSIndexer의 embed 작업 |

**Ollama 환경 변수 (머신 단위, g6e / g6)**

```
OLLAMA_FLASH_ATTENTION=1
OLLAMA_KV_CACHE_TYPE=q8_0        # g6: q4_0
OLLAMA_CONTEXT_LENGTH=16384      # g6: 4096
OLLAMA_HOST=0.0.0.0:11434
OLLAMA_MAX_LOADED_MODELS=3       # g6: 1
OLLAMA_KEEP_ALIVE=-1
OLLAMA_NUM_PARALLEL=1
```

1. **OpenSearch**
   환경 변수(OPENSEARCH_HOME, PATH_CONF, JAVA_HOME, KNN_LIB_DIR)와 초기 관리자 비밀번호(OPENSEARCH_INITIAL_ADMIN_PASSWORD=<관리자 비밀번호>) 설정 → install_demo_configuration → opensearch.yml(single-node, network.host 0.0.0.0) → curl로 기동·_cat/plugins 확인.
2. **인덱스·임베딩**

   ```
   runTcFTSIndexer -task=objdata:sync -stop
   runTcFTSIndexer -task=objdata:clear
   runTcFTSIndexer -task=objdata:index
   runTcFTSIndexer -task=objdata:embed
   ```
3. **Knowledge Base**
   AW Advanced Search로 Dataset Type=PDF 저장 검색을 만들고(다른 사용자 보기 허용) → Preference TC_AI_knowledge_bases = <KB 이름>:<저장 검색 이름>;<작성자> (예: PDF_Knowledge:PDF_Knowledge_bases;infodba).

- 저장 검색 결과가 0건이면 embed도 0건입니다.
- 로그에 “Knowledge Bases from arguments are : []”가 나오고 기본 Default_KB1만 조회되면 Preference가 적용되지 않은 것입니다.

> ⚠️ **주의** 운영 도입 전제(업무 리스트): TC2412 이상 업그레이드(온프레미스 구성 필수), 커스텀 소스 업그레이드 선행, OpenSearch·Ollama용 추가 인프라, Indexing 구성. File Contents Indexing도 사이징·기술 검증이 필요한 별도 과제입니다.

#### 검색·임베딩·응답 생성을 따로 검증하기

**원문 기록**　실습 자료에서는 Ollama와 임베딩 모델, OpenSearch, TcFTSIndexer 및 Knowledge Base 설정이 이어진다. 모델이 실행돼도 대상 객체가 지식 검색에 들어갔는지는 별도 확인이 필요하다.

**점검 순서**

1. **준비**
   권한이 정해진 시험 문서에 고유한 문구를 넣고 원래 Teamcenter 검색에서 해당 문서와 개정을 찾는다. 시험 데이터와 운영 데이터를 섞지 않는다.
2. **검색 확인**
   색인 완료 뒤 대상 컬렉션과 문서 수를 확인한다. Knowledge Base의 대상과 임베딩 완료 여부를 확인하고 질문에 대응하는 원문이 실제 검색되는지 본다.
3. **응답 평가**
   원문과 개정에 맞는 답변인지, 변경 후 갱신되는지 확인한다. 같은 질문을 권한이 없는 역할에서도 시험해 제목과 본문이 노출되지 않는지 점검한다.

**OneNote 변환 PDF**

- AI 합본 · 1–4, 12–20, 26–34쪽

**출처**

- OneNote › AI (2026-09-07)
- OneNote › 아키텍처 › L사 아키텍처 업무 리스트 (Teamcenter AI 지원)

## 08 원본 찾아가기

<a id="onenote-map"></a>

### OneNote 원본 지도

_아래 표의 괄호는 기존 OneNote 메모 기준입니다. 상세 절차에는 Google Drive PDF의 파일 번호와 쪽수를 별도로 표시했습니다._

**이럴 때 봅니다**　사이트에 없는 세부(캡처·동영상·첨부)를 원본에서 찾을 때

| 기존 OneNote 섹션 (쪽) | 내용 | 사이트 주제 |
| --- | --- | --- |
| 운영 (164) | 서비스 기동, Pool Manager, 인덱스, Dispatcher, Solr, Docker, Tomcat, 라이선스, 사용자, 세션, SSO, 모니터링, 메일, DR 전환, 사양 조정, 보안 조치 | 02 매일 운영, 04 서버별 구성, DR 전환 |
| 배포 (35) | 브랜치·핫픽스 전략, STG·운영 배포 방법, 컴포넌트별 배포, 수동 배포 | 03 배포 |
| 에러_장애 (81) | Pool Manager·Tomcat·Dispatcher·Docker·인덱서·AW 로그인·FSC·인터페이스·배포·설치·Rich Client·SSO 오류 | 증상별 장애 목차, 배포 오류 모음 |
| TCRA (69) | 구성, 설치, 업그레이드, 운영, 라이선스, 트러블슈팅 | TcRA |
| 문서백업 (57) | 설치·업그레이드 가이드, SSO 문서, 점검표, 복제 절차, 스케일 기준, 저널 가이드 | 서비스 점검표, 복제 VM 정상화, 사이징·튜닝 기준 |
| Configuration (92) | 서버별 설정 파일, 주요 설정, SSO, 로그 수집, Jenkins 파이프라인·Ant XML, 서버별 TEM 기능 | 경로·설정 파일 지도, Jenkins, 배포가 서버에서 하는 일 |
| 아키텍처 (54) | 업무 리스트, Hardware Information·PORT_INFO, 사이징 자료, 아키텍처 문서 | 시스템과 서버 구성, 접속 경로와 포트, 인수인계서 |
| 설치 및 서버축소 (155) | 설치 실습, DC 스크립트, 서버 축소 런북, SSO 설치, 기타 구성 | 서버 축소·사양 조정 이력, 새로 설치·구성할 때, SSO |
| 업그레이드,패치 (127) | 2506·2512 오류, Windows·Linux 업그레이드, 복제 VM, 패치, OS 교체 | 06 설치·업그레이드, 복제 VM 정상화 |
| 기타 (36) | 전임자 인수인계 메모, Docker·Linux 명령, Gateway 자동 로그아웃, 구독 메일 | 여러 주제에 나눠 반영 |
| 교육 (39) | Siemens “Customize Teamcenter” 교육, BMIDE 공개 강좌 | 개발 환경 |
| Project (9) | L사 운영 외 사업(외부 고객) 기록 | 반영 안 함 |
| 자주쓰는 기능 (1) | 운영 명령 치트시트 | 서비스 기동·종료 순서, Pool Manager |
| AI (2) · 개발 (1) · 제안서 (2) | AI 검증, TC2606 개발환경, 타사 제안(비공개) | Teamcenter AI, 개발 환경 |

> ⚠️ **주의** Old 섹션은 열람 범위에서 뺐습니다. OneNote 원본은 후임자에게 따로 공유하지 않으므로, 이 지도는 원본이 무엇을 담고 있었는지 기록한 것입니다. 원본에만 있는 캡처·동영상·첨부가 필요하면 인계 기간에 직접 전달하세요.

#### OneNote 변환 PDF에서 작업 원문 찾기

**원문 기록**　파일명 끝에 ‘전체’가 붙은 합본 안에서는 개별 문서마다 인쇄된 쪽 번호가 1부터 다시 시작한다. 아래 상세 절차의 합본 쪽수는 PDF 뷰어가 표시하는 처음부터의 순서다.

**점검 순서**

1. **배포 예**
   Configuration 합본 137쪽에서 TC Jenkinsfile을 찾고 150쪽 속성, 155쪽 빌드, 177쪽 준비, 182쪽 제품 반영과 195쪽 후처리로 이동한다.
2. **문제 발생 시**
   배포 합본 60쪽 이후의 산출물별 로그와 에러_장애 합본 89~93쪽의 실패 기록을 연결한다. 작업일과 실행 환경이 일치하는 사례부터 비교한다.
3. **설치 자료**
   개별 파일은 폴더와 파일명 앞 세 자리 번호로 찾는다. 제목이나 첨부 아이콘만 남은 곳은 그 화면의 실제 값이나 적용 성공을 근거로 삼지 않는다.

**OneNote 변환 PDF**

- 운영 합본 · 1–30, 369–399쪽
- Configuration 합본 · 134–204쪽
- 배포 합본 · 41–62쪽
- 에러_장애 합본 · 89–93쪽

**출처**

- OneNote “Teamcenter(NEW)” 섹션 목록 (2026-12-16~17 열람)

<a id="scope"></a>

### 이 자료의 범위와 한계

_무엇을 읽고 옮겼는지, 무엇을 일부러 뺐는지, 원본에서도 확인되지 않은 것이 무엇인지 밝혀 둡니다._

**이럴 때 봅니다**　이 사이트 내용을 근거로 작업하기 전에

- 기존 인계 메모와 Google Drive의 Teamcenter OneNote 변환 PDF를 대조했습니다. 20개 폴더의 합본 16개와 개별본 37개에서 본문을 추출했고, 업무별 근거는 각 상세 절차에 표시했습니다.
- 공개 사이트라 IP·호스트명·도메인·계정·비밀번호·키·암호화 문자열·라이선스 키, 담당자 실명, 고객 환경 코드, 외부 고객사 이름은 넣지 않았습니다. 고객사는 L사, 계열사는 테넌트1~3으로 적었습니다.
- 원본에 없는 값은 담당자에게 확인해 채웠고(아래 표), 그래도 모르는 값은 “확인 후 기입”으로 남겼습니다. 원본끼리 어긋나는 곳(DB 백업 시간 등)은 그대로 적었습니다.

| 별도 확인 범위 | 이유 |
| --- | --- |
| Windows·Linux 설치 실습 | 운영 적용 이력과 분리하고 설치 경로 및 장애 분류를 수록 |
| 교육 슬라이드, BMIDE 공개 강좌 | Siemens 교재라 위치만 안내 |
| 아키텍처의 타사 사이징 제안, 제안서, Project 섹션 | 다른 고객 정보 |
| Jenkins 설정 가이드 슬라이드, Apache Directory Studio 사용법 등 이미지 위주 페이지 | 판독 가능한 화면과 변경 지점을 중심으로 정리 |
| Drive 변환본 미확인 | 설치 및 서버축소 004 Windows 설치, 문서백업 008 서비스 매뉴얼은 파일 크기 제한으로 이 판에서 제외했습니다. |
| 업그레이드 섹션 113~127쪽 | 4장을 그대로 복사한 페이지 |
| 기타 섹션의 개인 페이지 | 인수인계와 무관한 개인 정보라 열람·기록하지 않음 |

| 원본에 없어 담당자에게 확인한 것 (2026-12-17) | 답 |
| --- | --- |
| 서버 축소·사양 조정 배경 | 비용 절감 |
| OS 교체 시점·배경 | 2025년, OS 서비스 메인터넌스 기간 종료 |
| 다음 운영 업그레이드 | 2027년 하반기 예정 |
| 레지스트리 새 서비스 계정 PRD 적용 | 2026-12-21 주 적용 예정 |
| Nagios(TSMA) | 사용 안 함 |
| 사용자 수·동시접속 | 1천 명 이상, 동시접속 약 100명 |
| OneNote 원본 공유 | 별도 공유 안 함 |

| 아직 확인이 필요한 것 | 관련 주제 |
| --- | --- |
| 축소 후 PRD 서버 수량(DIS·TCR 서버 유지 여부)과 후속 점검 결과 | 시스템과 서버 구성, 서버 축소 |
| 해결 기록이 없는 오류 5건 | 증상별 장애 목차 |

#### 인계 서명 전에 닫아야 할 확인 항목

**원문 기록**　서비스 재배치 표와 인력·사양 표, 과거 DR 훈련표는 기준일이 다르다. 구성표의 수량과 훈련에서 기동한 수량이 다르면 기준 시점을 먼저 비교한다.

**점검 순서**

1. **서버 수**
   운영 VM 대장과 실제 서비스 목록을 대조한다. DIS의 번역기 배정과 TCR의 별도 Pool 유지 여부를 확인하고 공용 장비를 각 테넌트에 중복 합산하지 않는다.
2. **담당 범위**
   운영인력 표의 기준일과 현재 인력 변동, 승인·연락 역할을 대조한다. 배포와 장애 대응의 최종 보고 주체가 같은지 확인한다.
3. **복구 범위**
   최근 복제 훈련의 기준 데이터와 실제 소요 시간, 외부 인터페이스 통제 범위를 확인한다. 미결 건에는 확인 자료, 책임 역할, 확인 예정일을 함께 기록한다.

**OneNote 변환 PDF**

- 설치 및 서버축소 007 · 1–15, 96–110쪽
- 설치 및 서버축소 009 · 85–109쪽
- 운영 합본 · 405–410, 435–439쪽

**출처**

- 이 사이트 작성 메모 (2026-12-17)
