import type { Metadata } from "next";
import "./globals.css";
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
      <body>
        <DisclaimerBanner />
        {children}
      </body>
    </html>
  );
}
