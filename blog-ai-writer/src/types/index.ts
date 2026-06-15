// types/index.ts — Story 1.1 시드.
// 나머지 타입(DraftInput / RestaurantInput / ProductInput / DraftResult / Warning / Feedback 등)은
// 소관 Story(Epic 2~5)에서 Architecture §3 정의에 따라 추가한다.

// 글 유형 (Story 1.2~)
export type BlogType = "restaurant" | "product";

// 글 톤 4종 (Story 2.1~)
export type Tone = "natural" | "informative" | "promotional" | "casual";
