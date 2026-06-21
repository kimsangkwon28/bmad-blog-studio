// server/generator/GeneratorError.ts — 생성기 내부 오류 표현(Story 4.1).
// 서버 전용. 생성기(claude/mock)가 실패 사유를 ApiErrorCode로 운반하면,
// 라우트(route.ts)의 mapGeneratorError가 이를 HTTP 상태 + 한국어 메시지로 매핑한다(Architecture §5).
// message는 디버그/로그용 내부 메시지일 뿐 — 사용자 노출 메시지는 라우트가 별도로 결정한다(키/스택 비노출).
import type { ApiErrorCode } from "@/types";

export class GeneratorError extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message?: string) {
    super(message ?? code);
    this.name = "GeneratorError";
    this.code = code;
  }
}
