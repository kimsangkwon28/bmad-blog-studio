# Story 5.2: 과장 표현 경고 (Soft Warning, 생성 후)

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

사용자로서,
나는 생성된 결과에 과장 광고처럼 보이는 표현(최고·무조건·완벽·100%·역대급·효과 보장 등)이나 "상위노출 보장" 류 표현이 있으면 **차단이 아니라 경고로** 알려주길 원한다,
그래야 자연스러운 후기는 막히지 않으면서도 과장으로 신뢰를 잃는 것을 피할 수 있다.

> 이것은 Epic 5의 2번째 스토리이자 2단계 방어의 **2단계(Soft Warning, 생성 후 경고)**다. Story 5.1(Hard Block)이 *생성 전 차단*이라면, 5.2는 *생성 후 비차단 경고*다. 치료·완치·수익보장 등 **법적 리스크 표현은 5.1 Hard Block 소관**이며 이 스토리의 Soft Warning 목록에는 넣지 않는다.

## Acceptance Criteria

PRD FR-13 / AC-13.2·13.3·13.4 근거. (Epics §Story 5.2, Architecture §10-B)

1. **과장 회피 규칙 프롬프트 주입**: 과장·허위·효능 단정 회피 규칙이 프롬프트에 주입된다(Epic 4 빌더와 연결). `safetyRules.ts`에 이미 베이스가 있으므로 누락분만 보강한다.
2. **AC-13.2 — Soft Warning 표현 감지(차단 아님)**: 생성 결과(`DraftResult`)에서 Soft Warning 표현(`최고·무조건·완벽·100%·역대급·인생템·효과 보장·부작용 없음·상위노출 보장·검색 1위 보장` 등)을 감지하면 **경고를 표시**한다. 생성을 막지 않는다.
3. **목록 상수 분리(NFR-6)**: Soft Warning 표현 목록이 코드 상수(`bannedPhrases.ts`의 `SOFT_WARNING_PHRASES`)로 분리되어 로직 수정 없이 항목 추가로 확장 가능하다.
4. **AC-13.4 — "상위노출 보장" 류 미사용**: "상위노출 보장"·"검색 1위 보장" 류 표현은 UI·결과 어디에도 사용되지 않는다(프롬프트가 생성하지 않도록 지시 + 결과 감지 시 경고).
5. **응답 비파괴 확장**: 경고는 `GenerateResponse.warnings?: Warning[]`(이미 optional로 존재)로 전달된다. 기존 `{ result }` 계약·정상 흐름은 변하지 않는다.
6. **결과 화면 표시**: 경고가 있으면 결과 화면에 사용자 친화적 한국어 안내로 노출된다(차단 UI가 아님 — 정보성 배너/리스트).

## Tasks / Subtasks

- [ ] **Task 1 — SOFT_WARNING_PHRASES 상수 추가** (AC: 2, 3)
  - [ ] `src/constants/bannedPhrases.ts`에 `SOFT_WARNING_PHRASES` 추가(5.1의 `HARD_BLOCK_PHRASES`와 동일 파일, 주석으로 경계 명시).
  - [ ] 각 항목에 `type`(`exaggeration` | `ranking_guarantee`)을 부여 — `Warning.type`(types/index.ts)과 정합.
- [ ] **Task 2 — postGenerationScan 순수 함수 구현** (AC: 2, 5)
  - [ ] `src/server/guardrails/postGenerationScan.ts` 신규. 시그니처: `export function postGenerationScan(result: DraftResult): Warning[]`
  - [ ] 검사 대상: `result.titles` + `result.body` + `result.tags`(결과의 사용자 노출 텍스트). substring 포함 매칭.
  - [ ] 매칭마다 `Warning { type, phrase, message }` 생성. 동일 표현 중복은 1건으로 dedup. 순수 함수(부수효과 없음).
- [ ] **Task 3 — safetyRules 프롬프트 보강** (AC: 1, 4)
  - [ ] `safetyRules.ts`의 과장/상위노출 보장 회피 지시가 SOFT_WARNING 표현을 포괄하는지 확인하고 누락분만 보강(중복/장황 회피).
- [ ] **Task 4 — route.ts에 스캔 결합(UPDATE)** (AC: 5)
  - [ ] `getGenerator().generate(input)` 성공 직후 placeholder 주석(line 166) 위치에 `const warnings = postGenerationScan(result);` 호출, `GenerateResponse`에 `warnings`(비면 생략 또는 빈 배열 생략) 포함.
  - [ ] import 추가. 기존 응답 형태/에러 매핑 보존.
- [ ] **Task 5 — 결과 화면 경고 표시** (AC: 6)
  - [ ] `page.tsx`가 응답의 `warnings`를 상태로 보관하고 `ResultView`에 전달.
  - [ ] `ResultView`가 `warnings`(optional)를 받아, 있으면 결과 상단에 정보성 경고 영역으로 렌더(`WarningBanner` 컴포넌트 신규 또는 인라인). 차단 UI 아님.
- [ ] **Task 6 — 검증** (AC: 1–6)
  - [ ] `npm run typecheck` · `npm run lint` 통과.
  - [ ] 정상 입력으로 생성 후, 결과에 과장어가 포함된 경우 경고가 뜨고 결과는 그대로 보임을 확인.

## Dev Notes

### 5.1과의 경계(혼동 금지)
- 5.1 Hard Block = 입력 검사 → 생성 *전* 차단(422). 치료/완치/수익보장 등 법적 리스크.
- 5.2 Soft Warning = 결과 스캔 → 생성 *후* 경고(차단 아님). 최고/무조건/완벽/상위노출 보장 등 과장.
- 따라서 `SOFT_WARNING_PHRASES`에 5.1의 `HARD_BLOCK_PHRASES`(치료/완치/수익보장/대출승인/법률승소)를 **중복 포함하지 않는다**.

### 재사용할 것
- `Warning` 타입(`src/types/index.ts`) — 이미 정의됨(`type`/`phrase`/`message`). 그대로 사용.
- `GenerateResponse.warnings?: Warning[]` — 이미 optional로 존재. 새 응답 필드 추가 불필요.
- 순수 함수 패턴 — `preGenerationGuard.ts`(5.1)와 동일 스타일.
- 상수 분리 패턴 — `bannedPhrases.ts`.

### 파일 작업 요약

| 파일 | 작업 | 비고 |
|---|---|---|
| `src/constants/bannedPhrases.ts` | UPDATE | `SOFT_WARNING_PHRASES` 추가 |
| `src/server/guardrails/postGenerationScan.ts` | 신규 | 순수 함수 → `Warning[]` |
| `src/server/prompts/safetyRules.ts` | (보강) | 과장/상위노출 보장 회피 지시 |
| `src/app/api/generate/route.ts` | UPDATE | scan 호출 + warnings 응답 |
| `src/app/page.tsx` | UPDATE | warnings 상태 + 전달 |
| `src/components/result/ResultView.tsx` | UPDATE | warnings 렌더 |
| `src/components/result/WarningBanner.tsx` | 신규 | 경고 표시(비차단) |

### References
- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 5.2 — 과장 표현 경고 (Soft Warning, 생성 후)] (lines 263–272)
- [Source: src/types/index.ts] (`Warning` line 73–77, `GenerateResponse.warnings` line 80–83)
- [Source: src/server/prompts/safetyRules.ts] (과장/상위노출 회피 베이스)
- PRD FR-13 / AC-13.2·13.3·13.4

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Claude Code, 2026-06-27)

### Debug Log References

`npm run typecheck` ✅ · `npm run lint` ✅

### Completion Notes List

- `postGenerationScan`을 순수 함수로 구현. route.ts에서 생성 성공 직후 호출, 매칭이 있을 때만
  `GenerateResponse.warnings`에 담아 응답(비파괴 — 매칭 없으면 기존 `{ result }` 그대로).
- `SOFT_WARNING_PHRASES`는 5.1 `HARD_BLOCK_PHRASES`와 **중복 없음**(치료/완치/수익보장 등 법적 리스크는
  Hard Block 소관). 각 항목에 `type`(exaggeration|ranking_guarantee)을 부여해 `Warning.type`과 정합.
- "상위노출 보장"·"검색 1위 보장"·"검색 1위"를 ranking_guarantee로 감지(AC-13.4). safetyRules에도
  과장어 회피 지시를 보강해 프롬프트가 애초에 생성하지 않도록 함(AC-13.2 1차 방어).
- 결과 화면: `WarningBanner`(신규, 비차단 정보성 배너)를 `ResultView` 상단에 렌더. 경고가 있어도
  제목/본문/태그/가이드는 그대로 노출(차단 아님). page.tsx가 `warnings`를 상태로 보관·전달.
- AC-13.3(맛집 미방문 단정 억제)는 주로 프롬프트(safetyRules의 "실제 방문/사용을 단정하지 말라") 책임으로
  유지. `false_review` 타입은 메시지 매핑만 준비(현재 스캔 목록엔 포함 안 함 — 표현 기반 감지가 어려워
  프롬프트 억제로 갈음). 후속에 필요 시 목록 확장 가능.

### File List

- `src/constants/bannedPhrases.ts` (수정) — `SOFT_WARNING_PHRASES`, `SoftWarningRule` 추가
- `src/server/guardrails/postGenerationScan.ts` (신규) — 순수 함수 → `Warning[]`
- `src/server/prompts/safetyRules.ts` (수정) — 과장어 회피 지시 보강
- `src/app/api/generate/route.ts` (수정) — scan 호출 + warnings 응답
- `src/app/page.tsx` (수정) — warnings 상태 + ResultView 전달
- `src/components/result/ResultView.tsx` (수정) — warnings prop + WarningBanner 렌더
- `src/components/result/WarningBanner.tsx` (신규) — 비차단 경고 표시
- `src/components/result/WarningBanner.module.css` (신규)
