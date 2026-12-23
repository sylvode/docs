---
title: インストール
description: インストールスクリプト、Cargo、ソースビルド、DockerでLinux、macOS、Windows WSL2にSDをインストールします。
---
# インストール

SDは4つのインストール方法をサポートしています。ワークフローに最適な方法を選択してください。

::: tip 推奨
**インストールスクリプト**が最も手軽な方法です。プラットフォームを自動検出し、正しいバイナリをダウンロードしてPATHに配置します。
:::

## 前提条件

| 要件 | 最小値 | 注意事項 |
|-------------|---------|-------|
| オペレーティングシステム | Linux（x86_64、aarch64）、macOS（12以上）、Windows（WSL2） | ネイティブWindowsは非対応 |
| ディスク容量 | 200 MB | バイナリ約50MB + シグネチャデータベース約150MB |
| RAM | 512 MB | 大規模ディレクトリスキャンには2GB以上を推奨 |
| Rust（ソースビルドのみ） | 1.98 | スクリプトまたはDockerインストールには不要 |
| Git（ソースビルドのみ） | 2.30以上 | リポジトリのクローンに必要 |
| Docker（Dockerのみ） | 20.10以上 | またはPodman 3.0以上 |

## 方法1: インストールスクリプト（推奨）

インストールスクリプトはプラットフォームの最新リリースバイナリをダウンロードし、`/usr/local/bin`に配置します。

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

特定のバージョンをインストールするには：

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash -s -- --version v0.3.0
```

スクリプトは以下の環境変数をサポートします：

| 変数 | デフォルト | 説明 |
|----------|---------|-------------|
| `INSTALL_DIR` | `/usr/local/bin` | カスタムインストールディレクトリ |
| `VERSION` | `latest` | 特定のリリースバージョン |
| `ARCH` | 自動検出 | アーキテクチャの上書き（`x86_64`、`aarch64`） |

## 方法2: Cargoインストール

Rustがインストールされている場合、crates.ioから直接インストールできます：

```bash
# Homebrew (macOS/Linux)
brew install sylvode/tap/sd

# Scoop (Windows)
scoop bucket add sylvode https://github.com/sylvode/scoop-bucket
scoop install sd

# Or build from source (do not use crates.io `sd`)
git clone https://github.com/sylvode/sd.git && cd sd && cargo build --release
```

これはソースからコンパイルし、`sd`バイナリを`~/.cargo/bin/`に配置します。

::: warning ビルド依存関係
Cargoインストールはネイティブ依存関係をコンパイルします。Debian/Ubuntuでは以下が必要な場合があります：
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
macOSではXcodeコマンドラインツールが必要です：
```bash
xcode-select --install
```
:::

## 方法3: ソースからビルド

リポジトリをクローンしてリリースモードでビルド：

```bash
git clone https://github.com/sylvode/sd.git
cd sd
cargo build --release
```

バイナリは`target/release/sd`にあります。PATHにコピー：

```bash
sudo cp target/release/sd /usr/local/bin/sd
```

### ビルドオプション

| フィーチャーフラグ | デフォルト | 説明 |
|-------------|---------|-------------|
| *(default)* | enabled | YARA-X, hash/heuristic scan, `sd tui` terminal UI |
| `ebpf` | optional (Linux) | eBPF kernel runtime monitoring (`--features ebpf`) |

ML推論サポートでビルドするには：

```bash
cargo build --release --features ebpf
# Note: ONNX ML is a library feature in prx-sd-heuristic (`onnx`), not a CLI flag.
```

デスクトップGUIをビルドするには：

```bash
# Terminal UI is built into the default `sd` binary:
sd tui
```

## 方法4: Docker

公式Dockerイメージをプル：

```bash
docker pull ghcr.io/sylvode/sd:latest
```

ターゲットディレクトリをマウントしてスキャンを実行：

```bash
docker run --rm -v /path/to/scan:/scan ghcr.io/sylvode/sd:latest scan /scan --recursive
```

リアルタイム監視の場合、デーモンとして実行：

```bash
docker run -d \
  --name sd \
  --restart unless-stopped \
  -v /home:/watch/home:ro \
  -v /tmp:/watch/tmp:ro \
  ghcr.io/sylvode/sd:latest \
  monitor /watch/home /watch/tmp
```

::: tip Docker Compose
本番デプロイの自動シグネチャ更新のための`docker-compose.yml`がリポジトリルートにあります。
:::

## プラットフォーム別注意事項

### Linux

SDは最新のLinuxディストリビューションで動作します。リアルタイム監視には`inotify`サブシステムが使用されます。大規模なディレクトリツリーには監視制限を増やす必要があるかもしれません：

```bash
echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

ルートキット検出とメモリスキャンにはroot権限が必要です。

### macOS

SDはmacOSのリアルタイム監視にFSEventsを使用します。Apple Silicon（aarch64）とIntel（x86_64）の両方をサポートしています。インストールスクリプトはアーキテクチャを自動検出します。

::: warning macOS Gatekeeper
macOSがバイナリをブロックした場合、隔離属性を削除してください：
```bash
xattr -d com.apple.quarantine /usr/local/bin/sd
```
:::

### Windows（WSL2）

SDはWSL2内でLinuxバイナリとして動作します。まずLinuxディストリビューションのWSL2をインストールし、次にLinuxのインストール手順に従ってください。ネイティブWindowsサポートは将来のリリースで予定されています。

## インストールの確認

インストール後、`sd`が動作していることを確認：

```bash
sd --version
```

期待される出力：

```
sd 0.3.0
```

シグネチャデータベースを含むシステム全体のステータスを確認：

```bash
sd info
```

インストールされたバージョン、シグネチャ数、YARAルール数、データベースパスが表示されます。

## アンインストール

### スクリプト / Cargoインストール

```bash
# バイナリを削除
sudo rm /usr/local/bin/sd
# またはCargoでインストールした場合
rm -f ~/.local/bin/sd

# シグネチャデータベースと設定を削除
rm -rf ~/.config/sd
rm -rf ~/.local/share/sd
```

### Docker

```bash
docker stop sd && docker rm sd
docker rmi ghcr.io/sylvode/sd:latest
```

## 次のステップ

- [クイックスタート](#quickstart) -- 5分でスキャンを開始
- [ファイル＆ディレクトリスキャン](/ja/sd/scanning/#file-scan) -- `sd scan`コマンドの完全リファレンス
- [検出エンジン概要](/ja/sd/detection/) -- 多層パイプラインの理解

---

## クイックスタート {#quickstart}

このガイドでは5分以内に初めてのマルウェアスキャンまで誘導します。完了後、SDがインストールされ、シグネチャが更新され、リアルタイム監視が実行されています。

::: tip 前提条件
`curl`がインストールされたLinuxまたはmacOSシステムが必要です。他の方法とプラットフォームの詳細については[インストールガイド](/ja/sd/getting-started/installation)を参照してください。
:::

### ステップ1: SDをインストール

インストールスクリプトで最新リリースをダウンロードしてインストール：

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/sd/main/install.sh | bash
```

インストールを確認：

```bash
sd --version
```

次のような出力が表示されます：

```
sd 0.3.0
```

### ステップ2: シグネチャデータベースを更新

SDには組み込みブロックリストが含まれていますが、完全な保護のために最新の脅威インテリジェンスをダウンロードする必要があります。`update`コマンドは設定されたすべてのソースからハッシュシグネチャとYARAルールを取得します：

```bash
sd update
```

期待される出力：

```
[INFO] Updating hash signatures...
[INFO]   MalwareBazaar: 12,847 hashes (last 48h)
[INFO]   URLhaus: 8,234 hashes
[INFO]   Feodo Tracker: 1,456 hashes
[INFO]   ThreatFox: 5,891 hashes
[INFO] Updating YARA rules...
[INFO]   Built-in rules: 64
[INFO]   Yara-Rules/rules: 12,400
[INFO]   Neo23x0/signature-base: 8,200
[INFO]   ReversingLabs: 9,500
[INFO]   ESET IOC: 3,800
[INFO]   InQuest: 4,836
[INFO] Signature database updated successfully.
[INFO] Total: 28,428 hashes, 38,800 YARA rules
```

::: tip 完全更新
VirusShare完全データベース（2000万以上のMD5ハッシュ）を含めるには：
```bash
sd update --full
```
時間はかかりますが、最大のハッシュカバレッジを提供します。
:::

### ステップ3: ファイルまたはディレクトリをスキャン

疑わしいファイルをスキャン：

```bash
sd scan /path/to/suspicious_file
```

ディレクトリ全体を再帰的にスキャン：

```bash
sd scan /home --recursive
```

クリーンなディレクトリの出力例：

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 0
Status:  CLEAN

Duration: 2.3s
```

脅威が見つかった場合の出力例：

```
SD Scan Report
==================
Scanned: 1,847 files
Threats: 2

  [MALICIOUS] /home/user/downloads/invoice.exe
    Match: SHA-256 hash (MalwareBazaar)
    Family: Emotet
    Action: None (use --auto-quarantine to isolate)

  [SUSPICIOUS] /home/user/downloads/tool.bin
    Match: Heuristic analysis
    Score: 45/100
    Findings: High entropy (7.8), UPX packed
    Action: None

Duration: 3.1s
```

### ステップ4: 結果を確認してアクションを取る

自動化やログ取り込みに適したJSON形式の詳細レポート：

```bash
sd scan /home --recursive --json
```

```json
{
  "scan_id": "a1b2c3d4",
  "timestamp": "2026-03-21T10:00:00Z",
  "files_scanned": 1847,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "detection_layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924..."
    }
  ],
  "duration_ms": 3100
}
```

スキャン中に検出された脅威を自動的に隔離するには：

```bash
sd scan /home --recursive --auto-quarantine
```

隔離されたファイルは安全な暗号化ディレクトリに移動されます。一覧表示と復元が可能です：

```bash
# 隔離されたファイルを一覧表示
sd quarantine list

# 隔離IDでファイルを復元
sd quarantine restore QR-20260321-001
```

::: warning 隔離
隔離されたファイルは暗号化されており、誤って実行することはできません。ファイルが誤検知であると確信できる場合にのみ`sd quarantine restore`を使用してください。
:::

### ステップ5: リアルタイム監視を有効化

新規または変更されたファイルのディレクトリを監視するリアルタイムモニターを起動：

```bash
sd monitor /home /tmp /var/www
```

モニターはフォアグラウンドで実行され、ファイルが作成または変更されるとスキャンします：

```
[INFO] Monitoring 3 directories...
[INFO] Press Ctrl+C to stop.
[2026-03-21 10:05:32] SCAN /home/user/downloads/update.bin → CLEAN
[2026-03-21 10:07:15] SCAN /tmp/payload.sh → [MALICIOUS] YARA: linux_backdoor_reverse_shell
```

バックグラウンドサービスとしてモニターを実行するには：

```bash
# systemdサービスをインストールして起動
sd service install
sd service start

# サービスステータスを確認
sd service status
```

### これで何ができるか

これらの手順を完了すると、システムには次のものがあります：

| コンポーネント | ステータス |
|-----------|--------|
| `sd`バイナリ | PATHにインストール済み |
| ハッシュデータベース | LMDBに28,000以上のSHA-256/MD5ハッシュ |
| YARAルール | 8ソースからの38,800以上のルール |
| リアルタイムモニター | 指定したディレクトリを監視中 |

### 次のステップ

- [ファイル＆ディレクトリスキャン](/ja/sd/scanning/#file-scan) -- スレッド、除外、サイズ制限を含むすべての`sd scan`オプションを探索
- [メモリスキャン](/ja/sd/scanning/#memory-scan) -- メモリ内の脅威のために実行中のプロセスメモリをスキャン
- [ルートキット検出](/ja/sd/scanning/#rootkit) -- カーネルおよびユーザースペースのルートキットをチェック
- [検出エンジン](/ja/sd/detection/) -- 多層パイプラインの仕組みを理解
- [YARAルール](/ja/sd/detection/#yara-rules) -- ルールソースとカスタムルールについて学ぶ
