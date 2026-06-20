---
story_id: "3.3"
story_key: "3-3-copy-button"
title: "복사 버튼 (본문 · 제목 · 태그)"
epic: "Epic 3 — Mock 결과 생성 & 출력"
status: review
baseline_commit: 377dbd7
priority: Must
created: 2026-06-20
author: Claude (자동 사이클 — 생성+구현)
source_prd: ../planning-artifacts/prd/PRD-blog-auto-writing-2026-06-14.md          # v2.1 (FR-10 / AC-10.1~10.3)
source_epics: ../planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md  # v2.1 (Story 3.3)
source_architecture: ../planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md  # v2.0 (§2·§11·§15 step 11)
prev_story: ./3-2-result-view.md
intended_consumer: Codex (구현 에이전트)
---

# Story 3.3 — 복사 버튼 (본문 · 제목 · 태그)

## 1. Story ID
`3.3` (key: `3-3-copy-button`)

## 2. Story Title
복사 버튼 — Clipboard API로 본문/제목/태그 평문 복사 + "복사됨" 피드백

## 3. User Story
**사용자로서**, 본문·제목·태그를 클릭 한 번으로 복사해 네이버 에디터에 붙여넣고 싶다.
**그 이유는** 손으로 옮기는 수고를 없애기 위해서다.

## 4. Context

Story 3.2의 결과 섹션에 **복사 동작**을 더한다. 재사용 가능한 `CopyButton` 한 개를 만들어 본문/제목/태그 섹션에 배치한다. 네이버에서 깨지지 않도록 **줄바꿈 보존 평문**으로 복사한다.

- **선행 Story (3.2)**: `ResultView`가 `TitleList`/`BodyDraft`/`TagList`/`RevisionGuide`를 렌더한다. 이번엔 각 섹션에 복사 버튼을 끼운다.
- **Clipboard API** (Architecture §11): `navigator.clipboard.writeText(text)`. 실패(권한·미지원) 시 한국어 폴백 안내. 성공 시 "복사됨" 일시 피드백(2초 후 원복).
- **평문 규칙** (PRD AC-10.3): 본문은 줄바꿈(`\n`) 보존. 제목 일괄 = 줄바꿈 구분. 태그 일괄 = 공백 구분(네이버 태그 입력에 자연스러움).
- **개별/일괄** (AC-10.2): 제목은 각 제목 옆 개별 복사 + 제목 3개 일괄 복사. 태그는 전체 일괄 복사. 본문은 전체 복사.
- **서버/클라 경계**: 클라이언트 전용(`'use client'`). `src/server/**` import 없음.
- **확정 스택**: Next.js 14.2.5, TS strict, CSS Modules, React 내장 상태.

## 5. Scope (이 Story에서 구현할 것)

1. **`components/result/CopyButton.tsx`** 신규 — `text: string` + `label?` props. 클릭 시 `navigator.clipboard.writeText` → "복사됨" 피드백(2초). 실패 시 폴백 안내.
2. **`components/result/CopyButton.module.css`** 신규.
3. **`BodyDraft.tsx` 수정** — 본문 전체 복사 버튼 배치(AC-10.1).
4. **`TagList.tsx` 수정** — 태그 일괄 복사 버튼(공백 구분 평문).
5. **`TitleList.tsx` 수정** — 제목 개별 복사 + 3개 일괄 복사(줄바꿈 구분).
6. 게이트 통과, 한글 UTF-8.

## 6. Out of Scope (이 Story에서 제외)

- **상태 머신 연결 / 라우트 / loading / 재생성** — Story 3.4.
- **피드백 위젯** — Story 3.5.
- **자동 네이버 발행** — N-2(영구 제외).
- **수정 가이드 복사** — 범위 밖(가이드는 참고용, 복사 대상 아님).

## 7. Acceptance Criteria

- **AC-1** 본문 전체 복사 버튼이 클립보드에 **본문 전체(줄바꿈 보존 평문)** 를 복사한다. (PRD AC-10.1)
- **AC-2** 제목·태그를 **개별 또는 일괄** 복사할 수 있다 — 제목 개별 + 제목 3개 일괄, 태그 일괄. (PRD AC-10.2)
- **AC-3** 복사 결과는 네이버에서 깨지지 않는 **평문/단순 서식**이다(본문 `\n` 보존, 태그 공백 구분, HTML/마크업 없음). (PRD AC-10.3)
- **AC-4** 복사 성공 시 **"복사됨"** 피드백이 잠시 표시된다(2초 후 원복). (Epic 3.3 AC)
- **AC-5** 복사 실패(권한 거부/미지원) 시 한국어 폴백 안내가 표시된다. (Architecture §11)
- **AC-6** `CopyButton`은 재사용 컴포넌트다(`text` props 기반). `src/server/**` import 없음.
- **AC-7** `npx tsc --noEmit` 에러 0, `next lint`/`next build` 성공(경고 0).
- **AC-8** 한글 깨짐 없음. 키보드 접근(버튼 Tab 포커스·Enter 실행).
- **AC-9** Story 3.2 표시 회귀 없음 — 제목3/본문/태그/가이드가 그대로 보인다.

## 8. Technical Notes

### 8.1 `CopyButton.tsx`
- props: `{ text: string; label?: string }`(기본 라벨 "복사").
- 로컬 상태 `copied: boolean`. 클릭 핸들러는 `async`:
```typescript
try {
  await navigator.clipboard.writeText(text);
  setCopied(true);
  setTimeout(() => setCopied(false), 2000);
} catch {
  setError(true); // "복사에 실패했습니다. 텍스트를 직접 선택해 복사하세요."
}
```
- 버튼 라벨: `copied ? "복사됨" : label`. `aria-live` 영역으로 상태 안내.

### 8.2 섹션 배치
- `BodyDraft`: 본문 박스 위/아래에 `<CopyButton text={body} label="본문 복사" />`.
- `TagList`: `<CopyButton text={tags.join(" ")} label="태그 복사" />`.
- `TitleList`: 각 제목 항목에 `<CopyButton text={title} label="복사" />` + 상단에 `<CopyButton text={titles.join("\n")} label="제목 전체 복사" />`.

### 8.3 평문 규칙
- 본문: 원문 그대로(`\n` 포함). 태그: 공백 구분. 제목 일괄: 줄바꿈 구분. 어떤 경우도 HTML/마크다운을 넣지 않는다.

### 8.4 회귀 방지
- **무수정**: `ResultView`·`RevisionGuide`·기존 폼/상수/server/lib/page/globals.
- 3.2 컴포넌트에 복사 버튼 추가 시 표시 구조(목록/박스)는 유지.

### 8.5 인코딩 (Windows)
- UTF-8(BOM 없음).

## 9. Files to Create / Modify
```
blog-ai-writer/src/components/result/
├─ CopyButton.tsx          [C] 재사용 복사 버튼(Clipboard API + 복사됨 피드백)
├─ CopyButton.module.css   [C]
├─ BodyDraft.tsx           [M] 본문 복사 버튼
├─ TagList.tsx             [M] 태그 일괄 복사
└─ TitleList.tsx           [M] 제목 개별 + 일괄 복사
```

## 10. Implementation Steps
1. `CopyButton.tsx` + CSS.
2. `BodyDraft`/`TagList`/`TitleList`에 복사 버튼 배치.
3. 게이트: `tsc` → `lint` → `build`.
4. 커밋: `feat(story-3.3): ...`.

## 11. Testing Checklist
- [x] 본문 전체 줄바꿈 보존 복사 — AC-1
- [x] 제목 개별+일괄, 태그 일괄 — AC-2
- [x] 평문(태그 공백, 제목 줄바꿈, HTML 없음) — AC-3
- [x] "복사됨" 피드백 2초 — AC-4
- [x] 실패 시 한국어 폴백 — AC-5
- [x] 재사용 컴포넌트, server import 없음 — AC-6
- [x] `tsc`/`lint`/`build` 통과 — AC-7
- [x] 한글/키보드 — AC-8
- [x] 3.2 표시 회귀 없음 — AC-9

## 12. Definition of Done
- [x] §7 AC(1~9) 충족.
- [x] `CopyButton` 재사용. Clipboard API + 폴백.
- [x] Out of Scope 미구현(연결/피드백/발행).
- [x] Story 3.2 회귀 없음.
- [ ] 커밋됨. _(자동 사이클)_

## Dev Agent Record

### Agent Model Used
claude-opus-4-8 (자동 생성+구현 사이클)

### Debug Log References
- `npx tsc --noEmit` → 에러 0
- `npx next lint` → No ESLint warnings or errors
- `npx next build` → Compiled successfully

### Completion Notes List
- Scope 한정: `CopyButton` + 본문/제목/태그 섹션 배치. 연결/피드백 미구현(§6).
- 평문 규칙: 본문 `\n` 보존, 태그 공백 구분, 제목 일괄 줄바꿈 구분, HTML 없음.
- Clipboard 실패 시 한국어 폴백 안내(권한/미지원 대비).

### File List
- `blog-ai-writer/src/components/result/CopyButton.tsx` [C]
- `blog-ai-writer/src/components/result/CopyButton.module.css` [C]
- `blog-ai-writer/src/components/result/BodyDraft.tsx` [M] — 본문 복사 버튼
- `blog-ai-writer/src/components/result/TagList.tsx` [M] — 태그 일괄 복사
- `blog-ai-writer/src/components/result/TitleList.tsx` [M] — 제목 개별+일괄 복사

### Change Log
- 2026-06-20: Story 3.3 구현 — 재사용 CopyButton(Clipboard API, 복사됨 피드백, 폴백) + 본문/제목/태그 복사 배치. tsc/lint/build 통과.
