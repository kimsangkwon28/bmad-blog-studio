"use client";

// components/forms/GenerateButton.tsx — 생성 버튼(Story 2.5). 표시 전용 제어 컴포넌트.
// 활성/비활성은 props(disabled)로 받는다 — 검증은 lib/validateInput.ts 단일 출처(컨테이너에서 계산).
// 실제 생성 호출(상태 머신 loading 전환)은 Epic 3(Story 3.4) — 이번엔 onGenerate placeholder.
import styles from "./GenerateButton.module.css";

interface GenerateButtonProps {
  disabled: boolean;
  missing: string[];
  onGenerate: () => void;
}

export default function GenerateButton({
  disabled,
  missing,
  onGenerate,
}: GenerateButtonProps) {
  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.button}
        disabled={disabled}
        onClick={onGenerate}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 3v4" />
          <path d="M19 17v4" />
          <path d="M3 5h4" />
          <path d="M17 19h4" />
          <path d="M9.5 9.5 4 20l10.5-5.5L20 4Z" />
        </svg>
        블로그 글 만들기
      </button>
      {disabled && missing.length > 0 && (
        <p className={styles.hint}>
          {missing.join(" · ")}을(를) 입력하면 글을 만들 수 있어요.
        </p>
      )}
    </div>
  );
}
