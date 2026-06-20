"use client";

// components/result/TagList.tsx — 키워드/태그 목록(Story 3.2) + 일괄 복사(Story 3.3).
// 복사 평문은 공백 구분(네이버 태그 입력에 자연스러움). HTML/마크업 없음.
import CopyButton from "./CopyButton";
import styles from "./TagList.module.css";

interface TagListProps {
  tags: string[];
}

export default function TagList({ tags }: TagListProps) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <CopyButton text={tags.join(" ")} label="태그 복사" />
      </div>
      <ul className={styles.list}>
        {tags.map((tag, i) => (
          <li key={i} className={styles.tag}>
            {tag}
          </li>
        ))}
      </ul>
    </div>
  );
}
