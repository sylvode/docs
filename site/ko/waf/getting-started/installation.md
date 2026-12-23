---
title: 설치
description: "Docker Compose, Cargo, 소스 빌드를 사용하여 WAF를 설치합니다."
---
# 설치

WAF는 세 가지 방법으로 설치할 수 있습니다. 대부분의 사용자에게는 Docker Compose를 권장합니다.

## 방법 1: Docker Compose (권장)

### 사전 요구사항

- Docker 24.0 이상
- Docker Compose v2

### 설치

```bash
git clone https://github.com/sylvode/waf
cd waf
docker compose up -d
```

이 명령어는 다음을 시작합니다:
- **PostgreSQL** — 설정 및 이벤트 저장
- **WAF** — WAF 엔진 + 관리 API
- 기본 규칙으로 사전 구성됨

서비스:
- WAF 프록시: `http://localhost:8080`
- 관리자 UI: `http://localhost:9527`

### Docker Compose 파일

```yaml
version: "3.9"
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: prx_waf
      POSTGRES_USER: prx_waf
      POSTGRES_PASSWORD: prx_waf
    volumes:
      - pgdata:/var/lib/postgresql/data

  waf:
    image: ghcr.io/sylvode/waf:latest
    depends_on: [postgres]
    ports:
      - "8080:8080"    # 프록시
      - "9527:9527"    # 관리자 API
    volumes:
      - ./configs:/app/configs
      - ./rules:/app/rules
    command: ["prx-waf", "-c", "configs/default.toml", "run"]

volumes:
  pgdata:
```

## 방법 2: Cargo

### 사전 요구사항

- Rust 1.95 이상
- PostgreSQL 14 이상 (실행 중)

### 설치

```bash
git clone https://github.com/sylvode/waf.git && cd waf && cargo build --release
```

### 설정

```bash
# 설정 파일 생성
mkdir -p configs
cat > configs/default.toml << 'EOF'
[proxy]
listen = "0.0.0.0:8080"

[api]
listen = "127.0.0.1:9527"

[storage]
database_url = "postgresql://prx_waf:prx_waf@127.0.0.1:5432/prx_waf"
EOF

# 데이터베이스 초기화
prx-waf -c configs/default.toml migrate
prx-waf -c configs/default.toml seed-admin

# 서버 시작
prx-waf -c configs/default.toml run
```

## 방법 3: 소스에서 빌드

```bash
git clone https://github.com/sylvode/waf
cd waf
cargo build --release
./target/release/prx-waf -c configs/default.toml migrate
./target/release/prx-waf -c configs/default.toml seed-admin
./target/release/prx-waf -c configs/default.toml run
```

## systemd 서비스로 설치

프로덕션 Linux 서버에서 systemd 유닛으로 실행:

```bash
sudo tee /etc/systemd/system/prx-waf.service << 'EOF'
[Unit]
Description=WAF Web Application Firewall
After=network.target postgresql.service

[Service]
Type=simple
ExecStart=/usr/local/bin/prx-waf -c /etc/waf/config.toml run
Restart=on-failure
RestartSec=5
User=waf

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable --now prx-waf
```

## 초기 자격 증명

설치 후 관리자 UI에 접근합니다:

- **URL**: `http://localhost:9527`
- **사용자명**: `admin`
- **비밀번호**: `admin`

::: warning
초기 로그인 후 즉시 기본 비밀번호를 변경하세요.
:::

## 다음 단계

- [빠른 시작](#quickstart) — 6단계로 첫 번째 앱 보호
- [설정 레퍼런스](/ko/waf/configuration/#reference) — 모든 설정 옵션

---

## 빠른 시작 {#quickstart}

이 가이드는 6단계로 WAF를 실행하고 웹 애플리케이션을 보호하는 방법을 안내합니다.

### 1단계: 클론 및 시작

```bash
git clone https://github.com/sylvode/waf
cd waf
docker compose up -d
```

서비스가 시작될 때까지 기다립니다:

```bash
docker compose ps
# 모든 서비스가 "Up" 상태로 표시되어야 합니다
```

### 2단계: 관리자 UI에 로그인

브라우저에서 `http://localhost:9527`을 엽니다.

기본 자격 증명으로 로그인:
- **사용자명**: `admin`
- **비밀번호**: `admin`

::: warning
로그인 후 즉시 비밀번호를 변경하세요.
:::

### 3단계: 업스트림 애플리케이션 설정

**Hosts** 탭으로 이동하여 보호할 애플리케이션을 추가합니다:

```json
{
  "host": "myapp.example.com",
  "upstream": "http://127.0.0.1:3000",
  "tls": false
}
```

또는 API를 사용합니다:

```bash
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "myapp.example.com",
    "upstream": "http://127.0.0.1:3000"
  }'
```

### 4단계: 규칙 확인

**Rules** 탭에서 활성 규칙을 확인합니다. 기본적으로 다음이 활성화됩니다:

- OWASP CRS 규칙 (SQLi, XSS, 경로 순회 등)
- 내장 봇 탐지
- 스캐너 탐지

```bash
# CLI에서 확인
prx-waf rules stats
```

### 5단계: WAF를 통해 트래픽 라우팅

DNS 또는 로드 밸런서를 WAF를 통해 트래픽을 라우팅하도록 업데이트합니다. 로컬 테스트의 경우:

```bash
# WAF 프록시를 통해 직접 테스트
curl -H "Host: myapp.example.com" http://localhost:8080/
```

WAF는 탐지된 위협을 차단하고 정상 요청을 `http://127.0.0.1:3000`으로 전달합니다.

### 6단계: WAF 테스트

간단한 SQLi 페이로드로 WAF를 테스트합니다:

```bash
# 이것은 차단되어야 합니다 (403 반환)
curl -H "Host: myapp.example.com" \
  "http://localhost:8080/?id=1'+OR+'1'='1"
```

관리자 UI의 **Security Events** 탭에서 차단 이벤트를 확인합니다.

### 다음 단계

- [규칙 엔진](/ko/waf/rules/) — 탐지 규칙 작동 방식 이해
- [사용자 정의 규칙](/ko/waf/rules/#custom-rules) — 애플리케이션별 규칙 작성
- [SSL/TLS](/ko/waf/gateway/#ssl-tls) — HTTPS 활성화
- [클러스터 모드](/ko/waf/cluster/) — 고가용성을 위한 여러 노드 배포
