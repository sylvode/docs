---
title: 安装
description: 通过 Docker、Docker Compose 或源码构建安装 Dist。
---
# 安装

Dist 支持两种安装方式：Docker（推荐）和源码构建。

::: tip 推荐
**Docker** 是最快的上手方式。一条命令即可启动完整的 Dist 实例，无需构建工具。
:::

## 前提条件

| 要求 | 最低版本 | 说明 |
|------|----------|------|
| Docker | 20.10+ | 或 Podman 3.0+ |
| Go（仅源码构建） | 1.25+ | Docker 方式不需要 |
| Node.js（仅源码构建） | 20+ | 用于构建前端 |
| 磁盘空间 | 100 MB | 加上上传文件的存储空间 |

## 方式一：Docker（推荐）

拉取并运行官方镜像：

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  ghcr.io/sylvode/dist:latest
```

访问 `http://localhost:8000/admin`，使用默认 Token `dev-admin-token` 登录。

::: warning 安全提示
默认 Token 仅用于开发环境。部署到生产环境前请参考 [生产环境部署](/zh/dist/deployment/#production) 配置安全 Token。
:::

### 持久化存储

挂载卷以保存数据库和上传文件：

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

### 自定义配置

挂载 `config.json` 文件以完全控制所有设置：

```bash
docker run -d \
  --name dist \
  --restart=unless-stopped \
  -p 8000:8000 \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  -v ./config.json:/app/config.json:ro \
  ghcr.io/sylvode/dist:latest
```

详见 [配置参考](/zh/dist/deployment/#configuration) 了解所有可用选项。

### 环境变量

无需配置文件即可覆盖配置值：

```bash
docker run -d \
  --name dist \
  -p 8000:8000 \
  -e DIST_ADMIN_TOKEN=your-secret-admin-token \
  -e DIST_UPLOAD_TOKEN=your-secret-upload-token \
  -e DIST_PRIMARY_DOMAIN=https://dist.example.com \
  -v ./data:/data \
  -v ./uploads:/app/uploads \
  ghcr.io/sylvode/dist:latest
```

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `DIST_PORT` | HTTP 端口 | `8000` |
| `DIST_DATA_DIR` | 数据库目录 | `data` |
| `DIST_PRIMARY_DOMAIN` | 公开域名 URL | `http://localhost:8000` |
| `DIST_ADMIN_TOKEN` | 管理 Token | `dev-admin-token` |
| `DIST_UPLOAD_TOKEN` | 上传 Token | `dev-upload-token` |

## 方式二：Docker Compose

创建 `docker-compose.yml`：

```yaml
version: "3.8"
services:
  dist:
    image: ghcr.io/sylvode/dist:latest
    container_name: dist
    restart: unless-stopped
    ports:
      - "8000:8000"
    environment:
      DIST_ADMIN_TOKEN: your-secret-admin-token
      DIST_UPLOAD_TOKEN: your-secret-upload-token
      DIST_PRIMARY_DOMAIN: https://dist.example.com
    volumes:
      - ./data:/data
      - ./uploads:/app/uploads
```

启动服务：

```bash
docker compose up -d
```

## 方式三：源码构建

克隆仓库：

```bash
git clone https://github.com/sylvode/dist.git
cd dist
```

### 使用 Make

Makefile 自动化完整构建流程：

```bash
make build   # 构建前端 + 后端
make run     # 启动服务器
```

### 手动构建

先构建前端应用，再构建 Go 后端：

```bash
# 构建公开下载页面
cd web/front && npm ci && npm run build && cd ../..

# 构建管理后台
cd web/admin && npm ci && npm run build && cd ../..

# 构建 Go 二进制文件
go build -o dist ./cmd/server
```

前端编译到 `internal/web/dist/`，通过 `go:embed` 嵌入 Go 二进制文件。生成的 `dist` 二进制文件完全自包含。

### 运行

```bash
./dist
```

Dist 默认监听 8000 端口。SQLite 数据库自动创建在 `data/` 目录。

## 验证安装

浏览器打开 `http://localhost:8000/admin`，使用管理 Token 登录，应该能看到管理面板。

检查健康检查端点：

```bash
curl http://localhost:8000/healthz
```

预期返回：

```json
{"ok": true}
```

## 下一步

- [快速上手](#quickstart) -- 5 分钟内上传第一个构建
- [配置参考](/zh/dist/deployment/#configuration) -- 所有配置选项
- [Docker 部署](/zh/dist/deployment/#docker) -- Docker Compose 和多架构构建

---

## 快速上手 {#quickstart}

本指南带你完成启动 Dist、创建产品、上传构建和分享下载页面 -- 全程不超过 5 分钟。

### 第一步：启动 Dist

```bash
docker run -d --name dist -p 8000:8000 ghcr.io/sylvode/dist:latest
```

在浏览器中打开 `http://localhost:8000/admin`，使用默认管理 Token `dev-admin-token` 登录。

### 第二步：创建产品

1. 在管理后台侧边栏点击 **产品**。
2. 点击 **创建产品**。
3. 填写产品信息：
   - **名称**：应用名称（如 "MyApp"）
   - **Slug**：URL 友好的标识符（如 "myapp"）-- 将成为下载页面的 URL
   - **描述**：应用的简要描述
4. 点击 **保存**。

### 第三步：添加变体

变体代表一个平台构建目标。每个产品可以有多个变体（iOS、Android、macOS 等）。

1. 打开刚创建的产品。
2. 点击 **添加变体**。
3. 配置变体：
   - **平台**：选择目标平台（如 "ios"）
   - **显示名称**：易读的名称（如 "iOS App Store"）
   - **标识符**：Bundle ID 或包名（如 "com.example.myapp"）
   - **架构**：CPU 架构（如 "arm64"）
   - **安装包类型**：文件类型（如 "ipa"、"apk"、"dmg"）
4. 点击 **保存**。

### 第四步：上传构建

#### 通过管理后台

1. 导航到你创建的变体。
2. 点击 **上传发布**。
3. 选择构建文件（IPA、APK、DMG 等）。
4. 填写版本号和更新日志（可选 -- Dist 可从 IPA/APK 元数据自动检测）。
5. 点击 **上传**。

#### 通过 API（CI/CD）

从构建流水线直接上传：

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: dev-upload-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.0.0" \
  -F "changelog=初始发布"
```

::: tip 智能上传
使用智能上传端点自动检测元数据：
```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: dev-admin-token" \
  -F "variant_id=var_xxxxx" \
  -F "app_file=@build/MyApp.ipa"
```
自动从上传包中提取 Bundle ID、版本号、构建号和图标。
:::

### 第五步：分享下载页面

你的应用现在可通过以下地址访问：

```
http://localhost:8000/products/myapp
```

页面特性：

- **平台检测** -- 根据访问者的设备自动显示对应的下载按钮。
- **二维码** -- 扫码即可在移动设备上打开下载页面。
- **版本更新日志** -- 每个发布版本显示其版本号和更新日志。
- **iOS OTA 安装** -- iOS 构建使用 `itms-services://` 协议直接安装（生产环境需要 HTTPS）。

将此 URL 或二维码分享给测试人员和相关人员。

### 下一步

| 目标 | 指南 |
|------|------|
| 设置 iOS ad-hoc 分发与 UDID 绑定 | [iOS 分发](/zh/dist/distribution/#ios) |
| 配置 S3/R2 实现可扩展文件存储 | [配置参考](/zh/dist/deployment/#configuration) |
| 从 CI/CD 自动化上传 | [上传 API](/zh/dist/api/#upload) |
| 在 Nginx 后部署并启用 HTTPS | [生产环境部署](/zh/dist/deployment/#production) |
| 添加 Android、macOS 和 Windows 变体 | [平台变体](/zh/dist/products/#variants) |
