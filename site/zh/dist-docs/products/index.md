---
title: 产品管理
description: 在 Dist 中创建和管理多平台产品。产品是将平台变体和发布版本组织在单个下载页面下的顶层实体。
---
# 产品管理

产品是 Dist 中的顶层组织单元。每个产品代表一个应用，可以包含多个平台变体（iOS、Android、macOS、Windows、Linux）。产品拥有自己的公开下载页面、图标和 slug URL。

## 概念

```mermaid
graph TD
    PRODUCT["产品<br/>名称 · slug · 图标 · 描述"]
    VAR1["变体: iOS<br/>com.example.app · ipa · arm64"]
    VAR2["变体: Android<br/>com.example.app · apk"]
    VAR3["变体: macOS<br/>dmg · arm64"]
    REL1["发布 v1.0.0"]
    REL2["发布 v1.1.0"]
    REL3["发布 v1.0.0"]

    PRODUCT --> VAR1
    PRODUCT --> VAR2
    PRODUCT --> VAR3
    VAR1 --> REL1
    VAR1 --> REL2
    VAR2 --> REL3
```

- **产品**：逻辑上的应用。具有唯一的 slug，作为下载页面 URL（`/products/:slug`）。
- **变体**：产品下的平台构建目标。详见 [平台变体](#variants)。
- **发布**：变体下的特定上传构建。详见 [发布管理](#releases)。

## 创建产品

### 通过管理后台

1. 在侧边栏导航到 **产品**。
2. 点击 **创建产品**。
3. 填写字段：

| 字段 | 必填 | 说明 |
|------|------|------|
| 名称 | 是 | 显示名称（如 "MyApp"） |
| Slug | 是 | URL 标识符（如 "myapp"），必须唯一 |
| 描述 | 否 | 下载页面上显示的应用简介 |
| 图标 | 否 | 应用图标（上传图片文件） |

4. 点击 **保存**。

### 通过 API

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp",
    "slug": "myapp",
    "description": "跨平台移动应用"
  }'
```

## 列出产品

### 通过管理后台

管理后台的 **产品** 页面展示所有产品及其变体数量和总下载量。

### 通过 API

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

返回：

```json
{
  "ok": true,
  "data": [
    {
      "id": "prd_abc123",
      "name": "MyApp",
      "slug": "myapp",
      "description": "跨平台移动应用",
      "published": true,
      "created_at": "2025-01-15T10:30:00Z"
    }
  ]
}
```

## 更新产品

```bash
curl -X PUT http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MyApp Pro",
    "description": "更新后的描述"
  }'
```

## 删除产品

::: danger 级联删除
删除产品会永久移除其所有变体、发布和上传的文件。
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/products/prd_abc123 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## 发布与取消发布

产品可以发布或取消发布。取消发布的产品在公开下载页面返回 404。

```bash
# 取消发布
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/unpublish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"

# 发布
curl -X PUT http://localhost:8000/admin/api/apps/prd_abc123/publish \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

## 公开下载页面

每个已发布的产品都有一个公开下载页面：

```
https://your-domain.com/products/:slug
```

页面包含：
- 应用图标、名称和描述
- 根据访问者设备自动检测的平台下载按钮
- 用于移动端扫描的二维码
- 带版本号和更新日志的发布历史
- iOS `itms-services://` OTA 安装链接

## ID 格式

产品 ID 使用 `prd_` 前缀加随机字符串（如 `prd_abc123`）。ID 自动生成，不可更改。

## 下一步

- [平台变体](#variants) -- 为产品添加 iOS、Android 和桌面端变体
- [发布管理](#releases) -- 上传和管理构建
- [分发概述](/zh/dist/distribution/) -- 终端用户如何安装你的应用

---

## 平台变体 {#variants}

变体代表产品下的平台构建目标。每个变体有自己的平台、标识符（Bundle ID 或包名）、架构和安装包类型。发布版本上传到特定的变体。

### 支持的平台

| 平台 | 标识符示例 | 安装包类型 | 架构 |
|------|-----------|-----------|------|
| `ios` | `com.example.myapp` | `ipa` | `arm64` |
| `android` | `com.example.myapp` | `apk` | `universal`、`arm64-v8a`、`armeabi-v7a` |
| `macos` | `com.example.myapp` | `dmg`、`pkg`、`zip` | `arm64`、`x86_64`、`universal` |
| `windows` | `com.example.myapp` | `exe`、`msi`、`zip` | `x64`、`arm64` |
| `linux` | `com.example.myapp` | `deb`、`rpm`、`appimage`、`tar.gz` | `x86_64`、`aarch64` |

### 创建变体

#### 通过管理后台

1. 打开要添加变体的产品。
2. 点击 **添加变体**。
3. 填写字段：

| 字段 | 必填 | 说明 |
|------|------|------|
| 平台 | 是 | 目标平台（`ios`、`android`、`macos`、`windows`、`linux`） |
| 显示名称 | 是 | 易读名称（如 "iOS"、"Android ARM64"） |
| 标识符 | 是 | Bundle ID 或包名 |
| 架构 | 否 | CPU 架构 |
| 安装包类型 | 否 | 文件类型（`ipa`、`apk`、`dmg` 等） |
| 最低系统版本 | 否 | 最低操作系统版本要求 |
| 排序 | 否 | 下载页面上的显示顺序（数值越小越靠前） |

4. 点击 **保存**。

#### 通过 API

```bash
curl -X POST http://localhost:8000/admin/api/products/prd_abc123/variants \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "platform": "ios",
    "display_name": "iOS",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "ipa",
    "min_os": "15.0"
  }'
```

返回：

```json
{
  "ok": true,
  "data": {
    "id": "var_def456",
    "product_id": "prd_abc123",
    "platform": "ios",
    "display_name": "iOS",
    "identifier": "com.example.myapp",
    "arch": "arm64",
    "installer_type": "ipa",
    "min_os": "15.0",
    "published": true,
    "sort_order": 0
  }
}
```

### 典型产品配置

一个典型的多平台产品可能包含以下变体：

```
MyApp（产品）
├── iOS (com.example.myapp, ipa, arm64)
├── Android (com.example.myapp, apk, universal)
├── macOS Apple Silicon (com.example.myapp, dmg, arm64)
├── macOS Intel (com.example.myapp, dmg, x86_64)
├── Windows (com.example.myapp, exe, x64)
└── Linux (com.example.myapp, appimage, x86_64)
```

::: tip 单架构 vs 多架构
对于支持通用二进制的平台（如 Android 或 macOS），可以创建一个 `universal` 架构的变体。对于需要分别发布不同架构包的平台，每个架构创建一个变体。
:::

### 更新变体

```bash
curl -X PUT http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "display_name": "iOS (Ad-Hoc)",
    "min_os": "16.0"
  }'
```

### 删除变体

::: danger 级联删除
删除变体会永久移除其所有发布版本和上传的文件。
:::

```bash
curl -X DELETE http://localhost:8000/admin/api/variants/var_def456 \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### 变体统计

获取特定变体的下载统计：

```bash
curl http://localhost:8000/admin/api/variants/var_def456/stats \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### ID 格式

变体 ID 使用 `var_` 前缀加随机字符串（如 `var_def456`）。

### 下一步

- [发布管理](#releases) -- 向变体上传构建
- [iOS 分发](/zh/dist/distribution/#ios) -- iOS 变体的 OTA 和 UDID 绑定配置
- [桌面端分发](/zh/dist/distribution/#desktop) -- macOS、Windows 和 Linux 分发注意事项

---

## 发布管理 {#releases}

发布代表变体下的特定上传构建。每个发布包含版本字符串、构建号、更新日志和二进制文件。发布在产品下载页面上按时间倒序显示。

### 发布字段

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | string | 自动生成的 ID（如 `rel_b1cqa`） |
| `variant_id` | string | 父变体 ID |
| `version` | string | 版本字符串（如 "1.2.0"） |
| `build` | integer | 构建号（如 120） |
| `changelog` | text | 发布说明（显示在下载页面） |
| `min_os` | string | 最低操作系统版本 |
| `channel` | string | 分发渠道（如 "internal"、"beta"、"production"） |
| `size_bytes` | integer | 文件大小（字节） |
| `sha256` | string | 上传文件的 SHA-256 哈希 |
| `download_count` | integer | 下载次数 |
| `file_name` | string | 原始文件名 |
| `file_ext` | string | 文件扩展名（如 "ipa"、"apk"） |
| `created_at` | datetime | 上传时间 |

### 上传发布

#### 标准上传

上传构建文件到特定变体：

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0" \
  -F "build=120" \
  -F "channel=beta" \
  -F "changelog=修复 bug 并提升性能"
```

返回：

```json
{
  "ok": true,
  "data": {
    "app": {
      "id": "app_xxx",
      "name": "MyApp",
      "platform": "ios",
      "bundle_id": "com.example.myapp"
    },
    "release": {
      "id": "rel_b1cqa",
      "version": "1.2.0",
      "build": 120
    },
    "urls": {
      "page": "https://dist.example.com/products/myapp",
      "download": "https://dist.example.com/d/rel_b1cqa",
      "ios_manifest": "https://dist.example.com/ios/rel_b1cqa/manifest.plist",
      "ios_install": "itms-services://..."
    }
  }
}
```

#### 智能上传

智能上传端点自动从上传包中检测元数据：

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

::: tip 自动检测
智能上传从 IPA 和 APK 文件中提取以下信息：
- **Bundle ID / 包名**
- **版本字符串**（CFBundleShortVersionString / versionName）
- **构建号**（CFBundleVersion / versionCode）
- **应用图标**（提取并存储为产品图标）
- **最低系统版本**

你仍然可以通过在上传请求中显式提供来覆盖自动检测的值。
:::

#### 上传字段

| 字段 | 必填 | 说明 |
|------|------|------|
| `variant_id` | 是 | 目标变体 ID |
| `app_file` | 是 | 二进制文件（IPA、APK、DMG 等） |
| `version` | 否 | 版本字符串（IPA/APK 可自动检测） |
| `build` | 否 | 构建号（IPA/APK 可自动检测） |
| `channel` | 否 | 分发渠道 |
| `min_os` | 否 | 最低系统版本 |
| `changelog` | 否 | 发布说明 |

### 文件存储

上传文件存储在：

```
uploads/{product_id}/{variant_id}/{release_id}/filename.ext
```

每个发布还有一个 `meta.json` 快照（仅本地存储），用于恢复。

::: info S3 存储
配置 S3 兼容存储后，文件上传到配置的存储桶。存储路径结构保持不变。详见 [配置参考](/zh/dist/deployment/#configuration) 了解 S3 设置。
:::

### 下载 URL

每个发布提供多个 URL：

| URL | 说明 |
|-----|------|
| `/d/:releaseID` | 直接二进制下载（支持 HTTP Range 请求） |
| `/ios/:releaseID/manifest.plist` | iOS OTA manifest（用于 `itms-services://` 链接） |
| `/products/:slug` | 产品下载页面 |
| `/products/:slug?r=:releaseID` | 产品页面高亮特定发布 |

### 删除发布

```bash
curl -X DELETE http://localhost:8000/admin/api/releases/rel_b1cqa \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

::: warning
删除发布会永久移除上传的二进制文件和所有关联元数据。
:::

### 导出发布数据

导出所有发布为 CSV 用于报告：

```bash
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### CI/CD 集成

Dist 设计为可从 CI/CD 流水线调用。典型的 GitHub Actions 步骤：

```yaml
- name: 上传到 Dist
  run: |
    curl -X POST ${{ secrets.DIST_URL }}/upload \
      -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
      -F "variant_id=${{ secrets.DIST_VARIANT_ID }}" \
      -F "app_file=@build/output/MyApp.ipa" \
      -F "version=${{ github.ref_name }}" \
      -F "build=${{ github.run_number }}" \
      -F "changelog=${{ github.event.head_commit.message }}"
```

### 下一步

- [上传 API 参考](/zh/dist/api/#upload) -- 完整上传端点文档
- [iOS 分发](/zh/dist/distribution/#ios) -- iOS OTA manifest 和安装
- [分发概述](/zh/dist/distribution/) -- 发布如何到达终端用户
