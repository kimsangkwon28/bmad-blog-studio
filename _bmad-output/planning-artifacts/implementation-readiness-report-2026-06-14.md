---
title: "Implementation Readiness Report — 네이버 블로그 AI 글쓰기 도구 (MVP)"
status: final
date: 2026-06-14
author: John (PM)
reviewed_documents:
  - PRD v2.1 (PRD-blog-auto-writing-2026-06-14.md)
  - Epics & Stories v2.1 (epics-and-stories-blog-auto-writing-2026-06-14.md)
  - Architecture v2.0 (architecture-blog-auto-writing-2026-06-14.md)
---

# Implementation Readiness Report

## Overall Status

**PASS WITH CONCERNS** — 구현 착수 가능. Story 1.1(스캐폴딩)은 지금 바로 시작해도 막는 요소가 없다. 남은 Concern은 모두 해당 Epic 시점에 처리하면 되는 비차단 항목이다.

## Executive Summary

PRD v2.1·Epic v2.1·Architecture v2.0 세 문서가 핵심 11개 영역에서 모두 정렬됐다. v2.0 시절의 불일치(필수값 미확정·사진 제약 누락·Hard/Soft 혼선·모델 파라미터 가정·피드백 Story 누락)는 이번 갱신(D-1~D-8)으로 해소됐다. `DraftResult` 계약 고정 + `GENERATION_MODE` 토글로 Mock→Claude 전환이 무통증 설계이고, API Key는 서버 전용, 사진은 외부 미전송으로 일관된다. 잔여 Concern은 4건(가드레일 오탐 위험, Mock 충실도, structured JSON 구현 방식 확정, 일부 [ASSUMPTION])이며 전부 deferrable이다.

## Blocking Issues

**없음.**

## Concerns

**C-1. Hard Block 키워드 오탐(false positive) 위험**
- **Issue**: `치료/약/시술` 등 금지 키워드가 정상 맛집·제품 입력을 차단할 수 있다(예: "약과" 디저트 카페, "한약방 콘셉트 카페", "두피 케어 제품").
- **Why it matters**: 정당한 사용자가 생성을 못 하면 1차 검증 자체가 막힌다(NFR-7 가드레일이 과하게 작동).
- **Recommended fix**: 단어 경계/문맥 매칭 또는 화이트리스트 예외를 Story 5.1에서 함께 설계. 초기엔 카테고리 키워드를 보수적으로 운영하고 로그로 오탐 모니터링.
- **Affected document**: Architecture §10, Epic Story 5.1

**C-2. Mock 결과가 길이·개수 목표를 충족하지 않음**
- **Issue**: Architecture §6 `mockGenerator`는 태그를 키워드 수만큼만 생성(5~10개 미달 가능), 본문도 자리표시자라 1,200~1,800자 미달.
- **Why it matters**: Epic 3 결과 화면이 "실제와 같은 형태"를 검증하지 못하면 Epic 4 교체 후 레이아웃이 흔들릴 수 있다.
- **Recommended fix**: Mock을 목표 형태(태그 5~10, 본문 더미 장문, 제목 3)로 채워 결과 화면을 실제 분량으로 검증. Story 3.1 Implementation Notes에 한 줄 추가.
- **Affected document**: Architecture §6, Epic Story 3.1

**C-3. structured JSON 출력의 구체 구현 방식 미확정**
- **Issue**: "structured JSON 우선 / prefill 미사용"은 확정됐으나, 실제 방법(프롬프트 지시 JSON vs tool use/JSON mode)은 미정.
- **Why it matters**: 파싱 견고성(`parseResponse`)이 방식에 따라 달라진다.
- **Recommended fix**: Epic 4.2 착수 시 `claude-api` 레퍼런스로 방식 1개 확정 후 `outputSchema.ts`/`parseResponse.ts` 구현. (Epic 1~3에는 영향 없음)
- **Affected document**: Architecture §7·§8, Epic Story 4.2/4.3

**C-4. 잔여 [ASSUMPTION] 2건 (A-2 비용 / A-5 네이버 붙여넣기 포맷)**
- **Issue**: 회당 API 단가(A-2)와 네이버 에디터 평문 호환(A-5)이 추정 상태.
- **Why it matters**: 둘 다 운영/베타에서 확인할 사항이지 구현을 막지 않는다.
- **Recommended fix**: A-2는 Epic 4에서 토큰 사용량 로깅으로 실측. A-5는 Story 3.3 복사 결과를 실제 네이버 에디터에 한 번 붙여넣어 검증.
- **Affected document**: PRD §11, Epic Story 3.3/4.x

## Document Alignment Check

| 항목 | PRD v2.1 | Epic v2.1 | Architecture v2.0 | 상태 |
|---|---|---|---|---|
| MVP Scope | §5 S-1~S-8 | Epic 1~5 + Story 3.5 | §0·§1 | **Aligned** |
| Non-MVP Scope | §6 N-1~N-11 | 공통 전제 | §1·§14 | **Aligned** |
| User Flow | §7 Flow A/B/C | Story 1.2~5.3 | §4 상태머신 | **Aligned** |
| Input Fields (필수/선택) | FR-3·FR-4 | Story 2.1/2.2/2.3 | §3 타입(필수 표시) | **Aligned** |
| Image Policy | FR-2 (5/5/20·미전송) | Story 2.4 | §9 imageConstraints | **Aligned** |
| Mock Generation | FR-5(Epic 3) | Story 3.1 | §6 DraftGenerator | **Aligned** |
| Claude API Integration | FR-5·FR-14 | Story 4.1/4.2 | §7 config | **Aligned** |
| Guardrails (Hard/Soft) | FR-12·FR-13 | Story 5.1/5.2 | §10 | **Aligned** |
| Output Format | FR-6~10 | Story 3.2/3.3 | §3 DraftResult | **Aligned** |
| Error Handling | AC-5.3·NFR-5 | Story 4.4 | §5·§11 | **Aligned** |
| Success Metrics | §10·FR-15 | Story 3.5 | §16 Feedback | **Aligned** |

> 11/11 Aligned. Conflict·Missing 없음. (v2.0 대비: Input Fields·Image Policy·Guardrails·Success Metrics 4개가 Partial→Aligned로 해소)

## Must-Fix Before Story 1.1

**없음.** Story 1.1은 로컬 웹앱 스캐폴딩(Next.js + TS strict + CSS Modules)으로, 위 Concern 중 어느 것도 이 단계에 영향을 주지 않는다. 바로 시작 가능.

## Can Defer Until Later Stories

- **C-1 (가드레일 오탐)** → Epic 5 / Story 5.1 착수 시
- **C-2 (Mock 충실도)** → Story 3.1 구현 시 (한 줄 보강)
- **C-3 (structured JSON 방식)** → Epic 4 / Story 4.2 착수 시 `claude-api` 레퍼런스로 확정
- **C-4 (비용·붙여넣기 포맷 검증)** → Epic 3.3(붙여넣기) / Epic 4(비용 로깅)
- 상위 브리프(`brief.md` v1.0) 동기화 → 구현과 병행 가능(`bmad-product-brief` update)

## 과설계 / 범위 점검 (요청 4번)

- **과설계 없음**: DB·인증·상태관리 라이브러리·CSS 프레임워크 전부 배제. Rule of Three 미달 추상화 없음.
- **MVP에서 빼야 하는데 들어간 기능**: 없음. (피드백 Story 3.5는 FR-15로 PRD에 정식 포함된 Should 항목 — 적정)
- **MVP에 필요한데 빠진 기능**: 없음(피드백 누락이 유일했고 Story 3.5로 해소). 단 **C-2**처럼 Mock 충실도는 보강 권장.

## Recommended Next Step

**→ "Story 1.1 상세화로 진행"** (`bmad-create-story`로 Story 1.1부터 컨텍스트 풍부한 구현 스펙 생성 → Codex/Amelia 착수)

- 병렬로 권장: 상위 브리프 v1.0을 v2.1에 맞춰 동기화(선택, 비차단).
- Concern C-1~C-4는 별도 액션 불필요 — 각 Epic 착수 시점에 해당 Story 안에서 처리.
