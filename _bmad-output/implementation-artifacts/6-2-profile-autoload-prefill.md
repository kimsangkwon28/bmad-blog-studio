# Story 6.2: 프로필 자동 로드 & 프리필

Status: done

## Story

재방문 사용자로서,
나는 저장한 프로필이 자동으로 채워져 바로 글 생성으로 넘어가고 싶다,
그래야 시간을 아낄 수 있다.

> Epic 6 마지막 스토리. 6.1이 저장/수정/삭제를 만들었고, 6.2는 **자동 로드·프리필 + 생성 프롬프트 결합**을 한다. buildPrompt의 단일 합류 지점은 Epic 7 Vision 결합과 공유한다(Architecture §8·§18).

## Acceptance Criteria

PRD FR-16 / AC-16.2·16.4 근거. (Epics §Story 6.2, Architecture §18)

1. **AC-16.2 — 자동 로드·프리필**: 재방문 시 저장된 프로필이 자동 로드되어 입력 단계가 프리필된다(기본 톤 → 공통 입력 톤 프리필 포함).
2. **AC-16.4 — 프롬프트 결합**: 프로필 값이 생성 프롬프트(`buildPrompt`)에 결합된다(가게명·업종·분위기·타겟 컨텍스트).
3. **없으면 등록 유도**: 프로필이 없으면 등록 화면(StoreProfileForm)으로 자연스럽게 유도된다(폼 화면에 노출 유지).
4. **서버 신뢰 경계**: `route.ts`가 `storeProfile`을 미신뢰 입력에서 안전하게 정규화해 `DraftInput`에 포함한다(직접 신뢰 금지).
5. **무회귀**: 프로필이 없으면 기존 생성 흐름과 동일(비파괴). 프로필 변경(저장/삭제)이 즉시 반영된다.

## Tasks / Subtasks

- [ ] **Task 1 — page.tsx 자동 로드·상태 보관** (AC: 1, 5)
  - [ ] 마운트 시 `loadStoreProfile()`로 프로필을 읽어 `storeProfile` 상태에 보관(useEffect, 클라이언트).
  - [ ] `StoreProfileForm`의 `onChange`를 연결해 저장/삭제 시 상태 즉시 갱신.
- [ ] **Task 2 — 톤 프리필** (AC: 1)
  - [ ] 로드된 프로필에 `defaultTone`이 있고 사용자가 아직 톤 미선택이면 공통 입력 톤을 프리필.
- [ ] **Task 3 — 생성 요청에 프로필 포함** (AC: 2, 4)
  - [ ] `handleGenerate`의 `DraftInput`에 `storeProfile`(있을 때) 포함.
  - [ ] `route.ts`: 미신뢰 `body.storeProfile`을 `str()`/`asObject()`로 정규화해 `DraftInput`에 결합(가게명·업종 없으면 미포함). 검증 통과 입력에만 결합.
- [ ] **Task 4 — buildPrompt 결합 지점** (AC: 2)
  - [ ] `buildPrompt.ts`에 `storeProfileBlock(input)` 추가 — `input.storeProfile`이 있으면 "가게 정보" 컨텍스트 줄을 user 프롬프트에 결합. **Vision(Epic 7)과 같은 단일 합류 지점**으로 설계.
- [ ] **Task 5 — 검증** (AC: 1–5)
  - [ ] `npm run typecheck` · `npm run lint` 통과. 저장 후 새로고침 → 프리필/프롬프트 결합 확인. 프로필 없을 때 기존 흐름 동일.

## Dev Notes

### 재사용/경계
- `loadStoreProfile`(Story 6.1, lib/storeProfile.ts) 재사용. 새 저장소 로직 만들지 말 것.
- buildPrompt는 순수 함수 유지 — `input.storeProfile`만 읽어 조립(부수효과 없음).
- route.ts 신뢰 경계 패턴(`str`/`asObject`) 재사용 — 직접 필드 신뢰 금지.
- defaultTone은 **폼 프리필 기본값**이지 강제값이 아니다. 생성 tone은 사용자가 고른 확정 tone(DraftInput.tone)이 우선.

### 파일 작업 요약

| 파일 | 작업 |
|---|---|
| `src/app/page.tsx` | UPDATE — 자동 로드·프리필·생성 요청 포함·onChange 연결 |
| `src/app/api/generate/route.ts` | UPDATE — storeProfile 정규화·결합 |
| `src/server/prompts/buildPrompt.ts` | UPDATE — storeProfileBlock 결합 지점 |

### References
- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 6.2] (lines 300–308)
- [Source: architecture §18 자동 로드·프롬프트 결합] (lines 935–936), [source-tree item 22] (line 864)
- PRD FR-16 / AC-16.2·16.4

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Claude Code, 2026-06-27)

### Debug Log References

`npm run typecheck` ✅ · `npm run lint` ✅

### Completion Notes List

- page.tsx 마운트 시 `loadStoreProfile()` 자동 로드 → `storeProfile` 상태. `defaultTone`이 있고 톤
  미선택일 때만 공통 입력 톤 프리필(사용자 선택 비파괴 — `prev.tone === null`일 때만).
- `StoreProfileForm.onChange`(6.1에서 미리 노출) 연결 → 저장/삭제 즉시 상태·톤 반영.
- 생성 요청 `DraftInput`에 `storeProfile`(있을 때만) 포함. route.ts가 미신뢰 `body.storeProfile`을
  `str`/`asObject`로 정규화, **가게명+업종 모두 있을 때만** 결합(빈 프로필 무시). 검증 통과 입력에만 결합.
- `buildPrompt.storeProfileBlock()` 단일 합류 지점 신설 — Epic 7 Vision 결합도 여기에 합류 예정(§8).
  순수 함수 유지. 프로필 없으면 빈 배열(기존 프롬프트 무변경).
- defaultTone은 폼/공통입력 프리필 기본값일 뿐, 생성 tone은 사용자 확정 tone(DraftInput.tone)이 우선 —
  그래서 buildPrompt 결합에는 defaultTone을 넣지 않았다(톤은 별도 TONE_INSTRUCTIONS로 이미 주입).

### File List

- `src/app/page.tsx` (수정) — 자동 로드·톤 프리필·onChange 연결·생성 요청 결합
- `src/app/api/generate/route.ts` (수정) — storeProfile 정규화·DraftInput 결합
- `src/server/prompts/buildPrompt.ts` (수정) — `storeProfileBlock` 결합 지점
