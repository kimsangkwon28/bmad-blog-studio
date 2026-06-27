// server/prompts/safetyRules.ts — 공통 안전 규칙(Story 4.2, Architecture §8).
// 서버 전용. 빌더가 두 유형 프롬프트 공통으로 주입한다.
// ※ 여기는 프롬프트에 들어가는 "쓰지 마라" 지시 베이스만 둔다.
//    실제 금지 업종/금지어 목록 데이터와 차단/스캔 로직은 Epic 5 소관
//    (bannedCategories / HARD_BLOCK_PHRASES / SOFT_WARNING_PHRASES, preGenerationGuard / postGenerationScan).
export const SAFETY_RULES = `
- 결과는 "초안"이다. 최종 단정 표현을 피하라.
- 검색 상위노출을 보장하는 어떤 표현도 쓰지 마라.
- 과장("최고", "무조건", "완벽", "100%", "역대급", "인생템", "강추", "효과 보장", "부작용 없음"), 허위 후기, 근거 없는 효능·효과 단정을 쓰지 마라.
- 실제 방문/사용을 단정하지 말고 입력된 정보 범위 안에서만 서술하라.
- 의료·법률·금융·투자·건강기능식품 관련 효능/수익/치료 주장을 하지 마라.
`;
