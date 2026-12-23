---
title: ルールエンジン概要
description: "WAFルールエンジンの仕組み。YAMLベースの宣言型ルール、複数のルールソース、パラノイアレベル、ホットリロード、16フェーズ検出パイプライン。"
---
# ルールエンジン

WAFは宣言型のYAMLベースのルールエンジンを使用してWebの攻撃を検出・ブロックします。ルールは何を検査するか、どのようにマッチするか、どのアクションを取るかを記述します。エンジンはすべての受信リクエストを16の順次検出フェーズにわたる有効な全ルールに対して評価します。

## ルールの仕組み

各ルールは4つの主要コンポーネントで構成されます：

1. **フィールド** -- リクエストのどの部分を検査するか（パス、クエリ、ボディ、ヘッダーなど）
2. **オペレーター** -- 値をどのようにマッチするか（regex、contains、detect_sqliなど）
3. **値** -- マッチするパターンまたはしきい値
4. **アクション** -- ルールがマッチしたときに何をするか（block、log、allow）

```yaml
- id: "CUSTOM-001"
  name: "Block admin path from external IPs"
  category: "access-control"
  severity: "high"
  field: "path"
  operator: "regex"
  value: "(?i)^/admin"
  action: "block"
```

## ルールソース

WAFには4カテゴリにわたる398ルールが付属しています：

| ソース | ファイル | ルール数 | 説明 |
|--------|-------|-------|-------------|
| OWASP CRS | 21 | 310 | OWASP ModSecurity Core Rule Set v4（YAMLに変換済み） |
| ModSecurity | 4 | 46 | IPレピュテーション、DoS、データ漏洩のコミュニティルール |
| CVEパッチ | 7 | 39 | Log4Shell、Spring4Shell、MOVEitなどの標的型仮想パッチ |
| カスタム | 1 | 3 | アプリケーション固有ルールのサンプルテンプレート |

さらに、WAFにはバイナリにコンパイルされた10以上の内蔵検出チェッカーが含まれています：

- SQLインジェクション（libinjection + regex）
- クロスサイトスクリプティング（libinjection + regex）
- リモートコード実行 / コマンドインジェクション
- ローカル/リモートファイルインクルード
- サーバーサイドリクエストフォージェリ（SSRF）
- パス/ディレクトリトラバーサル
- スキャナー検出（Nmap、Niktoなど）
- ボット検出（悪意のあるボット、AIクローラー、ヘッドレスブラウザ）
- プロトコル違反検出
- 機密語検出（Aho-Corasickマルチパターンマッチング）

## ルールフォーマット

WAFは3つのルールファイルフォーマットをサポートします：

| フォーマット | 拡張子 | 説明 |
|--------|-----------|-------------|
| YAML | `.yaml`、`.yml` | WAFネイティブフォーマット（推奨） |
| ModSecurity | `.conf` | SecRuleディレクティブ（基本サブセット：ARGS、REQUEST_HEADERS、REQUEST_URI、REQUEST_BODY） |
| JSON | `.json` | ルールオブジェクトのJSON配列 |

完全なスキーマリファレンスについては[YAML構文](#yaml-syntax)を参照してください。

## パラノイアレベル

各ルールはパラノイアレベル（1〜4）を宣言し、マッチの積極性を制御します。レベルが高いほど多くの攻撃を検出しますが、誤検知リスクも高まります。

| レベル | 名称 | 説明 | 誤検知リスク |
|-------|------|-------------|---------------------|
| 1 | デフォルト | 信頼性の高いルール、本番環境向け | 非常に低い |
| 2 | 推奨 | より広いカバレッジ、わずかな誤検知リスク | 低い |
| 3 | 積極的 | 広範なヒューリスティック、チューニングが必要 | 中程度 |
| 4 | 最大 | 推測的なパターンを含むすべて | 高い |

::: tip
本番環境ではパラノイアレベル1から始めてください。ログを監視し、除外をチューニングしてから段階的に高いレベルを有効化してください。
:::

## ホットリロード

WAFはファイルの変更について`rules/`ディレクトリを監視し、ファイルが作成、変更、または削除されると自動的にルールをリロードします。変更は設定されたデバウンスウィンドウ（デフォルト：500ms）内に有効になります。

手動でリロードをトリガーすることもできます：

```bash
# Via CLI
prx-waf rules reload

# Via SIGHUP (Unix only)
kill -HUP $(pgrep waf)
```

ルールのリロードはアトミックです -- 新しいセットが完全にコンパイルされて準備ができるまで、古いルールセットがトラフィックを処理し続けます。

## ディレクトリレイアウト

```
rules/
├── owasp-crs/          # OWASP CRS v4 (21 files, 310 rules)
│   ├── sqli.yaml       # SQL injection (CRS 942xxx)
│   ├── xss.yaml        # Cross-site scripting (CRS 941xxx)
│   ├── rce.yaml        # Remote code execution (CRS 932xxx)
│   └── ...
├── modsecurity/        # ModSecurity community rules
├── cve-patches/        # CVE virtual patches (Log4Shell, Spring4Shell, etc.)
├── custom/             # Your application-specific rules
└── tools/              # Rule validation and sync utilities
```

## 次のステップ

- [YAML構文](#yaml-syntax) -- 完全なルールスキーマリファレンス
- [内蔵ルール](#builtin-rules) -- OWASP CRSとCVEパッチの詳細なカバレッジ
- [カスタムルール](#custom-rules) -- 独自の検出ルールを作成する

---

## YAMLルール構文 {#yaml-syntax}

このページはWAFが使用する完全なYAMLルールスキーマを文書化しています。すべてのルールファイルはこの構造に従います。

### ファイル構造

各YAMLルールファイルはトップレベルのメタデータセクションの後にルールのリストが続きます：

```yaml
version: "1.0"                     # Schema version (required)
description: "Short description"   # Human-readable label (required)
source: "OWASP CRS v4.25.0"       # Origin of the rules (optional)
license: "Apache-2.0"             # SPDX license identifier (optional)

rules:
  - <rule>
  - <rule>
```

### ルールスキーマ

`rules`リスト内の各ルールは以下のフィールドを持ちます：

```yaml
- id: "CRS-942100"              # Unique string ID (REQUIRED)
  name: "SQL injection attack"  # Short description (REQUIRED)
  category: "sqli"              # Category tag (REQUIRED)
  severity: "critical"          # Severity level (REQUIRED)
  paranoia: 1                   # Paranoia level 1-4 (optional, default: 1)
  field: "all"                  # Request field to inspect (REQUIRED)
  operator: "regex"             # Match operator (REQUIRED)
  value: "(?i)select.+from"     # Pattern or threshold (REQUIRED)
  action: "block"               # Action on match (REQUIRED)
  tags:                         # String tags (optional)
    - "owasp-crs"
    - "sqli"
  crs_id: 942100                # Original CRS numeric ID (optional)
  reference: "https://..."      # CVE or documentation link (optional)
```

#### 必須フィールド

| フィールド | タイプ | 説明 |
|-------|------|-------------|
| `id` | `string` | すべてのルールファイルで一意な識別子。フォーマット：`<PREFIX>-<CATEGORY>-<NNN>` |
| `name` | `string` | 短い人間が読める説明（最大約120文字） |
| `category` | `string` | フィルタリングとレポートのためのカテゴリタグ |
| `severity` | `string` | 以下のいずれか：`critical`、`high`、`medium`、`low`、`info`、`notice`、`warning`、`error`、`unknown` |
| `field` | `string` | 検査するリクエストのどの部分か（フィールドリファレンス参照） |
| `operator` | `string` | 値をどのようにマッチするか（オペレーターリファレンス参照） |
| `value` | `string` | パターン、しきい値、またはワードリストファイル名 |
| `action` | `string` | ルールがマッチしたときに何をするか（アクションリファレンス参照） |

#### オプションフィールド

| フィールド | タイプ | デフォルト | 説明 |
|-------|------|---------|-------------|
| `paranoia` | `integer` | `1` | パラノイアレベル1〜4 |
| `tags` | `string[]` | `[]` | フィルタリングとダッシュボード表示のためのタグ |
| `crs_id` | `integer` | -- | 元のOWASP CRS数値ID |
| `reference` | `string` | -- | CVE、OWASPの記事、または根拠へのURL |

### フィールドリファレンス

`field`の値はHTTPリクエストのどの部分を検査するかを決定します：

| フィールド | 検査対象 |
|-------|----------|
| `path` | リクエストURIパス（クエリ文字列なし） |
| `query` | クエリ文字列（すべてのパラメーター、デコード済み） |
| `body` | リクエストボディ（デコード済み） |
| `headers` | すべてのリクエストヘッダー（name: valueペア） |
| `user_agent` | User-Agentヘッダーのみ |
| `cookies` | リクエストクッキー |
| `method` | HTTPメソッド（GET、POST、PUTなど） |
| `content_type` | Content-Typeヘッダー |
| `content_length` | Content-Length値（数値比較用） |
| `path_length` | URIパスの長さ（数値比較用） |
| `query_arg_count` | クエリパラメーター数（数値比較用） |
| `all` | 上記すべてのフィールドを結合 |

### オペレーターリファレンス

`operator`の値は`value`が検査フィールドに対してどのようにマッチするかを決定します：

| オペレーター | 説明 | 値フォーマット |
|----------|-------------|--------------|
| `regex` | PCRE互換正規表現 | 正規表現パターン |
| `contains` | フィールドがリテラル文字列を含む | リテラル文字列 |
| `equals` | フィールドが値に完全一致（大文字小文字を区別） | リテラル文字列 |
| `not_in` | フィールド値がリストに含まれない | カンマ区切りリスト |
| `gt` | フィールド値（数値）がより大きい | 数値文字列 |
| `lt` | フィールド値（数値）がより小さい | 数値文字列 |
| `ge` | フィールド値（数値）が以上 | 数値文字列 |
| `le` | フィールド値（数値）が以下 | 数値文字列 |
| `detect_sqli` | libinjectionによるSQLインジェクション検出 | `"true"`または`""` |
| `detect_xss` | libinjectionによるXSS検出 | `"true"`または`""` |
| `pm_from_file` | ワードリストファイルに対するフレーズマッチ | `owasp-crs/data/`内のファイル名 |
| `pm` | インラインリストに対するフレーズマッチ | カンマ区切りフレーズ |

### アクションリファレンス

`action`の値はルールがマッチしたときに何が起こるかを決定します：

| アクション | 説明 |
|--------|-------------|
| `block` | 403 Forbiddenレスポンスでリクエストを拒否 |
| `log` | リクエストを許可するがマッチをログに記録（監視モード） |
| `allow` | リクエストを明示的に許可（他のルールを上書き） |
| `deny` | `block`のエイリアス |
| `redirect` | リクエストをリダイレクト（エンジン固有の設定） |
| `drop` | 接続をサイレントにドロップ |

::: tip
`action: block`に切り替える前に誤検知を監視するために、新しいルールは`action: log`で始めてください。
:::

### ID名前空間の規則

ルールIDは確立されたプレフィックス規則に従う必要があります：

| ディレクトリ | IDプレフィックス | サンプル |
|-----------|-----------|---------|
| `owasp-crs/` | `CRS-<number>` | `CRS-942100` |
| `modsecurity/` | `MODSEC-<CATEGORY>-<NNN>` | `MODSEC-IP-001` |
| `cve-patches/` | `CVE-<YEAR>-<SHORT>-<NNN>` | `CVE-2021-LOG4J-001` |
| `custom/` | `CUSTOM-<CATEGORY>-<NNN>` | `CUSTOM-API-001` |

### 完全なサンプル

```yaml
version: "1.0"
description: "Application-specific access control rules"
source: "custom"
license: "Apache-2.0"

rules:
  - id: "CUSTOM-API-001"
    name: "Block access to internal admin API"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/internal/"
    action: "block"
    tags: ["custom", "access-control"]

  - id: "CUSTOM-BOT-001"
    name: "Log suspicious automated tool user-agents"
    category: "scanner"
    severity: "medium"
    paranoia: 2
    field: "user_agent"
    operator: "regex"
    value: "(?i)(masscan|zgrab|python-requests/|go-http-client)"
    action: "log"
    tags: ["custom", "bot", "scanner"]

  - id: "CUSTOM-RATE-001"
    name: "Block requests with excessive query parameters"
    category: "dos"
    severity: "medium"
    paranoia: 1
    field: "query_arg_count"
    operator: "gt"
    value: "50"
    action: "block"
    tags: ["custom", "dos"]
```

### ルールの検証

デプロイ前にルールファイルを検証：

```bash
# Validate all rules
python rules/tools/validate.py rules/

# Validate a specific file
python rules/tools/validate.py rules/custom/myapp.yaml
```

バリデーターは以下をチェックします：
- 必須フィールドが存在する
- すべてのファイルで重複するルールIDがない
- severityとactionの値が有効
- パラノイアレベルが1〜4の範囲内
- 正規表現が正しくコンパイルされる
- 数値オペレーターが文字列値で使用されていない

### 次のステップ

- [内蔵ルール](#builtin-rules) -- OWASP CRSとCVEパッチルールを探索する
- [カスタムルール](#custom-rules) -- 独自のルールをステップバイステップで作成する
- [ルールエンジン概要](/ja/waf/rules/) -- 検出パイプラインがルールを処理する方法

---

## 内蔵ルール {#builtin-rules}

WAFには3つのカテゴリにわたる398の事前構築ルールと、バイナリにコンパイルされた10以上の検出チェッカーが付属しています。これらを組み合わせることで、OWASPトップ10と既知のCVEエクスプロイトの包括的なカバレッジを提供します。

### OWASP Core Rule Set（310ルール）

OWASP CRSルールは[OWASP ModSecurity Core Rule Set v4](https://github.com/coreruleset/coreruleset)からWAFのネイティブYAMLフォーマットに変換されています。最も一般的なWebの攻撃ベクターをカバーしています：

| ファイル | CRS ID | ルール数 | カテゴリ |
|------|---------|-------|----------|
| `sqli.yaml` | 942xxx | 約87 | SQLインジェクション |
| `xss.yaml` | 941xxx | 約41 | クロスサイトスクリプティング |
| `rce.yaml` | 932xxx | 約30 | リモートコード実行 |
| `lfi.yaml` | 930xxx | 約20 | ローカルファイルインクルード |
| `rfi.yaml` | 931xxx | 約12 | リモートファイルインクルード |
| `php-injection.yaml` | 933xxx | 約18 | PHPインジェクション |
| `java-injection.yaml` | 944xxx | 約15 | Java / Expression Languageインジェクション |
| `generic-attack.yaml` | 934xxx | 約12 | Node.js、SSI、HTTPスプリッティング |
| `scanner-detection.yaml` | 913xxx | 約10 | セキュリティスキャナーUA検出 |
| `protocol-enforcement.yaml` | 920xxx | 約15 | HTTPプロトコル準拠 |
| `protocol-attack.yaml` | 921xxx | 約10 | リクエストスマグリング、CRLFインジェクション |
| `multipart-attack.yaml` | 922xxx | 約8 | マルチパートバイパス |
| `method-enforcement.yaml` | 911xxx | 約5 | HTTPメソッドアローリスト |
| `session-fixation.yaml` | 943xxx | 約6 | セッション固定 |
| `web-shells.yaml` | 955xxx | 約8 | Webシェル検出 |
| `response-*.yaml` | 950〜956xxx | 約13 | レスポンス検査 |

#### ワードリストデータファイル

OWASP CRSルールは`rules/owasp-crs/data/`に保存された20以上のワードリストファイルに対してフレーズマッチ（`pm_from_file`）を使用します：

- `scanners-user-agents.data` -- 既知のスキャナーユーザーエージェント文字列
- `lfi-os-files.data` -- 機密OSファイルパス
- `sql-errors.data` -- データベースエラーメッセージパターン
- その他多数

### ModSecurityコミュニティルール（46ルール）

OWASP CRSで完全にカバーされていない脅威カテゴリのための手作りルール：

| ファイル | ルール数 | カテゴリ |
|------|-------|----------|
| `ip-reputation.yaml` | 約15 | ボット/スキャナー/プロキシIP検出 |
| `dos-protection.yaml` | 約12 | DoSと異常なリクエストパターン |
| `data-leakage.yaml` | 約10 | PIIと認証情報漏洩検出 |
| `response-checks.yaml` | 約9 | レスポンスボディ検査 |

### CVE仮想パッチ（39ルール）

高プロファイルCVEの標的型検出ルール。これらは仮想パッチとして機能し、エクスプロイトの試みが脆弱なアプリケーションに到達する前にブロックします：

| ファイル | CVE | 説明 |
|------|--------|-------------|
| `2021-log4shell.yaml` | CVE-2021-44228、CVE-2021-45046 | Apache Log4j JNDIルックアップによるRCE |
| `2022-spring4shell.yaml` | CVE-2022-22965、CVE-2022-22963 | Spring Framework RCE |
| `2022-text4shell.yaml` | CVE-2022-42889 | Apache Commons Text RCE |
| `2023-moveit.yaml` | CVE-2023-34362、CVE-2023-36934 | MOVEit Transfer SQLインジェクション |
| `2024-xz-backdoor.yaml` | CVE-2024-3094 | XZ Utilsバックドア検出 |
| `2024-recent.yaml` | 複数 | 2024年の高プロファイルCVE |
| `2025-recent.yaml` | 複数 | 2025年の高プロファイルCVE |

::: tip
CVEパッチルールはデフォルトでパラノイアレベル1に設定されており、すべての設定でアクティブです。特定のエクスプロイトペイロードを標的とするため、誤検知率が非常に低いです。
:::

### 内蔵検出チェッカー

YAMLルールに加えて、WAFにはバイナリにコンパイルされた検出チェッカーが含まれています。これらは検出パイプラインの専用フェーズで実行されます：

| フェーズ | チェッカー | 説明 |
|-------|---------|-------------|
| 1〜4 | IPアローリスト/ブロックリスト | CIDRベースのIPフィルタリング |
| 5 | CC/DDoSレートリミッター | IPごとのスライディングウィンドウレート制限 |
| 6 | スキャナー検出 | 脆弱性スキャナーフィンガープリント（Nmap、Niktoなど） |
| 7 | ボット検出 | 悪意のあるボット、AIクローラー、ヘッドレスブラウザ |
| 8 | SQLインジェクション | libinjection + regexパターン |
| 9 | XSS | libinjection + regexパターン |
| 10 | RCE / コマンドインジェクション | OSコマンドインジェクションパターン |
| 11 | ディレクトリトラバーサル | パストラバーサル（`../`）検出 |
| 14 | 機密データ | Aho-Corasickマルチパターン PII/認証情報検出 |
| 15 | アンチホットリンク | ホストごとのRefererベース検証 |
| 16 | CrowdSec | バウンサー決定 + AppSec検査 |

### ルールの更新

付属ツールを使用して上流ソースからルールを同期できます：

```bash
# Check for updates
python rules/tools/sync.py --check

# Sync OWASP CRS to a specific release
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/ --tag v4.10.0

# Sync to latest
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/

# Hot-reload after updating
prx-waf rules reload
```

### ルール統計

CLIで現在のルール統計を表示：

```bash
prx-waf rules stats
```

出力例：

```
Rule Statistics
===============
  OWASP CRS:    310 rules (21 files)
  ModSecurity:   46 rules (4 files)
  CVE Patches:   39 rules (7 files)
  Custom:         3 rules (1 file)
  ─────────────────────────
  Total:        398 rules (33 files)

  Enabled:      395
  Disabled:       3
  Paranoia 1:   280
  Paranoia 2:    78
  Paranoia 3:    30
  Paranoia 4:    10
```

### 次のステップ

- [カスタムルール](#custom-rules) -- 独自のルールを作成する
- [YAML構文](#yaml-syntax) -- 完全なルールスキーマリファレンス
- [ルールエンジン概要](/ja/waf/rules/) -- パイプラインがルールを評価する方法

---

## カスタムルール {#custom-rules}

WAFでは特定のアプリケーションに合わせたカスタム検出ルールを簡単に作成できます。カスタムルールはYAMLで作成され、`rules/custom/`ディレクトリに配置します。

### はじめに

1. `rules/custom/`に新しいYAMLファイルを作成：

```bash
cp rules/custom/example.yaml rules/custom/myapp.yaml
```

2. [YAMLルールスキーマ](#yaml-syntax)に従ってファイルを編集。

3. デプロイ前に検証：

```bash
python rules/tools/validate.py rules/custom/myapp.yaml
```

4. ルールは自動的にホットリロードされます。または手動でリロードをトリガー：

```bash
prx-waf rules reload
```

### サンプル：内部パスへのアクセスをブロック

内部APIエンドポイントへの外部アクセスを防止：

```yaml
version: "1.0"
description: "Block access to internal paths"

rules:
  - id: "CUSTOM-ACCESS-001"
    name: "Block internal API endpoints"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/(internal|_debug|_profiler|actuator)/"
    action: "block"
    tags: ["custom", "access-control"]
```

### サンプル：不審なUser-Agentを検出

監視のために自動化ツールからのリクエストをログ：

```yaml
  - id: "CUSTOM-BOT-001"
    name: "Log suspicious automated tool user-agents"
    category: "scanner"
    severity: "medium"
    paranoia: 2
    field: "user_agent"
    operator: "regex"
    value: "(?i)(masscan|zgrab|python-requests/|go-http-client|curl/)"
    action: "log"
    tags: ["custom", "bot", "scanner"]
```

### サンプル：クエリパラメーターによるレート制限

過剰なクエリパラメーターを持つリクエストをブロック（DoS攻撃に一般的）：

```yaml
  - id: "CUSTOM-DOS-001"
    name: "Block excessive query parameters"
    category: "dos"
    severity: "medium"
    paranoia: 1
    field: "query_arg_count"
    operator: "gt"
    value: "50"
    action: "block"
    tags: ["custom", "dos"]
```

### サンプル：特定のファイル拡張子をブロック

バックアップや設定ファイルへのアクセスを防止：

```yaml
  - id: "CUSTOM-FILE-001"
    name: "Block access to backup and config files"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)\\.(bak|backup|old|orig|sql|tar|gz|zip|7z|rar|conf|env|ini|log)$"
    action: "block"
    tags: ["custom", "access-control", "file-extension"]
```

### サンプル：クレデンシャルスタッフィングを検出

高速なログイン試行を検出（内蔵レートリミッターと組み合わせて有効）：

```yaml
  - id: "CUSTOM-AUTH-001"
    name: "Log login endpoint access for monitoring"
    category: "access-control"
    severity: "low"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/(api/)?(login|signin|authenticate|auth/token)"
    action: "log"
    tags: ["custom", "authentication", "monitoring"]
```

### サンプル：CVE仮想パッチ

特定の脆弱性に対する即時仮想パッチを作成：

```yaml
  - id: "CUSTOM-CVE-001"
    name: "Virtual patch for MyApp RCE (CVE-2026-XXXXX)"
    category: "rce"
    severity: "critical"
    paranoia: 1
    field: "body"
    operator: "regex"
    value: "(?i)\\$\\{jndi:(ldap|rmi|dns)://[^}]+\\}"
    action: "block"
    tags: ["custom", "cve", "rce"]
    reference: "https://nvd.nist.gov/vuln/detail/CVE-2026-XXXXX"
```

### 複雑なロジックにRhaiスクリプトを使用

パターンマッチング以上のことを必要とするルールには、WAFはフェーズ12でRhaiスクリプティングをサポートします：

```rhai
// rules/custom/scripts/geo-block.rhai
// Block requests from specific countries during maintenance
fn check(ctx) {
    let path = ctx.path;
    let country = ctx.geo_country;

    if path.starts_with("/maintenance") && country != "US" {
        return block("Maintenance mode: US-only access");
    }

    allow()
}
```

::: info
Rhaiスクリプトはサンドボックス化された環境で実行されます。ファイルシステム、ネットワーク、またはリクエストコンテキスト外のシステムリソースにアクセスできません。
:::

### ベストプラクティス

1. **`action: log`から始める** -- 早期に誤検知を捕捉するためにブロックする前に監視する。

2. **特定のregexアンカーを使用** -- 誤検知を引き起こす部分マッチを防ぐために`^`と`$`を使用する。

3. **適切なパラノイアレベルを設定** -- ルールが正当なトラフィックにマッチする可能性がある場合、レベル1でブロックする代わりにパラノイアを2または3に設定する。

4. **非キャプチャグループを使用** -- 明確さとパフォーマンスのために`(...)`の代わりに`(?:...)`を使用する。

5. **説明的なタグを追加** -- タグは管理UIに表示され、セキュリティイベントのフィルタリングに役立つ。

6. **参照を含める** -- 関連するCVE、OWASPの記事、または内部ドキュメントへのリンクを持つ`reference`URLを追加する。

7. **正規表現をテスト** -- デプロイ前に正規表現パターンを検証：

```bash
python3 -c "import re; re.compile('your_pattern')"
```

8. **デプロイ前に検証** -- 常にバリデーターを実行：

```bash
python rules/tools/validate.py rules/custom/
```

### CLIでインポート

ファイルやURLからCLIを使用してルールをインポートすることもできます：

```bash
# Import from a local file
prx-waf rules import /path/to/rules.yaml

# Import from a URL
prx-waf rules import https://example.com/rules/custom.yaml

# Validate a rule file
prx-waf rules validate /path/to/rules.yaml
```

### ModSecurityルールのインポート

既存のModSecurity `.conf`ルールをWAF YAMLフォーマットに変換：

```bash
python rules/tools/modsec2yaml.py input.conf output.yaml
```

::: warning
ModSecurityコンバーターはSecRuleディレクティブの基本サブセット（ARGS、REQUEST_HEADERS、REQUEST_URI、REQUEST_BODY）をサポートしています。チェーンまたはLuaスクリプトを使用する複雑なModSecurityルールはサポートされておらず、手動で書き直す必要があります。
:::

### 次のステップ

- [YAML構文](#yaml-syntax) -- 完全なルールスキーマリファレンス
- [内蔵ルール](#builtin-rules) -- 新しいルールを作成する前に既存ルールを確認する
- [ルールエンジン概要](/ja/waf/rules/) -- パイプラインでルールがどのように評価されるかを理解する
