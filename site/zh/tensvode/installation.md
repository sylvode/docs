# Tensvode — 安装指南

可通过官方 GitHub Release 预编译压缩包、安装脚本或源码编译同时安装 `tv`（推理、服务、量化、基准测试）与 `tv-train`（GPU 后训练与产物校验）。

## 预编译发布包（推荐）

[GitHub Releases（v0.6.5）](https://github.com/sylvode/tensvode/releases/tag/v0.6.5) 提供包含 `tv` 与 `tv-train` 的预编译归档，覆盖以下三个目标平台：

- `aarch64-apple-darwin`（Apple Silicon macOS，CPU + Metal）
- `x86_64-unknown-linux-gnu`（Linux x86\_64，CPU + 零 SDK CUDA）
- `aarch64-unknown-linux-gnu`（Linux ARM64，CPU + 零 SDK CUDA）

下载对应平台的压缩包与 `SHA256SUMS.txt`，校验摘要后再解压安装：

```bash
VERSION=v0.6.5
TARGET=aarch64-apple-darwin   # 或 x86_64-unknown-linux-gnu / aarch64-unknown-linux-gnu
BASE="https://github.com/sylvode/tensvode/releases/download/${VERSION}"

curl -fsSLO "${BASE}/tensvode-${VERSION}-${TARGET}.tar.gz"
curl -fsSLO "${BASE}/SHA256SUMS.txt"

# macOS 校验：
shasum -a 256 -c --ignore-missing SHA256SUMS.txt
# Linux 校验：
# sha256sum -c --ignore-missing SHA256SUMS.txt

tar -xzf "tensvode-${VERSION}-${TARGET}.tar.gz"
install -m 755 "tensvode-${VERSION}-${TARGET}/tv" ~/.local/bin/tv
install -m 755 "tensvode-${VERSION}-${TARGET}/tv-train" ~/.local/bin/tv-train
```

## 脚本安装

`scripts/install.sh` 会校验 `SHA256SUMS.txt` 并以原子方式安装 `tv` 与 `tv-train`；当固定了 `TV_VERSION` 时，校验或下载失败会严格中止，不会静默回退到源码构建：

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/tensvode/v0.6.5/scripts/install.sh -o install.sh
TV_VERSION=v0.6.5 sh install.sh
```

指定自定义安装目录，或显式从源码构建（例如无预编译包的 `x86_64-apple-darwin`）：

```bash
# 指定安装目录
TV_INSTALL_DIR=/usr/local/bin TV_VERSION=v0.6.5 sh install.sh

# 强制从源码编译
TV_FROM_SOURCE=1 TV_VERSION=v0.6.5 sh install.sh
```

## 从源码编译

源码构建需要 **Rust `1.100.1`**（已在 `rust-toolchain.toml` 与 `Cargo.toml` 中锁定），编译期无需安装 CUDA Toolkit 等厂商 GPU SDK。

```bash
git clone https://github.com/sylvode/tensvode.git
cd tensvode

# Apple Silicon macOS（CPU + Metal；如需 QUIC/WebTransport 实时服务可追加 `quic`）
cargo build --release --locked -p tensvode-cli-core --no-default-features --features "cpu metal"
cargo build --release --locked -p tensvode-trainer-cli --no-default-features --features "cpu metal"

# Linux + NVIDIA CUDA（零 SDK，运行时动态加载 libcuda/libnvrtc）
cargo build --release --locked -p tensvode-cli-core --no-default-features --features "cpu cuda"
cargo build --release --locked -p tensvode-trainer-cli --no-default-features --features "cpu cuda"

# Linux 纯 CPU
cargo build --release --locked -p tensvode-cli-core --no-default-features --features "cpu"
```

如需在 `tv serve` 中启用 UDP QUIC 与 WebTransport 实时服务，请在构建 `tensvode-cli-core` 时追加 `quic` 特性（例如 `--features "cpu metal quic"` 或 `--features "cpu cuda quic"`）。编译产物位于 `target/release/tv` 与 `target/release/tv-train`。

> **说明**：生产级 GPU 服务仅在 Apple Silicon（`metal`）与 NVIDIA（`cuda`）上完成了硬件验证。`backend-vulkan`、`backend-rocm`、`cann-core` 与 `backend-intel` 目前为编译/契约骨架，尚未用于生产 GPU 服务。

## 验证安装

```bash
tv --version
tv-train --version
tv inspect
```

`tv inspect` 会探测当前主机的 CPU SIMD、Apple Silicon Metal 统一内存以及 NVIDIA CUDA 运行时能力。
