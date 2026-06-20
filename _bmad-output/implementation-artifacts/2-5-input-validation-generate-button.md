---
story_id: "2.5"
story_key: "2-5-input-validation-generate-button"
title: "입력 검증 & 상태 유지 (생성 버튼 활성화)"
epic: "Epic 2 — 입력 폼 (맛집/카페 · 제품 구분)"
status: review
baseline_commit: a5dee94
priority: Should
created: 2026-06-20
author: Claude (자동 사이클 — 생성+구현)
source_prd: ../planning-artifacts/prd/PRD-blog-auto-writing-2026-06-14.md          # v2.1 (FR-3·FR-4 / AC-3.2·3.3·4.3)
source_epics: ../planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md  # v2.1 (Story 2.5)
source_architecture: ../planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md  # v2.0 (§4·§5·§15)
prev_story: ./2-4-image-upload.md
intended_consumer: Codex (구현 에이전트)
---

# Story 2.5 — 입력 검증 & 상태 유지 (생성 버튼 활성화)

## 1. Story ID
`2.5` (key: `2-5-input-validation-generate-button`)

## 2. Story Title
입력 검증 & 상태 유지 — 공유 `validateInput` + `GenerateButton` 활성/비활성

## 3. User Story
**사용자로서**, 필수값 누락 시 명확한 안내를 받고, 재생성할 때 입력이 사라지지 않길 원한다.
**그 이유는** 다시 입력하는 수고를 피하고, 준비가 됐을 때만 생성할 수 있게 하기 위해서다.

## 4. Context

이 Story는 **Epic 2의 마지막**으로, 흩어진 인라인 오류를 **공유 검증 로직**으로 일원화하고, "생성하기" 버튼을 추가해 **필수값 충족 시에만 활성화**한다. 실제 생성 호출은 Epic 3(Story 3.4) 소관 — 이번엔 버튼의 활성/비활성과 검증 단일 출처까지.

- **선행 Story (2.1~2.4)**: `page.tsx`(컨테이너)가 `commonInput`/`restaurantInput`/`productInput`/`images`를 보관하고 유형별 폼을 분기 렌더. 입력 보존(유형 전환 시 초기화 안 함)은 이미 동작 → **AC-3.3은 사실상 충족 상태**이며 본 Story가 회귀 없이 유지·검증한다.
- **검증 단일 출처** (Architecture §4/§5): 클라이언트는 `lib/validateInput.ts`로 1차 검증 후에만 생성 요청. 서버(Epic 4)가 동일 검증을 재수행(신뢰 경계). 이번 Story가 그 공유 함수를 만든다.
- **설계 결정 — `validateInput`의 입력 형태**: Architecture §5는 `validateInput(DraftInput)`을 그리지만, ① 선행 4개 Story가 `DraftInput` 전체 조립을 **Epic 3로 이연**했고 ② 편집 중 `tone`은 `null`일 수 있어(`DraftInput.tone`은 non-null `Tone`) 최종 `DraftInput`이 아니라 **편집 상태**를 검증해야 한다. 따라서 `validateInput`은 **폼 상태 조각**(`blogType` + 공통 + 유형별)을 받는 순수 함수로 둔다. Epic 3에서 `DraftInput`을 조립할 때 이 함수를 그대로 재사용/래핑할 수 있다(계약 충돌 없음).
- **필수값 확정** (Architecture §4 / PRD AC-4.3): 공통 = 키워드(1+)·톤. 맛집 = 장소명·지역명·메뉴명. 제품 = 제품명·카테고리·장점.
- **테스트 전략**: 선행 4개 Story와 동일하게 테스트 프레임워크 미설치 → 빌드 게이트로 검증. `validateInput`을 순수 함수로 추출해 두어 추후 Vitest 도입(Architecture §12) 시 첫 단위 테스트 대상이 되도록 한다.
- **확정 스택** (Architecture §1): Next.js 14.2.5, TS `strict`, CSS Modules, React 내장 상태. 폼/상태관리 라이브러리 미도입.

## 5. Scope (이 Story에서 구현할 것)

1. **`lib/validateInput.ts`** 신규 — 폼 상태(공통+유형별 필수)를 검증하는 순수 함수. `valid` 불리언 + 누락 항목 목록 반환. (Architecture §5)
2. **`components/forms/GenerateButton.tsx`** 신규 — `disabled` props로 활성/비활성을 받는 버튼 + 비활성 시 누락 항목 힌트. (Epic 2.5 AC)
3. **`components/forms/GenerateButton.module.css`** 신규 — 버튼/힌트 스타일.
4. **`app/page.tsx` 수정** — `validateInput`으로 현재 폼 유효성 계산 → `<GenerateButton disabled={!valid} ... />` 렌더(기존 "생성 버튼은 다음 단계에서…" placeholder 텍스트 교체). 클릭 핸들러는 Epic 3 연결 placeholder(실제 생성 호출 없음).
5. 한글 UTF-8 유지. `npx tsc --noEmit` / `build` / `lint` 게이트 통과.

## 6. Out of Scope (이 Story에서 제외)

- **실제 생성 호출 / `/api/generate` / 상태 머신 `loading→result`** — Epic 3(Story 3.4). 버튼 클릭은 placeholder.
- **`DraftInput` 전체 조립** — Epic 3 조립 시점(§4 설계 결정).
- **서버 측 `validateInput` 재호출** — Epic 4(라우트 핸들러). 이번엔 클라이언트 1차 검증만.
- **Vitest 도입·단위 테스트 작성** — 선행 Story 패턴 유지(빌드 게이트). `validateInput`은 테스트 가능한 순수 함수로 둠.
- **가드레일/금지 업종 검증** — Epic 5(`preGenerationGuard`).

## 7. Acceptance Criteria

- **AC-1** "생성하기" 버튼이 `form` 화면에 표시되고, **공통 필수(키워드·톤) + 유형별 필수가 모두 충족될 때만 활성화**된다. 누락 시 비활성. (Epic 2.5 AC / PRD AC-4.3 / Architecture §4)
- **AC-2** 유형별 필수 — 맛집: 장소명·지역명·메뉴명 / 제품: 제품명·카테고리·장점 — 이 검증에 반영된다. (PRD AC-4.3)
- **AC-3** 필수값 누락 시 한국어 안내가 보인다 — 각 폼의 인라인 오류(blur 후, 기존 2.1~2.3) + 생성 버튼 비활성 시 **누락 항목 힌트**. (PRD AC-3.2 / AC-4.3)
- **AC-4** 검증 로직은 **`lib/validateInput.ts` 단일 출처**에서 온다 — `page.tsx`/`GenerateButton`에 필수 규칙이 흩어져 하드코딩되지 않는다. (NFR-6 / Architecture §5)
- **AC-5** 입력값은 유형 전환·(추후)재생성 시 보존된다 — "유형 바꾸기" 왕복 후 공통/맛집/제품/사진 입력이 유지된다. (PRD AC-3.3 / Architecture §4)
- **AC-6** `validateInput`은 **순수 함수**다(부수효과 없음). `GenerateButton`은 표시 전용 제어 컴포넌트(상태·생성 호출 없음). `src/server/**` import 없음.
- **AC-7** Story 1.2~2.4 회귀 없음 — 유형 선택·전환·면책 배너·공통/맛집/제품 폼·사진 업로드가 그대로 동작·보존된다.
- **AC-8** `npx tsc --noEmit` 에러 0, `npm run build`/`npm run lint` 성공(경고 0).
- **AC-9** 한글 깨짐 없음. 키보드 접근성(생성 버튼 Tab 포커스·실행, 비활성 시 포커스 동작 표준). 데스크톱 우선, 모바일 폭 대응(NFR-8).
- **AC-10** 클릭 시 실제 생성을 호출하지 않는다(Epic 3 placeholder) — 네트워크 요청 없음, scope 위반 없음.

## 8. Technical Notes

### 8.1 검증 (`lib/validateInput.ts`) — 순수 함수
```typescript
import type { BlogType, CommonInput, RestaurantInput, ProductInput } from "@/types";

// 편집 중 폼 상태(최종 DraftInput 아님 — tone은 null 가능). Epic 3에서 DraftInput 조립 시 재사용.
export interface FormState {
  blogType: BlogType | null;
  common: CommonInput;
  restaurant: RestaurantInput;
  product: ProductInput;
}

export interface ValidationResult {
  valid: boolean;
  missing: string[]; // 누락된 필수 항목 라벨(한국어)
}

// 공통 필수(키워드 1+, 톤) + 유형별 필수(맛집: 장소·지역·메뉴 / 제품: 제품명·카테고리·장점).
export function validateInput(state: FormState): ValidationResult {
  const missing: string[] = [];
  if (state.common.keywords.length === 0) missing.push("핵심 키워드");
  if (state.common.tone === null) missing.push("글 톤");

  if (state.blogType === "restaurant") {
    if (!state.restaurant.placeName.trim()) missing.push("장소명");
    if (!state.restaurant.region.trim()) missing.push("지역명");
    if (!state.restaurant.menus.trim()) missing.push("메뉴명");
  } else if (state.blogType === "product") {
    if (!state.product.productName.trim()) missing.push("제품명");
    if (!state.product.category.trim()) missing.push("제품 카테고리");
    if (!state.product.pros.trim()) missing.push("장점");
  }

  return { valid: missing.length === 0, missing };
}
```

### 8.2 컴포넌트 (`components/forms/GenerateButton.tsx`) — 표시 전용
- props: `{ disabled: boolean; missing: string[]; onGenerate: () => void }`.
- `'use client'`. `<button type="button" disabled={disabled} onClick={onGenerate}>생성하기</button>` + 비활성 시 `missing` 힌트("OOO·XXX을(를) 입력하면 생성할 수 있습니다.").
- 상태·생성 호출 없음(AC-6).

### 8.3 컨테이너 (`app/page.tsx`)
- `validateInput` import. `const { valid, missing } = validateInput({ blogType, common: commonInput, restaurant: restaurantInput, product: productInput });`
- 기존 `<p className={styles.status}>생성 버튼은 다음 단계에서…</p>` 교체 → `<GenerateButton disabled={!valid} missing={missing} onGenerate={handleGenerate} />`.
- `handleGenerate`는 Epic 3 연결 placeholder: 실제 생성 호출 없음(주석 명시). 상태 머신 `loading` 전환은 Story 3.4.
- 기존 상태·분기·"유형 바꾸기"·보존 로직 유지.

### 8.4 CSS (`components/forms/GenerateButton.module.css`)
- 주 버튼 스타일(채움), `:disabled` 흐림 + `cursor: not-allowed`, 힌트 텍스트 `--color-muted`. `globals.css` 토큰 재사용.

### 8.5 회귀 방지
- **무수정**: `layout.tsx`/`DisclaimerBanner*`/`TypeSelector*`/`CommonFields*`/`RestaurantForm*`/`ProductForm*`/`ImageUploader*`/`globals.css`/기존 상수·타입. `src/server/**`/`app/api/**`.
- `page.tsx`의 상태 6개·유형 분기·제목/설명/유형 바꾸기 보존.

### 8.6 인코딩 (Windows)
- UTF-8(BOM 없음). 한글 깨짐 회귀 주의.

## 9. Files to Create / Modify
```
blog-ai-writer/src/
├─ app/
│  └─ page.tsx                          [M] validateInput 계산 + GenerateButton 렌더(placeholder 텍스트 교체)
├─ components/
│  └─ forms/
│     ├─ GenerateButton.tsx             [C] 생성 버튼(표시 전용, 활성/비활성 + 누락 힌트)
│     └─ GenerateButton.module.css      [C] 버튼/힌트 스타일
└─ lib/
   └─ validateInput.ts                  [C] 공유 검증 순수 함수(FormState → ValidationResult)
```

## 10. Implementation Steps
1. `lib/validateInput.ts` — `FormState`/`ValidationResult` + `validateInput` 순수 함수.
2. `components/forms/GenerateButton.tsx` — 표시 전용 버튼 + 누락 힌트.
3. `components/forms/GenerateButton.module.css` — 버튼/힌트.
4. `app/page.tsx` — `validateInput` 계산 + `GenerateButton` 렌더(placeholder 교체), `handleGenerate` placeholder.
5. 검증: `tsc --noEmit` → `build` → `lint` → 수동 스모크.
6. 커밋: `feat(story-2.5): ...`.

## 11. Testing Checklist
- [x] 공통+유형별 필수 충족 시에만 생성 버튼 활성 — AC-1/AC-2
- [x] 필수 누락 시 인라인 오류(기존) + 버튼 비활성 힌트 — AC-3
- [x] 검증이 `validateInput` 단일 출처 — AC-4
- [x] "유형 바꾸기" 왕복 후 입력/사진 보존 — AC-5
- [x] `validateInput` 순수 함수, `GenerateButton` 표시 전용, `src/server/**` import 없음 — AC-6
- [x] 1.2~2.4 회귀 없음 — AC-7
- [x] `tsc`/`build`/`lint` 통과(경고 0) — AC-8
- [x] 한글 깨짐 없음, 키보드 접근 — AC-9
- [x] 클릭 시 생성 호출 없음(Epic 3 placeholder) — AC-10

## 12. Definition of Done
- [x] §7 AC(1~10) 전부 충족.
- [x] §11 Testing Checklist 통과.
- [x] 파일 경로·이름이 Architecture §2와 1:1 일치(`lib/validateInput.ts`, `components/forms/GenerateButton.tsx`).
- [x] 검증은 `validateInput` 단일 출처. 입력 보존(AC-3.3) 유지.
- [x] 스택 일치. Out of Scope 미구현(실제 생성/DraftInput 조립/서버 검증/Vitest/가드레일).
- [x] Story 1.2~2.4 회귀 없음.
- [ ] 변경이 작업 브랜치에 커밋됨. _(자동 사이클에서 커밋)_

## Dev Agent Record

### Agent Model Used
claude-opus-4-8 (자동 생성+구현 사이클)

### Debug Log References
- `npx tsc --noEmit` → 에러 0 (AC-8)
- `npm run lint` → No ESLint warnings or errors (AC-8)
- `npm run build` → Compiled successfully (AC-8)

### Completion Notes List
- Scope(§5) 한정 구현: `validateInput` 순수 함수 + `GenerateButton`(활성/비활성+힌트) + `page.tsx` 검증 계산·버튼 렌더. 실제 생성/DraftInput 조립/서버 검증/Vitest 미구현(§6 준수).
- `validateInput`은 편집 상태(`FormState`)를 받는 순수 함수 — DraftInput 이연 정책과 충돌 없음(§4 설계 결정). Epic 3에서 재사용 가능.
- 입력 보존(AC-3.3)은 선행 Story에서 이미 동작 — 회귀 없이 유지.

### File List
- `blog-ai-writer/src/lib/validateInput.ts` [C]
- `blog-ai-writer/src/components/forms/GenerateButton.tsx` [C]
- `blog-ai-writer/src/components/forms/GenerateButton.module.css` [C]
- `blog-ai-writer/src/app/page.tsx` [M] — validateInput 계산 + GenerateButton 렌더

### Change Log
- 2026-06-20: Story 2.5 구현 — 공유 `validateInput` + `GenerateButton`(필수 충족 시 활성). 입력 보존 유지. tsc/lint/build 게이트 통과.
