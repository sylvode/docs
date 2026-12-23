---
title: WAF 概览
description: WAF 是基于 Pingora 构建的高性能 Web 应用防火墙。多阶段检测流水线，支持 YAML 规则、OWASP CRS、ModSecurity 导入、CrowdSec 集成、WASM 插件、集群模式及 Vue 3 管理界面。
---
# WAF

**WAF**（`v0.4.2`）是一款基于 [Pingora](https://github.com/cloudflare/pingora)（Cloudflare 的 Rust HTTP 代理库）构建的生产级 Web 应用防火墙代理。它将 16 阶段攻击检测流水线、Rhai 脚本引擎、OWASP CRS 支持、ModSecurity 规则导入、CrowdSec 集成、沙箱化 WASM 插件、多租户隔离和 Vue 3 管理界面整合到单个可部署的二进制文件（`prx-waf`）中。

::: info 平滑升级兼容标识
为保证平滑升级兼容，编译后的二进制文件（`prx-waf`）、工作区 CLI crate（`prx-waf`）、systemd 服务单元（`prx-waf.service`）、Helm chart 名称以及环境变量前缀（`PRXWAF_*`、`PRX_WAF_*`）均保持不变。
:::

WAF 专为 DevOps 工程师、安全团队和平台运维人员设计，为他们提供一款快速、透明且可扩展的 WAF —— 能够代理数百万请求、检测 OWASP Top 10 攻击、自动续签 TLS 证书、通过集群模式水平扩展，并对接外部威胁情报源 —— 而无需依赖专有的云 WAF 服务。

## 为什么选择 WAF？

传统 WAF 产品往往是专有的、昂贵的且难以定制。WAF 采用了截然不同的设计理念：

- **开放可审计。** 每一条检测规则、阈值和评分机制都在源代码中清晰可见。没有隐藏的数据收集，没有供应商锁定。
- **多阶段纵深防御。** 16 个顺序检测阶段确保即使某一阶段漏掉攻击，后续阶段也能捕获。
- **Rust 优先性能。** 基于 Pingora 构建，WAF 在普通硬件上即可实现接近线速的吞吐量，延迟开销极低。
- **可扩展设计。** YAML 规则、Rhai 脚本、WASM 插件和 ModSecurity 规则导入使 WAF 能够轻松适配任何应用架构。

## 核心功能

<div class="vp-features">

- **Pingora 反向代理** —— 支持 HTTP/1.1、HTTP/2 和 HTTP/3（通过 QUIC / Quinn）。加权轮询负载均衡。

- **16 阶段检测流水线** —— IP 黑白名单、CC/DDoS 限速、扫描器检测、Bot 检测、SQLi、XSS、RCE、目录遍历、自定义规则、OWASP CRS、敏感数据检测、防盗链、CrowdSec 集成。

- **YAML 规则引擎** —— 声明式 YAML 规则，支持 11 种操作符、12 种请求字段、1-4 级偏执模式，以及无停机热重载。

- **OWASP CRS 支持** —— 310+ 条从 OWASP ModSecurity Core Rule Set v4 转换的规则，覆盖 SQLi、XSS、RCE、LFI、RFI、扫描器检测等。

- **CrowdSec 集成** —— Bouncer 模式（LAPI 决策缓存）、AppSec 模式（远程 HTTP 检查）和日志推送，实现社区威胁情报共享。

- **集群模式** —— 基于 QUIC 的节点间通信、Raft 风格的领导者选举、规则/配置/事件自动同步和 mTLS 证书管理。

- **Vue 3 管理界面与认证加固** —— 支持 JWT 密码哈希撤销（修改密码后旧令牌立即返回 `401`）、OIDC 登录（`/api/auth/oidc/*`）、TOTP 双因素认证（`/api/account/totp/*`）、按站点 RBAC 权限控制、实时 WebSocket 监控，以及 `Idempotency-Key` 请求体哈希冲突检测（`409 Conflict`）。

- **沙箱化 WASM 插件** —— 在必选平台检查之后于实时请求路径中运行 WebAssembly 插件，支持站点绑定、内存/燃料/Epoch 限制，以及显式的 `fail_open` 或 `fail_closed` 策略。

- **多租户隔离与运维能力** —— 支持租户级数据隔离、按租户清理缓存（`DELETE /api/cache/tenant/{tenant_id}`）、规则包来源查询（`GET /api/rule-packs/sources`）、跨重启与集群节点对账的统一变更操作回执（`GET /api/operations`、`GET /api/operations/{id}`），以及分离的存活探针（`GET /health`）与就绪探针（`GET /ready`）。

- **SSL/TLS 自动化** —— 通过 ACME v2（instant-acme）对接 Let's Encrypt，自动续签证书，支持按 SNI 热替换证书与 HTTP/3 QUIC。

</div>

## 架构

WAF 采用 7 个 Crate 的 Cargo 工作区组织：

| Crate | 职责 |
|-------|------|
| `prx-waf` | 二进制入口：CLI 入口点，服务器引导 |
| `gateway` | Pingora 代理、HTTP/3、SSL 自动化、缓存、隧道 |
| `waf-engine` | 检测流水线、规则引擎、检查器、插件、CrowdSec |
| `waf-storage` | PostgreSQL 层（sqlx）、迁移、模型 |
| `waf-api` | Axum REST API、JWT/TOTP 认证、WebSocket、静态 UI |
| `waf-common` | 共享类型：RequestCtx、WafDecision、HostConfig、配置 |
| `waf-cluster` | 集群共识、QUIC 传输、规则同步、证书管理 |

### 请求处理流程

```mermaid
graph TB
    CLIENT["客户端请求"]

    subgraph Proxy["Pingora 监听器"]
        LISTEN["TCP / TLS / QUIC"]
    end

    subgraph Pipeline["WAF 检测流水线（16 阶段）"]
        P1["阶段 1-4：IP 黑白名单"]
        P5["阶段 5：CC/DDoS 限速"]
        P6["阶段 6：扫描器检测"]
        P7["阶段 7：Bot 检测"]
        P8["阶段 8：SQL 注入"]
        P9["阶段 9：XSS"]
        P10["阶段 10：RCE / 命令注入"]
        P11["阶段 11：目录遍历"]
        P12["阶段 12：自定义规则（Rhai + JSON DSL）"]
        P13["阶段 13：OWASP CRS"]
        P14["阶段 14：敏感数据检测"]
        P15["阶段 15：防盗链"]
        P16["阶段 16：CrowdSec Bouncer + AppSec"]
    end

    UPSTREAM["主机路由 + 上游<br/>加权轮询"]

    CLIENT --> LISTEN
    LISTEN --> P1
    P1 --> P5
    P5 --> P6
    P6 --> P7
    P7 --> P8
    P8 --> P9
    P9 --> P10
    P10 --> P11
    P11 --> P12
    P12 --> P13
    P13 --> P14
    P14 --> P15
    P15 --> P16
    P16 --> UPSTREAM
```

## 快速安装

官方为每个发行版构建多架构（`linux/amd64`、`linux/arm64`）容器镜像并发布至 `ghcr.io/sylvode/waf`：

```bash
git clone https://github.com/sylvode/waf
cd waf
cp .env.example .env
# 在 .env 中设置 JWT_SECRET、MASTER_KEY、POSTGRES_PASSWORD 和 PRXWAF_DB_PASSWORD
docker compose up -d          # 拉取 ghcr.io/sylvode/waf:latest
```

生产环境建议固定版本：

```bash
PRX_WAF_VERSION=v0.4.2 docker compose up -d
```

管理界面：`http://localhost:16827`（Docker Compose 默认将宿主机 `16827` 映射到容器 `9527`；裸机部署默认为 `http://localhost:9527`）。

完整安装方法（包括镜像签名验证、源码编译与 systemd 配置）请参阅[安装指南](/zh/waf/getting-started/installation)。

## 文档目录

| 章节 | 说明 |
|------|------|
| [安装](/zh/waf/getting-started/installation) | 通过 Docker、Cargo 或源码编译安装 WAF |
| [快速开始](/zh/waf/getting-started/installation#quickstart) | 5 分钟内让 WAF 保护你的应用 |
| [规则引擎](/zh/waf/rules/) | YAML 规则引擎工作原理 |
| [YAML 语法](/zh/waf/rules/#yaml-syntax) | 完整的 YAML 规则模式参考 |
| [内置规则](/zh/waf/rules/#builtin-rules) | OWASP CRS、ModSecurity、CVE 补丁 |
| [自定义规则](/zh/waf/rules/#custom-rules) | 编写自定义检测规则 |
| [网关](/zh/waf/gateway/) | Pingora 反向代理概述 |
| [反向代理](/zh/waf/gateway/#reverse-proxy) | 后端路由与负载均衡 |
| [SSL/TLS](/zh/waf/gateway/#ssl-tls) | HTTPS、Let's Encrypt、HTTP/3 |
| [集群模式](/zh/waf/cluster/) | 多节点部署概述 |
| [集群部署](/zh/waf/cluster/#deployment) | 分步集群搭建指南 |
| [管理界面](/zh/waf/admin-ui/) | Vue 3 管理仪表板 |
| [配置](/zh/waf/configuration/) | 配置概述 |
| [配置参考](/zh/waf/configuration/#reference) | 所有 TOML 配置项详细文档 |
| [CLI 参考](/zh/waf/cli/) | 所有 CLI 命令和子命令 |
| [故障排除](/zh/waf/troubleshooting/) | 常见问题与解决方案 |

## 项目信息

- **版本：** `v0.4.2`
- **二进制 / 服务单元：** `prx-waf` / `prx-waf.service`（环境变量前缀 `PRXWAF_*`、`PRX_WAF_*`）
- **容器镜像：** `ghcr.io/sylvode/waf`
- **许可证：** MIT OR Apache-2.0
- **语言：** Rust（2024 edition）
- **仓库：** [github.com/sylvode/waf](https://github.com/sylvode/waf)
- **最低 Rust 版本：** 1.95
- **管理界面：** Vue 3 + Tailwind CSS
- **数据库：** PostgreSQL 16+
