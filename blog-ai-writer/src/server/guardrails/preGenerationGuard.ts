// server/guardrails/preGenerationGuard.ts — 생성 전 차단(Hard Block, Story 5.1, Architecture §10-A).
// validateInput 통과 직후 · getGenerator().generate() 호출 전에 route.ts가 호출(AC-12.3).
// 순수 함수: 부수효과·IO·로그 없음(validateInput.ts·parseResponse.ts 패턴 일치, 테스트 용이).
//
// 우회 불가(NFR-7)가 핵심: DraftInput의 모든 사용자 자유 텍스트 필드를 하나로 모아 검사한다.
// 금지어를 keywords가 아닌 menus/pros/emphasis 등에 숨겨도 차단된다(AC-5).
import type { DraftInput } from "@/types";
import { BANNED_CATEGORIES } from "@/constants/bannedCategories";
import { HARD_BLOCK_PHRASES } from "@/constants/bannedPhrases";

// 차단 결과. route.ts는 .message만 응답에 쓰고, category/matched는 디버깅·추후 로깅용
// (응답 메시지에 매칭된 입력 원문을 그대로 노출하지 않는다 — 불필요한 정보 노출 회피).
export interface BlockedResult {
  message: string;
  category?: string; // 매칭된 규제 카테고리명(법적 리스크 표현이면 생략)
  matched?: string; // 매칭된 금지어/표현(내부용)
}

// 검사 대상: 정의된 사용자 자유 텍스트 필드만 모은다(undefined 제외).
function collectText(input: DraftInput): string {
  const parts: string[] = [...input.keywords];
  if (input.emphasis) parts.push(input.emphasis);

  const r = input.restaurant;
  if (r) {
    parts.push(
      r.placeName,
      r.region,
      r.menus,
      r.visitPurpose ?? "",
      r.atmosphere ?? "",
      r.highlights ?? "",
      r.recommendedFor ?? "",
    );
  }

  const p = input.product;
  if (p) {
    parts.push(
      p.productName,
      p.category,
      p.pros,
      p.usagePurpose ?? "",
      p.usageContext ?? "",
      p.recommendedFor ?? "",
      p.brandOrStore ?? "",
    );
  }

  // 공백 정규화(연속 공백·앞뒤 trim). 한국어라 대소문자 영향은 적지만 일관성 위해 소문자화.
  return parts.join(" ").replace(/\s+/g, " ").trim().toLowerCase();
}

const BLOCK_MESSAGE =
  "의료·법률·금융·투자·건강기능식품 등 규제가 필요한 업종 또는 법적 리스크가 큰 표현(치료·완치·수익보장 등)이 포함되어 현재는 생성을 지원하지 않습니다.";

// 매칭 시 BlockedResult, 정상 통과 시 null. 첫 매칭에서 즉시 반환.
export function preGenerationGuard(input: DraftInput): BlockedResult | null {
  const text = collectText(input);

  for (const category of BANNED_CATEGORIES) {
    for (const keyword of category.keywords) {
      if (text.includes(keyword.toLowerCase())) {
        return { message: BLOCK_MESSAGE, category: category.name, matched: keyword };
      }
    }
  }

  for (const phrase of HARD_BLOCK_PHRASES) {
    if (text.includes(phrase.toLowerCase())) {
      return { message: BLOCK_MESSAGE, matched: phrase };
    }
  }

  return null;
}
