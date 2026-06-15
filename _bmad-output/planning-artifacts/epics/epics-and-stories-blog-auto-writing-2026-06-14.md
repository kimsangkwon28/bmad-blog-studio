---
title: "Epics & User Stories: 네이버 블로그 AI 글쓰기 도구 (MVP)"
status: draft
version: 2.1
created: 2026-06-14
updated: 2026-06-14
author: John (PM)
source_prd: ../prd/PRD-blog-auto-writing-2026-06-14.md  # PRD v2.1 기준
source_architecture: ../architecture/architecture-blog-auto-writing-2026-06-14.md  # Architecture v2.0
intended_consumer: Codex (구현 에이전트)
---

# Epics & User Stories — 네이버 블로그 AI 글쓰기 도구 (1차 MVP)

> 본 문서는 **PRD v2.1**을 **하루 단위로 구현 가능한 작은 Story**로 분해한 백로그다.
> Codex/개발 에이전트가 Story를 하나씩 골라 구현할 수 있도록 설계했다.
>
> **변경 이력 (v1.0 → v2.1)**: PRD v2.1 확정값 반영 — 유형별 필수값(D-2), 사진 제약(D-3), Hard/Soft 가드레일 분리(D-4), 모델 파라미터(D-5), 결과 길이 목표(D-6), **신규 Story 3.5 피드백(D-7)**.
>
> **공통 전제 (모든 Story 적용)**
> - 형태: **로컬 웹앱 우선** (호스팅·로그인·회원가입·결제는 MVP 제외, Post-MVP)
> - 제외: 회원가입·로그인, 결제, 자동 네이버 업로드, 검색 순위 추적, 대량 생성
> - 제외 업종: 병원/치과·법률·금융·투자·건강기능식품 — **생성 전 차단(Hard Block)**
> - 사진: **AI 비전 미사용**. 업로드/썸네일/삭제/순서변경 전용, Claude 미전송. 최대 5장·장당 5MB·전체 20MB·jpg/jpeg/png/webp
> - 모델: 기본 `claude-sonnet-4-6`, max_tokens 8192, structured JSON, prefill 미사용. 키 `ANTHROPIC_API_KEY`(서버 전용)
> - 금지 표현: "상위노출 보장" 등은 UI·결과 어디에도 미사용. 과장 표현은 **생성 후 경고(Soft Warning)**
> - 출력: **제목 후보 3개 + 본문 초안(1,200~1,800자) + 키워드/태그(5~10) + 수정 가이드(2~4) + 복사 버튼 + 결과 피드백(FR-15)**

---

## Epic 개요

| Epic | 이름 | 목적 | 의존성 |
|---|---|---|---|
| **Epic 1** | 프로젝트 기반 & 글 유형 선택 | 로컬 웹앱 골격 + 유형 선택 진입점 | 없음 |
| **Epic 2** | 입력 폼 (맛집/카페 · 제품 구분) | 유형별 입력 수집 | Epic 1 |
| **Epic 3** | Mock 결과 생성 & 출력 | AI 없이 Mock으로 결과/복사 UX 검증 | Epic 2 |
| **Epic 4** | 실제 Claude API 연결 | Mock을 실제 생성으로 교체 | Epic 3 |
| **Epic 5** | 안전장치 & 가드레일 | 규제 차단·과장 회피·면책 | Epic 4 (일부 Epic 2 병행 가능) |

---

# Epic 1 — 프로젝트 기반 & 글 유형 선택

로컬에서 기동되는 웹앱 골격을 세우고, 사용자가 "맛집/카페 리뷰"와 "제품 리뷰/홍보" 중 하나를 고르는 진입점을 만든다.

### Story 1.1 — 로컬 웹앱 프로젝트 스캐폴딩
- **User Story**: 개발자로서, 로컬에서 한 번의 명령으로 기동되는 웹앱 골격을 원한다. 이후 모든 기능을 이 위에 얹기 위해서다.
- **Acceptance Criteria**
  - `npm run dev`(또는 동급 명령) 한 번으로 로컬 서버가 뜨고 브라우저에서 빈 홈 화면이 보인다.
  - 프론트(폼/결과 화면)와 향후 백엔드 API 라우트를 함께 둘 수 있는 구조다.
  - 한글 UI가 깨지지 않는다(UTF-8, 기본 폰트).
- **Implementation Notes**: 프론트+서버리스/라우트가 한 프로젝트에 들어가는 풀스택 프레임워크 권장(예: Next.js). 상태는 메모리/로컬만, DB 불필요(NFR-9).
- **Out of Scope**: 호스팅, 배포 파이프라인, 인증.
- **Priority**: Must

### Story 1.2 — 글 유형 선택 화면
- **User Story**: 사용자로서, 글을 쓰기 전에 "맛집/카페 리뷰" 또는 "제품 리뷰/홍보" 중 무엇을 쓸지 먼저 고르고 싶다. 유형에 맞는 입력 폼으로 안내받기 위해서다.
- **Acceptance Criteria** (PRD FR-1)
  - 첫 화면에 두 유형이 카드/버튼 형태로 노출된다.
  - 유형을 선택하면 해당 유형 상태가 저장되고 입력 단계로 이동한다.
  - 선택한 유형은 이후 단계(폼·생성)에서 참조 가능하다.
- **Implementation Notes**: 유형 값은 `'restaurant' | 'product'` 같은 enum 상수로 관리(NFR-6 규칙 분리와 연동).
- **Out of Scope**: 유형별 실제 입력 항목(Epic 2), 추가 업종 유형(N-9).
- **Priority**: Must

### Story 1.3 — 공통 레이아웃 + 초안/면책 안내 배너
- **User Story**: 사용자로서, 이 도구의 결과가 "최종 글"이 아니라 "직접 수정해야 하는 초안"임을 처음부터 알고 싶다. 기대치를 맞추기 위해서다.
- **Acceptance Criteria** (PRD FR-13/AC-13.1 기반)
  - 모든 화면 상단/하단에 "결과는 초안이며 직접 확인·수정이 필요합니다" 안내가 고정 노출된다.
  - "검색 상위노출을 보장하지 않습니다" 문구가 포함된다.
  - 안내 문구는 코드 상수로 분리되어 한 곳에서 수정 가능하다.
- **Implementation Notes**: 문구 상수 파일 하나(`disclaimers.ts`)로 관리 → Epic 5에서 재사용.
- **Out of Scope**: 실제 금지어 감지(Epic 5).
- **Priority**: Should

---

# Epic 2 — 입력 폼 (맛집/카페 · 제품 구분)

선택한 유형에 맞는 입력값을 수집한다. **맛집/카페 폼과 제품 폼은 별도 Story로 분리**한다.

### Story 2.1 — 공통 입력 (키워드 · 톤 · 강조 내용)
- **User Story**: 사용자로서, 유형과 무관하게 핵심 키워드·글 톤·강조하고 싶은 내용을 입력하고 싶다. 글의 방향을 정하기 위해서다.
- **Acceptance Criteria** (PRD FR-3)
  - 핵심 키워드(필수, 1개 이상), 글 톤(필수, 4종 중 1택), 강조 내용(선택) 입력란이 있다.
  - 톤 4종: 자연스러운 후기 / 정보성 리뷰 / 부드러운 홍보형 / 친근한 일상형.
  - 키워드 미입력 시 생성 버튼 비활성 또는 인라인 오류가 표시된다.
- **Implementation Notes**: 톤 정의(라벨·설명)는 상수 배열로 분리(NFR-6). 폼 상태는 유형 전환·재생성 시 보존(AC-3.3).
- **Out of Scope**: 톤이 실제 문체에 반영되는지(= 생성, Epic 3/4).
- **Priority**: Must

### Story 2.2 — 맛집/카페 리뷰 입력 폼
- **User Story**: 맛집/카페 후기를 쓰는 사용자로서, 장소·메뉴·분위기 같은 맛집 전용 항목을 입력하고 싶다. 후기 구성에 맞는 정보를 주기 위해서다.
- **Acceptance Criteria** (PRD FR-4 맛집)
  - **필수**: 장소명, 지역명, 메뉴명. **선택**: 방문 목적, 분위기, 맛/서비스/공간 강조점, 추천 대상.
  - 필수 3개 입력란은 필수 표시(*)되며, 누락 시 인라인 오류·생성 버튼 비활성(AC-4.3).
  - 유형이 "맛집/카페"일 때만 이 폼이 나타난다.
  - 입력값은 유형별 상태 객체에 저장된다.
- **Implementation Notes**: 항목 정의를 스키마 배열(`required: boolean` 포함)로 두면 폼을 데이터로 렌더 가능. 필수 검증은 `lib/validateInput.ts` 공유 로직 사용.
- **Out of Scope**: 제품 폼(2.3), 사진 업로드(2.4).
- **Priority**: Must

### Story 2.3 — 제품 리뷰/홍보 입력 폼
- **User Story**: 제품 리뷰/홍보 글을 쓰는 사용자로서, 제품명·카테고리·장점 같은 제품 전용 항목을 입력하고 싶다. 제품 리뷰에 맞는 정보를 주기 위해서다.
- **Acceptance Criteria** (PRD FR-4 제품)
  - **필수**: 제품명, 제품 카테고리, 장점. **선택**: 사용 목적, 사용 상황, 추천 대상, 구매처/브랜드명.
  - 필수 3개 입력란은 필수 표시(*)되며, 누락 시 인라인 오류·생성 버튼 비활성(AC-4.3).
  - 유형이 "제품"일 때만 이 폼이 나타난다(맛집 항목과 동시 노출 금지).
  - 입력값은 유형별 상태 객체에 저장된다.
- **Implementation Notes**: 2.2와 동일한 스키마-기반 렌더 패턴 재사용. `ProductInput.pros`는 필수 필드.
- **Out of Scope**: 맛집 폼(2.2), 효능 표현 차단(Epic 5).
- **Priority**: Must

### Story 2.4 — 사진 업로드 & 썸네일
- **User Story**: 사용자로서, 후기에 쓸 사진을 올려 썸네일로 확인하고 싶다. 어떤 사진을 어디에 배치할지 가늠하기 위해서다.
- **Acceptance Criteria** (PRD FR-2 확정)
  - 다중 업로드, 썸네일 렌더, 개별 삭제, 순서 변경이 된다.
  - 허용 형식 **jpg/jpeg/png/webp**, 사진은 로컬 미리보기로만 처리한다.
  - **제약**: 최대 5장 / 장당 5MB / 전체 합계 20MB. 초과 시 업로드 거부 + 한국어 안내(AC-2.3).
  - 사진은 외부(Claude 포함)로 전송하지 않는다 — `/api/generate` payload에 미포함(AC-2.4, 비전 미사용 확정).
- **Implementation Notes**: 클라이언트 메모리/Object URL 미리보기. 제약값은 `lib/imageConstraints.ts` 상수 사용. 비전 분석은 MVP 제외.
- **Out of Scope**: AI 비전 분석, 사진 기반 본문 단정.
- **Priority**: Should

### Story 2.5 — 입력 검증 & 상태 유지
- **User Story**: 사용자로서, 필수값 누락 시 명확한 안내를 받고, 재생성할 때 입력이 사라지지 않길 원한다. 다시 입력하는 수고를 피하기 위해서다.
- **Acceptance Criteria**
  - 필수값(키워드 등) 누락 시 한국어 인라인 오류가 보인다.
  - 유형 전환·재생성 시 입력값이 보존된다(AC-3.3).
  - "생성하기" 버튼은 필수값 충족 시에만 활성화된다.
- **Implementation Notes**: 폼 상태를 상위 컨테이너에서 보관해 유형 전환에도 유지.
- **Out of Scope**: 실제 생성 호출.
- **Priority**: Should

---

# Epic 3 — Mock 결과 생성 & 출력 (AI 없이)

실제 API 연결 전에 **Mock 데이터**로 출력 4종과 복사 UX를 완성한다. 결과 화면·복사·재생성 흐름을 AI 비용 없이 검증한다.

### Story 3.1 — Mock 생성 서비스
- **User Story**: 개발자로서, 입력값을 받아 정해진 형태의 가짜 결과(제목3·본문·태그·가이드)를 돌려주는 Mock 서비스를 원한다. 결과 화면을 API 없이 만들기 위해서다.
- **Acceptance Criteria**
  - `generateDraft(input)` 형태의 함수가 제목 후보 3개, 본문 초안, 태그 목록, 수정 가이드를 담은 고정 구조 객체를 반환한다.
  - 입력 유형(맛집/제품)에 따라 Mock 내용이 달라진다(최소한 라벨 수준).
  - 0.5~1초 인위적 지연으로 로딩 UX를 검증할 수 있다.
- **Implementation Notes**: 반환 타입(`DraftResult`)을 명확히 정의 → Epic 4에서 실제 API가 같은 타입을 채우게 해 교체 비용 최소화.
- **Out of Scope**: 실제 Claude 호출(Epic 4).
- **Priority**: Must

### Story 3.2 — 결과 화면 (제목3 · 본문 · 태그 · 수정 가이드)
- **User Story**: 사용자로서, 생성 결과를 한 화면에서 제목 후보·본문·태그·수정 가이드로 나눠 보고 싶다. 어떤 걸 쓸지 빠르게 고르기 위해서다.
- **Acceptance Criteria** (PRD FR-5~9)
  - 정확히 3개의 제목 후보가 목록으로 표시된다(AC-6.1).
  - 본문 초안이 도입–본문–마무리 구조로 보인다(목표 1,200~1,800자, FR-7).
  - 키워드/태그가 복사 가능한 목록으로 보인다(5~10개, FR-8).
  - 수정 가이드가 항목형으로 2~4개 표시된다(AC-9.1, FR-9).
- **Implementation Notes**: `DraftResult`를 받아 섹션별로 렌더하는 표시 전용 컴포넌트. Mock/실제 공용. 길이 목표는 표시가 아닌 생성 측 책임(Epic 4 프롬프트).
- **Out of Scope**: 복사 동작(3.3), 금지어 경고(Epic 5).
- **Priority**: Must

### Story 3.3 — 복사 버튼
- **User Story**: 사용자로서, 본문·제목·태그를 클릭 한 번으로 복사해 네이버 에디터에 붙여넣고 싶다. 손으로 옮기는 수고를 없애기 위해서다.
- **Acceptance Criteria** (PRD FR-10)
  - 본문 전체 복사 버튼이 클립보드에 본문을 복사한다(AC-10.1).
  - 제목·태그를 개별 또는 일괄 복사할 수 있다(AC-10.2).
  - 복사 결과는 네이버에서 깨지지 않는 평문/단순 서식이다(AC-10.3).
  - 복사 성공 시 "복사됨" 피드백이 보인다.
- **Implementation Notes**: Clipboard API. 본문은 줄바꿈 보존 평문으로.
- **Out of Scope**: 자동 네이버 발행(N-2).
- **Priority**: Must

### Story 3.4 — 로딩 상태 & 재생성
- **User Story**: 사용자로서, 생성 중임을 알 수 있고, 결과가 약하면 톤·입력을 바꿔 다시 생성하고 싶다. 원하는 초안을 얻기 위해서다.
- **Acceptance Criteria** (PRD FR-5/Flow B)
  - 생성 중 로딩 표시가 뜨고 버튼 중복 클릭이 막힌다(AC-5.2).
  - "재생성"이 새 결과로 기존 결과를 대체한다.
  - 재생성 시 입력값은 유지된다.
- **Implementation Notes**: 생성 중 상태 플래그 하나로 버튼 disabled + 스피너.
- **Out of Scope**: 결과 이력 저장(영속 DB 불필요).
- **Priority**: Should

### Story 3.5 — 결과 피드백 (간단 정성 평가) — 신규 (PRD FR-15)
- **User Story**: 운영자로서, 결과 화면에서 사용자가 글이 쓸 만한지 간단히 평가하게 하고 싶다. 로그인 없이 품질을 직접 검증하기 위해서다.
- **Acceptance Criteria** (PRD FR-15)
  - 결과 화면 하단에 3문항 피드백 UI가 노출된다: ① 글이 자연스러운가? ② 약간 수정해서 블로그에 올릴 수 있는가? ③ 다시 사용할 의향이 있는가?
  - 최소 구현은 thumbs up/down 또는 1~5점 중 하나(AC-15.1).
  - 피드백은 **별도 DB 저장 없이** console/log 출력 또는 추후 연결 가능한 구조로 처리된다(로그인/이메일 식별 불요, AC-15.2).
- **Implementation Notes**: `constants/feedbackQuestions.ts` + `lib/recordFeedback.ts`(MVP는 `console.log`, Post-MVP에서 `/api/feedback`로 교체) + `components/result/FeedbackWidget.tsx`. `Feedback` 타입(Architecture §3) 사용.
- **Out of Scope**: 영속 DB 저장·집계 대시보드(Post-MVP), 사용자 식별.
- **Priority**: Should

---

# Epic 4 — 실제 Claude API 연결

Epic 3에서 만든 Mock을 실제 Claude 생성으로 교체한다. 결과 타입(`DraftResult`)은 그대로 두고 내부 구현만 바꾼다.

### Story 4.1 — 백엔드 생성 API 라우트 + 키 관리
- **User Story**: 개발자로서, 프론트가 호출할 백엔드 생성 엔드포인트를 원한다. API 키를 클라이언트에 노출하지 않기 위해서다.
- **Acceptance Criteria** (PRD FR-14)
  - `POST /api/generate`가 입력을 받아 결과를 반환한다.
  - Claude API 키는 환경변수로 관리되고 클라이언트/로그에 평문 노출되지 않는다(AC-14.1).
  - 키 미설정 시 한국어 오류 메시지를 반환한다.
- **Implementation Notes**: 키는 `.env.local` + 서버 전용(`ANTHROPIC_API_KEY`). 모델 설정은 `server/config.ts` 한 곳: `claude-sonnet-4-6`, max_tokens 8192, structured JSON 우선, assistant prefill 미사용(PRD Q10 확정). 최종 파라미터 확인은 `claude-api` 레퍼런스.
- **Out of Scope**: 사용량 과금·결제(N-4).
- **Priority**: Must

### Story 4.2 — 프롬프트 빌더 (유형·톤·구조 규칙 상수 분리)
- **User Story**: 개발자로서, 유형·톤·구조·안전 규칙을 조합해 하나의 프롬프트를 만드는 빌더를 원한다. 규칙을 반복 튜닝하기 위해서다.
- **Acceptance Criteria** (PRD FR-7/FR-11, NFR-6)
  - 유형별 구조 규칙(맛집 6단 / 제품 7단), 톤 정의, 길이/키워드 규칙, (Epic 5에서 채울) 안전 규칙이 **코드 상수/설정으로 분리**된다(`structureRules.ts`, `tones.ts`, `safetyRules.ts`, `outputSchema.ts`).
  - 길이 목표가 프롬프트에 반영된다: 본문 1,200~1,800자 / 제목 3 / 태그 5~10 / 가이드 2~4 / 키워드 제목1회·본문2~5회.
  - 빌더가 입력+규칙으로 단일 프롬프트를 생성하고 "제목3·본문·태그·가이드"를 한 번에 요청한다(단일 호출, AC-5.1).
- **Implementation Notes**: structured JSON 출력 지시(`outputSchema.ts`). 규칙 상수 파일 분리가 이 Story의 핵심 가치(NFR-6).
- **Out of Scope**: 규제 차단·금지어(Epic 5에서 규칙 주입).
- **Priority**: Must

### Story 4.3 — Mock → 실제 생성 교체 + 응답 파싱
- **User Story**: 사용자로서, "생성하기"를 누르면 실제 AI가 만든 초안을 받고 싶다. 진짜 결과로 작업하기 위해서다.
- **Acceptance Criteria** (PRD FR-5~9)
  - 프론트가 Mock 대신 `/api/generate`를 호출한다.
  - 응답이 `DraftResult`(제목3·본문·태그·가이드)로 파싱되어 기존 결과 화면에 그대로 채워진다.
  - 제목은 정확히 3개, 각 제목에 키워드가 자연스럽게 포함된다(AC-6.1/6.2).
- **Implementation Notes**: 모델 응답을 안전하게 파싱(필드 누락 시 방어). 결과 타입은 Epic 3과 동일 유지.
- **Out of Scope**: 스트리밍 출력.
- **Priority**: Must

### Story 4.4 — 오류 · 타임아웃 처리
- **User Story**: 사용자로서, 생성이 실패하면 무엇이 잘못됐고 어떻게 다시 시도하는지 알고 싶다. 막히지 않고 작업을 잇기 위해서다.
- **Acceptance Criteria** (PRD FR-5/AC-5.3, NFR-5)
  - 키/네트워크/타임아웃 오류 시 사유와 재시도 경로가 한국어로 표시된다.
  - 실패해도 입력값은 보존된다.
  - 타임아웃 상한이 설정되어 무한 대기하지 않는다.
- **Implementation Notes**: 서버에서 에러 유형 분류 후 사용자 친화 메시지로 매핑.
- **Out of Scope**: 자동 재시도 큐.
- **Priority**: Must

---

# Epic 5 — 안전장치 & 가드레일

규제 업종 차단, 과장·허위·효능 표현 회피, 상위노출 비보장 안내를 구현한다. **우회되면 심각 결함**(NFR-7)이므로 독립 Epic으로 격리한다.

### Story 5.1 — 규제 업종 + 법적 리스크 표현 차단 (Hard Block)
- **User Story**: 운영자로서, 의료/치과/법률/금융/투자/건기식 관련 입력과 치료·완치·수익보장 같은 법적 리스크 표현은 생성을 막고 싶다. 규제 리스크를 피하기 위해서다.
- **Acceptance Criteria** (PRD FR-12, FR-13 Hard Block)
  - 금지 카테고리/키워드 목록이 설정으로 분리되어 확장 가능하다(`bannedCategories.ts`, AC-12.2).
  - **Hard Block 대상 = 규제 업종 카테고리 키워드 + 법적 리스크 표현(치료/완치/수익보장/대출승인/법률승소, `HARD_BLOCK_PHRASES`)**.
  - 규제 업종/표현으로 판단되면 생성을 진행하지 않고 미지원 사유를 안내한다(AC-12.1).
  - 차단은 **입력 단계에서 Claude 호출 전**에 동작한다(API 비용 발생 전, AC-12.3).
- **Implementation Notes**: 키워드/카테고리 기반 매칭(PRD Q5 확정). `server/guardrails/preGenerationGuard.ts`가 입력을 검사. 목록 상수 파일 분리.
- **Out of Scope**: LLM 기반 정교한 사전 판정(후속).
- **Priority**: Must

### Story 5.2 — 과장 표현 경고 (Soft Warning, 생성 후)
- **User Story**: 사용자로서, 결과에 과장 광고처럼 보이는 표현이 있으면 경고로 알려주길 원한다. 신뢰를 잃지 않으면서도 자연스러운 후기는 막히지 않기 위해서다.
- **Acceptance Criteria** (PRD FR-13/AC-13.2/13.3/13.4)
  - 프롬프트에 과장·허위·효능 단정 회피 규칙이 주입된다(Epic 4 빌더와 연결).
  - 생성 결과에서 **Soft Warning 표현(최고/무조건/완벽/100%/역대급/인생템/효과 보장/부작용 없음/상위노출 보장/검색 1위 보장 등)** 감지 시 경고를 표시한다(**차단 아님**, `SOFT_WARNING_PHRASES`).
  - 맛집 리뷰에서 미방문 과장 표현을 억제한다(AC-13.3).
  - "상위노출 보장" 류 표현은 UI·결과 어디에도 사용되지 않는다(AC-13.4).
- **Implementation Notes**: Soft Warning 목록을 상수로 분리(PRD Q9). `server/guardrails/postGenerationScan.ts`가 생성 결과를 스캔 → `Warning[]`. ※ 치료/완치/수익보장 등 **법적 리스크 표현은 Soft Warning이 아니라 Story 5.1 Hard Block** 소관.
- **Out of Scope**: 법적 검수, 의료광고 심의, Hard Block 표현(5.1).
- **Priority**: Must

### Story 5.3 — 상위노출 비보장 안내 & 초안 면책 확정
- **User Story**: 사용자로서, 이 도구가 상위노출을 보장하지 않으며 결과는 초안임을 결과 화면에서 분명히 확인하고 싶다. 잘못된 기대를 갖지 않기 위해서다.
- **Acceptance Criteria** (PRD FR-13/AC-13.1)
  - 결과 화면에 "초안 / 직접 확인·수정 필요 / 상위노출 비보장" 안내가 노출된다.
  - "상위노출 보장" 등 과장 약속 표현이 UI·결과 어디에도 사용되지 않는다.
  - 안내 문구는 Story 1.3의 상수를 재사용한다.
- **Implementation Notes**: Story 1.3 배너를 결과 화면 맥락에 맞게 재사용·강조.
- **Out of Scope**: 약관/개인정보 처리방침 페이지.
- **Priority**: Must

---

# MVP 구현 순서 추천

> 원칙: **눈에 보이는 골격 → Mock으로 전체 흐름 완성 → 실제 AI 교체 → 안전장치로 마감**.
> 각 단계 끝에서 실제로 동작하는 산출물이 남도록 순서를 잡았다.

**1단계 — 걷는 골격 (Epic 1)**
`1.1 스캐폴딩 → 1.2 유형 선택 → 1.3 면책 배너`
> 로컬에서 뜨고, 유형을 고를 수 있고, 포지셔닝(초안·비보장)이 처음부터 박힌다.

**2단계 — 입력 수집 (Epic 2)**
`2.1 공통 입력 → 2.2 맛집 폼 → 2.3 제품 폼 → 2.5 검증/상태 → 2.4 사진 업로드`
> 두 폼을 분리해 먼저 만들고, 사진(Should)은 뒤로.

**3단계 — Mock으로 끝까지 (Epic 3)**
`3.1 Mock 서비스 → 3.2 결과 화면 → 3.3 복사 → 3.4 로딩/재생성 → 3.5 결과 피드백`
> **AI 비용 0원으로 전체 사용자 흐름이 완성**된다. 여기서 UX와 피드백 수집(FR-15)까지 확정.

**4단계 — 실제 AI 교체 (Epic 4)**
`4.1 백엔드 라우트/키 → 4.2 프롬프트 빌더 → 4.3 Mock 교체 → 4.4 오류 처리`
> 결과 타입을 고정해뒀으므로 화면은 그대로, 내부만 실제 생성으로 교체.

**5단계 — 안전장치로 마감 (Epic 5)**
`5.1 규제 차단 → 5.2 과장/효능 회피 → 5.3 비보장 안내 확정`
> 생성이 실제로 동작한 뒤에 가드레일을 씌워야 차단·회피를 진짜로 검증할 수 있다.

### 우선순위 요약
- **반드시 (Must)**: 1.1, 1.2, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4, 5.1, 5.2, 5.3
- **권장 (Should)**: 1.3, 2.4, 2.5, 3.4, 3.5
- **선택 (Could)**: (현재 MVP 범위 내 없음 — 추가 유형·고급 SEO는 Post-MVP)

> ✅ PRD v2.1에서 §12 Open Questions(Q1~Q10)는 모두 확정됐고, 본 백로그(v2.1)에 반영 완료: 로컬 우선·비전 미사용·사진 제약(5/5/20)·유형별 필수값·Hard/Soft 가드레일 분리·모델 파라미터(`claude-sonnet-4-6`/8192)·결과 길이 목표·신규 피드백(3.5). 추가 가정 없음.
