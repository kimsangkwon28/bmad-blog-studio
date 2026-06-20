"use client";

// components/result/CopyButton.tsx — 재사용 복사 버튼(Story 3.3).
// Clipboard API로 평문 복사 → "복사됨" 피드백(2초). 실패 시 한국어 폴백 안내(Architecture §11).
// 네이버에서 깨지지 않도록 호출 측이 평문(줄바꿈/공백 구분)을 넘긴다 — 이 컴포넌트는 가공하지 않는다.
import { useState } from "react";
import styles from "./CopyButton.module.css";

interface CopyButtonProps {
  text: string;
  label?: string;
}

export default function CopyButton({ text, label = "복사" }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleCopy = async () => {
    setFailed(false);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFailed(true);
    }
  };

  return (
    <span className={styles.wrapper}>
      <button type="button" className={styles.button} onClick={handleCopy}>
        {copied ? "복사됨" : label}
      </button>
      <span className={styles.status} aria-live="polite">
        {failed && "복사에 실패했습니다. 텍스트를 직접 선택해 복사하세요."}
      </span>
    </span>
  );
}
