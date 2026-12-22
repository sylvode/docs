---
title: API 概述
description: Dist REST API 参考。基于 Token 的认证、JSON 响应格式，以及上传构建、管理产品和查询分析的端点。
---
# API 概述

Dist 提供 REST API 用于上传构建、管理产品和查询分析数据。所有程序化交互 -- 从 CI/CD 上传到管理后台操作 -- 都通过此 API 进行。

## 基础 URL

所有 API 端点相对于 Dist 服务器 URL：

```
https://your-domain.com
```

## 认证

受保护的端点需要 `X-Auth-Token` 请求头。Dist 使用两种 Token 权限范围：

| 范围 | 可执行操作 | 请求头 |
|------|-----------|--------|
| `upload` | 上传构建 | `X-Auth-Token: YOUR_UPLOAD_TOKEN` |
| `admin` | 完全管理权限（包含上传） | `X-Auth-Token: YOUR_ADMIN_TOKEN` |

Token 在 `config.json` 或环境变量中配置。详见 [配置参考](/zh/dist/deployment/#configuration)。

::: warning
未携带有效 Token 访问受保护端点将收到 `401 Unauthorized` 响应。
:::

## 响应格式

所有 JSON 响应遵循统一结构：

**成功：**

```json
{
  "ok": true,
  "data": { ... }
}
```

**错误：**

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

### 错误码

| 错误码 | HTTP 状态码 | 说明 |
|--------|-------------|------|
| `BAD_REQUEST` | 400 | 请求参数无效 |
| `UNAUTHORIZED` | 401 | 缺少或无效的认证 Token |
| `FORBIDDEN` | 403 | Token 缺少所需权限 |
| `NOT_FOUND` | 404 | 资源未找到 |
| `INTERNAL_ERROR` | 500 | 服务器错误 |

## 端点总览

### 公开端点（无需认证）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/products/:slug` | 产品下载页面（HTML） |
| GET | `/d/:releaseID` | 直接文件下载 |
| GET | `/ios/:releaseID/manifest.plist` | iOS OTA manifest |
| GET | `/udid/profile.mobileconfig?variant=:id` | UDID 绑定描述文件 |
| POST | `/udid/callback` | UDID 回调（来自 iOS） |
| GET | `/udid/status?variant=:id` | UDID 绑定状态 |
| GET | `/healthz` | 健康检查 |

### 上传端点（Upload Token）

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/upload` | 上传构建文件 |

### 管理端点（Admin Token）

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/admin/api/smart-upload` | 智能上传（自动检测） |
| GET | `/admin/api/products` | 列出产品 |
| POST | `/admin/api/products` | 创建产品 |
| GET | `/admin/api/products/:id` | 获取产品及变体 |
| PUT | `/admin/api/products/:id` | 更新产品 |
| DELETE | `/admin/api/products/:id` | 删除产品 |
| POST | `/admin/api/products/:id/variants` | 创建变体 |
| PUT | `/admin/api/variants/:id` | 更新变体 |
| DELETE | `/admin/api/variants/:id` | 删除变体 |
| GET | `/admin/api/variants/:id/stats` | 变体统计 |
| DELETE | `/admin/api/releases/:id` | 删除发布 |
| PUT | `/admin/api/apps/:id/publish` | 发布应用 |
| PUT | `/admin/api/apps/:id/unpublish` | 取消发布 |
| GET | `/admin/api/events` | 查询事件 |
| GET | `/admin/api/ios_devices` | 列出 iOS 设备 |
| POST | `/admin/api/devices/:id/register-apple` | 向 Apple 注册设备 |
| POST | `/admin/api/devices/register-apple` | 批量注册设备 |
| GET | `/admin/api/settings` | 获取设置 |
| PUT | `/admin/api/settings` | 更新设置 |
| GET | `/admin/api/upload-config` | 获取上传配置 |
| GET | `/admin/api/apple/status` | Apple API 状态 |
| GET | `/admin/api/apple/devices` | Apple 已注册设备 |

### 导出端点（Admin Token）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/admin/exports/releases.csv` | 导出发布 |
| GET | `/admin/exports/events.csv` | 导出事件 |
| GET | `/admin/exports/ios_devices.csv` | 导出 iOS 设备 |

## ID 格式

所有资源 ID 使用前缀 + 随机字符串格式：

| 前缀 | 资源 |
|------|------|
| `prd_` | 产品 |
| `var_` | 变体 |
| `rel_` | 发布 |
| `app_` | 应用（旧版） |

## 详细参考

- [上传 API](#upload) -- 上传端点字段参考和示例
- [管理 API](#admin) -- 完整管理端点文档

---

## 上传 API {#upload}

Dist 提供两个上传端点：显式指定元数据的标准上传，以及自动从上传包中检测元数据的智能上传。

### 标准上传

```
POST /upload
Content-Type: multipart/form-data
X-Auth-Token: <upload_token 或 admin_token>
```

#### 请求字段

| 字段 | 必填 | 类型 | 说明 |
|------|------|------|------|
| `variant_id` | 是 | string | 目标变体 ID（如 `var_def456`） |
| `app_file` | 是 | file | 二进制文件（IPA、APK、DMG、EXE 等） |
| `version` | 否 | string | 版本字符串（如 "1.2.0"） |
| `build` | 否 | integer | 构建号（如 120） |
| `channel` | 否 | string | 分发渠道（如 "internal"、"beta"） |
| `min_os` | 否 | string | 最低系统版本（如 "15.0"） |
| `changelog` | 否 | string | 发布说明 |

#### 示例

```bash
curl -X POST http://localhost:8000/upload \
  -H "X-Auth-Token: YOUR_UPLOAD_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0" \
  -F "build=120" \
  -F "channel=beta" \
  -F "min_os=15.0" \
  -F "changelog=修复 bug 并提升性能"
```

#### 响应（201 Created）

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
      "ios_install": "itms-services://?action=download-manifest&url=https://dist.example.com/ios/rel_b1cqa/manifest.plist"
    }
  }
}
```

`urls` 对象提供可直接使用的链接：
- `page` -- 产品下载页面 URL
- `download` -- 直接二进制下载 URL
- `ios_manifest` -- iOS manifest plist URL（仅 iOS 变体）
- `ios_install` -- 完整 `itms-services://` 安装 URL（仅 iOS 变体）

### 智能上传

```
POST /admin/api/smart-upload
Content-Type: multipart/form-data
X-Auth-Token: <admin_token>
```

智能上传接受与标准上传相同的字段，但会自动从上传包中检测元数据。

::: tip 自动检测内容
**IPA 文件**：Bundle ID、版本号（CFBundleShortVersionString）、构建号（CFBundleVersion）、应用图标、最低 iOS 版本。

**APK 文件**：包名、版本名称、版本代码、应用图标、最低 SDK 版本。

桌面端格式（DMG、EXE、DEB 等）不支持自动检测。请显式提供版本号和构建号。
:::

#### 示例

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa"
```

显式提供的字段会覆盖自动检测的值：

```bash
curl -X POST http://localhost:8000/admin/api/smart-upload \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -F "variant_id=var_def456" \
  -F "app_file=@build/MyApp.ipa" \
  -F "version=1.2.0-rc1" \
  -F "changelog=候选版本 1"
```

### 错误响应

#### 缺少 Variant ID（400）

```json
{
  "ok": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "variant_id is required"
  }
}
```

#### Token 无效（401）

```json
{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED",
    "message": "invalid or missing auth token"
  }
}
```

#### 变体未找到（404）

```json
{
  "ok": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "variant not found"
  }
}
```

### CI/CD 示例

#### GitHub Actions

```yaml
- name: 上传 iOS 构建到 Dist
  run: |
    RESPONSE=$(curl -s -X POST ${{ secrets.DIST_URL }}/upload \
      -H "X-Auth-Token: ${{ secrets.DIST_UPLOAD_TOKEN }}" \
      -F "variant_id=${{ secrets.DIST_IOS_VARIANT }}" \
      -F "app_file=@build/MyApp.ipa" \
      -F "version=${{ github.ref_name }}" \
      -F "build=${{ github.run_number }}" \
      -F "changelog=${{ github.event.head_commit.message }}")
    echo "上传响应: $RESPONSE"
    echo "下载 URL: $(echo $RESPONSE | jq -r '.data.urls.page')"
```

#### GitLab CI

```yaml
upload:
  stage: deploy
  script:
    - |
      curl -X POST ${DIST_URL}/upload \
        -H "X-Auth-Token: ${DIST_UPLOAD_TOKEN}" \
        -F "variant_id=${DIST_VARIANT_ID}" \
        -F "app_file=@build/output/app-release.apk" \
        -F "version=${CI_COMMIT_TAG}" \
        -F "build=${CI_PIPELINE_IID}" \
        -F "channel=beta"
  only:
    - tags
```

#### Shell 脚本

```bash
#!/bin/bash
# upload.sh - 上传构建到 Dist
DIST_URL="https://dist.example.com"
TOKEN="your-upload-token"
VARIANT="var_def456"
FILE="$1"
VERSION="$2"

if [ -z "$FILE" ] || [ -z "$VERSION" ]; then
  echo "用法: ./upload.sh <文件> <版本>"
  exit 1
fi

curl -X POST "${DIST_URL}/upload" \
  -H "X-Auth-Token: ${TOKEN}" \
  -F "variant_id=${VARIANT}" \
  -F "app_file=@${FILE}" \
  -F "version=${VERSION}" \
  -F "build=$(date +%s)"
```

### 下一步

- [管理 API](#admin) -- 完整管理端点参考
- [发布管理](/zh/dist/products/#releases) -- 管理已上传的发布
- [分发概述](/zh/dist/distribution/) -- 上传的构建如何到达终端用户

---

## 管理 API {#admin}

所有管理端点需要 `X-Auth-Token` 请求头携带管理权限的 Token。管理 Token 拥有所有 API 操作的完全访问权限，包括上传。

### 产品

#### 列出产品

```
GET /admin/api/products
```

返回所有产品的基本信息。

```bash
curl http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

#### 创建产品

```
POST /admin/api/products
Content-Type: application/json
```

| 字段 | 必填 | 说明 |
|------|------|------|
| `name` | 是 | 产品显示名称 |
| `slug` | 是 | URL 标识符（唯一） |
| `description` | 否 | 产品描述 |

```bash
curl -X POST http://localhost:8000/admin/api/products \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "MyApp", "slug": "myapp", "description": "跨平台应用"}'
```

#### 获取产品

```
GET /admin/api/products/:productID
```

返回产品及其所有变体。

#### 更新产品

```
PUT /admin/api/products/:productID
Content-Type: application/json
```

#### 删除产品

```
DELETE /admin/api/products/:productID
```

::: danger 级联删除
删除产品会永久移除其所有变体、发布和上传的文件。
:::

### 变体

#### 创建变体

```
POST /admin/api/products/:productID/variants
Content-Type: application/json
```

| 字段 | 必填 | 说明 |
|------|------|------|
| `platform` | 是 | `ios`、`android`、`macos`、`windows`、`linux` |
| `display_name` | 是 | 易读名称 |
| `identifier` | 是 | Bundle ID 或包名 |
| `arch` | 否 | CPU 架构 |
| `installer_type` | 否 | 文件类型（`ipa`、`apk`、`dmg` 等） |
| `min_os` | 否 | 最低系统版本 |
| `sort_order` | 否 | 显示顺序（数值越小越靠前） |

#### 更新变体

```
PUT /admin/api/variants/:variantID
Content-Type: application/json
```

#### 删除变体

```
DELETE /admin/api/variants/:variantID
```

::: danger 级联删除
删除变体会永久移除其所有发布和上传的文件。
:::

#### 变体统计

```
GET /admin/api/variants/:variantID/stats
```

返回变体的下载统计和其他数据。

### 发布

#### 删除发布

```
DELETE /admin/api/releases/:releaseID
```

移除发布及其上传的二进制文件。

### 发布控制

控制产品/应用在公开下载页面的可见性。

#### 发布

```
PUT /admin/api/apps/:appID/publish
```

#### 取消发布

```
PUT /admin/api/apps/:appID/unpublish
```

### 事件

#### 查询事件

```
GET /admin/api/events
```

返回访问、点击和下载事件。支持查询参数过滤。

| 参数 | 说明 |
|------|------|
| `type` | 事件类型（`visit`、`click`、`download`） |
| `variant_id` | 按变体过滤 |
| `release_id` | 按发布过滤 |

### iOS 设备

#### 列出设备

```
GET /admin/api/ios_devices
```

返回所有已完成 UDID 绑定的 iOS 设备。

#### 向 Apple 注册设备

```
POST /admin/api/devices/:deviceID/register-apple
```

将单个设备注册到你的 Apple Developer 账号。

#### 批量注册设备

```
POST /admin/api/devices/register-apple
```

将所有未注册的设备批量注册到 Apple。

### Apple Developer API

#### 检查状态

```
GET /admin/api/apple/status
```

返回 Apple Developer API 凭据是否已配置且有效。

#### 列出 Apple 设备

```
GET /admin/api/apple/devices
```

返回在你的 Apple Developer 账号中注册的设备。

### 设置

#### 获取设置

```
GET /admin/api/settings
```

返回当前系统设置（域名、组织、存储类型）。

#### 更新设置

```
PUT /admin/api/settings
Content-Type: application/json
```

可更新的字段包括：
- `primary_domain` -- 用于 manifest 和回调的公开 URL
- `secondary_domains` -- CDN 或备用域名
- `organization` -- iOS 描述文件中的组织名称
- `storage_type` -- `local` 或 `s3`
- S3 配置（端点、存储桶、密钥、公开 URL）
- Apple Developer API 凭据

#### 获取上传配置

```
GET /admin/api/upload-config
```

返回当前上传配置，包括存储类型和限制。

### 导出

导出数据为 CSV 文件用于外部分析：

| 端点 | 数据 |
|------|------|
| `GET /admin/exports/releases.csv` | 所有发布及元数据 |
| `GET /admin/exports/events.csv` | 所有事件 |
| `GET /admin/exports/ios_devices.csv` | 所有 iOS 设备 |

```bash
# 示例：导出所有发布
curl -o releases.csv http://localhost:8000/admin/exports/releases.csv \
  -H "X-Auth-Token: YOUR_ADMIN_TOKEN"
```

### 下一步

- [上传 API](#upload) -- 上传端点参考
- [配置参考](/zh/dist/deployment/#configuration) -- 服务器配置选项
- [生产环境部署](/zh/dist/deployment/#production) -- 保护管理 API
