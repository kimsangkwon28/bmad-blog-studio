// types/index.ts — Story 1.1 시드.
// 나머지 타입(DraftInput / RestaurantInput / ProductInput / DraftResult / Warning / Feedback 등)은
// 소관 Story(Epic 2~5)에서 Architecture §3 정의에 따라 추가한다.

// 글 유형 (Story 1.2~)
export type BlogType = "restaurant" | "product";

// 글 톤 4종 (Story 2.1~)
export type Tone = "natural" | "informative" | "promotional" | "casual";

// 편집 중 공통 입력 슬라이스 (폼 작성 상태). 생성 시점에 DraftInput으로 합쳐진다(Epic 3).
// tone은 선택 전 null, keywords는 1개 이상이어야 유효(검증은 Story 2.5/서버).
export interface CommonInput {
  keywords: string[];
  tone: Tone | null;
  emphasis: string; // 선택. 미입력 시 ''.
}
