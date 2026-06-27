"use client";

// components/forms/ImageUploader.tsx — 사진 업로드/썸네일/삭제/순서변경(Story 2.4, Story 7.1).
// 제어 컴포넌트(value: File[] + onChange). Story 7.1에서 정책 반전: 사진은 생성 시 base64로 Claude
// Vision에 전송된다(NFR-3 철회). 단 서버 미저장·생성 후 폐기(NFR-10). 순서 변경은 위/아래 버튼.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  IMAGE_CONSTRAINTS,
  IMAGE_ACCEPT,
  MAX_MB_PER_FILE,
  MAX_MB_TOTAL,
} from "@/lib/imageConstraints";
import { DISCLAIMERS } from "@/constants/disclaimers";
import styles from "./ImageUploader.module.css";

interface ImageUploaderProps {
  value: File[];
  onChange: (next: File[]) => void;
}

// 선택된 파일들을 기존 목록에 더할 때의 제약 검증(순수 함수).
// 통과분(accepted)과 첫 위반 사유(error)를 반환한다.
function applyConstraints(
  existing: File[],
  incoming: File[],
): { accepted: File[]; error: string | null } {
  const accepted: File[] = [];
  let error: string | null = null;
  let count = existing.length;
  let total = existing.reduce((sum, f) => sum + f.size, 0);

  for (const file of incoming) {
    if (
      !(IMAGE_CONSTRAINTS.acceptedTypes as readonly string[]).includes(
        file.type,
      )
    ) {
      error = "jpg/jpeg/png/webp 형식만 업로드할 수 있습니다.";
      continue;
    }
    if (file.size > IMAGE_CONSTRAINTS.maxBytesPerFile) {
      error = `한 장당 최대 ${MAX_MB_PER_FILE}MB까지 업로드할 수 있습니다.`;
      continue;
    }
    if (count + 1 > IMAGE_CONSTRAINTS.maxCount) {
      error = `사진은 최대 ${IMAGE_CONSTRAINTS.maxCount}장까지 올릴 수 있습니다.`;
      continue;
    }
    if (total + file.size > IMAGE_CONSTRAINTS.maxBytesTotal) {
      error = `전체 사진 용량은 최대 ${MAX_MB_TOTAL}MB까지 가능합니다.`;
      continue;
    }
    accepted.push(file);
    count += 1;
    total += file.size;
  }

  return { accepted, error };
}

export default function ImageUploader({ value, onChange }: ImageUploaderProps) {
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 썸네일 Object URL — value와 같은 렌더에서 동기 계산(useEffect 지연으로 인한
  // 깨진 이미지 깜빡임·순서변경 시 불일치 방지). 이전 배치는 effect cleanup에서 revoke(메모리 누수 방지).
  const urls = useMemo(
    () => value.map((f) => URL.createObjectURL(f)),
    [value],
  );
  useEffect(
    () => () => urls.forEach((u) => URL.revokeObjectURL(u)),
    [urls],
  );

  const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files ?? []);
    if (incoming.length === 0) return;
    const { accepted, error: err } = applyConstraints(value, incoming);
    if (accepted.length > 0) onChange([...value, ...accepted]);
    setError(err);
    // 같은 파일을 다시 선택할 수 있도록 input 비우기.
    e.target.value = "";
  };

  const remove = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
    setError(null);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
    setError(null);
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <span className={styles.label}>
          사진 <span className={styles.optional}>(선택)</span>
        </span>
        <button
          type="button"
          className={styles.addButton}
          onClick={() => inputRef.current?.click()}
        >
          사진 추가
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_ACCEPT}
          multiple
          onChange={handleSelect}
          className={styles.hiddenInput}
        />
      </div>

      <p className={styles.help}>
        최대 {IMAGE_CONSTRAINTS.maxCount}장 · 장당 {MAX_MB_PER_FILE}MB · 전체{" "}
        {MAX_MB_TOTAL}MB · jpg/jpeg/png/webp. {DISCLAIMERS.photoPrivacy}
      </p>

      {error && <p className={styles.error}>{error}</p>}

      {value.length > 0 && (
        <ul className={styles.grid}>
          {value.map((file, idx) => (
            <li key={`${file.name}-${idx}`} className={styles.card}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={urls[idx]}
                alt={`업로드한 사진 ${idx + 1}: ${file.name}`}
                className={styles.thumb}
              />
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => move(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`사진 ${idx + 1} 앞으로 이동`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => move(idx, 1)}
                  disabled={idx === value.length - 1}
                  aria-label={`사진 ${idx + 1} 뒤로 이동`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={styles.removeButton}
                  onClick={() => remove(idx)}
                  aria-label={`사진 ${idx + 1} 삭제`}
                >
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
