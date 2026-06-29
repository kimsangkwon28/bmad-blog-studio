// constants/disclaimers.ts — 면책·비보장 안내 문구 (NFR-6 규칙 분리)
// Story 1.3에서 생성, Story 5.3(결과 화면 강조)이 재사용한다.
// 문구의 단일 출처(single source of truth) — 컴포넌트/화면에 하드코딩 금지.

export const DISCLAIMERS = {
  /** 결과의 성격: 그대로 올리기 전 사용자가 확인·수정해야 함 (PRD AC-13.1) */
  draft: "완성된 글은 그대로 올리기보다 한 번 읽어보고 다듬어 주세요.",
  /** 검색 상위노출 비보장 (PRD FR-13 / AC-13.4) */
  noRankingGuarantee: "검색 상위노출을 보장하지 않습니다.",
  /** 사진 프라이버시 고지 (PRD FR-21 / NFR-10, Story 7.1) — Vision 전송하되 서버 미저장·폐기 */
  photoPrivacy: "사진은 글 생성에만 사용되며 저장되지 않습니다.",
} as const;

/** 상단/하단 배너용 한 줄 요약 (전 화면 고정 노출) */
export const DISCLAIMER_SUMMARY = `${DISCLAIMERS.draft} ${DISCLAIMERS.noRankingGuarantee}`;
