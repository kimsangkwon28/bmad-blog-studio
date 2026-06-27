// server/generator/claudeGenerator.ts — 실제 Claude 생성 구현(Epic 4).
// 서버 전용 — 클라이언트에서 import 금지(Architecture §2). 접근은 /api/generate 라우트를 통해서만.
// Mock과 동일한 DraftGenerator 계약(generate(input): Promise<DraftResult>)을 채운다 → 호출부 무변경(교체 비용 0).
//
// 구현 범위:
//   - API 키 관리(MISSING_API_KEY) + SDK 클라이언트(Story 4.1)
//   - 프롬프트 빌드(buildPrompt) (Story 4.2)
//   - messages.create 호출 + 응답 텍스트 추출 + parseResponse(Mock→실제 교체) (Story 4.3)
//   - 타임아웃(withTimeout) + 오류 세분화(TIMEOUT/네트워크 UPSTREAM) (Story 4.4)
// 기본 GENERATION_MODE=mock이므로 이 경로는 사용자가 claude로 전환하기 전까지 실행되지 않는다.
import Anthropic from "@anthropic-ai/sdk";
import type { DraftGenerator } from "./DraftGenerator";
import type { DraftInput, DraftResult, ImageInput } from "@/types";
import { GeneratorError } from "./GeneratorError";
import { buildPrompt } from "@/server/prompts/buildPrompt";
import { parseResponse } from "@/server/parseResponse";
import { withTimeout } from "@/server/withTimeout";
import { GENERATION_CONFIG } from "@/server/config";

// Anthropic 응답(content block 배열)에서 text 블록만 골라 이어 붙인다.
function extractText(msg: Anthropic.Message): string {
  return msg.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("");
}

// ImageInput[] → Anthropic image content 블록(base64). (Story 7.2, claude-api 레퍼런스 포맷)
function imageBlocks(images: ImageInput[]): Anthropic.ImageBlockParam[] {
  return images.map((img) => ({
    type: "image",
    source: { type: "base64", media_type: img.mediaType, data: img.dataBase64 },
  }));
}

// user 메시지 content 구성: 사진이 있으면 image 블록 + 텍스트 배열, 없으면 문자열(무회귀).
function buildUserContent(
  userPrompt: string,
  images?: ImageInput[],
): Anthropic.MessageParam["content"] {
  if (!images || images.length === 0) return userPrompt;
  return [...imageBlocks(images), { type: "text", text: userPrompt }];
}

export const claudeGenerator: DraftGenerator = {
  async generate(input: DraftInput): Promise<DraftResult> {
    // 키 관리(AC-4.1.2/4.1.3): 서버 전용 환경변수에서만 읽는다. 미설정 시 MISSING_API_KEY.
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new GeneratorError("MISSING_API_KEY", "ANTHROPIC_API_KEY가 설정되지 않았습니다.");
    }

    const client = new Anthropic({ apiKey });

    // Story 4.2: 입력+규칙으로 단일 프롬프트 조립(system/user).
    const prompt = buildPrompt(input);
    const hasImages = !!input.images && input.images.length > 0;

    // 단일 호출 헬퍼(Story 4.3·4.4). content는 사진 유무에 따라 배열/문자열(Story 7.2).
    const callOnce = async (
      content: Anthropic.MessageParam["content"],
    ): Promise<DraftResult> => {
      const controller = new AbortController();
      const msg = await withTimeout(
        client.messages.create(
          {
            model: GENERATION_CONFIG.model,
            max_tokens: GENERATION_CONFIG.maxTokens,
            temperature: GENERATION_CONFIG.temperature,
            system: prompt.system,
            messages: [{ role: "user", content }],
          },
          { signal: controller.signal },
        ),
        GENERATION_CONFIG.timeoutMs,
        () => controller.abort(), // 타임아웃 시 진행 중 요청 취소(고아 요청 방지)
      );
      // 응답 텍스트 추출 → DraftResult 파싱(필드 방어, 실패 시 PARSE_FAILED).
      return parseResponse(extractText(msg));
    };

    try {
      try {
        // 1차: 사진 포함(있으면 image content 블록 + 텍스트). 없으면 문자열 그대로.
        return await callOnce(buildUserContent(prompt.user, input.images));
      } catch (e) {
        // AC-17.3 graceful 폴백: 사진 포함 호출 실패 시 텍스트-only로 1회 재시도.
        // (타임아웃은 사진과 무관하므로 폴백하지 않고 그대로 전파.)
        if (
          hasImages &&
          !(e instanceof GeneratorError && e.code === "TIMEOUT")
        ) {
          // base64는 로그에 남기지 않는다(NFR-10) — 사유만 기록.
          console.warn(
            "[claudeGenerator] 사진 포함 생성 실패 → 텍스트-only로 폴백합니다.",
          );
          return await callOnce(prompt.user);
        }
        throw e;
      }
    } catch (e) {
      // 이미 분류된 오류(TIMEOUT/PARSE_FAILED 등)는 코드 보존. 그 외 SDK/네트워크 예외만 UPSTREAM으로 래핑.
      if (e instanceof GeneratorError) throw e;
      // 서버 콘솔에 실제 원인을 남긴다(진단용). SDK 오류 메시지에는 키가 포함되지 않는다.
      // 클라이언트 응답에는 노출되지 않음(라우트가 일반 메시지로 매핑).
      const detail =
        e instanceof Anthropic.APIError
          ? `${e.constructor.name} status=${e.status} type=${e.type ?? "?"} message=${e.message}`
          : e instanceof Error
            ? `${e.name}: ${e.message}`
            : String(e);
      console.error("[claudeGenerator] Claude 호출 실패:", detail);
      throw new GeneratorError("UPSTREAM_FAILED", detail);
    }
  },
};
