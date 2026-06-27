// lib/imageEncode.ts — File → base64 변환(Story 7.1, Architecture §9). 클라이언트 전용.
// Vision 전송용(NFR-3 철회). data URL prefix를 제거한 순수 base64만 담는다.
// ※ base64를 로그에 남기지 않는다(NFR-10) — 이 모듈은 값만 반환하고 console 출력하지 않는다.
import type { ImageInput } from "@/types";
import { IMAGE_CONSTRAINTS } from "@/lib/imageConstraints";

type AcceptedMediaType = ImageInput["mediaType"];

function toMediaType(fileType: string): AcceptedMediaType | null {
  return (IMAGE_CONSTRAINTS.acceptedTypes as readonly string[]).includes(fileType)
    ? (fileType as AcceptedMediaType)
    : null;
}

// 단일 File → "data:...;base64,<payload>"에서 payload만 추출.
function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("이미지 인코딩 실패"));
        return;
      }
      // "data:<mime>;base64,XXXX" → "XXXX"
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error("이미지 읽기 실패"));
    reader.readAsDataURL(file);
  });
}

// 허용 형식 File 목록을 ImageInput[]로 인코딩. 허용되지 않는 형식은 건너뛴다(업로드 단계에서 이미 제약됨).
export async function encodeImages(files: File[]): Promise<ImageInput[]> {
  const out: ImageInput[] = [];
  for (const file of files) {
    const mediaType = toMediaType(file.type);
    if (!mediaType) continue;
    const dataBase64 = await readBase64(file);
    out.push({ mediaType, dataBase64 });
  }
  return out;
}
