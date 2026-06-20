// server/generator/DraftGenerator.ts — 생성기 인터페이스(Story 3.1).
// 교체의 척추: Mock(Epic 3)과 Claude(Epic 4)가 동일한 시그니처/반환 타입을 공유한다.
// 서버 전용 — 클라이언트에서 import 금지(Architecture §2). 접근은 /api/generate 라우트(Story 3.4)를 통해서만.
import type { DraftInput, DraftResult } from "@/types";

export interface DraftGenerator {
  generate(input: DraftInput): Promise<DraftResult>;
}
