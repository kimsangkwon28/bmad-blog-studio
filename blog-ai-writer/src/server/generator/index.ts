// server/generator/index.ts — 생성기 선택자(Story 3.1, Architecture §6).
// GENERATION_MODE로 Mock / OpenAI / Claude 구현체를 교체한다(동일 DraftGenerator 계약 → 호출부 무변경).
import type { DraftGenerator } from "./DraftGenerator";
import { mockGenerator } from "./mockGenerator";
import { openaiGenerator } from "./openaiGenerator";
import { claudeGenerator } from "./claudeGenerator";

export function getGenerator(): DraftGenerator {
  // 실제 생성은 openai(현재 프로덕션) 또는 claude(레거시) 모드에서만. 기본(미설정/mock)은 mockGenerator.
  switch (process.env.GENERATION_MODE) {
    case "openai":
      return openaiGenerator;
    case "claude":
      return claudeGenerator;
    default:
      return mockGenerator;
  }
}
