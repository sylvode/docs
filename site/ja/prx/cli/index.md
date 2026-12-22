---
title: CLI リファレンス
description: prx コマンドラインインターフェースの完全なリファレンス。
---
# CLI リファレンス

`prx` バイナリは、対話型チャット、デーモン管理、チャネル管理、システム診断など、PRX のすべての操作の単一エントリポイントです。

## グローバルフラグ

以下のフラグはすべてのサブコマンドで使用できます。

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 設定ファイルのパス |
| `--log-level` | `-l` | `info` | ログの詳細度: `trace`, `debug`, `info`, `warn`, `error` |
| `--no-color` | | `false` | カラー出力を無効化 |
| `--quiet` | `-q` | `false` | 重要でない出力を抑制 |
| `--help` | `-h` | | ヘルプ情報を表示 |
| `--version` | `-V` | | バージョンを表示 |

## コマンド

| コマンド | 説明 |
|---------|-------------|
| [`prx agent`](#agent) | シングルターン LLM インタラクション（パイプ対応） |
| [`prx chat`](#chat) | ストリーミングと履歴機能付きのリッチなターミナルチャット |
| [`prx daemon`](#daemon) | 完全な PRX ランタイムの起動（ゲートウェイ + チャネル + cron + 進化） |
| [`prx gateway`](#gateway) | スタンドアロン HTTP/WebSocket ゲートウェイサーバー |
| [`prx onboard`](#onboard) | 対話型セットアップウィザード |
| [`prx channel`](#channel) | チャネル管理（一覧、追加、削除、起動、診断） |
| [`prx cron`](#cron) | cron タスク管理（一覧、追加、削除、一時停止、再開） |
| [`prx evolution`](#evolution) | 自己進化操作（ステータス、履歴、設定、トリガー） |
| [`prx auth`](#auth) | OAuth プロファイル管理（ログイン、更新、ログアウト） |
| [`prx config`](#config) | 設定操作（スキーマ、分割、マージ、取得、設定） |
| [`prx doctor`](#doctor) | システム診断（デーモンヘルス、チャネルステータス、モデル可用性） |
| [`prx service`](#service) | systemd/OpenRC サービス管理（インストール、起動、停止、ステータス） |
| [`prx skills`](#skills) | スキル管理（一覧、インストール、削除） |
| `prx status` | システムステータスダッシュボード |
| `prx models refresh` | プロバイダーモデルカタログの更新 |
| `prx providers` | サポートされているすべての LLM プロバイダーの一覧 |
| `prx completions` | シェル補完の生成（bash, zsh, fish） |

## クイックサンプル

```bash
# 初回セットアップ
prx onboard

# 対話型チャットの開始
prx chat

# シングルターンクエリ（スクリプト対応）
echo "Summarize this file" | prx agent -f report.pdf

# すべてのサービスを含むデーモンの起動
prx daemon

# システムヘルスの確認
prx doctor
```

## シェル補完

シェルの補完を生成してプロファイルに追加します：

```bash
# Bash
prx completions bash > ~/.local/share/bash-completion/completions/prx

# Zsh
prx completions zsh > ~/.zfunc/_prx

# Fish
prx completions fish > ~/.config/fish/completions/prx.fish
```

## 環境変数

PRX は以下の環境変数を認識します（設定ファイルの値をオーバーライドします）：

| 変数 | 説明 |
|----------|-------------|
| `PRX_CONFIG` | 設定ファイルのパス（`--config` と同等） |
| `PRX_LOG` | ログレベル（`--log-level` と同等） |
| `PRX_DATA_DIR` | データディレクトリ（デフォルト: `~/.local/share/prx`） |
| `ANTHROPIC_API_KEY` | Anthropic プロバイダーの API キー |
| `OPENAI_API_KEY` | OpenAI プロバイダーの API キー |
| `GOOGLE_API_KEY` | Google Gemini プロバイダーの API キー |

## 関連ドキュメント

- [設定の概要](/ja/prx/config/) -- 設定ファイルの形式とオプション
- [はじめに](/ja/prx/getting-started/installation) -- インストール手順
- [トラブルシューティング](/ja/prx/troubleshooting/) -- よくあるエラーと解決方法

---

## prx onboard {#onboard}

セットアップウィザードを実行して PRX を初回設定します。ウィザードはプロバイダーの選択、API キーの設定、チャネルの設定、基本的な環境設定を案内します。

### 使い方

```bash
prx onboard [OPTIONS]
```

### オプション

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--quick` | `-q` | `false` | クイックモード -- 最小限のプロンプト、適切なデフォルト値 |
| `--provider` | `-P` | | プロバイダーを事前選択（プロバイダー選択ステップをスキップ） |
| `--config` | `-c` | `~/.config/prx/config.toml` | 設定ファイルの出力パス |
| `--force` | `-f` | `false` | 既存の設定ファイルを上書き |
| `--non-interactive` | | `false` | 非対話型モード（`--provider` と環境変数のキーが必要） |

### ウィザードのステップ

対話型ウィザードは以下のステップを案内します：

1. **プロバイダーの選択** -- 主要な LLM プロバイダーを選択（Anthropic、OpenAI、Ollama など）
2. **API キーの設定** -- API キーの入力と検証
3. **モデルの選択** -- 選択したプロバイダーからデフォルトモデルを選択
4. **チャネルのセットアップ**（任意） -- 1 つ以上のメッセージングチャネルを設定
5. **メモリバックエンド** -- 会話メモリの保存先を選択（markdown、SQLite、PostgreSQL）
6. **セキュリティ** -- ペアリングコードとサンドボックスの設定
7. **設定の確認** -- 生成された設定をプレビューして確認

### 使用例

```bash
# 完全な対話型ウィザード
prx onboard

# Anthropic でクイックセットアップ
prx onboard --quick --provider anthropic

# 非対話型（環境変数から API キー）
export ANTHROPIC_API_KEY="sk-ant-..."
prx onboard --non-interactive --provider anthropic

# カスタムパスに設定を書き込み
prx onboard --config /etc/prx/config.toml

# ウィザードを再実行（既存の設定を上書き）
prx onboard --force
```

### クイックモード

クイックモード（`--quick`）はオプションのステップをスキップし、適切なデフォルト値を使用します：

- メモリバックエンド: SQLite
- セキュリティ: サンドボックス有効、ペアリング不要
- チャネル: なし（後で `prx channel add` で追加）
- 進化: 無効（後で設定で有効化）

動作する設定を最も手早く取得する方法です：

```bash
prx onboard --quick --provider ollama
```

### セットアップ後

オンボーディング完了後、以下を実行できます：

```bash
# 設定の検証
prx doctor

# チャットの開始
prx chat

# チャネルの追加
prx channel add

# 完全なデーモンの起動
prx daemon
```

### 関連ドキュメント

- [はじめに](/ja/prx/getting-started/quickstart) -- クイックスタートガイド
- [設定の概要](/ja/prx/config/) -- 設定ファイルの形式とオプション
- [prx config](#config) -- 初回セットアップ後の設定変更
- [prx channel](#channel) -- オンボーディング後のチャネル追加

---

## prx agent {#agent}

シングルターンの LLM インタラクションを実行します。エージェントは 1 つのプロンプトを処理し、レスポンスを返して終了します。スクリプト、パイプ、他のツールとの統合向けに設計されています。

### 使い方

```bash
prx agent [OPTIONS] [PROMPT]
```

`PROMPT` を省略すると、stdin から入力を読み取ります。

### オプション

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--provider` | `-P` | 設定のデフォルト | 使用する LLM プロバイダー |
| `--model` | `-m` | プロバイダーのデフォルト | モデル識別子 |
| `--system` | `-s` | | カスタムシステムプロンプト |
| `--file` | `-f` | | プロンプトコンテキストにファイルを添付 |
| `--no-tools` | | `false` | ツールの使用を無効化 |
| `--no-memory` | | `false` | メモリの読み書きを無効化 |
| `--json` | `-j` | `false` | 生の JSON レスポンスを出力 |
| `--temperature` | `-t` | プロバイダーのデフォルト | サンプリング温度（0.0 - 2.0） |
| `--max-tokens` | | プロバイダーのデフォルト | レスポンスの最大トークン数 |
| `--timeout` | | `120` | タイムアウト（秒） |

### 使用例

```bash
# 簡単な質問
prx agent "What is the capital of France?"

# 分析のためにコンテンツをパイプ
cat error.log | prx agent "Summarize these errors"

# ファイルを添付
prx agent -f report.pdf "Summarize the key findings"

# 特定のモデルを使用
prx agent -P anthropic -m claude-sonnet-4-20250514 "Explain quantum entanglement"

# スクリプト用の JSON 出力
prx agent --json "List 5 programming languages" | jq '.content'

# 他のコマンドとの連携
git diff HEAD~1 | prx agent "Write a commit message for this diff"
```

### stdin と引数

プロンプトは位置引数または stdin で指定できます。両方が存在する場合は連結されます（stdin のコンテンツが先、引数が指示として続く）。

```bash
# 引数のみ
prx agent "Hello"

# stdin のみ
echo "Hello" | prx agent

# 両方: stdin がコンテキスト、引数が指示
cat data.csv | prx agent "Find anomalies in this dataset"
```

### ファイル添付

`--file` フラグはプロンプトコンテキストにファイルの内容を追加します。複数のファイルを添付できます：

```bash
prx agent -f src/main.rs -f src/lib.rs "Review this code for bugs"
```

サポートされるファイルタイプには、テキストファイル、PDF、画像（ビジョン対応モデルの場合）、一般的なドキュメント形式が含まれます。

### 終了コード

| コード | 意味 |
|------|---------|
| `0` | 成功 |
| `1` | 一般エラー（無効な設定、ネットワーク障害） |
| `2` | タイムアウト超過 |
| `3` | プロバイダーエラー（レート制限、認証失敗） |

### 関連ドキュメント

- [prx chat](#chat) -- 対話型マルチターンチャット
- [プロバイダーの概要](/ja/prx/providers/) -- サポートされている LLM プロバイダー
- [ツールの概要](/ja/prx/tools/) -- エージェント実行中に使用可能なツール

---

## prx chat {#chat}

ストリーミングレスポンス、会話履歴、完全なツールアクセスを備えた対話型チャットセッションをターミナルで開始します。

### 使い方

```bash
prx chat [OPTIONS]
```

### オプション

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--provider` | `-P` | 設定のデフォルト | 使用する LLM プロバイダー（例: `anthropic`, `openai`, `ollama`） |
| `--model` | `-m` | プロバイダーのデフォルト | モデル識別子（例: `claude-sonnet-4-20250514`, `gpt-4o`） |
| `--system` | `-s` | | カスタムシステムプロンプト（設定を上書き） |
| `--session` | `-S` | 新規セッション | 名前付きセッションを再開 |
| `--no-tools` | | `false` | このセッションでツールの使用を無効化 |
| `--no-memory` | | `false` | メモリの読み書きを無効化 |
| `--no-stream` | | `false` | ストリーミングの代わりに完全なレスポンスを待つ |
| `--max-turns` | | 無制限 | 自動終了までの最大会話ターン数 |
| `--temperature` | `-t` | プロバイダーのデフォルト | サンプリング温度（0.0 - 2.0） |

### 対話型操作

チャットセッション内で以下のキーボードショートカットが使用できます：

| キー | アクション |
|-----|--------|
| `Enter` | メッセージを送信 |
| `Shift+Enter` または `\` の後に `Enter` | 改行（マルチライン入力） |
| `Up` / `Down` | メッセージ履歴のナビゲーション |
| `Ctrl+C` | 現在の生成をキャンセル |
| `Ctrl+D` | チャットセッションを終了 |
| `Ctrl+L` | 画面をクリア |

### スラッシュコマンド

チャット入力で直接入力するコマンドです：

| コマンド | 説明 |
|---------|-------------|
| `/help` | 使用可能なコマンドを表示 |
| `/model <name>` | セッション中にモデルを切り替え |
| `/provider <name>` | セッション中にプロバイダーを切り替え |
| `/system <prompt>` | システムプロンプトを更新 |
| `/clear` | 会話履歴をクリア |
| `/save [name]` | 現在のセッションを保存 |
| `/load <name>` | 保存済みセッションを読み込み |
| `/sessions` | 保存済みセッションの一覧 |
| `/tools` | 使用可能なツールの一覧 |
| `/exit` | チャットを終了 |

### 使用例

```bash
# デフォルトで開始
prx chat

# 特定のモデルを使用
prx chat --provider anthropic --model claude-sonnet-4-20250514

# 前回のセッションを再開
prx chat --session project-planning

# ローカルモデルで簡単な質問
prx chat --provider ollama --model llama3

# 10 ターンに制限（スクリプト化されたワークフローに便利）
prx chat --max-turns 10
```

### セッション管理

チャットセッションは終了時に自動的に保存されます。各セッションには以下が記録されます：

- 会話メッセージ（ユーザー + アシスタント）
- ツール呼び出しと結果
- 使用したプロバイダーとモデル
- タイムスタンプと所要時間

セッションは PRX データディレクトリ（デフォルトは `~/.local/share/prx/sessions/`）に保存されます。

```bash
# すべてのセッションを一覧
prx chat --session ""  # 空の名前でセッション一覧を表示

# 名前で再開
prx chat --session my-project
```

### マルチライン入力

長いプロンプトにはマルチラインモードを使用します。`Shift+Enter` を押すと送信せずに改行が挿入されます。プロンプトインジケーターが `>` から `...` に変わり、マルチラインモードであることを示します。

または、ファイルから入力をパイプすることもできます：

```bash
# チャットは対話的に開き、ファイルの内容が最初のメッセージとなります
prx chat < prompt.txt
```

### プロバイダーとモデルのオーバーライド

`--provider` と `--model` フラグは、セッション中に設定ファイルのデフォルトをオーバーライドします。スラッシュコマンドを使用してセッション中に切り替えることもできます。

```bash
# OpenAI で開始し、会話中に Anthropic に切り替え
prx chat --provider openai
# チャット内: /provider anthropic
# チャット内: /model claude-sonnet-4-20250514
```

### 関連ドキュメント

- [prx agent](#agent) -- 非対話型シングルターンモード
- [プロバイダーの概要](/ja/prx/providers/) -- サポートされている LLM プロバイダー
- [メモリの概要](/ja/prx/memory/) -- 会話でのメモリの動作
- [ツールの概要](/ja/prx/tools/) -- チャット中に使用可能なツール

---

## prx daemon {#daemon}

完全な PRX ランタイムを起動します。デーモンプロセスは、HTTP/WebSocket ゲートウェイ、メッセージングチャネル接続、cron スケジューラ、自己進化エンジンなど、すべての長時間実行サブシステムを管理します。

### 使い方

```bash
prx daemon [OPTIONS]
```

### オプション

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 設定ファイルのパス |
| `--port` | `-p` | `3120` | ゲートウェイのリッスンポート |
| `--host` | `-H` | `127.0.0.1` | ゲートウェイのバインドアドレス |
| `--log-level` | `-l` | `info` | ログの詳細度: `trace`, `debug`, `info`, `warn`, `error` |
| `--no-evolution` | | `false` | 自己進化エンジンを無効化 |
| `--no-cron` | | `false` | cron スケジューラを無効化 |
| `--no-gateway` | | `false` | HTTP/WS ゲートウェイを無効化 |
| `--pid-file` | | | 指定したファイルに PID を書き込む |

### デーモンが起動するもの

起動時、`prx daemon` は以下のサブシステムを順番に初期化します：

1. **設定ローダー** -- 設定ファイルを読み込み検証します
2. **メモリバックエンド** -- 設定済みのメモリストア（markdown、SQLite、PostgreSQL）に接続します
3. **ゲートウェイサーバー** -- 設定されたホストとポートで HTTP/WebSocket サーバーを起動します
4. **チャネルマネージャー** -- すべての有効なメッセージングチャネル（Telegram、Discord、Slack など）に接続します
5. **cron スケジューラ** -- スケジュールされたタスクを読み込みアクティブにします
6. **自己進化エンジン** -- L1/L2/L3 進化パイプラインを開始します（有効な場合）

### 使用例

```bash
# デフォルト設定で起動
prx daemon

# すべてのインターフェースのポート 8080 にバインド
prx daemon --host 0.0.0.0 --port 8080

# デバッグログで起動
prx daemon --log-level debug

# 進化なしで起動（デバッグに便利）
prx daemon --no-evolution

# カスタム設定ファイルを使用
prx daemon --config /etc/prx/production.toml
```

### シグナル

デーモンは Unix シグナルに応答してランタイムを制御します：

| シグナル | 動作 |
|--------|----------|
| `SIGHUP` | 再起動せずに設定ファイルをリロード。チャネルと cron タスクは新しい設定に合わせて調整されます。 |
| `SIGTERM` | グレースフルシャットダウン。処理中のリクエストを完了し、チャネルをクリーンに切断し、保留中のメモリ書き込みをフラッシュします。 |
| `SIGINT` | `SIGTERM` と同じ（Ctrl+C）。 |

```bash
# 再起動せずに設定をリロード
kill -HUP $(cat /var/run/prx.pid)

# グレースフルシャットダウン
kill -TERM $(cat /var/run/prx.pid)
```

### systemd サービスとして実行

本番環境でデーモンを実行する推奨方法は systemd 経由です。[`prx service install`](#service) を使用してユニットファイルを自動的に生成・インストールするか、手動で作成します：

```ini
[Unit]
Description=PRX AI Agent Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/usr/local/bin/prx daemon --config /etc/prx/config.toml
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
User=prx
Group=prx
RuntimeDirectory=prx
StateDirectory=prx

# セキュリティ強化
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/prx /var/log/prx

[Install]
WantedBy=multi-user.target
```

```bash
# サービスのインストールと起動
prx service install
prx service start

# または手動で
sudo systemctl enable --now prx
```

### ロギング

デーモンはデフォルトで stderr にログを出力します。systemd 環境では、ログはジャーナルにキャプチャされます：

```bash
# デーモンログをフォロー
journalctl -u prx -f

# 過去 1 時間のログを表示
journalctl -u prx --since "1 hour ago"
```

ログアグリゲーターとの統合のために、設定ファイルに `log_format = "json"` を追加して構造化 JSON ログを設定できます。

### ヘルスチェック

デーモン実行中は、[`prx doctor`](#doctor) を使用するか、ゲートウェイのヘルスエンドポイントにクエリします：

```bash
# CLI 診断
prx doctor

# HTTP ヘルスエンドポイント
curl http://127.0.0.1:3120/health
```

### 関連ドキュメント

- [prx gateway](#gateway) -- チャネルや cron なしのスタンドアロンゲートウェイ
- [prx service](#service) -- systemd/OpenRC サービス管理
- [prx doctor](#doctor) -- デーモン診断
- [設定の概要](/ja/prx/config/) -- 設定ファイルリファレンス
- [自己進化の概要](/ja/prx/self-evolution/) -- 進化エンジンの詳細

---

## prx gateway {#gateway}

HTTP/WebSocket ゲートウェイサーバーをスタンドアロンプロセスとして起動します。[`prx daemon`](#daemon) とは異なり、このコマンドはゲートウェイのみを起動します -- チャネル、cron スケジューラ、進化エンジンは含まれません。

これは、完全なデーモンなしで PRX API を公開したい場合や、チャネルとスケジューリングを別プロセスとして実行する場合に便利です。

### 使い方

```bash
prx gateway [OPTIONS]
```

### オプション

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 設定ファイルのパス |
| `--port` | `-p` | `3120` | リッスンポート |
| `--host` | `-H` | `127.0.0.1` | バインドアドレス |
| `--log-level` | `-l` | `info` | ログの詳細度: `trace`, `debug`, `info`, `warn`, `error` |
| `--cors-origin` | | `*` | 許可する CORS オリジン（カンマ区切り） |
| `--tls-cert` | | | TLS 証明書ファイルのパス |
| `--tls-key` | | | TLS 秘密鍵ファイルのパス |

### エンドポイント

ゲートウェイは以下のエンドポイントグループを公開します：

| パス | メソッド | 説明 |
|------|--------|-------------|
| `/health` | GET | ヘルスチェック（`200 OK` を返す） |
| `/api/v1/chat` | POST | チャットメッセージの送信 |
| `/api/v1/chat/stream` | POST | チャットメッセージの送信（ストリーミング SSE） |
| `/api/v1/sessions` | GET, POST | セッション管理 |
| `/api/v1/sessions/:id` | GET, DELETE | 単一セッション操作 |
| `/api/v1/tools` | GET | 使用可能なツールの一覧 |
| `/api/v1/memory` | GET, POST | メモリ操作 |
| `/ws` | WS | リアルタイム通信用 WebSocket エンドポイント |
| `/webhooks/:channel` | POST | チャネル用受信 Webhook レシーバー |

完全な API ドキュメントについては、[ゲートウェイ HTTP API](/ja/prx/gateway/#http-api) と [ゲートウェイ WebSocket](/ja/prx/gateway/#websocket) を参照してください。

### 使用例

```bash
# デフォルトポートで起動
prx gateway

# すべてのインターフェースのポート 8080 にバインド
prx gateway --host 0.0.0.0 --port 8080

# TLS 付き
prx gateway --tls-cert /etc/prx/cert.pem --tls-key /etc/prx/key.pem

# CORS を制限
prx gateway --cors-origin "https://app.example.com,https://admin.example.com"

# デバッグログ
prx gateway --log-level debug
```

### リバースプロキシの背後で

本番環境では、TLS 終端とロードバランシングのためにゲートウェイをリバースプロキシ（Nginx、Caddy など）の背後に配置します：

```
# Caddy の例
api.example.com {
    reverse_proxy localhost:3120
}
```

```nginx
# Nginx の例
server {
    listen 443 ssl;
    server_name api.example.com;

    location / {
        proxy_pass http://127.0.0.1:3120;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

### シグナル

| シグナル | 動作 |
|--------|----------|
| `SIGHUP` | 設定のリロード |
| `SIGTERM` | グレースフルシャットダウン（処理中のリクエストを完了） |

### 関連ドキュメント

- [prx daemon](#daemon) -- 完全なランタイム（ゲートウェイ + チャネル + cron + 進化）
- [ゲートウェイの概要](/ja/prx/gateway/) -- ゲートウェイアーキテクチャ
- [ゲートウェイ HTTP API](/ja/prx/gateway/#http-api) -- REST API リファレンス
- [ゲートウェイ WebSocket](/ja/prx/gateway/#websocket) -- WebSocket プロトコル

---

## prx channel {#channel}

PRX が接続するメッセージングチャネルを管理します。チャネルは、メッセージングプラットフォーム（Telegram、Discord、Slack など）と PRX エージェントランタイムの間の橋渡しです。

### 使い方

```bash
prx channel <SUBCOMMAND> [OPTIONS]
```

### サブコマンド

#### `prx channel list`

設定済みのすべてのチャネルとその現在のステータスを一覧表示します。

```bash
prx channel list [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--json` | `-j` | `false` | JSON で出力 |
| `--verbose` | `-v` | `false` | 詳細な接続情報を表示 |

**出力例：**

```
 Name         Type       Status      Uptime
 telegram-main  telegram   connected   3d 14h
 discord-dev    discord    connected   3d 14h
 slack-team     slack      error       --
 cli            cli        stopped     --
```

#### `prx channel add`

新しいチャネル設定を対話的またはフラグで追加します。

```bash
prx channel add [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--type` | `-t` | | チャネルタイプ（例: `telegram`, `discord`, `slack`） |
| `--name` | `-n` | 自動生成 | チャネルの表示名 |
| `--token` | | | ボットトークンまたは API キー |
| `--enabled` | | `true` | チャネルを直ちに有効化 |
| `--interactive` | `-i` | `true` | 対話型ウィザードを使用 |

```bash
# 対話型モード（ガイド付きプロンプト）
prx channel add

# フラグによる非対話型
prx channel add --type telegram --name my-bot --token "123456:ABC-DEF"
```

#### `prx channel remove`

チャネル設定を削除します。

```bash
prx channel remove <NAME> [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--force` | `-f` | `false` | 確認プロンプトをスキップ |

```bash
prx channel remove slack-team
prx channel remove slack-team --force
```

#### `prx channel start`

デーモンを再起動せずに特定のチャネルを起動（または再起動）します。

```bash
prx channel start <NAME>
```

```bash
# エラーが発生したチャネルを再起動
prx channel start slack-team
```

このコマンドは実行中のデーモンに制御メッセージを送信します。このコマンドが機能するにはデーモンが実行中である必要があります。

#### `prx channel doctor`

チャネル接続の診断を実行します。トークンの有効性、ネットワーク接続、Webhook URL、パーミッションをチェックします。

```bash
prx channel doctor [NAME]
```

`NAME` を省略すると、すべてのチャネルがチェックされます。

```bash
# すべてのチャネルをチェック
prx channel doctor

# 特定のチャネルをチェック
prx channel doctor telegram-main
```

**出力例：**

```
 telegram-main
   Token valid ...................... OK
   API reachable ................... OK
   Webhook URL configured ......... OK
   Bot permissions ................. OK (read, send, edit, delete)

 slack-team
   Token valid ...................... OK
   API reachable ................... FAIL (timeout after 5s)
   Suggestion: Check network connectivity or Slack API status
```

### 使用例

```bash
# 完全なワークフロー: 追加、検証、起動
prx channel add --type discord --name dev-server --token "MTIz..."
prx channel doctor dev-server
prx channel start dev-server

# スクリプト用に JSON でチャネルを一覧
prx channel list --json | jq '.[] | select(.status == "error")'
```

### 関連ドキュメント

- [チャネルの概要](/ja/prx/channels/) -- 詳細なチャネルドキュメント
- [prx daemon](#daemon) -- チャネル接続を実行するデーモン
- [prx doctor](#doctor) -- チャネルを含む完全なシステム診断

---

## prx cron {#cron}

PRX cron スケジューラで実行されるスケジュール済みタスクを管理します。cron タスクは、定義されたスケジュールに基づいて LLM プロンプト、シェルコマンド、ツール呼び出しを実行できます。

### 使い方

```bash
prx cron <SUBCOMMAND> [OPTIONS]
```

### サブコマンド

#### `prx cron list`

設定済みのすべての cron タスクとそのステータスを一覧表示します。

```bash
prx cron list [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--json` | `-j` | `false` | JSON で出力 |
| `--verbose` | `-v` | `false` | スケジュール式を含む完全なタスク詳細を表示 |

**出力例：**

```
 ID   Name               Schedule       Status    Last Run           Next Run
 1    daily-summary      0 9 * * *      active    2026-03-20 09:00   2026-03-21 09:00
 2    backup-memory      0 */6 * * *    active    2026-03-21 06:00   2026-03-21 12:00
 3    weekly-report      0 10 * * 1     paused    2026-03-17 10:00   --
```

#### `prx cron add`

新しい cron タスクを追加します。

```bash
prx cron add [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--name` | `-n` | 必須 | タスク名 |
| `--schedule` | `-s` | 必須 | cron 式（5 または 6 フィールド） |
| `--prompt` | `-p` | | 実行する LLM プロンプト |
| `--command` | `-c` | | 実行するシェルコマンド |
| `--channel` | | | 出力を送信するチャネル |
| `--provider` | `-P` | 設定のデフォルト | プロンプトタスク用の LLM プロバイダー |
| `--model` | `-m` | プロバイダーのデフォルト | プロンプトタスク用のモデル |
| `--enabled` | | `true` | タスクを直ちに有効化 |

`--prompt` または `--command` のいずれかを指定する必要があります。

```bash
# 日次サマリーをスケジュール
prx cron add \
  --name "daily-summary" \
  --schedule "0 9 * * *" \
  --prompt "Summarize the most important news today" \
  --channel telegram-main

# バックアップコマンドをスケジュール
prx cron add \
  --name "backup-memory" \
  --schedule "0 */6 * * *" \
  --command "prx memory export --format json > /backup/memory-$(date +%Y%m%d%H%M).json"

# 毎週月曜日午前 10 時にウィークリーレポート
prx cron add \
  --name "weekly-report" \
  --schedule "0 10 * * 1" \
  --prompt "Generate a weekly activity report from memory" \
  --channel slack-team
```

#### `prx cron remove`

cron タスクを ID または名前で削除します。

```bash
prx cron remove <ID|NAME> [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--force` | `-f` | `false` | 確認プロンプトをスキップ |

```bash
prx cron remove daily-summary
prx cron remove 1 --force
```

#### `prx cron pause`

cron タスクを一時停止します。タスクは設定のまま残りますが、再開するまで実行されません。

```bash
prx cron pause <ID|NAME>
```

```bash
prx cron pause weekly-report
```

#### `prx cron resume`

一時停止した cron タスクを再開します。

```bash
prx cron resume <ID|NAME>
```

```bash
prx cron resume weekly-report
```

### cron 式のフォーマット

PRX は標準的な 5 フィールド cron 式を使用します：

```
 ┌───────── 分 (0-59)
 │ ┌───────── 時 (0-23)
 │ │ ┌───────── 日 (1-31)
 │ │ │ ┌───────── 月 (1-12)
 │ │ │ │ ┌───────── 曜日 (0-7, 0 と 7 = 日曜日)
 │ │ │ │ │
 * * * * *
```

一般的な例：

| 式 | 説明 |
|------------|-------------|
| `0 9 * * *` | 毎日午前 9:00 |
| `*/15 * * * *` | 15 分ごと |
| `0 */6 * * *` | 6 時間ごと |
| `0 10 * * 1` | 毎週月曜日午前 10:00 |
| `0 0 1 * *` | 毎月 1 日の午前 0 時 |

### 関連ドキュメント

- [スケジューリングの概要](/ja/prx/cron/) -- cron アーキテクチャとハートビート
- [cron タスク](/ja/prx/cron/#tasks) -- タスクの種類と実行の詳細
- [prx daemon](#daemon) -- cron スケジューラを実行するデーモン

---

## prx evolution {#evolution}

自己進化エンジンの確認と制御を行います。PRX は 3 つのレベルの自律進化をサポートしています：L1（メモリ）、L2（プロンプト）、L3（戦略）。このコマンドにより、進化のステータス確認、履歴の確認、設定の更新、手動の進化サイクルのトリガーが可能です。

### 使い方

```bash
prx evolution <SUBCOMMAND> [OPTIONS]
```

### サブコマンド

#### `prx evolution status`

進化エンジンの現在の状態を表示します。

```bash
prx evolution status [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--json` | `-j` | `false` | JSON で出力 |

**出力例：**

```
 Evolution Engine Status
 ───────────────────────
 Engine:    running
 L1 Memory:    enabled   (last: 2h ago, next: in 4h)
 L2 Prompt:    enabled   (last: 1d ago, next: in 23h)
 L3 Strategy:  disabled
 Total cycles: 142
 Rollbacks:    3
```

#### `prx evolution history`

進化の履歴ログを表示します。

```bash
prx evolution history [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--limit` | `-n` | `20` | 表示するエントリ数 |
| `--level` | `-l` | すべて | レベルでフィルタ: `l1`, `l2`, `l3` |
| `--json` | `-j` | `false` | JSON で出力 |

```bash
# 最新の L2 進化 10 件を表示
prx evolution history --limit 10 --level l2
```

**出力例：**

```
 Time                Level  Action                          Status
 2026-03-21 08:00    L1     memory consolidation            success
 2026-03-20 20:00    L1     memory consolidation            success
 2026-03-20 09:00    L2     prompt refinement (system)      success
 2026-03-19 14:22    L2     prompt refinement (tool-use)    rolled back
```

#### `prx evolution config`

進化の設定を表示または更新します。

```bash
prx evolution config [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--set` | | | 設定値を設定（例: `--set l1.enabled=true`） |
| `--json` | `-j` | `false` | JSON で出力 |

```bash
# 現在の設定を表示
prx evolution config

# L3 戦略進化を有効化
prx evolution config --set l3.enabled=true

# L1 の間隔を 2 時間に設定
prx evolution config --set l1.interval=7200
```

#### `prx evolution trigger`

進化サイクルを手動でトリガーします。

```bash
prx evolution trigger [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--level` | `-l` | `l1` | トリガーする進化レベル: `l1`, `l2`, `l3` |
| `--dry-run` | | `false` | 変更を適用せずに進化をプレビュー |

```bash
# L1 メモリ進化をトリガー
prx evolution trigger --level l1

# L2 プロンプト進化をプレビュー
prx evolution trigger --level l2 --dry-run
```

### 進化レベル

| レベル | 対象 | 説明 |
|-------|--------|-------------|
| **L1** | メモリ | メモリエントリの統合、重複除去、整理 |
| **L2** | プロンプト | インタラクションパターンに基づくシステムプロンプトとツール使用指示の洗練 |
| **L3** | 戦略 | 高レベルの行動戦略の適応（明示的なオプトインが必要） |

すべての進化変更は元に戻せます。エンジンはロールバック履歴を保持し、パフォーマンスが低下した変更を自動的に元に戻します。

### 関連ドキュメント

- [自己進化の概要](/ja/prx/self-evolution/) -- アーキテクチャとコンセプト
- [L1: メモリ進化](/ja/prx/self-evolution/#l1-memory) -- メモリ統合の詳細
- [L2: プロンプト進化](/ja/prx/self-evolution/#l2-prompt) -- プロンプト洗練パイプライン
- [L3: 戦略進化](/ja/prx/self-evolution/#l3-strategy) -- 戦略適応
- [進化の安全性](/ja/prx/self-evolution/pipeline#safety) -- ロールバックと安全メカニズム

---

## prx auth {#auth}

OAuth 認証プロファイルを管理します。PRX は、OAuth2 フローをサポートするプロバイダーやサービス（GitHub Copilot、Google Gemini など）に OAuth2 フローを使用します。認証プロファイルはトークンを PRX シークレットストアに安全に保存します。

### 使い方

```bash
prx auth <SUBCOMMAND> [OPTIONS]
```

### サブコマンド

#### `prx auth login`

プロバイダーまたはサービスで認証します。

```bash
prx auth login [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--provider` | `-P` | | 認証するプロバイダー（例: `github-copilot`, `google-gemini`） |
| `--profile` | | `default` | 複数アカウント用の名前付きプロファイル |
| `--browser` | | `true` | OAuth フローでブラウザを開く |
| `--device-code` | | `false` | デバイスコードフローを使用（ヘッドレス環境用） |

```bash
# GitHub Copilot にログイン
prx auth login --provider github-copilot

# デバイスコードフロー（ブラウザなし）
prx auth login --provider github-copilot --device-code

# 名前付きプロファイルでログイン
prx auth login --provider google-gemini --profile work
```

ログインフロー：

1. PRX がプロバイダーの OAuth 同意ページ用にブラウザを開きます（またはデバイスコードを表示します）
2. ブラウザで PRX を承認します
3. PRX がアクセストークンとリフレッシュトークンを受け取り安全に保存します
4. トークンは後続の API 呼び出しで自動的に使用されます

#### `prx auth refresh`

期限切れのアクセストークンを手動で更新します。

```bash
prx auth refresh [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--provider` | `-P` | すべて | 更新するプロバイダー（省略時はすべてを更新） |
| `--profile` | | `default` | 更新する名前付きプロファイル |

```bash
# すべてのプロバイダーのトークンを更新
prx auth refresh

# 特定のプロバイダーを更新
prx auth refresh --provider github-copilot
```

::: tip
トークンの更新は通常の操作中に自動的に行われます。認証の問題をトラブルシューティングする場合にのみこのコマンドを使用してください。
:::

#### `prx auth logout`

プロバイダーの保存済み認証情報を削除します。

```bash
prx auth logout [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--provider` | `-P` | | ログアウトするプロバイダー（必須） |
| `--profile` | | `default` | ログアウトする名前付きプロファイル |
| `--all` | | `false` | すべてのプロバイダーとプロファイルからログアウト |

```bash
# GitHub Copilot からログアウト
prx auth logout --provider github-copilot

# すべてからログアウト
prx auth logout --all
```

### 認証プロファイル

プロファイルにより、同じプロバイダーの複数アカウントを使用できます。仕事用と個人用のアカウントを分けたい場合に便利です。

```bash
# 2 つの異なる Google アカウントでログイン
prx auth login --provider google-gemini --profile personal
prx auth login --provider google-gemini --profile work

# チャットで特定のプロファイルを使用
prx chat --provider google-gemini  # "default" プロファイルを使用
```

設定ファイルでプロバイダーごとにアクティブなプロファイルを設定します：

```toml
[providers.google-gemini]
auth_profile = "work"
```

### トークンの保存

トークンは ChaCha20-Poly1305 暗号で暗号化され、`~/.local/share/prx/secrets/` の PRX シークレットストアに保存されます。暗号化キーはマシン ID から導出されます。

### 関連ドキュメント

- [認証の概要](/ja/prx/auth/) -- 認証アーキテクチャ
- [OAuth2 フロー](/ja/prx/auth/#oauth2) -- 詳細な OAuth2 フロードキュメント
- [認証プロファイル](/ja/prx/auth/#profiles) -- プロファイル管理
- [シークレットストア](/ja/prx/security/#secrets) -- トークンの安全な保存方法

---

## prx config {#config}

TOML を手動で編集せずに、PRX 設定ファイルの読み取り、書き込み、検証、変換を行います。

### 使い方

```bash
prx config <SUBCOMMAND> [OPTIONS]
```

### サブコマンド

#### `prx config get`

ドットパスキーで設定値を読み取ります。

```bash
prx config get <KEY> [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 設定ファイルのパス |
| `--json` | `-j` | `false` | JSON で値を出力 |

```bash
# デフォルトプロバイダーを取得
prx config get providers.default

# ゲートウェイポートを取得
prx config get gateway.port

# セクション全体を JSON で取得
prx config get providers --json
```

#### `prx config set`

設定値を設定します。

```bash
prx config set <KEY> <VALUE> [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 設定ファイルのパス |

```bash
# デフォルトプロバイダーを変更
prx config set providers.default "anthropic"

# ゲートウェイポートを変更
prx config set gateway.port 8080

# ブール値を設定
prx config set evolution.l1.enabled true

# ネストされた値を設定
prx config set providers.anthropic.default_model "claude-sonnet-4-20250514"
```

#### `prx config schema`

完全な設定 JSON スキーマを出力します。エディターの自動補完や検証に便利です。

```bash
prx config schema [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--output` | `-o` | stdout | スキーマをファイルに書き込む |
| `--format` | | `json` | 出力形式: `json` または `yaml` |

```bash
# スキーマを stdout に出力
prx config schema

# エディター統合用にスキーマを保存
prx config schema --output ~/.config/prx/schema.json
```

#### `prx config split`

モノリシックな設定ファイルをセクションごとのファイルに分割します。プロバイダー、チャネル、cron などの個別ファイルを持つ設定ディレクトリが作成されます。

```bash
prx config split [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | ソース設定ファイル |
| `--output-dir` | `-o` | `~/.config/prx/config.d/` | 出力ディレクトリ |

```bash
prx config split

# 結果:
# ~/.config/prx/config.d/
#   providers.toml
#   channels.toml
#   cron.toml
#   memory.toml
#   evolution.toml
#   gateway.toml
#   security.toml
```

#### `prx config merge`

分割された設定ディレクトリを単一のファイルにマージします。

```bash
prx config merge [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--input-dir` | `-i` | `~/.config/prx/config.d/` | ソースディレクトリ |
| `--output` | `-o` | `~/.config/prx/config.toml` | 出力ファイル |
| `--force` | `-f` | `false` | 既存の出力ファイルを上書き |

```bash
prx config merge --output /etc/prx/config.toml --force
```

### 使用例

```bash
# 設定のクイック確認
prx config get .  # 設定全体を出力

# プロバイダーキーの更新
prx config set providers.anthropic.api_key "sk-ant-..."

# VS Code 用のスキーマ生成
prx config schema --output ~/.config/prx/schema.json
# VS Code の settings.json に:
# "json.schemas": [{"fileMatch": ["**/prx/config.toml"], "url": "./schema.json"}]

# バージョン管理のためにバックアップと分割
cp ~/.config/prx/config.toml ~/.config/prx/config.toml.bak
prx config split
cd ~/.config/prx/config.d && git init && git add . && git commit -m "initial config"
```

### 関連ドキュメント

- [設定の概要](/ja/prx/config/) -- 設定ファイルの形式と構造
- [完全なリファレンス](/ja/prx/config/reference) -- すべての設定オプション
- [ホットリロード](/ja/prx/config/#hot-reload) -- ランタイムでの設定リロード
- [環境変数](/ja/prx/config/#environment) -- 環境変数によるオーバーライド

---

## prx doctor {#doctor}

PRX インストールの包括的な診断を実行します。設定の有効性、デーモン接続、チャネルヘルス、プロバイダー API アクセス、モデルの可用性をチェックします。

### 使い方

```bash
prx doctor [SUBCOMMAND] [OPTIONS]
```

### オプション

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | 設定ファイルのパス |
| `--json` | `-j` | `false` | JSON で出力 |
| `--verbose` | `-v` | `false` | 詳細なチェック出力を表示 |
| `--fix` | | `false` | 一般的な問題の自動修正を試行 |

### サブコマンド

#### `prx doctor`（サブコマンドなし）

すべての診断チェックを実行します。

```bash
prx doctor
```

**出力例：**

```
 PRX Doctor
 ══════════════════════════════════════════

 Configuration
   Config file exists ............... OK
   Config file valid ................ OK
   Data directory writable .......... OK

 Daemon
   Daemon running ................... OK (PID 12345)
   Gateway reachable ................ OK (127.0.0.1:3120)
   Uptime ........................... 3d 14h 22m

 Providers
   anthropic ....................... OK (claude-sonnet-4-20250514)
   ollama .......................... OK (llama3, 2 models)
   openai .......................... WARN (key not configured)

 Channels
   telegram-main ................... OK (connected)
   discord-dev ..................... OK (connected)
   slack-team ...................... FAIL (auth error)

 Memory
   Backend (sqlite) ................ OK
   Entries ......................... 1,247

 Evolution
   Engine .......................... OK (running)
   Last L1 cycle ................... 2h ago

 Summary: 10 passed, 1 warning, 1 failure
```

#### `prx doctor models`

設定済みのすべてのプロバイダーでモデルの可用性をチェックします。

```bash
prx doctor models [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--provider` | `-P` | すべて | 特定のプロバイダーのみチェック |

```bash
# すべてのプロバイダーのモデルをチェック
prx doctor models

# Ollama のモデルのみチェック
prx doctor models --provider ollama
```

**出力例：**

```
 Provider     Model                        Status    Latency
 anthropic    claude-sonnet-4-20250514              OK        245ms
 anthropic    claude-haiku-4-20250514               OK        189ms
 ollama       llama3                       OK        12ms
 ollama       codellama                    OK        15ms
 openai       gpt-4o                       SKIP (no key)
```

### 診断チェック

doctor は以下のチェックを実行します：

| カテゴリ | チェック | 説明 |
|----------|-------|-------------|
| 設定 | ファイルの存在 | 設定ファイルが期待されるパスに存在する |
| 設定 | 有効な構文 | TOML がエラーなくパースされる |
| 設定 | スキーマの有効性 | すべての値が期待される型と範囲に一致する |
| デーモン | プロセス実行中 | デーモンの PID が生存している |
| デーモン | ゲートウェイ到達可能 | HTTP ヘルスエンドポイントが応答する |
| プロバイダー | API キー設定済み | 必要な API キーが設定されている |
| プロバイダー | API 到達可能 | プロバイダー API がテストリクエストに応答する |
| チャネル | トークンの有効性 | チャネルボットのトークンが受け入れられる |
| チャネル | 接続済み | チャネルがアクティブに接続されている |
| メモリ | バックエンド利用可能 | メモリストアにアクセス可能 |
| 進化 | エンジン実行中 | 進化エンジンがアクティブ |

### 自動修正

`--fix` フラグは一般的な問題の自動解決を試みます：

- 欠落しているデータディレクトリの作成
- 期限切れの OAuth トークンの更新
- 切断されたチャネルの再起動
- 無効なキャッシュエントリの削除

```bash
prx doctor --fix
```

### 関連ドキュメント

- [prx daemon](#daemon) -- デーモンが実行されていない場合に起動
- [prx channel doctor](#channel) -- 詳細なチャネル診断
- [トラブルシューティング](/ja/prx/troubleshooting/) -- よくあるエラーと解決方法
- [診断ガイド](/ja/prx/troubleshooting/#diagnostics) -- 詳細な診断

---

## prx service {#service}

PRX をシステムサービスとしてインストール、起動、停止、ステータス確認を行います。systemd（ほとんどの Linux ディストリビューション）と OpenRC（Alpine、Gentoo）の両方をサポートしています。

### 使い方

```bash
prx service <SUBCOMMAND> [OPTIONS]
```

### サブコマンド

#### `prx service install`

現在の init システム用のサービスユニットファイルを生成してインストールします。

```bash
prx service install [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--config` | `-c` | `~/.config/prx/config.toml` | サービス用の設定ファイルパス |
| `--user` | `-u` | 現在のユーザー | サービスを実行するユーザー |
| `--group` | `-g` | 現在のグループ | サービスを実行するグループ |
| `--bin-path` | | 自動検出 | `prx` バイナリのパス |
| `--enable` | | `false` | 起動時にサービスを有効化 |
| `--user-service` | | `false` | ユーザーレベルの systemd サービスとしてインストール（sudo 不要） |

```bash
# システムサービスとしてインストール（sudo が必要）
sudo prx service install --user prx --group prx --enable

# ユーザーサービスとしてインストール（sudo 不要）
prx service install --user-service --enable

# カスタム設定パスでインストール
sudo prx service install --config /etc/prx/config.toml --user prx
```

install コマンドの動作：

1. init システムを検出（systemd または OpenRC）
2. 適切なサービスファイルを生成
3. 正しい場所にインストール（`/etc/systemd/system/prx.service` または `/etc/init.d/prx`）
4. オプションで起動時のサービスを有効化

#### `prx service start`

PRX サービスを起動します。

```bash
prx service start
```

```bash
# システムサービス
sudo prx service start

# ユーザーサービス
prx service start
```

#### `prx service stop`

PRX サービスをグレースフルに停止します。

```bash
prx service stop
```

```bash
sudo prx service stop
```

#### `prx service status`

現在のサービスステータスを表示します。

```bash
prx service status [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--json` | `-j` | `false` | JSON で出力 |

**出力例：**

```
 PRX Service Status
 ──────────────────
 State:      running
 PID:        12345
 Uptime:     3d 14h 22m
 Memory:     42 MB
 Init:       systemd
 Unit:       prx.service
 Enabled:    yes (start on boot)
 Config:     /etc/prx/config.toml
 Log:        journalctl -u prx
```

### 生成されるユニットファイル

#### systemd

生成される systemd ユニットファイルには本番環境向けのセキュリティ強化ディレクティブが含まれます：

```ini
[Unit]
Description=PRX AI Agent Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=notify
ExecStart=/usr/local/bin/prx daemon --config /etc/prx/config.toml
ExecReload=/bin/kill -HUP $MAINPID
Restart=on-failure
RestartSec=5
User=prx
Group=prx
RuntimeDirectory=prx
StateDirectory=prx
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/prx /var/log/prx

[Install]
WantedBy=multi-user.target
```

#### OpenRC

```bash
#!/sbin/openrc-run

name="PRX AI Agent Daemon"
command="/usr/local/bin/prx"
command_args="daemon --config /etc/prx/config.toml"
command_user="prx:prx"
pidfile="/run/prx.pid"
start_stop_daemon_args="--background --make-pidfile"

depend() {
    need net
    after firewall
}
```

### ユーザーレベルのサービス

シングルユーザーデプロイメントの場合、systemd ユーザーサービスとしてインストールします。root 権限は不要です：

```bash
prx service install --user-service --enable

# systemctl --user で管理
systemctl --user status prx
systemctl --user restart prx
journalctl --user -u prx -f
```

### 関連ドキュメント

- [prx daemon](#daemon) -- デーモンの設定とシグナル
- [prx doctor](#doctor) -- サービスヘルスの検証
- [設定の概要](/ja/prx/config/) -- 設定ファイルリファレンス

---

## prx skills {#skills}

スキルを管理します -- PRX エージェントの機能を拡張するモジュラーな能力パッケージです。スキルはプロンプト、ツール設定、WASM プラグインをインストール可能なユニットにバンドルします。

### 使い方

```bash
prx skills <SUBCOMMAND> [OPTIONS]
```

### サブコマンド

#### `prx skills list`

インストール済みのスキルとレジストリから利用可能なスキルを一覧表示します。

```bash
prx skills list [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--installed` | | `false` | インストール済みのスキルのみ表示 |
| `--available` | | `false` | 利用可能な（未インストールの）スキルのみ表示 |
| `--json` | `-j` | `false` | JSON で出力 |

**出力例：**

```
 Name              Version   Status      Description
 code-review       1.2.0     installed   Automated code review with context
 web-research      1.0.3     installed   Deep web research with source citing
 image-gen         0.9.1     available   Image generation via DALL-E / Stable Diffusion
 data-analysis     1.1.0     available   CSV/JSON data analysis and visualization
 git-workflow      1.0.0     installed   Git branch management and PR creation
```

#### `prx skills install`

レジストリまたはローカルパスからスキルをインストールします。

```bash
prx skills install <NAME|PATH> [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--version` | `-v` | 最新 | インストールする特定のバージョン |
| `--force` | `-f` | `false` | 既にインストール済みでも再インストール |

```bash
# レジストリからインストール
prx skills install code-review

# 特定のバージョンをインストール
prx skills install web-research --version 1.0.2

# ローカルパスからインストール
prx skills install ./my-custom-skill/

# 強制再インストール
prx skills install code-review --force
```

#### `prx skills remove`

スキルをアンインストールします。

```bash
prx skills remove <NAME> [OPTIONS]
```

| フラグ | 短縮形 | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--force` | `-f` | `false` | 確認プロンプトをスキップ |

```bash
prx skills remove image-gen
prx skills remove image-gen --force
```

### スキルの構造

スキルパッケージには以下が含まれます：

```
my-skill/
  skill.toml          # スキルのメタデータと設定
  system_prompt.md    # 追加のシステムプロンプト指示
  tools.toml          # ツール定義とパーミッション
  plugin.wasm         # オプションの WASM プラグインバイナリ
```

`skill.toml` マニフェスト：

```toml
[skill]
name = "my-skill"
version = "1.0.0"
description = "What this skill does"
author = "your-name"

[permissions]
tools = ["shell", "http_request"]
memory = true
```

### スキルディレクトリ

インストール済みのスキルは以下に保存されます：

```
~/.local/share/prx/skills/
  code-review/
  web-research/
  git-workflow/
```

### 関連ドキュメント

- [プラグインの概要](/ja/prx/plugins/) -- WASM プラグインシステム
- [ツールの概要](/ja/prx/tools/) -- 組み込みツール
- [開発者ガイド](/ja/prx/plugins/developer-guide) -- カスタムプラグインの構築
