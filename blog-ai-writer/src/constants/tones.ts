// constants/tones.ts — 글 톤 4종 (UI 옵션) + 프롬프트 지시문. 라벨 하드코딩 금지(NFR-6).
// blogTypes.ts의 BLOG_TYPES와 동일 패턴.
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

// 프롬프트 주입용 톤 지시문 (Story 4.2, Architecture §8). 빌더가 TONE_INSTRUCTIONS[tone]로 사용.
// TONE_OPTIONS(UI 라벨)와 분리 — 모델에 주는 지시는 더 구체적이다.
export const TONE_INSTRUCTIONS: Record<Tone, string> = {
  natural: "자연스러운 후기체. 실제 경험을 담담히 서술. 광고 느낌 배제.",
  informative: "정보 전달 중심. 항목별 설명. 객관적 표현.",
  promotional: "부드러운 홍보형. 강요 없는 추천. 과장 금지.",
  casual: "친근한 일상체. 구어적이고 편안한 말투.",
};
