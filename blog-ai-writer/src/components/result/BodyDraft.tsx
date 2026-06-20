"use client";

// components/result/BodyDraft.tsx — 본문 초안(Story 3.2). 본문 전체 복사 버튼 추가(Story 3.3).
// 줄바꿈 보존은 CSS white-space: pre-wrap로 처리. 복사도 줄바꿈(\n) 보존 평문.
import CopyButton from "./CopyButton";
import styles from "./BodyDraft.module.css";

interface BodyDraftProps {
  body: string;
}

export default function BodyDraft({ body }: BodyDraftProps) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <CopyButton text={body} label="본문 복사" />
      </div>
      <div className={styles.body}>{body}</div>
    </div>
  );
}
