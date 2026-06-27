// components/result/WarningBanner.tsx — Soft Warning 표시(Story 5.2). 표시 전용·비차단.
// postGenerationScan이 만든 Warning[]를 결과 상단에 정보성으로 노출한다. 결과 자체는 그대로 보인다.
import type { Warning } from "@/types";
import styles from "./WarningBanner.module.css";

interface WarningBannerProps {
  warnings: Warning[];
}

export default function WarningBanner({ warnings }: WarningBannerProps) {
  if (warnings.length === 0) return null;

  return (
    <section className={styles.banner} role="note" aria-label="결과 주의 안내">
      <p className={styles.title}>⚠️ 결과를 올리기 전 확인해 주세요</p>
      <ul className={styles.list}>
        {warnings.map((w, i) => (
          <li key={`${w.type}-${w.phrase}-${i}`} className={styles.item}>
            {w.message}
          </li>
        ))}
      </ul>
    </section>
  );
}
