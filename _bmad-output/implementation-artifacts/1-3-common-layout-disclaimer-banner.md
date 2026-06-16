---
story_id: "1.3"
story_key: "1-3-common-layout-disclaimer-banner"
title: "공통 레이아웃 + 초안/면책 안내 배너"
epic: "Epic 1 — 프로젝트 기반 & 글 유형 선택"
status: review
baseline_commit: 16b7da22fd9c81e39424b759364ed22e845c6a29
priority: Should
created: 2026-06-16
author: John (PM)
source_prd: ../planning-artifacts/prd/PRD-blog-auto-writing-2026-06-14.md          # v2.1 (FR-13 / AC-13.1)
source_epics: ../planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md  # v2.1 (Story 1.3)
source_architecture: ../planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md  # v2.0 (§2·§4·§15)
prev_story: ./1-2-blog-type-selection.md
intended_consumer: Codex (구현 에이전트)
---

# Story 1.3 — 공통 레이아웃 + 초안/면책 안내 배너

## 1. Story ID
`1.3` (key: `1-3-common-layout-disclaimer-banner`)

## 2. Story Title
공통 레이아웃 + 초안/면책 안내 배너 (`DisclaimerBanner` 상수화 + 전 화면 고정 노출)

## 3. User Story
**사용자로서**, 이 도구의 결과가 "최종 글"이 아니라 **직접 수정해야 하는 "초안"** 임을 **처음부터, 모든 화면에서** 알고 싶다.
**그 이유는** 결과에 대한 기대치를 맞추고("초안이다 / 직접 확인·수정 필요 / 상위노출 비보장"), 잘못된 기대를 갖지 않기 위해서다.

## 4. Context

이 Story는 Epic 1의 **세 번째이자 마지막** Story로, "걷는 골격(Epic 1)"에 **포지셔닝(초안·비보장)을 처음부터 박는** 단계다. 새로운 기능 화면을 추가하지 않는다. 대신 Story 1.1이 홈에 **하드코딩**해 둔 면책 문구와 Story 1.2가 `select`/`form` 위에 **그대로 유지**해 둔 면책 문구를, **상수 1곳 + 컴포넌트 1개로 승격**하고 **`layout.tsx`에 장착해 전 화면에 고정 노출**한다.

- **선행 Story (1.1 → 1.2)**:
  - Story 1.1이 `app/page.tsx`에 면책 안내를 **하드코딩**했고("결과는 초안이며…", "검색 상위노출을 보장하지 않습니다"), Dev Notes에서 **"Story 1.3에서 `constants/disclaimers.ts`로 상수화하고 `DisclaimerBanner`로 승격, `layout.tsx`에 장착"** 을 명시했다.
  - Story 1.2는 `page.tsx`를 `'use client'` 상태 머신(`select` ↔ `form`)으로 바꾸면서 면책 `notice` 문구를 **글자 한 자도 바꾸지 않고** 보존했다(충돌 방지). Dev Notes도 "1.2가 `notice`를 손대지 않았으므로 1.3이 충돌 없이 리팩터 가능"이라고 인계했다.
  - **현재 면책 문구의 단일 출처는 `app/page.tsx`의 `<p className={styles.notice}>` 블록**(아래 §8.6에 원문). 이 한 곳을 상수+컴포넌트로 옮긴다.
- **확정 스택** (Architecture §1): Next.js 14+ (App Router), TypeScript `strict: true`, **CSS Modules**. 상태관리 라이브러리·CSS 프레임워크 도입 금지.
- **배너의 집(layout)** (Architecture §4): "`DisclaimerBanner`는 `layout.tsx`에 두어 **전 화면 노출**, 결과 화면에서 한 번 더 강조(Story 5.3)." → 이번 Story는 **layout 장착(전 화면 노출)** 까지. 결과 화면 강조는 Story 5.3 소관.
- **왜 상수로 분리하나** (NFR-6 + Epic Implementation Notes): 면책/비보장 문구를 `constants/disclaimers.ts` **한 곳**에 모아 두면, **Story 5.3(상위노출 비보장 안내 & 초안 면책 확정)이 같은 상수를 재사용**한다("안내 문구는 Story 1.3의 상수를 재사용한다" — Epic Story 5.3). 문구를 컴포넌트·화면에 하드코딩하지 않는다.
- **MVP 경계**: 이 Story는 **정적 안내 문구**만 다룬다. 실제 금지어/과장 표현 감지(Soft Warning, `WarningBanner`)는 Epic 5(Story 5.2) 소관이며 여기서 만들지 않는다.

## 5. Scope (이 Story에서 구현할 것)

1. **`constants/disclaimers.ts`** 신규 — 면책·비보장 문구를 상수로 정의(초안 안내 / 상위노출 비보장). Story 5.3이 재사용할 수 있게 **개별 문구 + 요약 문자열**을 함께 export. (NFR-6)
2. **`components/DisclaimerBanner.tsx`** 신규 — `DISCLAIMERS` 상수를 읽어 면책 안내를 렌더하는 **표시 전용(프레젠테이션) 컴포넌트**. 상태·이벤트 없음 → **서버 컴포넌트**(`'use client'` 불필요).
3. **`components/DisclaimerBanner.module.css`** 신규 — 배너 스타일(CSS Modules). 기존 `globals.css`의 `--color-notice-*` 토큰 재사용.
4. **`app/layout.tsx` 수정** — `<body>` 안 `{children}` **상단에 `<DisclaimerBanner />` 장착**(전 화면 고정 노출). (선택·권장: 하단 footer 안내도 동일 상수로 1줄.)
5. **`app/page.tsx` 수정(회귀 정리)** — Story 1.1/1.2가 남긴 **하드코딩 면책 `<p className={styles.notice}>` 블록을 제거**(이제 layout 배너가 책임). 제거로 인한 **중복 노출 방지**가 이 Story의 핵심 정합성 포인트.
6. **`app/page.module.css` 수정(선택)** — 더 이상 쓰지 않는 `.notice` 스타일 정리(데드 CSS 제거). 다른 클래스(`.title/.subtitle/.status/.formPlaceholder/.selectedType/.backButton`)는 **보존**.
7. 한글 UTF-8 정상 표시 유지. `npx tsc --noEmit` / `build` / `lint` 게이트 통과.

## 6. Out of Scope (이 Story에서 제외)

- **실제 금지어/과장 표현 감지 로직**(Soft Warning) 및 `components/result/WarningBanner.tsx` — **Epic 5 / Story 5.2**.
- **결과 화면에서의 면책 강조**(상위노출 비보장 재노출) — **Story 5.3** (이번에 만든 `disclaimers.ts` 상수를 거기서 재사용).
- **약관/개인정보 처리방침 페이지** — MVP 제외(Epic Story 5.3 Out of Scope).
- **상태 머신 변경**(`ScreenState` 전환·`loading/result/error` 분기) — 1.3은 레이아웃/배너만, `page.tsx`의 상태 로직은 건드리지 않는다(면책 `notice` 블록 제거만).
- **면책 문구 자체의 의미 변경** — 기존 핵심 문구("결과는 초안이며 직접 확인·수정이 필요합니다", "검색 상위노출을 보장하지 않습니다")는 **상수로 옮기되 의미를 바꾸지 않는다**(회귀).
- **유형 선택/입력 폼/생성/복사/피드백** — 각 소관 Epic.

> **중요**: 이 Story는 "문구를 한 곳으로 모으고 전 화면에 한 번만 보이게" 하는 리팩터 + 장착이다. **같은 문구가 두 번 보이면(layout 배너 + page.tsx 잔존 notice) 회귀 결함**이다.

## 7. Acceptance Criteria

- **AC-1** 면책/비보장 문구가 **`constants/disclaimers.ts` 상수**에 정의되고, `DisclaimerBanner.tsx`·`layout.tsx`·`page.tsx` 어디에도 면책 문구가 **하드코딩되어 있지 않다**. 문구 수정이 상수 한 곳에서 가능하다. (Epic 1.3 AC / NFR-6)
- **AC-2** `DisclaimerBanner`가 **`layout.tsx`에 장착**되어 **모든 화면(`select`·`form` 및 이후 추가될 모든 상태)에서 고정 노출**된다. (Epic 1.3 AC "모든 화면 상단/하단" / Architecture §4)
- **AC-3** 배너에 **"결과는 초안이며 직접 확인·수정이 필요합니다"** 취지의 안내가 노출된다. (Epic 1.3 AC / PRD AC-13.1)
- **AC-4** 배너에 **"검색 상위노출을 보장하지 않습니다"** 문구가 포함된다. (Epic 1.3 AC / PRD FR-13·AC-13.4)
- **AC-5** Story 1.1/1.2가 `page.tsx`에 두었던 **하드코딩 면책 안내가 제거**되고, 화면에 면책 문구가 **중복으로 두 번 노출되지 않는다**(layout 배너 1곳에서만). (회귀 방지)
- **AC-6** Story 1.1/1.2의 나머지 홈 콘텐츠(한글 제목·설명, `select`/`form` 동작, 유형 선택·전환·"유형 바꾸기")가 **회귀 없이 그대로 동작**한다. (Story 1.1 AC-2, Story 1.2 AC-1~AC-4 보존)
- **AC-7** `DisclaimerBanner`는 **클라이언트 상태/이벤트가 없으므로 서버 컴포넌트**다(불필요한 `'use client'` 없음). `src/server/**` import 없음(Architecture §2 격리). (성능·번들 위생)
- **AC-8** `npx tsc --noEmit`가 에러 0으로 통과한다(`strict` 위반 없음).
- **AC-9** `npm run build`와 `npm run lint`가 에러 없이 성공한다(데드 CSS 정리 후에도 경고 0).
- **AC-10** 한글이 깨지지 않고(UTF-8 보존), 데스크톱 최신 Chrome/Edge/Safari에서 배너가 정상 렌더된다(NFR-8, 데스크톱 우선). 모바일 폭에서도 문구가 잘리지 않고 줄바꿈된다.

## 8. Technical Notes

### 8.1 상수 (`constants/disclaimers.ts`) — Story 5.3 재사용 전제
- 면책 문구를 **개별 + 요약** 두 형태로 둔다. 개별(`draft`, `noRankingGuarantee`)은 Story 5.3이 결과 화면에서 강조·재배치할 때 골라 쓰고, 요약(`DISCLAIMER_SUMMARY`)은 이번 배너가 한 줄로 보여줄 때 쓴다.
- **문구 의미 보존**: 기존 `page.tsx`의 면책 원문과 **의미가 동일**해야 한다(§8.6 원문 참조). 표현을 자연스럽게 한 문장으로 합치는 것은 허용하되, "초안 / 직접 확인·수정 / 상위노출 비보장" 세 의미를 모두 담는다.
- 형태 예시:
```typescript
// constants/disclaimers.ts — 면책·비보장 안내 문구 (NFR-6 규칙 분리)
// Story 1.3에서 생성, Story 5.3(결과 화면 강조)이 재사용한다.
export const DISCLAIMERS = {
  /** 결과의 성격: 초안이며 사용자가 확인·수정해야 함 (PRD AC-13.1) */
  draft: "결과는 초안이며 직접 확인·수정이 필요합니다.",
  /** 검색 상위노출 비보장 (PRD FR-13 / AC-13.4) */
  noRankingGuarantee: "검색 상위노출을 보장하지 않습니다.",
} as const;

/** 상단/하단 배너용 한 줄 요약(전 화면 고정 노출) */
export const DISCLAIMER_SUMMARY = `${DISCLAIMERS.draft} ${DISCLAIMERS.noRankingGuarantee}`;
```
- **금지**: "상위노출 보장" 류 **약속/보장 표현을 새로 만들지 않는다**(PRD AC-13.4). 비보장 사실 안내만.

### 8.2 컴포넌트 (`components/DisclaimerBanner.tsx`) — 서버 컴포넌트
- **상태·이벤트 없음** → `'use client'`를 **붙이지 않는다**(AC-7). `layout.tsx`(서버 컴포넌트)가 그대로 렌더한다.
- 의미상 보조 안내이므로 `role="note"`(또는 `aria-label`) 정도의 가벼운 시맨틱을 권장. 과한 ARIA 금지.
- 문구는 **반드시 `DISCLAIMERS`/`DISCLAIMER_SUMMARY` 상수에서** 가져온다 — 컴포넌트에 한국어 문자열 리터럴 하드코딩 금지(AC-1).
- 형태 예시(요약 한 줄형):
```tsx
// components/DisclaimerBanner.tsx — 면책·비보장 안내 (전 화면 고정 노출). 서버 컴포넌트.
import { DISCLAIMER_SUMMARY } from "@/constants/disclaimers";
import styles from "./DisclaimerBanner.module.css";

export default function DisclaimerBanner() {
  return (
    <p className={styles.banner} role="note">
      {DISCLAIMER_SUMMARY}
    </p>
  );
}
```
- (선택) 두 문구를 분리 강조하고 싶으면 `DISCLAIMERS.draft` / `DISCLAIMERS.noRankingGuarantee`를 각각 `<span>`으로 렌더해도 무방(상수 출처는 동일).

### 8.3 레이아웃 장착 (`app/layout.tsx`)
- `<body>` 안에서 `{children}` **위(상단)** 에 `<DisclaimerBanner />`를 둔다 → Epic 1.3 AC "모든 화면 상단" 충족, 전 화면 고정 노출(Architecture §4).
- (권장, 선택) `{children}` **아래(하단)** 에 footer 1줄을 같은 상수로 추가하면 "상단/하단" 의도에 더 부합. 필수는 아님 — **최소 요건은 상단 1곳 고정 노출**.
- `metadata` export·`<html lang="ko">`는 **건드리지 않는다**(회귀 방지).
- 예시:
```tsx
// app/layout.tsx (발췌)
import DisclaimerBanner from "@/components/DisclaimerBanner";
// ...
return (
  <html lang="ko">
    <body>
      <DisclaimerBanner />
      {children}
    </body>
  </html>
);
```

### 8.4 CSS (`components/DisclaimerBanner.module.css`)
- CSS Modules. 기존 `globals.css`의 `:root` 토큰(`--color-notice-bg`, `--color-notice-border`, `--color-muted`)을 **재사용**한다 — 새 전역 변수 추가 최소화.
- 현재 `page.module.css`의 `.notice` 스타일(연한 노랑 배경·테두리·둥근 모서리·`#7a5c00` 글자색)이 기존 면책 박스의 룩이다. 시각적 회귀를 줄이려면 **유사한 톤**으로 가져오되, 전 화면 상단 배너 맥락에 맞게 가로 폭/여백을 조정(중앙 정렬, 가독 폭 제한 또는 풀폭 상단 띠 중 택1).
- 모바일 폭에서 문구가 잘리지 않고 줄바꿈되도록(`word-break`/`padding`) — NFR-8 "데스크톱 우선, 모바일 대응". 과한 디자인 금지, 기능 위주.
- **위치**: 정적(static) 상단 배치로 충분("고정 노출" = 항상 존재). `position: sticky`/`fixed`는 **선택** — 적용 시 본문 가림/겹침을 확인할 것(권장: MVP는 static).

### 8.5 page.tsx 정리 (회귀 방지의 핵심)
- **제거 대상**: `app/page.tsx`의 면책 `<p className={styles.notice}> … </p>` 블록(현재 35~39행). 이제 면책은 layout 배너가 책임 → **이 블록을 삭제**한다.
- **보존 대상**: `<h1 className={styles.title}>` 제목, `<p className={styles.subtitle}>` 설명, `select`/`form` 분기, `TypeSelector`, `formPlaceholder`/`selectedType`/`status`/`backButton` 동작 — **그대로 둔다**.
- 삭제 후 `styles.notice` 참조가 사라지므로, `page.module.css`의 `.notice` 클래스는 **데드 CSS**가 된다 → §8.7에 따라 정리(선택, 권장).
- **중복 노출 금지(AC-5)**: 배너를 layout에 넣고 page의 notice를 **남겨두면** 같은 안내가 두 번 보인다. 반드시 한 곳(layout)만 남긴다.

### 8.6 현재 면책 원문 (이전과의 의미 동치 기준)
Story 1.1/1.2가 남긴 `app/page.tsx`의 현재 면책 블록(원문):
```tsx
{/* PRD AC-13.1 기초 안내 (Story 1.3에서 disclaimers 상수로 승격 예정) */}
<p className={styles.notice}>
  결과는 <strong>초안</strong>이며 직접 확인·수정이 필요합니다. 검색
  상위노출을 보장하지 않습니다.
</p>
```
- 상수로 옮긴 뒤의 문구는 위와 **의미가 동일**해야 한다(초안 / 직접 확인·수정 / 상위노출 비보장). `<strong>` 강조는 선택(상수는 평문, 강조는 CSS로 처리 가능) — **회귀 판단 기준은 "의미·핵심 표현 보존"이지 마크업 동일성이 아니다**.

### 8.7 page.module.css 데드 CSS 정리 (선택·권장)
- `.notice` 클래스를 `page.module.css`에서 제거한다(더 이상 참조 없음). 제거하지 않아도 빌드/lint는 통과하지만, 데드 코드 누적 방지를 위해 정리 권장.
- `--color-notice-bg`/`--color-notice-border`(globals.css `:root`)는 **DisclaimerBanner가 재사용하므로 삭제 금지**.

### 8.8 인코딩 (Windows)
- 파일 인코딩 **UTF-8(BOM 없음)**. PowerShell로 파일 쓸 경우 `-Encoding utf8`. 한글 깨짐 회귀 주의(Story 1.1 AC-2 보존).

## 9. Files to Create / Modify

> 경로는 Architecture §2 기준. `[C]`=create, `[M]`=modify. Story 1.1/1.2가 깐 폴더에 그대로 추가.

```
blog-ai-writer/src/
├─ app/
│  ├─ layout.tsx                       [M] <body> 상단에 <DisclaimerBanner /> 장착 (metadata/lang 무변경)
│  ├─ page.tsx                         [M] 하드코딩 면책 notice 블록 제거 (나머지 보존)
│  └─ page.module.css                  [M] (선택) 데드 .notice 정리 — 나머지 클래스 보존
├─ components/
│  ├─ DisclaimerBanner.tsx             [C] 면책·비보장 안내 (서버 컴포넌트, 상수 기반)
│  └─ DisclaimerBanner.module.css      [C] 배너 스타일 (--color-notice-* 재사용)
└─ constants/
   └─ disclaimers.ts                   [C] DISCLAIMERS + DISCLAIMER_SUMMARY (Story 5.3 재사용)
```

- **`globals.css` 무수정** — `--color-notice-*` 토큰 그대로 재사용(삭제 금지).
- **`types/index.ts`, `constants/blogTypes.ts`, `components/TypeSelector.*` 무수정** — 1.2 산출물 그대로.
- **`src/server/**`, `src/lib/**`, `app/api/**` 무수정** — 이번 Story 무관.

## 10. Implementation Steps

1. **`constants/disclaimers.ts` 작성** — §8.1 형태로 `DISCLAIMERS`(`draft`, `noRankingGuarantee`) + `DISCLAIMER_SUMMARY`. 핵심 표현 보존(§8.6).
2. **`components/DisclaimerBanner.tsx` 작성** — §8.2 형태. **서버 컴포넌트**(`'use client'` 없음), 문구는 상수에서만. `role="note"` 등 가벼운 시맨틱.
3. **`components/DisclaimerBanner.module.css` 작성** — §8.4. `--color-notice-*` 재사용, 모바일 줄바꿈 대응, static 상단 배치.
4. **`app/layout.tsx` 수정** — `DisclaimerBanner` import 후 `<body>` 안 `{children}` 상단에 `<DisclaimerBanner />` 추가. (선택) 하단 footer 1줄 동일 상수. `metadata`·`<html lang="ko">` 무변경.
5. **`app/page.tsx` 수정** — 면책 `<p className={styles.notice}>` 블록(현재 35~39행) **제거**. 제목/설명/`select`/`form`/`TypeSelector`/전환 버튼은 보존.
6. **`app/page.module.css` 정리(선택)** — 데드 `.notice` 클래스 제거. 다른 클래스 보존.
7. **검증**: `npx tsc --noEmit`(AC-8) → `npm run build`(AC-9) → `npm run lint`(AC-9) → `npm run dev`로 브라우저 확인:
   - 첫 진입(`select`)·유형 선택 후(`form`) **양쪽 화면 모두 배너 노출**(AC-2/3/4)
   - 면책 문구가 **한 번만** 보임(중복 없음, AC-5)
   - 유형 선택→전환→"유형 바꾸기" 정상(AC-6)
   - 한글 깨짐 없음·모바일 폭 줄바꿈(AC-10)
8. **커밋**: 작업 브랜치에 커밋(메인 직접 커밋 금지). 메시지에 Story 1.3 명시.

## 11. Testing Checklist

> 이 Story는 정적 표시/리팩터라 단위 테스트 대상 로직(검증/가드레일)이 없다. **수동 검증 + 빌드 게이트**로 충분(자동 테스트는 Architecture §12에 따라 `validateInput`/guardrail이 생기는 이후 Story부터).

- [x] 면책 문구가 `constants/disclaimers.ts` 한 곳에만 정의되고, 컴포넌트/레이아웃/페이지에 하드코딩 없음 — AC-1
- [x] `select` 화면(첫 진입)에서 배너 노출 — AC-2/3/4 (layout 장착, `{children}` 상단)
- [x] `form` 화면(유형 선택 후)에서도 동일 배너 노출(전 화면 고정) — AC-2 (layout이 모든 화면 공통)
- [x] "결과는 초안이며 직접 확인·수정이 필요합니다" 노출 — AC-3
- [x] "검색 상위노출을 보장하지 않습니다" 노출 — AC-4
- [x] 면책 문구가 화면에 **한 번만** 보임(page.tsx 잔존 notice 없음, 중복 X) — AC-5
- [x] 제목·설명·유형 선택·`form` 전환·"유형 바꾸기" 회귀 없음 — AC-6
- [x] `DisclaimerBanner`에 `'use client'` 없음(서버 컴포넌트), `src/server/**` import 없음 — AC-7
- [x] `npx tsc --noEmit` 통과 — AC-8
- [x] `npm run build` 성공 / `npm run lint` 통과(경고 0) — AC-9
- [x] 한글 깨짐 없음, 모바일 폭에서 문구 줄바꿈(`word-break: keep-all`) — AC-10

## 12. Definition of Done

- [x] §7 Acceptance Criteria(AC-1~AC-10) 전부 충족.
- [x] §11 Testing Checklist 전 항목 통과.
- [x] 파일 경로·이름이 Architecture §2 + Story 1.1/1.2 Dev Notes와 1:1 일치(`constants/disclaimers.ts`, `components/DisclaimerBanner.tsx`).
- [x] 면책 문구의 **단일 출처 = `disclaimers.ts`**. Story 5.3이 그대로 재사용할 수 있는 형태(개별 + 요약 export).
- [x] 스택 일치: Next.js App Router + TS strict + CSS Modules, **상태관리 라이브러리/CSS 프레임워크 미도입**.
- [x] Out of Scope 미구현: Soft Warning 감지/`WarningBanner` 없음, 결과 화면 강조(5.3) 없음, 상태 머신 변경 없음, 약관 페이지 없음.
- [x] Story 1.1/1.2 콘텐츠(제목/설명/유형 선택/전환) 회귀 없음. 면책 중복 노출 없음.
- [ ] 변경이 메인이 아닌 작업 브랜치에 커밋됨. _(현재 `feat/story-1-2-blog-type-selection` 브랜치 = 메인 아님. 커밋은 사용자 승인 후 — 미커밋 상태)_

---

## Dev Notes (이전 Story 인텔리전스 + 다음 Story로 넘기는 메모)

### Story 1.1 / 1.2에서 가져온 컨텍스트
- **인계 명시**: Story 1.1 Dev Notes — "홈의 초안/비보장 안내는 1.1에서 하드코딩 → **Story 1.3에서 `constants/disclaimers.ts`로 상수화하고 `DisclaimerBanner`로 승격, `layout.tsx`에 장착**." Story 1.2 Dev Notes — "1.2가 `notice` 문구를 손대지 않았으므로 1.3이 충돌 없이 리팩터 가능." → **이 Story가 그 인계를 실행**한다.
- **현재 면책 단일 출처**: `app/page.tsx` 35~39행 `<p className={styles.notice}>`(§8.6 원문). 여기만 옮기면 됨.
- **`@/*` 별칭**: `src/*`로 설정됨 → `@/constants/disclaimers`, `@/components/DisclaimerBanner` import 사용.
- **색상 토큰 재사용**: `globals.css :root`에 `--color-notice-bg`(#fff8e1)·`--color-notice-border`(#f0d98c) 존재 → 배너가 재사용(삭제 금지).
- **layout은 서버 컴포넌트**: `app/layout.tsx`는 `metadata` export를 가진 서버 컴포넌트 → 서버 컴포넌트인 `DisclaimerBanner`를 그대로 렌더 가능(`'use client'` 불필요, 번들 위생 AC-7).
- **page는 클라이언트 컴포넌트**: Story 1.2가 `page.tsx`를 `'use client'`로 전환 → 면책 블록 제거 외 상태 로직은 건드리지 않는다.
- **server/ 격리**(Architecture §2): `src/server/**`는 클라이언트에서 import 금지. 이번 Story는 무관(서버/클라 둘 다 면책 상수만).

### 다음 Story로 넘기는 메모
- **Story 5.3 (상위노출 비보장 안내 & 초안 면책 확정)**: 이번에 만든 `DISCLAIMERS`(`draft`/`noRankingGuarantee`)·`DISCLAIMER_SUMMARY`를 **그대로 import**해 결과 화면(`ResultView`)에서 한 번 더 강조·재배치하면 된다. 새 문구를 만들지 말 것(단일 출처 유지).
- **Story 5.2 (Soft Warning)**: 면책 배너(`DisclaimerBanner`, 상시 안내)와 **별개**다. 과장 표현 감지 결과는 `components/result/WarningBanner.tsx`(동적 경고)로 따로 렌더한다. 둘을 혼동하지 말 것(Architecture §10 표 "면책/비보장 안내 = 항상 배너" vs "과장 표현 = 생성 후 경고").
- **Epic 2~4**: layout 배너가 전 화면 노출이므로, 입력 폼/로딩/결과/오류 등 이후 추가 화면에서도 **별도 작업 없이 면책이 따라온다**. 화면별로 면책을 다시 붙이지 말 것(중복 금지).

### References
- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 1.3 — 공통 레이아웃 + 초안/면책 안내 배너] — User Story·AC(모든 화면 상단/하단 고정 노출·상위노출 비보장 문구·상수 분리)·Implementation Notes(`disclaimers.ts` 한 파일, Epic 5 재사용)
- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 5.3 — 상위노출 비보장 안내 & 초안 면책 확정] — "안내 문구는 Story 1.3의 상수를 재사용한다"
- [Source: PRD-blog-auto-writing-2026-06-14.md#FR-13 안전·면책 안내] — AC-13.1(초안/직접 확인·수정/상위노출 비보장 안내), AC-13.4(상위노출 보장 표현 미사용)
- [Source: architecture-blog-auto-writing-2026-06-14.md#2. Folder Structure] — `components/DisclaimerBanner.tsx`(Story 1.3/5.3), `constants/disclaimers.ts`, server 격리 규칙
- [Source: architecture-blog-auto-writing-2026-06-14.md#4. Frontend Architecture] — "DisclaimerBanner는 layout.tsx에 두어 전 화면 노출, 결과 화면에서 한 번 더 강조(Story 5.3)"
- [Source: architecture-blog-auto-writing-2026-06-14.md#15. 구현 순서] — "Epic 1 / 3. constants/disclaimers.ts → components/DisclaimerBanner.tsx (layout에 장착) (Story 1.3)"
- [Source: 1-1-local-webapp-scaffolding.md#Dev Notes] — "초안/비보장 안내는 1.1 하드코딩 → Story 1.3에서 disclaimers.ts 상수화 + DisclaimerBanner 승격 + layout 장착"
- [Source: 1-2-blog-type-selection.md#Dev Notes] — "1.2가 notice 문구를 손대지 않았으므로 1.3이 충돌 없이 리팩터 가능"
- [Source: blog-ai-writer/src/app/page.tsx] — 현재 면책 notice 블록(35~39행) = 제거·승격 대상
- [Source: blog-ai-writer/src/app/layout.tsx] — 서버 컴포넌트, metadata/`lang="ko"` 보존, 배너 장착 위치
- [Source: blog-ai-writer/src/app/page.module.css] — `.notice` 스타일(데드 정리 대상), 나머지 클래스 보존
- [Source: blog-ai-writer/src/app/globals.css] — `--color-notice-bg`/`--color-notice-border` 토큰(배너 재사용)

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Amelia / bmad-agent-dev)

### Debug Log References

- `npx tsc --noEmit` → 에러 0 (AC-8 통과)
- `npm run lint` → No ESLint warnings or errors (AC-9)
- `npm run build` → Compiled successfully, `/` 정적 프리렌더(○ Static), First Load JS 88.3 kB (AC-9)

### Completion Notes List

- Scope(§5) 한정 구현: 면책 문구 상수화(`disclaimers.ts`) + `DisclaimerBanner`(서버 컴포넌트) + `layout.tsx` 장착(전 화면 고정 노출)만. 입력폼/사진/생성·`loading|result|error` 분기·상태 머신 변경 없음(§6 준수).
- **단일 출처(AC-1)**: 면책 문구는 `DISCLAIMERS`(`draft`/`noRankingGuarantee`) + `DISCLAIMER_SUMMARY` 상수에서만. `DisclaimerBanner`는 `DISCLAIMER_SUMMARY`를 렌더하고, 컴포넌트/layout/page 어디에도 면책 문구 리터럴 하드코딩 없음.
- **전 화면 노출(AC-2)**: `layout.tsx` `<body>`에서 `{children}` 상단에 `<DisclaimerBanner />` 장착 → `select`·`form` 및 이후 모든 화면에 따라옴. `metadata`/`<html lang="ko">` 무변경(회귀 방지).
- **중복 제거(AC-5)**: `page.tsx`의 하드코딩 면책 `<p className={styles.notice}>` 블록 제거 → 면책은 layout 배너 1곳에서만 노출. `page.module.css`의 데드 `.notice` 클래스도 정리(나머지 클래스 보존).
- **문구 의미 보존(AC-3/4)**: "결과는 초안이며 직접 확인·수정이 필요합니다." + "검색 상위노출을 보장하지 않습니다." — 기존 §8.6 원문과 의미 동치(`<strong>` 강조만 제외, 회귀 기준 충족).
- **서버 컴포넌트(AC-7)**: `DisclaimerBanner`에 `'use client'` 없음(상태·이벤트 없음). `src/server/**` import 없음. build에서 `/`가 여전히 정적 프리렌더됨을 확인.
- **회귀 없음(AC-6)**: Story 1.1/1.2의 제목·설명·`select`/`form` 전환·`TypeSelector`·"유형 바꾸기" 미변경(면책 블록·관련 주석만 수정).
- 테스트 전략: 본 Story는 정적 표시/리팩터로 단위 테스트 대상 로직(검증/가드레일) 없음 → §11에 따라 수동 검증 + 빌드 게이트(tsc/lint/build)로 대체. 프로젝트에 테스트 프레임워크 미설정(Story 1.1 동일)이라 신규 의존성 추가는 범위 밖.
- 인코딩: 모든 신규/수정 파일 UTF-8, 한글 깨짐 없음. 배너 CSS `word-break: keep-all`/`overflow-wrap: break-word`로 모바일 폭 줄바꿈 대응(AC-10).

### File List

- `blog-ai-writer/src/constants/disclaimers.ts` [C]
- `blog-ai-writer/src/components/DisclaimerBanner.tsx` [C]
- `blog-ai-writer/src/components/DisclaimerBanner.module.css` [C]
- `blog-ai-writer/src/app/layout.tsx` [M]
- `blog-ai-writer/src/app/page.tsx` [M]
- `blog-ai-writer/src/app/page.module.css` [M]

### Change Log

- 2026-06-16 — Story 1.3 구현: 면책 문구 상수화 + `DisclaimerBanner`(서버 컴포넌트) 신설 + `layout.tsx` 전 화면 장착. `page.tsx` 하드코딩 면책 제거(중복 해소), `page.module.css` 데드 `.notice` 정리. tsc/lint/build 게이트 통과. (Amelia)
