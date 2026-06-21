// constants/structureRules.ts — 유형별 구조 + 길이/키워드 규칙(Story 4.2, Architecture §8, PRD FR-7).
// 빌더(server/prompts/buildPrompt.ts)가 프롬프트에 주입. 반복 튜닝 지점(NFR-6).

// 길이·개수 목표(PRD FR-7 확정). 프롬프트 문자열에 수치로 박아 넣는다.
export const OUTPUT_TARGETS = {
  bodyMinChars: 1200,
  bodyMaxChars: 1800,
  titleCount: 3, // 각 제목에 핵심 키워드 1회 포함
  tagMin: 5,
  tagMax: 10,
  guideMin: 2,
  guideMax: 4,
} as const;

// 키워드 사용 규칙(Architecture §8). 상위노출 보장 표현 금지.
export const KEYWORD_RULES =
  "핵심 키워드는 제목에 1회, 본문에 자연스럽게 2~5회 사용한다. 억지 반복 금지. 검색 상위노출을 보장하는 표현은 쓰지 않는다.";

// 맛집/카페 6단 구조(번호는 빌더가 부여).
export const RESTAURANT_STRUCTURE: readonly string[] = [
  "자연스러운 도입",
  "장소/지역/방문 맥락",
  "메뉴와 맛",
  "분위기/공간/서비스",
  "추천 대상",
  "마무리(재방문/추천 뉘앙스)",
];

// 제품 7단 구조(번호는 빌더가 부여).
export const PRODUCT_STRUCTURE: readonly string[] = [
  "사용하게 된 상황",
  "제품명/카테고리 소개",
  "주요 장점",
  "실제 사용 상황",
  "추천 대상",
  "(있을 경우) 구매처/브랜드 자연 포함",
  "마무리",
];
