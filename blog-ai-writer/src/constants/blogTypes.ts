// constants/blogTypes.ts — 글 유형 enum·라벨·설명 (NFR-6 규칙 분리)
// Epic 2(유형별 폼 분기)·Epic 4(유형별 프롬프트 분기)가 이 상수를 공유 참조한다.
import type { BlogType } from "@/types";

export interface BlogTypeOption {
  value: BlogType;
  label: string; // 카드 제목
  description: string; // 카드 보조 설명(1줄)
}

// 순서 고정: 맛집 → 제품 (PRD §7 S-1, FR-1 표기 순서)
export const BLOG_TYPES: BlogTypeOption[] = [
  {
    value: "restaurant",
    label: "맛집/카페 리뷰",
    description: "방문한 음식점·카페 후기 초안을 만듭니다.",
  },
  {
    value: "product",
    label: "제품 리뷰/홍보",
    description: "사용한 제품의 리뷰·홍보 글 초안을 만듭니다.",
  },
];
