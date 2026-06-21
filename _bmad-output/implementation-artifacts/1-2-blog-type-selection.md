---
story_id: "1.2"
story_key: "1-2-blog-type-selection"
title: "글 유형 선택 화면"
epic: "Epic 1 — 프로젝트 기반 & 글 유형 선택"
status: review
priority: Must
created: 2026-06-15
author: John (PM)
source_prd: ../planning-artifacts/prd/PRD-blog-auto-writing-2026-06-14.md          # v2.1 (FR-1)
source_epics: ../planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md  # v2.1 (Story 1.2)
source_architecture: ../planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md  # v2.0 (§2·§3·§4)
prev_story: ./1-1-local-webapp-scaffolding.md
intended_consumer: Codex (구현 에이전트)
---

# Story 1.2 — 글 유형 선택 화면

## 1. Story ID
`1.2` (key: `1-2-blog-type-selection`)

## 2. Story Title
글 유형 선택 화면 (맛집/카페 리뷰 vs 제품 리뷰/홍보)

## 3. User Story
**사용자로서**, 글을 쓰기 전에 "맛집/카페 리뷰" 또는 "제품 리뷰/홍보" 중 무엇을 쓸지 **먼저 고르고 싶다**.
**그 이유는** 유형에 맞는 입력 폼으로 안내받고, 선택한 유형이 이후 단계(폼·생성)에서 일관되게 참조되도록 하기 위해서다.

## 4. Context

이 Story는 Epic 1의 두 번째이며, **앱의 첫 진입점(엔트리 화면)** 을 만든다. Story 1.1에서 깔아둔 골격(`@/*` 별칭, `BlogType` 타입 시드, 폴더 구조) 위에 **글 유형 선택 UI 한 조각만** 얹는다.

- **선행 Story (1.1)**: 프로젝트 골격이 이미 완성됨. `src/types/index.ts`에 `BlogType = 'restaurant' | 'product'`가 시드돼 있고, `app/page.tsx`는 한글 제목/설명/면책 안내 1줄을 하드코딩한 **서버 컴포넌트**다. Story 1.1 Dev Notes가 "**Story 1.2는 `constants/blogTypes.ts` + `components/TypeSelector.tsx`만 추가하면 됨**"이라고 명시했다. 이 경로·파일명을 그대로 따른다.
- **확정 스택** (Architecture §1): Next.js 14.2.5 (App Router), TypeScript `strict: true`, **CSS Modules**, **React 내장 상태관리(useState/useReducer)**. 상태관리 라이브러리·CSS 프레임워크 도입 금지(Rule of Three 미달 — Architecture §1).
- **화면 상태 머신** (Architecture §4): `app/page.tsx`는 `ScreenState = 'select' | 'form' | 'loading' | 'result' | 'error'`의 상태 머신이다. 이번 Story는 이 머신의 **첫 두 상태(`select` → `form`) 골격과 `select` 화면 전체**를 구현한다. `form` 화면의 실제 입력 항목은 Epic 2 소관이므로, 여기서는 **선택된 유형을 확인시켜 주는 최소 placeholder 화면**(+ "유형 바꾸기" 복귀)만 둔다.
- **왜 enum 상수로 관리하나** (Epic Implementation Notes + NFR-6): 유형 값(`'restaurant' | 'product'`)과 라벨·설명을 `constants/blogTypes.ts` 한 곳에 모아 두면, Epic 2(유형별 폼 분기)·Epic 4(유형별 프롬프트 분기)가 같은 상수를 참조한다. 라벨 문자열을 컴포넌트에 하드코딩하지 않는다.
- **MVP 경계**: 유형은 **정확히 2개**로 한정(PRD §6 N-9 "추가 업종 유형" 제외). 유형별 실제 입력 항목은 Epic 2.

## 5. Scope (이 Story에서 구현할 것)

1. **`constants/blogTypes.ts`** 신규 — `BlogType` 2종의 `value`/`label`/`description`을 배열 상수로 정의. (NFR-6 규칙 분리)
2. **`components/TypeSelector.tsx`** 신규 — 두 유형을 **카드/버튼 형태**로 렌더하고, 클릭(또는 키보드 Enter/Space) 시 `onSelect(type)` 콜백 호출하는 프레젠테이션 컴포넌트.
3. **`components/TypeSelector.module.css`** 신규 — 카드 레이아웃 스타일(CSS Modules).
4. **`app/page.tsx` 수정** — `'use client'` 컨테이너로 전환. `useState`로 `ScreenState`(`'select' | 'form'`)와 `blogType: BlogType | null`을 관리. `select`에서 `TypeSelector` 렌더, 선택 시 상태 저장 후 `form`으로 전환. `form`은 선택 유형을 보여주는 **placeholder 화면**(+ "← 유형 바꾸기" 버튼으로 `select` 복귀).
5. **기존 홈 콘텐츠 보존** — Story 1.1의 한글 제목/설명/면책 안내 1줄은 `select` 화면 상단에 **그대로 유지**(텍스트·면책 문구 변경 금지).
6. 한글 UTF-8 정상 표시 유지. `npx tsc --noEmit` / `build` / `lint` 게이트 통과.

## 6. Out of Scope (이 Story에서 제외)

- **유형별 실제 입력 항목·폼 필드** (Epic 2: CommonFields/RestaurantForm/ProductForm). 여기서는 `form` 상태에 **placeholder**만.
- **공통 입력(키워드·톤·강조), 사진 업로드** (Epic 2).
- **Mock/실제 글 생성, 결과 화면, `/api/generate`** (Epic 3/4) — `ScreenState`의 `loading`/`result`/`error` 분기는 **만들지 않는다**(이번엔 `select`·`form`만).
- **면책 배너 상수화·`DisclaimerBanner` 컴포넌트** (Story 1.3) — 1.2는 1.1의 하드코딩 안내를 **건드리지 않고 그대로 둔다**.
- **추가 업종 유형** (N-9), 유형별 프롬프트/구조 규칙 (Epic 4).
- 라우팅 분리(별도 페이지/URL) — **단일 페이지 내 상태 전환**으로 구현(Architecture §4 "단일 화면 상태 머신").

> **중요**: `form` placeholder는 "유형이 저장되어 다음 단계로 넘어왔다"를 증명하는 자리표시일 뿐, **실제 입력 UI를 넣지 않는다**. Epic 2가 이 자리를 채운다.

## 7. Acceptance Criteria

- **AC-1** `select` 화면(첫 진입 화면)에 두 유형이 **카드/버튼 형태**로 노출된다 — "맛집/카페 리뷰", "제품 리뷰/홍보". (Epic 1.2 AC / PRD FR-1)
- **AC-2** 유형 카드를 클릭하면 해당 유형(`'restaurant' | 'product'`)이 컨테이너 상태에 **저장**되고, 화면이 **입력 단계(`form`)로 전환**된다. (Epic 1.2 AC)
- **AC-3** `form` 화면에서 **현재 선택된 유형의 라벨이 표시**되어, 선택값이 이후 단계에서 참조 가능함을 확인할 수 있다. (Epic 1.2 AC "이후 단계에서 참조 가능")
- **AC-4** `form` 화면의 "← 유형 바꾸기"(또는 동급) 동작으로 `select` 화면에 **복귀**할 수 있다. (Architecture §4: `result ──[유형 바꾸기]──▶ select` 흐름의 1.2 버전)
- **AC-5** 유형 값과 라벨/설명은 **`constants/blogTypes.ts` 상수**에서 온다 — `TypeSelector.tsx`·`page.tsx`에 라벨 문자열 하드코딩이 없다. (NFR-6 / Epic Implementation Notes)
- **AC-6** Story 1.1의 한글 제목·설명·면책 안내 1줄이 **여전히 노출**되며 문구가 바뀌지 않았다(회귀 없음). (Story 1.1 AC-2/AC-3 보존)
- **AC-7** `npx tsc --noEmit`가 에러 0으로 통과한다(`strict` 위반·`BlogType` 미스매치 없음).
- **AC-8** `npm run build`와 `npm run lint`가 에러 없이 성공한다.
- **AC-9** 한글이 깨지지 않고, 데스크톱 최신 Chrome/Edge/Safari에서 카드 선택이 동작한다(NFR-8, 데스크톱 우선). 키보드(Tab 포커스 + Enter/Space)로도 선택 가능하다(접근성).
- **AC-10** 클라이언트 번들에 비밀/서버 로직 없음 — `src/server/**` import 없음(Architecture §2 격리 규칙). 이번 Story는 순수 프론트.

## 8. Technical Notes

### 8.1 상태 머신 (Architecture §4)
- `app/page.tsx`를 **클라이언트 컴포넌트(`'use client'`)** 로 전환한다. `useState` 두 개면 충분(이번 범위는 상태 2개라 `useReducer`까지 갈 필요 없음 — Architecture §4가 "useReducer 또는 useState" 허용):
  - `screen: ScreenState` — 이번 Story는 `'select' | 'form'`만 사용. **타입 자체는 전체 유니온(`'select' | 'form' | 'loading' | 'result' | 'error'`)으로 선언**해 Epic 3/4가 분기만 추가하면 되게 한다.
  - `blogType: BlogType | null` — 선택 전 `null`.
- 전환 규칙(이번 Story분): `select ──유형 선택──▶ form`, `form ──유형 바꾸기──▶ select`. 나머지 전환은 **만들지 않는다**.
- `form`으로 진입하는 유일한 조건은 "유형 선택 완료"다. `blogType === null`이면 `form`을 렌더하지 않는다(방어).

### 8.2 타입 (Architecture §3 / Story 1.1 시드)
- `BlogType`은 **이미 `src/types/index.ts`에 존재**(`'restaurant' | 'product'`). **재정의 금지** — `import type { BlogType } from '@/types'`로 가져온다.
- `ScreenState`는 화면 전용 타입이다. **`types/index.ts`에 넣지 말고** `app/page.tsx` 안에 지역 선언하거나, 굳이 공유한다면 주석으로 "UI 상태 전용"을 명시. (Architecture §3 `types/index.ts`는 도메인 데이터 모델 전용 — `BlogType/DraftInput/DraftResult/Warning/Feedback`.)

### 8.3 상수 (`constants/blogTypes.ts`)
- 형태 예시(라벨/설명은 PRD 표현 기준으로 자연스럽게):
```typescript
// constants/blogTypes.ts — 글 유형 enum·라벨·설명 (NFR-6 규칙 분리)
import type { BlogType } from "@/types";

export interface BlogTypeOption {
  value: BlogType;
  label: string;        // 카드 제목
  description: string;  // 카드 보조 설명(1줄)
}

export const BLOG_TYPES: BlogTypeOption[] = [
  {
    value: "restaurant",
    label: "맛집/카페 리뷰",
    description: "방문한 음식점·카페 후기 초안을 만듭니다.",
  },
  {
    value: "product",
    label: "제품 리뷰/홍보",
    description: "사용한 제품의 리뷰·홍보 글 초안을 만듭니다.",
  },
];
```
- **순서 고정**: 맛집 → 제품 (PRD §7 S-1, FR-1 표기 순서).

### 8.4 컴포넌트 (`components/TypeSelector.tsx`)
- **프레젠테이션 전용**(상태 비보유). props:
```typescript
import type { BlogType } from "@/types";
interface TypeSelectorProps {
  onSelect: (type: BlogType) => void;
  selected?: BlogType | null; // (선택) 시각적 강조용. 이번 Story는 즉시 전환이라 없어도 됨.
}
```
- `BLOG_TYPES`를 `.map()`으로 렌더. 각 카드는 **의미상 버튼**이어야 한다 → `<button type="button">`을 사용(키보드/스크린리더 기본 지원, AC-9). `<div onClick>` 금지.
- 카드 클릭 시 `onSelect(option.value)` 호출. `console.log`·라우팅 호출 없음.
- `'use client'` 지시어 필요(이벤트 핸들러 포함). 또는 부모(`page.tsx`)가 client면 자식도 client 트리 — 그래도 명시적으로 붙이는 편이 안전.

### 8.5 CSS (`components/TypeSelector.module.css`)
- CSS Modules. 카드 2개를 가로 배치(데스크톱), 좁은 화면에서 세로로 떨어지게(`flex-wrap` 또는 간단한 미디어쿼리 — NFR-8 "모바일 반응형 대응하되 데스크톱 우선"). 과한 디자인 금지, 기능 위주.
- 색상 토큰은 `globals.css`의 `:root` 변수(`--color-text`, `--color-muted` 등)를 재사용 가능. 새 전역 변수 추가는 최소화.
- `<button>` 기본 스타일 초기화(테두리/배경/커서 pointer) 후 카드형으로.

### 8.6 page.tsx 전환 시 주의 (회귀 방지)
- 현재 `page.tsx`는 **서버 컴포넌트**다. `'use client'`로 바꾸면 `metadata` export는 page에 둘 수 없지만 — **metadata는 `layout.tsx`에 있으므로 영향 없음**(확인됨). page.tsx에는 metadata가 없다.
- 기존 `styles`(`./page.module.css`)와 제목/설명/`notice`/`status` 텍스트를 **삭제하지 말고** `select` 화면 영역으로 옮긴다. `notice` 문구(면책)는 **글자 한 자도 바꾸지 않는다**(Story 1.3이 상수화할 예정이므로 1.2가 손대면 충돌).
- `status`("준비 중 — 기능은 다음 단계에서 추가됩니다.")는 이제 유형 선택이 생겼으므로 **제거하거나** `form` placeholder 안내로 대체 가능(권장: `select`에선 제거, `form` placeholder에 "입력 폼은 다음 단계(Epic 2)에서 추가됩니다" 안내).

### 8.7 인코딩 (Windows)
- 파일 인코딩 **UTF-8(BOM 없음)**. PowerShell로 파일 쓸 경우 `-Encoding utf8`. 한글 깨짐 회귀 주의(Story 1.1 AC-2 보존).

## 9. Files to Create / Modify

> 경로는 Architecture §2 기준. `[C]`=create, `[M]`=modify. Story 1.1이 깐 폴더에 그대로 추가.

```
blog-ai-writer/src/
├─ app/
│  └─ page.tsx                         [M] 'use client' 상태머신(select↔form) + TypeSelector 장착
├─ components/
│  ├─ TypeSelector.tsx                 [C] 유형 선택 카드 UI (프레젠테이션)
│  └─ TypeSelector.module.css          [C] 카드 레이아웃 스타일
├─ constants/
│  └─ blogTypes.ts                     [C] BLOG_TYPES (value/label/description)
└─ types/
   └─ index.ts                         [무수정] BlogType 재사용만 (이미 존재)
```

- `app/page.module.css` — 기존 스타일 재사용. `form` placeholder·전환 버튼용 클래스를 **추가**할 수 있음(`[M]` 가능). 단 기존 `.main/.title/.subtitle/.notice/.status`는 보존.
- **`layout.tsx` 무수정** — 면책 배너 장착은 Story 1.3.
- **`src/server/**`, `src/lib/**`, `app/api/**` 무수정** — 이번 Story 무관.

## 10. Implementation Steps

1. **`constants/blogTypes.ts` 작성** — §8.3 형태로 `BlogTypeOption` 인터페이스 + `BLOG_TYPES` 배열. `BlogType`은 `@/types`에서 import.
2. **`components/TypeSelector.tsx` 작성** — `'use client'`, props(`onSelect`, optional `selected`), `BLOG_TYPES.map`으로 `<button>` 카드 렌더, 클릭 시 `onSelect(value)`.
3. **`components/TypeSelector.module.css` 작성** — 카드 2개 가로 배치 + 반응형 줄바꿈, 버튼 리셋, hover/focus 표시(접근성).
4. **`app/page.tsx` 전환** — 맨 위 `'use client'`. `useState<ScreenState>('select')` + `useState<BlogType | null>(null)`. `ScreenState`는 전체 유니온으로 선언(주석으로 "이번 Story는 select|form만 사용").
   - `select` 렌더: 기존 제목/설명/`notice`(그대로) + `<TypeSelector onSelect={handleSelect} />`. `handleSelect(type)` = `setBlogType(type); setScreen('form')`.
   - `form` 렌더: `blogType` 라벨 표시(`BLOG_TYPES.find(o => o.value === blogType)?.label`) + "입력 폼은 다음 단계(Epic 2)에서" placeholder + "← 유형 바꾸기" 버튼(`setScreen('select')`; `blogType` 유지 또는 초기화는 무방, 권장: 유지).
   - `blogType === null`일 때 `form`을 렌더하지 않도록 가드.
5. **검증**: `npx tsc --noEmit`(AC-7) → `npm run build`(AC-8) → `npm run lint`(AC-8) → `npm run dev`로 브라우저 확인: 카드 노출(AC-1) → 클릭 시 form 전환·라벨 표시(AC-2/3) → 유형 바꾸기 복귀(AC-4) → 한글/키보드(AC-9) → 면책 안내 보존(AC-6).
6. **커밋**: 작업 브랜치에 커밋(메인 직접 커밋 금지). 메시지에 Story 1.2 명시.

## 11. Testing Checklist

> 이 Story는 순수 UI/상태 전환이라 단위 테스트 대상 로직(검증/가드레일)이 아직 없다. **수동 검증 + 빌드 게이트**로 충분(자동 테스트는 Architecture §12에 따라 `validateInput`/guardrail이 생기는 이후 Story부터).

- [ ] 첫 진입 화면(`select`)에 두 유형 카드가 보인다("맛집/카페 리뷰", "제품 리뷰/홍보") — AC-1
- [ ] 카드 클릭 → `form` 화면 전환, 선택한 유형 라벨이 표시 — AC-2/AC-3
- [ ] "← 유형 바꾸기" → `select` 복귀 — AC-4
- [ ] 라벨/설명이 `constants/blogTypes.ts`에서 옴(컴포넌트에 문자열 하드코딩 없음) — AC-5
- [ ] 제목/설명/면책 안내 1줄이 그대로 노출(문구 불변) — AC-6
- [ ] 키보드 Tab 포커스 + Enter/Space로 카드 선택 가능 — AC-9
- [ ] 한글 깨짐 없음 — AC-9
- [ ] `npx tsc --noEmit` 통과 — AC-7
- [ ] `npm run build` 성공 / `npm run lint` 통과 — AC-8
- [ ] `src/server/**` import 없음(순수 프론트) — AC-10

## 12. Definition of Done

- [ ] §7 Acceptance Criteria(AC-1~AC-10) 전부 충족.
- [ ] §11 Testing Checklist 전 항목 통과.
- [ ] 파일 경로·이름이 Architecture §2 + Story 1.1 Dev Notes와 1:1 일치(`constants/blogTypes.ts`, `components/TypeSelector.tsx`).
- [ ] `BlogType`은 `@/types`에서 재사용(재정의·중복 선언 없음).
- [ ] 스택 일치: Next.js App Router + TS strict + CSS Modules, **상태관리 라이브러리/CSS 프레임워크 미도입**.
- [ ] Out of Scope 미구현: 실제 폼 필드·키워드/톤·사진·생성·결과·`/api`·면책 상수화·`loading/result/error` 분기 없음.
- [ ] Story 1.1 홈 콘텐츠(제목/설명/면책) 회귀 없음.
- [ ] 변경이 메인이 아닌 작업 브랜치에 커밋됨.

---

## Dev Notes (이전 Story 인텔리전스 + 다음 Story로 넘기는 메모)

### Story 1.1에서 가져온 컨텍스트
- **확정 컨벤션 기준점**: Story 1.1 문서가 프로젝트 컨벤션의 기준점. `@/*` 별칭은 `src/*`로 설정됨 → `@/types`, `@/constants/blogTypes` import 사용.
- **타입 시드 존재**: `types/index.ts`에 `BlogType`/`Tone` 시드만 있음. **나머지 도메인 타입(DraftInput 등)은 이번 Story에서 추가하지 않는다**(Epic 2~5 소관).
- **placeholder 컨벤션**: 빈 자리는 `// placeholder — Story X.Y` 주석. 이번 Story는 실제 코드를 채우므로 placeholder 제거 대상은 `constants/`(빈 폴더 → `blogTypes.ts`)와 `components/`(빈 폴더 → `TypeSelector.tsx`).
- **server/ 격리**: `src/server/**`는 클라이언트에서 import 금지(Architecture §2/§149). 이번 Story는 클라이언트 전용이라 위반 여지 없음.

### 다음 Story로 넘기는 메모
- **Story 1.3**: 홈/`select`의 면책 안내(현재 하드코딩)를 `constants/disclaimers.ts`로 상수화하고 `DisclaimerBanner`로 승격, `layout.tsx`에 장착해 전 화면 노출. 1.2가 `notice` 문구를 손대지 않았으므로 충돌 없이 리팩터 가능.
- **Epic 2 (Story 2.1~2.5)**: 이번에 만든 `form` placeholder 자리에 `CommonFields`(키워드·톤·강조) + `RestaurantForm`/`ProductForm`(`blogType`으로 분기)을 채운다. 분기 기준은 `page.tsx`가 보관하는 `blogType` 상태. `BLOG_TYPES` 상수를 그대로 참조.
- **상태 머신 확장**: `ScreenState`를 이미 전체 유니온(`select|form|loading|result|error`)으로 선언해 두므로, Epic 3/4는 `loading/result/error` 분기와 전환(`form→loading→result` 등)만 추가하면 된다. `useState` 2개가 한계에 다다르면(보관 상태가 늘면 — `result/warnings/error/isLoading/feedback`) `useReducer`로 승격 고려(Architecture §4 보관 상태 목록 참조).

### References
- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 1.2 — 글 유형 선택 화면] — User Story·AC·Implementation Notes(enum 상수)
- [Source: PRD-blog-auto-writing-2026-06-14.md#FR-1 글 유형 선택] — 두 유형, AC-1.1(유형→폼 동적 변경)·AC-1.2(유형→프롬프트 반영, 후속 Epic)
- [Source: PRD-blog-auto-writing-2026-06-14.md#7. Scope S-1] — 유형 2종 한정
- [Source: architecture-blog-auto-writing-2026-06-14.md#2. 폴더 구조] — `components/TypeSelector.tsx`(Story 1.2), `constants/blogTypes.ts`, server 격리 규칙
- [Source: architecture-blog-auto-writing-2026-06-14.md#3. Type Definitions] — `BlogType = 'restaurant' | 'product'`
- [Source: architecture-blog-auto-writing-2026-06-14.md#4. Frontend Architecture] — `ScreenState` 상태 머신, `select──유형선택──▶form`, 보관 상태
- [Source: architecture-blog-auto-writing-2026-06-14.md#15. 구현 순서] — "Epic 1 / 2. types(BlogType), constants/blogTypes.ts → components/TypeSelector.tsx (Story 1.2)"
- [Source: 1-1-local-webapp-scaffolding.md#Dev Notes] — "Story 1.2는 constants/blogTypes.ts + components/TypeSelector.tsx만 추가하면 됨"
- [Source: blog-ai-writer/src/app/page.tsx] — 현재 서버 컴포넌트, 제목/설명/notice/status 보존 대상
- [Source: blog-ai-writer/src/app/layout.tsx] — metadata는 layout에 있음(page 'use client' 전환 안전)
- [Source: blog-ai-writer/src/types/index.ts] — `BlogType` 이미 export됨, 재정의 금지

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Amelia / bmad-agent-dev)

### Debug Log References

- `npx tsc --noEmit` → 에러 0 (AC-7 통과)
- `npm run lint` → No ESLint warnings or errors (AC-8)
- `npm run build` → Compiled successfully, `/` 정적 프리렌더 (AC-8)

### Completion Notes List

- Scope(§5) 한정 구현: `select` ↔ `form` placeholder 상태 머신, 유형 선택·상태 저장만. 입력폼/사진/생성·`loading|result|error` 분기 미구현(§6 준수).
- `BlogType`은 `@/types`에서 재사용(재정의 없음). 라벨/설명은 전부 `BLOG_TYPES` 상수 경유 — 컴포넌트·page에 하드코딩 없음(AC-5).
- Story 1.1 제목/설명/면책 `notice` 문구 그대로 보존(AC-6). `status` 텍스트는 `select`에서 제거하고 `form` placeholder 안내로 대체(§8.6 권장안).
- 카드는 `<button type="button">` — 키보드 Tab/Enter/Space 기본 지원(AC-9). `:focus-visible` 표시 추가.
- `ScreenState`는 전체 유니온으로 선언(Epic 3/4가 분기만 추가), UI 전용이라 `types/index.ts` 미수정(§8.2).
- `src/server/**` import 없음 — 순수 프론트(AC-10).

### File List

- `blog-ai-writer/src/constants/blogTypes.ts` [C]
- `blog-ai-writer/src/components/TypeSelector.tsx` [C]
- `blog-ai-writer/src/components/TypeSelector.module.css` [C]
- `blog-ai-writer/src/app/page.tsx` [M]
- `blog-ai-writer/src/app/page.module.css` [M]

### Review Findings (코드 리뷰 2026-06-20, 스토리 1-1~2-2 일괄)

- [x] [Review][Defer] TypeSelector 카드 테두리 토큰 의미 불일치 [`blog-ai-writer/src/components/TypeSelector.module.css:319,338-340`] — 면책 배너용 `--color-notice-border`를 카드/포커스 테두리에 재사용. 동작 정상이나 토큰 결합으로 유지보수성 저하. 중립 토큰(`--color-border`) 권장. deferred(저우선 품질, 비차단). 상세: `deferred-work.md`.
