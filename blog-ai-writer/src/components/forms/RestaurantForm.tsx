"use client";

// components/forms/RestaurantForm.tsx — 맛집/카페 전용 입력 폼(Story 2.2).
// 제어 컴포넌트(값 props + onChange) + 데이터-드리븐 렌더(RESTAURANT_FIELDS).
// 컨테이너(page.tsx)가 restaurantInput 상태를 보관 → 유형 전환 시 보존.
import { useState } from "react";
import type { RestaurantInput } from "@/types";
import { RESTAURANT_FIELDS } from "@/constants/formFields";
import styles from "./RestaurantForm.module.css";

interface RestaurantFormProps {
  value: RestaurantInput;
  onChange: (next: RestaurantInput) => void;
}

export default function RestaurantForm({ value, onChange }: RestaurantFormProps) {
  // 필드별 blur 추적(로컬). 부모에는 값만 올린다(CommonFields와 동일 패턴).
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const update = (name: keyof RestaurantInput, val: string) => {
    onChange({ ...value, [name]: val });
  };

  return (
    <div className={styles.form}>
      {RESTAURANT_FIELDS.map((field) => {
        const fieldName = field.name as string;
        const current = value[field.name] ?? "";
        const hasError =
          field.required && touched[fieldName] && current.trim() === "";
        const fieldId = `restaurant-${fieldName}`;
        const errorId = `${fieldId}-error`;

        return (
          <div key={fieldName} className={styles.field}>
            <label className={styles.label} htmlFor={fieldId}>
              {field.label}{" "}
              {field.required ? (
                <span className={styles.required}>*</span>
              ) : (
                <span className={styles.optional}>(선택)</span>
              )}
            </label>

            {field.type === "textarea" ? (
              <textarea
                id={fieldId}
                className={styles.textarea}
                value={current}
                onChange={(e) => update(field.name, e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, [fieldName]: true }))}
                placeholder={field.placeholder}
                rows={3}
                aria-invalid={hasError}
                aria-describedby={hasError ? errorId : undefined}
              />
            ) : (
              <input
                id={fieldId}
                type="text"
                className={styles.input}
                value={current}
                onChange={(e) => update(field.name, e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, [fieldName]: true }))}
                placeholder={field.placeholder}
                aria-invalid={hasError}
                aria-describedby={hasError ? errorId : undefined}
              />
            )}

            {hasError && (
              <p id={errorId} className={styles.error}>
                필수 항목입니다.
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
