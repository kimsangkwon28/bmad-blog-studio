"use client";

// components/result/TitleList.tsx — 제목 후보 3개(Story 3.2) + 개별/일괄 복사(Story 3.3).
// 일괄 복사 평문은 줄바꿈(\n) 구분. 개별 복사는 해당 제목 1개.
import type { DraftResult } from "@/types";
import CopyButton from "./CopyButton";
import styles from "./TitleList.module.css";

interface TitleListProps {
  titles: DraftResult["titles"];
}

export default function TitleList({ titles }: TitleListProps) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <CopyButton text={titles.join("\n")} label="제목 전체 복사" />
      </div>
      <ol className={styles.list}>
        {titles.map((title, i) => (
          <li key={i} className={styles.item}>
            <span className={styles.text}>{title}</span>
            <CopyButton text={title} label="복사" />
          </li>
        ))}
      </ol>
    </div>
  );
}
