"use client";

// components/result/TagList.tsx — 키워드/태그 목록(Story 3.2). 표시 전용(5~10개).
import styles from "./TagList.module.css";

interface TagListProps {
  tags: string[];
}

export default function TagList({ tags }: TagListProps) {
  return (
    <ul className={styles.list}>
      {tags.map((tag, i) => (
        <li key={i} className={styles.tag}>
          {tag}
        </li>
      ))}
    </ul>
  );
}
