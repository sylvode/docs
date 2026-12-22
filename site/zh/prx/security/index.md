---
title: 安全
description: PRX 安全模型概览，涵盖策略引擎、沙箱、密钥管理和威胁模型。
---
# 安全

安全是 PRX 的基础关注点。作为自主 Agent 框架，PRX 必须仔细控制 Agent 可以执行的操作、访问的数据以及与外部系统的交互方式。

## 安全层

PRX 通过多个安全层实现纵深防御：

| 层级 | 组件 | 用途 |
|------|------|------|
| 策略 | [策略引擎](/zh/prx/security/policy-engine) | 工具访问和数据流的声明式规则 |
| 隔离 | [沙箱](#sandbox) | 工具执行的进程/容器隔离 |
| 认证 | [设备配对](/zh/prx/security/policy-engine#pairing) | 设备配对和身份验证 |
| 密钥 | [密钥管理](#secrets) | API 密钥和凭证的安全存储 |

## 配置

```toml
[security]
sandbox_backend = "bubblewrap"  # "docker" | "firejail" | "bubblewrap" | "landlock" | "none"
require_tool_approval = true
max_tool_calls_per_turn = 10

[security.policy]
default_action = "deny"
```

## 威胁模型

PRX 的[威胁模型](#threat-model)将对抗性输入、提示注入、工具滥用和数据泄露视为主要威胁向量。

## 相关页面

- [策略引擎](/zh/prx/security/policy-engine)
- [设备配对](/zh/prx/security/policy-engine#pairing)
- [沙箱](#sandbox)
- [密钥管理](#secrets)
- [威胁模型](#threat-model)

---

## 威胁模型 {#threat-model}

本页记录 PRX 威胁模型 -- 我们考虑的威胁集合、安全假设和已有的缓解措施。

### 威胁类别

#### 1. 提示注入

**威胁**：用户输入或检索数据中的对抗性内容操纵 Agent 执行非预期操作。

**缓解措施**：
- 工具调用审批工作流
- 策略引擎限制可用操作
- 对已知注入模式进行输入清理

#### 2. 工具滥用

**威胁**：Agent 以非预期方式使用工具（例如读取敏感文件、发起未授权的网络请求）。

**缓解措施**：
- 工具执行的沙箱隔离
- 默认拒绝的策略引擎规则
- 每工具速率限制
- 所有工具调用的审计日志

#### 3. 数据泄露

**威胁**：本地系统的敏感数据通过 LLM 上下文或工具调用发送到外部服务。

**缓解措施**：
- 沙箱中的网络白名单
- 敏感模式的内容过滤（API 密钥、密码）
- 限制数据流的策略规则

#### 4. 供应链

**威胁**：恶意插件或依赖项入侵 Agent。

**缓解措施**：
- 插件的 WASM 沙箱
- 插件权限清单
- 依赖审计（cargo audit）

### 安全假设

- 宿主操作系统是可信的
- LLM 提供商安全处理 API 密钥
- 用户负责在需要批准时审查 Agent 操作

### 报告漏洞

如果你发现安全漏洞，请报告至 `soc@sylvode.org`。

### 相关页面

- [安全概览](/zh/prx/security/)
- [策略引擎](/zh/prx/security/policy-engine)
- [沙箱](#sandbox)

---

## 沙箱 {#sandbox}

PRX 沙箱为工具执行提供进程和文件系统隔离。当 Agent 调用运行外部命令的工具时，沙箱确保命令在受限环境中运行。

### 沙箱后端

PRX 支持多种沙箱后端：

| 后端 | 平台 | 隔离级别 | 开销 |
|------|------|---------|------|
| **Docker** | Linux, macOS | 完整容器 | 高 |
| **Bubblewrap** | Linux | 命名空间 + seccomp | 低 |
| **Firejail** | Linux | 命名空间 + seccomp | 低 |
| **Landlock** | Linux (5.13+) | 内核 LSM | 极低 |
| **None** | 全平台 | 无隔离 | 无 |

### 配置

```toml
[security.sandbox]
backend = "bubblewrap"

[security.sandbox.docker]
image = "prx-sandbox:latest"
network = "none"
memory_limit = "256m"
cpu_limit = "1.0"

[security.sandbox.bubblewrap]
allow_network = false
writable_paths = ["/tmp"]
readonly_paths = ["/usr", "/lib"]
```

### 工作原理

1. Agent 请求工具调用（例如 shell 命令执行）
2. 策略引擎检查调用是否被允许
3. 沙箱使用配置的后端包装执行
4. 工具以受限的文件系统和网络访问运行
5. 结果被捕获并返回给 Agent

### 相关页面

- [安全概览](/zh/prx/security/)
- [策略引擎](/zh/prx/security/policy-engine)
- [会话 Worker](/zh/prx/agent/runtime#session-worker)

---

## 密钥管理 {#secrets}

PRX 为 API 密钥、令牌和凭证等敏感数据提供安全存储。密钥在静态时加密，并通过受控 API 访问。

### 概述

密钥系统：

- 使用 AES-256-GCM 静态加密密钥
- 从主密码或系统密钥环派生加密密钥
- 为工具执行提供环境变量注入
- 支持密钥轮换和过期

### 存储

密钥存储在加密文件 `~/.local/share/prx/secrets.enc` 中。加密密钥来源于：

1. 系统密钥环（首选，可用时）
2. 主密码（交互式提示）
3. 环境变量 `PRX_MASTER_KEY`（用于自动化）

### 配置

```toml
[security.secrets]
store_path = "~/.local/share/prx/secrets.enc"
key_derivation = "argon2id"
auto_rotate_days = 90
```

### CLI 命令

```bash
prx secret set OPENAI_API_KEY      # 设置密钥（提示输入值）
prx secret get OPENAI_API_KEY      # 获取密钥
prx secret list                    # 列出密钥名称（不显示值）
prx secret delete OPENAI_API_KEY   # 删除密钥
prx secret rotate                  # 轮换主密钥
```

### 相关页面

- [安全概览](/zh/prx/security/)
- [认证](/zh/prx/auth/)
