# Sylvode Webhook

Sylvode Webhook は [Sylvode](https://github.com/sylvode/sylvode) 向けの Webhook レシーバー兼エージェントディスパッチャーです。Sylvode のデプロイから Webhook 配信を受け取り、ボット宛てのものだけを残して、それぞれを設定済みのエージェント 1 つにルーティングして処理させます。

> Sylvode Webhook は Sylvode とともに名称が変わりました。旧来の実行ファイル名、イメージ名、署名ヘッダー名は 1.x 系列の間は引き続き動作します。詳しくは[移行ガイド](/ja/sylvode/getting-started/migrating-from-openpr)を参照してください。

## 機能概要

Sylvode でイベントが発生すると（たとえばイシューがボットユーザーにアサインされた、コメントでボットユーザーがメンションされたなど）、Sylvode API はこのサービスに署名付きの Webhook `POST` を送信します。Sylvode Webhook は次の処理を行います。

1. **リクエストを検証** -- 生のボディに対する HMAC-SHA256 署名を、設定済みのシークレットと照合します
2. **イベントをフィルタリング** -- 処理されるのはボットタスクだけです。対象は、`bot_context.is_bot_task = true` で `bot_name` または `bot_id` を持つペイロードか、`task_id` と `ai_participant_id` を含むワーカーの AI タスクエンベロープです。それ以外にはすべて `{"status":"ignored","reason":"not_bot_task"}` を返します
3. **エージェントを選択** -- エージェントの `id` または `name` で、次にエージェントタイプで選びます。エージェントごとの `[agents.route]` ルールで絞り込むこともできます
4. **ディスパッチ** -- エージェントのアクション（メッセージ送信、コマンド実行、ペイロード転送、AI コーディング CLI の起動）を実行し、その結果を HTTP レスポンスで返します

## アーキテクチャ概要

```
Sylvode API
    |
    | POST /webhook (X-Webhook-Signature: sha256=<hex>)
    v
+-------------------+
| sylvode-webhook   |
|                   |
| Signature verify  |
| Bot-task filter   |
| Agent selection   |
+-------------------+
    |          |          |          |          |
    v          v          v          v          v
 openclaw   sylvode    webhook    custom     cli agent
 (command)  (Signal    (HTTP      (command)  (codex /
            API or     forward)              claude-code /
            command)                         opencode)
```

## 主要機能

- 受信 Webhook に対する **HMAC-SHA256 署名検証**。ローテーション用に複数のシークレットを設定できます
- **ボットタスクフィルタリング** -- ボット宛てでないイベントは受領を返したうえで無視します
- **5 種類のエージェントタイプ** -- `openclaw`、`sylvode`、`webhook`、`custom`、`cli`
- **ルート制約** -- エージェントを、指定したボット名または ID、ボットのエージェントタイプ、プロジェクトタイプ、トリガー種別、イベント、フォームキーに限定できます
- メッセージ系エージェント向けの、プレースホルダー付き**メッセージテンプレート**
- **状態コールバック** -- CLI エージェントは、Sylvode MCP サーバーまたは通常の HTTP エンドポイントを通じて、タスクの開始と結果を Sylvode に報告し、イシューの状態を設定できます
- **WSS トンネル** -- コントロールプレーンへの送信方向の WebSocket 接続。コントロールプレーンはこの接続で CLI エージェントにタスクをプッシュします
- **MCP クローズドループ自動化** -- AI コーディングエージェントが Sylvode MCP ツールを通じてイシューを読み取り、結果を書き戻します
- CLI エグゼキュータ向けの**エージェントごとの環境変数**（`[agents.cli.env_vars]`）
- **安全優先のデフォルト** -- トンネル、CLI、コールバックの各経路はフィーチャーフラグで有効にしない限りオフで、`SYLVODE_WEBHOOK_SAFE_MODE` を使うと 3 つすべてが強制的にオフになります

## サポートされるエージェントタイプ

| タイプ | 目的 | 仕組み |
|------|---------|-----------|
| `openclaw` | OpenClaw CLI を通じて通知を送信（Signal や Telegram など） | サブプロセス |
| `sylvode` | Sylvode Signal API デーモンまたは CLI コマンドでメッセージを送信 | HTTP API / サブプロセス |
| `webhook` | イベントペイロードを HTTP エンドポイントに転送（署名は任意） | HTTP POST |
| `custom` | レンダリングしたメッセージを最後の引数としてコマンドを実行 | サブプロセス |
| `cli` | イシューに対して AI コーディングエージェント（`codex`、`claude-code`、`opencode`）を実行 | サブプロセス（バックグラウンド） |

## クイックリンク

- [インストール](getting-started/installation.md)
- [クイックスタート](getting-started/quickstart.md)
- [エージェントタイプ](agents/index.md)
- [エグゼキュータリファレンス](agents/executors.md)
- [WSS トンネル](tunnel/index.md)
- [設定リファレンス](configuration/index.md)
- [トラブルシューティング](troubleshooting/index.md)

## リポジトリ

ソースコード：[github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)

ライセンス：MIT OR Apache-2.0
