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
