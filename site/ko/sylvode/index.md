---
title: Sylvode 개요
description: "Sylvode는 내장 거버넌스, 유니버설 비즈니스 폼, WASM 플러그인, 협업 Flow 페이지, AI 에이전트용 MCP 서버를 갖춘 오픈소스 프로젝트 관리 플랫폼입니다. Rust(Axum + SeaORM), SvelteKit, PostgreSQL로 구축되었습니다."
---
# Sylvode

> Sylvode의 이전 이름은 OpenPR입니다. 바뀐 이름과 호환 기간은 [OpenPR에서 마이그레이션](/ko/sylvode/getting-started/installation#migrating-from-openpr)을 참고하세요.

**Sylvode**는 투명한 거버넌스, AI 지원 워크플로우, 프로젝트 데이터에 대한 완전한 제어를 원하는 팀을 위한 오픈소스 자체 호스팅 프로젝트 관리 플랫폼입니다. 이슈 추적, 스프린트, 칸반 보드, 그리고 제안, 투표, 신뢰 점수, 거부권과 에스컬레이션으로 이루어진 거버넌스 센터를 유니버설 비즈니스 폼 엔진, WASM 플러그인, 그리고 페이지, 내비게이터, Collection으로 구성된 협업 공간인 Flow와 결합합니다.

백엔드는 **Rust**(Axum + SeaORM), 프론트엔드는 **SvelteKit**으로 작성되었으며, 데이터는 **PostgreSQL**에 저장됩니다. Sylvode는 `/api/v1` 아래의 REST API와, 세 가지 전송 방식(HTTP, stdio, SSE)으로 189개 도구를 제공하는 내장 MCP 서버를 노출하므로 Claude, Codex, Cursor 같은 AI 어시스턴트가 Sylvode 안에서 직접 작업할 수 있습니다.

## Sylvode를 선택하는 이유

- **자체 호스팅 및 감사 가능.** 프로젝트 데이터는 여러분의 인프라에 머무르며, 거버넌스 작업은 감사 로그에 기록됩니다.
- **거버넌스 내장.** 제안, 투표 규칙, 결정 기록, 신뢰 점수, 거부권, 에스컬레이션, 이의 신청, 영향 검토가 REST 엔드포인트를 갖춘 핵심 모듈입니다.
- **AI 네이티브.** 워크스페이스 봇 토큰, AI 참여자, AI 작업 디스패치, MCP 서버를 통해 에이전트가 사람과 같은 데이터를 읽고 쓸 수 있으며, 모든 봇 호출은 호출한 봇에 귀속됩니다.
- **하나의 설정 파일.** `api`, `worker`, `mcp-server` 바이너리는 모든 설정을 TOML 파일에서 읽으며 환경 변수는 읽지 않습니다.

## 주요 기능

| 카테고리 | 기능 |
|----------|----------|
| **프로젝트 관리** | 워크스페이스, 프로젝트, 이슈(작업 항목), 칸반 보드, 스프린트, 레이블, 댓글, 파일 업로드, 활동 피드, 알림, 검색 |
| **거버넌스** | 제안, 투표 규칙, 결정 기록, 거부권 및 에스컬레이션, 신뢰 점수 및 이의 신청, 제안 템플릿, 영향 검토, 감사 로그 |
| **비즈니스 데이터** | 레코드, 뷰, 권한, 가져오기/내보내기, 첨부 파일을 갖춘 유니버설 폼, 프로젝트 유형과 시나리오 템플릿, WASM 플러그인 |
| **Flow** | 레코드를 담는 협업 페이지, 내비게이터, Collection. 워크스페이스별로 활성화 |
| **AI 통합** | 워크스페이스 봇 토큰(`opr_` 접두사), AI 참여자, AI 작업, MCP 서버(189개 도구, 3가지 전송 방식), HMAC 서명 웹훅 |
| **인증** | JWT 액세스 토큰 및 리프레시 토큰, 봇 토큰, 시스템 역할(`admin`, `user`), 워크스페이스 역할(`owner`, `admin`, `member`) |
| **배포** | Docker Compose 또는 Podman, PostgreSQL 16, 프론트엔드 앞단의 임의의 리버스 프록시 |

## 아키텍처

```mermaid
graph TB
    subgraph Client["Clients"]
        BROWSER["Browser"]
        AI["AI assistants<br/>Claude / Codex / Cursor"]
        CLI["sylvode CLI / scripts"]
    end

    subgraph Frontend["frontend (published :3000)"]
        SVELTE["SvelteKit SPA on nginx<br/>proxies /api to the API"]
    end

    subgraph Backend["Backend services"]
        API["api (published :8081)<br/>Rust · Axum · SeaORM"]
        MCP["mcp-server (published :8090)<br/>HTTP · stdio · SSE"]
        WORKER["worker<br/>background pipelines"]
    end

    subgraph Data["Data"]
        PG["PostgreSQL 16"]
        FS["Upload storage<br/>local directory or S3"]
    end

    BROWSER --> SVELTE
    AI --> MCP
    CLI --> API

    SVELTE --> API
    MCP --> API
    WORKER --> PG

    API --> PG
    API --> FS
```

표시된 포트는 번들 `docker-compose.yml`이 기본적으로 `127.0.0.1`에 공개하는 호스트 포트입니다. `sylvode` CLI는 Flow 명령에서는 API와 직접 통신하고, 워크스페이스 명령에서는 MCP 도구 계층을 거칩니다.

## 기술 스택

| 계층 | 기술 |
|-------|-----------|
| **백엔드** | Rust (edition 2024), Axum, SeaORM, PostgreSQL 16 |
| **프론트엔드** | SvelteKit 2, Svelte 5, Tailwind CSS 4, Bun으로 빌드 |
| **MCP** | HTTP, stdio, SSE 위의 JSON-RPC 2.0 |
| **인증** | JWT(액세스 + 리프레시)와 워크스페이스 봇 토큰(`opr_`) |
| **배포** | Docker Compose 또는 Podman, 프론트엔드 이미지에 포함된 nginx |

## 빠른 시작

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

`scripts/start.sh`는 첫 실행 시 설정 파일을 생성하고, 릴리스 바이너리를 빌드한 뒤 `docker compose`로 스택을 시작합니다. 모든 서비스가 응답한다고 보고되면 다음 주소로 공개됩니다:

- 프론트엔드: `http://localhost:3000`
- API: `http://localhost:8081`
- MCP 서버: `http://localhost:8090`

웹 UI에는 가입 페이지가 없습니다. 시스템 관리자가 되는 첫 계정은 [빠른 시작](/ko/sylvode/getting-started/installation#quickstart)에 나온 대로 API로 생성하세요.

모든 배포 방법은 [설치 가이드](/ko/sylvode/getting-started/installation)를 참조하세요.

## 문서 섹션

| 섹션 | 설명 |
|---------|-------------|
| [설치](/ko/sylvode/getting-started/installation) | Docker Compose, Podman, 소스 빌드 |
| [빠른 시작](/ko/sylvode/getting-started/installation#quickstart) | 첫 관리자, 워크스페이스, 프로젝트, 이슈 |
| [OpenPR에서 마이그레이션](/ko/sylvode/getting-started/installation#migrating-from-openpr) | 바뀐 이름, 호환 기간, 업그레이드 절차 |
| [워크스페이스 관리](/ko/sylvode/workspace/) | 워크스페이스, 프로젝트, 멤버, 봇 토큰 |
| [이슈 및 추적](/ko/sylvode/issues/) | 이슈, 워크플로우 상태, 스프린트, 레이블 |
| [거버넌스 센터](/ko/sylvode/governance/) | 제안, 투표, 결정, 신뢰 점수 |
| [REST API](/ko/sylvode/api/) | 인증, 엔드포인트, 응답 형식 |
| [MCP 서버](/ko/sylvode/mcp-server/) | 전송 방식, 인증, 도구, 리소스 |
| [CLI](/ko/sylvode/cli/) | `sylvode` 명령줄 도구 |
| [설정](/ko/sylvode/configuration/) | TOML 설정 파일 |
| [배포](/ko/sylvode/deployment/#docker) | Docker 및 프로덕션 배포 |
| [문제 해결](/ko/sylvode/troubleshooting/) | 일반적인 문제와 해결 방법 |

## 관련 프로젝트

| 저장소 | 설명 |
|------------|-------------|
| [sylvode](https://github.com/sylvode/sylvode) | Sylvode 코어 플랫폼 (이 프로젝트) |
| [openpr-webhook](https://github.com/sylvode/sylvode) | Sylvode 웹훅 전달을 에이전트로 분배하는 수신기 Sylvode Webhook |
| [prx](https://github.com/sylvode/prx) | AI 어시스턴트 프레임워크 |
| [memory](https://github.com/sylvode/memory) | 코딩 에이전트를 위한 로컬 우선 MCP 메모리 |

## 프로젝트 정보

- **라이선스:** MIT OR Apache-2.0
- **언어:** Rust (edition 2024)
- **저장소:** [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)
- **Rust 툴체인:** `rust-toolchain.toml`에서 1.100.1로 고정
- **프론트엔드:** SvelteKit, Bun으로 빌드
