---
title: 프로덕션 배포
description: "HTTPS를 적용한 리버스 프록시 뒤에 Sylvode를 프로덕션으로 배포합니다. 설정 파일의 실제 시크릿, PostgreSQL 백업, 보안 체크리스트를 다룹니다."
---

# 프로덕션 배포

이 가이드는 번들 compose 스택을 HTTPS, 리버스 프록시, 실제 시크릿, 백업과 함께 프로덕션에서 운영하는 방법을 다룹니다.

## 아키텍처

```mermaid
graph LR
    INTERNET["Internet<br/>:443"] --> PROXY["Reverse proxy<br/>(Caddy or nginx), TLS"]
    PROXY --> FE["frontend<br/>127.0.0.1:3000"]
    FE -->|"/api"| API["api<br/>container :8080"]
    PROXY -.->|"optional"| MCP["mcp-server<br/>127.0.0.1:8090"]
    MCP --> API
    API --> PG["postgres"]
    WORKER["worker"] --> PG
```

프론트엔드의 nginx가 웹 UI를 서빙하고 `/api`를 API로 프록시하므로, 포트 `3000` 앞에 공개 호스트 이름 하나만 두면 두 가지를 모두 제공할 수 있습니다. compose 스택은 기본적으로 포트를 `127.0.0.1`에 공개하므로, 같은 호스트의 리버스 프록시를 통해서만 접근할 수 있습니다.

## 사전 요구 사항

- [설치](../getting-started/installation#prerequisites)에 나열된 대로 Docker와 `docker compose` 플러그인(또는 Podman), Rust 툴체인, Python 3.11+이 설치된 호스트
- 호스트를 가리키는 도메인 이름

## 1단계: 설정 생성 및 검토

```bash
git clone https://github.com/sylvode/sylvode.git /opt/sylvode
cd /opt/sylvode
bash scripts/start.sh --check-config
```

이 명령은 무작위 부트스트랩 값으로 `.env`, `config/sylvode.compose.toml`, `config/sylvode.compose.mcp.toml`을 작성하고 검증하며, 아무것도 시작하지 않습니다. 운영을 시작하기 전에:

- `config/sylvode.compose.toml`을 검토하세요. `[auth] jwt_secret`은 무작위 64자리 16진수 값이며, 특정 값이 필요하면 교체하세요(`openssl rand -hex 32`). 나중에 교체하면 발급된 모든 토큰이 무효화됩니다.
- `.env`의 `POSTGRES_PASSWORD`와 `database.url` 안의 비밀번호는 항상 같아야 합니다. 둘이 다르면 `scripts/start.sh`가 진행을 거부합니다. PostgreSQL 이미지는 빈 볼륨을 초기화할 때만 비밀번호를 적용합니다.
- `config/sylvode.compose.mcp.toml`에는 검증만 통과시키는 자리표시자 `bot_token`과 `workspace_id` 값이 들어 있습니다. 워크스페이스가 생기면 `workspace_id`를 해당 워크스페이스의 UUID로 교체하세요. HTTP 전송은 모든 요청을 호출자 자신의 봇 토큰으로 처리하므로 거기서는 `bot_token`이 사용되지 않습니다.
- 로그 수집기를 위해 `[logging] format = "json"`(생성 시 기본값)을 설정하세요.

::: danger 시크릿
생성된 파일에는 시크릿이 들어 있으며 커밋되지 않습니다. 컨테이너가 읽을 수 있도록 모드가 `644`이므로, 대신 배포 디렉터리의 접근을 제한하세요(예: `chmod 750 /opt/sylvode`).
:::

## 2단계: 스택 시작

```bash
bash scripts/start.sh
```

스크립트는 바이너리를 빌드하고 서비스를 시작한 뒤, API, MCP 서버, 프론트엔드가 `127.0.0.1`에서 응답할 때까지 기다립니다.

## 3단계: 리버스 프록시 설정

호스트에서 Caddy를 사용하는 경우:

```
# /etc/caddy/Caddyfile
your-domain.example.com {
    reverse_proxy localhost:3000
}
```

Caddy는 TLS 인증서를 자동으로 발급하고 갱신합니다. nginx를 사용하는 경우 호스트 이름을 `127.0.0.1:3000`으로 프록시하고, 평소 사용하는 도구로 인증서를 발급받으세요.

## 4단계: 관리자 생성

첫 계정은 사용자가 없는 동안 `POST /api/v1/auth/register`로 생성하며, 이 계정이 시스템 관리자가 됩니다. URL을 공유하기 전, 첫 시작 직후에 수행하세요:

```bash
curl -X POST https://your-domain.example.com/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "name": "Admin", "password": "<a strong password>"}'
```

그 이후에는 등록에 관리자 토큰이 필요합니다.

## MCP 서버 노출

MCP 서버는 `127.0.0.1:8090`에 공개됩니다. 원격 AI 클라이언트가 필요로 한다면 별도의 호스트 이름이나 경로로 리버스 프록시 뒤에 두세요. `/health`를 제외한 모든 요청은 호출자 자신의 `Authorization: Bearer opr_...` 토큰을 포함해야 하며, 서버는 자체 신원을 갖지 않으므로 인증되지 않은 호출자는 `/health` 외에는 아무것에도 접근할 수 없습니다.

프록시를 거쳐 SSE를 사용하려면 `/sse`의 응답 버퍼링을 비활성화하세요. 예를 들어 Caddy에서는 `flush_interval -1`을 사용합니다.

## 보안 체크리스트

### 인증

- [ ] `auth.jwt_secret`이 16자 이상의 무작위 값임 (64자리 16진수 권장)
- [ ] 토큰 수명(`access_ttl_seconds`, `refresh_ttl_seconds`)이 정책에 맞음
- [ ] 배포 직후 첫 관리자 계정을 생성함
- [ ] 봇 토큰이 가장 좁은 권한(`read`, `write`, `admin`)과 올바른 전송 표면을 가짐

### 데이터베이스

- [ ] 강력한 `POSTGRES_PASSWORD`를 사용하며 `database.url`의 비밀번호와 동일함
- [ ] PostgreSQL이 공개되지 않음 (compose 파일은 compose 네트워크에서 `expose`만 함)
- [ ] 정기 백업 (아래 참조)

### 네트워크

- [ ] 리버스 프록시를 통한 HTTPS
- [ ] 호스트 외부에서 포트에 직접 접근해야 하는 경우가 아니면 `SYLVODE_BIND_HOST`를 `127.0.0.1`로 유지
- [ ] 프록시 포트만 허용하는 방화벽
- [ ] `[outbound] allowed_hosts`에는 필요한 내부 웹훅 수신기만 나열하고, `allow_private`는 `false`로 유지

### 애플리케이션

- [ ] 프로덕션의 `[logging] filter`에 `debug`나 `trace` 지시어가 없음
- [ ] `./uploads`의 디스크 사용량을 모니터링하거나 `[storage] backend = "s3"` 사용
- [ ] 컨테이너 로그 로테이션 설정

## 데이터베이스 백업

`scripts/backup-db.sh`는 `openpr` 데이터베이스의 gzip 압축 `pg_dump`를 `backups/openpr_backup_<timestamp>.sql.gz`에 작성하고, 최근 7개의 백업을 보관합니다:

```bash
bash scripts/backup-db.sh
```

cron으로 실행하세요. 예를 들어 매일 오전 2시:

```bash
0 2 * * * cd /opt/sylvode && bash scripts/backup-db.sh
```

`scripts/restore-db.sh`는 백업을 복원합니다. `openpr` 데이터베이스를 삭제하고 다시 생성하므로, 복원 후 `api`, `worker`, `mcp-server`를 재시작하세요.

## 모니터링

```bash
# API liveness and readiness (readiness pings the database)
curl -f http://127.0.0.1:8081/health
curl -f http://127.0.0.1:8081/ready

# MCP server
curl -f http://127.0.0.1:8090/health

# Logs
docker compose logs -f
docker compose logs -f api --tail=100
```

## 확장 고려 사항

- **워커**: 큐 기반 파이프라인은 `SELECT ... FOR UPDATE SKIP LOCKED`로 행을 가져오고, 거버넌스 집계는 데이터베이스 advisory lock을 사용하므로 여러 워커 인스턴스가 하나의 데이터베이스를 공유할 수 있습니다.
- **MCP 서버**: 데이터베이스 연결도 자체 신원도 갖지 않으며, 모든 호출은 API로 전달됩니다.
- **PostgreSQL**: 고가용성이 필요하면 PostgreSQL 복제나 관리형 데이터베이스를 사용하고 `database.url`이 그곳을 가리키도록 하세요.

## 업데이트

```bash
cd /opt/sylvode
bash scripts/backup-db.sh
git pull
bash scripts/start.sh
```

`scripts/start.sh`는 기존 설정 파일을 유지하면서 바이너리를 다시 빌드하고 컨테이너를 다시 생성합니다. API는 시작할 때 새 마이그레이션을 적용합니다. OpenPR 이름의 릴리스에서 업그레이드하는 경우 먼저 [OpenPR에서 마이그레이션](../getting-started/migrating-from-openpr)을 읽으세요.

## 다음 단계

- [Docker 배포](./docker) -- compose 스택 상세
- [설정](../configuration/) -- 모든 설정 키
- [문제 해결](../troubleshooting/) -- 일반적인 문제
