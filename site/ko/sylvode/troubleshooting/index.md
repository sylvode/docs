---
title: 문제 해결
description: "일반적인 Sylvode 문제의 해결 방법 -- 설정 오류, 데이터베이스 연결, 인증, 봇 토큰, Docker와 Podman, MCP 서버, 프론트엔드."
---
# 문제 해결

이 페이지는 Sylvode 실행 시 발생하는 일반적인 문제와 해결 방법을 다룹니다.

## 설정

### "configuration file not found"

```
Error: configuration file not found at /path/./config/sylvode.toml. Sylvode is configured by file only and reads no environment variables: ...
```

바이너리는 TOML 파일만 읽으며, `--config`가 주어지지 않으면 작업 디렉터리 기준 경로에서 찾습니다. 데이터베이스 URL 같은 환경 변수는 무시됩니다.

**해결책**: `config/sylvode.example.toml`을 `config/sylvode.toml`로 복사하고 모든 `replace_with_*` 자리표시자를 교체한 뒤, `config/`가 있는 디렉터리에서 바이너리를 시작하거나 `--config /absolute/path/to/sylvode.toml`을 전달하세요.

### "both config/sylvode.toml and legacy config/openpr.toml exist"

새 파일과 레거시 파일이 모두 존재하며, Sylvode는 둘 중 하나를 조용히 고르지 않습니다.

**해결책**: 둘 중 하나를 제거하거나 보관하고, 또는 `--config`를 명시적으로 전달하세요. [OpenPR에서 마이그레이션](/ko/sylvode/getting-started/installation#migrating-from-openpr)을 참조하세요.

### "unknown field" 또는 사용할 수 없는 값 목록과 함께 시작 실패

알 수 없는 키는 거부되며, 검증은 누락되었거나 잘못된 모든 값을 하나의 오류로 보고합니다. 제거된 `mcp.auth_token`이 아직 남아 있는 파일은 설명과 함께 거부됩니다.

**해결책**: `config/sylvode.example.toml`을 참고해 보고된 모든 값을 한 번에 수정하세요. compose 파일의 경우 `bash scripts/start.sh --check-config`가 아무것도 시작하지 않고 문제를 보고합니다.

## 데이터베이스 연결

### "connection refused"로 API 시작 실패

**해결책**: compose 스택에서 API는 PostgreSQL 헬스 체크를 기다립니다(`condition: service_healthy`가 있는 `depends_on`). 호스트에서 실행하는 경우 `database.url`에는 compose 호스트 이름 `postgres`가 아니라 `localhost`와 공개된 포트를 지정해야 합니다. `scripts/dev-up.sh`는 compose PostgreSQL을 `127.0.0.1:5432`에 공개합니다.

### 모든 쿼리가 인증 오류로 실패

`database.url`의 비밀번호가 PostgreSQL 볼륨을 초기화할 때 사용한 비밀번호와 일치하지 않습니다. PostgreSQL 이미지는 빈 볼륨을 초기화할 때만 `POSTGRES_PASSWORD`를 적용합니다.

**해결책**: `config/sylvode.compose.toml`의 `database.url`이 볼륨 생성 시의 비밀번호를 사용하도록 하세요. `.env`와 `database.url`이 일치하지 않으면 `scripts/start.sh`가 시작을 거부합니다.

### 마이그레이션

API는 시작할 때 누락된 마이그레이션을 적용하고 마이그레이션 원장에 기록합니다. 마이그레이션이 실패하면 API가 중지됩니다. `[migrations] replay`와 `continue_on_error`는 복구용으로 존재하며, 복구 후에는 다시 꺼야 합니다.

## 인증

### 재시작 후 "Invalid token"

토큰은 `auth.jwt_secret`으로 서명됩니다. 이 값이 바뀌면 기존 토큰이 모두 무효화됩니다.

**해결책**: 설정 파일에서 `auth.jwt_secret`을 고정해 두고, 교체한 후에는 다시 로그인하세요.

### 등록 시 "admin access required" 반환

등록은 사용자가 없는 동안에만 열려 있습니다. 첫 계정 이후에는 `POST /api/v1/auth/register`에 시스템 관리자의 토큰이 필요합니다.

**해결책**: 추가 계정은 관리자로서 생성하세요(**관리자 → 사용자**). 첫 계정을 다른 사람이 만들었다면 데이터베이스에서 여러분의 계정을 승격하세요:

```bash
docker compose exec postgres psql -U openpr -d openpr \
  -c "UPDATE users SET role = 'admin' WHERE email = 'your@email.com';"
```

### 봇 토큰이 "bot credential is not valid for the presented transport"로 거부됨

봇 토큰은 하나의 전송 표면에 묶입니다. 웹 UI에서 만든 토큰은 `rest`를 사용하므로, MCP 서버나 CLI를 통해 제시하면 거부됩니다.

**해결책**: 올바른 `transport_surface`(`mcp_stdio`, `mcp_http`, `mcp_sse` 또는 `cli`)로 토큰을 생성하세요. [봇 토큰](/ko/sylvode/workspace/#bot-tokens)을 참조하세요.

## Docker / Podman

### `scripts/start.sh`가 설정 경로가 디렉터리라고 보고함

`docker compose`는 아직 존재하지 않는 설정 파일을 마운트할 때 디렉터리를 생성합니다.

**해결책**: 해당 디렉터리를 제거하고(`rmdir config/sylvode.compose.toml`) `scripts/start.sh`를 다시 실행하세요.

### 컨테이너가 glibc 오류로 종료됨

바이너리는 호스트에서 빌드되어 `SYLVODE_RUNTIME_BASE`로 복사되는데, 이 이미지에는 호스트와 같거나 더 새로운 glibc가 있어야 합니다.

**해결책**: `.env`의 `SYLVODE_RUNTIME_BASE`를 맞는 이미지로 설정하세요. 예를 들어 Debian 13 호스트에서는 `debian:trixie-slim`입니다. Debian 호스트에서는 `scripts/start.sh`가 이를 자동으로 처리합니다.

### 업로드가 500으로 실패

컨테이너가 uid 1000으로 실행되어 `./uploads`에 쓸 수 없습니다.

**해결책**: `sudo chown -R 1000:1000 uploads`를 실행하거나, 루트리스 Podman에서는 `podman unshare chown -R 1000:1000 uploads`를 실행하세요.

### 프론트엔드에 "502 Bad Gateway" 표시

프론트엔드의 nginx가 API에 접근할 수 없습니다.

**해결책**: 다음을 확인하세요:
1. API 컨테이너가 실행 중인지: `docker compose ps`
2. API가 컨테이너 안에서 응답하는지: `docker compose exec api curl -f http://localhost:8080/health`
3. nginx가 `api:8080`으로 프록시하므로, API가 컨테이너 안에서 `0.0.0.0:8080`을 리슨하는지(`config/sylvode.compose.toml`의 `[server] bind_addr`)

### 포트 충돌

다른 서비스가 이미 공개 포트를 사용하고 있습니다.

**해결책**: `docker-compose.yml`을 편집하지 말고 `.env`에서 호스트 포트를 변경하세요:

```bash
SYLVODE_API_PORT=8082
SYLVODE_FRONTEND_PORT=3001
SYLVODE_MCP_PORT=8091
```

## MCP 서버

### 모든 요청이 401 반환

`/mcp/rpc`, `/sse`, `/messages`는 `Authorization: Bearer <opr_ bot token>`을 요구하며, `/health`만 열려 있습니다.

**해결책**: 헤더에 여러분 자신의 워크스페이스 봇 토큰을 보내세요. 공유 서버라면 `transport_surface`를 `mcp_http` 또는 `mcp_sse`로 지정해 만든 토큰이어야 합니다.

### 서버는 실행 중인데 도구 호출이 실패함

MCP 서버는 각 호출을 `mcp.api_url`의 API로 전달합니다.

**해결책**: 서버가 읽는 파일의 `[mcp]` 섹션을 확인하세요:

- `api_url`은 서버가 실행되는 위치에서 접근 가능해야 합니다. compose 네트워크 안에서는 `http://api:8080`, 호스트에서는 `http://localhost:8081`입니다
- `workspace_id`는 봇 토큰이 속한 워크스페이스의 UUID여야 합니다
- stdio의 경우 `bot_token`은 `mcp_stdio`용으로 생성된 유효한 `opr_` 토큰이어야 합니다

### stdio 전송이 작동하지 않음

**해결책**: MCP 클라이언트가 작업 디렉터리를 정하므로, 바이너리와 `--config`에 절대 경로를 사용하세요:

```json
{
  "mcpServers": {
    "sylvode": {
      "command": "/absolute/path/to/mcp-server",
      "args": ["serve", "--config", "/absolute/path/to/config/sylvode.toml"]
    }
  }
}
```

서버는 stderr로 로그를 출력하며, stdout에는 JSON-RPC만 흐릅니다.

### SSE 연결이 끊김

리버스 프록시가 SSE 스트림을 버퍼링하거나 타임아웃시킬 수 있습니다.

**해결책**: SSE 엔드포인트의 버퍼링을 비활성화하세요. 예:

```
# Caddy
reverse_proxy /sse localhost:8090 {
    flush_interval -1
}
```

## 프론트엔드

### 로그인은 되지만 페이지가 비어 있음

API 요청이 실패하고 있습니다. 브라우저 콘솔(F12)에서 실패한 `/api` 요청을 확인하세요.

**해결책**: compose 스택처럼 프론트엔드를 nginx(또는 다른 프록시)를 통해 서빙해 `/api`가 같은 오리진에서 API에 도달하도록 하세요.

## 성능

### 검색이 느림

검색은 이슈 제목과 설명, 프로젝트 이름과 키, 댓글 본문에 대해 대소문자를 구분하지 않는 부분 문자열 일치(`ILIKE`)를 사용합니다.

**해결책**: `type`과 `limit`으로 검색 범위를 좁히거나, `work_items.list`와 그 필터로 단일 프로젝트를 검색하세요.

## 도움 받기

여기서 다루지 않는 문제라면:

1. 알려진 문제는 [GitHub issues](https://github.com/sylvode/sylvode/issues)에서 확인하세요.
2. API, 워커, MCP 서버 로그(`docker compose logs`)를 검토하세요.
3. 오류 출력, 환경, 재현 단계를 포함해 새 이슈를 등록하세요.
