# Deferred Work

## Deferred from: code review of stories 1-1 ~ 2-2 (2026-06-20)

- ~~**CommonFields의 controlled/uncontrolled 하이브리드 잠재 이슈**~~ ✅ **해결 (2026-06-21)** [`blog-ai-writer/src/components/forms/CommonFields.tsx`] — `rawKeywords` 로컬 state가 마운트 시 props(`value.keywords`)로만 초기화되던 문제. `useEffect`로 `value.keywords` 변경 시 로컬 버퍼를 재동기화하되, `parseKeywords(rawKeywords)`와 `value.keywords`가 일치하면 덮어쓰지 않아 입력 중 텍스트("성수동, " 등)는 보존한다. 마운트 유지 중 부모가 키워드를 교체하는 prefill 흐름(후속 Epic)에서도 안전.

- ~~**TypeSelector 카드 테두리의 토큰 의미 불일치**~~ ✅ **해결 (2026-06-21)** [`blog-ai-writer/src/components/TypeSelector.module.css`, `src/app/globals.css`] — 면책 배너용 `--color-notice-border` 재사용을 끊고 중립 토큰 `--color-border`(#d4d4d4)를 `:root`에 도입해 카드 테두리에 연결. `--color-notice-border`는 DisclaimerBanner(본래 의미처)에만 남김.

## Deferred from: Story 4.1 (2026-06-22)

- **테스트 프레임워크(Vitest) 미설치** — 프로젝트에 단위 테스트 러너가 없어 Epic 1~3 및 Story 4.1은 typecheck/lint/build/런타임 curl로 검증했다. Architecture §12가 Vitest를 권장하며 필수 커버 대상(`parseResponse`·`preGenerationGuard`·`postGenerationScan`)이 곧 도입된다. **Story 4.3(응답 파싱) 착수 전 또는 Epic 5 전에 Vitest 셋업 권장** — 파싱 견고성/가드레일은 회귀 테스트 없이는 검증이 약하다(NFR-7). (인프라 결정 / 비차단)

## Deferred from: code review of Epic 4 (stories 4.1~4.4) (2026-06-22)

- **[Low] `parseResponse` JSON 추출이 prose 내 중괄호에 취약** [`blog-ai-writer/src/server/parseResponse.ts` `extractJson`] — 첫 `{`~마지막 `}` 슬라이스 방식이라, 모델이 JSON 앞뒤에 중괄호를 포함한 설명문을 덧붙이면 `JSON.parse`가 실패해 `PARSE_FAILED`(사용자엔 재시도 안내)로 떨어진다. 프롬프트가 "JSON만 출력"을 지시해 실제 위험은 낮다. 개선안: 균형 중괄호 추출 또는 ```json 펜스 우선 파싱. (저우선 견고성 / MVP 허용 / 비차단)

- **[Low] `max_tokens` 절단 시 일반 `PARSE_FAILED`로만 처리** [`blog-ai-writer/src/server/generator/claudeGenerator.ts`] — 응답이 `stop_reason: "max_tokens"`로 잘리면 JSON이 불완전해져 `PARSE_FAILED`가 된다. 본문 1,200~1,800자 + 4종 출력은 8192 토큰 내라 평상시 발생 가능성 낮음. 개선안: `msg.stop_reason` 확인 후 전용 안내/재요청. (저우선 / 비차단)

- **[Dismiss/by-design] titles<3 패딩, 매 호출 Anthropic 클라이언트 생성** — 패딩은 Architecture §7 명시 동작(차단보다 패딩 선택). 클라이언트 재생성은 경량이라 무시. 조치 불요.
