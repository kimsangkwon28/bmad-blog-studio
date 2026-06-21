---
baseline_commit: c8084223e7fb3e08471727fb937206a64408c1b8
---

# Story 4.2: 프롬프트 빌더 (유형·톤·구조 규칙 상수 분리)

Status: review

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

개발자로서,
유형·톤·구조·길이·출력스키마·(Epic 5에서 채울)안전 규칙을 조합해 하나의 프롬프트를 만드는 빌더를 원한다,
그래서 규칙을 코드 상수로 분리해 반복 튜닝하면서, 제목3·본문·태그·가이드를 단일 호출로 요청하기 위해서다.

## 컨텍스트 & 범위 경계 (반드시 먼저 읽을 것)

이 스토리의 **핵심 가치는 규칙의 상수 파일 분리**다(NFR-6). 프롬프트 텍스트를 빌더 안에 하드코딩하지 말고, 톤·구조·길이·스키마·안전 규칙을 각각 상수 파일에 두고 빌더는 **조립만** 한다. Architecture §8이 분리 구조와 상수 내용을 확정해 두었으니 그대로 따른다.

**이 스토리(4.2)의 범위 (DO):**
- `constants/tones.ts` (UPDATE) — `TONE_INSTRUCTIONS: Record<Tone, string>` 추가 (기존 `TONE_OPTIONS`는 보존).
- `constants/outputSchema.ts` (NEW) — `OUTPUT_SCHEMA` (모델이 JSON만 출력하도록 지시하는 문자열).
- `constants/structureRules.ts` (NEW) — `OUTPUT_TARGETS`, `KEYWORD_RULES`, 유형별 구조(맛집 6단 / 제품 7단).
- `server/prompts/safetyRules.ts` (NEW) — `SAFETY_RULES` (공통 안전/과장회피 베이스. **금지 업종/금지어 목록 주입은 Epic 5**).
- `server/prompts/buildPrompt.ts` (NEW) — 디스패처 `buildPrompt(input)` + `restaurantPrompt`/`productPrompt`. 반환 `{ system, user }`.
- `claudeGenerator.ts` (UPDATE) — `// TODO(Story 4.2)` 자리를 `const prompt = buildPrompt(input);` 실제 호출로 교체(빌더 통합·타입 검증). **단, `messages.create` 호출과 임시 throw 제거는 Story 4.3** — 4.2에서는 prompt를 만들되 아직 호출하지 않고, 4.3 TODO + 임시 throw는 유지(빌드 통과를 위해 prompt 변수는 4.3 TODO에서 사용 표시).

**이 스토리(4.2)가 건드리지 않는 것 (DON'T — 후속 스토리):**
- `messages.create` 실제 호출 + `parseResponse` + Mock→실제 교체 + 결과화면 연결 → **Story 4.3**
- 타임아웃/오류 세분화 → **Story 4.4**
- 금지 업종/금지 표현 목록(`bannedCategories.ts`, `HARD_BLOCK_PHRASES`, `SOFT_WARNING_PHRASES`)과 가드레일 로직 → **Epic 5**. `SAFETY_RULES`는 프롬프트에 들어가는 "쓰지 마라" 지시 베이스만 포함하고, 실제 차단/스캔 로직은 만들지 않는다.
- `GENERATION_MODE` 기본값 변경 → 그대로 `mock` 유지. (회귀 0)

> 핵심: 4.2 후에도 기본 mock 모드에서 앱은 현재와 동일 동작. buildPrompt는 순수 함수로 **단독 검증**(입력→프롬프트 문자열)이 가능해야 한다.

## Acceptance Criteria

(출처: epics §Story 4.2 / PRD FR-7·FR-11 / Architecture §8 / NFR-6)

1. **AC-4.2.1** — 유형별 구조 규칙(맛집 6단 / 제품 7단), 톤 지시문, 길이/키워드 규칙, 출력 스키마, 안전 규칙이 **각각 코드 상수/설정 파일로 분리**된다(`structureRules.ts`, `tones.ts`, `safetyRules.ts`, `outputSchema.ts`). 빌더 안에 프롬프트 텍스트 하드코딩 금지.
2. **AC-4.2.2** — 길이/개수 목표가 프롬프트에 반영된다: 본문 1,200~1,800자 / 제목 3개 / 태그 5~10 / 가이드 2~4 / 키워드 제목 1회·본문 2~5회. (값은 `OUTPUT_TARGETS`·`KEYWORD_RULES`에서 가져와 프롬프트 문자열에 포함.)
3. **AC-4.2.3** — `buildPrompt(input)`이 `blogType`에 따라 `restaurantPrompt`/`productPrompt`로 디스패치하고, 입력값(키워드·톤·강조·유형별 필드)과 규칙 상수를 조립해 **단일 프롬프트**(`{ system, user }`)를 생성한다. 제목3·본문·태그·가이드를 **한 번에** 요청한다(단일 호출 지향, AC-5.1).
4. **AC-4.2.4** — 출력 스키마 지시가 프롬프트에 포함되어 모델이 `DraftResult` 형태의 **JSON만** 출력하도록 지시한다(`OUTPUT_SCHEMA`). structured JSON 우선 / assistant prefill 미사용(§7) 정책과 일치.
5. **AC-4.2.5** — 선택된 톤에 맞는 `TONE_INSTRUCTIONS[tone]`가 프롬프트에 들어간다. 4종 톤(natural/informative/promotional/casual) 모두 매핑 존재.
6. **AC-4.2.6** — 제품 빌더는 효능·효과 단정 금지를 한 번 더 강조한다(AC-12.4 연계). 안전 규칙(`SAFETY_RULES`)이 두 빌더 공통으로 주입된다.
7. **AC-4.2.7** — `npm run typecheck` + `lint` + `build` 통과. `buildPrompt`는 순수 함수(부작용·네트워크 없음)로 단독 호출 가능. 기본 mock 모드 회귀 0.

## Tasks / Subtasks

- [x] **Task 1 — `constants/tones.ts` 확장** (AC: 4.2.1, 4.2.5)
  - [x] `TONE_OPTIONS` 보존 + `TONE_INSTRUCTIONS: Record<Tone, string>` 추가(4종, §8 문구).
- [x] **Task 2 — `constants/outputSchema.ts` 생성** (AC: 4.2.1, 4.2.4)
  - [x] `OUTPUT_SCHEMA` — JSON-only 지시 + `titles`/`body`/`tags`/`revisionGuide`(DraftResult와 1:1).
- [x] **Task 3 — `constants/structureRules.ts` 생성** (AC: 4.2.1, 4.2.2)
  - [x] `OUTPUT_TARGETS`(1200/1800/3/5/10/2/4) `as const` + `KEYWORD_RULES` + `RESTAURANT_STRUCTURE`(6단)/`PRODUCT_STRUCTURE`(7단) 배열.
- [x] **Task 4 — `server/prompts/safetyRules.ts` 생성** (AC: 4.2.6)
  - [x] `SAFETY_RULES`(초안 회피·상위노출 금지·과장/효능 단정 금지·미방문 단정 금지·규제 업종 주장 금지). 목록/차단 로직 없음(Epic 5). 서버 전용 주석.
- [x] **Task 5 — `server/prompts/buildPrompt.ts` 생성** (AC: 4.2.3, 4.2.4, 4.2.5, 4.2.6)
  - [x] `BuiltPrompt { system; user }` + `buildPrompt` 디스패처 → `restaurantPrompt`/`productPrompt`.
  - [x] `system` = 역할 + 안전 + 구조 + 톤 + 길이/키워드 + 스키마 조립. `user` = 입력 매핑(빈 필드 생략).
  - [x] 제품 빌더 효능 단정 금지 재강조. 서버 전용 주석.
- [x] **Task 6 — `claudeGenerator.ts` 빌더 통합** (AC: 4.2.3, 4.2.7)
  - [x] TODO(4.2) 자리를 `const prompt = buildPrompt(input);`로 교체 + import. 4.3 TODO/임시 throw 유지(throw 메시지에서 `prompt` 참조 → unused 방지).
- [x] **Task 7 — 검증** (AC: 4.2.7)
  - [x] `typecheck`(exit 0) + `lint`(0 warnings) + `build`(성공).
  - [x] `buildPrompt` 직접 실행 검증(tsx, 13개 assert 전부 PASS): 순수성(동일 입력→동일 출력), 맛집6단/제품7단, 톤 주입, 길이규칙(1200~1800·제목3·태그5~10), JSON 스키마, 안전규칙, user 입력매핑, 빈필드 생략, 제품 효능 단정 금지.
  - [x] 기본 mock 모드 `POST /api/generate` → 200(회귀 0).

## Dev Notes

### 현재 코드 상태 (수정/참조 대상 — 구현 전 정독)

- **`src/constants/tones.ts`** (UPDATE) — 이미 `TONE_OPTIONS`(UI용) 존재. 파일 상단 주석에 "프롬프트 지시문(TONE_INSTRUCTIONS)은 Epic 4.2에서 이 파일에 추가"라고 예고돼 있음 → 그대로 추가. `Tone` 타입은 `@/types`.
- **`src/server/generator/claudeGenerator.ts`** (UPDATE) — Story 4.1 골격. `// TODO(Story 4.2): const prompt = buildPrompt(input);` 주석이 정확한 통합 지점. `// import { GENERATION_CONFIG }` 주석도 있음(4.3에서 해제). 임시 `UPSTREAM_FAILED` throw는 4.3까지 유지.
- **`src/types/index.ts`** (READ) — `DraftInput`(blogType/keywords/tone/emphasis/restaurant?/product?), `DraftResult`(titles 튜플3/body/tags/revisionGuide). 빌더 입력=`DraftInput`, 출력 스키마는 `DraftResult` 형태와 일치해야 함. 새 도메인 타입 불필요(`BuiltPrompt`만 server 내부).
- **`src/server/prompts/`** (빈 디렉터리, 존재함) — `safetyRules.ts`, `buildPrompt.ts`를 여기에.
- **`src/constants/`** — `blogTypes.ts`/`disclaimers.ts`/`feedbackQuestions.ts`/`formFields.ts`/`tones.ts` 패턴 참고(상수 export, 한국어 주석, `as const`/타입 명시).

### 아키텍처 가드레일 (반드시 준수)

- **상수 분리 단일 출처** (Architecture §8, NFR-6): 톤=`constants/tones.ts`, 스키마=`constants/outputSchema.ts`, 구조·길이·키워드=`constants/structureRules.ts`, 안전=`server/prompts/safetyRules.ts`. 빌더는 조립만.
- **배치 규칙**: tones/outputSchema/structureRules는 `constants/`(클라이언트도 import 가능한 순수 문자열 상수 — 비밀 아님). safetyRules·buildPrompt는 `server/prompts/`(서버 전용).
- **structured JSON 우선 / assistant prefill 미사용** (§7): `OUTPUT_SCHEMA`로 JSON-only 지시. prefill로 `{` 미리 넣는 방식 쓰지 말 것.
- **단일 호출** (AC-5.1): 제목3·본문·태그·가이드를 한 프롬프트로 한 번에 요청(여러 번 호출 금지).
- **금지 표현 정책**: 프롬프트 차원에서 "상위노출 보장/과장/효능 단정" 회피 지시는 `SAFETY_RULES`로. 실제 입력 차단·결과 스캔은 Epic 5.
- **회귀 금지**: 기본 mock 모드 동작 불변.

### 구조 규칙 참고 (Architecture §8 확정)

- **맛집 6단**: ① 자연스러운 도입 → ② 장소/지역/방문 맥락 → ③ 메뉴와 맛 → ④ 분위기/공간/서비스 → ⑤ 추천 대상 → ⑥ 마무리(재방문/추천 뉘앙스).
- **제품 7단**: ① 사용하게 된 상황 → ② 제품명/카테고리 소개 → ③ 주요 장점 → ④ 실제 사용 상황 → ⑤ 추천 대상 → ⑥ (있을 경우) 구매처/브랜드 자연 포함 → ⑦ 마무리. **효능 단정 금지 재강조(AC-12.4)**.

### Anthropic 프롬프트 메모

- system/user 분리: `system`에 역할·규칙·구조·스키마, `user`에 사용자 입력값. (claudeGenerator가 4.3에서 `system: prompt.system, messages: [{role:'user', content: prompt.user}]`로 사용 — §7.)
- 모델/파라미터는 4.1의 `server/config.ts`(`GENERATION_CONFIG`)에 이미 분리됨 — 빌더는 모델 설정을 다루지 않는다.
- 정확한 SDK 메시지 형식은 Story 4.3에서 `claude-api` 스킬로 확인(4.2는 프롬프트 문자열 조립까지).

### Project Structure Notes

- 신규: `src/constants/outputSchema.ts`, `src/constants/structureRules.ts`, `src/server/prompts/safetyRules.ts`, `src/server/prompts/buildPrompt.ts`. 모두 Architecture §2/§8 배치와 정렬.
- 파일 생성 순서: Architecture §15 — 4.2는 프롬프트 빌더 + 규칙 상수(4.1 config 다음, 4.3 parseResponse 이전).
- 명명: 상수는 UPPER_SNAKE(`OUTPUT_SCHEMA`/`SAFETY_RULES`/`OUTPUT_TARGETS`/`KEYWORD_RULES`), 빌더 함수는 camelCase(`buildPrompt`/`restaurantPrompt`/`productPrompt`).

### References

- [Source: _bmad-output/planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md#Story 4.2]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md#8. Prompt Architecture (Epic 4.2)]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md#7. Claude API Integration (system/user, structured JSON)]
- [Source: PRD-blog-auto-writing-2026-06-14.md#FR-7 (구조 규칙)·FR-11]
- [Source: src/constants/tones.ts (UPDATE 대상, TONE_INSTRUCTIONS 예고됨)]
- [Source: src/server/generator/claudeGenerator.ts (Story 4.1 골격 — buildPrompt 통합 지점)]

### 이전 스토리 인텔리전스 (Story 4.1)

- 4.1에서 `server/config.ts`(모델/토큰/온도), `GeneratorError`, `claudeGenerator` 골격, `getGenerator()` GENERATION_MODE 분기 완성. claudeGenerator의 `buildPrompt` 자리는 명시적 TODO로 비워둠 → 4.2가 채울 지점이 이미 마련됨.
- 프로젝트에 테스트 프레임워크 없음(typecheck/lint/build/수동 검증 관행). buildPrompt는 순수 함수라 추후 Vitest 도입 시 1순위 테스트 대상(deferred-work.md). 4.2에서는 수동/로깅 검증.
- 상수 분리 패턴은 Epic 1~3에서 확립됨(`blogTypes.ts`/`tones.ts`/`disclaimers.ts`/`formFields.ts`/`feedbackQuestions.ts`) — 동일 스타일 유지.

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Claude Code)

### Debug Log References

- `buildPrompt` 직접 실행(tsx, 2026-06-22): 13개 콘텐츠/순수성 assert 전부 true(ALL_PASS). 맛집 system 발췌상 안전규칙·6단 구조·톤·길이규칙(1200~1800·제목3·태그5~10)·JSON 스키마가 순서대로 포함, user는 입력 필드만 매핑(빈 필드 생략) 확인.
- 런타임: 기본 mock 모드 `POST /api/generate` → HTTP 200(회귀 0).

### Completion Notes List

- **규칙 상수 분리(핵심 가치)**: 톤(`constants/tones.ts`)·스키마(`constants/outputSchema.ts`)·구조+길이+키워드(`constants/structureRules.ts`)·안전(`server/prompts/safetyRules.ts`)을 각각 분리. 빌더는 조립만(NFR-6).
- **배치**: 순수 문자열 상수는 `constants/`(클라 import 가능, 비밀 아님), 안전 규칙·빌더는 `server/prompts/`(서버 전용).
- **순수 함수**: `buildPrompt`는 부작용·네트워크 없음 → 동일 입력 동일 출력. Vitest 도입 시 1순위 테스트 대상(deferred-work.md).
- **단일 호출 지향**: 제목3·본문·태그·가이드를 한 프롬프트(`system`+`user`)로 한 번에 요청하도록 조립. JSON-only 스키마 + prefill 미사용(§7).
- **claudeGenerator 통합**: 4.2 TODO 해소 — buildPrompt 호출까지 연결. 실제 `messages.create`+`parseResponse`와 임시 throw 제거는 Story 4.3. 기본 mock이라 이 경로는 평상시 미실행.
- **Epic 5 경계 유지**: `SAFETY_RULES`는 프롬프트 지시 베이스만. 금지 업종/금지어 목록·차단/스캔 로직은 미구현(Epic 5).

### File List

- `src/constants/tones.ts` (수정 — `TONE_INSTRUCTIONS` 추가, 상단 주석 갱신)
- `src/constants/outputSchema.ts` (신규)
- `src/constants/structureRules.ts` (신규)
- `src/server/prompts/safetyRules.ts` (신규)
- `src/server/prompts/buildPrompt.ts` (신규)
- `src/server/generator/claudeGenerator.ts` (수정 — buildPrompt 통합, 4.2 TODO 해소)

## Change Log

- 2026-06-22 — Story 4.2 구현 완료(status: review). 톤 지시문/출력 스키마/구조·길이·키워드 규칙/안전 규칙을 상수 파일로 분리, `buildPrompt` 디스패처(맛집6단·제품7단·톤·길이·JSON 스키마 조립) 추가, claudeGenerator에 빌더 통합. typecheck/lint/build + buildPrompt 직접 검증(13 assert) + mock 회귀 통과.
