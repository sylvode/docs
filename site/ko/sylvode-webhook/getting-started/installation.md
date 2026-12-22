# 설치

Sylvode Webhook은 릴리스 아카이브, 컨테이너 이미지, 소스 형태로 제공됩니다. 모든 형태에는 두 개의 실행 파일 `sylvode-webhook`과 레거시 `openpr-webhook`이 들어 있습니다. 레거시 `openpr-webhook`은 같은 프로그램을 실행하며 프로세스마다 stderr에 지원 중단 안내를 한 줄 출력합니다(v2.0 이전에는 제거되지 않습니다).

## 사전 요구사항

- 이 서비스로 웹훅을 전달할 수 있는 실행 중인 Sylvode 인스턴스
- 소스에서 빌드하는 경우: edition 2024를 지원하는 Rust 툴체인(Rust 1.85 이상)

## 릴리스 아카이브

각 릴리스는 다음 플랫폼용 `sylvode-webhook-<platform>.tar.gz`와 대응하는 `.sha256` 파일을 게시합니다.

- `linux-amd64`
- `linux-arm64`
- `macos-amd64`
- `macos-arm64`

각 아카이브에는 `sylvode-webhook`과 `openpr-webhook` 실행 파일이 모두 들어 있습니다. 같은 아카이브가 `openpr-webhook-<platform>.tar.gz`라는 이름으로도 자체 `.sha256`과 함께 게시됩니다. [릴리스 페이지](https://github.com/sylvode/sylvode/releases)에서 내려받으세요.

## 컨테이너 이미지

```bash
docker run -v ./config.toml:/etc/sylvode-webhook/config.toml:ro -p 9090:9090 \
  ghcr.io/sylvode/sylvode-webhook:latest
```

이미지는 비 root 사용자로 `/app/sylvode-webhook /etc/sylvode-webhook/config.toml`을 실행하고 포트 `9090`을 노출합니다. 컨테이너 외부에서 접근할 수 있도록 설정 파일의 `listen` 주소는 이 포트를 사용하고 `0.0.0.0`에 바인딩해야 합니다. 이미지에는 `/app/openpr-webhook`도 들어 있으며, 같은 다이제스트로 레거시 이름 `ghcr.io/sylvode/openpr-webhook` 아래에도 게시됩니다. `ENTRYPOINT`가 없으므로 compose의 `command`는 시작 명령 전체를 대체합니다.

Sylvode 저장소의 `docker-compose.yml`에는 이 서비스가 선택적 compose 프로필 `connectors` 아래에 `webhook`으로 포함되어 있습니다. 이미지 `${SYLVODE_WEBHOOK_IMAGE:-ghcr.io/sylvode/sylvode-webhook:latest}`를 사용하고, `/app/sylvode-webhook /etc/sylvode-webhook/config.toml`을 실행하며, `SYLVODE_WEBHOOK_CONFIG`로 지정한 파일(기본값 `./config/sylvode-webhook.example.toml`)을 `/etc/sylvode-webhook/config.toml`에 읽기 전용으로 마운트하고, `${SYLVODE_BIND_HOST:-127.0.0.1}:${SYLVODE_WEBHOOK_PORT:-9090}`에 게시됩니다.

```bash
docker compose --profile connectors up -d webhook
```

예제 파일은 이름이 바뀌기 전에는 `./config/openpr-webhook.example.toml`이었습니다. 이 파일은 더 이상 없으므로 아직 이를 가리키는 `SYLVODE_WEBHOOK_CONFIG`는 수정해야 합니다. `scripts/start.sh`로 스택을 시작하면 레거시 변수 `OPENPR_WEBHOOK_IMAGE`, `OPENPR_WEBHOOK_CONFIG`, `OPENPR_WEBHOOK_PORT`도 지원 중단된 대안으로 경고와 함께 계속 받아들입니다. 레거시 변수와 정식 변수가 서로 다른 값으로 설정되면 거부됩니다. 이미지 이름을 언제부터 쓸 수 있는지, 시작 전에 예제 설정에서 무엇을 바꿔야 하는지는 [Docker 배포](/ko/sylvode/deployment/docker#webhook)에 나와 있습니다.

## 소스에서 빌드

저장소를 복제하고 릴리스 모드로 빌드합니다.

```bash
git clone https://github.com/sylvode/sylvode.git
cd openpr-webhook
cargo build --release
```

실행 파일은 `target/release/sylvode-webhook`과 `target/release/openpr-webhook`에 생성됩니다.

### 의존성

Sylvode Webhook은 다음 핵심 라이브러리를 기반으로 합니다.

| 크레이트 | 목적 |
|-------|---------|
| `axum` 0.8 | HTTP 서버 프레임워크 |
| `tokio` 1 | 비동기 런타임 |
| `reqwest` 0.12 (rustls) | 웹훅 전달, Signal API, 콜백을 위한 HTTP 클라이언트 |
| `hmac` 0.12 + `sha2` 0.10 | HMAC-SHA256 서명 |
| `toml` 0.8 | 설정 파싱 |
| `tokio-tungstenite` 0.28 | 터널용 WebSocket 클라이언트 |
| `tracing` 0.1 + `tracing-subscriber` 0.3 | 로깅 |

## 설정 파일

`config.toml` 파일을 생성합니다. 서비스는 시작 시 이 파일을 한 번 읽습니다. 전체 스키마는 [설정 레퍼런스](../configuration/index.md)를 참조하세요. 저장소의 `config.example.toml`은 주석이 달린 출발점입니다.

최소 예제:

```toml
[server]
listen = "0.0.0.0:9090"

[security]
webhook_secrets = ["your-hmac-secret"]

[[agents]]
id = "notify"
name = "Notification Bot"
agent_type = "webhook"

[agents.webhook]
url = "https://hooks.example.com/sylvode"
```

`[server]`와 `[security]`는 모두 있어야 하며, 그렇지 않으면 서비스가 시작을 거부합니다.

## 실행

```bash
# Default: reads config.toml from the current working directory
./target/release/sylvode-webhook

# Explicit config path
./target/release/sylvode-webhook /etc/sylvode-webhook/config.toml
```

`sylvode-webhook --help`가 출력하는 사용법은 다음과 같습니다.

```
Sylvode Webhook (formerly OpenPR Webhook): receives Sylvode webhook deliveries and dispatches them to agents.

Usage: sylvode-webhook [CONFIG]
       sylvode-webhook --help | --version

Arguments:
  [CONFIG]       Path to the TOML configuration file [default: config.toml]

Options:
  -h, --help     Print this help and exit
  -V, --version  Print the version and exit

The legacy executable name openpr-webhook runs the same program and is not removed before v2.0.
```

`sylvode-webhook --version`은 이름과 버전을 출력합니다(예: `sylvode-webhook 0.3.9`). 서비스는 `SIGINT` 또는 `SIGTERM`을 받으면 정상적으로 종료됩니다.

## 로깅

로그는 stdout에 기록됩니다. 필터는 `RUST_LOG` 환경 변수에서 가져옵니다. 이 서비스의 로그 타깃은 `sylvode_webhook`이며 기본 필터는 `sylvode_webhook=info`입니다.

```bash
# Debug logging
RUST_LOG=sylvode_webhook=debug ./target/release/sylvode-webhook

# Trace-level logging (very verbose)
RUST_LOG=sylvode_webhook=trace ./target/release/sylvode-webhook
```

레거시 타깃 `openpr_webhook`에 대한 지시문도 여전히 적용되며(`sylvode_webhook`으로 재작성됨), stderr에 지원 중단 안내를 한 줄 출력합니다. 레거시 지시문이 `sylvode_webhook` 지시문과 같은 타깃을 다른 레벨로 지정하면 시작 시 거부됩니다.

## 헬스 체크

`GET /health`는 서버가 실행 중인 동안 `200`과 일반 텍스트 본문 `ok`를 반환합니다.

```bash
curl http://localhost:9090/health
# ok
```

## 서비스로 실행

### 설치 스크립트 (systemd / launchd)

저장소의 설치 스크립트는 사용자별 서비스를 등록합니다.

```bash
./scripts/install.sh --binary-path /usr/local/bin/sylvode-webhook --config-dir /etc/sylvode-webhook
./scripts/uninstall.sh
```

- `--binary-path`의 기본값은 `./sylvode-webhook`이며, 그다음 `./target/release/sylvode-webhook`을 찾습니다(레거시 `openpr-webhook` 이름은 마지막에 시도합니다).
- `--config-dir`에는 `config.toml`이 있어야 하며, 이 디렉터리가 작업 디렉터리가 됩니다. 기본값은 현재 디렉터리입니다.
- Linux에서는 systemd 사용자 유닛 `~/.config/systemd/user/sylvode-webhook.service`를 설치합니다(`systemctl --user start|enable|stop sylvode-webhook`으로 관리하고, 로그는 `journalctl --user -u sylvode-webhook -f`로 확인).
- macOS에서는 launch agent `dev.sylvode.webhook`(`~/Library/LaunchAgents/dev.sylvode.webhook.plist`)을 설치하고 로드하며, 로그는 `~/Library/Logs/sylvode-webhook.log`와 `sylvode-webhook.error.log`에 기록됩니다.
- 기존에 레거시 `openpr-webhook.service` 또는 `dev.openpr.webhook`이 있으면 옛 이름 그대로 제자리에서 업데이트됩니다. 레거시와 새 이름이 모두 설치되어 있으면 오류입니다. 제거 스크립트는 두 이름을 모두 제거합니다.

### 직접 작성한 systemd 유닛

```ini
[Unit]
Description=Sylvode Webhook Receiver
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sylvode-webhook /etc/sylvode-webhook/config.toml
WorkingDirectory=/etc/sylvode-webhook
Restart=always
RestartSec=5
Environment=RUST_LOG=sylvode_webhook=info

[Install]
WantedBy=multi-user.target
```

## 다음 단계

- [빠른 시작](quickstart.md) -- 첫 번째 에이전트를 설정하고 엔드투엔드로 테스트
- [설정 레퍼런스](../configuration/index.md) -- 전체 TOML 스키마 문서
