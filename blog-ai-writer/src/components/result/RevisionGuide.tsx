"use client";

// components/result/RevisionGuide.tsx — 수정 가이드(Story 3.2). 표시 전용(항목형 2~4개).
import styles from "./RevisionGuide.module.css";

interface RevisionGuideProps {
  guide: string[];
}

export default function RevisionGuide({ guide }: RevisionGuideProps) {
  return (
    <ul className={styles.list}>
      {guide.map((item, i) => (
        <li key={i} className={styles.item}>
          {item}
        </li>
      ))}
    </ul>
  );
}
