// constants/storeProfile.ts — 가게 프로필 localStorage 키/스키마 상수(Story 6.1, Architecture §18).
// 키/스키마를 상수로 분리(NFR-6, AC-16.5). 저장 형태: { schemaVersion: number, profile: StoreProfile }.
// schemaVersion은 Phase 3(Epic 8) 계정 귀속 마이그레이션을 대비한다.

export const STORE_PROFILE_KEY = "blogAiWriter.storeProfile.v1";
export const STORE_PROFILE_SCHEMA_VERSION = 1;
