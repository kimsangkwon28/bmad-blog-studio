"use client";

// 화면 상태 머신(select→form→loading→result/error). 면책 배너는 layout.tsx가 전 화면 고정 노출(Story 1.3).
// Story 2.x: 폼/검증. Story 3.4: /api/generate 연결 + loading/result/error + 재생성/입력 보존.
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  BlogType,
  CommonInput,
  RestaurantInput,
  ProductInput,
  DraftInput,
  DraftResult,
  StoreProfile,
  ImageInput,
  Warning,
} from "@/types";
import { loadStoreProfile } from "@/lib/storeProfile";
import { encodeImages } from "@/lib/imageEncode";
import { BLOG_TYPES } from "@/constants/blogTypes";
import TypeSelector from "@/components/TypeSelector";
import CommonFields from "@/components/forms/CommonFields";
import RestaurantForm from "@/components/forms/RestaurantForm";
import ProductForm from "@/components/forms/ProductForm";
import ImageUploader from "@/components/forms/ImageUploader";
import GenerateButton from "@/components/forms/GenerateButton";
import StoreProfileForm from "@/components/profile/StoreProfileForm";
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
  // 가게 프로필(Story 6.2): 자동 로드 → 생성 요청 결합. localStorage는 클라이언트에서만.
  const [storeProfile, setStoreProfile] = useState<StoreProfile | null>(null);
  // 결과의 인터리브 blocks(Story 7.3) 렌더용 사진 미리보기 URL. 업로드 순서 = photo.index.
  const imageUrls = useMemo(
    () => images.map((f) => URL.createObjectURL(f)),
    [images],
  );
  useEffect(
    () => () => imageUrls.forEach((u) => URL.revokeObjectURL(u)),
    [imageUrls],
  );
  // 생성 결과/오류/진행 플래그(Story 3.4).
  const [result, setResult] = useState<DraftResult | null>(null);
  // Soft Warning(Story 5.2) — 결과와 함께 보관해 결과 화면에 비차단 표시.
  const [warnings, setWarnings] = useState<Warning[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  // 동기 중복 호출 가드(Story 3.4 리뷰 수정) — isLoading 상태보다 즉시 반영.
  const inFlightRef = useRef(false);

  // 재방문 자동 로드(AC-16.2): 저장된 프로필을 읽어 상태에 보관하고, 기본 톤이 있으면
  // 아직 톤 미선택일 때만 공통 입력 톤을 프리필한다(사용자 선택을 덮어쓰지 않음).
  useEffect(() => {
    const saved = loadStoreProfile();
    if (!saved) return;
    setStoreProfile(saved);
    if (saved.defaultTone) {
      setCommonInput((prev) =>
        prev.tone === null ? { ...prev, tone: saved.defaultTone! } : prev,
      );
    }
  }, []);

  // StoreProfileForm 저장/삭제 → 즉시 반영(AC-16.5). 저장 시 톤 프리필도 동일 규칙 적용.
  const handleProfileChange = (next: StoreProfile | null) => {
    setStoreProfile(next);
    if (next?.defaultTone) {
      setCommonInput((prev) =>
        prev.tone === null ? { ...prev, tone: next.defaultTone! } : prev,
      );
    }
  };

  // 프로필+Vision 결합 첫 글(Story 7.4): 저장 프로필에서 파생 가능한 값을 입력에 프리필한다.
  // 기존 값 비파괴(비어 있을 때만). 남은 필수값(지역·메뉴 등)은 사용자가 채운다(검증 비우회).
  const fillFromProfile = () => {
    if (!storeProfile) return;
    setCommonInput((prev) => ({
      ...prev,
      keywords:
        prev.keywords.length === 0
          ? [storeProfile.storeName, storeProfile.category].filter(Boolean)
          : prev.keywords,
      tone: prev.tone ?? storeProfile.defaultTone ?? null,
    }));
    if (blogType === "restaurant") {
      setRestaurantInput((prev) =>
        prev.placeName ? prev : { ...prev, placeName: storeProfile.storeName },
      );
    }
  };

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
    // 동기 in-flight 가드(useRef) — isLoading 클로저 기반 가드는 같은 틱 더블클릭을
    // 막지 못한다(상태 갱신은 비동기). ref는 즉시 반영되어 중복 호출을 확실히 차단(AC-2).
    if (inFlightRef.current || !valid || blogType === null || commonInput.tone === null) {
      return;
    }
    inFlightRef.current = true;
    setIsLoading(true);
    setErrorMessage(null);
    setScreen("loading");
    try {
      // 사진 base64 인코딩(Story 7.1) — 전송 직전에만 변환. 실패해도 텍스트 생성은 진행(graceful).
      let encodedImages: ImageInput[] = [];
      try {
        encodedImages = await encodeImages(images);
      } catch {
        encodedImages = [];
      }
      const input: DraftInput = {
        blogType,
        keywords: commonInput.keywords,
        tone: commonInput.tone,
        emphasis: commonInput.emphasis || undefined,
        ...(blogType === "restaurant"
          ? { restaurant: restaurantInput }
          : { product: productInput }),
        // 가게 프로필 결합(Story 6.2, AC-16.4). 없으면 미포함(비파괴).
        ...(storeProfile ? { storeProfile } : {}),
        // 사진 결합(Story 7.1). 없으면 미포함(텍스트만 생성).
        ...(encodedImages.length > 0 ? { images: encodedImages } : {}),
      };
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => null);
        throw new Error(e?.error?.message ?? "글을 만들지 못했어요. 잠시 후 다시 시도해 주세요.");
      }
      const data = await res.json();
      // 응답 형태 방어(200이어도 본문이 망가졌을 수 있음) → 결과 화면 렌더 전 검증.
      if (
        !data?.result ||
        !Array.isArray(data.result.titles) ||
        data.result.titles.length !== 3 ||
        typeof data.result.body !== "string"
      ) {
        throw new Error("글을 불러오지 못했어요. 다시 시도해 주세요.");
      }
      setResult(data.result as DraftResult);
      // warnings는 optional(비파괴 확장). 없으면 빈 배열.
      setWarnings(Array.isArray(data.warnings) ? (data.warnings as Warning[]) : []);
      setScreen("result");
    } catch (e) {
      setErrorMessage(
        e instanceof Error ? e.message : "글을 만들지 못했어요. 잠시 후 다시 시도해 주세요.",
      );
      setScreen("error");
    } finally {
      setIsLoading(false);
      inFlightRef.current = false;
    }
  };

  const selectedLabel = BLOG_TYPES.find((o) => o.value === blogType)?.label;

  return (
    <main className={styles.main}>
      <h1 className={styles.title}>네이버 블로그, 이제 5분이면 완성됩니다</h1>
      <p className={styles.subtitle}>
        사진과 가게 정보만 입력하면 — <strong>전문가가 쓴 것 같은</strong> 블로그
        글이 완성됩니다.
      </p>

      {/* 면책·비보장 안내는 layout.tsx의 DisclaimerBanner가 하단에 작게 고정 노출. */}

      {screen === "select" && (
        <TypeSelector onSelect={handleSelect} selected={blogType} />
      )}

      {screen === "form" && blogType !== null && (
        <section className={styles.formSection}>
          <p className={styles.selectedType}>
            선택한 유형: <strong>{selectedLabel}</strong>
          </p>
          {/* 가게 프로필(Story 6.1·6.2) — 저장·수정·삭제 + 변경 즉시 생성 결합 반영. */}
          <StoreProfileForm onChange={handleProfileChange} />
          {/* 프로필+Vision 첫 글 데모(Story 7.4) — 프로필이 있으면 입력 프리필. 무로그인·무제한. */}
          {storeProfile && (
            <button
              type="button"
              className={styles.secondaryAction}
              onClick={fillFromProfile}
            >
              저장한 프로필로 입력 채우기
            </button>
          )}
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
          <p>글을 만들고 있어요. 잠시만 기다려 주세요...</p>
        </section>
      )}

      {screen === "result" && result !== null && (
        <section className={styles.resultSection}>
          <ResultView result={result} warnings={warnings} imageUrls={imageUrls} />
          <div className={styles.resultActions}>
            <button
              type="button"
              className={styles.primaryAction}
              onClick={handleGenerate}
              disabled={isLoading}
            >
              다시 만들기
            </button>
            <button
              type="button"
              className={styles.secondaryAction}
              onClick={() => setScreen("form")}
            >
              내용 고치기
            </button>
            <button
              type="button"
              className={styles.secondaryAction}
              onClick={() => setScreen("select")}
            >
              다른 글 쓰기
            </button>
          </div>
        </section>
      )}

      {screen === "error" && (
        <section className={styles.errorBox} aria-live="polite">
          <p className={styles.errorText}>
            {errorMessage ?? "글을 만들지 못했어요. 잠시 후 다시 시도해 주세요."}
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
              내용 고치기
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
