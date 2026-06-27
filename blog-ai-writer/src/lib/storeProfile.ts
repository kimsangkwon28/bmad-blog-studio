// lib/storeProfile.ts — 가게 프로필 localStorage 격리(Story 6.1, Architecture §18).
// localStorage 접근을 한 곳에 모은다(무로그인·기기 단위). SSR 안전(window 가드).
// 저장 형태 { schemaVersion, profile } — schemaVersion 불일치 시 마이그레이션 훅 자리(현재는 무시).
import type { StoreProfile } from "@/types";
import {
  STORE_PROFILE_KEY,
  STORE_PROFILE_SCHEMA_VERSION,
} from "@/constants/storeProfile";

interface StoredEnvelope {
  schemaVersion: number;
  profile: StoreProfile;
}

function hasStorage(): boolean {
  return typeof window !== "undefined" && !!window.localStorage;
}

// 저장된 프로필 로드. 없거나 깨졌거나 스키마 불일치면 null(향후 마이그레이션 훅 자리).
export function loadStoreProfile(): StoreProfile | null {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(STORE_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredEnvelope>;
    if (
      !parsed ||
      parsed.schemaVersion !== STORE_PROFILE_SCHEMA_VERSION ||
      typeof parsed.profile !== "object" ||
      parsed.profile === null
    ) {
      return null;
    }
    return parsed.profile as StoreProfile;
  } catch {
    return null;
  }
}

// 프로필 저장(수정도 동일 — 같은 키 덮어쓰기).
export function saveStoreProfile(profile: StoreProfile): void {
  if (!hasStorage()) return;
  const envelope: StoredEnvelope = {
    schemaVersion: STORE_PROFILE_SCHEMA_VERSION,
    profile,
  };
  window.localStorage.setItem(STORE_PROFILE_KEY, JSON.stringify(envelope));
}

// 프로필 삭제.
export function clearStoreProfile(): void {
  if (!hasStorage()) return;
  window.localStorage.removeItem(STORE_PROFILE_KEY);
}
