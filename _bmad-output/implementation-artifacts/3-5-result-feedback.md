---
story_id: "3.5"
story_key: "3-5-result-feedback"
title: "결과 피드백 (간단 정성 평가, FR-15)"
epic: "Epic 3 — Mock 결과 생성 & 출력"
status: review
baseline_commit: eae0bcd
priority: Should
created: 2026-06-20
author: Claude (자동 사이클 — 생성+구현)
source_prd: ../planning-artifacts/prd/PRD-blog-auto-writing-2026-06-14.md          # v2.1 (FR-15 / AC-15.1·15.2)
source_epics: ../planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md  # v2.1 (Story 3.5)
source_architecture: ../planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md  # v2.0 (§3·§16·§15 step 13)
prev_story: ./3-4-loading-and-regeneration.md
intended_consumer: Codex (구현 에이전트)
---

# Story 3.5 — 결과 피드백 (간단 정성 평가, FR-15)

## 1. Story ID
`3.5` (key: `3-5-result-feedback`)

## 2. Story Title
결과 피드백 — 3문항 위젯(`FeedbackWidget`) + `feedbackQuestions` 상수 + `recordFeedback`(console/log)

## 3. User Story
**운영자로서**, 결과 화면에서 사용자가 글이 쓸 만한지 간단히 평가하게 하고 싶다.
**그 이유는** 로그인 없이 품질을 직접 검증하기 위해서다.

## 4. Context

Epic 3 마지막. 결과 화면 하단에 **3문항 정성 피드백**을 붙인다. DB·로그인 없이 `console.log`로 기록하되, Post-MVP에서 `/api/feedback`로 교체 가능한 함수 1개 뒤에 둔다(Architecture §16).

- **선행 (3.4)**: `ResultView`가 result 화면에 렌더된다. 위젯은 `ResultView` 하단에 합류한다.
- **타입 (3.1)**: `Feedback { isNatural; isPublishable; willReuse }`(`boolean | number`)가 이미 있다. 본 Story는 **thumbs up/down(boolean)** 최소 구현을 택한다(AC-15.1 — thumbs 또는 1~5점 중 하나).
- **3문항 상수** (Architecture §16): `constants/feedbackQuestions.ts`에 ① 자연스러운가 ② 약간 수정해 올릴 수 있는가 ③ 다시 사용할 의향. `Feedback` 키와 1:1 매핑.
- **기록** (Architecture §16): `lib/recordFeedback.ts` — MVP는 `console.log('[feedback]', ...)`. 추후 연결 지점. 클라이언트에서 직접 호출(생성 흐름과 분리, DB 없음).
- **서버/클라 경계**: 위젯·recordFeedback 모두 클라이언트. `src/server/**` import 없음.
- **확정 스택**: Next.js 14.2.5, TS strict, CSS Modules, React 내장 상태.

## 5. Scope (이 Story에서 구현할 것)

1. **`constants/feedbackQuestions.ts`** 신규 — 3문항 정의(키 = `Feedback` 필드명, 라벨 한국어).
2. **`lib/recordFeedback.ts`** 신규 — `recordFeedback(fb: Feedback): void`(MVP console.log).
3. **`components/result/FeedbackWidget.tsx`** 신규 — thumbs up/down 3문항. 3문항 모두 응답 시(또는 제출 버튼) `recordFeedback` 호출 + "감사합니다" 표시.
4. **`components/result/FeedbackWidget.module.css`** 신규.
5. **`ResultView.tsx` 수정** — 하단에 `<FeedbackWidget />` 추가.
6. 게이트 통과, 한글 UTF-8.

## 6. Out of Scope (이 Story에서 제외)

- **영속 DB 저장 / `/api/feedback` / 집계 대시보드 / 사용자 식별** — Post-MVP. recordFeedback은 console.log.
- **1~5점 스케일** — 최소 구현은 thumbs(AC-15.1 "둘 중 하나"). `Feedback` 타입은 number도 허용하나 본 Story는 boolean.
- **생성/가드레일/경고** — 다른 Epic.

## 7. Acceptance Criteria

- **AC-1** 결과 화면 하단에 **3문항 피드백 UI**가 노출된다: ① 글이 자연스러운가? ② 약간 수정해서 블로그에 올릴 수 있는가? ③ 다시 사용할 의향이 있는가? (PRD FR-15)
- **AC-2** 최소 구현은 **thumbs up/down**(각 문항). (PRD AC-15.1)
- **AC-3** 피드백은 **DB 저장 없이** `recordFeedback`(console.log)로 처리되며, 추후 `/api/feedback`로 교체 가능한 함수 1개 뒤에 있다. 로그인/이메일 식별 없음. (PRD AC-15.2 / Architecture §16)
- **AC-4** 3문항 라벨은 **`constants/feedbackQuestions.ts`** 단일 출처에서 온다 — 위젯에 문구 하드코딩 없음. 키는 `Feedback` 필드와 1:1. (NFR-6)
- **AC-5** 제출(또는 3문항 응답 완료) 후 "감사합니다" 류 확인이 표시되고 중복 제출이 막힌다.
- **AC-6** `FeedbackWidget`/`recordFeedback`은 클라이언트 전용 — `src/server/**` import 없음. 생성 흐름(`/api/generate`)과 분리.
- **AC-7** `npx tsc --noEmit` 에러 0, `next lint`/`next build` 성공(경고 0).
- **AC-8** 한글 깨짐 없음. 키보드 접근(thumbs 버튼 Tab/Enter). Story 1.2~3.4 회귀 없음.

## 8. Technical Notes

### 8.1 상수 (`constants/feedbackQuestions.ts`)
```typescript
import type { Feedback } from "@/types";
export interface FeedbackQuestion {
  key: keyof Feedback;
  label: string;
}
export const FEEDBACK_QUESTIONS: FeedbackQuestion[] = [
  { key: "isNatural",     label: "글이 자연스러운가요?" },
  { key: "isPublishable", label: "약간 수정해서 블로그에 올릴 수 있나요?" },
  { key: "willReuse",     label: "다시 사용할 의향이 있나요?" },
];
```

### 8.2 기록 (`lib/recordFeedback.ts`)
```typescript
import type { Feedback } from "@/types";
export function recordFeedback(fb: Feedback): void {
  // MVP: 콘솔/로그로만. Post-MVP에서 POST /api/feedback 또는 외부 수집으로 교체.
  console.log("[feedback]", JSON.stringify(fb));
}
```

### 8.3 위젯 (`components/result/FeedbackWidget.tsx`)
- `'use client'`. 로컬 상태: 각 문항 응답(`Partial<Record<keyof Feedback, boolean>>`) + `submitted: boolean`.
- 각 문항 thumbs up(👍)/down(👎) 버튼. 선택 시 강조.
- 제출 버튼: 3문항 모두 응답 시 활성 → `recordFeedback({...})` 호출 + `submitted=true`. 제출 후 "소중한 피드백 감사합니다." 표시, 위젯 비활성(중복 방지).

### 8.4 `ResultView` 수정
- 마지막 섹션 뒤에 `<FeedbackWidget />` 추가(별도 props 불필요 — 독립 동작).

### 8.5 회귀 방지
- **무수정**: 다른 result 컴포넌트·폼·라우트·생성기·page(ResultView가 이미 page에 연결됨 — page 수정 불필요)·globals.
- `ResultView`는 섹션 추가만(기존 4섹션 유지).

### 8.6 인코딩 (Windows)
- UTF-8(BOM 없음). 이모지(👍/👎) 사용 — 깨짐 주의(UTF-8 저장).

## 9. Files to Create / Modify
```
blog-ai-writer/src/
├─ components/result/
│  ├─ FeedbackWidget.tsx          [C] 3문항 thumbs 피드백 위젯
│  ├─ FeedbackWidget.module.css   [C]
│  └─ ResultView.tsx              [M] 하단에 FeedbackWidget 추가
├─ constants/
│  └─ feedbackQuestions.ts        [C] 3문항 정의(키=Feedback 필드)
└─ lib/
   └─ recordFeedback.ts           [C] console.log 기록(추후 연결 지점)
```

## 10. Implementation Steps
1. `constants/feedbackQuestions.ts`.
2. `lib/recordFeedback.ts`.
3. `components/result/FeedbackWidget.tsx` + CSS.
4. `components/result/ResultView.tsx` — 위젯 추가.
5. 게이트: `tsc` → `lint` → `build`.
6. 커밋: `feat(story-3.5): ...`.

## 11. Testing Checklist
- [x] 결과 하단 3문항 노출 — AC-1
- [x] thumbs up/down — AC-2
- [x] recordFeedback(console.log), DB/로그인 없음 — AC-3
- [x] 라벨 단일 출처(feedbackQuestions) — AC-4
- [x] 제출 후 감사 + 중복 방지 — AC-5
- [x] 클라 전용, server import 없음 — AC-6
- [x] `tsc`/`lint`/`build` 통과 — AC-7
- [x] 한글/이모지/키보드, 1.2~3.4 회귀 없음 — AC-8

## 12. Definition of Done
- [x] §7 AC(1~8) 충족.
- [x] 3문항 단일 출처 + recordFeedback 교체 지점.
- [x] Out of Scope 미구현(DB/api/식별/1~5점).
- [x] Story 1.2~3.4 회귀 없음.
- [ ] 커밋됨. _(자동 사이클)_

## Dev Agent Record

### Agent Model Used
claude-opus-4-8 (자동 생성+구현 사이클)

### Debug Log References
- `npx tsc --noEmit` → 에러 0
- `npx next lint` → No ESLint warnings or errors
- `npx next build` → Compiled successfully

### Completion Notes List
- Scope 한정: 3문항 상수 + recordFeedback(console.log) + FeedbackWidget(thumbs) + ResultView 합류. DB/api/1~5점 미구현(§6).
- thumbs(boolean) 최소 구현 — `Feedback` 타입의 boolean 분기 사용(number도 허용되나 미사용).
- 생성 흐름과 분리 — 위젯이 클라이언트에서 독립 호출.

### File List
- `blog-ai-writer/src/constants/feedbackQuestions.ts` [C]
- `blog-ai-writer/src/lib/recordFeedback.ts` [C]
- `blog-ai-writer/src/components/result/FeedbackWidget.tsx` [C]
- `blog-ai-writer/src/components/result/FeedbackWidget.module.css` [C]
- `blog-ai-writer/src/components/result/ResultView.tsx` [M] — FeedbackWidget 추가

### Change Log
- 2026-06-20: Story 3.5 구현 — 결과 피드백 3문항 위젯(thumbs) + 단일 출처 문항 상수 + recordFeedback(console.log, 추후 연결). tsc/lint/build 통과.
