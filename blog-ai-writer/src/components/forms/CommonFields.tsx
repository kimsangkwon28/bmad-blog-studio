"use client";

// components/forms/CommonFields.tsx — 공통 입력(키워드·톤·강조) 제어 컴포넌트.
// 값은 props로 받고 변경은 onChange로 올린다(컨테이너 page.tsx가 상태 보관 → 유형 전환·재생성 시 보존).
import { useEffect, useState } from "react";
import type { CommonInput, Tone } from "@/types";
import { TONE_OPTIONS } from "@/constants/tones";
import styles from "./CommonFields.module.css";

interface CommonFieldsProps {
  value: CommonInput;
  onChange: (next: CommonInput) => void;
}

// 쉼표 구분 텍스트 → string[] (공백 trim, 빈 항목 제거)
function parseKeywords(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function CommonFields({ value, onChange }: CommonFieldsProps) {
  // 입력 편의용 로컬 원본 텍스트(쉼표/공백 보존). 부모에는 파싱된 배열만 올린다.
  const [rawKeywords, setRawKeywords] = useState(value.keywords.join(", "));
  const [keywordsTouched, setKeywordsTouched] = useState(false);

  // 부모가 외부에서 value.keywords를 교체하는 흐름(예: 재생성 prefill)이 생겨도
  // 마운트 유지 중 입력칸이 갱신되도록 로컬 버퍼를 동기화한다.
  // 단, 사용자가 직접 타이핑한 경우엔 parseKeywords(rawKeywords)와 value.keywords가
  // 일치하므로 덮어쓰지 않는다 → "성수동, " 같은 입력 중 텍스트가 보존된다.
  useEffect(() => {
    setRawKeywords((prev) =>
      parseKeywords(prev).join(", ") === value.keywords.join(", ")
        ? prev
        : value.keywords.join(", "),
    );
  }, [value.keywords]);

  const handleKeywords = (raw: string) => {
    setRawKeywords(raw);
    onChange({ ...value, keywords: parseKeywords(raw) });
  };

  const handleTone = (tone: Tone) => {
    onChange({ ...value, tone });
  };

  const handleEmphasis = (emphasis: string) => {
    onChange({ ...value, emphasis });
  };

  const keywordError = keywordsTouched && value.keywords.length === 0;

  return (
    <div className={styles.form}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="keywords">
          핵심 키워드 <span className={styles.required}>*</span>
        </label>
        <input
          id="keywords"
          type="text"
          className={styles.input}
          value={rawKeywords}
          onChange={(e) => handleKeywords(e.target.value)}
          onBlur={() => setKeywordsTouched(true)}
          placeholder="예: 성수동 카페, 디저트 (쉼표로 구분)"
          aria-invalid={keywordError}
          aria-describedby="keywords-help"
        />
        <p
          id="keywords-help"
          className={keywordError ? styles.error : styles.help}
        >
          {keywordError
            ? "핵심 키워드를 1개 이상 입력하세요."
            : "쉼표로 구분해 여러 개 입력할 수 있습니다."}
        </p>
      </div>

      <fieldset className={styles.field}>
        <legend className={styles.label}>
          글 톤 <span className={styles.required}>*</span>
        </legend>
        <div className={styles.tones}>
          {TONE_OPTIONS.map((option) => (
            <label key={option.value} className={styles.tone}>
              <input
                type="radio"
                name="tone"
                value={option.value}
                checked={value.tone === option.value}
                onChange={() => handleTone(option.value)}
              />
              <span className={styles.toneDot} aria-hidden="true" />
              <span className={styles.toneText}>
                <span className={styles.toneLabel}>{option.label}</span>
                {option.description && (
                  <span className={styles.toneDesc}>{option.description}</span>
                )}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="emphasis">
          강조하고 싶은 내용 <span className={styles.optional}>(선택)</span>
        </label>
        <textarea
          id="emphasis"
          className={styles.textarea}
          value={value.emphasis}
          onChange={(e) => handleEmphasis(e.target.value)}
          placeholder="예: 조용한 분위기, 가성비 등 강조하고 싶은 점"
          rows={3}
        />
      </div>
    </div>
  );
}
