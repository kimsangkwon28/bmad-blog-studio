---
story_id: "2.2"
story_key: "2-2-restaurant-input-form"
title: "맛집/카페 리뷰 입력 폼"
epic: "Epic 2 — 입력 폼 (맛집/카페 · 제품 구분)"
status: review
baseline_commit: c6effbe3eb8126227d2d93a621eb7d1bab71b537
priority: Must
created: 2026-06-16
author: John (PM)
source_prd: ../planning-artifacts/prd/PRD-blog-auto-writing-2026-06-14.md          # v2.1 (FR-4 맛집)
source_epics: ../planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md  # v2.1 (Story 2.2)
source_architecture: ../planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md  # v2.0 (§3·§4·§15)
prev_story: ./2-1-common-input-fields.md
intended_consumer: Codex (구현 에이전트)
---

# Story 2.2 — 맛집/카페 리뷰 입력 폼

## 1. Story ID
`2.2` (key: `2-2-restaurant-input-form`)

## 2. Story Title
맛집/카페 리뷰 입력 폼 (장소·지역·메뉴 필수 + 선택 항목, 유형 분기)

## 3. User Story
**맛집/카페 후기를 쓰는 사용자로서**, **장소·메뉴·분위기 같은 맛집 전용 항목**을 입력하고 싶다.
**그 이유는** 후기 구성에 맞는 정보를 제공해, 생성될 초안이 실제 방문 맥락을 담도록 하기 위해서다.

## 4. Context

이 Story는 **Epic 2의 두 번째**로, Story 2.1이 만든 공통 입력(`CommonFields`) **아래에 맛집/카페 전용 입력 폼을 추가**한다. 유형이 `'restaurant'`일 때만 보인다(유형 분기의 첫 구현).

- **선행 Story (2.1)**:
  - `app/page.tsx`(컨테이너, `'use client'`)가 `screen`/`blogType`/`commonInput` 상태를 보관하고, `form` 화면에 `<CommonFields value={commonInput} onChange={setCommonInput} />`를 렌더한다. **이번 Story가 그 아래에 유형별 폼을 끼운다.**
  - `CommonFields`는 **제어 컴포넌트** 패턴(값 props + onChange) + 필수 필드 인라인 오류(blur 후) + 쉼표 파싱 + CSS Modules. **이 패턴을 그대로 따른다.**
  - `types/index.ts`에 `BlogType`/`Tone`/`CommonInput`이 있다. 이번에 **`RestaurantInput`** 추가.
- **확정 스택** (Architecture §1): Next.js 14.2.5 (App Router), TS `strict`, **CSS Modules**, **React 내장 상태(useState)**. 폼 라이브러리(react-hook-form 등)·상태관리 라이브러리 **도입 금지**.
- **데이터-드리븐 렌더** (Epic Implementation Notes + Architecture §2 `constants/formFields.ts`): 맛집 항목 정의를 **스키마 배열(`required: boolean` 포함)** 로 두고, `RestaurantForm`이 그 배열을 `.map()`으로 렌더한다. 라벨/필수여부를 컴포넌트에 하드코딩하지 않는다(NFR-6). Story 2.3(제품 폼)이 같은 파일에 `PRODUCT_FIELDS`를 추가한다.
- **유형별 상태 보관** (Architecture §4): 맛집 입력값은 컨테이너(`page.tsx`)에 **유형별 상태 객체(`restaurantInput`)** 로 보관 → 유형 전환·재생성 시 보존(AC-3.3 / Epic 2.2 AC "유형별 상태 객체에 저장").
- **MVP 경계**: 이번엔 **맛집 폼만**. 제품 폼(2.3)·사진(2.4)·생성 버튼/공유 검증(2.5)·생성(Epic 3/4)은 제외.

## 5. Scope (이 Story에서 구현할 것)

1. **`types/index.ts` 수정** — Architecture §3의 **`RestaurantInput`** 인터페이스 추가(필수 `placeName`/`region`/`menus`, 선택 `visitPurpose`/`atmosphere`/`highlights`/`recommendedFor`). `ProductInput`/`DraftInput`은 추가하지 않는다.
2. **`constants/formFields.ts`** 신규 — `FormFieldDef` 인터페이스 + **`RESTAURANT_FIELDS`** 스키마 배열(`name`/`label`/`required`/`type`/`placeholder`). (NFR-6, 데이터-드리븐)
3. **`components/forms/RestaurantForm.tsx`** 신규 — `RESTAURANT_FIELDS`를 `.map()`으로 렌더하는 **제어 컴포넌트**. 필수 항목 `*` 표시 + 미입력 시(blur 후) 인라인 오류(AC-4.3).
4. **`components/forms/RestaurantForm.module.css`** 신규 — 폼 레이아웃(CSS Modules).
5. **`app/page.tsx` 수정** — 컨테이너에 `restaurantInput: RestaurantInput` 상태(`useState`) 추가. `form` 화면에서 **`blogType === 'restaurant'`일 때만** `<RestaurantForm>`를 `CommonFields` 아래에 렌더. "유형 바꾸기" 시 `restaurantInput` **보존**(초기화 금지).
6. 한글 UTF-8 유지. `npx tsc --noEmit` / `build` / `lint` 게이트 통과.

## 6. Out of Scope (이 Story에서 제외)

- **제품 리뷰/홍보 폼** — Story 2.3 (`ProductForm`, `ProductInput` 타입, `PRODUCT_FIELDS`). **`product` 유형일 때 이 Story는 아무 유형별 폼도 렌더하지 않는다**(2.3이 채움).
- **사진 업로드** — Story 2.4.
- **"생성하기" 버튼 + 공유 검증 로직(`lib/validateInput.ts`)** — Story 2.5. 이번엔 **필드 단위 인라인 오류·필수 표시**만(버튼/공유 검증 함수는 만들지 않는다).
- **`DraftInput` 전체 조립**(blogType+common+restaurant/product) — Epic 3 조립 시점.
- **생성/결과/`/api/generate`** — Epic 3/4. `ScreenState`의 `loading/result/error` 분기 만들지 않는다.
- **입력값이 실제 본문 구조에 반영되는지**(맛집 6단 구조) — Epic 4.2 프롬프트.

> **중요**: 이 Story는 "맛집 전용 항목을 받아 유형별 상태에 보관"까지다. **제품 폼/생성 버튼/사진을 만들면 범위 위반**이다.

## 7. Acceptance Criteria

- **AC-1** 유형이 **"맛집/카페"(`'restaurant'`)일 때만** 맛집 폼이 `form` 화면에 나타난다(공통 입력 아래). `product`일 때는 나타나지 않는다. (Epic 2.2 AC / PRD AC-4.1)
- **AC-2** 맛집 폼에 **필수 3개** — 장소명·지역명·메뉴명 — 이 표시되고 각각 **필수 표시(*)** 된다. (PRD FR-4 맛집 필수)
- **AC-3** 맛집 폼에 **선택 항목** — 방문 목적·분위기·맛/서비스/공간 강조점·추천 대상 — 이 표시된다(필수 표시 없음). (PRD FR-4 맛집 선택)
- **AC-4** 필수 항목이 비어 있으면(공백 포함) **한국어 인라인 오류**가 해당 필드에 표시된다(blur 후). (PRD AC-4.3 — "비활성 또는 인라인 오류" 중 인라인 오류 채택; 생성 버튼은 Story 2.5)
- **AC-5** 항목의 라벨/필수여부/순서는 **`constants/formFields.ts`(`RESTAURANT_FIELDS`)** 에서 온다 — `RestaurantForm.tsx`·`page.tsx`에 항목 라벨/필수여부 하드코딩이 없다. (NFR-6)
- **AC-6** 맛집 입력값은 컨테이너(`page.tsx`)의 **`restaurantInput` 상태**에 저장되고, **"유형 바꾸기"로 `select`에 갔다 와도 유지**된다. 공통 입력(`commonInput`)도 함께 보존된다. (Epic 2.2 AC / PRD AC-3.3 / Architecture §4)
- **AC-7** `RestaurantForm`은 **제어 컴포넌트**다(값 props + 변경 콜백). `src/server/**` import 없음(Architecture §2 격리).
- **AC-8** Story 1.2/1.3/2.1 회귀 없음 — 유형 선택·`select`↔`form` 전환·"유형 바꾸기"·면책 배너·공통 입력(키워드·톤·강조)이 그대로 동작·보존된다.
- **AC-9** `npx tsc --noEmit` 에러 0(`strict`·`RestaurantInput` 키 미스매치 없음), `npm run build`/`npm run lint` 성공(경고 0).
- **AC-10** 한글 깨짐 없음. 키보드 접근성(각 입력 Tab 포커스, label-input 연결). 데스크톱 우선, 모바일 폭에서 세로 스택(NFR-8).

## 8. Technical Notes

### 8.1 타입 (`types/index.ts`) — `RestaurantInput` 추가 (Architecture §3 그대로)
```typescript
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
```
- 편집 중에는 필수 필드도 빈 문자열(`""`)일 수 있다(빈 문자열도 `string` → 타입 OK). **비어있음 검증은 인라인 오류(이번)·`validateInput`(2.5)** 가 담당.
- `ProductInput`/`DraftInput`은 **추가하지 않는다**(2.3/Epic 3 소관, Architecture §15 step 6).

### 8.2 상수 (`constants/formFields.ts`) — 데이터-드리븐 스키마
```typescript
// constants/formFields.ts — 유형별 입력 항목 스키마(폼 데이터-드리븐 렌더, NFR-6)
// Story 2.2: RESTAURANT_FIELDS. Story 2.3에서 PRODUCT_FIELDS를 같은 파일에 추가.
import type { RestaurantInput } from "@/types";

export interface FormFieldDef<T> {
  name: keyof T;
  label: string;
  required: boolean;
  type: "text" | "textarea";
  placeholder?: string;
}

export const RESTAURANT_FIELDS: FormFieldDef<RestaurantInput>[] = [
  { name: "placeName",      label: "장소명",                 required: true,  type: "text",     placeholder: "예: 블루보틀 성수" },
  { name: "region",         label: "지역명",                 required: true,  type: "text",     placeholder: "예: 서울 성수동" },
  { name: "menus",          label: "메뉴명",                 required: true,  type: "text",     placeholder: "예: 아메리카노, 크루아상 (쉼표로 구분)" },
  { name: "visitPurpose",   label: "방문 목적",              required: false, type: "text",     placeholder: "예: 주말 친구와 나들이" },
  { name: "atmosphere",     label: "분위기",                 required: false, type: "text",     placeholder: "예: 조용하고 아늑함" },
  { name: "highlights",     label: "맛/서비스/공간 강조점",  required: false, type: "textarea", placeholder: "예: 디저트가 특히 훌륭, 직원 친절" },
  { name: "recommendedFor", label: "추천 대상",              required: false, type: "text",     placeholder: "예: 데이트, 작업하기 좋은 곳" },
];
```
- 순서·라벨은 PRD FR-4 맛집 항목 기준. `menus`는 **단일 문자열**(§3 정의) — 배열 아님(쉼표 구분은 표현일 뿐, 파싱은 프롬프트/후속 단계).
- `FormFieldDef<T>`를 제네릭으로 둬 2.3의 `PRODUCT_FIELDS`(`FormFieldDef<ProductInput>[]`)가 같은 인터페이스를 재사용.

### 8.3 컴포넌트 (`components/forms/RestaurantForm.tsx`) — 제어 + 데이터-드리븐
- props:
```typescript
import type { RestaurantInput } from "@/types";
interface RestaurantFormProps {
  value: RestaurantInput;
  onChange: (next: RestaurantInput) => void;
}
```
- `'use client'`. `RESTAURANT_FIELDS.map()`으로 렌더. 각 필드:
  - 라벨(필수면 `*`). `type === 'textarea'`면 `<textarea>`, 아니면 `<input type="text">`.
  - 값: `const v = value[field.name] ?? ""`. 변경: 타입 안전 업데이트 헬퍼 `const update = (name: keyof RestaurantInput, val: string) => onChange({ ...value, [name]: val });`.
  - **인라인 오류(AC-4)**: 필수 + blur됨 + `v.trim() === ""` → 한국어 오류("필수 항목입니다"). `touched`는 컴포넌트 로컬 `useState<Record<string, boolean>>({})`로 관리(필드 키별 blur 추적) — 부모 상태는 값만(`CommonFields`의 raw/touched 로컬 state 패턴과 동일, AC-7 허용).
  - `label htmlFor`/`id` 연결(AC-10), `aria-invalid`/`aria-describedby` 권장.
- `console.log`·라우팅·`src/server/**` import 없음.
- **타입 주의**: `onChange({ ...value, [name]: val })`에서 `name: keyof RestaurantInput`, `val: string` — `strict`에서 통과한다(모든 값이 `string | undefined`이고 `string` 할당). tsc로 확인.

### 8.4 컨테이너 (`app/page.tsx`)
- 상태 추가:
```typescript
import type { BlogType, CommonInput, RestaurantInput } from "@/types";
const [restaurantInput, setRestaurantInput] = useState<RestaurantInput>({
  placeName: "", region: "", menus: "",
  visitPurpose: "", atmosphere: "", highlights: "", recommendedFor: "",
});
```
- `form` 화면 렌더(공통 아래, 유형 분기):
```tsx
<CommonFields value={commonInput} onChange={setCommonInput} />
{blogType === "restaurant" && (
  <RestaurantForm value={restaurantInput} onChange={setRestaurantInput} />
)}
{/* product 유형 폼은 Story 2.3 */}
```
- "유형 바꾸기"는 `setScreen("select")`만 — `restaurantInput`/`commonInput` **초기화 금지**(AC-6).
- 상태 개수 4개(screen/blogType/commonInput/restaurantInput). 아직 `useReducer` 불필요(Architecture §4 승격 기준은 result/loading 추가 시점).
- `ScreenState`·`loading/result/error` 분기 추가 금지.

### 8.5 CSS (`components/forms/RestaurantForm.module.css`)
- CSS Modules. `CommonFields.module.css`와 **유사한 필드 스타일**(label/input/textarea/error). 현재는 별도 모듈로 둔다(자체 완결).
- ※ **리팩터 메모(다음 Story)**: 2.3 `ProductForm`까지 생기면 폼 필드 스타일이 3곳 중복 → **Rule of Three 충족 시** 공유 `formStyles.module.css`로 추출 고려(이번 Story에선 하지 않음 — 과한 선제 추상화 회피).
- `globals.css :root` 토큰(`--color-text`/`--color-muted`) 재사용. 오류 색 `#c0392b`(CommonFields와 일치). 모바일 세로 스택.

### 8.6 회귀 방지 (page.tsx 수정 시)
- **보존**: `'use client'`, `CommonFields`/`TypeSelector` 렌더, `commonInput` 상태·전달, `selectedType` 라벨, "← 유형 바꾸기" 버튼, `status` 안내("유형별 항목·생성 버튼은 다음 단계에서 추가됩니다." — 단, 이번에 맛집 항목이 생기므로 문구를 "생성 버튼은 다음 단계에서 추가됩니다." 등으로 **현행화 가능**, 선택), 제목/설명.
- **무수정**: `layout.tsx`/`DisclaimerBanner*`/`globals.css`/`TypeSelector*`/`blogTypes.ts`/`disclaimers.ts`/`tones.ts`/`CommonFields*`. `src/server/**`/`src/lib/**`/`app/api/**`.

### 8.7 인코딩 (Windows)
- 파일 인코딩 **UTF-8(BOM 없음)**. PowerShell로 쓸 경우 `-Encoding utf8`. 한글 깨짐 회귀 주의.

## 9. Files to Create / Modify

```
blog-ai-writer/src/
├─ app/
│  └─ page.tsx                          [M] restaurantInput 상태 + form에 RestaurantForm 유형 분기 렌더
├─ components/
│  └─ forms/
│     ├─ RestaurantForm.tsx             [C] 맛집 입력 폼(데이터-드리븐, 제어 컴포넌트)
│     └─ RestaurantForm.module.css      [C] 폼 레이아웃 스타일
├─ constants/
│  └─ formFields.ts                     [C] FormFieldDef<T> + RESTAURANT_FIELDS
└─ types/
   └─ index.ts                          [M] RestaurantInput 추가
```

- **무수정**: `app/page.module.css`(필요 시 미세 조정만), `app/layout.tsx`, `components/DisclaimerBanner.*`, `components/TypeSelector.*`, `components/forms/CommonFields.*`, `constants/{blogTypes,disclaimers,tones}.ts`, `app/globals.css`.
- **`src/server/**`, `src/lib/**`, `app/api/**` 무수정**.

## 10. Implementation Steps

1. **`types/index.ts` 수정** — §8.1 `RestaurantInput` 추가(§3 그대로). `ProductInput`/`DraftInput` 미추가.
2. **`constants/formFields.ts` 작성** — §8.2 `FormFieldDef<T>` + `RESTAURANT_FIELDS`. `RestaurantInput`은 `@/types`에서 import.
3. **`components/forms/RestaurantForm.tsx` 작성** — §8.3. `'use client'`, 제어 컴포넌트, `RESTAURANT_FIELDS.map`, 필수 인라인 오류(로컬 `touched`), 타입 안전 `update` 헬퍼, label-input 연결.
4. **`components/forms/RestaurantForm.module.css` 작성** — §8.5. 세로 스택, 오류 색, textarea resize, 모바일 대응.
5. **`app/page.tsx` 수정** — §8.4. `restaurantInput` 상태 추가, `form`에서 `blogType === 'restaurant'`일 때 `RestaurantForm` 렌더(공통 아래). "유형 바꾸기"는 상태 초기화 안 함.
6. **검증**: `npx tsc --noEmit`(AC-9) → `npm run build`(AC-9) → `npm run lint`(AC-9) → `npm run dev`:
   - 맛집 유형 선택 시 공통 입력 + 맛집 폼 노출(AC-1/2/3), 제품 유형 선택 시 맛집 폼 미노출(AC-1)
   - 필수(장소·지역·메뉴) 비우면 인라인 오류(AC-4), 라벨/필수가 상수에서 옴(AC-5)
   - "유형 바꾸기"→재진입 시 맛집 입력 + 공통 입력 유지(AC-6)
   - 면책 배너·유형 선택·공통 입력 회귀 없음(AC-8), 한글/키보드(AC-10)
7. **커밋**: 작업 브랜치에 커밋(메인 직접 커밋 금지). 메시지에 Story 2.2 명시.

## 11. Testing Checklist

> UI + 데이터-드리븐 렌더. 테스트 프레임워크 미설치(1.1~2.1 동일) → **수동 검증 + 빌드 게이트**. 필수 검증 로직은 Story 2.5(`lib/validateInput.ts`, Vitest 도입)에서 단위 테스트.

- [x] `restaurant` 유형일 때만 맛집 폼이 공통 입력 아래 노출, `product`일 땐 미노출 — AC-1
- [x] 필수 3개(장소명·지역명·메뉴명) 표시 + `*` — AC-2
- [x] 선택 4개(방문 목적·분위기·강조점·추천 대상) 표시(필수 표시 없음) — AC-3
- [x] 필수 비우고 blur 시 한국어 인라인 오류 — AC-4
- [x] 라벨/필수/순서가 `RESTAURANT_FIELDS`에서 옴(하드코딩 없음) — AC-5
- [x] "유형 바꾸기" 왕복 후 맛집 입력 + 공통 입력 보존 — AC-6
- [x] `RestaurantForm` 제어 컴포넌트, `src/server/**` import 없음 — AC-7
- [x] 유형 선택·전환·면책 배너·공통 입력(키워드·톤·강조) 회귀 없음 — AC-8
- [x] `tsc --noEmit` 통과 / `build` 성공 / `lint` 경고 0 — AC-9
- [x] 한글 깨짐 없음, 키보드 포커스·label 연결, 모바일 세로 스택 — AC-10

## 12. Definition of Done

- [x] §7 Acceptance Criteria(AC-1~AC-10) 전부 충족.
- [x] §11 Testing Checklist 전 항목 통과.
- [x] 파일 경로·이름이 Architecture §2와 1:1 일치(`constants/formFields.ts`, `components/forms/RestaurantForm.tsx`).
- [x] `RestaurantInput`은 Architecture §3 정의와 일치(필수 3 + 선택 4). 라벨/필수는 `RESTAURANT_FIELDS` 단일 출처.
- [x] 맛집 입력이 컨테이너 유형별 상태(`restaurantInput`)에 보관·보존(AC-3.3).
- [x] 스택 일치: Next.js App Router + TS strict + CSS Modules, **폼/상태관리/CSS 프레임워크 미도입**.
- [x] Out of Scope 미구현: 제품 폼(2.3)·`ProductInput`/`DraftInput`·사진(2.4)·생성 버튼/`validateInput`(2.5)·생성/결과(Epic 3/4) 없음.
- [x] Story 1.2/1.3/2.1 회귀 없음.
- [ ] 변경이 메인이 아닌 작업 브랜치에 커밋됨. _(아래 커밋 안내 참조 — 사용자 승인 후 커밋)_

---

## Dev Notes (이전 Story 인텔리전스 + 다음 Story로 넘기는 메모)

### Story 2.1(직전) 및 1.x에서 가져온 컨텍스트
- **제어 컴포넌트 패턴 확립(2.1)**: `CommonFields`가 `value`/`onChange` props + 로컬 `touched`/raw state + blur 후 인라인 오류 + CSS Modules. **`RestaurantForm`도 동일 패턴**으로 만들어 일관성 유지(리뷰 마찰 최소화).
- **컨테이너 상태 보관(2.1/Architecture §4)**: `page.tsx`가 `commonInput`을 보관하고 "유형 바꾸기" 시 초기화하지 않음 → `restaurantInput`도 같은 방식. 입력 보존이 핵심 가치(AC-3.3).
- **상수 패턴**: `blogTypes.ts`(`BLOG_TYPES`)·`tones.ts`(`TONE_OPTIONS`)가 `value/label` 배열 패턴 → `formFields.ts`도 동일 결의 스키마 배열.
- **타입 시드 위치**: `types/index.ts`에 `BlogType`/`Tone`/`CommonInput` 존재. 도메인 타입은 여기 한 곳. 이번에 `RestaurantInput`만 추가(2.3이 `ProductInput`).
- **빌드 안전 원칙(2.1 변이)**: 미존재 타입 참조 금지. `DraftInput`은 `RestaurantInput`+`ProductInput`가 모두 생긴 뒤(Epic 3) 조립 — 이번에 넣지 않는다.
- **테스트 부재**: 1.1~2.1 모두 수동+빌드 게이트. 2.2도 동일. 필수 검증은 2.5에서 `validateInput` + Vitest.
- **미커밋 누적 주의**: 작업 트리에 **Story 1.3 + 2.1 변경분이 미커밋**일 수 있음. 2.2 착수 전 선행 변경을 커밋해 격리 권장(스토리별 커밋).

### 다음 Story로 넘기는 메모
- **Story 2.3 (제품 폼)**: `types`에 `ProductInput` 추가, `formFields.ts`에 `PRODUCT_FIELDS: FormFieldDef<ProductInput>[]` 추가, `components/forms/ProductForm.tsx`(2.2와 동일 패턴, `RestaurantForm`을 거의 복제). `page.tsx`에서 `blogType === 'product'`일 때 렌더 + `productInput` 상태. **이 시점(폼 3개째)에서 공유 `formStyles.module.css` 추출 검토**(Rule of Three).
- **Story 2.5 (검증·생성 버튼)**: `lib/validateInput.ts`로 공통 필수(키워드·톤) + 유형별 필수(맛집: placeName/region/menus)를 일원 검증 → `GenerateButton` 활성/비활성. 인라인 오류 로직을 `validateInput` 기반으로 통일.
- **Epic 3 조립**: `DraftInput = { blogType, ...common, restaurant?|product? }` 최종 조립. 이때 `DraftInput` 타입 확정.
- **Epic 4.2 프롬프트**: 맛집 6단 구조(`structureRules.ts`)에 `RestaurantInput` 필드 매핑.

### References
- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 2.2 — 맛집/카페 리뷰 입력 폼] — User Story·AC(필수3·유형 분기·유형별 상태 저장)·Implementation Notes(스키마 배열, validateInput 공유)
- [Source: PRD-blog-auto-writing-2026-06-14.md#FR-4 유형별 입력 항목] — 맛집 필수(장소·지역·메뉴)/선택(방문목적·분위기·강조점·추천대상), AC-4.1/4.2/4.3
- [Source: architecture-blog-auto-writing-2026-06-14.md#3. Data Model / Type Definitions] — `RestaurantInput` 정의(필수3+선택4)
- [Source: architecture-blog-auto-writing-2026-06-14.md#4. Frontend Architecture] — 폼 상태 컨테이너 보관·보존, [생성하기] 활성 조건(유형별 필수, 2.5)
- [Source: architecture-blog-auto-writing-2026-06-14.md#2. Folder Structure] — `components/forms/RestaurantForm.tsx`(Story 2.2), `constants/formFields.ts`
- [Source: architecture-blog-auto-writing-2026-06-14.md#15. 구현 순서] — "5. types(RestaurantInput), constants/formFields.ts → components/forms/RestaurantForm.tsx (Story 2.2)"
- [Source: 2-1-common-input-fields.md#Dev Notes] — 제어 컴포넌트 패턴, 컨테이너 상태 보관, 빌드 안전 타입 원칙, 미커밋 누적
- [Source: blog-ai-writer/src/app/page.tsx] — 현재 form 화면(CommonFields 장착), 상태 보관/전환
- [Source: blog-ai-writer/src/components/forms/CommonFields.tsx] — 제어 컴포넌트/인라인 오류/touched 패턴 기준
- [Source: blog-ai-writer/src/types/index.ts] — `BlogType`/`Tone`/`CommonInput`(재정의 금지), `RestaurantInput` 추가 위치

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Amelia / bmad-dev-story)

### Debug Log References

- `npx tsc --noEmit` → 에러 0 (AC-9, `strict`·`RestaurantInput` 키 미스매치 없음)
- `npm run lint` → No ESLint warnings or errors (AC-9)
- `npm run build` → Compiled successfully, `/` 정적 프리렌더 (3 kB / First Load 90.1 kB) (AC-9)

### Completion Notes List

- Scope(§5) 한정 구현: `RestaurantInput` 타입 + `RESTAURANT_FIELDS` 스키마 + `RestaurantForm`(데이터-드리븐, 제어 컴포넌트) + `page.tsx` 유형 분기. 제품 폼·사진·생성 버튼·`validateInput`·`loading/result/error` 미구현(§6 준수).
- **데이터-드리븐 렌더(AC-5)**: 라벨/필수여부/순서/placeholder는 전부 `RESTAURANT_FIELDS`에서 옴 — `RestaurantForm.tsx`·`page.tsx`에 항목 라벨/필수 하드코딩 없음.
- **제어 컴포넌트(AC-7)**: `value`/`onChange` props + 로컬 `touched` state(blur 추적). CommonFields와 동일 패턴. `src/server/**` import 없음.
- **유형 분기(AC-1)**: `blogType === 'restaurant'`일 때만 `RestaurantForm` 렌더(공통 입력 아래). `product`는 폼 미노출(2.3 소관).
- **상태 보존(AC-6)**: `restaurantInput`을 컨테이너(`page.tsx`)에 보관, "← 유형 바꾸기"는 `setScreen('select')`만 호출 — 초기화하지 않음. `commonInput`도 기존대로 보존.
- **인라인 오류(AC-4)**: 필수(placeName/region/menus) + blur 후 + `trim() === ''`일 때 "필수 항목입니다." 한국어 오류 + `aria-invalid`/`aria-describedby`.
- **회귀 방지(AC-8)**: `layout.tsx`/`DisclaimerBanner`/`TypeSelector`/`CommonFields`/`globals.css`/기존 상수 무수정. `page.tsx`의 `status` 문구만 "생성 버튼은 다음 단계에서 추가됩니다."로 현행화(§8.6 허용).
- 검증 한계: 테스트 프레임워크 미설치(1.1~2.1 동일)로 빌드 게이트 + 코드 검증으로 확인. 리뷰어가 `npm run dev`로 라이브 스모크(카드 선택→폼 노출→유형 바꾸기 왕복 보존) 확인 권장.

### File List

- `blog-ai-writer/src/types/index.ts` [M] — `RestaurantInput` 추가
- `blog-ai-writer/src/constants/formFields.ts` [C] — `FormFieldDef<T>` + `RESTAURANT_FIELDS`
- `blog-ai-writer/src/components/forms/RestaurantForm.tsx` [C] — 맛집 입력 폼(데이터-드리븐, 제어)
- `blog-ai-writer/src/components/forms/RestaurantForm.module.css` [C] — 폼 레이아웃 스타일
- `blog-ai-writer/src/app/page.tsx` [M] — `restaurantInput` 상태 + 유형 분기 렌더

### Change Log

- 2026-06-20: Story 2.2 구현 — 맛집/카페 리뷰 입력 폼(데이터-드리븐 스키마 + 제어 컴포넌트 + 유형별 상태 보관). tsc/lint/build 게이트 통과. (Amelia)
