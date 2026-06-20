// constants/formFields.ts — 유형별 입력 항목 스키마(폼 데이터-드리븐 렌더, NFR-6).
// Story 2.2: RESTAURANT_FIELDS. Story 2.3에서 PRODUCT_FIELDS를 같은 파일에 추가한다.
import type { RestaurantInput } from "@/types";

export interface FormFieldDef<T> {
  name: keyof T;
  label: string;
  required: boolean;
  type: "text" | "textarea";
  placeholder?: string;
}

// 순서·라벨은 PRD FR-4 맛집 항목 기준(필수 3 → 선택 4).
export const RESTAURANT_FIELDS: FormFieldDef<RestaurantInput>[] = [
  { name: "placeName", label: "장소명", required: true, type: "text", placeholder: "예: 블루보틀 성수" },
  { name: "region", label: "지역명", required: true, type: "text", placeholder: "예: 서울 성수동" },
  { name: "menus", label: "메뉴명", required: true, type: "text", placeholder: "예: 아메리카노, 크루아상 (쉼표로 구분)" },
  { name: "visitPurpose", label: "방문 목적", required: false, type: "text", placeholder: "예: 주말 친구와 나들이" },
  { name: "atmosphere", label: "분위기", required: false, type: "text", placeholder: "예: 조용하고 아늑함" },
  { name: "highlights", label: "맛/서비스/공간 강조점", required: false, type: "textarea", placeholder: "예: 디저트가 특히 훌륭, 직원 친절" },
  { name: "recommendedFor", label: "추천 대상", required: false, type: "text", placeholder: "예: 데이트, 작업하기 좋은 곳" },
];
