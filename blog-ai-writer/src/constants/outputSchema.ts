// constants/outputSchema.ts — 모델 출력 형식 지시(Story 4.2, Architecture §8).
// structured JSON 우선 / prefill 미사용(§7) → 프롬프트로 "JSON만 출력"을 강제한다.
// 필드는 DraftResult(types/index.ts)와 1:1 일치해야 한다(파싱은 Story 4.3 parseResponse).
export const OUTPUT_SCHEMA = `반드시 아래 JSON 형식으로만 답하라. 코드블록(\`\`\`)·설명·머리말 없이 JSON 객체 하나만 출력하라.
{
  "titles": ["제목1", "제목2", "제목3"],
  "body": "본문 초안(줄바꿈은 \\n 으로 포함)",
  "tags": ["#태그1", "#태그2"],
  "revisionGuide": ["수정 제안1", "수정 제안2"]
}`;

// [Epic 7 / Story 7.3] 사진이 첨부된 경우에만 buildPrompt가 추가로 붙이는 blocks 출력 지시.
// 위 4개 필드는 그대로 두고, 추가로 "blocks" 배열을 같은 JSON 객체에 포함하게 한다(비파괴 확장).
export const BLOCKS_SCHEMA = `추가로, 첨부된 사진을 본문 흐름에 배치한 "blocks" 배열도 같은 JSON 객체에 포함하라.
- blocks는 업로드 순서대로 사진과 글을 교차한다: 각 사진(photo) 뒤에 그 사진과 정합하는 글(text)이 온다.
- photo 블록: { "type": "photo", "index": 사진의 업로드 순서(0부터), "caption": "짧은 한국어 캡션" }
- text 블록: { "type": "text", "content": "해당 위치의 본문 조각" }
- 모든 사진을 index 0..N-1로 빠짐없이 한 번씩 포함하라. blocks의 text를 이어 붙이면 body와 의미가 통해야 한다.`;
