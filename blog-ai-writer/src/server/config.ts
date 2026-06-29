// server/config.ts — Claude 생성 모델 설정 단일 출처(Story 4.1, Architecture §7).
// 서버 전용 — 클라이언트에서 import 금지. 모델/파라미터/타임아웃은 반드시 이 한 곳에서만 관리(NFR-6).
// 값은 PRD v2.1 Q10 + Architecture §7 확정값.

export const GENERATION_CONFIG = {
  // [Claude 경로] 기본 모델 확정. 환경변수로 오버라이드 가능(미설정 시 기본값).
  model: process.env.CLAUDE_MODEL ?? "claude-sonnet-4-6",
  // [OpenAI 경로] 기본 모델. 환경변수 OPENAI_MODEL로 오버라이드 가능.
  // gpt-4o는 Vision(image input)·긴 출력·JSON 지시를 모두 지원 → 기존 프롬프트 그대로 재사용 가능.
  openaiModel: process.env.OPENAI_MODEL ?? "gpt-4o",
  // 본문 1,200~1,800자 + 제목3·태그·가이드를 한 번에 담기 위해 8192로 상향(PRD v2.1 확정).
  maxTokens: 8192,
  // temperature/top_p는 하나만 사용(둘 다 동시 조정 금지).
  temperature: 0.7,
  // 생성 호출 상한(ms). 초과 시 TIMEOUT 처리(Story 4.4).
  // VPN 프록시 경유 시 지연이 커서 3분으로 상향(로컬 개발 환경 기준).
  timeoutMs: 180_000,
  // structured JSON 출력 우선(프롬프트가 JSON만 내도록 지시 — Story 4.2/4.3).
  useStructuredJson: true,
  // assistant prefill 미사용(PRD v2.1 확정).
  useAssistantPrefill: false,
  // Vision(Epic 7, Story 7.2): 기본 모델 claude-sonnet-4-6은 image input(base64) 지원.
  // 이미지 제약(최대 5장/장당 5MB/전체 20MB/jpg·png·webp)은 lib/imageConstraints.ts에서 관리.
  // 사진은 서버 미저장·생성 후 폐기·로그에 base64 미기록(NFR-10).
  visionEnabled: true,
} as const;
