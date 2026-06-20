"use client";

// 글 유형 선택 화면(select) ↔ 입력 단계(form) 상태 머신.
// 면책 배너는 layout.tsx의 DisclaimerBanner가 전 화면 고정 노출(Story 1.3).
// Story 2.1: form 화면에 공통 입력(CommonFields) 장착.
// Story 2.2: 맛집 폼(RestaurantForm) 유형 분기. Story 2.3: 제품 폼(ProductForm) 유형 분기. 생성 버튼은 이후 Story.
import { useState } from "react";
import type {
  BlogType,
  CommonInput,
  RestaurantInput,
  ProductInput,
} from "@/types";
import { BLOG_TYPES } from "@/constants/blogTypes";
import TypeSelector from "@/components/TypeSelector";
import CommonFields from "@/components/forms/CommonFields";
import RestaurantForm from "@/components/forms/RestaurantForm";
import ProductForm from "@/components/forms/ProductForm";
import ImageUploader from "@/components/forms/ImageUploader";
import GenerateButton from "@/components/forms/GenerateButton";
import { validateInput } from "@/lib/validateInput";
import styles from "./page.module.css";

// UI 상태 전용 타입(도메인 모델 아님 → types/index.ts에 넣지 않음).
// 전체 유니온으로 선언해 Epic 3/4가 분기만 추가하면 되게 한다.
// 이번 Story는 'select' | 'form'만 사용한다.
type ScreenState = "select" | "form" | "loading" | "result" | "error";

export default function Home() {
  const [screen, setScreen] = useState<ScreenState>("select");
  const [blogType, setBlogType] = useState<BlogType | null>(null);
  // 공통 입력은 컨테이너에 보관 → 유형 전환·재생성 시 보존(AC-3.3).
  const [commonInput, setCommonInput] = useState<CommonInput>({
    keywords: [],
    tone: null,
    emphasis: "",
  });
  // 맛집 입력도 컨테이너에 보관 → 유형 전환 시 보존(AC-6).
  const [restaurantInput, setRestaurantInput] = useState<RestaurantInput>({
    placeName: "",
    region: "",
    menus: "",
    visitPurpose: "",
    atmosphere: "",
    highlights: "",
    recommendedFor: "",
  });
  // 제품 입력도 컨테이너에 보관 → 유형 전환 시 보존(AC-6).
  const [productInput, setProductInput] = useState<ProductInput>({
    productName: "",
    category: "",
    pros: "",
    usagePurpose: "",
    usageContext: "",
    recommendedFor: "",
    brandOrStore: "",
  });
  // 사진(Story 2.4)도 컨테이너에 보관 → 유형 전환 시 보존. 외부 전송 없음(미리보기 전용).
  const [images, setImages] = useState<File[]>([]);

  const handleSelect = (type: BlogType) => {
    setBlogType(type);
    setScreen("form");
  };

  // 공유 검증(단일 출처) — 생성 버튼 활성/비활성 결정(Story 2.5).
  const { valid, missing } = validateInput({
    blogType,
    common: commonInput,
    restaurant: restaurantInput,
    product: productInput,
  });

  // 실제 생성 호출은 Epic 3(Story 3.4)에서 상태 머신(loading→result)에 연결.
  // 이번 Story는 활성/비활성 검증까지 — placeholder.
  const handleGenerate = () => {
    // Epic 3: setScreen("loading"); 생성 호출; 결과 반영.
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

      {screen === "select" && <TypeSelector onSelect={handleSelect} selected={blogType} />}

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
          {/* 사진 업로드는 두 유형 공통(Story 2.4). 외부 전송 없음. */}
          <ImageUploader value={images} onChange={setImages} />
          {/* 생성 버튼(Story 2.5) — 필수 충족 시에만 활성. 실제 생성은 Epic 3. */}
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
    </main>
  );
}
