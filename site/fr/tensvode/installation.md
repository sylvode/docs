# Tensvode — Installation

## Quick Install

```bash
curl -fsSL https://sylvode.org/install.sh | sh
```

## Build from Source

```bash
git clone https://github.com/sylvode/tensvode.git
cd tensvode
cargo build --release
```

Refer to the [sylvode/tensvode repository](https://github.com/sylvode/tensvode) for platform-specific GPU backend build flags (CUDA, Metal, Vulkan).
