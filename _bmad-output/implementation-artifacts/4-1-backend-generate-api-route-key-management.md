---
baseline_commit: c8084223e7fb3e08471727fb937206a64408c1b8
---

# Story 4.1: 백엔드 생성 API 라우트 + 키 관리

Status: review

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

개발자로서,
프론트가 호출할 백엔드 생성 엔드포인트와 Claude 생성기 골격(키 관리 포함)을 원한다,
그래서 API 키를 클라이언트에 노출하지 않으면서 Epic 4의 실제 생성(4.2 프롬프트 · 4.3 교체 · 4.4 오류처리)을 얹을 토대를 만들기 위해서다.

## 컨텍스트 & 범위 경계 (반드시 먼저 읽을 것)

`POST /api/generate` 라우트 자체는 **이미 Story 3.4에서 존재**한다(`src/app/api/generate/route.ts`). 이 스토리는 라우트를 새로 만드는 게 아니라 **Claude 연결 토대 + 키 관리 + 오류 매핑 골격**을 추가한다.

**이 스토리(4.1)의 범위 (DO):**
- `@anthropic-ai/sdk` 의존성 설치
- `server/config.ts` — 모델·파라미터·타임아웃 상수 한 곳에 분리 (Architecture §7)
- `GeneratorError` 클래스 — `ApiErrorCode`를 코드로 운반 (서버 내부 오류 표현)
- `server/generator/claudeGenerator.ts` — **골격**: `ANTHROPIC_API_KEY` 미설정 시 `GeneratorError('MISSING_API_KEY')` throw, 키 있으면 Anthropic 클라이언트 인스턴스화까지. 프롬프트 빌드/응답 파싱 자리는 **명시적 TODO(Story 4.2/4.3)**로 둔다.
- `server/generator/index.ts` — `GENERATION_MODE` 분기 활성화(claude ↔ mock 선택자 연결)
- `route.ts` — generator 오류를 `GeneratorError.code`로 매핑하는 `mapGeneratorError` 도입. **최소 `MISSING_API_KEY` → 500** 을 한국어 메시지로 반환. (전체 오류 분류 세분화는 4.4)
- `.env.example`은 이미 존재 — 변경 불필요(확인만).

**이 스토리(4.1)가 건드리지 않는 것 (DON'T — 후속 스토리):**
- 프롬프트 빌더(`buildPrompt`, `server/prompts/**`) → **Story 4.2**
- 실제 `messages.create` 호출 + `parseResponse` + Mock→실제 교체 + 결과 화면 연결 → **Story 4.3**
- `withTimeout`/타임아웃·네트워크 오류 세분화(`UPSTREAM_FAILED`/`PARSE_FAILED`/`TIMEOUT`) → **Story 4.4**
- `GENERATION_MODE` 기본값을 `claude`로 바꾸는 것 → 사용자가 4.3 완료 후 수동으로 `.env.local`에서 전환. **기본은 `mock` 유지.**

> 핵심: 4.1을 끝낸 직후에도 `GENERATION_MODE=mock`(기본)에서 앱은 **현재와 100% 동일하게 동작**해야 한다(회귀 0). claude 경로는 키 검증까지만 살아있고, 프롬프트/파싱은 4.2/4.3에서 채운다.

## Acceptance Criteria

(출처: epics §Story 4.1 / PRD FR-14 / Architecture §5·§7·§13)

1. **AC-4.1.1** — `POST /api/generate`가 입력을 받아 결과를 반환한다. (기존 Story 3.4 동작이 회귀 없이 유지된다. `GENERATION_MODE=mock`에서 mock 결과 반환.)
2. **AC-4.1.2** — Claude API 키는 환경변수(`ANTHROPIC_API_KEY`, 서버 전용)로만 관리되고, 클라이언트 번들/네트워크 응답/로그에 평문 노출되지 않는다. (`NEXT_PUBLIC_` 접두사 금지. 키는 `server/**` 또는 `route.ts`에서만 읽는다.)
3. **AC-4.1.3** — `GENERATION_MODE=claude`인데 `ANTHROPIC_API_KEY`가 미설정이면, 생성기는 `MISSING_API_KEY`로 분류되는 오류를 던지고, 라우트는 **HTTP 500 + 한국어 안내 메시지**(예: "서버에 API 키가 설정되지 않았습니다. 관리자에게 문의하세요.")를 반환한다. 키나 스택트레이스를 응답에 포함하지 않는다.
4. **AC-4.1.4** — 모델 설정(`model`, `maxTokens`, `temperature`, `timeoutMs`, `useStructuredJson`, `useAssistantPrefill`)은 `server/config.ts` 한 곳에 상수로 분리된다(Architecture §7 확정값과 일치). 모델 기본값은 `process.env.CLAUDE_MODEL ?? 'claude-sonnet-4-6'`.
5. **AC-4.1.5** — `getGenerator()`가 `process.env.GENERATION_MODE === 'claude'`이면 `claudeGenerator`, 아니면 `mockGenerator`를 반환한다. 두 구현 모두 동일한 `DraftGenerator` 인터페이스(`generate(input): Promise<DraftResult>`)를 만족한다.
6. **AC-4.1.6** — `npm run build`(또는 typecheck) + `npm run lint`가 통과한다. claude 경로 미완성 부분은 컴파일 오류 없이 명시적 TODO로 표시된다.

## Tasks / Subtasks

- [x] **Task 1 — Anthropic SDK 설치** (AC: 4.1.4, 4.1.5)
  - [x] `npm install @anthropic-ai/sdk` → `^0.105.0` 설치. `package.json`/lockfile 갱신.
  - [x] import 경로 `import Anthropic from "@anthropic-ai/sdk";` (기본 export) 확인.
- [x] **Task 2 — `server/config.ts` 생성** (AC: 4.1.4)
  - [x] `GENERATION_CONFIG` 상수 export. Architecture §7 확정값과 일치(`model`/`maxTokens: 8192`/`temperature: 0.7`/`timeoutMs: 30_000`/`useStructuredJson`/`useAssistantPrefill`). `as const`.
  - [x] 서버 전용 파일 주석 명시.
- [x] **Task 3 — `GeneratorError` 도입** (AC: 4.1.3)
  - [x] `server/generator/GeneratorError.ts` — `code: ApiErrorCode` 운반. `@/types`의 `ApiErrorCode` 재사용.
- [x] **Task 4 — `claudeGenerator.ts` 골격** (AC: 4.1.2, 4.1.3, 4.1.5)
  - [x] `server/generator/claudeGenerator.ts` — `DraftGenerator` 구현.
  - [x] 키 미설정 시 `throw new GeneratorError("MISSING_API_KEY")`.
  - [x] 키 있으면 `new Anthropic({ apiKey })` 인스턴스화.
  - [x] 프롬프트/호출/파싱 자리는 `TODO(Story 4.2)`/`TODO(Story 4.3)` 주석 + 임시 `UPSTREAM_FAILED` throw(키/민감정보 미포함). 기본 mock이라 평상시 미실행.
  - [x] 서버 전용 주석 명시.
- [x] **Task 5 — 선택자 분기 활성화** (AC: 4.1.5, 4.1.1)
  - [x] `index.ts` → `return process.env.GENERATION_MODE === "claude" ? claudeGenerator : mockGenerator;`.
- [x] **Task 6 — 라우트 오류 매핑** (AC: 4.1.3, 4.1.1)
  - [x] `route.ts`에 `mapGeneratorError(e)` 도입. `MISSING_API_KEY` → 500 + 한국어 안내, 그 외 → `UPSTREAM_FAILED` 502. 내부 `e.message`(키/스택)는 응답에 미포함.
  - [x] Epic 5 자리 주석(preGenerationGuard/postGenerationScan) 보존.
- [x] **Task 7 — 검증** (AC: 4.1.6, 4.1.1)
  - [x] `npm run typecheck`(exit 0) + `npm run lint`(0 warnings) + `npm run build`(성공) 통과.
  - [x] 런타임 확인 — TEST1: 기본 mock 모드 `POST /api/generate` → 200 + `DraftResult`(회귀 0). TEST2: `GENERATION_MODE=claude`+키없음 → 500 `MISSING_API_KEY`(한국어).
  - [x] 빌드 출력상 `/api/generate`=0B 클라이언트 JS(ƒ Dynamic) → SDK·키 클라이언트 미노출 확인(AC-4.1.2).
  - 단위테스트: 프로젝트에 테스트 프레임워크 미설치(Epic 1~3 동일) → typecheck/lint/build/런타임 curl로 검증. Vitest 도입은 후속(deferred-work.md, Story 4.3 전 권장).

## Dev Notes

### 현재 코드 상태 (수정 대상 파일 — 구현 전 반드시 정독)

- **`src/app/api/generate/route.ts`** (UPDATE) — Story 3.4 라우트. 미신뢰 입력 정규화 → `validateInput` 재검증 → `getGenerator().generate(input)` → `{ result }` 반환. 현재 `catch`는 **모든** 오류를 `UPSTREAM_FAILED` 502로 뭉뚱그린다(line 128~135). 이 스토리는 여기에 `MISSING_API_KEY` 분기를 추가한다. **보존 필수**: 신뢰 경계 정규화 로직(line 51~117), Epic 5 자리 주석(line 119~121, 125).
- **`src/server/generator/index.ts`** (UPDATE) — 현재 무조건 `mockGenerator` 반환. line 6의 `// Epic 4: import { claudeGenerator }`와 line 9~10 주석이 정확한 교체 지점. 그대로 따르면 됨.
- **`src/server/generator/DraftGenerator.ts`** (READ, 변경 없음) — 계약: `generate(input: DraftInput): Promise<DraftResult>`. claudeGenerator가 이걸 구현.
- **`src/server/generator/mockGenerator.ts`** (READ, 변경 없음) — `DraftGenerator` 구현 레퍼런스. 동일 패턴/주석 스타일을 claudeGenerator에 맞출 것.
- **`src/types/index.ts`** (READ, 변경 없음) — `DraftInput`, `DraftResult`, `ApiErrorCode`(이미 `MISSING_API_KEY`/`PARSE_FAILED`/`TIMEOUT` 포함, line 94~100), `ErrorResponse` 정의됨. **새 타입 추가 불필요** — 전부 존재함.
- **`.env.example`** (READ) — 이미 `ANTHROPIC_API_KEY=` / `CLAUDE_MODEL=` / `GENERATION_MODE=mock` 포함. 변경 불필요.

### 아키텍처 가드레일 (반드시 준수)

- **서버 전용 경계** (Architecture §2): `server/**`는 클라이언트에서 import 금지. 키는 `process.env.ANTHROPIC_API_KEY`로 **서버 코드에서만** 읽는다. `NEXT_PUBLIC_` 접두사 절대 금지(붙이면 번들에 노출됨).
- **모델 파라미터 단일 출처** (Architecture §7, NFR-6): 모델/토큰/온도/타임아웃은 `server/config.ts` 한 곳. 하드코딩 분산 금지.
- **temperature/top_p 동시 조정 금지**: `temperature: 0.7`만 사용(§7 주석).
- **structured JSON 우선 / assistant prefill 미사용** (PRD v2.1 Q10 확정): config 플래그로 명시. 실제 적용은 4.2/4.3.
- **오류 코드 → HTTP 매핑** (Architecture §5 표): `MISSING_API_KEY`→500, `UPSTREAM_FAILED`→502, `PARSE_FAILED`→502, `TIMEOUT`→504, `BLOCKED_CATEGORY`→422, `INVALID_INPUT`→400. 이 스토리는 `MISSING_API_KEY`(500)만 추가, 나머지 502는 4.4에서 세분화.
- **회귀 금지**: `GENERATION_MODE` 기본(mock)에서 결과 화면(Epic 3.2)·복사·재생성·피드백 흐름 그대로 동작해야 함.

### Anthropic SDK 사용 메모 (Claude API 연동)

> 정확한 SDK API/모델 ID/파라미터는 dev 단계에서 **`claude-api` 스킬 레퍼런스**로 최종 확인할 것(이 프로젝트는 Anthropic/Claude를 직접 연동하므로 해당 트리거 대상).

- 패키지: `@anthropic-ai/sdk` (기본 export `Anthropic`).
- 클라이언트: `new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })`.
- 호출 형태(4.3에서 실제 사용): `client.messages.create({ model, max_tokens, temperature, system, messages: [{ role: 'user', content }] })`.
- 모델 ID: `claude-sonnet-4-6` (Architecture/PRD 확정값. config 기본값과 일치).
- 4.1에서는 **클라이언트 인스턴스화 + 키 검증까지만**. `messages.create`는 호출하지 않음(프롬프트가 4.2에 없음).

### Project Structure Notes

- 신규 파일: `src/server/config.ts`, `src/server/generator/claudeGenerator.ts`, `src/server/generator/GeneratorError.ts` — 모두 Architecture §2 폴더구조(`server/` 서버 전용, `server/generator/`)와 정렬됨.
- 파일 생성 순서: Architecture §15 item 14 — `config.ts` → `claudeGenerator.ts` 골격. (item 16 = parseResponse + route claude 사용은 Story 4.3.)
- 명명: 기존 generator 파일은 camelCase 파일명(`mockGenerator.ts`) + PascalCase 인터페이스 파일(`DraftGenerator.ts`). `GeneratorError.ts`(클래스=PascalCase), `claudeGenerator.ts`(인스턴스=camelCase) 컨벤션 유지.

### References

- [Source: _bmad-output/planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md#Story 4.1]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md#5. Backend / API Architecture]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md#7. Claude API Integration Architecture (Epic 4)]
- [Source: _bmad-output/planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md#13. Environment Variables / #15. Implementation Order item 14]
- [Source: PRD-blog-auto-writing-2026-06-14.md#FR-14 (API 키 서버 관리)]
- [Source: src/app/api/generate/route.ts (Story 3.4 라우트 — UPDATE 대상)]
- [Source: src/server/generator/index.ts (선택자 — UPDATE 대상)]
- [Source: claude-api 스킬 (SDK/모델/파라미터 최종 확인)]

### 이전 스토리 인텔리전스 (Epic 3)

- 라우트(3.4)는 이미 강한 **신뢰 경계 정규화**를 갖춤(미신뢰 입력을 타입가정 없이 정규화 후 검증). 최근 커밋 `c808422 fix(epic-3): harden /api/generate input boundary`가 이를 보강. claude 연동 시 이 정규화 산출물(`DraftInput`)만 생성기에 전달되므로 생성기는 입력을 신뢰해도 됨.
- 생성기 교체 척추(`DraftGenerator` 인터페이스)가 Story 3.1에서 의도적으로 설계됨 → 4.1은 인터페이스를 **구현만** 추가하면 되고 호출부(라우트·결과화면)는 무변경.
- 동기 in-flight 가드(`inFlightRef`)·응답 형태 방어(`titles.length !== 3`)는 클라이언트(page.tsx)에 이미 있음 → 서버 변경이 클라이언트 계약을 깨지 않도록 `DraftResult` 형태 유지.

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Claude Code)

### Debug Log References

- 런타임 검증(`next start` + curl, 2026-06-22):
  - TEST1 (기본/mock): `POST /api/generate` → HTTP 200, body에 `result.titles`(3개)·`result.body` 정상.
  - TEST2 (`GENERATION_MODE=claude`, 키 없음): → HTTP 500, `{"error":{"code":"MISSING_API_KEY","message":"서버에 API 키가 설정되지 않았습니다. 관리자에게 문의하세요."}}`.
- `npm run build` 라우트 요약: `/api/generate` = 0 B 클라이언트 JS(ƒ Dynamic), 홈 7.34 kB(SDK 미번들).

### Completion Notes List

- **범위 준수**: 4.1은 키 관리 + config + claudeGenerator 골격 + `MISSING_API_KEY` 매핑까지만. 프롬프트(4.2)·실제 호출/파싱·Mock 교체(4.3)·오류 세분화(4.4)는 명시적 TODO로 남김.
- **회귀 0**: 기본 `GENERATION_MODE`(미설정/mock)에서 Epic 3 흐름(결과·복사·재생성·피드백) 그대로 동작. claude 경로는 사용자가 `.env.local`에서 전환 + 4.3 완료 후에야 실제 생성.
- **키 비노출**: 키는 `server/**`에서만 `process.env.ANTHROPIC_API_KEY`로 읽음. 빌드 산출물상 `/api/generate`가 서버 전용(0 B client)이라 SDK/키가 클라이언트 번들에 포함되지 않음(AC-4.1.2).
- **claudeGenerator 골격의 임시 throw**: 키 검증 통과 후 `UPSTREAM_FAILED`로 throw(내부 디버그 메시지에 키/스택 미포함). 기본 mock이라 평상시 실행 경로 아님 — 4.3에서 `messages.create`+`parseResponse`로 대체.
- **테스트 프레임워크 부재**: 프로젝트에 Vitest 등 미설치(Epic 1~3과 동일 관행). 신규 프레임워크 도입은 프로젝트 전역 결정이라 본 스토리 범위 밖으로 두고 deferred-work에 기록 — Story 4.3(parseResponse)·Epic 5(guardrails) 전 도입 권장.

### File List

- `package.json` (수정 — `@anthropic-ai/sdk ^0.105.0` 추가)
- `package-lock.json` (수정)
- `src/server/config.ts` (신규)
- `src/server/generator/GeneratorError.ts` (신규)
- `src/server/generator/claudeGenerator.ts` (신규)
- `src/server/generator/index.ts` (수정 — GENERATION_MODE 분기 활성화)
- `src/app/api/generate/route.ts` (수정 — mapGeneratorError 도입, MISSING_API_KEY 500 매핑)

## Change Log

- 2026-06-22 — Story 4.1 구현 완료(status: review). Anthropic SDK 설치, `server/config.ts`·`GeneratorError`·`claudeGenerator` 골격 추가, generator 선택자 GENERATION_MODE 분기 활성화, 라우트 `MISSING_API_KEY`(500) 오류 매핑. typecheck/lint/build/런타임 curl 검증 통과. 회귀 0(기본 mock 유지).
