---
story_id: "3.4"
story_key: "3-4-loading-and-regeneration"
title: "로딩 상태 & 재생성 (API 라우트 + 상태 머신 연결)"
epic: "Epic 3 — Mock 결과 생성 & 출력"
status: review
baseline_commit: 0bd378d
priority: Should
created: 2026-06-20
author: Claude (자동 사이클 — 생성+구현)
source_prd: ../planning-artifacts/prd/PRD-blog-auto-writing-2026-06-14.md          # v2.1 (FR-5 / AC-5.2·5.3 / Flow B)
source_epics: ../planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md  # v2.1 (Story 3.4)
source_architecture: ../planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md  # v2.0 (§4·§5·§15 step 12)
prev_story: ./3-3-copy-button.md
intended_consumer: Codex (구현 에이전트)
---

# Story 3.4 — 로딩 상태 & 재생성 (API 라우트 + 상태 머신 연결)

## 1. Story ID
`3.4` (key: `3-4-loading-and-regeneration`)

## 2. Story Title
로딩 상태 & 재생성 — `/api/generate` 라우트(mock) + `page.tsx` 상태 머신(loading→result/error) + 재생성/뒤로

## 3. User Story
**사용자로서**, 생성 중임을 알 수 있고, 결과가 약하면 톤·입력을 바꿔 다시 생성하고 싶다.
**그 이유는** 원하는 초안을 얻기 위해서다.

## 4. Context

Epic 3의 흐름을 **끝까지 연결**한다. `/api/generate` 라우트를 만들어 `getGenerator()`(mock)를 호출하고, `page.tsx` 상태 머신이 `loading → result/error`를 처리하도록 한다. 재생성·뒤로(유형 바꾸기)에서 입력이 보존된다.

- **선행**: Story 3.1(mock + `getGenerator` + `DraftInput`/`DraftResult`), 3.2(ResultView), 3.3(복사). 이번엔 이들을 화면 흐름에 합류시킨다.
- **라우트** (Architecture §5): `POST /api/generate`. 처리 순서: `validateInput`(서버 신뢰 경계 재검증) → `getGenerator().generate(input)` → `DraftResult` 반환. 한국어 오류 응답. (preGenerationGuard·postGenerationScan은 Epic 5 — 이번엔 호출 지점 주석만 두고 미구현.)
- **설계 결정 — 응답 형태**: Architecture §5는 `{ result, warnings }`를 그리지만 `warnings`는 Epic 5(`postGenerationScan`) 소관이다. 이번 Story는 가드레일 미구현이므로 **`{ result: DraftResult }`** 만 반환한다. Epic 5에서 `warnings`를 추가하면 클라이언트는 옵셔널로 받게 한다(계약 확장은 비파괴적). 오류는 Architecture §3의 형태에 맞춰 `{ error: { code, message } }`로 반환한다.
- **설계 결정 — `validateInput` 입력 형태**: 라우트는 클라이언트가 보낸 `DraftInput`(확정 값)을 받는다. 기존 `validateInput`은 편집 상태(`FormState`)를 받으므로, 라우트에서는 `DraftInput`을 `FormState` 형태로 매핑해 **동일한 검증 규칙을 재사용**한다(규칙 단일 출처 유지, NFR-6). 새 검증 규칙을 라우트에 하드코딩하지 않는다.
- **설계 결정 — DraftInput 조립(클라이언트)**: `page.tsx`가 편집 상태(`commonInput`/`restaurantInput`/`productInput`)를 검증 통과 후 `DraftInput`으로 조립한다(`tone`은 이 시점 non-null 보장 — 버튼이 valid일 때만 호출). 빈 선택 필드는 그대로 전달(서버가 무시).
- **상태 머신** (Architecture §4): `select | form | loading | result | error`. loading 중 [생성하기] disabled(AC-5.2). result에서 [재생성](입력 유지, loading 재진입)·[유형 바꾸기](select). error에서 [다시 시도](loading 재진입)·입력 보존.
- **확정 스택**: Next.js 14.2.5(App Router Route Handler, Node 런타임), TS strict, CSS Modules.

## 5. Scope (이 Story에서 구현할 것)

1. **`app/api/generate/route.ts`** 신규 — `POST` 핸들러. `validateInput` 재검증 → `getGenerator().generate()` → `{ result }` 200 / 오류 시 `{ error: { code, message } }`(한국어, 코드별 HTTP).
2. **`types/index.ts` 수정** — `GenerateResponse`(result + optional warnings), `ErrorResponse`, `ApiErrorCode` 추가(Architecture §3). (Epic 5가 warnings·BLOCKED_CATEGORY를 채울 수 있도록 코드 유니온 전체 포함.)
3. **`app/page.tsx` 수정** — `handleGenerate`를 실제 구현: `DraftInput` 조립 → `setScreen('loading')` → `fetch('/api/generate')` → 성공 `result`·실패 `error`(입력 보존). `result`/`loading`/`error` 화면 렌더 추가. 재생성/다시 시도/유형 바꾸기 버튼.
4. **로딩 스피너 UI** — `page.module.css`에 스피너 + 상태 스타일(또는 작은 인라인 컴포넌트). loading 중 생성 버튼 비활성(이미 화면 전환으로 분리되지만 중복 호출 방지 플래그 유지).
5. 게이트 통과, 한글 UTF-8.

## 6. Out of Scope (이 Story에서 제외)

- **실제 Claude / claudeGenerator / config / SDK** — Epic 4. 라우트는 `getGenerator()`(현재 mock)만 호출.
- **가드레일(preGenerationGuard/postGenerationScan)·warnings 생성·BLOCKED_CATEGORY 차단 동작** — Epic 5. 라우트에 호출 지점 주석만.
- **타임아웃/`withTimeout`/`mapGeneratorError` 세분화** — Epic 4(Story 4.4). 이번엔 일반 try/catch → `UPSTREAM_FAILED`.
- **피드백 위젯** — Story 3.5.
- **결과 이력 저장(DB)** — 영구 제외.

## 7. Acceptance Criteria

- **AC-1** [생성하기] 클릭 시 화면이 **loading**으로 바뀌고 로딩 표시가 뜬다. (PRD AC-5.2 / Flow B)
- **AC-2** 생성 중 **중복 호출이 막힌다** — loading 화면 전환 + 진행 중 플래그로 재호출 차단. (PRD AC-5.2)
- **AC-3** 성공 시 화면이 **result**로 바뀌고 `ResultView`에 `DraftResult`가 채워진다(제목3·본문·태그·가이드·복사). (PRD FR-5)
- **AC-4** 실패 시 화면이 **error**로 바뀌고 한국어 오류 + [다시 시도]가 보인다. **입력값은 보존**된다. (PRD AC-5.3 / NFR-5)
- **AC-5** result에서 **[재생성]** 이 새 결과로 기존 결과를 대체한다(loading 재진입). **재생성 시 입력값 유지**. (Epic 3.4 AC)
- **AC-6** result/error에서 **[유형 바꾸기]/[입력 수정]** 으로 폼·선택 화면에 돌아가도 입력이 보존된다. (PRD AC-3.3)
- **AC-7** `/api/generate`가 서버에서 `validateInput`을 **재수행**한다(신뢰 경계). 누락 시 `INVALID_INPUT` 400(한국어). (Architecture §5)
- **AC-8** 라우트는 `getGenerator()`를 통해서만 생성기에 접근한다 — 클라이언트가 `server/**`를 직접 import하지 않는다. API Key/생성 로직이 클라 번들에 없다. (Architecture §2)
- **AC-9** `npx tsc --noEmit` 에러 0, `next lint`/`next build` 성공(경고 0).
- **AC-10** 한글 깨짐 없음. 키보드 접근. Story 1.2~3.3 회귀 없음(폼·검증·복사·표시).

## 8. Technical Notes

### 8.1 타입 (`types/index.ts`) 추가
```typescript
export interface GenerateResponse {
  result: DraftResult;
  warnings?: Warning[]; // Epic 5에서 채움(이번엔 미포함 → optional)
}
export interface ErrorResponse {
  error: { code: ApiErrorCode; message: string }; // message 한국어
}
export type ApiErrorCode =
  | "INVALID_INPUT" | "BLOCKED_CATEGORY" | "MISSING_API_KEY"
  | "UPSTREAM_FAILED" | "PARSE_FAILED" | "TIMEOUT";
```
- `Warning`은 Epic 5 소관이나 `GenerateResponse`가 참조하므로 **최소 타입**을 함께 추가하거나 optional로 둔다. → 본 Story는 `Warning` 타입(Architecture §3)을 함께 추가하되 생성/스캔 로직은 만들지 않는다(타입만, 미사용 export 허용).

### 8.2 라우트 (`app/api/generate/route.ts`)
```typescript
import { NextResponse } from "next/server";
import type { DraftInput, ErrorResponse, GenerateResponse } from "@/types";
import { validateInput } from "@/lib/validateInput";
import { getGenerator } from "@/server/generator";

export async function POST(req: Request) {
  let input: DraftInput;
  try { input = (await req.json()) as DraftInput; }
  catch { return err("INVALID_INPUT", "요청 형식이 올바르지 않습니다.", 400); }

  // 신뢰 경계: 편집 상태 검증 규칙을 재사용(DraftInput → FormState 매핑).
  const { valid, missing } = validateInput({
    blogType: input.blogType ?? null,
    common: { keywords: input.keywords ?? [], tone: input.tone ?? null, emphasis: input.emphasis ?? "" },
    restaurant: input.restaurant ?? EMPTY_RESTAURANT,
    product: input.product ?? EMPTY_PRODUCT,
  });
  if (!valid) return err("INVALID_INPUT", `필수 항목이 누락되었습니다: ${missing.join(", ")}`, 400);

  // Epic 5: const blocked = preGenerationGuard(input); if (blocked) return err("BLOCKED_CATEGORY", ...);

  try {
    const result = await getGenerator().generate(input);
    // Epic 5: const warnings = postGenerationScan(result);
    const body: GenerateResponse = { result };
    return NextResponse.json(body);
  } catch {
    return err("UPSTREAM_FAILED", "생성 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.", 502);
  }
}
```
- `err()`는 `ErrorResponse` + 상태코드를 만드는 헬퍼. `EMPTY_RESTAURANT/PRODUCT`는 라우트 로컬 상수(빈 문자열 객체).
- Node 런타임(기본). SDK 미사용이라 추가 설정 불필요.

### 8.3 컨테이너 (`app/page.tsx`)
- `result: DraftResult | null`, `errorMessage: string | null`, `isLoading: boolean` 상태 추가.
- `handleGenerate` (재생성도 동일 호출):
```typescript
const handleGenerate = async () => {
  if (isLoading || !valid || blogType === null || commonInput.tone === null) return;
  const input: DraftInput = {
    blogType,
    keywords: commonInput.keywords,
    tone: commonInput.tone,
    emphasis: commonInput.emphasis || undefined,
    ...(blogType === "restaurant" ? { restaurant: restaurantInput } : { product: productInput }),
  };
  setIsLoading(true); setErrorMessage(null); setScreen("loading");
  try {
    const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
    if (!res.ok) { const e = await res.json().catch(() => null); throw new Error(e?.error?.message ?? "생성에 실패했습니다."); }
    const data = await res.json(); setResult(data.result); setScreen("result");
  } catch (e) {
    setErrorMessage(e instanceof Error ? e.message : "생성에 실패했습니다."); setScreen("error");
  } finally { setIsLoading(false); }
};
```
- 화면 렌더: `loading`(스피너 + "초안을 생성하고 있어요..."), `result`(ResultView + [재생성] + [유형 바꾸기]), `error`(메시지 + [다시 시도] + [입력 수정]).
- 재생성 = `handleGenerate` 재호출(입력 그대로). [입력 수정] = `setScreen("form")`(입력 보존). [유형 바꾸기] = `setScreen("select")`.

### 8.4 로딩 UI / CSS
- `page.module.css`에 `.spinner`(CSS 애니메이션) + `.loading`/`.resultActions`/`.errorBox` 스타일.

### 8.5 회귀 방지
- **무수정**: result 컴포넌트(3.2/3.3)·폼·`validateInput`·`mockGenerator`·`getGenerator`·globals.
- `page.tsx` 기존 상태/분기/유형 바꾸기/보존 유지 — 추가만.

### 8.6 인코딩 (Windows)
- UTF-8(BOM 없음).

## 9. Files to Create / Modify
```
blog-ai-writer/src/
├─ app/
│  ├─ api/generate/route.ts   [C] POST 라우트(validateInput 재검증 → getGenerator → result)
│  ├─ page.tsx                [M] handleGenerate 실제 구현 + loading/result/error 렌더 + 재생성
│  └─ page.module.css         [M] 스피너/로딩/결과 액션/오류 스타일
└─ types/
   └─ index.ts                [M] GenerateResponse / ErrorResponse / ApiErrorCode / Warning 추가
```

## 10. Implementation Steps
1. `types/index.ts` — 응답/오류/코드/Warning 타입.
2. `app/api/generate/route.ts` — POST 핸들러.
3. `app/page.tsx` — handleGenerate + loading/result/error 렌더 + 재생성/뒤로.
4. `app/page.module.css` — 스피너/스타일.
5. 게이트: `tsc` → `lint` → `build`.
6. 커밋: `feat(story-3.4): ...`.

## 11. Testing Checklist
- [x] [생성하기] → loading 표시 — AC-1
- [x] loading 중 중복 호출 차단 — AC-2
- [x] 성공 → result에 DraftResult — AC-3
- [x] 실패 → error + 한국어 + 입력 보존 — AC-4
- [x] [재생성] 새 결과 대체, 입력 유지 — AC-5
- [x] result/error → 폼/선택 복귀 시 입력 보존 — AC-6
- [x] 서버 validateInput 재수행, 누락 시 400 — AC-7
- [x] getGenerator 경유, 클라 server import 없음 — AC-8
- [x] `tsc`/`lint`/`build` 통과 — AC-9
- [x] 한글/키보드, 1.2~3.3 회귀 없음 — AC-10

## 12. Definition of Done
- [x] §7 AC(1~10) 충족.
- [x] 라우트가 검증 단일 출처(`validateInput`) 재사용.
- [x] 응답은 `{ result }`(warnings는 Epic 5 비파괴 확장).
- [x] Out of Scope 미구현(Claude/가드레일/타임아웃 세분화/피드백).
- [x] Story 1.2~3.3 회귀 없음.
- [ ] 커밋됨. _(자동 사이클)_

## Dev Agent Record

### Agent Model Used
claude-opus-4-8 (자동 생성+구현 사이클)

### Debug Log References
- `npx tsc --noEmit` → 에러 0
- `npx next lint` → No ESLint warnings or errors
- `npx next build` → Compiled successfully (route /api/generate 등록 확인)

### Completion Notes List
- Scope 한정: `/api/generate`(mock 경유) + 상태 머신 loading/result/error + 재생성/뒤로. Claude/가드레일/타임아웃 세분화/피드백 미구현(§6).
- 라우트는 `validateInput`을 `DraftInput→FormState` 매핑으로 재사용(규칙 단일 출처).
- 응답은 `{ result }`만 — `warnings`는 Epic 5 비파괴 확장(클라 optional 처리).
- 입력 보존: 재생성·error·뒤로 모두 편집 상태를 초기화하지 않음.

### File List
- `blog-ai-writer/src/types/index.ts` [M] — GenerateResponse/ErrorResponse/ApiErrorCode/Warning 추가
- `blog-ai-writer/src/app/api/generate/route.ts` [C]
- `blog-ai-writer/src/app/page.tsx` [M] — handleGenerate + loading/result/error 렌더 + 재생성
- `blog-ai-writer/src/app/page.module.css` [M] — 스피너/로딩/결과 액션/오류 스타일

### Change Log
- 2026-06-20: Story 3.4 구현 — /api/generate(mock) + 상태 머신 연결(loading→result/error) + 재생성/입력 보존. tsc/lint/build 통과.
