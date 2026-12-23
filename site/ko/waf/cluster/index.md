---
title: 클러스터 모드
description: "노드 역할, mTLS가 포함된 QUIC 통신, 리더 선출, 상태 모니터링을 포함한 WAF 클러스터 아키텍처 개요."
---
# 클러스터 모드

WAF는 QUIC 기반 노드 간 통신과 mTLS를 사용하는 내장 클러스터링을 지원합니다. 클러스터 모드를 사용하면 여러 노드에서 규칙 설정, 결정, 보안 이벤트를 공유할 수 있습니다.

## 클러스터 아키텍처

```
+------------------+      QUIC/mTLS      +------------------+
|   메인 노드      |<------------------->|   워커 노드 1    |
|  (리더 선출)     |                     |                  |
|                  |<------------------->|   워커 노드 2    |
+------------------+      QUIC/mTLS      +------------------+
         |
    [PostgreSQL]
```

### 노드 역할

| 역할 | 설명 |
|------|------|
| **메인** | 리더 선출에 참여, PostgreSQL 접근, API 서비스 제공 |
| **워커** | 메인 노드에 연결, 규칙 및 결정 동기화, 트래픽 처리 |

## QUIC 기반 통신

노드 간 통신은 다음을 사용합니다:
- **전송 프로토콜**: QUIC (UDP) — 낮은 지연 시간, 내장 암호화
- **인증**: 상호 TLS (mTLS) — 모든 노드는 동일한 CA로 서명된 인증서 필요
- **기본 포트**: UDP 16851

## 리더 선출

리더 선출은 Raft 합의를 통해 처리됩니다:

- **리더**: 규칙 업데이트, 결정 배포, 관리 API 요청 조율
- **팔로워**: 리더의 상태 복제, 트래픽 처리
- **선거**: 현재 리더가 실패하면 자동으로 새 리더 선출

## 상태 모니터링

```bash
# 클러스터 상태 확인
curl -H "Authorization: Bearer $TOKEN" http://localhost:9527/api/cluster/status
```

응답 예시:

```json
{
  "role": "leader",
  "peers": [
    {"id": "node-b", "addr": "10.0.0.2:16851", "status": "connected"},
    {"id": "node-c", "addr": "10.0.0.3:16851", "status": "connected"}
  ],
  "rules_version": 42,
  "last_sync": "2026-03-20T14:30:00Z"
}
```

## 클러스터 설정

### 메인 노드

```toml
[cluster]
enabled = true
node_id = "node-a"
listen = "0.0.0.0:16851"
cert_pem = "cluster/node-a.pem"
key_pem  = "cluster/node-a-key.pem"
ca_pem   = "cluster/ca.pem"
```

### 워커 노드

```toml
[cluster]
enabled = true
node_id = "node-b"
listen = "0.0.0.0:16851"
seeds = ["node-a:16851"]    # 메인 노드에 연결
cert_pem = "cluster/node-b.pem"
key_pem  = "cluster/node-b-key.pem"
ca_pem   = "cluster/ca.pem"
```

## 동기화된 상태

클러스터 노드 간에 동기화되는 데이터:

- **규칙 설정** — 규칙 활성화/비활성화 상태
- **CrowdSec 결정** — 차단/캡차 결정
- **IP 규칙** — 동적으로 추가된 허용/차단 목록
- **속도 제한 카운터** — 분산 속도 제한
- **보안 이벤트** — 이벤트 집계 (분석용)

## 다음 단계

- [클러스터 배포](#deployment) — 단계별 클러스터 설정 가이드
- [설정 레퍼런스](/ko/waf/configuration/#reference) — 클러스터 설정 옵션
- [문제 해결](/ko/waf/troubleshooting/) — 클러스터 연결 문제 해결

---

## 클러스터 배포 {#deployment}

이 가이드는 5단계로 3노드 WAF 클러스터를 설정하는 방법을 안내합니다.

### 전제 조건

- 3개 서버 (예: `node-a`, `node-b`, `node-c`)
- UDP 포트 16851이 모든 노드 간에 열려 있음
- PostgreSQL이 메인 노드에서 실행 중

### 1단계: mTLS 인증서 생성

모든 노드는 동일한 CA로 서명된 인증서를 사용해야 합니다:

```bash
# 클러스터 CA 생성
openssl genrsa -out cluster-ca.key 4096
openssl req -x509 -new -nodes -key cluster-ca.key \
  -sha256 -days 3650 -out cluster-ca.pem \
  -subj "/CN=WAF Cluster CA"

# 각 노드에 대한 인증서 생성
for NODE in node-a node-b node-c; do
  openssl genrsa -out ${NODE}.key 4096
  openssl req -new -key ${NODE}.key \
    -out ${NODE}.csr \
    -subj "/CN=${NODE}"
  openssl x509 -req -in ${NODE}.csr \
    -CA cluster-ca.pem -CAkey cluster-ca.key \
    -CAcreateserial -out ${NODE}.pem \
    -days 365 -sha256
done
```

### 2단계: 인증서 배포

각 노드에 CA 인증서와 해당 노드의 인증서/키를 복사합니다:

```bash
# node-a로
scp cluster-ca.pem node-a.pem node-a.key node-a:/etc/waf/cluster/

# node-b로
scp cluster-ca.pem node-b.pem node-b.key node-b:/etc/waf/cluster/

# node-c로
scp cluster-ca.pem node-c.pem node-c.key node-c:/etc/waf/cluster/
```

### 3단계: 메인 노드 설정 (node-a)

```toml
[proxy]
listen = "0.0.0.0:8080"

[api]
listen = "127.0.0.1:9527"

[storage]
database_url = "postgresql://prx_waf:prx_waf@127.0.0.1:5432/prx_waf"

[cluster]
enabled = true
node_id = "node-a"
listen = "0.0.0.0:16851"
cert_pem = "/etc/waf/cluster/node-a.pem"
key_pem  = "/etc/waf/cluster/node-a.key"
ca_pem   = "/etc/waf/cluster/cluster-ca.pem"
```

### 4단계: 워커 노드 설정 (node-b, node-c)

node-b의 예 (node-c도 동일, `node_id`만 변경):

```toml
[proxy]
listen = "0.0.0.0:8080"

[cluster]
enabled = true
node_id = "node-b"
listen = "0.0.0.0:16851"
seeds = ["node-a:16851"]    # 메인 노드 주소
cert_pem = "/etc/waf/cluster/node-b.pem"
key_pem  = "/etc/waf/cluster/node-b.key"
ca_pem   = "/etc/waf/cluster/cluster-ca.pem"
```

::: tip
워커 노드는 자체 PostgreSQL 데이터베이스가 필요 없습니다. 메인 노드에서 상태를 동기화합니다.
:::

### 5단계: 클러스터 시작

```bash
# 메인 노드 먼저 시작
# node-a에서:
prx-waf -c /etc/waf/config.toml migrate
prx-waf -c /etc/waf/config.toml seed-admin
prx-waf -c /etc/waf/config.toml run

# 그 다음 워커 노드 시작
# node-b에서:
prx-waf -c /etc/waf/config.toml run

# node-c에서:
prx-waf -c /etc/waf/config.toml run
```

### 클러스터 상태 검증

```bash
# 클러스터 상태 확인
curl -H "Authorization: Bearer $TOKEN" \
  http://node-a:9527/api/cluster/status
```

모든 노드가 `"status": "connected"`로 표시되어야 합니다.

### 로드 밸런서 설정

3개의 WAF 노드 앞에 로드 밸런서를 배치합니다:

```nginx
upstream prx_waf {
    server node-a:8080;
    server node-b:8080;
    server node-c:8080;
}

server {
    listen 80;
    location / {
        proxy_pass http://prx_waf;
    }
}
```

### 다음 단계

- [클러스터 개요](/ko/waf/cluster/) — 아키텍처 및 리더 선출
- [문제 해결](/ko/waf/troubleshooting/) — 클러스터 연결 문제 해결
- [설정 레퍼런스](/ko/waf/configuration/#reference) — 클러스터 설정 옵션
