# Story 7.4: 프로필+Vision 결합 첫 글 자동 생성 (무료 데모)

Status: done

## Story

가게 운영자로서,
나는 저장된 프로필과 올린 사진을 결합해 첫 글을 손쉽게 생성하고, 그 결과가 텍스트-only보다 나은지 평가하고 싶다,
그래야 이 도구의 가치를 체감하고(운영자는 가치 검증을 할 수 있다).

> Epic 7 마지막 스토리이자 **Phase 2 가치 검증 게이트**. 프로필 결합(6.2)·Vision(7.2)·인터리브(7.3)는 이미 buildPrompt 단일 합류 지점에서 결합된다. 7.4는 ① 결합 첫 글 흐름을 매끄럽게 하고 ② 무로그인·무제한(결제 게이트 없음)을 확인하고 ③ FR-15 피드백으로 "Vision 글이 텍스트-only 대비 나은가"를 **측정**한다.

## Acceptance Criteria

PRD §1 2단계·FR-16/17/18·FR-15 근거. (Epics §Story 7.4)

1. **결합 첫 글**: 저장 프로필(Epic 6) + 사진 Vision(7.2)을 결합해 첫 글을 생성한다. buildPrompt 합류 지점은 이미 통합됨 — 7.4는 결합 입력을 매끄럽게 채우는 진입점을 제공한다.
2. **무로그인·무제한 데모**: Phase 2는 결제 게이트 없이 동작한다(Epic 8 미착수). 생성 횟수 제한·로그인 요구가 없음을 확인한다.
3. **FR-15 가치 측정**: 결과 피드백이 "이 결과가 Vision(사진 반영) 글인지"를 함께 기록해, Vision 글과 텍스트-only 글의 평가를 구분·비교할 수 있다(가치 검증 게이트).
4. **무회귀**: 프로필/사진이 없으면 기존 흐름과 동일.

## Tasks / Subtasks

- [ ] **Task 1 — 프로필로 입력 채우기 진입점** (AC: 1, 4)
  - [ ] 폼 화면에 프로필이 저장돼 있을 때 "저장한 프로필로 입력 채우기" 버튼 노출. 클릭 시 프로필에서 파생 가능한 값(키워드=가게명·업종, 톤=기본 톤, 맛집이면 장소명=가게명)을 공통/유형 입력에 **프리필**한다(기존 값 비파괴 — 비어있을 때만 채움).
  - [ ] 검증(validateInput)은 그대로 — 남은 필수값(지역·메뉴 등)은 사용자가 채운다. 검증을 우회/완화하지 않는다(기존 신뢰 경계 패턴 유지).
- [ ] **Task 2 — 결제 게이트 부재 확인** (AC: 2)
  - [ ] 생성 경로에 로그인/결제/횟수 제한이 없음을 코드로 확인(주석으로 Phase 2 무게이트 명시). Epic 8에서 게이트 삽입.
- [ ] **Task 3 — FR-15 Vision 가치 측정** (AC: 3)
  - [ ] `recordFeedback(fb, meta?)`에 `meta.usedVision` 기록 추가(Feedback 타입은 불변 — meta는 별도 인자). `FeedbackWidget`이 `usedVision` prop을 받아 전달. `ResultView`가 `usedVision = imageUrls 존재 || result.blocks 존재`를 산출해 전달.
- [ ] **Task 4 — 검증**
  - [ ] `npm run typecheck` · `npm run lint` 통과. 프로필 프리필·피드백 메타 동작 확인.

## Dev Notes

### 이미 결합된 것 (재발명 금지)
- buildPrompt 단일 합류 지점에서 `storeProfile`(6.2) + `images`/Vision 지시(7.2) + `blocks` 지시(7.3)가 이미 결합된다. 7.4는 새 결합 로직을 만들지 않는다 — **진입점 + 측정**만 추가.

### 설계 결정(기록) — 검증 비우회
- 프로필만으로는 서버 필수값(맛집: 지역·메뉴 / 제품: 제품명·장점)을 다 채울 수 없다. 따라서 "완전 무입력 자동 생성"은 `validateInput` 완화를 요구하는데, 이는 기존 신뢰 경계 패턴과 충돌한다. 충돌을 피하기 위해 **프리필 + 사용자 보완** 방식을 택한다(검증 불변). PM/Kevin이 "완전 무입력"을 원하면 별도 결정 필요.

### FR-15 측정 설계
- Feedback 타입(3문항)은 그대로. 가치 비교용 메타(`usedVision`)는 recordFeedback의 두 번째 인자로 분리해 로그에 함께 남긴다(DB 없음, console). Post-MVP에서 `/api/feedback`로 교체 시 동일 메타 전송.

### 파일 작업 요약

| 파일 | 작업 |
|---|---|
| `src/app/page.tsx` | UPDATE — "프로필로 입력 채우기" 진입점 |
| `src/lib/recordFeedback.ts` | UPDATE — meta(usedVision) 기록 |
| `src/components/result/FeedbackWidget.tsx` | UPDATE — usedVision prop 전달 |
| `src/components/result/ResultView.tsx` | UPDATE — usedVision 산출·전달 |

### References
- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 7.4] (lines 349–357)
- PRD §1 2단계 가치 검증 게이트 / FR-15·16·17·18

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Claude Code, 2026-06-27)

### Debug Log References

`npm run typecheck` ✅ · `npm run lint` ✅ · `npm run build` ✅ (production build 통과)

### Completion Notes List

- 결합은 이미 buildPrompt 단일 합류 지점에서 완료(storeProfile 6.2 + images/Vision 7.2 + blocks 7.3). 7.4는
  진입점 + 측정만 추가 — 재발명 없음.
- FR-15 가치 측정: `recordFeedback(fb, meta?)`에 `usedVision` 메타 추가(Feedback 3문항 타입 불변). ResultView가
  `imageUrls 존재 || result.blocks 존재`로 usedVision 산출 → FeedbackWidget → recordFeedback 로그. Post-MVP에서
  `/api/feedback`로 교체 시 동일 메타 전송. 이로써 "Vision 글 vs 텍스트-only" 평가 비교 가능(가치 검증 게이트).
- "저장한 프로필로 입력 채우기" 진입점: 프로필에서 파생값(키워드=가게명·업종, 톤=기본 톤, 맛집 장소명=가게명)을
  **비파괴 프리필**(비어 있을 때만). validateInput은 불변 — 남은 필수값은 사용자 보완.
- 무로그인·무제한: 생성 경로에 로그인/결제/횟수 게이트 없음을 route.ts 주석으로 명시(Epic 8 삽입 지점 표시).
- ⚠️ **설계 결정 기록(PM/Kevin 확인 권장)**: 프로필만으로는 서버 필수값(맛집 지역·메뉴 / 제품 제품명·장점)을
  다 못 채워 "완전 무입력 자동 생성"은 validateInput 완화가 필요 → 기존 신뢰 경계 패턴과 충돌하므로 채택하지
  않고 "프리필 + 사용자 보완"으로 구현. 완전 무입력을 원하면 별도 결정 필요.

### File List

- `src/app/page.tsx` (수정) — "프로필로 입력 채우기" 진입점·프리필
- `src/lib/recordFeedback.ts` (수정) — `FeedbackMeta`(usedVision) 기록
- `src/components/result/FeedbackWidget.tsx` (수정) — usedVision prop 전달
- `src/components/result/ResultView.tsx` (수정) — usedVision 산출·전달
- `src/app/api/generate/route.ts` (수정) — Phase 2 무게이트 주석
