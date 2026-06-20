// server/generator/index.ts — 생성기 선택자(Story 3.1, Architecture §6).
// GENERATION_MODE로 Mock(Epic 3)과 Claude(Epic 4) 구현체를 교체한다.
// 현재는 mock만 반환한다. Epic 4에서 claudeGenerator를 import하고 아래 분기를 활성화하면 끝.
import type { DraftGenerator } from "./DraftGenerator";
import { mockGenerator } from "./mockGenerator";
// Epic 4: import { claudeGenerator } from "./claudeGenerator";

export function getGenerator(): DraftGenerator {
  // Epic 4 연결 지점:
  //   return process.env.GENERATION_MODE === "claude" ? claudeGenerator : mockGenerator;
  return mockGenerator;
}
