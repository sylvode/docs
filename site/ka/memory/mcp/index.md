---
title: MCP ინტეგრაცია
description: "Memory MCP პროტოკოლის ინტეგრაცია: მხარდაჭერილი ინსტრუმენტები, resource-ები, template-ები და ტრანსპორტის რეჟიმები."
---
# MCP ინტეგრაცია

Memory ნეიტიური MCP (Model Context Protocol) სერვერის სახით შენდება. ის მეხსიერების ოპერაციებს MCP ინსტრუმენტებად, მმართველობის skill-ებს MCP resource-ებად და payload template-ებს სტანდარტიზებული მეხსიერების ინტერაქციებისთვის ხდის ხელმისაწვდომად.

## ტრანსპორტის რეჟიმები

### stdio

stdio ტრანსპორტი სტანდარტულ შეყვანა/გამოტანაზე ახდენს კომუნიკაციას, რაც მას MCP კლიენტებთან, მაგ. Claude Code-თან, Codex-თან და OpenClaw-თან პირდაპირი ინტეგრაციისთვის იდეალურს ხდის.

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

### HTTP

HTTP ტრანსპორტი უზრუნველყოფს ქსელზე ხელმისაწვდომ სერვერს დამატებითი ოპერაციული endpoint-ებით.

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

HTTP-მხოლოდ endpoint-ები:

| Endpoint | აღწერა |
|----------|--------|
| `GET /health` | ჯანმრთელობის შემოწმება |
| `GET /metrics` | Prometheus მეტრიკები |
| `GET /metrics/summary` | JSON მეტრიკების შეჯამება |
| `POST /mcp/session/renew` | Streaming სესიის განახლება |

## MCP კლიენტის კონფიგურაცია

დაამატეთ Memory MCP კლიენტის კონფიგურაციის ფაილში:

```json
{
  "mcpServers": {
    "prx_memory": {
      "command": "/path/to/prx-memoryd",
      "env": {
        "PRX_MEMORYD_TRANSPORT": "stdio",
        "PRX_MEMORY_BACKEND": "json",
        "PRX_MEMORY_DB": "/path/to/data/memory-db.json"
      }
    }
  }
}
```

::: tip
გამოიყენეთ აბსოლუტური გზები `command`-ისა და `PRX_MEMORY_DB`-ისთვის გზის resolution-ის პრობლემების თავიდან ასაცილებლად.
:::

## MCP ინსტრუმენტები

Memory ამ ინსტრუმენტებს ხდის ხელმისაწვდომად MCP `tools/call` ინტერფეისის მეშვეობით:

### ძირითადი მეხსიერების ოპერაციები

| ინსტრუმენტი | აღწერა |
|------------|--------|
| `memory_store` | ახალი მეხსიერების ჩანაწერის შენახვა ტექსტით, scope-ით, tag-ებითა და metadata-ით |
| `memory_recall` | მეხსიერებების გამოძახება შეკითხვის მიხედვით ლექსიკური, ვექტორული და rerank-ული ძიებით |
| `memory_update` | არსებული მეხსიერების ჩანაწერის განახლება |
| `memory_forget` | მეხსიერების ჩანაწერის წაშლა ID-ის მიხედვით |

### ბულქ ოპერაციები

| ინსტრუმენტი | აღწერა |
|------------|--------|
| `memory_export` | ყველა მეხსიერების ექსპორტი portable JSON ფორმატში |
| `memory_import` | მეხსიერებების იმპორტი ექსპორტიდან |
| `memory_migrate` | შენახვის backend-ებს შორის მიგრაცია |
| `memory_reembed` | ყველა მეხსიერების ახლად embedding-ი მიმდინარე მოდელით |
| `memory_compact` | შენახვის კომპაქტიზება და ოპტიმიზება |

### Evolution

| ინსტრუმენტი | აღწერა |
|------------|--------|
| `memory_evolve` | მეხსიერების evolution train/holdout მიღებით constraint gating-ით |

### Skill-ების აღმოჩენა

| ინსტრუმენტი | აღწერა |
|------------|--------|
| `memory_skill_manifest` | მმართველობის skill-ებისთვის skill manifest-ის დაბრუნება |

## MCP Resource-ები

Memory მმართველობის skill პაკეტებს MCP resource-ებად ხდის ხელმისაწვდომად:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/list", "params": {}}
```

კონკრეტული resource-ის წაკითხვა:

```json
{"jsonrpc": "2.0", "id": 2, "method": "resources/read", "params": {"uri": "prx://skills/governance"}}
```

## Resource Template-ები

Payload template-ები კლიენტებს ეხმარება სტანდარტიზებული მეხსიერების ოპერაციების შედგენაში:

```json
{"jsonrpc": "2.0", "id": 1, "method": "resources/templates/list", "params": {}}
```

Template-ის გამოყენება store payload-ის გენერაციისთვის:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "resources/read",
  "params": {
    "uri": "prx://templates/memory-store?text=Pitfall:+always+handle+errors&scope=global"
  }
}
```

## Streaming სესიები

HTTP ტრანსპორტი მხარს უჭერს Server-Sent Events (SSE)-ს streaming პასუხებისთვის. სესიებს კონფიგურირებადი TTL აქვთ:

```bash
PRX_MEMORY_STREAM_SESSION_TTL_MS=300000  # 5 minutes
```

სესიის განახლება ვადის გასვლამდე:

```bash
curl -X POST "http://127.0.0.1:8787/mcp/session/renew?session=SESSION_ID"
```

## სტანდარტიზაციის პროფილები

Memory მხარს უჭერს ორ სტანდარტიზაციის პროფილს, რომლებიც აკონტროლებს მეხსიერების ჩანაწერების tag-ებისა და ვალიდაციის ხდომილებებს:

| პროფილი | აღწერა |
|---------|--------|
| `zero-config` | მინიმალური შეზღუდვები, ნებისმიერ tag-სა და scope-ს იღებს (ნაგულისხმევი) |
| `governed` | მკაცრი tag-ების ნორმალიზება, ratio bounds-ი და ხარისხის შეზღუდვები |

```bash
PRX_MEMORY_STANDARD_PROFILE=governed
PRX_MEMORY_DEFAULT_PROJECT_TAG=my-project
PRX_MEMORY_DEFAULT_TOOL_TAG=mcp
PRX_MEMORY_DEFAULT_DOMAIN_TAG=backend
```

## შემდეგი ნაბიჯები

- [სწრაფი დაწყება](/ka/memory/getting-started/installation#quickstart) -- პირველი შენახვა და გამოძახება
- [კონფიგურაციის ცნობარი](/ka/memory/configuration/) -- ყველა გარემოს ცვლადი
- [პრობლემების მოგვარება](/ka/memory/troubleshooting/) -- გავრცელებული MCP პრობლემები

---

## Rust API ცნობარი {#api}

Memory ორგანიზებულია Rust workspace-ად შვიდი crate-ით. ყოველი crate გამოყენებადი API-ს მოიცავს, რომელიც დამოუკიდებლად ან ერთობლივად შეიძლება გამოყენებულ იქნეს.

### Crate-ების მიმოხილვა

#### prx-memory-core

ძირითადი დომენის primitive-ები შეფასებისთვის, evolution-ისა და მეხსიერების ჩანაწერის წარმოდგენისთვის.

```toml
[dependencies]
prx-memory-core = "0.1"
```

ძირითადი ტიპები:
- მეხსიერების ჩანაწერის სტრუქტურები ტექსტით, scope-ით, tag-ებით, მნიშვნელობითა და metadata-ით.
- შეფასების primitive-ები შესაბამისობის რანჟირებისთვის.
- Evolution ტიპები train/holdout მიღების ტესტირებისთვის.

#### prx-memory-embed

Embedding პროვაიდერის abstraction და adapter-ები.

```toml
[dependencies]
prx-memory-embed = "0.1"
```

უზრუნველყოფს async trait-ს, რომელსაც ყველა embedding პროვაიდერი ახორციელებს:

```rust
// Conceptual API (simplified)
#[async_trait]
pub trait EmbedProvider: Send + Sync {
    async fn embed(&self, texts: &[&str]) -> Result<Vec<Vec<f32>>, EmbedError>;
}
```

ჩაშენებული განხორციელებები:
- `OpenAiCompatibleProvider` -- ნებისმიერი OpenAI-თავსებადი embedding API
- `JinaProvider` -- Jina AI embedding-ები
- `GeminiProvider` -- Google Gemini embedding-ები

#### prx-memory-rerank

Rerank პროვაიდერის abstraction და adapter-ები.

```toml
[dependencies]
prx-memory-rerank = "0.1"
```

უზრუნველყოფს async trait-ს reranking-ისთვის:

```rust
// Conceptual API (simplified)
#[async_trait]
pub trait RerankProvider: Send + Sync {
    async fn rerank(
        &self,
        query: &str,
        documents: &[&str],
    ) -> Result<Vec<RerankResult>, RerankError>;
}
```

ჩაშენებული განხორციელებები:
- `JinaReranker`
- `CohereReranker`
- `PineconeReranker`

#### prx-memory-ai

ერთიანი პროვაიდერის abstraction, რომელიც embedding-ს და reranking-ს კომბინირებს.

```toml
[dependencies]
prx-memory-ai = "0.1"
```

ეს crate გარემოს ცვლადებიდან embedding-ისა და reranking პროვაიდერების კონფიგურაციის ერთ შესასვლელ წერტილს უზრუნველყოფს.

#### prx-memory-skill

ჩაშენებული მმართველობის skill payload-ები MCP resource განაწილებისთვის.

```toml
[dependencies]
prx-memory-skill = "0.1"
```

უზრუნველყოფს სტატიკური skill განმარტებებს და payload template-ებს, MCP resource პროტოკოლის მეშვეობით აღმოჩენადს.

#### prx-memory-storage

ლოკალური მდგრადი შენახვის ძრავა.

```toml
[dependencies]
prx-memory-storage = "0.1"

# With LanceDB support
[dependencies]
prx-memory-storage = { version = "0.1", features = ["lancedb-backend"] }
```

უზრუნველყოფს storage trait-ის განხორციელებებს:
- JSON ფაილ-ზე დაფუძნებული შენახვა
- SQLite ვექტორული სვეტებით
- LanceDB (სურვილისამებრ, ფუნქციის ნიშნის მიღმა)

#### prx-memory-mcp

MCP სერვერის ზედაპირი, რომელიც ყველა სხვა crate-ს გამოსაშვებ daemon-ში აერთიანებს.

```toml
[dependencies]
prx-memory-mcp = "0.1"
```

ეს crate ჩვეულებრივ ბიბლიოთეკური დამოკიდებულებად არ გამოიყენება -- ის `prx-memoryd` binary-ს უზრუნველყოფს.

### შეცდომების დამუშავება

ყველა crate იყენებს `thiserror`-ს ტიპ-ირებული შეცდომების enum-ებისთვის. შეცდომები `?` ოპერატორის გამოყენებით გადაეცემა და წარმოების კოდში panic-ებად არ კონვერტირდება.

```rust
// Example error pattern
use thiserror::Error;

#[derive(Error, Debug)]
pub enum EmbedError {
    #[error("API request failed: {0}")]
    Request(#[from] reqwest::Error),
    #[error("API key not configured")]
    MissingApiKey,
    #[error("Unexpected response: {0}")]
    Response(String),
}
```

### კონკურენტობა

- სინქრონული mutex-ები იყენებენ `parking_lot::Mutex`-ს (poisoning-ი არ არის).
- ასინქრონული mutex-ები იყენებენ `tokio::sync::Mutex`-ს.
- `std::sync::Mutex` წარმოების კოდში აკრძალულია.
- გაზიარებული უცვლელი მონაცემები იყენებს `Arc<str>`-ს ან `Arc<T>`-ს.

### დეპენდენციები

ყველა ქსელური მოთხოვნა იყენებს `reqwest`-ს `rustls-tls`-ით (OpenSSL დეპენდენცია არ არის). სერიალიზება `serde`-სა და `serde_json`-ს იყენებს.

### შემდეგი ნაბიჯები

- [Embedding მოდელები](/ka/memory/embedding/#embedding-models) -- პროვაიდერ-სპეციფიკური კონფიგურაცია
- [შენახვის backend-ები](/ka/memory/storage/) -- Storage trait-ის განხორციელებები
- [კონფიგურაციის ცნობარი](/ka/memory/configuration/) -- გარემოს ცვლადის ცნობარი
