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
        생성하기
      </button>
      {disabled && missing.length > 0 && (
        <p className={styles.hint}>
          {missing.join(" · ")}을(를) 입력하면 생성할 수 있습니다.
        </p>
      )}
    </div>
  );
}
