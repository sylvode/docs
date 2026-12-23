---
title: Sylvode 概要
description: Sylvode は、組み込みのガバナンス、汎用業務フォーム、WASM プラグイン、共同編集用の Flow ページ、AI エージェント向けの MCP サーバーを備えたオープンソースのプロジェクト管理プラットフォームです。Rust（Axum + SeaORM）、SvelteKit、PostgreSQL で構築されています。
---
# Sylvode

> Sylvode の旧名称は OpenPR です。名称が変わったものと互換性の期間については [OpenPR からの移行](/ja/sylvode/getting-started/installation#migrating-from-openpr) を参照してください。

**Sylvode** は、透明なガバナンス、AI 支援ワークフロー、プロジェクトデータの完全な管理を求めるチーム向けの、オープンソースでセルフホスト型のプロジェクト管理プラットフォームです。イシュー追跡、スプリント、カンバンボード、そしてガバナンスセンター（提案、投票、信頼スコア、拒否権、エスカレーション）に加えて、汎用業務フォームエンジン、WASM プラグイン、そしてページ・ナビゲーター・Collections からなる共同作業スペース Flow を一つにまとめています。

バックエンドは **Rust**（Axum + SeaORM）、フロントエンドは **SvelteKit** で書かれており、データは **PostgreSQL** に保存されます。Sylvode は `/api/v1` 配下の REST API と、3 つのトランスポート（HTTP、stdio、SSE）で 189 個のツールを提供する組み込み MCP サーバーを公開しているため、Claude、Codex、Cursor などの AI アシスタントが直接 Sylvode 上で作業できます。

## なぜ Sylvode なのか？

- **セルフホストで監査可能。** プロジェクトデータは自分のインフラに留まり、ガバナンス操作は監査ログに記録されます。
- **ガバナンスを標準搭載。** 提案、投票ルール、決定記録、信頼スコア、拒否権、エスカレーション、異議申し立て、影響レビューは、REST エンドポイントを備えたコアモジュールです。
- **AI ネイティブ。** ワークスペースのボットトークン、AI 参加者、AI タスクのディスパッチ、MCP サーバーにより、エージェントは人と同じデータを読み書きでき、ボットによる呼び出しはすべてそれを行ったボットに帰属して記録されます。
- **設定ファイルは一つだけ。** `api`、`worker`、`mcp-server` の各バイナリは、すべての設定を TOML ファイルから読み込み、環境変数は一切使いません。

## 主要機能

| カテゴリ | 機能 |
|----------|----------|
| **プロジェクト管理** | ワークスペース、プロジェクト、イシュー（ワークアイテム）、カンバンボード、スプリント、ラベル、コメント、ファイルアップロード、アクティビティフィード、通知、検索 |
| **ガバナンス** | 提案、投票ルール、決定記録、拒否権とエスカレーション、信頼スコアと異議申し立て、提案テンプレート、影響レビュー、監査ログ |
| **業務データ** | レコード、ビュー、権限、インポート/エクスポート、添付ファイルを備えた汎用フォーム、プロジェクトタイプとシナリオテンプレート、WASM プラグイン |
| **Flow** | レコードを持つ共同編集ページ、ナビゲーター、Collections（ワークスペース単位で有効化） |
| **AI 統合** | ワークスペースのボットトークン（`opr_` プレフィックス）、AI 参加者、AI タスク、MCP サーバー（189 ツール、3 トランスポート）、HMAC 署名付き Webhook |
| **認証** | JWT アクセストークンとリフレッシュトークン、ボットトークン、システムロール（`admin`、`user`）、ワークスペースロール（`owner`、`admin`、`member`） |
| **デプロイメント** | Docker Compose または Podman、PostgreSQL 16、フロントエンドの前段に置く任意のリバースプロキシ |

## アーキテクチャ

```mermaid
graph TB
    subgraph Client["Clients"]
        BROWSER["Browser"]
        AI["AI assistants<br/>Claude / Codex / Cursor"]
        CLI["sylvode CLI / scripts"]
    end

    subgraph Frontend["frontend (published :3000)"]
        SVELTE["SvelteKit SPA on nginx<br/>proxies /api to the API"]
    end

    subgraph Backend["Backend services"]
        API["api (published :8081)<br/>Rust · Axum · SeaORM"]
        MCP["mcp-server (published :8090)<br/>HTTP · stdio · SSE"]
        WORKER["worker<br/>background pipelines"]
    end

    subgraph Data["Data"]
        PG["PostgreSQL 16"]
        FS["Upload storage<br/>local directory or S3"]
    end

    BROWSER --> SVELTE
    AI --> MCP
    CLI --> API

    SVELTE --> API
    MCP --> API
    WORKER --> PG

    API --> PG
    API --> FS
```

図中のポートは、同梱の `docker-compose.yml` がデフォルトで `127.0.0.1` 上に公開するホスト側ポートです。`sylvode` CLI は、Flow 系のコマンドでは API と直接通信し、ワークスペース系のコマンドでは MCP のツール層を経由します。

## テックスタック

| レイヤー | テクノロジー |
|-------|-----------|
| **バックエンド** | Rust（2024 エディション）、Axum、SeaORM、PostgreSQL 16 |
| **フロントエンド** | SvelteKit 2、Svelte 5、Tailwind CSS 4（Bun でビルド） |
| **MCP** | HTTP、stdio、SSE 上の JSON-RPC 2.0 |
| **認証** | JWT（アクセス + リフレッシュ）とワークスペースのボットトークン（`opr_`） |
| **デプロイメント** | Docker Compose または Podman、フロントエンドイメージ内の nginx |

## クイックスタート

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

`scripts/start.sh` は、初回実行時に設定ファイルを生成し、リリースバイナリをビルドしてから `docker compose` でスタックを起動します。すべてのサービスが応答したと表示されたら、以下のアドレスで公開されています。

- フロントエンド: `http://localhost:3000`
- API: `http://localhost:8081`
- MCP サーバー: `http://localhost:8090`

Web UI にはサインアップページがありません。最初のアカウント（システム管理者になります）は、[クイックスタート](/ja/sylvode/getting-started/installation#quickstart) に示すとおり API で作成してください。

すべてのデプロイ方法については [インストールガイド](/ja/sylvode/getting-started/installation) を参照してください。

## ドキュメントセクション

| セクション | 説明 |
|---------|-------------|
| [インストール](/ja/sylvode/getting-started/installation) | Docker Compose、Podman、ソースビルド |
| [クイックスタート](/ja/sylvode/getting-started/installation#quickstart) | 最初の管理者、ワークスペース、プロジェクト、イシュー |
| [OpenPR からの移行](/ja/sylvode/getting-started/installation#migrating-from-openpr) | 名称の変更点、互換性の期間、アップグレード手順 |
| [ワークスペース管理](/ja/sylvode/workspace/) | ワークスペース、プロジェクト、メンバー、ボットトークン |
| [イシューと追跡](/ja/sylvode/issues/) | イシュー、ワークフロー状態、スプリント、ラベル |
| [ガバナンスセンター](/ja/sylvode/governance/) | 提案、投票、決定、信頼スコア |
| [REST API](/ja/sylvode/api/) | 認証、エンドポイント、レスポンス形式 |
| [MCP サーバー](/ja/sylvode/mcp-server/) | トランスポート、認証、ツール、リソース |
| [CLI](/ja/sylvode/cli/) | `sylvode` コマンドラインツール |
| [設定](/ja/sylvode/configuration/) | TOML 設定ファイル |
| [デプロイメント](/ja/sylvode/deployment/#docker) | Docker と本番環境へのデプロイ |
| [トラブルシューティング](/ja/sylvode/troubleshooting/) | よくある問題と解決策 |

## 関連プロジェクト

| リポジトリ | 説明 |
|------------|-------------|
| [sylvode](https://github.com/sylvode/sylvode) | Sylvode コアプラットフォーム（このプロジェクト） |
| [openpr-webhook](https://github.com/sylvode/sylvode) | Sylvode Webhook。Sylvode の Webhook 配信をエージェントへディスパッチするレシーバー |
| [prx](https://github.com/sylvode/prx) | AI アシスタントフレームワーク |
| [memory](https://github.com/sylvode/memory) | コーディングエージェント向けのローカルファースト MCP メモリ |

## プロジェクト情報

- **ライセンス:** MIT OR Apache-2.0
- **言語:** Rust（2024 エディション）
- **リポジトリ:** [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)
- **Rust ツールチェーン:** `rust-toolchain.toml` により 1.100.1 に固定
- **フロントエンド:** SvelteKit（Bun でビルド）
