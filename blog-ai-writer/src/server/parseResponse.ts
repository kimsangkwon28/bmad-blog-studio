// server/parseResponse.ts — 모델 출력 텍스트 → DraftResult 파싱 + 필드 방어(Story 4.3, Architecture §7).
// 서버 전용. 순수 함수(string 입력 → DraftResult): Anthropic SDK 타입에 의존하지 않아 단독 검증이 쉽다.
// msg → text 추출은 claudeGenerator가 담당하고, 여기는 텍스트만 받는다.
// 프롬프트가 JSON만 출력하도록 지시(§8)하지만, 코드펜스/머리말이 섞일 수 있으므로 방어적으로 추출한다.
import type { DraftResult, DraftBlock } from "@/types";
import { GeneratorError } from "./generator/GeneratorError";

// blocks(Story 7.3) 파싱 — optional·비파괴. 유효 항목만 담고, 하나도 없으면 undefined(미포함).
function parseBlocks(v: unknown): DraftBlock[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const blocks: DraftBlock[] = [];
  for (const raw of v) {
    if (typeof raw !== "object" || raw === null) continue;
    const o = raw as Record<string, unknown>;
    if (
      o.type === "photo" &&
      typeof o.index === "number" &&
      Number.isInteger(o.index) &&
      o.index >= 0
    ) {
      blocks.push({
        type: "photo",
        index: o.index,
        caption: typeof o.caption === "string" ? o.caption.trim() : "",
      });
    } else if (o.type === "text" && typeof o.content === "string" && o.content.trim()) {
      blocks.push({ type: "text", content: o.content.trim() });
    }
  }
  return blocks.length > 0 ? blocks : undefined;
}

// 응답 텍스트에서 JSON 객체 블록만 추출(첫 '{' ~ 마지막 '}'). 실패 시 PARSE_FAILED.
function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new GeneratorError("PARSE_FAILED", "응답에서 JSON 객체를 찾지 못했습니다.");
  }
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new GeneratorError("PARSE_FAILED", "응답 JSON 파싱에 실패했습니다.");
  }
}

// 문자열 배열로 정규화(비문자 제거, trim).
function toStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string").map((s) => s.trim()).filter(Boolean);
}

// titles를 정확히 3개로 보정(부족 패딩 / 초과 절단). DraftResult.titles 튜플 계약 충족(AC-6.1).
function normalizeTitles(v: unknown): [string, string, string] {
  const arr = toStringArray(v);
  const filled = [...arr];
  while (filled.length < 3) {
    filled.push(`제목 후보 ${filled.length + 1}`);
  }
  return [filled[0], filled[1], filled[2]];
}

export function parseResponse(text: string): DraftResult {
  const parsed = extractJson(text);
  const obj =
    typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};

  // body는 핵심 필드 — 비문자/빈 값이면 파싱 실패로 본다(AC-4.3.4).
  const body = typeof obj.body === "string" ? obj.body.trim() : "";
  if (!body) {
    throw new GeneratorError("PARSE_FAILED", "본문(body)이 비어 있습니다.");
  }

  const tags = toStringArray(obj.tags); // 빈 배열 허용
  const revisionGuide = toStringArray(obj.revisionGuide);
  const blocks = parseBlocks(obj.blocks); // Story 7.3: optional·비파괴

  return {
    titles: normalizeTitles(obj.titles),
    body,
    tags,
    // 비면 기본 가이드 1개 주입(AC-4.3.4).
    revisionGuide:
      revisionGuide.length > 0
        ? revisionGuide
        : ["생성된 초안을 직접 읽고 사실·표현을 확인한 뒤 게시하세요."],
    // blocks는 있을 때만 포함(없으면 키 자체를 넣지 않아 비파괴).
    ...(blocks ? { blocks } : {}),
  };
}
