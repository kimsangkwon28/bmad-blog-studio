"use client";

// 화면 상태 머신(select→form→loading→result/error). 면책 배너는 layout.tsx가 전 화면 고정 노출(Story 1.3).
// Story 2.x: 폼/검증. Story 3.4: /api/generate 연결 + loading/result/error + 재생성/입력 보존.
import { useState } from "react";
import type {
  BlogType,
  CommonInput,
  RestaurantInput,
  ProductInput,
  DraftInput,
  DraftResult,
} from "@/types";
import { BLOG_TYPES } from "@/constants/blogTypes";
import TypeSelector from "@/components/TypeSelector";
import CommonFields from "@/components/forms/CommonFields";
import RestaurantForm from "@/components/forms/RestaurantForm";
import ProductForm from "@/components/forms/ProductForm";
import ImageUploader from "@/components/forms/ImageUploader";
import GenerateButton from "@/components/forms/GenerateButton";
import ResultView from "@/components/result/ResultView";
import { validateInput } from "@/lib/validateInput";
import styles from "./page.module.css";

// UI 상태 전용 타입(도메인 모델 아님 → types/index.ts에 넣지 않음).
type ScreenState = "select" | "form" | "loading" | "result" | "error";

export default function Home() {
  const [screen, setScreen] = useState<ScreenState>("select");
  const [blogType, setBlogType] = useState<BlogType | null>(null);
  // 입력은 컨테이너에 보관 → 유형 전환·재생성·오류 시 보존(AC-3.3 / NFR-5).
  const [commonInput, setCommonInput] = useState<CommonInput>({
    keywords: [],
    tone: null,
    emphasis: "",
  });
  const [restaurantInput, setRestaurantInput] = useState<RestaurantInput>({
    placeName: "",
    region: "",
    menus: "",
    visitPurpose: "",
    atmosphere: "",
    highlights: "",
    recommendedFor: "",
  });
  const [productInput, setProductInput] = useState<ProductInput>({
    productName: "",
    category: "",
    pros: "",
    usagePurpose: "",
    usageContext: "",
    recommendedFor: "",
    brandOrStore: "",
  });
  // 사진(Story 2.4): 미리보기 전용, 외부 전송 없음.
  const [images, setImages] = useState<File[]>([]);
  // 생성 결과/오류/진행 플래그(Story 3.4).
  const [result, setResult] = useState<DraftResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSelect = (type: BlogType) => {
    setBlogType(type);
    setScreen("form");
  };

  // 공유 검증(단일 출처) — 생성 버튼 활성/비활성(Story 2.5).
  const { valid, missing } = validateInput({
    blogType,
    common: commonInput,
    restaurant: restaurantInput,
    product: productInput,
  });

  // 생성 호출(재생성도 동일). 입력은 초기화하지 않는다(보존).
  const handleGenerate = async () => {
    if (isLoading || !valid || blogType === null || commonInput.tone === null) {
      return; // 중복 호출/미충족 방어(AC-2)
    }
    const input: DraftInput = {
      blogType,
      keywords: commonInput.keywords,
      tone: commonInput.tone,
      emphasis: commonInput.emphasis || undefined,
      ...(blogType === "restaurant"
        ? { restaurant: restaurantInput }
        : { product: productInput }),
    };

    setIsLoading(true);
    setErrorMessage(null);
    setScreen("loading");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => null);
        throw new Error(e?.error?.message ?? "생성에 실패했습니다.");
      }
      const data = await res.json();
      setResult(data.result as DraftResult);
      setScreen("result");
    } catch (e) {
      setErrorMessage(
        e instanceof Error ? e.message : "생성에 실패했습니다.",
      );
      setScreen("error");
    } finally {
      setIsLoading(false);
    }
  };

  const selectedLabel = BLOG_TYPES.find((o) => o.value === blogType)?.label;

  return (
    <main className={styles.main}>
      <h1 className={styles.title}>네이버 블로그 AI 글쓰기 도구</h1>
      <p className={styles.subtitle}>
        맛집/카페 리뷰와 제품 리뷰·홍보 글의 <strong>초안</strong>을 빠르게
        만들어 드립니다.
      </p>

      {/* 면책·비보장 안내는 layout.tsx의 DisclaimerBanner가 전 화면 고정 노출(Story 1.3). */}

      {screen === "select" && (
        <TypeSelector onSelect={handleSelect} selected={blogType} />
      )}

      {screen === "form" && blogType !== null && (
        <section className={styles.formSection}>
          <p className={styles.selectedType}>
            선택한 유형: <strong>{selectedLabel}</strong>
          </p>
          <CommonFields value={commonInput} onChange={setCommonInput} />
          {blogType === "restaurant" && (
            <RestaurantForm
              value={restaurantInput}
              onChange={setRestaurantInput}
            />
          )}
          {blogType === "product" && (
            <ProductForm value={productInput} onChange={setProductInput} />
          )}
          <ImageUploader value={images} onChange={setImages} />
          <GenerateButton
            disabled={!valid}
            missing={missing}
            onGenerate={handleGenerate}
          />
          <button
            type="button"
            className={styles.backButton}
            onClick={() => setScreen("select")}
          >
            ← 유형 바꾸기
          </button>
        </section>
      )}

      {screen === "loading" && (
        <section className={styles.loading} aria-live="polite">
          <span className={styles.spinner} aria-hidden="true" />
          <p>초안을 생성하고 있어요...</p>
        </section>
      )}

      {screen === "result" && result !== null && (
        <section className={styles.resultSection}>
          <ResultView result={result} />
          <div className={styles.resultActions}>
            <button
              type="button"
              className={styles.primaryAction}
              onClick={handleGenerate}
              disabled={isLoading}
            >
              재생성
            </button>
            <button
              type="button"
              className={styles.secondaryAction}
              onClick={() => setScreen("form")}
            >
              입력 수정
            </button>
            <button
              type="button"
              className={styles.secondaryAction}
              onClick={() => setScreen("select")}
            >
              유형 바꾸기
            </button>
          </div>
        </section>
      )}

      {screen === "error" && (
        <section className={styles.errorBox} aria-live="polite">
          <p className={styles.errorText}>
            {errorMessage ?? "생성에 실패했습니다."}
          </p>
          <div className={styles.resultActions}>
            <button
              type="button"
              className={styles.primaryAction}
              onClick={handleGenerate}
              disabled={isLoading}
            >
              다시 시도
            </button>
            <button
              type="button"
              className={styles.secondaryAction}
              onClick={() => setScreen("form")}
            >
              입력 수정
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
