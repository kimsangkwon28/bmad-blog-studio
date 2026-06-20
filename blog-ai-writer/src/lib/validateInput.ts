// lib/validateInput.ts — 공유 입력 검증(Story 2.5). 순수 함수(부수효과 없음).
// 클라이언트 1차 검증에 사용 → Epic 4에서 서버가 동일 규칙 재수행(신뢰 경계, Architecture §4/§5).
// 편집 중 폼 상태(FormState)를 받는다 — 최종 DraftInput 아님(tone은 null 가능).
// DraftInput 전체 조립은 Epic 3 소관 — 그때 이 함수를 재사용/래핑한다.
import type {
  BlogType,
  CommonInput,
  RestaurantInput,
  ProductInput,
} from "@/types";

export interface FormState {
  blogType: BlogType | null;
  common: CommonInput;
  restaurant: RestaurantInput;
  product: ProductInput;
}

export interface ValidationResult {
  valid: boolean;
  missing: string[]; // 누락된 필수 항목 라벨(한국어)
}

// 공통 필수: 키워드(1개 이상) + 톤.
// 유형별 필수: 맛집 = 장소명·지역명·메뉴명 / 제품 = 제품명·제품 카테고리·장점 (PRD AC-4.3).
export function validateInput(state: FormState): ValidationResult {
  const missing: string[] = [];

  if (state.common.keywords.length === 0) missing.push("핵심 키워드");
  if (state.common.tone === null) missing.push("글 톤");

  if (state.blogType === "restaurant") {
    if (!state.restaurant.placeName.trim()) missing.push("장소명");
    if (!state.restaurant.region.trim()) missing.push("지역명");
    if (!state.restaurant.menus.trim()) missing.push("메뉴명");
  } else if (state.blogType === "product") {
    if (!state.product.productName.trim()) missing.push("제품명");
    if (!state.product.category.trim()) missing.push("제품 카테고리");
    if (!state.product.pros.trim()) missing.push("장점");
  }

  return { valid: missing.length === 0, missing };
}
