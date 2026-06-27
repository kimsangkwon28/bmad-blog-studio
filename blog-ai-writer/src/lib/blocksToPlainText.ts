// lib/blocksToPlainText.ts — 인터리브 blocks → 네이버 붙여넣기용 평문(Story 7.3, AC-18.4).
// 순서를 보존하고, 사진 위치에 마커 `[사진 N: 캡션]`를 넣는다(N은 1-based 표기). 순수 함수.
import type { DraftBlock } from "@/types";

export function blocksToPlainText(blocks: DraftBlock[]): string {
  return blocks
    .map((block) =>
      block.type === "photo"
        ? `[사진 ${block.index + 1}${block.caption ? `: ${block.caption}` : ""}]`
        : block.content,
    )
    .join("\n\n");
}
