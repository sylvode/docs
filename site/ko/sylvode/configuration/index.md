---
title: 설정 레퍼런스
description: "Sylvode는 모든 설정을 하나의 TOML 파일(config/sylvode.toml)에서 읽으며 환경 변수는 읽지 않습니다. 모든 섹션, compose 파일, compose 변수, 로깅에 대한 레퍼런스입니다."
---
# 설정 레퍼런스

**하나의 TOML 파일, 환경 변수 없음.** `api`, `worker`, `mcp-server`, `sylvode` 바이너리는 모든 설정을 단일 설정 파일에서 읽으며, 환경 변수는 전혀 읽지 않습니다.

- 경로는 `--config <PATH>`로 지정하며, 기본값은 프로세스 작업 디렉터리 기준 `config/sylvode.toml`입니다.
- 새 파일이 없으면 레거시 `config/openpr.toml`을 사용하며 지원 중단 경고를 출력합니다. 두 파일이 모두 있으면 `--config`로 하나를 선택할 때까지 시작에 실패합니다.
- 파일이 없으면 시작 오류입니다. 바이너리는 데이터베이스 URL이나 서명 키를 임의로 만들어 내지 않습니다.
- 알 수 없는 키는 거부되므로, 철자가 틀린 설정은 무시되지 않고 시작 실패로 이어집니다.
- 존재하는 모든 값은 시작 시 형식이 검사됩니다. 필수 값이 반드시 있어야 하는지는 해당 값을 사용하는 바이너리가 결정합니다. 따라서 MCP 전용 배포에는 `[database]`와 `[auth]` 섹션이 필요하지 않습니다. 검증은 모든 문제를 하나의 오류로 보고합니다.

저장소의 `config/sylvode.example.toml`이 주석이 달린 레퍼런스입니다.

```bash
cp config/sylvode.example.toml config/sylvode.toml
$EDITOR config/sylvode.toml
```

`replace_with_`가 남아 있는 값, 빈 문자열, 확장되지 않은 `${...}` 템플릿은 거부됩니다.

## 섹션

| 섹션 | 읽는 바이너리 | 키 (괄호 안은 기본값) |
|---------|---------|--------------------------------|
| `[server]` | api, worker | `app_name`(바이너리 이름), `bind_addr`(바이너리마다 고유한 기본값. API는 `0.0.0.0:8081`에서 리슨) |
| `[database]` | api, worker | `url`(**필수**. 비밀번호를 포함한 전체 URL이며 로그에 기록되지 않음), `max_connections`(`20`), `min_connections`(`2`), `connect_timeout_seconds`(`5`), `idle_timeout_seconds`(`30`), `acquire_timeout_seconds`(`5`) |
| `[auth]` | api, worker | `jwt_secret`(**필수**. 최소 16자, 16진수 64자 권장), `access_ttl_seconds`(`1296000`, 15일), `refresh_ttl_seconds`(`1728000`, 20일), `default_author_id`(선택. nil이 아닌 실제 사용자 UUID), `allow_insecure_cookies`(`false`. `server.bind_addr`가 루프백 주소일 때만 허용) |
| `[logging]` | 전체 | `filter`(`tracing` 지시문. 기본값 `<service>=info,tower_http=info`), `format` -- `json` 또는 `text`(`json`), `output` -- `stderr` 또는 `stdout`(`stderr`) |
| `[storage]` | api, worker | `backend` -- `local` 또는 `s3`(`local`), `dir`(`./uploads`). `[storage.s3]`에는 `endpoint`, `bucket`, `region`(`us-east-1`), `access_key_id`, `secret_access_key`, `session_token`이 있으며 `backend = "s3"`일 때만 필요 |
| `[audit]` | worker | `operation_log_retention_days`(`30`, 범위 `1`~`3650`) |
| `[migrations]` | api | `replay`(`false`), `continue_on_error`(`false`). 마이그레이션 실행기의 비상 탈출구로, 의도적으로 켰다가 다시 꺼야 함 |
| `[outbound]` | api, worker | `allowed_hosts` -- `"host"` 또는 `"host:port"` 문자열 배열(`[]`), `allow_private`(`false`) |
| `[flow]` | api, worker | `dispatch_max_attempts`(`10`), `collab_allowed_origins` -- 실시간 협업 세션을 열 수 있는 `scheme://host[:port]` 오리진 배열(`[]`) |
| `[mcp]` | mcp-server, sylvode | `api_url`(`http://localhost:8081`), `bot_token`(`opr_` 접두사. stdio 전송과 CLI에는 **필수**, `http`와 `sse`에서는 사용하지 않음), `workspace_id`(**필수**. nil이 아닌 실제 UUID), `transport` -- `stdio`, `http` 또는 `sse`(`stdio`), `bind_addr`(`127.0.0.1:8090`) |

서명 키는 다음과 같이 생성합니다.

```bash
openssl rand -hex 32
```

`auth.jwt_secret`을 교체하면 발급된 모든 액세스 토큰과 리프레시 토큰이 무효화됩니다.

::: warning 폐기된 키
MCP 서버의 예전 공유 인바운드 시크릿인 `mcp.auth_token`은 제거되었습니다. 이 키가 남아 있는 파일은 시작 시 거부되므로 해당 줄을 삭제하세요. 이제 HTTP 및 SSE 호출자는 자신의 봇 토큰으로 인증합니다([MCP 서버](/ko/sylvode/mcp-server/#authentication) 참조).
:::

### 예제: API와 워커

```toml
[server]
bind_addr = "0.0.0.0:8081"

[database]
url = "postgres://openpr:<password>@localhost:5432/openpr"

[auth]
jwt_secret = "<64 hex characters>"

[logging]
format = "text"

[storage]
backend = "local"
dir = "./uploads"
```

### 예제: MCP 서버 전용

완전한 MCP 전용 설정은 세 줄입니다.

```toml
[mcp]
bot_token = "opr_..."
workspace_id = "..."
```

`mcp.api_url`은 MCP 서버가 실행되는 위치에서 접근할 수 있어야 합니다. 호스트에서는 `http://localhost:8081`, compose 네트워크 내부에서는 `http://api:8080`입니다.

### 아웃바운드 요청 {#outbound-requests}

웹훅 및 AI 작업 전달은 엔드포인트를 설정할 때와 매 전달 직전에 다시 검증됩니다. 호스트가 루프백, 사설, 링크 로컬 또는 기타 내부 주소로 해석되는 엔드포인트는 거부되며, 리디렉션은 따라가지 않습니다. `outbound.allowed_hosts`는 예외 목록으로, 대소문자를 구분하지 않고 문자 그대로 일치시킵니다. 와일드카드, URL, 경로는 시작 시 거부됩니다. `outbound.allow_private = true`는 검사를 비활성화하며, 직접 통제하는 폐쇄 네트워크에서만 사용해야 합니다.

```toml
[outbound]
allowed_hosts = ["webhook:9090", "api:8080", "mcp-server:8090", "frontend:80"]
allow_private = false
```

## 명령줄 재정의

설정 파일이 유일한 설정 출처이지만, 일부 명령줄 플래그로 파일 값을 재정의할 수 있습니다.

| 바이너리 | 플래그 |
|--------|-------|
| `api` | `--config`, `--build-info`(빌드 출처 정보를 JSON으로 출력하고 종료) |
| `worker` | `--config`, `--concurrency`(기본값 `4`. 폴링당 배치 크기 배수) |
| `mcp-server` | `--config`, `--api-url`, `--bot-token`, `--workspace-id`, `--format`. `serve`는 `--transport`, `--bind-addr` 추가 |
| `sylvode` | `--config`, `--api-url`, `--bot-token`, `--format`. 워크스페이스 명령어는 `--workspace-id` 추가 |

명령줄로 전달한 토큰은 다른 로컬 프로세스가 읽을 수 있으므로 시크릿은 파일에 두세요.

## Docker Compose 파일 {#docker-compose-files}

`scripts/start.sh`는 compose 스택용 설정 파일 두 개를 생성하고, 각각을 해당 컨테이너의 `/app/config/sylvode.toml`에 읽기 전용으로 마운트합니다.

| 파일 | 마운트 대상 | 내용 |
|------|--------------|----------|
| `config/sylvode.compose.toml` | `api`, `worker` | `[server] bind_addr = "0.0.0.0:8080"`, `postgres` 서비스를 가리키는 `[database]`, 무작위 `[auth] jwt_secret`, `[logging]`, `[storage] dir = "/app/uploads"`, `[migrations]`, `[outbound]` |
| `config/sylvode.compose.mcp.toml` | `mcp-server` | `api_url = "http://api:8080"`을 담은 `[logging]`과 `[mcp]`만 포함. 데이터베이스 URL과 서명 키 없음 |

두 파일 모두 생성된 시크릿을 담고 있습니다. 컨테이너 사용자가 읽을 수 있도록 모드 `644`로 기록되므로, 대신 배포 디렉터리를 보호하고 절대 커밋하지 마세요.

compose 파일은 MCP 서버를 `--transport http --bind-addr 0.0.0.0:8090`으로 실행하며, 이 플래그가 파일 값을 재정의합니다.

`scripts/start.sh`는 스택을 시작하기 전에 자신이 아는 키를 기준으로 두 파일을 검증합니다(`bash scripts/start.sh --check-config`는 검증만 실행). 이 검사는 아직 `[flow]` 섹션과 `auth.allow_insecure_cookies`를 받아들이지 않으므로, 바이너리가 지원하더라도 이를 사용하는 compose 파일은 이 검사에서 실패합니다.

## Docker Compose 변수 {#docker-compose-variables}

`.env`는 `docker compose`와 PostgreSQL 이미지만 읽습니다. 애플리케이션 설정이 아닙니다.

| 변수 | 기본값 | 용도 |
|----------|---------|---------|
| `POSTGRES_PASSWORD` | `scripts/start.sh`가 생성 | PostgreSQL 초기 비밀번호. `database.url`의 비밀번호와 일치해야 함 |
| `SYLVODE_BIND_HOST` | `127.0.0.1` | 포트를 공개할 호스트 인터페이스 |
| `SYLVODE_API_PORT` | `8081` | 공개 API 포트(컨테이너 포트 `8080`) |
| `SYLVODE_FRONTEND_PORT` | `3000` | 공개 프론트엔드 포트(컨테이너 포트 `80`) |
| `SYLVODE_MCP_PORT` | `8090` | 공개 MCP 포트 |
| `SYLVODE_RUNTIME_BASE` | `debian:bookworm-slim`. `scripts/start.sh`가 Debian 호스트에 맞춤 | `Dockerfile.prebuilt`의 런타임 베이스 이미지. 호스트보다 오래되지 않은 glibc를 포함해야 함 |
| `SYLVODE_FRONTEND_DOCKERFILE` | `Dockerfile` | `Dockerfile.prebuilt`는 빌드하지 않고 기존 `frontend/build`를 제공 |
| `SYLVODE_APP_CONFIG_PATH`, `SYLVODE_MCP_CONFIG_PATH` | `./config/sylvode.compose.toml`, `./config/sylvode.compose.mcp.toml` | 마운트할 설정 파일. `scripts/start.sh`가 설정 |
| `SYLVODE_WEBHOOK_PORT`, `SYLVODE_WEBHOOK_IMAGE`, `SYLVODE_WEBHOOK_CONFIG` | `9090`, `ghcr.io/sylvode/sylvode-webhook:latest`, `./config/sylvode-webhook.example.toml` | `connectors` 프로필의 선택적 `webhook` 서비스. 이 이미지 이름은 0.3.3 이후 첫 Sylvode Webhook 릴리스부터 존재합니다. [Docker 배포](/ko/sylvode/deployment/#webhook)를 참조하세요 |
| `SYLVODE_COMPOSE_STAGED` | `0` | `1`이면 `scripts/start.sh`가 서비스를 하나씩 시작(podman-compose용) |

레거시 `OPENPR_*` 및 `MCP_SERVER_PORT` 이름도 `scripts/start.sh`가 여전히 읽으며 지원 중단 경고를 출력합니다. [OpenPR에서 마이그레이션](/ko/sylvode/getting-started/installation#migrating-from-openpr)을 참조하세요.

## 로깅

`[logging]`은 `RUST_LOG`를 대체합니다. 로그 레벨은 주변 셸이 아니라 설정 파일의 일부입니다.

```toml
[logging]
filter = "api=debug,tower_http=info,sea_orm=warn"
format = "text"
output = "stderr"
```

`filter`는 `tracing-subscriber` 지시문을 받으며 시작 시 검증됩니다. MCP 서버의 stdio 전송은 stdout을 JSON-RPC에 사용하므로 항상 stderr로 로그를 기록하며, `output = "stdout"`은 재정의되었다고 보고합니다.

## 다음 단계

- [Docker 배포](/ko/sylvode/deployment/#docker) -- compose 스택
- [프로덕션 배포](/ko/sylvode/deployment/#production) -- 리버스 프록시, 시크릿, 백업
- [설치](/ko/sylvode/getting-started/installation) -- 시작하기
