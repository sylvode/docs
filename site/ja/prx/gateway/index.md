---
title: ゲートウェイ
description: HTTP API、WebSocket、Webhook インターフェースを提供する PRX ゲートウェイレイヤーの概要
---
# ゲートウェイ

PRX ゲートウェイは、複数のプロトコルを通じてエージェント機能を公開するネットワーク対向レイヤーです。HTTP REST API、リアルタイムストリーミング用の WebSocket 接続、イベント駆動型統合のための Webhook エンドポイントを提供します。

## 概要

ゲートウェイは PRX デーモンの一部として実行され、以下を処理します:

- **HTTP API** -- セッション管理、ツール実行、設定のための RESTful エンドポイント
- **WebSocket** -- リアルタイムエージェントインタラクションのための双方向ストリーミング
- **Webhook** -- 統合のためのアウトバウンドイベント通知
- **ミドルウェア** -- 認証、レート制限、CORS、リクエストログ

## アーキテクチャ

```
┌─────────────────────────────────┐
│           Gateway                │
│  ┌──────────┐  ┌─────────────┐  │
│  │ HTTP API │  │  WebSocket  │  │
│  └────┬─────┘  └──────┬──────┘  │
│       │               │         │
│  ┌────┴───────────────┴──────┐  │
│  │       Middleware Stack     │  │
│  └────────────┬──────────────┘  │
│               │                  │
│  ┌────────────┴──────────────┐  │
│  │      Agent Runtime         │  │
│  └───────────────────────────┘  │
└─────────────────────────────────┘
```

## 設定

```toml
[gateway]
bind = "127.0.0.1:3120"
tls_cert = ""
tls_key = ""

[gateway.cors]
allowed_origins = ["*"]
allowed_methods = ["GET", "POST", "PUT", "DELETE"]
```

## 関連ページ

- [HTTP API](#http-api)
- [WebSocket](#websocket)
- [Webhook](#webhooks)
- [ミドルウェア](#middleware)

---

## HTTP API {#http-api}

PRX ゲートウェイは、エージェントセッションの管理、メッセージの送信、システムステータスのクエリのための RESTful HTTP API を公開します。

### ベース URL

デフォルトでは、API は `http://127.0.0.1:3120/api/v1` で利用可能です。

### エンドポイント

#### セッション

| メソッド | パス | 説明 |
|--------|------|-------------|
| `POST` | `/sessions` | 新しいエージェントセッションを作成 |
| `GET` | `/sessions` | アクティブなセッション一覧を取得 |
| `GET` | `/sessions/:id` | セッションの詳細を取得 |
| `DELETE` | `/sessions/:id` | セッションを終了 |

#### メッセージ

| メソッド | パス | 説明 |
|--------|------|-------------|
| `POST` | `/sessions/:id/messages` | エージェントにメッセージを送信 |
| `GET` | `/sessions/:id/messages` | メッセージ履歴を取得 |

#### システム

| メソッド | パス | 説明 |
|--------|------|-------------|
| `GET` | `/health` | ヘルスチェック |
| `GET` | `/info` | システム情報 |
| `GET` | `/metrics` | Prometheus メトリクス |

### 認証

API リクエストにはベアラートークンが必要です:

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3120/api/v1/sessions
```

### 関連ページ

- [ゲートウェイ概要](/ja/prx/gateway/)
- [WebSocket](#websocket)
- [ミドルウェア](#middleware)

---

## WebSocket {#websocket}

PRX ゲートウェイは、エージェントセッションとのリアルタイム双方向通信のための WebSocket エンドポイントを提供します。ストリーミングレスポンス、ライブツール実行更新、インタラクティブな会話を可能にします。

### 接続

以下の WebSocket エンドポイントに接続します:

```
ws://127.0.0.1:3120/ws/sessions/:id
```

### メッセージプロトコル

メッセージは `type` フィールドを持つ JSON オブジェクトとして交換されます:

#### クライアントからサーバーへ

- `message` -- ユーザーメッセージを送信
- `cancel` -- 現在のエージェント操作をキャンセル
- `ping` -- キープアライブ ping

#### サーバーからクライアントへ

- `token` -- ストリーミングレスポンストークン
- `tool_call` -- エージェントがツールを呼び出し中
- `tool_result` -- ツール実行が完了
- `done` -- エージェントレスポンスが完了
- `error` -- エラーが発生
- `pong` -- キープアライブレスポンス

### 設定

```toml
[gateway.websocket]
max_connections = 100
ping_interval_secs = 30
max_message_size_kb = 1024
```

### 関連ページ

- [ゲートウェイ概要](/ja/prx/gateway/)
- [HTTP API](#http-api)

---

## Webhook {#webhooks}

PRX はエージェントイベントを外部サービスに通知するためのアウトバウンド Webhook をサポートします。Webhook により CI/CD システム、監視ツール、カスタムワークフローとの統合が可能になります。

### 概要

設定されると、PRX は特定のイベントが発生した際に登録された Webhook URL に HTTP POST リクエストを送信します:

- **session.created** -- 新しいエージェントセッションが開始された
- **session.completed** -- エージェントセッションが完了した
- **tool.executed** -- ツールが呼び出され完了した
- **error.occurred** -- エラーが発生した

### 設定

```toml
[[gateway.webhooks]]
url = "https://example.com/webhook"
secret = "your-webhook-secret"
events = ["session.completed", "error.occurred"]
timeout_secs = 10
max_retries = 3
```

### ペイロードフォーマット

Webhook ペイロードは標準フィールドを持つ JSON オブジェクトです:

```json
{
  "event": "session.completed",
  "timestamp": "2026-03-21T10:00:00Z",
  "data": { }
}
```

### 署名検証

各 Webhook リクエストには、設定されたシークレットを使用してペイロードの HMAC-SHA256 署名を含む `X-PRX-Signature` ヘッダーが含まれます。

### 関連ページ

- [ゲートウェイ概要](/ja/prx/gateway/)
- [HTTP API](#http-api)

---

## ミドルウェア {#middleware}

PRX ゲートウェイは、認証、レート制限、CORS、リクエストログなどの横断的関心事を処理するためのコンポーザブルなミドルウェアスタックを使用します。

### ミドルウェアスタック

リクエストはミドルウェアスタックを順番に通過します:

1. **リクエストログ** -- タイミング情報付きで受信リクエストをログに記録
2. **CORS** -- クロスオリジンリソース共有ヘッダーを処理
3. **認証** -- ベアラートークンまたは API キーを検証
4. **レート制限** -- クライアントごとのリクエスト制限を適用
5. **リクエストルーティング** -- 適切なハンドラにディスパッチ

### 認証ミドルウェア

```toml
[gateway.auth]
enabled = true
method = "bearer"  # "bearer" | "api_key" | "none"
token_secret = "your-secret-key"
```

### レート制限

```toml
[gateway.rate_limit]
enabled = true
requests_per_minute = 60
burst_size = 10
```

### CORS

```toml
[gateway.cors]
allowed_origins = ["https://app.example.com"]
allowed_methods = ["GET", "POST", "PUT", "DELETE"]
allowed_headers = ["Authorization", "Content-Type"]
max_age_secs = 86400
```

### リクエストログ

すべての API リクエストはメソッド、パス、ステータスコード、レスポンス時間と共にログに記録されます。ログレベルは設定可能です:

```toml
[gateway.logging]
level = "info"  # "debug" | "info" | "warn" | "error"
format = "json"  # "json" | "pretty"
```

### 関連ページ

- [ゲートウェイ概要](/ja/prx/gateway/)
- [HTTP API](#http-api)
- [セキュリティ](/ja/prx/security/)
