import type { Metadata } from "next";
import "./globals.css";
import AppHeader from "@/components/AppHeader";
import DisclaimerBanner from "@/components/DisclaimerBanner";

export const metadata: Metadata = {
  title: "네이버 블로그, 5분이면 완성 — 사장님 블로그 글쓰기",
  description:
    "사진과 가게 정보만 입력하면, 전문가가 쓴 것 같은 네이버 블로그 글이 완성됩니다. 맛집·카페 후기부터 제품 홍보까지.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <head>
        {/* Pretendard — 참고 디자인 폰트(jsdelivr CDN). */}
        <link rel="preconnect" href="https://fastly.jsdelivr.net" />
        <link
          rel="stylesheet"
          href="https://fastly.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css"
        />
      </head>
      <body>
        <AppHeader />
        {children}
        {/* 면책·비보장 안내는 화면 하단에 작게·회색으로 고정 노출(시선 방해 최소화). */}
        <DisclaimerBanner />
      </body>
    </html>
  );
}
