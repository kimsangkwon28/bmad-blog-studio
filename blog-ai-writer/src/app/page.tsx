"use client";

// Story 1.2: 글 유형 선택 화면(select) ↔ 입력 단계 placeholder(form) 상태 머신.
// 면책 배너 상수화는 Story 1.3, 실제 입력 폼은 Epic 2에서.
import { useState } from "react";
import type { BlogType } from "@/types";
import { BLOG_TYPES } from "@/constants/blogTypes";
import TypeSelector from "@/components/TypeSelector";
import styles from "./page.module.css";

// UI 상태 전용 타입(도메인 모델 아님 → types/index.ts에 넣지 않음).
// 전체 유니온으로 선언해 Epic 3/4가 분기만 추가하면 되게 한다.
// 이번 Story는 'select' | 'form'만 사용한다.
type ScreenState = "select" | "form" | "loading" | "result" | "error";

export default function Home() {
  const [screen, setScreen] = useState<ScreenState>("select");
  const [blogType, setBlogType] = useState<BlogType | null>(null);

  const handleSelect = (type: BlogType) => {
    setBlogType(type);
    setScreen("form");
  };

  const selectedLabel = BLOG_TYPES.find((o) => o.value === blogType)?.label;

  return (
    <main className={styles.main}>
      <h1 className={styles.title}>네이버 블로그 AI 글쓰기 도구</h1>
      <p className={styles.subtitle}>
        맛집/카페 리뷰와 제품 리뷰·홍보 글의 <strong>초안</strong>을 빠르게
        만들어 드립니다.
      </p>

      {/* PRD AC-13.1 기초 안내 (Story 1.3에서 disclaimers 상수로 승격 예정) */}
      <p className={styles.notice}>
        결과는 <strong>초안</strong>이며 직접 확인·수정이 필요합니다. 검색
        상위노출을 보장하지 않습니다.
      </p>

      {screen === "select" && <TypeSelector onSelect={handleSelect} selected={blogType} />}

      {screen === "form" && blogType !== null && (
        <section className={styles.formPlaceholder}>
          <p className={styles.selectedType}>
            선택한 유형: <strong>{selectedLabel}</strong>
          </p>
          <p className={styles.status}>
            입력 폼은 다음 단계(Epic 2)에서 추가됩니다.
          </p>
          <button
            type="button"
            className={styles.backButton}
            onClick={() => setScreen("select")}
          >
            ← 유형 바꾸기
          </button>
        </section>
      )}
    </main>
  );
}
