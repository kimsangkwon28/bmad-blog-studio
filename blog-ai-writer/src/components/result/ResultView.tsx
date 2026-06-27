"use client";

// components/result/ResultView.tsx — 결과 컨테이너(Story 3.2). 표시 전용.
// DraftResult 하나만 받아 4개 섹션(제목3·본문·태그·가이드)을 조립한다. Mock/Claude 공용.
// 복사 버튼(3.3)·피드백(3.5)·경고(Epic 5)는 후속 Story에서 이 컨테이너에 합류한다.
import type { DraftResult, Warning } from "@/types";
import TitleList from "./TitleList";
import BodyDraft from "./BodyDraft";
import TagList from "./TagList";
import RevisionGuide from "./RevisionGuide";
import FeedbackWidget from "./FeedbackWidget";
import WarningBanner from "./WarningBanner";
import ResultDisclaimer from "./ResultDisclaimer";
import InterleaveView from "./InterleaveView";
import styles from "./ResultView.module.css";

interface ResultViewProps {
  result: DraftResult;
  warnings?: Warning[]; // Soft Warning(Story 5.2) — 비차단 정보성 표시.
  imageUrls?: string[]; // 업로드 사진 Object URL(Story 7.3) — blocks 인터리브 렌더용.
}

export default function ResultView({ result, warnings, imageUrls }: ResultViewProps) {
  return (
    <div className={styles.view}>
      {/* Soft Warning(Story 5.2) — 결과 상단, 차단 아님. */}
      {warnings && warnings.length > 0 && <WarningBanner warnings={warnings} />}

      <section className={styles.section}>
        <h2 className={styles.heading}>제목 후보</h2>
        <TitleList titles={result.titles} />
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>본문 초안</h2>
        <BodyDraft body={result.body} />
      </section>

      {/* 사진-텍스트 인터리브(Story 7.3) — blocks가 있을 때만(비파괴). */}
      {result.blocks && result.blocks.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.heading}>사진 포함 순서 (네이버 붙여넣기용)</h2>
          <InterleaveView blocks={result.blocks} imageUrls={imageUrls ?? []} />
        </section>
      )}

      <section className={styles.section}>
        <h2 className={styles.heading}>키워드/태그</h2>
        <TagList tags={result.tags} />
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>수정 가이드</h2>
        <RevisionGuide guide={result.revisionGuide} />
      </section>

      {/* FR-15 결과 피드백(Story 3.5) — 결과 화면 하단. Story 7.4: Vision 글 여부를 측정에 전달. */}
      <FeedbackWidget
        usedVision={(imageUrls?.length ?? 0) > 0 || (result.blocks?.length ?? 0) > 0}
      />

      {/* 초안·확인 필요·상위노출 비보장 면책(Story 5.3) — 항상 노출. */}
      <ResultDisclaimer />
    </div>
  );
}
