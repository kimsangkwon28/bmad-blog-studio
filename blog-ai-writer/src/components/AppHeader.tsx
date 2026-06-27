// components/AppHeader.tsx — 상단 브랜드 헤더(참고 디자인). 상태 없음 → 서버 컴포넌트.
// 로고 마크 + 제품명. 면책 배너(DisclaimerBanner)와 함께 layout이 전 화면에 고정 노출.
import styles from "./AppHeader.module.css";

export default function AppHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <span className={styles.logo} aria-hidden="true">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </span>
        <span className={styles.titles}>
          <span className={styles.name}>블로그 초안 스튜디오</span>
          <span className={styles.tagline}>네이버 블로그 AI 글쓰기</span>
        </span>
      </div>
    </header>
  );
}
