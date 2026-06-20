// lib/recordFeedback.ts — FR-15 피드백 기록(Story 3.5, Architecture §16).
// MVP: 콘솔/로그로만(DB·로그인·이메일 식별 없음). Post-MVP에서 POST /api/feedback 또는 외부 수집으로 교체.
// 생성 흐름(/api/generate)과 분리 — 결과 표시 후 클라이언트에서 독립 호출.
import type { Feedback } from "@/types";

export function recordFeedback(fb: Feedback): void {
  // 추후 연결 지점: 이 한 줄만 fetch("/api/feedback", ...)로 교체하면 된다.
  console.log("[feedback]", JSON.stringify(fb));
}
