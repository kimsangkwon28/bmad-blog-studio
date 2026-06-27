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

// 맛집/카페 전용 입력 (Story 2.2). 필수: placeName/region/menus (PRD FR-4).
// 편집 중에는 필수 필드도 빈 문자열일 수 있다(검증은 인라인 오류·Story 2.5 validateInput 담당).
export interface RestaurantInput {
  placeName: string; // 장소명 ★필수
  region: string; // 지역명 ★필수
  menus: string; // 메뉴명(쉼표 구분 표현) ★필수
  visitPurpose?: string; // 방문 목적 (선택)
  atmosphere?: string; // 분위기 (선택)
  highlights?: string; // 맛/서비스/공간 강조점 (선택)
  recommendedFor?: string; // 추천 대상 (선택)
}

// 제품 리뷰/홍보 전용 입력 (Story 2.3). 필수: productName/category/pros (PRD FR-4).
// 편집 중에는 필수 필드도 빈 문자열일 수 있다(검증은 인라인 오류·Story 2.5 validateInput 담당).
export interface ProductInput {
  productName: string; // 제품명 ★필수
  category: string; // 제품 카테고리 ★필수
  pros: string; // 장점 ★필수
  usagePurpose?: string; // 사용 목적 (선택)
  usageContext?: string; // 사용 상황 (선택)
  recommendedFor?: string; // 추천 대상 (선택)
  brandOrStore?: string; // 구매처 또는 브랜드명 (선택)
}

// 가게 프로필 (Epic 6 / FR-16, Architecture §3·§18). Phase 2는 브라우저 localStorage에 영속.
// Phase 3(Epic 8)에서 계정 귀속으로 마이그레이션 — schemaVersion으로 버전 관리.
export interface StoreProfile {
  storeName: string; // 가게명
  category: string; // 업종
  mood?: string; // 분위기 (선택)
  target?: string; // 타겟(추천 대상) (선택)
  defaultTone?: Tone; // 기본 톤 (선택)
}

// 생성 요청에 포함되는 사진 (Epic 7 / FR-2 변경, Architecture §3). base64로 Claude Vision에 전송.
// v3.0에서 사진 전송 정책 반전(NFR-3 철회). 서버 미저장·생성 후 폐기·로그에 base64 미기록(NFR-10).
export interface ImageInput {
  mediaType: "image/jpeg" | "image/png" | "image/webp";
  dataBase64: string; // 원본 base64 (data URL prefix 제외)
}

// 생성 시점 확정 입력 (Story 3.1, Architecture §3).
// CommonInput(편집 상태, tone null 가능)과 달리 DraftInput.tone은 검증 통과 후의 확정 Tone이다.
// 편집 상태 → DraftInput 조립은 Story 3.4(라우트 연결)에서 수행한다.
export interface DraftInput {
  blogType: BlogType;
  keywords: string[]; // 핵심 키워드 (1개 이상 필수)
  tone: Tone; // 확정 톤
  emphasis?: string; // 강조하고 싶은 내용 (선택)
  restaurant?: RestaurantInput; // blogType === 'restaurant'
  product?: ProductInput; // blogType === 'product'
  storeProfile?: StoreProfile; // [Epic 6] 저장된 가게 프로필을 프롬프트에 결합 (optional·비파괴)
  images?: ImageInput[]; // [Epic 7] Vision 분석용 사진(base64). 서버 미저장·폐기(NFR-10). 미포함 시 텍스트만.
}

// [Epic 7 / FR-18] 사진-텍스트 인터리브 결과 블록 (네이버 포스팅 순서, Architecture §3).
// photo.index = 업로드 순서(0-based) → 클라이언트 업로드 미리보기를 참조(base64는 담지 않음).
export type DraftBlock =
  | { type: "photo"; index: number; caption: string }
  | { type: "text"; content: string };

// 생성 결과 (Story 3.1, Architecture §3). Mock과 Claude가 동일하게 채우는 고정 계약.
// 길이 목표(PRD FR-7): body 1,200~1,800자 / titles 3 / tags 5~10 / revisionGuide 2~4.
export interface DraftResult {
  titles: [string, string, string]; // 제목 후보 정확히 3개(튜플로 강제, AC-6.1)
  body: string; // 본문 초안(줄바꿈 보존 평문)
  tags: string[]; // 키워드/태그 5~10개
  revisionGuide: string[]; // 수정 가이드 2~4개
  blocks?: DraftBlock[]; // [Epic 7] 사진→텍스트 인터리브(업로드 순서). optional = 비파괴(AC-18.5).
}

// FR-15 결과 피드백 (3문항, Story 3.5). MVP는 DB 미저장 — console/log 또는 추후 연결.
// thumbs(boolean) 또는 1~5점(number) 둘 다 허용(Architecture §3/§16).
export interface Feedback {
  isNatural: boolean | number; // ① 글이 자연스러운가
  isPublishable: boolean | number; // ② 약간 수정해 올릴 수 있는가
  willReuse: boolean | number; // ③ 다시 사용할 의향
}

// 가드레일 경고 (Soft Warning 전용, Architecture §3). 생성/스캔 로직은 Epic 5 소관 — 여기선 타입만.
export interface Warning {
  type: "exaggeration" | "false_review" | "ranking_guarantee";
  phrase: string; // 감지된 표현
  message: string; // 사용자 안내(한국어)
}

// /api/generate 성공 응답 (Story 3.4). warnings는 Epic 5에서 채움 → optional(비파괴 확장).
export interface GenerateResponse {
  result: DraftResult;
  warnings?: Warning[];
}

// /api/generate 오류 응답 (Story 3.4). message는 한국어.
export interface ErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

// 오류 코드 유니온 (Architecture §3/§5). 일부 코드는 Epic 4/5에서 비로소 사용된다.
export type ApiErrorCode =
  | "INVALID_INPUT" // 필수값 누락
  | "BLOCKED_CATEGORY" // 금지 업종 (Epic 5)
  | "MISSING_API_KEY" // 키 없음 (Epic 4)
  | "UPSTREAM_FAILED" // Claude 호출 실패
  | "PARSE_FAILED" // 응답 파싱 실패 (Epic 4)
  | "TIMEOUT"; // 타임아웃 (Epic 4)
