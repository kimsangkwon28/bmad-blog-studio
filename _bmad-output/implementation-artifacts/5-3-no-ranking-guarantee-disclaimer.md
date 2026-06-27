# Story 5.3: 상위노출 비보장 안내 & 초안 면책 확정

Status: done

## Story

사용자로서,
나는 이 도구가 검색 상위노출을 보장하지 않으며 결과가 "초안"임을 **결과 화면에서 분명히** 확인하고 싶다,
그래야 잘못된 기대(자동으로 상위노출/완성글)를 갖지 않는다.

> Epic 5의 마지막 스토리. 전역 면책 띠(Story 1.3, layout.tsx)는 모든 화면 상단에 이미 노출되지만, 결과 화면 맥락에서 "초안·확인 필요·상위노출 비보장"을 한 번 더 명시적으로 강조한다. **Story 1.3의 상수(`disclaimers.ts`)를 재사용**하며 문구를 하드코딩하지 않는다.

## Acceptance Criteria

PRD FR-13 / AC-13.1 근거. (Epics §Story 5.3)

1. **결과 화면 면책 노출**: 결과 화면에 "초안 / 직접 확인·수정 필요 / 상위노출 비보장" 안내가 노출된다.
2. **과장 약속 표현 미사용(AC-13.4)**: "상위노출 보장" 등 과장 약속 표현이 UI·결과 어디에도 사용되지 않는다(이미 5.2 스캔 + safetyRules로 결과 측 방어. 5.3는 UI 카피가 보장 표현을 쓰지 않음을 확정).
3. **상수 재사용(NFR-6)**: 안내 문구는 Story 1.3의 `DISCLAIMERS` 상수를 재사용한다. 문구 하드코딩 금지.
4. **무회귀**: 기존 결과 화면(제목/본문/태그/가이드/피드백/경고) 구성은 그대로 유지되고, 면책 안내가 추가될 뿐이다.

## Tasks / Subtasks

- [ ] **Task 1 — 결과 면책 컴포넌트 추가** (AC: 1, 3)
  - [ ] `src/components/result/ResultDisclaimer.tsx` 신규(표시 전용). `DISCLAIMERS.draft` + `DISCLAIMERS.noRankingGuarantee`를 결과 맥락 문장으로 조합해 노출.
  - [ ] 문구는 `@/constants/disclaimers`에서만 가져온다(하드코딩 금지).
- [ ] **Task 2 — ResultView에 결합** (AC: 1, 4)
  - [ ] `ResultView`의 본문 결과 하단(피드백 위 또는 아래)에 `ResultDisclaimer`를 렌더. 기존 섹션 보존.
- [ ] **Task 3 — 검증** (AC: 1–4)
  - [ ] `npm run typecheck` · `npm run lint` 통과.
  - [ ] 결과 화면에 면책 안내가 보이고, "상위노출 보장" 류 약속 표현이 UI 카피에 없음을 확인.

## Dev Notes

### 재사용/경계
- `DISCLAIMERS`(`src/constants/disclaimers.ts`)는 Story 1.3에서 정의됨: `draft`("결과는 초안이며 직접 확인·수정이 필요합니다."), `noRankingGuarantee`("검색 상위노출을 보장하지 않습니다."). 그대로 재사용.
- 전역 띠(`DisclaimerBanner`, layout.tsx)는 `DISCLAIMER_SUMMARY`를 모든 화면에 노출 중. 5.3는 **결과 화면 전용 강조**를 추가하는 것이지 전역 띠를 대체하지 않는다.
- 5.2의 `WarningBanner`(조건부 경고)와 별개 — `ResultDisclaimer`는 **항상** 노출되는 면책이다.

### 파일 작업 요약

| 파일 | 작업 | 비고 |
|---|---|---|
| `src/components/result/ResultDisclaimer.tsx` | 신규 | `DISCLAIMERS` 재사용, 표시 전용 |
| `src/components/result/ResultDisclaimer.module.css` | 신규 | |
| `src/components/result/ResultView.tsx` | UPDATE | ResultDisclaimer 결합 |

### References
- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 5.3] (lines 274–282)
- [Source: src/constants/disclaimers.ts] (`DISCLAIMERS`, Story 1.3)
- PRD FR-13 / AC-13.1 / AC-13.4

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Claude Code, 2026-06-27)

### Debug Log References

`npm run typecheck` ✅ · `npm run lint` ✅

### Completion Notes List

- `ResultDisclaimer`(신규, 표시 전용)를 `ResultView` 최하단(피드백 아래)에 **항상** 노출. 문구는
  Story 1.3의 `DISCLAIMERS.draft` + `DISCLAIMERS.noRankingGuarantee` 재사용(하드코딩 없음, AC-3).
- 전역 띠(layout.tsx `DisclaimerBanner`)는 그대로 두고 결과 화면 강조만 추가(전역 대체 아님).
- 5.2 `WarningBanner`(조건부)와 구분: `ResultDisclaimer`는 무조건 노출되는 면책.
- "상위노출 보장" 류 약속 표현은 UI 카피·상수 어디에도 없음(AC-2 확인). Epic 5 마지막 스토리 → epic-5 done.

### File List

- `src/components/result/ResultDisclaimer.tsx` (신규)
- `src/components/result/ResultDisclaimer.module.css` (신규)
- `src/components/result/ResultView.tsx` (수정) — ResultDisclaimer 결합
