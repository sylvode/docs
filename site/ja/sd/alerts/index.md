---
title: アラートとスケジュール
---

# アラートとスケジュール

---

## Webhookアラート {#webhook}

SDは脅威が検出されたとき、ファイルが隔離されたとき、またはスキャンが完了したときにWebhookエンドポイントにリアルタイム通知を送信できます。WebhookはSlack、Discord、Microsoft Teams、PagerDuty、またはカスタムHTTPエンドポイントと統合できます。

### 使い方

```bash
sd webhook <SUBCOMMAND> [OPTIONS]
```

#### サブコマンド

| サブコマンド | 説明 |
|------------|-------------|
| `add` | 新しいWebhookエンドポイントを登録 |
| `remove` | 登録済みWebhookを削除 |
| `list` | すべての登録済みWebhookを一覧表示 |
| `test` | Webhookにテスト通知を送信 |

### Webhookの追加

```bash
sd webhook add [OPTIONS] <URL>
```

| フラグ | ショート | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--format` | `-f` | `generic` | ペイロード形式：`slack`、`discord`、`teams`、`generic` |
| `--name` | `-n` | 自動 | このWebhookの人間が読める名前 |
| `--events` | `-e` | all | 通知するイベントのカンマ区切りリスト |
| `--secret` | `-s` | | ペイロード検証のためのHMAC-SHA256署名シークレット |
| `--min-severity` | | `suspicious` | トリガーする最小重大度：`suspicious`、`malicious` |

#### サポートされるイベント

| イベント | 説明 |
|-------|-------------|
| `threat_detected` | 悪意のあるまたは疑わしいファイルが見つかった |
| `file_quarantined` | ファイルが隔離に移動された |
| `scan_completed` | スキャンジョブが終了した |
| `update_completed` | シグネチャ更新が完了した |
| `ransomware_alert` | ランサムウェアの動作が検出された |
| `daemon_status` | デーモンが開始、停止、またはエラーを検出した |

#### 例

```bash
# Add a Slack webhook
sd webhook add --format slack --name "security-alerts" \
  "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"

# Add a Discord webhook
sd webhook add --format discord --name "av-alerts" \
  "https://discord.com/api/webhooks/1234567890/abcdefg"

# Add a generic webhook with HMAC signing
sd webhook add --format generic --secret "my-signing-secret" \
  --name "siem-ingest" "https://siem.example.com/api/v1/alerts"

# Add a webhook for malicious-only alerts
sd webhook add --format slack --min-severity malicious \
  --events threat_detected,ransomware_alert \
  "https://hooks.slack.com/services/T00000/B00000/CRITICAL"
```

### Webhookの一覧表示

```bash
sd webhook list
```

```
Registered Webhooks (3)

Name              Format    Events              Min Severity  URL
security-alerts   slack     all                 suspicious    https://hooks.slack.com/...XXXX
av-alerts         discord   all                 suspicious    https://discord.com/...defg
siem-ingest       generic   all                 suspicious    https://siem.example.com/...
```

### Webhookの削除

```bash
# Remove by name
sd webhook remove security-alerts

# Remove by URL
sd webhook remove "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
```

### Webhookのテスト

接続を確認するためにテスト通知を送信：

```bash
# Test a specific webhook
sd webhook test security-alerts

# Test all webhooks
sd webhook test --all
```

テストはサンプルの脅威検出ペイロードを送信するため、フォーマットと配信を確認できます。

### ペイロード形式

#### Generic形式

デフォルトの`generic`形式はHTTP POSTでJSONペイロードを送信します：

```json
{
  "event": "threat_detected",
  "timestamp": "2026-03-21T10:15:32Z",
  "hostname": "web-server-01",
  "threat": {
    "file": "/tmp/payload.exe",
    "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
    "size": 245760,
    "severity": "malicious",
    "detection": {
      "engine": "yara",
      "rule": "Win_Trojan_AgentTesla",
      "source": "neo23x0/signature-base"
    }
  },
  "action_taken": "quarantined",
  "quarantine_id": "a1b2c3d4"
}
```

Genericペイロードに含まれるヘッダー：

```
Content-Type: application/json
User-Agent: SD/1.0
X-SD-Event: threat_detected
X-SD-Signature: sha256=<HMAC signature>  (if secret configured)
```

#### Slack形式

Slack Webhookは色分けされた重大度付きのフォーマットされたメッセージを受信します：

```json
{
  "attachments": [{
    "color": "#ff0000",
    "title": "Threat Detected: Win_Trojan_AgentTesla",
    "fields": [
      {"title": "File", "value": "/tmp/payload.exe", "short": false},
      {"title": "Severity", "value": "MALICIOUS", "short": true},
      {"title": "Action", "value": "Quarantined", "short": true},
      {"title": "Host", "value": "web-server-01", "short": true},
      {"title": "SHA-256", "value": "`e3b0c44298fc...`", "short": false}
    ],
    "ts": 1742554532
  }]
}
```

#### Discord形式

Discord WebhookはEmbedsフォーマットを使用します：

```json
{
  "embeds": [{
    "title": "Threat Detected",
    "description": "**Win_Trojan_AgentTesla** found in `/tmp/payload.exe`",
    "color": 16711680,
    "fields": [
      {"name": "Severity", "value": "MALICIOUS", "inline": true},
      {"name": "Action", "value": "Quarantined", "inline": true},
      {"name": "Host", "value": "web-server-01", "inline": true}
    ],
    "timestamp": "2026-03-21T10:15:32Z"
  }]
}
```

### 設定ファイル

Webhookは`~/.sd/config.toml`でも設定できます：

```toml
[[webhook]]
name = "security-alerts"
url = "https://hooks.slack.com/services/T00000/B00000/XXXXXXXX"
format = "slack"
events = ["threat_detected", "ransomware_alert", "file_quarantined"]
min_severity = "suspicious"

[[webhook]]
name = "siem-ingest"
url = "https://siem.example.com/api/v1/alerts"
format = "generic"
secret = "my-hmac-secret"
events = ["threat_detected"]
min_severity = "malicious"
```

::: tip
Webhookシークレットは設定ファイルに暗号化されて保存されます。設定ファイルを直接編集するのではなく、`sd webhook add --secret`を使用して安全に設定してください。
:::

### リトライ動作

失敗したWebhook配信は指数バックオフでリトライされます：

| 試行 | 遅延 |
|---------|-------|
| 1回目のリトライ | 5秒 |
| 2回目のリトライ | 30秒 |
| 3回目のリトライ | 5分 |
| 4回目のリトライ | 30分 |
| （諦める） | 配信不能としてイベントをログ記録 |

### 次のステップ

- [メールアラート](#email) -- メール通知設定
- [スケジュールスキャン](#schedule) -- 定期スキャンジョブの設定
- [脅威対応](/ja/sd/quarantine/#remediation) -- 自動修復の設定
- [デーモン](/ja/sd/realtime/#daemon) -- アラート付きのバックグラウンド監視

---

## メールアラート {#email}

SDは脅威が検出されたとき、スキャンが完了したとき、または重大なイベントが発生したときにメール通知を送信できます。メールアラートはWebhookを補完し、メールが主要なコミュニケーションチャネルである環境や、オンコール担当者に連絡するために役立ちます。

### 使い方

```bash
sd email-alert <SUBCOMMAND> [OPTIONS]
```

#### サブコマンド

| サブコマンド | 説明 |
|------------|-------------|
| `configure` | SMTPサーバーと受信者設定をセットアップ |
| `test` | 設定を確認するためのテストメールを送信 |
| `send` | アラートメールを手動で送信 |
| `status` | 現在のメール設定状態を表示 |

### メールの設定

#### インタラクティブセットアップ

```bash
sd email-alert configure
```

インタラクティブウィザードが以下を尋ねます：

```
SMTP Server: smtp.gmail.com
SMTP Port [587]: 587
Use TLS [yes]: yes
Username: alerts@example.com
Password: ********
From Address [alerts@example.com]: sd@example.com
From Name [SD]: SD Scanner
Recipients (comma-separated): security@example.com, oncall@example.com
Min Severity [suspicious]: malicious
```

#### コマンドライン設定

```bash
sd email-alert configure \
  --smtp-server smtp.gmail.com \
  --smtp-port 587 \
  --tls true \
  --username alerts@example.com \
  --password "app-password-here" \
  --from "sd@example.com" \
  --from-name "SD Scanner" \
  --to "security@example.com,oncall@example.com" \
  --min-severity malicious
```

#### 設定ファイル

メール設定は`~/.sd/config.toml`に保存されます：

```toml
[email]
enabled = true
min_severity = "malicious"    # suspicious | malicious
events = ["threat_detected", "ransomware_alert", "scan_completed"]

[email.smtp]
server = "smtp.gmail.com"
port = 587
tls = true
username = "alerts@example.com"
# Password stored encrypted - use 'sd email-alert configure' to set

[email.message]
from_address = "sd@example.com"
from_name = "SD Scanner"
recipients = ["security@example.com", "oncall@example.com"]
subject_prefix = "[SD]"
```

::: tip
Gmailの場合、アカウントのパスワードではなくアプリパスワードを使用してください。Googleアカウント > セキュリティ > 2段階認証プロセス > アプリパスワードから生成できます。
:::

### メールのテスト

設定を確認するためにテストメールを送信：

```bash
sd email-alert test
```

```
Sending test email to security@example.com, oncall@example.com...
  SMTP connection:  OK (smtp.gmail.com:587, TLS)
  Authentication:   OK
  Delivery:         OK (Message-ID: <sd-test-a1b2c3@example.com>)

Test email sent successfully.
```

### 手動アラートの送信

アラートメールを手動でトリガー（統合のテストや調査結果の転送に便利）：

```bash
# Send alert about a specific file
sd email-alert send --file /tmp/suspicious_file --severity malicious \
  --message "Found during incident response investigation"

# Send a scan summary
sd email-alert send --scan-report /tmp/scan-results.json
```

### メール内容

#### 脅威検出メール

```
Subject: [SD] MALICIOUS: Win_Trojan_AgentTesla detected on web-server-01

SD Threat Detection Alert
==============================

Host:       web-server-01
Timestamp:  2026-03-21 10:15:32 UTC
Severity:   MALICIOUS

File:       /tmp/payload.exe
SHA-256:    e3b0c44298fc1c149afbf4c8996fb924...
Size:       240 KB
Type:       PE32 executable (GUI) Intel 80386, for MS Windows

Detection:  Win_Trojan_AgentTesla
Engine:     YARA (neo23x0/signature-base)

Action Taken: Quarantined (ID: a1b2c3d4)

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

#### スキャンサマリーメール

```
Subject: [SD] Scan Complete: 3 threats found in /home

SD Scan Report
===================

Host:           web-server-01
Scan Path:      /home
Started:        2026-03-21 10:00:00 UTC
Completed:      2026-03-21 10:12:45 UTC
Duration:       12 minutes 45 seconds

Files Scanned:  45,231
Threats Found:  3

Detections:
  1. /home/user/downloads/crack.exe
     Severity: MALICIOUS | Detection: Win_Trojan_Agent
     Action: Quarantined

  2. /home/user/.cache/tmp/loader.sh
     Severity: MALICIOUS | Detection: Linux_Backdoor_Generic
     Action: Quarantined

  3. /home/user/scripts/util.py
     Severity: SUSPICIOUS | Detection: Heuristic_HighEntropy
     Action: Reported

---
SD Antivirus Engine | https://sylvode.org/projects/#sd
```

### サポートされるイベント

| イベント | デフォルト含まれる | 説明 |
|-------|-----------------|-------------|
| `threat_detected` | はい | 悪意のあるまたは疑わしいファイルが見つかった |
| `ransomware_alert` | はい | ランサムウェアの動作が検出された |
| `scan_completed` | いいえ | スキャンジョブが終了（脅威が見つかった場合のみ） |
| `update_completed` | いいえ | シグネチャ更新が完了した |
| `update_failed` | はい | シグネチャ更新が失敗した |
| `daemon_error` | はい | デーモンが重大なエラーを検出した |

メールをトリガーするイベントを設定：

```toml
[email]
events = ["threat_detected", "ransomware_alert", "daemon_error"]
```

### レート制限

大規模なアウトブレイク時のメール洪水を防ぐため：

```toml
[email.rate_limit]
max_per_hour = 10            # Maximum emails per hour
digest_mode = true           # Batch multiple alerts into a single email
digest_interval_mins = 15    # Digest batch window
```

`digest_mode`が有効な場合、ダイジストウィンドウ内のアラートは個別通知ではなく1通のサマリーメールにまとめられます。

### ステータスの確認

```bash
sd email-alert status
```

```
Email Alert Status
  Enabled:      true
  SMTP Server:  smtp.gmail.com:587 (TLS)
  From:         sd@example.com
  Recipients:   security@example.com, oncall@example.com
  Min Severity: malicious
  Events:       threat_detected, ransomware_alert, daemon_error
  Last Sent:    2026-03-21 10:15:32 UTC
  Emails Today: 2
```

### 次のステップ

- [Webhookアラート](#webhook) -- リアルタイムWebhook通知
- [スケジュールスキャン](#schedule) -- 定期スキャンの自動化
- [脅威対応](/ja/sd/quarantine/#remediation) -- 自動修復ポリシー
- [デーモン](/ja/sd/realtime/#daemon) -- アラート付きのバックグラウンド保護

---

## スケジュールスキャン {#schedule}

`sd schedule`コマンドは定義された間隔で実行される定期スキャンジョブを管理します。スケジュールスキャンはリアルタイム監視を補完し、指定されたディレクトリの定期的なフルスキャンを実行して、監視が非アクティブ中に見逃された脅威や導入された脅威を捕捉します。

### 使い方

```bash
sd schedule <SUBCOMMAND> [OPTIONS]
```

#### サブコマンド

| サブコマンド | 説明 |
|------------|-------------|
| `add` | 新しいスケジュールスキャンジョブを作成 |
| `remove` | スケジュールスキャンジョブを削除 |
| `list` | すべてのスケジュールスキャンジョブを一覧表示 |
| `status` | 最終実行と次回実行を含むスケジュールジョブの状態を表示 |
| `run` | スケジュールジョブを直ちに手動でトリガー |

### スケジュールスキャンの追加

```bash
sd schedule add <PATH> [OPTIONS]
```

| フラグ | ショート | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--frequency` | `-f` | `daily` | スキャン頻度：`hourly`、`4h`、`12h`、`daily`、`weekly` |
| `--name` | `-n` | 自動生成 | このジョブの人間が読める名前 |
| `--recursive` | `-r` | `true` | ディレクトリを再帰的にスキャン |
| `--auto-quarantine` | `-q` | `false` | 検出された脅威を隔離 |
| `--exclude` | `-e` | | 除外するglobパターン（繰り返し可能） |
| `--notify` | | `true` | 検出時にアラートを送信 |
| `--time` | `-t` | ランダム | 優先開始時刻（HH:MM、24時間形式） |
| `--day` | `-d` | `monday` | 週次スキャンの曜日 |

#### 頻度オプション

| 頻度 | 間隔 | ユースケース |
|-----------|----------|----------|
| `hourly` | 60分ごと | リスクの高いディレクトリ（アップロード、一時ファイル） |
| `4h` | 4時間ごと | 共有ディレクトリ、Webルート |
| `12h` | 12時間ごと | ユーザーホームディレクトリ |
| `daily` | 24時間ごと | 汎用フルスキャン |
| `weekly` | 7日ごと | リスクの低いアーカイブ、バックアップ検証 |

#### 例

```bash
# Daily scan of home directories
sd schedule add /home --frequency daily --name "home-daily"

# Hourly scan of upload directory with auto-quarantine
sd schedule add /var/www/uploads --frequency hourly --auto-quarantine \
  --name "uploads-hourly"

# Weekly full scan excluding large media files
sd schedule add / --frequency weekly --name "full-weekly" \
  --exclude "*.iso" --exclude "*.vmdk" --exclude "/proc/*" --exclude "/sys/*"

# 4-hour scan of temp directories
sd schedule add /tmp --frequency 4h --auto-quarantine --name "tmp-4h"

# Daily scan at a specific time
sd schedule add /home --frequency daily --time 02:00 --name "home-nightly"

# Weekly scan on Sunday
sd schedule add /var/www --frequency weekly --day sunday --time 03:00 \
  --name "webroot-weekly"
```

### スケジュールスキャンの一覧表示

```bash
sd schedule list
```

```
Scheduled Scan Jobs (4)

Name              Path              Frequency  Auto-Q  Next Run
home-daily        /home             daily      no      2026-03-22 02:00
uploads-hourly    /var/www/uploads  hourly     yes     2026-03-21 11:00
tmp-4h            /tmp              4h         yes     2026-03-21 14:00
full-weekly       /                 weekly     no      2026-03-23 03:00 (Sun)
```

### ジョブステータスの確認

```bash
sd schedule status
```

```
Scheduled Scan Status

Name              Last Run              Duration  Files    Threats  Status
home-daily        2026-03-21 02:00:12   8m 32s    45,231   0        clean
uploads-hourly    2026-03-21 10:00:05   45s       1,247    1        threats found
tmp-4h            2026-03-21 10:00:08   2m 12s    3,891    0        clean
full-weekly       2026-03-16 03:00:00   1h 22m    892,451  3        threats found
```

特定のジョブの詳細ステータスを取得：

```bash
sd schedule status home-daily
```

```
Job: home-daily
  Path:           /home
  Frequency:      daily (every 24h)
  Preferred Time: 02:00
  Auto-Quarantine: no
  Recursive:      yes
  Excludes:       (none)

  Last Run:       2026-03-21 02:00:12 UTC
  Duration:       8 minutes 32 seconds
  Files Scanned:  45,231
  Threats Found:  0
  Result:         Clean

  Next Run:       2026-03-22 02:00 UTC
  Total Runs:     47
  Total Threats:  3 (across all runs)
```

### スケジュールスキャンの削除

```bash
# Remove by name
sd schedule remove home-daily

# Remove all scheduled scans
sd schedule remove --all
```

### スキャンの手動トリガー

次の間隔を待たずに即座にスケジュールジョブを実行：

```bash
sd schedule run home-daily
```

これにより、すべての設定されたオプション（隔離、除外、通知）でスキャンが実行され、ジョブの最終実行タイムスタンプが更新されます。

### スケジューリングの仕組み

SDはシステムのcronではなく内部スケジューラーを使用します。スケジューラーはデーモンプロセスの一部として実行されます：

```
sd daemon start
  └── Scheduler thread
        ├── Check job intervals every 60 seconds
        ├── Launch scan jobs when interval elapsed
        ├── Serialize results to ~/.sd/schedule/
        └── Send notifications on completion
```

::: warning
スケジュールスキャンはデーモンがアクティブな場合のみ実行されます。デーモンが停止されると、次回のデーモン起動時に見逃したスキャンが実行されます。継続的なスケジューリングを確保するために`sd daemon start`を使用してください。
:::

### 設定ファイル

スケジュールジョブは`~/.sd/schedule.json`に永続化され、`config.toml`でも定義できます：

```toml
[[schedule]]
name = "home-daily"
path = "/home"
frequency = "daily"
time = "02:00"
recursive = true
auto_quarantine = false
notify = true

[[schedule]]
name = "uploads-hourly"
path = "/var/www/uploads"
frequency = "hourly"
recursive = true
auto_quarantine = true
notify = true
exclude = ["*.tmp", "*.log"]

[[schedule]]
name = "full-weekly"
path = "/"
frequency = "weekly"
day = "sunday"
time = "03:00"
recursive = true
auto_quarantine = false
notify = true
exclude = ["*.iso", "*.vmdk", "/proc/*", "/sys/*", "/dev/*"]
```

### スキャンレポート

各スケジュールスキャンは`~/.sd/reports/`にレポートを生成します：

```bash
# View the latest report for a job
sd schedule report home-daily

# Export report as JSON
sd schedule report home-daily --json > report.json

# List all reports
sd schedule report --list
```

::: tip
スケジュールスキャンとメールアラートを組み合わせると、自動レポートを受信できます。各スケジュールスキャン後にサマリーを受け取るには、メールイベントで`scan_completed`を設定してください。
:::

### 次のステップ

- [Webhookアラート](#webhook) -- スケジュールスキャンで脅威が見つかったときに通知を受け取る
- [メールアラート](#email) -- スケジュールスキャンからのメールレポート
- [デーモン](/ja/sd/realtime/#daemon) -- スケジュールスキャン実行に必要
- [脅威対応](/ja/sd/quarantine/#remediation) -- 脅威が見つかったときに何が起こるかを設定
