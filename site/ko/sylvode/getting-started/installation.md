---
title: 설치
description: "Docker Compose(scripts/start.sh), Podman, 또는 Rust 바이너리와 SvelteKit 프론트엔드를 소스에서 빌드하는 방식으로 Sylvode를 설치합니다."
---

# 설치

Sylvode는 `scripts/start.sh`를 통한 Docker Compose, Podman, 또는 소스 빌드로 설치할 수 있습니다. 완전한 인스턴스를 가장 빠르게 얻는 방법은 compose 방식입니다.

::: tip 권장
`scripts/start.sh`는 설정을 생성하고, 릴리스 바이너리를 빌드한 뒤 `docker compose`로 모든 서비스(PostgreSQL, API, 워커, MCP 서버, 프론트엔드)를 실행합니다.
:::

## 사전 요구 사항 {#prerequisites}

| 요구 사항 | 필요한 경우 | 비고 |
|-------------|------------|-------|
| `docker compose` 플러그인이 포함된 Docker 또는 Podman | Compose 설치 | `scripts/start.sh`가 `docker compose`를 호출합니다 |
| Rust 툴체인 | Compose 설치 및 소스 빌드 | `scripts/start.sh`가 호스트에서 `cargo build --workspace --release`를 실행하고, `Dockerfile.prebuilt`가 그 바이너리를 이미지에 복사합니다. `rust-toolchain.toml`은 Rust 1.97.1로 고정합니다 |
| `tomllib`가 포함된 Python 3(3.11+) | Compose 설치 | `scripts/start.sh`가 생성된 파일을 이것으로 검증합니다 |
| `curl` | Compose 설치 | 서비스가 응답할 때까지 기다리는 데 사용합니다 |
| Bun | 프론트엔드 소스 빌드 | compose 프론트엔드 이미지는 컨테이너 안에서 Bun으로 빌드합니다 |
| PostgreSQL 16 | 소스 빌드 | compose 스택은 `postgres:16` 이미지를 실행합니다 |

## 방법 1: Docker Compose (권장) {#method-1-docker-compose-recommended}

저장소를 클론하고 시작 스크립트를 실행합니다:

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

첫 실행 시 스크립트는 다음을 수행합니다:

1. `.env.example`에서 무작위 `POSTGRES_PASSWORD`가 담긴 `.env`를 생성합니다. 이 파일은 `docker compose`와 PostgreSQL 이미지만 읽습니다.
2. 무작위 로컬 부트스트랩 시크릿으로 `config/sylvode.compose.toml`(API와 워커가 읽음)과 `config/sylvode.compose.mcp.toml`(MCP 서버가 읽음)을 생성하며, 시크릿은 출력하지 않습니다.
3. 두 파일과 `.env`를 검증합니다.
4. 릴리스 바이너리를 빌드하고 `docker compose up -d --build`를 실행합니다.
5. API, MCP 서버, 프론트엔드가 응답할 때까지 기다린 뒤 URL을 출력합니다.

생성된 파일에는 실제 시크릿이 들어 있습니다. 프로덕션에서 사용하기 전에 부트스트랩 값을 교체하고, 절대 커밋하지 마세요.

compose 파일은 다음 서비스를 정의합니다:

| 서비스 | 공개 포트 | 설명 |
|---------|----------------|-------------|
| `postgres` | 없음 (compose 네트워크 전용) | PostgreSQL 16. 데이터베이스와 역할 이름은 `openpr` |
| `api` | `8081` (컨테이너 포트 `8080`) | REST API |
| `worker` | 없음 | 백그라운드 파이프라인 |
| `mcp-server` | `8090` | MCP 서버, HTTP 전송 |
| `frontend` | `3000` (컨테이너 포트 `80`) | nginx 위의 웹 UI. `/api`를 API로 프록시 |
| `webhook` | `9090`, `connectors` 프로필에서만 | 선택적 [Sylvode Webhook](/ko/sylvode-webhook/) 수신기 |

포트는 `SYLVODE_BIND_HOST`로 달리 지정하지 않는 한 `127.0.0.1`에 공개됩니다. compose 변수는 [설정](../configuration/#docker-compose-variables)을 참조하세요.

서비스를 확인합니다:

```bash
docker compose ps
```

스크립트는 다음 옵션 중 하나도 받습니다:

| 옵션 | 효과 |
|--------|--------|
| `--check-config` | 누락된 파일을 생성하고 설정 파일과 `.env`를 검증한 뒤, 아무것도 시작하지 않고 종료 |
| `--pull` | 빌드 전에 `docker compose pull` 실행 |
| `--no-build` | `cargo build`를 건너뛰고 `target/release`에 이미 있는 바이너리(`api`, `worker`, `mcp-server`) 사용 |

::: warning 첫 계정
웹 UI에는 가입 페이지가 없습니다. 첫 계정은 데이터베이스에 사용자가 없는 동안 `POST /api/v1/auth/register`로 생성하며, 이 계정이 시스템 관리자가 됩니다. 다른 사람이 API에 접근할 수 있게 되기 전에 수행하세요. [빠른 시작](./quickstart)을 참조하세요.
:::

## 방법 2: Podman

`scripts/start.sh`는 `docker compose`를 실행하므로, Podman 호스트에서는 Podman을 구동하는 `docker` 명령(예: `podman-docker` 호환 패키지)과 compose 제공자를 함께 준비하세요. podman-compose를 사용할 때 `SYLVODE_COMPOSE_STAGED=1`을 설정하면 스크립트가 한 번 빌드한 뒤 의존성 순서대로 서비스를 하나씩 시작합니다:

```bash
SYLVODE_COMPOSE_STAGED=1 bash scripts/start.sh
```

::: tip 프론트엔드 컨테이너 내부의 DNS
프론트엔드의 nginx는 요청 시점에 `api` 서비스를 해석합니다. 리졸버는 컨테이너 시작 시 컨테이너 자체의 `/etc/resolv.conf`로부터 작성되므로, 이미지를 수정하지 않아도 Docker와 Podman 네트워크 모두에서 작동합니다.
:::

루트리스 Podman에서는 `./uploads`가 컨테이너 안에서 uid 1000 소유가 아니면 `scripts/start.sh`가 경고하고, 이를 고치는 `podman unshare chown` 명령을 출력합니다.

## 방법 3: 소스에서 빌드

### 백엔드

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
cargo build --workspace --release
```

바이너리는 `target/release/`에 생성됩니다:

- `api` -- REST API 서버
- `worker` -- 백그라운드 워커
- `mcp-server` -- MCP 서버 (레거시 CLI 이름이기도 함)
- `sylvode` -- 명령줄 도구
- `list-tools` -- MCP 도구 레지스트리 출력

### 데이터베이스

`scripts/dev-up.sh`는 compose의 PostgreSQL 서비스만 시작하고 `127.0.0.1:5432`에 공개합니다. 이름이 `openpr`인 데이터베이스와 역할을 가진 자체 PostgreSQL 16을 사용해도 됩니다.

`migrations/`의 SQL 파일은 API 바이너리에 컴파일되어 들어가며, API는 시작할 때 누락된 마이그레이션을 순서대로 적용합니다. 수동 마이그레이션 단계는 필요 없습니다.

### 설정

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

API와 워커를 위해 최소한 `database.url`과 `auth.jwt_secret`을, MCP 서버를 위해 `[mcp]` 섹션을 설정하세요. 호스트에서 실행하면 공개된 포트를 통해 PostgreSQL에 접근하므로, `database.url`에는 compose 호스트 이름 `postgres`가 아니라 `localhost`를 지정해야 합니다. [설정 레퍼런스](../configuration/)를 참조하세요.

### 프론트엔드

```bash
cd frontend
bun install
bun run build
```

빌드 결과물은 `frontend/build/`에 생성되는 정적 단일 페이지 앱입니다. 번들 `frontend/nginx.conf`처럼 `/api`를 API로 프록시하는 웹 서버로 서빙하세요.

### 서비스 시작

```bash
# Terminal 1: API server (listens on server.bind_addr, default 0.0.0.0:8081)
./target/release/api --config config/sylvode.toml

# Terminal 2: worker
./target/release/worker --config config/sylvode.toml

# Terminal 3: MCP server over HTTP (default bind address 127.0.0.1:8090)
./target/release/mcp-server serve --config config/sylvode.toml --transport http
```

`--config`는 선택 사항입니다. 모든 바이너리는 작업 디렉터리 기준으로 `config/sylvode.toml`을 찾습니다.

## 설치 확인

```bash
# API health check
curl http://localhost:8081/health

# MCP server health check (the only MCP path that needs no bot token)
curl http://localhost:8090/health

# Frontend
curl -s http://localhost:3000 | head -5
```

그런 다음 브라우저에서 `http://localhost:3000`을 엽니다.

## 제거

### Docker Compose

```bash
cd sylvode
bash scripts/stop.sh     # docker compose down
bash scripts/clean.sh    # docker compose down -v: also deletes the database volume, asks for confirmation
```

### 소스 빌드

```bash
# Stop the running processes, then remove the build output
cargo clean
```

## 다음 단계

- [빠른 시작](./quickstart) -- 첫 관리자, 워크스페이스, 프로젝트 생성
- [Docker 배포](../deployment/docker) -- compose 스택 상세
- [프로덕션 배포](../deployment/production) -- 리버스 프록시, 시크릿, 백업
