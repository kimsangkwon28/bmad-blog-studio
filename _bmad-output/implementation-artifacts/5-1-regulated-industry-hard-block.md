# Story 5.1: 규제 업종 + 법적 리스크 표현 차단 (Hard Block)

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

운영자(서비스 제공자)로서,
나는 의료·치과·법률·금융·투자·건강기능식품 관련 입력과 "치료·완치·수익보장" 같은 법적 리스크 표현이 들어오면 **Claude 호출 전에 생성 자체를 차단**하고 미지원 사유를 안내하고 싶다,
그래야 규제 리스크를 회피하고 불필요한 API 비용도 발생시키지 않는다.

> 이것은 Epic 5(안전장치 & 가드레일)의 **첫 스토리**이자 2단계 방어의 1단계(Hard Block, 생성 전 차단)다. 우회되면 **심각 결함(NFR-7)**으로 분류되므로 가장 견고하게 구현한다.

## Acceptance Criteria

PRD FR-12 / FR-13(Hard Block), NFR-7 근거. (Epics §Story 5.1, Architecture §10-A)

1. **AC-12.2 — 목록의 설정 분리·확장성**: 금지 카테고리/키워드 목록과 Hard Block 표현 목록이 코드 상수 파일로 분리되어, 코드 로직 수정 없이 항목만 추가하면 확장 가능하다.
   - `src/constants/bannedCategories.ts` → `BANNED_CATEGORIES`
   - `src/constants/bannedPhrases.ts` → `HARD_BLOCK_PHRASES`
2. **Hard Block 대상 정의**: 차단 대상 = ① 규제 업종 카테고리 키워드(의료/법률/금융·투자/건강기능식품) + ② 법적 리스크 표현(`치료·완치·수익보장·대출승인·법률승소`).
3. **AC-12.1 — 차단 + 사유 안내**: 입력이 규제 업종/표현으로 판단되면 생성을 진행하지 않고(경고 후 진행이 아님), **미지원 사유를 한국어로 안내**한다. 응답은 `BLOCKED_CATEGORY` 코드 + HTTP **422**.
4. **AC-12.3 — 생성 호출 전 차단**: 차단은 **`validateInput` 통과 직후, `getGenerator().generate()` 호출 전**에 서버에서 동작한다. 즉 Claude API 비용이 발생하기 전에 막는다.
5. **우회 불가(NFR-7)**: 검사는 **서버**(`route.ts`)에서 수행되어 클라이언트 우회가 불가능하다. 입력의 모든 사용자 자유 텍스트 필드를 검사 대상에 포함해, 키워드가 아닌 다른 필드(예: 메뉴명·장점·강조)에 금지어를 넣어 우회하는 것을 막는다.
6. **기존 동작 무회귀**: 정상(비규제) 입력은 차단 없이 그대로 생성으로 진행되고, 기존 검증/생성/오류 매핑 흐름은 변하지 않는다.

## Tasks / Subtasks

- [ ] **Task 1 — 금지 카테고리 상수 파일 생성** (AC: 1, 2)
  - [ ] `src/constants/bannedCategories.ts` 신규 작성. `BANNED_CATEGORIES` export.
  - [ ] Architecture §10-A의 PRD v2.1 Q5 확정 초기 목록을 그대로 사용:
    - `의료`: `['병원','치과','한의원','성형외과','피부과','시술','치료','약','의약품']`
    - `법률`: `['변호사','소송','형사','민사','고소','합의']`
    - `금융/투자`: `['대출','보험','카드','주식','코인','선물','투자','수익률']`
    - `건강기능식품`: `['건강기능식품','영양제','다이어트약','보충제','효능','완치','치료효과']`
  - [ ] 타입: `{ name: string; keywords: string[] }[]` (필요 시 `src/types`에 `BannedCategory` 추가, 단 상수 파일 로컬 타입으로 충분하면 그대로). 파일 상단에 다른 상수 파일(`structureRules.ts`, `tones.ts`)과 동일한 주석 헤더 스타일 유지.
- [ ] **Task 2 — Hard Block 표현 상수 파일 생성** (AC: 1, 2)
  - [ ] `src/constants/bannedPhrases.ts` 신규 작성. `HARD_BLOCK_PHRASES = ['치료','완치','수익보장','대출승인','법률승소']` export.
  - [ ] 주석으로 "Hard Block(생성 전 차단) 전용. Soft Warning(생성 후, Story 5.2) 표현은 별도이며 동일 파일에 `SOFT_WARNING_PHRASES`로 추가될 예정"임을 명시(향후 5.2 연결 지점 표시).
- [ ] **Task 3 — preGenerationGuard 순수 함수 구현** (AC: 2, 3, 5)
  - [ ] `src/server/guardrails/preGenerationGuard.ts` 신규 작성(디렉터리 `guardrails/`도 신규).
  - [ ] 시그니처: `export function preGenerationGuard(input: DraftInput): BlockedResult | null`
  - [ ] 반환 타입 `BlockedResult = { message: string; category?: string; matched?: string }` — route.ts는 `.message`만 사용하지만, 디버깅/추후 로깅을 위해 매칭된 카테고리/표현을 함께 담는다(단, **응답 메시지에는 내부 매칭 상세를 과도 노출하지 않는다**).
  - [ ] 검사 대상 텍스트 수집: `input.keywords`(배열) + `input.emphasis` + (`restaurant`이면 `placeName/region/menus/visitPurpose/atmosphere/highlights/recommendedFor`) + (`product`이면 `productName/category/pros/usagePurpose/usageContext/recommendedFor/brandOrStore`). 정의된(non-undefined) 문자열만 모아 하나의 검사 문자열로 결합.
  - [ ] 매칭 규칙: `BANNED_CATEGORIES`의 각 keyword와 `HARD_BLOCK_PHRASES`를 **부분 문자열 포함(substring contains)**으로 검사. 대소문자/공백 정규화(한국어라 대소문자 영향 적지만 공백 trim·연속 공백 정리 권장).
  - [ ] 첫 매칭 발견 시 즉시 차단 결과 반환. 매칭 카테고리명을 사유 메시지에 활용. 매칭 없으면 `null` 반환(정상 통과).
  - [ ] 순수 함수 — 부수효과/IO/로그 없음(테스트 용이성, 기존 `validateInput.ts`·`parseResponse.ts` 패턴 일치).
- [ ] **Task 4 — 사용자 안내 메시지(한국어)** (AC: 3)
  - [ ] 차단 메시지는 한국어로, 어떤 종류의 글이 미지원인지 사유를 알려준다. 예: `"의료·법률·금융·투자·건강기능식품 등 규제가 필요한 업종 또는 법적 리스크가 큰 표현(치료·완치·수익보장 등)이 포함되어 현재는 생성을 지원하지 않습니다."`
  - [ ] 매칭된 카테고리명을 메시지에 자연스럽게 반영해도 좋으나(예: "…금융/투자 관련 표현…"), 매칭된 **정확한 입력 키워드 원문을 그대로 노출하지는 않는다**(불필요한 정보 노출 회피).
- [ ] **Task 5 — route.ts에 가드 삽입(UPDATE)** (AC: 3, 4, 6)
  - [ ] `src/app/api/generate/route.ts` 의 기존 placeholder 주석(line 160–162) 위치에 실제 호출을 넣는다:
    ```ts
    const blocked = preGenerationGuard(input);
    if (blocked) return err("BLOCKED_CATEGORY", blocked.message, 422);
    ```
  - [ ] import 추가: `import { preGenerationGuard } from "@/server/guardrails/preGenerationGuard";`
  - [ ] **위치 엄수**: `validateInput` 실패 반환(line 142–148) 다음, `DraftInput input` 조립(line 152–158) 이후, `try { getGenerator()... }`(line 164) **이전**. 검증된 `input`을 검사 대상으로 사용한다.
  - [ ] 기존 `err()` 헬퍼·`BLOCKED_CATEGORY` 코드(이미 `ApiErrorCode`에 존재)를 재사용 — 새 에러 인프라를 만들지 말 것.
- [ ] **Task 6 — 검증(테스트/수동)** (AC: 1–6)
  - [ ] `npm run typecheck` 와 `npm run lint` 통과.
  - [ ] 차단 케이스 수동 확인: 예) 제품 카테고리 "영양제", 맛집 장소명 "○○치과", 강조란에 "완치" 등 → 422 + `BLOCKED_CATEGORY` + 한국어 사유 반환, **Claude 호출이 일어나지 않음**(로그/네트워크로 확인).
  - [ ] 정상 케이스 수동 확인: 일반 맛집/제품 입력 → 차단 없이 생성 진행.
  - [ ] 우회 시도 확인: 금지어를 keywords가 아닌 `menus`/`pros`/`emphasis`에 넣어도 차단되는지 확인(AC-5).
  - [ ] (선택, 아래 "테스트 인프라" 참고) Vitest 도입 시 `preGenerationGuard` 단위 테스트(차단/통과/필드별 우회) 작성 — Architecture §12 테스트 대상에 명시됨.

## Dev Notes

### 이 스토리의 본질

Hard Block은 **생성 전(pre-generation) 차단**이다. Story 5.2(Soft Warning)는 생성 *후* 경고이고, Story 5.3은 면책 *안내*다 — 이 셋을 혼동하지 말 것. 5.1은 **프롬프트(`safetyRules.ts`)나 결과 스캔(`postGenerationScan`)을 건드리지 않는다.** 오직 입력 검사 + route.ts 삽입이다.

> ⚠️ Architecture §10 주의사항(불일치 해소): v1.0에서는 `치료/완치`를 생성 *후* efficacy 경고로 뒀으나, PRD v2.1에서 **Hard Block(생성 전 차단)**으로 확정됐다. 따라서 `치료/완치`는 `HARD_BLOCK_PHRASES`(이 스토리)와 `BANNED_CATEGORIES`(의료/건기식) 소관이며, Story 5.2의 Soft Warning 목록에는 넣지 않는다.

### route.ts 현재 상태 — 정확히 어디에 끼우는가 (UPDATE 파일 분석)

`src/app/api/generate/route.ts`의 `POST` 핸들러는 이미 다음 순서로 동작한다(읽고 보존할 것):

1. JSON 파싱 + `INVALID_INPUT` 방어 (line 80–90)
2. `blogType` 멤버십 검증 (line 94–97)
3. 미신뢰 입력 정규화: `keywords` / `tone` / `restaurant` / `product` / `emphasis` (line 99–133)
4. `validateInput(...)` 재수행 → 실패 시 `INVALID_INPUT` 400 (line 136–148)
5. 깨끗한 `DraftInput input` 재조립 (line 152–158)
6. **← 여기(line 160–162 placeholder)에 `preGenerationGuard` 삽입** ← 이번 스토리
7. `try { getGenerator().generate(input) } catch { mapGeneratorError(e) }` (line 164–172)

**보존해야 할 것**: 신뢰 경계 정규화 로직, `mapGeneratorError`, `err()` 시그니처(`code, message, status`), 응답 형태(`GenerateResponse = { result }`). 가드는 이 흐름에 **추가**일 뿐, 기존 분기를 바꾸지 않는다.

### 이미 존재해 재사용할 것 (바퀴 재발명 금지)

- `ApiErrorCode`에 **`"BLOCKED_CATEGORY"` 이미 정의됨** (`src/types/index.ts` line 96) — 새로 추가하지 말 것.
- `err(code, message, status)` 헬퍼 — `route.ts` 내부에 이미 있음. 그대로 사용.
- `ErrorResponse` 타입 — 이미 있음. 응답은 `{ error: { code, message } }` 형태.
- HTTP 상태 **422** — Architecture §11 에러 표에 `BLOCKED_CATEGORY` → 422로 확정.
- 상수 파일 패턴 — `src/constants/` 의 `structureRules.ts`·`tones.ts`·`outputSchema.ts` 와 동일한 주석 헤더/ export 스타일을 따를 것.
- 순수 함수 패턴 — `src/lib/validateInput.ts`·`src/server/parseResponse.ts` 가 부수효과 없는 순수 함수. `preGenerationGuard`도 동일하게.

### 파일 작업 요약

| 파일 | 작업 | 비고 |
|---|---|---|
| `src/constants/bannedCategories.ts` | **신규** | `BANNED_CATEGORIES` |
| `src/constants/bannedPhrases.ts` | **신규** | `HARD_BLOCK_PHRASES` (5.2의 `SOFT_WARNING_PHRASES`가 추후 합류) |
| `src/server/guardrails/preGenerationGuard.ts` | **신규** | 디렉터리 `guardrails/`도 신규. 순수 함수. |
| `src/app/api/generate/route.ts` | **UPDATE** | placeholder(160–162) → 실제 호출 + import |
| `src/types/index.ts` | (선택) | `BlockedResult`/`BannedCategory` 타입을 여기 둘지 가드 파일 로컬에 둘지는 dev 재량(기존 관례상 공유 계약은 types, 내부 구현 타입은 로컬) |

### 검사 대상 필드 — 우회 방지가 핵심 (NFR-7)

Architecture §10-A는 대표 필드로 "키워드·장소명·제품명·카테고리·강조"를 들지만, **Hard Block의 목적은 우회 불가**다. 사용자가 금지어를 `menus`/`pros`/`atmosphere`/`emphasis` 등 임의 자유 텍스트 필드에 숨겨도 차단돼야 한다. 따라서 `DraftInput`의 **모든 사용자 자유 텍스트 필드**(keywords 배열 + restaurant/product의 모든 string 필드 + emphasis)를 하나로 모아 검사하라. 이는 §10-A 의도(우회 불가)를 코드로 충실히 구현하는 것이며 AC-5의 명시 요구다.

### 매칭 방식

- PRD Q5/Q9 확정: **키워드/카테고리 기반 단순 매칭**(부분 문자열 포함). LLM 기반 정교한 사전 판정은 **Out of Scope**(후속).
- 한국어 substring 매칭이라 false positive 가능성 존재(예: "약"이 "예약"·"약속"에 포함). 초기 목록은 PRD 확정값을 그대로 쓰되, 명백한 과차단이 우려되는 항목은 **dev가 임의로 빼지 말고** Completion Notes에 기록해 Kevin/PM 검토로 넘긴다(목록은 설정으로 분리돼 있으니 추후 조정 용이 — 그것이 AC-12.2의 취지).

### 테스트 인프라 (결정 필요 — 끝의 질문 참고)

현재 리포지토리에는 **테스트 러너가 설치돼 있지 않다**(`package.json`에 vitest/jest 없음, 테스트 파일 0개, `test` 스크립트 없음). Epic 1~4 모두 `typecheck`+`lint`+수동 검증으로 진행됐다. 반면 Architecture §12는 `preGenerationGuard`를 단위 테스트 대상으로 **명시**하고, NFR-7은 우회를 심각 결함으로 본다.

- **기본 방침(이 스토리)**: 기존 프로젝트 관례에 맞춰 `preGenerationGuard`를 **순수 함수로 설계**(언제든 테스트 가능)하고, `typecheck`+`lint`+상기 수동 검증으로 마감한다. Story가 막히지 않도록 한다.
- Vitest 도입 여부는 끝의 "검토 질문"으로 Kevin에게 확인한다(도입 시 Task 6의 선택 항목을 필수로 승격).

### Project Structure Notes

- `src/constants/` (상수), `src/server/` (서버 전용 로직), `src/lib/` (공유 순수 유틸), `src/types/` (공유 타입) 구조가 이미 자리잡음. 가드레일은 Architecture §디렉터리 구조(line 169–172)대로 `src/server/guardrails/` 에 둔다 — 신규 디렉터리지만 계획과 일치.
- import alias `@/` 사용(기존 `route.ts` 가 `@/types`, `@/lib/...`, `@/server/...` 사용). 동일 컨벤션 유지.
- 충돌/변이 없음 — 계획된 소스 트리(Architecture §source-tree item 18)와 정확히 일치한다.

### References

- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 5.1 — 규제 업종 + 법적 리스크 표현 차단 (Hard Block)] (lines 252–261)
- [Source: architecture-blog-auto-writing-2026-06-14.md#10. Guardrails / Safety Architecture — (A) 생성 전 차단(Hard Block) preGenerationGuard()] (lines 700–715, 731–740)
- [Source: architecture-blog-auto-writing-2026-06-14.md#5. 라우트 핸들러 처리 순서] (pseudocode lines 408–433: 가드 삽입 위치 = step 2)
- [Source: architecture-blog-auto-writing-2026-06-14.md#11. Error Handling — 금지 업종 감지 → BLOCKED_CATEGORY 422] (line 749)
- [Source: architecture-blog-auto-writing-2026-06-14.md#12. Testing Strategy — preGenerationGuard 단위 테스트] (line 771)
- [Source: architecture-blog-auto-writing-2026-06-14.md#source-tree item 18] (line 856)
- [Source: src/app/api/generate/route.ts] (현행 핸들러, placeholder 주석 line 160–162)
- [Source: src/types/index.ts] (`ApiErrorCode` 의 `BLOCKED_CATEGORY` line 96, `ErrorResponse` line 86–91)
- PRD FR-12 / FR-13(Hard Block), NFR-7(우회 시 심각 결함)

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Claude Code, 2026-06-27)

### Debug Log References

`npm run typecheck` ✅ · `npm run lint` ✅ (No ESLint warnings or errors)

### Completion Notes List

- `preGenerationGuard`를 순수 함수로 구현(부수효과 없음). route.ts의 `validateInput` 통과 직후 ·
  `getGenerator().generate()` 호출 전에 삽입(AC-12.3). 기존 `err()`·`BLOCKED_CATEGORY`(422) 재사용.
- 우회 방지(NFR-7/AC-5): `DraftInput`의 모든 사용자 자유 텍스트 필드(keywords + restaurant/product
  전 string 필드 + emphasis)를 하나로 모아 substring 검사. menus/pros/emphasis 등에 금지어를 숨겨도 차단.
- ⚠️ **과차단(false positive) 검토 필요 — PM/Kevin 확인 요청**: 한국어 substring 포함 매칭 특성상
  의료 카테고리의 `"약"`은 `"예약"·"약속"·"새우장"(X)`… 류 일반어에 포함되어 정상 입력을 과차단할 수 있다.
  PRD v2.1 Q5 확정 목록이라 dev가 임의 삭제하지 않고 그대로 두었음(AC-12.2 취지대로 목록은 설정 분리됨).
  운영 중 과차단이 확인되면 `bannedCategories.ts`의 `"약"`을 더 구체적 표현(`"의약품"`은 이미 존재)으로
  좁히는 조정을 권장.
- 테스트 인프라(Vitest) 미도입 유지 — 기존 Epic 1~4 관례(typecheck+lint+수동) 따름. 순수 함수로
  설계해 추후 단위 테스트 도입 시 즉시 테스트 가능(Architecture §12).

### File List

- `src/constants/bannedCategories.ts` (신규) — `BANNED_CATEGORIES`
- `src/constants/bannedPhrases.ts` (신규) — `HARD_BLOCK_PHRASES`
- `src/server/guardrails/preGenerationGuard.ts` (신규) — 순수 함수 가드
- `src/app/api/generate/route.ts` (수정) — import + 가드 호출 삽입
