---
title: 설치
description: "Cargo를 사용하여 소스에서 Memory 설치 또는 stdio 및 HTTP 전송을 위한 데몬 바이너리 빌드."
---
# 설치

Memory는 Rust 워크스페이스로 배포됩니다. 주요 아티팩트는 `prx-memory-mcp` 크레이트의 `prx-memoryd` 데몬 바이너리입니다.

::: tip 권장
소스에서 빌드하면 최신 기능을 사용할 수 있으며 LanceDB와 같은 선택적 백엔드를 활성화할 수 있습니다.
:::

## 사전 요구사항

| 요구사항 | 최소 | 참고 |
|---------|------|------|
| Rust | stable 툴체인 | [rustup](https://rustup.rs/)으로 설치 |
| 운영 체제 | Linux, macOS, Windows (WSL2) | Rust가 지원하는 모든 플랫폼 |
| Git | 2.30+ | 저장소 복제용 |
| 디스크 공간 | 100 MB | 바이너리 + 의존성 |
| RAM | 256 MB | 대용량 메모리 데이터베이스에는 더 많이 권장 |

## 방법 1: 소스에서 빌드 (권장)

저장소를 복제하고 릴리스 모드로 빌드합니다:

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build --release -p prx-memory-mcp --bin prx-memoryd
```

바이너리는 `target/release/prx-memoryd`에 위치합니다. PATH에 복사합니다:

```bash
sudo cp target/release/prx-memoryd /usr/local/bin/prx-memoryd
```

### 빌드 옵션

| 기능 플래그 | 기본값 | 설명 |
|-----------|--------|------|
| `lancedb-backend` | 비활성화 | LanceDB 벡터 스토리지 백엔드 |

LanceDB 지원으로 빌드:

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

::: warning 빌드 의존성
Debian/Ubuntu에서는 다음이 필요할 수 있습니다:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
macOS에서는 Xcode Command Line Tools가 필요합니다:
```bash
xcode-select --install
```
:::

## 방법 2: Cargo Install

Rust가 설치되어 있으면 직접 설치할 수 있습니다:

```bash
cargo install --git https://github.com/sylvode/memory.git prx-memory-mcp --bin prx-memoryd
```

소스에서 컴파일하고 `prx-memoryd` 바이너리를 `~/.cargo/bin/`에 배치합니다.

## 방법 3: 라이브러리로 사용

Memory 크레이트를 자체 Rust 프로젝트의 의존성으로 사용하려면 `Cargo.toml`에 추가합니다:

```toml
[dependencies]
prx-memory-core = "0.1"
prx-memory-embed = "0.1"
prx-memory-rerank = "0.1"
prx-memory-storage = "0.1"
```

## 설치 확인

빌드 후 바이너리가 실행되는지 확인합니다:

```bash
prx-memoryd --help
```

기본 stdio 세션 테스트:

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

HTTP 세션 테스트:

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

헬스 엔드포인트 확인:

```bash
curl -sS http://127.0.0.1:8787/health
```

## 개발 설정

개발 및 테스트를 위해 표준 Rust 워크플로우를 사용합니다:

```bash
# Format
cargo fmt --all

# Lint
cargo clippy --all-targets --all-features -- -D warnings

# Test
cargo test --all-targets --all-features

# Check (fast feedback)
cargo check --all-targets --all-features
```

## 제거

```bash
# Remove the binary
sudo rm /usr/local/bin/prx-memoryd
# Or if installed via Cargo
cargo uninstall prx-memory-mcp

# Remove data files
rm -rf ./data/memory-db.json
```

## 다음 단계

- [빠른 시작](#quickstart) -- 5분 만에 Memory 실행
- [설정](/ko/memory/configuration/) -- 모든 환경 변수 및 프로파일
- [MCP 통합](/ko/memory/mcp/) -- MCP 클라이언트 연결

---

## 빠른 시작 {#quickstart}

이 가이드는 Memory 빌드, 데몬 실행, 첫 번째 저장 및 회상 작업 수행 과정을 안내합니다.

### 1. 데몬 빌드

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build -p prx-memory-mcp --bin prx-memoryd
```

### 2. 서버 시작

#### 옵션 A: stdio 전송

MCP 클라이언트 직접 통합용:

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

#### 옵션 B: HTTP 전송

헬스 체크 및 메트릭이 있는 네트워크 접근용:

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

서버가 실행 중인지 확인합니다:

```bash
curl -sS http://127.0.0.1:8787/health
```

### 3. MCP 클라이언트 설정

MCP 클라이언트 설정 파일에 Memory를 추가합니다. 예를 들어 Claude Code 또는 Codex에서:

```json
{
  "mcpServers": {
    "prx_memory": {
      "command": "/path/to/memory/target/release/prx-memoryd",
      "env": {
        "PRX_MEMORYD_TRANSPORT": "stdio",
        "PRX_MEMORY_BACKEND": "json",
        "PRX_MEMORY_DB": "/path/to/memory/data/memory-db.json"
      }
    }
  }
}
```

::: tip
`/path/to/memory`를 저장소를 복제한 실제 경로로 교체하세요.
:::

### 4. 메모리 저장

MCP 클라이언트를 통하거나 JSON-RPC로 직접 `memory_store` 도구 호출을 전송합니다:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "memory_store",
    "arguments": {
      "text": "Always use parameterized queries for SQL to prevent injection attacks",
      "scope": "global",
      "tags": ["security", "sql", "best-practice"]
    }
  }
}
```

### 5. 메모리 회상

`memory_recall`을 사용하여 관련 메모리를 검색합니다:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/call",
  "params": {
    "name": "memory_recall",
    "arguments": {
      "query": "SQL security best practices",
      "scope": "global",
      "limit": 5
    }
  }
}
```

시스템은 어휘 매칭, 중요도 점수, 최신성의 조합을 사용하여 관련성 순으로 메모리를 반환합니다.

### 6. 시맨틱 검색 활성화 (선택적)

벡터 기반 시맨틱 회상을 위해 임베딩 프로바이더를 설정합니다:

```bash
PRX_EMBED_PROVIDER=jina \
PRX_EMBED_API_KEY=your_jina_api_key \
PRX_EMBED_MODEL=jina-embeddings-v3 \
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

임베딩이 활성화되면 회상 쿼리에서 어휘 매칭 외에 벡터 유사도를 사용하여 자연어 쿼리의 검색 품질이 크게 향상됩니다.

### 7. 리랭킹 활성화 (선택적)

검색 정밀도를 더욱 향상시키기 위해 리랭커를 추가합니다:

```bash
PRX_EMBED_PROVIDER=jina \
PRX_EMBED_API_KEY=your_embed_key \
PRX_EMBED_MODEL=jina-embeddings-v3 \
PRX_RERANK_PROVIDER=cohere \
PRX_RERANK_API_KEY=your_cohere_key \
PRX_RERANK_MODEL=rerank-v3.5 \
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

### 사용 가능한 MCP 도구

| 도구 | 설명 |
|------|------|
| `memory_store` | 새 메모리 항목 저장 |
| `memory_recall` | 쿼리로 메모리 회상 |
| `memory_update` | 기존 메모리 업데이트 |
| `memory_forget` | 메모리 항목 삭제 |
| `memory_export` | 모든 메모리 내보내기 |
| `memory_import` | 내보내기에서 메모리 가져오기 |
| `memory_migrate` | 스토리지 형식 마이그레이션 |
| `memory_reembed` | 새 모델로 메모리 재임베딩 |
| `memory_compact` | 스토리지 압축 및 최적화 |
| `memory_evolve` | 홀드아웃 검증으로 메모리 진화 |
| `memory_skill_manifest` | 사용 가능한 스킬 검색 |

### 다음 단계

- [임베딩 엔진](/ko/memory/embedding/) -- 임베딩 프로바이더 및 배치 처리 탐색
- [리랭킹](/ko/memory/embedding/#reranking) -- 2단계 리랭킹 설정
- [스토리지 백엔드](/ko/memory/storage/) -- JSON과 SQLite 스토리지 선택
- [설정 레퍼런스](/ko/memory/configuration/) -- 모든 환경 변수
