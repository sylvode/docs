---
title: 隔離管理
description: AES-256-GCM暗号化ボールトで隔離された脅威を管理し、ファイルを復元して隔離統計を確認します。
---
# 隔離管理

SDが脅威を検出すると、ファイルを暗号化された隔離ボールトに隔離できます。隔離されたファイルはAES-256-GCMで暗号化され、名前が変更されて安全なディレクトリに移動されるため、誤って実行することはできません。元のメタデータはすべてフォレンジック分析のために保持されます。

## 隔離の仕組み

```
脅威を検出
  1. ランダムなAES-256-GCMキーを生成
  2. ファイル内容を暗号化
  3. 暗号化されたblobをvault.binに保存
  4. メタデータ（元のパス、ハッシュ、検出情報）をJSONとして保存
  5. ディスクから元のファイルを削除
  6. 隔離イベントをログに記録
```

隔離ボールトは`~/.sd/quarantine/`に保存されます：

```
~/.sd/quarantine/
  vault.bin                    # 暗号化されたファイルストア（追記のみ）
  index.json                   # メタデータを持つ隔離インデックス
  entries/
    a1b2c3d4.json             # エントリごとのメタデータ
    e5f6g7h8.json
```

各隔離エントリには以下が含まれます：

```json
{
  "id": "a1b2c3d4",
  "original_path": "/tmp/payload.exe",
  "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
  "file_size": 245760,
  "detection": {
    "engine": "yara",
    "rule": "Win_Trojan_AgentTesla",
    "severity": "malicious"
  },
  "quarantined_at": "2026-03-21T10:15:32Z",
  "vault_offset": 1048576,
  "vault_length": 245792
}
```

::: tip
隔離ボールトは認証付き暗号化（AES-256-GCM）を使用します。これにより、隔離されたマルウェアの誤った実行と証拠の改ざんの両方が防止されます。
:::

## 隔離されたファイルの一覧表示

```bash
sd quarantine list [OPTIONS]
```

| フラグ | ショート | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--json` | | `false` | JSONとして出力 |
| `--sort` | `-s` | `date` | 並べ替え：`date`、`name`、`size`、`severity` |
| `--filter` | `-f` | | 重大度でフィルタリング：`malicious`、`suspicious` |
| `--limit` | `-n` | すべて | 表示する最大エントリ数 |

### 例

```bash
sd quarantine list
```

```
Quarantine Vault (4 entries, 1.2 MB)

ID        Date                 Size     Severity   Detection              Original Path
a1b2c3d4  2026-03-21 10:15:32  240 KB   malicious  Win_Trojan_AgentTesla  /tmp/payload.exe
e5f6g7h8  2026-03-20 14:22:01  512 KB   malicious  Ransom_LockBit3       /home/user/doc.pdf.lockbit
c9d0e1f2  2026-03-19 09:45:18  32 KB    suspicious  Suspicious_Script     /var/www/upload/shell.php
b3a4c5d6  2026-03-18 16:30:55  384 KB   malicious  SHA256_Match          /tmp/dropper.bin
```

## ファイルの復元

隔離されたファイルを元の場所または指定したパスに復元：

```bash
sd quarantine restore <ID> [OPTIONS]
```

| フラグ | ショート | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--to` | `-t` | 元のパス | 別の場所に復元 |
| `--force` | `-f` | `false` | 宛先が存在する場合は上書き |

::: warning
隔離されたファイルを復元すると、既知の悪意のあるまたは疑わしいファイルがディスクに戻ります。ファイルが誤検知であることを確認した場合、または隔離された環境での分析が必要な場合にのみファイルを復元してください。
:::

### 例

```bash
# 元の場所に復元
sd quarantine restore a1b2c3d4

# 分析のために特定のディレクトリに復元
sd quarantine restore a1b2c3d4 --to /tmp/analysis/

# 宛先にファイルが存在する場合は強制上書き
sd quarantine restore a1b2c3d4 --to /tmp/analysis/ --force
```

## 隔離されたファイルの削除

隔離されたエントリを完全に削除：

```bash
# 単一エントリを削除
sd quarantine delete <ID>

# すべてのエントリを削除
sd quarantine delete-all

# 30日以上前のエントリを削除
sd quarantine delete --older-than 30d

# 特定の重大度のすべてのエントリを削除
sd quarantine delete --filter malicious
```

削除する際、暗号化されたデータはボールトから削除される前にゼロで上書きされます。

::: warning
削除は永続的です。暗号化されたファイルデータとメタデータは削除後に回復不可能です。削除する前にアーカイブのためにエントリをエクスポートすることを検討してください。
:::

## 隔離統計

隔離ボールトの集計統計を表示：

```bash
sd quarantine stats
```

```
Quarantine Statistics
  Total entries:       47
  Total size:          28.4 MB (encrypted)
  Oldest entry:        2026-02-15
  Newest entry:        2026-03-21

  By severity:
    Malicious:         31 (65.9%)
    Suspicious:        16 (34.1%)

  By detection engine:
    YARA rules:        22 (46.8%)
    Hash match:        15 (31.9%)
    Heuristic:          7 (14.9%)
    Ransomware:         3 (6.4%)

  Top detections:
    Win_Trojan_Agent    8 entries
    Ransom_LockBit3     5 entries
    SHA256_Match        5 entries
    Suspicious_Script   4 entries
```

## 自動隔離

スキャンまたは監視中に自動隔離を有効化：

```bash
# 自動隔離でスキャン
sd scan /tmp --auto-quarantine

# 自動隔離で監視
sd monitor --auto-quarantine /home /tmp

# 自動隔離でデーモン
sd daemon start --auto-quarantine
```

またはデフォルトポリシーとして設定：

```toml
[policy]
on_malicious = "quarantine"
on_suspicious = "report"
```

## 隔離データのエクスポート

レポートまたはSIEM統合のために隔離メタデータをエクスポート：

```bash
# すべてのメタデータをJSONとしてエクスポート
sd quarantine list --json > quarantine_report.json

# 統計をJSONとしてエクスポート
sd quarantine stats --json > quarantine_stats.json
```

## 次のステップ

- [脅威対応](#remediation) -- 隔離を超えた対応ポリシーの設定
- [ファイル監視](/ja/sd/realtime/#monitor) -- 自動隔離付きのリアルタイム保護
- [Webhookアラート](/ja/sd/alerts/#webhook) -- ファイルが隔離されたときに通知を受け取る
- [脅威インテリジェンス](/ja/sd/signatures/) -- シグネチャデータベースの概要

---

## 脅威対応 {#remediation}

SDの修復エンジンは単純な検出を超えた自動脅威対応を提供します。脅威が識別されると、設定されたポリシーに応じてログ記録からネットワーク完全隔離まで段階的なアクションを取ることができます。

### 対応タイプ

| アクション | 説明 | 可逆性 | root必要 |
|--------|-------------|-----------|--------------|
| **報告** | 検出をログに記録して続行。ファイルに対してアクションなし。 | N/A | いいえ |
| **隔離** | ファイルを暗号化して隔離ボールトに移動。 | はい | いいえ |
| **ブロック** | fanotify経由のファイルアクセス/実行を拒否（Linuxリアルタイムのみ）。 | はい | はい |
| **強制終了** | 悪意のあるファイルを作成またはそれを使用しているプロセスを終了。 | いいえ | はい |
| **クリーン** | 元のファイルを保持しながら悪意のある内容を削除（例：Officeドキュメントからのマクロ削除）。 | 部分的 | いいえ |
| **削除** | ディスクから悪意のあるファイルを完全に削除。 | いいえ | いいえ |
| **隔離（ネットワーク）** | ファイアウォールルールを使用してマシンのすべてのネットワークアクセスをブロック。 | はい | はい |
| **ブロックリスト** | 将来のスキャンのためにファイルハッシュをローカルブロックリストに追加。 | はい | いいえ |

### ポリシー設定

#### sd policyコマンドの使用

```bash
# 現在のポリシーを表示
sd policy show

# 悪意ある検出のポリシーを設定
sd policy set on_malicious quarantine

# 疑わしい検出のポリシーを設定
sd policy set on_suspicious report

# デフォルトにリセット
sd policy reset
```

#### 出力例

```bash
sd policy show
```

```
Threat Response Policy
  on_malicious:    quarantine
  on_suspicious:   report
  blocklist_auto:  true
  notify_webhook:  true
  notify_email:    false
  clean_persistence: true
  network_isolate:   false
```

#### 設定ファイル

`~/.sd/config.toml`にポリシーを設定：

```toml
[policy]
on_malicious = "quarantine"     # report | quarantine | block | kill | clean | delete
on_suspicious = "report"        # report | quarantine | block
blocklist_auto = true           # 悪意のあるハッシュをローカルブロックリストに自動追加
clean_persistence = true        # 悪意ある検出時に永続化メカニズムを削除
network_isolate = false         # 重大な脅威のためのネットワーク隔離を有効化

[policy.notify]
webhook = true
email = false

[policy.escalation]
# 同じ脅威が再度現れた場合に強力なアクションにエスカレーション
enabled = true
max_reappearances = 3
escalate_to = "delete"
```

::: tip
`on_malicious`と`on_suspicious`のポリシーは異なるアクションセットを受け入れます。`kill`と`delete`などの破壊的なアクションは`on_malicious`のみで利用可能です。
:::

### 永続性のクリーンアップ

`clean_persistence`が有効な場合、SDはマルウェアがインストールした可能性のある永続化メカニズムをスキャンして削除します。これは脅威を隔離または削除した後に自動的に実行されます。

#### Linuxの永続化ポイント

| 場所 | 技術 | クリーンアップアクション |
|----------|-----------|----------------|
| `/etc/cron.d/`、`/var/spool/cron/` | cronジョブ | 悪意のあるcronエントリを削除 |
| `/etc/systemd/system/` | systemdサービス | 悪意のあるユニットを無効化して削除 |
| `~/.config/systemd/user/` | ユーザーsystemdサービス | 無効化して削除 |
| `~/.bashrc`、`~/.profile` | シェルRC注入 | 注入された行を削除 |
| `~/.ssh/authorized_keys` | SSHバックドアキー | 不正なキーを削除 |
| `/etc/ld.so.preload` | LD_PRELOADハイジャック | 悪意のあるプリロードエントリを削除 |
| `/etc/init.d/` | SysV initスクリプト | 悪意のあるスクリプトを削除 |

#### macOSの永続化ポイント

| 場所 | 技術 | クリーンアップアクション |
|----------|-----------|----------------|
| `~/Library/LaunchAgents/` | LaunchAgentのplists | アンロードして削除 |
| `/Library/LaunchDaemons/` | LaunchDaemonのplists | アンロードして削除 |
| `~/Library/Application Support/` | ログインアイテム | 悪意のあるアイテムを削除 |
| `/Library/StartupItems/` | スタートアップアイテム | 削除 |
| `~/.zshrc`、`~/.bash_profile` | シェルRC注入 | 注入された行を削除 |
| キーチェーン | キーチェーンの悪用 | アラート（自動クリーンアップなし） |

#### Windowsの永続化ポイント

| 場所 | 技術 | クリーンアップアクション |
|----------|-----------|----------------|
| `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` | レジストリRunキー | 悪意のある値を削除 |
| `HKLM\SYSTEM\CurrentControlSet\Services` | 悪意のあるサービス | 停止、無効化、削除 |
| `Startup`フォルダー | スタートアップショートカット | 悪意のあるショートカットを削除 |
| タスクスケジューラー | スケジュールされたタスク | 悪意のあるタスクを削除 |
| WMIサブスクリプション | WMIイベントコンシューマー | 悪意のあるサブスクリプションを削除 |

::: warning
永続性のクリーンアップはシステム設定ファイルとレジストリエントリを変更します。各操作後に`~/.sd/remediation.log`のクリーンアップログを確認して、悪意のあるエントリのみが削除されたことを確認してください。
:::

### ネットワーク隔離

重大な脅威（アクティブなランサムウェア、データ漏洩）に対して、SDはマシンをネットワークから隔離できます：

#### Linux（iptables）

```bash
# 隔離時にSDがこれらのルールを自動的に追加
 iptables -I OUTPUT -j DROP
iptables -I INPUT -j DROP
iptables -I OUTPUT -d 127.0.0.1 -j ACCEPT
iptables -I INPUT -s 127.0.0.1 -j ACCEPT
```

#### macOS（pf）

```bash
# SDがpfルールを設定
echo "block all" | pfctl -f -
echo "pass on lo0" | pfctl -f -
pfctl -e
```

隔離を解除：

```bash
sd isolate lift
```

::: warning
ネットワーク隔離はSSHを含むすべてのネットワークトラフィックをブロックします。自動ネットワーク隔離を有効にする前に、物理的またはアウトオブバンドのコンソールアクセスがあることを確認してください。
:::

### 修復ログ

すべての修復アクションは`~/.sd/remediation.log`にログ記録されます：

```json
{
  "timestamp": "2026-03-21T10:15:32Z",
  "threat_id": "a1b2c3d4",
  "file": "/tmp/payload.exe",
  "detection": "Win_Trojan_AgentTesla",
  "severity": "malicious",
  "actions_taken": [
    {"action": "quarantine", "status": "success"},
    {"action": "blocklist", "status": "success"},
    {"action": "clean_persistence", "status": "success", "items_removed": 2}
  ]
}
```

### 例

```bash
# サーバーのための攻撃的なポリシーを設定
sd policy set on_malicious kill
sd policy set on_suspicious quarantine

# ワークステーションのための保守的なポリシーを設定
sd policy set on_malicious quarantine
sd policy set on_suspicious report

# 明示的な修復でスキャン
sd scan /tmp --on-malicious delete --on-suspicious quarantine

# ネットワーク隔離を確認して解除
sd isolate status
sd isolate lift

# 修復履歴を表示
sd remediation log --last 50
sd remediation log --json > remediation_export.json
```

### 次のステップ

- [隔離管理](/ja/sd/quarantine/) -- 隔離されたファイルの管理
- [ランサムウェア保護](/ja/sd/realtime/#ransomware) -- 特殊なランサムウェア対応
- [Webhookアラート](/ja/sd/alerts/#webhook) -- 修復アクションの通知
- [メールアラート](/ja/sd/alerts/#email) -- 脅威のメール通知
