---
title: 规则引擎概述
description: WAF 规则引擎的工作原理。基于 YAML 的声明式规则、多种规则来源、偏执级别、热重载和 16 阶段检测流水线。
---
# 规则引擎

WAF 使用声明式的 YAML 规则引擎来检测和拦截 Web 攻击。规则描述了要检查什么、如何匹配以及采取什么动作。引擎在 16 个顺序检测阶段中对每个传入请求逐一评估所有启用的规则。

## 规则工作原理

每条规则由四个核心组件构成：

1. **字段（Field）** —— 检查请求的哪个部分（路径、查询参数、请求体、请求头等）
2. **操作符（Operator）** —— 如何进行匹配（正则、包含、SQL 注入检测等）
3. **值（Value）** —— 要匹配的模式或阈值
4. **动作（Action）** —— 匹配时采取的操作（拦截、记录、放行）

```yaml
- id: "CUSTOM-001"
  name: "Block admin path from external IPs"
  category: "access-control"
  severity: "high"
  field: "path"
  operator: "regex"
  value: "(?i)^/admin"
  action: "block"
```

## 规则来源

WAF 内置 398 条规则，分为四个类别：

| 来源 | 文件数 | 规则数 | 说明 |
|------|--------|--------|------|
| OWASP CRS | 21 | 310 | OWASP ModSecurity Core Rule Set v4（转换为 YAML） |
| ModSecurity | 4 | 46 | 社区规则：IP 信誉、DoS、数据泄露 |
| CVE 补丁 | 7 | 39 | 针对 Log4Shell、Spring4Shell、MOVEit 等的虚拟补丁 |
| 自定义 | 1 | 3 | 应用特定规则的示例模板 |

此外，WAF 还包含 10+ 个编译到二进制中的内置检测器：

- SQL 注入（libinjection + 正则）
- 跨站脚本（libinjection + 正则）
- 远程代码执行 / 命令注入
- 本地/远程文件包含
- 服务端请求伪造（SSRF）
- 路径/目录遍历
- 扫描器检测（Nmap、Nikto 等）
- Bot 检测（恶意爬虫、AI 爬虫、无头浏览器）
- 协议违规检测
- 敏感词检测（Aho-Corasick 多模式匹配）

## 规则格式

WAF 支持三种规则文件格式：

| 格式 | 扩展名 | 说明 |
|------|--------|------|
| YAML | `.yaml`、`.yml` | WAF 原生格式（推荐） |
| ModSecurity | `.conf` | SecRule 指令（基础子集：ARGS、REQUEST_HEADERS、REQUEST_URI、REQUEST_BODY） |
| JSON | `.json` | 规则对象的 JSON 数组 |

完整模式参考请查看 [YAML 语法](#yaml-syntax)。

## 偏执级别

每条规则声明一个偏执级别（1-4），控制匹配的激进程度。级别越高，捕获的攻击越多，但误报风险也越高。

| 级别 | 名称 | 说明 | 误报风险 |
|------|------|------|----------|
| 1 | 默认 | 高置信度规则，生产环境安全 | 极低 |
| 2 | 推荐 | 更广覆盖范围，轻微误报风险 | 低 |
| 3 | 激进 | 广泛启发式检测，需要调优 | 中等 |
| 4 | 最大 | 所有规则，包括推测性模式 | 高 |

::: tip
生产环境从偏执级别 1 开始。监控日志，调优排除项，然后逐步启用更高级别。
:::

## 热重载

WAF 监控 `rules/` 目录的文件变化，当文件被创建、修改或删除时自动重载规则。变更在配置的防抖窗口内生效（默认：500ms）。

也可以手动触发重载：

```bash
# 通过 CLI
prx-waf rules reload

# 通过 SIGHUP（仅 Unix）
kill -HUP $(pgrep waf)
```

规则重载是原子性的 —— 旧规则集继续处理流量，直到新规则集完全编译就绪。

## 目录结构

```
rules/
├── owasp-crs/          # OWASP CRS v4（21 个文件，310 条规则）
│   ├── sqli.yaml       # SQL 注入（CRS 942xxx）
│   ├── xss.yaml        # 跨站脚本（CRS 941xxx）
│   ├── rce.yaml        # 远程代码执行（CRS 932xxx）
│   └── ...
├── modsecurity/        # ModSecurity 社区规则
├── cve-patches/        # CVE 虚拟补丁（Log4Shell、Spring4Shell 等）
├── custom/             # 你的应用特定规则
└── tools/              # 规则验证和同步工具
```

## 下一步

- [YAML 语法](#yaml-syntax) —— 完整规则模式参考
- [内置规则](#builtin-rules) —— OWASP CRS 和 CVE 补丁的详细覆盖范围
- [自定义规则](#custom-rules) —— 编写自定义检测规则

---

## YAML 规则语法 {#yaml-syntax}

本页面文档化了 WAF 使用的完整 YAML 规则模式。每个规则文件都遵循此结构。

### 文件结构

每个 YAML 规则文件包含顶级元数据部分和规则列表：

```yaml
version: "1.0"                     # 模式版本（必填）
description: "简短描述"             # 人类可读的标签（必填）
source: "OWASP CRS v4.25.0"       # 规则来源（可选）
license: "Apache-2.0"             # SPDX 许可证标识（可选）

rules:
  - <rule>
  - <rule>
```

### 规则模式

`rules` 列表中的每条规则包含以下字段：

```yaml
- id: "CRS-942100"              # 唯一字符串 ID（必填）
  name: "SQL injection attack"  # 简短描述（必填）
  category: "sqli"              # 类别标签（必填）
  severity: "critical"          # 严重级别（必填）
  paranoia: 1                   # 偏执级别 1-4（可选，默认：1）
  field: "all"                  # 要检查的请求字段（必填）
  operator: "regex"             # 匹配操作符（必填）
  value: "(?i)select.+from"     # 模式或阈值（必填）
  action: "block"               # 匹配时的动作（必填）
  tags:                         # 字符串标签（可选）
    - "owasp-crs"
    - "sqli"
  crs_id: 942100                # 原始 CRS 数字 ID（可选）
  reference: "https://..."      # CVE 或文档链接（可选）
```

#### 必填字段

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `string` | 所有规则文件中的唯一标识。格式：`<PREFIX>-<CATEGORY>-<NNN>` |
| `name` | `string` | 简短的人类可读描述（最长约 120 个字符） |
| `category` | `string` | 用于过滤和报告的类别标签 |
| `severity` | `string` | 可选值：`critical`、`high`、`medium`、`low`、`info`、`notice`、`warning`、`error`、`unknown` |
| `field` | `string` | 要检查请求的哪个部分（见字段参考） |
| `operator` | `string` | 如何匹配值（见操作符参考） |
| `value` | `string` | 模式、阈值或词表文件名 |
| `action` | `string` | 规则匹配时执行的动作（见动作参考） |

#### 可选字段

| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `paranoia` | `integer` | `1` | 偏执级别 1-4 |
| `tags` | `string[]` | `[]` | 用于过滤和仪表板显示的标签 |
| `crs_id` | `integer` | -- | 原始 OWASP CRS 数字 ID |
| `reference` | `string` | -- | CVE、OWASP 文章或说明文档的 URL |

### 字段参考

`field` 值决定检查 HTTP 请求的哪个部分：

| 字段 | 检查内容 |
|------|----------|
| `path` | 请求 URI 路径（不含查询字符串） |
| `query` | 查询字符串（所有参数，已解码） |
| `body` | 请求体（已解码） |
| `headers` | 所有请求头（名称: 值对） |
| `user_agent` | 仅 User-Agent 请求头 |
| `cookies` | 请求 Cookie |
| `method` | HTTP 方法（GET、POST、PUT 等） |
| `content_type` | Content-Type 请求头 |
| `content_length` | Content-Length 值（用于数值比较） |
| `path_length` | URI 路径长度（用于数值比较） |
| `query_arg_count` | 查询参数数量（用于数值比较） |
| `all` | 以上所有字段的组合 |

### 操作符参考

`operator` 值决定如何将 `value` 与被检查字段进行匹配：

| 操作符 | 说明 | 值格式 |
|--------|------|--------|
| `regex` | PCRE 兼容正则表达式 | 正则模式 |
| `contains` | 字段包含字面量字符串 | 字面量字符串 |
| `equals` | 字段值完全匹配（区分大小写） | 字面量字符串 |
| `not_in` | 字段值不在列表中 | 逗号分隔列表 |
| `gt` | 字段值（数值）大于 | 数字字符串 |
| `lt` | 字段值（数值）小于 | 数字字符串 |
| `ge` | 字段值（数值）大于或等于 | 数字字符串 |
| `le` | 字段值（数值）小于或等于 | 数字字符串 |
| `detect_sqli` | 通过 libinjection 检测 SQL 注入 | `"true"` 或 `""` |
| `detect_xss` | 通过 libinjection 检测 XSS | `"true"` 或 `""` |
| `pm_from_file` | 从词表文件进行短语匹配 | `owasp-crs/data/` 中的文件名 |
| `pm` | 内联列表短语匹配 | 逗号分隔的短语 |

### 动作参考

`action` 值决定规则匹配后的行为：

| 动作 | 说明 |
|------|------|
| `block` | 以 403 Forbidden 响应拒绝请求 |
| `log` | 允许请求但记录匹配结果（监控模式） |
| `allow` | 明确放行请求（覆盖其他规则） |
| `deny` | `block` 的别名 |
| `redirect` | 重定向请求（引擎特定配置） |
| `drop` | 静默丢弃连接 |

::: tip
新规则建议先使用 `action: log` 监控误报情况，再切换为 `action: block`。
:::

### ID 命名空间约定

规则 ID 应遵循已建立的前缀约定：

| 目录 | ID 前缀 | 示例 |
|------|---------|------|
| `owasp-crs/` | `CRS-<number>` | `CRS-942100` |
| `modsecurity/` | `MODSEC-<CATEGORY>-<NNN>` | `MODSEC-IP-001` |
| `cve-patches/` | `CVE-<YEAR>-<SHORT>-<NNN>` | `CVE-2021-LOG4J-001` |
| `custom/` | `CUSTOM-<CATEGORY>-<NNN>` | `CUSTOM-API-001` |

### 完整示例

```yaml
version: "1.0"
description: "应用特定的访问控制规则"
source: "custom"
license: "Apache-2.0"

rules:
  - id: "CUSTOM-API-001"
    name: "Block access to internal admin API"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/internal/"
    action: "block"
    tags: ["custom", "access-control"]

  - id: "CUSTOM-BOT-001"
    name: "Log suspicious automated tool user-agents"
    category: "scanner"
    severity: "medium"
    paranoia: 2
    field: "user_agent"
    operator: "regex"
    value: "(?i)(masscan|zgrab|python-requests/|go-http-client)"
    action: "log"
    tags: ["custom", "bot", "scanner"]

  - id: "CUSTOM-RATE-001"
    name: "Block requests with excessive query parameters"
    category: "dos"
    severity: "medium"
    paranoia: 1
    field: "query_arg_count"
    operator: "gt"
    value: "50"
    action: "block"
    tags: ["custom", "dos"]
```

### 规则验证

部署前请验证规则文件：

```bash
# 验证所有规则
python rules/tools/validate.py rules/

# 验证特定文件
python rules/tools/validate.py rules/custom/myapp.yaml
```

验证器检查以下内容：
- 必填字段是否存在
- 所有文件中是否有重复的规则 ID
- 严重级别和动作值是否有效
- 偏执级别是否在 1-4 范围内
- 正则表达式是否能正确编译
- 数值操作符是否用于了字符串值

### 下一步

- [内置规则](#builtin-rules) —— 浏览 OWASP CRS 和 CVE 补丁规则
- [自定义规则](#custom-rules) —— 分步编写自定义规则
- [规则引擎概述](/zh/waf/rules/) —— 检测流水线如何处理规则

---

## 内置规则 {#builtin-rules}

WAF 内置 398 条预构建规则，分为三个类别，另有 10+ 个编译到二进制中的检测器。它们共同提供了对 OWASP Top 10 和已知 CVE 漏洞利用的全面覆盖。

### OWASP Core Rule Set（310 条规则）

OWASP CRS 规则从 [OWASP ModSecurity Core Rule Set v4](https://github.com/coreruleset/coreruleset) 转换为 WAF 的原生 YAML 格式，覆盖最常见的 Web 攻击向量：

| 文件 | CRS ID | 规则数 | 类别 |
|------|--------|--------|------|
| `sqli.yaml` | 942xxx | ~87 | SQL 注入 |
| `xss.yaml` | 941xxx | ~41 | 跨站脚本 |
| `rce.yaml` | 932xxx | ~30 | 远程代码执行 |
| `lfi.yaml` | 930xxx | ~20 | 本地文件包含 |
| `rfi.yaml` | 931xxx | ~12 | 远程文件包含 |
| `php-injection.yaml` | 933xxx | ~18 | PHP 注入 |
| `java-injection.yaml` | 944xxx | ~15 | Java / 表达式语言注入 |
| `generic-attack.yaml` | 934xxx | ~12 | Node.js、SSI、HTTP 拆分 |
| `scanner-detection.yaml` | 913xxx | ~10 | 安全扫描器 UA 检测 |
| `protocol-enforcement.yaml` | 920xxx | ~15 | HTTP 协议合规性 |
| `protocol-attack.yaml` | 921xxx | ~10 | 请求走私、CRLF 注入 |
| `multipart-attack.yaml` | 922xxx | ~8 | Multipart 绕过 |
| `method-enforcement.yaml` | 911xxx | ~5 | HTTP 方法白名单 |
| `session-fixation.yaml` | 943xxx | ~6 | 会话固定 |
| `web-shells.yaml` | 955xxx | ~8 | WebShell 检测 |
| `response-*.yaml` | 950-956xxx | ~13 | 响应检查 |

#### 词表数据文件

OWASP CRS 规则使用短语匹配（`pm_from_file`）对 `rules/owasp-crs/data/` 中的 20+ 个词表文件进行匹配：

- `scanners-user-agents.data` —— 已知扫描器 User-Agent 字符串
- `lfi-os-files.data` —— 敏感的操作系统文件路径
- `sql-errors.data` —— 数据库错误消息模式
- 以及更多

### ModSecurity 社区规则（46 条规则）

手工编写的规则，覆盖 OWASP CRS 未完全覆盖的威胁类别：

| 文件 | 规则数 | 类别 |
|------|--------|------|
| `ip-reputation.yaml` | ~15 | Bot/扫描器/代理 IP 检测 |
| `dos-protection.yaml` | ~12 | DoS 和异常请求模式 |
| `data-leakage.yaml` | ~10 | PII 和凭据泄露检测 |
| `response-checks.yaml` | ~9 | 响应体检查 |

### CVE 虚拟补丁（39 条规则）

针对高知名度 CVE 的检测规则。这些充当虚拟补丁，在漏洞利用到达应用之前将其拦截：

| 文件 | CVE 编号 | 说明 |
|------|----------|------|
| `2021-log4shell.yaml` | CVE-2021-44228, CVE-2021-45046 | Apache Log4j JNDI 查找 RCE |
| `2022-spring4shell.yaml` | CVE-2022-22965, CVE-2022-22963 | Spring Framework RCE |
| `2022-text4shell.yaml` | CVE-2022-42889 | Apache Commons Text RCE |
| `2023-moveit.yaml` | CVE-2023-34362, CVE-2023-36934 | MOVEit Transfer SQL 注入 |
| `2024-xz-backdoor.yaml` | CVE-2024-3094 | XZ Utils 后门检测 |
| `2024-recent.yaml` | 多个 | 2024 年高知名度 CVE |
| `2025-recent.yaml` | 多个 | 2025 年高知名度 CVE |

::: tip
CVE 补丁规则默认设置为偏执级别 1，这意味着它们在所有配置中都是激活的。由于它们针对特定的漏洞利用载荷，误报率极低。
:::

### 内置检测器

除 YAML 规则外，WAF 还包含编译到二进制中的检测器，运行在检测流水线的专用阶段中：

| 阶段 | 检测器 | 说明 |
|------|--------|------|
| 1-4 | IP 黑白名单 | 基于 CIDR 的 IP 过滤 |
| 5 | CC/DDoS 限速器 | 基于滑动窗口的 IP 限速 |
| 6 | 扫描器检测 | 漏洞扫描器指纹（Nmap、Nikto 等） |
| 7 | Bot 检测 | 恶意 Bot、AI 爬虫、无头浏览器 |
| 8 | SQL 注入 | libinjection + 正则模式 |
| 9 | XSS | libinjection + 正则模式 |
| 10 | RCE / 命令注入 | OS 命令注入模式 |
| 11 | 目录遍历 | 路径遍历（`../`）检测 |
| 14 | 敏感数据 | Aho-Corasick 多模式 PII/凭据检测 |
| 15 | 防盗链 | 基于 Referer 的每主机验证 |
| 16 | CrowdSec | Bouncer 决策 + AppSec 检查 |

### 更新规则

可使用自带工具从上游源同步规则：

```bash
# 检查更新
python rules/tools/sync.py --check

# 同步 OWASP CRS 到特定版本
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/ --tag v4.10.0

# 同步到最新版
python rules/tools/sync.py --source owasp-crs --output rules/owasp-crs/

# 更新后热重载
prx-waf rules reload
```

### 规则统计

通过 CLI 查看当前规则统计：

```bash
prx-waf rules stats
```

示例输出：

```
Rule Statistics
===============
  OWASP CRS:    310 rules (21 files)
  ModSecurity:   46 rules (4 files)
  CVE Patches:   39 rules (7 files)
  Custom:         3 rules (1 file)
  ─────────────────────────
  Total:        398 rules (33 files)

  Enabled:      395
  Disabled:       3
  Paranoia 1:   280
  Paranoia 2:    78
  Paranoia 3:    30
  Paranoia 4:    10
```

### 下一步

- [自定义规则](#custom-rules) —— 编写自定义规则
- [YAML 语法](#yaml-syntax) —— 完整规则模式参考
- [规则引擎概述](/zh/waf/rules/) —— 流水线如何评估规则

---

## 自定义规则 {#custom-rules}

WAF 使编写针对特定应用的自定义检测规则变得简单。自定义规则以 YAML 格式编写，放置在 `rules/custom/` 目录中。

### 入门

1. 在 `rules/custom/` 中创建新的 YAML 文件：

```bash
cp rules/custom/example.yaml rules/custom/myapp.yaml
```

2. 按照 [YAML 规则模式](#yaml-syntax)编辑文件。

3. 部署前验证：

```bash
python rules/tools/validate.py rules/custom/myapp.yaml
```

4. 规则会自动热重载，或手动触发重载：

```bash
prx-waf rules reload
```

### 示例：拦截内部路径访问

阻止外部访问内部 API 端点：

```yaml
version: "1.0"
description: "Block access to internal paths"

rules:
  - id: "CUSTOM-ACCESS-001"
    name: "Block internal API endpoints"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)^/(internal|_debug|_profiler|actuator)/"
    action: "block"
    tags: ["custom", "access-control"]
```

### 示例：检测可疑 User-Agent

记录来自自动化工具的请求以便监控：

```yaml
  - id: "CUSTOM-BOT-001"
    name: "Log suspicious automated tool user-agents"
    category: "scanner"
    severity: "medium"
    paranoia: 2
    field: "user_agent"
    operator: "regex"
    value: "(?i)(masscan|zgrab|python-requests/|go-http-client|curl/)"
    action: "log"
    tags: ["custom", "bot", "scanner"]
```

### 示例：查询参数限速

拦截包含过多查询参数的请求（常见于 DoS 攻击）：

```yaml
  - id: "CUSTOM-DOS-001"
    name: "Block excessive query parameters"
    category: "dos"
    severity: "medium"
    paranoia: 1
    field: "query_arg_count"
    operator: "gt"
    value: "50"
    action: "block"
    tags: ["custom", "dos"]
```

### 示例：拦截特定文件扩展名

阻止访问备份文件或配置文件：

```yaml
  - id: "CUSTOM-FILE-001"
    name: "Block access to backup and config files"
    category: "access-control"
    severity: "high"
    paranoia: 1
    field: "path"
    operator: "regex"
    value: "(?i)\\.(bak|backup|old|orig|sql|tar|gz|zip|7z|rar|conf|env|ini|log)$"
    action: "block"
    tags: ["custom", "access-control", "file-extension"]
```

### 示例：CVE 虚拟补丁

为特定漏洞快速创建虚拟补丁：

```yaml
  - id: "CUSTOM-CVE-001"
    name: "Virtual patch for MyApp RCE (CVE-2026-XXXXX)"
    category: "rce"
    severity: "critical"
    paranoia: 1
    field: "body"
    operator: "regex"
    value: "(?i)\\$\\{jndi:(ldap|rmi|dns)://[^}]+\\}"
    action: "block"
    tags: ["custom", "cve", "rce"]
    reference: "https://nvd.nist.gov/vuln/detail/CVE-2026-XXXXX"
```

### 使用 Rhai 脚本实现复杂逻辑

对于需要超越模式匹配的规则，WAF 在第 12 阶段支持 Rhai 脚本：

```rhai
// rules/custom/scripts/geo-block.rhai
// 维护期间拦截特定国家的请求
fn check(ctx) {
    let path = ctx.path;
    let country = ctx.geo_country;

    if path.starts_with("/maintenance") && country != "US" {
        return block("Maintenance mode: US-only access");
    }

    allow()
}
```

::: info
Rhai 脚本在沙箱环境中运行，无法访问文件系统、网络或请求上下文之外的任何系统资源。
:::

### 最佳实践

1. **先用 `action: log`** —— 在拦截之前先监控，以尽早发现误报。

2. **使用精确的正则锚点** —— 使用 `^` 和 `$` 防止导致误报的部分匹配。

3. **设置适当的偏执级别** —— 如果规则可能匹配合法流量，设为偏执级别 2 或 3 而非在级别 1 拦截。

4. **使用非捕获组** —— 使用 `(?:...)` 替代 `(...)` 以提高清晰度和性能。

5. **添加描述性标签** —— 标签出现在管理界面中，有助于过滤安全事件。

6. **包含参考链接** —— 添加 `reference` URL 链接到相关 CVE、OWASP 文章或内部文档。

7. **测试正则表达式** —— 部署前验证正则模式：

```bash
python3 -c "import re; re.compile('your_pattern')"
```

8. **部署前验证** —— 始终运行验证器：

```bash
python rules/tools/validate.py rules/custom/
```

### 通过 CLI 导入

也可以通过 CLI 从文件或 URL 导入规则：

```bash
# 从本地文件导入
prx-waf rules import /path/to/rules.yaml

# 从 URL 导入
prx-waf rules import https://example.com/rules/custom.yaml

# 验证规则文件
prx-waf rules validate /path/to/rules.yaml
```

### 导入 ModSecurity 规则

将现有的 ModSecurity `.conf` 规则转换为 WAF YAML 格式：

```bash
python rules/tools/modsec2yaml.py input.conf output.yaml
```

::: warning
ModSecurity 转换器支持 SecRule 指令的基础子集（ARGS、REQUEST_HEADERS、REQUEST_URI、REQUEST_BODY）。带有链式或 Lua 脚本的复杂 ModSecurity 规则不受支持，需要手动重写。
:::

### 下一步

- [YAML 语法](#yaml-syntax) —— 完整规则模式参考
- [内置规则](#builtin-rules) —— 编写新规则前先查看现有规则
- [规则引擎概述](/zh/waf/rules/) —— 了解规则如何在流水线中被评估
