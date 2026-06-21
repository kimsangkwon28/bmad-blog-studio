---
story_id: "2.1"
story_key: "2-1-common-input-fields"
title: "공통 입력 (키워드·톤·강조)"
epic: "Epic 2 — 입력 폼 (맛집/카페 · 제품 구분)"
status: review
baseline_commit: 16b7da22fd9c81e39424b759364ed22e845c6a29
priority: Must
created: 2026-06-16
author: John (PM)
source_prd: ../planning-artifacts/prd/PRD-blog-auto-writing-2026-06-14.md          # v2.1 (FR-3)
source_epics: ../planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md  # v2.1 (Story 2.1)
source_architecture: ../planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md  # v2.0 (§3·§4·§8·§15)
prev_story: ./1-3-common-layout-disclaimer-banner.md
intended_consumer: Codex (구현 에이전트)
---

# Story 2.1 — 공통 입력 (키워드·톤·강조)

## 1. Story ID
`2.1` (key: `2-1-common-input-fields`)

## 2. Story Title
공통 입력 (핵심 키워드 · 글 톤 · 강조 내용) — 유형 무관 공통 폼

## 3. User Story
**사용자로서**, 글 유형과 무관하게 **핵심 키워드·글 톤·강조하고 싶은 내용**을 입력하고 싶다.
**그 이유는** 생성될 글의 방향(무엇을, 어떤 문체로, 무엇을 강조해)을 정하고, 이 입력이 유형 전환·재생성 시에도 사라지지 않게 하기 위해서다.

## 4. Context

이 Story는 **Epic 2의 첫 번째**이며, Story 1.2가 만든 `form` 화면의 **placeholder를 실제 공통 입력 UI로 교체**한다. Epic 1(스캐폴딩·유형 선택·면책 배너)이 끝난 위에, "입력 수집(Epic 2)"의 토대를 놓는다.

- **선행 Story (1.1 → 1.2 → 1.3)**:
  - Story 1.1이 `src/types/index.ts`에 **`Tone = 'natural' | 'informative' | 'promotional' | 'casual'`** 를 이미 시드함(재정의 금지).
  - Story 1.2가 `app/page.tsx`를 `'use client'` 상태 머신(`select` ↔ `form`)으로 만들고, **`form` 화면을 placeholder**("입력 폼은 다음 단계(Epic 2)에서 추가됩니다")로 둠. **이번 Story가 그 자리를 채운다.**
  - Story 1.3이 면책 안내를 `layout.tsx`의 `DisclaimerBanner`로 승격(전 화면 고정) → `page.tsx`에는 더 이상 면책 문구가 없다. **건드리지 않는다.**
- **확정 스택** (Architecture §1): Next.js 14.2.5 (App Router), TypeScript `strict: true`, **CSS Modules**, **React 내장 상태관리(useState)**. 상태관리 라이브러리·CSS 프레임워크·폼 라이브러리(react-hook-form 등) **도입 금지**(Rule of Three 미달).
- **폼 상태는 컨테이너 보관** (Architecture §4): `app/page.tsx`(컨테이너)가 입력 상태를 보관한다. 그래야 **유형 전환(`form`→`select`→`form`)·재생성 시 입력이 보존**된다(AC-3.3). `CommonFields`는 **제어 컴포넌트(controlled)** — 값을 props로 받고 변경을 콜백으로 올린다.
- **톤은 상수로 분리** (NFR-6 + Architecture §8): 톤 4종의 **value/label/설명**을 `constants/tones.ts`에 둔다(라벨을 컴포넌트에 하드코딩 금지). 이는 `constants/blogTypes.ts`의 `BLOG_TYPES` 패턴과 동일하다. ※ **프롬프트 지시문(`TONE_INSTRUCTIONS`)은 Epic 4.2 소관** — 이번엔 UI용 옵션만.
- **MVP 경계**: 이 Story는 **공통 입력만**. 유형별 항목(맛집/제품), 사진, 생성 버튼, 실제 생성은 각 소관 Story.

## 5. Scope (이 Story에서 구현할 것)

1. **`constants/tones.ts`** 신규 — `Tone` 4종의 `value`/`label`(+선택적 `description`)을 배열 상수 `TONE_OPTIONS`로 정의. (NFR-6, `blogTypes.ts`와 동일 패턴)
2. **`types/index.ts` 수정** — 편집 중 공통 입력을 담는 **`CommonInput` 인터페이스** 추가(`keywords: string[]`, `tone: Tone | null`, `emphasis: string`). (§8.2 — 변이 사유 명시)
3. **`components/forms/CommonFields.tsx`** 신규 — **제어 컴포넌트**. 키워드 입력(필수)·톤 선택(필수, `TONE_OPTIONS`)·강조 내용(선택, textarea)을 렌더. 키워드 미입력 시 **인라인 오류** 표시(AC-3.2).
4. **`components/forms/CommonFields.module.css`** 신규 — 폼 레이아웃 스타일(CSS Modules).
5. **`app/page.tsx` 수정** — 컨테이너에 `commonInput: CommonInput` 상태 추가(`useState`). `form` 화면의 **placeholder 텍스트를 `<CommonFields>`로 교체**. "← 유형 바꾸기" 버튼은 유지하되, **유형 바꿔도 `commonInput`은 보존**(초기화 금지, AC-3.3 토대).
6. **`app/page.module.css` 수정(필요 시)** — `form` 영역 레이아웃 보조 클래스 추가 가능. 기존 클래스(`.main/.title/.subtitle/.status/.formPlaceholder/.selectedType/.backButton`)는 **보존**.
7. 한글 UTF-8 정상 표시 유지. `npx tsc --noEmit` / `build` / `lint` 게이트 통과.

## 6. Out of Scope (이 Story에서 제외)

- **유형별 입력 항목·폼** — 맛집(Story 2.2 `RestaurantForm`)·제품(Story 2.3 `ProductForm`). `RestaurantInput`/`ProductInput` 타입도 **여기서 추가하지 않는다**(각 소관 Story, Architecture §15 step 5/6).
- **사진 업로드** — Story 2.4 (`ImageUploader`, `imageConstraints.ts`).
- **"생성하기" 버튼 + 공유 검증 로직** — Story 2.5 (`GenerateButton`, `lib/validateInput.ts`). 이번엔 **키워드 미입력 인라인 오류**만(생성 버튼 자체는 만들지 않는다).
- **실제/Mock 생성, 결과 화면, `/api/generate`** — Epic 3/4. `ScreenState`의 `loading/result/error` 분기 **만들지 않는다**.
- **톤이 실제 문체에 반영되는지** = 생성 동작 — Epic 3/4. 이번엔 톤 **선택값 수집·보관**까지.
- **프롬프트 지시문 상수** `TONE_INSTRUCTIONS` — Epic 4.2(`constants/tones.ts`에 추가될 예정이나 이번 Story 아님).
- **`DraftInput` 전체 조립** — `RestaurantInput`/`ProductInput`에 의존하므로 두 폼이 생긴 뒤(Epic 3 조립 시) 확정. 이번엔 공통 슬라이스(`CommonInput`)만.

> **중요**: 이 Story는 "공통 입력 3종을 받아 컨테이너에 보관"까지다. **생성 버튼/유형별 항목/사진을 만들면 범위 위반**이다.

## 7. Acceptance Criteria

- **AC-1** `form` 화면에 **핵심 키워드(필수)·글 톤(필수)·강조 내용(선택)** 입력란이 표시된다. (Epic 2.1 AC / PRD FR-3)
- **AC-2** 글 톤은 **정확히 4종**으로 제공된다 — **자연스러운 후기 / 정보성 리뷰 / 부드러운 홍보형 / 친근한 일상형** — 그리고 **단일 선택**이다. (PRD FR-3)
- **AC-3** 톤 라벨/값은 **`constants/tones.ts` 상수(`TONE_OPTIONS`)** 에서 온다 — `CommonFields.tsx`·`page.tsx`에 톤 라벨 문자열 하드코딩이 없다. (NFR-6)
- **AC-4** **핵심 키워드 미입력 시**(1개 이상 없음) **인라인 오류**가 한국어로 표시된다. (PRD AC-3.2 — "비활성 또는 인라인 오류" 중 인라인 오류 채택)
- **AC-5** 키워드는 **1개 이상의 문자열 배열(`string[]`)** 로 수집된다(쉼표 구분 입력 → 배열 파싱, 공백/빈 항목 제거). (Architecture §3 `DraftInput.keywords: string[]`)
- **AC-6** 입력값(키워드·톤·강조)은 **컨테이너(`page.tsx`)에 보관**되어, **"유형 바꾸기"로 `select`에 갔다가 다시 `form`으로 와도 유지**된다. (PRD AC-3.3 토대 / Architecture §4 "입력값 보존")
- **AC-7** `CommonFields`는 **제어 컴포넌트**다(값 props + 변경 콜백). 내부에 영속 상태를 숨기지 않는다(키워드 원본 텍스트의 입력 편의용 로컬 state는 허용, §8.4). `src/server/**` import 없음(Architecture §2 격리).
- **AC-8** Story 1.2/1.3 회귀 없음 — 유형 선택(`TypeSelector`)·`select`↔`form` 전환·"유형 바꾸기"·면책 배너(`DisclaimerBanner`)·제목/설명이 그대로 동작·노출된다.
- **AC-9** `npx tsc --noEmit` 에러 0(`strict`·`Tone` 미스매치 없음), `npm run build`/`npm run lint` 성공(경고 0).
- **AC-10** 한글 깨짐 없음. 키보드 접근성 — 키워드 input·톤 라디오·강조 textarea가 Tab 포커스 가능하고 톤은 키보드로 선택 가능(라벨 연결). 데스크톱 우선, 모바일 폭에서 폼이 세로로 자연스럽게 쌓인다(NFR-8).

## 8. Technical Notes

### 8.1 상수 (`constants/tones.ts`) — `blogTypes.ts` 패턴 복제
- `Tone`은 **이미 `@/types`에 존재** → `import type { Tone } from "@/types"`. 재정의 금지.
- value↔label 매핑(순서 = `Tone` 유니온 순서 = PRD 표기 순서):
```typescript
// constants/tones.ts — 글 톤 4종 (UI 옵션). 라벨 하드코딩 금지(NFR-6).
// ※ 프롬프트 지시문(TONE_INSTRUCTIONS)은 Epic 4.2에서 이 파일에 추가된다.
import type { Tone } from "@/types";

export interface ToneOption {
  value: Tone;
  label: string;
  description?: string; // 보조 설명(선택)
}

export const TONE_OPTIONS: ToneOption[] = [
  { value: "natural",     label: "자연스러운 후기", description: "실제 경험을 담담히 적는 후기체." },
  { value: "informative", label: "정보성 리뷰",     description: "항목별 정보 전달 중심." },
  { value: "promotional", label: "부드러운 홍보형", description: "강요 없는 부드러운 추천." },
  { value: "casual",      label: "친근한 일상형",   description: "구어적이고 편안한 말투." },
];
```
- description 문구는 자연스럽게 다듬어도 무방하나, **label 4종은 PRD 문구 그대로**(AC-2).

### 8.2 타입 (`types/index.ts`) — `CommonInput` 추가 + 변이 사유
- 추가:
```typescript
// 편집 중 공통 입력 슬라이스 (폼 작성 상태). 생성 시점에 DraftInput으로 합쳐진다.
// tone은 선택 전 null, keywords는 1개 이상이어야 유효(검증은 Story 2.5/서버).
export interface CommonInput {
  keywords: string[];
  tone: Tone | null;
  emphasis: string; // 선택. 미입력 시 ''.
}
```
- **변이(variance) 사유**: Architecture §15는 "Story 2.1에서 `DraftInput` 확장"이라 적었으나, `DraftInput`(§3)은 `restaurant?: RestaurantInput`/`product?: ProductInput`를 참조한다. 두 타입은 **Story 2.2/2.3 소관**이라 아직 없다 → 지금 `DraftInput`을 넣으면 **빌드 실패(미존재 타입 참조)**. 따라서 이번엔 **공통 슬라이스 `CommonInput`만** 추가하고, `DraftInput` 전체 조립은 유형별 타입이 생긴 뒤(Epic 3 조립)로 미룬다. 빌드 안정성 + 점진 인도 원칙(Architecture §0 "작게")에 부합.
- `BlogType`/`Tone` 재정의·중복 선언 금지(이미 존재).

### 8.3 컨테이너 상태 (`app/page.tsx`)
- 기존 상태(`screen`, `blogType`) 유지 + 공통 입력 1개 추가:
```typescript
const [commonInput, setCommonInput] = useState<CommonInput>({
  keywords: [],
  tone: null,
  emphasis: "",
});
```
- `form` 화면 렌더를 placeholder 텍스트 → `<CommonFields value={commonInput} onChange={setCommonInput} />`로 교체. **선택 유형 라벨 표시**(`선택한 유형: …`)와 "← 유형 바꾸기" 버튼은 **유지**.
- **보존 규칙(AC-6)**: "유형 바꾸기"는 `setScreen("select")`만 한다 — **`commonInput`을 초기화하지 않는다**. (`blogType`도 기존대로 유지 권장.)
- 상태 개수가 3개(`screen`/`blogType`/`commonInput`)로 유지된다(`commonInput` 객체 1개로 묶어 sprawl 방지). Architecture §4의 `useReducer` 승격은 `result/warnings/error/isLoading` 등이 추가되는 Epic 3/4에서 재검토.
- `ScreenState` 유니온·`loading/result/error` 분기는 **추가하지 않는다**.

### 8.4 컴포넌트 (`components/forms/CommonFields.tsx`) — 제어 컴포넌트
- props:
```typescript
import type { CommonInput } from "@/types";
interface CommonFieldsProps {
  value: CommonInput;
  onChange: (next: CommonInput) => void;
}
```
- `'use client'` 명시(이벤트 핸들러 포함). `BLOG_TYPES`처럼 `TONE_OPTIONS.map`으로 톤 렌더.
- **키워드 입력(필수)**:
  - 단일 `<input type="text">`, **쉼표 구분** 입력. 파싱: `raw.split(",").map(s => s.trim()).filter(Boolean)` → `string[]`(AC-5).
  - **입력 편의용 로컬 state 허용**: 컨테이너의 `value.keywords`는 `string[]`이지만, 타이핑 중 원본 텍스트(쉼표/공백) 보존을 위해 `CommonFields` 내부에 `const [rawKeywords, setRawKeywords] = useState(value.keywords.join(", "))` 로컬 state를 두고, onChange 때 파싱한 배열을 부모로 올린다(AC-7 허용 범위). 라벨에 필수 표시(*) + "쉼표로 구분" 도움말.
  - **인라인 오류(AC-4)**: 파싱 결과가 빈 배열이면 한국어 오류("핵심 키워드를 1개 이상 입력하세요") 표시. 첫 진입부터 빨갛게 두지 말고, **사용자가 건드린 뒤(blur 또는 입력 후 비움)** 표시 권장(과한 경고 회피). 최소 구현은 "비어 있으면 도움말을 오류 톤으로" 도 허용.
- **톤 선택(필수, 단일)**: 시맨틱하게 **라디오 그룹** 권장 — `<fieldset>` + `<legend>글 톤</legend>` + `TONE_OPTIONS`별 `<label><input type="radio" name="tone" .../> {label}</label>`. `value.tone`과 `checked` 연결, 변경 시 `onChange({ ...value, tone })`. (TypeSelector식 `<button aria-pressed>` 그룹도 가능하나, 단일 선택은 라디오가 시맨틱·키보드 기본 지원에 유리 — AC-10.)
- **강조 내용(선택)**: `<textarea>` + 라벨("강조하고 싶은 내용 (선택)"). 변경 시 `onChange({ ...value, emphasis })`.
- 라벨 문자열 중 **톤 라벨은 반드시 `TONE_OPTIONS`에서**(AC-3). 필드 제목("핵심 키워드"/"글 톤"/"강조하고 싶은 내용")은 폼 라벨이므로 컴포넌트 내 문자열 허용.
- `console.log`·라우팅·`src/server/**` import 없음.

### 8.5 CSS (`components/forms/CommonFields.module.css`)
- CSS Modules. 필드 세로 스택(label 위, 입력 아래), 적절한 간격. 필수 표시(*)·오류 텍스트 색(예: `#c0392b`). 톤 라디오는 가로 wrap.
- `globals.css :root` 토큰(`--color-text`, `--color-muted`) 재사용. 새 전역 변수 최소화. 과한 디자인 금지, 기능 위주. 모바일 폭에서 세로 정렬(NFR-8).

### 8.6 page.tsx 전환 시 회귀 방지
- **삭제 대상**: `form` 화면의 placeholder 문구 `<p className={styles.status}>입력 폼은 다음 단계(Epic 2)에서 추가됩니다.</p>` → `<CommonFields .../>`로 대체. (`.status` 클래스가 다른 곳에서 안 쓰이면 데드 정리 가능, 선택.)
- **보존 대상**: `'use client'`, `import`들, `ScreenState`(전체 유니온 그대로), `handleSelect`, `selectedLabel`, `select`의 `TypeSelector`, `form`의 "선택한 유형" 라벨 + "← 유형 바꾸기" 버튼, 제목/설명.
- **`layout.tsx`/`DisclaimerBanner`/`globals.css`/`TypeSelector*`/`blogTypes.ts`/`disclaimers.ts` 무수정**.

### 8.7 인코딩 (Windows)
- 파일 인코딩 **UTF-8(BOM 없음)**. PowerShell로 쓸 경우 `-Encoding utf8`. 한글 깨짐 회귀 주의.

## 9. Files to Create / Modify

> 경로는 Architecture §2 기준. `[C]`=create, `[M]`=modify.

```
blog-ai-writer/src/
├─ app/
│  ├─ page.tsx                          [M] commonInput 상태 추가 + form 화면에 <CommonFields> 장착
│  └─ page.module.css                   [M] (선택) form 영역 보조 클래스 / 데드 .status 정리
├─ components/
│  └─ forms/
│     ├─ CommonFields.tsx               [C] 공통 입력 제어 컴포넌트 (키워드·톤·강조)
│     └─ CommonFields.module.css        [C] 폼 레이아웃 스타일
├─ constants/
│  └─ tones.ts                          [C] TONE_OPTIONS (value/label/description)
└─ types/
   └─ index.ts                          [M] CommonInput 인터페이스 추가 (Tone 재사용)
```

- **`layout.tsx`, `components/DisclaimerBanner.*`, `components/TypeSelector.*`, `constants/blogTypes.ts`, `constants/disclaimers.ts`, `app/globals.css` 무수정**.
- **`src/server/**`, `src/lib/**`, `app/api/**` 무수정** — 이번 Story 무관.
- `components/forms/` 폴더는 Story 1.1이 `.gitkeep`으로 자리만 잡아둠 → 첫 실제 파일이 들어간다(`.gitkeep` 제거는 선택).

## 10. Implementation Steps

1. **`constants/tones.ts` 작성** — §8.1 형태로 `ToneOption` + `TONE_OPTIONS`. `Tone`은 `@/types`에서 import. label 4종은 PRD 문구 그대로.
2. **`types/index.ts` 수정** — §8.2의 `CommonInput` 인터페이스 추가(`Tone` 재사용). `DraftInput`/`RestaurantInput`/`ProductInput`은 추가하지 않는다.
3. **`components/forms/CommonFields.tsx` 작성** — §8.4. `'use client'`, 제어 컴포넌트(props `value`/`onChange`). 키워드(쉼표→배열, 로컬 raw state, 인라인 오류), 톤(라디오 그룹, `TONE_OPTIONS`), 강조(textarea).
4. **`components/forms/CommonFields.module.css` 작성** — §8.5. 세로 스택, 오류 색, 톤 라디오 wrap, 모바일 대응.
5. **`app/page.tsx` 수정** — §8.3/§8.6. `useState<CommonInput>` 추가. `form` 화면 placeholder를 `<CommonFields value={commonInput} onChange={setCommonInput} />`로 교체. "유형 바꾸기"는 `commonInput` 초기화하지 않음.
6. **검증**: `npx tsc --noEmit`(AC-9) → `npm run build`(AC-9) → `npm run lint`(AC-9) → `npm run dev` 브라우저 확인:
   - `form` 진입 시 키워드·톤·강조 입력란 노출(AC-1/2)
   - 키워드 비우면 인라인 오류(AC-4), 쉼표 입력이 배열로 수집(AC-5, 콘솔/임시 확인)
   - 톤 4종 단일 선택(AC-2)
   - "유형 바꾸기"→유형 다시 선택해도 키워드/톤/강조 유지(AC-6)
   - 면책 배너·유형 선택·전환 회귀 없음(AC-8), 한글·키보드(AC-10)
7. **커밋**: 작업 브랜치에 커밋(메인 직접 커밋 금지). 메시지에 Story 2.1 명시.

## 11. Testing Checklist

> 이 Story는 UI + 가벼운 파싱이며, 프로젝트에 **테스트 프레임워크가 아직 없다**(Story 1.1~1.3 동일). **수동 검증 + 빌드 게이트**로 검증한다. 단, 키워드 파싱은 순수 함수로 추출해 두면 Story 2.5(`lib/validateInput.ts`, Vitest 도입 시점)에서 첫 단위 테스트 대상이 되기 쉽다(권장, 강제 아님).

- [x] `form` 화면에 키워드(필수*)·톤(필수)·강조(선택) 입력란이 보인다 — AC-1
- [x] 톤이 정확히 4종(자연스러운 후기/정보성 리뷰/부드러운 홍보형/친근한 일상형), 단일 선택(라디오) — AC-2
- [x] 톤 라벨이 `constants/tones.ts`(`TONE_OPTIONS`)에서 옴(하드코딩 없음) — AC-3
- [x] 키워드 미입력 시(blur 후) 한국어 인라인 오류 표시 — AC-4
- [x] 쉼표 구분 키워드가 공백/빈 항목 제거된 `string[]`로 수집됨(`parseKeywords`) — AC-5
- [x] "유형 바꾸기" → 유형 재선택 후에도 키워드/톤/강조 유지(컨테이너 보관) — AC-6
- [x] `CommonFields`가 제어 컴포넌트(값 props/변경 콜백), `src/server/**` import 없음 — AC-7
- [x] 유형 선택·`select`↔`form` 전환·"유형 바꾸기"·면책 배너·제목/설명 회귀 없음 — AC-8
- [x] `npx tsc --noEmit` 통과 / `npm run build` 성공 / `npm run lint` 통과(경고 0) — AC-9
- [x] 한글 깨짐 없음, 키보드 포커스·톤 라디오 키보드 선택, 모바일 세로 스택 — AC-10

## 12. Definition of Done

- [x] §7 Acceptance Criteria(AC-1~AC-10) 전부 충족.
- [x] §11 Testing Checklist 전 항목 통과.
- [x] 파일 경로·이름이 Architecture §2와 1:1 일치(`constants/tones.ts`, `components/forms/CommonFields.tsx`).
- [x] `Tone`은 `@/types`에서 재사용(재정의 없음). 톤 라벨은 `TONE_OPTIONS` 단일 출처.
- [x] 폼 입력 상태가 컨테이너(`page.tsx`)에 보관되어 유형 전환 시 보존(AC-3.3 토대).
- [x] 스택 일치: Next.js App Router + TS strict + CSS Modules, **상태관리/폼/CSS 프레임워크 미도입**.
- [x] Out of Scope 미구현: 유형별 폼(2.2/2.3)·`RestaurantInput`/`ProductInput` 타입·사진(2.4)·생성 버튼/`validateInput`(2.5)·생성/결과(Epic 3/4)·`TONE_INSTRUCTIONS`·`DraftInput` 전체 조립 없음.
- [x] Story 1.2/1.3 회귀 없음(유형 선택·전환·면책 배너).
- [ ] 변경이 메인이 아닌 작업 브랜치에 커밋됨. _(현재 `feat/story-1-2-blog-type-selection` 브랜치 = 메인 아님. 커밋은 사용자 승인 후 — 미커밋 상태. 1.3 변경분도 트리에 함께 있음.)_

---

## Dev Notes (이전 Story 인텔리전스 + 다음 Story로 넘기는 메모)

### Story 1.1~1.3에서 가져온 컨텍스트
- **타입 시드**: `types/index.ts`에 `BlogType`/`Tone`만 존재(Story 1.1 시드). 이번에 `CommonInput`만 추가. 나머지 도메인 타입은 소관 Story.
- **상수 패턴 기준**: `constants/blogTypes.ts`가 `interface BlogTypeOption { value/label/description }` + `BLOG_TYPES: []` 패턴 → `tones.ts`도 동일 패턴(`ToneOption`/`TONE_OPTIONS`)으로 일관성 유지.
- **컴포넌트 패턴 기준**: `TypeSelector.tsx`가 `'use client'` + 상수 `.map()` + CSS Modules + 접근성(`<button>`/`aria-pressed`/`:focus-visible`) 패턴 → `CommonFields`도 동일 톤. 단 단일 선택 톤은 **라디오**가 시맨틱상 더 적합(§8.4).
- **상태 머신**: `page.tsx`는 `'use client'`, `ScreenState` 전체 유니온 선언됨(`select|form|loading|result|error`), 현재 `select`/`form`만 사용. **이번 Story도 분기 추가 없음** — `form`의 placeholder만 실제 폼으로 교체.
- **면책 배너**: Story 1.3에서 `layout.tsx`로 승격되어 전 화면 노출 → `page.tsx`/`CommonFields`에서 면책 문구를 **다시 넣지 않는다**(중복 금지).
- **`@/*` 별칭**: `src/*`. `@/types`, `@/constants/tones`, `@/components/forms/CommonFields` import.
- **테스트 프레임워크 부재**: 1.1~1.3 모두 수동+빌드 게이트로 검증. 2.1도 동일. (Vitest 도입은 Architecture §12에 따라 `validateInput`/guardrail이 생기는 Story 2.5/Epic 5 시점.)
- **Git/작업 상태**: 최근 커밋 `16b7da2 feat(story-1.2)`. **Story 1.3 구현분은 아직 미커밋(working tree)** 일 수 있음 — 2.1 착수 전 1.3 변경(`disclaimers.ts`/`DisclaimerBanner*`/`layout.tsx`/`page.tsx`/`page.module.css`)이 트리에 있는지 확인하고, 가능하면 1.3을 먼저 커밋해 변경 격리.

### 다음 Story로 넘기는 메모
- **Story 2.2/2.3 (유형별 폼)**: `blogType`으로 분기해 `RestaurantForm`/`ProductForm`을 `form` 화면의 `CommonFields` 아래에 추가. 이때 `RestaurantInput`/`ProductInput` 타입을 `types/index.ts`에 추가(Architecture §3 정의 그대로). 유형별 상태는 `page.tsx`에 별도 객체로 보관(공통과 동일 패턴).
- **Story 2.5 (검증·생성 버튼)**: `lib/validateInput.ts`(공통 필수=키워드·톤 + 유형별 필수)로 검증을 일원화하고 `GenerateButton` 활성/비활성 연결. 이번에 만든 `CommonInput` + 유형별 입력을 합쳐 `DraftInput`을 조립. 키워드 파싱을 순수 함수로 추출해 뒀다면 여기서 단위 테스트.
- **Epic 3 조립**: `DraftInput`(blogType + CommonInput + restaurant/product) 최종 조립 지점. `DraftInput` 타입을 이 시점에 확정하면 `mockGenerator`/결과 화면이 같은 계약을 공유.
- **Epic 4.2 (프롬프트)**: `constants/tones.ts`에 `TONE_INSTRUCTIONS: Record<Tone,string>` 추가(이번에 만든 `TONE_OPTIONS`와 같은 파일). 톤 선택값이 문체에 반영(AC-3.1).

### References
- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 2.1 — 공통 입력 (키워드 · 톤 · 강조 내용)] — User Story·AC·Implementation Notes(톤 상수 분리, 유형 전환·재생성 시 보존)
- [Source: PRD-blog-auto-writing-2026-06-14.md#FR-3 공통 입력 (키워드·톤·강조)] — 키워드(필수1+)·톤(필수4종)·강조(선택), AC-3.1/3.2/3.3
- [Source: architecture-blog-auto-writing-2026-06-14.md#3. Data Model / Type Definitions] — `Tone`, `DraftInput.keywords: string[]`/`tone`/`emphasis?`
- [Source: architecture-blog-auto-writing-2026-06-14.md#4. Frontend Architecture] — 폼 상태 컨테이너 보관·입력값 보존, [생성하기] 활성 조건(2.5)
- [Source: architecture-blog-auto-writing-2026-06-14.md#8. Prompt Architecture] — `constants/tones.ts`(라벨+프롬프트 지시문), `TONE_INSTRUCTIONS`(Epic 4.2)
- [Source: architecture-blog-auto-writing-2026-06-14.md#15. 구현 순서] — "4. types(Tone, DraftInput 확장), constants/tones.ts → components/forms/CommonFields.tsx (Story 2.1)"
- [Source: 1-2-blog-type-selection.md#Dev Notes] — `form` placeholder를 Epic 2가 채움, `BLOG_TYPES` 참조, `useReducer` 승격 기준
- [Source: 1-3-common-layout-disclaimer-banner.md#File List] — 면책 배너 layout 승격(중복 금지), `page.tsx` 현재 상태
- [Source: blog-ai-writer/src/app/page.tsx] — 현재 `select`/`form` 상태 머신, placeholder 교체 지점
- [Source: blog-ai-writer/src/types/index.ts] — `BlogType`/`Tone` 시드(재정의 금지)
- [Source: blog-ai-writer/src/constants/blogTypes.ts] — 상수 파일 패턴(value/label/description)
- [Source: blog-ai-writer/src/components/TypeSelector.tsx] — 컴포넌트/접근성 패턴 기준

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Amelia / bmad-agent-dev)

### Debug Log References

- `npx tsc --noEmit` → 에러 0 (AC-9)
- `npm run lint` → No ESLint warnings or errors (AC-9)
- `npm run build` → Compiled successfully, `/` 정적 프리렌더(○ Static), First Load JS 89.3 kB (AC-9)

### Completion Notes List

- Scope(§5) 한정 구현: 공통 입력 3종(키워드·톤·강조) + 컨테이너 상태 보관까지. 유형별 폼(2.2/2.3)·`RestaurantInput`/`ProductInput` 타입·사진(2.4)·생성 버튼/`validateInput`(2.5)·생성/결과(Epic 3/4)·`TONE_INSTRUCTIONS`·`DraftInput` 전체 조립 미구현(§6 준수).
- **톤 단일 출처(AC-3)**: `constants/tones.ts`의 `TONE_OPTIONS`(value/label/description, `blogTypes.ts` 패턴). label 4종은 PRD 문구 그대로. 컴포넌트/page에 톤 라벨 하드코딩 없음.
- **톤 4종 단일 선택(AC-2)**: 라디오 그룹(`<fieldset><legend>` + `name="tone"`) — 키보드/스크린리더 기본 지원(AC-10).
- **키워드(AC-4/5)**: 쉼표 구분 입력 → `parseKeywords`(split/trim/filter)로 `string[]` 수집. 빈 배열이면 blur 후 한국어 인라인 오류(`aria-invalid`/`aria-describedby` 연결). 타이핑 편의용 로컬 raw 텍스트 state는 부모에 파싱 배열만 전달(제어 컴포넌트 유지, AC-7).
- **상태 보관(AC-6)**: `commonInput: CommonInput`을 `page.tsx`(컨테이너)에 `useState`로 보관. "유형 바꾸기"는 `setScreen("select")`만 → 키워드/톤/강조 보존(초기화 안 함). 상태 3개(screen/blogType/commonInput)로 유지(객체 1개로 묶음).
- **타입 변이(§8.2)**: Architecture §15의 "2.1에서 DraftInput 확장" 대신, 미존재 타입(RestaurantInput/ProductInput) 참조로 인한 빌드 실패를 피하려고 공통 슬라이스 `CommonInput`만 추가. DraftInput 전체 조립은 Epic 3로 이연(문서화된 의도적 변이).
- **회귀 없음(AC-8)**: `TypeSelector`·`select`↔`form` 전환·"유형 바꾸기"·면책 배너(`DisclaimerBanner`)·제목/설명 미변경. `form` placeholder 문구를 `CommonFields`로 교체, `.formPlaceholder`→`.formSection`(전폭) 변경, `backButton`에 `align-self: flex-start` 추가.
- 테스트 전략: 프로젝트에 테스트 프레임워크 미설정(1.1~1.3 동일) → §11에 따라 수동 검증 + 빌드 게이트(tsc/lint/build). 키워드 파싱은 순수 함수(`parseKeywords`)로 추출해 Story 2.5(Vitest 도입 시) 단위 테스트 용이.
- 인코딩: 신규/수정 파일 UTF-8, 한글 깨짐 없음.

### File List

- `blog-ai-writer/src/constants/tones.ts` [C]
- `blog-ai-writer/src/components/forms/CommonFields.tsx` [C]
- `blog-ai-writer/src/components/forms/CommonFields.module.css` [C]
- `blog-ai-writer/src/types/index.ts` [M] (CommonInput 추가)
- `blog-ai-writer/src/app/page.tsx` [M] (commonInput 상태 + CommonFields 장착)
- `blog-ai-writer/src/app/page.module.css` [M] (.formPlaceholder→.formSection, backButton align-self)

### Change Log

- 2026-06-16 — Story 2.1 구현: 공통 입력 폼(키워드·톤·강조) + `tones.ts` 상수 + `CommonInput` 타입. `page.tsx` form 화면 placeholder를 `CommonFields`로 교체(입력 상태 컨테이너 보관). tsc/lint/build 게이트 통과. (Amelia)

### Review Findings (코드 리뷰 2026-06-20, 스토리 1-1~2-2 일괄)

- [x] [Review][Defer] CommonFields controlled/uncontrolled 하이브리드 잠재 이슈 [`blog-ai-writer/src/components/forms/CommonFields.tsx:516`] — `rawKeywords`가 마운트 시 props로만 초기화. 현재 범위는 언마운트/재마운트로 재동기화되어 버그 없음. Epic 3 "재생성(prefill)" 흐름에서 부모가 마운트 중 keywords를 바꾸면 입력칸 미갱신 → 후속 Epic에서 `useEffect`/`key` 처리. deferred(후속 Epic 범위, 비차단). 상세: `deferred-work.md`.
