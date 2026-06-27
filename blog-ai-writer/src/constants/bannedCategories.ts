// constants/bannedCategories.ts — 규제 업종 금지 카테고리/키워드(Story 5.1, Architecture §10-A).
// preGenerationGuard(server/guardrails)가 입력을 검사해 Hard Block(생성 전 차단)에 사용.
// 로직 수정 없이 항목만 추가하면 확장 가능(AC-12.2). 초기 목록 = PRD v2.1 Q5 확정값.
// 한국어 substring 포함 매칭이라 false positive 가능(예: '약' ⊂ '예약') — 과차단 우려 항목은
// dev가 임의로 빼지 말고 Completion Notes에 기록해 PM 검토로 넘긴다(목록이 설정으로 분리된 취지).

export interface BannedCategory {
  name: string; // 사용자 안내 메시지에 노출 가능한 카테고리명
  keywords: string[]; // 부분 문자열 포함으로 검사할 금지 키워드
}

export const BANNED_CATEGORIES: readonly BannedCategory[] = [
  {
    name: "의료",
    keywords: ["병원", "치과", "한의원", "성형외과", "피부과", "시술", "치료", "약", "의약품"],
  },
  {
    name: "법률",
    keywords: ["변호사", "소송", "형사", "민사", "고소", "합의"],
  },
  {
    name: "금융/투자",
    keywords: ["대출", "보험", "카드", "주식", "코인", "선물", "투자", "수익률"],
  },
  {
    name: "건강기능식품",
    keywords: ["건강기능식품", "영양제", "다이어트약", "보충제", "효능", "완치", "치료효과"],
  },
];
