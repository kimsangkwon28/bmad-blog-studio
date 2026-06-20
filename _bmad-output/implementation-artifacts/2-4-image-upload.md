---
story_id: "2.4"
story_key: "2-4-image-upload"
title: "사진 업로드 & 썸네일"
epic: "Epic 2 — 입력 폼 (맛집/카페 · 제품 구분)"
status: review
baseline_commit: bbc85ad
priority: Should
created: 2026-06-20
author: Claude (자동 사이클 — 생성+구현)
source_prd: ../planning-artifacts/prd/PRD-blog-auto-writing-2026-06-14.md          # v2.1 (FR-2)
source_epics: ../planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md  # v2.1 (Story 2.4)
source_architecture: ../planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md  # v2.0 (§4·§9)
prev_story: ./2-3-product-input-form.md
intended_consumer: Codex (구현 에이전트)
---

# Story 2.4 — 사진 업로드 & 썸네일

## 1. Story ID
`2.4` (key: `2-4-image-upload`)

## 2. Story Title
사진 업로드 & 썸네일 (다중 업로드·썸네일·삭제·순서 변경, 외부 미전송)

## 3. User Story
**사용자로서**, 후기에 쓸 사진을 올려 **썸네일로 확인**하고 싶다.
**그 이유는** 어떤 사진을 어디에 배치할지 가늠하기 위해서다.

## 4. Context

이 Story는 **Epic 2의 네 번째**(Should)로, `form` 화면에 사진 업로드/미리보기 UI를 추가한다. **사진은 AI 비전에 쓰지 않으며 외부(Claude 포함)로 전송되지 않는다**(NFR-3, Q2 비전 미사용 확정) — 순수 클라이언트 메모리 미리보기 보조 도구다.

- **선행 Story (2.1~2.3)**: `page.tsx`(컨테이너)가 `commonInput`/`restaurantInput`/`productInput`을 보관하고 유형별 폼을 분기 렌더. 사진도 같은 컨테이너 보관 패턴(`images: File[]`)을 따른다(Architecture §4 보관 상태 목록에 `images(File[] — 미리보기용, 전송 안 함)` 명시).
- **확정 제약** (Architecture §9 / PRD FR-2): 최대 **5장** / 장당 **5MB** / 전체 합계 **20MB** / 형식 **jpg·jpeg·png·webp**. 초과 시 업로드 거부 + 한국어 안내(AC-2.3). 제약값은 `lib/imageConstraints.ts` 상수로 분리(NFR-6).
- **미리보기 메커니즘** (Architecture §9): `URL.createObjectURL(file)`로 썸네일 렌더, 언마운트 시 `revokeObjectURL`로 정리(메모리 누수 방지). File 객체는 컨테이너에 유지되므로 유형 전환(form↔select) 왕복 후 재마운트 시 URL을 재생성한다.
- **순서 변경 방식 — 설계 결정**: 드래그앤드롭은 외부 라이브러리(react-dnd 등)나 상당한 커스텀 코드를 요구해 "라이브러리 미도입"(Architecture §1) 원칙과 충돌한다. MVP는 **위/아래 이동 버튼**으로 구현 — 키보드 접근 가능, 의존성 0, 기존 패턴(버튼/CSS Modules)과 일관. (드래그앤드롭은 Post-MVP 개선 후보.)
- **MVP 경계**: 업로드/썸네일/삭제/순서변경 + 제약 검증 + 한국어 안내까지. 비전 분석·사진 기반 본문 단정은 제외.

## 5. Scope (이 Story에서 구현할 것)

1. **`lib/imageConstraints.ts`** 신규 — `IMAGE_CONSTRAINTS` 상수(maxCount 5 / maxBytesPerFile 5MB / maxBytesTotal 20MB / acceptedTypes jpg·jpeg·png·webp) + `accept` 문자열. (Architecture §9)
2. **`components/forms/ImageUploader.tsx`** 신규 — 제어 컴포넌트(`value: File[]` + `onChange`). 파일 선택(다중), 제약 검증(거부 + 한국어 오류), 썸네일 렌더(Object URL), 개별 삭제, 위/아래 순서 변경.
3. **`components/forms/ImageUploader.module.css`** 신규 — 썸네일 그리드/카드 스타일(CSS Modules).
4. **`app/page.tsx` 수정** — 컨테이너에 `images: File[]` 상태 추가. `form` 화면에서 유형별 폼 아래(공통으로 두 유형 모두)에 `<ImageUploader>` 렌더. "유형 바꾸기" 시 `images` 보존(초기화 금지).
5. 한글 UTF-8 유지. `npx tsc --noEmit` / `build` / `lint` 게이트 통과.

## 6. Out of Scope (이 Story에서 제외)

- **AI 비전 분석 / 사진 내용 기반 본문 단정** — MVP 영구 제외(NFR-3).
- **사진을 `/api/generate` payload에 포함** — 금지(AC-2.4). 서버는 사진 존재를 모른다.
- **드래그앤드롭 순서 변경** — Post-MVP(§4 설계 결정).
- **이미지 편집/크롭/회전** — 범위 밖.
- **"생성하기" 버튼·검증 통합** — Story 2.5.
- **생성/결과** — Epic 3/4.

## 7. Acceptance Criteria

- **AC-1** `form` 화면에서 사진을 **다중 업로드**할 수 있고, 업로드된 사진이 **썸네일로 렌더**된다. (PRD FR-2)
- **AC-2** 각 썸네일을 **개별 삭제**할 수 있고, **순서 변경**(위/아래 이동)이 가능하다. (PRD FR-2)
- **AC-3** 허용 형식은 **jpg/jpeg/png/webp**뿐이며, 그 외 형식은 거부되고 한국어 안내가 표시된다. (PRD AC-2.3 / Architecture §9)
- **AC-4** 제약 초과 시 업로드가 거부되고 한국어로 사유가 안내된다 — **최대 5장 / 장당 5MB / 전체 합계 20MB**. (PRD AC-2.3)
- **AC-5** 제약값은 **`lib/imageConstraints.ts` 상수**에서 온다 — `ImageUploader.tsx`에 매직 넘버/형식 하드코딩이 없다. (NFR-6)
- **AC-6** 사진은 **클라이언트 메모리에만** 존재하며 외부로 전송되지 않는다 — 네트워크 요청(`fetch`/`/api`) 없음, Object URL 미리보기만. (PRD AC-2.4 / NFR-3)
- **AC-7** `ImageUploader`는 **제어 컴포넌트**다(값 props + 변경 콜백). Object URL은 언마운트/목록 변경 시 `revokeObjectURL`로 정리한다(메모리 누수 방지). `src/server/**` import 없음.
- **AC-8** 사진은 컨테이너(`page.tsx`)의 **`images` 상태**에 저장되어 "유형 바꾸기" 왕복 후에도 유지된다. 공통/맛집/제품 입력도 함께 보존(회귀 없음). Story 2.1~2.3 회귀 없음.
- **AC-9** `npx tsc --noEmit` 에러 0, `npm run build`/`npm run lint` 성공(경고 0).
- **AC-10** 한글 깨짐 없음. 키보드 접근성(파일 선택 버튼·삭제·이동 버튼 Tab 포커스·실행 가능). 데스크톱 우선, 모바일 폭에서 썸네일이 자연스럽게 줄바꿈된다(NFR-8).

## 8. Technical Notes

### 8.1 제약 상수 (`lib/imageConstraints.ts`)
```typescript
// lib/imageConstraints.ts — 사진 제약 상수(FR-2 확정). ImageUploader가 참조(NFR-6).
export const IMAGE_CONSTRAINTS = {
  maxCount: 5,
  maxBytesPerFile: 5 * 1024 * 1024,   // 장당 5MB
  maxBytesTotal: 20 * 1024 * 1024,    // 전체 20MB
  acceptedTypes: ["image/jpeg", "image/png", "image/webp"], // jpg/jpeg/png/webp
} as const;

// <input accept="..."> 용 문자열
export const IMAGE_ACCEPT = IMAGE_CONSTRAINTS.acceptedTypes.join(",");
```
- jpg와 jpeg는 둘 다 MIME `image/jpeg` → `acceptedTypes`로 커버됨.

### 8.2 컴포넌트 (`components/forms/ImageUploader.tsx`) — 제어 컴포넌트
- props: `{ value: File[]; onChange: (next: File[]) => void }`.
- `'use client'`. `<input type="file" multiple accept={IMAGE_ACCEPT}>` (실제 input은 숨기고 라벨/버튼으로 트리거 가능, 또는 직접 노출).
- **검증 로직**(순수 함수로 분리 권장 — 2.5에서 재사용 가능):
  - 선택된 파일들을 기존 `value`에 더했을 때: 형식 ∈ acceptedTypes, 장당 ≤ maxBytesPerFile, 총 개수 ≤ maxCount, 합계 바이트 ≤ maxBytesTotal.
  - 위반 시 해당 파일은 추가하지 않고 한국어 오류 메시지를 상태로 표시. 통과분만 추가.
- **썸네일 미리보기(Object URL)**:
```typescript
const [urls, setUrls] = useState<string[]>([]);
useEffect(() => {
  const next = value.map((f) => URL.createObjectURL(f));
  setUrls(next);
  return () => next.forEach((u) => URL.revokeObjectURL(u));
}, [value]);
```
- **삭제**: `onChange(value.filter((_, i) => i !== idx))`.
- **순서 변경**: 위/아래 버튼 → 인접 인덱스 swap 후 `onChange`. 첫 항목 위 버튼·마지막 항목 아래 버튼은 disabled.
- 같은 파일 재선택을 허용하려면 input의 `value`를 매 선택 후 비운다(`e.target.value = ""`).
- `console.log`·`fetch`·`src/server/**` import 없음(AC-6).

### 8.3 컨테이너 (`app/page.tsx`)
- `import type { ... }` 그대로 + `ImageUploader` import.
- 상태 추가: `const [images, setImages] = useState<File[]>([]);`
- `form` 렌더에서 유형별 폼 **아래**, "유형 바꾸기" 버튼 **위**에 두 유형 공통으로:
```tsx
{blogType === "product" && ( <ProductForm ... /> )}
<ImageUploader value={images} onChange={setImages} />
```
- "유형 바꾸기"는 `setScreen("select")`만 — `images` 초기화 금지. 상태 개수 6개(screen/blogType/commonInput/restaurantInput/productInput/images).

### 8.4 CSS (`components/forms/ImageUploader.module.css`)
- 썸네일 그리드(flex-wrap), 카드(고정 폭 썸네일 + 삭제/이동 버튼), 오류 텍스트 `#c0392b`. 모바일 폭 줄바꿈. `globals.css` 토큰 재사용.

### 8.5 회귀 방지
- **무수정**: `layout.tsx`/`DisclaimerBanner*`/`TypeSelector*`/`CommonFields*`/`RestaurantForm*`/`ProductForm*`/`globals.css`/기존 상수. `src/server/**`/`app/api/**`.
- `page.tsx`의 기존 상태·분기·제목/설명/유형 바꾸기 보존.

### 8.6 인코딩 (Windows)
- UTF-8(BOM 없음). 한글 깨짐 회귀 주의.

## 9. Files to Create / Modify
```
blog-ai-writer/src/
├─ app/
│  └─ page.tsx                          [M] images 상태 + ImageUploader 렌더(두 유형 공통)
├─ components/
│  └─ forms/
│     ├─ ImageUploader.tsx              [C] 사진 업로드/썸네일/삭제/순서변경(제어, 외부 미전송)
│     └─ ImageUploader.module.css       [C] 썸네일 그리드 스타일
└─ lib/
   └─ imageConstraints.ts               [C] IMAGE_CONSTRAINTS + IMAGE_ACCEPT
```

## 10. Implementation Steps
1. `lib/imageConstraints.ts` — 제약 상수 + accept 문자열.
2. `components/forms/ImageUploader.tsx` — 제어 컴포넌트, 검증/썸네일/삭제/순서변경.
3. `components/forms/ImageUploader.module.css` — 썸네일 그리드.
4. `app/page.tsx` — `images` 상태 + `ImageUploader` 렌더.
5. 검증: `tsc --noEmit` → `build` → `lint` → 수동 스모크.
6. 커밋: `feat(story-2.4): ...`.

## 11. Testing Checklist
- [x] 다중 업로드 + 썸네일 렌더 — AC-1
- [x] 개별 삭제 + 위/아래 순서 변경 — AC-2
- [x] jpg/jpeg/png/webp만 허용, 그 외 거부+안내 — AC-3
- [x] 5장/5MB/20MB 초과 거부+한국어 안내 — AC-4
- [x] 제약값이 `imageConstraints.ts`에서 옴 — AC-5
- [x] 네트워크 전송 없음(Object URL 미리보기만) — AC-6
- [x] 제어 컴포넌트, Object URL revoke 정리, `src/server/**` import 없음 — AC-7
- [x] "유형 바꾸기" 왕복 후 사진+입력 보존, 2.1~2.3 회귀 없음 — AC-8
- [x] `tsc`/`build`/`lint` 통과(경고 0) — AC-9
- [x] 한글 깨짐 없음, 키보드 접근, 모바일 썸네일 줄바꿈 — AC-10

## 12. Definition of Done
- [x] §7 AC(1~10) 전부 충족.
- [x] §11 Testing Checklist 통과.
- [x] 파일 경로·이름이 Architecture §2/§9와 1:1 일치(`lib/imageConstraints.ts`, `components/forms/ImageUploader.tsx`).
- [x] 제약값은 `IMAGE_CONSTRAINTS` 단일 출처. 사진 외부 미전송(AC-2.4/NFR-3).
- [x] 사진이 컨테이너 상태(`images`)에 보관·보존.
- [x] 스택 일치(라이브러리 미도입 — 순서변경은 버튼). Out of Scope 미구현(비전/전송/드래그앤드롭/생성).
- [x] Story 2.1~2.3 회귀 없음.
- [ ] 변경이 작업 브랜치에 커밋됨. _(자동 사이클에서 커밋)_

## Dev Agent Record

### Agent Model Used
claude-opus-4-8 (자동 생성+구현 사이클)

### Debug Log References
- `npx tsc --noEmit` → 에러 0 (AC-9)
- `npm run lint` → No ESLint warnings or errors (AC-9)
- `npm run build` → Compiled successfully (AC-9)

### Completion Notes List
- Scope(§5) 한정 구현: `imageConstraints.ts` 상수 + `ImageUploader`(제어, 썸네일/삭제/순서변경/제약 검증) + `page.tsx` `images` 상태·렌더. 비전/전송/드래그앤드롭/생성 미구현(§6 준수).
- 순서 변경은 위/아래 버튼(라이브러리 미도입 원칙 — §4 설계 결정). Object URL은 `useEffect` cleanup으로 revoke.
- 사진은 외부 미전송 — 컴포넌트에 `fetch`/`/api` 호출 없음(AC-6).

### File List
- `blog-ai-writer/src/lib/imageConstraints.ts` [C]
- `blog-ai-writer/src/components/forms/ImageUploader.tsx` [C]
- `blog-ai-writer/src/components/forms/ImageUploader.module.css` [C]
- `blog-ai-writer/src/app/page.tsx` [M] — `images` 상태 + `ImageUploader` 렌더

### Change Log
- 2026-06-20: Story 2.4 구현 — 사진 업로드/썸네일/삭제/순서변경 + 제약 검증(5장/5MB/20MB/형식), 외부 미전송. tsc/lint/build 게이트 통과.
