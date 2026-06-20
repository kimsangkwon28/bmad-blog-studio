---
story_id: "3.2"
story_key: "3-2-result-view"
title: "결과 화면 (제목3 · 본문 · 태그 · 수정 가이드)"
epic: "Epic 3 — Mock 결과 생성 & 출력"
status: review
baseline_commit: 3ad317b
priority: Must
created: 2026-06-20
author: Claude (자동 사이클 — 생성+구현)
source_prd: ../planning-artifacts/prd/PRD-blog-auto-writing-2026-06-14.md          # v2.1 (FR-5~9 / AC-6.1·9.1)
source_epics: ../planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md  # v2.1 (Story 3.2)
source_architecture: ../planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md  # v2.0 (§2·§3·§15 step 10)
prev_story: ./3-1-mock-generation-service.md
intended_consumer: Codex (구현 에이전트)
---

# Story 3.2 — 결과 화면 (제목3 · 본문 · 태그 · 수정 가이드)

## 1. Story ID
`3.2` (key: `3-2-result-view`)

## 2. Story Title
결과 화면 — `ResultView` 컨테이너 + `TitleList`·`BodyDraft`·`TagList`·`RevisionGuide` (표시 전용)

## 3. User Story
**사용자로서**, 생성 결과를 한 화면에서 제목 후보·본문·태그·수정 가이드로 나눠 보고 싶다.
**그 이유는** 어떤 걸 쓸지 빠르게 고르기 위해서다.

## 4. Context

이 Story는 Story 3.1에서 고정한 **`DraftResult`를 섹션별로 렌더하는 표시 전용 컴포넌트**를 만든다. Mock/실제(Epic 4) 공용 — `DraftResult` 하나만 받아 화면을 그린다. 복사 동작(3.3)·로딩/재생성 연결(3.4)·피드백(3.5)·경고(Epic 5)는 제외.

- **선행 Story (3.1)**: `DraftResult { titles: [string,string,string]; body; tags; revisionGuide }` 타입이 확정됐다. 이번 화면은 이 계약만 의존한다.
- **서버/클라 경계** (Architecture §2): 결과 컴포넌트는 클라이언트 표시용. `src/server/**` import 금지. `DraftResult` 타입만 `@/types`에서 가져온다.
- **연결 미정**: 이번 Story는 컴포넌트만 만든다. `page.tsx` 상태 머신의 `result` 화면 연결은 Story 3.4(라우트 + loading→result). 단, 컴포넌트가 독립적으로 동작·검증되도록 props 계약을 명확히 둔다.
- **표시 책임 경계**: 본문 길이 목표(1,200~1,800자)·키워드 규칙은 **생성 측 책임**(Epic 4 프롬프트). 화면은 받은 `DraftResult`를 구조대로 보여주기만 한다(도입–본문–마무리 구조는 본문 텍스트의 줄바꿈으로 표현).
- **확정 스택** (Architecture §1): Next.js 14.2.5, TS `strict`, CSS Modules, React 내장 상태.

## 5. Scope (이 Story에서 구현할 것)

1. **`components/result/ResultView.tsx`** 신규 — `DraftResult`를 받아 4개 하위 섹션을 조립하는 컨테이너(표시 전용).
2. **`components/result/TitleList.tsx`** 신규 — 제목 후보 3개 목록.
3. **`components/result/BodyDraft.tsx`** 신규 — 본문 초안(줄바꿈 보존 표시).
4. **`components/result/TagList.tsx`** 신규 — 태그 목록(5~10개).
5. **`components/result/RevisionGuide.tsx`** 신규 — 수정 가이드 2~4개(항목형).
6. **각 컴포넌트 CSS Module** — `ResultView.module.css` 등. (하위 4개는 ResultView 모듈 공유 또는 각자 모듈 — 본 Story는 ResultView가 레이아웃, 하위는 자체 모듈로 둔다.)
7. 한글 UTF-8 유지. 게이트 통과.

## 6. Out of Scope (이 Story에서 제외)

- **복사 버튼/동작** — Story 3.3.
- **상태 머신 `result` 화면 연결 / 라우트 / loading / 재생성** — Story 3.4.
- **피드백 위젯** — Story 3.5.
- **경고 배너(과장 표현)** — Epic 5(Story 5.2).
- **결과 화면 면책 강조** — Epic 5(Story 5.3). 전역 배너(layout)는 이미 노출.

## 7. Acceptance Criteria

- **AC-1** 정확히 **3개의 제목 후보**가 목록으로 표시된다(`DraftResult.titles` 튜플). (PRD AC-6.1)
- **AC-2** 본문 초안이 **줄바꿈을 보존**해 도입–본문–마무리 구조가 보이도록 표시된다. (PRD FR-7)
- **AC-3** 키워드/태그가 목록으로 표시된다(5~10개). (PRD FR-8)
- **AC-4** 수정 가이드가 **항목형으로 2~4개** 표시된다. (PRD AC-9.1 / FR-9)
- **AC-5** `ResultView`/하위 컴포넌트는 **표시 전용**이다 — `DraftResult`를 props로 받고 상태·부수효과·생성 호출이 없다. `src/server/**` import 없음. (Architecture §2)
- **AC-6** 각 섹션에 한국어 제목(예: "제목 후보", "본문 초안", "키워드/태그", "수정 가이드")이 보인다.
- **AC-7** `npx tsc --noEmit` 에러 0(`strict`·튜플 인덱싱), `next lint`/`next build` 성공(경고 0).
- **AC-8** 한글 깨짐 없음(UTF-8). 데스크톱 우선, 모바일 폭 세로 스택(NFR-8).
- **AC-9** Story 1.2~3.1 회귀 없음 — 기존 화면/폼/검증/생성기 모듈 그대로.

## 8. Technical Notes

### 8.1 컨테이너 (`components/result/ResultView.tsx`)
- props: `{ result: DraftResult }`.
- `'use client'`(향후 3.3 복사 버튼과 같은 트리). 4개 하위 컴포넌트를 순서대로 렌더(제목 → 본문 → 태그 → 가이드).
- 섹션 래퍼/제목 스타일은 `ResultView.module.css`.

### 8.2 하위 컴포넌트
- `TitleList`: `titles: [string,string,string]`를 `<ol>`/`<ul>`로 렌더(번호형).
- `BodyDraft`: `body: string`. 줄바꿈 보존 — `white-space: pre-wrap` CSS로 처리(CSS 한 줄이 `split('\n').map`보다 단순·안전). 텍스트는 그대로 표시.
- `TagList`: `tags: string[]`를 인라인 칩/목록으로 렌더.
- `RevisionGuide`: `revisionGuide: string[]`를 `<ul>` 항목형으로.
- 모두 `'use client'`, props만 받는 순수 표시 컴포넌트.

### 8.3 CSS
- `ResultView.module.css`: 섹션 간격, 섹션 제목(h2/h3) 스타일. `globals.css` 토큰 재사용(`--color-text`/`--color-muted`).
- 하위: `TitleList.module.css`/`BodyDraft.module.css`/`TagList.module.css`/`RevisionGuide.module.css` — 각 컴포넌트 로컬 스타일(태그 칩, pre-wrap 본문 박스 등).

### 8.4 회귀 방지
- **무수정**: 기존 컴포넌트·상수·`lib/**`·`server/**`·`app/page.tsx`·`globals.css`. 이번엔 신규 result 컴포넌트만 추가.
- `page.tsx` 연결은 다음 Story(3.4) — 이번엔 import/렌더하지 않는다(빌드에 영향 없도록 독립 컴포넌트).

### 8.5 인코딩 (Windows)
- UTF-8(BOM 없음).

## 9. Files to Create / Modify
```
blog-ai-writer/src/components/result/
├─ ResultView.tsx            [C] 결과 컨테이너(표시 전용)
├─ ResultView.module.css     [C]
├─ TitleList.tsx             [C] 제목 후보 3개
├─ TitleList.module.css      [C]
├─ BodyDraft.tsx             [C] 본문(줄바꿈 보존)
├─ BodyDraft.module.css      [C]
├─ TagList.tsx               [C] 태그 5~10
├─ TagList.module.css        [C]
├─ RevisionGuide.tsx         [C] 수정 가이드 2~4
└─ RevisionGuide.module.css  [C]
```

## 10. Implementation Steps
1. `TitleList`/`BodyDraft`/`TagList`/`RevisionGuide` + 각 CSS.
2. `ResultView` + CSS(4개 조립).
3. 게이트: `tsc` → `lint` → `build`.
4. 커밋: `feat(story-3.2): ...`.

## 11. Testing Checklist
- [x] 제목 정확히 3개 목록 — AC-1
- [x] 본문 줄바꿈 보존 — AC-2
- [x] 태그 5~10 목록 — AC-3
- [x] 가이드 2~4 항목형 — AC-4
- [x] 표시 전용, server import 없음 — AC-5
- [x] 섹션 한국어 제목 — AC-6
- [x] `tsc`/`lint`/`build` 통과 — AC-7
- [x] 한글 깨짐 없음, 모바일 스택 — AC-8
- [x] 1.2~3.1 회귀 없음 — AC-9

## 12. Definition of Done
- [x] §7 AC(1~9) 충족.
- [x] 파일 경로가 Architecture §2와 1:1 일치.
- [x] `DraftResult` 계약만 의존(Mock/Claude 공용).
- [x] Out of Scope 미구현(복사/연결/피드백/경고).
- [x] Story 1.2~3.1 회귀 없음.
- [ ] 커밋됨. _(자동 사이클)_

## Dev Agent Record

### Agent Model Used
claude-opus-4-8 (자동 생성+구현 사이클)

### Debug Log References
- `npx tsc --noEmit` → 에러 0
- `npx next lint` → No ESLint warnings or errors
- `npx next build` → Compiled successfully

### Completion Notes List
- Scope 한정: 표시 전용 결과 컴포넌트 5종 + CSS. 복사/연결/피드백/경고 미구현(§6).
- 본문 줄바꿈은 `white-space: pre-wrap`로 처리(단순·안전).
- `page.tsx` 연결은 Story 3.4로 이연 — 이번엔 독립 컴포넌트만.

### File List
- `blog-ai-writer/src/components/result/ResultView.tsx` [C]
- `blog-ai-writer/src/components/result/ResultView.module.css` [C]
- `blog-ai-writer/src/components/result/TitleList.tsx` [C]
- `blog-ai-writer/src/components/result/TitleList.module.css` [C]
- `blog-ai-writer/src/components/result/BodyDraft.tsx` [C]
- `blog-ai-writer/src/components/result/BodyDraft.module.css` [C]
- `blog-ai-writer/src/components/result/TagList.tsx` [C]
- `blog-ai-writer/src/components/result/TagList.module.css` [C]
- `blog-ai-writer/src/components/result/RevisionGuide.tsx` [C]
- `blog-ai-writer/src/components/result/RevisionGuide.module.css` [C]

### Change Log
- 2026-06-20: Story 3.2 구현 — 결과 화면 표시 컴포넌트(ResultView + TitleList/BodyDraft/TagList/RevisionGuide). tsc/lint/build 통과.
