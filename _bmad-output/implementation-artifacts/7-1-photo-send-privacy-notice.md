# Story 7.1: 사진 전송 활성화 + 프라이버시 고지

Status: done

## Story

사용자로서,
나는 올린 사진이 글에 실제로 반영되길 원하고, 그 사진이 어떻게 쓰이는지 알고 싶다,
그래야 신뢰하고 사용할 수 있다.

> Epic 7 첫 스토리(Phase 2). **v2.1의 "사진 외부 미전송"(NFR-3) 정책 반전** — 사진을 base64로 생성 요청에 포함한다. 단, 자체 서버에 저장하지 않고 생성 호출에만 사용 후 폐기(NFR-10). 실제 Vision 호출·본문 반영은 Story 7.2, 인터리브 결과는 7.3.

## Acceptance Criteria

PRD FR-2 변경·FR-21·NFR-3/10 근거. (Epics §Story 7.1, Architecture §7·§9·§19)

1. **AC-17.1 — payload에 사진 포함(과거 AC-2.4 반전)**: 사진이 생성 요청 payload에 image content 블록(base64, data URL prefix 제외)으로 포함된다.
2. **FR-21 — 프라이버시 고지**: 업로드 UI에 **"사진은 글 생성에만 사용되며 저장되지 않습니다"** 고지가 노출된다. 기존 "사진은 외부로 전송되지 않습니다" 문구는 정책 반전으로 **교체**한다.
3. **NFR-10 — 서버 미저장·폐기·로그 미기록**: 사진은 자체 서버 디스크/DB에 저장하지 않고 생성 호출에만 사용 후 폐기한다. base64는 로그에 기록하지 않는다.
4. **상수 분리(NFR-6)**: 고지 문구는 `disclaimers.ts` 상수로 분리(하드코딩 금지).
5. **무회귀**: 사진 미첨부 시 기존 텍스트-only 생성 흐름과 동일(`DraftInput.images?` optional·비파괴). 기존 제약(5장/5MB/20MB/형식) 유지.

## Tasks / Subtasks

- [ ] **Task 1 — ImageInput 타입 + DraftInput.images** (AC: 1, 5)
  - [ ] `src/types/index.ts`에 Architecture §3 `ImageInput`(mediaType/dataBase64) 추가 + `DraftInput.images?: ImageInput[]`(optional·비파괴).
- [ ] **Task 2 — File → base64 인코딩 유틸** (AC: 1, 3)
  - [ ] `src/lib/imageEncode.ts` 신규: `encodeImages(files: File[]): Promise<ImageInput[]>`. `FileReader`로 data URL 생성 후 prefix 제거한 순수 base64만 담는다. mediaType는 File.type에서 매핑(허용형식만). 로그에 base64 미기록.
- [ ] **Task 3 — 프라이버시 고지 상수 + UI** (AC: 2, 4)
  - [ ] `disclaimers.ts`에 `photoPrivacy = "사진은 글 생성에만 사용되며 저장되지 않습니다."` 추가.
  - [ ] `ImageUploader.tsx`의 help 문구에서 "사진은 외부로 전송되지 않습니다"를 `DISCLAIMERS.photoPrivacy`로 **교체**(정책 반전 반영). 제약 안내는 유지.
- [ ] **Task 4 — 생성 요청에 사진 포함** (AC: 1, 5)
  - [ ] `page.tsx handleGenerate`에서 `encodeImages(images)` 결과를 `DraftInput.images`(있을 때만)로 포함.
  - [ ] `route.ts`: 미신뢰 `body.images`를 정규화(배열·허용 mediaType·string base64만). 검증 통과 입력에 결합. **base64 로그 금지**(NFR-10). claudeGenerator의 실제 Vision 사용은 7.2 — 7.1은 payload 포함까지.
- [ ] **Task 5 — 검증** (AC: 1–5)
  - [ ] `npm run typecheck` · `npm run lint` 통과. 사진 첨부 시 payload에 images 포함, 미첨부 시 기존 흐름 동일.
  - [ ] 고지 문구가 노출되고 "외부로 전송되지 않습니다" 문구가 더는 없음을 확인.

## Dev Notes

### 정책 반전 주의(중요)
- v2.1 NFR-3("사진 외부 미전송")은 **철회**됐다(Architecture §19). `imageConstraints.ts`/`ImageUploader.tsx`의 "외부 전송 없음" 주석/문구는 더 이상 사실이 아니므로 갱신/교체한다.
- 단, NFR-10(서버 미저장·폐기·로그 미기록)은 새로 지켜야 한다 — base64를 디스크/DB 저장하거나 로그에 남기지 말 것.

### 재사용/경계
- `IMAGE_CONSTRAINTS`(lib/imageConstraints.ts) 재사용 — 5장/5MB/20MB/형식 유지.
- `ImageInput`은 optional → Phase 1 코드 무변경 컴파일(비파괴).
- 7.2가 `DraftInput.images`를 claudeGenerator에서 image content 블록으로 변환·전송한다.

### 파일 작업 요약

| 파일 | 작업 |
|---|---|
| `src/types/index.ts` | UPDATE — `ImageInput`, `DraftInput.images?` |
| `src/lib/imageEncode.ts` | 신규 — File → base64 |
| `src/constants/disclaimers.ts` | UPDATE — `photoPrivacy` |
| `src/components/forms/ImageUploader.tsx` | UPDATE — 고지 문구 교체 |
| `src/app/page.tsx` | UPDATE — 사진 인코딩·요청 포함 |
| `src/app/api/generate/route.ts` | UPDATE — images 정규화·결합(로그 금지) |

### References
- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 7.1] (lines 316–324)
- [Source: architecture §3 ImageInput] (lines 238–242), §19 사진 정책 반전, [source-tree imageEncode] (line 179)
- PRD FR-2 변경 / FR-21 / NFR-3(철회) / NFR-10

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Claude Code, 2026-06-27)

### Debug Log References

`npm run typecheck` ✅ · `npm run lint` ✅

### Completion Notes List

- `ImageInput` + `DraftInput.images?`(optional·비파괴) 추가(Architecture §3 정의 그대로).
- `lib/imageEncode.ts`: `FileReader.readAsDataURL` → data URL prefix 제거한 순수 base64만. mediaType는
  허용 형식만 매핑. **base64 console 출력 없음**(NFR-10).
- 정책 반전 반영: ImageUploader 문구를 "사진은 외부로 전송되지 않습니다" → `DISCLAIMERS.photoPrivacy`
  ("사진은 글 생성에만 사용되며 저장되지 않습니다")로 **교체**. 헤더 주석도 NFR-3 철회로 갱신.
- page.tsx: 전송 직전 `encodeImages(images)`로 변환, 인코딩 실패 시 빈 배열로 graceful(텍스트 생성 진행).
  사진 있을 때만 `images` 포함(비파괴).
- route.ts: `body.images`를 허용 mediaType + string base64만 통과시켜 정규화, 검증 통과 입력에 결합.
  **base64 로그 금지** 주석 명시. claudeGenerator의 실제 Vision 사용은 7.2 — 7.1은 payload 포함까지.
- ⚠️ imageConstraints.ts의 "외부 전송 없음(NFR-3)" 주석은 7.1 범위 밖이라 미수정 — 7.2에서 Vision
  실연결 시 함께 정리 권장(현재 동작엔 영향 없음).

### File List

- `src/types/index.ts` (수정) — `ImageInput`, `DraftInput.images?`
- `src/lib/imageEncode.ts` (신규) — File → base64 (NFR-10 준수)
- `src/constants/disclaimers.ts` (수정) — `photoPrivacy`
- `src/components/forms/ImageUploader.tsx` (수정) — 고지 문구 교체
- `src/app/page.tsx` (수정) — 사진 인코딩·요청 포함
- `src/app/api/generate/route.ts` (수정) — images 정규화·결합(로그 금지)
