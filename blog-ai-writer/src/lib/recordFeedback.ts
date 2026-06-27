// lib/recordFeedback.ts — FR-15 피드백 기록(Story 3.5, Architecture §16).
// MVP: 콘솔/로그로만(DB·로그인·이메일 식별 없음). Post-MVP에서 POST /api/feedback 또는 외부 수집으로 교체.
// 생성 흐름(/api/generate)과 분리 — 결과 표시 후 클라이언트에서 독립 호출.
import type { Feedback } from "@/types";

// 가치 검증 메타(Story 7.4) — Feedback 타입(3문항)은 불변. Vision 글 vs 텍스트-only 비교용.
export interface FeedbackMeta {
  usedVision: boolean; // 이 결과가 사진 반영(Vision) 글인지
}

export function recordFeedback(fb: Feedback, meta?: FeedbackMeta): void {
  // 추후 연결 지점: 이 한 줄만 fetch("/api/feedback", ...)로 교체하면 된다(meta 포함 전송).
  console.log("[feedback]", JSON.stringify({ ...fb, ...(meta ?? {}) }));
}
