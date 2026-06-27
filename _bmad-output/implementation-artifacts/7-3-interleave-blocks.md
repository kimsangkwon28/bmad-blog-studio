# Story 7.3: 사진-텍스트 인터리브 결과 (순서형 blocks)

Status: done

## Story

사용자로서,
나는 결과가 네이버에 그대로 붙일 수 있게 "사진→글→사진→글" 순서로 나오길 원한다,
그래야 편집 수고를 줄인다.

> Epic 7 세 번째 스토리. 7.2가 사진을 본문에 반영했고, 7.3은 결과를 **순서형 blocks**(사진/텍스트 교차)로 제공한다. **데이터 모델 결정사항(사용자 지정)**: `DraftResult.blocks`를 photo/text 블록 배열로 비파괴 확장.

## Acceptance Criteria

PRD FR-18 근거. (Epics §Story 7.3, Architecture §3·§19)

1. **AC — blocks 비파괴 확장**: `DraftResult`에 `blocks?: DraftBlock[]`를 추가한다. `DraftBlock = { type:"photo"; index:number; caption:string } | { type:"text"; content:string }`(Architecture §3 정의 = 사용자 데이터 모델 결정사항과 일치).
2. **AC-18.1/18.2 — 순서형 + 정합 텍스트**: 사진이 있으면 결과에 업로드 순서를 따르는 ordered blocks가 포함되고, 각 사진 뒤에 정합 텍스트가 온다.
3. **AC-18.3 — 인터리브 렌더**: 결과 화면이 blocks를 사진-텍스트 교차로 렌더한다(photo는 업로드 미리보기 + 캡션, text는 본문 조각).
4. **AC-18.4 — 복사 순서 보존**: 복사 시 네이버 붙여넣기 순서가 보존되고 사진 위치 마커(`[사진 N]`)가 포함된다.
5. **AC-18.5 — 기존 계약 유지**: titles/body/tags/revisionGuide 계약은 그대로다. 사진이 없거나 blocks 미생성 시 기존 화면과 동일(비파괴).

## Tasks / Subtasks

- [ ] **Task 1 — DraftBlock 타입 + DraftResult.blocks** (AC: 1, 5)
  - [ ] `types/index.ts`에 `DraftBlock` union + `DraftResult.blocks?: DraftBlock[]`(optional·비파괴) 추가.
- [ ] **Task 2 — outputSchema/buildPrompt blocks 지시** (AC: 2)
  - [ ] 사진이 있을 때만(buildPrompt) 모델이 `blocks` 배열도 출력하도록 지시: photo(index=업로드 0-based 순서, caption=짧은 한국어 설명)와 text를 교차로, 업로드 순서대로. 사진 없으면 blocks 미요구.
- [ ] **Task 3 — parseResponse blocks 파싱** (AC: 1, 5)
  - [ ] `obj.blocks`가 배열이면 각 항목을 검증(photo: index 숫자 + caption 문자열 / text: content 문자열). 유효 항목만 담고, 없으면 `blocks` 미포함(비파괴). 기존 필드 파싱 무변경.
- [ ] **Task 4 — 인터리브 렌더 컴포넌트** (AC: 3)
  - [ ] `components/result/InterleaveView.tsx`(+ css): `blocks` + `imageUrls`를 받아 photo(미리보기+캡션)/text 교차 렌더. `ResultView`가 `result.blocks`가 있을 때 본문 섹션에 추가 노출.
  - [ ] `page.tsx`가 업로드 사진 Object URL 배열을 `ResultView`에 전달(photo.index → imageUrls[index]).
- [ ] **Task 5 — 복사 순서 보존** (AC: 4)
  - [ ] `lib/blocksToPlainText.ts`: blocks → 평문(텍스트는 그대로, photo는 `[사진 N: caption]` 마커, 순서 보존). InterleaveView에 "사진 포함 순서 복사" 버튼(CopyButton 재사용).
- [ ] **Task 6 — 검증**
  - [ ] `npm run typecheck` · `npm run lint` 통과. 사진 없는 경로 무회귀(blocks 미노출) 확인.

## Dev Notes

### 데이터 모델(사용자 결정 = Architecture §3)
```ts
export type DraftBlock =
  | { type: "photo"; index: number; caption: string } // index = 업로드 순서(0-based)
  | { type: "text"; content: string };
```
- `blocks`는 optional → Phase 1 코드 무변경 컴파일(AC-18.5).
- photo 블록은 base64를 담지 않는다 — `index`로 클라이언트의 업로드 미리보기(Object URL)를 참조한다.

### 재사용/경계
- `CopyButton`(Story 3.3) 재사용. `parseResponse` 순수 함수 유지. 복사 평문화는 `lib/blocksToPlainText.ts`로 분리(테스트 용이).
- 7.4가 프로필+Vision 첫 글에서 이 blocks를 그대로 사용.

### 파일 작업 요약

| 파일 | 작업 |
|---|---|
| `src/types/index.ts` | UPDATE — `DraftBlock`, `DraftResult.blocks?` |
| `src/constants/outputSchema.ts` | UPDATE — blocks 선택 필드 안내 |
| `src/server/prompts/buildPrompt.ts` | UPDATE — 사진 시 blocks 출력 지시 |
| `src/server/parseResponse.ts` | UPDATE — blocks 파싱(optional) |
| `src/components/result/InterleaveView.tsx` (+ css) | 신규 |
| `src/lib/blocksToPlainText.ts` | 신규 |
| `src/components/result/ResultView.tsx` | UPDATE — blocks 렌더 |
| `src/app/page.tsx` | UPDATE — imageUrls 전달 |

### References
- [Source: epics-and-stories-blog-auto-writing-2026-06-14.md#Story 7.3] (lines 337–347)
- [Source: architecture §3 DraftBlock/DraftResult.blocks] (lines 258–272)
- PRD FR-18 / AC-18.1~18.5 · 사용자 데이터 모델 결정사항

## Dev Agent Record

### Agent Model Used

claude-opus-4-8 (Claude Code, 2026-06-27)

### Debug Log References

`npm run typecheck` ✅ · `npm run lint` ✅

### Completion Notes List

- 사용자 데이터 모델 결정사항 = Architecture §3 `DraftBlock`과 정확히 일치 → `DraftResult.blocks?`(optional)로
  **비파괴 확장**(AC-18.5). photo는 base64를 담지 않고 `index`로 클라이언트 미리보기를 참조.
- 사진이 있을 때만 buildPrompt가 `BLOCKS_SCHEMA`를 system에 추가 — 모델이 같은 JSON 객체에 `blocks` 배열도
  출력. parseResponse가 `blocks`를 optional·방어적으로 파싱(photo: index 정수≥0 + caption / text: content),
  유효 항목 없으면 키 자체 미포함(비파괴).
- `InterleaveView`: blocks를 업로드 순서대로 photo(미리보기+캡션)/text 교차 렌더. photo.index → page.tsx가
  넘긴 imageUrls(Object URL) 참조. URL 없으면 `[사진 N]` placeholder.
- 복사 순서 보존(AC-18.4): `lib/blocksToPlainText.ts`가 blocks → 평문(text 그대로, photo는 `[사진 N: 캡션]`
  마커, 순서 보존). `CopyButton` 재사용 "사진 포함 순서 복사".
- page.tsx가 업로드 File[] → Object URL 배열(useMemo) 생성·revoke(useEffect cleanup), ResultView에 전달.
- 무회귀: blocks 없으면 인터리브 섹션 미노출, 기존 titles/body/tags/revisionGuide 화면 그대로(mock 모드 포함).

### File List

- `src/types/index.ts` (수정) — `DraftBlock`, `DraftResult.blocks?`
- `src/constants/outputSchema.ts` (수정) — `BLOCKS_SCHEMA`
- `src/server/prompts/buildPrompt.ts` (수정) — 사진 시 blocks 출력 지시
- `src/server/parseResponse.ts` (수정) — blocks 파싱(optional·방어)
- `src/lib/blocksToPlainText.ts` (신규) — 복사 순서 보존 평문화
- `src/components/result/InterleaveView.tsx` (+ `.module.css`) (신규)
- `src/components/result/ResultView.tsx` (수정) — blocks 렌더 + imageUrls
- `src/app/page.tsx` (수정) — imageUrls 생성·전달
