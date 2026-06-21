// server/withTimeout.ts — 프로미스 시간 상한 유틸(Story 4.4, Architecture §7·§11).
// 서버 전용. SDK 호출을 감싸 무한 대기를 막는다. 초과 시 GeneratorError('TIMEOUT').
// onTimeout 콜백으로 진행 중 요청을 abort할 수 있다(고아 요청 방지).
import { GeneratorError } from "./generator/GeneratorError";

export function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  onTimeout?: () => void,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      onTimeout?.();
      reject(new GeneratorError("TIMEOUT", `생성이 ${ms}ms 내에 끝나지 않았습니다.`));
    }, ms);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err); // 원래 오류는 그대로 전파(예: parseResponse의 PARSE_FAILED)
      },
    );
  });
}
