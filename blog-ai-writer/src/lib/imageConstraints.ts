// lib/imageConstraints.ts — 사진 제약 상수(FR-2 확정값, Architecture §9).
// ImageUploader가 참조 — 매직 넘버/형식 하드코딩 금지(NFR-6).
// [v3.0/Story 7.1·7.2] NFR-3("외부 미전송") 철회: 사진은 생성 시 base64로 Claude Vision에 전송된다.
// 단 서버 미저장·생성 후 폐기·로그에 base64 미기록(NFR-10).
export const IMAGE_CONSTRAINTS = {
  maxCount: 5, // 최대 5장
  maxBytesPerFile: 5 * 1024 * 1024, // 장당 5MB
  maxBytesTotal: 20 * 1024 * 1024, // 전체 합계 20MB
  acceptedTypes: ["image/jpeg", "image/png", "image/webp"], // jpg/jpeg/png/webp
} as const;

// <input type="file" accept="..."> 용 문자열.
export const IMAGE_ACCEPT = IMAGE_CONSTRAINTS.acceptedTypes.join(",");

// MB 단위 환산(오류 메시지 표기용).
const MB = 1024 * 1024;
export const MAX_MB_PER_FILE = IMAGE_CONSTRAINTS.maxBytesPerFile / MB;
export const MAX_MB_TOTAL = IMAGE_CONSTRAINTS.maxBytesTotal / MB;
