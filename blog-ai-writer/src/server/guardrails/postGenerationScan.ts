// server/guardrails/postGenerationScan.ts — 생성 후 경고(Soft Warning, Story 5.2, Architecture §10-B).
// route.ts가 getGenerator().generate() 성공 직후 호출. 결과를 스캔해 Warning[]를 만든다.
// ※ 차단이 아니다(Hard Block은 Story 5.1의 preGenerationGuard 소관). 결과는 그대로 사용자에게 보인다.
// 순수 함수: 부수효과·IO·로그 없음(preGenerationGuard와 동일 스타일).
import type { DraftResult, Warning } from "@/types";
import { SOFT_WARNING_PHRASES } from "@/constants/bannedPhrases";

// type별 사용자 안내(한국어). 매칭된 표현 원문은 phrase에 담아 그대로 보여줘도 무방(결과에 이미 노출됨).
const MESSAGE_BY_TYPE: Record<Warning["type"], (phrase: string) => string> = {
  exaggeration: (p) =>
    `과장으로 보일 수 있는 표현 "${p}"이(가) 포함되어 있어요. 자연스러운 후기를 위해 직접 확인·수정을 권합니다.`,
  ranking_guarantee: (p) =>
    `검색 상위노출은 보장되지 않습니다. "${p}" 같은 표현은 사용하지 않는 것이 좋습니다.`,
  false_review: (p) =>
    `실제 경험 범위를 벗어난 단정으로 보일 수 있는 표현 "${p}"이(가) 있어요. 직접 확인을 권합니다.`,
};

// 결과의 사용자 노출 텍스트(제목·본문·태그)를 하나로 모아 검사.
function collectResultText(result: DraftResult): string {
  return [...result.titles, result.body, ...result.tags].join(" ");
}

// 매칭된 Soft Warning을 Warning[]로 반환. 동일 phrase 중복은 1건으로 dedup. 매칭 없으면 빈 배열.
export function postGenerationScan(result: DraftResult): Warning[] {
  const text = collectResultText(result);
  const warnings: Warning[] = [];
  const seen = new Set<string>();

  for (const rule of SOFT_WARNING_PHRASES) {
    if (seen.has(rule.phrase)) continue;
    if (text.includes(rule.phrase)) {
      seen.add(rule.phrase);
      warnings.push({
        type: rule.type,
        phrase: rule.phrase,
        message: MESSAGE_BY_TYPE[rule.type](rule.phrase),
      });
    }
  }

  return warnings;
}
