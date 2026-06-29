"use client";

// components/TypeSelector.tsx — 유형 선택 카드 UI (프레젠테이션 전용, 상태 비보유).
// 참고 디자인: 아이콘 + 라벨/배지 + 설명 + "시작하기 →" 어포던스. 호버 시 살짝 떠오름.
import type { ReactNode } from "react";
import type { BlogType } from "@/types";
import { BLOG_TYPES } from "@/constants/blogTypes";
import styles from "./TypeSelector.module.css";

// 유형별 아이콘(맛집=컵, 제품=상자) + 보조 배지 + 행동 유도 문구(CTA).
const TYPE_META: Record<BlogType, { icon: ReactNode; badge: string; cta: string }> = {
  restaurant: {
    badge: "방문 후기",
    cta: "우리 가게 후기 글 만들기",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
        <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4Z" />
        <path d="M6 1v3" />
        <path d="M10 1v3" />
        <path d="M14 1v3" />
      </svg>
    ),
  },
  product: {
    badge: "제품 소개",
    cta: "제품 홍보 글 만들기",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="m7.5 4.27 9 5.15" />
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5" />
        <path d="M12 22V12" />
      </svg>
    ),
  },
};

interface TypeSelectorProps {
  onSelect: (type: BlogType) => void;
  selected?: BlogType | null; // (선택) 시각적 강조용
}

export default function TypeSelector({ onSelect, selected }: TypeSelectorProps) {
  return (
    <div className={styles.grid}>
      {BLOG_TYPES.map((option) => {
        const meta = TYPE_META[option.value];
        return (
          <button
            key={option.value}
            type="button"
            className={styles.card}
            aria-pressed={selected === option.value}
            onClick={() => onSelect(option.value)}
          >
            <span className={styles.icon} aria-hidden="true">
              {meta.icon}
            </span>
            <span className={styles.head}>
              <span className={styles.titleRow}>
                <span className={styles.label}>{option.label}</span>
                <span className={styles.badge}>{meta.badge}</span>
              </span>
              {option.description && (
                <span className={styles.description}>{option.description}</span>
              )}
            </span>
            <span className={styles.cta}>
              {meta.cta}
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </span>
          </button>
        );
      })}
    </div>
  );
}
