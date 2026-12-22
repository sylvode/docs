---
title: 脅威インテリジェンス概要
description: ハッシュシグネチャ、YARAルール、IOCフィード、ClamAV統合を含むSDシグネチャデータベースのアーキテクチャ。
---
# 脅威インテリジェンス概要

SDは複数のオープンソースおよびコミュニティのソースから脅威インテリジェンスを集約し、統一されたローカルデータベースにまとめます。この多層アプローチにより、既知のマルウェアハッシュから動作パターンルール、ネットワーク侵害指標まで幅広いカバレッジを確保します。

## シグネチャカテゴリ

SDは脅威インテリジェンスを4つのカテゴリに整理します：

| カテゴリ | ソース数 | 件数 | 検索速度 | ストレージ |
|----------|---------|-------|-------------|---------|
| **ハッシュシグネチャ** | 7ソース | SHA-256/MD5 数百万件 | O(1) via LMDB | ~500 MB |
| **YARAルール** | 8ソース | 38,800+件のルール | パターンマッチング | ~15 MB |
| **IOCフィード** | 5ソース | 585,000+件の指標 | トライ / ハッシュマップ | ~25 MB |
| **ClamAVデータベース** | 1ソース | 11,000,000+件のシグネチャ | ClamAVエンジン | ~300 MB |

### ハッシュシグネチャ

最速の検出レイヤー。各ファイルはスキャン時にハッシュ化され、既知の悪意のあるファイルハッシュを含むローカルLMDBデータベースと照合されます：

- **abuse.ch MalwareBazaar** -- 最近のマルウェアサンプルのSHA-256ハッシュ（48時間ローリングウィンドウ）
- **abuse.ch URLhaus** -- 悪意のあるURLを通じて配布されるファイルのSHA-256ハッシュ
- **abuse.ch Feodo Tracker** -- バンキング型トロイの木馬（Emotet、Dridex、TrickBot）のSHA-256ハッシュ
- **abuse.ch ThreatFox** -- コミュニティ提出によるSHA-256 IOC
- **abuse.ch SSL Blacklist** -- ボットネットC2サーバーが使用する悪意のあるSSL証明書のSHA-1フィンガープリント
- **VirusShare** -- 2,000万件以上のMD5ハッシュ（`--full`更新で利用可能）
- **内蔵ブロックリスト** -- EICARテストファイル、WannaCry、NotPetya、Emotetのハードコードされたハッシュ

### YARAルール

正確なハッシュではなく、コードパターン、文字列、構造によってマルウェアを識別するパターンマッチングルール。バリアントやマルウェアファミリーも検出できます：

- **内蔵ルール** -- ランサムウェア、トロイの木馬、バックドア、ルートキット、マイナー、ウェブシェルに対応した64件の精選ルール
- **Yara-Rules/rules** -- Emotet、TrickBot、CobaltStrike、Mirai、LockBitのコミュニティ維持ルール
- **Neo23x0/signature-base** -- APT29、Lazarus、暗号マイニング、ウェブシェル向けの高品質ルール
- **ReversingLabs YARA** -- トロイの木馬、ランサムウェア、バックドア向けの商用グレードオープンソースルール
- **ESET IOC** -- Turla、Interceptionsなど高度な脅威のAPT追跡ルール
- **InQuest** -- 悪意のあるドキュメント（OLE、DDE）の専門ルール
- **Elastic Security** -- Elasticの脅威研究チームによる検出ルール
- **Google GCTI** -- Google Cloud Threat IntelligenceのYARAルール

### IOCフィード

既知の悪意のあるインフラへの接続を検出するためのネットワーク侵害指標：

- **IPsum** -- 集約された悪意のあるIPレピュテーションリスト（マルチソーススコアリング）
- **FireHOL** -- 複数の脅威レベルで精選されたIPブロックリスト
- **Emerging Threats** -- IP/ドメインIOCに変換されたSuricata/Snortルール
- **SANS ISC** -- インターネットストームセンターからの毎日の不審なIPフィード
- **URLhaus** -- フィッシング、マルウェア配布のためのアクティブな悪意のあるURL

### ClamAVデータベース

最大のオープンソースシグネチャセットを提供するClamAVウイルスデータベースとのオプション統合：

- **main.cvd** -- コアウイルスシグネチャ
- **daily.cvd** -- 毎日更新されるシグネチャ
- **bytecode.cvd** -- バイトコード検出シグネチャ

## データディレクトリ構造

すべてのシグネチャデータは`~/.sd/signatures/`に保存されます：

```
~/.sd/signatures/
  hashes/
    malware_bazaar.lmdb       # MalwareBazaar SHA-256
    urlhaus.lmdb              # URLhaus SHA-256
    feodo.lmdb                # Feodo Tracker SHA-256
    threatfox.lmdb            # ThreatFox IOCs
    virusshare.lmdb           # VirusShare MD5 (--full only)
    custom.lmdb               # User-imported hashes
  yara/
    builtin/                  # Built-in rules (shipped with binary)
    community/                # Downloaded community rules
    custom/                   # User-written custom rules
    compiled.yarc             # Pre-compiled rule cache
  ioc/
    ipsum.dat                 # IPsum IP reputation
    firehol.dat               # FireHOL blocklists
    et_compromised.dat        # Emerging Threats IPs
    sans_isc.dat              # SANS ISC suspicious IPs
    urlhaus_urls.dat          # URLhaus malicious URLs
  clamav/
    main.cvd                  # ClamAV main signatures
    daily.cvd                 # ClamAV daily updates
    bytecode.cvd              # ClamAV bytecode sigs
  metadata.json               # Update timestamps and version info
```

::: tip
`sd info`を使用して、ソース件数、最終更新時刻、ディスク使用量などすべてのシグネチャデータベースの現在の状態を確認できます。
:::

## シグネチャ状態の確認

```bash
sd info
```

```
SD Signature Database
  Hash signatures:    1,247,832 entries (7 sources)
  YARA rules:         38,847 rules (8 sources, 64 built-in)
  IOC indicators:     585,221 entries (5 sources)
  ClamAV signatures:  not installed
  Last updated:       2026-03-21 08:00:12 UTC
  Database version:   2026.0321.1
  Disk usage:         542 MB
```

## 次のステップ

- [シグネチャの更新](#update) -- データベースを最新の状態に保つ
- [シグネチャソース](#sources) -- 各ソースの詳細情報
- [ハッシュのインポート](#import) -- 独自のハッシュブロックリストを追加
- [カスタムYARAルール](#custom-rules) -- カスタム検出ルールの作成とデプロイ

---

## シグネチャの更新 {#update}

`sd update`コマンドはすべての設定済みソースから最新の脅威シグネチャをダウンロードします。定期的な更新は重要です -- 新しいマルウェアサンプルは数分ごとに出現し、古くなったシグネチャデータベースは保護に穴を開けます。

### 使い方

```bash
sd update [OPTIONS]
```

### オプション

| フラグ | ショート | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--check-only` | | `false` | ダウンロードせずに利用可能な更新を確認 |
| `--force` | `-f` | `false` | キャッシュを無視してすべてのシグネチャを強制再ダウンロード |
| `--source` | `-s` | all | 特定のソースカテゴリのみ更新：`hashes`、`yara`、`ioc`、`clamav` |
| `--full` | | `false` | 大規模データセットを含む（VirusShare 2000万件以上のMD5ハッシュ） |
| `--server-url` | | official | カスタム更新サーバーURL |
| `--no-verify` | | `false` | Ed25519シグネチャ検証をスキップ（非推奨） |
| `--timeout` | `-t` | `300` | ソースごとのダウンロードタイムアウト（秒） |
| `--parallel` | `-p` | `4` | 並列ダウンロード数 |
| `--quiet` | `-q` | `false` | 進捗出力を抑制 |

### 更新の仕組み

#### 更新フロー

```
sd update
  1. Fetch metadata.json from update server
  2. Compare local versions with remote versions
  3. For each outdated source:
     a. Download incremental diff (or full file if no diff available)
     b. Verify Ed25519 signature
     c. Apply to local database
  4. Recompile YARA rules
  5. Update local metadata.json
```

#### 増分更新

SDは帯域幅を最小化するために増分更新を使用します：

| ソースタイプ | 更新方法 | 典型的なサイズ |
|-------------|--------------|-------------|
| ハッシュデータベース | デルタ差分（追加 + 削除） | 50-200 KB |
| YARAルール | Gitスタイルパッチ | 10-50 KB |
| IOCフィード | 完全置換（小さなファイル） | 1-5 MB |
| ClamAV | cdiff増分更新 | 100-500 KB |

増分更新が利用できない場合（初回インストール、破損、または`--force`時）、完全なデータベースがダウンロードされます。

#### Ed25519シグネチャ検証

ダウンロードされたすべてのファイルは適用前にEd25519シグネチャに対して検証されます。これにより以下から保護されます：

- **改ざん** -- 変更されたファイルは拒否される
- **破損** -- 不完全なダウンロードが検出される
- **リプレイ攻撃** -- 古いシグネチャは再使用できない（タイムスタンプ検証）

署名公開鍵はコンパイル時に`sd`バイナリに埋め込まれています。

::: warning
本番環境では`--no-verify`を使用しないでください。シグネチャ検証は、侵害された更新サーバーや中間者攻撃によるサプライチェーン攻撃を防ぐために存在します。
:::

### 更新の確認

ダウンロードせずに利用可能な更新を確認するには：

```bash
sd update --check-only
```

```
Checking for updates...
  MalwareBazaar:    update available (v2026.0321.2, +847 hashes)
  URLhaus:          up to date (v2026.0321.1)
  Feodo Tracker:    update available (v2026.0321.3, +12 hashes)
  ThreatFox:        up to date (v2026.0321.1)
  YARA Community:   update available (v2026.0320.1, +3 rules)
  IOC Feeds:        update available (v2026.0321.1, +1,204 indicators)
  ClamAV:           not configured

3 sources have updates available.
Run 'sd update' to download.
```

### カスタム更新サーバー

エアギャップ環境やプライベートミラーを運用している組織向け：

```bash
sd update --server-url https://signatures.internal.corp/sd
```

`config.toml`でサーバーを永続的に設定：

```toml
[update]
server_url = "https://signatures.internal.corp/sd"
interval_hours = 6
auto_update = true
```

::: tip
ローカルシグネチャミラーをセットアップするには`sd-mirror`ツールを使用してください。詳細は[セルフホスティングガイド](https://github.com/Sylvode/sd-signatures)を参照してください。
:::

### シェルスクリプトの代替

`sd`がインストールされていないシステムでは、バンドルされたシェルスクリプトを使用：

```bash
# Standard update (hashes + YARA)
./tools/update-signatures.sh

# Full update including VirusShare
./tools/update-signatures.sh --full

# Update only hashes
./tools/update-signatures.sh --source hashes

# Update only YARA rules
./tools/update-signatures.sh --source yara
```

### 例

```bash
# Standard update
sd update

# Force full re-download of everything
sd update --force

# Update only YARA rules
sd update --source yara

# Full update with VirusShare (large download)
sd update --full

# Quiet mode for cron jobs
sd update --quiet

# Check what's available first
sd update --check-only

# Use a custom server with increased parallelism
sd update --server-url https://mirror.example.com --parallel 8
```

### 自動更新

#### sd daemonによる自動更新

デーモンは更新を自動的に処理します。間隔を設定：

```bash
sd daemon start --update-hours 4
```

#### cronによる自動更新

```bash
# Update signatures every 6 hours
0 */6 * * * /usr/local/bin/sd update --quiet 2>&1 | logger -t sd
```

#### systemdタイマーによる自動更新

```ini
# /etc/systemd/system/sd-update.timer
[Unit]
Description=SD Signature Update Timer

[Timer]
OnCalendar=*-*-* 00/6:00:00
RandomizedDelaySec=900
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl enable --now sd-update.timer
```

### 次のステップ

- [シグネチャソース](#sources) -- 各脅威インテリジェンスソースの詳細
- [ハッシュのインポート](#import) -- カスタムハッシュブロックリストを追加
- [デーモン](/ja/sd/realtime/#daemon) -- 自動バックグラウンド更新
- [脅威インテリジェンス概要](/ja/sd/signatures/) -- データベースアーキテクチャ概要

---

## シグネチャソース {#sources}

SDは20以上のオープンソースおよびコミュニティのソースから脅威インテリジェンスを集約します。このページでは各ソース、カバレッジ、更新頻度、データタイプについて詳細情報を提供します。

### abuse.chソース

abuse.chプロジェクトは複数の高品質で無料の脅威フィードを提供します：

| ソース | データタイプ | 内容 | 更新頻度 | ライセンス |
|--------|-----------|---------|-----------------|---------|
| **MalwareBazaar** | SHA-256 | 世界中の研究者が提出したマルウェアサンプル。最新提出の48時間ローリングウィンドウ。 | 5分ごと | CC0 |
| **URLhaus** | SHA-256 | マルウェア配布URLに関連するファイルハッシュ。ドライブバイダウンロード、フィッシングペイロード、エクスプロイトキットドロップを対象。 | 毎時 | CC0 |
| **Feodo Tracker** | SHA-256 | バンキング型トロイの木馬とローダー：Emotet、Dridex、TrickBot、QakBot、BazarLoader、IcedID。 | 5分ごと | CC0 |
| **ThreatFox** | SHA-256 | 複数のマルウェアファミリーにわたるコミュニティ提出のIOC。ファイルハッシュ、ドメイン、IPを含む。 | 毎時 | CC0 |
| **SSL Blacklist** | SHA-1（証明書） | ボットネットC2サーバーが使用するSSL証明書のSHA-1フィンガープリント。ネットワークIOCマッチングに使用。 | 毎日 | CC0 |

::: tip
すべてのabuse.chフィードは登録やAPIキーなしで利用できます。SDはパブリックAPIエンドポイントから直接ダウンロードします。
:::

### VirusShare

| フィールド | 詳細 |
|-------|---------|
| **データタイプ** | MD5ハッシュ |
| **件数** | 2,000万件以上 |
| **内容** | 最大級のパブリックマルウェアハッシュリポジトリの一つ。番号付きリストファイル（VirusShare_00000.md5からVirusShare_00500+.md5）に整理されたMD5ハッシュを含む。 |
| **更新頻度** | 定期的に新しいリストファイルが追加される |
| **アクセス** | 無料（ダウンロードサイズのため`--full`フラグが必要） |
| **ライセンス** | 非商用利用は無料 |

::: warning
VirusShareの完全ダウンロードは約500 MBで、インポートに相当な時間がかかります。`sd update --full`で含めるか、VirusShareなしの標準更新に`sd update`を使用してください。
:::

### YARAルールソース

| ソース | ルール数 | 対象分野 | 品質 |
|--------|-----------|------------|---------|
| **内蔵ルール** | 64件 | Linux、macOS、Windows全体でのランサムウェア、トロイの木馬、バックドア、ルートキット、マイナー、ウェブシェル | SDチームが精選 |
| **Yara-Rules/rules** | コミュニティ | Emotet、TrickBot、CobaltStrike、Mirai、LockBit、APT | コミュニティ維持 |
| **Neo23x0/signature-base** | 高ボリューム | APT29、Lazarusグループ、暗号マイニング、ウェブシェル、ランサムウェアファミリー | 高品質、Florian Roth |
| **ReversingLabs YARA** | 商用グレード | トロイの木馬、ランサムウェア、バックドア、ハッキングツール、エクスプロイト | プロフェッショナルグレード、オープンソース |
| **Elastic Security** | 成長中 | Windows、Linux、macOSの脅威を対象としたエンドポイント検出ルール | Elastic脅威研究チーム |
| **Google GCTI** | 選択的 | Google Cloud Threat Intelligenceからの高信頼ルール | 非常に高品質 |
| **ESET IOC** | 選択的 | APT追跡：Turla、Interception、InvisiMole、その他の高度な脅威 | APT専門 |
| **InQuest** | 専門的 | 悪意のあるドキュメント：OLEエクスプロイト、DDEインジェクション、マクロベースのマルウェア | ドキュメント特化 |

#### YARAルールカテゴリ

組み合わせたルールセットはこれらのマルウェアカテゴリをカバーします：

| カテゴリ | ファミリー例 | プラットフォームカバレッジ |
|----------|-----------------|------------------|
| ランサムウェア | WannaCry、LockBit、Conti、REvil、Akira、BlackCat | Windows、Linux |
| トロイの木馬 | Emotet、TrickBot、QakBot、Agent Tesla、RedLine | Windows |
| バックドア | CobaltStrike、Metasploit、ShadowPad、PlugX | クロスプラットフォーム |
| ルートキット | Reptile、Diamorphine、Horse Pill | Linux |
| マイナー | XMRig、CCMinerバリアント | クロスプラットフォーム |
| ウェブシェル | China Chopper、WSO、b374k、c99、r57 | クロスプラットフォーム |
| APT | APT29、Lazarus、Turla、Sandworm、OceanLotus | クロスプラットフォーム |
| エクスプロイト | EternalBlue、PrintNightmare、Log4Shellペイロード | クロスプラットフォーム |
| ハッキングツール | Mimikatz、Rubeus、BloodHound、Impacket | Windows |
| ドキュメント | 悪意のあるOfficeマクロ、PDFエクスプロイト、RTFエクスプロイト | クロスプラットフォーム |

### IOCフィードソース

| ソース | 指標タイプ | 件数 | 内容 | 更新頻度 |
|--------|---------------|-------|---------|-----------------|
| **IPsum** | IPアドレス | 150,000件以上 | 50以上のブロックリストからの集約された悪意のあるIPレピュテーション。マルチレベルスコアリング（IPを引用するリスト数に基づくレベル1-8）。 | 毎日 |
| **FireHOL** | IPアドレス | 200,000件以上 | 脅威レベル別に整理された精選IPブロックリスト（level1からlevel4）。レベルが高いほど厳格な包含基準。 | 6時間ごと |
| **Emerging Threats** | IPアドレス | 100,000件以上 | SuricataおよびSnort IDSルールから抽出されたIP。ボットネットC2、スキャン、ブルートフォース、エクスプロイト試行をカバー。 | 毎日 |
| **SANS ISC** | IPアドレス | 50,000件以上 | インターネットストームセンターのDShieldセンサーネットワークからの不審なIP。 | 毎日 |
| **URLhaus（URL）** | URL | 85,000件以上 | マルウェア配布、フィッシング、エクスプロイト配信に使用されるアクティブな悪意のあるURL。 | 毎時 |

### ClamAVデータベース

| フィールド | 詳細 |
|-------|---------|
| **データタイプ** | マルチフォーマットシグネチャ（ハッシュ、バイトコード、正規表現、論理） |
| **件数** | 11,000,000件以上のシグネチャ |
| **ファイル** | `main.cvd`（コア）、`daily.cvd`（毎日更新）、`bytecode.cvd`（バイトコードルール） |
| **内容** | 最大のオープンソースウイルスシグネチャデータベース。ウイルス、トロイの木馬、ワーム、フィッシング、PUAをカバー。 |
| **更新頻度** | 毎日複数回 |
| **アクセス** | freshclamまたは直接ダウンロードで無料 |

ClamAV統合を有効にするには：

```bash
# Import ClamAV databases
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

詳細なClamAVインポート手順については[ハッシュのインポート](#import)を参照してください。

### ソース設定

`config.toml`で個々のソースを有効/無効化：

```toml
[signatures.sources]
malware_bazaar = true
urlhaus = true
feodo_tracker = true
threatfox = true
ssl_blacklist = true
virusshare = false          # Enable with sd update --full
builtin_rules = true
yara_community = true
neo23x0 = true
reversinglabs = true
elastic = true
gcti = true
eset = true
inquest = true
ipsum = true
firehol = true
emerging_threats = true
sans_isc = true
clamav = false              # Enable after importing ClamAV DBs
```

### 次のステップ

- [シグネチャの更新](#update) -- すべてのソースをダウンロードして更新
- [ハッシュのインポート](#import) -- カスタムハッシュとClamAVデータベースを追加
- [カスタムYARAルール](#custom-rules) -- 独自の検出ルールを作成
- [脅威インテリジェンス概要](/ja/sd/signatures/) -- アーキテクチャとデータディレクトリのレイアウト

---

## ハッシュのインポート {#import}

SDでは独自の脅威インテリジェンスや組織のブロックリストで検出カバレッジを拡張するために、カスタムハッシュブロックリストとClamAVシグネチャデータベースをインポートできます。

### カスタムハッシュのインポート

#### 使い方

```bash
sd import [OPTIONS] <FILE>
```

#### オプション

| フラグ | ショート | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--format` | `-f` | 自動検出 | ハッシュ形式：`sha256`、`sha1`、`md5`、`auto` |
| `--label` | `-l` | ファイル名 | インポートセットのラベル |
| `--replace` | | `false` | 同じラベルの既存エントリを置換 |
| `--dry-run` | | `false` | インポートせずにファイルを検証 |
| `--quiet` | `-q` | `false` | 進捗出力を抑制 |

#### サポートされるハッシュファイル形式

SDはいくつかの一般的な形式を受け入れます：

**プレーンリスト** -- 1行に1ハッシュ：

```
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

**ラベル付きハッシュ** -- ハッシュの後にスペースとオプションの説明：

```
e3b0c44298fc1c149afbf4c8996fb924  empty_file
d7a8fbb307d7809469ca9abcb0082e4f  known_malware_sample
```

**CSV形式** -- ヘッダー付きカンマ区切り：

```csv
hash,family,source
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855,Emotet,internal
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592,TrickBot,partner
```

**コメント行** -- `#`で始まる行は無視されます：

```
# Custom blocklist - updated 2026-03-21
# Source: internal threat hunting team
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592
```

::: tip
ハッシュ形式は長さに基づいて自動検出されます：32文字 = MD5、40文字 = SHA-1、64文字 = SHA-256。検出が失敗した場合は`--format`で上書きできます。
:::

#### インポート例

```bash
# Import a SHA-256 blocklist
sd import threat_hashes.txt

# Import with explicit format and label
sd import --format md5 --label "partner-feed-2026Q1" partner_hashes.txt

# Dry run to validate file
sd import --dry-run suspicious_hashes.csv

# Replace an existing import set
sd import --replace --label "daily-feed" today_hashes.txt
```

#### インポート出力

```
Importing hashes from threat_hashes.txt...
  Format:    SHA-256 (auto-detected)
  Label:     threat_hashes
  Total:     1,247 lines
  Valid:     1,203 hashes
  Skipped:   44 (duplicates: 38, invalid: 6)
  Imported:  1,203 new entries
  Database:  ~/.sd/signatures/hashes/custom.lmdb
```

### ClamAVデータベースのインポート

#### 使い方

```bash
sd import-clamav [OPTIONS] <FILE>
```

#### オプション

| フラグ | ショート | デフォルト | 説明 |
|------|-------|---------|-------------|
| `--type` | `-t` | 自動検出 | データベースタイプ：`cvd`、`cld`、`hdb`、`hsb`、`auto` |
| `--quiet` | `-q` | `false` | 進捗出力を抑制 |

#### サポートされるClamAV形式

| 形式 | 拡張子 | 説明 |
|--------|-----------|-------------|
| **CVD** | `.cvd` | ClamAVウイルスデータベース（圧縮、署名済み） |
| **CLD** | `.cld` | ClamAVローカルデータベース（増分更新） |
| **HDB** | `.hdb` | MD5ハッシュデータベース（プレーンテキスト） |
| **HSB** | `.hsb` | SHA-256ハッシュデータベース（プレーンテキスト） |
| **NDB** | `.ndb` | 拡張シグネチャ形式（ボディベース） |

::: warning
CVD/CLDファイルは非常に大きくなる場合があります。`main.cvd`ファイルだけで600万件以上のシグネチャを含み、インポート後に約300 MBのディスクスペースが必要です。
:::

#### ClamAVインポート例

```bash
# Import the main ClamAV database
sd import-clamav /var/lib/clamav/main.cvd

# Import the daily update database
sd import-clamav /var/lib/clamav/daily.cvd

# Import a plain-text hash database
sd import-clamav custom_sigs.hdb

# Import an SHA-256 hash database
sd import-clamav my_hashes.hsb
```

#### ClamAV統合のセットアップ

ClamAVシグネチャをSDで使用するには：

1. freshclam（ClamAV更新ツール）をインストール：

```bash
# Debian/Ubuntu
sudo apt install clamav

# macOS
brew install clamav

# Fedora/RHEL
sudo dnf install clamav-update
```

2. データベースをダウンロード：

```bash
sudo freshclam
```

3. SDにインポート：

```bash
sd import-clamav /var/lib/clamav/main.cvd
sd import-clamav /var/lib/clamav/daily.cvd
```

4. configでClamAVを有効化：

```toml
[signatures.sources]
clamav = true
```

### インポートされたハッシュの管理

インポートされたハッシュセットを表示：

```bash
sd info --imports
```

```
Custom Hash Imports:
  threat_hashes       1,203 SHA-256  imported 2026-03-21
  partner-feed-2026Q1   847 MD5      imported 2026-03-15
  daily-feed          2,401 SHA-256  imported 2026-03-21

ClamAV Imports:
  main.cvd            6,234,109 sigs  imported 2026-03-20
  daily.cvd           1,847,322 sigs  imported 2026-03-21
```

インポートセットを削除：

```bash
sd import --remove --label "partner-feed-2026Q1"
```

### 次のステップ

- [カスタムYARAルール](#custom-rules) -- パターンベースの検出ルールを作成
- [シグネチャソース](#sources) -- すべての利用可能な脅威インテリジェンスソース
- [シグネチャの更新](#update) -- データベースを最新の状態に保つ
- [脅威インテリジェンス概要](/ja/sd/signatures/) -- データベースアーキテクチャ

---

## カスタムYARAルール {#custom-rules}

YARAはマルウェア検出のために設計されたパターンマッチング言語です。SDは内蔵ルールやコミュニティルールと並んでカスタムYARAルールの読み込みをサポートしており、特定の脅威環境に合わせた検出ロジックを作成できます。

### ルールファイルの場所

カスタムYARAルールを`~/.sd/yara/`ディレクトリに配置：

```
~/.sd/yara/
  custom_ransomware.yar
  internal_threats.yar
  compliance_checks.yar
```

SDは起動時とシグネチャ更新時にこのディレクトリからすべての`.yar`および`.yara`ファイルを読み込みます。ルールは高速スキャンのために最適化されたキャッシュ（`compiled.yarc`）にコンパイルされます。

::: tip
サブディレクトリがサポートされています。カテゴリ別にルールを整理して管理しやすくできます：
```
~/.sd/yara/
  ransomware/
    lockbit_variant.yar
    custom_encryptor.yar
  webshells/
    internal_webshell.yar
  compliance/
    pii_detection.yar
```
:::

### YARAルール構文

YARAルールは3つのセクションで構成されます：**meta**、**strings**、**condition**。

#### 基本的なルール構造

```yara
rule Detect_CustomMalware : trojan
{
    meta:
        author = "Security Team"
        description = "Detects custom trojan used in targeted attack"
        severity = "high"
        date = "2026-03-21"
        reference = "https://internal.wiki/incident-2026-042"

    strings:
        $magic = { 4D 5A 90 00 }              // PE header (hex bytes)
        $str1 = "cmd.exe /c" ascii nocase      // ASCII string, case-insensitive
        $str2 = "powershell -enc" ascii nocase
        $str3 = "C:\\Users\\Public\\payload" wide  // UTF-16 string
        $mutex = "Global\\CustomMutex_12345"
        $regex = /https?:\/\/[a-z0-9]{8,12}\.onion/ // Regex pattern

    condition:
        $magic at 0 and
        (2 of ($str*)) and
        ($mutex or $regex)
}
```

#### 主要な構文要素

| 要素 | 構文 | 説明 |
|---------|--------|-------------|
| 16進文字列 | `{ 4D 5A ?? 00 }` | ワイルドカード（`??`）付きバイトパターン |
| テキスト文字列 | `"text" ascii` | プレーンASCII文字列 |
| ワイド文字列 | `"text" wide` | UTF-16LEエンコード文字列 |
| 大文字小文字を無視 | `"text" nocase` | 大文字小文字に関係なくマッチ |
| 正規表現 | `/pattern/` | 正規表現パターン |
| タグ | `rule Name : tag1 tag2` | 分類タグ |
| ファイルサイズ | `filesize < 1MB` | ファイルサイズの条件 |
| エントリポイント | `entrypoint` | PE/ELFエントリポイントオフセット |
| オフセット指定 | `$str at 0x100` | 特定オフセットの文字列 |
| 範囲内 | `$str in (0..1024)` | バイト範囲内の文字列 |
| カウント | `#str > 3` | 文字列の出現回数 |

#### 重大度レベル

SDは脅威分類を決定するために`severity`メタフィールドを読み取ります：

| 重大度 | SD判定 |
|----------|---------------|
| `critical` | MALICIOUS |
| `high` | MALICIOUS |
| `medium` | SUSPICIOUS |
| `low` | SUSPICIOUS |
| （未設定） | SUSPICIOUS |

### ルール例

#### 不審なスクリプトの検出

```yara
rule Suspicious_PowerShell_Download : script
{
    meta:
        author = "Security Team"
        description = "PowerShell script downloading and executing remote content"
        severity = "high"

    strings:
        $dl1 = "Invoke-WebRequest" ascii nocase
        $dl2 = "Net.WebClient" ascii nocase
        $dl3 = "DownloadString" ascii nocase
        $dl4 = "DownloadFile" ascii nocase
        $exec1 = "Invoke-Expression" ascii nocase
        $exec2 = "iex(" ascii nocase
        $exec3 = "Start-Process" ascii nocase
        $enc = "-EncodedCommand" ascii nocase
        $bypass = "-ExecutionPolicy Bypass" ascii nocase

    condition:
        filesize < 5MB and
        (any of ($dl*)) and
        (any of ($exec*) or $enc or $bypass)
}
```

#### 暗号通貨マイナーの検出

```yara
rule Crypto_Miner_Strings : miner
{
    meta:
        author = "Security Team"
        description = "Detects cryptocurrency mining software"
        severity = "medium"

    strings:
        $pool1 = "stratum+tcp://" ascii
        $pool2 = "stratum+ssl://" ascii
        $pool3 = "pool.minexmr.com" ascii
        $pool4 = "xmrpool.eu" ascii
        $algo1 = "cryptonight" ascii nocase
        $algo2 = "randomx" ascii nocase
        $algo3 = "ethash" ascii nocase
        $wallet = /[48][0-9AB][1-9A-HJ-NP-Za-km-z]{93}/ ascii  // Monero address

    condition:
        (any of ($pool*)) or
        ((any of ($algo*)) and $wallet)
}
```

#### ウェブシェルの検出

```yara
rule PHP_Webshell_Generic : webshell
{
    meta:
        author = "Security Team"
        description = "Generic PHP webshell detection"
        severity = "critical"

    strings:
        $php = "<?php" ascii nocase
        $eval1 = "eval(" ascii nocase
        $eval2 = "assert(" ascii nocase
        $eval3 = "preg_replace" ascii nocase
        $input1 = "$_GET[" ascii
        $input2 = "$_POST[" ascii
        $input3 = "$_REQUEST[" ascii
        $input4 = "$_COOKIE[" ascii
        $cmd1 = "system(" ascii nocase
        $cmd2 = "passthru(" ascii nocase
        $cmd3 = "shell_exec(" ascii nocase
        $cmd4 = "exec(" ascii nocase
        $obf1 = "base64_decode" ascii nocase
        $obf2 = "str_rot13" ascii nocase
        $obf3 = "gzinflate" ascii nocase

    condition:
        $php and
        (any of ($eval*)) and
        (any of ($input*)) and
        (any of ($cmd*) or any of ($obf*))
}
```

### ルールのテスト

デプロイ前にルールを検証：

```bash
# Compile-check a rule file (syntax validation)
sd yara validate ~/.sd/yara/custom_ransomware.yar

# Test a rule against a specific file
sd yara test ~/.sd/yara/custom_ransomware.yar /path/to/sample

# Test all custom rules against a directory of samples
sd yara test ~/.sd/yara/ /path/to/samples/ --recursive

# Dry-run scan using only custom rules
sd scan --yara-only --yara-path ~/.sd/yara/ /path/to/test
```

::: warning
本番監視にデプロイする前に、誤検知を確認するために既知のクリーンなファイルのセットに対して新しいルールを必ずテストしてください。
:::

### ルールのリロード

ルールを追加または変更した後、デーモンを再起動せずにリロード：

```bash
# Recompile and reload rules
sd yara reload

# If running as daemon, send SIGHUP
kill -HUP $(cat ~/.sd/sd.pid)
```

### ルールのコントリビュート

SDコミュニティとルールを共有：

1. [sd-signatures](https://github.com/Sylvode/sd-signatures)リポジトリをフォーク
2. 適切なカテゴリディレクトリにルールを追加
3. 包括的な`meta`フィールドを含める（author、description、severity、reference）
4. 悪意のあるサンプルとクリーンなファイルの両方でテスト
5. 検証用のサンプルハッシュを含むプルリクエストを提出

### 次のステップ

- [シグネチャソース](#sources) -- コミュニティおよびサードパーティのYARAルールソース
- [ハッシュのインポート](#import) -- ハッシュベースのブロックリストを追加
- [シグネチャの更新](#update) -- すべてのルールを最新の状態に保つ
- [脅威インテリジェンス概要](/ja/sd/signatures/) -- 完全なシグネチャアーキテクチャ
