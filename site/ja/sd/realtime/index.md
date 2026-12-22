---
title: リアルタイム保護
---

# リアルタイム保護

---

## ファイル監視 {#monitor}

`sd monitor`コマンドはファイルシステムのアクティビティのためにディレクトリを監視し、新しいまたは変更されたファイルをリアルタイムでスキャンします。これはマルウェアがディスクに到着した瞬間、実行される前に捕捉する主要な方法です。

### 使い方

```bash
sd monitor [OPTIONS] [PATHS...]
```

パスが指定されていない場合、`sd monitor`は現在の作業ディレクトリを監視します。

### オプション

| フラグ | ショート | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--recursive` | `-r` | `true` | ディレクトリを再帰的に監視 |
| `--block` | `-b` | `false` | スキャン完了までファイル実行をブロック（Linuxのみ） |
| `--daemon` | `-d` | `false` | バックグラウンドのデーモンプロセスとして実行 |
| `--pid-file` | | | 指定したファイルにPIDを書き込む（`--daemon`を暗示） |
| `--exclude` | `-e` | | 除外するglobパターン（繰り返し可能） |
| `--log-file` | | | stderrの代わりにファイルにログ出力を書き込む |
| `--auto-quarantine` | `-q` | `false` | 検出された脅威を自動的に隔離 |
| `--events` | | すべて | 監視するイベントのカンマ区切りリスト |
| `--json` | | `false` | イベントをJSON行として出力 |

### プラットフォームメカニズム

SDは各プラットフォームで利用可能な最も有能なファイルシステムAPIを使用します：

| プラットフォーム | API | 機能 |
|----------|-----|-------------|
| **Linux** | fanotify（カーネル5.1以上） | システム全体の監視、実行権限制御、ファイルディスクリプタパススルー |
| **Linux（フォールバック）** | inotify | ディレクトリごとの監視、ブロックサポートなし |
| **macOS** | FSEvents | 低レイテンシの再帰的監視、履歴イベントリプレイ |
| **Windows** | ReadDirectoryChangesW | 完了ポートによるディレクトリごとの非同期監視 |

::: tip
Linuxでは、`sd monitor`はfanotifyを使用するために`CAP_SYS_ADMIN`機能（またはroot）が必要です。利用できない場合は、警告とともにinotifyに自動的にフォールバックします。
:::

### 監視されるイベント

以下のファイルシステムイベントがスキャンをトリガーします：

| イベント | 説明 | プラットフォーム |
|-------|-------------|-----------|
| `Create` | 新しいファイルが作成される | すべて |
| `Modify` | ファイル内容が書き込まれる | すべて |
| `CloseWrite` | 書き込み後にファイルが閉じられる（部分スキャンを回避） | Linux |
| `Delete` | ファイルが削除される | すべて |
| `Rename` | ファイルが名前変更または移動される | すべて |
| `Open` | ファイルが読み取り用に開かれる | Linux（fanotify） |
| `Execute` | ファイルが実行されようとしている | Linux（fanotify） |

`--events`でスキャンをトリガーするイベントをフィルタリング：

```bash
# 新しいファイルと変更のみスキャン
sd monitor --events Create,CloseWrite /home
```

### ブロックモード

Linuxのfanotifyでは、`--block`が`FAN_OPEN_EXEC_PERM`モードを有効にします。このモードではSDが判定を返すまでカーネルがプロセス実行を一時停止します：

```bash
sudo sd monitor --block /usr/local/bin /tmp
```

::: warning
ブロックモードは監視されたパス内のすべてのプログラム起動にレイテンシを追加します。`/usr`や`/lib`などのシステム全体のパスではなく、`/tmp`やダウンロードフォルダーなどのリスクの高いディレクトリにのみ使用してください。
:::

ブロックモードで脅威が検出された場合：

1. ファイルのオープン/実行がカーネルによって**拒否**されます
2. イベントが`BLOCKED`判定でログに記録されます
3. `--auto-quarantine`が設定されている場合、ファイルは隔離ボールトに移動されます

### デーモンモード

`--daemon`を使用してモニターをターミナルから切り離す：

```bash
sd monitor --daemon --pid-file /var/run/sd-monitor.pid /home /tmp /var/www
```

`SIGTERM`を送信してデーモンを停止：

```bash
kill $(cat /var/run/sd-monitor.pid)
```

またはデーモンマネージャーを通じて実行している場合は`sd daemon stop`を使用します。詳細については[デーモン](#daemon)を参照してください。

### 例

```bash
# homeとtmpディレクトリを監視
sd monitor /home /tmp

# 自動隔離で監視
sd monitor --auto-quarantine /home/downloads

# Linuxでの機密ディレクトリのブロックモード
sudo sd monitor --block --auto-quarantine /tmp

# ビルドアーティファクトとnode_modulesを除外
sd monitor -e "*.o" -e "node_modules/**" /home/dev/projects

# JSON ロギングでデーモンとして実行
sd monitor --daemon --json --log-file /var/log/sd-monitor.json /home

# 特定のイベントのみで監視
sd monitor --events Create,Modify,Rename /var/www
```

### JSON出力

`--json`が有効な場合、各イベントは単一のJSON行を生成します：

```json
{
  "timestamp": "2026-03-21T10:15:32.456Z",
  "event": "CloseWrite",
  "path": "/tmp/payload.exe",
  "verdict": "malicious",
  "threat": "Win.Trojan.Agent-123456",
  "action": "quarantined",
  "scan_ms": 12
}
```

### 次のステップ

- [デーモン](#daemon) -- 管理されたバックグラウンドサービスとして監視を実行
- [ランサムウェア保護](#ransomware) -- 特殊なランサムウェア動作検出
- [隔離管理](/ja/sd/quarantine/) -- 隔離されたファイルの管理
- [脅威対応](/ja/sd/quarantine/#remediation) -- 自動対応ポリシーの設定

---

## デーモンプロセス {#daemon}

`sd daemon`コマンドはSDをリアルタイムファイル監視と自動シグネチャ更新を組み合わせた長時間実行のバックグラウンドプロセスとして起動します。これは継続的な保護を必要とするサーバーとワークステーションでSDを実行する推奨方法です。

### 使い方

```bash
sd daemon [SUBCOMMAND] [OPTIONS]
```

#### サブコマンド

| サブコマンド | 説明 |
|------------|-------------|
| `start` | デーモンを起動（サブコマンドなしのデフォルト） |
| `stop` | 実行中のデーモンを停止 |
| `restart` | デーモンを停止して再起動 |
| `status` | デーモンのステータスと統計を表示 |

### オプション（start）

| フラグ | ショート | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--watch` | `-w` | `/home,/tmp` | 監視するパスのカンマ区切りリスト |
| `--update-hours` | `-u` | `6` | 自動シグネチャ更新間隔（時間） |
| `--no-update` | | `false` | 自動シグネチャ更新を無効化 |
| `--block` | `-b` | `false` | ブロックモードを有効化（Linux fanotify） |
| `--auto-quarantine` | `-q` | `false` | 脅威を自動的に隔離 |
| `--pid-file` | | `~/.sd/sd.pid` | PIDファイルの場所 |
| `--log-file` | | `~/.sd/daemon.log` | ログファイルの場所 |
| `--log-level` | `-l` | `info` | ログの詳細度：`trace`、`debug`、`info`、`warn`、`error` |
| `--config` | `-c` | `~/.sd/config.toml` | 設定ファイルへのパス |

### デーモンが管理するもの

起動時、`sd daemon`は2つのサブシステムを立ち上げます：

1. **ファイルモニター** -- 設定されたパスのファイルシステムイベントを監視し、新しいまたは変更されたファイルをスキャンします。同じパスで`sd monitor`を実行するのと同等です。
2. **更新スケジューラー** -- 定期的に新しい脅威シグネチャ（ハッシュデータベース、YARAルール、IOCフィード）を確認してダウンロードします。設定された間隔で`sd update`を実行するのと同等です。

### デフォルト監視パス

`--watch`が指定されていない場合、デーモンは以下を監視します：

| プラットフォーム | デフォルトパス |
|----------|--------------|
| Linux | `/home`、`/tmp` |
| macOS | `/Users`、`/tmp`、`/private/tmp` |
| Windows | `C:\Users`、`C:\Windows\Temp` |

設定ファイルまたは`--watch`でこれらのデフォルトを上書き：

```bash
sd daemon start --watch /home,/tmp,/var/www,/opt
```

### ステータスの確認

`sd daemon status`（または短縮形の`sd status`）を使用してデーモンの状態を表示：

```bash
sd status
```

```
SD Daemon Status
  State:          running (PID 48231)
  Uptime:         3 days, 14 hours, 22 minutes
  Watched paths:  /home, /tmp
  Files scanned:  12,847
  Threats found:  3 (2 quarantined, 1 reported)
  Last update:    2026-03-21 08:00:12 UTC (signatures v2026.0321.1)
  Next update:    2026-03-21 14:00:12 UTC
  Memory usage:   42 MB
```

### systemd統合（Linux）

自動起動のためのsystemdサービスを作成：

```ini
[Unit]
Description=SD Antivirus Daemon
After=network-online.target
Wants=network-online.target

[Service]
Type=forking
ExecStart=/usr/local/bin/sd daemon start
ExecStop=/usr/local/bin/sd daemon stop
ExecReload=/bin/kill -HUP $MAINPID
PIDFile=/var/lib/sd/sd.pid
Restart=on-failure
RestartSec=10
User=root

# セキュリティ強化
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=/var/lib/sd /home /tmp

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now sd
sudo systemctl status sd
sudo journalctl -u sd -f
```

::: tip
デーモンはfanotifyブロックモードを使用するためにrootが必要です。非ブロック監視の場合、監視対象パスへの読み取りアクセスを持つ非特権ユーザーとして実行できます。
:::

### launchd統合（macOS）

`/Library/LaunchDaemons/com.sylvode.sd.plist`にlaunchデーモンplistを作成：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.sylvode.sd</string>
    <key>ProgramArguments</key>
    <array>
        <string>/usr/local/bin/sd</string>
        <string>daemon</string>
        <string>start</string>
        <string>--watch</string>
        <string>/Users,/tmp</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/var/log/sd.log</string>
    <key>StandardErrorPath</key>
    <string>/var/log/sd.log</string>
</dict>
</plist>
```

```bash
sudo launchctl load /Library/LaunchDaemons/com.sylvode.sd.plist
sudo launchctl list | grep sylvode
```

### シグナル

| シグナル | 動作 |
|--------|----------|
| `SIGHUP` | 完全な再起動なしに設定をリロードして監視を再起動 |
| `SIGTERM` | グレースフルシャットダウン -- 現在のスキャンを終了してログをフラッシュ |
| `SIGINT` | `SIGTERM`と同じ |
| `SIGUSR1` | 即時シグネチャ更新をトリガー |

```bash
# 即時更新を強制
kill -USR1 $(cat ~/.sd/sd.pid)
```

### 例

```bash
# デフォルトでデーモンを起動
sd daemon start

# カスタム監視パスと4時間更新サイクルで起動
sd daemon start --watch /home,/tmp,/var/www --update-hours 4

# ブロックモードと自動隔離で起動
sudo sd daemon start --block --auto-quarantine

# デーモンステータスを確認
sd status

# デーモンを再起動
sd daemon restart

# デーモンを停止
sd daemon stop
```

::: warning
デーモンを停止するとすべてのリアルタイム保護が無効になります。デーモンが停止している間に発生したファイルシステムイベントは遡及的にスキャンされません。
:::

### 次のステップ

- [ファイル監視](#monitor) -- 詳細な監視設定
- [ランサムウェア保護](#ransomware) -- 動作的ランサムウェア検出
- [シグネチャの更新](/ja/sd/signatures/#update) -- 手動シグネチャ更新
- [Webhookアラート](/ja/sd/alerts/#webhook) -- 脅威が見つかったときに通知を受け取る

---

## ランサムウェア保護 {#ransomware}

SDには、リアルタイムでランサムウェアの動作を識別する専用の`RansomwareDetector`エンジンが含まれています。既知のサンプルを必要とするシグネチャベースの検出とは異なり、ランサムウェア検出器は動作ヒューリスティックを使用してファイルの暗号化が完了する前にゼロデイランサムウェアを捕捉します。

### 仕組み

ランサムウェア検出器はリアルタイムモニターの一部として実行され、アクティブな暗号化を示すパターンのファイルシステムイベントを分析します。3つの検出軸で動作します：

#### 1. バッチ暗号化検出

検出器はプロセスごとおよびディレクトリごとのファイル変更レートを追跡します。単一のプロセスが短い時間ウィンドウ内に異常に多くのファイルを変更すると、アラートがトリガーされます。

| パラメータ | デフォルト | 説明 |
|-----------|---------|-------------|
| `batch_threshold` | `20` | 検出をトリガーするファイル変更数 |
| `batch_window_secs` | `10` | バッチカウントのための時間ウィンドウ（秒） |
| `min_files_affected` | `5` | アラート前の最小区別ファイル数 |

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
```

#### 2. 拡張子変更監視

ランサムウェアは暗号化後に新しい拡張子でファイルを名前変更することが典型的です。検出器は大量の拡張子変更、特に既知のランサムウェア拡張子への変更を監視します：

```
.encrypted, .enc, .locked, .crypto, .crypt, .crypted,
.ransomware, .ransom, .rans, .pay, .pay2key,
.locky, .zepto, .cerber, .cerber3, .dharma, .wallet,
.onion, .wncry, .wcry, .wannacry, .petya, .notpetya,
.ryuk, .conti, .lockbit, .revil, .sodinokibi,
.maze, .egregor, .darkside, .blackmatter, .hive,
.deadbolt, .akira, .alphv, .blackcat, .royal,
.rhysida, .medusa, .bianlian, .clop, .8base
```

::: warning
拡張子監視だけでは不十分です。高度なランサムウェアはランダムまたは正規に見える拡張子を使用する場合があります。SDは信頼できる検出のために拡張子変更とエントロピー分析を組み合わせます。
:::

#### 3. 高エントロピー検出

暗号化されたファイルはほぼ最大のシャノンエントロピー（バイトレベル分析で8.0に近い）を持ちます。検出器は変更前後のファイルエントロピーを比較します：

| 指標 | 閾値 | 意味 |
|--------|-----------|---------|
| ファイルエントロピー | > 7.8 | ファイル内容は暗号化または圧縮されている可能性が高い |
| エントロピーデルタ | > 3.0 | ファイルが低エントロピーから高エントロピーに変化（暗号化） |
| ヘッダーエントロピー | > 7.5 | 最初の4KBが高エントロピー（元のマジックバイトが破壊） |

変更後にファイルのエントロピーが大幅に上昇し、ファイルが以前に既知のドキュメントタイプ（PDF、DOCX、画像）だった場合、これは暗号化の強い指標です。

### 検出スコアリング

各検出軸は複合ランサムウェアスコアに貢献します：

| シグナル | 重み | 説明 |
|--------|--------|-------------|
| バッチファイル変更 | 40 | 1つのプロセスによる多数のファイルの急速な変更 |
| 既知のランサムウェア拡張子への変更 | 30 | ランサムウェア拡張子でファイルが名前変更 |
| 不明な拡張子への変更 | 15 | 異常な新しい拡張子でファイルが名前変更 |
| 高エントロピーデルタ | 25 | ファイルエントロピーが大幅に増加 |
| 高絶対エントロピー | 10 | ファイルがほぼ最大エントロピーを持つ |
| 身代金ノートの作成 | 35 | 身代金ノートパターンに一致するファイルが検出 |
| シャドウコピーの削除 | 50 | ボリュームシャドウコピーを削除しようとする試み |

**60**を超える複合スコアは`MALICIOUS`判定をトリガーします。**30〜59**のスコアは`SUSPICIOUS`アラートを生成します。

### 身代金ノート検出

検出器は一般的な身代金ノートパターンに一致するファイルの作成を監視します：

```
README_RESTORE_FILES.txt, HOW_TO_DECRYPT.txt,
DECRYPT_INSTRUCTIONS.html, YOUR_FILES_ARE_ENCRYPTED.txt,
RECOVER_YOUR_FILES.txt, !README!.txt, _readme.txt,
HELP_DECRYPT.html, RANSOM_NOTE.txt, #DECRYPT#.txt
```

::: tip
身代金ノート検出はパターンベースであり、ノートファイル自体が悪意を持つ必要はありません。他のシグナルと組み合わせて、これらのパターンに一致するファイルの単なる作成がランサムウェアスコアに貢献します。
:::

### 自動対応

ランサムウェアが検出されると、設定されたポリシーに応じて対応が行われます：

| アクション | 説明 |
|--------|-------------|
| **アラート** | イベントをログに記録して通知を送信（webhook、メール） |
| **ブロック** | ファイル操作を拒否（Linux fanotifyブロックモードのみ） |
| **強制終了** | 問題のプロセスを終了 |
| **隔離** | 影響を受けたファイルを暗号化隔離ボールトに移動 |
| **隔離（ネットワーク）** | マシンのすべてのネットワークアクセスをブロック（緊急時） |

`config.toml`で対応を設定：

```toml
[ransomware.response]
on_detection = "kill"           # alert | block | kill | quarantine | isolate
quarantine_affected = true      # 証拠として変更されたファイルを隔離
notify_webhook = true           # webhook通知を送信
notify_email = true             # メールアラートを送信
snapshot_process_tree = true    # フォレンジクス用にプロセスツリーをキャプチャ
```

### 設定

完全なランサムウェア検出器の設定：

```toml
[ransomware]
enabled = true
batch_threshold = 20
batch_window_secs = 10
min_files_affected = 5
entropy_threshold = 7.8
entropy_delta_threshold = 3.0
score_threshold_malicious = 60
score_threshold_suspicious = 30

# より高い感度で保護するディレクトリ
protected_dirs = [
    "~/Documents",
    "~/Pictures",
    "~/Desktop",
    "/var/www",
]

# 監視から免除されるプロセス（例：バックアップソフトウェア）
exempt_processes = [
    "borgbackup",
    "restic",
    "rsync",
]

[ransomware.response]
on_detection = "kill"
quarantine_affected = true
notify_webhook = true
notify_email = false
```

### 例

```bash
# ランサムウェア保護で監視を開始
sd monitor --auto-quarantine /home

# ランサムウェア検出器はデーモンモードでデフォルトで有効
sd daemon start

# ランサムウェア検出器のステータスを確認
sd status --verbose
```

### 次のステップ

- [ファイル監視](#monitor) -- リアルタイム監視を設定
- [デーモン](#daemon) -- バックグラウンドサービスとして実行
- [脅威対応](/ja/sd/quarantine/#remediation) -- 完全な修復ポリシー設定
- [Webhookアラート](/ja/sd/alerts/#webhook) -- 即時通知を受け取る
