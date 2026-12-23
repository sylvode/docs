---
title: CLI 命令参考
description: prx-waf v0.4.2 所有 CLI 命令与子命令的完整参考，涵盖零停机升级、声明式配置、灾备备份与恢复、集群、GeoIP、社区情报、规则、CrowdSec 与 Bot 管理。
---
# CLI 命令参考

`prx-waf` 二进制文件（`v0.4.2`）提供服务生命周期、零停机套接字交接、规则与签名规则包管理、GeoIP、社区威胁情报、集群管理、声明式配置、灾备恢复、受控升级和能力清单诊断命令。

::: info 二进制与环境变量兼容说明
为保持原地升级兼容，二进制文件名（`prx-waf`）、systemd 服务单元（`prx-waf.service`）及环境变量前缀（`PRXWAF_*`、`PRX_WAF_*`）均保持不变。
:::

## 全局选项

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `-c, --config <FILE>` | `configs/default.toml` | TOML 配置文件路径 |
| `-V, --version` | -- | 输出工作区版本与构建提交哈希 |
| `-h, --help` | -- | 显示命令行帮助 |

```bash
prx-waf -c /etc/waf/config.toml <COMMAND>
```

## 服务与生命周期命令

| 命令 | 说明 |
|------|------|
| `prx-waf run` | 启动反向代理 + 管理 API（持续运行） |
| `prx-waf run --upgrade` | 从已运行的 `prx-waf` 接管监听套接字以实现零停机切换（就绪后向旧进程发送 `SIGQUIT`） |
| `prx-waf migrate` | 仅运行数据库迁移 |
| `prx-waf migrate-check-tenants` | 在启用多租户模式前后校验各数据库表的租户归属就绪状态 |
| `prx-waf seed-admin` | 创建默认管理员用户（用户名 `admin`，密码取 `$ADMIN_PASSWORD` 或一次性打印 24 位随机密码） |
| `prx-waf connector --url <WS> --upstream <URL> [--token <TOK>]` | 运行反向隧道源站连接器，连接 WAF `/ws/tunnel` 端点 |
| `prx-waf info [--format text\|json]` | 输出版本、提交哈希、CRS 规则统计、Lane 2 模式及五态能力清单 |
| `prx-waf --version` | 输出版本与构建提交（`v0.4.2`） |

```bash
# 启动服务
prx-waf -c configs/default.toml run

# 零停机二进制或配置升级切换
prx-waf -c configs/default.toml run --upgrade
# 待新进程监听交接套接字后，向旧进程发送信号：kill -QUIT <OLD_PID>

# 首次启动前运行迁移
prx-waf -c configs/default.toml migrate

# 检查多租户迁移就绪状态
prx-waf -c configs/default.toml migrate-check-tenants

# 创建管理员用户
prx-waf -c configs/default.toml seed-admin

# 查看版本与能力清单
prx-waf --version
prx-waf -c configs/default.toml info --format json
```

::: tip
首次设置时，先运行 `migrate` 和 `seed-admin`，再运行 `run`。后续启动只需 `run` —— 迁移会自动检查。
:::

## 规则管理

管理检测规则的命令。所有规则命令操作配置的规则目录。

| 命令 | 说明 |
|------|------|
| `prx-waf rules list` | 列出所有已加载规则 |
| `prx-waf rules list --category <CAT>` | 按类别过滤规则 |
| `prx-waf rules list --source <SRC>` | 按来源过滤规则 |
| `prx-waf rules info <RULE-ID>` | 显示规则详细信息 |
| `prx-waf rules enable <RULE-ID>` | 启用已禁用的规则 |
| `prx-waf rules disable <RULE-ID>` | 禁用规则 |
| `prx-waf rules reload` | 从磁盘热重载所有规则 |
| `prx-waf rules validate <PATH>` | 验证规则文件的正确性 |
| `prx-waf rules import <PATH\|URL>` | 验证并暂存签名规则包（打印差异；需执行 `rules approve` 后生效） |
| `prx-waf rules packs` | 查看当前生效规则包、灰度规则包、已安装列表与历史记录 |
| `prx-waf rules approve <DIGEST>` | 无需重启，立即启用已安装的签名规则包 |
| `prx-waf rules canary <DIGEST> [--percent N] [--site CODE]` | 按请求比例或指定站点灰度运行已安装规则包 |
| `prx-waf rules promote` / `abort` / `rollback` | 灰度转正、中止灰度或回滚至上一个已批准规则包 |
| `prx-waf rules export [--format yaml\|json] [--host CODE]` | 导出当前生效规则集 |
| `prx-waf rules update [SOURCE]` | 从已批准的远程来源拉取最新签名规则包 |
| `prx-waf rules search <QUERY>` | 按 ID、名称、分类或来源文件搜索规则 |
| `prx-waf rules stats` | 显示规则统计 |

### 示例

```bash
# 列出所有 SQL 注入规则
prx-waf rules list --category sqli

# 列出 OWASP CRS 规则
prx-waf rules list --source owasp

# 显示特定规则的详情
prx-waf rules info CRS-942100

# 禁用产生误报的规则
prx-waf rules disable CRS-942100

# 编辑规则后热重载
prx-waf rules reload

# 部署前验证自定义规则
prx-waf rules validate rules/custom/myapp.yaml

# 从 URL 导入规则
prx-waf rules import https://example.com/rules/custom.yaml

# 导出所有规则为 YAML
prx-waf rules export --format yaml > all-rules.yaml

# 查看统计
prx-waf rules stats
```

## 规则源管理

管理远程规则源的命令。

| 命令 | 说明 |
|------|------|
| `prx-waf sources list` | 列出已配置的规则源 |
| `prx-waf sources add <NAME> <URL>` | 添加远程规则源 |
| `prx-waf sources remove <NAME>` | 移除规则源 |
| `prx-waf sources update [NAME]` | 从特定源（或所有源）获取最新规则 |
| `prx-waf sources sync` | 同步所有远程源 |

### 示例

```bash
# 列出所有源
prx-waf sources list

# 添加自定义源
prx-waf sources add my-rules https://example.com/rules/latest.yaml

# 同步所有源
prx-waf sources sync

# 更新特定源
prx-waf sources update owasp-crs
```

## CrowdSec 集成

管理 CrowdSec 威胁情报集成的命令。

| 命令 | 说明 |
|------|------|
| `prx-waf crowdsec status` | 显示 CrowdSec 集成状态 |
| `prx-waf crowdsec decisions` | 列出来自 LAPI 的活跃决策 |
| `prx-waf crowdsec test` | 测试 LAPI 连接 |
| `prx-waf crowdsec setup` | 交互式 CrowdSec 设置向导 |

### 示例

```bash
# 检查集成状态
prx-waf crowdsec status

# 列出活跃的拦截/验证码决策
prx-waf crowdsec decisions

# 测试到 CrowdSec LAPI 的连接
prx-waf crowdsec test

# 运行设置向导
prx-waf crowdsec setup
```

## Bot 检测

管理 Bot 检测规则的命令。

| 命令 | 说明 |
|------|------|
| `prx-waf bot list` | 列出已知的 Bot 签名 |
| `prx-waf bot add <PATTERN> [--action ACTION]` | 添加 Bot 检测模式 |
| `prx-waf bot remove <PATTERN>` | 移除 Bot 检测模式 |
| `prx-waf bot test <USER-AGENT>` | 测试 User-Agent 是否匹配 Bot 规则 |

### 示例

```bash
# 列出所有 Bot 签名
prx-waf bot list

# 添加新的 Bot 模式
prx-waf bot add "(?i)my-bad-bot" --action block

# 以仅记录模式添加 Bot 模式
prx-waf bot add "(?i)suspicious-crawler" --action log

# 测试 User-Agent 字符串
prx-waf bot test "Mozilla/5.0 (compatible; Googlebot/2.1)"

# 移除 Bot 模式
prx-waf bot remove "(?i)my-bad-bot"
```

## GeoIP 数据库管理

管理用于地理访问控制和事件归属标注的本地 GeoIP `.xdb` 数据库。

| 命令 | 说明 |
|------|------|
| `prx-waf geoip download` | 从上游下载 GeoIP `.xdb` 文件（首次初始化或强制刷新） |
| `prx-waf geoip update` | 检查更新并在有新版本时下载 `.xdb` 文件 |
| `prx-waf geoip status` | 显示当前 `.xdb` 文件路径、大小和修改时间 |

```bash
prx-waf geoip download
prx-waf geoip update
prx-waf geoip status
```

## 社区威胁情报

管理可选的社区威胁情报共享。

| 命令 | 说明 |
|------|------|
| `prx-waf community status` | 查看社区威胁情报集成状态 |
| `prx-waf community enroll` | 将当前节点注册到社区情报服务 |
| `prx-waf community test` | 测试与社区情报服务的连通性 |

```bash
prx-waf community status
prx-waf community enroll
prx-waf community test
```

## 集群管理

检查集群配置、离线签发 mTLS 证书以及管理集群节点。写操作通过 Main 节点的管理 API 执行（需提供 `PRX_WAF_ADMIN_TOKEN`）。

| 命令 | 说明 |
|------|------|
| `prx-waf cluster status [--token <JWT>]` | 显示集群配置及实时策略同步视图（`GET /api/cluster/policy`） |
| `prx-waf cluster nodes` | 列出集群节点及角色 |
| `prx-waf cluster token generate [--ttl 24h]` | 生成集群加入令牌 |
| `prx-waf cluster promote <NODE-ID>` | 将节点提升为 Main |
| `prx-waf cluster demote <NODE-ID>` | 将节点降级为 Worker |
| `prx-waf cluster remove <NODE-ID>` | 从集群移除节点 |
| `prx-waf cluster cert-init [--nodes ...] [--output-dir /certs]` | 离线生成集群 CA 与各节点 mTLS 证书 |

```bash
prx-waf cluster status
prx-waf cluster nodes
prx-waf cluster token generate --ttl 24h
prx-waf cluster cert-init --nodes node-a,node-b,node-c --output-dir ./certs
```

## 声明式配置（`apply`、`diff`、`export`）

通过管理 API（`PRX_WAF_ADMIN_TOKEN`）以三方声明式 YAML/JSON 文件管理站点、后端、限流、API 策略、自定义规则、规则覆写与语义策略。

| 命令 | 说明 |
|------|------|
| `prx-waf apply -f <FILE\|DIR> [--prune] [--dry-run] [--rewrite-secrets]` | 幂等应用声明式配置文件 |
| `prx-waf diff -f <FILE\|DIR> [--format text\|json] [--prune] [--exit-code]` | 对比线上状态与声明文件差异（`--exit-code` 在存在漂移时退出码为 `2`） |
| `prx-waf export [--format yaml\|json]` | 将当前线上配置导出为声明式文档（敏感字段自动脱敏） |

```bash
# 导出当前线上配置
prx-waf export --format yaml > waf-config.yaml

# 在 CI 中检测配置漂移（存在差异时返回退出码 2）
prx-waf diff -f waf-config.yaml --exit-code

# 先预览再幂等应用变更
prx-waf apply -f waf-config.yaml --dry-run
prx-waf apply -f waf-config.yaml
```

## 灾备恢复、擦除账本与受控升级

创建带 SHA-256 清单的一致性备份快照，结合单调递增擦除账本进行安全恢复，以及执行带预检与回滚的受控升级。

| 命令 | 说明 |
|------|------|
| `prx-waf backup -o <DIR> [--include-events] [--skip-files] [--config-only\|--events-only]` | 创建一致性备份快照（数据库、规则包存储、集群证书与 SHA-256 清单） |
| `prx-waf restore -i <DIR> [--replace] [--allow-migrate] [--allow-other-master-key] [--skip-files] [--dry-run] [--config-only\|--events-only] [--erasure-ledger <FILE>] [--require-erasure-watermark]` | 校验摘要并在单事务内恢复备份（需先停止 WAF 节点） |
| `prx-waf erasure-export [-o <FILE>]` | 导出单调擦除账本与水位 JSON，供恢复时通过 `--erasure-ledger` 重放 |
| `prx-waf upgrade preflight` | 预检待执行迁移、规范路由冲突及租户归属就绪状态 |
| `prx-waf upgrade run --backup-dir <DIR> [--allow-route-conflicts]` | 自动执行升级前备份、应用迁移并记录本次升级运行 |
| `prx-waf upgrade rollback --run-id <UUID>` | 使用已保存的升级前备份回滚指定升级运行 |

```bash
# 创建备份并导出擦除账本
prx-waf -c configs/default.toml backup -o /var/backups/waf-2026-12-23 --include-events
prx-waf -c configs/default.toml erasure-export -o /var/backups/erasure-ledger.json

# 结合擦除账本执行恢复演练
prx-waf -c configs/default.toml restore -i /var/backups/waf-2026-12-23 \
  --erasure-ledger /var/backups/erasure-ledger.json \
  --require-erasure-watermark \
  --dry-run

# 受控升级工作流
prx-waf -c configs/default.toml upgrade preflight
prx-waf -c configs/default.toml upgrade run --backup-dir /var/backups/pre-upgrade
```

## 版本与能力清单

使用 `prx-waf --version` 查看版本号与构建提交，使用 `prx-waf info` 查看当前配置对应的五态能力清单（OWASP CRS 规则统计、Lane 2 语义规则模式、协议支持及特性可用状态）：

```bash
prx-waf --version
prx-waf -c configs/default.toml info
prx-waf -c configs/default.toml info --format json
```

## 常用流程

### 首次设置

```bash
# 1. 运行迁移
prx-waf -c configs/default.toml migrate

# 2. 创建管理员用户
prx-waf -c configs/default.toml seed-admin

# 3. 启动服务
prx-waf -c configs/default.toml run
```

### 规则维护流程

```bash
# 1. 检查上游规则更新
prx-waf rules update

# 2. 更新后验证
prx-waf rules validate rules/

# 3. 查看变更
prx-waf rules stats

# 4. 热重载
prx-waf rules reload
```

## 下一步

- [快速开始](/zh/waf/getting-started/installation#quickstart) —— 开始使用 WAF
- [规则引擎](/zh/waf/rules/) —— 了解检测流水线
- [配置参考](/zh/waf/configuration/#reference) —— 所有配置项
