"use client";

// components/result/InterleaveView.tsx — 사진-텍스트 인터리브 결과(Story 7.3, AC-18.3/18.4).
// blocks를 업로드 순서대로 photo(미리보기+캡션)/text 교차 렌더. photo.index로 imageUrls를 참조한다.
// 복사 시 순서 보존 + 사진 위치 마커(blocksToPlainText). 표시 전용.
import type { DraftBlock } from "@/types";
import { blocksToPlainText } from "@/lib/blocksToPlainText";
import CopyButton from "./CopyButton";
import styles from "./InterleaveView.module.css";

interface InterleaveViewProps {
  blocks: DraftBlock[];
  imageUrls: string[]; // 업로드 사진 Object URL(업로드 순서). photo.index로 참조.
}

export default function InterleaveView({ blocks, imageUrls }: InterleaveViewProps) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <CopyButton text={blocksToPlainText(blocks)} label="사진 포함 순서 복사" />
      </div>
      <ol className={styles.flow}>
        {blocks.map((block, i) =>
          block.type === "photo" ? (
            <li key={`p-${i}`} className={styles.photo}>
              {imageUrls[block.index] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imageUrls[block.index]}
                  alt={block.caption || `사진 ${block.index + 1}`}
                  className={styles.thumb}
                />
              ) : (
                <div className={styles.placeholder}>[사진 {block.index + 1}]</div>
              )}
              {block.caption && <p className={styles.caption}>{block.caption}</p>}
            </li>
          ) : (
            <li key={`t-${i}`} className={styles.text}>
              {block.content}
            </li>
          ),
        )}
      </ol>
    </div>
  );
}
