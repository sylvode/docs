---
title: スキャン
---

# スキャン

---

## ファイル＆ディレクトリスキャン {#file-scan}

`sd scan`コマンドはファイルとディレクトリのマルウェアをチェックする主要な方法です。各ファイルを多層検出パイプライン（ハッシュマッチング、YARAルール、ヒューリスティック分析）で処理し、各ファイルの判定を報告します。

### 基本的な使い方

単一ファイルをスキャン：

```bash
sd scan /path/to/file
```

ディレクトリをスキャン（デフォルトでは非再帰的）：

```bash
sd scan /home/user/downloads
```

ディレクトリとすべてのサブディレクトリをスキャン：

```bash
sd scan /home --recursive
```

### コマンドオプション

| オプション | ショート | デフォルト | 説明 |
|--------|-------|---------|-------------|
| `--recursive` | `-r` | オフ | サブディレクトリに再帰 |
| `--json` | `-j` | オフ | JSON形式で結果を出力 |
| `--threads` | `-t` | CPUコア数 | 並列スキャンスレッド数 |
| `--auto-quarantine` | `-q` | オフ | 検出された脅威を自動的に隔離 |
| `--remediate` | | オフ | 自動修復を試みる（ポリシーに基づいて削除/隔離） |
| `--exclude` | `-e` | なし | ファイルまたはディレクトリを除外するglobパターン |
| `--report` | | なし | スキャンレポートをファイルパスに書き込む |
| `--max-size-mb` | | 100 | このサイズ（MB）より大きいファイルをスキップ |
| `--no-yara` | | オフ | YARAルールスキャンをスキップ |
| `--no-heuristics` | | オフ | ヒューリスティック分析をスキップ |
| `--min-severity` | | `suspicious` | 報告する最小重大度（`suspicious`または`malicious`） |

### 検出フロー

`sd scan`がファイルを処理する際、検出パイプラインを順番に通過します：

```
ファイル → マジックナンバー検出 → ファイルタイプ決定
  │
  ├─ レイヤー1: SHA-256ハッシュルックアップ（LMDB）
  │   ヒット → MALICIOUS（即時、ファイルあたり~1μs）
  │
  ├─ レイヤー2: YARA-Xルールスキャン（38,800以上のルール）
  │   ヒット → ルール名付きMALICIOUS
  │
  ├─ レイヤー3: ヒューリスティック分析（ファイルタイプ対応）
  │   スコア ≥ 60 → MALICIOUS
  │   スコア 30-59 → SUSPICIOUS
  │   スコア < 30 → CLEAN
  │
  └─ 結果集約 → 最高重大度が優先
```

パイプラインはショートサーキットします：ハッシュマッチングが見つかった場合、そのファイルのYARAとヒューリスティック分析はスキップされます。これにより大規模ディレクトリのスキャンが高速になります。ほとんどのクリーンなファイルはマイクロ秒でハッシュレイヤーで解決されます。

### 出力形式

#### 人間が読める形式（デフォルト）

```bash
sd scan /home/user/downloads --recursive
```

```
SD Scan Report
==================
Scanned: 3,421 files (1.2 GB)
Skipped: 14 files (exceeded max size)
Threats: 3 (2 malicious, 1 suspicious)

  [MALICIOUS] /home/user/downloads/invoice.exe
    Layer:   Hash match (SHA-256)
    Source:  MalwareBazaar
    Family:  Emotet
    SHA-256: e3b0c44298fc1c149afbf4c8996fb924...

  [MALICIOUS] /home/user/downloads/patch.scr
    Layer:   YARA rule
    Rule:    win_ransomware_lockbit3
    Source:  ReversingLabs

  [SUSPICIOUS] /home/user/downloads/updater.bin
    Layer:   Heuristic analysis
    Score:   42/100
    Findings:
      - High section entropy: 7.91 (packed)
      - Suspicious API imports: VirtualAllocEx, WriteProcessMemory
      - Non-standard PE timestamp

Duration: 5.8s (589 files/s)
```

#### JSON出力

```bash
sd scan /path --recursive --json
```

```json
{
  "scan_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "timestamp": "2026-03-21T14:30:00Z",
  "files_scanned": 3421,
  "files_skipped": 14,
  "total_bytes": 1288490188,
  "threats": [
    {
      "path": "/home/user/downloads/invoice.exe",
      "verdict": "malicious",
      "layer": "hash",
      "source": "MalwareBazaar",
      "family": "Emotet",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb924...",
      "md5": "d41d8cd98f00b204e9800998ecf8427e"
    }
  ],
  "duration_ms": 5800,
  "throughput_files_per_sec": 589
}
```

#### レポートファイル

アーカイブのために結果をファイルに書き込む：

```bash
sd scan /srv/web --recursive --report /var/log/sd/scan-report.json
```

### 除外パターン

`--exclude`を使用してglobパターンに一致するファイルやディレクトリをスキップします。複数のパターンを指定できます：

```bash
sd scan /home --recursive \
  --exclude "*.log" \
  --exclude "node_modules/**" \
  --exclude ".git/**" \
  --exclude "/home/user/VMs/**"
```

::: tip パフォーマンス
`node_modules`、`.git`、仮想マシンイメージなどの大規模ディレクトリを除外するとスキャン速度が大幅に向上します。
:::

### 自動隔離

`--auto-quarantine`フラグはスキャン中に検出された脅威を隔離ボールトに移動します：

```bash
sd scan /tmp --recursive --auto-quarantine
```

```
[MALICIOUS] /tmp/dropper.exe → Quarantined (QR-20260321-007)
```

隔離されたファイルはAES-256で暗号化され、`~/.local/share/sd/quarantine/`に保存されます。誤って実行することはできません。詳細については[隔離ドキュメント](/ja/sd/quarantine/)を参照してください。

### 使用例

#### CI/CDパイプラインスキャン

デプロイ前にビルドアーティファクトをスキャン：

```bash
sd scan ./dist --recursive --json --min-severity suspicious
```

自動化のために終了コードを使用：`0` = クリーン、`1` = 脅威発見、`2` = スキャンエラー。

#### Webサーバーの日次スキャン

Webアクセス可能なディレクトリのナイトリースキャンをスケジュール：

```bash
sd scan /var/www /srv/uploads --recursive \
  --auto-quarantine \
  --report /var/log/sd/daily-$(date +%Y%m%d).json \
  --exclude "*.log"
```

#### フォレンジック調査

読み取り専用でマウントされたディスクイメージをスキャン：

```bash
sudo mount -o ro /dev/sdb1 /mnt/evidence
sd scan /mnt/evidence --recursive --json --threads 1 --max-size-mb 500
```

::: warning 大規模スキャン
数百万のファイルをスキャンする場合、`--threads`でリソース使用量を制御し、`--max-size-mb`でスキャンを遅らせる可能性のある大きすぎるファイルをスキップしてください。
:::

#### ホームディレクトリのクイックチェック

一般的な脅威場所の高速スキャン：

```bash
sd scan ~/Downloads ~/Desktop /tmp --recursive
```

### パフォーマンスチューニング

| ファイル数 | おおよその時間 | 注意事項 |
|-------|-------------------|-------|
| 1,000 | 1秒未満 | ハッシュレイヤーがほとんどのファイルを解決 |
| 10,000 | 2〜5秒 | YARAルールはファイルあたり~0.3ミリ秒追加 |
| 100,000 | 20〜60秒 | ファイルサイズとタイプに依存 |
| 1,000,000以上 | 5〜15分 | `--threads`と`--exclude`を使用 |

スキャン速度に影響する要因：

- **ディスクI/O** -- SSDはランダム読み込みでHDDより5〜10倍高速
- **ファイルサイズ分布** -- 多数の小さいファイルは少数の大きいファイルより高速
- **検出レイヤー** -- ハッシュのみスキャン（`--no-yara --no-heuristics`）が最速
- **スレッド数** -- 高速ストレージを持つマルチコアシステムでより多くのスレッドが役立つ

### 次のステップ

- [メモリスキャン](#memory-scan) -- 実行中のプロセスメモリをスキャン
- [ルートキット検出](#rootkit) -- カーネルレベルの脅威をチェック
- [USBスキャン](#usb-scan) -- リムーバブルメディアをスキャン
- [検出エンジン](/ja/sd/detection/) -- 各検出レイヤーの仕組み

---

## プロセスメモリスキャン {#memory-scan}

`sd scan-memory`コマンドは実行中のプロセスのメモリをスキャンして、ディスクに一切触れることのないファイルレスマルウェア、注入されたシェルコード、インメモリ脅威を検出します。これは従来のファイルベースのスキャンを回避する高度な脅威を捕捉するために不可欠です。

::: warning 要件
- **root権限が必要** -- メモリスキャンは`/proc/<pid>/mem`を読み込み、rootまたは`CAP_SYS_PTRACE`が必要です。
- **Linuxのみ** -- プロセスメモリスキャンは現在Linuxでのみサポートされています。macOSサポートは計画中です。
:::

### 仕組み

プロセスメモリスキャンは実行中のプロセスの仮想メモリマッピングを読み込み、ファイルスキャンに使用されるのと同じ検出パイプラインを適用します：

1. **メモリ領域の列挙** -- `/proc/<pid>/maps`を解析して読み取り可能なメモリセグメント（ヒープ、スタック、匿名マッピング、マップされたファイル）を見つけます。
2. **メモリ内容の読み込み** -- `/proc/<pid>/mem`から各領域を読み込みます。
3. **YARAルールスキャン** -- シェルコードパターン、注入されたDLL、メモリ内の既知のマルウェアシグネチャを検出するために最適化されたインメモリYARAルールを適用します。
4. **パターン分析** -- RWXメモリ領域、非ファイルバックマッピング内のPEヘッダー、既知のエクスプロイトペイロードなどの疑わしいパターンを確認します。

### 基本的な使い方

実行中のすべてのプロセスをスキャン：

```bash
sudo sd scan-memory
```

PIDで特定のプロセスをスキャン：

```bash
sudo sd scan-memory --pid 1234
```

複数の特定プロセスをスキャン：

```bash
sudo sd scan-memory --pid 1234 --pid 5678 --pid 9012
```

### コマンドオプション

| オプション | ショート | デフォルト | 説明 |
|--------|-------|---------|-------------|
| `--pid` | `-p` | すべて | 指定したプロセスIDのみスキャン（繰り返し可能） |
| `--json` | `-j` | オフ | JSON形式で結果を出力 |
| `--exclude-pid` | | なし | スキャンから特定のPIDを除外 |
| `--exclude-user` | | なし | 特定のユーザーが所有するプロセスを除外 |
| `--min-region-size` | | 4096 | スキャンするメモリ領域の最小サイズ（バイト） |
| `--skip-mapped-files` | | オフ | ファイルバックメモリ領域をスキップ |

### 出力例

```bash
sudo sd scan-memory
```

```
SD Memory Scan Report
=========================
Processes scanned: 142
Memory regions scanned: 8,451
Total memory scanned: 4.2 GB

  [MALICIOUS] PID 3847 (svchost)
    Region:  0x7f4a00000000-0x7f4a00040000 (anon, RWX)
    Match:   YARA rule: memory_cobalt_strike_beacon
    Details: CobaltStrike Beacon shellcode detected in anonymous RWX mapping

  [SUSPICIOUS] PID 12045 (python3)
    Region:  0x7f8b10000000-0x7f8b10010000 (anon, RWX)
    Match:   Pattern analysis
    Details: Executable code in anonymous RWX region, possible shellcode injection

Duration: 12.4s
```

#### JSON出力

```bash
sudo sd scan-memory --pid 3847 --json
```

```json
{
  "scan_type": "memory",
  "timestamp": "2026-03-21T15:00:00Z",
  "processes_scanned": 1,
  "regions_scanned": 64,
  "threats": [
    {
      "pid": 3847,
      "process_name": "svchost",
      "region_start": "0x7f4a00000000",
      "region_end": "0x7f4a00040000",
      "region_perms": "rwx",
      "region_type": "anonymous",
      "verdict": "malicious",
      "rule": "memory_cobalt_strike_beacon",
      "description": "CobaltStrike Beacon shellcode detected"
    }
  ]
}
```

### ユースケース

#### インシデント対応

アクティブな調査中に、すべてのプロセスをスキャンして侵害されたサービスを発見：

```bash
sudo sd scan-memory --json > /evidence/memory-scan-$(date +%s).json
```

#### ファイルレスマルウェア検出

現代のマルウェアはしばしばディスクに書き込むことなく完全にメモリ内で実行されます。一般的な技術には：

- **プロセスインジェクション** -- マルウェアは`ptrace`または`/proc/pid/mem`書き込みを使用して正規のプロセスにコードを注入
- **リフレクティブDLLローディング** -- DLLはファイルシステムに触れることなくメモリからロード
- **シェルコード実行** -- 生のシェルコードはRWXメモリに割り当てられ直接実行

`sd scan-memory`はこれらのパターンを探すことでそれらを検出します：

| 指標 | 説明 |
|-----------|-------------|
| RWX匿名マッピング | 非ファイルバックメモリの実行可能コード |
| メモリ内のPEヘッダー | LinuxプロセスメモリのWindows PE構造（クロスプラットフォームペイロード） |
| 既知のシェルコードシグネチャ | Metasploit、CobaltStrike、Sliverビーコンパターン |
| 疑わしいシスコールスタブ | フックまたはパッチされたシスコールエントリポイント |

#### サーバーヘルスチェック

本番サーバーで定期的なメモリスキャンを実行：

```bash
# cronに追加: 6時間ごとにスキャン
0 */6 * * * root /usr/local/bin/sd scan-memory --json --exclude-user nobody >> /var/log/sd/memory-scan.log 2>&1
```

::: tip パフォーマンスへの影響
メモリスキャンはプロセスメモリを読み込み、I/Oが一時的に増加する場合があります。本番サーバーでは低トラフィック期間にスキャンするか、クリティカルでないプロセスを除外することを検討してください。
:::

### 制限事項

- メモリスキャンはスキャン時点のプロセスメモリのスナップショットを読み込みます。急速に変化するメモリ領域では不完全な結果が得られる場合があります。
- カーネルメモリは`scan-memory`でスキャンされません。カーネルレベルの脅威検出には`sd check-rootkit`を使用してください。
- 高度に難読化または暗号化されたインメモリペイロードはYARAルールを回避する場合があります。パターン分析レイヤーが二次的な検出メカニズムを提供します。

### 次のステップ

- [ルートキット検出](#rootkit) -- カーネルおよびユーザースペースのルートキットを検出
- [ファイル＆ディレクトリスキャン](#file-scan) -- 従来のファイルベースのスキャン
- [YARAルール](/ja/sd/detection/#yara-rules) -- メモリスキャンに使用されるルールエンジンの理解
- [検出エンジン](/ja/sd/detection/) -- すべての検出レイヤーの仕組み

---

## ルートキット検出 {#rootkit}

`sd check-rootkit`コマンドはカーネルレベルとユーザースペースの両方のルートキットを検出するための深いシステム整合性チェックを実行します。ルートキットは標準のシステムツールからその存在を隠すため、最も危険なタイプのマルウェアの一つであり、従来のファイルスキャナーには見えません。

::: warning 要件
- **root権限が必要** -- ルートキット検出はカーネルデータ構造とシステム内部を読み込みます。
- **Linuxのみ** -- この機能は`/proc`、`/sys`、Linuxに固有のカーネルインターフェースに依存します。
:::

### 検出内容

SDは複数のベクターにわたってルートキットの存在をチェックします：

#### カーネルレベルのチェック

| チェック | 説明 |
|-------|-------------|
| 隠しカーネルモジュール | `/proc/modules`からのロードされたモジュールをsysfsエントリと比較して不一致を発見 |
| システムコールテーブルフック | syscallテーブルエントリを既知の正常なカーネルシンボルに対して検証 |
| `/proc`の不一致 | `/proc`から隠されているが他のインターフェースから見えるプロセスを検出 |
| カーネルシンボルの改ざん | 主要なカーネル構造体の変更された関数ポインタを確認 |
| 割り込みデスクリプタテーブル | 予期しない変更のためにIDTエントリを検証 |

#### ユーザースペースのチェック

| チェック | 説明 |
|-------|-------------|
| 隠しプロセス | `readdir(/proc)`の結果をブルートフォースPID列挙とクロスリファレンス |
| LD_PRELOAD注入 | `LD_PRELOAD`または`/etc/ld.so.preload`を通じてロードされた悪意のある共有ライブラリを確認 |
| バイナリの置き換え | 重要なシステムバイナリ（`ls`、`ps`、`netstat`、`ss`、`lsof`）の整合性を検証 |
| 隠しファイル | `getdents`シスコールをインターセプトして隠されたファイルを検出 |
| 疑わしいcronエントリ | 難読化またはエンコードされたコマンドのcrontabをスキャン |
| systemdサービスの改ざん | 不正または変更されたsystemdユニットを確認 |
| SSHバックドア | 不正なSSHキー、変更された`sshd_config`、バックドアされた`sshd`バイナリを探す |
| ネットワークリスナー | `ss`/`netstat`で表示されない隠しネットワークソケットを識別 |

### 基本的な使い方

完全なルートキットチェックを実行：

```bash
sudo sd check-rootkit
```

出力例：

```
SD Rootkit Check
====================
System: Linux 6.12.48 x86_64
Checks: 14 performed

Kernel Checks:
  [PASS] Kernel module list consistency
  [PASS] System call table integrity
  [PASS] /proc filesystem consistency
  [PASS] Kernel symbol verification
  [PASS] Interrupt descriptor table

Userspace Checks:
  [PASS] Hidden process detection
  [WARN] LD_PRELOAD check
    /etc/ld.so.preload exists with entry: /usr/lib/libfakeroot.so
  [PASS] Critical binary integrity
  [PASS] Hidden file detection
  [PASS] Cron entry audit
  [PASS] Systemd service audit
  [PASS] SSH configuration check
  [PASS] Network listener verification
  [PASS] /dev suspicious entries

Summary: 13 passed, 1 warning, 0 critical
```

### コマンドオプション

| オプション | ショート | デフォルト | 説明 |
|--------|-------|---------|-------------|
| `--json` | `-j` | オフ | JSON形式で結果を出力 |
| `--kernel-only` | | オフ | カーネルレベルのチェックのみ実行 |
| `--userspace-only` | | オフ | ユーザースペースのチェックのみ実行 |
| `--baseline` | | なし | 比較のためのベースラインファイルへのパス |
| `--save-baseline` | | なし | 現在の状態をベースラインとして保存 |

### ベースライン比較

継続的な監視のために、既知のクリーンなシステム状態のベースラインを作成し、将来のチェックで比較します：

```bash
# 既知のクリーンなシステムでベースラインを作成
sudo sd check-rootkit --save-baseline /etc/sd/rootkit-baseline.json

# 将来のチェックはベースラインと比較
sudo sd check-rootkit --baseline /etc/sd/rootkit-baseline.json
```

ベースラインはカーネルモジュールリスト、syscallテーブルハッシュ、重要なバイナリのチェックサム、ネットワークリスナーの状態を記録します。逸脱があればアラートが発生します。

### JSON出力

```bash
sudo sd check-rootkit --json
```

```json
{
  "timestamp": "2026-03-21T16:00:00Z",
  "system": {
    "kernel": "6.12.48",
    "arch": "x86_64",
    "hostname": "web-server-01"
  },
  "checks": [
    {
      "name": "kernel_modules",
      "category": "kernel",
      "status": "pass",
      "details": "142 modules, all consistent"
    },
    {
      "name": "ld_preload",
      "category": "userspace",
      "status": "warning",
      "details": "/etc/ld.so.preload contains: /usr/lib/libfakeroot.so",
      "recommendation": "Verify this entry is expected. Remove if unauthorized."
    }
  ],
  "summary": {
    "total": 14,
    "passed": 13,
    "warnings": 1,
    "critical": 0
  }
}
```

### 例: カーネルモジュールルートキットの検出

ルートキットがカーネルモジュールを隠す場合、`sd check-rootkit`は不一致を検出します：

```
Kernel Checks:
  [CRITICAL] Kernel module list consistency
    Module found in /sys/module/ but missing from /proc/modules:
      - syskit (size: 45056, loaded at: 0xffffffffc0a00000)
    This is a strong indicator of a hidden kernel module rootkit.
    Recommendation: Boot from trusted media and investigate.
```

::: warning 重大な調査結果
ルートキットチェッカーからの`CRITICAL`調査結果は深刻なセキュリティインシデントとして扱うべきです。侵害された可能性があるシステムで修復を試みないでください。代わりにマシンを隔離して、信頼できるメディアから調査してください。
:::

### 定期的なチェックのスケジューリング

監視ルーティンにルートキットチェックを追加：

```bash
# cron: 4時間ごとにチェック
0 */4 * * * root /usr/local/bin/sd check-rootkit --json >> /var/log/sd/rootkit-check.log 2>&1
```

### 次のステップ

- [メモリスキャン](#memory-scan) -- 実行中のプロセスのインメモリ脅威を検出
- [ファイル＆ディレクトリスキャン](#file-scan) -- 従来のファイルベースのスキャン
- [USBスキャン](#usb-scan) -- 接続時にリムーバブルメディアをスキャン
- [検出エンジン](/ja/sd/detection/) -- すべての検出レイヤーの概要

---

## USBデバイススキャン {#usb-scan}

`sd scan-usb`コマンドは接続されたリムーバブルUSBストレージデバイスを検出し、その内容のマルウェアをスキャンします。これはUSBドライブがマルウェア配布の一般的なベクターである環境（エアギャップネットワーク、共有ワークステーション、産業制御システムなど）にとって不可欠です。

### 仕組み

呼び出されると、`sd scan-usb`は以下の手順を実行します：

1. **デバイス検出** -- `/sys/block/`を通じてブロックデバイスを列挙し、リムーバブルデバイス（USBマスストレージ）を識別します。
2. **マウント検出** -- デバイスがすでにマウントされているかを確認します。されていない場合は、スキャンのために一時ディレクトリに読み取り専用モードでオプションとしてマウントできます。
3. **完全スキャン** -- デバイス上のすべてのファイルに対して完全な検出パイプライン（ハッシュマッチング、YARAルール、ヒューリスティック分析）を実行します。
4. **レポート** -- ファイルごとの判定を含むスキャンレポートを生成します。

::: tip 自動マウント
デフォルトでは、`sd scan-usb`はすでにマウントされているデバイスをスキャンします。マウントされていないUSBデバイスをスキャンのために自動的に読み取り専用モードでマウントするには`--auto-mount`を使用してください。
:::

### 基本的な使い方

接続されているすべてのUSBストレージデバイスをスキャン：

```bash
sd scan-usb
```

出力例：

```
SD USB Scan
===============
Detected USB devices:
  /dev/sdb1 → /media/user/USB_DRIVE (vfat, 16 GB)

Scanning /media/user/USB_DRIVE...
Scanned: 847 files (2.1 GB)
Threats: 1

  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe
    Layer:   YARA rule
    Rule:    win_worm_usb_spreader
    Details: USB worm with autorun.inf exploitation

Duration: 4.2s
```

### コマンドオプション

| オプション | ショート | デフォルト | 説明 |
|--------|-------|---------|-------------|
| `--auto-quarantine` | `-q` | オフ | 検出された脅威を自動的に隔離 |
| `--auto-mount` | | オフ | マウントされていないUSBデバイスを読み取り専用モードでマウント |
| `--device` | `-d` | すべて | 特定のデバイスのみスキャン（例：`/dev/sdb1`） |
| `--json` | `-j` | オフ | JSON形式で結果を出力 |
| `--eject-after` | | オフ | スキャン後にデバイスを安全に排出 |
| `--max-size-mb` | | 100 | このサイズより大きいファイルをスキップ |

### 自動隔離

USBデバイスで見つかった脅威を自動的に隔離：

```bash
sd scan-usb --auto-quarantine
```

```
Scanning /media/user/USB_DRIVE...
  [MALICIOUS] /media/user/USB_DRIVE/autorun.exe → Quarantined (QR-20260321-012)
  [MALICIOUS] /media/user/USB_DRIVE/.hidden/payload.bin → Quarantined (QR-20260321-013)

Threats quarantined: 2
Safe to use: Review remaining files before opening.
```

::: warning 重要
`--auto-quarantine`をUSBスキャンで使用すると、悪意のあるファイルはUSBデバイスから削除されるのではなく、ホストマシンのローカル隔離ボールトに移動されます。`--remediate`も使用しない限り、USB上の元のファイルはそのまま残ります。
:::

### 特定のデバイスのスキャン

複数のUSBデバイスが接続されている場合、特定のものをスキャン：

```bash
sd scan-usb --device /dev/sdb1
```

スキャンせずに検出されたUSBデバイスを一覧表示：

```bash
sd scan-usb --list
```

```
Detected USB storage devices:
  1. /dev/sdb1  Kingston DataTraveler  16 GB  vfat  Mounted: /media/user/USB_DRIVE
  2. /dev/sdc1  SanDisk Ultra          64 GB  exfat Not mounted
```

### JSON出力

```bash
sd scan-usb --json
```

```json
{
  "scan_type": "usb",
  "timestamp": "2026-03-21T17:00:00Z",
  "devices": [
    {
      "device": "/dev/sdb1",
      "label": "USB_DRIVE",
      "filesystem": "vfat",
      "size_gb": 16,
      "mount_point": "/media/user/USB_DRIVE",
      "files_scanned": 847,
      "threats": [
        {
          "path": "/media/user/USB_DRIVE/autorun.exe",
          "verdict": "malicious",
          "layer": "yara",
          "rule": "win_worm_usb_spreader"
        }
      ]
    }
  ]
}
```

### 一般的なUSBの脅威

USBデバイスは以下の種類のマルウェアの配布によく使用されます：

| 脅威タイプ | 説明 | 検出レイヤー |
|-------------|-------------|-----------------|
| Autorunワーム | Windowsでの実行に`autorun.inf`を悪用 | YARAルール |
| USBドロッパー | 偽装された実行可能ファイル（例：`document.pdf.exe`） | ヒューリスティック + YARA |
| BadUSBペイロード | HIDエミュレーション攻撃を標的にしたスクリプト | ファイル分析 |
| ランサムウェアキャリア | コピー時に起動する暗号化されたペイロード | ハッシュ + YARA |
| データ漏洩ツール | データを収集して抽出するように設計されたユーティリティ | ヒューリスティック分析 |

### リアルタイム監視との統合

USB監視と`sd monitor`デーモンを組み合わせて、USBデバイスが接続されたときに自動的にスキャンできます：

```bash
sd monitor --watch-usb /home /tmp
```

これはリアルタイムファイルモニターを起動し、USB自動スキャン機能を追加します。新しいUSBデバイスがudevで検出されると、自動的にスキャンされます。

::: tip キオスクモード
公共端末や共有ワークステーションでは、`--watch-usb`と`--auto-quarantine`を組み合わせて、ユーザーの介入なしにUSBデバイスからの脅威を自動的に中和します。
:::

### 次のステップ

- [ファイル＆ディレクトリスキャン](#file-scan) -- `sd scan`の完全リファレンス
- [メモリスキャン](#memory-scan) -- 実行中のプロセスメモリをスキャン
- [ルートキット検出](#rootkit) -- システムレベルの脅威をチェック
- [検出エンジン](/ja/sd/detection/) -- 多層パイプラインの仕組み
