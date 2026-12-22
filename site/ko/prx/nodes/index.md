---
title: 원격 노드
description: 여러 머신에 걸친 분산 에이전트 실행을 위한 PRX 원격 노드 시스템 개요입니다.
---
# 원격 노드

PRX는 원격 노드를 통한 분산 에이전트 실행을 지원합니다. 노드는 별도의 머신에서 실행되는 PRX 인스턴스로, 위임된 작업 실행을 위해 컨트롤러와 페어링할 수 있습니다.

## 개요

노드 시스템은 다음을 가능하게 합니다:

- **분산 실행** -- 원격 머신에서 에이전트 작업 실행
- **특수 환경** -- GPU 접근, 특정 도구 또는 네트워크 위치를 갖춘 노드
- **부하 분산** -- 여러 머신에 에이전트 워크로드 분산
- **헤드리스 운영** -- 로컬 사용자 인터페이스 없이 데몬으로 노드 실행

## 아키텍처

```
┌──────────────┐         ┌──────────────┐
│  Controller  │◄──────► │   Node A     │
│  (primary)   │         │  (GPU host)  │
│              │         └──────────────┘
│              │         ┌──────────────┐
│              │◄──────► │   Node B     │
│              │         │  (staging)   │
└──────────────┘         └──────────────┘
```

## 설정

```toml
[node]
mode = "controller"  # "controller" | "node"
node_id = "gpu-host-01"
advertise_address = "192.168.1.100:3121"

[node.discovery]
method = "static"  # "static" | "mdns"
peers = ["192.168.1.101:3121"]
```

## 관련 페이지

- [노드 페어링](#pairing)
- [통신 프로토콜](#protocol)
- [보안 페어링](/ko/prx/security/policy-engine#pairing)

---

## 노드 페어링 {#pairing}

노드가 컨트롤러로부터 작업을 수신하려면 먼저 페어링되어야 합니다. 페어링은 암호화 신원 확인을 통해 상호 신뢰를 확립합니다.

### 페어링 프로세스

1. 노드를 페어링 모드로 시작합니다: `prx node pair`
2. 노드가 페어링 코드 (6자리 PIN)를 표시합니다
3. 컨트롤러에서 페어링을 시작합니다: `prx pair add --address <node-ip>:3121`
4. 프롬프트가 나타나면 페어링 코드를 입력합니다
5. 양쪽이 Ed25519 공개키를 교환하고 검증합니다

### 설정

```toml
[node.pairing]
auto_accept = false
pairing_timeout_secs = 120
max_paired_controllers = 3
```

### 노드 관리

```bash
# 컨트롤러에서
prx node list              # 페어링된 노드 목록
prx node status <node-id>  # 노드 상태 확인
prx node unpair <node-id>  # 노드 페어링 해제

# 노드에서
prx node pair              # 페어링 모드 진입
prx node info              # 노드 신원 정보 표시
```

### 관련 페이지

- [노드 개요](/ko/prx/nodes/)
- [통신 프로토콜](#protocol)
- [디바이스 페어링](/ko/prx/security/policy-engine#pairing)

---

## 노드 통신 프로토콜 {#protocol}

PRX 노드는 TCP를 통한 암호화된 인증 프로토콜로 통신합니다. 이 페이지에서는 와이어 포맷과 메시지 유형을 설명합니다.

### 전송

- **프로토콜**: 페어링된 키를 통한 상호 인증이 적용된 TLS 1.3 기반 TCP
- **직렬화**: 길이 접두사가 붙은 MessagePack 프레임
- **압축**: 선택적 LZ4 프레임 압축

### 메시지 유형

| 유형 | 방향 | 설명 |
|------|------|------|
| `TaskRequest` | 컨트롤러 -> 노드 | 노드에 작업 할당 |
| `TaskResult` | 노드 -> 컨트롤러 | 작업 실행 결과 반환 |
| `StatusQuery` | 컨트롤러 -> 노드 | 노드 상태 요청 |
| `StatusReport` | 노드 -> 컨트롤러 | 노드 상태 및 용량 보고 |
| `Heartbeat` | 양방향 | 킵얼라이브 및 지연 시간 측정 |
| `Cancel` | 컨트롤러 -> 노드 | 실행 중인 작업 취소 |

### 설정

```toml
[node.protocol]
tls_version = "1.3"
compression = "lz4"  # "lz4" | "none"
max_frame_size_kb = 4096
heartbeat_interval_secs = 15
connection_timeout_secs = 10
```

### 연결 생명주기

1. **연결** -- TCP 연결 수립
2. **TLS 핸드셰이크** -- 페어링된 키를 통한 상호 인증
3. **프로토콜 협상** -- 버전 및 압축 방식 합의
4. **활성** -- 메시지 교환
5. **정상 종료** -- 연결 해제 메시지 전송 후 종료

### 관련 페이지

- [노드 개요](/ko/prx/nodes/)
- [노드 페어링](#pairing)
