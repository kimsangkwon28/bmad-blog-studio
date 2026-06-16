// constants/tones.ts — 글 톤 4종 (UI 옵션). 라벨 하드코딩 금지(NFR-6).
// blogTypes.ts의 BLOG_TYPES와 동일 패턴.
// ※ 프롬프트 지시문(TONE_INSTRUCTIONS: Record<Tone,string>)은 Epic 4.2에서 이 파일에 추가된다.
import type { Tone } from "@/types";

export interface ToneOption {
  value: Tone;
  label: string;
  description?: string; // 보조 설명(선택)
}

// 순서 = Tone 유니온 순서 = PRD FR-3 표기 순서
export const TONE_OPTIONS: ToneOption[] = [
  { value: "natural", label: "자연스러운 후기", description: "실제 경험을 담담히 적는 후기체." },
  { value: "informative", label: "정보성 리뷰", description: "항목별 정보 전달 중심." },
  { value: "promotional", label: "부드러운 홍보형", description: "강요 없는 부드러운 추천." },
  { value: "casual", label: "친근한 일상형", description: "구어적이고 편안한 말투." },
];
