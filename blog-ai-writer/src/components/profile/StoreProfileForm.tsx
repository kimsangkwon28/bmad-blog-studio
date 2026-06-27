"use client";

// components/profile/StoreProfileForm.tsx — 가게 프로필 입력·저장·수정·삭제(Story 6.1, Architecture §18).
// 자기완결: 마운트 시 localStorage에서 로드해 프리필, 저장/삭제도 직접 수행한다(무로그인·기기 단위).
// 자동 로드·프리필로의 생성 흐름 결합은 Story 6.2(page.tsx)에서 onChange 콜백으로 연결한다.
import { useEffect, useState } from "react";
import type { StoreProfile, Tone } from "@/types";
import { TONE_OPTIONS } from "@/constants/tones";
import {
  loadStoreProfile,
  saveStoreProfile,
  clearStoreProfile,
} from "@/lib/storeProfile";
import styles from "./StoreProfileForm.module.css";

const EMPTY: StoreProfile = {
  storeName: "",
  category: "",
  mood: "",
  target: "",
  defaultTone: undefined,
};

interface StoreProfileFormProps {
  // 저장/삭제 시 부모에 알린다(Story 6.2 자동 적용 연결 지점). 6.1에서는 optional.
  onChange?: (profile: StoreProfile | null) => void;
}

export default function StoreProfileForm({ onChange }: StoreProfileFormProps) {
  const [profile, setProfile] = useState<StoreProfile>(EMPTY);
  const [savedAt, setSavedAt] = useState<"saved" | "deleted" | null>(null);

  // 마운트 시 기존 프로필 로드해 프리필(localStorage는 클라이언트에서만 접근 — useEffect).
  useEffect(() => {
    const existing = loadStoreProfile();
    if (existing) setProfile({ ...EMPTY, ...existing });
  }, []);

  const set = <K extends keyof StoreProfile>(key: K, value: StoreProfile[K]) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
    setSavedAt(null);
  };

  // 필수: 가게명·업종. 나머지는 선택.
  const canSave = profile.storeName.trim() !== "" && profile.category.trim() !== "";

  const handleSave = () => {
    if (!canSave) return;
    // 빈 선택 필드는 저장에서 제거(깔끔한 저장 형태).
    const cleaned: StoreProfile = {
      storeName: profile.storeName.trim(),
      category: profile.category.trim(),
      ...(profile.mood?.trim() ? { mood: profile.mood.trim() } : {}),
      ...(profile.target?.trim() ? { target: profile.target.trim() } : {}),
      ...(profile.defaultTone ? { defaultTone: profile.defaultTone } : {}),
    };
    saveStoreProfile(cleaned);
    setSavedAt("saved");
    onChange?.(cleaned);
  };

  const handleDelete = () => {
    clearStoreProfile();
    setProfile(EMPTY);
    setSavedAt("deleted");
    onChange?.(null);
  };

  return (
    <section className={styles.wrap}>
      <h3 className={styles.title}>가게 프로필 (선택)</h3>
      <p className={styles.help}>
        한 번 저장해두면 이 기기에서 자동으로 불러옵니다. 로그인 없이 이 브라우저에만 저장됩니다.
      </p>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="sp-name">
          가게명 <span className={styles.required}>*</span>
        </label>
        <input
          id="sp-name"
          type="text"
          className={styles.input}
          value={profile.storeName}
          onChange={(e) => set("storeName", e.target.value)}
          placeholder="예: 성수동 작은 카페"
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="sp-category">
          업종 <span className={styles.required}>*</span>
        </label>
        <input
          id="sp-category"
          type="text"
          className={styles.input}
          value={profile.category}
          onChange={(e) => set("category", e.target.value)}
          placeholder="예: 카페, 베이커리"
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="sp-mood">
          분위기 <span className={styles.optional}>(선택)</span>
        </label>
        <input
          id="sp-mood"
          type="text"
          className={styles.input}
          value={profile.mood ?? ""}
          onChange={(e) => set("mood", e.target.value)}
          placeholder="예: 조용하고 아늑한"
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="sp-target">
          타겟 <span className={styles.optional}>(선택)</span>
        </label>
        <input
          id="sp-target"
          type="text"
          className={styles.input}
          value={profile.target ?? ""}
          onChange={(e) => set("target", e.target.value)}
          placeholder="예: 20-30대 직장인"
        />
      </div>

      <fieldset className={styles.field}>
        <legend className={styles.label}>
          기본 톤 <span className={styles.optional}>(선택)</span>
        </legend>
        <div className={styles.tones}>
          {TONE_OPTIONS.map((option) => (
            <label key={option.value} className={styles.tone}>
              <input
                type="radio"
                name="sp-tone"
                value={option.value}
                checked={profile.defaultTone === option.value}
                onChange={() => set("defaultTone", option.value as Tone)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.save}
          onClick={handleSave}
          disabled={!canSave}
        >
          프로필 저장
        </button>
        <button type="button" className={styles.delete} onClick={handleDelete}>
          삭제
        </button>
        {savedAt === "saved" && <span className={styles.feedback}>저장됨 ✓</span>}
        {savedAt === "deleted" && (
          <span className={styles.feedback}>삭제됨</span>
        )}
      </div>
    </section>
  );
}
