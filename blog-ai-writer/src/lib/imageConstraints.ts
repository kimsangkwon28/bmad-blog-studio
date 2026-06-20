// lib/imageConstraints.ts — 사진 제약 상수(FR-2 확정값, Architecture §9).
// ImageUploader가 참조 — 매직 넘버/형식 하드코딩 금지(NFR-6).
// 사진은 클라이언트 미리보기 전용 — 외부(Claude 포함) 전송 없음(NFR-3).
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
