# 네이버 블로그 AI 글쓰기 도구 (MVP)

맛집/카페 리뷰와 제품 리뷰·홍보 글의 **초안**을 만들어 주는 로컬 웹앱입니다.
결과물은 최종 글이 아니라 사용자가 확인·수정해야 하는 초안이며, 검색 상위노출을 보장하지 않습니다.

> 현재 상태: **Story 1.1 — 프로젝트 스캐폴딩**. 실제 글 생성 기능은 이후 단계에서 추가됩니다.

## 요구 사항

- Node.js **18 이상** (개발 환경: Node 24, npm 11에서 검증)

## 설치 및 실행

```bash
npm install      # 의존성 설치
npm run dev      # 로컬 개발 서버 (기본 http://localhost:3000)
```

빌드 및 검증:

```bash
npm run build      # 프로덕션 빌드
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit (strict)
```

## 환경 변수

`.env.example`을 복사해 `.env.local`을 만들고 값을 채웁니다. (`.env.local`은 git에 커밋되지 않습니다.)

```bash
ANTHROPIC_API_KEY=    # 서버 전용. 절대 NEXT_PUBLIC_ 접두사 금지.
CLAUDE_MODEL=         # 미설정 시 기본값 claude-sonnet-4-6 (Story 4.1~)
GENERATION_MODE=mock  # mock | claude
```

> Claude API 연결은 Story 4(실제 생성)부터 사용합니다. Story 1.1 단계에서는 키가 없어도 동작합니다.

## 기술 스택

- **Next.js 14 (App Router)** + **TypeScript (strict)** + **CSS Modules**
- DB·인증·결제·상태관리 라이브러리 **없음** (MVP 범위 밖)

## 폴더 구조

```
src/
├─ app/          # 라우트·페이지 (layout, page, globals.css)
├─ components/   # UI 컴포넌트 (forms/, result/)  ← Epic 1~3, 5
├─ types/        # 공용 타입 (BlogType, Tone 시드)
├─ constants/    # 톤·유형·금지목록·면책문구 상수  ← Epic 1~5
├─ lib/          # 공유 유틸 (검증·이미지 제약·피드백)  ← Epic 2~3
└─ server/       # 서버 전용 (클라이언트 import 금지)
   ├─ generator/   # Mock/Claude 생성기  ← Epic 3~4
   ├─ prompts/     # 프롬프트 빌더       ← Epic 4
   └─ guardrails/  # 생성 전/후 가드레일  ← Epic 5
```

> `src/server/**`는 클라이언트 컴포넌트에서 import하지 않습니다(API Key·프롬프트·가드레일 격리).
