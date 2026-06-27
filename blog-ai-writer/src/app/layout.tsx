import type { Metadata } from "next";
import "./globals.css";
import AppHeader from "@/components/AppHeader";
import DisclaimerBanner from "@/components/DisclaimerBanner";

export const metadata: Metadata = {
  title: "네이버 블로그 AI 글쓰기 도구",
  description:
    "맛집/카페 리뷰와 제품 리뷰/홍보 글 초안을 만들어 주는 AI 글쓰기 도구 (MVP)",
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
        <DisclaimerBanner />
        {children}
      </body>
    </html>
  );
}
