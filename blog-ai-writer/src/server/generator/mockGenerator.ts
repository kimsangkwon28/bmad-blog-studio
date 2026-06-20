// server/generator/mockGenerator.ts — Mock 생성 구현(Story 3.1).
// 실제 Claude 없이 결과 화면·복사·재생성 UX를 검증하기 위한 가짜 결과(제목3·본문·태그·가이드).
// blogType별로 내용이 달라지며, ~700ms 인위 지연으로 로딩 UX를 검증할 수 있다.
// Epic 4에서 claudeGenerator가 동일한 DraftResult 계약을 채운다(교체 비용 0).
import type { DraftGenerator } from "./DraftGenerator";
import type { DraftInput, DraftResult } from "@/types";

// 로딩 UX 검증용 인위 지연(0.5~1초 범위).
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// 태그를 5~10개 범위로 보정한다(키워드 기반 + 라벨 보강 태그).
function buildTags(keywords: string[], extra: string[]): string[] {
  const base = keywords.map((k) => `#${k.replace(/\s/g, "")}`);
  const merged = [...base, ...extra];
  // 중복 제거 후 최소 5개 보장, 최대 10개로 절단.
  const unique = Array.from(new Set(merged.filter((t) => t.length > 1)));
  const filler = ["#일상기록", "#솔직후기", "#추천", "#리뷰", "#기록"];
  let i = 0;
  while (unique.length < 5 && i < filler.length) {
    if (!unique.includes(filler[i])) unique.push(filler[i]);
    i += 1;
  }
  return unique.slice(0, 10);
}

export const mockGenerator: DraftGenerator = {
  async generate(input: DraftInput): Promise<DraftResult> {
    await delay(700);

    const primary = input.keywords[0] ?? "키워드";

    if (input.blogType === "restaurant") {
      const place = input.restaurant?.placeName ?? "그곳";
      const region = input.restaurant?.region ?? "동네";
      const titles: [string, string, string] = [
        `${primary} 맛집 후기 — ${place} 방문기`,
        `${region} ${primary} 솔직 리뷰`,
        `${place} 다녀온 ${primary} 방문 기록`,
      ];
      const body = [
        `[MOCK 본문 · 맛집/카페]`,
        ``,
        `(도입) 요즘 ${region}에서 ${primary} 찾는 분들 많으시죠. 주말에 ${place}에 다녀온 솔직한 후기를 남겨봅니다.`,
        ``,
        `(본문) 메뉴는 입력하신 내용을 중심으로 구성했습니다. 분위기와 공간, 서비스에 대한 인상을 자연스럽게 풀어내면 좋아요. 실제 방문 디테일(방문 시간, 대기, 자리 등)을 한두 문장 더해 주세요.`,
        ``,
        `(마무리) 전반적으로 다시 찾고 싶은 곳이었습니다. ${region} 근처에서 ${primary} 고민 중이라면 참고가 되길 바랍니다.`,
      ].join("\n");
      return {
        titles,
        body,
        tags: buildTags(input.keywords, [
          `#${region.replace(/\s/g, "")}맛집`,
          "#맛집후기",
          "#카페추천",
          "#먹스타그램",
        ]),
        revisionGuide: [
          "개인 경험 디테일(방문 시간, 분위기, 함께 간 사람)을 한두 문장 추가하세요.",
          "메뉴별 맛 표현을 구체적으로 다듬으면 신뢰도가 올라갑니다.",
          "과장 표현이 없는지, 미방문 단정이 없는지 직접 확인하세요.",
        ],
      };
    }

    // product
    const product = input.product?.productName ?? "제품";
    const category = input.product?.category ?? "카테고리";
    const titles: [string, string, string] = [
      `${primary} ${product} 사용 후기`,
      `${category} 고민? ${primary} 솔직 리뷰`,
      `${product} 써본 ${primary} 사용기`,
    ];
    const body = [
      `[MOCK 본문 · 제품]`,
      ``,
      `(도입) ${category}을(를) 고르다 ${product}을(를) 들이게 된 상황부터 적어봅니다. ${primary} 관련해 고민하던 분들께 도움이 되면 좋겠어요.`,
      ``,
      `(본문) 입력하신 장점을 중심으로 실제 사용 상황을 풀어냈습니다. 사용 목적과 상황, 추천 대상을 자연스럽게 녹이면 좋아요. 효능·효과를 단정하지 말고 실제 경험 범위에서 서술하세요.`,
      ``,
      `(마무리) 전반적으로 만족스러운 ${category}였습니다. ${primary} 고민 중이라면 참고가 되길 바랍니다.`,
    ].join("\n");
    return {
      titles,
      body,
      tags: buildTags(input.keywords, [
        `#${category.replace(/\s/g, "")}`,
        "#제품후기",
        "#사용기",
        "#내돈내산",
      ]),
      revisionGuide: [
        "실제 사용 기간·빈도 등 구체적 경험을 한두 문장 추가하세요.",
        "장점과 함께 아쉬운 점도 한 가지 적으면 신뢰도가 올라갑니다.",
        "효능·효과를 단정하는 표현이 없는지 직접 확인하세요.",
      ],
    };
  },
};
