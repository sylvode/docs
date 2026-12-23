# Tensvode — Installation

## Prebuilt Release Archives (Recommended)

Download the `v0.6.5` archive for `aarch64-apple-darwin`, `x86_64-unknown-linux-gnu`, or `aarch64-unknown-linux-gnu` along with `SHA256SUMS.txt` from [GitHub Releases](https://github.com/sylvode/tensvode/releases/tag/v0.6.5):

```bash
VERSION=v0.6.5
TARGET=aarch64-apple-darwin   # or x86_64-unknown-linux-gnu / aarch64-unknown-linux-gnu
BASE="https://github.com/sylvode/tensvode/releases/download/${VERSION}"

curl -fsSLO "${BASE}/tensvode-${VERSION}-${TARGET}.tar.gz"
curl -fsSLO "${BASE}/SHA256SUMS.txt"
shasum -a 256 -c --ignore-missing SHA256SUMS.txt   # Linux: sha256sum -c --ignore-missing SHA256SUMS.txt

tar -xzf "tensvode-${VERSION}-${TARGET}.tar.gz"
install -m 755 "tensvode-${VERSION}-${TARGET}/tv" ~/.local/bin/tv
install -m 755 "tensvode-${VERSION}-${TARGET}/tv-train" ~/.local/bin/tv-train
```

## Scripted Installer

```bash
curl -fsSL https://raw.githubusercontent.com/sylvode/tensvode/v0.6.5/scripts/install.sh -o install.sh
TV_VERSION=v0.6.5 sh install.sh
```

## Build from Source

Requires **Rust `1.100.1`** (no vendor GPU SDK required at build time):

```bash
git clone https://github.com/sylvode/tensvode.git
cd tensvode

# Apple Silicon macOS (CPU + Metal)
cargo build --release --locked -p tensvode-cli-core --no-default-features --features "cpu metal"
cargo build --release --locked -p tensvode-trainer-cli --no-default-features --features "cpu metal"

# Linux with NVIDIA CUDA (Zero-SDK runtime dlopen)
cargo build --release --locked -p tensvode-cli-core --no-default-features --features "cpu cuda"
cargo build --release --locked -p tensvode-trainer-cli --no-default-features --features "cpu cuda"
```

Production GPU serving is hardware-verified on Apple Silicon (`metal`) and NVIDIA (`cuda`). Refer to the [sylvode/tensvode repository](https://github.com/sylvode/tensvode) for additional build options (such as `quic`).
