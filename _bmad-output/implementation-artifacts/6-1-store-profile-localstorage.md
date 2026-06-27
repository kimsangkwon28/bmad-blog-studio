# Story 6.1: 가게 프로필 입력·저장 (localStorage)

Status: done

## Story

자주 글을 쓰는 가게 운영자로서,
나는 가게명·업종·분위기·타겟·기본 톤을 **최초 1회** 입력해 저장해두고 싶다,
그래야 매번 같은 가게 정보를 다시 입력하지 않는다.

> Epic 6 첫 스토리(Phase 2). 무로그인·기기 단위 **localStorage**. Epic 5(server/guardrails)와 코드 충돌이 거의 없어 병행 가능. 자동 로드·프리필·프롬프트 결합은 Story 6.2 소관 — 6.1은 **입력·저장·수정·삭제**까지.

## Acceptance Criteria

PRD FR-16 / AC-16.1·16.3·16.5 근거. (Epics §Story 6.1, Architecture §18)

1. **AC-16.1 — 프로필 입력·저장**: 가게명·업종·분위기·타겟·기본 톤을 입력해 저장할 수 있다.
2. **localStorage 영속**: 저장은 브라우저 localStorage(무로그인·기기 단위)로 처리된다. DB·서버 저장 없음.
3. **AC-16.3 — 수정·삭제**: 저장된 프로필을 수정·삭제할 수 있다.
4. **AC-16.5 — 키/스키마 상수 분리(NFR-6)**: localStorage 키·스키마 버전은 상수(`constants/storeProfile.ts`)로 분리. 저장 형태는 `{ schemaVersion, profile }`로 Phase 3(계정 귀속) 마이그레이션을 대비한다.
5. **SSR 안전**: Next.js 서버 렌더 환경에서 `localStorage` 접근이 깨지지 않는다(클라이언트에서만 접근).
6. **무회귀**: 기존 화면/생성 흐름은 변하지 않는다. 프로필은 비파괴 추가(`DraftInput.storeProfile?` optional).

## Tasks / Subtasks

- [ ] **Task 1 — StoreProfile 타입 추가** (AC: 1, 6)
  - [ ] `src/types/index.ts`에 Architecture §3의 `StoreProfile` 추가(storeName/category/mood?/target?/defaultTone?).
  - [ ] `DraftInput`에 `storeProfile?: StoreProfile`(optional·비파괴) 추가.
- [ ] **Task 2 — 키/스키마 상수** (AC: 4)
  - [ ] `src/constants/storeProfile.ts` 신규: `STORE_PROFILE_KEY='blogAiWriter.storeProfile.v1'`, `STORE_PROFILE_SCHEMA_VERSION=1`. 저장 형태 `{ schemaVersion, profile }` 주석 명시.
- [ ] **Task 3 — localStorage 격리 유틸** (AC: 2, 3, 5)
  - [ ] `src/lib/storeProfile.ts` 신규: `loadStoreProfile(): StoreProfile | null`, `saveStoreProfile(p: StoreProfile): void`, `clearStoreProfile(): void`. localStorage 접근을 한 곳에 격리. `typeof window === 'undefined'` 가드(SSR). `schemaVersion` 불일치 시 마이그레이션 훅 자리(현재는 null 반환).
- [ ] **Task 4 — 프로필 입력 폼** (AC: 1, 3)
  - [ ] `src/components/profile/StoreProfileForm.tsx`(+ css) 신규. 마운트 시 기존 프로필 로드해 프리필. 저장/수정(동일 폼)·삭제 버튼. 기본 톤은 `TONE_OPTIONS`(constants/tones.ts) 재사용.
  - [ ] 저장 성공/삭제 시 사용자 피드백(예: "저장됨").
- [ ] **Task 5 — 화면 연결(최소)** (AC: 1, 3, 6)
  - [ ] `app/page.tsx` 폼 화면에 "가게 프로필" 섹션으로 `StoreProfileForm`을 노출(접근·테스트 가능하게). 자동 로드·프리필로의 결합은 6.2.
- [ ] **Task 6 — 검증**
  - [ ] `npm run typecheck` · `npm run lint` 통과. 저장→새로고침→유지, 수정, 삭제 동작 수동 확인.

## Dev Notes

### 재사용/경계
- 타입·상수·유틸·컴포넌트 경로는 Architecture source-tree item 21과 일치(`components/profile/StoreProfileForm.tsx`, `constants/storeProfile.ts`, `lib/storeProfile.ts`).
- 기본 톤 옵션은 `TONE_OPTIONS` 재사용(라벨 하드코딩 금지).
- `StoreProfile`/`DraftInput.storeProfile`은 모두 optional → Phase 1 코드 무변경 컴파일(비파괴).
- 6.2가 이 유틸(`loadStoreProfile`)을 page.tsx 자동 로드/프리필 + buildPrompt 결합에 사용한다.

### 파일 작업 요약

| 파일 | 작업 |
|---|---|
| `src/types/index.ts` | UPDATE — `StoreProfile`, `DraftInput.storeProfile?` |
| `src/constants/storeProfile.ts` | 신규 — 키/스키마 상수 |
| `src/lib/storeProfile.ts` | 신규 — load/save/clear (SSR 안전) |
| `src/components/profile/StoreProfileForm.tsx` (+ css) | 신규 |
| `src/app/page.tsx` | UPDATE — 프로필 섹션 노출 |

### References
- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 6.1] (lines 290–298)
- [Source: architecture-blog-auto-writing-2026-06-14.md#18. Store Profile Architecture] (lines 920–937)
- [Source: architecture §3 StoreProfile] (lines 230–236), [source-tree item 21] (line 863)
- PRD FR-16 / AC-16.1·16.3·16.5 / NFR-6

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Claude Code, 2026-06-27)

### Debug Log References

`npm run typecheck` ✅ · `npm run lint` ✅

### Completion Notes List

- `StoreProfile` 타입 + `DraftInput.storeProfile?`(optional·비파괴)를 Architecture §3 정의 그대로 추가.
- localStorage 접근은 `lib/storeProfile.ts` 한 곳에 격리(SSR 안전 — `typeof window` 가드). 저장 형태
  `{ schemaVersion, profile }`, 키 `blogAiWriter.storeProfile.v1`. 스키마 불일치/파싱 실패 시 null 반환
  (마이그레이션 훅 자리, Phase 3 대비).
- `StoreProfileForm`은 자기완결: 마운트 시 로드·프리필, 저장(수정 동일)·삭제 수행. 필수=가게명·업종,
  나머지 선택. 기본 톤은 `TONE_OPTIONS` 재사용. 빈 선택 필드는 저장에서 제외.
- 6.2 연결 지점: `onChange?(profile|null)` 콜백을 미리 노출(6.1에서는 미사용). page.tsx 폼 화면에 섹션으로
  노출해 접근·테스트 가능. 자동 적용(생성 결합)은 6.2.

### File List

- `src/types/index.ts` (수정) — `StoreProfile`, `DraftInput.storeProfile?`
- `src/constants/storeProfile.ts` (신규) — 키/스키마 상수
- `src/lib/storeProfile.ts` (신규) — load/save/clear (SSR 안전)
- `src/components/profile/StoreProfileForm.tsx` (신규) + `.module.css` (신규)
- `src/app/page.tsx` (수정) — 폼 화면에 프로필 섹션 노출
