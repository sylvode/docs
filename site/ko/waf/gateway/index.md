---
title: Pingora 게이트웨이
description: "HTTP/1.1, HTTP/2, HTTP/3(QUIC), 로드 밸런싱, 응답 캐싱, 리버스 터널을 포함한 WAF Pingora 기반 게이트웨이 개요."
---
# Pingora 게이트웨이

WAF는 클라우드플레어의 프로덕션 트래픽을 처리하는 전투 검증된 Rust HTTP 프레임워크인 [Pingora](https://github.com/cloudflare/pingora)를 기반으로 구축되었습니다.

## 프로토콜 지원

| 프로토콜 | 지원 여부 | 비고 |
|---------|---------|------|
| HTTP/1.1 | 예 | 기본값 |
| HTTP/2 | 예 | TLS를 통한 자동 협상 |
| HTTP/3 (QUIC) | 예 | 명시적 설정 필요 |
| WebSocket | 예 | HTTP/1.1을 통한 투명한 프록시 |

## 리버스 프록시

게이트웨이는 들어오는 요청을 WAF 파이프라인을 통해 필터링한 후 업스트림 서버로 전달합니다:

```
클라이언트 → [WAF + 탐지] → 업스트림 (백엔드 서버)
```

### 기본 호스트 설정

```toml
[proxy]
listen = "0.0.0.0:8080"

[[hosts]]
host = "app.example.com"
upstream = "http://127.0.0.1:3000"

[[hosts]]
host = "api.example.com"
upstream = "http://127.0.0.1:4000"
```

## 로드 밸런싱

여러 업스트림 서버 간의 로드 밸런싱:

```toml
[[hosts]]
host = "app.example.com"
upstream = ["http://10.0.0.1:3000", "http://10.0.0.2:3000", "http://10.0.0.3:3000"]
load_balance = "round_robin"    # round_robin, least_conn, ip_hash
health_check_path = "/health"
health_check_interval_secs = 10
```

지원되는 로드 밸런싱 알고리즘:

| 알고리즘 | 설명 |
|---------|------|
| `round_robin` | 순환 방식으로 요청 분산 (기본값) |
| `least_conn` | 활성 연결이 가장 적은 서버로 전송 |
| `ip_hash` | 동일한 클라이언트 IP는 항상 동일 서버로 |

## 응답 캐싱

자주 요청되는 콘텐츠에 대한 메모리 내 캐싱:

```toml
[cache]
enabled = true
max_size_mb = 256
default_ttl_secs = 300    # 5분

[[hosts]]
host = "app.example.com"
upstream = "http://127.0.0.1:3000"
cache_responses = true
cache_ttl_secs = 600    # 10분
```

캐시 가능한 응답:
- GET 및 HEAD 요청
- 2xx 상태 코드
- `Cache-Control: no-store`가 없는 응답

## 요청 헤더

업스트림으로 전달하기 전에 요청 헤더 추가, 수정, 제거:

```toml
[[hosts]]
host = "app.example.com"
upstream = "http://127.0.0.1:3000"

[hosts.request_headers]
add = { "X-Forwarded-For" = "$client_ip", "X-Real-IP" = "$client_ip" }
set = { "Host" = "internal.backend.local" }
remove = ["X-Powered-By", "Server"]
```

## 리버스 터널

WAF를 공용 진입점으로, 개인 백엔드를 NAT 뒤에 배치합니다:

```toml
[[hosts]]
host = "app.example.com"
tunnel = true
tunnel_endpoint = "wss://backend-agent.internal:8443"
```

## 타임아웃 설정

```toml
[proxy]
connect_timeout_ms = 5000      # 업스트림 연결 타임아웃
read_timeout_ms = 30000        # 응답 읽기 타임아웃
write_timeout_ms = 30000       # 요청 쓰기 타임아웃
idle_timeout_ms = 60000        # 유휴 연결 타임아웃
```

## 다음 단계

- [리버스 프록시 설정](#reverse-proxy) — 호스트 설정, 요청 헤더, IP 규칙
- [SSL/TLS](#ssl-tls) — HTTPS 및 HTTP/3 활성화
- [설정 레퍼런스](/ko/waf/configuration/#reference) — 모든 게이트웨이 설정

---

## 리버스 프록시 설정 {#reverse-proxy}

이 페이지는 WAF 리버스 프록시를 설정하여 웹 애플리케이션을 보호하는 방법을 설명합니다.

### 기본 호스트 설정

각 보호된 애플리케이션은 TOML 설정에서 `[[hosts]]` 블록으로 정의됩니다:

```toml
[[hosts]]
host = "app.example.com"          # 들어오는 Host 헤더
upstream = "http://127.0.0.1:3000"  # 백엔드 서버
```

여러 호스트:

```toml
[[hosts]]
host = "app.example.com"
upstream = "http://127.0.0.1:3000"

[[hosts]]
host = "api.example.com"
upstream = "http://127.0.0.1:4000"

[[hosts]]
host = "admin.example.com"
upstream = "http://127.0.0.1:5000"
```

### 로드 밸런싱

단일 호스트에 여러 업스트림 서버:

```toml
[[hosts]]
host = "app.example.com"
upstream = [
  "http://10.0.0.1:3000",
  "http://10.0.0.2:3000",
  "http://10.0.0.3:3000"
]
load_balance = "round_robin"      # round_robin | least_conn | ip_hash
health_check_path = "/health"
health_check_interval_secs = 10
```

### 요청 헤더 조작

업스트림으로 전달하기 전에 헤더 수정:

```toml
[[hosts]]
host = "app.example.com"
upstream = "http://127.0.0.1:3000"

[hosts.request_headers]
# 헤더 추가 (존재하지 않으면)
add = {
  "X-Forwarded-For" = "$client_ip",
  "X-Real-IP" = "$client_ip",
  "X-Forwarded-Proto" = "$scheme",
  "X-Request-ID" = "$request_id"
}

# 헤더 설정 (항상 덮어씀)
set = {
  "Host" = "internal.backend.local"
}

# 업스트림으로 전달하기 전에 헤더 제거
remove = ["X-Powered-By", "Server", "X-ASP-Net-Version"]
```

사용 가능한 변수:
- `$client_ip` — 클라이언트 IP 주소
- `$scheme` — `http` 또는 `https`
- `$host` — 원래 Host 헤더
- `$request_id` — 고유 요청 ID (UUID v4)

### IP 허용/차단 목록

#### 정적 IP 규칙

```toml
[[hosts]]
host = "app.example.com"
upstream = "http://127.0.0.1:3000"

# 내부 IP 허용 (WAF 검사 건너뜀)
allow_ips = ["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"]

# 알려진 악성 IP 차단
block_ips = ["1.2.3.4", "5.6.7.0/24"]
```

#### API를 통한 동적 IP 규칙

```bash
# IP 허용 추가
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "203.0.113.0/24", "action": "allow", "note": "Office network"}'

# IP 차단 추가
curl -X POST http://localhost:9527/api/rules/ip \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"ip": "1.2.3.4", "action": "block", "note": "Known attacker"}'

# 모든 IP 규칙 나열
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/rules/ip
```

### 응답 헤더

업스트림에서 클라이언트로 보내기 전에 응답 헤더 수정:

```toml
[[hosts]]
host = "app.example.com"
upstream = "http://127.0.0.1:3000"

[hosts.response_headers]
add = {
  "Strict-Transport-Security" = "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options" = "nosniff",
  "X-Frame-Options" = "SAMEORIGIN"
}
remove = ["X-Powered-By", "Server"]
```

### 경로별 규칙

특정 경로 패턴에 다른 설정 적용:

```toml
[[hosts]]
host = "app.example.com"
upstream = "http://127.0.0.1:3000"

[[hosts.paths]]
pattern = "/api/*"
rate_limit = { requests_per_minute = 100, burst = 20 }

[[hosts.paths]]
pattern = "/admin/*"
allow_ips = ["10.0.0.0/8"]    # 관리자 경로는 내부 전용
```

### 타임아웃 및 재시도

```toml
[[hosts]]
host = "app.example.com"
upstream = "http://127.0.0.1:3000"
connect_timeout_ms = 5000
read_timeout_ms = 30000
retry_on_failure = true
max_retries = 3
```

### 다음 단계

- [SSL/TLS](#ssl-tls) — HTTPS 및 HTTP/3 활성화
- [게이트웨이 개요](/ko/waf/gateway/) — 로드 밸런싱 및 캐싱
- [사용자 정의 규칙](/ko/waf/rules/#custom-rules) — 경로별 WAF 규칙 추가

---

## SSL/TLS 및 HTTP/3 {#ssl-tls}

WAF는 Let's Encrypt를 통한 자동 TLS 인증서와 수동 인증서 설정을 모두 지원합니다.

### Let's Encrypt (ACME) 자동 인증서

```toml
[http3]
enabled = true
listen = "0.0.0.0:443"

[http3.acme]
enabled = true
email = "admin@example.com"
domains = ["app.example.com", "api.example.com"]
cache_dir = "/etc/waf/acme-cache"
```

#### 사전 요구사항

- 포트 80이 인터넷에서 접근 가능해야 합니다 (HTTP-01 챌린지용)
- 도메인이 서버의 공개 IP를 가리켜야 합니다

#### Let's Encrypt와 함께 HTTPS 활성화

```bash
# 1. ACME 설정으로 서버 시작
prx-waf -c configs/default.toml run

# 인증서는 시작 시 자동으로 요청됨
# 갱신은 자동으로 처리됨 (만료 30일 전)
```

### 수동 인증서

기존 인증서 또는 자체 서명 인증서를 사용합니다:

```toml
[http3]
enabled = true
listen = "0.0.0.0:443"
cert_pem = "/etc/waf/tls/cert.pem"
key_pem  = "/etc/waf/tls/key.pem"
```

#### 자체 서명 인증서 생성 (개발용)

```bash
openssl req -x509 -newkey rsa:4096 \
  -keyout /etc/waf/tls/key.pem \
  -out /etc/waf/tls/cert.pem \
  -days 365 -nodes \
  -subj "/CN=localhost"
```

### HTTP/3 (QUIC)

HTTP/3는 TLS가 활성화될 때 자동으로 제공됩니다:

```toml
[http3]
enabled = true
listen = "0.0.0.0:443"
quic_listen = "0.0.0.0:443"    # QUIC은 UDP 사용
```

::: tip
HTTP/3는 QUIC/UDP를 사용합니다. 방화벽에서 UDP 포트 443을 허용해야 합니다.
:::

### HTTP에서 HTTPS로 리디렉션

모든 HTTP 트래픽을 HTTPS로 자동 리디렉션합니다:

```toml
[proxy]
listen = "0.0.0.0:8080"
redirect_http_to_https = true    # 8080에서 443으로 리디렉션
```

### Docker를 사용한 HTTPS

Docker Compose를 사용할 때 인증서를 마운트합니다:

```yaml
services:
  waf:
    image: ghcr.io/sylvode/waf:latest
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./configs:/app/configs
      - ./tls:/etc/waf/tls    # 인증서 마운트
      - acme-cache:/etc/waf/acme-cache

volumes:
  acme-cache:
```

### 인증서 관리

관리자 UI에서 인증서 상태를 확인합니다:

- **관리자 UI** → **SSL 인증서** → 만료 날짜 및 자동 갱신 상태 확인

또는 인증서를 수동으로 검증합니다:

```bash
openssl x509 -in /etc/waf/tls/cert.pem -text -noout | grep -A2 "Validity"
openssl x509 -in /etc/waf/tls/cert.pem -text -noout | grep "Subject Alternative Name" -A1
```

### TLS 버전 및 암호

```toml
[http3]
tls_min_version = "1.2"    # 1.2 또는 1.3
tls_ciphers = [
  "TLS_AES_128_GCM_SHA256",
  "TLS_AES_256_GCM_SHA384",
  "TLS_CHACHA20_POLY1305_SHA256"
]
```

### 다음 단계

- [리버스 프록시 설정](#reverse-proxy) — 호스트 및 업스트림 설정
- [설정 레퍼런스](/ko/waf/configuration/#reference) — 모든 TLS 설정
- [문제 해결](/ko/waf/troubleshooting/) — SSL 인증서 문제 해결
