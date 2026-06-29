---
title: "Architecture: 네이버 블로그 AI 글쓰기 도구 (MVP)"
status: draft
version: 3.0
created: 2026-06-14
updated: 2026-06-22
author: Winston (Architect)
source_prd: ../prd/PRD-blog-auto-writing-2026-06-14.md  # PRD v3.0 기준
source_epics: ../epics/epics-and-stories-blog-auto-writing-2026-06-14.md
intended_consumer: Codex (구현 에이전트)
---

# Architecture — 네이버 블로그 AI 글쓰기 도구 (1차 MVP)

> 설계 원칙: **작게, DB 없이, Mock→Claude 교체가 인터페이스 하나 뒤에서 일어나도록.**
> 모든 비밀(API Key)은 서버 전용. 가드레일은 서버에서 우회 불가능하게.
> Codex가 Story 1.1부터 순서대로 파일을 만들 수 있도록 경로·타입·시그니처를 구체화했다.

## 변경 이력 (Architecture v2.0 → v3.0, PRD v3.0 제품 피벗)

PRD v3.0의 제품 피벗(단발 초안 생성 → 가게 프로필 + 사진 Vision + 무료체험→결제 3단계)을 반영해 다음을 갱신·신설했다. **모든 신규 항목은 Phase 단계가 명시되어 있다(Phase 2 = Epic 6~7, Phase 3 = Epic 8).**
- **사진 정책 반전(Vision 도입)**: v2.1의 **"사진 외부 미전송"(NFR-3·Q2·D-7) 철회**. 업로드 사진을 base64로 Claude Vision에 전송해 본문에 반영하되, **자체 서버에 저장하지 않고 생성 호출에만 사용 후 폐기**(NFR-10). §0·§3·§5·§7·§8·§9·§19에 반영.
- **`DraftResult.blocks` 비파괴 확장**: 사진-텍스트 인터리브("사진1→텍스트→사진2→텍스트", 네이버 포스팅 순서) 결과를 위한 순서형 `blocks` 배열을 **optional**로 추가. 기존 `titles/body/tags/revisionGuide` 계약은 그대로 유지(§3·§5·§19).
- **`DraftInput.images` 비파괴 확장**: 생성 요청에 image content 블록(base64)을 optional로 포함(§3·§5·§7·§9).
- **가게 프로필(localStorage)**: 최초 1회 입력 → 무로그인·기기 단위 localStorage 저장·자동 로드, buildPrompt 결합(§2·§3·§18). Phase 3에서 계정 귀속 마이그레이션.
- **계정·결제(Phase 3)**: 무료 첫 글 게이트(계정 귀속 메터링·서버 강제)·비밀번호리스 인증·PG(토스페이먼츠 등) 위임·영속 저장소 도입을 **Phase 3 로드맵**으로 추가(§1·§13·§15·§20). Phase 1~2는 여전히 DB·로그인 없음.
- **구현 순서**: Epic 5(가드레일) → 6(프로필) → 7(Vision, 7.4 = 가치 검증 게이트) → 8(결제, Phase 3·가치 검증 후)(§13 근거·§15).
- **정합성**: PRD v3.0 ↔ Epic v3.0 ↔ Architecture v3.0 정렬 완료(§17). 기존 v2.1 불일치 목록은 Epic v3.0 갱신으로 해소.

---

## 변경 이력 (Architecture v1.0 → v2.0, PRD v2.1 반영)

PRD v2.1의 확정값(Resolved Decisions Q1~Q10, 신규 FR-15)을 반영해 다음을 갱신했다.
- **모델 파라미터**: `maxTokens 2048 → 8192`, 기본 모델 `claude-sonnet-4-6` 명시, **structured JSON 우선 / assistant prefill 미사용** 정책 반영(§3·§7·§8·§13).
- **사진 제약 확정**: 최대 5장 / 장당 5MB / 전체 20MB / jpg·jpeg·png·webp, 외부 미전송(§9).
- **유형별 필수값 확정**: 맛집=장소·지역·메뉴, 제품=제품명·카테고리·장점 → `validateInput` 규칙 명시(§3·§4·§5).
- **결과 길이 목표 확정**: 본문 1,200~1,800자 / 제목 3 / 태그 5~10 / 가이드 2~4 → `DraftResult` 주석 및 mock·프롬프트 반영(§3·§6·§8).
- **가드레일 Hard/Soft 분리 정밀화**: Hard Block(규제 업종 + 법적 리스크 표현)은 **생성 전 차단**, Soft Warning(과장 표현)은 **생성 후 경고**로 명확히 분리(§10).
- **신규 FR-15 피드백 아키텍처 추가**(§16): 결과 화면 3문항, DB 없이 console/log·추후 연결 구조.
- **로컬 우선/호스팅·로그인·결제 제외**를 스택·배포 섹션에 명시(§1·§14).
- **PRD v2.1 ↔ Epic/Story 불일치 목록 추가**(§17) — IR 점검 입력용.

---

## 0. 아키텍처 한눈에

```
[브라우저: React 클라이언트]
  가게 프로필(localStorage, Epic 6) ─┐  ← 최초 1회 입력 후 자동 로드
  유형선택 → 입력폼 + 사진 업로드 ───┤
        [생성하기]                  ▼
        │  POST /api/generate  { blogType, tone, keywords, storeProfile?, images?(base64) }
        ▼   (사진 = image content 블록, base64. 서버 미저장 — 호출에만 사용 후 폐기 NFR-10)
[Next.js Route Handler: 서버 전용]
  1) validateInput()        ── 공통+유형별 필수값 검증 (맛집:장소·지역·메뉴 / 제품:제품명·카테고리·장점)
  2) preGenerationGuard()   ── HARD BLOCK: 규제 업종 + 법적 리스크 표현 차단 (생성 호출 전, 비용 0)
  3) generator.generate()   ── DraftGenerator 인터페이스
        ├─ mock:   mockGenerator   (Epic 3)
        └─ claude: claudeGenerator (Epic 4·7)  ── ANTHROPIC_API_KEY, claude-sonnet-4-6(Vision 지원 모델)
        │         · input.images 있으면 image content 블록 + 텍스트로 Vision 호출(Epic 7)
  4) postGenerationScan()   ── SOFT WARNING: 과장 표현 스캔 → warnings (차단 아님)
        ▼
  { result: DraftResult(+ blocks? = 사진-텍스트 인터리브), warnings: Warning[] }
        ▼
[브라우저: 결과 화면]  제목3·본문·태그·가이드 + blocks(사진→텍스트 교차) + 복사 + 경고 배너 + 피드백 3문항(FR-15)
```

- **사진은 이제 이 흐름에 들어간다(Vision, Epic 7).** 브라우저에서 미리보기 + base64 인코딩 후 `/api/generate`로 전송해 본문에 반영. **자체 서버 미저장·생성 후 폐기·로그에 base64 미기록**(NFR-10). 제약은 그대로(최대 5장/5MB/20MB).
- **가게 프로필(Epic 6)** 은 localStorage에서 자동 로드되어 입력에 결합된다(무로그인).
- **응답에 `blocks`(optional)** 가 추가되어 사진-텍스트 인터리브 순서를 담는다 — 비파괴 확장이라 기존 화면은 `titles/body/tags/revisionGuide` 그대로 사용 가능(§3·§19).
- **Mock↔Claude 전환은 환경변수 1개**(`GENERATION_MODE`)로 결정 — 코드 변경 없이 교체.
- **Hard Block(생성 전 차단)** 과 **Soft Warning(생성 후 경고)** 은 서로 다른 단계 — §10에서 정밀 분리.
- **계정/식별/결제(Phase 3 · Epic 8)는 별도 흐름** — 위 다이어그램은 Phase 1~2(생성)에 집중한다. 무료 게이트·계정 귀속 메터링·PG 결제는 §20 참조(Phase 1~2는 무로그인·DB 없음).

---

## 1. Recommended Tech Stack

| 항목 | 추천 | 트레이드오프 / 이유 |
|---|---|---|
| 프레임워크 | **Next.js 14+ (App Router)** | 프론트+서버 라우트 단일 프로젝트 → API Key를 서버에만 둘 수 있음. 로컬 `next dev` 한 줄 기동. 나중에 Vercel 배포가 자연스러움. React-only(Vite)는 API Key를 둘 서버가 따로 필요해 MVP에 불리. |
| 언어 | **TypeScript (strict: true) — 강력 권장** | `DraftResult` 인터페이스를 고정해 Mock↔Claude 교체 안전성을 보장하는 게 이 설계의 핵심. 타입이 곧 계약서. JS로 가면 그 안전망이 사라짐. |
| CSS | **CSS Modules** (기본) | zero-config, 컴포넌트 스코프, 의존성 0. 빠른 프로토타이핑을 Tailwind로 하고 싶으면 교체 가능하나 MVP엔 CSS Modules로 충분. styled-components 같은 런타임 CSS-in-JS는 불필요한 복잡도. |
| 상태관리 | **React 내장 (useState/useReducer)** | 화면 1~2개 수준. Redux/Zustand 불필요(Rule of Three 미달). |
| AI SDK | **@anthropic-ai/sdk** | 공식 SDK. 타임아웃·에러 타입 제공. 정확한 모델 ID/파라미터는 `claude-api` 레퍼런스로 확정. |
| 런타임 | Node.js 18+ | Route Handler를 Node 런타임에서 실행(SDK 호환). |
| 사진 입력 (Phase 2) | **브라우저 `FileReader`/base64** | Vision 전송용 base64 인코딩은 추가 라이브러리 불요(`lib/imageEncode.ts`). Vision 모델·이미지 제약은 `server/config.ts`에서 관리(§7·§19). |
| 프로필 저장 (Phase 2) | **브라우저 localStorage** | 무로그인·기기 단위. 별도 라이브러리·DB 불요(`lib/storeProfile.ts`, §18). |

> **넣지 않는 것 (Phase 1~2)**: DB, ORM, 인증 라이브러리, 상태관리 라이브러리, CSS 프레임워크 런타임. Phase 1~2는 **DB 없음·무로그인** 유지 — 프로필은 localStorage, 사진은 메모리에서만, 피드백은 console/log. 전부 Phase 1~2엔 과설계.

### Phase 3 전용 추가 스택 (Epic 8 — 가치 검증 후에만 도입)

> ⚠️ 아래는 **Phase 3(계정+결제) 전용**이다. Phase 1~2엔 도입하지 않는다. 구체적 라이브러리/제품 선택은 Phase 3 kickoff에서 확정하며, 여기서는 placeholder·옵션 수준으로 둔다.

| 항목 | 방향(Phase 3) | 비고 |
|---|---|---|
| 인증 | **이메일 매직링크 또는 소셜 로그인(비밀번호리스)** | FR-19 AC-19.4. 정확한 라이브러리는 Phase 3에서 결정(예: Auth.js 등 후보). |
| 영속 저장소 | **서버 DB/저장소** (사용자 식별·무료 메터링·결제 상태) | NFR-9. 제품 미확정 — Phase 3 kickoff에서 선택. localStorage 프로필을 계정 귀속으로 마이그레이션. |
| PG(결제) | **토스페이먼츠(또는 동급)** | FR-20·NFR-11. 카드정보 자체 미보관(PG 위임). 시크릿은 서버 환경변수. |

---

## 2. Folder Structure

```
blog-ai-writer/
├─ .env.local                      # ANTHROPIC_API_KEY 등 (git 제외)
├─ .env.example                    # 키 이름만, 값 없음 (커밋)
├─ next.config.mjs
├─ tsconfig.json                   # strict: true
├─ package.json
└─ src/
   ├─ app/
   │  ├─ layout.tsx                # 전역 레이아웃 + 면책 배너(Story 1.3)
   │  ├─ page.tsx                  # 메인: 화면 상태 머신(유형선택→폼→결과)
   │  ├─ globals.css
   │  └─ api/
   │     └─ generate/
   │        └─ route.ts            # POST /api/generate (Epic 4/5의 서버 진입점)
   │
   ├─ components/
   │  ├─ TypeSelector.tsx          # Story 1.2 글 유형 선택
   │  ├─ DisclaimerBanner.tsx      # Story 1.3 / 5.3 면책·비보장 안내
   │  ├─ profile/                  # ── Phase 2 (Epic 6) 가게 프로필
   │  │  └─ StoreProfileForm.tsx   # Story 6.1 프로필 입력·저장·수정·삭제(localStorage)
   │  ├─ forms/
   │  │  ├─ CommonFields.tsx       # Story 2.1 키워드·톤·강조
   │  │  ├─ RestaurantForm.tsx     # Story 2.2 맛집 전용
   │  │  ├─ ProductForm.tsx        # Story 2.3 제품 전용
   │  │  ├─ ImageUploader.tsx      # Story 2.4 사진 미리보기 / Story 7.1 base64 전송+프라이버시 고지(Phase 2)
   │  │  └─ GenerateButton.tsx     # Story 2.5 검증·활성화
   │  └─ result/
   │     ├─ ResultView.tsx         # Story 3.2 결과 컨테이너 (Story 7.3에서 blocks 렌더 통합)
   │     ├─ TitleList.tsx          # 제목 후보 3개
   │     ├─ BodyDraft.tsx          # 본문 초안
   │     ├─ TagList.tsx            # 키워드/태그
   │     ├─ RevisionGuide.tsx      # 수정 가이드
   │     ├─ BlockList.tsx          # Story 7.3 사진-텍스트 인터리브 blocks 렌더(Phase 2, optional)
   │     ├─ CopyButton.tsx         # Story 3.3 복사 (Story 7.3에서 blocks 순서·사진 마커 보존 확장)
   │     ├─ WarningBanner.tsx      # Story 5.2 과장/금지 표현 경고
   │     └─ FeedbackWidget.tsx     # FR-15 결과 피드백 3문항 (신규)
   │
   ├─ types/
   │  └─ index.ts                  # 모든 타입 (BlogType, DraftInput, DraftResult ...)
   │
   ├─ constants/
   │  ├─ tones.ts                  # 톤 4종 정의(라벨·프롬프트 지시문)
   │  ├─ blogTypes.ts              # 유형 enum·라벨
   │  ├─ formFields.ts             # 유형별 입력 항목 스키마(폼 데이터-드리븐 렌더)
   │  ├─ bannedCategories.ts       # 금지 업종 카테고리·키워드 (Story 5.1)
   │  ├─ bannedPhrases.ts          # 과장/허위/효능/상위노출 금지어 (Story 5.2/5.3)
   │  ├─ disclaimers.ts            # 면책·비보장 문구 (Story 1.3/5.3) + 사진 프라이버시 고지 "사진은 글 생성에만 사용되며 저장되지 않습니다" (FR-21, Story 7.1)
   │  ├─ structureRules.ts         # 유형별 본문 구조·길이·키워드 규칙 (FR-7 확정)
   │  ├─ storeProfile.ts           # 프로필 localStorage 키/스키마 상수 (Epic 6, FR-16 AC-16.5 — schemaVersion 포함)
   │  └─ outputSchema.ts           # Claude 출력 JSON 스키마 상수 (Story 4.2 / Story 7.3에서 blocks 선택 확장)
   │
   ├─ server/                      # 서버 전용 (클라이언트 import 금지)
   │  ├─ generator/
   │  │  ├─ DraftGenerator.ts      # interface (교체 지점의 척추)
   │  │  ├─ mockGenerator.ts       # Epic 3
   │  │  ├─ claudeGenerator.ts     # Epic 4
   │  │  └─ index.ts               # GENERATION_MODE로 구현체 선택
   │  ├─ prompts/
   │  │  ├─ buildPrompt.ts         # 디스패처(유형→해당 빌더)
   │  │  ├─ restaurantPrompt.ts    # 맛집 프롬프트
   │  │  ├─ productPrompt.ts       # 제품 프롬프트
   │  │  └─ safetyRules.ts         # 공통 안전 규칙 지시문
   │  ├─ guardrails/
   │  │  ├─ preGenerationGuard.ts  # 금지 업종 차단 (생성 전)
   │  │  └─ postGenerationScan.ts  # 금지 표현 스캔 (생성 후)
   │  ├─ parseResponse.ts          # Claude 응답 → DraftResult 파싱·방어
   │  └─ config.ts                 # 모델 ID·파라미터·타임아웃 (한 곳)
   │
   ├─ lib/
   │  ├─ validateInput.ts          # 공유 입력 검증(클라/서버 양쪽 사용 가능)
   │  ├─ imageConstraints.ts       # 사진 제약 상수(5장/5MB/20MB/형식) (FR-2)
   │  ├─ imageEncode.ts            # File → base64 변환 (Epic 7, Story 7.1) — ※ 로그에 base64 미기록(NFR-10)
   │  ├─ storeProfile.ts           # 프로필 localStorage 읽기/쓰기/삭제 + 마이그레이션 고려(schemaVersion) (Epic 6)
   │  └─ recordFeedback.ts         # FR-15 피드백 기록(MVP: console/log, 추후 연결 지점)
   └─ constants/feedbackQuestions.ts # FR-15 3문항 정의 (신규)

   # ── Phase 3 스텁 (Epic 8 — 가치 검증 후에만 생성. Phase 1~2엔 없음) ──
   #  server/auth/        # Story 8.1 비밀번호리스 인증(매직링크/소셜) — 라이브러리 Phase 3 확정
   #  server/metering/    # Story 8.2 무료 게이트(계정 귀속 메터링, 서버 강제)
   #  server/payment/     # Story 8.3 결제(토스 PG 위임·웹훅·상태 검증)
   #  (영속 저장소·세션 관리 도입 — NFR-9/11. 상세 §20)
```

> 규칙: `src/server/**` 는 클라이언트 컴포넌트에서 절대 import하지 않는다. API Key·프롬프트·가드레일 로직이 번들로 새지 않도록 격리. (Phase 3의 auth/metering/payment도 동일하게 server 전용.)

---

## 3. Data Model / Type Definitions

`src/types/index.ts`:

```typescript
// 글 유형
export type BlogType = 'restaurant' | 'product';

// 글 톤 (4종)
export type Tone = 'natural' | 'informative' | 'promotional' | 'casual';

// 맛집/카페 전용 입력 (필수: placeName, region, menus — PRD FR-4)
export interface RestaurantInput {
  placeName: string;       // 장소명 ★필수
  region: string;          // 지역명 ★필수
  menus: string;           // 메뉴명(쉼표 구분 등) ★필수
  visitPurpose?: string;   // 방문 목적 (선택)
  atmosphere?: string;     // 분위기 (선택)
  highlights?: string;     // 맛/서비스/공간 강조점 (선택)
  recommendedFor?: string; // 추천 대상 (선택)
}

// 제품 리뷰/홍보 전용 입력 (필수: productName, category, pros — PRD FR-4)
export interface ProductInput {
  productName: string;     // 제품명 ★필수
  category: string;        // 제품 카테고리 ★필수
  pros: string;            // 장점 ★필수
  usagePurpose?: string;   // 사용 목적 (선택)
  usageContext?: string;   // 사용 상황 (선택)
  recommendedFor?: string; // 추천 대상 (선택)
  brandOrStore?: string;   // 구매처 또는 브랜드명 (선택)
}

// 가게 프로필 (Epic 6 / FR-16). Phase 2는 브라우저 localStorage에 영속.
// Phase 3(Epic 8)에서 계정 귀속으로 마이그레이션 — schemaVersion으로 버전 관리(§18).
export interface StoreProfile {
  storeName: string;       // 가게명
  category: string;        // 업종
  mood?: string;           // 분위기
  target?: string;         // 타겟(추천 대상)
  defaultTone?: Tone;      // 기본 톤
}

// 생성 요청에 포함되는 사진 (Epic 7, base64). 서버 미저장 — 호출에만 사용 후 폐기(NFR-10).
export interface ImageInput {
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp';
  dataBase64: string;      // 원본 base64 (data URL prefix 제외)
}

// 공통 입력 + 유형별 입력
// 공통 필수: blogType, keywords(1+), tone — PRD FR-3
export interface DraftInput {
  blogType: BlogType;
  keywords: string[];      // 핵심 키워드 (1개 이상 필수)
  tone: Tone;
  emphasis?: string;       // 강조하고 싶은 내용 (선택)
  restaurant?: RestaurantInput; // blogType === 'restaurant'일 때 (필수 항목 충족 필요)
  product?: ProductInput;       // blogType === 'product'일 때 (필수 항목 충족 필요)
  storeProfile?: StoreProfile;  // [Phase 2 · Epic 6] 저장된 가게 프로필을 프롬프트에 결합 (optional·비파괴)
  images?: ImageInput[];        // [Phase 2 · Epic 7] Vision 분석용 사진(base64). v3.0에서 사진 전송 정책 반전.
                                //   서버 미저장·생성 후 폐기·로그에 base64 미기록(NFR-10). 미포함 시 텍스트만으로 생성.
}

// [Phase 2 · Epic 7 / FR-18] 사진-텍스트 인터리브 결과 블록 (네이버 포스팅 순서)
export type DraftBlock =
  | { type: 'photo'; index: number; caption: string } // index = 업로드 순서
  | { type: 'text'; content: string };

// 생성 결과 (★ Mock과 Claude가 동일하게 채우는 고정 계약)
// 길이 목표(PRD FR-7): body 1,200~1,800자 / titles 3 / tags 5~10 / revisionGuide 2~4
export interface DraftResult {
  titles: [string, string, string]; // 제목 후보 정확히 3개 (각 제목 키워드 1회 포함)
  body: string;                      // 본문 초안 1,200~1,800자 (줄바꿈 보존 평문)
  tags: string[];                    // 키워드/태그 5~10개
  revisionGuide: string[];           // 수정 가이드 2~4개
  blocks?: DraftBlock[];             // [Phase 2 · Epic 7] 사진→텍스트 인터리브(업로드 순서). optional = 비파괴 확장.
                                     //   Phase 2(Vision)에서 채워짐. 기존 화면은 titles/body/tags/revisionGuide 그대로 사용 가능(AC-18.5).
}

// 가드레일 경고 (Soft Warning 전용 — Hard Block은 생성 전 차단이라 여기 안 옴)
export interface Warning {
  type: 'exaggeration' | 'false_review' | 'ranking_guarantee';
  phrase: string;   // 감지된 표현
  message: string;  // 사용자 안내(한국어)
}

// FR-15 결과 피드백 (3문항). MVP는 DB 미저장 — console/log 또는 추후 연결.
export interface Feedback {
  isNatural: boolean | number;      // ① 글이 자연스러운가 (thumbs 또는 1~5)
  isPublishable: boolean | number;  // ② 약간 수정해 올릴 수 있는가
  willReuse: boolean | number;      // ③ 다시 사용할 의향
}

// /api/generate 응답
export interface GenerateResponse {
  result: DraftResult;
  warnings: Warning[];
}

// /api/generate 오류 응답
export interface ErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string; // 한국어
  };
}

export type ApiErrorCode =
  | 'INVALID_INPUT'        // 필수값 누락
  | 'BLOCKED_CATEGORY'     // 금지 업종
  | 'MISSING_API_KEY'      // 키 없음
  | 'UPSTREAM_FAILED'      // Claude 호출 실패
  | 'PARSE_FAILED'         // 응답 파싱 실패
  | 'TIMEOUT';             // 타임아웃
// [Phase 3 · Epic 8] 인증·결제 도입 시 새 에러코드(예: UNAUTHENTICATED, FREE_QUOTA_EXCEEDED, PAYMENT_REQUIRED 등)가
//   추가될 수 있다. Phase 1~2에서는 위 6종으로 충분 — 지금 선반영하지 않는다(과설계 방지, §20).
```

> `titles`를 튜플 `[string, string, string]`로 둬서 "정확히 3개"를 타입 레벨에서 강제(AC-6.1).
> `Warning`/`Feedback`/`GenerateResponse`/`ErrorResponse`/`ApiErrorCode`는 v2.0 그대로 유지된다. `images`/`blocks`/`storeProfile`은 모두 **optional**이라 Phase 1 코드는 변경 없이 컴파일된다(비파괴).

---

## 4. Frontend Architecture

**단일 화면 상태 머신** (`app/page.tsx`에서 `useReducer` 또는 `useState`):

```
ScreenState = 'select' | 'form' | 'loading' | 'result' | 'error'
```

상태 흐름:

```
select  ── 유형 선택 ──▶  form
form    ── [생성하기] (검증 통과) ──▶  loading
loading ── 200 응답 ──▶  result
loading ── 4xx/5xx ──▶  error (입력값 보존)
result  ── [재생성] ──▶  loading   (입력 유지)
result  ── [유형 바꾸기] ──▶  select
error   ── [다시 시도] ──▶  loading
```

보관 상태(컨테이너에서 유지):
- `blogType`, `formData(DraftInput)`, `images(File[] — 미리보기용, 전송 안 함)`, `result`, `warnings`, `error`, `isLoading`, `feedback(Feedback | null — FR-15)`

핵심 규칙:
- **입력값은 재생성·오류 시에도 보존**(AC-3.3 / Story 2.5 / 4.4).
- `loading` 동안 [생성하기] disabled로 중복 호출 방지(AC-5.2).
- **[생성하기] 활성 조건 = 공통 필수(키워드·톤) + 유형별 필수 충족**. 맛집: 장소·지역·메뉴 / 제품: 제품명·카테고리·장점(AC-4.3). 누락 시 인라인 오류.
- `DisclaimerBanner`는 `layout.tsx`에 두어 전 화면 노출, 결과 화면에서 한 번 더 강조(Story 5.3).
- 클라이언트는 `lib/validateInput.ts`로 1차 검증 후에만 요청 → 서버가 동일 검증 재수행(신뢰 경계).
- **결과 화면 하단 `FeedbackWidget`** 노출 → 응답 시 `lib/recordFeedback.ts` 호출(MVP: console/log, 로그인 불요).

---

## 5. Backend / API Architecture

**라우트**: `POST /api/generate` (`src/app/api/generate/route.ts`)

요청 payload (storeProfile·images는 Phase 2에서 추가 — optional):

```json
{
  "blogType": "restaurant",
  "keywords": ["성수동 카페", "디저트"],
  "tone": "natural",
  "emphasis": "조용한 분위기 강조",
  "restaurant": { "placeName": "...", "region": "성수동", "menus": "..." },
  "storeProfile": { "storeName": "...", "category": "카페", "mood": "조용함", "target": "20-30대" },
  "images": [
    { "mediaType": "image/jpeg", "dataBase64": "<base64 — data URL prefix 제외>" }
  ]
}
```

> [Phase 2 · NFR-10] `images`는 **메모리에서만** 처리한다. 디스크/DB에 저장하지 않고, 응답 후 폐기하며, **로그에 원본/base64를 남기지 않는다**. Vision 전송은 Anthropic 데이터 처리 정책 범위 내에서 이뤄지며 사용자 고지(FR-21)와 실제 동작이 일치해야 한다.

성공 응답 `200` (blocks는 Phase 2에서 추가 — optional):

```json
{
  "result": {
    "titles": ["...", "...", "..."],
    "body": "...",
    "tags": ["#성수동카페", "..."],
    "revisionGuide": ["개인 경험 디테일을 한 문장 추가하세요", "..."],
    "blocks": [
      { "type": "photo", "index": 0, "caption": "입구 전경" },
      { "type": "text",  "content": "..." },
      { "type": "photo", "index": 1, "caption": "시그니처 디저트" },
      { "type": "text",  "content": "..." }
    ]
  },
  "warnings": [
    { "type": "exaggeration", "phrase": "무조건", "message": "과장 표현이 감지되었습니다. 직접 확인하세요." }
  ]
}
```

오류 응답 (코드별 HTTP 매핑):

| code | HTTP | 의미 |
|---|---|---|
| `INVALID_INPUT` | 400 | 필수값 누락 |
| `BLOCKED_CATEGORY` | 422 | 금지 업종 |
| `MISSING_API_KEY` | 500 | 서버 키 미설정 |
| `UPSTREAM_FAILED` | 502 | Claude 호출 실패 |
| `PARSE_FAILED` | 502 | 응답 파싱 실패 |
| `TIMEOUT` | 504 | 타임아웃 |

라우트 핸들러 처리 순서(서버 신뢰 경계):

```typescript
// route.ts (의사코드)
export async function POST(req: Request) {
  const input = await req.json();
  // input에는 storeProfile?(Epic 6) · images?(Epic 7, base64)도 함께 도착할 수 있다.
  // images는 메모리에서만 다루고 디스크/DB 미저장·로그 미기록(NFR-10).

  const invalid = validateInput(input);                 // 1) 필수값
  if (invalid) return err('INVALID_INPUT', invalid, 400);

  const blocked = preGenerationGuard(input);            // 2) 금지 업종 (생성 전, 비용 0)
  if (blocked) return err('BLOCKED_CATEGORY', blocked.message, 422);

  let result: DraftResult;
  try {
    result = await getGenerator().generate(input);      // 3) Mock or Claude
  } catch (e) {
    return mapGeneratorError(e);                         // MISSING_API_KEY/UPSTREAM/PARSE/TIMEOUT
  }

  const warnings = postGenerationScan(result);          // 4) 금지 표현 스캔
  return Response.json({ result, warnings });
}
```

> 가드레일이 **서버에서** 돌기 때문에 클라이언트 우회가 불가능(NFR-7).

---

## 6. Mock Generation Architecture (Epic 3)

교체의 척추 = 인터페이스:

```typescript
// server/generator/DraftGenerator.ts
import type { DraftInput, DraftResult } from '@/types';
export interface DraftGenerator {
  generate(input: DraftInput): Promise<DraftResult>;
}
```

Mock 구현:

```typescript
// server/generator/mockGenerator.ts
export const mockGenerator: DraftGenerator = {
  async generate(input) {
    await delay(700); // 로딩 UX 검증용 인위적 지연
    const label = input.blogType === 'restaurant' ? '맛집' : '제품';
    return {
      titles: [
        `${input.keywords[0]} ${label} 후기 ① `,
        `${input.keywords[0]} 솔직 리뷰 ② `,
        `${input.keywords[0]} 방문/사용기 ③ `,
      ],
      body: `[MOCK 본문] ${input.keywords.join(', ')} 기반 ${label} 초안...\n\n도입–본문–마무리 구조 자리표시자.`,
      tags: input.keywords.map(k => `#${k.replace(/\s/g, '')}`),
      revisionGuide: [
        '개인 경험 디테일(방문 시간, 느낌)을 한두 문장 추가하세요.',
        '사진을 본문 흐름에 맞게 배치하세요.',
        '과장 표현이 없는지 직접 확인하세요.',
      ],
    };
  },
};
```

선택자:

```typescript
// server/generator/index.ts
export function getGenerator(): DraftGenerator {
  return process.env.GENERATION_MODE === 'claude' ? claudeGenerator : mockGenerator;
}
```

> Mock과 Claude가 **같은 `DraftResult`** 를 반환하므로 결과 화면(Epic 3.2)은 두 모드에서 코드 변경 0. Epic 4는 `claudeGenerator.ts`만 채우고 env만 바꾸면 끝.

---

## 7. Claude API Integration Architecture (Epic 4)

- **API Key 환경변수**: `ANTHROPIC_API_KEY` (서버 전용, `NEXT_PUBLIC_` 접두사 금지 → 절대 클라이언트 노출 안 됨).
- **모델 설정 위치**: `server/config.ts` 한 곳.

```typescript
// server/config.ts  (PRD v2.1 Q10 확정값 + v3.0 Vision)
export const GENERATION_CONFIG = {
  model: process.env.CLAUDE_MODEL ?? 'claude-sonnet-4-6', // 기본 모델 확정
  // [Phase 2] Vision 호출용 모델을 분리하고 싶으면 별도 환경변수로:
  visionModel: process.env.CLAUDE_VISION_MODEL ?? process.env.CLAUDE_MODEL ?? 'claude-sonnet-4-6',
  maxTokens: 8192,        // 본문 1,200~1,800자 + 4종 출력 수용 (PRD 확정)
  temperature: 0.7,       // temperature/top_p는 하나만 사용(둘 다 동시 조정 금지)
  timeoutMs: 30_000,
  useStructuredJson: true,// structured JSON 출력 우선
  useAssistantPrefill: false, // assistant prefill 미사용 (PRD 확정)
  // [Phase 2] 이미지 제약(전송 한도). 정확한 이미지 한도/지원 형식은 claude-api 레퍼런스로 확인.
  maxImages: 5,
} as const;
```

> **[Phase 2] Vision 모델 주의**: `images`를 보낼 때는 **Vision 지원 모델**을 사용해야 한다. 정확한 모델 ID·이미지 개수/해상도/용량 한도는 `claude-api` 레퍼런스로 최종 확인한다(이 문서는 한 곳(`server/config.ts`)에서 관리하도록만 강제 — NFR-6). 이미지 토큰으로 회당 비용이 오르므로 모니터링 필요(NFR-2).

> v1.0의 `maxTokens: 2048`은 본문 1,200~1,800자 + 제목3·태그·가이드를 한 번에 담기엔 부족 → **8192로 상향**(PRD v2.1 확정).

claudeGenerator 구조:

```typescript
// server/generator/claudeGenerator.ts (의사코드)
export const claudeGenerator: DraftGenerator = {
  async generate(input) {
    if (!process.env.ANTHROPIC_API_KEY) throw new GeneratorError('MISSING_API_KEY');
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const prompt = buildPrompt(input);               // §8 (storeProfile·vision 결합 지점 포함)

    // [Phase 2 · Epic 7] 사진이 있으면 user 메시지 content를 배열로 구성:
    //   image content 블록(Anthropic Vision 포맷) + 텍스트 프롬프트.
    const hasImages = !!input.images?.length;
    const userContent = hasImages
      ? [
          ...input.images!.map(img => ({
            type: 'image' as const,
            source: { type: 'base64' as const, media_type: img.mediaType, data: img.dataBase64 },
          })),
          { type: 'text' as const, text: prompt.user },
        ]
      : prompt.user;

    try {
      const msg = await withTimeout(
        client.messages.create({
          model: hasImages ? GENERATION_CONFIG.visionModel : GENERATION_CONFIG.model, // Vision 지원 모델 필요
          max_tokens: GENERATION_CONFIG.maxTokens,
          temperature: GENERATION_CONFIG.temperature,
          system: prompt.system,
          messages: [{ role: 'user', content: userContent }],
        }),
        GENERATION_CONFIG.timeoutMs, // 초과 시 GeneratorError('TIMEOUT')
      );
      return parseResponse(msg);                       // §아래 (blocks 포함 파싱)
    } catch (e) {
      // [FR-17 AC-17.3] 사진 전송/분석 실패 시 텍스트만으로 graceful 폴백.
      if (hasImages && isImageRelatedFailure(e)) {
        const msg = await withTimeout(
          client.messages.create({
            model: GENERATION_CONFIG.model,
            max_tokens: GENERATION_CONFIG.maxTokens,
            temperature: GENERATION_CONFIG.temperature,
            system: prompt.system,
            messages: [{ role: 'user', content: prompt.user }], // 텍스트만
          }),
          GENERATION_CONFIG.timeoutMs,
        );
        return parseResponse(msg);  // 클라이언트에 한국어 폴백 안내 노출(NFR-5)
      }
      throw e;
    }
    // ※ 어떤 경로에서도 base64는 로그에 남기지 않는다(NFR-10).
  },
};
```

응답 파싱(`server/parseResponse.ts`):
- 프롬프트가 **JSON만** 출력하도록 지시(§8 스키마). 응답 텍스트에서 JSON 블록 추출 → `JSON.parse`.
- 필드 방어: `titles`가 3개 미만이면 패딩/절단, `tags` 빈 배열 허용, `revisionGuide` 비면 기본 1개 주입.
- [Phase 2] `blocks`는 **optional** — 있으면 검증 후 채우고(업로드 index 범위·타입), 없으면 기존 4종만 반환(비파괴).
- 파싱 실패 시 `GeneratorError('PARSE_FAILED')`.

오류/타임아웃:
- `withTimeout()` 유틸로 SDK 호출을 감싸 상한 적용.
- 모든 실패는 `GeneratorError(code)`로 정규화 → 라우트가 HTTP/한국어 메시지로 매핑(§5, §11).

---

## 8. Prompt Architecture (Epic 4.2)

분리 전략: **공통 골격 + 유형별 빌더 + 상수화된 규칙**.

```
buildPrompt(input)               // 디스패처 + 단일 합류 지점(프로필 + Vision)
 ├─ blogType === 'restaurant' → restaurantPrompt(input)
 └─ blogType === 'product'    → productPrompt(input)
        │ 각 빌더가 조립:
        ├─ TONE_INSTRUCTIONS[tone]      // constants/tones.ts
        ├─ SAFETY_RULES                 // server/prompts/safetyRules.ts (공통)
        ├─ OUTPUT_SCHEMA                // constants/outputSchema.ts (JSON 스키마, Phase 2에서 blocks 선택 확장)
        ├─ input.storeProfile           // [Phase 2 · Epic 6] 가게 프로필 결합 (FR-16 AC-16.4)
        ├─ input.images 안내            // [Phase 2 · Epic 7] Vision 분석 대상 사진 + 인터리브 blocks 지시 (FR-18)
        └─ 사용자 입력값 매핑
```

> **[Phase 2] 단일 합류 지점**: 프로필(Epic 6)과 Vision 사진(Epic 7)은 `buildPrompt`의 **한 합류 지점**에서 입력에 결합된다 — Epic 6.2와 7.4가 같은 지점을 공유한다(파이프라인 두 군데 동시 수정 회피). 프롬프트는 모델에게 **업로드 순서대로 사진-텍스트 인터리브 `blocks`** 를 생성하도록 지시한다(FR-18).

상수 분리:

```typescript
// constants/tones.ts
export const TONE_INSTRUCTIONS: Record<Tone, string> = {
  natural:      '자연스러운 후기체. 실제 경험을 담담히 서술. 광고 느낌 배제.',
  informative:  '정보 전달 중심. 항목별 설명. 객관적 표현.',
  promotional:  '부드러운 홍보형. 강요 없는 추천. 과장 금지.',
  casual:       '친근한 일상체. 구어적이고 편안한 말투.',
};

// constants/outputSchema.ts — 모델이 반드시 이 JSON만 출력
// [Phase 2] 사진이 있을 때는 "blocks"(photo/text 순서형 배열)를 선택적으로 추가하도록 확장한다.
//   blocks가 있어도 titles/body/tags/revisionGuide 4종은 그대로 유지(비파괴, AC-18.5).
export const OUTPUT_SCHEMA = `반드시 아래 JSON 형식으로만 답하라. 코드블록·설명 금지.
{
  "titles": ["제목1", "제목2", "제목3"],
  "body": "본문 초안(줄바꿈 \\n 포함)",
  "tags": ["#태그1", "#태그2"],
  "revisionGuide": ["수정 제안1", "수정 제안2"]
  // [Phase 2 · 사진 있을 때만] "blocks": [
  //   { "type": "photo", "index": 0, "caption": "..." },  // index = 업로드 순서
  //   { "type": "text",  "content": "..." }
  // ]
}`;
```

```typescript
// server/prompts/safetyRules.ts (공통 안전 규칙 — 프롬프트에 주입)
export const SAFETY_RULES = `
- 결과는 "초안"이다. 최종 단정 표현을 피하라.
- 검색 상위노출을 보장하는 어떤 표현도 쓰지 마라.
- 과장("최고", "무조건", "강추"), 허위 후기, 근거 없는 효능·효과 단정을 쓰지 마라.
- 실제 방문/사용을 단정하지 말고 입력된 정보 범위 안에서만 서술하라.
- [Vision] 사진을 분석해 본문에 반영하되, Vision 분석 결과에 근거하고 확신할 수 없는 디테일(정확한 색/수량/상호명 등)은 단정하지 말 것(환각 억제 — AC-2.2, 리스크 #6).
- 의료·법률·금융·투자·건강기능식품 관련 효능/수익/치료 주장을 하지 마라.
`;
// v2.1의 "사진 내용 단정 금지(비전 미사용)" 규칙은 Vision 도입으로 철회 →
// 위 [Vision] 라인(분석 근거·확신 없는 디테일 단정 금지)으로 대체.
```

유형별 빌더 차이 (PRD FR-7 구조 규칙 확정 — `constants/structureRules.ts`로 분리):
- `restaurantPrompt` (6단): ① 자연스러운 도입 → ② 장소/지역/방문 맥락 → ③ 메뉴와 맛 → ④ 분위기/공간/서비스 → ⑤ 추천 대상 → ⑥ 마무리(재방문/추천 뉘앙스).
- `productPrompt` (7단): ① 사용하게 된 상황 → ② 제품명/카테고리 소개 → ③ 주요 장점 → ④ 실제 사용 상황 → ⑤ 추천 대상 → ⑥ (있을 경우) 구매처/브랜드 자연 포함 → ⑦ 마무리. 효능 단정 금지를 한 번 더 강조(AC-12.4).

공통 출력 규칙(상수화):
```typescript
// constants/structureRules.ts
export const OUTPUT_TARGETS = {
  bodyMinChars: 1200,
  bodyMaxChars: 1800,
  titleCount: 3,        // 각 제목에 핵심 키워드 1회 포함
  tagMin: 5, tagMax: 10,
  guideMin: 2, guideMax: 4,
} as const;

// 키워드 사용 규칙: 제목 1회 / 본문 2~5회 자연스럽게. 반복용 부자연 문장 금지. 상위노출 보장 표현 금지.
export const KEYWORD_RULES = '핵심 키워드는 제목에 1회, 본문에 자연스럽게 2~5회. 억지 반복 금지.';
```

> 모든 안전 규칙·톤·구조·길이·스키마가 **상수 파일**에 있어 반복 튜닝 가능(NFR-6). 프롬프트 본문은 빌더가 조립만.
> structured JSON 출력 우선 + assistant prefill 미사용(§7) — 파싱은 응답 JSON을 직접 사용.

---

## 9. Image Upload & Vision Handling (Story 2.4 + Epic 7 / PRD FR-2·17·21 — v3.0 재작성)

> **v3.0 변경**: 사진은 더 이상 미리보기 전용이 아니다. **base64로 인코딩되어 `/api/generate`로 전송, Claude Vision으로 분석되어 본문에 반영된다(Epic 7).** v2.1의 "사진 외부 미전송 / 서버는 사진 존재를 모름(비전 미사용)" 서술은 모두 철회·대체됐다.

- **미리보기(유지)**: 사진은 클라이언트 메모리에 존재. `URL.createObjectURL(file)`로 썸네일 렌더, 언마운트 시 `revokeObjectURL`. 상태는 `File[]` 배열 — 추가/삭제/순서변경은 배열 조작.
- **[Phase 2] 전송(신규, Story 7.1)**: 생성 시점에 각 파일을 base64로 인코딩(`lib/imageEncode.ts`)해 `DraftInput.images`(image content 블록)로 `/api/generate`에 포함한다(AC-17.1, 과거 AC-2.4 반전).
- **[Phase 2] 미저장 정책(NFR-10)**: 자체 서버에 영속 저장하지 않고 **생성 호출에만 사용 후 폐기**한다. 디스크/DB 미저장, **로그에 base64 미기록**. 실제 동작이 고지(FR-21)와 일치해야 함(AC-21.3).
- **[Phase 2] UI 고지(FR-21, Story 7.1)**: 업로드 UI에 **"사진은 글 생성에만 사용되며 저장되지 않습니다"** 문구 노출. 문구는 `constants/disclaimers.ts` 상수로 분리(AC-21.2).
- **[Phase 2] 순서(AC-2.5)**: **업로드 순서가 결과 `blocks`(사진-텍스트 인터리브)의 순서 기준**이 된다(FR-18). `ImageInput`에는 별도 index 필드가 없고 배열 순서가 곧 `blocks[].photo.index`와 매핑된다.
- **제약(유지, `lib/imageConstraints.ts`로 분리)**:

```typescript
// lib/imageConstraints.ts
export const IMAGE_CONSTRAINTS = {
  maxCount: 5,                 // 최대 5장
  maxBytesPerFile: 5 * 1024 * 1024,   // 장당 5MB
  maxBytesTotal: 20 * 1024 * 1024,    // 전체 20MB
  acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'], // jpg/jpeg/png/webp
} as const;
// input: accept="image/jpeg,image/png,image/webp"
```

- 초과 시(5장 초과 / 장당 5MB 초과 / 합계 20MB 초과 / 형식 불일치) 업로드 거부 + 한국어 안내(AC-2.3).
- **환각 억제(AC-2.2)**: 본문은 Vision 분석 결과에 근거하되, 확신할 수 없는 디테일(정확한 색/수량/상호)은 단정하지 않는다 — SAFETY_RULES(§8)에 반영.
- **graceful 폴백(AC-17.3)**: 사진 전송/분석 실패 시 텍스트만으로 진행 + 한국어 안내(§7 claudeGenerator).

---

## 10. Guardrails / Safety Architecture (Epic 5 / PRD v2.1 FR-12·13 확정)

**2단계 방어 — Hard Block(생성 전 차단) / Soft Warning(생성 후 경고).** PRD v2.1에서 두 단계의 대상이 명확히 분리됐다.

> **[v3.0 구현 순서 근거]** Vision(Epic 7) 도입으로 본문이 길고 풍부해지면 과장·규제 표현의 노출 면적이 커진다. 따라서 가드레일(Epic 5)을 **Vision(Epic 7) 도입 전에 먼저 완료**한다(§13·§15). 아래 Hard/Soft 테이블은 v3.0에서도 그대로 유효하다.

### (A) 생성 전 차단(Hard Block) — `preGenerationGuard()` (Story 5.1)
- **입력**(키워드·장소명·제품명·카테고리·강조)에서 ① 규제 업종 카테고리 키워드 ② 법적 리스크가 큰 표현을 매칭.
- 매칭 시 **Claude 호출 전에** `BLOCKED_CATEGORY`로 중단 → API 비용 0, 우회 불가(서버 실행). 경고 후 진행이 아니라 **생성 자체 차단**.

```typescript
// constants/bannedCategories.ts  (PRD v2.1 Q5 확정 초기 목록)
export const BANNED_CATEGORIES = [
  { name: '의료',         keywords: ['병원','치과','한의원','성형외과','피부과','시술','치료','약','의약품'] },
  { name: '법률',         keywords: ['변호사','소송','형사','민사','고소','합의'] },
  { name: '금융/투자',    keywords: ['대출','보험','카드','주식','코인','선물','투자','수익률'] },
  { name: '건강기능식품', keywords: ['건강기능식품','영양제','다이어트약','보충제','효능','완치','치료효과'] },
];

// constants/bannedPhrases.ts — Hard Block 표현(법적 리스크): 입력 단계에서 차단
export const HARD_BLOCK_PHRASES = ['치료','완치','수익보장','대출승인','법률승소'];
```

### (B) 생성 후 경고(Soft Warning) — `postGenerationScan()` (Story 5.2 / 5.3)
- 생성된 `DraftResult`(제목+본문+태그) 텍스트에서 **Soft Warning 표현**만 탐지 → `Warning[]` 반환(차단이 아닌 **경고**).
- PRD 정책: 자연스러운 후기 문맥에서 필요한 표현까지 과도하게 막지 않도록 **경고 중심**. 상위노출 보장 표현은 경고 + UI 강조.

```typescript
// constants/bannedPhrases.ts — Soft Warning 표현(생성 후 경고) (PRD v2.1 Q9 확정)
export const SOFT_WARNING_PHRASES = {
  exaggeration: ['최고','무조건','완벽','100%','역대급','인생템','무조건 추천','효과 보장','부작용 없음','누구나 성공','확실한 수익'],
  ranking:      ['상위노출 보장','검색 1위 보장'],
};
```

분담 요약:

| 종류 | 검사 대상 | 시점 | 동작 |
|---|---|---|---|
| 규제 업종 카테고리 | **입력** | 생성 **전** | **Hard Block**(422 차단) |
| 법적 리스크 표현(치료/완치/수익보장/대출승인/법률승소) | **입력** | 생성 **전** | **Hard Block**(422 차단) |
| 과장 표현(최고/무조건/완벽/100% …) | 생성 결과 | 생성 **후** | **Soft Warning**(경고, 차단 X) |
| 상위노출 보장/검색 1위 보장 | 생성 결과 + 프롬프트 사전 억제 | 생성 후 | Soft Warning + UI 강조 |
| 면책/비보장 안내 | — | 항상 | 배너 상시 노출 |

> 프롬프트 단계(SAFETY_RULES)에서 1차 억제 → 생성 후 스캔에서 2차 검증. "심각 결함" 기준(NFR-7)을 2중으로 막는다.
> **주의(불일치 해소)**: v1.0 아키텍처는 `완치/치료`를 생성 후 efficacy 경고로 뒀으나, PRD v2.1은 이를 **Hard Block(생성 전 차단)** 으로 확정 → 위처럼 입력 차단으로 이동. Epic Story 5.2도 동일하게 조정 필요(§17).

---

## 11. Error Handling

| 상황 | 감지 위치 | 처리 |
|---|---|---|
| 필수 입력 누락 | 클라(1차) + 서버 `validateInput` | 버튼 비활성 + 인라인 오류 / `INVALID_INPUT` 400 |
| 금지 업종 감지 | 서버 `preGenerationGuard` | `BLOCKED_CATEGORY` 422 + "MVP 미지원 업종" 안내 |
| API Key 없음 | 서버 `claudeGenerator` | `MISSING_API_KEY` 500 + "서버 설정 필요" 안내 |
| Claude 호출 실패 | 서버 try/catch | `UPSTREAM_FAILED` 502 + 재시도 경로 |
| 응답 파싱 실패 | 서버 `parseResponse` | `PARSE_FAILED` 502 + 재시도 권장 |
| 타임아웃 | 서버 `withTimeout` | `TIMEOUT` 504 + 재시도 |
| 복사 실패 | 클라 `CopyButton` | Clipboard API reject → "수동 선택 복사" 폴백 안내 |

- 모든 서버 메시지는 **한국어**(NFR-4). 실패해도 클라이언트는 **입력값 보존**(NFR-5).
- 에러는 `ErrorResponse` 단일 형태로 통일 → 클라이언트 처리 단순화.

---

## 12. Testing Strategy (최소)

순수 함수 중심의 단위 테스트만. (Vitest 권장 — Next.js와 가볍게 붙음)

| 대상 | 테스트 | 이유 |
|---|---|---|
| `validateInput` | 필수값 누락/통과 케이스 | 신뢰 경계 |
| `buildPrompt` / 빌더 | 유형별로 톤·안전규칙·스키마가 프롬프트에 포함되는지 | 회귀 방지 |
| `mockGenerator` | `DraftResult` 형태(제목 3개·필드 채움) 보장 | 계약 고정 |
| `parseResponse` | 정상 JSON / 깨진 JSON / titles<3 방어 | 파싱 견고성 |
| `preGenerationGuard` | 금지 업종 차단 / 정상 통과 | 안전(NFR-7) |
| `postGenerationScan` | 금지 표현 탐지 → warnings | 안전(NFR-7) |

- E2E/컴포넌트 테스트는 MVP 제외(과설계). 가드레일·파싱만 반드시 커버.

---

## 13. Environment Variables

`.env.local` (git 제외):

```bash
ANTHROPIC_API_KEY=sk-ant-...      # 서버 전용. NEXT_PUBLIC_ 금지.
CLAUDE_MODEL=claude-sonnet-4-6    # 선택(미설정 시 config 기본값)
CLAUDE_VISION_MODEL=              # [Phase 2 · 선택] Vision 모델을 분리할 때만. 미설정 시 CLAUDE_MODEL 사용.
GENERATION_MODE=mock              # mock | claude  (Epic 3=mock, Epic 4=claude)

# ── Phase 3 전용 (Epic 8 — 가치 검증 후. 전부 서버 전용, NEXT_PUBLIC_ 금지) ──
# TOSS_SECRET_KEY=                # [Phase 3] PG(토스페이먼츠 등) 시크릿 — 서버에서만 (NFR-11)
# SESSION_SECRET=                 # [Phase 3] 세션/토큰 서명용 시크릿 (인증)
# (DB 접속 정보 등 영속 저장소 설정도 Phase 3에서 추가 — NFR-9)
```

`.env.example` (커밋, 값 없음):

```bash
ANTHROPIC_API_KEY=
CLAUDE_MODEL=
CLAUDE_VISION_MODEL=
GENERATION_MODE=mock
# Phase 3 (Epic 8) placeholder — 도입 시점에 활성화:
# TOSS_SECRET_KEY=
# SESSION_SECRET=
```

핵심 안전 규칙:
- `NEXT_PUBLIC_` 접두사가 붙지 않은 변수는 **서버 번들에만** 포함 → 브라우저에 절대 노출 안 됨.
- API Key는 `route.ts`/`server/**` 에서만 읽는다. 클라이언트 코드에서 `process.env.ANTHROPIC_API_KEY` 참조 금지(undefined가 됨).

---

## 14. Deployment Path for Later

로컬 MVP → 호스팅(Vercel) 전환 시 **추가만 하면 되는 것** (코드 구조 변경 불필요):

1. GitHub 저장소 연결 → Vercel import (`next build` 자동 인식).
2. Vercel 대시보드 **Environment Variables**에 `ANTHROPIC_API_KEY`, `GENERATION_MODE=claude`, `CLAUDE_MODEL` 입력.
3. (필요 시) Route Handler `maxDuration` 상향(타임아웃 30s 수용).
4. 끝. DB·인증·CDN 설정 불필요.

> 이미 서버/클라 경계가 Next.js 구조로 잡혀 있어 "리프트 앤 시프트"가 아니라 그냥 배포다. 로그인·결제·DB는 그때 가서 별도 에픽으로.

---

## 15. Implementation Order by Story (파일 생성 순서)

> Epic/Story 순서에 맞춘 "이 파일부터" 가이드. 각 단계 끝에서 동작 산출물이 남는다.

**Epic 1 — 기반 & 유형 선택**
1. `tsconfig.json`(strict), `package.json`, `next.config.mjs` → `app/layout.tsx`, `app/page.tsx`, `globals.css` *(Story 1.1)*
2. `types/index.ts`(BlogType), `constants/blogTypes.ts` → `components/TypeSelector.tsx` *(Story 1.2)*
3. `constants/disclaimers.ts` → `components/DisclaimerBanner.tsx` (layout에 장착) *(Story 1.3)*

**Epic 2 — 입력 폼**
4. `types/index.ts`(Tone, DraftInput 확장), `constants/tones.ts` → `components/forms/CommonFields.tsx` *(Story 2.1)*
5. `types`(RestaurantInput), `constants/formFields.ts` → `components/forms/RestaurantForm.tsx` *(Story 2.2)*
6. `types`(ProductInput) → `components/forms/ProductForm.tsx` *(Story 2.3)*
7. `components/forms/ImageUploader.tsx` (메모리 미리보기) *(Story 2.4)*
8. `lib/validateInput.ts` → `components/forms/GenerateButton.tsx` *(Story 2.5)*

**Epic 3 — Mock 결과**
9. `types`(DraftResult, Feedback), `server/generator/DraftGenerator.ts`, `mockGenerator.ts`, `index.ts` *(Story 3.1)*
10. `components/result/*`(ResultView·TitleList·BodyDraft·TagList·RevisionGuide) *(Story 3.2)*
11. `components/result/CopyButton.tsx` *(Story 3.3)*
12. `app/page.tsx` 상태머신에 loading/재생성 연결 *(Story 3.4)*
    - ※ 이 시점엔 `app/api/generate/route.ts`를 만들어 `getGenerator()`(mock) 호출하도록 연결
13. `constants/feedbackQuestions.ts`, `lib/recordFeedback.ts` → `components/result/FeedbackWidget.tsx` (결과 화면 하단) *(FR-15 — 신규 Story 필요, §17 참조)*

**Epic 4 — 실제 Claude**
14. `server/config.ts`(model `claude-sonnet-4-6`, maxTokens 8192, prefill 미사용) → `server/generator/claudeGenerator.ts` 골격 *(Story 4.1)*
15. `constants/outputSchema.ts`·`structureRules.ts`, `server/prompts/*`(safetyRules·restaurant·product·buildPrompt) *(Story 4.2)*
16. `server/parseResponse.ts`(structured JSON) → `route.ts`가 `GENERATION_MODE`로 claude 사용 *(Story 4.3)*
17. `withTimeout` 유틸 + `mapGeneratorError` → 에러 처리 완성 *(Story 4.4)*

**Epic 5 — 가드레일** *(Phase 1 — Vision 도입 전 먼저 완료)*
18. `constants/bannedCategories.ts` + `HARD_BLOCK_PHRASES` → `server/guardrails/preGenerationGuard.ts` → `route.ts` 2단계에 삽입 *(Story 5.1)*
19. `SOFT_WARNING_PHRASES` → `server/guardrails/postGenerationScan.ts` + `components/result/WarningBanner.tsx` *(Story 5.2)*
20. `disclaimers.ts` 결과 화면 강조(상위노출 비보장 확정) *(Story 5.3)*

> 9번에서 `DraftResult`를 고정하는 순간 결과 화면·복사·실제 API가 모두 같은 계약 위에서 움직인다. 이 한 가지가 Mock→Claude 전환을 무통증으로 만든다.

**Epic 6 — 가게 프로필 (Phase 2 · Epic 5와 병행 가능)**
21. `types/index.ts`(StoreProfile), `constants/storeProfile.ts`(키/스키마·schemaVersion), `lib/storeProfile.ts`(읽기/쓰기/삭제) → `components/profile/StoreProfileForm.tsx` *(Story 6.1)*
22. `app/page.tsx`에서 프로필 자동 로드·프리필 + `server/prompts/buildPrompt.ts`에 프로필 결합 지점 추가 *(Story 6.2)*

**Epic 7 — Vision & 인터리브 결과 (Phase 2 · Epic 5 완료 후 시작)**
23. `lib/imageEncode.ts`(File→base64) + `components/forms/ImageUploader.tsx` 전송 활성화 + `constants/disclaimers.ts` 사진 고지(FR-21) *(Story 7.1)*
24. `types/index.ts`(ImageInput, DraftInput.images) + `server/generator/claudeGenerator.ts` image content 블록·Vision 호출·graceful 폴백 + `server/config.ts` visionModel/이미지 제약 + `buildPrompt.ts` Vision 결합·환각 억제 *(Story 7.2)*
25. `types/index.ts`(DraftBlock, DraftResult.blocks) + `constants/outputSchema.ts` blocks 확장 + `server/parseResponse.ts` blocks 파싱 + `components/result/BlockList.tsx`·`ResultView.tsx` 렌더 + `CopyButton.tsx` 순서·사진 마커 보존 *(Story 7.3)*
26. `buildPrompt.ts` 프로필(6.2)+Vision(7.2) 합류 통합 → 프로필+사진만으로 첫 글 자동 생성(무료 데모) *(Story 7.4 = Phase 2 가치 검증 게이트)*

**Epic 8 — 계정 & 결제 (Phase 3 · 가치 검증 통과 후에만 착수)**
27. `server/auth/*` 비밀번호리스 인증(매직링크/소셜) + 영속 저장소 도입 + localStorage 프로필 계정 귀속 마이그레이션 *(Story 8.1)*
28. `server/metering/*` 무료 첫 글 게이트(계정 귀속 메터링·서버 강제) + `route.ts`에 게이트 삽입 *(Story 8.2)*
29. `server/payment/*` 토스 PG 위임·결제 상태 서버 검증·웹훅 + `TOSS_SECRET_KEY` 등 환경변수 *(Story 8.3)*

> 21~26은 모두 **optional 비파괴 확장** 위에서 움직인다(`storeProfile`/`images`/`blocks`). Phase 1 코드는 변경 없이 컴파일된다. 27~29(Phase 3)는 §20 참조 — 가장 무거운 인프라라 7.4 가치 검증 통과 후에만.

---

## 16. Feedback Architecture (FR-15, 신규 — PRD v2.1)

결과 화면 하단에서 **로그인 없이** 간단 정성 평가를 수집한다. MVP는 **영속 DB 미사용** — 운영자가 직접 검증할 수 있으면 충분(NFR-9).

- **위치**: `components/result/FeedbackWidget.tsx` (결과 화면 `ResultView` 하단).
- **3문항(`constants/feedbackQuestions.ts`)**: ① 글이 자연스러운가? ② 약간 수정해서 블로그에 올릴 수 있는가? ③ 다시 사용할 의향이 있는가?
- **최소 구현**: thumbs up/down 또는 1~5점 — `Feedback` 타입(§3)으로 표현(boolean | number 둘 다 허용).
- **기록(`lib/recordFeedback.ts`)**: MVP는 `console.log`(또는 개발용 in-memory). **추후 연결 지점**으로 함수 1개만 두어, 나중에 `POST /api/feedback`로 교체 가능하게 둔다(가드레일 generator 교체와 동일 패턴).

```typescript
// lib/recordFeedback.ts (MVP)
import type { Feedback } from '@/types';
export function recordFeedback(fb: Feedback): void {
  // MVP: 콘솔/로그로만. Post-MVP에서 /api/feedback 또는 외부 수집으로 교체.
  console.log('[feedback]', JSON.stringify(fb));
}
```

- **DB 없음 / 로그인 없음 / 이메일 식별 없음** — 전부 Post-MVP(PRD §12 Deferred D-2~D-5).
- 사진과 마찬가지로 피드백도 `/api/generate` 흐름과 **분리** — 결과 표시 후 클라이언트에서 독립적으로 처리.

---

## 17. 정합성 (PRD v3.0 ↔ Epic v3.0 ↔ Architecture v3.0)

> **v3.0 정렬 완료**: v2.1 시점의 "Epic 문서 v1.0 미갱신" 불일치는 **Epic/Story 문서가 v3.0으로 갱신되며 해소됐다**(D-1~D-8 반영). 본 아키텍처(v3.0)·PRD(v3.0)·Epic(v3.0)이 서로 정렬돼 있다.

| 항목 | 상태 |
|---|---|
| PRD v3.0 ↔ Epic v3.0 ↔ Architecture v3.0 | ✅ 정렬 완료 (Vision/blocks/프로필/Phase 구분 일치) |
| v2.1 잔여 불일치 (D-1~D-8) | ✅ Epic v3.0 갱신으로 해소 (필수값 확정·사진 제약·Hard/Soft 분리·모델·길이 목표·FR-15 Story 3.5) |

**남은 follow-up (PM 확정 필요):**
- **brief.md 동기화**: 상위 브리프가 아직 v3.0 방향(프로필+Vision+결제)으로 갱신되지 않음 → `bmad-product-brief` update 권장.
- **Phase 3 세부 확정 시점 재검토**: PG/인증 라이브러리·영속 저장소 제품 선택은 **Phase 3 kickoff**(7.4 가치 검증 통과 후)에 확정 → 그때 §1 Phase 3 스택·§20을 placeholder에서 확정값으로 갱신·재검토.
- **IR 점검**: `bmad-check-implementation-readiness`로 PRD·Epic·Architecture 3자 정합성 최종 점검 권장.

---

## 18. Store Profile Architecture (Epic 6 / FR-16 · Phase 2)

가게명·업종·분위기·타겟·기본 톤을 **최초 1회** 입력하면 저장되어 이후 생성 시 자동 적용된다. **무로그인·기기 단위.**

- **저장소(Phase 2)**: 브라우저 **localStorage**. 계정/DB 없음. (Phase 3에서 계정 귀속 마이그레이션.)
- **키/스키마 상수(`constants/storeProfile.ts`)**: 키 이름과 스키마를 상수로 분리(NFR-6, AC-16.5). **`schemaVersion`을 포함**해 Phase 3 마이그레이션을 대비한다.

```typescript
// constants/storeProfile.ts
export const STORE_PROFILE_KEY = 'blogAiWriter.storeProfile.v1';
export const STORE_PROFILE_SCHEMA_VERSION = 1;
// 저장 형태: { schemaVersion: number, profile: StoreProfile }
```

- **읽기/쓰기/삭제(`lib/storeProfile.ts`)**: localStorage 접근을 한 곳에 격리. `schemaVersion` 불일치 시 마이그레이션 훅을 둘 자리.
- **자동 로드·프리필(Story 6.2)**: 재방문 시 `app/page.tsx`가 프로필을 로드해 입력 단계를 프리필/생략. 프로필이 없으면 등록 화면(`StoreProfileForm`)으로 유도.
- **프롬프트 결합(AC-16.4)**: `buildPrompt`의 단일 합류 지점에서 `input.storeProfile`을 결합한다(§8). Vision 결합(Epic 7)과 같은 지점을 공유.
- **Phase 3 마이그레이션 고려**: 계정 도입(Epic 8) 시 localStorage 프로필을 계정 귀속으로 옮긴다. `schemaVersion` + `lib/storeProfile.ts`의 격리가 마이그레이션을 단순화한다.

---

## 19. Vision Architecture (Epic 7 / FR-17·18·21 · Phase 2)

업로드 사진을 Claude Vision으로 분석해 본문에 반영하고, 결과를 "사진→텍스트" 인터리브 `blocks`로 제공한다. **v3.0에서 "사진 외부 미전송"(v2.1 NFR-3) 철회.**

- **base64 인코딩(`lib/imageEncode.ts`, Story 7.1)**: 생성 시점에 `File` → base64. `DraftInput.images: ImageInput[]`로 전송. (data URL prefix 제외 — §3.)
- **image content 블록(Story 7.2, §7)**: `claudeGenerator`가 user 메시지 content를 배열로 구성 — Anthropic Vision 포맷 `{ type: 'image', source: { type: 'base64', media_type, data } }` + 텍스트 프롬프트. **Vision 지원 모델** 사용(`server/config.ts`의 `visionModel`). 정확한 모델 ID·이미지 한도는 `claude-api` 레퍼런스로 확인.
- **미저장 정책(NFR-10)**: 사진은 **메모리에서만** 처리. 디스크/DB 미저장, 응답 후 폐기, **로그에 원본/base64 미기록**. UI 고지(FR-21)와 실제 동작 일치(AC-21.3).
- **프라이버시 고지(FR-21)**: 업로드 UI에 "사진은 글 생성에만 사용되며 저장되지 않습니다" — `constants/disclaimers.ts` 상수.
- **인터리브 blocks(FR-18, Story 7.3)**:
  - 생성: 프롬프트가 **업로드 순서대로** `blocks`(photo: index+caption / text: content)를 생성하도록 지시. OUTPUT_SCHEMA에 선택 확장(§8).
  - 파싱: `parseResponse`가 `blocks`(optional) 검증·채움 — index 범위·타입 방어(§7).
  - 렌더: `components/result/BlockList.tsx`가 사진-텍스트 교차로 렌더, `ResultView`에 통합(AC-18.3).
  - 복사: `CopyButton` 확장 — 네이버 붙여넣기 순서(사진 위치 마커 포함) 보존(AC-18.4).
  - 비파괴: `titles/body/tags/revisionGuide` 계약 유지 — 기존 화면 무변경 가능(AC-18.5).
- **graceful 폴백(AC-17.3)**: 사진 전송/분석 실패 시 텍스트만으로 진행 + 한국어 안내(§7).
- **환각 억제(AC-2.2)**: Vision 분석에 근거하되 확신 없는 디테일(색/수량/상호)은 단정 금지 — SAFETY_RULES(§8).
- **비용(NFR-2)**: 이미지 토큰으로 회당 비용 상승(특히 5장) → 모니터링. 무료는 첫 글 1회로 제한(FR-19, Phase 3).

---

## 20. Account & Payment Architecture (Epic 8 / FR-19·20 · Phase 3)

> ⚠️ **Phase 3 전용 — 가치 검증(Story 7.4) 통과 후에만 착수.** v3.0에서 새로 들어오는 가장 무거운 인프라(NFR-9/11). **정확한 PG·인증 라이브러리·DB 제품 선택은 Phase 3 kickoff에서 확정**한다. 아래는 방향·옵션 수준의 고수준 설계다.

- **비밀번호리스 인증(Story 8.1 / AC-19.4)**: 이메일 매직링크 또는 소셜 로그인. 사용자 식별자를 서버 저장소에 보관. 세션/토큰 관리. localStorage 프로필을 **계정 귀속으로 마이그레이션**(§18). 라이브러리는 placeholder(예: Auth.js 등 후보) — 미확정.
- **무료 게이트 = 계정 귀속 메터링(Story 8.2 / AC-19.1~3)**: 무료 1회는 **계정 귀속 메터링으로 서버에서 강제**한다 — 클라이언트 우회 불가. **익명 localStorage 게이트는 시크릿창·기기변경으로 우회되므로 미채택.** 무료 소진 후 결제 유도 화면. 게이트는 `route.ts`(서버)에서 검사.
- **결제 = PG 위임(Story 8.3 / FR-20·NFR-11)**: **토스페이먼츠(또는 동급)** 에 위임. **카드·민감 결제정보는 자체 서버에 저장하지 않는다**(PG 위임, AC-20.3). 결제/구독 상태는 **서버에서 검증**하고, **웹훅으로 상태 동기화** 권장. PG 시크릿(`TOSS_SECRET_KEY` 등)은 **서버 환경변수**로만 관리(NEXT_PUBLIC_ 금지). 결제 실패/취소/환불 경로 한국어 처리(AC-20.4).
- **영속 저장소 도입(NFR-9)**: Phase 3부터 사용자 식별·무료 메터링·결제 상태를 위한 서버 저장소가 필요하다. 제품 미확정 — Phase 3에서 선택.
- **에러 코드 확장(§3)**: 인증·결제 도입 시 `ApiErrorCode`에 새 코드(예: 인증 필요·무료 소진·결제 필요)가 추가될 수 있다. 지금 선반영하지 않는다(과설계 방지).
- **단계 분리 근거(§13)**: Phase 2(프로필+Vision, 무로그인)로 **가치**를 먼저 검증 → Phase 3(계정+결제)로 **수익**을 검증. 가치 미검증 시 Epic 8 인프라를 짓지 않는다 — 가장 비싼 결정을 가장 늦게.
