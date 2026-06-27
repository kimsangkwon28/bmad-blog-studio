# Story 7.2: Claude Vision 호출 + 본문 반영

Status: done

## Story

사용자로서,
나는 사진 속 음식·공간·분위기가 글에 녹아들길 원한다,
그래야 더 구체적이고 진짜 같은 초안을 얻는다.

> Epic 7 두 번째 스토리. 7.1이 사진을 payload(base64)로 보냈고, 7.2는 그 사진을 **실제로 Claude Vision에 전송**해 본문에 반영한다. 인터리브 결과(blocks)는 7.3.

## Acceptance Criteria

PRD FR-17 근거. (Epics §Story 7.2, Architecture §7·§8·§9)

1. **AC-17.5 — image content 블록 전송**: `claudeGenerator.ts`가 image content 블록(base64) + 텍스트를 함께 Vision 모델에 전송한다. 형식: `{ type:"image", source:{ type:"base64", media_type, data } }`를 user 메시지 content 배열에 텍스트와 함께 넣는다(claude-api 레퍼런스 확정 포맷).
2. **AC-17.2 — 본문 반영**: Vision 분석 결과가 본문에 반영된다(텍스트-only 대비 사진 디테일이 드러남).
3. **AC-17.3 — graceful 폴백**: 사진 전송/분석 실패 시 텍스트 입력만으로 생성을 이어가고 서버에 사유를 남긴다(전체 실패로 떨어지지 않음).
4. **AC-2.2 — 환각 억제**: 확신할 수 없는 디테일은 단정하지 않도록 프롬프트가 지시한다.
5. **무회귀**: 사진이 없으면 기존 텍스트-only 호출과 동일(content는 문자열 그대로).

## Tasks / Subtasks

- [ ] **Task 1 — claudeGenerator image content 블록** (AC: 1, 5)
  - [ ] `input.images`가 있으면 user 메시지 content를 배열로 구성: image 블록들 + `{type:"text", text: prompt.user}`. 없으면 기존처럼 문자열 content.
  - [ ] media_type/data는 `ImageInput`에서 매핑. base64는 로그에 남기지 않는다(NFR-10).
- [ ] **Task 2 — buildPrompt Vision 지시 + 환각 억제** (AC: 2, 4)
  - [ ] `buildPrompt.ts`에 사진이 있을 때만 "첨부 사진을 참고해 본문에 자연스럽게 반영하되, 확신할 수 없는 디테일은 단정하지 말라"는 지시를 system에 추가. storeProfile과 같은 단일 합류 지점 패턴.
- [ ] **Task 3 — config Vision 메모** (AC: 1)
  - [ ] `server/config.ts`에 Vision 사용/이미지 제약을 주석/상수로 명시(모델은 이미 vision-capable인 claude-sonnet-4-6).
- [ ] **Task 4 — graceful 폴백** (AC: 3)
  - [ ] 이미지 포함 호출이 실패하면 1회 한정 텍스트-only로 재시도. 둘 다 실패해야 GeneratorError. 폴백 발생 시 서버 콘솔에 사유 기록(base64 제외).
- [ ] **Task 5 — 정책 주석 정리**
  - [ ] `imageConstraints.ts`의 "외부 전송 없음(NFR-3)" 주석을 Vision 전송(NFR-3 철회·NFR-10 준수)으로 갱신.
- [ ] **Task 6 — 검증**
  - [ ] `npm run typecheck` · `npm run lint` 통과. 사진 없는 경로 무회귀 확인.

## Dev Notes

### Vision 포맷(claude-api 레퍼런스 확정)
```ts
content: [
  { type: "image", source: { type: "base64", media_type: "image/jpeg", data: "<base64>" } },
  { type: "text", text: prompt.user },
]
```
- 모델 `claude-sonnet-4-6`은 image input 지원(레퍼런스 확인). 모델 변경 불필요.
- 기존 `extractText`·`parseResponse`·`withTimeout` 흐름은 그대로 — content 구성만 분기.

### 재사용/경계
- `GENERATION_CONFIG`(config.ts) 재사용. `buildPrompt`는 순수 함수 유지. 인터리브 blocks(7.3)는 다음 스토리 — 7.2는 본문 반영까지.

### 파일 작업 요약

| 파일 | 작업 |
|---|---|
| `src/server/generator/claudeGenerator.ts` | UPDATE — image content 블록 + graceful 폴백 |
| `src/server/prompts/buildPrompt.ts` | UPDATE — Vision 지시·환각 억제 |
| `src/server/config.ts` | UPDATE — Vision 메모 |
| `src/lib/imageConstraints.ts` | UPDATE — 정책 주석 갱신 |

### References
- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 7.2] (lines 326–335)
- [Source: architecture §7·§9 Vision 호출 의사코드] (lines 518–524)
- claude-api 레퍼런스: Vision base64 image content block 포맷, claude-sonnet-4-6 image_input 지원
- PRD FR-17 / AC-17.2·17.3·17.5 / AC-2.2 / NFR-10

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Claude Code, 2026-06-27)

### Debug Log References

`npm run typecheck` ✅ · `npm run lint` ✅ · claude-api 레퍼런스로 Vision 포맷·모델 지원 확인

### Completion Notes List

- claude-api 레퍼런스 확인: base64 image content block = `{type:"image", source:{type:"base64",
  media_type, data}}`을 user content **배열**에 텍스트와 함께. 모델 `claude-sonnet-4-6`은 image input 지원
  → 모델 변경 불필요.
- `buildUserContent`: 사진 있으면 image 블록 + `{type:"text"}` 배열, 없으면 문자열(무회귀). `ImageInput`의
  mediaType/dataBase64를 그대로 매핑.
- graceful 폴백(AC-17.3): 1차 사진 포함 호출 실패 시 텍스트-only로 1회 재시도. **TIMEOUT은 사진과 무관**
  하므로 폴백하지 않고 전파(불필요한 중복 호출 회피). 폴백 발생 시 서버 콘솔에 사유만 기록(base64 미기록, NFR-10).
- buildPrompt: 사진 있을 때만 system에 "[사진 반영]" 지시 + 환각 억제(확신 못 하는 브랜드·가격·원산지 등
  단정 금지, AC-2.2). storeProfile과 동일한 단일 합류 지점 패턴.
- config에 `visionEnabled` 메모, imageConstraints 주석을 NFR-3 철회 반영으로 갱신(7.1 플래그 해소).
- ⚠️ 폴백 시 사용자 대면 한국어 안내(AC-17.3의 "안내")는 현재 서버 로그까지만 — 결과는 정상 반환된다.
  Warning 타입이 Soft Warning 전용 union이라 폴백 통지 타입이 없어서다. 후속에 통지 채널(예: GenerateResponse에
  notice 필드) 추가를 권장. 기능 동작(폴백 자체)은 충족.

### File List

- `src/server/generator/claudeGenerator.ts` (수정) — image content 블록 + graceful 폴백
- `src/server/prompts/buildPrompt.ts` (수정) — Vision 지시·환각 억제
- `src/server/config.ts` (수정) — `visionEnabled` 메모
- `src/lib/imageConstraints.ts` (수정) — NFR-3 철회 주석 갱신
