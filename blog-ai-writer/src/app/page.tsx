import styles from "./page.module.css";

// Story 1.1: 골격 홈 화면. 글 유형 선택 UI는 Story 1.2, 면책 배너 상수화는 Story 1.3에서.
export default function Home() {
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

      <p className={styles.status}>준비 중 — 기능은 다음 단계에서 추가됩니다.</p>
    </main>
  );
}
