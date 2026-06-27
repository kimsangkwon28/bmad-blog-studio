// app/api/generate/route.ts — 생성 API 라우트(Story 3.4). 서버 신뢰 경계(Architecture §5).
// 처리 순서: validateInput 재검증 → getGenerator().generate(input) → { result } 반환.
// Epic 4: getGenerator()가 GENERATION_MODE로 claude 선택. Epic 5: pre/postGenerationGuard 삽입.
import { NextResponse } from "next/server";
import type {
  BlogType,
  Tone,
  DraftInput,
  RestaurantInput,
  ProductInput,
  StoreProfile,
  ImageInput,
  ErrorResponse,
  GenerateResponse,
  ApiErrorCode,
} from "@/types";
import { validateInput } from "@/lib/validateInput";
import { preGenerationGuard } from "@/server/guardrails/preGenerationGuard";
import { postGenerationScan } from "@/server/guardrails/postGenerationScan";
import { getGenerator } from "@/server/generator";
import { GeneratorError } from "@/server/generator/GeneratorError";

const VALID_TONES: readonly Tone[] = [
  "natural",
  "informative",
  "promotional",
  "casual",
];

// 미신뢰 입력에서 문자열 필드를 안전하게 추출(문자열 아니면 빈 문자열).
function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function asObject(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {};
}

function err(code: ApiErrorCode, message: string, status: number) {
  const body: ErrorResponse = { error: { code, message } };
  return NextResponse.json(body, { status });
}

// 생성기 오류 → HTTP 상태 + 사용자용 한국어 메시지 매핑(Architecture §5·§11).
// 내부 e.message(디버그/키/스택)는 절대 응답에 싣지 않는다 — 사용자 메시지만.
// Story 4.4: generator 발 전체 코드 분류(MISSING_API_KEY/TIMEOUT/PARSE_FAILED/UPSTREAM_FAILED).
function mapGeneratorError(e: unknown) {
  if (e instanceof GeneratorError) {
    switch (e.code) {
      case "MISSING_API_KEY":
        return err(
          "MISSING_API_KEY",
          "서버에 API 키가 설정되지 않았습니다. 관리자에게 문의하세요.",
          500,
        );
      case "TIMEOUT":
        return err(
          "TIMEOUT",
          "생성이 시간 내에 끝나지 않았습니다. 잠시 후 다시 시도해 주세요.",
          504,
        );
      case "PARSE_FAILED":
        return err(
          "PARSE_FAILED",
          "생성 결과를 해석하지 못했습니다. 다시 시도해 주세요.",
          502,
        );
      case "UPSTREAM_FAILED":
        return err(
          "UPSTREAM_FAILED",
          "생성 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.",
          502,
        );
    }
  }
  // GeneratorError가 아니거나 미분류 코드 → 기본 처리.
  return err(
    "UPSTREAM_FAILED",
    "생성 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.",
    502,
  );
}

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return err("INVALID_INPUT", "요청 형식이 올바르지 않습니다.", 400);
  }
  if (typeof raw !== "object" || raw === null) {
    return err("INVALID_INPUT", "요청 형식이 올바르지 않습니다.", 400);
  }
  const body = raw as Record<string, unknown>;

  // 신뢰 경계: 미신뢰 입력을 타입 가정 없이 정규화한 뒤 검증한다(필드 직접 접근 금지).
  // blogType 멤버십 검증(알 수 없는 유형 차단).
  if (body.blogType !== "restaurant" && body.blogType !== "product") {
    return err("INVALID_INPUT", "지원하지 않는 글 유형입니다.", 400);
  }
  const blogType: BlogType = body.blogType;

  // keywords: 문자열 배열로 정규화(공백 trim·빈 항목 제거).
  const keywords = Array.isArray(body.keywords)
    ? body.keywords
        .filter((k): k is string => typeof k === "string")
        .map((k) => k.trim())
        .filter(Boolean)
    : [];

  // tone: 유효 톤만 통과, 그 외 null(→ 검증에서 누락 처리).
  const tone: Tone | null =
    typeof body.tone === "string" && VALID_TONES.includes(body.tone as Tone)
      ? (body.tone as Tone)
      : null;

  const rawRestaurant = asObject(body.restaurant);
  const rawProduct = asObject(body.product);
  const restaurant: RestaurantInput = {
    placeName: str(rawRestaurant.placeName),
    region: str(rawRestaurant.region),
    menus: str(rawRestaurant.menus),
    visitPurpose: str(rawRestaurant.visitPurpose),
    atmosphere: str(rawRestaurant.atmosphere),
    highlights: str(rawRestaurant.highlights),
    recommendedFor: str(rawRestaurant.recommendedFor),
  };
  const product: ProductInput = {
    productName: str(rawProduct.productName),
    category: str(rawProduct.category),
    pros: str(rawProduct.pros),
    usagePurpose: str(rawProduct.usagePurpose),
    usageContext: str(rawProduct.usageContext),
    recommendedFor: str(rawProduct.recommendedFor),
    brandOrStore: str(rawProduct.brandOrStore),
  };
  const emphasis = str(body.emphasis);

  // 가게 프로필(Epic 6): 미신뢰 입력 정규화. 가게명·업종이 모두 있을 때만 결합(빈 프로필 무시).
  // defaultTone은 클라이언트 톤 프리필 용도라 생성 결합 대상에서 제외(생성 tone은 DraftInput.tone).
  const rawProfile = asObject(body.storeProfile);
  const profileName = str(rawProfile.storeName).trim();
  const profileCategory = str(rawProfile.category).trim();
  const storeProfile: StoreProfile | undefined =
    profileName && profileCategory
      ? {
          storeName: profileName,
          category: profileCategory,
          ...(str(rawProfile.mood).trim()
            ? { mood: str(rawProfile.mood).trim() }
            : {}),
          ...(str(rawProfile.target).trim()
            ? { target: str(rawProfile.target).trim() }
            : {}),
        }
      : undefined;

  // 사진(Epic 7): 미신뢰 입력 정규화. 허용 mediaType + string base64만 통과(제약 초과분은 클라이언트에서
  // 이미 차단됨). ※ base64를 로그에 남기지 않는다(NFR-10) — 어떤 console 출력에도 dataBase64 포함 금지.
  const ALLOWED_MEDIA: readonly ImageInput["mediaType"][] = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];
  const images: ImageInput[] = Array.isArray(body.images)
    ? body.images
        .map(asObject)
        .filter(
          (o): o is Record<string, unknown> =>
            typeof o.dataBase64 === "string" &&
            o.dataBase64.length > 0 &&
            ALLOWED_MEDIA.includes(o.mediaType as ImageInput["mediaType"]),
        )
        .map((o) => ({
          mediaType: o.mediaType as ImageInput["mediaType"],
          dataBase64: o.dataBase64 as string,
        }))
    : [];

  // 클라이언트 검증을 신뢰하지 않고 동일 규칙을 재수행(검증 단일 출처, NFR-6).
  const { valid, missing } = validateInput({
    blogType,
    common: { keywords, tone, emphasis },
    restaurant,
    product,
  });
  if (!valid) {
    return err(
      "INVALID_INPUT",
      `필수 항목이 누락되었습니다: ${missing.join(", ")}`,
      400,
    );
  }

  // 검증 통과분으로 깔끔한 DraftInput 재조립 → 생성기에 신뢰 가능한 데이터만 전달.
  // (valid면 tone은 non-null이 보장된다.)
  const input: DraftInput = {
    blogType,
    keywords,
    tone: tone as Tone,
    emphasis: emphasis || undefined,
    ...(blogType === "restaurant" ? { restaurant } : { product }),
    ...(storeProfile ? { storeProfile } : {}),
    ...(images.length > 0 ? { images } : {}),
  };

  // Epic 5(Story 5.1): 금지 업종/표현 Hard Block — 생성 호출 전 차단(비용 0, AC-12.3).
  const blocked = preGenerationGuard(input);
  if (blocked) return err("BLOCKED_CATEGORY", blocked.message, 422);

  // Phase 2(Story 7.4): 무로그인·무제한 데모 — 결제/로그인/횟수 게이트 없음.
  //   계정 메터링·무료 게이트·PG 결제는 Phase 3(Epic 8)에서 이 위치/route에 삽입된다.
  try {
    const result = await getGenerator().generate(input);
    // Epic 5(Story 5.2): 생성 후 과장/상위노출 보장 표현 Soft Warning(차단 아님).
    const warnings = postGenerationScan(result);
    const respBody: GenerateResponse =
      warnings.length > 0 ? { result, warnings } : { result };
    return NextResponse.json(respBody);
  } catch (e) {
    // Story 4.1: MISSING_API_KEY 매핑 추가. UPSTREAM/PARSE/TIMEOUT 세분화는 Story 4.4.
    return mapGeneratorError(e);
  }
}
