---
story_id: "2.3"
story_key: "2-3-product-input-form"
title: "제품 리뷰/홍보 입력 폼"
epic: "Epic 2 — 입력 폼 (맛집/카페 · 제품 구분)"
status: review
baseline_commit: 02f7b07
priority: Must
created: 2026-06-20
author: Claude (자동 사이클 — 생성+구현)
source_prd: ../planning-artifacts/prd/PRD-blog-auto-writing-2026-06-14.md          # v2.1 (FR-4 제품)
source_epics: ../planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md  # v2.1 (Story 2.3)
source_architecture: ../planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md  # v2.0 (§3·§4·§15)
prev_story: ./2-2-restaurant-input-form.md
intended_consumer: Codex (구현 에이전트)
---

# Story 2.3 — 제품 리뷰/홍보 입력 폼

## 1. Story ID
`2.3` (key: `2-3-product-input-form`)

## 2. Story Title
제품 리뷰/홍보 입력 폼 (제품명·카테고리·장점 필수 + 선택 항목, 유형 분기)

## 3. User Story
**제품 리뷰/홍보 글을 쓰는 사용자로서**, **제품명·카테고리·장점 같은 제품 전용 항목**을 입력하고 싶다.
**그 이유는** 제품 리뷰에 맞는 정보를 제공해, 생성될 초안이 실제 사용 맥락을 담도록 하기 위해서다.

## 4. Context

이 Story는 **Epic 2의 세 번째**로, Story 2.2(맛집 폼)와 **동일한 데이터-드리븐·제어 컴포넌트 패턴**을 제품 유형에 복제한다. 유형이 `'product'`일 때만 보인다.

- **선행 Story (2.2)**: `RestaurantForm`이 `RESTAURANT_FIELDS`를 `.map()`으로 렌더하는 제어 컴포넌트 + 로컬 `touched` blur 추적 + 인라인 오류 패턴을 확립. **이 패턴을 그대로 따른다.**
- `app/page.tsx`(컨테이너)가 `screen`/`blogType`/`commonInput`/`restaurantInput` 상태를 보관하고, `form` 화면에서 `blogType === 'restaurant'`일 때만 `RestaurantForm`을 렌더한다. **이번에 `blogType === 'product'` 분기 + `productInput` 상태를 추가한다.**
- `types/index.ts`에 `BlogType`/`Tone`/`CommonInput`/`RestaurantInput`이 있다. 이번에 **`ProductInput`** 추가(Architecture §3 정의 그대로).
- **데이터-드리븐 렌더**: `formFields.ts`에 이미 `FormFieldDef<T>` 제네릭 + `RESTAURANT_FIELDS`가 있다. 같은 파일에 **`PRODUCT_FIELDS: FormFieldDef<ProductInput>[]`** 를 추가한다(Story 2.2 Dev Notes 인계 그대로).
- **폼 스타일 3개째 — Rule of Three**: 2.2 Dev Notes/리뷰에서 "폼 3개째 생기면 공유 `formStyles.module.css` 추출 검토"를 메모했다. 본 Story가 그 3번째다. 단, **이번 Story에서는 추출하지 않는다** — `CommonFields`/`RestaurantForm`/`ProductForm` 세 모듈이 각자 자체 완결돼 있어 추출은 별도 리팩터 PR로 분리하는 편이 회귀 위험이 작다. `ProductForm.module.css`는 `RestaurantForm.module.css`와 동일 결로 둔다(주석으로 추출 후보 명시).
- **확정 스택** (Architecture §1): Next.js 14.2.5 (App Router), TS `strict`, CSS Modules, React 내장 상태(useState). 폼/상태관리 라이브러리 도입 금지.
- **MVP 경계**: 이번엔 **제품 폼만**. 사진(2.4)·생성 버튼/공유 검증(2.5)·생성(Epic 3/4)은 제외.

## 5. Scope (이 Story에서 구현할 것)

1. **`types/index.ts` 수정** — Architecture §3의 **`ProductInput`** 인터페이스 추가(필수 `productName`/`category`/`pros`, 선택 `usagePurpose`/`usageContext`/`recommendedFor`/`brandOrStore`). `DraftInput`은 추가하지 않는다.
2. **`constants/formFields.ts` 수정** — **`PRODUCT_FIELDS`** 스키마 배열 추가(`FormFieldDef<ProductInput>[]`). `FormFieldDef`/`RESTAURANT_FIELDS`는 그대로 둔다.
3. **`components/forms/ProductForm.tsx`** 신규 — `PRODUCT_FIELDS`를 `.map()`으로 렌더하는 제어 컴포넌트. 필수 `*` 표시 + blur 후 인라인 오류.
4. **`components/forms/ProductForm.module.css`** 신규 — 폼 레이아웃(CSS Modules, `RestaurantForm.module.css`와 동일 결).
5. **`app/page.tsx` 수정** — 컨테이너에 `productInput: ProductInput` 상태 추가. `form` 화면에서 **`blogType === 'product'`일 때만** `<ProductForm>`를 `CommonFields` 아래에 렌더. "유형 바꾸기" 시 `productInput` 보존(초기화 금지).
6. 한글 UTF-8 유지. `npx tsc --noEmit` / `build` / `lint` 게이트 통과.

## 6. Out of Scope (이 Story에서 제외)

- **맛집 폼** — Story 2.2(완료). 이번 Story는 `restaurant` 유형일 때 제품 폼을 렌더하지 않는다.
- **사진 업로드** — Story 2.4.
- **"생성하기" 버튼 + 공유 검증(`lib/validateInput.ts`)** — Story 2.5. 이번엔 필드 단위 인라인 오류·필수 표시만.
- **`DraftInput` 전체 조립** — Epic 3 조립 시점.
- **효능/효과 표현 차단** — Epic 5(Story 5.1 Hard Block). 이번엔 입력 수집만.
- **공유 `formStyles.module.css` 추출** — 별도 리팩터(§4 참조).

## 7. Acceptance Criteria

- **AC-1** 유형이 **"제품"(`'product'`)일 때만** 제품 폼이 `form` 화면에 나타난다(공통 입력 아래). `restaurant`일 때는 나타나지 않는다(맛집 항목과 동시 노출 금지). (Epic 2.3 AC / PRD AC-4.1)
- **AC-2** 제품 폼에 **필수 3개** — 제품명·제품 카테고리·장점 — 이 표시되고 각각 **필수 표시(*)** 된다. (PRD FR-4 제품 필수)
- **AC-3** 제품 폼에 **선택 항목** — 사용 목적·사용 상황·추천 대상·구매처/브랜드명 — 이 표시된다(필수 표시 없음). (PRD FR-4 제품 선택)
- **AC-4** 필수 항목이 비어 있으면(공백 포함) **한국어 인라인 오류**가 해당 필드에 표시된다(blur 후). (PRD AC-4.3)
- **AC-5** 항목의 라벨/필수여부/순서는 **`constants/formFields.ts`(`PRODUCT_FIELDS`)** 에서 온다 — `ProductForm.tsx`·`page.tsx`에 항목 라벨/필수여부 하드코딩이 없다. (NFR-6)
- **AC-6** 제품 입력값은 컨테이너(`page.tsx`)의 **`productInput` 상태**에 저장되고, **"유형 바꾸기"로 `select`에 갔다 와도 유지**된다. 공통 입력(`commonInput`)·맛집 입력(`restaurantInput`)도 함께 보존된다. (Epic 2.3 AC / PRD AC-3.3)
- **AC-7** `ProductForm`은 **제어 컴포넌트**다(값 props + 변경 콜백). `src/server/**` import 없음(Architecture §2 격리).
- **AC-8** Story 1.2/1.3/2.1/2.2 회귀 없음 — 유형 선택·`select`↔`form` 전환·"유형 바꾸기"·면책 배너·공통 입력·맛집 폼이 그대로 동작·보존된다.
- **AC-9** `npx tsc --noEmit` 에러 0(`strict`·`ProductInput` 키 미스매치 없음), `npm run build`/`npm run lint` 성공(경고 0).
- **AC-10** 한글 깨짐 없음. 키보드 접근성(각 입력 Tab 포커스, label-input 연결). 데스크톱 우선, 모바일 폭에서 세로 스택(NFR-8).

## 8. Technical Notes

### 8.1 타입 (`types/index.ts`) — `ProductInput` 추가 (Architecture §3 그대로)
```typescript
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
```
- 편집 중에는 필수 필드도 빈 문자열(`""`)일 수 있다. 비어있음 검증은 인라인 오류(이번)·`validateInput`(2.5)가 담당.
- `DraftInput`은 추가하지 않는다(Epic 3 소관).

### 8.2 상수 (`constants/formFields.ts`) — `PRODUCT_FIELDS` 추가
```typescript
import type { RestaurantInput, ProductInput } from "@/types";
// ... 기존 FormFieldDef<T>, RESTAURANT_FIELDS 유지 ...

// 순서·라벨은 PRD FR-4 제품 항목 기준(필수 3 → 선택 4).
export const PRODUCT_FIELDS: FormFieldDef<ProductInput>[] = [
  { name: "productName",    label: "제품명",          required: true,  type: "text",     placeholder: "예: 다이슨 V15" },
  { name: "category",       label: "제품 카테고리",   required: true,  type: "text",     placeholder: "예: 무선 청소기" },
  { name: "pros",           label: "장점",            required: true,  type: "textarea", placeholder: "예: 흡입력이 강하고 가볍다" },
  { name: "usagePurpose",   label: "사용 목적",       required: false, type: "text",     placeholder: "예: 반려동물 털 청소" },
  { name: "usageContext",   label: "사용 상황",       required: false, type: "text",     placeholder: "예: 주 3회, 거실 위주" },
  { name: "recommendedFor", label: "추천 대상",       required: false, type: "text",     placeholder: "예: 반려동물 키우는 1인 가구" },
  { name: "brandOrStore",   label: "구매처/브랜드명", required: false, type: "text",     placeholder: "예: 다이슨 공식몰" },
];
```
- `FormFieldDef<T>` 제네릭을 재사용(2.2에서 제네릭으로 설계해 둠).

### 8.3 컴포넌트 (`components/forms/ProductForm.tsx`) — 제어 + 데이터-드리븐
- `RestaurantForm.tsx`와 **동일 구조**. props `value: ProductInput` / `onChange: (next: ProductInput) => void`.
- `'use client'`, `PRODUCT_FIELDS.map()`, 로컬 `touched: Record<string, boolean>`, `update(name, val)` 헬퍼, `label htmlFor`/`id` 연결, `aria-invalid`/`aria-describedby`.
- 필수 + blur됨 + `trim() === ""` → "필수 항목입니다." 인라인 오류.
- `src/server/**` import 없음.

### 8.4 컨테이너 (`app/page.tsx`)
- import에 `ProductInput` 추가, `ProductForm` import.
- 상태 추가:
```typescript
const [productInput, setProductInput] = useState<ProductInput>({
  productName: "", category: "", pros: "",
  usagePurpose: "", usageContext: "", recommendedFor: "", brandOrStore: "",
});
```
- `form` 렌더(공통 아래, 유형 분기):
```tsx
{blogType === "restaurant" && (
  <RestaurantForm value={restaurantInput} onChange={setRestaurantInput} />
)}
{blogType === "product" && (
  <ProductForm value={productInput} onChange={setProductInput} />
)}
```
- "유형 바꾸기"는 `setScreen("select")`만 — 상태 초기화 금지. 상태 개수 5개(screen/blogType/commonInput/restaurantInput/productInput).
- `ScreenState`·`loading/result/error` 분기 추가 금지.

### 8.5 CSS (`components/forms/ProductForm.module.css`)
- `RestaurantForm.module.css`와 동일 결(form/field/label/required/optional/input/textarea/error). 주석으로 "3개째 폼 — 공유 추출 후보(별도 리팩터)" 명시.

### 8.6 회귀 방지
- **무수정**: `layout.tsx`/`DisclaimerBanner*`/`TypeSelector*`/`CommonFields*`/`RestaurantForm*`/`globals.css`/`blogTypes.ts`/`disclaimers.ts`/`tones.ts`. `src/server/**`/`src/lib/**`/`app/api/**`.
- `page.tsx`의 `status` 문구·"유형 바꾸기"·`selectedType`·제목/설명 보존.

### 8.7 인코딩 (Windows)
- UTF-8(BOM 없음). 한글 깨짐 회귀 주의.

## 9. Files to Create / Modify
```
blog-ai-writer/src/
├─ app/
│  └─ page.tsx                          [M] productInput 상태 + form에 ProductForm 유형 분기 렌더
├─ components/
│  └─ forms/
│     ├─ ProductForm.tsx                [C] 제품 입력 폼(데이터-드리븐, 제어 컴포넌트)
│     └─ ProductForm.module.css         [C] 폼 레이아웃 스타일
├─ constants/
│  └─ formFields.ts                     [M] PRODUCT_FIELDS 추가
└─ types/
   └─ index.ts                          [M] ProductInput 추가
```

## 10. Implementation Steps
1. `types/index.ts` — `ProductInput` 추가.
2. `constants/formFields.ts` — `PRODUCT_FIELDS` 추가(import에 `ProductInput`).
3. `components/forms/ProductForm.tsx` — `RestaurantForm` 패턴 복제.
4. `components/forms/ProductForm.module.css` — `RestaurantForm.module.css` 결.
5. `app/page.tsx` — `productInput` 상태 + `blogType === 'product'` 분기 렌더.
6. 검증: `tsc --noEmit` → `build` → `lint` → 수동 스모크.
7. 커밋: `feat(story-2.3): ...`.

## 11. Testing Checklist
- [x] `product` 유형일 때만 제품 폼 노출, `restaurant`일 땐 미노출 — AC-1
- [x] 필수 3개(제품명·카테고리·장점) 표시 + `*` — AC-2
- [x] 선택 4개(사용 목적·사용 상황·추천 대상·구매처/브랜드명) 표시 — AC-3
- [x] 필수 비우고 blur 시 한국어 인라인 오류 — AC-4
- [x] 라벨/필수/순서가 `PRODUCT_FIELDS`에서 옴 — AC-5
- [x] "유형 바꾸기" 왕복 후 제품 입력 + 공통/맛집 입력 보존 — AC-6
- [x] `ProductForm` 제어 컴포넌트, `src/server/**` import 없음 — AC-7
- [x] 1.2/1.3/2.1/2.2 회귀 없음 — AC-8
- [x] `tsc --noEmit`/`build`/`lint` 통과(경고 0) — AC-9
- [x] 한글 깨짐 없음, 키보드 포커스·label 연결, 모바일 세로 스택 — AC-10

## 12. Definition of Done
- [x] §7 AC(1~10) 전부 충족.
- [x] §11 Testing Checklist 통과.
- [x] 파일 경로·이름이 Architecture §2와 1:1 일치(`ProductForm.tsx`, `formFields.ts#PRODUCT_FIELDS`).
- [x] `ProductInput`은 Architecture §3 정의와 일치(필수 3 + 선택 4). 라벨/필수는 `PRODUCT_FIELDS` 단일 출처.
- [x] 제품 입력이 컨테이너 유형별 상태(`productInput`)에 보관·보존.
- [x] 스택 일치. Out of Scope 미구현(사진/생성버튼/validateInput/DraftInput).
- [ ] 변경이 작업 브랜치에 커밋됨. _(자동 사이클에서 커밋)_

## Dev Agent Record

### Agent Model Used
claude-opus-4-8 (자동 생성+구현 사이클)

### Debug Log References
- `npx tsc --noEmit` → 에러 0 (AC-9)
- `npm run lint` → No ESLint warnings or errors (AC-9)
- `npm run build` → Compiled successfully (AC-9)

### Completion Notes List
- Scope(§5) 한정 구현: `ProductInput` 타입 + `PRODUCT_FIELDS` 스키마 + `ProductForm`(데이터-드리븐, 제어) + `page.tsx` 유형 분기. 사진·생성 버튼·`validateInput`·`loading/result/error` 미구현(§6 준수).
- 2.2 `RestaurantForm` 패턴 복제로 일관성 유지. 공유 스타일 추출은 별도 리팩터로 분리(§4).

### File List
- `blog-ai-writer/src/types/index.ts` [M] — `ProductInput` 추가
- `blog-ai-writer/src/constants/formFields.ts` [M] — `PRODUCT_FIELDS` 추가
- `blog-ai-writer/src/components/forms/ProductForm.tsx` [C]
- `blog-ai-writer/src/components/forms/ProductForm.module.css` [C]
- `blog-ai-writer/src/app/page.tsx` [M] — `productInput` 상태 + 유형 분기 렌더

### Change Log
- 2026-06-20: Story 2.3 구현 — 제품 리뷰/홍보 입력 폼(데이터-드리븐 스키마 + 제어 컴포넌트 + 유형별 상태 보관). tsc/lint/build 게이트 통과.
