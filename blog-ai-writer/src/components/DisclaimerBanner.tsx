// components/DisclaimerBanner.tsx — 면책·비보장 안내 (전 화면 고정 노출).
// 상태·이벤트 없음 → 서버 컴포넌트('use client' 없음, AC-7). layout.tsx가 렌더.
// 문구는 반드시 상수에서만 가져온다(AC-1).
import { DISCLAIMER_SUMMARY } from "@/constants/disclaimers";
import styles from "./DisclaimerBanner.module.css";

export default function DisclaimerBanner() {
  return (
    <p className={styles.banner} role="note">
      {DISCLAIMER_SUMMARY}
    </p>
  );
}
