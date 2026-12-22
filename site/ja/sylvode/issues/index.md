---
title: イシューと追跡
description: Sylvodeのイシュー（ワークアイテム）はコアの作業単位です。状態、優先度、担当者、スプリント、ラベル、コメントでタスク、バグ、機能を追跡します。
---
# イシューと追跡

イシュー（ワークアイテムとも呼ばれます）はSylvodeのコアの作業単位です。プロジェクト内のタスク、バグ、機能、その他あらゆる追跡可能な作業を表します。

## イシューフィールド

| フィールド | API名 | 必須 | 説明 |
|-------|----------|----------|-------------|
| タイトル | `title` | はい | 作業の短い説明 |
| 説明 | `description` | いいえ | より詳しい説明 |
| 状態 | `state` | いいえ | プロジェクトの有効なワークフローに含まれる状態（[ワークフロー](#workflow)を参照）。省略時はプロジェクトのデフォルト状態 |
| 優先度 | `priority` | いいえ | `low`、`medium`、`high`、`urgent` のいずれか。省略時は `medium` |
| 担当者 | `assignee_id` | いいえ | イシューを担当するユーザー（人間またはボット） |
| スプリント | `sprint_id` | いいえ | イシューが属するスプリント |
| 期日 | `due_at` | いいえ | 目標完了日 |
| ラベル | -- | いいえ | ラベル用エンドポイントで追加（[ラベル](#labels)を参照） |

## イシュー識別子

各イシューには、プロジェクトキーとプロジェクトごとの連番で構成される人間が読める識別子があります：

```
API-1, API-2, API-3, ...
FRONT-1, FRONT-2, ...
```

`GET /api/v1/issues/by-identifier/{identifier}` とMCPツール `work_items.get_by_identifier` で、識別子からイシューを検索できます。

## イシューの作成

### Web UIから

1. プロジェクトの **Issues** ビューを開きます。
2. イシューを作成し、タイトルと任意のフィールドを入力します。
3. 保存します。

### REST APIから

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/issues \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "title": "Implement user settings page",
    "description": "Add a settings page where users can update their profile.",
    "state": "todo",
    "priority": "medium",
    "assignee_id": "<user_uuid>"
  }'
```

### MCPから

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "title": "Implement user settings page",
      "state": "todo",
      "priority": "medium"
    }
  }
}
```

### CLIから

```bash
sylvode work-items create --project <project_uuid> --title "Implement user settings page" --state todo
```

## コメント

```bash
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"content": "Fixed in commit abc123. Ready for review."}'
```

コメントには `mentions`（ユーザーのUUID）を含めることができます。MCPツール `comments.create`、`comments.list`、`comments.delete`、および `sylvode comments list|create` からも利用できます。

## アクティビティフィード

変更はアクティビティフィードに記録され、イシュー単位、プロジェクト単位、ワークスペース単位で参照できます：

| エンドポイント | スコープ |
|----------|-------|
| `GET /api/v1/issues/{issue_id}/activities` | 1つのイシュー |
| `GET /api/v1/projects/{project_id}/activities` | 1つのプロジェクト |
| `GET /api/v1/workspaces/{workspace_id}/activities` | 1つのワークスペース |

## ファイルアップロード

`POST /api/v1/upload` は `file` フィールドを持つ `multipart/form-data` を受け付けます（最大50 MB）：

```bash
curl -X POST http://localhost:8081/api/v1/upload \
  -H "Authorization: Bearer <token>" \
  -F "file=@screenshot.png"
```

MCPからは、内容をbase64エンコードしてアップロードします：

```json
{
  "method": "tools/call",
  "params": {
    "name": "files.upload",
    "arguments": {
      "filename": "screenshot.png",
      "content_base64": "<base64_encoded_content>"
    }
  }
}
```

受け付ける拡張子：`png`、`jpg`、`jpeg`、`gif`、`webp`、`mp4`、`webm`、`mov`、`avi`、`zip`、`gz`、`tar.gz`、`log`、`txt`、`pdf`、`json`、`csv`、`xml`。MCPツール `work_items.create`、`work_items.update`、`comments.create` は `attachments` 引数を受け付けます。

## 検索

`GET /api/v1/search` は、イシュー（タイトルと説明）、プロジェクト（名前、キー、説明）、コメントを、大文字小文字を区別しない部分文字列一致で検索します：

```bash
curl -H "Authorization: Bearer <token>" \
  "http://localhost:8081/api/v1/search?q=authentication&type=issue&limit=20"
```

`type` は `issue`、`project`、`comment` のいずれかで（省略時は3種類すべて）、`limit` のデフォルトは50、最大は100です。MCPツール `search.all` と `sylvode search <QUERY>` も同じ検索を使います。`work_items.search` は、呼び出し元がアクセスできるプロジェクト全体からワークアイテムを検索します。

## MCPツール

| ツール | 必須パラメータ | 説明 |
|------|---------------------|-------------|
| `work_items.list` | `project_id` | プロジェクト内のイシューを一覧表示（フィルタとページネーション対応） |
| `work_items.get` | `work_item_id` | UUIDでイシューを取得 |
| `work_items.get_by_identifier` | `identifier` | 識別子（例：`API-42`）でイシューを取得 |
| `work_items.create` | `project_id`, `title` | イシューを作成 |
| `work_items.update` | `work_item_id` | イシューを更新 |
| `work_items.delete` | `work_item_id` | イシューを削除 |
| `work_items.search` | `query` | イシューを検索 |
| `comments.create` | `work_item_id`, `content` | コメントを追加 |
| `comments.list` | `work_item_id` | コメントを一覧表示 |
| `comments.delete` | `comment_id` | コメントを削除 |
| `files.upload` | `filename`, `content_base64` | ファイルをアップロード |

## 次のステップ

- [ワークフロー状態](#workflow) -- イシューのライフサイクル
- [スプリント計画](#sprints) -- イシューをスプリントに整理
- [ラベル](#labels) -- イシューを分類

---

## ワークフロー状態 {#workflow}

Sylvodeのすべてのイシューには、ワークフロー内の位置を表す**状態**があります。カンバンボードには状態ごとに1つのカラムが表示されます。

Sylvodeには4つの状態からなる組み込みのシステムワークフローが用意されており、カスタムワークフローもサポートしています。プロジェクトに適用されるワークフロー（**有効なワークフロー**）は、プロジェクト、ワークスペース、システムデフォルトの順に解決されます。

### 組み込みの状態

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> DN["Done"]
```

| 状態 | キー | カテゴリ | 初期状態 | 終了状態 |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `active` | はい | いいえ |
| Todo | `todo` | `active` | いいえ | いいえ |
| In Progress | `in_progress` | `active` | いいえ | いいえ |
| Done | `done` | `done` | いいえ | はい |

システムデフォルトのワークフローは変更できません。状態を変更するには、カスタムワークフローを作成してください。このワークフローの `done` カテゴリは、それを作成するマイグレーションによって設定されます。自分で作成する状態では、[カスタムワークフロー](#custom-workflows) に記載されたカテゴリから選択します。

### 状態の変更

APIがチェックするのは、新しい状態がプロジェクトの有効なワークフローに含まれているかどうかだけです。どの状態からどの状態へ移れるかは制限されておらず、任意の状態から任意の状態に設定できます。

有効なワークフローに含まれない状態を送信すると、リクエストは拒否され、`code` が `400` で、許可される状態を列挙したメッセージ（`state must be one of: ...`）を含むエラーエンベロープが返されます。

### カスタムワークフロー {#custom-workflows}

プロジェクトの有効なワークフローは次の順序で解決されます：

```
Project workflow  >  Workspace workflow  >  System default
```

ワークフローはワークスペースごとに作成し、プロジェクトに割り当てます。REST APIには、ワークスペース全体にワークフローを割り当てるエンドポイントはありません。カスタムワークフローは `workflows` テーブルと `workflow_states` テーブル（マイグレーション `0024_workflow_config.sql`）に保存されます。

各状態には次のプロパティがあります：

| フィールド | タイプ | 説明 |
|-------|------|-------------|
| `key` | string | 機械可読な識別子（例：`in_review`）。ワークフロー内で一意 |
| `display_name` | string | 人間が読める名前（例：「In Review」） |
| `category` | string | `unstarted`、`active`、`completed`、`cancelled` のいずれか（デフォルトは `active`） |
| `position` | integer | 表示順。ワークフロー内で一意 |
| `color` | string | 状態バッジの色 |
| `is_initial` | boolean | 新しいイシューのデフォルト状態かどうか |
| `is_terminal` | boolean | この状態が完了を表すかどうか |

#### APIでカスタムワークフローを作成する

**ステップ1 -- ワークスペースにワークフローを作成：**

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/workflows \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Engineering Flow",
    "description": "Adds review and QA states"
  }'
```

**ステップ2 -- ワークフローに状態を追加：**

```bash
curl -X POST http://localhost:8081/api/v1/workflows/<workflow_id>/states \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "key": "in_review",
    "display_name": "In Review",
    "category": "active",
    "position": 4,
    "color": "#f59e0b",
    "is_initial": false,
    "is_terminal": false
  }'
```

**ステップ3 -- ワークフローをプロジェクトに割り当て：**

```bash
curl -X PUT http://localhost:8081/api/v1/projects/<project_id>/workflow \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"workflow_id": "<workflow_id>"}'
```

`"workflow_id": null` を送信するとプロジェクト独自のワークフローが解除され、再びワークスペースまたはシステムのワークフローが適用されます。

#### ワークフローエンドポイント

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/workflows` | ワークフローを作成（`name`、任意で `description`） |
| GET | `/api/v1/workspaces/{workspace_id}/workflows` | ワークフローを一覧表示 |
| GET / PUT / DELETE | `/api/v1/workflows/{workflow_id}` | ワークフローの取得・更新・削除 |
| GET / POST | `/api/v1/workflows/{workflow_id}/states` | 状態の一覧表示・追加 |
| PUT | `/api/v1/workflows/{workflow_id}/states/reorder` | 状態の並べ替え（`state_ids`） |
| PUT / DELETE | `/api/v1/workflow-states/{state_id}` | 状態の更新・削除 |
| PUT | `/api/v1/projects/{project_id}/workflow` | ワークフローをプロジェクトに割り当て（`workflow_id`） |
| GET | `/api/v1/projects/{project_id}/workflow/effective` | プロジェクトの有効なワークフローを取得 |

Web UIでは **Workspace → Workflows** でワークフローを管理します。

#### 例：6状態のエンジニアリングワークフロー

```mermaid
graph LR
    BL["Backlog"] --> TD["Todo"]
    TD --> IP["In Progress"]
    IP --> IR["In Review"]
    IR --> QA["QA"]
    QA --> DN["Done"]
```

| 状態 | キー | カテゴリ | 初期状態 | 終了状態 |
|-------|-----|----------|---------|----------|
| Backlog | `backlog` | `unstarted` | はい | いいえ |
| Todo | `todo` | `unstarted` | いいえ | いいえ |
| In Progress | `in_progress` | `active` | いいえ | いいえ |
| In Review | `in_review` | `active` | いいえ | いいえ |
| QA | `qa` | `active` | いいえ | いいえ |
| Done | `done` | `completed` | いいえ | はい |

### カンバンボード

プロジェクトの **Board** ビューには、有効なワークフローの状態ごとに1つのカラムが状態の順に並び、イシューがカードとして表示されます。`GET /api/v1/projects/{project_id}/board` はボードのデータを返します。

### APIで状態を更新する

```bash
# Move an issue to "in_progress"
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"state": "in_progress"}'
```

### MCPで状態を更新する

```json
{
  "method": "tools/call",
  "params": {
    "name": "work_items.update",
    "arguments": {
      "work_item_id": "<issue_uuid>",
      "state": "in_progress"
    }
  }
}
```

### 優先度レベル

| 優先度 | 値 |
|----------|-------|
| 低 | `low` |
| 中 | `medium`（デフォルト） |
| 高 | `high` |
| 緊急 | `urgent` |

### 次のステップ

- [スプリント計画](#sprints) -- イシューをスプリントに整理
- [ラベル](#labels) -- イシューを分類
- [イシュー概要](/ja/sylvode/issues/) -- イシューのフィールド

---

## スプリント管理 {#sprints}

スプリントは、作業を整理・追跡するための期間を区切ったイテレーションです。各スプリントはプロジェクトに属し、名前、任意の日付、ステータスを持ちます。Web UIでは、スプリントはプロジェクトの **Cycles** ビューで管理します。

### スプリントの作成

#### APIから

```bash
curl -X POST http://localhost:8081/api/v1/projects/<project_id>/sprints \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Sprint 1",
    "start_date": "2026-03-24",
    "end_date": "2026-04-07"
  }'
```

#### MCPから

```json
{
  "method": "tools/call",
  "params": {
    "name": "sprints.create",
    "arguments": {
      "project_id": "<project_uuid>",
      "name": "Sprint 1",
      "start_date": "2026-03-24",
      "end_date": "2026-04-07"
    }
  }
}
```

### スプリントフィールド

| フィールド | API名 | 必須 | 説明 |
|-------|----------|----------|-------------|
| 名前 | `name` | はい | スプリント名（例：「Sprint 1」） |
| 説明 | `description` | いいえ | スプリントの目標やメモ |
| 開始日 | `start_date` | いいえ | スプリントの開始日 |
| 終了日 | `end_date` | いいえ | スプリントの終了日 |
| ステータス | `status` | いいえ | `planned`（デフォルト）、`active`、`completed`、`cancelled` のいずれか |

ステータスはスプリントの作成時または更新時に明示的に設定します。スプリントのステータスを `active` に変更するとWebhookイベント `sprint.started` が、`completed` に変更すると `sprint.completed` が発行されます。

### イシューのスプリントへの割り当て

イシューの `sprint_id` を設定します：

```bash
curl -X PUT http://localhost:8081/api/v1/issues/<issue_id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"sprint_id": "<sprint_uuid>"}'
```

MCPツール `work_items.create` と `work_items.update` も `sprint_id` を受け付けます。

### スプリントエンドポイント

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| POST | `/api/v1/projects/{project_id}/sprints` | スプリントを作成 |
| GET | `/api/v1/projects/{project_id}/sprints` | プロジェクトのスプリントを一覧表示 |
| PUT | `/api/v1/sprints/{id}` | スプリントを更新（ステータスを含む） |
| DELETE | `/api/v1/sprints/{id}` | スプリントを削除 |

### スプリント計画のワークフロー

典型的なサイクル：

1. 開始日と終了日を指定して**スプリントを作成**します。作成直後は `planned` です。
2. **バックログを確認**し、含めるイシューに `sprint_id` を設定します。
3. スプリントのイシューに**優先度と担当者を設定**します。
4. ステータスを `active` にして**スプリントを開始**します。
5. ボードで**進捗を追跡**します。
6. ステータスを `completed` にして**スプリントを完了**します。

### MCPツール

| ツール | 必須パラメータ | 説明 |
|------|---------------------|-------------|
| `sprints.list` | `project_id` | プロジェクト内のスプリントを一覧表示 |
| `sprints.create` | `project_id`, `name` | スプリントを作成。`description`、`start_date`、`end_date`、`status` は任意 |
| `sprints.update` | `sprint_id` | 名前、日付、ステータスを更新 |
| `sprints.delete` | `sprint_id` | スプリントを削除 |

CLIでは `sylvode sprints list --project <PROJECT>` を使用できます。

### 次のステップ

- [ワークフロー状態](#workflow) -- イシューの状態
- [ラベル](#labels) -- イシューを分類
- [イシュー概要](/ja/sylvode/issues/) -- イシューのフィールド

---

## ラベル {#labels}

ラベルはイシューの分類とフィルタリングに使います。各ラベルには名前、色、任意の説明があります。ラベルは**ワークスペース**に属します。ワークスペース内のすべてのプロジェクトでラベルを使用でき、プロジェクトのラベル一覧を取得するとそのワークスペースのラベルが返されます。

### ラベルの作成

#### APIから

```bash
curl -X POST http://localhost:8081/api/v1/workspaces/<workspace_id>/labels \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "bug",
    "color": "#ef4444",
    "description": "Something is not working"
  }'
```

`name` は必須で、`color` と `description` は任意です。

#### MCPから

```json
{
  "method": "tools/call",
  "params": {
    "name": "labels.create",
    "arguments": {
      "name": "bug",
      "color": "#ef4444"
    }
  }
}
```

### ラベル体系の例

以下は提案であり、Sylvodeがラベルを自動作成することはありません。

#### タイプ別

| ラベル | 色 | 説明 |
|-------|-------|-------------|
| `bug` | `#ef4444`（赤） | 何かが壊れている |
| `feature` | `#3b82f6`（青） | 新機能のリクエスト |
| `enhancement` | `#8b5cf6`（紫） | 既存機能の改善 |
| `documentation` | `#06b6d4`（シアン） | ドキュメントの更新 |
| `refactor` | `#f59e0b`（アンバー） | コードのリファクタリング |

#### 優先度別

| ラベル | 色 | 説明 |
|-------|-------|-------------|
| `P0-critical` | `#dc2626`（赤） | 本番環境がダウン |
| `P1-high` | `#ea580c`（オレンジ） | 主要機能が壊れている |
| `P2-medium` | `#eab308`（黄） | 重大ではない問題 |
| `P3-low` | `#22c55e`（緑） | あると便利 |

### イシューへのラベル追加

#### APIから

```bash
# Add one label to an issue
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/<label_id> \
  -H "Authorization: Bearer <token>"

# Add several labels at once
curl -X POST http://localhost:8081/api/v1/issues/<issue_id>/labels/batch \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"label_ids": ["<label_uuid>", "<label_uuid>"]}'
```

#### MCPから

| ツール | 必須パラメータ | 説明 |
|------|---------------------|-------------|
| `work_items.add_label` | `work_item_id`, `label_id` | ラベルを1つ追加 |
| `work_items.add_labels` | `work_item_id`, `label_ids` | 複数のラベルを追加 |
| `work_items.remove_label` | `work_item_id`, `label_id` | ラベルを削除 |
| `work_items.list_labels` | `work_item_id` | イシューのラベルを一覧表示 |

### ラベルエンドポイント

| メソッド | エンドポイント | 説明 |
|--------|----------|-------------|
| POST | `/api/v1/workspaces/{workspace_id}/labels` | ラベルを作成 |
| GET | `/api/v1/workspaces/{workspace_id}/labels` | ワークスペースのラベルを一覧表示 |
| GET | `/api/v1/projects/{project_id}/labels` | プロジェクトで使用できるラベルを一覧表示 |
| PUT | `/api/v1/labels/{id}` | ラベルを更新 |
| DELETE | `/api/v1/labels/{id}` | ラベルを削除 |
| GET | `/api/v1/issues/{issue_id}/labels` | イシューのラベルを一覧表示 |
| POST | `/api/v1/issues/{issue_id}/labels/{label_id}` | イシューにラベルを追加 |
| POST | `/api/v1/issues/{issue_id}/labels/batch` | 複数のラベルを追加（`label_ids`） |
| DELETE | `/api/v1/issues/{issue_id}/labels/{label_id}` | イシューからラベルを削除 |

### ラベル管理のMCPツール

| ツール | 必須パラメータ | 説明 |
|------|---------------------|-------------|
| `labels.list` | -- | ワークスペースのラベルを一覧表示 |
| `labels.list_by_project` | `project_id` | プロジェクトで使用できるラベルを一覧表示 |
| `labels.create` | `name` | ラベルを作成。`color` は任意 |
| `labels.update` | `label_id` | 名前、色、説明を更新 |
| `labels.delete` | `label_id` | ラベルを削除 |

CLIでは `sylvode labels list [--project <PROJECT>]` を使用できます。

### 次のステップ

- [イシュー概要](/ja/sylvode/issues/) -- イシューのフィールド
- [ワークフロー状態](#workflow) -- イシューのライフサイクル
- [スプリント計画](#sprints) -- ラベル付きイシューをスプリントに整理
