"use client";

// components/result/BodyDraft.tsx — 본문 초안(Story 3.2). 표시 전용.
// 줄바꿈 보존은 CSS white-space: pre-wrap로 처리(단순·안전). 도입–본문–마무리 구조가 그대로 보인다.
import styles from "./BodyDraft.module.css";

interface BodyDraftProps {
  body: string;
}

export default function BodyDraft({ body }: BodyDraftProps) {
  return <div className={styles.body}>{body}</div>;
}
