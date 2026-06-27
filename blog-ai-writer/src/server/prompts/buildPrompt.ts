// server/prompts/buildPrompt.ts — 프롬프트 디스패처 + 유형별 빌더(Story 4.2, Architecture §8).
// 서버 전용 — 클라이언트 import 금지. 순수 함수(부작용·네트워크 없음): 동일 입력 → 동일 출력.
// 규칙은 전부 상수 파일에서 가져오고, 여기서는 조립만 한다(NFR-6).
// 반환값은 Story 4.3에서 claudeGenerator가 system/user로 messages.create에 사용한다(§7).
import type { DraftInput, RestaurantInput, ProductInput } from "@/types";
import { TONE_INSTRUCTIONS } from "@/constants/tones";
import { OUTPUT_SCHEMA, BLOCKS_SCHEMA } from "@/constants/outputSchema";
import {
  OUTPUT_TARGETS,
  KEYWORD_RULES,
  RESTAURANT_STRUCTURE,
  PRODUCT_STRUCTURE,
} from "@/constants/structureRules";
import { SAFETY_RULES } from "./safetyRules";

export interface BuiltPrompt {
  system: string;
  user: string;
}

// 길이·개수 목표를 프롬프트 문자열로(AC-4.2.2).
function lengthRules(): string {
  const t = OUTPUT_TARGETS;
  return [
    `- 본문 길이: ${t.bodyMinChars}~${t.bodyMaxChars}자.`,
    `- 제목 후보: 정확히 ${t.titleCount}개(각 제목에 핵심 키워드 1회 포함).`,
    `- 태그: ${t.tagMin}~${t.tagMax}개.`,
    `- 수정 가이드: ${t.guideMin}~${t.guideMax}개.`,
    `- ${KEYWORD_RULES}`,
  ].join("\n");
}

// 구조 단계 배열 → 번호 매긴 블록.
function structureBlock(steps: readonly string[]): string {
  return steps.map((s, i) => `${i + 1}. ${s}`).join("\n");
}

// "라벨: 값" 줄 — 값이 비면 줄 자체를 생략.
function field(label: string, value?: string): string | null {
  const v = (value ?? "").trim();
  return v ? `- ${label}: ${v}` : null;
}

function userBlock(lines: (string | null)[]): string {
  return lines.filter((l): l is string => l !== null).join("\n");
}

// Vision 지시(Story 7.2, Architecture §8). 사진이 있을 때만 system에 환각 억제 + 반영 지시를 추가한다.
// 실제 image content 블록 전송은 claudeGenerator가 담당 — 여기서는 프롬프트 지시만.
const VISION_INSTRUCTION =
  "첨부된 사진을 참고해 음식·공간·분위기 등 시각적 디테일을 본문에 자연스럽게 반영하라. 단, 사진에서 확신할 수 없는 사실(브랜드·가격·원산지 등)은 단정하지 말고 일반적 표현으로 서술하라(환각 억제).";

function visionLines(input: DraftInput): string[] {
  // 사진이 있을 때만: 본문 반영 지시 + blocks(인터리브) 출력 지시(Story 7.2·7.3).
  return input.images && input.images.length > 0
    ? ["", "[사진 반영]", VISION_INSTRUCTION, "", "[사진-텍스트 순서]", BLOCKS_SCHEMA]
    : [];
}

// 가게 프로필 결합 지점(Story 6.2, Architecture §8·§18). Vision(Epic 7)과 공유하는 단일 합류 지점.
// input.storeProfile이 있으면 "가게 정보" 컨텍스트 줄을 만든다. 없으면 빈 배열(비파괴).
function storeProfileBlock(input: DraftInput): (string | null)[] {
  const sp = input.storeProfile;
  if (!sp) return [];
  return [
    field("가게명", sp.storeName),
    field("업종", sp.category),
    field("가게 분위기", sp.mood),
    field("주요 타겟", sp.target),
  ];
}

function commonUserHead(input: DraftInput): (string | null)[] {
  return [
    field("핵심 키워드", input.keywords.join(", ")),
    field("강조하고 싶은 내용", input.emphasis),
    ...storeProfileBlock(input),
  ];
}

function restaurantPrompt(input: DraftInput): BuiltPrompt {
  const r: RestaurantInput =
    input.restaurant ?? { placeName: "", region: "", menus: "" };

  const system = [
    "당신은 네이버 블로그용 맛집/카페 후기 '초안'을 쓰는 한국어 글쓰기 도우미다.",
    "",
    "[안전 규칙]",
    SAFETY_RULES.trim(),
    "",
    "[글 구조 — 아래 6단을 순서대로 따른다]",
    structureBlock(RESTAURANT_STRUCTURE),
    "",
    "[톤]",
    TONE_INSTRUCTIONS[input.tone],
    "",
    "[길이·키워드 규칙]",
    lengthRules(),
    "",
    "[출력 형식]",
    OUTPUT_SCHEMA,
    ...visionLines(input),
  ].join("\n");

  const user = userBlock([
    "다음 정보로 맛집/카페 후기 초안을 작성하라.",
    ...commonUserHead(input),
    field("장소명", r.placeName),
    field("지역", r.region),
    field("메뉴", r.menus),
    field("방문 목적", r.visitPurpose),
    field("분위기", r.atmosphere),
    field("강조점(맛/서비스/공간)", r.highlights),
    field("추천 대상", r.recommendedFor),
  ]);

  return { system, user };
}

function productPrompt(input: DraftInput): BuiltPrompt {
  const p: ProductInput =
    input.product ?? { productName: "", category: "", pros: "" };

  const system = [
    "당신은 네이버 블로그용 제품 리뷰/홍보 글 '초안'을 쓰는 한국어 글쓰기 도우미다.",
    "",
    "[안전 규칙]",
    SAFETY_RULES.trim(),
    "- (제품 글 강조) 효능·효과를 단정하지 말고 실제 사용 경험 범위에서만 서술하라.",
    "",
    "[글 구조 — 아래 7단을 순서대로 따른다]",
    structureBlock(PRODUCT_STRUCTURE),
    "",
    "[톤]",
    TONE_INSTRUCTIONS[input.tone],
    "",
    "[길이·키워드 규칙]",
    lengthRules(),
    "",
    "[출력 형식]",
    OUTPUT_SCHEMA,
    ...visionLines(input),
  ].join("\n");

  const user = userBlock([
    "다음 정보로 제품 리뷰/홍보 글 초안을 작성하라.",
    ...commonUserHead(input),
    field("제품명", p.productName),
    field("카테고리", p.category),
    field("장점", p.pros),
    field("사용 목적", p.usagePurpose),
    field("사용 상황", p.usageContext),
    field("추천 대상", p.recommendedFor),
    field("구매처/브랜드", p.brandOrStore),
  ]);

  return { system, user };
}

// 디스패처(AC-4.2.3): blogType에 따라 유형별 빌더로 분기.
export function buildPrompt(input: DraftInput): BuiltPrompt {
  return input.blogType === "restaurant"
    ? restaurantPrompt(input)
    : productPrompt(input);
}
