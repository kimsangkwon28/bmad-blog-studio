// constants/bannedPhrases.ts — 법적 리스크 표현(Story 5.1, Architecture §10-A).
// Hard Block(생성 전 차단) 전용. preGenerationGuard가 BANNED_CATEGORIES와 함께 substring 검사.
//
// ⚠️ 경계: Soft Warning(생성 후 경고, Story 5.2)의 SOFT_WARNING_PHRASES는 별개이며, 추후
// 동일 파일에 추가될 예정이다. 치료·완치·수익보장 등 법적 리스크 표현은 Soft Warning이 아니라
// 여기(Hard Block) 소관이다 — Architecture §10 불일치 해소(PRD v2.1에서 생성 전 차단으로 확정).

export const HARD_BLOCK_PHRASES: readonly string[] = [
  "치료",
  "완치",
  "수익보장",
  "대출승인",
  "법률승소",
];
