# L사 Polarion 실무 인수인계서

_HANDOVER REPORT · POLARION_

공통 아키텍트가 담당하는 ALM 인프라 운영과 인계 범위를 정리했습니다. 운영 절차는 Polarion PDF 기록을, 조직과 업무 주기는 기존 인수인계서의 운영인력 표와 담당자 확인 내용을 기준으로 했습니다. 각 항목 끝에서 상세 절차로 이동할 수 있습니다.

| 항목 | 내용 |
| --- | --- |
| 대상 시스템 | L사 ALM (Siemens Polarion 클러스터) |
| 담당 역할 | 공통 아키텍트 (ALM 아키텍처 운영) |
| 운영 기록 | 2024.05 – 2026.11 |
| 작성 기준 | 2026-12-18 PDF 대조 · 12월 17일 담당자 확인분 반영 |

## 1. 수행 업무 범위 및 환경

> **작성 항목**　공식적인 담당 업무 명칭 및 역할 / 운영 조직의 인원 현황 및 고객 보고 체계 / 시스템: 시스템 명, 적용 솔루션, 시스템 구성(서버 수량·역할), 사용 고객(사용자 수·동시접속 수)

| 항목 | 내용 |
| --- | --- |
| 업무 명칭 | 팀센터 폴라리온 솔루션 인프라 운영 (L사 ALM 공통 아키텍트) |
| 역할 요약 (R&R) | 서비스 상태와 성능 분석, 제품 지원 요청, 라이선스 관리, Jenkins 배포 지원, 패치와 버전 전환, 구성 문서 갱신, 이미지·문서 변환 서버 운영 |

2025년 5월 운영인력 표 기준으로 ALM과 Teamcenter를 함께 맡는 조직은 총 8명입니다. 아래 표는 두 제품의 업무 범위를 구분한 것입니다.

| 구분 | 인원 | 소속 | ALM 관련 역할 |
| --- | --- | --- | --- |
| 리더 | 1 | 지멘스 | 솔루션 이슈 Escalation, 지멘스 내부 기술 지원 커뮤니케이션, IR 후속 F/U |
| 공통 Arch (인계 대상) | 1 | 지멘스 | ALM 아키텍처 운영 (Teamcenter 아키텍처 겸임) |
| ALM | 1 | 지멘스 | ALM 운영 |
| PMS·FMEA 개발 | 5 | 파트너 | Teamcenter 쪽 SSR·개발 담당 (ALM 직접 담당 아님) |

| 고객 보고 체계 | 내용 |
| --- | --- |
| 이슈·결함 | 고객 협업 공간에 영향 범위, 조치와 다음 확인일을 기록합니다. Support Center의 IR과 제품 결함·개선 요청(PR·ER)의 상태를 구분해 추적합니다. |
| 사용량 | 노드별 named 라이선스 로그인 기록을 매일 집계해 GCP DB에 적재 (과금·사용량 근거) |
| 정기 보고 | 매주 화요일 09:30 ALM 운영 정기회의에서 미결 이슈와 변경 일정 공유 |

시스템 개요

| 항목 | 내용 |
| --- | --- |
| 시스템 명 | L사 ALM (Polarion) |
| 적용 솔루션 | Siemens Polarion ALM, Apache httpd, Subversion, PostgreSQL, 이미지·문서 변환 서버. 22R2 → 2404 전환 및 2404 → 2606 작업 기록 |
| 인프라 | GCP TCP LB → Shared Services의 Apache → 애플리케이션 노드. 2606 전환 자료에서는 별도 시스템 DB로 Cloud SQL을 사용 |
| 환경 | 본사와 계열사의 운영(PRD)·검증(STG) 환경. 환경별로 버전, 노드 수, 데이터량과 전환 일정을 관리 |
| 사용자 수 | 약 1만 명 (2026년 12월 담당자 확인). 일별 로그인 집계와 구분 |
| 동시접속 수 | 약 100명 (담당자 확인, 2026-12) |

서버 수량은 2606 전환 자료의 한 환경 기준입니다. 설치 시점과 환경에 따라 수량이 달라집니다.

| 역할 | 수량 | 설명 |
| --- | --- | --- |
| Each Node | 2 | Polarion 애플리케이션 노드 (Apache + Tomcat + 로컬 PostgreSQL). 예전 구성은 노드 6대 |
| Shared Services | 2 + LB | httpd 로드밸런서, 공유 폴더(/polarion/shared), 사용자·access 파일 |
| SVN | 1 + LB | Apache + svnserve (Subversion 저장소) |
| Coordinator | 2 + LB | 라이선스, 클러스터 조정(ZooKeeper), Notification 서비스 |
| Shared DB | 관리형 | 시스템 데이터베이스. 노드별 로컬 PostgreSQL과 별도 관리 |
| 변환 서버 | 별도 | 이미지 변환(ImageMagick), 문서 변환 |

> 💡 **팁** 근거는 할일 004의 업무 목록, 설치관련 006의 전환 계획, 기존 운영인력 표와 2026년 12월 담당자 확인 기록입니다. 변경 전에는 환경별 자산 대장과 대조합니다.

**관련 절차**

- [담당 업무와 협업 범위](polarion-site-handover.md#role)
- [시스템과 서버 구성](polarion-site-handover.md#env)
- [접속 경로와 포트](polarion-site-handover.md#ports)
- [설치 경로와 설정 파일 지도](polarion-site-handover.md#paths)

## 2. 상시 업무

> **작성 항목**　업무명, 업무 설명, 발생 주기 (일·주·월·분기·반기·년, 필요 시 횟수) / 배포, 시스템 모니터링 보고, DR·장애 대응 훈련 등

| 주기 | 업무 | 수행 내용 | 완료 근거 |
| --- | --- | --- | --- |
| 매일 업무 전 | 서버 점검 | 서비스, 디스크, 공유 경로와 대표 문서 확인 | 노드별 점검표와 이상 항목 |
| 매일 상시 | 응답 지연 분석 | Scouter, main, GC 로그와 LB 분산 상태 대조 | 정상 구간 대비 지연 시간과 영향 범위 |
| 매일 00:15 | SVN 권한 백업본 정리 | 하루 지난 access 사본 이동 결과 확인 | 이동 건수, 미처리 파일과 디스크 여유 |
| 매일 05:00·10:05·15:05 | 사용량 보고 | 노드별 전날 로그인 추출 후 지정 노드에서 로그인·라이선스 순서로 적재 | 노드별 파일과 대상일 적재 결과 |
| 월요일 03:30·04:30 | 저장소와 로그 정리 | SVN pack, 로그 정리 순서로 배치 상태 확인 | 적용 환경의 종료 기록과 공간 변화 |
| 매주 화요일 09:30 | 운영 정기회의 | 장애, 지원 요청, 변경 일정과 잔여 조치 공유 | 결정 사항, 담당 역할, 다음 기한 |
| 격주 목요일 저녁 | 운영 배포 지원 | STG 검증본, Jenkins 대상, 수동 작업과 재시작 여부 대조 | 노드별 빌드와 사용자 확인 결과 |
| 연 1회 | 장애·DR 훈련 | 복구 지점과 복귀 절차를 인프라 담당과 시험 | 실측 소요 시간과 보완 과제 |
| 필요 시 | 제품 지원과 패치 | IR 후속 관리, 수정본 검증과 적용 | 같은 조건의 재현 결과와 빌드 번호 |
| 갱신·증설 시 | 라이선스 | 허용 인스턴스, 만료와 사용자 할당 점검 | 갱신 후 활성화와 로그인 결과 |
| 변경 시 | 문서 관리 | 서버 역할, 연계, 배치와 변경 사항 갱신 | 승인된 구성도와 변경표 |

> 💡 **팁** 자동 작업 시각은 일부 환경의 기록입니다. 기준은 설치관련 005의 사전 작업과 운영관련 002의 복제 점검표입니다. 실제 배포 시작 시각은 해당 회차의 승인 일정으로 정합니다.

**관련 절차**

- [업무 전 서비스 점검표](polarion-site-handover.md#check)
- [운영 일정과 인계 기록](polarion-site-handover.md#calendar)
- [정기 작업(crontab)](polarion-site-handover.md#cron)
- [격주 배포 전후 확인](polarion-site-handover.md#deploy-run)
- [로그인 집계와 사용량 보고](polarion-site-handover.md#usage)
- [라이선스 할당과 갱신](polarion-site-handover.md#license)

## 3. 비상시 업무

> **작성 항목**　업무 매뉴얼에 기재되어 있지 않으며 상시 발생하지 않는 업무 / 업무명, 업무 설명, 업무 요청 배경

접수 직후에는 발생 시각, 마지막 정상 시점, 영향 범위와 직전 변경을 기록합니다. 추가 피해를 막고 증거를 보존한 뒤 운영 리더와 인프라 담당자가 중단·전환 범위를 정합니다.

| 업무와 요청 배경 | 대응 내용 | 완료 또는 보류 기준 |
| --- | --- | --- |
| 로그인 불가 · 인증 변경 | 사용자·노드·전체로 분리하고 SAML, 메타데이터와 Coordinator 확인 | 일반 로그인, 직접 링크, 재로그인 성공 |
| 권한 오류 · 프로젝트 생성 또는 저장 실패 | access 참조 문법, PUT 거부, lock·CPU를 따로 점검 | 정상 권한은 허용하고 제한 권한은 계속 거부 |
| 성능 저하 · 문서 열기와 Export 지연 | 요청 번호, XLog, DB 대기와 GC 대조. 지원 자료 수집 | 동일 조건에서 전후 시간과 재발 여부 확인 |
| 노드 교체 · 장애 또는 증설 | 노드 분리, 고유 설정과 등록 키, 단독 배치 확인 | 클러스터 중복 없이 조회·변환·집계 성공 |
| 버전 전환 · 런타임 변경 | JDK, Jakarta, Shared DB, 첨부와 확장 검증 | 기동, 검색과 이력 처리 결과 각각 확인 |
| 데이터 이관 · 조직과 환경 변경 | SVN 이력 보존 범위와 최종 증분, 권한 및 첨부 확인 | 원본과 대상의 마지막 변경 일치 |
| Codebeamer 전환 검토 · 계열사 도구 변경 | 요구사항·시험의 유형과 링크 매핑 및 예외 정리 | 시험 이관 판단 자료 확보. 완료 여부 별도 확인 |
| 복구 전환 · 핵심 검증 실패 | 원본과 복구본의 쓰기 통제, DB·저장소·첨부 시점 대조 | 신규 변경이 있으면 보전 방안 승인 전 복귀 보류 |

> ⚠️ **주의** 지원 문의와 고객 보고에는 식별 정보를 가린 자료만 사용합니다. 우회로 서비스가 회복된 시각과 원인 수정이 확인된 시각을 따로 기록합니다.

**관련 절차**

- [증상별 장애 목차](polarion-site-handover.md#ts-index)
- [Support Center와 IR 인계](polarion-site-handover.md#ir)
- [2404 → 2606 업그레이드](polarion-site-handover.md#upgrade-2606)
- [복귀 판단과 연간 DR 훈련](polarion-site-handover.md#dr)

## 4. 업무 절차서 또는 매뉴얼

> **작성 항목**　업무 절차서 또는 매뉴얼 공유 (제공 가능 시)

| 자료 | 찾을 곳 | 사용 목적 |
| --- | --- | --- |
| 실무 인수인계 | #siemens/polarion · 01–02 | 담당 범위, 서버와 설정, 서비스·로그인 집계 점검 |
| 배포와 개발 | 03 · Jenkins와 Ant, Git, 확장 및 패치 | 빌드 대상, 배포 결과와 회귀 시험 |
| 서버별 구성과 연동 | 04 · Apache, 공유 설정, DB, SSO, 변환, REST | 장애가 발생한 구간별 진단 |
| 장애 대응 | 05 · 증상별 장애 목차와 IR 인계 | 기동, 로그인, 문서 성능과 SVN 권한 장애 |
| 설치와 업그레이드 | 06 · 전환 절차와 2606 오류 5건 | 신규 VM 준비, 노드 교체와 색인 |
| 이관과 복구 | 07 · 증분 이관, 추적성, DR 훈련 | 전환 조건과 되돌릴 시점 확인 |
| 자료 근거 | 08 · PDF 자료 찾기와 재확인 항목 | 원본 번호, 기록 시점과 현행 값 구분 |

> 💡 **팁** 인계 자료는 이 보고서와 실무 인수인계 본문입니다. 원본 필기장은 별도 공유하지 않습니다. 실제 접근 정보, 현행 설정과 복구 승인 체계는 고객의 관리 대장에서 확인합니다.

**관련 절차**

- [서비스 기동·종료 순서](polarion-site-handover.md#startstop)
- [Jenkins와 Ant 배포 구조](polarion-site-handover.md#jenkins)
- [노드 복제 전후 점검](polarion-site-handover.md#node-clone)
- [검색 누락과 Reindex 소요 시간](polarion-site-handover.md#reindex)
- [SVN 백업과 증분 이관](polarion-site-handover.md#incremental)
- [Codebeamer 이관 검토와 추적성](polarion-site-handover.md#migration)

## 5. 현장 업무 수행을 위한 필수 지식 도메인

> **작성 항목**　현장 업무 수행을 위해 필수라고 생각하는 지식 도메인 소개

| 영역 | 알아야 할 것 | 쓰이는 곳 |
| --- | --- | --- |
| Polarion 클러스터 | Coordinator·Shared Services·Each Node 역할, polarion.properties, 노드별 설정, Reindex | 점검, 노드 장애 |
| Subversion | svnserve·Apache WebDAV, access 파일·권한, pack·dump·hotcopy | 권한 장애, 백업·이관 |
| PostgreSQL | 노드 로컬 DB(5433), Shared DB(Cloud SQL), vacuum, Slow Query | 성능, 업그레이드 |
| Apache httpd | AJP 프록시, 로드밸런서 설정, mod_rewrite·mod_security 규칙, graceful 반영 | 접속·업로드 장애 |
| Java·Tomcat | JDK 21(2606), GC 로그, Heap·Thread Dump, JFR·PDT 수집 | 성능 분석, Support 케이스 |
| 라이선스 | named 라이선스, Coordinator composite id, Online Activation, 임시 라이선스 | 교체·수량 이슈 |
| SSO | SAML, authentication.xml, 메타데이터 교체 | 로그인 장애 |
| 배포 | Jenkins, build.xml, 배포 서버, eclipse repository | 정기 배포 |
| 인프라 | GCP(VM·LB·Cloud SQL), RHEL 8·9, systemd, cron, 접근제어 솔루션 | 업그레이드, 서버 작업 |
| 모니터링 | Scouter·Tuna, 로그 위치(main·httpd·postgresql) | 상시 점검 |
| ALM 추적성 | Work Item, LiveDoc, 시험 항목과 Git 리비전의 연결 | 요구사항 검증·이관 |
| 복구 검증 | 동일 시점 백업, 최종 증분과 서비스 재개 조건 | 전환과 연간 훈련 |

> 💡 **팁** 인수자는 검증 환경에서 대표 문서 한 건을 열고, 변경 이력과 검색 반영을 대조하고, 관련 로그와 지원 요청에 필요한 자료를 찾는 과정을 직접 확인합니다.

**관련 절차**

- [Apache와 로드밸런서](polarion-site-handover.md#web)
- [SVN 저장소와 리비전 확인](polarion-site-handover.md#svn)
- [로컬 PostgreSQL과 Shared DB](polarion-site-handover.md#db)
- [SSO 등록과 메타데이터 변경](polarion-site-handover.md#sso)
- [이미지·문서 변환과 PDF 한글](polarion-site-handover.md#convert)
- [REST API와 Swagger UI](polarion-site-handover.md#rest)
