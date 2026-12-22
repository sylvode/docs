---
title: エージェントランタイム
description: PRX エージェントランタイムの概要 -- 実行モデル、プロセス分離、ライフサイクル管理
---
# エージェントランタイムアーキテクチャ

PRX エージェントランタイムは、すべての自律エージェント動作を駆動するコア実行エンジンです。エージェントセッションのライフサイクルを管理し、ツールディスパッチを調整し、ストリーミングレスポンスを処理し、リソース制限を強制します。

## アーキテクチャ概要

ランタイムはイベント駆動アーキテクチャを基盤として構築されており、各エージェントセッションは分離された実行コンテキストで実行されます。主要コンポーネントは以下の通り:

- **セッションマネージャー** -- アクティブなエージェントセッションを作成・追跡
- **エージェントループ** -- LLM レスポンスを処理しツールコールを実行する中心的なディスパッチループ
- **メモリレイヤー** -- ターン間でのコンテキストリコールと圧縮を提供
- **ツールレジストリ** -- 利用可能なツールとそのパーミッションポリシーを管理

```
┌─────────────────────────────────────────┐
│              Session Manager             │
│  ┌───────────┐  ┌───────────┐           │
│  │ Session A  │  │ Session B  │  ...     │
│  │ ┌───────┐  │  │ ┌───────┐  │         │
│  │ │ Loop  │  │  │ │ Loop  │  │         │
│  │ │ Memory│  │  │ │ Memory│  │         │
│  │ │ Tools │  │  │ │ Tools │  │         │
│  │ └───────┘  │  │ └───────┘  │         │
│  └───────────┘  └───────────┘           │
└─────────────────────────────────────────┘
```

## 実行モデル

各エージェントセッションはリクエスト-レスポンスサイクルに従います:

1. **ユーザー入力の受信** -- テキストメッセージ、ツール結果、またはシステムイベント
2. **コンテキストの構築** -- システムプロンプト、メモリ、会話履歴を組み立て
3. **LLM 推論** -- 設定されたプロバイダーからレスポンスをストリーミング
4. **ツールディスパッチ** -- LLM がツールコールを発行した場合、サンドボックス内で実行
5. **ループまたは返却** -- ツールが呼び出された場合はループを継続、そうでなければ最終レスポンスを返却

## 設定

ランタイムの動作は `config.toml` で調整できます:

```toml
[agent]
max_turns = 50
max_tool_calls_per_turn = 10
session_timeout_secs = 3600
stream_buffer_size = 64

[agent.limits]
max_concurrent_sessions = 8
max_memory_mb = 512
```

## プロセス分離

エージェントセッションはオプションで別プロセスで実行でき、障害分離を実現します。プロセス分離実行モデルの詳細は [セッションワーカー](#session-worker) を参照してください。

## 関連ページ

- [エージェントループ](#loop) -- ツールディスパッチ、ストリーミング、メモリリコール
- [サブエージェント](#subagents) -- 並行性制御付きの子エージェントスポーン
- [セッションワーカー](#session-worker) -- プロセス分離セッション実行

---

## エージェントループ {#loop}

エージェントループは、すべての PRX エージェントセッションを駆動する中心的な実行サイクルです。各イテレーションで LLM レスポンスを処理し、ツールコールをディスパッチし、メモリを管理し、継続するか最終回答を返すかを決定します。

### ループライフサイクル

```
User Message
    │
    ▼
┌─────────────┐
│ Build Context│──── Memory Recall
└──────┬──────┘
       ▼
┌─────────────┐
│ LLM Inference│──── Streaming Response
└──────┬──────┘
       ▼
┌─────────────┐
│ Parse Output │──── Tool Calls / Text
└──────┬──────┘
       ▼
   Tool Calls?
   ├── Yes ──→ Execute Tools ──→ Loop Again
   └── No  ──→ Return Response
```

### ツールディスパッチ

LLM レスポンスにツールコールが含まれる場合、ループは以下を実行します:

1. 各ツールコールをセキュリティポリシーに対して検証
2. 承認されたコールを実行（並列実行も可能）
3. 結果を収集して LLM にフィードバック
4. 次の推論ステップのためにループを継続

### ストリーミング

PRX は LLM レスポンスをトークンごとにクライアントにストリーミングしながら、同時にツールコール検出のためにバッファリングします。ストリーミングパイプラインは以下をサポート:

- CLI または WebSocket クライアントへのリアルタイムトークン転送
- クライアントが遅い場合のバックプレッシャー処理
- Ctrl+C または API シグナルによるグレースフルキャンセル

### メモリリコール

各 LLM コールの前に、ループはメモリシステムから関連するコンテキストを取得します:

- 最近の会話ターン（スライディングウィンドウ）
- エンベディングストアからのセマンティック検索結果
- ピン留めされた事実とユーザープリファレンス

### コンテキスト圧縮

会話がモデルのコンテキストウィンドウを超えた場合、ループは圧縮をトリガーします:

1. 古いターンを凝縮された表現に要約
2. まだ参照されているツールコール結果を保持
3. システムプロンプトとピン留めされたメモリをそのまま維持

### 設定

```toml
[agent.loop]
max_iterations = 50
parallel_tool_calls = true
compaction_threshold_tokens = 80000
compaction_strategy = "summarize"  # or "truncate"
```

### 関連ページ

- [エージェントランタイム](/ja/prx/agent/runtime) -- アーキテクチャ概要
- [サブエージェント](#subagents) -- 子エージェントのスポーン
- [メモリシステム](/ja/prx/memory/) -- メモリバックエンドとリコール

---

## サブエージェント {#subagents}

PRX は実行中のエージェントセッション内からサブエージェント（子エージェント）のスポーンをサポートします。これにより並列タスク分解が可能となり、親エージェントが並行実行される専門の子エージェントに作業を委譲できます。

### 概要

サブエージェントは軽量なエージェントインスタンスで、以下の特徴があります:

- 親のプロバイダー設定と認証情報を共有
- 独自の会話履歴とメモリスコープを持つ
- 親のサンドボックスポリシー内で実行
- 完了時に結果を親に報告

### スポーンモデル

親エージェントは組み込みの `spawn_agent` ツールを通じてサブエージェントをスポーンできます。各子エージェントは以下を受け取ります:

- タスク説明（システムプロンプトのオーバーライド）
- オプションの許可ツールセット（親のツールのサブセット）
- 最大ターン予算

```
Parent Agent
  ├── Sub-agent 1 (research task)
  ├── Sub-agent 2 (code generation)
  └── Sub-agent 3 (validation)
```

### 並行性制限

リソース枯渇を防止するため、PRX は並行性制限を強制します:

```toml
[agent.subagents]
max_concurrent = 4
max_depth = 3
max_total_spawns = 20
child_timeout_secs = 300
```

- **max_concurrent** -- 同時実行される子エージェントの最大数
- **max_depth** -- 最大ネスト深度（サブエージェントがサブエージェントをスポーン）
- **max_total_spawns** -- ルートセッションあたりの総スポーン予算
- **child_timeout_secs** -- 個々の子エージェント実行のタイムアウト

### 深度制御

各サブエージェントはその深度レベルを追跡します。最大深度に達すると、`spawn_agent` ツールが子エージェントの利用可能なツールから削除され、それ以上のネストが防止されます。

### 結果集約

すべての子エージェントが完了すると、結果が収集されツールコール結果として親エージェントに提示されます。親エージェントはそれらの出力を統合して最終レスポンスを生成できます。

### 関連ページ

- [エージェントランタイム](/ja/prx/agent/runtime) -- アーキテクチャ概要
- [エージェントループ](#loop) -- コア実行サイクル
- [セッションワーカー](#session-worker) -- プロセス分離

---

## セッションワーカー {#session-worker}

セッションワーカーは、エージェントセッションにプロセスレベルの分離を提供します。すべてのセッションを単一プロセスで実行する代わりに、PRX は専用のワーカープロセスをスポーンして障害を封じ込め、OS レベルでリソース制限を強制できます。

### モチベーション

プロセス分離にはいくつかの利点があります:

- **障害封じ込め** -- 1 つのセッションでのクラッシュが他のセッションに影響しない
- **リソース制限** -- cgroups または OS メカニズムを通じてセッションごとのメモリと CPU 制限を強制
- **セキュリティ境界** -- 異なる信頼レベルのセッションが別々のアドレス空間で実行
- **グレースフルデグラデーション** -- メインプロセスが失敗したワーカーを再起動可能

### アーキテクチャ

```
┌──────────────┐
│  Main Process │
│  (Supervisor) │
│               │
│  ┌──────────┐ │    ┌─────────────┐
│  │ Session A ├─┼───►│ Worker Proc │
│  └──────────┘ │    └─────────────┘
│  ┌──────────┐ │    ┌─────────────┐
│  │ Session B ├─┼───►│ Worker Proc │
│  └──────────┘ │    └─────────────┘
└──────────────┘
```

メインプロセスはスーパーバイザーとして機能し、IPC（Unix ドメインソケットまたはパイプ）を介してワーカーと通信します。

### 通信プロトコル

ワーカーは IPC チャネル上の長さプレフィックス付き JSON プロトコルを使用してスーパーバイザーと通信します:

1. **Spawn** -- スーパーバイザーがセッション設定をワーカーに送信
2. **Messages** -- ユーザー/エージェントメッセージの双方向ストリーミング
3. **Heartbeat** -- 定期的なヘルスチェック
4. **Shutdown** -- グレースフル終了シグナル

### 設定

```toml
[agent.worker]
enabled = false
ipc_socket_dir = "/tmp/prx-workers"
heartbeat_interval_secs = 10
max_restart_attempts = 3
```

### リソース制限

Linux で実行する場合、セッションワーカーは cgroup ベースのリソース制限を適用できます:

```toml
[agent.worker.limits]
memory_limit_mb = 256
cpu_shares = 512
```

### 関連ページ

- [エージェントランタイム](/ja/prx/agent/runtime) -- アーキテクチャ概要
- [エージェントループ](#loop) -- コア実行サイクル
- [セキュリティサンドボックス](/ja/prx/security/#sandbox) -- サンドボックスバックエンド

---

## ランタイムバックエンド {#runtime-backends}

PRX はツール、コマンド、外部プロセスの実行に複数の実行バックエンドをサポートします。ランタイムサブシステムは `RuntimeAdapter` トレイトの背後に実行環境を抽象化し、エージェント設定を変更することなくローカルプロセス実行、Docker コンテナ、WebAssembly サンドボックスを切り替えることができます。

### 概要

エージェントが外部コマンドの実行を必要とするツール（シェルスクリプト、MCP サーバー、スキル統合）を実行する場合、ランタイムバックエンドがそのコマンドの実行方法を決定します:

| バックエンド | 分離レベル | オーバーヘッド | ユースケース |
|---------|-----------|----------|----------|
| **Native** | プロセスレベル | 最小 | 開発、信頼された環境 |
| **Docker** | コンテナレベル | 中程度 | 本番、信頼されていないツール、再現性 |
| **WASM** | サンドボックスレベル | 低 | ポータブルスキル、最大の分離、プラグインシステム |

```
Agent Loop
    │
    ├── Tool Call: "shell" with command "ls -la"
    │
    ▼
┌───────────────────────────────────┐
│         RuntimeAdapter            │
│  ┌─────────┬─────────┬─────────┐ │
│  │ Native  │ Docker  │  WASM   │ │
│  │ Runtime │ Runtime │ Runtime │ │
│  └────┬────┴────┬────┴────┬────┘ │
└───────┼─────────┼─────────┼──────┘
        │         │         │
   ┌────▼────┐ ┌──▼───┐ ┌──▼────┐
   │ Process │ │ ctr  │ │ wasmr │
   │ spawn   │ │ exec │ │ exec  │
   └─────────┘ └──────┘ └───────┘
```

### RuntimeAdapter トレイト

すべてのバックエンドは `RuntimeAdapter` トレイトを実装します:

```rust
#[async_trait]
pub trait RuntimeAdapter: Send + Sync {
    async fn execute(&self, command: &str, args: &[String],
        env: &HashMap<String, String>, working_dir: Option<&Path>,
        timeout: Duration) -> Result<ExecutionOutput>;
    async fn is_available(&self) -> bool;
    fn name(&self) -> &str;
}
```

`ExecutionOutput` には `stdout`、`stderr`、`exit_code`、`duration` が含まれます。

### 設定

`config.toml` でランタイムバックエンドを選択・設定します:

```toml
[runtime]
# Backend selection: "native" | "docker" | "wasm" | "auto"
backend = "auto"

# Global execution timeout (can be overridden per-tool).
default_timeout_secs = 60

# Maximum output size captured from stdout/stderr.
max_output_bytes = 1048576  # 1 MB

# Environment variable whitelist. Only these variables are
# passed to child processes (all backends).
env_whitelist = ["PATH", "HOME", "TERM", "LANG", "USER"]
```

#### 自動検出

`backend = "auto"` の場合、PRX は利用可能性に基づいてランタイムを選択します:

1. Docker が実行中でアクセス可能な場合、Docker を使用
2. WASM ランタイムが利用可能な場合、互換ツールに WASM を使用
3. Native にフォールバック

自動検出は起動時に 1 回実行され、選択されたバックエンドがログに記録されます。

### Native ランタイム

Native ランタイムは `tokio::process::Command` を使用してローカル子プロセスとしてコマンドをスポーンします。最もシンプルで高速なバックエンドで、追加の依存関係はありません。

#### 設定

```toml
[runtime]
backend = "native"

[runtime.native]
# Shell to use for command execution.
shell = "/bin/bash"

# Additional environment variables to set.
[runtime.native.env]
RUSTFLAGS = "-D warnings"
```

#### 特性

| プロパティ | 値 |
|----------|-------|
| 分離 | プロセスレベルのみ（ユーザー権限を継承） |
| 起動時間 | < 10ms |
| ファイルシステムアクセス | フル（ユーザー権限とサンドボックスにより制限） |
| ネットワークアクセス | フル（サンドボックスにより制限） |
| 依存関係 | なし |
| プラットフォーム | すべて（Linux、macOS、Windows） |

#### セキュリティの考慮事項

Native ランタイムは標準的な Unix プロセス境界を超える分離を提供しません。コマンドは PRX プロセスと同じ権限で実行されます。信頼されていないコマンドを実行する場合は、常に [サンドボックスサブシステム](/ja/prx/security/#sandbox) と組み合わせてください:

```toml
[runtime]
backend = "native"

[security.sandbox]
backend = "bubblewrap"
allow_network = false
writable_paths = ["/tmp"]
```

### Docker ランタイム

Docker ランタイムはエフェメラルコンテナ内でコマンドを実行します。各実行で新しいコンテナを作成し、コマンドを実行し、出力をキャプチャし、コンテナを破棄します。

#### 設定

```toml
[runtime]
backend = "docker"

[runtime.docker]
image = "debian:bookworm-slim"
socket = "/var/run/docker.sock"
memory_limit = "256m"
cpu_limit = "1.0"
pids_limit = 100
network = "none"          # "none" | "bridge" | "host"
mount_workspace = true
workspace_mount_path = "/workspace"
auto_pull = true
auto_remove = true
```

起動時間はイメージによって 500ms-2s です。ファイルシステムアクセスはコンテナと明示的にマウントされたボリュームに制限されます。

#### セキュリティ

Docker ランタイムはデフォルトで強力な分離を提供します: ネットワーク分離（`network = "none"`）、リソース制限（メモリ/CPU/PID）、読み取り専用ルートファイルシステム、特権モードなし、実行後の自動コンテナ削除。`[runtime.docker.tool_images]` でツールごとのイメージオーバーライドがサポートされています。

### WASM ランタイム

WASM（WebAssembly）ランタイムは `.wasm` モジュールにコンパイルされたツールを実行します。WASM は WASI（WebAssembly System Interface）による細かい粒度のケーパビリティ制御で、ポータブルかつサンドボックス化された実行を提供します。

#### 設定

```toml
[runtime]
backend = "wasm"

[runtime.wasm]
# WASM runtime engine: "wasmtime" | "wasmer"
engine = "wasmtime"

# Directory containing .wasm modules.
module_path = "~/.local/share/prx/wasm/"

# WASI capabilities granted to WASM modules.
[runtime.wasm.capabilities]
filesystem_read = ["/workspace"]
filesystem_write = ["/tmp"]
network = false
env_vars = ["HOME", "USER"]

# Maximum execution time for a single WASM call.
timeout_secs = 30

# Maximum memory allocation for WASM modules.
max_memory_mb = 128
```

#### 特性

| プロパティ | 値 |
|----------|-------|
| 分離 | WASM サンドボックス（ケーパビリティベース） |
| 起動時間 | 10-50ms |
| ファイルシステムアクセス | WASI プレオープンディレクトリのみ |
| ネットワークアクセス | WASI 経由で設定可能 |
| 依存関係 | `wasmtime` または `wasmer` ランタイム（条件付きコンパイル） |
| プラットフォーム | すべて（WASM はプラットフォーム非依存） |

#### 条件付きコンパイル

WASM ランタイムはフィーチャーフラグの背後で条件付きコンパイルされます:

```bash
# WASM サポート付きで PRX をビルド
cargo build --release --features wasm-runtime
```

フィーチャーフラグなしでは WASM バックエンドは利用できず、`backend = "auto"` はこれをスキップします。

#### プラグインシステム

WASM ランタイムは PRX のプラグインシステムを支えています。`.wasm` モジュールとして配布されるスキルは、ネイティブコードを信頼することなく動的にロードできます。`config.toml` の `[tools.custom.<name>]` に `type = "wasm"` と `module` パスで WASM ツールを登録します。

### ファクトリ関数

PRX はファクトリ関数（`create_runtime`）を使用して起動時にバックエンドを選択します。設定された `backend` 文字列を適切な `RuntimeAdapter` 実装にマッチさせ、バックエンドが利用可能であることを検証します（例: Docker デーモンの実行、WASM エンジンのコンパイル）。

### 比較マトリックス

| 機能 | Native | Docker | WASM |
|---------|--------|--------|------|
| セットアップ複雑度 | なし | Docker デーモン | フィーチャーフラグ + モジュール |
| 起動レイテンシ | < 10ms | 500ms - 2s | 10-50ms |
| 分離強度 | 低 | 高 | 高 |
| リソース制御 | OS 制限 | cgroups | WASM メモリ制限 |
| ネットワーク分離 | サンドボックス経由 | 組み込み | WASI ケーパビリティ |
| ファイルシステム分離 | サンドボックス経由 | 組み込み | WASI プレオープン |
| ポータビリティ | プラットフォームネイティブ | OCI イメージ | プラットフォーム非依存 |
| ツール互換性 | すべて | すべて（イメージあり） | WASM コンパイル済みのみ |

### セキュリティノート

- ランタイムバックエンドは防御レイヤーであり、[サンドボックス](/ja/prx/security/#sandbox)の代替ではありません。両方のシステムが連携して動作します -- ランタイムは実行環境を提供し、サンドボックスは OS レベルの制限を追加します。
- Docker ランタイムは Docker ソケットへのアクセスが必要で、これ自体が特権リソースです。PRX は専用のサービスアカウントで実行してください。
- WASM モジュールにはアンビエント権限がありません。すべてのケーパビリティ（ファイルシステム、ネットワーク、環境）は明示的に付与する必要があります。
- `env_whitelist` 設定はすべてのバックエンドに適用されます。API キーとシークレットはツール実行環境に渡されません。

### 関連ページ

- [エージェントランタイムアーキテクチャ](/ja/prx/agent/runtime)
- [サンドボックス](/ja/prx/security/#sandbox)
- [SkillForge](/ja/prx/tools/integrations#skillforge)
- [セッションワーカー](#session-worker)
- [ツール概要](/ja/prx/tools/)

---

## マルチモーダルコンテンツ処理 {#multimodal}

PRX はマルチモーダルコンテンツ -- 画像、音声、動画 -- をチャネルと LLM プロバイダー全体でサポートします。マルチモーダルサブシステムはコンテンツタイプ検出、フォーマットトランスコーディング、サイズ制限、チャネルとプロバイダー間の機能ネゴシエーションを処理します。

### 概要

ユーザーがチャネルを通じてメディア添付ファイル（写真、ボイスメッセージ、ドキュメント）を送信すると、マルチモーダルパイプラインは以下を実行します:

1. マジックバイトとファイル拡張子を使用してコンテンツタイプを**検出**
2. サイズとフォーマットの制約に対してコンテンツを**検証**
3. ターゲットプロバイダーがソースフォーマットをサポートしていない場合、コンテンツを**トランスコード**
4. 会話コンテキストの一部として LLM プロバイダーにコンテンツを**ディスパッチ**
5. プロバイダーが画像や音声を生成した場合、レスポンスのメディアを**処理**

```
Channel Input                    Provider Output
  │                                  │
  ▼                                  ▼
┌──────────────┐              ┌──────────────┐
│ Content Type │              │ Response     │
│ Detection    │              │ Media        │
└──────┬───────┘              └──────┬───────┘
       │                             │
       ▼                             ▼
┌──────────────┐              ┌──────────────┐
│ Validation   │              │ Transcoding  │
│ & Limits     │              │ (if needed)  │
└──────┬───────┘              └──────┬───────┘
       │                             │
       ▼                             ▼
┌──────────────┐              ┌──────────────┐
│ Transcoding  │              │ Channel      │
│ (if needed)  │              │ Delivery     │
└──────┬───────┘              └──────────────┘
       │
       ▼
┌──────────────┐
│ Provider     │
│ Dispatch     │
└──────────────┘
```

### サポートされるコンテンツタイプ

#### 画像

| フォーマット | 検出方法 | プロバイダーへの送信 | プロバイダーからの受信 |
|--------|-----------|-----------------|----------------------|
| JPEG | マジックバイト `FF D8 FF` | 可能 | 可能 |
| PNG | マジックバイト `89 50 4E 47` | 可能 | 可能 |
| GIF | マジックバイト `47 49 46` | 可能（最初のフレーム） | 不可 |
| WebP | RIFF ヘッダー + `WEBP` | 可能 | 可能 |
| BMP | マジックバイト `42 4D` | PNG にトランスコード | 不可 |
| TIFF | マジックバイト `49 49` または `4D 4D` | PNG にトランスコード | 不可 |
| SVG | XML 検出 | PNG にラスタライズ | 不可 |

#### 音声

| フォーマット | 検出方法 | 文字起こし | プロバイダー入力 |
|--------|-----------|--------------|----------------|
| OGG/Opus | OGG ヘッダー | 可能（STT 経由） | 文字起こしテキスト |
| MP3 | ID3/sync ヘッダー | 可能（STT 経由） | 文字起こしテキスト |
| WAV | RIFF + `WAVE` | 可能（STT 経由） | 文字起こしテキスト |
| M4A/AAC | ftyp ボックス | 可能（STT 経由） | 文字起こしテキスト |
| WebM | EBML ヘッダー | 可能（STT 経由） | 文字起こしテキスト |

#### 動画

| フォーマット | 検出方法 | 処理 |
|--------|-----------|------------|
| MP4 | ftyp ボックス | キーフレーム + 音声トラック抽出 |
| WebM | EBML ヘッダー | キーフレーム + 音声トラック抽出 |
| MOV | ftyp ボックス | キーフレーム + 音声トラック抽出 |

動画ファイルはキーフレーム画像と音声トラックに分解されます。キーフレームは画像として送信され、音声は文字起こしされます。

### コンテンツタイプ検出

検出は 2 パスアプローチを使用します:

1. **マジックバイト** -- ファイルの最初の 16 バイトを既知のシグネチャと照合
2. **ファイル拡張子** -- マジックバイトが決定的でない場合、ファイル拡張子をフォールバックとして使用
3. **MIME タイプヘッダー** -- HTTP 経由で受信したコンテンツの場合、`Content-Type` ヘッダーを参照

検出結果によって、どの処理パイプラインがコンテンツを処理するかが決定されます。

### 設定

```toml
[multimodal]
enabled = true

[multimodal.images]
max_size_bytes = 20_971_520      # 20 MB
max_resolution = "4096x4096"     # maximum width x height
auto_resize = true               # resize images exceeding max_resolution
resize_quality = 85              # JPEG quality for resized images (1-100)
strip_exif = true                # remove EXIF metadata for privacy

[multimodal.audio]
max_size_bytes = 26_214_400      # 25 MB
max_duration_secs = 300          # 5 minutes
stt_provider = "whisper"         # "whisper", "deepgram", or "provider" (use LLM provider's STT)
stt_model = "whisper-1"
stt_language = "auto"            # "auto" for language detection, or ISO 639-1 code

[multimodal.video]
max_size_bytes = 104_857_600     # 100 MB
max_duration_secs = 120          # 2 minutes
keyframe_interval_secs = 5       # extract one keyframe every 5 seconds
max_keyframes = 20               # maximum keyframes to extract
extract_audio = true             # transcribe audio track
```

### 設定リファレンス

#### 画像

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `max_size_bytes` | `u64` | `20971520` | 画像ファイルの最大サイズ（20 MB） |
| `max_resolution` | `String` | `"4096x4096"` | 画像の最大解像度（幅x高さ） |
| `auto_resize` | `bool` | `true` | 超過サイズの画像を自動リサイズ |
| `resize_quality` | `u8` | `85` | リサイズ画像の JPEG 品質（1--100） |
| `strip_exif` | `bool` | `true` | 画像から EXIF メタデータを除去 |

#### 音声

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `max_size_bytes` | `u64` | `26214400` | 音声ファイルの最大サイズ（25 MB） |
| `max_duration_secs` | `u64` | `300` | 音声の最大長（5 分） |
| `stt_provider` | `String` | `"whisper"` | 音声認識プロバイダー |
| `stt_model` | `String` | `"whisper-1"` | STT モデル名 |
| `stt_language` | `String` | `"auto"` | 文字起こしの言語ヒント |

#### 動画

| フィールド | 型 | デフォルト | 説明 |
|-------|------|---------|-------------|
| `max_size_bytes` | `u64` | `104857600` | 動画ファイルの最大サイズ（100 MB） |
| `max_duration_secs` | `u64` | `120` | 動画の最大長（2 分） |
| `keyframe_interval_secs` | `u64` | `5` | キーフレーム抽出間隔（秒） |
| `max_keyframes` | `usize` | `20` | 抽出するキーフレームの最大数 |
| `extract_audio` | `bool` | `true` | 動画の音声トラックを文字起こし |

### プロバイダー機能

すべての LLM プロバイダーが同じメディアタイプをサポートしているわけではありません。PRX は機能を自動的にネゴシエートします:

| プロバイダー | 画像入力 | 画像出力 | 音声入力 | ネイティブマルチモーダル |
|----------|------------|-------------|-------------|-------------------|
| Anthropic (Claude) | 対応 | 非対応 | 非対応（先に文字起こし） | 対応（ビジョン） |
| OpenAI (GPT-4o) | 対応 | 対応（DALL-E） | 対応（Whisper） | 対応 |
| Google (Gemini) | 対応 | 対応（Imagen） | 対応 | 対応 |
| Ollama (LLaVA) | 対応 | 非対応 | 非対応 | 対応（ビジョン） |
| AWS Bedrock | モデル依存 | モデル依存 | 非対応 | モデル依存 |

プロバイダーがメディアタイプをネイティブにサポートしていない場合、PRX はフォールバック処理を適用します:

- **画像非対応** -- ビジョン対応モデルを使用して画像を説明し、その説明をテキストとして送信
- **音声非対応** -- 設定された STT プロバイダーで音声を文字起こしし、トランスクリプトをテキストとして送信
- **動画非対応** -- キーフレームと音声トランスクリプトを複合メッセージとして送信

### チャネルメディア制限

各チャネルには独自のファイルサイズとフォーマット制限があります:

| チャネル | 最大アップロード | 最大ダウンロード | サポートフォーマット |
|---------|-----------|-------------|-------------------|
| Telegram | 50 MB | 20 MB | 画像、音声、動画、ドキュメント |
| Discord | 25 MB（無料） | 25 MB | 画像、音声、動画、ドキュメント |
| WhatsApp | 16 MB（メディア） | 16 MB | JPEG、PNG、MP3、MP4、PDF |
| QQ | 20 MB | 20 MB | 画像、音声、ドキュメント |
| DingTalk | 20 MB | 20 MB | 画像、音声、ドキュメント |
| Lark | 25 MB | 25 MB | 画像、音声、動画、ドキュメント |
| Matrix | ホームサーバー依存 | ホームサーバー依存 | 一般的なフォーマットすべて |
| Email | 25 MB（一般的） | 25 MB | MIME 添付ファイルですべて対応 |
| CLI | ファイルシステム制限 | ファイルシステム制限 | すべてのフォーマット |

PRX はレスポンスの送信を試みる前にチャネルの制限を強制します。生成された画像やファイルがチャネルの制限を超える場合、圧縮されるかダウンロードリンクが代わりに提供されます。

### トランスコーディングパイプライン

フォーマット変換が必要な場合、PRX は以下のトランスコーディングパイプラインを使用します:

1. **画像トランスコーディング** -- `image` クレートで処理（純粋な Rust、外部依存なし）
2. **音声トランスコーディング** -- FFmpeg がインストールされている場合はそれを使用、そうでなければ一般的なフォーマット用のネイティブデコーダーにフォールバック
3. **動画キーフレーム抽出** -- FFmpeg が必要

#### FFmpeg 検出

PRX は起動時に FFmpeg を自動検出します:

```bash
prx doctor multimodal
```

出力例:

```
Multimodal Support:
  Images: OK (native)
  Audio transcoding: OK (ffmpeg 6.1 detected)
  Video processing: OK (ffmpeg 6.1 detected)
  STT provider: OK (whisper-1 via OpenAI)
```

FFmpeg がインストールされていない場合、音声トランスコーディングと動画処理はネイティブサポートされるフォーマットに制限されます。

### 制限事項

- 動画処理にはシステムに FFmpeg がインストールされている必要あり
- 大きなメディアファイルは LLM トークン使用量を大幅に増加させる可能性あり（特に複数のキーフレーム）
- 一部のプロバイダーはビジョン/マルチモーダル API コールに追加料金を課す場合あり
- リアルタイム音声ストリーミング（ライブ音声会話）はまだサポートされていない
- プロバイダーから生成された画像（DALL-E、Imagen）はプロバイダーのコンテンツポリシーに従う
- SVG ラスタライズは基本的なレンダラーを使用。複雑な SVG は正確にレンダリングされない場合あり

### 関連ページ

- [エージェントランタイム](/ja/prx/agent/runtime) -- メディアコンテンツがエージェントループを流れる仕組み
- [チャネル概要](/ja/prx/channels/) -- チャネル固有のメディア処理
- [プロバイダー概要](/ja/prx/providers/) -- プロバイダーのマルチモーダル機能
- [エンベディングバックエンド](/ja/prx/memory/retrieval#embeddings) -- メモリ用のエンベディングモデル
