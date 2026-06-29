"use client";

// components/result/FeedbackWidget.tsx — FR-15 결과 피드백 위젯(Story 3.5).
// 3문항 thumbs up/down(최소 구현, AC-15.1). 3문항 응답 후 제출 → recordFeedback(console.log).
// 라벨은 FEEDBACK_QUESTIONS 단일 출처. 생성 흐름과 분리(클라 독립).
import { useState } from "react";
import type { Feedback } from "@/types";
import { FEEDBACK_QUESTIONS } from "@/constants/feedbackQuestions";
import { recordFeedback } from "@/lib/recordFeedback";
import styles from "./FeedbackWidget.module.css";

type Answers = Partial<Record<keyof Feedback, boolean>>;

interface FeedbackWidgetProps {
  usedVision?: boolean; // Story 7.4 — 가치 검증 측정(Vision vs 텍스트-only).
}

export default function FeedbackWidget({ usedVision = false }: FeedbackWidgetProps) {
  const [answers, setAnswers] = useState<Answers>({});
  const [submitted, setSubmitted] = useState(false);

  const allAnswered = FEEDBACK_QUESTIONS.every(
    (q) => answers[q.key] !== undefined,
  );

  const setAnswer = (key: keyof Feedback, value: boolean) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = () => {
    if (!allAnswered || submitted) return;
    const feedback: Feedback = {
      isNatural: answers.isNatural ?? false,
      isPublishable: answers.isPublishable ?? false,
      willReuse: answers.willReuse ?? false,
    };
    recordFeedback(feedback, { usedVision });
    setSubmitted(true);
  };

  return (
    <section className={styles.widget} aria-label="결과 피드백">
      <h2 className={styles.heading}>이 글, 마음에 드세요?</h2>

      {submitted ? (
        <p className={styles.thanks} aria-live="polite">
          소중한 피드백 감사합니다.
        </p>
      ) : (
        <>
          <ul className={styles.questions}>
            {FEEDBACK_QUESTIONS.map((q) => (
              <li key={q.key} className={styles.question}>
                <span className={styles.label}>{q.label}</span>
                <span className={styles.choices}>
                  <button
                    type="button"
                    className={`${styles.choice} ${answers[q.key] === true ? styles.selected : ""}`}
                    onClick={() => setAnswer(q.key, true)}
                    aria-pressed={answers[q.key] === true}
                    aria-label={`${q.label} 예`}
                  >
                    👍
                  </button>
                  <button
                    type="button"
                    className={`${styles.choice} ${answers[q.key] === false ? styles.selected : ""}`}
                    onClick={() => setAnswer(q.key, false)}
                    aria-pressed={answers[q.key] === false}
                    aria-label={`${q.label} 아니오`}
                  >
                    👎
                  </button>
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={styles.submit}
            onClick={handleSubmit}
            disabled={!allAnswered}
          >
            피드백 보내기
          </button>
        </>
      )}
    </section>
  );
}
