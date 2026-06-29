// server/generator/openaiGenerator.ts — 실제 OpenAI 생성 구현(Claude 대체).
// 서버 전용 — 클라이언트에서 import 금지(Architecture §2). 접근은 /api/generate 라우트를 통해서만.
// claudeGenerator와 동일한 DraftGenerator 계약(generate(input): Promise<DraftResult>)을 채운다 → 호출부 무변경(교체 비용 0).
//
// 구현 범위(claudeGenerator와 1:1 대응):
//   - API 키 관리(MISSING_API_KEY) + SDK 클라이언트
//   - 프롬프트 빌드(buildPrompt) — provider 무관(동일 프롬프트 재사용)
//   - chat.completions.create 호출 + 응답 텍스트 추출 + parseResponse(공용 파서)
//   - 타임아웃(withTimeout) + 오류 세분화(TIMEOUT/네트워크 UPSTREAM)
//   - 사진(Vision) 포함 시 image_url 블록 전송 + 실패 시 텍스트-only 폴백(AC-17.3)
import OpenAI from "openai";
import type { DraftGenerator } from "./DraftGenerator";
import type { DraftInput, DraftResult, ImageInput } from "@/types";
import { GeneratorError } from "./GeneratorError";
import { buildPrompt } from "@/server/prompts/buildPrompt";
import { parseResponse } from "@/server/parseResponse";
import { withTimeout } from "@/server/withTimeout";
import { GENERATION_CONFIG } from "@/server/config";

type ContentPart = OpenAI.Chat.Completions.ChatCompletionContentPart;
// user 메시지 content 전용 타입(string | 멀티모달 블록 배열). 전체 role union보다 좁혀 오버로드 모호성을 없앤다.
type UserContent = OpenAI.Chat.Completions.ChatCompletionUserMessageParam["content"];

// OpenAI 응답에서 첫 choice의 메시지 텍스트를 꺼낸다.
function extractText(completion: OpenAI.Chat.Completions.ChatCompletion): string {
  return completion.choices[0]?.message?.content ?? "";
}

// ImageInput[] → OpenAI image_url content 블록(data URL base64).
function imageBlocks(images: ImageInput[]): ContentPart[] {
  return images.map((img) => ({
    type: "image_url",
    image_url: { url: `data:${img.mediaType};base64,${img.dataBase64}` },
  }));
}

// user 메시지 content 구성: 사진이 있으면 image 블록 + 텍스트 배열, 없으면 문자열(무회귀).
function buildUserContent(
  userPrompt: string,
  images?: ImageInput[],
): UserContent {
  if (!images || images.length === 0) return userPrompt;
  return [...imageBlocks(images), { type: "text", text: userPrompt }];
}

export const openaiGenerator: DraftGenerator = {
  async generate(input: DraftInput): Promise<DraftResult> {
    // 키 관리: 서버 전용 환경변수에서만 읽는다. 미설정 시 MISSING_API_KEY.
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new GeneratorError("MISSING_API_KEY", "OPENAI_API_KEY가 설정되지 않았습니다.");
    }

    const client = new OpenAI({ apiKey });

    // 입력+규칙으로 단일 프롬프트 조립(system/user). provider 무관 — claude와 동일 프롬프트.
    const prompt = buildPrompt(input);
    const hasImages = !!input.images && input.images.length > 0;

    // 단일 호출 헬퍼. content는 사진 유무에 따라 배열/문자열.
    const callOnce = async (content: UserContent): Promise<DraftResult> => {
      const controller = new AbortController();
      const completion = await withTimeout(
        client.chat.completions.create(
          {
            model: GENERATION_CONFIG.openaiModel,
            max_tokens: GENERATION_CONFIG.maxTokens,
            temperature: GENERATION_CONFIG.temperature,
            messages: [
              { role: "system", content: prompt.system },
              { role: "user", content },
            ],
          },
          { signal: controller.signal },
        ),
        GENERATION_CONFIG.timeoutMs,
        () => controller.abort(), // 타임아웃 시 진행 중 요청 취소(고아 요청 방지)
      );
      // 응답 텍스트 추출 → DraftResult 파싱(필드 방어, 실패 시 PARSE_FAILED).
      return parseResponse(extractText(completion));
    };

    try {
      try {
        // 1차: 사진 포함(있으면 image content 블록 + 텍스트). 없으면 문자열 그대로.
        return await callOnce(buildUserContent(prompt.user, input.images));
      } catch (e) {
        // AC-17.3 graceful 폴백: 사진 포함 호출 실패 시 텍스트-only로 1회 재시도.
        // (타임아웃은 사진과 무관하므로 폴백하지 않고 그대로 전파.)
        if (hasImages && !(e instanceof GeneratorError && e.code === "TIMEOUT")) {
          // base64는 로그에 남기지 않는다(NFR-10) — 사유만 기록.
          console.warn(
            "[openaiGenerator] 사진 포함 생성 실패 → 텍스트-only로 폴백합니다.",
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
        e instanceof OpenAI.APIError
          ? `${e.constructor.name} status=${e.status} type=${e.type ?? "?"} message=${e.message}`
          : e instanceof Error
            ? `${e.name}: ${e.message}`
            : String(e);
      console.error("[openaiGenerator] OpenAI 호출 실패:", detail);
      throw new GeneratorError("UPSTREAM_FAILED", detail);
    }
  },
};
