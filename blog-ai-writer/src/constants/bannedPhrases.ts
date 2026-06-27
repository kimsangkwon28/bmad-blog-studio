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

// Soft Warning(생성 후 경고, Story 5.2) — 차단이 아니라 경고용. postGenerationScan이 결과를 스캔.
// type은 Warning.type(types/index.ts)과 정합한다. 위 HARD_BLOCK_PHRASES와 중복하지 않는다
// (치료/완치/수익보장 등 법적 리스크는 Hard Block 소관). 로직 수정 없이 항목 추가로 확장(NFR-6).
export interface SoftWarningRule {
  type: "exaggeration" | "ranking_guarantee";
  phrase: string;
}

export const SOFT_WARNING_PHRASES: readonly SoftWarningRule[] = [
  { type: "exaggeration", phrase: "최고" },
  { type: "exaggeration", phrase: "무조건" },
  { type: "exaggeration", phrase: "완벽" },
  { type: "exaggeration", phrase: "100%" },
  { type: "exaggeration", phrase: "역대급" },
  { type: "exaggeration", phrase: "인생템" },
  { type: "exaggeration", phrase: "강추" },
  { type: "exaggeration", phrase: "효과 보장" },
  { type: "exaggeration", phrase: "부작용 없음" },
  { type: "ranking_guarantee", phrase: "상위노출 보장" },
  { type: "ranking_guarantee", phrase: "검색 1위 보장" },
  { type: "ranking_guarantee", phrase: "검색 1위" },
];
