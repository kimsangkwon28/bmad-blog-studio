---
story_id: "1.1"
story_key: "1-1-local-webapp-scaffolding"
title: "로컬 웹앱 프로젝트 스캐폴딩"
epic: "Epic 1 — 프로젝트 기반 & 글 유형 선택"
status: ready-for-review
priority: Must
created: 2026-06-14
author: John (PM)
source_prd: ../planning-artifacts/prd/PRD-blog-auto-writing-2026-06-14.md          # v2.1
source_epics: ../planning-artifacts/epics/epics-and-stories-blog-auto-writing-2026-06-14.md  # v2.1
source_architecture: ../planning-artifacts/architecture/architecture-blog-auto-writing-2026-06-14.md  # v2.0
intended_consumer: Codex (구현 에이전트)
---

# Story 1.1 — 로컬 웹앱 프로젝트 스캐폴딩

## 1. Story ID
`1.1` (key: `1-1-local-webapp-scaffolding`)

## 2. Story Title
로컬 웹앱 프로젝트 스캐폴딩 (Next.js + TypeScript 골격)

## 3. User Story
**개발자로서**, 로컬에서 `npm run dev` 한 번으로 기동되는 웹앱 골격을 원한다.
**그 이유는** 이후 모든 Story(유형 선택·입력 폼·Mock 생성·Claude 연결·가드레일)를 이 위에 얹기 위해서다.

## 4. Context

이 Story는 Epic 1의 첫 번째이자 **프로젝트의 0번 토대**다. 실제 기능은 아무것도 구현하지 않는다. 대신 Architecture §2에서 확정한 폴더 구조를 **그대로 깔아두어**, 이후 Story들이 "어디에 파일을 둘지" 고민 없이 placeholder만 채우도록 만든다.

- **확정 스택** (Architecture §1): Next.js 14+ (App Router), TypeScript `strict: true`, CSS Modules, React 내장 상태관리. DB·인증·상태관리 라이브러리·CSS 프레임워크 **없음**.
- **MVP 경계** (PRD §6, IR Report): 로그인·회원가입·결제·DB·호스팅·배포 전부 제외. Claude 연결/사진/Mock/`/api/generate`/가드레일 로직은 **이후 Story 소관**.
- **왜 폴더를 미리 까나**: Architecture §15 구현 순서가 "Story마다 정해진 경로에 파일 추가"를 전제한다. 1.1에서 경로를 고정해두면 Story 1.2~5.3이 충돌 없이 누적된다(IR에서 "Story 순서 구현 가능" 판정의 근거).
- **이전 Story 없음**: Epic 1의 첫 Story이므로 참고할 선행 구현 없음. 본 문서가 컨벤션의 기준점이 된다.

## 5. Scope (이 Story에서 구현할 것)

1. Next.js (App Router) + TypeScript 프로젝트 골격 생성.
2. `tsconfig.json` `strict: true` 설정.
3. Architecture §2 폴더 구조 생성 (빈 디렉터리는 placeholder 파일로 자리만 확보).
4. 기본 홈 화면 (`app/page.tsx`) — 한글 제목/설명 + "초안·상위노출 비보장" 안내 1줄(하드코딩 허용, 상수화는 Story 1.3).
5. 전역 레이아웃 (`app/layout.tsx`) — `lang="ko"`, UTF-8 메타.
6. `constants/` · `types/` · `components/` · `lib/` · `server/` 폴더 자리 확보 + 최소 placeholder.
7. `npm run dev` 로 로컬 서버 기동 가능.
8. 한글 UTF-8 정상 표시 (깨짐 없음).
9. `README.md` 실행 안내 + `.env.example` (키 이름만, 값 없음) + `.gitignore`.

## 6. Out of Scope (이 Story에서 제외)

- 글 유형 선택 UI (Story 1.2)
- 면책 배너 컴포넌트/상수화 (Story 1.3) — 1.1은 홈 화면에 한 줄 텍스트만
- 입력 폼·사진 업로드 (Epic 2)
- Mock 글 생성·결과 화면·복사·피드백 (Epic 3)
- Claude API 연결·`/api/generate` route·프롬프트 빌더 (Epic 4)
- 금지어/가드레일 실제 로직 (Epic 5)
- 배포·호스팅, 로그인·회원가입, DB, 테스트 프레임워크 셋업(별도)

> **중요**: placeholder 파일은 "빈 자리 표시"일 뿐 **동작 로직을 넣지 않는다**. 타입/상수의 실제 정의는 각 소관 Story에서 채운다.

## 7. Acceptance Criteria

- **AC-1** 저장소 루트에서 `npm install` 후 `npm run dev` 실행 시 에러 없이 로컬 서버가 뜬다(기본 `http://localhost:3000`).
- **AC-2** 브라우저로 접속하면 홈 화면에 한글 제목("네이버 블로그 AI 글쓰기 도구" 등)과 설명 문구가 **깨짐 없이** 표시된다.
- **AC-3** 홈 화면에 "결과는 초안이며 직접 확인·수정이 필요합니다 / 검색 상위노출을 보장하지 않습니다" 취지의 안내가 1줄 이상 노출된다(PRD AC-13.1 기초, 상수화는 1.3).
- **AC-4** `tsconfig.json`에 `"strict": true`가 설정돼 있고, `npx tsc --noEmit`가 에러 0으로 통과한다.
- **AC-5** Architecture §2의 폴더 구조(`src/app`, `src/components`(+`forms`,`result`), `src/types`, `src/constants`, `src/server`(+`generator`,`prompts`,`guardrails`), `src/lib`)가 존재한다(빈 폴더는 placeholder 포함).
- **AC-6** `npm run build`(= `next build`)가 에러 없이 성공한다.
- **AC-7** `npm run lint`가 통과한다(ESLint 기본 구성).
- **AC-8** `README.md`에 설치·실행 명령(`npm install`, `npm run dev`)과 Node 버전 요구가 적혀 있다.
- **AC-9** `.env.example`에 `ANTHROPIC_API_KEY=`, `CLAUDE_MODEL=`, `GENERATION_MODE=mock`이 **값 없이** 들어 있고, `.gitignore`가 `.env.local`·`node_modules`·`.next`를 무시한다.
- **AC-10** API Key·생성 로직·라우트가 아직 없으므로 클라이언트 번들에 비밀이 포함되지 않는다(자명하지만, `server/` 폴더는 placeholder만).

## 8. Technical Notes

- **생성 방법**: `npx create-next-app@latest`로 시작하되 옵션을 다음으로 고정 — TypeScript: Yes, ESLint: Yes, Tailwind: **No**(CSS Modules 사용), `src/` 디렉터리: Yes, App Router: Yes, import alias: `@/*`. Turbopack 여부는 무관.
- **Node 버전**: Node.js 18+ (Architecture §1). `package.json`에 `"engines": { "node": ">=18" }` 명시 권장.
- **CSS**: CSS Modules. 전역은 `app/globals.css` 최소만. 컴포넌트별 `*.module.css`는 이후 Story에서.
- **경로 별칭**: `@/*` → `src/*` (`tsconfig.json` `paths`). Architecture 예시 코드가 `@/types` import를 전제하므로 반드시 설정.
- **한글/UTF-8**: 파일 인코딩 UTF-8(BOM 없음). `app/layout.tsx`의 `<html lang="ko">`, App Router 기본 `charSet="utf-8"` 유지. (Windows 환경 — 에디터 저장 인코딩 주의: PowerShell로 파일 쓸 경우 `-Encoding utf8`.)
- **placeholder 컨벤션**: 빈 모듈은 `export {};`(빈 TS 모듈) 또는 `// placeholder — Story X.Y에서 구현` 주석 + 최소 export. 빈 폴더만으로는 git에 안 잡히니 placeholder 파일을 둔다.
- **server/ 격리 규칙**(Architecture §2): `src/server/**`는 클라이언트 컴포넌트에서 import 금지. 1.1에선 placeholder뿐이라 위반 여지 없음 — 주석으로 규칙만 남긴다.
- **타입 시드**(선택, 권장): `types/index.ts`에 Architecture §3의 `BlogType`, `Tone`만 미리 선언해두면 Story 1.2가 바로 쓸 수 있다. 단 **나머지 타입(DraftInput 등)은 넣지 않는다**(소관 Story에서). 넣더라도 빈 placeholder 주석만.

## 9. Files to Create / Modify

> 경로는 Architecture §2 기준. `[C]`=create, `[gen]`=create-next-app이 생성.

```
blog-ai-writer/
├─ package.json                 [gen] scripts(dev/build/start/lint), engines node>=18
├─ tsconfig.json                [gen→modify] strict:true 확인, paths "@/*":["src/*"]
├─ next.config.mjs              [gen]
├─ .eslintrc.json              [gen]
├─ .gitignore                  [gen→modify] .env.local, node_modules, .next 포함 확인
├─ .env.example                 [C] ANTHROPIC_API_KEY= / CLAUDE_MODEL= / GENERATION_MODE=mock
├─ README.md                    [C] 실행 안내(설치/dev/build, Node 버전)
└─ src/
   ├─ app/
   │  ├─ layout.tsx             [gen→modify] <html lang="ko">, 메타데이터(title 한글)
   │  ├─ page.tsx               [gen→modify] 홈 화면(한글 제목+설명+초안/비보장 안내 1줄)
   │  └─ globals.css            [gen→modify] 최소 리셋/기본 폰트
   ├─ components/
   │  ├─ .gitkeep               [C] (또는 placeholder README)
   │  ├─ forms/.gitkeep         [C]
   │  └─ result/.gitkeep        [C]
   ├─ types/
   │  └─ index.ts               [C] placeholder + (선택) BlogType, Tone 시드
   ├─ constants/
   │  └─ .gitkeep               [C]
   ├─ lib/
   │  └─ .gitkeep               [C]
   └─ server/
      ├─ generator/.gitkeep     [C]
      ├─ prompts/.gitkeep       [C]
      └─ guardrails/.gitkeep    [C]
```

참고 — `.env.example` 내용:
```bash
# 서버 전용. 절대 NEXT_PUBLIC_ 접두사 금지. 실제 값은 .env.local에 (git 제외)
ANTHROPIC_API_KEY=
CLAUDE_MODEL=          # 미설정 시 코드 기본값 claude-sonnet-4-6 (Story 4.1에서 사용)
GENERATION_MODE=mock  # mock | claude (Story 3=mock, Story 4=claude)
```

참고 — `types/index.ts` 시드(선택):
```typescript
// types/index.ts — Story 1.1 시드. 나머지 타입(DraftInput/DraftResult 등)은 소관 Story에서 추가.
export type BlogType = 'restaurant' | 'product';
export type Tone = 'natural' | 'informative' | 'promotional' | 'casual';
```

## 10. Implementation Steps

1. **프로젝트 생성**: 작업 폴더에서 `npx create-next-app@latest blog-ai-writer` 실행 → TS Yes / ESLint Yes / Tailwind **No** / `src/` Yes / App Router Yes / alias `@/*`.
2. **tsconfig 확인·수정**: `compilerOptions.strict: true` 확인, `paths`에 `"@/*": ["./src/*"]` 존재 확인(없으면 추가).
3. **폴더 구조 생성**: §9의 `src/` 하위 디렉터리들을 만들고 빈 폴더엔 `.gitkeep`(또는 `// placeholder` README) 추가. `types/index.ts` 생성(시드 포함 가능).
4. **layout.tsx 수정**: `<html lang="ko">`, `metadata.title`을 한글로(예: "네이버 블로그 AI 글쓰기 도구"). 본문은 `{children}`만 렌더(배너는 1.3).
5. **page.tsx 수정**: 홈 화면에 한글 제목 + 한 줄 설명 + 초안/비보장 안내 1줄(AC-3). 하드코딩 텍스트 허용. 링크·버튼·폼 없음.
6. **globals.css 정리**: create-next-app 기본 보일러플레이트 제거, 최소 리셋과 시스템 폰트만 남김(한글 가독 폰트 스택 권장).
7. **.env.example / .gitignore / README.md 작성**: §9 내용대로. `.gitignore`에 `.env.local` 포함 확인.
8. **검증**: `npm run dev`(AC-1/2/3) → `npx tsc --noEmit`(AC-4) → `npm run build`(AC-6) → `npm run lint`(AC-7). 브라우저에서 한글 깨짐 없음 확인(AC-2).
9. **커밋**: 초기 스캐폴딩 커밋(브랜치 작업 권장, 메인 직접 커밋 금지). `.env.local`이 커밋되지 않는지 확인.

## 11. Testing Checklist

> 이 Story는 단위 테스트 대상 로직이 없다(순수 골격). **수동 검증 + 빌드 게이트**로 충분. (자동 테스트는 Architecture §12에 따라 `validateInput`/guardrail 등 이후 Story부터.)

- [ ] `npm install` 성공 (의존성 설치 에러 0)
- [ ] `npm run dev` → 서버 기동, 콘솔 에러 0
- [ ] 브라우저 접속 시 홈 화면 렌더, **한글 깨짐 없음**
- [ ] 홈에 "초안 / 상위노출 비보장" 안내 1줄 노출
- [ ] `npx tsc --noEmit` 통과 (strict 에러 0)
- [ ] `npm run build` 성공
- [ ] `npm run lint` 통과
- [ ] §9 폴더 구조가 모두 존재(빈 폴더 placeholder 포함)
- [ ] `.env.example` 값 없음 / `.env.local`은 `.gitignore`에 포함
- [ ] `README.md`로 처음 받는 사람이 실행 가능(설치·dev·build·Node 버전 명시)

## 12. Definition of Done

- [ ] §7 Acceptance Criteria(AC-1~AC-10) 전부 충족.
- [ ] §11 Testing Checklist 전 항목 통과.
- [ ] Architecture §2 폴더 구조와 1:1 일치(경로명·중첩 동일) — 이후 Story가 그대로 얹을 수 있음.
- [ ] 스택이 확정값과 일치: Next.js App Router + TS strict + CSS Modules, **Tailwind/DB/인증/상태관리 라이브러리 없음**.
- [ ] Out of Scope 항목이 **구현되지 않았음**(유형 선택·폼·Mock·Claude·라우트·가드레일 없음).
- [ ] 비밀/키 노출 없음: `.env.local` 미커밋, `NEXT_PUBLIC_` 비밀 없음, `server/`는 placeholder만.
- [ ] README만 보고 제3자가 로컬 기동 가능.
- [ ] 변경이 메인이 아닌 작업 브랜치에 커밋됨.

---

### Dev Notes (다음 Story로 넘기는 메모)
- 폴더·alias(`@/*`)·타입 시드(BlogType/Tone)를 1.1에서 깔았으니, **Story 1.2**는 `constants/blogTypes.ts` + `components/TypeSelector.tsx`만 추가하면 됨.
- 홈 화면의 초안/비보장 안내는 1.1에서 하드코딩 → **Story 1.3**에서 `constants/disclaimers.ts`로 상수화하고 `DisclaimerBanner`로 승격, `layout.tsx`에 장착.
- `GENERATION_MODE`/`CLAUDE_MODEL`은 `.env.example`에만 선언 — 실제 사용은 Epic 3(mock)·Epic 4(claude).
