---
baseline_commit: c8084223e7fb3e08471727fb937206a64408c1b8
---

# Story 4.4: 오류 · 타임아웃 처리

Status: review

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

사용자로서,
생성이 실패하면 무엇이 잘못됐고 어떻게 다시 시도하는지 알고 싶다,
그래서 막히지 않고 작업을 이어가기 위해서다.

## 컨텍스트 & 범위 경계 (반드시 먼저 읽을 것)

4.3까지: `claudeGenerator`가 실제 `messages.create`를 호출하고 `parseResponse`로 `DraftResult`를 만든다. 현재 SDK/네트워크 예외는 라우트 `mapGeneratorError`의 **기본 분기(UPSTREAM_FAILED 502)**로만 떨어지고, **타임아웃 상한이 없다**(무한 대기 가능). 이 스토리가 타임아웃 상한과 오류 분류를 완성한다.

**이 스토리(4.4)의 범위 (DO):**
- `server/withTimeout.ts` (NEW) — 프로미스에 시간 상한. 초과 시 `GeneratorError('TIMEOUT')` + 진행 중 요청 abort.
- `claudeGenerator.ts` (UPDATE) — `messages.create`를 `withTimeout(..., GENERATION_CONFIG.timeoutMs)`로 감싸고 `AbortController.signal` 전달. try/catch로 오류 분류: 이미 코드가 있는 `GeneratorError`(MISSING_API_KEY/TIMEOUT/PARSE_FAILED)는 그대로 전파, 그 외 SDK/네트워크 예외는 `GeneratorError('UPSTREAM_FAILED')`로 래핑.
- `route.ts` (UPDATE) — `mapGeneratorError`를 전체 코드로 확장: `MISSING_API_KEY`→500, `UPSTREAM_FAILED`→502, `PARSE_FAILED`→502, `TIMEOUT`→504. 각 한국어 메시지 + 재시도 안내.

**이 스토리(4.4)가 건드리지 않는 것 (DON'T):**
- 프론트엔드 — 이미 오류 메시지 표시 + 입력 보존 + "다시 시도/입력 수정"이 구현돼 있음(Story 3.4/page.tsx). 라우트가 코드별 한국어 메시지를 주면 그대로 노출된다 → **코드 변경 없음**(검증만).
- `BLOCKED_CATEGORY`(Epic 5) / `INVALID_INPUT`(이미 검증 단계 처리) — generator 발 오류 아님. mapGeneratorError는 generator 발 코드만 다룬다.
- 자동 재시도 큐(epics Out of Scope).
- `GENERATION_MODE` 기본값 변경 → 그대로 `mock`. (회귀 0)

> 핵심: 4.4 완료로 Epic 4가 끝난다. 키/네트워크/타임아웃/파싱 실패가 각각 올바른 HTTP + 한국어로 매핑되고, 30초 상한으로 무한 대기가 없어진다. 입력은 어떤 실패에서도 보존된다.

## Acceptance Criteria

(출처: epics §Story 4.4 / PRD FR-5/AC-5.3 / NFR-5 / Architecture §5·§7·§11)

1. **AC-4.4.1** — 키/네트워크/타임아웃/파싱 오류 시 사유와 재시도 경로가 **한국어**로 표시된다. 각 오류는 올바른 HTTP로 매핑된다: `MISSING_API_KEY` 500 / `UPSTREAM_FAILED` 502 / `PARSE_FAILED` 502 / `TIMEOUT` 504.
2. **AC-4.4.2** — 타임아웃 상한(`GENERATION_CONFIG.timeoutMs`, 30초)이 설정되어 생성 호출이 무한 대기하지 않는다. 초과 시 `TIMEOUT`으로 처리되고 진행 중 요청은 abort된다.
3. **AC-4.4.3** — 실패해도 입력값은 보존된다(NFR-5). (프론트는 컨테이너 상태로 입력 보관 + 오류 화면에서 "다시 시도/입력 수정" 제공 — 기존 구현 유지·검증.)
4. **AC-4.4.4** — `mapGeneratorError`가 generator 발 모든 코드를 분류한다. 응답에 내부 디버그 메시지(키/스택/원인 예외 메시지)를 싣지 않는다(`ErrorResponse` 단일 형태, 한국어 사용자 메시지만).
5. **AC-4.4.5** — `withTimeout`은 순수에 가까운 유틸(타이머만 사용): 시간 내 resolve → 값 전달, 시간 내 reject → 원오류 전파, 초과 → `TIMEOUT`. 타이머 누수 없음(clearTimeout).
6. **AC-4.4.6** — `typecheck` + `lint` + `build` 통과. 기본 mock 모드 회귀 0.

## Tasks / Subtasks

- [x] **Task 1 — `server/withTimeout.ts` 생성** (AC: 4.4.2, 4.4.5)
  - [x] `withTimeout<T>(promise, ms, onTimeout?)`. ms 초과 시 `onTimeout?.()` + `GeneratorError("TIMEOUT")`. 양쪽 경로 `clearTimeout`. 원 reject 그대로 전파. 서버 전용 주석.
- [x] **Task 2 — `claudeGenerator.ts` 타임아웃 + 오류 분류** (AC: 4.4.1, 4.4.2, 4.4.4)
  - [x] `AbortController` + `messages.create(body, { signal })`. `withTimeout(..., GENERATION_CONFIG.timeoutMs, () => controller.abort())`.
  - [x] try/catch: `GeneratorError`는 코드 보존 전파, 그 외 SDK/네트워크 예외만 `UPSTREAM_FAILED`로 래핑.
- [x] **Task 3 — `route.ts` mapGeneratorError 확장** (AC: 4.4.1, 4.4.4)
  - [x] `e.code` switch: `MISSING_API_KEY`→500 / `TIMEOUT`→504 / `PARSE_FAILED`→502 / `UPSTREAM_FAILED`→502, 각 한국어 + 재시도 안내. 미분류 → 기본 502. 내부 메시지 비노출. 주석 갱신.
- [x] **Task 4 — 프론트 입력 보존 검증** (AC: 4.4.3)
  - [x] `page.tsx` 확인: 오류 경로가 입력 state(`commonInput`/`restaurantInput`/`productInput`)를 건드리지 않음(컨테이너 보관) + 오류 화면에 `e.error.message` 노출 + "다시 시도"(handleGenerate)·"입력 수정"(form 복귀). **코드 변경 불필요**.
- [x] **Task 5 — 검증** (AC: 4.4.6)
  - [x] `typecheck`(exit 0) + `lint`(0) + `build`(성공).
  - [x] `withTimeout` 단독 실행(tsx) — **4개 PASS**: 빠른 resolve→값, 느린+짧은ms→TIMEOUT, onTimeout(abort) 호출됨, 원 reject→원오류 전파.
  - [x] mock 모드 `POST /api/generate` → 200(회귀 0).
  - [x] `GENERATION_MODE=claude`+더미키 → 502 `UPSTREAM_FAILED`(분류 동작, 응답에 내부 메시지 없음).

## Dev Notes

### 현재 코드 상태 (수정/참조 대상 — 구현 전 정독)

- **`src/server/generator/claudeGenerator.ts`** (UPDATE) — 4.3에서 `client.messages.create({...})` 직접 await + `extractText` + `parseResponse` 구현됨. 이 호출을 `withTimeout`으로 감싸고 try/catch 분류 추가. `GENERATION_CONFIG.timeoutMs` 사용(이미 import됨).
- **`src/app/api/generate/route.ts`** (UPDATE) — `mapGeneratorError`가 현재 `MISSING_API_KEY`만 명시(line 43~56), 나머지 기본 502. switch로 확장. `err(code, message, status)` 헬퍼 그대로 사용. `ApiErrorCode`/`ErrorResponse`는 `@/types`.
- **`src/server/config.ts`** (READ) — `GENERATION_CONFIG.timeoutMs = 30_000`.
- **`src/server/generator/GeneratorError.ts`** (READ) — `code: ApiErrorCode`. `TIMEOUT`/`PARSE_FAILED`/`UPSTREAM_FAILED` 모두 `ApiErrorCode`에 존재.
- **`src/app/page.tsx`** (READ, 변경 없음) — 오류 처리: `fetch` 실패 시 `e?.error?.message`를 `errorMessage`로 표시(line 105~106), 입력 state는 컨테이너 보관이라 보존됨. 오류 화면에 "다시 시도"(handleGenerate)·"입력 수정"(form 복귀) 버튼 존재. **수정 불필요**.

### 아키텍처 가드레일 (Architecture §11 Error Handling)

| 상황 | 감지 위치 | 처리 |
|---|---|---|
| API Key 없음 | `claudeGenerator` | `MISSING_API_KEY` 500 + "서버 설정 필요" |
| Claude 호출 실패 | 서버 try/catch | `UPSTREAM_FAILED` 502 + 재시도 경로 |
| 응답 파싱 실패 | `parseResponse` | `PARSE_FAILED` 502 + 재시도 권장 |
| 타임아웃 | `withTimeout` | `TIMEOUT` 504 + 재시도 |

- 모든 서버 메시지 **한국어**(NFR-4). 실패해도 클라이언트 **입력값 보존**(NFR-5).
- 에러는 `ErrorResponse` 단일 형태. 내부 디버그/키/스택 비노출(§5 신뢰 경계).
- `withTimeout`은 §7에 명시된 유틸 — SDK 호출을 감싸 상한 적용, 초과 시 `GeneratorError('TIMEOUT')`.

### 구현 메모

- **abort 처리**: Anthropic SDK `messages.create(body, { signal })`에 `AbortController.signal` 전달 → 타임아웃 시 `controller.abort()`로 실제 요청 취소(고아 요청 방지). withTimeout이 이미 reject한 뒤 abort 예외가 와도 무시됨(프로미스 settle 후).
- **오류 우선순위**: 키 검증(MISSING_API_KEY, 호출 전) → withTimeout(TIMEOUT) → parseResponse(PARSE_FAILED) → 그 외(UPSTREAM_FAILED). `GeneratorError`는 코드 보존, 비-GeneratorError만 UPSTREAM으로 래핑.
- **테스트 프레임워크 없음**: typecheck/lint/build + tsx 직접 실행으로 `withTimeout` 검증(4.1~4.3과 동일). Vitest 도입은 deferred-work.md(Epic 5 전 권장).

### Project Structure Notes

- 신규: `src/server/withTimeout.ts`(서버 전용). Architecture §7에서 claudeGenerator가 사용하는 유틸.
- 명명: `withTimeout`(camelCase 함수). 기존 server 패턴 정렬.

### References

- [Source: _bmad-output/planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md#Story 4.4]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md#11. Error Handling]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md#7. Claude API Integration (withTimeout)]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md#5. Backend / API (코드별 HTTP 매핑)]
- [Source: src/server/generator/claudeGenerator.ts (4.3 — 호출 지점, withTimeout 래핑 대상)]
- [Source: src/app/api/generate/route.ts (mapGeneratorError 확장 대상)]
- [Source: src/app/page.tsx (오류 표시·입력 보존 — 검증 대상)]
- [Source: claude-api 스킬 (messages.create signal/timeout 옵션 확인)]

### 이전 스토리 인텔리전스 (4.1~4.3)

- 4.1 `mapGeneratorError`가 `MISSING_API_KEY`만 처리하고 "4.4에서 세분화"로 남겨둠 → 이 스토리가 완성.
- 4.3 claudeGenerator가 `messages.create` 직접 await → 4.4가 withTimeout 래핑 + 분류 추가. `GENERATION_CONFIG.timeoutMs` 이미 정의·import됨.
- page.tsx는 이미 코드/메시지 무관하게 `e.error.message`를 표시하고 입력을 보존 → 프론트 무변경으로 AC-4.4.3 충족.
- Epic 4 마무리 스토리. 완료 후 Epic 4 전체(4.1~4.4) 코드리뷰 예정.

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Claude Code)

### Debug Log References

- `withTimeout` 직접 실행(tsx, 2026-06-22): 4개 케이스 PASS(ALL_PASS).
- 런타임: mock → 200(회귀 0). `GENERATION_MODE=claude`+더미키 → 502 `{"error":{"code":"UPSTREAM_FAILED","message":"생성 중 문제가..."}}` (내부 메시지 비노출 확인).

### Completion Notes List

- **타임아웃 상한**: `withTimeout`(30초, `GENERATION_CONFIG.timeoutMs`)으로 `messages.create` 래핑 + `AbortController`로 진행 중 요청 실제 취소(고아 요청 방지). 무한 대기 제거(AC-4.4.2).
- **오류 분류 일원화**: claudeGenerator try/catch가 코드 보존(MISSING_API_KEY/TIMEOUT/PARSE_FAILED) + 비-GeneratorError만 UPSTREAM 래핑. 라우트 `mapGeneratorError` switch가 코드별 HTTP+한국어 매핑(500/504/502/502, §11 일치).
- **신뢰 경계**: 응답에 내부 디버그/키/스택 미포함 — `ErrorResponse` 단일 형태의 한국어 사용자 메시지만(AC-4.4.4, 런타임 확인).
- **프론트 무변경**: 입력 보존(NFR-5)·코드별 메시지 표시·재시도/입력수정은 Epic 3(page.tsx) 설계로 이미 충족 → 검증만.
- **Epic 4 완료**: 4.1(키/라우트)→4.2(프롬프트)→4.3(실제 호출/파싱)→4.4(타임아웃/오류)로 Mock→실제 Claude 생성 교체 완성. 유효 키 + `GENERATION_MODE=claude`면 실제 동작. happy-path 실호출 검증은 키 보유자(Kevin) 영역.

### File List

- `src/server/withTimeout.ts` (신규)
- `src/server/generator/claudeGenerator.ts` (수정 — withTimeout + AbortController + try/catch 오류 분류)
- `src/app/api/generate/route.ts` (수정 — mapGeneratorError 전체 코드 switch 확장)

## Change Log

- 2026-06-22 — Story 4.4 구현 완료(status: review). `withTimeout` 유틸(30s 상한+abort) 추가, claudeGenerator에 타임아웃 래핑 + 오류 분류, 라우트 `mapGeneratorError`를 MISSING_API_KEY(500)/TIMEOUT(504)/PARSE_FAILED(502)/UPSTREAM_FAILED(502)로 확장. typecheck/lint/build + withTimeout 4케이스 + mock 회귀 + 분류 런타임 확인 통과. Epic 4 마무리.
