"use client";

// components/result/TitleList.tsx — 제목 후보 3개(Story 3.2). 표시 전용.
// DraftResult.titles 튜플([string,string,string])을 번호형 목록으로 렌더.
import type { DraftResult } from "@/types";
import styles from "./TitleList.module.css";

interface TitleListProps {
  titles: DraftResult["titles"];
}

export default function TitleList({ titles }: TitleListProps) {
  return (
    <ol className={styles.list}>
      {titles.map((title, i) => (
        <li key={i} className={styles.item}>
          {title}
        </li>
      ))}
    </ol>
  );
}
