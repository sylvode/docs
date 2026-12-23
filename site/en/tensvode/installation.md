# Tensvode — Installation

Install both `tv` (inference, serving, quantization, benchmarks) and `tv-train` (GPU post-training and artifact verification) from verified GitHub Release archives, the release install script, or source.

## Prebuilt Release Archives (Recommended)

Official `v0.6.5` release tarballs containing `tv` and `tv-train` are published on [GitHub Releases](https://github.com/sylvode/tensvode/releases/tag/v0.6.5) for three targets:

- `aarch64-apple-darwin` (Apple Silicon macOS, CPU + Metal)
- `x86_64-unknown-linux-gnu` (Linux x86\_64, CPU + Zero-SDK CUDA)
- `aarch64-unknown-linux-gnu` (Linux ARM64, CPU + Zero-SDK CUDA)

Download the archive and `SHA256SUMS.txt`, verify the checksum, and install the binaries:

```bash
VERSION=v0.6.5
TARGET=aarch64-apple-darwin   # or x86_64-unknown-linux-gnu / aarch64-unknown-linux-gnu
BASE="https://github.com/sylvode/tensvode/releases/download/${VERSION}"

curl -fsSLO "${BASE}/tensvode-${VERSION}-${TARGET}.tar.gz"
curl -fsSLO "${BASE}/SHA256SUMS.txt"

# macOS:
shasum -a 256 -c --ignore-missing SHA256SUMS.txt
# Linux:
# sha256sum -c --ignore-missing SHA256SUMS.txt

tar -xzf "tensvode-${VERSION}-${TARGET}.tar.gz"
install -m 755 "tensvode-${VERSION}-${TARGET}/tv" ~/.local/bin/tv
install -m 755 "tensvode-${VERSION}-${TARGET}/tv-train" ~/.local/bin/tv-train
```

## Scripted Installer

`scripts/install.sh` verifies `SHA256SUMS.txt`, atomically installs both `tv` and `tv-train`, and fails closed without falling back to a source build when `TV_VERSION` is pinned:

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/tensvode/v0.6.5/scripts/install.sh -o install.sh
TV_VERSION=v0.6.5 sh install.sh
```

Custom installation directory or explicit source build (required for targets without prebuilt archives, such as `x86_64-apple-darwin`):

```bash
# Custom target directory
TV_INSTALL_DIR=/usr/local/bin TV_VERSION=v0.6.5 sh install.sh

# Force compiling from source
TV_FROM_SOURCE=1 TV_VERSION=v0.6.5 sh install.sh
```

## Build from Source

Building from source requires **Rust `1.100.1`** (pinned in `rust-toolchain.toml` and `Cargo.toml`). No vendor GPU SDK (CUDA toolkit or Xcode Metal SDK) is required at build time.

```bash
git clone https://github.com/sylvode/tensvode.git
cd tensvode

# Apple Silicon macOS (CPU + Metal; add `quic` for QUIC/WebTransport real-time serving)
cargo build --release --locked -p tensvode-cli-core --no-default-features --features "cpu metal"
cargo build --release --locked -p tensvode-trainer-cli --no-default-features --features "cpu metal"

# Linux with NVIDIA CUDA (Zero-SDK runtime dlopen of libcuda/libnvrtc)
cargo build --release --locked -p tensvode-cli-core --no-default-features --features "cpu cuda"
cargo build --release --locked -p tensvode-trainer-cli --no-default-features --features "cpu cuda"

# Linux CPU-only
cargo build --release --locked -p tensvode-cli-core --no-default-features --features "cpu"
```

To enable UDP QUIC and WebTransport real-time serving in `tv serve`, include `quic` in the `tensvode-cli-core` feature list (for example, `--features "cpu metal quic"` or `--features "cpu cuda quic"`). Compiled binaries are written to `target/release/tv` and `target/release/tv-train`.

> **Note**: Production GPU serving is hardware-verified on Apple Silicon (`metal`) and NVIDIA (`cuda`). Optional crates such as `backend-vulkan`, `backend-rocm`, `cann-core`, and `backend-intel` are compile/contract skeletons and are not production GPU serving backends.

## Verify Installation

```bash
tv --version
tv-train --version
tv inspect
```

`tv inspect` probes CPU SIMD, Apple Silicon Metal unified memory, and NVIDIA CUDA runtime availability.
