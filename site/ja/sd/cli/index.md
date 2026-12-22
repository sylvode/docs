---
title: CLIコマンドリファレンス
description: "10カテゴリに整理された27のsd CLIサブコマンドすべての完全リファレンス。グローバルオプションとクイック使用例を含む。"
---
# CLIコマンドリファレンス

`sd`コマンドラインインターフェースは10カテゴリに整理された27のサブコマンドを提供します。このページはクイックリファレンスインデックスとして機能します。各コマンドは利用可能な詳細ドキュメントページへリンクしています。

## グローバルオプション

これらのフラグはすべてのサブコマンドに渡せます：

| フラグ | デフォルト | 説明 |
|------|---------|-------------|
| `--log-level <LEVEL>` | `warn` | ロギングの詳細度：`trace`、`debug`、`info`、`warn`、`error` |
| `--data-dir <PATH>` | `~/.sd` | シグネチャ、隔離、設定、プラグインのベースデータディレクトリ |
| `--help` | -- | コマンドまたはサブコマンドのヘルプを表示 |
| `--version` | -- | エンジンバージョンを表示 |

```bash
# デバッグロギングを有効化
sd --log-level debug scan /tmp

# カスタムデータディレクトリを使用
sd --data-dir /opt/sd scan /home
```

## スキャン

オンデマンドのファイルおよびシステムスキャン用コマンド。

| コマンド | 説明 |
|---------|-------------|
| `sd scan <PATH>` | ファイルまたはディレクトリの脅威スキャン |
| `sd scan-memory` | 実行中のプロセスメモリのスキャン（Linuxのみ、root必要） |
| `sd scan-usb [DEVICE]` | USB/リムーバブルデバイスのスキャン |
| `sd check-rootkit` | ルートキット指標のチェック（Linuxのみ） |

```bash
# ディレクトリを再帰的にスキャンして自動隔離
sd scan /home --auto-quarantine

# 自動化のためのJSON出力でスキャン
sd scan /tmp --json

# 4スレッドとHTMLレポートでスキャン
sd scan /var --threads 4 --report /tmp/report.html

# パターンを除外
sd scan /home --exclude "*.log" --exclude "/home/user/.cache"

# スキャンして自動修復（プロセスの強制終了、隔離、永続性のクリーンアップ）
sd scan /tmp --remediate

# プロセスメモリをスキャン
sudo sd scan-memory
sudo sd scan-memory --pid 1234

# USBデバイスをスキャン
sd scan-usb
sd scan-usb /dev/sdb1 --auto-quarantine

# ルートキットをチェック
sudo sd check-rootkit
sudo sd check-rootkit --json
```

## リアルタイム監視

継続的なファイルシステム監視とバックグラウンドデーモン操作のコマンド。

| コマンド | 説明 |
|---------|-------------|
| `sd monitor <PATHS...>` | リアルタイムファイルシステム監視を開始 |
| `sd daemon [PATHS...]` | 監視と自動更新でバックグラウンドデーモンとして実行 |

```bash
# /homeと/tmpの変更を監視
sd monitor /home /tmp

# ブロックモードで監視（fanotify、root必要）
sudo sd monitor /home --block

# デフォルトパス（/home、/tmp）でデーモンを実行
sd daemon

# カスタム更新間隔（2時間ごと）でデーモン
sd daemon /home /tmp /var --update-hours 2
```

## 隔離管理

AES-256-GCM暗号化隔離ボールトを管理するコマンド。

| コマンド | 説明 |
|---------|-------------|
| `sd quarantine list` | 隔離されたすべてのファイルを一覧表示 |
| `sd quarantine restore <ID>` | 隔離されたファイルを元の場所に復元 |
| `sd quarantine delete <ID>` | 隔離されたファイルを完全に削除 |
| `sd quarantine delete-all` | 隔離されたすべてのファイルを完全に削除 |
| `sd quarantine stats` | 隔離ボールトの統計を表示 |

```bash
# 隔離されたファイルを一覧表示
sd quarantine list

# IDの最初の8文字でファイルを復元
sd quarantine restore a1b2c3d4

# 代替パスに復元
sd quarantine restore a1b2c3d4 --to /tmp/recovered/

# 特定のエントリを削除
sd quarantine delete a1b2c3d4

# すべてのエントリを削除（確認プロンプトあり）
sd quarantine delete-all

# 確認なしですべてを削除
sd quarantine delete-all --yes

# 隔離統計を表示
sd quarantine stats
```

## シグネチャ管理

脅威シグネチャの更新とインポートのコマンド。

| コマンド | 説明 |
|---------|-------------|
| `sd update` | シグネチャデータベースの更新を確認して適用 |
| `sd import <FILE>` | ブロックリストファイルからハッシュシグネチャをインポート |
| `sd import-clamav <FILES...>` | ClamAVシグネチャファイル（.cvd、.hdb、.hsb）をインポート |
| `sd info` | エンジンバージョン、シグネチャステータス、システム情報を表示 |

```bash
# シグネチャを更新
sd update

# ダウンロードせずに更新を確認
sd update --check-only

# 強制再ダウンロード
sd update --force

# カスタムハッシュファイルをインポート
sd import /path/to/hashes.txt

# ClamAVシグネチャをインポート
sd import-clamav main.cvd daily.cvd

# エンジン情報を表示
sd info
```

## 設定

エンジン設定と修復ポリシーを管理するコマンド。

| コマンド | 説明 |
|---------|-------------|
| `sd config show` | 現在の設定を表示 |
| `sd config set <KEY> <VALUE>` | 設定値を設定 |
| `sd config reset` | 設定をデフォルトにリセット |
| `sd policy show` | 修復ポリシーを表示 |
| `sd policy set <KEY> <VALUE>` | 修復ポリシー値を設定 |
| `sd policy reset` | 修復ポリシーをデフォルトにリセット |

```bash
# 設定を表示
sd config show

# スキャンスレッドを設定
sd config set scan.threads 8

# デフォルトにリセット
sd config reset

# 修復ポリシーを表示
sd policy show
```

詳細については[設定概要](/ja/sd/configuration/)と[設定リファレンス](/ja/sd/configuration/#reference)を参照してください。

## スケジュールスキャン

systemdタイマーまたはcronを通じた定期的なスケジュールスキャンを管理するコマンド。

| コマンド | 説明 |
|---------|-------------|
| `sd schedule add <PATH>` | 定期スケジュールスキャンを登録 |
| `sd schedule remove` | スケジュールスキャンを削除 |
| `sd schedule status` | 現在のスケジュールステータスを表示 |

```bash
# /homeの週次スキャンをスケジュール
sd schedule add /home --frequency weekly

# 日次スキャンをスケジュール
sd schedule add /var --frequency daily

# 利用可能な頻度: hourly、4h、12h、daily、weekly
sd schedule add /tmp --frequency 4h

# スケジュールを削除
sd schedule remove

# スケジュールステータスを確認
sd schedule status
```

## アラート＆Webhook

Webhookとメールを通じたアラート通知を設定するコマンド。

| コマンド | 説明 |
|---------|-------------|
| `sd webhook list` | 設定されたWebhookエンドポイントを一覧表示 |
| `sd webhook add <NAME> <URL>` | Webhookエンドポイントを追加 |
| `sd webhook remove <NAME>` | Webhookエンドポイントを削除 |
| `sd webhook test` | すべてのWebhookにテストアラートを送信 |
| `sd email-alert configure` | SMTPメールアラートを設定 |
| `sd email-alert test` | テストアラートメールを送信 |
| `sd email-alert send <NAME> <LEVEL> <PATH>` | カスタムアラートメールを送信 |

```bash
# Slack Webhookを追加
sd webhook add my-slack https://hooks.slack.com/services/... --format slack

# Discord Webhookを追加
sd webhook add my-discord https://discord.com/api/webhooks/... --format discord

# 汎用Webhookを追加
sd webhook add my-webhook https://example.com/webhook

# すべてのWebhookを一覧表示
sd webhook list

# すべてのWebhookをテスト
sd webhook test

# メールアラートを設定
sd email-alert configure

# メールアラートをテスト
sd email-alert test
```

## ネットワーク保護

DNSレベルの広告および悪意のあるドメインブロックのコマンド。

| コマンド | 説明 |
|---------|-------------|
| `sd adblock enable` | hostsファイルを通じたadblock保護を有効化 |
| `sd adblock disable` | adblock保護を無効化 |
| `sd adblock sync` | すべてのフィルターリストを再ダウンロード |
| `sd adblock stats` | adblockエンジン統計を表示 |
| `sd adblock check <URL>` | URLまたはドメインがブロックされているか確認 |
| `sd adblock log` | 最近のブロックされたエントリを表示 |
| `sd adblock add <NAME> <URL>` | カスタムフィルターリストを追加 |
| `sd adblock remove <NAME>` | フィルターリストを削除 |
| `sd dns-proxy` | フィルタリング付きのローカルDNSプロキシを起動 |

```bash
# adblockを有効化
sudo sd adblock enable

# DNSプロキシを起動
sudo sd dns-proxy --listen 127.0.0.1:53 --upstream 1.1.1.1:53
```

詳細については[Adblock](/ja/sd/network/#adblock)と[DNSプロキシ](/ja/sd/network/#dns-proxy)を参照してください。

## レポート

| コマンド | 説明 |
|---------|-------------|
| `sd report <OUTPUT>` | JSONスキャン結果からHTMLレポートを生成 |

```bash
# JSON出力でスキャン、次にHTMLレポートを生成
sd scan /home --json > results.json
sd report report.html --input results.json

# または--reportフラグを直接使用
sd scan /home --report /tmp/scan-report.html
```

## システム

エンジンメンテナンス、統合、セルフアップデートのコマンド。

| コマンド | 説明 |
|---------|-------------|
| `sd status` | デーモンステータスを表示（実行中/停止、PID、ブロックされた脅威） |
| `sd install-integration` | ファイルマネージャーの右クリックスキャン統合をインストール |
| `sd self-update` | エンジンバイナリの更新を確認して適用 |

```bash
# デーモンステータスを確認
sd status

# デスクトップ統合をインストール
sd install-integration

# エンジン更新を確認
sd self-update --check-only

# エンジン更新を適用
sd self-update
```

## コミュニティ

コミュニティ脅威インテリジェンス共有のコマンド。

| コマンド | 説明 |
|---------|-------------|
| `sd community status` | コミュニティ共有設定を表示 |
| `sd community enroll` | このマシンをコミュニティAPIに登録 |
| `sd community disable` | コミュニティ共有を無効化 |

```bash
# 登録ステータスを確認
sd community status

# コミュニティ共有に登録
sd community enroll

# 共有を無効化（認証情報は保持）
sd community disable
```

## 次のステップ

- [クイックスタートガイド](/ja/sd/getting-started/installation#quickstart)から5分でスキャンを開始
- [設定](/ja/sd/configuration/)を探索してエンジンの動作をカスタマイズ
- 継続的な保護のために[リアルタイム監視](../realtime/)をセットアップ
- [検出エンジン](/ja/sd/detection/)パイプラインについて学ぶ

---

## WASMプラグイン開発 {#plugins}

SDには[Wasmtime](https://wasmtime.dev/)を搭載したプラグインシステムが含まれており、WebAssembly（Rust、Go、C、AssemblyScriptなど）にコンパイルされる任意の言語で書かれたカスタムスキャナーで検出エンジンを拡張できます。プラグインは設定可能なリソース制限を持つサンドボックス化されたWASM環境で実行されます。

### アーキテクチャ

```
~/.sd/plugins/
  my-scanner/
    plugin.json          # Plugin manifest
    my_scanner.wasm      # Compiled WASM module
  another-plugin/
    plugin.json
    another_plugin.wasm
```

スキャンエンジンが起動すると、`PluginRegistry`はプラグインディレクトリを走査し、`plugin.json`を含むすべてのサブディレクトリを読み込み、WASMモジュールをコンパイルして、プラグインの`on_load`エクスポートを呼び出します。スキャン中、現在のファイルに`file_types`と`platforms`が一致する各プラグインが順次呼び出されます。

#### 実行フロー

1. **探索** -- `PluginRegistry`が`~/.sd/plugins/`内の`plugin.json`ファイルを検索
2. **コンパイル** -- Wasmtimeがfuelメータリングとメモリ制限付きで`.wasm`モジュールをコンパイル
3. **初期化** -- `on_load()`が呼び出され、`plugin_name()`と`plugin_version()`が読み取られる
4. **スキャン** -- 各ファイルに対して、`scan(ptr, len) -> score`がファイルデータと共に呼び出される
5. **レポート** -- プラグインは`report_finding()`を呼び出して脅威を登録するか、非ゼロスコアを返す

### プラグインマニフェスト（plugin.json）

すべてのプラグインディレクトリには、プラグインとそのサンドボックス制約を説明する`plugin.json`が必要です：

```json
{
  "name": "Example Scanner",
  "version": "0.1.0",
  "author": "sd",
  "description": "Example plugin that detects MALICIOUS_MARKER string",
  "wasm_file": "example_plugin.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
```

#### マニフェストフィールド

| フィールド | タイプ | 必須 | 説明 |
|-------|------|----------|-------------|
| `name` | `string` | はい | 人間が読めるプラグイン名 |
| `version` | `string` | はい | プラグインのセマンティックバージョン |
| `author` | `string` | はい | プラグインの作者または組織 |
| `description` | `string` | はい | プラグインが検出するものの簡単な説明 |
| `wasm_file` | `string` | はい | コンパイルされたWASMモジュールのファイル名（プラグインディレクトリからの相対パス） |
| `platforms` | `string[]` | はい | ターゲットプラットフォーム：`"linux"`、`"macos"`、`"windows"`、または`"all"` |
| `file_types` | `string[]` | はい | 検査するファイルタイプ：`"pe"`、`"elf"`、`"macho"`、`"pdf"`、または`"all"` |
| `min_engine_version` | `string` | はい | 必要なSDエンジンの最小バージョン |
| `permissions.network` | `boolean` | いいえ | プラグインがネットワークにアクセスできるか（デフォルト：`false`） |
| `permissions.filesystem` | `boolean` | いいえ | プラグインがWASI経由でホストファイルシステムにアクセスできるか（デフォルト：`false`） |
| `permissions.max_memory_mb` | `integer` | いいえ | MiB単位の最大リニアメモリ（デフォルト：`64`） |
| `permissions.max_exec_ms` | `integer` | いいえ | ms単位の最大ウォールクロック実行時間（デフォルト：`5000`） |

### 必須WASMエクスポート

WASMモジュールは以下の関数をエクスポートする必要があります：

#### `scan(ptr: i32, len: i32) -> i32`

メインスキャンエントリポイント。ゲストメモリ内のファイルデータへのポインタと長さを受け取ります。0から100の脅威スコアを返します：

- `0` = クリーン
- `1-29` = 情報提供
- `30-59` = 疑わしい
- `60-100` = 悪意のある

#### `memory`

モジュールはホストがファイルデータを書き込み、結果を読み取れるように`memory`としてリニアメモリをエクスポートする必要があります。

### オプションWASMエクスポート

| エクスポート | シグネチャ | 説明 |
|--------|-----------|-------------|
| `on_load() -> i32` | `() -> i32` | コンパイル後に1回呼び出される。成功時は`0`を返す。 |
| `plugin_name(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | プラグイン名をバッファに書き込む。実際の長さを返す。 |
| `plugin_version(buf: i32, len: i32) -> i32` | `(i32, i32) -> i32` | プラグインバージョンをバッファに書き込む。実際の長さを返す。 |
| `alloc(size: i32) -> i32` | `(i32) -> i32` | `size`バイトのゲストメモリを割り当てる。ポインタを返す。 |

### プラグインが使用できるホスト関数

ホストは`"env"`名前空間でこれらの関数を提供します：

#### `report_finding(name_ptr, name_len, score, detail_ptr, detail_len)`

脅威の検出を報告します。1回のスキャン中に複数回呼び出すことができます。

- `name_ptr` / `name_len` -- 脅威名文字列のポインタと長さ（例：`"Trojan.Marker"`）
- `score` -- 脅威スコア（0-100、クランプされる）
- `detail_ptr` / `detail_len` -- 詳細文字列のポインタと長さ

#### `log_message(level, msg_ptr, msg_len)`

エンジンのトレーシングシステムにログメッセージを書き込みます。

- `level` -- `0`=trace、`1`=debug、`2`=info、`3`=warn、`4`=error
- `msg_ptr` / `msg_len` -- メッセージ文字列のポインタと長さ

#### `get_file_path(buf_ptr, buf_len) -> actual_len`

スキャンされているファイルのパスをゲストバッファに読み込みます。

#### `get_file_type(buf_ptr, buf_len) -> actual_len`

検出されたファイルタイプ（例：`"pe"`、`"elf"`、`"pdf"`）をゲストバッファに読み込みます。

### PluginFinding構造体

プラグインが検出を報告すると（`report_finding()`経由または非ゼロスコアを返すことで）、エンジンは`PluginFinding`を作成します：

```rust
pub struct PluginFinding {
    pub plugin_name: String,   // Name of the plugin
    pub threat_name: String,   // e.g. "Trojan.Marker"
    pub score: u32,            // 0-100
    pub detail: String,        // Free-form detail string
}
```

プラグインが非ゼロスコアを返しても`report_finding()`を呼び出さない場合、エンジンは自動的に検出を合成します：

```
threat_name: "Plugin.<plugin_name>"
detail: "Plugin '<name>' returned threat score <score>"
```

### 開発ワークフロー

#### 1. プラグインディレクトリの作成

```bash
mkdir -p ~/.sd/plugins/my-scanner
```

#### 2. マニフェストの作成

```bash
cat > ~/.sd/plugins/my-scanner/plugin.json << 'EOF'
{
  "name": "My Custom Scanner",
  "version": "0.1.0",
  "author": "your-name",
  "description": "Detects custom threat patterns",
  "wasm_file": "my_scanner.wasm",
  "platforms": ["all"],
  "file_types": ["all"],
  "min_engine_version": "0.1.0",
  "permissions": {
    "network": false,
    "filesystem": false,
    "max_memory_mb": 64,
    "max_exec_ms": 5000
  }
}
EOF
```

#### 3. プラグインの作成（Rust例）

新しいRustライブラリプロジェクトを作成：

```bash
cargo new --lib my-scanner
cd my-scanner
```

`Cargo.toml`に追加：

```toml
[lib]
crate-type = ["cdylib"]

[profile.release]
opt-level = "s"
lto = true
```

`src/lib.rs`を作成：

```rust
// Host function imports
extern "C" {
    fn report_finding(
        name_ptr: *const u8, name_len: u32,
        score: u32,
        detail_ptr: *const u8, detail_len: u32,
    );
    fn log_message(level: u32, msg_ptr: *const u8, msg_len: u32);
}

#[no_mangle]
pub extern "C" fn on_load() -> i32 {
    let msg = b"My Custom Scanner loaded";
    unsafe { log_message(2, msg.as_ptr(), msg.len() as u32) };
    0 // success
}

#[no_mangle]
pub extern "C" fn scan(ptr: *const u8, len: u32) -> i32 {
    let data = unsafe { core::slice::from_raw_parts(ptr, len as usize) };

    // Example: look for a known malicious marker
    let marker = b"MALICIOUS_MARKER";
    if data.windows(marker.len()).any(|w| w == marker) {
        let name = b"Custom.MaliciousMarker";
        let detail = b"Found MALICIOUS_MARKER string in file data";
        unsafe {
            report_finding(
                name.as_ptr(), name.len() as u32,
                85,
                detail.as_ptr(), detail.len() as u32,
            );
        }
        return 85;
    }

    0 // clean
}
```

#### 4. WASMへのコンパイル

```bash
rustup target add wasm32-wasip1
cargo build --release --target wasm32-wasip1
cp target/wasm32-wasip1/release/my_scanner.wasm ~/.sd/plugins/my-scanner/
```

#### 5. プラグインのテスト

```bash
# Create a test file with the marker
echo "MALICIOUS_MARKER" > /tmp/test-marker.txt

# Scan with debug logging to see plugin activity
sd --log-level debug scan /tmp/test-marker.txt
```

::: tip
プラグインの読み込みと実行の詳細なメッセージ（fuelの消費量やメモリ使用量を含む）を確認するには`--log-level debug`を使用してください。
:::

### サンドボックスセキュリティ

プラグインは以下の制約を持つWasmtimeサンドボックス内で実行されます：

| 制約 | 実施方法 |
|-----------|-------------|
| **メモリ制限** | マニフェストの`max_memory_mb`；WasmtimeがリニアメモリのキャップをEnforce |
| **CPU制限** | `max_exec_ms`をfuelユニットに変換；fuelが切れたら実行を停止 |
| **ネットワーク** | デフォルトで無効；`permissions.network: true`が必要 |
| **ファイルシステム** | デフォルトで無効；`permissions.filesystem: true`が必要（WASIプリオープン） |
| **プラットフォームチェック** | `platforms`が一致しないプラグインはロード時にスキップ |
| **ファイルタイプフィルター** | `file_types`が一致しないプラグインはファイルごとにスキップ |

::: warning
`network: true`または`filesystem: true`の場合でも、WASIサンドボックスは特定のディレクトリやエンドポイントへのアクセスを制限します。これらの権限は意図の宣言であり、無制限のアクセス付与ではありません。
:::

### ホットリロード

新しいプラグインディレクトリを`~/.sd/plugins/`にドロップすると、次のスキャンでレジストリがそれを検出します。デーモンの場合は`sd update`を呼び出すかデーモンを再起動することでリロードをトリガーできます。

### 次のステップ

- リポジトリの[サンプルプラグイン](https://github.com/sylvode/sd/tree/main/crates/plugins/examples/example-plugin)を確認
- プラグインの検出がどのように集約されるかを理解するために[検出エンジン](/ja/sd/detection/)パイプラインについて学ぶ
- 利用可能なすべてのコマンドについては[CLIリファレンス](/ja/sd/cli/)を参照

---

## デスクトップアプリケーション（GUI） {#gui}

SDには**Tauri 2**（Rustバックエンド）と**Vue 3**（TypeScriptフロントエンド）で構築されたクロスプラットフォームデスクトップアプリケーションが含まれています。GUIはコマンドラインを必要とせず、すべてのコアエンジン機能へのビジュアルインターフェースを提供します。

### アーキテクチャ

```
+----------------------------------------------+
|              SD Desktop App               |
|                                               |
|   Vue 3 Frontend          Tauri 2 Backend     |
|   (Vite + TypeScript)     (Rust + IPC)        |
|                                               |
|   +------------------+   +-----------------+  |
|   | Dashboard        |<->| scan_path()     |  |
|   | File Scanner     |   | scan_directory()|  |
|   | Quarantine Mgmt  |   | get_config()    |  |
|   | Config Editor    |   | save_config()   |  |
|   | Signature Update |   | update_sigs()   |  |
|   | Alert History    |   | get_alerts()    |  |
|   | Adblock Panel    |   | adblock_*()     |  |
|   | Monitor Control  |   | start/stop()    |  |
|   +------------------+   +-----------------+  |
|                                               |
|   System Tray Icon (32x32)                    |
+----------------------------------------------+
```

TauriバックエンドはVueフロントエンドがスキャンエンジン、隔離ボールト、シグネチャデータベース、adblockフィルターエンジンと対話するために呼び出す18のIPCコマンドを公開します。すべての重い処理（スキャン、YARAマッチング、ハッシュルックアップ）はRustで実行され、フロントエンドはレンダリングのみを担当します。

### 機能

#### リアルタイムダッシュボード

ダッシュボードはひと目でわかるセキュリティ状態を表示します：

- **総スキャン数**
- **見つかった脅威**の件数
- **隔離されたファイル**の件数
- **最終スキャン時刻**
- **監視ステータス**（アクティブ/非アクティブ）
- **スキャン履歴チャート**（過去7日間）
- **最近の脅威**リスト（パス、脅威名、重大度レベル）

<!-- Screenshot placeholder: dashboard.png -->

#### ドラッグアンドドロップスキャン

アプリケーションウィンドウにファイルまたはフォルダーをドロップして即座にスキャンを開始できます。結果は、パス、脅威レベル、検出タイプ、脅威名、スキャン時刻の列を含むソート可能なテーブルに表示されます。

<!-- Screenshot placeholder: scan-results.png -->

#### 隔離管理

ビジュアルインターフェースで隔離されたファイルを表示、復元、削除：

- ID、元のパス、脅威名、日付、ファイルサイズを含むソート可能なテーブル
- ワンクリックで元の場所に復元
- ワンクリックで完全削除
- ボールト統計（総ファイル数、総サイズ、最古/最新エントリ）

#### 設定エディター

フォームベースのインターフェースですべてのエンジン設定を編集できます。変更は`~/.sd/config.json`に書き込まれ、次のスキャンから有効になります。

#### シグネチャの更新

GUIからシグネチャデータベースの更新をトリガーします。バックエンドは最新のマニフェストをダウンロードし、SHA-256整合性を確認して更新をインストールします。エンジンは新しいシグネチャで自動的に再初期化されます。

#### adblockパネル

広告および悪意のあるドメインブロッキングを管理：

- adblock保護を有効/無効化
- フィルターリストを同期
- 個別ドメインをチェック
- ブロックログを表示（最新50エントリ）
- リスト設定と統計を表示

#### システムトレイ

SDは永続的なアイコンでシステムトレイに常駐し、以下への素早いアクセスを提供します：

- メインウィンドウを開く
- リアルタイム監視の開始/停止
- デーモンのステータスを確認
- クイックスキャンをトリガー
- アプリケーションを終了

::: tip
システムトレイアイコンは32x32ピクセルで設定されています。高DPIディスプレイでは、Tauriが自動的に`128x128@2x.png`バリアントを使用します。
:::

### ソースからのビルド

#### 前提条件

- **Rust** 1.85.0以降
- **Node.js** 18以降（npm付き）
- **システム依存関係**（Linux）：

```bash
# Debian/Ubuntu
sudo apt install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf

# Fedora
sudo dnf install -y webkit2gtk4.1-devel libappindicator-gtk3-devel librsvg2-devel
```

#### 開発モード

ホットリロードでフロントエンド開発サーバーとTauriバックエンドを一緒に実行：

```bash
cd gui
npm install
npm run tauri dev
```

これにより以下が起動します：
- `http://localhost:1420`のVite開発サーバー
- 開発URLを読み込むTauriバックエンド

#### 本番ビルド

配布可能なアプリケーションバンドルをビルド：

```bash
cd gui
npm install
npm run tauri build
```

ビルド出力はプラットフォームによって異なります：

| プラットフォーム | 出力 |
|----------|--------|
| Linux | `src-tauri/target/release/bundle/`内の`.deb`、`.AppImage`、`.rpm` |
| macOS | `src-tauri/target/release/bundle/`内の`.dmg`、`.app` |
| Windows | `src-tauri\target\release\bundle\`内の`.msi`、`.exe` |

### アプリケーション設定

Tauriアプリは`gui/src-tauri/tauri.conf.json`で設定されます：

```json
{
  "productName": "SD",
  "version": "0.1.0",
  "identifier": "com.prxsd.app",
  "app": {
    "windows": [
      {
        "title": "SD Antivirus",
        "width": 1200,
        "height": 800,
        "minWidth": 900,
        "minHeight": 600,
        "center": true,
        "resizable": true
      }
    ],
    "trayIcon": {
      "id": "main-tray",
      "iconPath": "icons/32x32.png",
      "tooltip": "SD Antivirus"
    }
  }
}
```

### IPCコマンド

バックエンドはフロントエンドにこれらのTauriコマンドを公開します：

| コマンド | 説明 |
|---------|-------------|
| `scan_path` | ファイルまたはディレクトリをスキャンして結果を返す |
| `scan_directory` | ディレクトリを再帰的にスキャン |
| `start_monitor` | リアルタイム監視を検証して開始 |
| `stop_monitor` | 監視デーモンを停止 |
| `get_quarantine_list` | すべての隔離エントリを一覧表示 |
| `restore_quarantine` | IDで隔離されたファイルを復元 |
| `delete_quarantine` | IDで隔離エントリを削除 |
| `get_config` | 現在のスキャン設定を読み取る |
| `save_config` | スキャン設定をディスクに書き込む |
| `get_engine_info` | エンジンバージョン、シグネチャ数、YARAルール数を取得 |
| `update_signatures` | 最新のシグネチャをダウンロードしてインストール |
| `get_alert_history` | 監査ログからアラート履歴を読み取る |
| `get_dashboard_stats` | ダッシュボード統計を集計 |
| `get_adblock_stats` | adblockのステータスとルール数を取得 |
| `adblock_enable` | ホストファイルの広告ブロッキングを有効化 |
| `adblock_disable` | ホストファイルの広告ブロッキングを無効化 |
| `adblock_sync` | フィルターリストを再ダウンロード |
| `adblock_check` | ドメインがブロックされているか確認 |
| `get_adblock_log` | 最近のブロックログエントリを読み取る |

### データディレクトリ

GUIはCLIと同じ`~/.sd/`データディレクトリを使用します。GUIで行った設定変更は`sd`コマンドからも見え、その逆も同様です。

::: warning
GUIとCLIは同じスキャンエンジン状態を共有します。`sd daemon`経由でデーモンが実行中の場合、GUIの「監視を開始」ボタンは準備状況を検証しますが、実際の監視はデーモンプロセスが処理します。同じファイルに対してGUIスキャナーとデーモンスキャナーを同時に実行しないようにしてください。
:::

### テックスタック

| コンポーネント | テクノロジー |
|-----------|-----------|
| バックエンド | Tauri 2、Rust |
| フロントエンド | Vue 3、TypeScript、Vite 6 |
| IPC | Tauriコマンドプロトコル |
| トレイ | Tauriトレイプラグイン |
| バンドラー | Tauriバンドラー（deb/AppImage/dmg/msi） |
| APIバインディング | `@tauri-apps/api` v2 |

### 次のステップ

- [インストールガイド](/ja/sd/getting-started/installation)に従ってSDをインストール
- スクリプトと自動化のための[CLI](/ja/sd/cli/)について学ぶ
- [設定リファレンス](/ja/sd/configuration/#reference)経由でエンジンを設定
- [WASMプラグイン](#plugins)で検出を拡張
