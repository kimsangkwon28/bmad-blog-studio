"use client";

// components/TypeSelector.tsx — 유형 선택 카드 UI (프레젠테이션 전용, 상태 비보유)
import type { BlogType } from "@/types";
import { BLOG_TYPES } from "@/constants/blogTypes";
import styles from "./TypeSelector.module.css";

interface TypeSelectorProps {
  onSelect: (type: BlogType) => void;
  selected?: BlogType | null; // (선택) 시각적 강조용
}

export default function TypeSelector({ onSelect, selected }: TypeSelectorProps) {
  return (
    <div className={styles.grid}>
      {BLOG_TYPES.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.card}
          aria-pressed={selected === option.value}
          onClick={() => onSelect(option.value)}
        >
          <span className={styles.label}>{option.label}</span>
          <span className={styles.description}>{option.description}</span>
        </button>
      ))}
    </div>
  );
}
