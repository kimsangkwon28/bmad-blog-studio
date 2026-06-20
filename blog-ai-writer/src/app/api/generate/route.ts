// app/api/generate/route.ts — 생성 API 라우트(Story 3.4). 서버 신뢰 경계(Architecture §5).
// 처리 순서: validateInput 재검증 → getGenerator().generate(input) → { result } 반환.
// Epic 4: getGenerator()가 GENERATION_MODE로 claude 선택. Epic 5: pre/postGenerationGuard 삽입.
import { NextResponse } from "next/server";
import type {
  DraftInput,
  ErrorResponse,
  GenerateResponse,
  ApiErrorCode,
} from "@/types";
import { validateInput } from "@/lib/validateInput";
import { getGenerator } from "@/server/generator";

// 빈 유형별 입력(검증 매핑용) — DraftInput에 해당 유형이 없을 때 사용.
const EMPTY_RESTAURANT = {
  placeName: "",
  region: "",
  menus: "",
};
const EMPTY_PRODUCT = {
  productName: "",
  category: "",
  pros: "",
};

function err(code: ApiErrorCode, message: string, status: number) {
  const body: ErrorResponse = { error: { code, message } };
  return NextResponse.json(body, { status });
}

export async function POST(req: Request) {
  let input: DraftInput;
  try {
    input = (await req.json()) as DraftInput;
  } catch {
    return err("INVALID_INPUT", "요청 형식이 올바르지 않습니다.", 400);
  }

  // 신뢰 경계: 클라이언트 검증을 신뢰하지 않고 동일 규칙을 재수행한다.
  // 편집 상태(FormState)를 받는 validateInput을 재사용 → 검증 규칙 단일 출처(NFR-6).
  const { valid, missing } = validateInput({
    blogType: input.blogType ?? null,
    common: {
      keywords: input.keywords ?? [],
      tone: input.tone ?? null,
      emphasis: input.emphasis ?? "",
    },
    restaurant: input.restaurant ?? EMPTY_RESTAURANT,
    product: input.product ?? EMPTY_PRODUCT,
  });
  if (!valid) {
    return err(
      "INVALID_INPUT",
      `필수 항목이 누락되었습니다: ${missing.join(", ")}`,
      400,
    );
  }

  // Epic 5(Story 5.1): 금지 업종/표현 Hard Block — 생성 호출 전 차단(비용 0).
  //   const blocked = preGenerationGuard(input);
  //   if (blocked) return err("BLOCKED_CATEGORY", blocked.message, 422);

  try {
    const result = await getGenerator().generate(input);
    // Epic 5(Story 5.2): const warnings = postGenerationScan(result);
    const body: GenerateResponse = { result };
    return NextResponse.json(body);
  } catch {
    // Epic 4(Story 4.4): MISSING_API_KEY/UPSTREAM/PARSE/TIMEOUT 세분화.
    return err(
      "UPSTREAM_FAILED",
      "생성 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      502,
    );
  }
}
