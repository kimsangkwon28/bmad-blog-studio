---
story_id: "3.1"
story_key: "3-1-mock-generation-service"
title: "Mock 생성 서비스"
epic: "Epic 3 — Mock 결과 생성 & 출력"
status: review
baseline_commit: 6479697
priority: Must
created: 2026-06-20
author: Claude (자동 사이클 — 생성+구현)
source_prd: ../planning-artifacts/prd/PRD-blog-auto-writing-2026-06-14.md          # v2.1 (FR-5~9)
source_epics: ../planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md  # v2.1 (Story 3.1)
source_architecture: ../planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md  # v2.0 (§3·§6·§15 step 9)
prev_story: ./2-5-input-validation-generate-button.md
intended_consumer: Codex (구현 에이전트)
---

# Story 3.1 — Mock 생성 서비스

## 1. Story ID
`3.1` (key: `3-1-mock-generation-service`)

## 2. Story Title
Mock 생성 서비스 — `DraftGenerator` 인터페이스 + `mockGenerator` + `getGenerator()` 선택자, `DraftResult`/`DraftInput` 타입 확정

## 3. User Story
**개발자로서**, 입력값을 받아 정해진 형태의 가짜 결과(제목3·본문·태그·가이드)를 돌려주는 Mock 서비스를 원한다.
**그 이유는** 결과 화면·복사·재생성 흐름을 실제 Claude API 비용 없이 만들고 검증하기 위해서다.

## 4. Context

이 Story는 **Epic 3의 첫 단계**로, Mock↔Claude 교체의 "척추"가 되는 **인터페이스와 결과 타입을 고정**한다. Architecture §6/§15 step 9의 핵심: 여기서 `DraftResult`를 고정하는 순간 결과 화면(3.2)·복사(3.3)·실제 API(Epic 4)가 모두 같은 계약 위에서 움직인다.

- **선행 Story (Epic 1~2)**: `types/index.ts`에 `BlogType`/`Tone`/`CommonInput`/`RestaurantInput`/`ProductInput`이 있다. `DraftInput`/`DraftResult`/`Feedback`/`Warning`은 의도적으로 Epic 3로 이연됐다(모든 하위 타입이 이제 존재하므로 안전하게 조립 가능).
- **서버/클라 경계** (Architecture §2): `src/server/**`는 클라이언트에서 import 금지. Mock 생성기는 `src/server/generator/`에 두고, 클라이언트는 Epic 3.4에서 만들 API 라우트(`/api/generate`)를 통해 접근한다. 이번 Story는 서버 측 모듈만 만든다(아직 라우트·클라이언트 연결 없음).
- **설계 결정 — `DraftInput` 조립**: Architecture §3의 `DraftInput`은 `keywords: string[]`, `tone: Tone`(non-null), `emphasis?`, `restaurant?`/`product?`를 담는 최종 계약이다. 편집 상태(`CommonInput.tone`은 `null` 가능)와 달리 `DraftInput`은 검증 통과 후의 확정 값이다. 이번엔 **타입만 추가**하고, 편집 상태→`DraftInput` 조립은 Story 3.4(라우트 연결)에서 수행한다.
- **설계 결정 — `getGenerator()`**: Architecture §6대로 `GENERATION_MODE === 'claude'`면 claudeGenerator, 아니면 mockGenerator를 반환한다. claudeGenerator는 Epic 4 소관이므로 **이번엔 import하지 않는다** — `index.ts`는 mock만 반환하되, Epic 4가 한 줄만 바꾸면 되도록 분기 구조를 갖춘다(주석으로 Epic 4 연결 지점 명시).
- **확정 스택** (Architecture §1): Next.js 14.2.5, TS `strict`, React 내장 상태. AI SDK 미도입(Epic 4).

## 5. Scope (이 Story에서 구현할 것)

1. **`types/index.ts` 수정** — Architecture §3의 **`DraftResult`**, **`DraftInput`**, **`Feedback`** 인터페이스 추가. (`Warning`/`GenerateResponse`/`ErrorResponse`/`ApiErrorCode`는 라우트·가드레일 소관 Story로 이연 — 단, 이번에 라우트가 없으므로 추가하지 않는다.)
2. **`server/generator/DraftGenerator.ts`** 신규 — `DraftGenerator` 인터페이스(`generate(input: DraftInput): Promise<DraftResult>`).
3. **`server/generator/mockGenerator.ts`** 신규 — 인터페이스 구현. 제목 정확히 3개, 본문(줄바꿈 보존), 태그 5~10개, 수정 가이드 2~4개. **blogType별로 내용 분기**. ~700ms 인위 지연.
4. **`server/generator/index.ts`** 신규 — `getGenerator()` 선택자(`GENERATION_MODE`로 mock/claude 분기, 현재는 mock만).
5. 한글 UTF-8 유지. `npx tsc --noEmit` / `build` / `lint` 게이트 통과.

## 6. Out of Scope (이 Story에서 제외)

- **실제 Claude 호출 / `claudeGenerator.ts` / `server/config.ts` / `@anthropic-ai/sdk`** — Epic 4.
- **API 라우트 `/api/generate` + 클라이언트 fetch 연결 + 상태 머신 loading/result** — Story 3.4.
- **결과 화면 컴포넌트** — Story 3.2.
- **`DraftInput` 조립(편집 상태→확정)** — Story 3.4(라우트 연결 시점).
- **`Warning`/가드레일 / `Feedback` 기록 UI** — Epic 5 / Story 3.5.

## 7. Acceptance Criteria

- **AC-1** `DraftGenerator.generate(input: DraftInput)`가 `DraftResult`(제목 후보 3개, 본문 초안, 태그 목록, 수정 가이드)를 담은 고정 구조 객체를 `Promise`로 반환한다. (Epic 3.1 AC / Architecture §6)
- **AC-2** `titles`는 **정확히 3개** — 타입 레벨 튜플 `[string, string, string]`로 강제(AC-6.1). `tags`는 5~10개, `revisionGuide`는 2~4개. (Architecture §3)
- **AC-3** 입력 유형(`blogType`)에 따라 Mock 내용이 달라진다(최소 라벨 수준 — "맛집" vs "제품", 본문/태그/가이드 분기). (Epic 3.1 AC)
- **AC-4** ~700ms 인위적 지연으로 로딩 UX를 검증할 수 있다(0.5~1초 범위). (Epic 3.1 AC)
- **AC-5** `getGenerator()`가 `GENERATION_MODE`로 구현체를 선택한다 — 현재는 mock 반환, Epic 4 claude 연결 지점이 분기로 준비돼 있다. (Architecture §6)
- **AC-6** 반환 타입 `DraftResult`는 Architecture §3 정의와 1:1 일치한다 → Epic 4 실제 API가 같은 타입을 채움(교체 비용 0). (Architecture §6)
- **AC-7** `src/server/**` 모듈은 클라이언트에서 import되지 않는다(이번엔 라우트·컴포넌트 연결 없음 — 순수 서버 모듈). 클라이언트 번들에 키/생성 로직 누출 없음. (Architecture §2)
- **AC-8** `npx tsc --noEmit` 에러 0(`strict`·튜플 타입), `npm run build`/`npm run lint` 성공(경고 0).
- **AC-9** 한글 깨짐 없음(UTF-8). Mock 본문/태그/가이드가 한국어로 자연스럽게 표시된다.
- **AC-10** Story 1.2~2.5 회귀 없음 — 기존 화면/폼/검증이 그대로 동작.

## 8. Technical Notes

### 8.1 타입 (`types/index.ts`) — `DraftInput`/`DraftResult`/`Feedback` 추가 (Architecture §3 그대로)
```typescript
// 공통 입력 + 유형별 입력 (사진 미포함 — 서버로 보내지 않는다). 검증 통과 후의 확정 값.
export interface DraftInput {
  blogType: BlogType;
  keywords: string[];      // 핵심 키워드 (1개 이상 필수)
  tone: Tone;              // 확정 톤(편집 상태의 null이 아님)
  emphasis?: string;       // 강조 내용 (선택)
  restaurant?: RestaurantInput; // blogType === 'restaurant'
  product?: ProductInput;       // blogType === 'product'
}

// 생성 결과 (Mock과 Claude가 동일하게 채우는 고정 계약).
export interface DraftResult {
  titles: [string, string, string]; // 정확히 3개
  body: string;                      // 1,200~1,800자 목표(줄바꿈 보존 평문)
  tags: string[];                    // 5~10개
  revisionGuide: string[];           // 2~4개
}

// FR-15 결과 피드백 (3문항). MVP는 DB 미저장.
export interface Feedback {
  isNatural: boolean | number;
  isPublishable: boolean | number;
  willReuse: boolean | number;
}
```

### 8.2 인터페이스 (`server/generator/DraftGenerator.ts`)
```typescript
import type { DraftInput, DraftResult } from "@/types";
export interface DraftGenerator {
  generate(input: DraftInput): Promise<DraftResult>;
}
```

### 8.3 Mock (`server/generator/mockGenerator.ts`)
- `delay(ms)` 헬퍼 + `await delay(700)`.
- `blogType` 분기로 라벨/본문/태그/가이드를 달리한다.
- `titles`는 `[string, string, string]` 튜플로 정확히 3개. `tags`는 키워드 기반 + 라벨 태그를 합쳐 5~10개 범위로 보정. `revisionGuide`는 유형별 2~4개.
- 본문은 도입–본문–마무리 구조의 자리표시자(줄바꿈 `\n` 보존). 길이 목표는 생성 측 책임(Epic 4 프롬프트) — Mock은 구조만.

### 8.4 선택자 (`server/generator/index.ts`)
```typescript
import type { DraftGenerator } from "./DraftGenerator";
import { mockGenerator } from "./mockGenerator";
// Epic 4: import { claudeGenerator } from "./claudeGenerator";
export function getGenerator(): DraftGenerator {
  // GENERATION_MODE === 'claude' → claudeGenerator (Epic 4). 기본: mock.
  return mockGenerator;
}
```
- Epic 4에서 한 줄(`return process.env.GENERATION_MODE === 'claude' ? claudeGenerator : mockGenerator;`)로 교체.

### 8.5 회귀 방지
- **무수정**: 모든 기존 컴포넌트·상수·`lib/**`·`app/page.tsx`·`globals.css`. 이번엔 신규 서버 모듈 + 타입 추가만.
- `types/index.ts`는 **추가만** — 기존 타입 변경 금지.

### 8.6 인코딩 (Windows)
- UTF-8(BOM 없음). 한글 깨짐 회귀 주의.

## 9. Files to Create / Modify
```
blog-ai-writer/src/
├─ types/
│  └─ index.ts                          [M] DraftInput / DraftResult / Feedback 추가
└─ server/
   └─ generator/
      ├─ DraftGenerator.ts              [C] 생성기 인터페이스(교체 척추)
      ├─ mockGenerator.ts               [C] Mock 구현(유형 분기, ~700ms 지연)
      └─ index.ts                       [C] getGenerator() 선택자
```

## 10. Implementation Steps
1. `types/index.ts` — `DraftInput`/`DraftResult`/`Feedback` 추가.
2. `server/generator/DraftGenerator.ts` — 인터페이스.
3. `server/generator/mockGenerator.ts` — 유형 분기 Mock + 지연.
4. `server/generator/index.ts` — `getGenerator()`.
5. 검증: `tsc --noEmit` → `build` → `lint`.
6. 커밋: `feat(story-3.1): ...`.

## 11. Testing Checklist
- [x] `generate(input)`가 `DraftResult` 반환(제목3·본문·태그·가이드) — AC-1
- [x] titles 정확히 3개(튜플) / tags 5~10 / guide 2~4 — AC-2
- [x] blogType별 내용 분기 — AC-3
- [x] ~700ms 지연 — AC-4
- [x] `getGenerator()` mock 반환 + claude 분기 준비 — AC-5
- [x] `DraftResult` Architecture §3 일치 — AC-6
- [x] 서버 모듈, 클라 import 없음 — AC-7
- [x] `tsc`/`build`/`lint` 통과(경고 0) — AC-8
- [x] 한글 깨짐 없음 — AC-9
- [x] 1.2~2.5 회귀 없음 — AC-10

## 12. Definition of Done
- [x] §7 AC(1~10) 전부 충족.
- [x] §11 Testing Checklist 통과.
- [x] 파일 경로·이름이 Architecture §2와 1:1 일치(`server/generator/{DraftGenerator,mockGenerator,index}.ts`).
- [x] `DraftResult`/`DraftInput`이 Architecture §3 정의와 일치(교체 척추 고정).
- [x] 스택 일치. Out of Scope 미구현(Claude/라우트/결과화면/DraftInput 조립).
- [x] Story 1.2~2.5 회귀 없음.
- [ ] 변경이 작업 브랜치에 커밋됨. _(자동 사이클에서 커밋)_

## Dev Agent Record

### Agent Model Used
claude-opus-4-8 (자동 생성+구현 사이클)

### Debug Log References
- `npx tsc --noEmit` → 에러 0 (AC-8)
- `npx next lint` → No ESLint warnings or errors (AC-8)
- `npx next build` → Compiled successfully (AC-8)

### Completion Notes List
- Scope(§5) 한정 구현: `DraftInput`/`DraftResult`/`Feedback` 타입 + `DraftGenerator` 인터페이스 + `mockGenerator`(유형 분기, ~700ms) + `getGenerator()`. Claude/라우트/결과화면 미구현(§6 준수).
- 교체 척추(`DraftResult`) 고정 — Epic 4가 같은 타입을 채움.
- `getGenerator()`는 현재 mock만 반환하되 Epic 4 claude 분기 지점을 주석으로 명시.

### File List
- `blog-ai-writer/src/types/index.ts` [M] — `DraftInput`/`DraftResult`/`Feedback` 추가
- `blog-ai-writer/src/server/generator/DraftGenerator.ts` [C]
- `blog-ai-writer/src/server/generator/mockGenerator.ts` [C]
- `blog-ai-writer/src/server/generator/index.ts` [C]

### Change Log
- 2026-06-20: Story 3.1 구현 — Mock 생성 서비스(인터페이스 + mockGenerator + getGenerator) + 결과/입력/피드백 타입 확정. tsc/lint/build 게이트 통과.
