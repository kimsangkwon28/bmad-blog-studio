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
  ErrorResponse,
  GenerateResponse,
  ApiErrorCode,
} from "@/types";
import { validateInput } from "@/lib/validateInput";
import { getGenerator } from "@/server/generator";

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
  };

  // Epic 5(Story 5.1): 금지 업종/표현 Hard Block — 생성 호출 전 차단(비용 0).
  //   const blocked = preGenerationGuard(input);
  //   if (blocked) return err("BLOCKED_CATEGORY", blocked.message, 422);

  try {
    const result = await getGenerator().generate(input);
    // Epic 5(Story 5.2): const warnings = postGenerationScan(result);
    const respBody: GenerateResponse = { result };
    return NextResponse.json(respBody);
  } catch {
    // Epic 4(Story 4.4): MISSING_API_KEY/UPSTREAM/PARSE/TIMEOUT 세분화.
    return err(
      "UPSTREAM_FAILED",
      "생성 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      502,
    );
  }
}
