// constants/feedbackQuestions.ts — FR-15 결과 피드백 3문항(Story 3.5, Architecture §16).
// 라벨 단일 출처(NFR-6). key는 Feedback 필드명과 1:1 매핑.
import type { Feedback } from "@/types";

export interface FeedbackQuestion {
  key: keyof Feedback;
  label: string;
}

export const FEEDBACK_QUESTIONS: FeedbackQuestion[] = [
  { key: "isNatural", label: "글이 자연스러운가요?" },
  { key: "isPublishable", label: "약간 수정해서 블로그에 올릴 수 있나요?" },
  { key: "willReuse", label: "다시 사용할 의향이 있나요?" },
];
