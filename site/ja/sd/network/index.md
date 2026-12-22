---
title: ネットワーク保護
---

# ネットワーク保護

---

## 広告・悪意のあるドメインブロック {#adblock}

SDには、広告、トラッカー、既知の悪意のあるドメインをDNSレベルでブロックする内蔵adblockエンジンが含まれています。Linuxおよびmacosのシステムホストファイル（`/etc/hosts`）、Windowsの`C:\Windows\System32\drivers\etc\hosts`にエントリを書き込む方式で機能します。フィルターリストは`~/.sd/adblock/`にローカルに保存され、Adblock Plus（ABP）構文とホストファイル形式の両方をサポートします。

### 仕組み

adblockを有効にすると、SDは：

1. 設定されたフィルターリストをダウンロード（EasyList、abuse.ch URLhausなど）
2. ABPルール（`||domain.com^`）とホストエントリ（`0.0.0.0 domain.com`）を解析
3. ブロックされたすべてのドメインをシステムホストファイルに書き込み、`0.0.0.0`に向ける
4. すべてのブロックされたドメインルックアップを`~/.sd/adblock/blocked_log.jsonl`にログ記録

::: tip
上流フォワーディングを伴う完全なDNSレベルフィルタリングには、adblockと[DNSプロキシ](#dns-proxy)を組み合わせてください。プロキシはadblockルール、IOCドメインフィード、カスタムブロックリストを単一のリゾルバーに統合します。
:::

### コマンド

#### 保護の有効化

フィルターリストをダウンロードして、ホストファイル経由のDNSブロッキングをインストールします。rootまたは管理者権限が必要です。

```bash
sudo sd adblock enable
```

出力：

```
>>> Enabling adblock protection...
  Loaded 4 lists (128432 rules)
success: Adblock enabled: 95211 domains blocked via /etc/hosts
  Lists: ["easylist", "easyprivacy", "urlhaus-domains", "malware-domains"]
  Log: /home/user/.sd/adblock/blocked_log.jsonl
```

#### 保護の無効化

ホストファイルからすべてのSDエントリを削除します。認証情報とキャッシュされたリストは保持されます。

```bash
sudo sd adblock disable
```

#### フィルターリストの同期

設定されたすべてのフィルターリストを強制再ダウンロードします。adblockが現在有効な場合、ホストファイルは新しいルールで自動的に更新されます。

```bash
sudo sd adblock sync
```

#### 統計の表示

現在のステータス、読み込まれたリスト、ルール数、ブロックログサイズを表示します。

```bash
sd adblock stats
```

出力：

```
Adblock Engine Statistics
  Status:        ENABLED
  Lists loaded:  4
  Total rules:   128432
  Cache dir:     /home/user/.sd/adblock
  Last sync:     2026-03-20T14:30:00Z
  Blocked log:   1842 entries

  - easylist
  - easyprivacy
  - urlhaus-domains
  - malware-domains
```

#### URLまたはドメインの確認

特定のURLまたはドメインが現在のフィルターリストによってブロックされているかテストします。

```bash
sd adblock check ads.example.com
sd adblock check https://tracker.analytics.io/pixel.js
```

ドメインにスキームが完全に指定されていない場合、SDは自動的に`https://`を前に付加します。

出力：

```
BLOCKED ads.example.com -> Ads
```

または：

```
ALLOWED docs.example.com
```

#### ブロックログの表示

永続的なJSONLログからの最近のブロックされたエントリを表示します。`--count`フラグで表示するエントリ数を制御します（デフォルト：50）。

```bash
sd adblock log
sd adblock log --count 100
```

各ログエントリにはタイムスタンプ、ドメイン、URL、カテゴリ、ソースが含まれます。

#### カスタムフィルターリストの追加

名前とURLでサードパーティまたはカスタムフィルターリストを追加します。`--category`フラグでリストを分類します（デフォルト：`unknown`）。

利用可能なカテゴリ：`ads`、`tracking`、`malware`、`social`。

```bash
sd adblock add my-blocklist https://example.com/blocklist.txt --category malware
```

#### フィルターリストの削除

以前に追加したフィルターリストを名前で削除します。

```bash
sd adblock remove my-blocklist
```

### デフォルトフィルターリスト

SDには以下の内蔵フィルターソースが付属しています：

| リスト | カテゴリ | 説明 |
|------|----------|-------------|
| EasyList | 広告 | コミュニティ維持の広告フィルターリスト |
| EasyPrivacy | トラッキング | トラッカーとフィンガープリンティング保護 |
| URLhaus Domains | マルウェア | abuse.ch悪意のあるURLドメイン |
| Malware Domains | マルウェア | 既知のマルウェア配布ドメイン |

### フィルターリスト形式

カスタムリストはAdblock Plus（ABP）構文またはホストファイル形式を使用できます：

**ABP形式：**

```
||ads.example.com^
||tracker.analytics.io^
```

**ホスト形式：**

```
0.0.0.0 ads.example.com
127.0.0.1 tracker.analytics.io
```

`!`、`#`、または`[`で始まる行はコメントとして扱われ無視されます。

### データディレクトリ構造

```
~/.sd/adblock/
  enabled           # Flag file (present when adblock is active)
  config.json       # Source list configuration
  blocked_log.jsonl # Persistent block log
  lists/            # Cached filter list files
```

::: warning
adblockの有効化と無効化はシステムホストファイルを変更します。ホストファイルを手動で編集するのではなく、常に`sd adblock disable`を使用してエントリを完全に削除してください。このコマンドにはroot/管理者権限が必要です。
:::

### 例

**完全なセットアップワークフロー：**

```bash
# Enable with default lists
sudo sd adblock enable

# Add a custom malware blocklist
sd adblock add threatfox-domains https://threatfox.abuse.ch/export/hostfile/ --category malware

# Re-sync to download the new list
sudo sd adblock sync

# Verify a known malicious domain is blocked
sd adblock check malware-c2.example.com

# Check stats
sd adblock stats

# View recent blocks
sd adblock log --count 20
```

**無効化とクリーンアップ：**

```bash
sudo sd adblock disable
```

### 次のステップ

- 上流フォワーディングを伴う完全なDNSレベルフィルタリングのために[DNSプロキシ](#dns-proxy)をセットアップ
- ドメインがブロックされたときに通知を受け取るために[Webhookアラート](../alerts/)を設定
- 完全なコマンドリストについては[CLIリファレンス](/ja/sd/cli/)を参照

---

## DNSプロキシ {#dns-proxy}

`sd dns-proxy`コマンドは、DNS クエリをインターセプトして上流リゾルバーに転送する前に3つのエンジンでフィルタリングするローカルDNSプロキシサーバーを起動します：

1. **adblockエンジン** -- フィルターリストからの広告、トラッカー、悪意のあるドメインをブロック
2. **IOCドメインフィード** -- 脅威インテリジェンス侵害指標からのドメインをブロック
3. **カスタムDNSブロックリスト** -- ユーザー定義リストからのドメインをブロック

いずれかのフィルターに一致するクエリは`0.0.0.0`（NXDOMAIN）で応答されます。他のすべてのクエリは設定された上流DNSサーバーに転送されます。すべてのクエリとその解決ステータスはJSONLファイルにログ記録されます。

### クイックスタート

```bash
# Start the DNS proxy with defaults (listen 127.0.0.1:53, upstream 8.8.8.8:53)
sudo sd dns-proxy
```

::: tip
プロキシはデフォルトでポート53でリッスンします。これにはroot権限が必要です。非特権テストには`--listen 127.0.0.1:5353`のような高ポートを使用してください。
:::

### コマンドオプション

```bash
sd dns-proxy [OPTIONS]
```

| オプション | デフォルト | 説明 |
|--------|---------|-------------|
| `--listen` | `127.0.0.1:53` | リッスンするアドレスとポート |
| `--upstream` | `8.8.8.8:53` | ブロックされていないクエリを転送する上流DNSサーバー |
| `--log-path` | `/tmp/sd-dns.log` | JSONLクエリログファイルのパス |

### 使用例

#### 基本的な使用

デフォルトアドレスでGoogle DNSを上流として起動：

```bash
sudo sd dns-proxy
```

出力：

```
>>> Starting DNS proxy (listen=127.0.0.1:53, upstream=8.8.8.8:53, log=/tmp/sd-dns.log)
>>> Filter engines: adblock + dns_blocklist + ioc_domains
>>> Press Ctrl+C to stop.
```

#### カスタムリッスンアドレスと上流

Cloudflare DNSを上流として使用し、カスタムポートでリッスン：

```bash
sudo sd dns-proxy --listen 127.0.0.1:5353 --upstream 1.1.1.1:53
```

#### カスタムログパス

特定の場所にクエリログを書き込み：

```bash
sudo sd dns-proxy --log-path /var/log/sd/dns-queries.jsonl
```

#### adblockとの組み合わせ

DNSプロキシは`~/.sd/adblock/`からadblockフィルターリストを自動的に読み込みます。最善のカバレッジを得るには：

```bash
# Step 1: Enable and sync adblock lists
sudo sd adblock enable
sd adblock sync

# Step 2: Start the DNS proxy (it picks up adblock rules automatically)
sudo sd dns-proxy
```

プロキシは`sd adblock`が使用するのと同じキャッシュされたフィルターリストを読み取ります。`sd adblock add`で追加されたリストは、プロキシを再起動した後に自動的に利用可能になります。

### システムのプロキシ使用設定

#### Linux（systemd-resolved）

`/etc/systemd/resolved.conf`を編集：

```ini
[Resolve]
DNS=127.0.0.1
```

次に再起動：

```bash
sudo systemctl restart systemd-resolved
```

#### Linux（resolv.conf）

```bash
echo "nameserver 127.0.0.1" | sudo tee /etc/resolv.conf
```

#### macOS

```bash
sudo networksetup -setdnsservers Wi-Fi 127.0.0.1
```

元に戻すには：

```bash
sudo networksetup -setdnsservers Wi-Fi empty
```

::: warning
すべてのDNSトラフィックをローカルプロキシにリダイレクトすると、プロキシが停止した場合にDNS解決が失敗します。元の設定を復元するか、プロキシを再起動するまで解決できなくなります。
:::

### ログ形式

DNSプロキシはJSONL（1行に1つのJSONオブジェクト）を設定されたログパスに書き込みます。各エントリには以下が含まれます：

```json
{
  "timestamp": "2026-03-20T14:30:00.123Z",
  "query": "ads.example.com",
  "type": "A",
  "action": "blocked",
  "filter": "adblock",
  "upstream_ms": null
}
```

```json
{
  "timestamp": "2026-03-20T14:30:00.456Z",
  "query": "docs.example.com",
  "type": "A",
  "action": "forwarded",
  "filter": null,
  "upstream_ms": 12
}
```

| フィールド | 説明 |
|-------|-------------|
| `timestamp` | クエリのISO 8601タイムスタンプ |
| `query` | クエリされたドメイン名 |
| `type` | DNSレコードタイプ（A、AAAA、CNAMEなど） |
| `action` | `blocked`または`forwarded` |
| `filter` | マッチしたフィルター：`adblock`、`ioc`、`blocklist`、または`null` |
| `upstream_ms` | 上流DNSへのラウンドトリップ時間（ブロックされた場合はnull） |

### アーキテクチャ

```
Client DNS Query (port 53)
        |
        v
  +------------------+
  |  sd dns-proxy     |
  |                  |
  |  1. Adblock      |---> blocked? --> respond 0.0.0.0
  |  2. IOC domains  |---> blocked? --> respond 0.0.0.0
  |  3. DNS blocklist |---> blocked? --> respond 0.0.0.0
  |                  |
  |  Not blocked:    |
  |  Forward to      |---> upstream DNS (e.g. 8.8.8.8)
  |  upstream         |<--- response
  |                  |
  |  Log to JSONL    |
  +------------------+
        |
        v
  Client receives response
```

### サービスとして実行

DNSプロキシを永続的なsystemdサービスとして実行するには：

```bash
# Create a systemd unit file
sudo tee /etc/systemd/system/sd-dns.service << 'EOF'
[Unit]
Description=SD DNS Proxy
After=network.target

[Service]
Type=simple
ExecStart=/usr/local/bin/sd dns-proxy --listen 127.0.0.1:53 --upstream 8.8.8.8:53 --log-path /var/log/sd/dns-queries.jsonl
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable --now sd-dns
```

::: tip
完全に管理されたバックグラウンド体験のために、リアルタイムファイル監視、自動シグネチャ更新を組み合わせた`sd daemon`の使用を検討してください。DNSプロキシ機能も拡張して含めることができます。
:::

### 次のステップ

- 包括的なドメインブロッキングのために[adblockフィルターリスト](#adblock)を設定
- DNS フィルタリングと並行したファイルシステム保護のために[リアルタイム監視](../realtime/)をセットアップ
- プロキシ関連設定については[設定リファレンス](/ja/sd/configuration/#reference)を確認
