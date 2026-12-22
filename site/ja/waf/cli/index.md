---
title: CLIコマンドリファレンス
description: "すべてのWAF CLIコマンドとサブコマンドの完全リファレンス。サーバー管理、ルール操作、CrowdSec統合、ボット検出。"
---
# CLIコマンドリファレンス

`waf`コマンドラインインターフェースはサーバー管理、ルール操作、CrowdSec統合、ボット検出のためのコマンドを提供します。

## グローバルオプション

| フラグ | デフォルト | 説明 |
|------|---------|-------------|
| `-c, --config <FILE>` | `configs/default.toml` | TOMLコンフィグファイルへのパス |

```bash
waf -c /etc/waf/config.toml <COMMAND>
```

## サーバーコマンド

| コマンド | 説明 |
|---------|-------------|
| `waf run` | リバースプロキシ + 管理APIを起動（無期限ブロック） |
| `waf migrate` | データベースマイグレーションのみ実行 |
| `waf seed-admin` | デフォルト管理ユーザー（admin/admin）を作成 |

```bash
# Start the server
waf -c configs/default.toml run

# Run migrations before first start
waf -c configs/default.toml migrate

# Create admin user
waf -c configs/default.toml seed-admin
```

::: tip
初回セットアップでは、`run`の前に`migrate`と`seed-admin`を実行してください。以降の起動では`run`のみ必要です -- マイグレーションは自動的にチェックされます。
:::

## ルール管理

検出ルールを管理するコマンド。すべてのルールコマンドは設定されたルールディレクトリで動作します。

| コマンド | 説明 |
|---------|-------------|
| `waf rules list` | ロードされているすべてのルールをリスト |
| `waf rules list --category <CAT>` | カテゴリでルールをフィルタリング |
| `waf rules list --source <SRC>` | ソースでルールをフィルタリング |
| `waf rules info <RULE-ID>` | ルールの詳細情報を表示 |
| `waf rules enable <RULE-ID>` | 無効なルールを有効化 |
| `waf rules disable <RULE-ID>` | ルールを無効化 |
| `waf rules reload` | ディスクからすべてのルールをホットリロード |
| `waf rules validate <PATH>` | ルールファイルの正確性を検証 |
| `waf rules import <PATH\|URL>` | ファイルまたはURLからルールをインポート |
| `waf rules export [--format yaml]` | 現在のルールセットをエクスポート |
| `waf rules update` | リモートソースから最新ルールを取得 |
| `waf rules search <QUERY>` | 名前または説明でルールを検索 |
| `waf rules stats` | ルール統計を表示 |

### サンプル

```bash
# List all SQL injection rules
waf rules list --category sqli

# List OWASP CRS rules
waf rules list --source owasp

# Show details for a specific rule
waf rules info CRS-942100

# Disable a rule causing false positives
waf rules disable CRS-942100

# Hot-reload after editing rules
waf rules reload

# Validate custom rules before deploying
waf rules validate rules/custom/myapp.yaml

# Import rules from a URL
waf rules import https://example.com/rules/custom.yaml

# Export all rules as YAML
waf rules export --format yaml > all-rules.yaml

# View statistics
waf rules stats
```

## ルールソース管理

リモートルールソースを管理するコマンド。

| コマンド | 説明 |
|---------|-------------|
| `waf sources list` | 設定されたルールソースをリスト |
| `waf sources add <NAME> <URL>` | リモートルールソースを追加 |
| `waf sources remove <NAME>` | ルールソースを削除 |
| `waf sources update [NAME]` | 特定のソース（またはすべて）から最新を取得 |
| `waf sources sync` | すべてのリモートソースを同期 |

### サンプル

```bash
# List all sources
waf sources list

# Add a custom source
waf sources add my-rules https://example.com/rules/latest.yaml

# Sync all sources
waf sources sync

# Update a specific source
waf sources update owasp-crs
```

## CrowdSec統合

CrowdSec脅威インテリジェンス統合を管理するコマンド。

| コマンド | 説明 |
|---------|-------------|
| `waf crowdsec status` | CrowdSec統合ステータスを表示 |
| `waf crowdsec decisions` | LAPIからのアクティブな決定をリスト |
| `waf crowdsec test` | LAPI接続をテスト |
| `waf crowdsec setup` | インタラクティブなCrowdSecセットアップウィザード |

### サンプル

```bash
# Check integration status
waf crowdsec status

# List active block/captcha decisions
waf crowdsec decisions

# Test connectivity to CrowdSec LAPI
waf crowdsec test

# Run the setup wizard
waf crowdsec setup
```

## ボット検出

ボット検出ルールを管理するコマンド。

| コマンド | 説明 |
|---------|-------------|
| `waf bot list` | 既知のボットシグネチャをリスト |
| `waf bot add <PATTERN> [--action ACTION]` | ボット検出パターンを追加 |
| `waf bot remove <PATTERN>` | ボット検出パターンを削除 |
| `waf bot test <USER-AGENT>` | ユーザーエージェントをボットルールでテスト |

### サンプル

```bash
# List all bot signatures
waf bot list

# Add a new bot pattern
waf bot add "(?i)my-bad-bot" --action block

# Add a bot pattern in log-only mode
waf bot add "(?i)suspicious-crawler" --action log

# Test a user-agent string
waf bot test "Mozilla/5.0 (compatible; Googlebot/2.1)"

# Remove a bot pattern
waf bot remove "(?i)my-bad-bot"
```

## 使用パターン

### 初回セットアップ

```bash
# 1. Run migrations
waf -c configs/default.toml migrate

# 2. Create admin user
waf -c configs/default.toml seed-admin

# 3. Start the server
waf -c configs/default.toml run
```

### ルールメンテナンスワークフロー

```bash
# 1. Check for upstream rule updates
waf rules update

# 2. Validate after update
waf rules validate rules/

# 3. Review changes
waf rules stats

# 4. Hot-reload
waf rules reload
```

### CrowdSec統合セットアップ

```bash
# 1. Run the setup wizard
waf crowdsec setup

# 2. Test connectivity
waf crowdsec test

# 3. Verify decisions are flowing
waf crowdsec decisions
```

## 次のステップ

- [クイックスタート](/ja/waf/getting-started/installation#quickstart) -- WAFを始める
- [ルールエンジン](/ja/waf/rules/) -- 検出パイプラインを理解する
- [設定リファレンス](/ja/waf/configuration/#reference) -- すべての設定キー
