// components/result/ResultDisclaimer.tsx — 결과 화면 면책 강조(Story 5.3). 표시 전용·항상 노출.
// 전역 띠(layout.tsx DisclaimerBanner)와 별개로, 결과 맥락에서 초안·확인 필요·상위노출 비보장을 명시.
// 문구는 Story 1.3의 상수에서만 가져온다(하드코딩 금지, NFR-6).
import { DISCLAIMERS } from "@/constants/disclaimers";
import styles from "./ResultDisclaimer.module.css";

export default function ResultDisclaimer() {
  return (
    <p className={styles.disclaimer} role="note">
      {DISCLAIMERS.draft} {DISCLAIMERS.noRankingGuarantee}
    </p>
  );
}
