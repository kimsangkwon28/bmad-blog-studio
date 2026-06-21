---
baseline_commit: c8084223e7fb3e08471727fb937206a64408c1b8
---

# Story 4.3: Mock → 실제 생성 교체 + 응답 파싱

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

### Review Findings (Epic 4 code review, 2026-06-22)

- [x] [Review][Defer] `parseResponse` JSON 추출이 prose 내 중괄호에 취약 [`src/server/parseResponse.ts` extractJson] — deferred (저우선, JSON-only 프롬프트로 완화). deferred-work.md 기록.
- [x] [Review][Defer] `max_tokens` 절단 시 일반 PARSE_FAILED로만 처리 [`src/server/generator/claudeGenerator.ts`] — deferred (저우선, 8192 토큰 내 평상시 미발생). deferred-work.md 기록.

## Story

사용자로서,
"생성하기"를 누르면 실제 AI(Claude)가 만든 초안을 받고 싶다,
그래서 Mock이 아니라 진짜 결과로 작업하기 위해서다.

## 컨텍스트 & 범위 경계 (반드시 먼저 읽을 것)

지금까지(4.1·4.2): `getGenerator()`가 `GENERATION_MODE`로 claude/mock을 고르고(4.1), `buildPrompt(input)`이 `{system,user}` 프롬프트를 조립한다(4.2). 단 `claudeGenerator`는 프롬프트를 만든 뒤 **임시 throw**로 끝난다(실제 호출/파싱 미연결). 이 스토리가 그 마지막 연결을 채운다.

**프론트는 이미 `/api/generate`를 호출**한다(Story 3.4). 라우트는 `getGenerator().generate()`를 쓰고 결과화면은 `DraftResult`를 렌더한다(Story 3.2). 따라서 "Mock 대신 실제 호출"은 **`GENERATION_MODE=claude` 환경변수 전환**으로 일어나며, **프론트·라우트·결과화면 코드 변경은 없다**(교체의 척추 = 동일 `DraftResult` 계약).

**이 스토리(4.3)의 범위 (DO):**
- `server/parseResponse.ts` (NEW) — 모델 출력 텍스트 → `DraftResult` 파싱 + 필드 방어. 실패 시 `GeneratorError('PARSE_FAILED')`.
- `claudeGenerator.ts` (UPDATE) — 임시 throw 제거. `GENERATION_CONFIG`로 `client.messages.create({ model, max_tokens, temperature, system, messages })` 호출 → 응답 텍스트 추출 → `parseResponse` → `DraftResult` 반환.
- happy path + `PARSE_FAILED` 처리.

**이 스토리(4.3)가 건드리지 않는 것 (DON'T):**
- 프론트엔드/라우트/결과화면 — **변경 없음**(env 스위치로 동작). 라우트의 `MISSING_API_KEY`(4.1) 매핑은 유지.
- `withTimeout`/타임아웃(`TIMEOUT`) + 네트워크 오류 세분화 → **Story 4.4**. 4.3에서는 SDK/네트워크 예외가 발생하면 라우트의 기존 `mapGeneratorError` 기본 분기(`UPSTREAM_FAILED` 502)로 떨어진다(4.4에서 세분화).
- 스트리밍 출력(epics Out of Scope).
- 프롬프트 규칙 변경(4.2 소관). 제목에 키워드 포함(AC-6.2)은 **프롬프트가 지시**하는 사항 — 파싱은 개수(3개)만 보장.
- `GENERATION_MODE` 기본값 변경 → 그대로 `mock` 유지. 실제 claude 전환은 사용자가 `.env.local`에서 수행.

> 핵심: 4.3 후 `GENERATION_MODE=claude` + 유효 키가 있으면 실제 생성이 결과화면에 그대로 채워진다. 기본 mock 모드는 회귀 0.

## Acceptance Criteria

(출처: epics §Story 4.3 / PRD FR-5~9 / Architecture §7)

1. **AC-4.3.1** — `GENERATION_MODE=claude` + 유효 키일 때, 프론트의 "생성하기"가 `/api/generate`를 통해 **실제 Claude 생성 결과**를 받는다. (프론트/라우트/결과화면 코드 변경 없이 env 스위치로.)
2. **AC-4.3.2** — `claudeGenerator.generate(input)`가 `GENERATION_CONFIG`(model `claude-sonnet-4-6`, maxTokens 8192, temperature 0.7)로 `client.messages.create`를 호출하고, `system`=프롬프트 system, user 메시지=프롬프트 user를 전달한다(§7).
3. **AC-4.3.3** — 응답이 `DraftResult`(titles 3 / body / tags / revisionGuide)로 파싱되어 기존 결과화면에 그대로 채워진다. 제목은 **정확히 3개**(파싱이 보장: 부족 시 패딩, 초과 시 절단).
4. **AC-4.3.4** — `parseResponse`가 깨진 출력에 견고하다: ① 코드블록/머리말이 섞인 응답에서 JSON 블록 추출, ② `JSON.parse` 실패 시 `GeneratorError('PARSE_FAILED')`, ③ `titles`<3 패딩 / >3 절단, ④ `tags` 빈 배열 허용(비문자 제거), ⑤ `revisionGuide` 비면 기본 1개 주입, ⑥ `body`가 비문자/빈 값이면 `PARSE_FAILED`.
5. **AC-4.3.5** — `DraftResult` 계약(`titles: [string,string,string]` 튜플, body 평문, tags string[], revisionGuide string[])을 만족한다. 결과화면·복사·재생성·피드백(Epic 3) 그대로 동작.
6. **AC-4.3.6** — `typecheck` + `lint` + `build` 통과. 기본 mock 모드 회귀 0. `parseResponse`는 순수 함수로 단독 검증 가능.

## Tasks / Subtasks

- [x] **Task 1 — `server/parseResponse.ts` 생성** (AC: 4.3.3, 4.3.4, 4.3.5)
  - [x] `parseResponse(text: string): DraftResult` 순수 함수(string 입력, SDK 타입 비의존).
  - [x] JSON 블록 추출(첫 `{`~마지막 `}`) 후 `JSON.parse`. 실패 시 `GeneratorError("PARSE_FAILED")`.
  - [x] 필드 방어: `titles`→정확히 3개(패딩/절단) 튜플, `body`→비문자/빈 값이면 `PARSE_FAILED`, `tags`→문자열 필터(빈 허용), `revisionGuide`→비면 기본 1개 주입.
- [x] **Task 2 — `claudeGenerator.ts` 실제 호출 연결** (AC: 4.3.1, 4.3.2, 4.3.3)
  - [x] `GENERATION_CONFIG`·`parseResponse` import. 임시 throw 제거.
  - [x] `client.messages.create({ model, max_tokens, temperature, system, messages })` 호출.
  - [x] `extractText(msg)` — `msg.content`의 `type==="text"` 블록 concat → `parseResponse` → return.
  - [x] 타임아웃/네트워크 세분화는 4.4. SDK 예외는 라우트 `mapGeneratorError` 기본 분기(UPSTREAM_FAILED 502)로 처리.
- [x] **Task 3 — 검증** (AC: 4.3.6)
  - [x] `typecheck`(exit 0) + `lint`(0 warnings) + `build`(성공, `/api/generate` 0B client).
  - [x] `parseResponse` 단독 실행(tsx) — **9개 케이스 전부 PASS**: 정상 JSON, 코드펜스 추출, titles 2→패딩3, titles 4→절단3, tags 비문자제거, revisionGuide 빈→기본주입, 깨진 JSON→PARSE_FAILED, body 없음→PARSE_FAILED, 불완전 JSON→PARSE_FAILED.
  - [x] 기본 mock 모드 `POST /api/generate` → 200(회귀 0).
  - [x] `GENERATION_MODE=claude`+더미키 → 502 UPSTREAM_FAILED = 실제 `messages.create` 호출 경로 진입 확인(임시 throw 제거됨). 유효 키 happy-path는 키 보유자(Kevin) 검증 영역.

## Dev Notes

### 현재 코드 상태 (수정/참조 대상 — 구현 전 정독)

- **`src/server/generator/claudeGenerator.ts`** (UPDATE) — 4.2까지 구현. 현재 `const prompt = buildPrompt(input);` 다음에 `// TODO(Story 4.3): ... client.messages.create ... parseResponse` 주석 + 임시 `UPSTREAM_FAILED` throw가 있다. 그 주석 블록과 throw를 실제 코드로 교체. `// import { GENERATION_CONFIG } from "@/server/config";` 주석 해제.
- **`src/server/config.ts`** (READ) — `GENERATION_CONFIG.model/maxTokens/temperature/timeoutMs`. 4.3은 model/maxTokens/temperature 사용. `timeoutMs`는 4.4(withTimeout).
- **`src/server/prompts/buildPrompt.ts`** (READ) — `BuiltPrompt { system; user }` 반환. 그대로 사용.
- **`src/server/generator/GeneratorError.ts`** (READ) — `new GeneratorError("PARSE_FAILED")` 사용. `ApiErrorCode`에 `PARSE_FAILED` 이미 존재(types/index.ts).
- **`src/app/api/generate/route.ts`** (READ, 변경 없음) — `mapGeneratorError`가 `MISSING_API_KEY`→500, 그 외→`UPSTREAM_FAILED` 502. `PARSE_FAILED`는 현재 기본 분기로 502가 된다 — **4.3에서는 그대로 두고**(아키텍처 §5는 PARSE_FAILED=502), 명시적 502 매핑/세분화는 4.4에서. 라우트는 이미 `data.result` 형태 방어(titles===3 등)를 클라이언트에서도 한다.
- **`src/app/page.tsx`** (READ, 변경 없음) — 이미 `/api/generate` 호출 + `DraftResult` 렌더 + 재생성/입력보존. **수정 불필요**.
- **`src/types/index.ts`** (READ) — `DraftResult.titles: [string,string,string]`(튜플), `ApiErrorCode` 포함 `PARSE_FAILED`.

### 아키텍처 가드레일 (Architecture §7 parseResponse)

- 프롬프트가 **JSON만** 출력하도록 지시(§8, 4.2 완료) → 응답 텍스트에서 JSON 블록 추출 → `JSON.parse`.
- 필드 방어: `titles` 3개 미만 패딩/초과 절단, `tags` 빈 배열 허용, `revisionGuide` 비면 기본 1개 주입. 파싱 실패 → `GeneratorError('PARSE_FAILED')`.
- structured JSON 우선 / assistant prefill 미사용(§7) — 응답 JSON을 직접 사용(프리필로 `{` 강제하지 않음).
- **교체의 척추**: Mock과 Claude가 동일 `DraftResult` 반환 → 결과화면(3.2)·복사(3.3)·재생성(3.4)·피드백(3.5) 코드 변경 0.

### Anthropic SDK 호출/응답 형태 (Story 4.3 핵심)

> 정확한 시그니처/타입은 `claude-api` 스킬 레퍼런스로 최종 확인할 것(이 프로젝트는 Anthropic/Claude 직접 연동 — 트리거 대상).

- 호출: `client.messages.create({ model, max_tokens, temperature, system, messages: [{ role: "user", content }] })`. (`@anthropic-ai/sdk` ^0.105, 기본 export `Anthropic`.)
- 응답: `Message` 객체. `msg.content`는 content block 배열. **텍스트는 `block.type === "text"`인 블록의 `block.text`**. 여러 블록일 수 있으니 text 블록만 골라 concat.
- 모델 ID `claude-sonnet-4-6`(config 기본값). max_tokens 8192.
- `parseResponse`는 SDK 타입에 의존하지 않게 **string 입력**으로 설계(순수성·테스트 용이성). msg→text 추출은 generator 책임.

### Project Structure Notes

- 신규: `src/server/parseResponse.ts`(서버 전용). Architecture §15 item 16 — parseResponse(structured JSON)는 Story 4.3.
- 명명: `parseResponse`(camelCase 함수), 기존 server 파일 패턴과 정렬.
- 순수 함수 분리(parseResponse) → Vitest 도입 시 1순위 테스트(deferred-work.md, Architecture §12 필수 커버 대상).

### References

- [Source: _bmad-output/planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md#Story 4.3]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md#7. Claude API Integration (parseResponse, 필드 방어)]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md#5. Backend / API (PARSE_FAILED=502)]
- [Source: PRD-blog-auto-writing-2026-06-14.md#FR-5~9, AC-6.1/6.2]
- [Source: src/server/generator/claudeGenerator.ts (4.2 골격 — 호출/파싱 연결 지점)]
- [Source: claude-api 스킬 (messages.create 시그니처·Message.content 형태 확인)]

### 이전 스토리 인텔리전스 (4.1 / 4.2)

- 4.1: `GENERATION_CONFIG`(model/maxTokens/temperature/timeoutMs), `GeneratorError`, `getGenerator()` env 분기, 라우트 `MISSING_API_KEY` 매핑.
- 4.2: `buildPrompt` 순수 함수(`{system,user}`), 규칙 상수 분리. claudeGenerator에 buildPrompt까지 통합됨 → 4.3은 그 다음 줄(호출+파싱)만 채우면 됨.
- 프로젝트 테스트 프레임워크 없음 → typecheck/lint/build + tsx 직접 실행으로 parseResponse 검증(4.2와 동일 방식). Vitest 도입은 deferred-work.md(Epic 5 전 권장).
- 라우트·클라이언트는 이미 `DraftResult` 형태 방어 보유 → 서버 파싱이 계약(titles 3)만 지키면 화면은 무변경으로 채워짐.

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Claude Code)

### Debug Log References

- `parseResponse` 직접 실행(tsx, 2026-06-22): 9개 케이스 전부 PASS(ALL_PASS true).
- 런타임(`next start` + curl): TEST A 기본 mock → 200(회귀 0). TEST B `GENERATION_MODE=claude`+더미키 → 502 `UPSTREAM_FAILED`(실제 호출 경로 진입, 키 무효로 SDK 예외 → 라우트 매핑).
- `build`: `/api/generate` = 0B 클라이언트 JS(서버 전용 유지).

### Completion Notes List

- **교체의 척추 작동**: 프론트/라우트/결과화면 **코드 변경 0**. `GENERATION_MODE=claude` env 스위치만으로 Mock→실제 생성 교체(동일 `DraftResult` 계약).
- **`parseResponse` 순수 함수**: string 입력 → DraftResult. SDK 타입 비의존이라 단독 테스트 용이(Vitest 도입 시 1순위, deferred-work.md). msg→text 추출(`extractText`)은 generator 책임으로 분리.
- **필드 방어**: titles 정확히 3개 보장(패딩/절단), body 필수(없으면 PARSE_FAILED), tags 빈 허용+비문자 제거, revisionGuide 비면 기본 1개. 깨진/불완전 JSON → PARSE_FAILED.
- **범위 경계 유지**: withTimeout/TIMEOUT·네트워크 오류 세분화는 Story 4.4. 현재 SDK 예외는 라우트 기본 분기로 UPSTREAM_FAILED(502) — 아키텍처 §5의 PARSE_FAILED=502와도 일치(별도 명시 매핑은 4.4에서 정리 가능).
- **실제 생성 활성화 조건**: 4.3 완료로 코드는 준비됨. 사용자가 `.env.local`에 유효 `ANTHROPIC_API_KEY` + `GENERATION_MODE=claude` 설정 후 dev 서버 재시작하면 실제 Claude 초안이 결과화면에 채워진다.

### File List

- `src/server/parseResponse.ts` (신규)
- `src/server/generator/claudeGenerator.ts` (수정 — 실제 messages.create 호출 + extractText + parseResponse 연결, 임시 throw 제거)

## Change Log

- 2026-06-22 — Story 4.3 구현 완료(status: review). `parseResponse`(JSON 추출+필드 방어, 실패 시 PARSE_FAILED) 추가, claudeGenerator에 실제 `messages.create` 호출 + 응답 텍스트 추출 + 파싱 연결(임시 throw 제거). typecheck/lint/build + parseResponse 9케이스 + mock 회귀 + claude 경로 진입 확인 통과. 프론트/라우트/결과화면 무변경(env 스위치 교체).
