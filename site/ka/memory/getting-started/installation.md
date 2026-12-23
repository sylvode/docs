---
title: ინსტალაცია
description: Memory-ის ინსტალაცია source-დან Cargo-ს გამოყენებით ან daemon binary-ს build-ი stdio და HTTP ტრანსპორტებისთვის.
---
# ინსტალაცია

Memory Rust workspace-ად გამოდის. ძირითადი artifact-ია `prx-memoryd` daemon binary `prx-memory-mcp` crate-დან.

::: tip სასურველია
Source-დან build-ი გაძლევთ უახლეს ფუნქციებს და საშუალებას გაძლევთ ჩართოთ სურვილისამებრ backend-ები, მაგ. LanceDB.
:::

## წინაპირობები

| მოთხოვნა | მინიმუმი | შენიშვნა |
|----------|---------|----------|
| Rust | stable toolchain | დააინსტალირეთ [rustup](https://rustup.rs/)-ის მეშვეობით |
| ოპერაციული სისტემა | Linux, macOS, Windows (WSL2) | Rust-ის მხარდაჭერილი ნებისმიერი პლატფორმა |
| Git | 2.30+ | საცავის clone-ისთვის |
| დისკის სივრცე | 100 MB | Binary + დეპენდენციები |
| RAM | 256 MB | დიდი მეხსიერების ბაზებისთვის მეტია სასურველი |

## მეთოდი 1: Source-დან Build (სასურველია)

საცავის clone-ი და release რეჟიმში build:

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build --release -p prx-memory-mcp --bin prx-memoryd
```

Binary მდებარეობს `target/release/prx-memoryd`-ში. გადაიტანეთ PATH-ში:

```bash
sudo cp target/release/prx-memoryd /usr/local/bin/prx-memoryd
```

### Build-ის პარამეტრები

| ფუნქციის ნიშანი | ნაგულისხმევი | აღწერა |
|----------------|--------------|--------|
| `lancedb-backend` | გამორთული | LanceDB ვექტორული შენახვის backend |

LanceDB მხარდაჭერით build-ი:

```bash
cargo build --release -p prx-memory-mcp --bin prx-memoryd --features lancedb-backend
```

::: warning Build-ის დეპენდენციები
Debian/Ubuntu-ზე შეიძლება დაგჭირდეთ:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
macOS-ზე Xcode Command Line Tools სჭირდება:
```bash
xcode-select --install
```
:::

## მეთოდი 2: Cargo Install

Rust-ის ინსტალაციის შემთხვევაში პირდაპირ დაინსტალირება შეგიძლიათ:

```bash
cargo install --git https://github.com/sylvode/memory.git prx-memory-mcp --bin prx-memoryd
```

ეს source-დან compile-ს აკეთებს და `prx-memoryd` binary-ს `~/.cargo/bin/`-ში ათავსებს.

## მეთოდი 3: ბიბლიოთეკად გამოყენება

Memory crate-ების საკუთარ Rust პროექტში დამოკიდებულებებად გამოყენებისთვის, დაამატეთ `Cargo.toml`-ში:

```toml
[dependencies]
prx-memory-core = "0.1"
prx-memory-embed = "0.1"
prx-memory-rerank = "0.1"
prx-memory-storage = "0.1"
```

## ინსტალაციის გადამოწმება

Build-ის შემდეგ გადაამოწმეთ binary-ი გაიშვება:

```bash
prx-memoryd --help
```

ბაზისური stdio სესიის ტესტი:

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

HTTP სესიის ტესტი:

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
prx-memoryd
```

ჯანმრთელობის endpoint-ის შემოწმება:

```bash
curl -sS http://127.0.0.1:8787/health
```

## განვითარების კონფიგურაცია

განვითარებისა და ტესტირებისთვის გამოიყენეთ სტანდარტული Rust სამუშაო ნაკადი:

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

## დეინსტალაცია

```bash
# Remove the binary
sudo rm /usr/local/bin/prx-memoryd
# Or if installed via Cargo
cargo uninstall prx-memory-mcp

# Remove data files
rm -rf ./data/memory-db.json
```

## შემდეგი ნაბიჯები

- [სწრაფი დაწყება](#quickstart) -- Memory 5 წუთში
- [კონფიგურაცია](/ka/memory/configuration/) -- ყველა გარემოს ცვლადი და პროფილი
- [MCP ინტეგრაცია](/ka/memory/mcp/) -- MCP კლიენტთან კავშირი

---

## სწრაფი დაწყება {#quickstart}

ეს სახელმძღვანელო გდის Memory-ის build-ს, daemon-ის გაშვებასა და პირველი შენახვისა და გამოძახების ოპერაციების შესრულებაში.

### 1. Daemon-ის Build-ი

```bash
git clone https://github.com/sylvode/memory.git
cd memory
cargo build -p prx-memory-mcp --bin prx-memoryd
```

### 2. სერვერის გაშვება

#### ვარიანტი A: stdio ტრანსპორტი

MCP კლიენტთან პირდაპირი ინტეგრაციისთვის:

```bash
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

#### ვარიანტი B: HTTP ტრანსპორტი

ქსელის წვდომისთვის ჯანმრთელობის შემოწმებებითა და მეტრიკებით:

```bash
PRX_MEMORYD_TRANSPORT=http \
PRX_MEMORY_HTTP_ADDR=127.0.0.1:8787 \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

სერვერის გაშვების გადამოწმება:

```bash
curl -sS http://127.0.0.1:8787/health
```

### 3. MCP კლიენტის კონფიგურაცია

დაამატეთ Memory MCP კლიენტის კონფიგურაციაში. მაგალითად, Claude Code-ში ან Codex-ში:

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
შეცვალეთ `/path/to/memory` რეალური გზით, სადაც საცავი clone-გაქვთ.
:::

### 4. მეხსიერების შენახვა

გაგზავნეთ `memory_store` ინსტრუმენტის გამოძახება MCP კლიენტის მეშვეობით ან პირდაპირ JSON-RPC-ით:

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

### 5. მეხსიერებების გამოძახება

შესაბამისი მეხსიერებების მოძიება `memory_recall`-ის გამოყენებით:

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

სისტემა აბრუნებს მეხსიერებებს შესაბამისობის რანჟირებით ლექსიკური შეწყობის, მნიშვნელობის შეფასებისა და სიახლის კომბინაციის გამოყენებით.

### 6. სემანტიკური ძიების ჩართვა (სურვილისამებრ)

ვექტორ-ზე დაფუძნებული სემანტიკური გამოძახებისთვის კონფიგურირეთ embedding პროვაიდერი:

```bash
PRX_EMBED_PROVIDER=jina \
PRX_EMBED_API_KEY=your_jina_api_key \
PRX_EMBED_MODEL=jina-embeddings-v3 \
PRX_MEMORYD_TRANSPORT=stdio \
PRX_MEMORY_DB=./data/memory-db.json \
./target/debug/prx-memoryd
```

embedding-ების ჩართვისას, გამოძახების შეკითხვები ვექტორული მსგავსებასაც იყენებს ლექსიკური შეწყობის გარდა, მოძიების ხარისხს მნიშვნელოვნად აუმჯობესებს ბუნებრივი ენის შეკითხვებისთვის.

### 7. Reranking-ის ჩართვა (სურვილისამებრ)

დაამატეთ reranker-ი მოძიების სიზუსტის გასაუმჯობესებლად:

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

### ხელმისაწვდომი MCP ინსტრუმენტები

| ინსტრუმენტი | აღწერა |
|------------|--------|
| `memory_store` | ახალი მეხსიერების ჩანაწერის შენახვა |
| `memory_recall` | მეხსიერებების გამოძახება შეკითხვით |
| `memory_update` | არსებული მეხსიერების განახლება |
| `memory_forget` | მეხსიერების ჩანაწერის წაშლა |
| `memory_export` | ყველა მეხსიერების ექსპორტი |
| `memory_import` | მეხსიერებების იმპორტი ექსპორტიდან |
| `memory_migrate` | შენახვის ფორმატის მიგრაცია |
| `memory_reembed` | მეხსიერებების ახლად embedding-ი ახალი მოდელით |
| `memory_compact` | შენახვის კომპაქტიზება და ოპტიმიზება |
| `memory_evolve` | მეხსიერების evolution holdout ვალიდაციით |
| `memory_skill_manifest` | ხელმისაწვდომი skill-ების აღმოჩენა |

### შემდეგი ნაბიჯები

- [Embedding ძრავა](/ka/memory/embedding/) -- Embedding პროვაიდერები და batch დამუშავება
- [Reranking](/ka/memory/embedding/#reranking) -- მეორე-საფეხურიანი reranking-ის კონფიგურაცია
- [შენახვის backend-ები](/ka/memory/storage/) -- JSON-სა და SQLite შენახვის შორის არჩევანი
- [კონფიგურაციის ცნობარი](/ka/memory/configuration/) -- ყველა გარემოს ცვლადი
